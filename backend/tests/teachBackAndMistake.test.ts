import assert from 'node:assert/strict';
import http from 'node:http';
import { Duplex } from 'node:stream';
import test from 'node:test';

process.env.DATABASE_URL = 'memory://';
process.env.NODE_ENV = 'test';

type ExpressApp = ReturnType<typeof import('../src/app.js').createApp>;

let app: ExpressApp;
let closeDbFn: () => Promise<void>;
let prismaClient: typeof import('../src/database/prismaClient.js').prisma;
let preClassifyFn: typeof import('../src/services/mistakeAutopsyService.js').classifyMistakeHeuristic;
let buildTeachBackFallbackFn: typeof import('../src/services/teachBackService.js').buildDeterministicTeachBackFallback;
let extractJsonFn: typeof import('../src/services/teachBackService.js').extractJsonFromModelText;
let executeAgentToolFn: typeof import('../src/agents/tools.js').executeAgentTool;

let studentAToken = '';
let studentAId = '';
let studentBToken = '';
let studentBId = '';

class MockSocket extends Duplex {
  public remoteAddress = '127.0.0.1';
  _read() {}
  _write(_chunk: Buffer | string, _enc: BufferEncoding, cb: () => void) {
    cb();
  }
}

async function requestRaw(
  path: string,
  options: { method?: string; token?: string; body?: unknown } = {}
): Promise<{ status: number; bodyText: string }> {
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
    if (chunk) bodyText += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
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

  return { status: res.statusCode, bodyText };
}

async function requestJson(
  path: string,
  options: { method?: string; token?: string; body?: unknown } = {}
): Promise<{ status: number; json: { success: boolean; data?: any; error?: any } }> {
  const { status, bodyText } = await requestRaw(path, options);
  return { status, json: JSON.parse(bodyText || '{}') };
}

test.before(async () => {
  const dbMod = await import('../src/database/prismaClient.js');
  const appMod = await import('../src/app.js');
  const seedMod = await import('../prisma/seed.js');
  const tbMod = await import('../src/services/teachBackService.js');
  const maMod = await import('../src/services/mistakeAutopsyService.js');
  const toolsMod = await import('../src/agents/tools.js');

  prismaClient = dbMod.prisma;
  closeDbFn = dbMod.closeDatabase;
  preClassifyFn = maMod.classifyMistakeHeuristic;
  buildTeachBackFallbackFn = tbMod.buildDeterministicTeachBackFallback;
  extractJsonFn = tbMod.extractJsonFromModelText;
  executeAgentToolFn = toolsMod.executeAgentTool;

  // Mock LLM deterministically for fast repeatable unit/integration tests
  tbMod.setTeachBackLlmCaller(async ({ messages }) => {
    const sys = messages[0]?.content || '';
    if (sys.includes('objective')) {
      return {
        provider: 'ollama',
        model: 'mock-qwen2.5:7b-instruct',
        content: JSON.stringify({
          score: 88,
          coveredPoints: ['Defined atmospheric pressure clearly', 'Mentioned Force per unit Area'],
          missedPoints: ['Liquid column depth formula P = hρg'],
          incorrectPoints: [],
          feedbackSummary: 'Awesome teaching! Your everyday suction cup example made pressure super clear.',
          suggestedNextSection: 'Force, Pressure & Laws of Motion',
        }),
        toolCalls: [],
        usage: { promptTokens: 50, completionTokens: 40, totalTokens: 90 },
        latencyMs: 5,
      };
    }
    return {
      provider: 'ollama',
      model: 'mock-qwen2.5:7b-instruct',
      content: 'Ooh, why does outside air push the rubber suction cup against the window glass?',
      toolCalls: [],
      usage: { promptTokens: 40, completionTokens: 20, totalTokens: 60 },
      latencyMs: 4,
    };
  });

  maMod.setMistakeLlmCaller(async () => ({
    provider: 'ollama',
    model: 'mock-qwen2.5:7b-instruct',
    content: JSON.stringify({
      category: 'CALCULATION_ERROR',
      confidence: 0.91,
      explanation: 'A sign flip occurred when moving +10 across the equality sign.',
      suggestedFix: 'Double-check signs whenever transposing terms across =.',
    }),
    toolCalls: [],
    usage: { promptTokens: 30, completionTokens: 25, totalTokens: 55 },
    latencyMs: 4,
  }));

  await dbMod.initializeDatabase();
  await seedMod.runSeed({ closeAfter: false });
  app = appMod.createApp();

  const regA = await requestJson('/auth/register', {
    method: 'POST',
    body: {
      email: 'tb.studentA@anviksha.edu.in',
      password: 'Password123!',
      name: 'Aditi Rao',
      ageOrDob: '13',
      isUnder18: true,
      guardianAssisted: true,
      guardianName: 'Suma Rao',
      guardianRelation: 'Mother',
      guardianContact: 'suma@example.com',
      guardianConsentAccepted: true,
      category: 'school',
      classLevel: 'Class 8',
      board: 'CBSE',
      language: 'English',
    },
  });
  studentAToken = regA.json.data.token;
  studentAId = regA.json.data.student.id;

  const regB = await requestJson('/auth/register', {
    method: 'POST',
    body: {
      email: 'tb.studentB@anviksha.edu.in',
      password: 'Password123!',
      name: 'Rohan Naik',
      ageOrDob: '17',
      isUnder18: true,
      guardianAssisted: true,
      guardianName: 'Vikas Naik',
      guardianRelation: 'Father',
      guardianContact: 'vikas@example.com',
      guardianConsentAccepted: true,
      category: 'puc',
      classLevel: '2nd PUC',
      board: 'Karnataka State Board',
      stream: 'Science',
      scienceCombo: 'PCMB',
      language: 'Kannada',
    },
  });
  studentBToken = regB.json.data.token;
  studentBId = regB.json.data.student.id;
});

