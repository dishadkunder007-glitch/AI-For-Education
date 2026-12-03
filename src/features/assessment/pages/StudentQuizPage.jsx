import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../../../components/common/Card';
import Button from '../../../components/common/Button';
import EmptyState from '../../../components/common/EmptyState';
import ErrorMessage from '../../../components/common/ErrorMessage';
import Loading from '../../../components/common/Loading';
import useAuth from '../../../hooks/useAuth';
import useOnlineStatus from '../../../hooks/useOnlineStatus';
import { syncPendingAttempts } from '../../offline-resources/services/attemptSyncService';
import {
  getPendingAttempts,
  savePendingAttempt,
} from '../../offline-resources/services/localStorageService';
import { getSafetySettings } from '../../safety/services/safetyService';
import {
  filterByLearningLevel,
  isValidLearningLevel,
} from '../../safety/utils/learningLevelRules';
import QuizPlayer from '../components/QuizPlayer';
import { fetchQuizById, fetchQuizzes, submitQuizAttempt } from '../services/quizService';
import { ASSESSMENT_TYPES, LEARNING_LEVELS, QUIZ_STATUSES } from '../utils/quizHelpers';

export function StudentQuizPage() {
  const navigate = useNavigate();
  const auth = useAuth();
  const isOnline = useOnlineStatus();

  const isAuthenticatedStudent = Boolean(auth?.isAuthenticated && auth?.role === 'student');
  const authLevel = auth?.user?.learningLevel || auth?.learningLevel;

  const [safetySettings, setSafetySettings] = useState(null);
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [quizzes, setQuizzes] = useState([]);
  const [dataSource, setDataSource] = useState('mock');
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pendingCount, setPendingCount] = useState(() => getPendingAttempts().length);
  const [queuedNotice, setQueuedNotice] = useState('');
  const [error, setError] = useState('');
  const isSyncingRef = useRef(false);

  useEffect(() => {
    let active = true;
    getSafetySettings(auth?.user?.id)
      .then((res) => {
        if (active) setSafetySettings(res.settings);
      })
      .catch(() => {
        // Fallback to safe defaults if settings fetch fails
      });
    return () => {
      active = false;
    };
  }, [auth?.user?.id]);

  const enforcedLevel =
    isAuthenticatedStudent && isValidLearningLevel(authLevel || safetySettings?.learningLevel)
      ? authLevel || safetySettings?.learningLevel
      : null;

  const effectiveLevelFilter = enforcedLevel || (selectedLevel === 'All' ? undefined : selectedLevel);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchQuizzes({
      learningLevel: effectiveLevelFilter,
      status: QUIZ_STATUSES.PUBLISHED,
      forStudent: true,
    })
      .then((res) => {
        if (!active) return;
        const filtered = enforcedLevel
          ? filterByLearningLevel(res.quizzes, enforcedLevel)
          : res.quizzes;
        setQuizzes(filtered);
        setDataSource(res.dataSource);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load quizzes.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [effectiveLevelFilter, enforcedLevel]);

  const syncQueuedPracticeAttempts = useCallback(async () => {
    if (isSyncingRef.current || !getPendingAttempts().length) return;
    isSyncingRef.current = true;
    try {
      const res = await syncPendingAttempts();
      setPendingCount(res.remainingCount);
      if (res.failedCount > 0) {
        setError(
          `${res.failedCount} queued practice attempt(s) failed to sync and remain saved locally.`
        );
      } else if (res.syncedCount > 0) {
        setQueuedNotice(`Synced ${res.syncedCount} queued practice attempt(s) to the server.`);
      }
    } catch (err) {
      setError(err.message || 'Failed to sync queued practice attempts.');
      setPendingCount(getPendingAttempts().length);
    } finally {
      isSyncingRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (isOnline && pendingCount > 0) {
      syncQueuedPracticeAttempts();
    }
  }, [isOnline, pendingCount, syncQueuedPracticeAttempts]);

  const handleStartQuiz = async (quizId) => {
    setError('');
    setQueuedNotice('');
    try {
      const res = await fetchQuizById(quizId, { forStudent: true });
      const quizLevel = res.quiz?.learningLevel ?? res.quiz?.learning_level;
      if (enforcedLevel && quizLevel !== enforcedLevel) {
        setError('This quiz is outside your assigned learning level.');
        return;
      }
      setActiveQuiz(res.quiz);
    } catch (err) {
      setError(err.message || 'Failed to start quiz.');
    }
  };

  const handleSubmit = async (answers) => {
    if (!activeQuiz) return;
    setError('');
    setQueuedNotice('');

    if (!isOnline) {
      if (activeQuiz.assessmentType === ASSESSMENT_TYPES.FORMAL) {
        setError(
          'Formal assessments require an internet connection and cannot be submitted offline.'
        );
        return;
      }

      const formattedAnswers = Object.entries(answers || {}).map(
        ([questionId, selectedOptionId]) => ({
          question_id: questionId,
          selected_option_id: selectedOptionId,
        })
      );

      const updated = savePendingAttempt({
        quizId: activeQuiz.id,
        quizTitle: activeQuiz.title,
        assessmentType: activeQuiz.assessmentType,
        answers: formattedAnswers,
      });
      setPendingCount(updated.length);
      setQueuedNotice(
        'Offline mode: practice attempt saved locally and will sync automatically when connectivity returns.'
      );
      setActiveQuiz(null);
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitQuizAttempt({
        attemptId: `attempt-${Date.now()}`,
        quiz: activeQuiz,
        answers,
      });
      navigate(`/assessment/results/${res.result.attemptId}`, {
        state: {
          result: res.result,
          quiz: activeQuiz,
          dataSource: res.dataSource,
          safetySettings,
        },
      });
    } catch (err) {
      setError(err.message || 'Failed to submit quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loading label="Loading available quizzes..." />;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Student Assessment</h1>
          <p className="mt-1 text-sm text-slate-500">
            Choose a published quiz for your learning level.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {enforcedLevel ? (
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              Assigned Level: {enforcedLevel}
            </span>
          ) : (
            <select
              aria-label="Filter by learning level"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            >
              <option value="All">All Levels</option>
              {LEARNING_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          )}
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            {dataSource === 'supabase' ? 'Live Supabase' : 'Mock Preview'}
          </span>
        </div>
      </header>

      {queuedNotice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {queuedNotice}
        </div>
      )}
      {error && <ErrorMessage message={error} />}

      {activeQuiz ? (
        <div className="space-y-4">
          <Button variant="ghost" size="sm" onClick={() => setActiveQuiz(null)}>
            Back to Quiz List
          </Button>
          <QuizPlayer quiz={activeQuiz} onSubmit={handleSubmit} isSubmitting={submitting} />
        </div>
      ) : !quizzes.length ? (
        <EmptyState
          title="No published quizzes found"
          description="Try another learning level or check back once faculty publishes a quiz."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {quizzes.map((quiz) => (
            <Card
              key={quiz.id}
              title={quiz.title}
              subtitle={`${quiz.subject} • ${quiz.learningLevel} • ${quiz.mode}`}
              actions={
                <Button size="sm" onClick={() => handleStartQuiz(quiz.id)}>
                  Start Quiz
                </Button>
              }
            >
              <p className="text-sm text-slate-600">
                {quiz.questions?.length || 0} questions •{' '}
                {quiz.assessmentType === 'formal' ? 'Formal Assessment' : 'Practice Mode'}
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default StudentQuizPage;
