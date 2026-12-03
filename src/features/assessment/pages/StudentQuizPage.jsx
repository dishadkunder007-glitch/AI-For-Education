import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../../../components/common/Card';
import Button from '../../../components/common/Button';
import EmptyState from '../../../components/common/EmptyState';
import ErrorMessage from '../../../components/common/ErrorMessage';
import Loading from '../../../components/common/Loading';
import QuizPlayer from '../components/QuizPlayer';
import { fetchQuizById, fetchQuizzes, submitQuizAttempt } from '../services/quizService';
import { LEARNING_LEVELS, QUIZ_STATUSES } from '../utils/quizHelpers';

export function StudentQuizPage() {
  const navigate = useNavigate();
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [quizzes, setQuizzes] = useState([]);
  const [dataSource, setDataSource] = useState('mock');
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchQuizzes({
      learningLevel: selectedLevel === 'All' ? undefined : selectedLevel,
      status: QUIZ_STATUSES.PUBLISHED,
    })
      .then((res) => {
        if (!active) return;
        setQuizzes(res.quizzes);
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
  }, [selectedLevel]);

  const handleStartQuiz = async (quizId) => {
    setError('');
    try {
      const res = await fetchQuizById(quizId, { forStudent: true });
      setActiveQuiz(res.quiz);
    } catch (err) {
      setError(err.message || 'Failed to start quiz.');
    }
  };

  const handleSubmit = async (answers) => {
    if (!activeQuiz) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await submitQuizAttempt({
        attemptId: `attempt-${Date.now()}`,
        quiz: activeQuiz,
        answers,
      });
      navigate(`/assessment/results/${res.result.attemptId}`, {
        state: { result: res.result, quiz: activeQuiz, dataSource: res.dataSource },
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
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            {dataSource === 'supabase' ? 'Live Supabase' : 'Mock Preview'}
          </span>
        </div>
      </header>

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