test.after(async () => {
  await closeDbFn();
});

test('1. Unit: Rule-based Mistake Pre-Classifier categorizes heuristic signals accurately', () => {
  const timePressured = preClassifyFn({
    questionId: 'q1',
    prompt: 'Find x',
    selectedOption: '4',
    correctOption: '5',
    remainingTimeSec: 12,
  });
  assert.equal(timePressured.category, 'TIME_PRESSURE');

  const careless = preClassifyFn({
    questionId: 'q2',
    prompt: 'What is SI unit of Force?',
    selectedOption: 'Joule',
    correctOption: 'Newton',
    timeSpentSeconds: 2,
    relatedCorrectCount: 3,
  });
  assert.equal(careless.category, 'CARELESS_SLIP');

  const misread = preClassifyFn({
    questionId: 'q3',
    prompt: 'Which of the following is NOT a renewable resource?',
    selectedOption: 'Solar',
    correctOption: 'Coal',
  });
  assert.equal(misread.category, 'MISREAD_QUESTION');

  const calc = preClassifyFn({
    questionId: 'q4',
    prompt: 'Solve 2x + 10 = 0',
    selectedOption: '5',
    correctOption: '-5',
  });
  assert.equal(calc.category, 'CALCULATION_ERROR');

  const conceptGap = preClassifyFn({
    questionId: 'q5',
    prompt: 'Explain osmosis direction.',
    selectedOption: 'Solute moves',
    correctOption: 'Water moves through semi-permeable membrane',
    relatedCorrectCount: 0,
    attemptNumber: 2,
  });
  assert.equal(conceptGap.category, 'CONCEPT_GAP');
});

test('2. Unit: Malformed JSON extraction & deterministic Teach-Back syllabus fallback parsing', () => {
  assert.equal(extractJsonFn('not-valid-json-at-all'), null);
  const fenced = extractJsonFn('```json\n{"ok":true,"val":42}\n```') as { ok: boolean; val: number };
  assert.equal(fenced.ok, true);
  assert.equal(fenced.val, 42);

  const fallbackEval = buildTeachBackFallbackFn({
    studentTranscript: 'Pressure equals force divided by area and acts uniformly in atmosphere.',
    syllabusSnippets: ['Atmospheric pressure equals force divided by surface area.'],
    concept: 'Atmospheric Pressure',
    chapter: 'Force & Pressure',
    language: 'EN',
  });
  assert.ok(fallbackEval.score >= 50 && fallbackEval.score <= 100);
  assert.ok(fallbackEval.coveredPoints.length >= 1);
});

test('3. Integration: Teach-Back Mode start -> chat -> finish -> history (EN + KN) & XP/badge award', async () => {
  const unauth = await requestJson('/ai/teach-back/start', {
    method: 'POST',
    body: {
      subject: 'Science',
      chapter: 'Force, Pressure & Laws of Motion',
      concept: 'Atmospheric Pressure',
      language: 'EN',
      inputMode: 'TEXT',
    },
  });
  assert.equal(unauth.status, 401);

  const badBody = await requestJson('/ai/teach-back/start', {
    method: 'POST',
    token: studentAToken,
    body: { subject: 'Science', language: 'EN' },
  });
  assert.equal(badBody.status, 400);

  const startRes = await requestJson('/ai/teach-back/start', {
    method: 'POST',
    token: studentAToken,
    body: {
      subject: 'Science',
      chapter: 'Force, Pressure & Laws of Motion',
      concept: 'Atmospheric Pressure',
      language: 'EN',
      inputMode: 'TEXT',
    },
  });
  assert.equal(startRes.status, 201);
  const sessionId = startRes.json.data.session.id as string;
  const mascotsCfg = await import('../src/config/mascotsConfig.js');
  assert.equal(startRes.json.data.session.mascot, mascotsCfg.getMascotForStage('school').name);
  assert.equal(mascotsCfg.resolveMascotName('Doraemon'), mascotsCfg.getMascotForStage('early').name);
  assert.equal(mascotsCfg.resolveMascotName('Iron Man'), mascotsCfg.getMascotForStage('school').name);
  assert.equal(mascotsCfg.resolveMascotName('Researcher'), mascotsCfg.getMascotForStage('puc').name);

  // Wrong-student access blocked with 403
  const hijackAttempt = await requestJson(`/ai/teach-back/${sessionId}/message`, {
    method: 'POST',
    token: studentBToken,
    body: { message: 'Trying to access', inputMode: 'TEXT' },
  });
  assert.equal(hijackAttempt.status, 403);

  const msgRes = await requestJson(`/ai/teach-back/${sessionId}/message`, {
    method: 'POST',
    token: studentAToken,
    body: {
      message: 'When we press a rubber suction cup, air inside escapes so outside pressure pushes it tight!',
      inputMode: 'VOICE',
    },
  });
  assert.equal(msgRes.status, 200);
  assert.equal(msgRes.json.data.turnCount, 1);

  const finRes = await requestJson(`/ai/teach-back/${sessionId}/finish`, {
    method: 'POST',
    token: studentAToken,
  });
  assert.equal(finRes.status, 200);
  assert.equal(finRes.json.data.evaluation.score, 88);
  assert.ok(finRes.json.data.xpAwarded > 10);
  assert.ok(finRes.json.data.newlyUnlockedBadges.includes('badge-teacher'));

  // Kannada PUC Teach-Back start -> original PUC mascot (config-driven)
  const knStart = await requestJson('/ai/teach-back/start', {
    method: 'POST',
    token: studentBToken,
    body: {
      subject: 'Physics',
      chapter: 'Laws of Motion',
      concept: 'Momentum Conservation',
      language: 'KN',
      inputMode: 'TEXT',
    },
  });
  assert.equal(knStart.status, 201);
  assert.equal(knStart.json.data.session.mascot, mascotsCfg.getMascotForStage('puc').name);

  const histRes = await requestJson('/ai/teach-back/history?page=1&limit=5', {
    token: studentAToken,
  });
  assert.equal(histRes.status, 200);
  assert.equal(histRes.json.data.total, 1);
});

