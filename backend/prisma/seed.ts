import { initializeDatabase, prisma, closeDatabase } from '../src/database/prismaClient.js';
import { hashPassword } from '../src/utils/password.js';
import { ingestCurriculumDocument } from '../src/services/ragIngestionService.js';
import { logger } from '../src/config/logger.js';
import { EARLY_CARDS, MORAL_STORIES } from '../../src/data/earlyData.ts';
import { ALL_SCHOOL_QUESTIONS } from '../../src/data/schoolQuestionBanks.ts';
import {
  LEARNING_RESOURCES,
  PUC_CAREERS,
  PUC_MOCK_EXAM_QUESTIONS,
  PUC_PRACTICAL_LABS,
  PUC_SUBJECTS,
  SCHOOL_SUBJECTS,
} from '../../src/data/curriculumData.ts';

const STAGES = [
  { code: 'early', name: 'Nursery to Class 5', description: 'Early Foundation Stage', sortOrder: 1 },
  { code: 'school', name: 'Class 6 to Class 10', description: 'Middle & High School Stage', sortOrder: 2 },
  { code: 'puc', name: 'PUC (1st & 2nd PUC)', description: 'Pre-University Stage', sortOrder: 3 },
];

const CLASSES_LIST: { stageCode: string; name: string; sortOrder: number }[] = [
  { stageCode: 'early', name: 'Nursery', sortOrder: 1 },
  { stageCode: 'early', name: 'LKG', sortOrder: 2 },
  { stageCode: 'early', name: 'UKG', sortOrder: 3 },
  { stageCode: 'early', name: 'Class 1', sortOrder: 4 },
  { stageCode: 'early', name: 'Class 2', sortOrder: 5 },
  { stageCode: 'early', name: 'Class 3', sortOrder: 6 },
  { stageCode: 'early', name: 'Class 4', sortOrder: 7 },
  { stageCode: 'early', name: 'Class 5', sortOrder: 8 },
  { stageCode: 'school', name: 'Class 6', sortOrder: 9 },
  { stageCode: 'school', name: 'Class 7', sortOrder: 10 },
  { stageCode: 'school', name: 'Class 8', sortOrder: 11 },
  { stageCode: 'school', name: 'Class 9', sortOrder: 12 },
  { stageCode: 'school', name: 'Class 10', sortOrder: 13 },
  { stageCode: 'puc', name: '1st PUC', sortOrder: 14 },
  { stageCode: 'puc', name: '2nd PUC', sortOrder: 15 },
];

const BOARDS = [
  { code: 'CBSE', name: 'CBSE' },
  { code: 'KSEAB', name: 'Karnataka State Board' },
  { code: 'ICSE', name: 'ICSE' },
  { code: 'OTHER', name: 'Other' },
];

const STREAMS = [
  { code: 'Science', name: 'Science (PCMB / PCMC)' },
  { code: 'Commerce', name: 'Commerce' },
  { code: 'Arts / Humanities', name: 'Arts / Humanities' },
];

