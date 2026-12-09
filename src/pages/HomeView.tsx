import React, { useEffect, useMemo, useState } from 'react';
import {
  Anchor,
  BookOpen,
  Clock,
  AlertTriangle,
  Play,
  SlidersHorizontal,
  Check,
  X,
  ChevronRight,
  Award
} from 'lucide-react';
import type { Language, Question, QuestionStats, QuizConfig, UserProfile } from '../types';
import { t } from '../i18n/translations';
import { getCategorySubtitle, isCesTestCategory } from '../utils/categories';


const PropellerIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <circle cx="12" cy="12" r="2.2" />
    <path d="M10.7 10.1C9.2 6.5 9.8 2.6 12 2.6c2.2 0 2.8 3.9 1.3 7.5" />
    <path d="M10.7 10.1C9.2 6.5 9.8 2.6 12 2.6c2.2 0 2.8 3.9 1.3 7.5" transform="rotate(120 12 12)" />
    <path d="M10.7 10.1C9.2 6.5 9.8 2.6 12 2.6c2.2 0 2.8 3.9 1.3 7.5" transform="rotate(240 12 12)" />
  </svg>
);

const CADET_NAME_KEY = 'anchor_cadet_name_v1';
const OFFICER_LOCK_KEY = 'anchor_officer_unlocked_v1';
const OFFICER_DEPT_KEY = 'anchor_officer_dept_v1';

const DECK_CATEGORIES = ['ES', 'FFS', 'LSA', 'COLREGS', 'IALA', 'ICS', 'SMCP', 'SOLAS', 'MARPOL', 'OMI'];
const ENGINE_CATEGORIES = ['MACHINERY', 'ES', 'FFS', 'MARPOL', 'SOLAS', 'LSA', 'OMI'];

interface HomeViewProps {
  lang: Language;
  profile: UserProfile;
  onChangeProfile: (p: UserProfile) => void;
  questions: Question[];
  statsMap: Record<string, QuestionStats>;
  onStartQuiz: (config: QuizConfig) => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const HomeView: React.FC<HomeViewProps> = ({
  lang,
  profile,
  onChangeProfile,
  questions,
  statsMap,
  onStartQuiz
}) => {
  const [selectedCat, setSelectedCat] = useState<string>('ALL');
  const [customCount, setCustomCount] = useState<number>(40);
  const [customMinutes, setCustomMinutes] = useState<number>(30);
  const [showCustomExam, setShowCustomExam] = useState(false);

  const [firstName] = useState<string>(() => {
    try {
      const fn = localStorage.getItem('anchor_cadet_firstname_v1');
      if (fn) return fn.trim().toUpperCase();
      const old = localStorage.getItem(CADET_NAME_KEY);
      if (old) return old.trim().split(/\s+/)[0].toUpperCase();
    } catch {}
    return '';
  });

  const [lastName] = useState<string>(() => {
    try {
      const ln = localStorage.getItem('anchor_cadet_lastname_v1');
      if (ln) return ln.trim().toUpperCase();
      const old = localStorage.getItem(CADET_NAME_KEY);
      if (old) {
        const parts = old.trim().split(/\s+/);
        if (parts.length > 1) return parts.slice(1).join(' ').toUpperCase();
      }
    } catch {}
    return '';
  });

  const displayFullName = (() => {
    const ln = lastName.trim().toUpperCase();
    const fn = firstName.trim().toUpperCase();
    if (ln && fn) return `${ln} ${fn}`;
    if (ln) return ln;
    if (fn) return fn;
    return (t(lang, 'defaultCadetName') || 'CADETE').toUpperCase();
  })();

  const [officerUnlocked, setOfficerUnlocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(OFFICER_LOCK_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [officerDept, setOfficerDept] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem(OFFICER_DEPT_KEY);
      if (saved === 'deck' || saved === 'engine') return saved;
      // fallback if already unlocked earlier:
      if (localStorage.getItem(OFFICER_LOCK_KEY) === 'true') {
        localStorage.setItem(OFFICER_DEPT_KEY, profile);
        return profile;
      }
      return null;
    } catch {
      return null;
    }
  });

  const cesQuestions = useMemo(
    () => questions.filter((q) => isCesTestCategory(q.category)),
    [questions]
  );

  const correctCount = useMemo(() => {
    let count = 0;
    for (const q of cesQuestions) {
      const st = statsMap[q.id];
      if (st && st.correctCount > 0 && !st.isWrongPending) {
        count++;
      }
    }
    return count;
  }, [cesQuestions, statsMap]);