test('4. Integration: Mistake Autopsy analysis, idempotency, fingerprint, revision plan & cross-student isolation', async () => {
  const attempt = await prismaClient.quizAttempt.create({
    data: {
      studentId: studentAId,
      chapterSlug: 'math-2',
      subjectName: 'Mathematics',
      scorePct: 50,
      correctCount: 1,
      totalCount: 2,
      answersJson: { '0': 2 },
    },
  });

  // Wrong-student 404/ownership guard
  const wrongStudentAnalyze = await requestJson('/ai/mistakes/analyze', {
    method: 'POST',
    token: studentBToken,
    body: {
      quizAttemptId: attempt.id,
      language: 'EN',
      wrongQuestions: [
        {
          questionId: 'math-2-q-0',
          prompt: 'Solve 2x + 10 = 0',
          selectedOption: '5',
          correctOption: '-5',
        },
      ],
    },
  });
  assert.equal(wrongStudentAnalyze.status, 404);

  const analyzeRes = await requestJson('/ai/mistakes/analyze', {
    method: 'POST',
    token: studentAToken,
    body: {
      quizAttemptId: attempt.id,
      language: 'EN',
      wrongQuestions: [
        {
          questionId: 'math-2-q-0',
          prompt: 'Solve 2x + 10 = 0',
          selectedOption: '5',
          correctOption: '-5',
          subject: 'Mathematics',
          chapter: 'Linear Equations in One Variable',
          topic: 'Transposition',
        },
      ],
    },
  });
  assert.equal(analyzeRes.status, 200);
  assert.equal(analyzeRes.json.data.analyses.length, 1);
  assert.equal(analyzeRes.json.data.analyses[0].category, 'CALCULATION_ERROR');

  // Re-running analyze must remain strictly idempotent (zero duplicate DB rows)
  await requestJson('/ai/mistakes/analyze', {
    method: 'POST',
    token: studentAToken,
    body: {
      quizAttemptId: attempt.id,
      language: 'EN',
      wrongQuestions: [
        {
          questionId: 'math-2-q-0',
          prompt: 'Solve 2x + 10 = 0',
          selectedOption: '5',
          correctOption: '-5',
        },
      ],
    },
  });

  const histRes = await requestJson('/ai/mistakes/history?page=1&limit=10', {
    token: studentAToken,
  });
  assert.equal(histRes.status, 200);
  assert.equal(histRes.json.data.total, 1);

  const fpRes = await requestJson('/ai/mistakes/fingerprint', { token: studentAToken });
  assert.equal(fpRes.status, 200);
  assert.equal(fpRes.json.data.totalMistakes, 1);
  assert.equal(fpRes.json.data.dominantCategory, 'CALCULATION_ERROR');

  const planRes = await requestJson('/ai/mistakes/revision-plan', { token: studentAToken });
  assert.equal(planRes.status, 200);
  assert.ok(planRes.json.data.planSteps.length >= 1);
});

