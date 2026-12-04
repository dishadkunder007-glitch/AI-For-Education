import { ClassLevel, EducationCategory, PucStream } from '../types';
import { MORAL_STORIES } from './earlyData';

export interface DailyQuestionItem {
  id: string;
  subject: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hint: string;
}

export interface DailyGkItem {
  id: string;
  fact: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface DailyMoralSpotlight {
  id: string;
  title: string;
  summary: string;
  moral: string;
  emoji: string;
  language?: string;
}

export function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getDayNumber(dateStr = getTodayKey()): number {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return 1;
  return parts[0] * 372 + parts[1] * 31 + parts[2];
}

function hashOffset(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) % 997;
  }
  return h;
}

const PRE_PRIMARY_DAILY_QUESTIONS: DailyQuestionItem[] = [
  {
    id: 'ppq-1',
    subject: 'Colours & Shapes',
    question: 'Which bright shape has 3 straight sides like a yummy slice of pizza?',
    options: ['Triangle 🔺', 'Circle 🟡', 'Square 🟦'],
    correctIndex: 0,
    explanation: 'A triangle always has 3 sides and 3 corners!',
    hint: 'Count the corners: 1, 2, 3!',
  },
  {
    id: 'ppq-2',
    subject: 'Counting 1–5',
    question: 'Count the stars: ⭐ ⭐ ⭐ ⭐. How many glowing stars are there?',
    options: ['3 Stars', '4 Stars', '5 Stars'],
    correctIndex: 1,
    explanation: '1, 2, 3, 4 — four glowing stars!',
    hint: 'Touch each star gently as you count!',
  },
  {
    id: 'ppq-3',
    subject: 'Alphabet Sounds',
    question: 'Which animal begins with the sound "L" (Luh)?',
    options: ['Lion 🦁', 'Cat 🐱', 'Duck 🦆'],
    correctIndex: 0,
    explanation: 'L is for Lion! Sheru Bhai is a friendly Lion!',
    hint: 'Say the word aloud: Luh-Luh-Lion!',
  },
];

const PRIMARY_DAILY_QUESTIONS: DailyQuestionItem[] = [
  {
    id: 'edq-2',
    subject: 'Class 1–5 Math',
    question: 'If Sheru Bhai has 14 mangoes and shares 5 with friends, how many are left?',
    options: ['8 Mangoes', '9 Mangoes', '10 Mangoes'],
    correctIndex: 1,
    explanation: '14 − 5 = 9 sweet mangoes left!',
    hint: 'Count backwards 5 steps from 14!',
  },
  {
    id: 'edq-3',
    subject: 'English Phonics',
    question: 'Which describing word completes: "The peacock has ___ feathers"?',
    options: ['colourful', 'running', 'quietly'],
    correctIndex: 0,
    explanation: '"Colourful" is an adjective describing the feathers!',
    hint: 'Pick the word that describes how the feathers look.',
  },
  {
    id: 'edq-4',
    subject: 'Nature & EVS',
    question: 'Which part of a green plant absorbs water and minerals from the soil?',
    options: ['Roots 🌱', 'Flower 🌸', 'Stem 🌿'],
    correctIndex: 0,
    explanation: 'Roots anchor the plant and absorb water from underground!',
    hint: 'It grows down beneath the soil.',
  },
];

const EARLY_DAILY_GK: DailyGkItem[] = [
  {
    id: 'edgk-1',
    fact: 'Honeybees visit thousands of flowers and communicate with a little "waggle dance"!',
    question: 'Which insect helps flowers grow fruit and makes sweet honey?',
    options: ['Honeybee 🐝', 'Ant 🐜', 'Mosquito 🦟'],
    correctIndex: 0,
    explanation: 'Bees collect nectar from flowers and turn it into delicious honey!',
  },
  {
    id: 'edgk-2',
    fact: 'India’s national flower is the Lotus, which blooms cleanly above pond water!',
    question: 'What is the national flower of India?',
    options: ['Rose 🌹', 'Lotus 🪷', 'Sunflower 🌻'],
    correctIndex: 1,
    explanation: 'The Lotus is India’s national flower and symbolises purity and beauty!',
  },
  {
    id: 'edgk-3',
    fact: 'A rainbow appears in the sky when sunlight shines through tiny raindrops!',
    question: 'How many colours are in a classic rainbow?',
    options: ['5 Colours', '7 Colours', '10 Colours'],
    correctIndex: 1,
    explanation: 'A rainbow has 7 bright colours: Violet, Indigo, Blue, Green, Yellow, Orange, Red!',
  },
];

