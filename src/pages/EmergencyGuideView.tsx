import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldAlert,
  LifeBuoy,
  Wind,
  Droplets,
  Compass,
  ZapOff,
  Flame,
  Waves,
  Radio,
  LogOut
} from 'lucide-react';
import type { Language, UserProfile } from '../types';
import { t } from '../i18n/translations';

interface EmergencyGuideViewProps {
  lang: Language;
  profile: UserProfile;
}

type EmergTab =
  | 'mob'
  | 'steering'
  | 'blackout'
  | 'er_fire'
  | 'flooding'
  | 'abandon'
  | 'mayday'
  | 'enclosed'
  | 'sopep';

type DeptFilter = 'all' | 'deck' | 'engine';

interface EmergTabDef {
  id: EmergTab;
  icon: React.ComponentType<{ className?: string }>;
  es: string;
  en: string;
  dept: 'deck' | 'engine' | 'general';
}

const ALL_EMERGENCY_TABS: EmergTabDef[] = [
  { id: 'mob', icon: LifeBuoy, es: 'MOB', en: 'MOB', dept: 'deck' },
  { id: 'steering', icon: Compass, es: 'Gobierno', en: 'Steering', dept: 'deck' },
  { id: 'blackout', icon: ZapOff, es: 'Blackout', en: 'Blackout', dept: 'engine' },
  { id: 'er_fire', icon: Flame, es: 'Incendio S.M.', en: 'E/R Fire', dept: 'engine' },
  { id: 'flooding', icon: Waves, es: 'Inundación', en: 'Flooding', dept: 'engine' },
  { id: 'abandon', icon: LogOut, es: 'Abandono', en: 'Abandon', dept: 'general' },
  { id: 'mayday', icon: Radio, es: 'MAYDAY', en: 'MAYDAY', dept: 'general' },
  { id: 'enclosed', icon: Wind, es: 'Confinados', en: 'Enclosed', dept: 'general' },
  { id: 'sopep', icon: Droplets, es: 'SOPEP', en: 'SOPEP', dept: 'general' }
];