export async function runSeed(options: { closeAfter?: boolean } = {}): Promise<void> {
  await initializeDatabase();
  logger.info('Starting ANVIKSHA database + pgvector RAG seed...');

  // 1. Academic Stages, Classes, Boards, Streams
  const stageMap = new Map<string, string>();
  for (const s of STAGES) {
    const row = await prisma.educationStage.upsert({
      where: { code: s.code },
      create: s,
      update: { name: s.name, description: s.description, sortOrder: s.sortOrder },
    });
    stageMap.set(s.code, row.id);
  }

  const classMap = new Map<string, string>();
  for (const c of CLASSES_LIST) {
    const stageId = stageMap.get(c.stageCode)!;
    const row = await prisma.class.upsert({
      where: { name: c.name },
      create: { stageId, name: c.name, sortOrder: c.sortOrder },
      update: { stageId, sortOrder: c.sortOrder },
    });
    classMap.set(c.name, row.id);
  }

  for (const b of BOARDS) {
    await prisma.board.upsert({
      where: { code: b.code },
      create: b,
      update: { name: b.name },
    });
  }

  const streamMap = new Map<string, string>();
  for (const st of STREAMS) {
    const row = await prisma.stream.upsert({
      where: { code: st.code },
      create: st,
      update: { name: st.name },
    });
    streamMap.set(st.code, row.id);
  }

  // 2. Subjects, Chapters & Topics (School + PUC)
  const schoolSubjectByName = new Map<string, string>();
  const pucSubjectByName = new Map<string, string>();
  const chapterByTitleAndSubject = new Map<string, string>();

  const upsertCurriculumSubjects = async (
    subjectsList: typeof SCHOOL_SUBJECTS,
    stageCode: 'school' | 'puc',
    targetMap: Map<string, string>
  ) => {
    const stageId = stageMap.get(stageCode)!;
    for (const s of subjectsList) {
      const streamId = s.stream ? streamMap.get(s.stream) ?? null : null;
      const subjRow = await prisma.subject.upsert({
        where: { slug: s.id },
        create: {
          slug: s.id,
          stageId,
          streamId,
          name: s.name,
          description: s.description,
          icon: s.icon,
          color: s.color,
        },
        update: {
          stageId,
          streamId,
          name: s.name,
          description: s.description,
          icon: s.icon,
          color: s.color,
        },
      });
      targetMap.set(s.name, subjRow.id);

      for (const ch of s.chapters) {
        const chRow = await prisma.chapter.upsert({
          where: { slug: ch.id },
          create: {
            slug: ch.id,
            subjectId: subjRow.id,
            number: ch.number,
            title: ch.title,
            subBranch: ch.subBranch ?? null,
            summary: ch.summary,
            duration: ch.duration,
            textbookRef: ch.textbookRef ?? null,
            objectives: ch.learningObjectives ?? [],
            keyConcepts: ch.keyFormulaOrConcept ?? [],
          },
          update: {
            subjectId: subjRow.id,
            number: ch.number,
            title: ch.title,
            subBranch: ch.subBranch ?? null,
            summary: ch.summary,
            duration: ch.duration,
            textbookRef: ch.textbookRef ?? null,
            objectives: ch.learningObjectives ?? [],
            keyConcepts: ch.keyFormulaOrConcept ?? [],
          },
        });
        chapterByTitleAndSubject.set(`${stageCode}:${s.name}:${ch.title}`, chRow.id);

        for (let idx = 0; idx < ch.topics.length; idx++) {
          const topicName = ch.topics[idx];
          await prisma.topic.upsert({
            where: { chapterId_name: { chapterId: chRow.id, name: topicName } },
            create: { chapterId: chRow.id, name: topicName, sortOrder: idx + 1 },
            update: { sortOrder: idx + 1 },
          });
        }

        // Ingest chapter syllabus document into pgvector RAG
        const defs = (ch.summaryData?.definitions || [])
          .map((d) => `${d.term}: ${d.meaning}`)
          .join('\n');
        const formulas = [
          ...(ch.keyFormulaOrConcept || []),
          ...(ch.summaryData?.formulas || []),
        ].join('\n');
        const revision = [
          ...(ch.summaryData?.mainPoints || []),
          ...(ch.summaryData?.examRevisionNotes || []),
        ].join('\n');

        const docText = [
          `Subject: ${s.name}`,
          s.stream ? `Stream: ${s.stream}` : '',
          `Chapter ${ch.number}: ${ch.title}`,
          ch.textbookRef ? `Reference: ${ch.textbookRef}` : '',
          `Topics Covered: ${ch.topics.join(', ')}`,
          `Summary: ${ch.summary}`,
          ch.summaryData?.overview ? `Overview: ${ch.summaryData.overview}` : '',
          defs ? `Key Definitions:\n${defs}` : '',
          formulas ? `Formulas & Principles:\n${formulas}` : '',
          revision ? `Exam Revision Notes:\n${revision}` : '',
        ]
          .filter(Boolean)
          .join('\n\n');

        await ingestCurriculumDocument({
          sourceKey: `chapter-${stageCode}-${ch.id}`,
          title: `${s.name} Ch.${ch.number}: ${ch.title}`,
          sourceType: 'chapter_summary',
          educationStage: stageCode,
          classLevel: null,
          board: stageCode === 'puc' ? 'Karnataka State Board' : 'CBSE',
          stream: s.stream ?? null,
          subject: s.name,
          chapter: ch.title,
          topic: ch.topics[0] ?? null,
          language: s.name.includes('ಕನ್ನಡ') ? 'Kannada' : s.name.includes('हिन्दी') ? 'Hindi' : 'English',
          content: docText,
        });
      }
    }
  };

  await upsertCurriculumSubjects(SCHOOL_SUBJECTS, 'school', schoolSubjectByName);
  await upsertCurriculumSubjects(PUC_SUBJECTS, 'puc', pucSubjectByName);

  // 3. Seed Early Stage Learning Activities, Rhymes & Ingest into Early RAG
  for (const card of EARLY_CARDS) {
    await prisma.learningActivity.upsert({
      where: { externalId: card.id },
      create: {
        externalId: card.id,
        title: card.title,
        category: card.category,
        subtitle: card.subtitle,
        classGroups: card.classGroups,
        starsReward: card.starsReward,
        duration: card.duration,
        slidesJson: card.slides as unknown as object,
      },
      update: {
        title: card.title,
        category: card.category,
        subtitle: card.subtitle,
        classGroups: card.classGroups,
        starsReward: card.starsReward,
        duration: card.duration,
        slidesJson: card.slides as unknown as object,
      },
    });

    if (card.category === 'Rhymes') {
      await prisma.nurseryRhyme.upsert({
        where: { externalId: card.id },
        create: {
          externalId: card.id,
          title: card.title,
          subtitle: card.subtitle,
          classGroups: card.classGroups,
          lyricsJson: card.slides as unknown as object,
          starsReward: card.starsReward,
        },
        update: {
          title: card.title,
          subtitle: card.subtitle,
          classGroups: card.classGroups,
          lyricsJson: card.slides as unknown as object,
          starsReward: card.starsReward,
        },
      });
    }

    const slideContent = card.slides
      .map((sl) => `${sl.title}: ${sl.text} (Highlight: ${sl.highlightWord})`)
      .join('\n');

    await ingestCurriculumDocument({
      sourceKey: `early-${card.id}`,
      title: `${card.title} (${card.category})`,
      sourceType: 'early_card',
      educationStage: 'early',
      classLevel: null,
      board: 'CBSE',
      subject: card.category,
      chapter: card.title,
      language: card.category.includes('Kannada') ? 'Kannada' : 'English',
      content: `${card.title}\n${card.subtitle}\nClasses: ${card.classGroups.join(', ')}\n\n${slideContent}`,
    });
  }

  // 4. Moral Stories into RAG
  for (const story of MORAL_STORIES) {
    const scenesTxt = story.scenes.map((sc, i) => `Scene ${i + 1}: ${sc.caption} — ${sc.narration}`).join('\n');
    await ingestCurriculumDocument({
      sourceKey: `story-${story.id}`,
      title: `Moral Story: ${story.title}`,
      sourceType: 'moral_story',
      educationStage: 'early',
      classLevel: null,
      subject: 'Stories',
      chapter: story.title,
      language: story.language,
      content: `${story.title}\nDescription: ${story.description}\nMoral: ${story.moral}\n\n${scenesTxt}`,
    });
  }

  // 5. PUC Career Guides & Practical Labs into RAG
  for (const cg of PUC_CAREERS) {
    await ingestCurriculumDocument({
      sourceKey: `career-${cg.id}`,
      title: `Career Guide: ${cg.title}`,
      sourceType: 'career_guide',
      educationStage: 'puc',
      classLevel: null,
      stream: cg.stream || 'All Streams',
      subject: 'Career Guidance',
      chapter: cg.category,
      content: `${cg.title}\nCategory: ${cg.category}\nRequired Subjects: ${cg.requiredSubjects}\nEligibility: ${cg.eligibility}\nEntrance Exams: ${cg.entranceExams.join(', ')}\nOverview: ${cg.overview}`,
    });
  }

  for (const lab of PUC_PRACTICAL_LABS) {
    await ingestCurriculumDocument({
      sourceKey: `lab-${lab.id}`,
      title: `PUC Practical: ${lab.title}`,
      sourceType: 'practical_lab',
      educationStage: 'puc',
      classLevel: null,
      stream: lab.stream,
      subject: lab.subject,
      chapter: lab.title,
      content: `${lab.title} (${lab.stream} - ${lab.subject})\nEquipment: ${lab.equipment.join(', ')}\nProcedure:\n${lab.procedure.join('\n')}\nObservations: ${lab.observations}\nConclusion: ${lab.conclusion}`,
    });
  }

  // 5b. Per-Class Concept Digests (Classes 6-10) & Bilingual Kannada Science/Math Guides into RAG
  const groupedDigest = new Map<string, typeof ALL_SCHOOL_QUESTIONS>();
  for (const q of ALL_SCHOOL_QUESTIONS) {
    const k = `${q.classLevel}|${q.subject}`;
    const list = groupedDigest.get(k) || [];
    list.push(q);
    groupedDigest.set(k, list);
  }
  for (const [key, items] of groupedDigest.entries()) {
    const [clsLevel, subjName] = key.split('|');
    const slug = `${clsLevel}-${subjName}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const summaryText = items
      .slice(0, 12)
      .map((item) => `• ${item.chapter} (${item.topic}): ${item.explanation}`)
      .join('\n');
    await ingestCurriculumDocument({
      sourceKey: `syllabus-digest-${slug}`,
      title: `${clsLevel} ${subjName} Syllabus Concepts & Solutions Guide`,
      sourceType: 'chapter_summary',
      educationStage: 'school',
      classLevel: clsLevel,
      board: 'CBSE',
      subject: subjName,
      chapter: `${clsLevel} ${subjName} Core Concepts`,
      language: subjName.includes('ಕನ್ನಡ') ? 'Kannada' : subjName.includes('हिन्दी') ? 'Hindi' : 'English',
      content: `${clsLevel} ${subjName} Key Concepts:\n${summaryText}`,
    });
  }

  const kannadaGuides = [
    {
      sourceKey: 'kn-c8-science-force-pressure',
      title: '8ನೇ ತರಗತಿ ವಿಜ್ಞಾನ: ಬಲ, ಒತ್ತಡ ಮತ್ತು ವಾತಾವರಣದ ಒತ್ತಡ (Force & Pressure)',
      classLevel: 'Class 8',
      subject: 'Science',
      chapter: 'Force, Pressure & Laws of Motion',
      content:
        'ಬಲ (Force): ವಸ್ತುವನ್ನು ತಳ್ಳುವುದು ಅಥವಾ ಎಳೆಯುವುದನ್ನು ಬಲ ಎನ್ನುತ್ತಾರೆ. ಬಲದ SI ಏಕಮಾನ ನ್ಯೂಟನ್ (N). ಒತ್ತಡ (Pressure) = ಬಲ / ವಿಸ್ತೀರ್ಣ (P = F / A). ದ್ರವದ ಒತ್ತಡ ಆಳ ಹೆಚ್ಚಾದಂತೆ ಹೆಚ್ಚುತ್ತದೆ, ಆದ್ದರಿಂದ ಅಣೆಕಟ್ಟಿನ ಕೆಳಭಾಗದ ಗೋಡೆಗಳನ್ನು ದಪ್ಪವಾಗಿ ನಿರ್ಮಿಸುತ್ತಾರೆ. ವಾತಾವರಣದ ಒತ್ತಡ (Atmospheric Pressure) ಸುತ್ತಲಿನ ಗಾಳಿಯ ತೂಕದಿಂದ ಉಂಟಾಗುತ್ತದೆ; ರಬ್ಬರ್ ಸಕ್ಷನ್ ಕಪ್ ಗಾಜಿಗೆ ಗಟ್ಟಿಯಾಗಿ ಅಂಟಿಕೊಳ್ಳಲು ಹೊರಗಿನ ವಾತಾವರಣದ ಒತ್ತಡವೇ ಕಾರಣ.',
    },
    {
      sourceKey: 'kn-c8-science-friction-light',
      title: '8ನೇ ತರಗತಿ ವಿಜ್ಞಾನ: ಘರ್ಷಣೆ, ಶಬ್ದ ಮತ್ತು ಬೆಳಕು (Friction, Sound & Light)',
      classLevel: 'Class 8',
      subject: 'Science',
      chapter: 'Sound, Light & Friction',
      content:
        'ಘರ್ಷಣೆ (Friction): ಎರಡು ಮೇಲ್ಮೈಗಳ ನಡುವಿನ ಸಾಪೇಕ್ಷ ಚಲನೆಯನ್ನು ತಡೆಯುವ ಬಲವೇ ಘರ್ಷಣೆ. ಬಾಲ್ ಬೇರಿಂಗ್‌ಗಳು ಜಾರುವ ಘರ್ಷಣೆಯನ್ನು ಕಡಿಮೆ ಉರುಳುವ ಘರ್ಷಣೆಯಾಗಿ ಬದಲಾಯಿಸುತ್ತವೆ. ಶಬ್ದ (Sound): ಕಂಪನಗಳಿಂದ ಶಬ್ದ ಹುಟ್ಟುತ್ತದೆ; ಮಾನವ ಕಿವಿಗೆ 20 Hz ನಿಂದ 20,000 Hz ಕಂಪನಾಂಕದ ಶಬ್ದ ಕೇಳಿಸುತ್ತದೆ. ಬೆಳಕು (Light): ಪತನ ಕೋನವು ಪ್ರತಿಫಲನ ಕೋನಕ್ಕೆ ಸಮನಾಗಿರುತ್ತದೆ (∠i = ∠r).',
    },
    {
      sourceKey: 'kn-c8-math-equations',
      title: '8ನೇ ತರಗತಿ ಗಣಿತ: ರೇಖಾತ್ಮಕ ಸಮೀಕರಣಗಳು ಮತ್ತು ಭಾಗಲಬ್ಧ ಸಂಖ್ಯೆಗಳು (Mathematics)',
      classLevel: 'Class 8',
      subject: 'Mathematics',
      chapter: 'Linear Equations in One Variable',
      content:
        'ಭಾಗಲಬ್ಧ ಸಂಖ್ಯೆಗಳು (Rational Numbers): p/q (q ≠ 0) ರೂಪದಲ್ಲಿರುವ ಸಂಖ್ಯೆಗಳು. ವಿತರಣಾ ನಿಯಮ (Distributive Property): a(b + c) = ab + ac. ರೇಖಾತ್ಮಕ ಸಮೀಕರಣಗಳು (Linear Equations): ಒಂದೇ ಚರಾಕ್ಷರವಿರುವ 2x + 5 = 15 ಸಮೀಕರಣವನ್ನು ಬಿಡಿಸಲು ಎರಡೂ ಬದಿಯಿಂದ 5 ಕಳೆದು ನಂತರ 2 ರಿಂದ ಭಾಗಿಸಿದರೆ x = 5 ದೊರೆಯುತ್ತದೆ.',
    },
  ];
  for (const kg of kannadaGuides) {
    await ingestCurriculumDocument({
      sourceKey: kg.sourceKey,
      title: kg.title,
      sourceType: 'chapter_summary',
      educationStage: 'school',
      classLevel: kg.classLevel,
      board: 'Karnataka State Board',
      subject: kg.subject,
      chapter: kg.chapter,
      language: 'Kannada',
      content: kg.content,
    });
  }

  // 6. Learning Resources
  for (const res of LEARNING_RESOURCES) {
    await prisma.learningResource.upsert({
      where: { externalId: res.id },
      create: {
        externalId: res.id,
        title: res.title,
        subjectName: res.subject,
        chapterTitle: res.chapter,
        topicName: res.topic,
        resourceType: res.type,
        stageLevel: res.level,
        durationOrSize: res.durationOrSize,
        summary: res.summary,
      },
      update: {
        title: res.title,
        subjectName: res.subject,
        chapterTitle: res.chapter,
        topicName: res.topic,
        resourceType: res.type,
        stageLevel: res.level,
        durationOrSize: res.durationOrSize,
        summary: res.summary,
      },
    });
  }

  // 7. Seed 900 Class 6-10 Questions + PracticeSets + Quizzes + MockTests
  const existingSchoolQCount = await prisma.question.count({ where: { stageCode: 'school' } });
  if (existingSchoolQCount < ALL_SCHOOL_QUESTIONS.length) {
    const classSubjectPairs = new Set<string>();
    for (const q of ALL_SCHOOL_QUESTIONS) {
      const subjectId = schoolSubjectByName.get(q.subject);
      if (!subjectId) continue;
      classSubjectPairs.add(`${q.classLevel}|${q.subject}|${subjectId}`);

      const createdQ = await prisma.question.upsert({
        where: { externalCode: q.id },
        create: {
          externalCode: q.id,
          bankMode: q.bank,
          stageCode: 'school',
          classId: classMap.get(q.classLevel) ?? null,
          classLabel: q.classLevel,
          subjectId,
          subjectName: q.subject,
          topicName: q.topic,
          difficulty: q.difficulty,
          prompt: q.question,
        },
        update: {
          bankMode: q.bank,
          classLabel: q.classLevel,
          subjectId,
          subjectName: q.subject,
          topicName: q.topic,
          difficulty: q.difficulty,
          prompt: q.question,
        },
      });

      for (let i = 0; i < q.options.length; i++) {
        await prisma.answerOption.upsert({
          where: { questionId_optionIndex: { questionId: createdQ.id, optionIndex: i } },
          create: {
            questionId: createdQ.id,
            optionIndex: i,
            optionText: q.options[i],
            isCorrect: i === q.correctIndex,
          },
          update: {
            optionText: q.options[i],
            isCorrect: i === q.correctIndex,
          },
        });
      }

      await prisma.questionExplanation.upsert({
        where: { questionId: createdQ.id },
        create: { questionId: createdQ.id, text: q.explanation },
        update: { text: q.explanation },
      });
    }

    for (const pair of classSubjectPairs) {
      const [clsLabel, subjName, subjId] = pair.split('|');
      const codeSlug = `${clsLabel}-${subjName}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await prisma.practiceSet.upsert({
        where: { code: `prac-${codeSlug}` },
        create: {
          code: `prac-${codeSlug}`,
          title: `${clsLabel} ${subjName} Practice Set`,
          classLabel: clsLabel,
          subjectId: subjId,
        },
        update: { title: `${clsLabel} ${subjName} Practice Set` },
      });
      await prisma.quiz.upsert({
        where: { code: `quiz-${codeSlug}` },
        create: {
          code: `quiz-${codeSlug}`,
          title: `${clsLabel} ${subjName} Topic Quiz`,
          classLabel: clsLabel,
          subjectId: subjId,
        },
        update: { title: `${clsLabel} ${subjName} Topic Quiz` },
      });
      await prisma.mockTest.upsert({
        where: { code: `mock-${codeSlug}` },
        create: {
          code: `mock-${codeSlug}`,
          title: `${clsLabel} ${subjName} Mock Examination`,
          classLabel: clsLabel,
          subjectId: subjId,
        },
        update: { title: `${clsLabel} ${subjName} Mock Examination` },
      });
    }
  }

  // 8. Seed 48 PUC OMR Exam Questions & Stream OMRTests
  const omrConfigs = [
    { code: 'omr-science-pcmb', title: 'PUC Science (PCMB) OMR Mock Test', stream: 'Science', combo: 'PCMB' },
    { code: 'omr-science-pcmc', title: 'PUC Science (PCMC) OMR Mock Test', stream: 'Science', combo: 'PCMC' },
    { code: 'omr-commerce', title: 'PUC Commerce OMR Mock Test', stream: 'Commerce', combo: null },
    { code: 'omr-arts', title: 'PUC Arts / Humanities OMR Mock Test', stream: 'Arts / Humanities', combo: null },
  ];

  const omrTestIds = new Map<string, string>();
  for (const cfg of omrConfigs) {
    const t = await prisma.oMRTest.upsert({
      where: { code: cfg.code },
      create: {
        code: cfg.code,
        title: cfg.title,
        stream: cfg.stream,
        scienceCombo: cfg.combo,
      },
      update: { title: cfg.title },
    });
    omrTestIds.set(cfg.code, t.id);
  }

  const orderTracker: Record<string, number> = {};
  for (const pq of PUC_MOCK_EXAM_QUESTIONS) {
    const subjectId = pucSubjectByName.get(pq.subject) ?? Array.from(pucSubjectByName.values())[0];
    const qRow = await prisma.question.upsert({
      where: { externalCode: pq.id },
      create: {
        externalCode: pq.id,
        bankMode: 'omr',
        stageCode: 'puc',
        classId: classMap.get('2nd PUC') ?? null,
        classLabel: '2nd PUC',
        subjectId,
        subjectName: pq.subject,
        topicName: pq.stream,
        difficulty: 'Medium',
        prompt: pq.question,
      },
      update: {
        prompt: pq.question,
        subjectName: pq.subject,
      },
    });

    for (let i = 0; i < pq.options.length; i++) {
      await prisma.answerOption.upsert({
        where: { questionId_optionIndex: { questionId: qRow.id, optionIndex: i } },
        create: {
          questionId: qRow.id,
          optionIndex: i,
          optionText: pq.options[i],
          isCorrect: i === pq.correctIndex,
        },
        update: {
          optionText: pq.options[i],
          isCorrect: i === pq.correctIndex,
        },
      });
    }

    await prisma.questionExplanation.upsert({
      where: { questionId: qRow.id },
      create: { questionId: qRow.id, text: pq.explanation },
      update: { text: pq.explanation },
    });

    const targetTests: string[] = [];
    if (pq.stream === 'Science') {
      if (pq.subject !== 'Computer Science') targetTests.push('omr-science-pcmb');
      if (pq.subject !== 'Biology') targetTests.push('omr-science-pcmc');
    } else if (pq.stream === 'Commerce') {
      targetTests.push('omr-commerce');
    } else {
      targetTests.push('omr-arts');
    }

    for (const tCode of targetTests) {
      const omrTestId = omrTestIds.get(tCode)!;
      orderTracker[tCode] = (orderTracker[tCode] || 0) + 1;
      await prisma.oMRQuestion.upsert({
        where: { omrTestId_questionId: { omrTestId, questionId: qRow.id } },
        create: { omrTestId, questionId: qRow.id, orderIndex: orderTracker[tCode] },
        update: {},
      });
    }
  }

  // 9. Demo Student Account (matches existing Student Portal login email/password)
  const demoEmail = 'aarav.student@anviksha.edu.in';
  const existingDemo = await prisma.student.findUnique({ where: { email: demoEmail } });
  if (!existingDemo) {
    const passHash = await hashPassword('Anviksha@123');
    const createdStudent = await prisma.student.create({
      data: {
        email: demoEmail,
        passwordHash: passHash,
        role: 'student',
        profile: {
          create: {
            fullName: 'Aarav Sharma',
            ageOrDob: '2012-06-15',
            isUnder18: true,
            xp: 1240,
            stars: 48,
            streakDays: 7,
            dailyStars: 6,
            weeklyStars: 24,
            lastRewardOn: new Date().toISOString().slice(0, 10),
          },
        },
        preferences: {
          create: {
            educationStage: 'school',
            classLevel: 'Class 8',
            board: 'CBSE',
            stream: 'Science',
            scienceCombo: 'PCMB',
            preferredLanguage: 'English',
            onboarded: true,
          },
        },
        guardianConsent: {
          create: {
            guardianAssisted: true,
            guardianName: 'Meera Sharma',
            guardianRelation: 'Mother',
            guardianContact: 'meera.guardian@anviksha.edu.in',
            consentAccepted: true,
            consentedAt: new Date(),
          },
        },
        progress: {
          create: {
            completedEarlyIds: ['e-nur-1'],
            completedChapterIds: ['math-1'],
            passedQuizChapterIds: [],
            passedRoadmapKeys: [],
            earnedBadgeIds: ['badge-first-spark', 'badge-star-hunter', 'badge-streak-hero'],
            bookmarkedResourceIds: ['res-1', 'res-4'],
            quizScores: {},
            weeklyProgress: [
              { day: 'Mon', studyMinutes: 42, chaptersCompleted: 1, progressScore: 68 },
              { day: 'Tue', studyMinutes: 55, chaptersCompleted: 1, progressScore: 74 },
              { day: 'Wed', studyMinutes: 35, chaptersCompleted: 0, progressScore: 71 },
              { day: 'Thu', studyMinutes: 64, chaptersCompleted: 2, progressScore: 82 },
              { day: 'Fri', studyMinutes: 48, chaptersCompleted: 1, progressScore: 85 },
              { day: 'Sat', studyMinutes: 70, chaptersCompleted: 2, progressScore: 91 },
              { day: 'Sun', studyMinutes: 30, chaptersCompleted: 1, progressScore: 93 },
            ],
            autoGameInviteCount: 0,
            totalStudySeconds: 6120,
          },
        },
      },
    });

    await prisma.studentTask.createMany({
      data: [
        {
          studentId: createdStudent.id,
          title: 'Revise Linear Equations Ex 2.2',
          subject: 'Mathematics',
          due: 'Today, 5:00 PM',
          completed: true,
        },
        {
          studentId: createdStudent.id,
          title: 'Complete Force & Pressure Quiz',
          subject: 'Science',
          due: 'Today, 7:00 PM',
          completed: false,
        },
      ],
    });

    const todayIso = new Date().toISOString().slice(0, 10);
    await prisma.studentCalendarEvent.createMany({
      data: [
        {
          studentId: createdStudent.id,
          date: todayIso,
          title: 'Complete Rational Numbers Mind Map',
          eventType: 'study',
          subject: 'Mathematics',
          completed: false,
        },
      ],
    });
  }

  const totalDocs = await prisma.curriculumDocument.count();
  const totalChunks = await prisma.documentChunk.count();
  const totalQuestions = await prisma.question.count();
  logger.info('ANVIKSHA database seed complete', {
    totalQuestions,
    totalDocs,
    totalChunks,
  });

  if (options.closeAfter) {
    await closeDatabase();
  }
}

const isCli = process.argv[1] && process.argv[1].includes('seed');
if (isCli) {
  runSeed({ closeAfter: true }).catch(async (err) => {
    logger.error('Seed failed', { error: err instanceof Error ? err.message : String(err) });
    await closeDatabase();
    process.exit(1);
  });
}