  const correctPct = cesQuestions.length > 0 ? (correctCount / cesQuestions.length) * 100 : 0;

  useEffect(() => {
    if (correctPct > 75) {
      if (!officerUnlocked) {
        setOfficerUnlocked(true);
        try {
          localStorage.setItem(OFFICER_LOCK_KEY, 'true');
        } catch {
          // ignore
        }
      }
      if (!officerDept) {
        setOfficerDept(profile);
        try {
          localStorage.setItem(OFFICER_DEPT_KEY, profile);
        } catch {
          // ignore
        }
      }
    }
  }, [correctPct, officerUnlocked, officerDept, profile]);

  const isOfficerActive = (officerUnlocked || correctPct > 75) && (officerDept ? officerDept === profile : true);

  const rankInfo = useMemo(() => {
    if (isOfficerActive) {
      return {
        label: t(lang, 'rankOfficer'),
        badgeClass: 'bg-black text-amber-400 border border-amber-400/90 font-black shadow-sm shadow-amber-500/20'
      };
    }
    if (correctPct >= 51) {
      return {
        label: t(lang, 'rankAdvanced'),
        badgeClass: 'bg-emerald-400/20 text-emerald-300 border-emerald-400/40'
      };
    }
    if (correctPct >= 25) {
      return {
        label: t(lang, 'rankIntermediate'),
        badgeClass: 'bg-sky-400/20 text-sky-300 border-sky-400/40'
      };
    }
    return {
      label: t(lang, 'rankBeginner'),
      badgeClass: 'bg-slate-400/20 text-slate-200 border-slate-400/30'
    };
  }, [officerUnlocked, correctPct, lang]);

  const startEditName = () => {
    setDraftName(cadetName);
    setEditingName(true);
  };

  const saveCadetName = () => {
    const cleaned = draftName.trim();
    setCadetName(cleaned);
    try {
      if (cleaned) localStorage.setItem(CADET_NAME_KEY, cleaned);
      else localStorage.removeItem(CADET_NAME_KEY);
    } catch {
      // ignore
    }
    setEditingName(false);
  };

