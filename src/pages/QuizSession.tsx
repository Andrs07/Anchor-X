import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Star,
  CheckCircle2,
  Clock,
  Flag,
  Languages,
  XCircle,
  ZoomIn,
  X,
  BookOpenCheck,
  Award
} from 'lucide-react';
import type {
  ExamAnswerRecord,
  ExamAttempt,
  Language,
  Question,
  QuestionStats,
  QuizConfig
} from '../types';
import { t } from '../i18n/translations';
import { db, recordQuestionResult, toggleBookmark } from '../db/database';
import { isCesTestCategory } from '../utils/categories';

interface QuizSessionProps {
  config: QuizConfig;
  appLang: Language;
  passThreshold: number;
  masteryStreak: number;
  statsMap: Record<string, QuestionStats>;
  onStatsUpdated: () => void;
  onExit: () => void;
}

export const QuizSession: React.FC<QuizSessionProps> = ({
  config,
  appLang,
  passThreshold,
  masteryStreak,
  statsMap,
  onStatsUpdated,
  onExit
}) => {
  const isExam = config.mode === 'exam';
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});
  const [questionLangMap, setQuestionLangMap] = useState<Record<string, Language>>({});
  const [timeLeft, setTimeLeft] = useState<number>(config.durationSec || 0);
  const [elapsed, setElapsed] = useState<number>(0);
  const [finished, setFinished] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [zoomImg, setZoomImg] = useState<string | null>(null);
  const [localBookmarks, setLocalBookmarks] = useState<Record<string, boolean>>({});

  const currentQ: Question = config.questions[index];
  const qLang: Language = questionLangMap[currentQ.id] || appLang;

  // Timer
  useEffect(() => {
    if (finished) return;
    const timer = setInterval(() => {
      setElapsed((e) => e + 1);
      if (isExam && config.durationSec) {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleFinish();
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished, isExam]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const toggleQuestionLang = (qid: string) => {
    setQuestionLangMap((prev) => ({
      ...prev,
      [qid]: (prev[qid] || appLang) === 'es' ? 'en' : 'es'
    }));
  };

  const handleSelectOption = async (optIdx: number) => {
    if (finished) return;
    // In practice mode, lock once answered
    if (!isExam && answers[index] !== undefined) return;

    setAnswers((prev) => ({ ...prev, [index]: optIdx }));

    if (!isExam) {
      const isCorrect = optIdx === currentQ.correctIndex;
      await recordQuestionResult(currentQ.id, isCorrect, masteryStreak);
      onStatsUpdated();
    }

    if (index < config.questions.length - 1) {
      setTimeout(() => {
        setIndex((i) => Math.min(config.questions.length - 1, i + 1));
      }, 140);
    }
  };

  const handleBookmark = async () => {
    const next = await toggleBookmark(currentQ.id);
    setLocalBookmarks((prev) => ({ ...prev, [currentQ.id]: next }));
    onStatsUpdated();
  };

  const isBookmarked =
    localBookmarks[currentQ.id] !== undefined
      ? localBookmarks[currentQ.id]
      : Boolean(statsMap[currentQ.id]?.bookmarked);

  const handleFinish = async () => {
    if (finished) return;
    setFinished(true);

    const records: ExamAnswerRecord[] = config.questions.map((q, i) => {
      const selected = answers[i] ?? -1;
      const isCorrect = selected === q.correctIndex;
      return {
        questionId: q.id,
        selectedIndex: selected,
        correctIndex: q.correctIndex,
        isCorrect
      };
    });

    // For exam mode, persist per-question results now
    if (isExam) {
      for (const rec of records) {
        if (rec.selectedIndex !== -1) {
          await recordQuestionResult(rec.questionId, rec.isCorrect, masteryStreak);
        } else {
          await recordQuestionResult(rec.questionId, false, masteryStreak);
        }
      }
    }

    const score = records.filter((r) => r.isCorrect).length;
    const total = config.questions.length;
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

    const attempt: ExamAttempt = {
      mode: config.mode,
      category: config.category,
      score,
      total,
      percentage,
      passed: percentage >= passThreshold,
      durationSec: elapsed,
      date: Date.now(),
      answers: records
    };

    await db.attempts.add(attempt);
    onStatsUpdated();
  };

  const summary = useMemo(() => {
    let correct = 0;
    config.questions.forEach((q, i) => {
      if (answers[i] === q.correctIndex) correct++;
    });
    const total = config.questions.length;
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
    return { correct, total, pct, passed: pct >= passThreshold };
  }, [answers, config.questions, passThreshold]);

  // Display text helper with graceful fallback when ES translation is not yet added
  const getText = (b: { en: string; es: string }, langChoice: Language) => {
    if (langChoice === 'es') return b.es?.trim() ? b.es : b.en;
    return b.en?.trim() ? b.en : b.es;
  };

  const missingSpanish = qLang === 'es' && !currentQ.text.es?.trim();

  if (finished && !reviewing) {
    return (
      <div className="max-w-xl mx-auto py-8 px-4 space-y-6">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center shadow-lg space-y-4">
          <div
            className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center ${
              summary.passed
                ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300'
                : 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300'
            }`}
          >
            <Award className="w-9 h-9" />
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
              {isExam ? t(appLang, 'examResults') : t(appLang, 'practiceResults')}
            </p>
            <h2
              className={`text-3xl font-black mt-1 ${
                summary.passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
              }`}
            >
              {summary.passed ? t(appLang, 'passed') : t(appLang, 'failed')}
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800">
              <div className="text-xl font-bold">
                {summary.correct}/{summary.total}
              </div>
              <div className="text-[11px] text-slate-500">{t(appLang, 'score')}</div>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800">
              <div className="text-xl font-bold">{summary.pct}%</div>
              <div className="text-[11px] text-slate-500">{t(appLang, 'accuracy')}</div>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800">
              <div className="text-xl font-bold">{formatTime(elapsed)}</div>
              <div className="text-[11px] text-slate-500">{t(appLang, 'timeSpent')}</div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <button
              onClick={() => {
                setReviewing(true);
                setIndex(0);
              }}
              className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition"
            >
              {t(appLang, 'reviewAnswers')}
            </button>
            <button
              onClick={onExit}
              className="flex-1 py-3 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 font-bold text-sm transition"
            >
              {t(appLang, 'backHome')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const selectedOpt = answers[index];
  const showCorrection = (!isExam && selectedOpt !== undefined) || reviewing;

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-slate-900 text-white px-4 pb-3.5 safe-top flex items-center justify-between gap-2 shadow-md">
        <button
          onClick={onExit}
          className="p-2 -ml-2 rounded-xl hover:bg-white/10 transition flex items-center gap-1 text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">{t(appLang, 'backHome')}</span>
        </button>

        <div className="text-center truncate">
          <div className="text-xs font-bold truncate">{config.title}</div>
          <div className="text-[11px] text-slate-400">
            {t(appLang, 'questionOf')} {index + 1} / {config.questions.length}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isExam && !reviewing && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono text-xs font-bold ${
                timeLeft < 300 ? 'bg-red-500/20 text-red-300 animate-pulse' : 'bg-white/10 text-cyan-300'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {formatTime(timeLeft)}
            </span>
          )}
          {!finished && (
            <button
              onClick={handleFinish}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-bold"
            >
              {t(appLang, 'finish')}
            </button>
          )}
        </div>
      </header>

      {/* Progress Bar */}
      <div className="h-1 bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full bg-blue-600 transition-all duration-300"
          style={{ width: `${((index + 1) / config.questions.length) * 100}%` }}
        />
      </div>

      {/* Main Card */}
      <main className="flex-1 max-w-3xl w-full mx-auto p-4 pb-28 space-y-4">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          {/* Card Header with Per-Question Language Toggle */}
          <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {isCesTestCategory(currentQ.category) && (
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500 text-slate-950">
                  CES-TEST
                </span>
              )}
              <span className="text-xs font-bold text-blue-600 dark:text-blue-400 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60">
                {currentQ.category} · #{currentQ.id}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Individual Question Translator */}
              <button
                onClick={() => toggleQuestionLang(currentQ.id)}
                title={t(appLang, 'translateQuestion')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 transition"
              >
                <Languages className="w-3.5 h-3.5" />
                <span>{qLang === 'es' ? 'ES → EN' : 'EN → ES'}</span>
              </button>

              <button
                onClick={handleBookmark}
                title={isBookmarked ? t(appLang, 'starredQuestion') : t(appLang, 'starQuestion')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                  isBookmarked
                    ? 'bg-amber-100 border-amber-400 text-amber-700 dark:bg-amber-900/50 dark:border-amber-600 dark:text-amber-300'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-400 hover:text-amber-600'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                <span>{isBookmarked ? t(appLang, 'starredQuestion') : t(appLang, 'starQuestion')}</span>
              </button>

              {isExam && !reviewing && (
                <button
                  onClick={() => setFlagged((p) => ({ ...p, [index]: !p[index] }))}
                  className={`p-1.5 rounded-xl border transition ${
                    flagged[index]
                      ? 'bg-purple-50 border-purple-300 text-purple-600 dark:bg-purple-950/40'
                      : 'border-slate-200 dark:border-slate-700 text-slate-400'
                  }`}
                >
                  <Flag className={`w-4 h-4 ${flagged[index] ? 'fill-current' : ''}`} />
                </button>
              )}
            </div>
          </div>

          <div className="p-5 space-y-5">
            {missingSpanish && (
              <div className="text-[11px] px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800">
                {t(appLang, 'noSpanishYet')}
              </div>
            )}

            <h2 className="text-lg sm:text-xl font-semibold leading-snug text-slate-900 dark:text-slate-100">
              {getText(currentQ.text, qLang)}
            </h2>

            {currentQ.image && (
              <div className="relative inline-block">
                <img
                  src={currentQ.image}
                  alt="Maritime diagram"
                  onClick={() => setZoomImg(currentQ.image || null)}
                  className="max-h-60 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white p-2 cursor-zoom-in object-contain"
                />
                <button
                  onClick={() => setZoomImg(currentQ.image || null)}
                  className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-slate-900/75 text-white"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Options */}
            <div className="space-y-3">
              {currentQ.options.map((opt, optIdx) => {
                const isSelected = selectedOpt === optIdx;
                const isCorrectOpt = optIdx === currentQ.correctIndex;

                let style =
                  'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-400';
                if (showCorrection) {
                  if (isCorrectOpt) {
                    style =
                      'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-950 dark:text-emerald-100';
                  } else if (isSelected && !isCorrectOpt) {
                    style =
                      'bg-red-50 dark:bg-red-950/40 border-red-500 text-red-950 dark:text-red-100';
                  } else {
                    style = 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-55';
                  }
                } else if (isSelected) {
                  style =
                    'bg-blue-50 dark:bg-blue-950/40 border-blue-600 text-blue-950 dark:text-blue-100';
                }

                return (
                  <button
                    key={optIdx}
                    onClick={() => handleSelectOption(optIdx)}
                    className={`w-full text-left flex items-start gap-3 p-4 rounded-2xl border-2 transition ${style}`}
                  >
                    <span className="shrink-0 w-7 h-7 rounded-full border border-current/30 flex items-center justify-center text-xs font-bold">
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span className="flex-1 text-sm sm:text-base leading-relaxed">
                      {getText(opt, qLang)}
                    </span>
                    {showCorrection && isCorrectOpt && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    )}
                    {showCorrection && isSelected && !isCorrectOpt && (
                      <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>


          </div>
        </div>

        {/* Question Navigator Strip */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {config.questions.map((q, i) => {
              const ans = answers[i];
              let pill = 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300';
              if (reviewing) {
                pill =
                  ans === q.correctIndex
                    ? 'bg-emerald-500 text-white'
                    : 'bg-red-500 text-white';
              } else if (flagged[i]) {
                pill = 'bg-purple-500 text-white';
              } else if (ans !== undefined) {
                pill = 'bg-blue-600 text-white';
              }
              return (
                <button
                  key={q.id + i}
                  onClick={() => setIndex(i)}
                  className={`shrink-0 w-8 h-8 rounded-lg text-xs font-bold transition ${pill} ${
                    i === index ? 'ring-2 ring-offset-2 ring-blue-500 dark:ring-offset-slate-900' : ''
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      </main>

      {/* Bottom Controls */}
      <footer className="fixed bottom-0 inset-x-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 px-4 py-3 safe-bottom">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <button
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold disabled:opacity-40"
          >
            <ArrowLeft className="w-4 h-4" />
            {t(appLang, 'previous')}
          </button>

          {index < config.questions.length - 1 ? (
            <button
              onClick={() => setIndex((i) => i + 1)}
              className="flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm"
            >
              {t(appLang, 'next')}
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={reviewing ? onExit : handleFinish}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm"
            >
              {reviewing ? t(appLang, 'backHome') : t(appLang, 'finish')}
            </button>
          )}
        </div>
      </footer>

      {/* Image Zoom Modal */}
      {zoomImg && (
        <div
          onClick={() => setZoomImg(null)}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
        >
          <button
            onClick={() => setZoomImg(null)}
            className="absolute top-5 right-5 p-2 rounded-full bg-white/20 text-white"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={zoomImg}
            alt="Zoomed diagram"
            className="max-w-full max-h-[85vh] rounded-xl bg-white p-2 object-contain"
          />
        </div>
      )}
    </div>
  );
};