const SCHOOL_DAILY_QUESTIONS: DailyQuestionItem[] = [
  {
    id: 'sdq-1',
    subject: 'Mathematics',
    question: 'If 3x − 7 = 14, what is the value of x?',
    options: ['5', '7', '9', '21'],
    correctIndex: 1,
    explanation: 'Adding 7 gives 3x = 21, and dividing by 3 yields x = 7.',
    hint: 'Transpose −7 to the RHS first.',
  },
  {
    id: 'sdq-2',
    subject: 'Science (Physics)',
    question: 'Sharp knives cut more easily than blunt knives because:',
    options: [
      'Lower contact area produces higher pressure for the same force',
      'Sharp knives have greater gravitational mass',
      'Blunt knives increase friction in air',
      'Force decreases when area decreases',
    ],
    correctIndex: 0,
    explanation: 'Pressure P = Force / Area, so reducing blade contact area sharply raises pressure.',
    hint: 'Recall the formula P = F / A.',
  },
  {
    id: 'sdq-3',
    subject: 'Science (Chemistry)',
    question: 'Which gas pops with a glowing splinter when active metals react with dilute HCl?',
    options: ['Oxygen', 'Nitrogen', 'Hydrogen', 'Carbon Dioxide'],
    correctIndex: 2,
    explanation: 'Metals above H in the reactivity series displace Hydrogen gas (H₂), which burns with a pop sound.',
    hint: 'Think of Zn + 2HCl → ZnCl₂ + ?',
  },
  {
    id: 'sdq-4',
    subject: 'Social Science',
    question: 'Who served as the Chairman of the Drafting Committee of the Constitution of India?',
    options: ['Dr. Rajendra Prasad', 'Dr. B.R. Ambedkar', 'Sardar Patel', 'Jawaharlal Nehru'],
    correctIndex: 1,
    explanation: 'Dr. B.R. Ambedkar chaired the 7-member Drafting Committee.',
    hint: 'He is celebrated as the chief architect of the Indian Constitution.',
  },
  {
    id: 'sdq-5',
    subject: 'English Grammar',
    question: 'Choose the correct passive form: "The students solved the puzzle."',
    options: [
      'The puzzle is solved by the students.',
      'The puzzle was solved by the students.',
      'The puzzle had solved by the students.',
      'The puzzle will be solved by the students.',
    ],
    correctIndex: 1,
    explanation: '"Solved" is simple past tense, so passive uses "was + solved".',
    hint: 'Match the simple past tense with "was + past participle".',
  },
];

const SCHOOL_DAILY_GK: DailyGkItem[] = [
  {
    id: 'sdgk-1',
    fact: 'ISRO’s Chandrayaan-3 Vikram lander made India the first nation to land near the lunar south pole (August 2023).',
    question: 'What was the name of the rover deployed by Chandrayaan-3 on the Moon?',
    options: ['Pragyan', 'Aditya', 'Vikram-II', 'Aryabhata'],
    correctIndex: 0,
    explanation: 'The six-wheeled rover carried inside Vikram was named Pragyan (meaning wisdom).',
  },
  {
    id: 'sdgk-2',
    fact: 'Photosynthesis converts solar energy into chemical glucose and releases oxygen needed by aerobic life.',
    question: 'Which pigment inside chloroplasts absorbs sunlight for photosynthesis?',
    options: ['Haemoglobin', 'Chlorophyll', 'Melanin', 'Keratin'],
    correctIndex: 1,
    explanation: 'Chlorophyll captures red and blue wavelengths of sunlight inside leaf chloroplasts.',
  },
  {
    id: 'sdgk-3',
    fact: 'Sir C.V. Raman won the 1930 Nobel Prize in Physics for discovering light scattering on February 28.',
    question: 'National Science Day in India is celebrated every year on:',
    options: ['January 26', 'February 28', 'September 5', 'December 22'],
    correctIndex: 1,
    explanation: 'February 28 marks the discovery of the Raman Effect in 1928.',
  },
];

