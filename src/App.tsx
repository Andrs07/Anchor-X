import React, { useCallback, useEffect, useState } from 'react';
import {
  Anchor,
  BookMarked,
  BarChart3,
  Star,
  FolderUp,
  Moon,
  Languages,
  BookA,
  Menu,
  X,
  Compass,
  Wrench,
  Ship,
  FileBadge2,
  ShieldAlert,
  Settings,
  GraduationCap
} from 'lucide-react';
import { App as CapApp } from '@capacitor/app';
import type {
  ActiveTab,
  AppSettings,
  ExamAttempt,
  Language,
  Question,
  QuestionStats,
  QuizConfig,
  ThemeMode,
  UserProfile
} from './types';
import {
  DEFAULT_SETTINGS,
  applyThemeToDocument,
  db,
  initializeDatabase
} from './db/database';
import { t } from './i18n/translations';
import { isCesTestCategory } from './utils/categories';
import { HomeView } from './pages/HomeView';
import { QuizSession } from './pages/QuizSession';
import { QuestionBankView } from './pages/QuestionBankView';
import { StatsView } from './pages/StatsView';
import { StarredView } from './pages/StarredView';
import { ImportManagerView } from './pages/ImportManagerView';
import { GlossaryView } from './pages/GlossaryView';
import { ReferenceGuideView } from './pages/ReferenceGuideView';
import { ToolsView } from './pages/ToolsView';
import { CertificatesView } from './pages/CertificatesView';
import { EmergencyGuideView } from './pages/EmergencyGuideView';
import { SettingsView } from './pages/SettingsView';
import {
  loadNavLayout,
  saveNavLayout,
  type NavItemId,
  type NavLayout
} from './utils/navigation';

const PropellerIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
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

const THEME_ORDER: ThemeMode[] = ['dark', 'maritime'];

const NAV_META: Record<
  NavItemId,
  { icon: React.ComponentType<{ className?: string }>; drawerAccent: string; activeBg: string }
> = {
  home: {
    icon: GraduationCap,
    drawerAccent: 'bg-sky-950/45 text-sky-300 hover:bg-sky-900/45',
    activeBg: 'bg-sky-600 text-white'
  },
  bank: {
    icon: BookMarked,
    drawerAccent: 'bg-violet-950/45 text-violet-300 hover:bg-violet-900/45',
    activeBg: 'bg-violet-600 text-white'
  },
  stats: {
    icon: BarChart3,
    drawerAccent: 'bg-lime-950/45 text-lime-300 hover:bg-lime-900/45',
    activeBg: 'bg-lime-600 text-slate-950'
  },
  starred: {
    icon: Star,
    drawerAccent: 'bg-amber-950/45 text-amber-300 hover:bg-amber-900/45',
    activeBg: 'bg-amber-500 text-slate-950'
  },
  emergency: {
    icon: ShieldAlert,
    drawerAccent: 'bg-red-950/40 text-red-300 hover:bg-red-900/40',
    activeBg: 'bg-red-600 text-white'
  },
  certs: {
    icon: FileBadge2,
    drawerAccent: 'bg-teal-950/40 text-teal-300 hover:bg-teal-900/40',
    activeBg: 'bg-teal-600 text-white'
  },
  tools: {
    icon: Wrench,
    drawerAccent: 'bg-indigo-950/40 text-indigo-300 hover:bg-indigo-900/40',
    activeBg: 'bg-indigo-600 text-white'
  },
  guide: {
    icon: Compass,
    drawerAccent: 'bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/40',
    activeBg: 'bg-emerald-600 text-white'
  },
  glossary: {
    icon: BookA,
    drawerAccent: 'bg-cyan-950/40 text-cyan-300 hover:bg-cyan-900/40',
    activeBg: 'bg-cyan-600 text-white'
  },
  import: {
    icon: FolderUp,
    drawerAccent: 'bg-blue-950/50 text-blue-300 hover:bg-blue-900/50',
    activeBg: 'bg-blue-600 text-white'
  }
};