test('5. Guardian Bridge summary & new AI Agent tools execute safely with consent check', async () => {
  const gRes = await requestJson('/students/guardian-summary', { token: studentAToken });
  assert.equal(gRes.status, 200);
  assert.equal(gRes.json.data.consentAccepted, true);
  assert.equal(gRes.json.data.sessionsCompleted, 1);
  assert.equal(gRes.json.data.avgTeachBackScore, 88);
  assert.equal(gRes.json.data.topMistakeCategory, 'CALCULATION_ERROR');

  // Revoking consent blocks guardian analytics exposure cleanly
  await prismaClient.guardianConsent.update({
    where: { studentId: studentBId },
    data: { consentAccepted: false },
  });
  const gRevoked = await requestJson('/students/guardian-summary', { token: studentBToken });
  assert.equal(gRevoked.status, 200);
  assert.equal(gRevoked.json.data.consentAccepted, false);

  const agentToolRes = await executeAgentToolFn(
    'analyze_mistake_pattern',
    {},
    studentAId,
    {
      studentId: studentAId,
      name: 'Aditi Rao',
      isUnder18: true,
      educationStage: 'school',
      classLevel: 'Class 8',
      board: 'CBSE',
      preferredLanguage: 'English',
    }
  );
  assert.equal(agentToolRes.ok, true);
  assert.equal(agentToolRes.dominantCategory, 'CALCULATION_ERROR');
});

test('6. Guardian Weekly Report aggregates 7-day data, enforces consent/validation, supports KN & LLM fallback', async () => {
  const gbMod = await import('../src/services/guardianBridgeService.js');

  // Unauthenticated check
  const unauthRes = await requestJson('/students/guardian-weekly-report');
  assert.equal(unauthRes.status, 401);

  // Query validation check
  const badQuery = await requestJson('/students/guardian-weekly-report?lang=FR', {
    token: studentAToken,
  });
  assert.equal(badQuery.status, 400);

  // Under-18 consent withheld -> blocked safely
  const consentBlocked = await requestJson('/students/guardian-weekly-report?lang=KN', {
    token: studentBToken,
  });
  assert.equal(consentBlocked.status, 200);
  assert.equal(consentBlocked.json.data.consentAccepted, false);

  // Add second quiz attempt + study session so quiz trend computes delta
  await prismaClient.quizAttempt.create({
    data: {
      studentId: studentAId,
      chapterSlug: 'sci-1',
      subjectName: 'Science',
      scorePct: 80,
      correctCount: 4,
      totalCount: 5,
      answersJson: {},
    },
  });
  await prismaClient.studySession.create({
    data: {
      studentId: studentAId,
      subjectName: 'Mathematics',
      activeSeconds: 900,
      sessionDate: new Date().toISOString().slice(0, 10),
    },
  });

  // Rule-based path (enrich=false)
  const ruleRes = await requestJson('/students/guardian-weekly-report?lang=KN&enrich=false', {
    token: studentAToken,
  });
  assert.equal(ruleRes.status, 200);
  assert.equal(ruleRes.json.data.consentAccepted, true);
  assert.equal(ruleRes.json.data.usedFallback, true);
  assert.equal(ruleRes.json.data.quizTrend.attemptsCount, 2);
  assert.equal(ruleRes.json.data.quizTrend.direction, 'up');
  assert.equal(ruleRes.json.data.teachBack.sessionsCount, 1);
  assert.equal(ruleRes.json.data.teachBack.averageScore, 88);
  assert.equal(ruleRes.json.data.topMistakeCategory, 'CALCULATION_ERROR');
  assert.ok(ruleRes.json.data.studyMinutesLast7Days >= 15);
  assert.ok(ruleRes.json.data.localized.KN.homeTip.length > 10);
  assert.ok(ruleRes.json.data.localized.EN.homeTip.length > 10);

  // Mocked LLM enrichment path
  gbMod.setGuardianWeeklyLlmCaller(async () => ({
    provider: 'ollama',
    model: 'mock-qwen2.5:7b-instruct',
    content: JSON.stringify({
      summaryText: 'Aditi showed strong progress in Science and Maths this week.',
      homeTipTitle: 'Rough Notebook Habit',
      homeTip: 'Keep a spare notebook next to Aditi while solving sums—no textbook check needed.',
    }),
    toolCalls: [],
    usage: { promptTokens: 25, completionTokens: 30, totalTokens: 55 },
    latencyMs: 3,
  }));

  const enrichedRes = await requestJson('/students/guardian-weekly-report?lang=EN&enrich=true', {
    token: studentAToken,
  });
  assert.equal(enrichedRes.status, 200);
  assert.equal(enrichedRes.json.data.usedFallback, false);
  assert.equal(enrichedRes.json.data.localized.EN.homeTipTitle, 'Rough Notebook Habit');

  // Timeout / error fallback path restores deterministic rule-based wording cleanly
  gbMod.setGuardianWeeklyLlmCaller(async () => {
    throw new Error('Request timed out');
  });
  const timeoutFallbackRes = await requestJson('/students/guardian-weekly-report?lang=EN&enrich=true', {
    token: studentAToken,
  });
  assert.equal(timeoutFallbackRes.status, 200);
  assert.equal(timeoutFallbackRes.json.data.usedFallback, true);
  assert.ok(timeoutFallbackRes.json.data.localized.EN.homeTip.includes('rough notebook'));
  gbMod.setGuardianWeeklyLlmCaller();
});

