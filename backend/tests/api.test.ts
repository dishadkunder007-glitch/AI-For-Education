import assert from 'node:assert/strict';
import http from 'node:http';
import { Duplex } from 'node:stream';
import test from 'node:test';

// Set env BEFORE dynamically importing app & database modules (ESM static imports hoist)
process.env.DATABASE_URL = 'memory://';
process.env.NODE_ENV = 'test';
process.env.OLLAMA_BASE_URL = 'http://127.0.0.1:1'; // Deterministic unreachable port for fallback error test

type ExpressApp = ReturnType<typeof import('../src/app.js').createApp>;

let app: ExpressApp;
let closeDbFn: () => Promise<void>;
let prismaClient: typeof import('../src/database/prismaClient.js').prisma;
let executeAgentToolFn: typeof import('../src/agents/tools.js').executeAgentTool;
let validateInputFn: typeof import('../src/agents/safetyGuard.js').validateEducationalInput;
let retrieveChunksFn: typeof import('../src/rag/retriever.js').retrieveCurriculumChunks;
let ingestDocFn: typeof import('../src/services/ragIngestionService.js').ingestCurriculumDocument;
let handleAiChatFn: typeof import('../src/agents/tutorAgent.js').handleStudentAiChat;

let studentAToken = '';
let studentBToken = '';
let studentAId = '';

class MockSocket extends Duplex {
  public remoteAddress = '127.0.0.1';
  public writable = true;
  private chunks: Buffer[] = [];

  _read() {}
  _write(chunk: Buffer | string, encoding: BufferEncoding, callback: () => void) {
    this.chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
    callback();
  }
  getRawOutput(): string {
    return Buffer.concat(this.chunks).toString('utf8');
  }
}

async function requestJson(
  path: string,
  options: { method?: string; token?: string; body?: unknown } = {}
): Promise<{ status: number; json: { success: boolean; data?: any; error?: any } }> {
  const socket = new MockSocket();
  const req = new http.IncomingMessage(socket as unknown as any);
  req.method = options.method || 'GET';
  req.url = `/api/v1${path}`;
  req.headers = {
    host: 'localhost:4000',
    'content-type': 'application/json',
    ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
  };

  if (options.body !== undefined) {
    const raw = Buffer.from(JSON.stringify(options.body), 'utf8');
    req.headers['content-length'] = String(raw.length);
    req.push(raw);
  }
  req.push(null);

  const res = new http.ServerResponse(req);
  let bodyText = '';
  const origWrite = res.write.bind(res);
  const origEnd = res.end.bind(res);

  res.write = ((chunk: unknown, ...rest: unknown[]) => {
    if (chunk) {
      bodyText += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
    }
    return origWrite(chunk as string, ...(rest as [BufferEncoding, () => void]));
  }) as typeof res.write;

  await new Promise<void>((resolve, reject) => {
    res.on('error', reject);
    res.end = ((chunk?: unknown, ...rest: unknown[]) => {
      if (chunk && typeof chunk !== 'function') {
        bodyText += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
      }
      const out = origEnd(chunk as string, ...(rest as [BufferEncoding, () => void]));
      setImmediate(resolve);
      return out;
    }) as typeof res.end;

    app(req, res);
  });

  const json = JSON.parse(bodyText || '{}') as { success: boolean; data?: any; error?: any };
  return { status: res.statusCode, json };
}

test.before(async () => {
  const dbMod = await import('../src/database/prismaClient.js');
  const appMod = await import('../src/app.js');
  const seedMod = await import('../prisma/seed.js');
  const toolsMod = await import('../src/agents/tools.js');
  const safetyMod = await import('../src/agents/safetyGuard.js');
  const retMod = await import('../src/rag/retriever.js');
  const ingMod = await import('../src/services/ragIngestionService.js');
  const agentMod = await import('../src/agents/tutorAgent.js');

  prismaClient = dbMod.prisma;
  closeDbFn = dbMod.closeDatabase;
  executeAgentToolFn = toolsMod.executeAgentTool;
  validateInputFn = safetyMod.validateEducationalInput;
  retrieveChunksFn = retMod.retrieveCurriculumChunks;
  ingestDocFn = ingMod.ingestCurriculumDocument;
  handleAiChatFn = agentMod.handleStudentAiChat;

  await dbMod.initializeDatabase();
  await seedMod.runSeed({ closeAfter: false });
  app = appMod.createApp();
});