export function App() {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [tab, setTab] = useState<ActiveTab>('home');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [statsMap, setStatsMap] = useState<Record<string, QuestionStats>>({});
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [activeQuiz, setActiveQuiz] = useState<QuizConfig | null>(null);

  const [navLayout, setNavLayout] = useState<NavLayout>(() => loadNavLayout());
  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem('anchor_profile_v1');
      if (saved === 'deck' || saved === 'engine') return saved;
    } catch {
      // ignore
    }
    return 'deck';
  });

  const handleChangeLayout = (next: NavLayout) => {
    setNavLayout(next);
    saveNavLayout(next);
  };

  const handleChangeProfile = (p: UserProfile) => {
    setProfile(p);
    try {
      localStorage.setItem('anchor_profile_v1', p);
    } catch {
      // ignore
    }
  };

  const loadData = useCallback(async () => {
    const [qs, sts, atts] = await Promise.all([
      db.questions.toArray(),
      db.stats.toArray(),
      db.attempts.orderBy('date').reverse().toArray()
    ]);
    const sMap: Record<string, QuestionStats> = {};
    for (const s of sts) sMap[s.questionId] = s;
    setQuestions(qs);
    setStatsMap(sMap);
    setAttempts(atts);
  }, []);

  useEffect(() => {
    (async () => {
      const s = await initializeDatabase();
      const safeTheme: ThemeMode = s.theme === 'dark' ? 'dark' : 'maritime';
      setSettings({ ...s, theme: safeTheme, darkMode: true });
      applyThemeToDocument(safeTheme);
      await loadData();
      setReady(true);
    })();
  }, [loadData]);

  // Handle Android hardware Back button cleanly
  useEffect(() => {
    const listener = CapApp.addListener('backButton', ({ canGoBack }) => {
      if (drawerOpen) {
        setDrawerOpen(false);
      } else if (activeQuiz) {
        setActiveQuiz(null);
      } else if (tab !== 'home') {
        setTab('home');
      } else if (!canGoBack) {
        CapApp.exitApp();
      }
    });
    return () => {
      listener.then((l) => l.remove());
    };
  }, [activeQuiz, tab, drawerOpen]);

  const lang: Language = settings.language;

  const getNavLabel = useCallback(
    (id: NavItemId): string => {
      switch (id) {
        case 'home':
          return t(lang, 'navHome');
        case 'bank':
          return t(lang, 'navBank');
        case 'stats':
          return t(lang, 'navStats');
        case 'starred':
          return t(lang, 'navStarred');
        case 'emergency':
          return t(lang, 'navEmergency');
        case 'certs':
          return t(lang, 'navCerts');
        case 'tools':
          return t(lang, 'navTools');
        case 'guide':
          return t(lang, 'navGuide');
        case 'glossary':
          return t(lang, 'navGlossary');
        case 'import':
          return t(lang, 'navImport');
      }
    },
    [lang]
  );

  const toggleLanguage = async () => {
    const nextLang = settings.language === 'es' ? 'en' : 'es';
    const next: AppSettings = { ...settings, language: nextLang };
    setSettings(next);
    await db.settings.put(next);
  };

  const setTheme = async (theme: ThemeMode) => {
    const next: AppSettings = { ...settings, theme, darkMode: true };
    setSettings(next);
    applyThemeToDocument(theme);
    await db.settings.put(next);
  };

  const cycleTheme = async () => {
    const currentIdx = THEME_ORDER.indexOf(settings.theme === 'dark' ? 'dark' : 'maritime');
    const nextTheme = THEME_ORDER[(currentIdx + 1) % THEME_ORDER.length];
    await setTheme(nextTheme);
  };

  const navigateToTab = useCallback((nextTab: ActiveTab) => {
    setTab(nextTab);
    window.scrollTo({ top: 0 });
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs tracking-widest uppercase text-slate-400">Anchor</p>
        </div>
      </div>
    );
  }

  if (activeQuiz) {
    return (
      <QuizSession
        config={activeQuiz}
        appLang={settings.language}
        passThreshold={settings.passThreshold}
        masteryStreak={settings.masteryStreak}
        statsMap={statsMap}
        onStatsUpdated={loadData}
        onExit={() => setActiveQuiz(null)}
      />
    );
  }

  const isOfficer = (() => {
    let unlocked = false;
    try {
      if (localStorage.getItem('anchor_officer_unlocked_v1') === 'true') unlocked = true;
    } catch {
      // ignore
    }
    if (!unlocked) {
      const cesQs = questions.filter((q) => isCesTestCategory(q.category));
      if (cesQs.length > 0) {
        let correct = 0;
        for (const q of cesQs) {
          const st = statsMap[q.id];
          if (st && st.correctCount > 0 && !st.isWrongPending) correct++;
        }
        if ((correct / cesQs.length) * 100 > 75) unlocked = true;
      }
    }
    if (!unlocked) return false;

    // Check earned department (mention)
    try {
      let earnedDept = localStorage.getItem('anchor_officer_dept_v1');
      if (!earnedDept) {
        earnedDept = profile;
        localStorage.setItem('anchor_officer_dept_v1', profile);
      }
      // Only active if viewing the department where officer was achieved
      return earnedDept === profile;
    } catch {
      return true;
    }
  })();

  const drawerLastName = (() => {
    try {
      const ln = localStorage.getItem('anchor_cadet_lastname_v1');
      if (ln && ln.trim()) return ln.trim().toUpperCase();
      const old = localStorage.getItem('anchor_cadet_name_v1');
      if (old && old.trim()) {
        const parts = old.trim().split(/\s+/);
        if (parts.length > 1) return parts.slice(1).join(' ').toUpperCase();
        return parts[0].toUpperCase();
      }
    } catch {}
    return '';
  })();

  const drawerRankLabel = isOfficer
    ? profile === 'engine'
      ? t(lang, 'drawerEngineOfficer')
      : t(lang, 'drawerDeckOfficer')
    : t(lang, 'drawerCadet');

  const currentTheme: ThemeMode = settings.theme === 'dark' ? 'dark' : 'maritime';
  const ThemeIcon = currentTheme === 'dark' ? Moon : Ship;
  const themeLabel = currentTheme === 'dark' ? t(lang, 'themeDark') : t(lang, 'themeMaritime');

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 overflow-x-clip">
      {/* Top App Bar */}
      {/* Top App Bar */}
      <header className="top-app-bar sticky top-0 z-30 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 pb-3.5 safe-top">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          {/* Left Wing (Balanced 84px) */}
          <div className="min-w-[84px] flex items-center justify-start">
            <button
              onClick={() => setDrawerOpen(true)}
              aria-label={t(lang, 'menuLabel')}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 transition shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          {/* Center Title (Symmetrically centered) */}
          <h1 className="page-title flex-1 text-center font-black text-base sm:text-lg tracking-tight text-white truncate px-2 m-0">
            {tab === 'settings' ? t(lang, 'navSettings') : getNavLabel(tab)}
          </h1>

          {/* Right Wing (Balanced 84px) */}
          <div className="min-w-[84px] flex items-center justify-end gap-1.5">
            <button
              onClick={toggleLanguage}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 text-xs font-bold hover:bg-slate-700 transition"
            >
              <Languages className="w-3.5 h-3.5 text-blue-400" />
              <span>{lang.toUpperCase()}</span>
            </button>
            <button
              onClick={cycleTheme}
              title={`${t(lang, 'themeLabel')}: ${themeLabel}`}
              aria-label={themeLabel}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 transition"
            >
              <ThemeIcon className="w-4 h-4 text-amber-300" />
            </button>
          </div>
        </div>
      </header>

      {/* Left Side Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="side-drawer-panel relative z-50 w-72 max-w-[84vw] h-full bg-slate-900 border-r border-slate-800 shadow-2xl flex flex-col safe-top safe-bottom">
            <div
              className={`px-5 pb-4 border-b flex items-center justify-between transition-colors ${
                isOfficer
                  ? 'bg-black border-amber-400/80 shadow-sm shadow-amber-500/10'
                  : 'bg-slate-900 border-slate-800'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition ${
                    isOfficer
                      ? 'bg-black border border-amber-400/90 shadow-md shadow-amber-500/20'
                      : 'bg-blue-500/20 border border-blue-400/30'
                  }`}
                >
                  {profile === 'engine' ? (
                    <PropellerIcon
                      className={`w-5 h-5 ${isOfficer ? 'text-amber-400' : 'text-cyan-300'}`}
                    />
                  ) : (
                    <Anchor
                      className={`w-5 h-5 ${isOfficer ? 'text-amber-400' : 'text-cyan-300'}`}
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1 text-left space-y-0.5">
                  <div
                    className={`text-[11px] font-black uppercase tracking-wider truncate text-left ${
                      isOfficer ? 'text-amber-400' : 'text-cyan-300'
                    }`}
                  >
                    {drawerRankLabel}
                  </div>
                  <div
                    className={`font-extrabold text-sm truncate max-w-[170px] text-left uppercase ${
                      isOfficer ? 'text-amber-400' : 'text-slate-100'
                    }`}
                  >
                    {drawerLastName || (t(lang, 'defaultCadetName')).toUpperCase()}
                  </div>
                  <div
                    className={`text-[10px] font-bold uppercase tracking-wide truncate text-left ${
                      isOfficer ? 'text-amber-300/90' : 'text-slate-400'
                    }`}
                  >
                    {profile === 'engine'
                      ? (lang === 'es' ? 'DEPARTAMENTO DE MÁQUINAS' : 'ENGINE DEPARTMENT')
                      : (lang === 'es' ? 'DEPARTAMENTO DE CUBIERTA' : 'DECK DEPARTMENT')}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className={`p-1.5 rounded-lg transition ${
                  isOfficer ? 'text-amber-400/80 hover:bg-zinc-900' : 'text-slate-400 hover:bg-slate-800'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
              {navLayout.drawer.map((id) => {
                const meta = NAV_META[id];
                const Icon = meta.icon;
                const active = tab === id;
                return (
                  <button
                    key={id}
                    onClick={() => {
                      navigateToTab(id);
                      setDrawerOpen(false);
                    }}
                    className={`w-full flex items-center justify-start text-left gap-3 px-3.5 py-3 rounded-lg text-sm font-bold transition ${
                      active
                        ? (currentTheme === 'dark' ? 'active-nav bg-amber-400/15 text-amber-400 border border-amber-400/40' : `active-nav ${meta.activeBg}`)
                        : meta.drawerAccent
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="truncate">{getNavLabel(id)}</span>
                  </button>
                );
              })}

              {/* Settings (Always accessible in Drawer) */}
              <div className="pt-3 mt-2 border-t border-slate-800">
                <button
                  onClick={() => {
                    navigateToTab('settings');
                    setDrawerOpen(false);
                  }}
                  className={`w-full flex items-center justify-start text-left gap-3 px-3.5 py-3 rounded-lg text-sm font-bold transition ${
                    tab === 'settings'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-800/70 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <Settings className="w-5 h-5 shrink-0" />
                  <span>{t(lang, 'navSettings')}</span>
                </button>
              </div>
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-3.5 sm:px-4 pt-4">
        <div key={tab} className="page-transition">
        {tab === 'home' && (
          <HomeView
            lang={lang}
            profile={profile}
            onChangeProfile={handleChangeProfile}
            questions={questions}
            statsMap={statsMap}
            onStartQuiz={setActiveQuiz}
          />
        )}
        {tab === 'bank' && (
          <QuestionBankView
            lang={lang}
            questions={questions}
            statsMap={statsMap}
            onQuestionsChanged={loadData}
          />
        )}
        {tab === 'stats' && (
          <StatsView
            lang={lang}
            questions={questions}
            statsMap={statsMap}
            attempts={attempts}
            onDataCleared={loadData}
          />
        )}
        {tab === 'starred' && (
          <StarredView
            lang={lang}
            questions={questions}
            statsMap={statsMap}
            onStartQuiz={setActiveQuiz}
            onChanged={loadData}
          />
        )}
        {tab === 'import' && (
          <ImportManagerView
            lang={lang}
            existingQuestions={questions}
            onImported={loadData}
          />
        )}
        {tab === 'glossary' && <GlossaryView lang={lang} />}
        {tab === 'guide' && <ReferenceGuideView lang={lang} profile={profile} />}
        {tab === 'tools' && <ToolsView lang={lang} profile={profile} />}
        {tab === 'certs' && <CertificatesView lang={lang} />}
        {tab === 'emergency' && <EmergencyGuideView lang={lang} profile={profile} />}
        {tab === 'settings' && (
          <SettingsView
            lang={lang}
            profile={profile}
            onChangeProfile={handleChangeProfile}
            layout={navLayout}
            onChangeLayout={handleChangeLayout}
            currentTheme={currentTheme}
            onChangeTheme={setTheme}
            getNavLabel={getNavLabel}
          />
        )}
        </div>
      </main>

      {/* Customizable Bottom Navigation Bar (Pure Black in Dark Mode) */}
      <nav className="bottom-nav-bar fixed bottom-0 inset-x-0 z-20 bg-black/95 backdrop-blur border-t border-slate-800 safe-bottom">
        <div
          className="max-w-3xl mx-auto grid"
          style={{ gridTemplateColumns: `repeat(${navLayout.bottom.length}, minmax(0, 1fr))` }}
        >
          {navLayout.bottom.map((id) => {
            const Icon = NAV_META[id].icon;
            const active = tab === id;
            return (
              <button
                key={id}
                onClick={() => navigateToTab(id)}
                aria-label={getNavLabel(id)}
                title={getNavLabel(id)}
                className={`bottom-nav-item flex items-center justify-center py-3.5 transition ${
                  active
                    ? (currentTheme === 'dark' ? 'active-nav text-amber-400' : 'active-nav text-blue-400')
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className={`w-6 h-6 ${active ? 'scale-110' : ''} transition-transform`} />
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default App;