test('15. Unit: Per-provider env defaults apply strict CPU caps for Ollama and generous caps for Gemini/OpenAI', async () => {
  const { resolveEnvConfig } = await import('../src/config/env.js');

  const ollamaDefaults = resolveEnvConfig({ LLM_PROVIDER: 'ollama' } as NodeJS.ProcessEnv);
  assert.equal(ollamaDefaults.llmProvider, 'ollama');
  assert.equal(ollamaDefaults.llmTeachBackMaxTokens, 85);
  assert.equal(ollamaDefaults.llmEvalMaxTokens, 240);
  assert.equal(ollamaDefaults.ollamaNumCtx, 1024);
  assert.equal(ollamaDefaults.ragTopK, 2);

  const geminiDefaults = resolveEnvConfig({ LLM_PROVIDER: 'gemini' } as NodeJS.ProcessEnv);
  assert.equal(geminiDefaults.llmProvider, 'gemini');
  assert.equal(geminiDefaults.llmModel, 'gemini-2.0-flash');
  assert.equal(geminiDefaults.llmTeachBackMaxTokens, 200);
  assert.equal(geminiDefaults.llmEvalMaxTokens, 600);
  assert.equal(geminiDefaults.ragTopK, 4);
  assert.equal(geminiDefaults.ollamaNumCtx, undefined);

  const overridden = resolveEnvConfig({
    LLM_PROVIDER: 'ollama',
    LLM_TEACHBACK_MAX_TOKENS: '130',
    RAG_TOP_K: '5',
  } as NodeJS.ProcessEnv);
  assert.equal(overridden.llmTeachBackMaxTokens, 130);
  assert.equal(overridden.ragTopK, 5);
});

test('16. Unit: Language-following resolver and trimToCompleteSentence guard work for EN & KN', async () => {
  const { resolveTurnLanguage, trimToCompleteSentence, clampAssistantOutput } = await import(
    '../src/agents/safetyGuard.js'
  );
  const { buildEducationalSystemPrompt, buildTeachBackConfusedLearnerPrompt } = await import(
    '../src/agents/systemPrompts.js'
  );

  // Explicit message script overrides toggle cleanly, otherwise honours toggle
  assert.equal(resolveTurnLanguage('ಸಸ್ಯಗಳು ಹೇಗೆ ಬೆಳೆಯುತ್ತವೆ?', 'English'), 'KN');
  assert.equal(resolveTurnLanguage('Explain in Kannada please', 'English'), 'KN');
  assert.equal(resolveTurnLanguage('Explain photosynthesis in English please', 'Kannada'), 'EN');
  assert.equal(resolveTurnLanguage('ok', 'Kannada'), 'KN');

  const enPrompt = buildEducationalSystemPrompt(
    {
      educationStage: 'school',
      classLevel: 'Class 8',
      board: 'CBSE',
      preferredLanguage: 'Kannada',
    },
    'EN'
  );
  assert.ok(enPrompt.includes('STRICT LANGUAGE RULE: Reply strictly in clear English'));

  const knTeachBackPrompt = buildTeachBackConfusedLearnerPrompt({
    mascot: 'Chintu',
    educationStage: 'early',
    classLevel: 'Class 4',
    board: 'CBSE',
    subject: 'Science',
    chapter: 'Plants',
    concept: 'Sunlight',
    language: 'KN',
  });
  assert.ok(knTeachBackPrompt.includes('STRICT LANGUAGE RULE: Reply strictly in simple Kannada'));

  // Sentence boundary trimming avoids dangling fragments on short token caps
  const cutMidSentence = trimToCompleteSentence(
    'Force changes motion and speed clearly. Pressure depends on'
  );
  assert.equal(cutMidSentence, 'Force changes motion and speed clearly.');

  const knClamped = clampAssistantOutput(
    'ಸಸ್ಯಗಳು ಸೂರ್ಯನ ಬೆಳಕಿನಿಂದ ತಮ್ಮ ಆಹಾರವನ್ನು ತಯಾರಿಸುತ್ತವೆ. ಎಲೆಗಳಲ್ಲಿ ಕ್ಲೋರೋಫಿಲ್'
  );
  assert.equal(knClamped, 'ಸಸ್ಯಗಳು ಸೂರ್ಯನ ಬೆಳಕಿನಿಂದ ತಮ್ಮ ಆಹಾರವನ್ನು ತಯಾರಿಸುತ್ತವೆ.');
});

