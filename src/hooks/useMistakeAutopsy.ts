import { useState } from 'react';
import {
  mistakeApi,
  MistakeAnalysisItemDTO,
  MistakeFingerprintResponseDTO,
  MistakeRevisionPlanDTO,
} from '../services/teachBackMistakeApi';
import { FeatureUiLang } from '../i18n/teachBackMistakeStrings';
import { useApp } from '../context/AppContext';

export function useMistakeAutopsy() {
  const { role, isOnlineStudent, backendSynced, refreshBackendSession } = useApp();
  const [analyses, setAnalyses] = useState<MistakeAnalysisItemDTO[]>([]);
  const [fingerprint, setFingerprint] = useState<MistakeFingerprintResponseDTO | null>(null);
  const [revisionPlan, setRevisionPlan] = useState<MistakeRevisionPlanDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyzeWrongQuestions = async (params: {
    quizAttemptId: string;
    language: FeatureUiLang;
    wrongQuestions: {
      questionId: string;
      prompt: string;
      selectedOption: string;
      correctOption: string;
      subject?: string;
      chapter?: string;
      topic?: string;
      timeSpentSeconds?: number;
      answerChangeCount?: number;
      relatedCorrectCount?: number;
      attemptNumber?: number;
    }[];
  }) => {
    setError(null);
    if (role !== 'student' || !isOnlineStudent) {
      const recovered = await refreshBackendSession();
      if (!recovered) {
        setError('Sign in with your online Student account to run AI Mistake Autopsy.');
        return;
      }
    } else if (!backendSynced) {
      await refreshBackendSession();
    }
    setLoading(true);
    try {
      const res = await mistakeApi.analyze(params);
      setAnalyses(res.analyses);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mistake analysis unavailable');
    } finally {
      setLoading(false);
    }
  };

  const loadFingerprintAndPlan = async (subject?: string) => {
    setError(null);
    if (role !== 'student' || !isOnlineStudent) {
      const recovered = await refreshBackendSession();
      if (!recovered) {
        return;
      }
    }
    setLoading(true);
    try {
      const [fp, plan] = await Promise.all([
        mistakeApi.getFingerprint(subject),
        mistakeApi.getRevisionPlan(),
      ]);
      setFingerprint(fp);
      setRevisionPlan(plan);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load mistake fingerprint');
    } finally {
      setLoading(false);
    }
  };

  return {
    analyses,
    fingerprint,
    revisionPlan,
    loading,
    error,
    analyzeWrongQuestions,
    loadFingerprintAndPlan,
  };
}