const PUC_DAILY_QUESTIONS: Record<PucStream, DailyQuestionItem[]> = {
  Science: [
    {
      id: 'pdq-sci-1',
      subject: 'PUC Physics',
      question: 'According to Gauss’s Law, total electric flux through a closed surface enclosing net charge q in vacuum is:',
      options: ['q · ε₀', 'q / ε₀', 'ε₀ / q', 'Zero for all q'],
      correctIndex: 1,
      explanation: 'Φ = ∮ E·dA = q_enclosed / ε₀ in free space.',
      hint: 'Permittivity ε₀ goes in the denominator.',
    },
    {
      id: 'pdq-sci-2',
      subject: 'PUC Mathematics',
      question: 'What is d/dx [sin(3x)]?',
      options: ['cos(3x)', '3 cos(3x)', '-3 cos(3x)', 'sin(3x)/3'],
      correctIndex: 1,
      explanation: 'By chain rule, derivative of sin(u) is cos(u)·du/dx = 3 cos(3x).',
      hint: 'Multiply by the derivative of the inner argument 3x.',
    },
    {
      id: 'pdq-sci-3',
      subject: 'PUC Chemistry',
      question: 'Which colligative property is preferred to determine molar mass of macromolecules like proteins?',
      options: ['Elevation in boiling point', 'Osmotic pressure', 'Relative lowering of vapour pressure', 'Depression in freezing point'],
      correctIndex: 1,
      explanation: 'Osmotic pressure (Π = CRT) gives measurable pressure values at room temperature even for dilute polymer solutions.',
      hint: 'It works reliably at room temperature without denaturing proteins.',
    },
  ],
  Commerce: [
    {
      id: 'pdq-com-1',
      subject: 'PUC Accountancy',
      question: 'In the absence of a Partnership Deed, what rate of interest is allowed on a partner’s loan to the firm?',
      options: ['0% p.a.', '6% p.a.', '10% p.a.', '12% p.a.'],
      correctIndex: 1,
      explanation: 'Under the Indian Partnership Act 1932, a partner’s loan earns 6% per annum simple interest.',
      hint: 'Profits are shared equally, while loan interest is a single-digit statutory percent.',
    },
    {
      id: 'pdq-com-2',
      subject: 'PUC Economics',
      question: 'To convert Gross Domestic Product (GDP) to Net Domestic Product (NDP), you subtract:',
      options: ['Indirect Taxes', 'Subsidies', 'Depreciation', 'Net Exports'],
      correctIndex: 2,
      explanation: 'Net = Gross − Depreciation (Consumption of Fixed Capital).',
      hint: 'Think about wear-and-tear of capital goods.',
    },
  ],
  'Arts / Humanities': [
    {
      id: 'pdq-art-1',
      subject: 'PUC History',
      question: 'Krishnadevaraya of the Tuluva dynasty composed which celebrated Telugu classic on statecraft?',
      options: ['Arthashastra', 'Amuktamalyada', 'Rajatarangini', 'Manucharitram'],
      correctIndex: 1,
      explanation: 'Krishnadevaraya authored Amuktamalyada and patronized the Ashtadiggajas.',
      hint: 'Starts with "Amu..." and tells the story of Andal.',
    },
    {
      id: 'pdq-art-2',
      subject: 'PUC Political Science',
      question: 'Who led the peaceful integration of 565 princely states into the Indian Union in 1947?',
      options: ['Maulana Azad', 'Sardar Vallabhbhai Patel', 'C. Rajagopalachari', 'Dr. B.R. Ambedkar'],
      correctIndex: 1,
      explanation: 'Sardar Patel, as Home Minister with V.P. Menon, unified the princely states.',
      hint: 'He is known as the Iron Man of India.',
    },
  ],
};

const PUC_DAILY_GK: DailyGkItem[] = [
  {
    id: 'pdgk-1',
    fact: 'The Reserve Bank of India (RBI) was established on April 1, 1935 on the recommendation of the Hilton Young Commission.',
    question: 'Which committee’s recommendation led to setting up the Reserve Bank of India?',
    options: ['Sarkaria Commission', 'Hilton Young Commission', 'Kelkar Task Force', 'Mandal Commission'],
    correctIndex: 1,
    explanation: 'The Royal Commission on Indian Currency and Finance (Hilton Young Commission, 1926) recommended establishing RBI.',
  },
  {
    id: 'pdgk-2',
    fact: 'Article 32 of the Indian Constitution provides the Right to Constitutional Remedies via five writs.',
    question: 'Which Article did Dr. B.R. Ambedkar call the "Heart and Soul" of the Indian Constitution?',
    options: ['Article 14', 'Article 21', 'Article 32', 'Article 370'],
    correctIndex: 2,
    explanation: 'Article 32 enables citizens to move the Supreme Court directly for enforcement of Fundamental Rights.',
  },
];