test('17. Integration: GET /ai/health telemetry, Teach-Back fallback flag, and finish/stream SSE stages', async () => {
  const llmMod = await import('../src/services/llmService.js');
  const tbMod = await import('../src/services/teachBackService.js');

  llmMod.resetLlmTelemetryForTests();
  llmMod.recordLlmSuccess(2200);
  llmMod.recordLlmSuccess(2600);
  const healthRes = await requestJson('/ai/health?probe=false');
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.json.data.respondedRecently, true);
  assert.equal(healthRes.json.data.typicalLatencyMs, 2400);
  assert.equal(healthRes.json.data.slow, false);

  llmMod.resetLlmTelemetryForTests();
  llmMod.recordLlmSuccess(25000);
  llmMod.recordLlmSuccess(23000);
  const slowHealth = await requestJson('/ai/health?probe=false');
  assert.equal(slowHealth.status, 200);
  assert.equal(slowHealth.json.data.slow, true);

  llmMod.resetLlmTelemetryForTests();
  llmMod.recordLlmFailure('Invalid Gemini API key (HTTP 403) — verify GEMINI_API_KEY in backend/.env.');
  const invalidKeyHealth = await requestJson('/ai/health?probe=false');
  assert.equal(invalidKeyHealth.status, 200);
  assert.equal(invalidKeyHealth.json.data.available, false);
  assert.equal(invalidKeyHealth.json.data.slow, true);
  assert.ok(String(invalidKeyHealth.json.data.reason).includes('Invalid Gemini API key'));

  // Force Teach-Back LLM failure -> usedFallback: true instead of crashing
  tbMod.setTeachBackLlmCaller(async () => {
    throw new Error('Simulated slow/offline Ollama timeout');
  });
  const startFallbackRes = await requestJson('/ai/teach-back/start', {
    method: 'POST',
    token: studentAToken,
    body: {
      subject: 'Science',
      chapter: 'Force & Pressure',
      concept: 'Atmospheric Pressure',
      language: 'EN',
      inputMode: 'TEXT',
    },
  });
  assert.equal(startFallbackRes.status, 201);
  assert.equal(startFallbackRes.json.data.usedFallback, true);
  const tbId = startFallbackRes.json.data.session.id as string;

  const msgFallbackRes = await requestJson(`/ai/teach-back/${tbId}/message`, {
    method: 'POST',
    token: studentAToken,
    body: {
      message: 'Pressure acts everywhere around us in the air.',
      inputMode: 'TEXT',
    },
  });
  assert.equal(msgFallbackRes.status, 200);
  assert.equal(msgFallbackRes.json.data.usedFallback, true);

  // SSE /finish/stream emits visible progress stages before done payload
  const streamRes = await requestRaw(`/ai/teach-back/${tbId}/finish/stream`, {
    method: 'POST',
    token: studentAToken,
    body: {},
  });
  assert.equal(streamRes.status, 200);
  assert.ok(streamRes.bodyText.includes('"stageKey":"reading"'));
  assert.ok(streamRes.bodyText.includes('Reading your explanation...'));
  assert.ok(streamRes.bodyText.includes('"stageKey":"checking"'));
  assert.ok(streamRes.bodyText.includes('Checking the syllabus...'));
  assert.ok(streamRes.bodyText.includes('"stageKey":"preparing"'));
  assert.ok(streamRes.bodyText.includes('Preparing your report...'));
  assert.ok(streamRes.bodyText.includes('event: done'));

  // Restore standard deterministic mock caller + clean telemetry
  llmMod.resetLlmTelemetryForTests();
  tbMod.setTeachBackLlmCaller(async ({ messages }) => {
    const sys = messages[0]?.content || '';
    if (sys.includes('objective')) {
      return {
        provider: 'ollama',
        model: 'mock-qwen2.5:7b-instruct',
        content: JSON.stringify({
          score: 85,
          coveredPoints: ['Core concept explained cleanly'],
          missedPoints: [],
          incorrectPoints: [],
          feedbackSummary: 'Good job!',
          suggestedNextSection: 'Force & Pressure',
        }),
        toolCalls: [],
        usage: { promptTokens: 40, completionTokens: 40, totalTokens: 80 },
        latencyMs: 5,
      };
    }
    return {
      provider: 'ollama',
      model: 'mock-qwen2.5:7b-instruct',
      content: 'Can you share one daily life example?',
      toolCalls: [],
      usage: { promptTokens: 30, completionTokens: 12, totalTokens: 42 },
      latencyMs: 4,
    };
  });
});

test('18. Seed: runDemoSeed creates idempotent @demo.anviksha.local data without touching real students', async () => {
  const { runDemoSeed } = await import('../prisma/seedDemo.js');

  const firstRun = await runDemoSeed({ closeAfter: false });
  assert.equal(firstRun.seededEmails.length, 3);
  assert.ok(firstRun.seededEmails.every((e) => e.endsWith('@demo.anviksha.local')));

  const secondRun = await runDemoSeed({ closeAfter: false });
  assert.deepEqual(secondRun.seededEmails, firstRun.seededEmails);

  const diya = await prismaClient.student.findUnique({
    where: { email: 'diya.school@demo.anviksha.local' },
    include: {
      profile: true,
      guardianConsent: true,
      quizAttempts: true,
      teachBackSessions: true,
      mistakeAnalyses: true,
    },
  });
  assert.ok(diya);
  assert.ok(diya.profile?.fullName.includes('(Demo data)'));
  assert.equal(diya.guardianConsent?.consentAccepted, true);
  assert.equal(diya.quizAttempts.length, 3);
  assert.equal(diya.teachBackSessions.length, 1);
  assert.equal(diya.mistakeAnalyses.length, 1);

  // Seeded non-demo student (Aarav from prisma/seed.ts) stays untouched
  const realAarav = await prismaClient.student.findUnique({
    where: { email: 'aarav.student@anviksha.edu.in' },
    include: { profile: true },
  });
  assert.ok(realAarav);
  assert.equal(realAarav.profile?.fullName, 'Aarav Sharma');
});

