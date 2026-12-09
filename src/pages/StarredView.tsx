import React, { useMemo, useState } from 'react';
import {
  Star,
  Search,
  Play,
  ClipboardCheck,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Trash2,
  Languages,
  X
} from 'lucide-react';
import type { Language, Question, QuestionStats, QuizConfig } from '../types';
import { t } from '../i18n/translations';
import { toggleBookmark } from '../db/database';
import { isCesTestCategory } from '../utils/categories';

function normalize(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

interface StarredViewProps {
  lang: Language;
  questions: Question[];
  statsMap: Record<string, QuestionStats>;
  onStartQuiz: (config: QuizConfig) => void;
  onChanged: () => void;
}

export const StarredView: React.FC<StarredViewProps> = ({
  lang,
  questions,
  statsMap,
  onStartQuiz,
  onChanged
}) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [itemLang, setItemLang] = useState<Record<string, Language>>({});

  const starredQuestions = useMemo(
    () => questions.filter((q) => Boolean(statsMap[q.id]?.bookmarked)),
    [questions, statsMap]
  );

  const categories = useMemo(() => {
    const set = new Set(starredQuestions.map((q) => q.category));
    return ['ALL', ...Array.from(set).sort()];
  }, [starredQuestions]);

  const filtered = useMemo(() => {
    const normalizedQuery = normalize(search.trim());
    const tokens = normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : [];
    return starredQuestions.filter((q) => {
      if (catFilter !== 'ALL' && q.category !== catFilter) return false;
      if (tokens.length === 0) return true;
      const haystack = normalize(
        [
          q.id,
          q.category,
          q.text.en,
          q.text.es || '',
          ...q.options.flatMap((o) => [o.en || '', o.es || '']),
          q.explanation?.en || '',
          q.explanation?.es || '',
          q.reference || ''
        ].join(' ')
      );
      return tokens.every((tok) => haystack.includes(tok));
    });
  }, [starredQuestions, catFilter, search]);

  const handleRemoveStar = async (qid: string) => {
    await toggleBookmark(qid);
    onChanged();
  };

  const launchPractice = () => {
    if (filtered.length === 0) return;
    onStartQuiz({
      mode: 'practice',
      title: t(lang, 'starredTitle'),
      category: catFilter === 'ALL' ? 'DESTACADAS' : catFilter,
      questions: filtered
    });
  };

  const launchExam = () => {
    if (filtered.length === 0) return;
    const shuffled = [...filtered].sort(() => Math.random() - 0.5);
    onStartQuiz({
      mode: 'exam',
      title: t(lang, 'examStarred'),
      category: catFilter === 'ALL' ? 'DESTACADAS' : catFilter,
      questions: shuffled,
      durationSec: Math.max(300, shuffled.length * 48)
    });
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Header Card */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Star className="w-5 h-5 fill-current" />
            </div>
            <div>
              <h2 className="text-base font-extrabold">{t(lang, 'starredTitle')}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t(lang, 'starredSubtitle')}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-md bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 text-xs font-extrabold">
            {starredQuestions.length}
          </span>
        </div>

        {starredQuestions.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              onClick={launchPractice}
              disabled={filtered.length === 0}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold transition"
            >
              <Play className="w-4 h-4" />
              <span>{t(lang, 'practiceStarred')} ({filtered.length})</span>
            </button>
            <button
              onClick={launchExam}
              disabled={filtered.length === 0}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-slate-950 text-xs font-bold transition"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>{t(lang, 'examStarred')}</span>
            </button>
          </div>
        )}
      </div>

      {/* Search & Category Filter */}
      {starredQuestions.length > 0 && (
        <div className="space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(lang, 'searchPlaceholder')}
              className="w-full pl-9 pr-9 py-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                aria-label={t(lang, 'close')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {categories.length > 2 && (
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCatFilter(cat)}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap border transition ${
                    catFilter === cat
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {cat === 'ALL' ? t(lang, 'filterAll') : cat}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {starredQuestions.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3">
          <Star className="w-10 h-10 text-amber-400 mx-auto opacity-80" />
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-sm mx-auto leading-relaxed">
            {t(lang, 'starredEmpty')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((q) => {
            const isOpen = Boolean(expanded[q.id]);
            const qLang = itemLang[q.id] || lang;
            const qText = qLang === 'es' && q.text.es?.trim() ? q.text.es : q.text.en;
            const expText =
              qLang === 'es' && q.explanation?.es?.trim()
                ? q.explanation.es
                : q.explanation?.en || q.explanation?.es || '';

            return (
              <div
                key={q.id}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm"
              >
                <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {isCesTestCategory(q.category) && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-black">
                        CES-TEST
                      </span>
                    )}
                    <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                      {q.category} · #{q.id}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() =>
                        setItemLang((prev) => ({
                          ...prev,
                          [q.id]: (prev[q.id] || lang) === 'es' ? 'en' : 'es'
                        }))
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                    >
                      <Languages className="w-3 h-3" />
                      {qLang.toUpperCase()}
                    </button>
                    <button
                      onClick={() => handleRemoveStar(q.id)}
                      title={t(lang, 'removeStar')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-300 dark:border-amber-700 hover:bg-red-50 hover:text-red-600 hover:border-red-300 transition"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="p-4 space-y-3">
                  <p className="text-sm font-semibold leading-snug">{qText}</p>

                  {q.image && (
                    <img
                      src={q.image}
                      alt="Diagram"
                      className="max-h-40 rounded-lg border border-slate-200 dark:border-slate-700 bg-white p-1.5 object-contain"
                    />
                  )}

                  <button
                    onClick={() => setExpanded((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                    className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400"
                  >
                    {isOpen ? (
                      <>
                        <ChevronUp className="w-4 h-4" />
                        {t(lang, 'hideAnswer')}
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-4 h-4" />
                        {t(lang, 'showAnswer')}
                      </>
                    )}
                  </button>

                  {isOpen && (
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="space-y-1.5">
                        {q.options.map((opt, idx) => {
                          const isCorrect = idx === q.correctIndex;
                          const oText =
                            qLang === 'es' && opt.es?.trim() ? opt.es : opt.en;
                          return (
                            <div
                              key={idx}
                              className={`text-xs p-2.5 rounded-lg border flex items-start gap-2 ${
                                isCorrect
                                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-900 dark:text-emerald-100 font-semibold'
                                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {isCorrect && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                              )}
                              <span>{oText}</span>
                            </div>
                          );
                        })}
                      </div>

                      {expText && (
                        <div className="text-xs p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200">
                          <span className="font-bold">{t(lang, 'explanation')}: </span>
                          {expText}
                        </div>
                      )}
                      {q.reference && (
                        <p className="text-[11px] text-slate-500">
                          <span className="font-bold">{t(lang, 'reference')}: </span>
                          {q.reference}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
