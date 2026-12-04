import { useEffect, useState } from 'react';
import {
  teachBackApi,
  TeachBackSessionDTO,
  TeachBackTurnDTO,
} from '../services/teachBackMistakeApi';
import { FeatureUiLang } from '../i18n/teachBackMistakeStrings';
import { useApp } from '../context/AppContext';
import { ApiRequestError } from '../services/apiClient';

export type TeachBackPhase = 'setup' | 'chat' | 'report';
export type TeachBackFinishStageKey = 'reading' | 'checking' | 'preparing';

export interface TeachBackReportData {
  score: number;
  coveredPoints: string[];
  missedPoints: string[];
  incorrectPoints: string[];
  feedbackSummary: string;
  suggestedNextSection: string;
  xpAwarded: number;
  newlyUnlockedBadges: string[];
  usedFallback?: boolean;
}

export function useTeachBackSession() {
  const { role, isOnlineStudent, backendSynced, refreshBackendSession } = useApp();
  const [phase, setPhase] = useState<TeachBackPhase>('setup');
  const [session, setSession] = useState<TeachBackSessionDTO | null>(null);
  const [turns, setTurns] = useState<TeachBackTurnDTO[]>([]);
  const [report, setReport] = useState<TeachBackReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [streamingReply, setStreamingReply] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [maxTurns, setMaxTurns] = useState(8);
  const [usedFallback, setUsedFallback] = useState(false);
  const [finishStage, setFinishStage] = useState<TeachBackFinishStageKey | null>(null);
  const [finishStageLabel, setFinishStageLabel] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!loading) {
      setElapsedSeconds(0);
      return;
    }
    setElapsedSeconds(0);
    const id = window.setInterval(() => {
      setElapsedSeconds((sec) => sec + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [loading]);

  const resetSession = () => {
    setPhase('setup');
    setSession(null);
    setTurns([]);
    setReport(null);
    setStreamingReply('');
    setError(null);
    setUsedFallback(false);
    setFinishStage(null);
    setFinishStageLabel(null);
    setElapsedSeconds(0);
  };

  const startSession = async (params: {
    subject: string;
    chapter: string;
    concept: string;
    language: FeatureUiLang;
    inputMode?: 'TEXT' | 'VOICE';
  }) => {
    setError(null);
    if (role !== 'student' || !isOnlineStudent) {
      const recovered = await refreshBackendSession();
      if (!recovered) {
        setError('Please sign in with an online ANVIKSHA Student account to use Teach-Back Mode.');
        return;
      }
    } else if (!backendSynced) {
      await refreshBackendSession();
    }
    setLoading(true);
    setStreamingReply('');
    try {
      const res = await teachBackApi.startStream(
        {
          ...params,
          inputMode: params.inputMode || 'TEXT',
        },
        {
          onMeta: (meta) => {
            if (meta.session) {
              setSession(meta.session);
              setTurns([]);
              setPhase('chat');
            }
          },
          onToken: (delta) => {
            setStreamingReply((prev) => prev + delta);
          },
        }
      );
      setSession(res.session);
      setTurns([res.openingTurn]);
      if (res.usedFallback) setUsedFallback(true);
      setPhase('chat');
    } catch (err) {
      if (err instanceof ApiRequestError && (err.status === 401 || err.status === 403)) {
        await refreshBackendSession();
      }
      setError(err instanceof Error ? err.message : 'Could not start Teach-Back session');
    } finally {
      setStreamingReply('');
      setLoading(false);
    }
  };

  const sendExplanationTurn = async (message: string, inputMode: 'TEXT' | 'VOICE') => {
    if (!session || !message.trim()) return;
    setError(null);
    setLoading(true);
    setStreamingReply('');
    let appendedOptimisticStudent = false;
    try {
      const res = await teachBackApi.sendMessageStream(
        session.id,
        {
          message: message.trim(),
          inputMode,
        },
        {
          onMeta: (meta) => {
            if (meta.studentTurn) {
              appendedOptimisticStudent = true;
              setTurns((prev) => [...prev, meta.studentTurn]);
            }
            if (typeof meta.turnCount === 'number') {
              setSession((prev) => (prev ? { ...prev, turnCount: meta.turnCount } : prev));
            }
            if (typeof meta.maxTurns === 'number') setMaxTurns(meta.maxTurns);
          },
          onToken: (delta) => {
            setStreamingReply((prev) => prev + delta);
          },
        }
      );
      setTurns((prev) => {
        if (appendedOptimisticStudent) {
          return [...prev, res.mascotTurn];
        }
        return [...prev, res.studentTurn, res.mascotTurn];
      });
      if (res.usedFallback) setUsedFallback(true);
      setMaxTurns(res.maxTurns);
      setSession((prev) => (prev ? { ...prev, turnCount: res.turnCount } : prev));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send response');
    } finally {
      setStreamingReply('');
      setLoading(false);
    }
  };

  const finishAndEvaluate = async (): Promise<TeachBackReportData | null> => {
    if (!session) return null;
    setError(null);
    setLoading(true);
    setFinishStage('reading');
    setFinishStageLabel('Reading your explanation...');
    try {
      const res = await teachBackApi.finishStream(session.id, {
        onStatus: (st) => {
          if (st.stageKey === 'reading' || st.stageKey === 'checking' || st.stageKey === 'preparing') {
            setFinishStage(st.stageKey);
          }
          if (st.label) {
            setFinishStageLabel(st.label);
          }
        },
      });
      const fallbackUsed = Boolean(res.usedFallback || res.evaluation?.usedFallback || usedFallback);
      if (fallbackUsed) setUsedFallback(true);
      const data: TeachBackReportData = {
        score: res.evaluation?.score ?? res.session.score ?? 70,
        coveredPoints: res.evaluation?.coveredPoints ?? res.session.coveredPoints ?? [],
        missedPoints: res.evaluation?.missedPoints ?? res.session.missedPoints ?? [],
        incorrectPoints: res.evaluation?.incorrectPoints ?? res.session.incorrectPoints ?? [],
        feedbackSummary:
          res.evaluation?.feedbackSummary ?? res.session.feedbackSummary ?? 'Great effort teaching!',
        suggestedNextSection: res.evaluation?.suggestedNextSection ?? session.chapter,
        xpAwarded: res.xpAwarded,
        newlyUnlockedBadges: res.newlyUnlockedBadges || [],
        usedFallback: fallbackUsed,
      };
      setReport(data);
      setPhase('report');
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Evaluation failed');
      return null;
    } finally {
      setFinishStage(null);
      setFinishStageLabel(null);
      setLoading(false);
    }
  };

  return {
    phase,
    session,
    turns,
    report,
    loading,
    streamingReply,
    error,
    maxTurns,
    usedFallback,
    finishStage,
    finishStageLabel,
    elapsedSeconds,
    resetSession,
    startSession,
    sendExplanationTurn,
    finishAndEvaluate,
  };
}