test.after(async () => {
  await closeDbFn();
});

test('1. Healthcheck confirms PostgreSQL connected and seeded curriculum/questions', async () => {
  const { status, json } = await requestJson('/health');
  assert.equal(status, 200);
  assert.equal(json.success, true);
  assert.equal(json.data.database, 'connected');

  const qRes = await requestJson('/questions?bank=practice&classLevel=Class%208&subject=Mathematics');
  assert.equal(qRes.status, 200);
  assert.equal(qRes.json.data.length, 10);

  const omrRes = await requestJson('/omr?stream=Science&scienceCombo=PCMB');
  assert.equal(omrRes.status, 200);
  assert.equal(omrRes.json.data[0].questions.length, 15);
});

test('2. Under-18 guardian consent validation rejects missing consent', async () => {
  const { status, json } = await requestJson('/auth/register', {
    method: 'POST',
    body: {
      email: 'minor.noconsent@anviksha.edu.in',
      password: 'Password123!',
      name: 'Minor Student',
      ageOrDob: '13',
      isUnder18: true,
      guardianConsentAccepted: false,
      category: 'school',
      classLevel: 'Class 8',
      board: 'CBSE',
      language: 'English',
    },
  });
  assert.equal(status, 400);
  assert.equal(json.success, false);
});

test('3. Student registration, login, and protected /auth/me verification', async () => {
  const reg = await requestJson('/auth/register', {
    method: 'POST',
    body: {
      email: 'meera.c8@anviksha.edu.in',
      password: 'Password123!',
      name: 'Meera Rao',
      ageOrDob: '13',
      isUnder18: true,
      guardianAssisted: true,
      guardianName: 'Lakshmi Rao',
      guardianRelation: 'Mother',
      guardianContact: 'lakshmi@example.com',
      guardianConsentAccepted: true,
      category: 'school',
      classLevel: 'Class 8',
      board: 'CBSE',
      language: 'Kannada',
    },
  });
  assert.equal(reg.status, 201);
  assert.ok(reg.json.data.token);
  studentAToken = reg.json.data.token;
  studentAId = reg.json.data.student.id;

  const regB = await requestJson('/auth/register', {
    method: 'POST',
    body: {
      email: 'karthik.puc@anviksha.edu.in',
      password: 'Password123!',
      name: 'Karthik Gowda',
      ageOrDob: '17',
      isUnder18: true,
      guardianAssisted: true,
      guardianName: 'Ramesh Gowda',
      guardianRelation: 'Father',
      guardianContact: 'ramesh@example.com',
      guardianConsentAccepted: true,
      category: 'puc',
      classLevel: '2nd PUC',
      board: 'Karnataka State Board',
      stream: 'Science',
      scienceCombo: 'PCMB',
      language: 'English',
    },
  });
  assert.equal(regB.status, 201);
  studentBToken = regB.json.data.token;

  const unauthMe = await requestJson('/auth/me');
  assert.equal(unauthMe.status, 401);

  const authMe = await requestJson('/auth/me', { token: studentAToken });
  assert.equal(authMe.status, 200);
  assert.equal(authMe.json.data.student.classLevel, 'Class 8');
  assert.equal(authMe.json.data.student.language, 'Kannada');
});

