import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Copy,
  HeartHandshake,
  Loader2,
  Printer,
  Share2,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  Minus,
  ExternalLink,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { FeatureUiLang } from '../../i18n/teachBackMistakeStrings';
import { getGuardianReportCopy } from '../../i18n/guardianReportStrings';
import { guardianApi, GuardianWeeklyReportDTO } from '../../services/teachBackMistakeApi';

interface Props {
  standalonePage?: boolean;
}

export function buildGuardianShareText(report: GuardianWeeklyReportDTO, lang: FeatureUiLang): string {
  const block = report.localized[lang];
  const header =
    lang === 'KN'
      ? `ANVIKSHA ವಾರದ ವರದಿ — ${report.studentFirstName} (${report.classLevel})`
      : `ANVIKSHA Weekly Report — ${report.studentFirstName} (${report.classLevel})`;
  const statsLine =
    lang === 'KN'
      ? `• ಓದಿದ ಪಾಠಗಳು: ${report.chaptersStudiedCount} (${report.studyMinutesLast7Days} ನಿಮಿಷ)\n• ಕ್ವಿಜ್ ಸರಾಸರಿ: ${report.quizTrend.averageScore ?? '--'}%\n• ಕಲಿಸಿ ಪರೀಕ್ಷಿಸಿ: ${report.teachBack.sessionsCount} ಬಾರಿ (ಸರಾಸರಿ ${report.teachBack.averageScore ?? '--'}%)`
      : `• Lessons studied (7d): ${report.chaptersStudiedCount} (${report.studyMinutesLast7Days} mins)\n• Quiz avg: ${report.quizTrend.averageScore ?? '--'}%\n• Teach-Back sessions: ${report.teachBack.sessionsCount} (avg ${report.teachBack.averageScore ?? '--'}%)`;
  const tipLabel = lang === 'KN' ? 'ಮನೆಯಲ್ಲಿ ಸಲಹೆ' : 'At-home tip';
  return `${header}\n\n${block.summaryText}\n\n${statsLine}\n\n${tipLabel} (${block.homeTipTitle}): ${block.homeTip}`;
}

