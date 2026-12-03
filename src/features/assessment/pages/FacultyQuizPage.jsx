import React, { useEffect, useState } from 'react';
import QuizBuilder from '../components/QuizBuilder';
import QuestionEditor from '../components/QuestionEditor';
import AiQuestionReview from '../components/AiQuestionReview';
import QuizPreview from '../components/QuizPreview';
import ErrorMessage from '../../../components/common/ErrorMessage';
import Loading from '../../../components/common/Loading';
import {
  fetchQuizzes,
  requestAiQuestions,
  saveQuizDraft,
  updateQuizStatus,
} from '../services/quizService';
import {
  ASSESSMENT_TYPES,
  QUIZ_MODES,
  QUIZ_STATUSES,
  RAPID_FIRE_DEFAULT_SECONDS,
} from '../utils/quizHelpers';

const INITIAL_DRAFT = {
  title: '',
  subject: '',
  topic: '',
  learningLevel: 'Primary',
  timeLimitSeconds: 300,
  rapidFireSeconds: RAPID_FIRE_DEFAULT_SECONDS,
  mode: QUIZ_MODES.STANDARD,
  assessmentType: ASSESSMENT_TYPES.PRACTICE,
  status: QUIZ_STATUSES.DRAFT,
  questions: [],
};

export function FacultyQuizPage({ aiAdapter }) {
  const [quizzes, setQuizzes] = useState([]);
  const [dataSource, setDataSource] = useState('mock');
  const [draft, setDraft] = useState(INITIAL_DRAFT);
  const [aiReviewQuestions, setAiReviewQuestions] = useState([]);
  const [aiSource, setAiSource] = useState('mock');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchQuizzes({ forStudent: false })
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
  }, []);

  const handleSaveDraft = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await saveQuizDraft(draft);
      setDraft(res.quiz);
      setQuizzes((prev) => {
        const exists = prev.some((q) => q.id === res.quiz.id);
        return exists ? prev.map((q) => (q.id === res.quiz.id ? res.quiz : q)) : [res.quiz, ...prev];
      });
    } catch (err) {
      setError(err.message || 'Failed to save draft.');
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateWithAi = async () => {
    setGenerating(true);
    setError('');
    try {
      const res = await requestAiQuestions(
        {
          subject: draft.subject || 'General',
          topic: draft.topic,
          learningLevel: draft.learningLevel,
          count: 3,
          mode: draft.mode,
        },
        aiAdapter
      );
      if (!res.valid) {
        setError(res.errors.join(' '));
        return;
      }
      setAiSource(res.dataSource);
      setAiReviewQuestions(res.questions);
    } catch (err) {
      setError(err.message || 'AI generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleApproveAiQuestions = (approved) => {
    setDraft((prev) => ({
      ...prev,
      questions: [...(prev.questions || []), ...approved],
    }));
    setAiReviewQuestions([]);
  };

  const handleStatusChange = async (status) => {
    if (!draft.id) {
      const saved = await saveQuizDraft({ ...draft, status });
      setDraft(saved.quiz);
      setQuizzes((prev) => [saved.quiz, ...prev]);
      return;
    }
    const res = await updateQuizStatus(draft.id, status);
    if (res.quiz) {
      setDraft(res.quiz);
      setQuizzes((prev) => prev.map((q) => (q.id === res.quiz.id ? res.quiz : q)));
    }
  };

  if (loading) return <Loading label="Loading quiz workspace..." />;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Faculty Quiz Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, review AI-generated questions, preview, and publish quizzes.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
          {dataSource === 'supabase' ? 'Connected: Supabase' : 'Local Mock Preview'}
        </span>
      </header>

      {error && <ErrorMessage message={error} />}

      <div className="grid gap-6 lg:grid-cols-2">
        <QuizBuilder
          quiz={draft}
          onChange={setDraft}
          onSaveDraft={handleSaveDraft}
          onGenerateWithAi={handleGenerateWithAi}
          isGeneratingAi={generating}
          isSaving={saving}
        />
        <QuestionEditor
          questions={draft.questions}
          onAddQuestion={(q) =>
            setDraft((prev) => ({ ...prev, questions: [...(prev.questions || []), q] }))
          }
          onRemoveQuestion={(id) =>
            setDraft((prev) => ({
              ...prev,
              questions: (prev.questions || []).filter((q) => q.id !== id),
            }))
          }
        />
      </div>

      <AiQuestionReview
        questions={aiReviewQuestions}
        dataSource={aiSource}
        onApproveDraft={handleApproveAiQuestions}
        onDiscard={() => setAiReviewQuestions([])}
      />

      <QuizPreview
        quiz={draft}
        onPublish={() => handleStatusChange(QUIZ_STATUSES.PUBLISHED)}
        onArchive={() => handleStatusChange(QUIZ_STATUSES.ARCHIVED)}
      />

      {quizzes.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900">Existing Quizzes</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {quizzes.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => setDraft(q)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {q.title} ({q.status})
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default FacultyQuizPage;