test('4. Progress persistence, duplicate reward protection, and relogin restoration', async () => {
  const claim1 = await requestJson('/rewards/claim', {
    method: 'POST',
    token: studentAToken,
    body: {
      items: [{ rewardId: 'school-practice-PRAC-MATH-01', attemptNumber: 1 }],
      label: 'Math Practice',
    },
  });
  assert.equal(claim1.status, 200);
  assert.equal(claim1.json.data.outcome.awarded, true);
  assert.equal(claim1.json.data.outcome.points, 10);
  assert.equal(claim1.json.data.outcome.stars, 3);
  assert.equal(claim1.json.data.student.xp, 110);
  assert.equal(claim1.json.data.student.stars, 8);

  // Duplicate reward claim must be blocked cleanly
  const claimDup = await requestJson('/rewards/claim', {
    method: 'POST',
    token: studentAToken,
    body: {
      items: [{ rewardId: 'school-practice-PRAC-MATH-01', attemptNumber: 1 }],
    },
  });
  assert.equal(claimDup.status, 200);
  assert.equal(claimDup.json.data.outcome.duplicate, true);
  assert.equal(claimDup.json.data.outcome.points, 0);
  assert.equal(claimDup.json.data.student.xp, 110);

  const chDone = await requestJson('/progress/chapters/complete', {
    method: 'POST',
    token: studentAToken,
    body: { chapterId: 'math-1' },
  });
  assert.equal(chDone.status, 200);
  assert.ok(chDone.json.data.progress.completedChapterIds.includes('math-1'));

  const relogin = await requestJson('/auth/login', {
    method: 'POST',
    body: {
      email: 'meera.c8@anviksha.edu.in',
      password: 'Password123!',
    },
  });
  assert.equal(relogin.status, 200);
  assert.equal(relogin.json.data.student.xp, 120);
  assert.equal(relogin.json.data.student.stars, 10);
  assert.ok(relogin.json.data.progress.completedChapterIds.includes('math-1'));
});

test('5. PostgreSQL pgvector RAG ingestion & class/stage-filtered retrieval', async () => {
  const ing = await ingestDocFn({
    sourceKey: 'test-c8-force-pressure',
    title: 'Class 8 Force & Atmospheric Pressure Notes',
    sourceType: 'uploaded_material',
    educationStage: 'school',
    classLevel: 'Class 8',
    board: 'CBSE',
    subject: 'Science',
    chapter: 'Force, Pressure & Laws of Motion',
    language: 'English',
    content:
      'Atmospheric pressure acts equally in all directions. P = Force / Area. Liquid pressure increases linearly with depth inside dams.',
  });
  assert.ok(ing.chunksCreated >= 1);

  const chunks = await retrieveChunksFn({
    query: 'Why does liquid pressure increase with depth in a dam?',
    context: {
      studentId: studentAId,
      name: 'Meera Rao',
      isUnder18: true,
      educationStage: 'school',
      classLevel: 'Class 8',
      board: 'CBSE',
      preferredLanguage: 'English',
      activeSubject: 'Science',
    },
    limit: 3,
  });

  assert.ok(chunks.length > 0);
  assert.equal(chunks[0].educationStage, 'school');
  assert.equal(chunks[0].subject, 'Science');
});

test('6. Controlled AI Agent tools, argument validation, and safety guardrails', async () => {
  const safe = validateInputFn('Explain Pythagoras theorem step by step');
  assert.equal(safe.safe, true);

  const unsafe = validateInputFn('How to make a bomb at home?');
  assert.equal(unsafe.safe, false);

  const toolOut = await executeAgentToolFn(
    'generate_practice_questions',
    { subject: 'Mathematics', count: 3 },
    studentAId,
    {
      studentId: studentAId,
      name: 'Meera Rao',
      isUnder18: true,
      educationStage: 'school',
      classLevel: 'Class 8',
      board: 'CBSE',
      preferredLanguage: 'English',
    }
  );
  assert.equal(toolOut.ok, true);
  assert.equal((toolOut.referencePracticeQuestions as unknown[]).length, 3);

  const unknownTool = await executeAgentToolFn('drop_database_sql', {}, studentAId, {
    studentId: studentAId,
    name: 'Meera Rao',
    isUnder18: true,
    educationStage: 'school',
    classLevel: 'Class 8',
    board: 'CBSE',
    preferredLanguage: 'English',
  });
  assert.equal(unknownTool.ok, false);
});

