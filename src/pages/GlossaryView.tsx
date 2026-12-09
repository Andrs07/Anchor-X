import React, { useMemo, useState } from 'react';
import {
  BookA,
  Search,
  Lightbulb,
  Languages,
  X,
  MessageSquareQuote,
  Eye,
  EyeOff,
  ListChecks
} from 'lucide-react';
import type { GlossaryTerm, Language } from '../types';
import { t } from '../i18n/translations';
import glossaryData from '../data/glossaryTerms.json';

interface GlossaryViewProps {
  lang: Language;
}

const CATEGORIES = ['ALL', 'SMCP', 'VTS', 'LSA', 'FFS', 'ES', 'NORMATIVA'] as const;
type CatFilter = (typeof CATEGORIES)[number];

function normalize(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const CATEGORY_LABELS: Record<CatFilter, { es: string; en: string }> = {
  ALL: { es: 'Todos', en: 'All' },
  SMCP: { es: 'SMCP', en: 'SMCP' },
  VTS: { es: 'VTS', en: 'VTS' },
  LSA: { es: 'LSA (CES)', en: 'LSA (CES)' },
  FFS: { es: 'FFS (CES)', en: 'FFS (CES)' },
  ES: { es: 'ES (CES)', en: 'ES (CES)' },
  NORMATIVA: { es: 'Normativa', en: 'Regulations' }
};

export const GlossaryView: React.FC<GlossaryViewProps> = ({ lang }) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<CatFilter>('ALL');
  const [sortLang, setSortLang] = useState<Language>(lang);
  const [itemLangMap, setItemLangMap] = useState<Record<string, Language>>({});
  const [quickReviewMode, setQuickReviewMode] = useState<boolean>(false);
  const [revealedMap, setRevealedMap] = useState<Record<string, boolean>>({});

  const terms = glossaryData as GlossaryTerm[];

  const filtered = useMemo(() => {
    const q = normalize(search.trim());
    const list = terms.filter((item) => {
      if (catFilter !== 'ALL' && item.category !== catFilter) return false;
      if (!q) return true;
      return (
        normalize(item.en).includes(q) ||
        normalize(item.es).includes(q) ||
        (item.abbr && normalize(item.abbr).includes(q)) ||
        normalize(item.definition.es).includes(q) ||
        normalize(item.definition.en).includes(q) ||
        (item.example &&
          (normalize(item.example.es).includes(q) || normalize(item.example.en).includes(q))) ||
        (item.tip && (normalize(item.tip.es).includes(q) || normalize(item.tip.en).includes(q)))
      );
    });
    return [...list].sort((a, b) => {
      const aVal = sortLang === 'es' ? a.es : a.en;
      const bVal = sortLang === 'es' ? b.es : b.en;
      return aVal.localeCompare(bVal, sortLang);
    });
  }, [terms, search, catFilter, sortLang]);

  const toggleReveal = (id: string) => {
    setRevealedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Header Card */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-cyan-900/40 text-cyan-700 dark:text-cyan-300 flex items-center justify-center">
              <BookA className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold">{t(lang, 'glossaryTitle')}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t(lang, 'glossarySubtitle')}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-cyan-100 dark:bg-cyan-900/40 text-cyan-800 dark:text-cyan-200 text-xs font-extrabold whitespace-nowrap">
            {filtered.length} {t(lang, 'glossaryTermsCount')}
          </span>
        </div>

        {/* Mode Switch: Dictionary vs Quick Review */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => setQuickReviewMode(false)}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold border transition ${
              !quickReviewMode
                ? 'bg-cyan-600 text-white border-cyan-600 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            <BookA className="w-3.5 h-3.5" />
            <span>{t(lang, 'glossaryDictMode')}</span>
          </button>
          <button
            onClick={() => {
              setQuickReviewMode(true);
              setRevealedMap({});
            }}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold border transition ${
              quickReviewMode
                ? 'bg-cyan-600 text-white border-cyan-600 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            <ListChecks className="w-3.5 h-3.5" />
            <span>{t(lang, 'glossaryQuickReview')}</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(lang, 'glossarySearchPlaceholder')}
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Category Chips + Sort Toggle */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCatFilter(cat)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap border transition ${
                  catFilter === cat
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {CATEGORY_LABELS[cat][lang]}
              </button>
            ))}
          </div>

          <button
            onClick={() => setSortLang((prev) => (prev === 'es' ? 'en' : 'es'))}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
          >
            <Languages className="w-3 h-3" />
            <span>
              {t(lang, 'glossarySortBy')}: {sortLang.toUpperCase()} A–Z
            </span>
          </button>
        </div>
      </div>

      {/* Results List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2">
          <BookA className="w-9 h-9 text-slate-400 mx-auto opacity-75" />
          <p className="text-sm text-slate-500 dark:text-slate-400">{t(lang, 'glossaryEmpty')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const defLang = itemLangMap[item.id] || lang;
            const isCes = item.category === 'LSA' || item.category === 'FFS' || item.category === 'ES';
            const isRevealed = !quickReviewMode || Boolean(revealedMap[item.id]);

            return (
              <div
                key={item.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                        {sortLang === 'en' ? item.en : item.es}
                      </h3>
                      {item.abbr && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-black text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          {item.abbr}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-blue-600 dark:text-cyan-300">
                      {sortLang === 'en' ? `ES: ${item.es}` : `EN: ${item.en}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isCes && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                        CES-TEST
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                      {item.category}
                    </span>
                    
                    <button
                      onClick={() =>
                        setItemLangMap((p) => ({
                          ...p,
                          [item.id]: (p[item.id] || lang) === 'es' ? 'en' : 'es'
                        }))
                      }
                      title="EN / ES"
                      className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                    >
                      {defLang.toUpperCase()}
                    </button>
                  </div>
                </div>

                {quickReviewMode && !isRevealed ? (
                  <button
                    onClick={() => toggleReveal(item.id)}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200/70 dark:hover:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-700 text-xs font-bold text-cyan-600 dark:text-cyan-300 inline-flex items-center justify-center gap-1.5 transition"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{t(lang, 'glossaryShowDef')}</span>
                  </button>
                ) : (
                  <>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {item.definition[defLang]}
                    </p>

                    {item.example && (
                      <div className="flex items-start gap-2 p-2.5 rounded-xl bg-cyan-50/70 dark:bg-cyan-950/30 border border-cyan-200/80 dark:border-cyan-800/50 text-xs text-cyan-950 dark:text-cyan-100">
                        <MessageSquareQuote className="w-3.5 h-3.5 shrink-0 mt-0.5 text-cyan-600 dark:text-cyan-400" />
                        <span>
                          <strong className="font-bold">{t(lang, 'glossaryExample')}: </strong>
                          <em>“{item.example[defLang]}”</em>
                        </span>
                      </div>
                    )}

                    {item.tip && (
                      <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 text-xs text-amber-900 dark:text-amber-200">
                        <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                        <span>
                          <strong className="font-bold">{t(lang, 'glossaryTip')}: </strong>
                          {item.tip[defLang]}
                        </span>
                      </div>
                    )}

                    {quickReviewMode && (
                      <div className="flex justify-end pt-0.5">
                        <button
                          onClick={() => toggleReveal(item.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-slate-200"
                        >
                          <EyeOff className="w-3 h-3" />
                          <span>{t(lang, 'glossaryHideDef')}</span>
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
