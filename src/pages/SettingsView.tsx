import React, { useState } from 'react';
import {
  Settings,
  User,
  Check,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  RotateCcw,
  Moon,
  Ship,
  Anchor,
  Compass,
  AlertTriangle,
  X
} from 'lucide-react';
import type { Language, ThemeMode, UserProfile } from '../types';
import { t } from '../i18n/translations';
import {
  DEFAULT_NAV_LAYOUT,
  type NavItemId,
  type NavLayout
} from '../utils/navigation';

interface SettingsViewProps {
  lang: Language;
  profile: UserProfile;
  onChangeProfile: (p: UserProfile) => void;
  layout: NavLayout;
  onChangeLayout: (next: NavLayout) => void;
  currentTheme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  getNavLabel: (id: NavItemId) => string;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  lang,
  profile,
  onChangeProfile,
  layout,
  onChangeLayout,
  currentTheme,
  onChangeTheme,
  getNavLabel
}) => {
  const [pendingProfile, setPendingProfile] = useState<UserProfile | null>(null);
  const CADET_NAME_KEY = 'anchor_cadet_name_v1';
  const [cadetName, setCadetName] = useState<string>(() => {
    try {
      return localStorage.getItem(CADET_NAME_KEY) || '';
    } catch {
      return '';
    }
  });
  const [nameSaved, setNameSaved] = useState(false);

  const handleSaveName = () => {
    const cleaned = cadetName.trim().toUpperCase();
    setCadetName(cleaned);
    try {
      if (cleaned) localStorage.setItem(CADET_NAME_KEY, cleaned);
      else localStorage.removeItem(CADET_NAME_KEY);
      setNameSaved(true);
      setTimeout(() => setNameSaved(false), 2000);
    } catch {
      // ignore
    }
  };

  const requestProfileChange = (target: UserProfile) => {
    if (target === profile) return;
    setPendingProfile(target);
  };

  const confirmProfileChange = () => {
    if (pendingProfile) {
      onChangeProfile(pendingProfile);
      setPendingProfile(null);
    }
  };
  const moveInList = (zone: 'bottom' | 'drawer', idx: number, dir: -1 | 1) => {
    const list = [...layout[zone]];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    [list[idx], list[target]] = [list[target], list[idx]];
    onChangeLayout({ ...layout, [zone]: list });
  };

  const moveToDrawer = (idx: number) => {
    if (layout.bottom.length <= 1) return;
    const nextBottom = [...layout.bottom];
    const [item] = nextBottom.splice(idx, 1);
    const nextDrawer = [item, ...layout.drawer];
    onChangeLayout({ bottom: nextBottom, drawer: nextDrawer });
  };

  const moveToBottom = (idx: number) => {
    const nextDrawer = [...layout.drawer];
    const [item] = nextDrawer.splice(idx, 1);
    const nextBottom = [...layout.bottom];
    if (nextBottom.length >= 5) {
      const displaced = nextBottom.pop()!;
      nextDrawer.splice(idx, 0, displaced);
    }
    nextBottom.push(item);
    onChangeLayout({ bottom: nextBottom, drawer: nextDrawer });
  };

  const applyQuickPreset = (preset: NavItemId[]) => {
    const chosen = preset.slice(0, 5);
    const chosenSet = new Set<NavItemId>(chosen);
    const remaining: NavItemId[] = [];
    for (const id of [...layout.bottom, ...layout.drawer]) {
      if (!chosenSet.has(id) && !remaining.includes(id)) {
        remaining.push(id);
      }
    }
    onChangeLayout({ bottom: chosen, drawer: remaining });
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Header */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-white flex items-center justify-center shrink-0">
            <Settings className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-extrabold truncate">{t(lang, 'settingsTitle')}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
              {t(lang, 'settingsSubtitle')}
            </p>
          </div>
        </div>
        <button
          onClick={() => onChangeLayout(DEFAULT_NAV_LAYOUT)}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:text-blue-400 shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'es' ? 'Restaurar' : 'Reset'}</span>
        </button>
      </div>

      {/* Identidad / Edicion de Nombre exclusivo en Ajustes */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-2.5">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <User className="w-3.5 h-3.5 text-blue-400" />
          <span>{lang === 'es' ? 'Nombre del Cadete / Oficial' : 'Cadet / Officer Name'}</span>
        </h3>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={cadetName}
            onChange={(e) => setCadetName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
            maxLength={32}
            placeholder={lang === 'es' ? 'Ingresa tu nombre' : 'Enter your name'}
            className="flex-1 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleSaveName}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-500 transition shadow-sm shrink-0"
          >
            {nameSaved && <Check className="w-4 h-4 text-emerald-300" />}
            <span>{nameSaved ? (lang === 'es' ? 'Guardado' : 'Saved') : (lang === 'es' ? 'Guardar' : 'Save')}</span>
          </button>
        </div>
      </div>

      {/* Department Profile Quick Switch */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-2.5">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
          {lang === 'es' ? 'Mención Operativa' : 'Department'}
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => requestProfileChange('deck')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border transition ${
              profile === 'deck'
                ? 'bg-cyan-500 text-slate-950 border-cyan-500 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-300 hover:border-slate-500'
            }`}
          >
            <Anchor className="w-4 h-4 shrink-0" />
            <span>{lang === 'es' ? 'Cubierta' : 'Deck'}</span>
          </button>
          <button
            onClick={() => requestProfileChange('engine')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border transition ${
              profile === 'engine'
                ? 'bg-cyan-500 text-slate-950 border-cyan-500 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-300 hover:border-slate-500'
            }`}
          >
            <Compass className="w-4 h-4 shrink-0" />
            <span>{lang === 'es' ? 'Máquinas' : 'Engine'}</span>
          </button>
        </div>
        <p className="text-[11px] text-slate-400">
          {lang === 'es'
            ? 'La mención determina tus herramientas operativas, emergencias y asignaturas técnicas. Se requiere confirmación para cambiar de especialidad.'
            : 'Department sets your operational tools, emergency guides, and technical subjects. Confirmation required to switch specialty.'}
        </p>
      </div>

      {/* Theme Selector (Dark & Maritime only) */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-2.5">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
          {t(lang, 'themeLabel')}
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { id: 'dark', icon: Moon, label: t(lang, 'themeDark') },
              { id: 'maritime', icon: Ship, label: t(lang, 'themeMaritime') }
            ] as const
          ).map((th) => {
            const Icon = th.icon;
            const active = currentTheme === th.id;
            return (
              <button
                key={th.id}
                onClick={() => onChangeTheme(th.id)}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border transition ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-300'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{th.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Presets for Bottom Navigation */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-2.5">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
          {lang === 'es' ? 'Accesos Rápidos Sugeridos' : 'Quick Bar Presets'}
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => applyQuickPreset(['guide', 'tools', 'emergency', 'glossary'])}
            className="py-2 px-3 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-blue-600/20 border border-slate-200 dark:border-slate-700 text-left truncate"
          >
            {lang === 'es' ? 'Guardia y Maniobra' : 'Watch & Ops'}
          </button>
          <button
            onClick={() => applyQuickPreset(['home', 'bank', 'stats', 'starred'])}
            className="py-2 px-3 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-blue-600/20 border border-slate-200 dark:border-slate-700 text-left truncate"
          >
            {lang === 'es' ? 'Estudio y Examen' : 'Study & Exams'}
          </button>
        </div>
      </div>

      {/* Bottom Navigation Bar Customization */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
        <div>
          <h3 className="font-extrabold text-sm">
            {lang === 'es' ? 'Barra de Navegación Inferior (máx. 5)' : 'Bottom Navigation Bar (max 5)'}
          </h3>
          <p className="text-[11px] text-slate-400">
            {lang === 'es'
              ? 'Ordena tus accesos rápidos principales o muévelos al menú lateral izquierdo.'
              : 'Reorder your main shortcuts or move them to the left side menu.'}
          </p>
        </div>

        <div className="space-y-2">
          {layout.bottom.map((id, idx) => (
            <div
              key={id}
              className="flex items-center justify-between gap-2 p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-6 h-6 rounded-lg bg-blue-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span className="text-xs sm:text-sm font-bold truncate">{getNavLabel(id)}</span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => moveInList('bottom', idx, -1)}
                  disabled={idx === 0}
                  className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 disabled:opacity-30"
                  title="Up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => moveInList('bottom', idx, 1)}
                  disabled={idx === layout.bottom.length - 1}
                  className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 disabled:opacity-30"
                  title="Down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => moveToDrawer(idx)}
                  disabled={layout.bottom.length <= 1}
                  className="px-2 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-[11px] font-bold disabled:opacity-30"
                >
                  {lang === 'es' ? 'Al menú' : 'To menu'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Left Drawer Customization */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
        <div>
          <h3 className="font-extrabold text-sm">
            {lang === 'es' ? 'Menú Desplegable Izquierdo' : 'Left Side Menu'}
          </h3>
          <p className="text-[11px] text-slate-400">
            {lang === 'es'
              ? 'Ordena las opciones del menú lateral o pásalas a la barra inferior (si ya hay 4, sustituye la última).'
              : 'Reorder side menu items or promote them to the bottom bar (swaps with the 4th item if full).'}
          </p>
        </div>

        <div className="space-y-2">
          {layout.drawer.map((id, idx) => (
            <div
              key={id}
              className="flex items-center justify-between gap-2 p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
            >
              <span className="text-xs sm:text-sm font-bold truncate">{getNavLabel(id)}</span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => moveInList('drawer', idx, -1)}
                  disabled={idx === 0}
                  className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 disabled:opacity-30"
                  title="Up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => moveInList('drawer', idx, 1)}
                  disabled={idx === layout.drawer.length - 1}
                  className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 disabled:opacity-30"
                  title="Down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => moveToBottom(idx)}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-bold"
                >
                  <ArrowUpDown className="w-3 h-3" />
                  <span>{lang === 'es' ? 'Barra' : 'Bar'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal de Advertencia y Confirmación de Cambio de Mención */}
      {pendingProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border-2 border-amber-400/80 p-5 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-amber-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-extrabold text-white">
                  {lang === 'es' ? 'Advertencia: Cambio de Mención' : 'Warning: Department Change'}
                </h3>
                <p className="text-xs text-amber-300 font-semibold mt-0.5">
                  {lang === 'es'
                    ? `Vas a cambiar a la mención de ${pendingProfile === 'engine' ? 'Máquinas' : 'Cubierta'}`
                    : `Switching to ${pendingProfile === 'engine' ? 'Engine' : 'Deck'} Department`}
                </p>
              </div>
              <button
                onClick={() => setPendingProfile(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-black/60 border border-amber-500/30 p-3.5 space-y-2 text-xs text-slate-300 leading-relaxed">
              <p>
                {lang === 'es'
                  ? 'En el ámbito marítimo, las carreras de Cubierta y Máquinas son especialidades independientes. Al realizar este cambio:'
                  : 'In the maritime industry, Deck and Engine are independent specialties. Upon switching:'}
              </p>
              <ul className="list-disc pl-4 space-y-1 text-slate-200">
                <li>
                  {lang === 'es'
                    ? 'Si alcanzaste el rango de Oficial en tu mención anterior, este título quedará reservado únicamente para esa mención y no se transferirá a la nueva.'
                    : 'If you attained Officer rank in your previous department, it remains bound to that specialty and will not carry over.'}
                </li>
                <li>
                  {lang === 'es'
                    ? 'La barra de herramientas, guías operativas y preguntas técnicas se adaptarán al nuevo plan de estudios.'
                    : 'Tools, operations, checklists, and technical questions will adjust to the new curriculum.'}
                </li>
                <li>
                  {lang === 'es'
                    ? 'Siempre podrás regresar a tu mención original conservando tus títulos y avances intactos.'
                    : 'You can switch back at any time with your original credentials and progress preserved.'}
                </li>
              </ul>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                onClick={() => setPendingProfile(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-300 hover:bg-slate-700 transition"
              >
                {lang === 'es' ? 'Cancelar' : 'Cancel'}
              </button>
              <button
                onClick={confirmProfileChange}
                className="px-4 py-2 rounded-xl text-xs font-black bg-amber-400 text-slate-950 hover:bg-amber-300 transition shadow-md shadow-amber-500/20"
              >
                {lang === 'es' ? 'Confirmar cambio' : 'Confirm Change'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