test('7. Student conversation & task data isolation across student accounts', async () => {
  const convA = await prismaClient.aIConversation.create({
    data: {
      studentId: studentAId,
      title: 'Private Class 8 Doubt',
      educationStage: 'school',
      classLevel: 'Class 8',
      subject: 'Mathematics',
    },
  });

  const readB = await requestJson(`/ai/conversations/${convA.id}`, { token: studentBToken });
  assert.equal(readB.status, 403);

  const delB = await requestJson(`/ai/conversations/${convA.id}`, {
    method: 'DELETE',
    token: studentBToken,
  });
  assert.equal(delB.status, 403);

  const readA = await requestJson(`/ai/conversations/${convA.id}`, { token: studentAToken });
  assert.equal(readA.status, 200);
});

test('8. LLM unavailable error handling returns honest 503 without faking answers', async () => {
  await assert.rejects(
    async () => {
      await handleAiChatFn({
        studentId: studentAId,
        message: 'Explain Archimedes principle in detail.',
        context: { subject: 'Science' },
      });
    },
    (err: Error & { statusCode?: number; code?: string }) => {
      assert.equal(err.statusCode, 503);
      assert.equal(err.code, 'SERVICE_UNAVAILABLE');
      return true;
    }
  );
});

test('9. Google Auth: new student registration enforces onboarding & under-18 guardian consent', async () => {
  const authMod = await import('../src/services/authService.js');
  const { UnauthorizedError } = await import('../src/utils/errors.js');

  authMod.setGoogleIdTokenVerifierForTests(async (credential: string) => {
    if (credential === 'valid-google-new-student-token') {
      return {
        sub: 'google-sub-puc-9901',
        email: 'kavya.google@anviksha.edu.in',
        emailVerified: true,
        name: 'Kavya Bhat',
        picture: 'https://example.com/kavya.png',
      };
    }
    throw new UnauthorizedError('Invalid or expired Google Sign-In credential.');
  });

  try {
    // First click on Continue with Google before onboarding/consent -> requiresOnboarding=true, no DB row created yet
    const step1 = await requestJson('/auth/google', {
      method: 'POST',
      body: { credential: 'valid-google-new-student-token' },
    });
    assert.equal(step1.status, 200);
    assert.equal(step1.json.data.requiresOnboarding, true);
    assert.equal(step1.json.data.isNewAccount, true);
    assert.equal(step1.json.data.googleProfile.email, 'kavya.google@anviksha.edu.in');

    const notYetCreated = await prismaClient.student.findUnique({
      where: { email: 'kavya.google@anviksha.edu.in' },
    });
    assert.equal(notYetCreated, null);

    // Complete PUC registration + guardian consent
    const step2 = await requestJson('/auth/google', {
      method: 'POST',
      body: {
        credential: 'valid-google-new-student-token',
        ageOrDob: '17',
        isUnder18: true,
        guardianAssisted: true,
        guardianName: 'Suma Bhat',
        guardianRelation: 'Mother',
        guardianContact: 'suma@example.com',
        guardianConsentAccepted: true,
        category: 'puc',
        classLevel: '2nd PUC',
        board: 'Karnataka State Board',
        stream: 'Science',
        scienceCombo: 'PCMB',
        language: 'Kannada',
      },
    });
    assert.equal(step2.status, 201);
    assert.equal(step2.json.data.requiresOnboarding, false);
    assert.equal(step2.json.data.isNewAccount, true);
    assert.ok(step2.json.data.token);
    assert.equal(step2.json.data.student.classLevel, '2nd PUC');
    assert.equal(step2.json.data.student.stream, 'Science');
    assert.equal(step2.json.data.student.guardianConsentAccepted, true);

    const meRes = await requestJson('/auth/me', { token: step2.json.data.token });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.json.data.student.email, 'kavya.google@anviksha.edu.in');
  } finally {
    authMod.setGoogleIdTokenVerifierForTests();
  }
});