test('19. APEX Smart Learning Check: Class 8 Mathematics EN + KN flow, progress persistence, skip-mastered & isolation', async () => {
  const apexMod = await import('../src/services/apexService.js');

  // Seed existing student A progress so we verify APEX never overwrites quizScores or completedChapterIds
  await prismaClient.studentProgress.upsert({
    where: { studentId: studentAId },
    create: {
      studentId: studentAId,
      completedChapterIds: ['math-1'],
      passedQuizChapterIds: ['math-1'],
      quizScores: { 'math-1': 92 },
    },
    update: {
      completedChapterIds: ['math-1'],
      passedQuizChapterIds: ['math-1'],
      quizScores: { 'math-1': 92 },
    },
  });

  apexMod.setApexLlmCaller(async ({ messages }) => {
    const sys = messages[0]?.content || '';
    const isKn = sys.includes('Kannada');
    if (sys.includes('3-part rubric')) {
      return {
        provider: 'ollama',
        model: 'qwen2.5:7b-instruct',
        content: JSON.stringify({
          conceptUnderstanding: 88,
          logicalReasoning: 84,
          realWorldApplication: 82,
          feedbackSummary: isKn
            ? 'ಚೆನ್ನಾಗಿದೆ! ಸಮೀಕರಣದ ಎರಡೂ ಬದಿಗಳನ್ನು ಸಮತೋಲನಗೊಳಿಸುವ ಹಂತವನ್ನು ನೀವು ಸ್ಪಷ್ಟವಾಗಿ ವಿವರಿಸಿದ್ದೀರಿ.'
            : 'Great work! You clearly explained balancing terms across the equals sign.',
          revisionNeeded: false,
          revisionReason: '',
          nextConceptSuggestion: 'Cross Multiplication',
        }),
        toolCalls: [],
        usage: { promptTokens: 40, completionTokens: 45, totalTokens: 85 },
        latencyMs: 5,
      };
    }
    return {
      provider: 'ollama',
      model: 'qwen2.5:7b-instruct',
      content: JSON.stringify({
        explanation: isKn
          ? 'ಸರಳ ರೇಖೀಯ ಸಮೀಕರಣದಲ್ಲಿ + ಸಂಖ್ಯೆ = ಚಿಹ್ನೆಯ ಇನ್ನೊಂದು ಬದಿಗೆ ಹೋದಾಗ - ಆಗುತ್ತದೆ.'
          : 'In a linear equation, moving a + term across the equals sign changes its sign to keep both sides balanced.',
        example: isKn
          ? 'ಉದಾಹರಣೆ: 3x - 5 = 16 ಆದಾಗ 3x = 21 ಆಗುತ್ತದೆ, ಆದ್ದರಿಂದ x = 7.'
          : 'Example: In 3x - 5 = 16, add 5 to both sides so 3x = 21 and x = 7.',
      }),
      toolCalls: [],
      usage: { promptTokens: 35, completionTokens: 35, totalTokens: 70 },
      latencyMs: 5,
    };
  });

  try {
    // 1. Start Quick Diagnosis on Class 8 Mathematics Ch. 2
    const startRes = await requestJson('/ai/apex/start', {
      method: 'POST',
      token: studentAToken,
      body: {
        subject: 'Mathematics',
        chapterId: 'math-2',
        chapter: 'Linear Equations in One Variable',
        availableTopics: ['Transposition Method', 'Cross Multiplication', 'Word Problem Modeling'],
        chapterQuiz: [
          {
            id: 'math2-q1',
            prompt: 'Solve: 3x - 5 = 16',
            options: ['x = 5', 'x = 7', 'x = 6', 'x = 21'],
            correctIndex: 1,
            explanation: '3x = 16 + 5 = 21 => x = 7.',
            topic: 'Transposition Method',
          },
        ],
        language: 'EN',
      },
    });
    assert.equal(startRes.status, 200);
    assert.equal(startRes.json.data.selectedConcept, 'Transposition Method');
    assert.ok(startRes.json.data.questions.length >= 1);

    const qList = startRes.json.data.questions as { id: string; correctIndex: number }[];
    const answerMap: Record<string, number> = {};
    for (const q of qList) {
      answerMap[q.id] = q.correctIndex;
    }

    // 2. Deterministic diagnosis grading + adaptive explanation
    const diagRes = await requestJson('/ai/apex/diagnose', {
      method: 'POST',
      token: studentAToken,
      body: {
        subject: 'Mathematics',
        chapterId: 'math-2',
        chapter: 'Linear Equations in One Variable',
        concept: 'Transposition Method',
        language: 'EN',
        questions: qList,
        answers: answerMap,
      },
    });
    assert.equal(diagRes.status, 200);
    assert.equal(diagRes.json.data.diagnosticScorePct, 100);
    assert.equal(diagRes.json.data.usedFallback, false);
    assert.ok(diagRes.json.data.adaptiveExplanation.includes('balanced'));

    // 3. Adaptive re-teaching in Kannada (KN)
    const reteachKn = await requestJson('/ai/apex/reteach', {
      method: 'POST',
      token: studentAToken,
      body: {
        subject: 'Mathematics',
        chapterId: 'math-2',
        chapter: 'Linear Equations in One Variable',
        concept: 'Transposition Method',
        language: 'KN',
        mode: 'example',
      },
    });
    assert.equal(reteachKn.status, 200);
    assert.equal(reteachKn.json.data.language, 'KN');
    assert.ok(reteachKn.json.data.explanation.includes('ಸಮೀಕರಣ'));

    // 4. Deep Understanding Evaluation + Progress Save + Recommendations
    const evalRes = await requestJson('/ai/apex/evaluate', {
      method: 'POST',
      token: studentAToken,
      body: {
        subject: 'Mathematics',
        chapterId: 'math-2',
        chapter: 'Linear Equations in One Variable',
        concept: 'Transposition Method',
        language: 'EN',
        diagnosticScorePct: 100,
        diagnosticCorrect: qList.length,
        diagnosticTotal: qList.length,
        studentExplanation:
          'Because both LHS and RHS must stay balanced, shifting +5 across = becomes -5 and lets us solve for x step by step.',
        realWorldExample: 'Like removing 5 grams from both pans of a weighing scale at a shop.',
        availableTopics: ['Transposition Method', 'Cross Multiplication', 'Word Problem Modeling'],
      },
    });
    assert.equal(evalRes.status, 200);
    assert.equal(evalRes.json.data.record.status, 'MASTERED');
    assert.ok(evalRes.json.data.record.overallMasteryPct >= 75);
    assert.ok(evalRes.json.data.record.nextReviewAt);
    assert.equal(evalRes.json.data.nextConceptSuggestion, 'Cross Multiplication');
    assert.ok(evalRes.json.data.recommendedPracticeQuestions.length >= 1);

    // 5. History persisted cleanly inside StudentProgress without touching quizScores or completedChapterIds
    const histRes = await requestJson('/ai/apex/history?subject=Mathematics&chapterId=math-2', {
      token: studentAToken,
    });
    assert.equal(histRes.status, 200);
    assert.equal(histRes.json.data.summary.masteredCount, 1);

    const progAfter = await prismaClient.studentProgress.findUniqueOrThrow({
      where: { studentId: studentAId },
    });
    assert.deepEqual(progAfter.completedChapterIds, ['math-1']);
    assert.deepEqual(progAfter.passedQuizChapterIds, ['math-1']);
    assert.deepEqual(progAfter.quizScores, { 'math-1': 92 });

    // 6. Subsequent start skips already-mastered 'Transposition Method' -> selects 'Cross Multiplication'
    const nextStart = await requestJson('/ai/apex/start', {
      method: 'POST',
      token: studentAToken,
      body: {
        subject: 'Mathematics',
        chapterId: 'math-2',
        chapter: 'Linear Equations in One Variable',
        availableTopics: ['Transposition Method', 'Cross Multiplication', 'Word Problem Modeling'],
        language: 'EN',
      },
    });
    assert.equal(nextStart.status, 200);
    assert.equal(nextStart.json.data.selectedConcept, 'Cross Multiplication');
    assert.ok(nextStart.json.data.skipAlreadyMasteredNote);

    // 7. Student B history remains isolated
    const histB = await requestJson('/ai/apex/history', { token: studentBToken });
    assert.equal(histB.status, 200);
    assert.equal(histB.json.data.items.length, 0);
  } finally {
    apexMod.setApexLlmCaller();
  }
});