  const categories = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const q of questions) {
      counts[q.category] = (counts[q.category] || 0) + 1;
    }
    const allowed = profile === 'deck' ? DECK_CATEGORIES : ENGINE_CATEGORIES;
    const knownAll = new Set([...DECK_CATEGORIES, ...ENGINE_CATEGORIES]);
    return Object.entries(counts)
      .filter(([cat]) => allowed.includes(cat) || !knownAll.has(cat))
      .sort((a, b) => {
        const ia = allowed.indexOf(a[0]);
        const ib = allowed.indexOf(b[0]);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      });
  }, [questions, profile]);

  const cesCategories = useMemo(
    () => categories.filter(([cat]) => isCesTestCategory(cat)),
    [categories]
  );

  const otherCategories = useMemo(
    () => categories.filter(([cat]) => !isCesTestCategory(cat)),
    [categories]
  );

  const cesTotalCount = useMemo(
    () => cesCategories.reduce((sum, [, count]) => sum + count, 0),
    [cesCategories]
  );

  const wrongQuestions = useMemo(
    () => questions.filter((q) => statsMap[q.id]?.isWrongPending),
    [questions, statsMap]
  );

  const getPool = (cat: string) => {
    if (cat === 'ALL') return questions;
    if (cat === 'CES_TEST') return questions.filter((q) => isCesTestCategory(q.category));
    return questions.filter((q) => q.category === cat);
  };

  const launchPractice = (cat: string, startIdx?: number, endIdx?: number) => {
    const pool = getPool(cat);
    const slice =
      startIdx !== undefined && endIdx !== undefined ? pool.slice(startIdx, endIdx) : pool;
    if (slice.length === 0) return;
    const baseLabel =
      cat === 'ALL'
        ? t(lang, 'allCategories')
        : cat === 'CES_TEST'
          ? 'CES-TEST'
          : isCesTestCategory(cat)
            ? `CES-TEST · ${cat}`
            : cat;
    const label =
      startIdx !== undefined
        ? `${baseLabel} (${startIdx + 1}–${Math.min(endIdx!, pool.length)})`
        : baseLabel;
    onStartQuiz({
      mode: 'practice',
      title: `${t(lang, 'practiceMode')} · ${label}`,
      category: cat,
      questions: slice
    });
  };

  const launchExam = (cat: string, count: number, minutes: number) => {
    const pool = getPool(cat);
    const picked = shuffle(pool).slice(0, Math.min(count, pool.length));
    if (picked.length === 0) return;
    const label =
      cat === 'ALL'
        ? t(lang, 'allCategories')
        : cat === 'CES_TEST'
          ? 'CES-TEST'
          : isCesTestCategory(cat)
            ? `CES-TEST · ${cat}`
            : cat;
    onStartQuiz({
      mode: 'exam',
      title: `${t(lang, 'examMode')} · ${label}`,
      category: cat,
      questions: picked,
      durationSec: minutes * 60
    });
  };

  const renderCategoryCard = (cat: string, count: number, highlighted: boolean) => {
    const blocks = Math.ceil(count / 30);
    const subtitle = getCategorySubtitle(cat, lang);

    return (
      <div
        key={cat}
        className={`rounded-2xl p-4 space-y-3 transition ${
          highlighted
            ? 'border-2 border-amber-400/70 dark:border-amber-500/50 bg-gradient-to-br from-amber-50/80 via-white to-blue-50/40 dark:from-amber-950/25 dark:via-slate-900 dark:to-blue-950/30 shadow-sm'
            : 'border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              {highlighted && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[10px] font-black tracking-wide uppercase shadow-sm">
                  <Award className="w-3 h-3" />
                  CES-TEST
                </span>
              )}
              <span className="font-extrabold text-sm text-slate-900 dark:text-white">{cat}</span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                · {count} {t(lang, 'questionsCount')}
              </span>
            </div>
            {subtitle && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>
          <button
            onClick={() => launchPractice(cat)}
            className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              highlighted
                ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-sm'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            {t(lang, 'fullCategory')}
          </button>
        </div>

        {blocks > 1 && (
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: blocks }).map((_, idx) => {
              const s = idx * 30;
              const e = Math.min((idx + 1) * 30, count);
              return (
                <button
                  key={idx}
                  onClick={() => launchPractice(cat, s, e)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                    highlighted
                      ? 'bg-white dark:bg-slate-900 border-amber-300/80 dark:border-amber-700/60 hover:border-amber-500 hover:text-amber-700 dark:hover:text-amber-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-blue-400 hover:text-blue-600'
                  }`}
                >
                  {s + 1}–{e}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Hero Banner */}
      <div
        className={`rounded-3xl p-6 shadow-lg transition-all duration-300 ${
          isOfficerActive
            ? 'bg-black text-white border-2 border-amber-400/90 shadow-amber-500/15'
            : 'bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white border border-blue-900/40'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition ${
                isOfficerActive
                  ? 'bg-black border border-amber-400/90 shadow-md shadow-amber-500/25'
                  : 'bg-blue-500/20 border border-blue-400/30'
              }`}
            >
              {profile === 'engine' ? (
                <PropellerIcon
                  className={`w-6 h-6 ${isOfficerActive ? 'text-amber-400' : 'text-cyan-300'}`}
                />
              ) : (
                <Anchor
                  className={`w-6 h-6 ${isOfficerActive ? 'text-amber-400' : 'text-cyan-300'}`}
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className={`hero-user-name text-xl sm:text-2xl font-black tracking-tight truncate uppercase ${isOfficerActive ? 'text-amber-400' : 'text-white'}`}>
                {displayFullName}
              </h1>
              <div className="mt-1 flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${rankInfo.badgeClass}`}
                >
                  {isOfficerActive && <Award className="w-3 h-3 text-amber-400" />}
                  {rankInfo.label}
                </span>
                <span className="text-[11px] font-semibold text-blue-200/75">
                  {Math.round(correctPct)}%
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-5">
          <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
            <div className="text-2xl font-bold">{questions.length}</div>
            <div className="text-[11px] text-slate-300 uppercase tracking-wider">
              {t(lang, 'questionsCount')}
            </div>
          </div>
          <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
            <div className="text-2xl font-bold">{categories.length}</div>
            <div className="text-[11px] text-slate-300 uppercase tracking-wider">
              {t(lang, 'categoryLabel')}s
            </div>
          </div>
          <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
            <div className="text-2xl font-bold text-amber-300">{wrongQuestions.length}</div>
            <div className="text-[11px] text-slate-300 uppercase tracking-wider">
              {t(lang, 'pendingMistakes')}
            </div>
          </div>
        </div>
  
        {/* Insignia Unificada de Departamento */}
        <div className="mt-4 pt-3.5 border-t border-white/10 flex items-center justify-center">
          <span
            className={`inline-flex items-center justify-center px-4 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider border shadow-sm transition-colors ${
              isOfficerActive
                ? 'bg-black text-amber-400 border-amber-400/90 shadow-amber-500/20'
                : 'bg-slate-800/80 text-cyan-300 border-cyan-400/30'
            }`}
          >
            {profile === 'engine'
              ? (lang === 'es' ? 'DEPARTAMENTO DE MÁQUINAS' : 'ENGINE DEPARTMENT')
              : (lang === 'es' ? 'DEPARTAMENTO DE CUBIERTA' : 'DECK DEPARTMENT')}
          </span>
        </div>
      </div>

      {/* Wrong Questions Quick Card */}
      <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 p-4 flex items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-amber-100 text-sm">
              {t(lang, 'wrongBank')} ({wrongQuestions.length})
            </h2>
            <p className="text-xs text-slate-600 dark:text-amber-200/70 mt-0.5">
              {wrongQuestions.length > 0
                ? lang === 'es'
                  ? 'Repasa tus fallos hasta responderlos bien 2 veces seguidas.'
                  : 'Review missed questions until answered right twice in a row.'
                : t(lang, 'wrongBankEmpty')}
            </p>
          </div>
        </div>
        {wrongQuestions.length > 0 && (
          <button
            onClick={() =>
              onStartQuiz({
                mode: 'practice',
                title: t(lang, 'wrongBank'),
                category: 'WRONG_BANK',
                questions: shuffle(wrongQuestions)
              })
            }
            className="shrink-0 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-sm transition"
          >
            {t(lang, 'reviewWrongBtn')}
          </button>
        )}
      </div>

      {/* Exam Simulator Section */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base">{t(lang, 'examMode')}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t(lang, 'examDesc')}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={() => launchExam('CES_TEST', 75, 60)}
            className="flex items-center justify-between p-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-md shadow-blue-600/20 transition"
          >
            <span className="flex items-center gap-2">
              <Play className="w-4 h-4 fill-current" />
              {t(lang, 'startOfficialExam')}
            </span>
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            onClick={() => setShowCustomExam((v) => !v)}
            className="flex items-center justify-between p-4 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-sm transition"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4" />
              {t(lang, 'customExam')}
            </span>
            <ChevronRight className={`w-4 h-4 transition-transform ${showCustomExam ? 'rotate-90' : ''}`} />
          </button>
        </div>

        {showCustomExam && (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {t(lang, 'categoryLabel')}
                </label>
                <select
                  value={selectedCat}
                  onChange={(e) => setSelectedCat(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                >
                  <option value="ALL">{t(lang, 'allCategories')} ({questions.length})</option>
                  {cesTotalCount > 0 && (
                    <option value="CES_TEST">
                      ★ {t(lang, 'cesTestAllOption')} ({cesTotalCount})
                    </option>
                  )}
                  {categories.map(([cat, count]) => (
                    <option key={cat} value={cat}>
                      {isCesTestCategory(cat) ? `CES-TEST · ${cat}` : cat} ({count})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {t(lang, 'countLabel')}
                </label>
                <input
                  type="number"
                  min={5}
                  max={200}
                  value={customCount}
                  onChange={(e) => setCustomCount(Math.max(5, Number(e.target.value)))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {t(lang, 'durationLabel')}
                </label>
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(Math.max(5, Number(e.target.value)))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <button
              onClick={() => launchExam(selectedCat, customCount, customMinutes)}
              className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 text-white font-bold text-sm hover:opacity-90 transition"
            >
              {t(lang, 'startExam')}
            </button>
          </div>
        )}
      </section>

      {/* Practice Mode by Category & Blocks */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-cyan-100 dark:bg-cyan-900/40 text-cyan-700 dark:text-cyan-300">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-base">{t(lang, 'practiceMode')}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t(lang, 'practiceDesc')}</p>
          </div>
        </div>

        {/* Highlighted CES-TEST Group (ES, FFS, LSA) */}
        {cesCategories.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 px-1">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[11px] font-black tracking-wider uppercase">
                    <Award className="w-3.5 h-3.5" />
                    CES-TEST
                  </span>
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                    {t(lang, 'cesTestSectionTitle')}
                  </h3>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {t(lang, 'cesTestSectionDesc')} ({cesTotalCount} {t(lang, 'questionsCount')})
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {cesCategories.map(([cat, count]) => renderCategoryCard(cat, count, true))}
            </div>
          </div>
        )}

        {/* Other Modules (SOLAS, MARPOL, SMCP, OMI, etc.) */}
        {otherCategories.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <h3 className="px-1 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t(lang, 'otherModulesTitle')}
            </h3>
            <div className="space-y-3">
              {otherCategories.map(([cat, count]) => renderCategoryCard(cat, count, false))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};