const SENIOR_DAILY_MORALS: DailyMoralSpotlight[] = [
  {
    id: 'dm-1',
    title: 'Consistency Over Crunch Cramming',
    summary: 'Twenty focused minutes daily compounds faster than a stressed five-hour marathon right before an exam.',
    moral: 'Small daily discipline builds lasting academic mastery and calm confidence.',
    emoji: '🌱',
  },
  {
    id: 'dm-2',
    title: 'Intellectual Honesty in Problem Solving',
    summary: 'When an answer goes wrong, reading the underlying proof instead of memorizing the option fixes five future problems at once.',
    moral: 'Understanding why beats guessing what — every honest mistake narrows your blind spots.',
    emoji: '🧭',
  },
  {
    id: 'dm-3',
    title: 'Knowledge Shared Multiplies',
    summary: 'Explaining a tricky theorem or formula aloud to a friend tests clarity far better than silent re-reading.',
    moral: 'Teach what you learn to truly own it.',
    emoji: '🤝',
  },
];

export function getDailyChallengeForStudent(
  category: EducationCategory,
  classLevel: ClassLevel,
  stream: PucStream = 'Science'
): {
  dateKey: string;
  question: DailyQuestionItem;
  gk: DailyGkItem;
  moral: DailyMoralSpotlight;
} {
  const dateKey = getTodayKey();
  const seed = getDayNumber(dateKey) + hashOffset(`${category}-${classLevel}-${stream}`);

  if (category === 'early') {
    const isPrePrimaryClass = classLevel === 'Nursery' || classLevel === 'LKG' || classLevel === 'UKG';
    const earlyPool = isPrePrimaryClass ? PRE_PRIMARY_DAILY_QUESTIONS : PRIMARY_DAILY_QUESTIONS;
    const q = earlyPool[seed % earlyPool.length];
    const gk = EARLY_DAILY_GK[seed % EARLY_DAILY_GK.length];
    const ms = MORAL_STORIES[seed % MORAL_STORIES.length];
    return {
      dateKey,
      question: { ...q, id: `${dateKey}-${classLevel}-${q.id}` },
      gk: { ...gk, id: `${dateKey}-${classLevel}-${gk.id}` },
      moral: {
        id: `${dateKey}-${ms.id}`,
        title: ms.title,
        summary: ms.description,
        moral: ms.moral,
        emoji: ms.thumbnailEmoji,
        language: ms.language,
      },
    };
  }

  if (category === 'puc') {
    const pool = PUC_DAILY_QUESTIONS[stream] || PUC_DAILY_QUESTIONS.Science;
    const q = pool[seed % pool.length];
    const gk = PUC_DAILY_GK[seed % PUC_DAILY_GK.length];
    const ms = SENIOR_DAILY_MORALS[seed % SENIOR_DAILY_MORALS.length];
    return {
      dateKey,
      question: { ...q, id: `${dateKey}-${classLevel}-${stream}-${q.id}` },
      gk: { ...gk, id: `${dateKey}-${classLevel}-${gk.id}` },
      moral: { ...ms, id: `${dateKey}-${ms.id}` },
    };
  }

  const q = SCHOOL_DAILY_QUESTIONS[seed % SCHOOL_DAILY_QUESTIONS.length];
  const gk = SCHOOL_DAILY_GK[seed % SCHOOL_DAILY_GK.length];
  const ms = SENIOR_DAILY_MORALS[seed % SENIOR_DAILY_MORALS.length];
  return {
    dateKey,
    question: { ...q, id: `${dateKey}-${classLevel}-${q.id}` },
    gk: { ...gk, id: `${dateKey}-${classLevel}-${gk.id}` },
    moral: { ...ms, id: `${dateKey}-${ms.id}` },
  };
}