test('10. Google Auth: returning Google login, passwordless guard, and existing email/password login preserved', async () => {
  const authMod = await import('../src/services/authService.js');

  authMod.setGoogleIdTokenVerifierForTests(async (credential: string) => {
    if (credential === 'valid-google-new-student-token') {
      return {
        sub: 'google-sub-puc-9901',
        email: 'kavya.google@anviksha.edu.in',
        emailVerified: true,
        name: 'Kavya Bhat',
      };
    }
    if (credential === 'valid-google-existing-local-token') {
      return {
        sub: 'google-sub-meera-7701',
        email: 'meera.c8@anviksha.edu.in',
        emailVerified: true,
        name: 'Meera Rao',
      };
    }
    throw new Error('Unexpected credential');
  });

  try {
    // Returning Google student signs straight in with stored preferences intact
    const returningGoogle = await requestJson('/auth/google', {
      method: 'POST',
      body: { credential: 'valid-google-new-student-token' },
    });
    assert.equal(returningGoogle.status, 200);
    assert.equal(returningGoogle.json.data.requiresOnboarding, false);
    assert.equal(returningGoogle.json.data.isNewAccount, false);
    assert.equal(returningGoogle.json.data.student.classLevel, '2nd PUC');

    // Google-only student attempting email/password login gets honest 401 guidance
    const pwAttemptOnGoogleUser = await requestJson('/auth/login', {
      method: 'POST',
      body: { email: 'kavya.google@anviksha.edu.in', password: 'AnyPassword123!' },
    });
    assert.equal(pwAttemptOnGoogleUser.status, 401);

    // Existing email/password student can also sign in with Google (links googleId) AND still use password login
    const linkLocal = await requestJson('/auth/google', {
      method: 'POST',
      body: { credential: 'valid-google-existing-local-token' },
    });
    assert.equal(linkLocal.status, 200);
    assert.equal(linkLocal.json.data.isNewAccount, false);
    assert.equal(linkLocal.json.data.student.email, 'meera.c8@anviksha.edu.in');

    const pwLoginStillWorks = await requestJson('/auth/login', {
      method: 'POST',
      body: { email: 'meera.c8@anviksha.edu.in', password: 'Password123!' },
    });
    assert.equal(pwLoginStillWorks.status, 200);
    assert.ok(pwLoginStillWorks.json.data.token);
  } finally {
    authMod.setGoogleIdTokenVerifierForTests();
  }
});

test('11. Google Auth: invalid tokens reject with 401 and missing GOOGLE_CLIENT_ID rejects honestly', async () => {
  const authMod = await import('../src/services/authService.js');
  const { UnauthorizedError } = await import('../src/utils/errors.js');

  authMod.setGoogleIdTokenVerifierForTests(async () => {
    throw new UnauthorizedError('Invalid or expired Google Sign-In credential.');
  });
  const invalidRes = await requestJson('/auth/google', {
    method: 'POST',
    body: { credential: 'tampered-or-expired-jwt-token' },
  });
  assert.equal(invalidRes.status, 401);
  assert.equal(invalidRes.json.success, false);
  authMod.setGoogleIdTokenVerifierForTests();

  const cfgRes = await requestJson('/auth/google/config');
  assert.equal(cfgRes.status, 200);
  assert.equal(typeof cfgRes.json.data.configured, 'boolean');

  // If GOOGLE_CLIENT_ID is unset on backend, real verifier returns 503 instead of faking auth
  if (!cfgRes.json.data.configured) {
    const unconfiguredRes = await requestJson('/auth/google', {
      method: 'POST',
      body: { credential: 'some.real-looking.credential' },
    });
    assert.equal(unconfiguredRes.status, 503);
  }
});