test('20. APEX Smart Learning Check: Offline/LLM fallback stays deterministic, bilingual, and non-judgmental', async () => {
  const apexMod = await import('../src/services/apexService.js');
  apexMod.setApexLlmCaller(async () => {
    throw new Error('Ollama unreachable during fallback test');
  });

  try {
    const diagFallback = await requestJson('/ai/apex/diagnose', {
      method: 'POST',
      token: studentBToken,
      body: {
        subject: 'Mathematics',
        chapterId: 'math-2',
        chapter: 'Linear Equations in One Variable',
        concept: 'Cross Multiplication',
        language: 'KN',
        questions: [
          {
            id: 'q-cross',
            prompt: 'Cross multiply a/b = c/d',
            options: ['ad = bc', 'ac = bd'],
            correctIndex: 0,
            explanation: 'Multiply diagonally across equals.',
            topic: 'Cross Multiplication',
          },
        ],
        answers: { 'q-cross': 1 },
      },
    });
    assert.equal(diagFallback.status, 200);
    assert.equal(diagFallback.json.data.diagnosticScorePct, 0);
    assert.equal(diagFallback.json.data.usedFallback, true);
    assert.ok(diagFallback.json.data.prerequisiteGaps.includes('Cross Multiplication'));

    const evalFallback = await requestJson('/ai/apex/evaluate', {
      method: 'POST',
      token: studentBToken,
      body: {
        subject: 'Mathematics',
        chapterId: 'math-2',
        chapter: 'Linear Equations in One Variable',
        concept: 'Cross Multiplication',
        language: 'EN',
        diagnosticScorePct: 0,
        diagnosticCorrect: 0,
        diagnosticTotal: 1,
        studentExplanation: 'We multiply numerator with opposite denominator.',
        realWorldExample: '',
        availableTopics: ['Cross Multiplication', 'Word Problem Modeling'],
      },
    });
    assert.equal(evalFallback.status, 200);
    assert.equal(evalFallback.json.data.usedFallback, true);
    assert.ok(evalFallback.json.data.record.overallMasteryPct < 75);
    assert.equal(evalFallback.json.data.record.revisionRecommended, true);
  } finally {
    apexMod.setApexLlmCaller();
  }
});
