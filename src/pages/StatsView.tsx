import React, { useMemo } from 'react';
import { BarChart3, CheckCircle2, AlertTriangle, Trash2, History } from 'lucide-react';
import type { ExamAttempt, Language, Question, QuestionStats } from '../types';
import { t } from '../i18n/translations';
import { db } from '../db/database';
import { isCesTestCategory } from '../utils/categories';

interface StatsViewProps {
  lang: Language;
  questions: Question[];
  statsMap: Record<string, QuestionStats>;
  attempts: ExamAttempt[];
  onDataCleared: () => void;
}

export const StatsView: React.FC<StatsViewProps> = ({
  lang,
  questions,
  statsMap,
  attempts,
  onDataCleared
}) => {
  const overview = useMemo(() => {
    let totalAttempts = 0;
    let totalCorrect = 0;
    let answeredUnique = 0;
    let wrongPending = 0;

    for (const st of Object.values(statsMap)) {
      if (st.attempts > 0) answeredUnique++;
      if (st.isWrongPending) wrongPending++;
      totalAttempts += st.attempts;
      totalCorrect += st.correctCount;
    }

    const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
    return { accuracy, answeredUnique, wrongPending, examsCount: attempts.length };
  }, [statsMap, attempts]);

  const byCategory = useMemo(() => {
    const map: Record<string, { total: number; answered: number; correct: number; tries: number }> =
      {};
    for (const q of questions) {
      if (!map[q.category]) {
        map[q.category] = { total: 0, answered: 0, correct: 0, tries: 0 };
      }
      map[q.category].total++;
      const st = statsMap[q.id];
      if (st && st.attempts > 0) {
        map[q.category].answered++;
        map[q.category].correct += st.correctCount;
        map[q.category].tries += st.attempts;
      }
    }
    return Object.entries(map);
  }, [questions, statsMap]);

  const handleReset = async () => {
    if (!window.confirm(t(lang, 'confirmReset'))) return;
    await db.stats.clear();
    await db.attempts.clear();
    onDataCleared();
  };

  return (
    <div className="space-y-5 pb-24">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-blue-600" />
          {t(lang, 'statsTitle')}
        </h1>
        <button
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:underline"
        >
          <Trash2 className="w-3.5 h-3.5" />
          {t(lang, 'resetProgress')}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-2xl font-black text-blue-600">{overview.accuracy}%</div>
          <div className="text-xs text-slate-500 mt-0.5">{t(lang, 'overallAccuracy')}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-2xl font-black text-emerald-600">
            {overview.answeredUnique}/{questions.length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">{t(lang, 'answeredQuestions')}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-2xl font-black text-amber-600 flex items-center gap-1.5">
            <AlertTriangle className="w-5 h-5" />
            {overview.wrongPending}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">{t(lang, 'pendingMistakes')}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-2xl font-black text-slate-800 dark:text-white">
            {overview.examsCount}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">{t(lang, 'examsTaken')}</div>
        </div>
      </div>

      {/* By Category */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <h2 className="font-bold text-sm">{t(lang, 'byCategory')}</h2>
        {byCategory.map(([cat, data]) => {
          const acc = data.tries > 0 ? Math.round((data.correct / data.tries) * 100) : 0;
          const cov = data.total > 0 ? Math.round((data.answered / data.total) * 100) : 0;
          return (
            <div key={cat} className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  {isCesTestCategory(cat) && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[9px] font-black tracking-wide">
                      CES-TEST
                    </span>
                  )}
                  {cat} ({data.answered}/{data.total})
                </span>
                <span className="text-blue-600 dark:text-blue-400">
                  {acc}% {t(lang, 'accuracy').toLowerCase()}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-600 to-cyan-500 rounded-full"
                  style={{ width: `${cov}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent History */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h2 className="font-bold text-sm flex items-center gap-2">
          <History className="w-4 h-4 text-slate-400" />
          {t(lang, 'recentHistory')}
        </h2>

        {attempts.length === 0 ? (
          <p className="text-xs text-slate-500">{t(lang, 'noHistory')}</p>
        ) : (
          <div className="space-y-2">
            {attempts.slice(0, 15).map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 text-xs"
              >
                <div>
                  <div className="font-bold">
                    {a.mode === 'exam' ? t(lang, 'examMode') : t(lang, 'practiceMode')} ·{' '}
                    {a.category}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {new Date(a.date).toLocaleString()}
                  </div>
                </div>
                <div className="text-right">
                  <div
                    className={`font-black text-sm flex items-center gap-1 justify-end ${
                      a.passed ? 'text-emerald-600' : 'text-red-500'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {a.percentage}%
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {a.score}/{a.total}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