export const GuardianWeeklyReportCard: React.FC<Props> = ({ standalonePage = false }) => {
  const { student, isOnlineStudent, logout } = useApp();
  const isDemoAccount =
    Boolean(student.email?.endsWith('@demo.anviksha.local')) ||
    student.name.includes('(Demo data)');
  const navigate = useNavigate();
  const [lang, setLang] = useState<FeatureUiLang>(student.language === 'Kannada' ? 'KN' : 'EN');
  const [report, setReport] = useState<GuardianWeeklyReportDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const copy = getGuardianReportCopy(lang);

  const loadReport = () => {
    if (!isOnlineStudent) return;
    setLoading(true);
    setError(null);
    guardianApi
      .getWeeklyReport(lang, true)
      .then((data) => {
        setReport(data);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load weekly guardian report.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, isOnlineStudent]);

  const activeText = report?.localized[lang];
  const shareMessage = report ? buildGuardianShareText(report, lang) : '';
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

  const handleCopyShare = async () => {
    if (!shareMessage || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(shareMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // clipboard permission fallback ignored cleanly
    }
  };

  const trendBadge = () => {
    if (!report) return null;
    const dir = report.quizTrend.direction;
    if (dir === 'up') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
          <TrendingUp className="w-3 h-3" /> {copy.trendUp}
        </span>
      );
    }
    if (dir === 'down') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
          <TrendingDown className="w-3 h-3" /> {copy.trendDown}
        </span>
      );
    }
    if (dir === 'steady') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-800 bg-sky-100 px-2 py-0.5 rounded-full">
          <Minus className="w-3 h-3" /> {copy.trendSteady}
        </span>
      );
    }
    return <span className="text-[11px] text-slate-400 font-semibold">{copy.trendNone}</span>;
  };

  return (
    <section
      aria-label={copy.title}
      className="bg-white rounded-3xl border border-emerald-200/80 p-6 sm:p-8 shadow-sm space-y-6 print:shadow-none print:border-slate-300"
    >
      {/* Header + Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
              <HeartHandshake className="w-3.5 h-3.5" /> {copy.badge}
            </span>
            {isDemoAccount && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold">
                Demo data
              </span>
            )}
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
            {copy.title}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">{copy.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <div
            className="flex bg-slate-100 rounded-xl p-1 text-xs font-bold"
            role="group"
            aria-label="Guardian report language"
          >
            {(['EN', 'KN'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`px-3 py-1 rounded-lg cursor-pointer ${
                  lang === code ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {code === 'EN' ? 'EN' : 'ಕನ್ನಡ'}
              </button>
            ))}
          </div>

          {report && report.consentAccepted && (
            <>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> {copy.printBtn}
              </button>

              <button
                type="button"
                onClick={() => void handleCopyShare()}
                className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? copy.copiedBtn : copy.copyBtn}
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5" /> {copy.whatsappBtn}
              </a>

              {!standalonePage && (
                <button
                  type="button"
                  onClick={() => navigate('/student-dashboard/guardian-report')}
                  className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> {copy.fullPageBtn}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Body States */}
      {!isOnlineStudent ? (
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-3">
          <span>{copy.offlinePrompt}</span>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login/student');
            }}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs cursor-pointer"
          >
            {copy.signInBtn}
          </button>
        </div>
      ) : loading ? (
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 py-4">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading 7-day Guardian Weekly Report...
        </div>
      ) : error ? (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Offline / Unavailable:</strong> {error}
          </span>
          <button
            type="button"
            onClick={loadReport}
            className="px-3 py-1 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-bold text-[11px] cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : report && !report.consentAccepted ? (
        <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-900">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm">
            <div className="font-bold">{copy.consentMissingTitle}</div>
            <p>{activeText?.summaryText || report.message}</p>
          </div>
        </div>
      ) : report && activeText ? (
        <div className="space-y-5">
          {/* Student Greeting Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 border-b border-slate-100 pb-3">
            <span>
              <strong className="text-slate-900">{report.studentFirstName}</strong> • {report.classLevel}
              {report.guardianName ? ` • Guardian: ${report.guardianName}` : ''}
            </span>
            <span className="font-semibold text-emerald-700">
              {copy.last7Days}: {report.periodStart.slice(0, 10)} → {report.periodEnd.slice(0, 10)}
            </span>
          </div>

          {/* 4 Simple Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-1">
              <div className="text-[11px] font-bold text-sky-900 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-sky-600" /> {copy.chaptersLabel}
              </div>
              <div className="font-display text-2xl font-extrabold text-slate-900">
                {report.chaptersStudiedCount}
              </div>
              <div className="text-[11px] text-slate-600">
                {report.studyMinutesLast7Days} {copy.minsSuffix}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-1">
              <div className="text-[11px] font-bold text-indigo-900">{copy.quizTrendLabel}</div>
              <div className="font-display text-2xl font-extrabold text-slate-900">
                {report.quizTrend.averageScore !== null ? `${report.quizTrend.averageScore}%` : '--'}
              </div>
              <div>{trendBadge()}</div>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-1">
              <div className="text-[11px] font-bold text-amber-900 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-amber-600" /> {copy.teachBackLabel}
              </div>
              <div className="font-display text-2xl font-extrabold text-slate-900">
                {report.teachBack.averageScore !== null ? `${report.teachBack.averageScore}%` : '--'}
              </div>
              <div className="text-[11px] text-slate-600">
                {report.teachBack.sessionsCount} session(s)
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-1">
              <div className="text-[11px] font-bold text-rose-900">{copy.topPatternLabel}</div>
              <div className="text-xs sm:text-sm font-bold text-slate-900 leading-snug pt-0.5">
                {activeText.topMistakeLabel}
              </div>
            </div>
          </div>

          {/* Warm Story Box */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
              {copy.storyTitle}
            </div>
            <p className="text-sm text-slate-800 leading-relaxed font-medium">
              {activeText.summaryText}
            </p>
            <p className="text-xs text-emerald-800 font-semibold">{activeText.encouragement}</p>
          </div>

          {/* Do This At Home Tip */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-amber-50 border-2 border-emerald-300 space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-emerald-900 bg-white px-3 py-1 rounded-full border border-emerald-200">
              <HeartHandshake className="w-3.5 h-3.5 text-emerald-600" /> {copy.homeTipBadge}
            </div>
            <h4 className="font-display font-extrabold text-base sm:text-lg text-slate-900">
              {activeText.homeTipTitle}
            </h4>
            <p className="text-sm text-slate-800 leading-relaxed">{activeText.homeTip}</p>
            <p className="text-[11px] text-slate-600 italic">{copy.noSubjectKnowledgeNote}</p>
          </div>
        </div>
      ) : null}
    </section>
  );
};