export const EmergencyGuideView: React.FC<EmergencyGuideViewProps> = ({ lang, profile }) => {
  const [deptFilter, setDeptFilter] = useState<DeptFilter>('all');
  const [tab, setTab] = useState<EmergTab>('mob');

  const visibleTabs = useMemo(() => {
    if (deptFilter === 'all') return ALL_EMERGENCY_TABS;
    return ALL_EMERGENCY_TABS.filter((x) => x.dept === deptFilter || x.dept === 'general');
  }, [deptFilter]);

  useEffect(() => {
    if (!visibleTabs.some((item) => item.id === tab)) {
      setTab(visibleTabs[0].id);
    }
  }, [visibleTabs, tab]);

  const deckTabs = visibleTabs.filter((x) => x.dept === 'deck');
  const engineTabs = visibleTabs.filter((x) => x.dept === 'engine');
  const generalTabs = visibleTabs.filter((x) => x.dept === 'general');

  const renderTabBtn = (item: EmergTabDef) => {
    const Icon = item.icon;
    const active = tab === item.id;
    return (
      <button
        key={item.id}
        onClick={() => setTab(item.id)}
        className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-bold border transition ${
          active
            ? 'bg-red-600 text-white border-red-600 shadow-sm'
            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
        }`}
      >
        <Icon className="w-4 h-4 shrink-0" />
        <span className="truncate max-w-full">{item[lang]}</span>
      </button>
    );
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Header */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/60 p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold">{t(lang, 'emergTitle')}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t(lang, 'emergSubtitle')}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-red-500/15 border border-red-500/30 text-[11px] font-extrabold text-red-400 shrink-0">
            {deptFilter === 'all'
              ? lang === 'es'
                ? 'Todas'
                : 'All'
              : deptFilter === 'engine'
                ? lang === 'es'
                  ? 'Máquinas'
                  : 'Engine'
                : lang === 'es'
                  ? 'Cubierta'
                  : 'Deck'}
          </span>
        </div>

        {/* Optional department filter: All / Deck / Engine Room */}
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'all', es: 'Todas', en: 'All' },
              { id: 'deck', es: 'Cubierta', en: 'Deck' },
              { id: 'engine', es: 'Sala de Máquinas', en: 'Engine Room' }
            ] as const
          ).map((opt) => {
            const active = deptFilter === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setDeptFilter(opt.id)}
                className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition ${
                  active
                    ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {opt[lang]}
              </button>
            );
          })}
        </div>

        {deckTabs.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              {lang === 'es' ? 'Puente / Cubierta' : 'Bridge / Deck'}
            </div>
            <div className="grid grid-cols-2 gap-1.5">{deckTabs.map(renderTabBtn)}</div>
          </div>
        )}

        {engineTabs.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              {lang === 'es' ? 'Sala de Máquinas' : 'Engine Room'}
            </div>
            <div className="grid grid-cols-3 gap-1.5">{engineTabs.map(renderTabBtn)}</div>
          </div>
        )}

        {/* General emergencies (always available in both profiles) */}
        <div className="space-y-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            {lang === 'es' ? 'Emergencias Generales' : 'General Emergencies'}
          </div>
          <div className="grid grid-cols-4 gap-1.5">{generalTabs.map(renderTabBtn)}</div>
        </div>
      </div>

      {/* ================= DECK: MOB ================= */}
      {tab === 'mob' && (
        <div className="space-y-3">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
            <h3 className="font-extrabold text-sm text-red-600 dark:text-red-400">
              {lang === 'es'
                ? 'Acciones Inmediatas · Hombre al Agua (MOB)'
                : 'Immediate Actions · Man Overboard (MOB)'}
            </h3>
            <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
              <li>
                {lang === 'es'
                  ? 'Lanzar aro salvavidas con luz y humo (banda de caída) y pulsar botón MOB en GPS/ECDIS.'
                  : 'Release lifebuoy with light & smoke on side of fall and press MOB on GPS/ECDIS.'}
              </li>
              <li>
                {lang === 'es'
                  ? 'Meter toda la caña hacia la banda donde cayó la persona (aparta la hélice).'
                  : 'Put rudder hard over toward the side the person fell (swings stern/propeller away).'}
              </li>
              <li>
                {lang === 'es'
                  ? 'Designar un vigía exclusivo que no pierda de vista al náufrago e informar al Capitán.'
                  : 'Post a dedicated lookout keeping continuous sight of casualty and call the Master.'}
              </li>
              <li>
                {lang === 'es'
                  ? 'Emitir 3 pitadas largas (letra O — Oscar), izar bandera O y alistar bote de rescate.'
                  : 'Sound 3 prolonged blasts (Oscar), hoist flag O, and prepare rescue boat.'}
              </li>
            </ol>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
            <h3 className="font-extrabold text-sm">
              {lang === 'es' ? 'Maniobras de Retorno (Curvas MOB)' : 'MOB Recovery Manoeuvres'}
            </h3>
            <img
              src="./images/svg/mob_turns.svg"
              alt="MOB Turns"
              className="w-full max-h-44 object-contain rounded-xl bg-slate-950"
            />
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <strong className="text-sky-600 dark:text-sky-400">Williamson:</strong>{' '}
                {lang === 'es'
                  ? 'Ideal con baja visibilidad o de noche. Caña a la banda de caída; al caer 60° cambiar toda la caña a la banda opuesta hasta rumbo recíproco (180°).'
                  : 'Best in reduced visibility or night. Hard over to side of fall; at 60° off course, hard over opposite until reciprocal heading (180°).'}
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <strong className="text-emerald-600 dark:text-emerald-400">
                  Anderson (Single Turn):
                </strong>{' '}
                {lang === 'es'
                  ? 'La más rápida cuando la caída se ve de inmediato y hay buena visibilidad. Caña toda a la banda de caída hasta girar 250°, luego a la vía y parar máquina.'
                  : 'Fastest for immediate action in good visibility. Hard over to side of fall through 250°, then midships and stop engines.'}
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <strong className="text-orange-600 dark:text-orange-400">Scharnow:</strong>{' '}
                {lang === 'es'
                  ? 'Cuando se nota la ausencia tiempo después (no sirve para acción inmediata). Caña toda a una banda hasta 240°, luego opuesta hasta rumbo recíproco.'
                  : 'Used when person is reported missing later (not for immediate action). Hard over through 240°, then opposite to reciprocal track.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= DECK: STEERING ================= */}
      {tab === 'steering' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
          <h3 className="font-extrabold text-sm text-blue-600 dark:text-cyan-300">
            {lang === 'es'
              ? 'Fallo de Gobierno (Emergency Steering · SOLAS V/26)'
              : 'Steering Gear Failure (SOLAS V/26)'}
          </h3>
          <ol className="list-decimal list-inside space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
            <li>
              {lang === 'es'
                ? 'Cambiar de Piloto Automático a Manual (NFU / Tiller) y encender la segunda bomba del servomotor.'
                : 'Switch from Autopilot to Manual (NFU / Tiller) and start the second steering gear pump.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Avisar al Capitán y Sala de Máquinas; reducir velocidad o parar máquina según el tráfico.'
                : 'Call Master & Engine Room; reduce speed or stop engine depending on traffic.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Exhibir luces/marcas de Buque Sin Gobierno (NUC: 2 rojas verticales / 2 bolas negras) y avisar por VHF.'
                : 'Exhibit NUC lights/shapes (2 red vertical / 2 black balls) and broadcast VHF warning.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Enviar personal al local del servomotor (Steering Gear Room) para gobierno local manual.'
                : 'Send crew to Steering Gear Room to engage local emergency steering.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Establecer comunicación directa Puente ↔ Servomotor (teléfono autogenerado / UHF) y verificar rumbo en el repetidor de girocompás.'
                : 'Establish Bridge ↔ Steering Room comms (sound-powered phone / UHF) and check gyro repeater.'}
            </li>
          </ol>
        </div>
      )}

      {/* ================= ENGINE: BLACKOUT ================= */}
      {tab === 'blackout' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
          <h3 className="font-extrabold text-sm text-amber-500">
            {lang === 'es'
              ? 'Blackout · Apagón Total en Sala de Máquinas'
              : 'Blackout · Total Power Failure in Engine Room'}
          </h3>
          <ol className="list-decimal list-inside space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
            <li>
              {lang === 'es'
                ? 'Confirmar que el Generador de Emergencia arrancó y conectó automáticamente al tablero de emergencia (alumbrado, navegación y servomotor).'
                : 'Verify Emergency Generator started and closed onto the Emergency Switchboard (lighting, nav, steering).'}
            </li>
            <li>
              {lang === 'es'
                ? 'Informar inmediatamente al Puente (para exhibir NUC) y al Jefe de Máquinas; colocar el telégrafo en STOP.'
                : 'Inform Bridge immediately (to exhibit NUC) and Chief Engineer; set engine telegraph to STOP.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Identificar la causa del disparo (baja presión de aceite, sobrevelocidad, sobrecarga, falta de combustible o agua en MDO/HFO).'
                : 'Identify trip cause (low lub oil pressure, overspeed, overload, fuel starvation, or water in fuel).'}
            </li>
            <li>
              {lang === 'es'
                ? 'Arrancar el generador auxiliar en standby, verificar voltaje/frecuencia y cerrar el interruptor principal (ACB) en el cuadro principal.'
                : 'Start standby auxiliary generator, verify voltage/frequency, and close main ACB on Main Switchboard.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Restaurar servicios esenciales en secuencia: bombas de aceite lubricante y enfriamiento del Motor Principal, bombas de combustible, compresores de aire y caldera.'
                : 'Restore essential services in sequence: M/E lub oil & cooling pumps, fuel boosters, air compressors, and boiler.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Sincronizar un segundo generador antes de reiniciar el Motor Principal y avisar al Puente cuando haya propulsión lista.'
                : 'Parallel a second generator before restarting Main Engine and notify Bridge when propulsion is ready.'}
            </li>
          </ol>
        </div>
      )}

      {/* ================= ENGINE: E/R FIRE ================= */}
      {tab === 'er_fire' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
          <h3 className="font-extrabold text-sm text-red-500">
            {lang === 'es'
              ? 'Incendio en Sala de Máquinas (Engine Room Fire)'
              : 'Engine Room Fire · Immediate Action'}
          </h3>
          <ol className="list-decimal list-inside space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
            <li>
              {lang === 'es'
                ? 'Activar la alarma de incendio y avisar al Puente indicando ubicación exacta y magnitud.'
                : 'Raise the fire alarm and notify Bridge with exact location and severity.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Si es un conato pequeño y seguro: atacar con extintor adecuado (CO₂ o espuma/polvo; NUNCA agua en fuego eléctrico o de aceite) usando equipo de protección.'
                : 'If small and safe: attack with appropriate extinguisher (CO₂ or foam/dry powder; NEVER water on electrical/oil fires).'}
            </li>
            <li>
              {lang === 'es'
                ? 'Si el fuego crece: EVACUAR la sala de máquinas, verificar el conteo total del personal (headcount) y preparar el sistema fijo (CO₂ / agua nebulizada).'
                : 'If fire escalates: EVACUATE Engine Room, confirm full headcount, and prepare fixed firefighting system (CO₂ / water mist).'}
            </li>
            <li>
              {lang === 'es'
                ? 'Desde la estación remota externa: activar paradas de emergencia de ventiladores, bombas de combustible y válvulas de cierre rápido (Quick Closing Valves).'
                : 'From external emergency station: trip ventilation fans, fuel pumps, and Quick Closing Valves.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Cerrar lumbreras (skylights), dampers de ventilación y puertas cortafuegos para sellar el espacio.'
                : 'Close skylights, fire dampers, and fire doors to seal the compartment.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Solo con orden del Capitán y personal 100% contabilizado fuera: descargar el sistema fijo de CO₂ y mantener enfriamiento de mamparos desde el exterior.'
                : 'Only on Master’s order after confirming all crew accounted for: release fixed CO₂ system and apply boundary cooling.'}
            </li>
          </ol>
        </div>
      )}

      {/* ================= ENGINE: FLOODING ================= */}
      {tab === 'flooding' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
          <h3 className="font-extrabold text-sm text-cyan-400">
            {lang === 'es'
              ? 'Inundación en Sala de Máquinas / Sentinas'
              : 'Engine Room Flooding / Bilge Emergency'}
          </h3>
          <ol className="list-decimal list-inside space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
            <li>
              {lang === 'es'
                ? 'Dar la alarma de emergencia y notificar inmediatamente al Puente y al Jefe de Máquinas.'
                : 'Sound emergency alarm and immediately notify Bridge and Chief Engineer.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Cerrar puertas estancas (watertight doors) y localizar el origen de la entrada de agua (tubería de agua de mar, caja de mar, bocina o fisura en casco).'
                : 'Close watertight doors and locate ingress source (seawater pipe, sea chest, stern tube, or hull breach).'}
            </li>
            <li>
              {lang === 'es'
                ? 'Si proviene de una tubería rota: aislar inmediatamente la válvula de mar (sea suction) o cambiar a la caja de mar alternativa.'
                : 'If from a burst pipe: isolate the sea suction valve immediately or change over to the alternate sea chest.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Alinear y arrancar bomba de sentinas / servicio general (GS) y, si el nivel sube rápido, abrir la succión de emergencia de sentinas (Emergency Bilge Suction / Direct Bilge).'
                : 'Line up and start Bilge / GS pump; if water rises rapidly, open Emergency Bilge Suction (Direct Bilge) on largest seawater pump.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Cortar alimentación eléctrica a equipos bajos en riesgo de inmersión para evitar cortocircuitos o blackout.'
                : 'Isolate electrical power to low-level equipment at risk of submersion to prevent short circuits or blackout.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Registrar la descarga de emergencia en el Libro de Registro de Hidrocarburos (ORB) y notificar a autoridades si se bombea agua oleosa por seguridad del buque.'
                : 'Log emergency pumping in Oil Record Book (ORB) and notify authorities if oily bilge water was discharged to save the ship.'}
            </li>
          </ol>
        </div>
      )}

      {/* ================= GENERAL: ABANDON SHIP ================= */}
      {tab === 'abandon' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
          <h3 className="font-extrabold text-sm text-red-500">
            {lang === 'es'
              ? 'Abandono de Buque (SOLAS III)'
              : 'Abandon Ship Procedure (SOLAS III)'}
          </h3>
          <ol className="list-decimal list-inside space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
            <li>
              {lang === 'es'
                ? 'Solo se abandona el buque por ORDEN EXPRESA VERBAL del Capitán (la alarma general de 7 cortos + 1 largo solo convoca al punto de reunión).'
                : 'Abandon ship ONLY on the Master’s explicit VERBAL order (General Alarm 7 short + 1 prolonged is muster only).'}
            </li>
            <li>
              {lang === 'es'
                ? 'Acudir al punto de reunión (Muster Station) con ropa de abrigo, chaleco salvavidas y traje de inmersión.'
                : 'Proceed to Muster Station wearing warm clothing, lifejacket, and immersion suit.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Llevar equipos asignados según el Cuadro de Obligaciones: EPIRB, SART, radios VHF portátiles GMDSS con baterías de reserva, mantas, agua y diario.'
                : 'Bring Muster List items: EPIRB, SART, GMDSS portable VHF radios with spare batteries, blankets, water, and logbook.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Realizar conteo completo de tripulación, preparar botes salvavidas (tapón de drenaje colocado, motor probado, boza firme) y balsas.'
                : 'Complete full headcount, prepare lifeboats (drain plug in, engine tested, painter secured) and liferafts.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Una vez a flote, alejarse del buque para evitar succión, mantener las embarcaciones agrupadas y activar SART / EPIRB.'
                : 'Once waterborne, clear away from the sinking vessel, keep survival craft together, and activate SART / EPIRB.'}
            </li>
          </ol>
        </div>
      )}

      {/* ================= GENERAL: MAYDAY / GMDSS ================= */}
      {tab === 'mayday' && (
        <div className="space-y-3">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
            <h3 className="font-extrabold text-sm text-red-500">
              {lang === 'es'
                ? 'Guion de Llamada de Socorro · MAYDAY (VHF Ch. 16)'
                : 'Distress Call Script · MAYDAY (VHF Ch. 16)'}
            </h3>
            <div className="p-3 rounded-xl bg-red-950/30 border border-red-800/50 font-mono text-xs space-y-1.5 text-slate-100">
              <p><strong>1.</strong> MAYDAY, MAYDAY, MAYDAY</p>
              <p><strong>2.</strong> THIS IS [Ship Name × 3], Call Sign [____], MMSI [_________]</p>
              <p><strong>3.</strong> MAYDAY [Ship Name]</p>
              <p><strong>4.</strong> MY POSITION IS [Lat / Long] (or Bearing & Distance from landmark)</p>
              <p><strong>5.</strong> NATURE OF DISTRESS: [Fire / Flooding / Sinking / Collision / MOB]</p>
              <p><strong>6.</strong> ASSISTANCE REQUIRED: [Immediate assistance / Abandoning ship]</p>
              <p><strong>7.</strong> NUMBER OF PERSONS ON BOARD: [__] · Weather / Survival craft info</p>
              <p><strong>8.</strong> OVER</p>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'es'
                ? 'Antes de hablar por VHF Ch. 16, enviar alerta DSC (botón rojo DISTRESS mantenido 3–5 s) seleccionando la naturaleza del peligro si hay tiempo.'
                : 'Before speaking on VHF Ch. 16, transmit a DSC Distress Alert (press & hold red DISTRESS button 3–5 s) selecting nature of distress if time permits.'}
            </p>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800">
              <div className="font-black text-amber-600 dark:text-amber-400">PAN-PAN (×3)</div>
              <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                {lang === 'es'
                  ? 'Urgencia: peligro para la seguridad del buque o persona sin amenaza inminente de muerte (ej. fallo de máquina, emergencia médica).'
                  : 'Urgency: safety of vessel or person without immediate threat to life (e.g. engine failure, medical advice).'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
              <div className="font-black text-blue-600 dark:text-cyan-300">SÉCURITÉ (×3)</div>
              <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                {lang === 'es'
                  ? 'Seguridad: avisos importantes a la navegación o meteorológicos (ej. objeto a la deriva, temporal).'
                  : 'Safety: important navigational or meteorological warnings (e.g. drifting object, gale warning).'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ================= GENERAL: ENCLOSED SPACE ================= */}
      {tab === 'enclosed' && (
        <div className="space-y-3">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
            <h3 className="font-extrabold text-sm text-amber-600 dark:text-amber-400">
              {lang === 'es'
                ? 'Límites Seguros de Atmósfera (IMO Res. A.1050(27))'
                : 'Safe Atmosphere Limits (IMO Res. A.1050(27))'}
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800">
                <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  Oxígeno (O₂)
                </div>
                <div className="text-lg font-black font-mono">20.9% vol</div>
                <div className="text-[10px] text-slate-500">
                  {lang === 'es' ? 'Nunca entrar si < 20.8%' : 'Never enter if < 20.8%'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800">
                <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                  {lang === 'es' ? 'Gases Inflamables' : 'Flammable Gases'}
                </div>
                <div className="text-lg font-black font-mono">&lt; 1% LEL</div>
                <div className="text-[10px] text-slate-500">
                  {lang === 'es' ? 'Límite inferior explosividad' : 'Lower Explosive Limit'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
                <div className="text-[11px] font-bold text-blue-700 dark:text-blue-300">
                  CO ({lang === 'es' ? 'Monóxido' : 'Carbon Monoxide'})
                </div>
                <div className="text-lg font-black font-mono">&lt; 25 ppm</div>
                <div className="text-[10px] text-slate-500">TWA / TLV (&lt; 50% OEL)</div>
              </div>
              <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800">
                <div className="text-[11px] font-bold text-purple-700 dark:text-purple-300">
                  H₂S ({lang === 'es' ? 'Sulfhídrico' : 'Hydrogen Sulphide'})
                </div>
                <div className="text-lg font-black font-mono">&lt; 5 ppm</div>
                <div className="text-[10px] text-slate-500">
                  {lang === 'es' ? 'Altamente tóxico' : 'Highly toxic'}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-2">
            <h4 className="font-extrabold text-sm">
              {lang === 'es'
                ? 'Protocolo Obligatorio antes de Entrar'
                : 'Mandatory Pre-Entry Protocol'}
            </h4>
            <ul className="list-disc list-inside space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
              <li>
                {lang === 'es'
                  ? 'Aislar tuberías, válvulas y energía (Lock-out / Tag-out) y ventilar mecánicamente.'
                  : 'Isolate pipelines, valves & power (Lock-out / Tag-out) and ventilate mechanically.'}
              </li>
              <li>
                {lang === 'es'
                  ? 'Detener ventilación 10 min antes de medir atmósfera con multigas calibrado en varios niveles.'
                  : 'Stop ventilation 10 min prior to testing atmosphere with calibrated multigas meter at multiple levels.'}
              </li>
              <li>
                {lang === 'es'
                  ? 'Emitir Permiso de Entrada firmado, mantener vigilante en boca de acceso y comunicaciones continuas.'
                  : 'Issue signed Entry Permit, station standby attendant at entrance, and maintain continuous comms.'}
              </li>
              <li>
                {lang === 'es'
                  ? 'Equipo de rescate (SCBA, trípode/arnés, reanimador) listo en la entrada. NUNCA entrar sin SCBA a rescatar.'
                  : 'Rescue gear (SCBA, harness/tripod, resuscitator) ready at entrance. NEVER enter without SCBA to rescue.'}
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* ================= GENERAL: SOPEP ================= */}
      {tab === 'sopep' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
          <h3 className="font-extrabold text-sm text-orange-600 dark:text-orange-400">
            {lang === 'es'
              ? 'SOPEP · Derrame de Hidrocarburos en Cubierta o Mar'
              : 'SOPEP · Oil Spill on Deck or Overboard'}
          </h3>
          <ol className="list-decimal list-inside space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
            <li>
              {lang === 'es'
                ? 'PARAR inmediatamente la transferencia o bunkering y cerrar válvulas de manifold.'
                : 'STOP transfer/bunkering immediately and close manifold valves.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Dar la alarma de emergencia / avisar al Puente, Jefe de Máquinas y terminal/barcaza.'
                : 'Sound emergency alarm / notify Bridge, Chief Engineer, and terminal/barge.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Verificar que todos los imbornales (scuppers) estén taponados para evitar caída al mar.'
                : 'Confirm all deck scuppers are plugged to prevent oil escaping overboard.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Eliminar fuentes de ignición en la zona y contener el derrame con barreras/absorbentes del pañol SOPEP.'
                : 'Eliminate ignition sources and contain spill using booms/pads from SOPEP locker.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Bombear el residuo con bomba neumática Wilden a tanque de lodos/slops (no usar dispersantes sin autorización).'
                : 'Recover oil with pneumatic Wilden pump to sludge/slop tank (never use dispersants without authority approval).'}
            </li>
            <li>
              {lang === 'es'
                ? 'Notificar a la Autoridad Portuaria / Costera (Estado Ribereño) y registrar en el Diario y ORB.'
                : 'Notify Port/Coastal State authorities and record all actions in Logbook & ORB.'}
            </li>
          </ol>
        </div>
      )}
    </div>
  );
};
