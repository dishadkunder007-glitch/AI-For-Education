/**
 * JSDoc type contracts for ANVIKSHYA Assessment & Progress modules.
 *
 * NOTE: Final table names and column definitions are owned by Member 3.
 * See docs/supabase-requirements.md for the proposed schema and RPC contracts.
 */

/**
 * @typedef {'Nursery' | 'Primary' | 'Middle' | 'High School' | 'PUC'} LearningLevel
 * @typedef {'standard' | 'rapid_fire'} QuizMode
 * @typedef {'practice' | 'formal'} AssessmentType
 * @typedef {'draft' | 'published' | 'archived'} QuizStatus
 */

/**
 * @typedef {Object} QuizOption
 * @property {string} id
 * @property {string} text
 */

/**
 * @typedef {Object} QuizQuestion
 * @property {string} id
 * @property {string} [quizId]
 * @property {string} prompt
 * @property {QuizOption[]} options
 * @property {string} [correctOptionId] - Omitted for students in formal quizzes prior to submission
 * @property {string} [explanation]
 * @property {string} [conceptTag]
 * @property {number} orderIndex
 * @property {number} points
 * @property {boolean} [isAiGenerated]
 */

/**
 * @typedef {Object} Quiz
 * @property {string} id
 * @property {string} title
 * @property {string} subject
 * @property {string} topic
 * @property {LearningLevel} learningLevel
 * @property {number} timeLimitSeconds
 * @property {QuizMode} mode
 * @property {AssessmentType} assessmentType
 * @property {QuizStatus} status
 * @property {string} createdBy
 * @property {QuizQuestion[]} [questions]
 */

/**
 * @typedef {Object} TopicProgressRecord
 * @property {string} id
 * @property {string} studentId
 * @property {string} subject
 * @property {string} topic
 * @property {LearningLevel} learningLevel
 * @property {number} masteryScore
 * @property {number} attemptsCount
 * @property {boolean} isWeak
 * @property {string} [lastAttemptAt]
 */

export {};
