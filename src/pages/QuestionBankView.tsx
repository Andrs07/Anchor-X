import React, { useMemo, useState } from 'react';
import {
  Search,
  Languages,
  Eye,
  EyeOff,
  Edit3,
  Star,
  AlertCircle,
  CheckCircle2,
  X
} from 'lucide-react';
import type { Language, Question, QuestionStats } from '../types';
import { t } from '../i18n/translations';
import { db } from '../db/database';
import { isCesTestCategory } from '../utils/categories';

function normalize(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

interface QuestionBankViewProps {
  lang: Language;
  questions: Question[];
  statsMap: Record<string, QuestionStats>;
  onQuestionsChanged: () => void;
}

export const QuestionBankView: React.FC<QuestionBankViewProps> = ({
  lang,
  questions,
  statsMap,
  onQuestionsChanged
}) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | 'wrong' | 'bookmarked' | 'translated'>('all');
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [qLangMap, setQLangMap] = useState<Record<string, Language>>({});
  const [editing, setEditing] = useState<Question | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(questions.map((q) => q.category))).sort(),
    [questions]
  );

  const filtered = useMemo(() => {
    const normalizedQuery = normalize(search.trim());
    const tokens = normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : [];
    return questions.filter((q) => {
      if (catFilter !== 'ALL' && q.category !== catFilter) return false;
      if (statusFilter === 'wrong' && !statsMap[q.id]?.isWrongPending) return false;
      if (statusFilter === 'bookmarked' && !statsMap[q.id]?.bookmarked) return false;
      if (statusFilter === 'translated' && !q.text.es?.trim()) return false;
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
  }, [questions, search, catFilter, statusFilter, statsMap]);

  const handleSaveEdit = async () => {
    if (!editing) return;
    await db.questions.put(editing);
    setEditing(null);
    onQuestionsChanged();
  };

  return (
    <div className="space-y-4 pb-24">
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-sm">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(lang, 'searchPlaceholder')}
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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

        <div className="flex flex-wrap gap-2">
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold"
          >
            <option value="ALL">{t(lang, 'allCategories')}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {isCesTestCategory(c) ? `CES-TEST · ${c}` : c}
              </option>
            ))}
          </select>

          {(['all', 'wrong', 'bookmarked', 'translated'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {st === 'all' && t(lang, 'filterAll')}
              {st === 'wrong' && t(lang, 'filterWrong')}
              {st === 'bookmarked' && t(lang, 'filterBookmarked')}
              {st === 'translated' && t(lang, 'filterTranslated')}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-500">
          {filtered.length} {t(lang, 'questionsCount')}
        </div>
      </div>

      {/* List (paginated to first 80 for crisp mobile scroll) */}
      <div className="space-y-3">
        {filtered.slice(0, 80).map((q) => {
          const ql = qLangMap[q.id] || lang;
          const isRev = Boolean(revealed[q.id]);
          const st = statsMap[q.id];
          const textShown = ql === 'es' && q.text.es?.trim() ? q.text.es : q.text.en;
          const correctOpt = q.options[q.correctIndex];
          const ansShown =
            ql === 'es' && correctOpt?.es?.trim() ? correctOpt.es : correctOpt?.en || '';
          const expShown =
            ql === 'es' && q.explanation.es?.trim()
              ? q.explanation.es
              : q.explanation.en || '';

          return (
            <div
              key={q.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  {isCesTestCategory(q.category) && (
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500 text-slate-950">
                      CES-TEST
                    </span>
                  )}
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300">
                    {q.category} · {q.id}
                  </span>
                  {st?.isWrongPending && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600">
                      <AlertCircle className="w-3.5 h-3.5" />
                    </span>
                  )}
                  {st?.bookmarked && (
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-current" />
                  )}
                  {q.text.es?.trim() && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">
                      ES+EN
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() =>
                      setQLangMap((p) => ({ ...p, [q.id]: ql === 'es' ? 'en' : 'es' }))
                    }
                    className="px-2 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold flex items-center gap-1"
                  >
                    <Languages className="w-3 h-3" />
                    {ql.toUpperCase()}
                  </button>
                  <button
                    onClick={() => setEditing(JSON.parse(JSON.stringify(q)))}
                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    title={t(lang, 'editQuestion')}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-sm font-medium text-slate-800 dark:text-slate-100 leading-snug">
                {textShown}
              </p>

              {q.image && (
                <img
                  src={q.image}
                  alt="Symbol"
                  className="max-h-32 rounded-xl border border-slate-200 dark:border-slate-700 bg-white p-1"
                />
              )}

              <button
                onClick={() => setRevealed((p) => ({ ...p, [q.id]: !isRev }))}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-blue-400"
              >
                {isRev ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {isRev ? t(lang, 'hideAnswer') : t(lang, 'showAnswer')}
              </button>

              {isRev && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 space-y-1.5">
                  <div className="flex items-start gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-200">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{ansShown}</span>
                  </div>
                  {expShown && (
                    <p className="text-xs text-slate-700 dark:text-slate-300 pl-6">{expShown}</p>
                  )}
                  {q.reference && (
                    <p className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 pl-6">
                      {q.reference}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Inline Edit / Translate Modal */}
      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-5 space-y-4 border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">
                {t(lang, 'editQuestion')} · {editing.id}
              </h3>
              <button onClick={() => setEditing(null)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="text-xs font-bold text-slate-500">Pregunta (EN)</label>
                <textarea
                  rows={2}
                  value={editing.text.en}
                  onChange={(e) =>
                    setEditing({ ...editing, text: { ...editing.text, en: e.target.value } })
                  }
                  className="w-full mt-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent p-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500">Pregunta (ES)</label>
                <textarea
                  rows={2}
                  value={editing.text.es}
                  onChange={(e) =>
                    setEditing({ ...editing, text: { ...editing.text, es: e.target.value } })
                  }
                  className="w-full mt-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent p-2 text-xs"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500">Opciones (EN / ES)</label>
                {editing.options.map((opt, idx) => (
                  <div key={idx} className="grid grid-cols-1 gap-1 p-2 rounded-xl bg-slate-50 dark:bg-slate-800">
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        checked={editing.correctIndex === idx}
                        onChange={() => setEditing({ ...editing, correctIndex: idx })}
                      />
                      <input
                        type="text"
                        value={opt.en}
                        onChange={(e) => {
                          const opts = [...editing.options];
                          opts[idx] = { ...opts[idx], en: e.target.value };
                          setEditing({ ...editing, options: opts });
                        }}
                        placeholder={`Option ${String.fromCharCode(65 + idx)} (EN)`}
                        className="flex-1 bg-transparent border-b border-slate-300 dark:border-slate-600 text-xs py-0.5"
                      />
                    </div>
                    <input
                      type="text"
                      value={opt.es}
                      onChange={(e) => {
                        const opts = [...editing.options];
                        opts[idx] = { ...opts[idx], es: e.target.value };
                        setEditing({ ...editing, options: opts });
                      }}
                      placeholder={`Opción ${String.fromCharCode(65 + idx)} (ES)`}
                      className="ml-5 bg-transparent border-b border-slate-200 dark:border-slate-700 text-xs py-0.5"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500">Explicación (ES)</label>
                <textarea
                  rows={2}
                  value={editing.explanation.es}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      explanation: { ...editing.explanation, es: e.target.value }
                    })
                  }
                  className="w-full mt-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent p-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500">Referencia (SOLAS/IMO)</label>
                <input
                  type="text"
                  value={editing.reference || ''}
                  onChange={(e) => setEditing({ ...editing, reference: e.target.value })}
                  className="w-full mt-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent p-2 text-xs"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={handleSaveEdit}
                className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm"
              >
                {t(lang, 'saveChanges')}
              </button>
              <button
                onClick={() => setEditing(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-sm font-semibold"
              >
                {t(lang, 'cancel')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
