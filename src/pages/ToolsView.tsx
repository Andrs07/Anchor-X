import React, { useEffect, useState } from 'react';
import {
  Wrench,
  ArrowLeftRight,
  Clock,
  ClipboardCheck,
  Calculator,
  Gauge,
  RotateCcw,
  CheckSquare,
  Square,
  Copy,
  Check
} from 'lucide-react';
import type { Language, UserProfile } from '../types';
import { t } from '../i18n/translations';

interface ToolsViewProps {
  lang: Language;
  profile: UserProfile;
}

type ToolTab = 'interp' | 'ops' | 'converter' | 'eta' | 'checklists';
type OpsSubTab = 'bunkering' | 'slip' | 'draft' | 'electrical' | 'sfoc' | 'horizon';
type InterpMode = 'linear' | 'double';
type ConvCat = 'speed' | 'distance' | 'length' | 'pressure' | 'temp';
type ChecklistKey = 'bridge' | 'engine' | 'psc' | 'drills';

interface UnitDef {
  id: string;
  label: { es: string; en: string };
  toBase: (v: number) => number;
  fromBase: (v: number) => number;
}

const CONVERTERS: Record<ConvCat, { es: string; en: string; units: UnitDef[] }> = {
  speed: {
    es: 'Velocidad',
    en: 'Speed',
    units: [
      { id: 'kn', label: { es: 'Nudos (kn)', en: 'Knots (kn)' }, toBase: (v) => v * 0.514444, fromBase: (v) => v / 0.514444 },
      { id: 'kmh', label: { es: 'km/h', en: 'km/h' }, toBase: (v) => v / 3.6, fromBase: (v) => v * 3.6 },
      { id: 'ms', label: { es: 'm/s', en: 'm/s' }, toBase: (v) => v, fromBase: (v) => v },
      { id: 'mph', label: { es: 'mph', en: 'mph' }, toBase: (v) => v * 0.44704, fromBase: (v) => v / 0.44704 }
    ]
  },
  distance: {
    es: 'Distancia',
    en: 'Distance',
    units: [
      { id: 'nm', label: { es: 'Millas Náuticas (NM)', en: 'Nautical Miles (NM)' }, toBase: (v) => v * 1852, fromBase: (v) => v / 1852 },
      { id: 'km', label: { es: 'Kilómetros (km)', en: 'Kilometres (km)' }, toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
      { id: 'cables', label: { es: 'Cables (0.1 NM)', en: 'Cables (0.1 NM)' }, toBase: (v) => v * 185.2, fromBase: (v) => v / 185.2 },
      { id: 'mi', label: { es: 'Millas terrestres (mi)', en: 'Statute Miles (mi)' }, toBase: (v) => v * 1609.344, fromBase: (v) => v / 1609.344 }
    ]
  },
  length: {
    es: 'Profundidad / Cadena',
    en: 'Depth / Chain',
    units: [
      { id: 'm', label: { es: 'Metros (m)', en: 'Metres (m)' }, toBase: (v) => v, fromBase: (v) => v },
      { id: 'ft', label: { es: 'Pies (ft)', en: 'Feet (ft)' }, toBase: (v) => v * 0.3048, fromBase: (v) => v / 0.3048 },
      { id: 'fm', label: { es: 'Brazas (fm)', en: 'Fathoms (fm)' }, toBase: (v) => v * 1.8288, fromBase: (v) => v / 1.8288 },
      { id: 'shackle', label: { es: 'Grilletes (27.5 m)', en: 'Shackles (27.5 m)' }, toBase: (v) => v * 27.432, fromBase: (v) => v / 27.432 }
    ]
  },
  pressure: {
    es: 'Presión',
    en: 'Pressure',
    units: [
      { id: 'bar', label: { es: 'bar', en: 'bar' }, toBase: (v) => v * 100, fromBase: (v) => v / 100 },
      { id: 'psi', label: { es: 'psi', en: 'psi' }, toBase: (v) => v * 6.89476, fromBase: (v) => v / 6.89476 },
      { id: 'kpa', label: { es: 'kPa', en: 'kPa' }, toBase: (v) => v, fromBase: (v) => v },
      { id: 'kgcm2', label: { es: 'kg/cm²', en: 'kg/cm²' }, toBase: (v) => v * 98.0665, fromBase: (v) => v / 98.0665 }
    ]
  },
  temp: {
    es: 'Temperatura',
    en: 'Temperature',
    units: [
      { id: 'c', label: { es: '°C (Celsius)', en: '°C (Celsius)' }, toBase: (v) => v, fromBase: (v) => v },
      { id: 'f', label: { es: '°F (Fahrenheit)', en: '°F (Fahrenheit)' }, toBase: (v) => (v - 32) * (5 / 9), fromBase: (v) => v * (9 / 5) + 32 },
      { id: 'k', label: { es: 'K (Kelvin)', en: 'K (Kelvin)' }, toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 }
    ]
  }
};

const CHECKLISTS: Record<
  ChecklistKey,
  { es: string; en: string; items: { id: string; es: string; en: string }[] }
> = {
  bridge: {
    es: 'Entrega de Guardia · Puente',
    en: 'Bridge Watch Handover',
    items: [
      { id: 'b1', es: 'Posición actual del buque, rumbo verdadero/girocompás y velocidad verificados en ECDIS/carta.', en: 'Ship position, true/gyro course and speed verified on ECDIS/chart.' },
      { id: 'b2', es: 'Tráfico cercano, blancos ARPA (CPA/TCPA) y avisos NAVTEX/VTS revisados.', en: 'Nearby traffic, ARPA targets (CPA/TCPA) and NAVTEX/VTS warnings reviewed.' },
      { id: 'b3', es: 'Condiciones meteorológicas, visibilidad, viento, corriente y estado de la mar.', en: 'Weather conditions, visibility, wind, current and sea state.' },
      { id: 'b4', es: 'Estado de máquinas (velocidad/RPM, modo puente/máquinas) y timón (piloto automático/manual).', en: 'Engine status (RPM, bridge/ECR control) and steering gear mode (auto/manual).' },
      { id: 'b5', es: 'Luces de navegación, señales acústicas, VHF (Ch. 16 + trabajo) y GMDSS operativos.', en: 'Navigation lights, sound signals, VHF (Ch. 16 + working) and GMDSS operational.' },
      { id: 'b6', es: 'Órdenes permanentes y nocturnas del Capitán leídas y firmadas.', en: 'Master’s standing orders and night orders read and signed.' },
      { id: 'b7', es: 'Visión nocturna adaptada antes de relevar al oficial saliente.', en: 'Night vision adjusted before relieving the outgoing OOW.' }
    ]
  },
  engine: {
    es: 'Entrega de Guardia · Máquinas',
    en: 'Engine Room Watch Handover',
    items: [
      { id: 'e1', es: 'Parámetros de Motor Principal (RPM, temperaturas de escape, aceite, camisas y presiones).', en: 'Main Engine parameters (RPM, exhaust, lub oil, jacket water temps & pressures).' },
      { id: 'e2', es: 'Generadores auxiliares en servicio, carga eléctrica (kW), frecuencia y generador en standby.', en: 'Running auxiliary generators, electrical load (kW), frequency and standby generator.' },
      { id: 'e3', es: 'Nivel de agua de caldera purgado y verificado (gauge glass) y presión de vapor.', en: 'Boiler water level blown down & checked (gauge glass) and steam pressure.' },
      { id: 'e4', es: 'Niveles de tanques diarios (HFO/MDO), aceite lubricante, expansión de agua y lodos.', en: 'Service/settling tank levels (HFO/MDO), lub oil, expansion tank and sludge.' },
      { id: 'e5', es: 'Sentinas de sala de máquinas limpias, alarmas de nivel y válvulas de mar/lastre cerradas.', en: 'Engine room bilges clean, level alarms clear and sea/ballast valves closed.' },
      { id: 'e6', es: 'Alarmas activas o inhibidas, trabajos en curso (permisos) y estado UMS verificados.', en: 'Active/inhibited alarms, ongoing maintenance (permits) and UMS status verified.' },
      { id: 'e7', es: 'Órdenes del Jefe de Máquinas y Diario de Máquinas actualizados.', en: 'Chief Engineer’s standing orders and Engine Room Logbook updated.' }
    ]
  },
  psc: {
    es: 'Inspección PSC (Port State Control)',
    en: 'PSC Inspection Prep',
    items: [
      { id: 'p1', es: 'Certificados estatutarios vigentes y títulos STCW de toda la tripulación a mano.', en: 'Statutory certificates valid and STCW crew certificates readily available.' },
      { id: 'p2', es: 'Libro de Registro de Hidrocarburos (ORB) y Libro de Basuras al día sin tachaduras.', en: 'Oil Record Book (ORB) and Garbage Record Book up to date with no discrepancies.' },
      { id: 'p3', es: 'Separador de Agua Oleosa (OWS) y alarma de 15 ppm probados; válvula al mar precintada.', en: 'Oily Water Separator (OWS) & 15 ppm alarm tested; overboard valve sealed.' },
      { id: 'p4', es: 'Botes salvavidas (motor, luces, víveres, ganchos) y balsas (HRU vigente y boza con enlace débil).', en: 'Lifeboats (engine, lights, rations, hooks) & liferafts (valid HRU, painter weak link).' },
      { id: 'p5', es: 'Equipos contra incendios: bomba de emergencia, mangueras, extintores, SCBA y puertas cortafuegos.', en: 'Fire-fighting: emergency fire pump, hoses, extinguishers, SCBA and fire doors.' },
      { id: 'p6', es: 'Vías de escape despejadas, iluminación de emergencia y Plan de Control de Incendios actualizado.', en: 'Escape routes clear, emergency lighting working and Fire Control Plan updated.' },
      { id: 'p7', es: 'Sala de máquinas limpia, sin fugas de aceite ni trapos sucios fuera de contenedores.', en: 'Engine room clean, free of oil leaks and oily rags stored in closed bins.' }
    ]
  },
  drills: {
    es: 'Zafarranchos (SOLAS)',
    en: 'Emergency Drills (SOLAS)',
    items: [
      { id: 'd1', es: 'Cuadro de Obligaciones (Muster List) actualizado con la dotación actual.', en: 'Muster List updated with current crew complement.' },
      { id: 'd2', es: 'Alarma General (7 cortos + 1 largo) y sistema de megafonía (PA) probados.', en: 'General Emergency Alarm (7 short + 1 prolonged) and PA system tested.' },
      { id: 'd3', es: 'Toda la tripulación con chaleco salvavidas, ropa de abrigo y lista de asistencia verificada.', en: 'All crew wearing lifejackets, warm clothing and headcount verified.' },
      { id: 'd4', es: 'Cuadrilla contra incendios equipada con traje de bombero, SCBA (presión verificada) y radio.', en: 'Fire team donned fireman’s outfit, SCBA (pressure checked) and UHF radios.' },
      { id: 'd5', es: 'Arranque de motor de bote salvavidas y verificación de pescantes/frenos.', en: 'Lifeboat engine started and davits/winch brakes checked.' },
      { id: 'd6', es: 'Reunión de cierre (debriefing) y asiento en el Diario de Navegación.', en: 'Post-drill debriefing completed and logged in Official Logbook.' }
    ]
  }
};

const STORAGE_KEY = 'anchor_checklists_v1';

function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return '—';
  if (Math.abs(n) >= 1000) return n.toFixed(2);
  return parseFloat(n.toFixed(4)).toString();
}

export const ToolsView: React.FC<ToolsViewProps> = ({ lang, profile }) => {
  const [subTab, setSubTab] = useState<ToolTab>(profile === 'engine' ? 'interp' : 'ops');

  // Converter state
  const [convCat, setConvCat] = useState<ConvCat>('speed');
  const [convVal, setConvVal] = useState<string>('12');
  const [fromUnit, setFromUnit] = useState<string>('kn');

  // Interpolation state
  const [interpMode, setInterpMode] = useState<InterpMode>('linear');
  const [x1, setX1] = useState<string>('100');
  const [y1, setY1] = useState<string>('24.5');
  const [x2, setX2] = useState<string>('120');
  const [y2, setY2] = useState<string>('29.8');
  const [xTarget, setXTarget] = useState<string>('112');

  // Double (Bilinear) Interpolation state (e.g., Sounding X + Trim Z)
  const [dx1, setDx1] = useState<string>('100');
  const [dx2, setDx2] = useState<string>('120');
  const [dxT, setDxT] = useState<string>('112');
  const [dz1, setDz1] = useState<string>('0');
  const [dz2, setDz2] = useState<string>('2');
  const [dzT, setDzT] = useState<string>('1.2');
  const [q11, setQ11] = useState<string>('24.5');
  const [q12, setQ12] = useState<string>('25.1');
  const [q21, setQ21] = useState<string>('29.8');
  const [q22, setQ22] = useState<string>('30.6');

  // Daily Ops calculators state
  const [opsTab, setOpsTab] = useState<OpsSubTab>(profile === 'engine' ? 'bunkering' : 'draft');
  // Bunkering
  const [bunkVol, setBunkVol] = useState<string>('150');
  const [bunkDens15, setBunkDens15] = useState<string>('985');
  const [bunkTemp, setBunkTemp] = useState<string>('45');
  const [bunkFuelType, setBunkFuelType] = useState<'hfo' | 'mdo'>('hfo');
  // Propeller Slip
  const [slipPitch, setSlipPitch] = useState<string>('5.8');
  const [slipRpm, setSlipRpm] = useState<string>('95');
  const [slipHours, setSlipHours] = useState<string>('24');
  const [slipObsDist, setSlipObsDist] = useState<string>('315');
  // FWA / DWA & Squat
  const [fwaDisp, setFwaDisp] = useState<string>('45000');
  const [fwaTpc, setFwaTpc] = useState<string>('52');
  const [dwaDens, setDwaDens] = useState<string>('1.008');
  const [squatCb, setSquatCb] = useState<string>('0.78');
  const [squatSpd, setSquatSpd] = useState<string>('12');
  const [squatConfined, setSquatConfined] = useState<boolean>(false);

  // 3-Phase Electrical Calculator
  const [elecV, setElecV] = useState<string>('440');
  const [elecI, setElecI] = useState<string>('120');
  const [elecPf, setElecPf] = useState<string>('0.8');

  // SFOC Calculator (g/kWh & daily consumption)
  const [sfocPowerKw, setSfocPowerKw] = useState<string>('4500');
  const [sfocLoadPct, setSfocLoadPct] = useState<string>('80');
  const [sfocGramsKwh, setSfocGramsKwh] = useState<string>('185');

  // Horizon & Visibility Calculator (Geo + Dip / Refraction)
  const [obsHeightM, setObsHeightM] = useState<string>('18');
  const [lightHeightM, setLightHeightM] = useState<string>('24');
  const [visRangeNm, setVisRangeNm] = useState<string>('12');

  // Quick copy state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyValue = (key: string, text: string) => {
    if (!text || text === '—') return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
  };

  // ETA / Fuel calculator state
  const [distanceNm, setDistanceNm] = useState<string>('240');
  const [speedKn, setSpeedKn] = useState<string>('12');
  const [consPerDay, setConsPerDay] = useState<string>('18');

  // Checklists state
  const [activeChecklist, setActiveChecklist] = useState<ChecklistKey>(profile === 'engine' ? 'engine' : 'bridge');

  useEffect(() => {
    if (profile === 'deck') {
      if (subTab === 'interp') setSubTab('ops');
      if (opsTab === 'bunkering' || opsTab === 'electrical' || opsTab === 'sfoc') setOpsTab('draft');
      if (activeChecklist === 'engine') setActiveChecklist('bridge');
    } else {
      if (opsTab === 'draft' || opsTab === 'horizon') setOpsTab('bunkering');
      if (activeChecklist === 'bridge') setActiveChecklist('engine');
    }
  }, [profile]);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(checkedMap));
    } catch {
      // ignore storage errors
    }
  }, [checkedMap]);

  const handleCatChange = (cat: ConvCat) => {
    setConvCat(cat);
    setFromUnit(CONVERTERS[cat].units[0].id);
  };

  // Converter math
  const currentUnits = CONVERTERS[convCat].units;
  const parsedInput = parseFloat(convVal);
  const activeFrom = currentUnits.find((u) => u.id === fromUnit) || currentUnits[0];
  const baseVal = Number.isFinite(parsedInput) ? activeFrom.toBase(parsedInput) : NaN;

  // Linear interpolation math
  const nx1 = parseFloat(x1);
  const ny1 = parseFloat(y1);
  const nx2 = parseFloat(x2);
  const ny2 = parseFloat(y2);
  const nxT = parseFloat(xTarget);
  const validLinear =
    Number.isFinite(nx1) &&
    Number.isFinite(ny1) &&
    Number.isFinite(nx2) &&
    Number.isFinite(ny2) &&
    Number.isFinite(nxT) &&
    nx2 !== nx1;
  const linearY = validLinear ? ny1 + ((nxT - nx1) * (ny2 - ny1)) / (nx2 - nx1) : NaN;
  const isExtrapolating =
    validLinear && (nxT < Math.min(nx1, nx2) || nxT > Math.max(nx1, nx2));

  // Double (bilinear) interpolation math
  const d_x1 = parseFloat(dx1);
  const d_x2 = parseFloat(dx2);
  const d_xT = parseFloat(dxT);
  const d_z1 = parseFloat(dz1);
  const d_z2 = parseFloat(dz2);
  const d_zT = parseFloat(dzT);
  const n_q11 = parseFloat(q11);
  const n_q12 = parseFloat(q12);
  const n_q21 = parseFloat(q21);
  const n_q22 = parseFloat(q22);
  const validDouble =
    [d_x1, d_x2, d_xT, d_z1, d_z2, d_zT, n_q11, n_q12, n_q21, n_q22].every(Number.isFinite) &&
    d_x2 !== d_x1 &&
    d_z2 !== d_z1;
  const fx = validDouble ? (d_xT - d_x1) / (d_x2 - d_x1) : NaN;
  const fz = validDouble ? (d_zT - d_z1) / (d_z2 - d_z1) : NaN;
  const rAtZ1 = validDouble ? n_q11 + fx * (n_q21 - n_q11) : NaN;
  const rAtZ2 = validDouble ? n_q12 + fx * (n_q22 - n_q12) : NaN;
  const doubleResult = validDouble ? rAtZ1 + fz * (rAtZ2 - rAtZ1) : NaN;

  // Bunkering math (thermal correction + buoyancy in air)
  const bVol = parseFloat(bunkVol);
  const bD15 = parseFloat(bunkDens15);
  const bTemp = parseFloat(bunkTemp);
  const bCoeff = bunkFuelType === 'hfo' ? 0.64 : 0.72; // kg/m3 per °C approx (ASTM 54B)
  const validBunk = Number.isFinite(bVol) && Number.isFinite(bD15) && Number.isFinite(bTemp) && bVol >= 0 && bD15 > 0;
  const corrDens = validBunk ? bD15 - bCoeff * (bTemp - 15) : NaN;
  const massVac = validBunk ? (bVol * corrDens) / 1000 : NaN;
  const massAir = validBunk ? (bVol * (corrDens - 1.1)) / 1000 : NaN;

  // Propeller Slip math
  const sPitch = parseFloat(slipPitch);
  const sRpm = parseFloat(slipRpm);
  const sHrs = parseFloat(slipHours);
  const sObs = parseFloat(slipObsDist);
  const validSlip = Number.isFinite(sPitch) && Number.isFinite(sRpm) && Number.isFinite(sHrs) && Number.isFinite(sObs) && sPitch > 0 && sRpm > 0 && sHrs > 0;
  const engDist = validSlip ? (sPitch * sRpm * 60 * sHrs) / 1852 : NaN;
  const slipPct = validSlip && engDist > 0 ? ((engDist - sObs) / engDist) * 100 : NaN;

  // FWA / DWA & Squat math
  const nDisp = parseFloat(fwaDisp);
  const nTpc = parseFloat(fwaTpc);
  const nDwaDens = parseFloat(dwaDens);
  const validFwa = Number.isFinite(nDisp) && Number.isFinite(nTpc) && nDisp > 0 && nTpc > 0;
  const fwaCm = validFwa ? nDisp / (4 * nTpc) : NaN;
  const validDwa = validFwa && Number.isFinite(nDwaDens);
  const dwaCm = validDwa ? fwaCm * ((1.025 - nDwaDens) / 0.025) : NaN;

  const nCb = parseFloat(squatCb);
  const nSqSpd = parseFloat(squatSpd);
  const validSquat = Number.isFinite(nCb) && Number.isFinite(nSqSpd) && nCb > 0 && nSqSpd >= 0;
  const squatM = validSquat ? ((squatConfined ? 2 : 1) * nCb * nSqSpd * nSqSpd) / 100 : NaN;

  // SFOC math: Effective kW = MCR * (load%/100), Fuel (t/day) = (kW * g/kWh * 24) / 1,000,000
  const nSfocKw = parseFloat(sfocPowerKw);
  const nSfocLoad = parseFloat(sfocLoadPct);
  const nSfocG = parseFloat(sfocGramsKwh);
  const validSfoc =
    Number.isFinite(nSfocKw) &&
    Number.isFinite(nSfocLoad) &&
    Number.isFinite(nSfocG) &&
    nSfocKw > 0 &&
    nSfocLoad >= 0 &&
    nSfocG > 0;
  const effPowerKw = validSfoc ? (nSfocKw * nSfocLoad) / 100 : NaN;
  const sfocTonsDay = validSfoc ? (effPowerKw * nSfocG * 24) / 1_000_000 : NaN;
  const sfocKgHour = validSfoc ? (effPowerKw * nSfocG) / 1000 : NaN;

  // Horizon & Visibility math (standard refraction factor 0.0827 => d_NM ≈ 2.08 * sqrt(h_m))
  const nObsH = parseFloat(obsHeightM);
  const nLightH = parseFloat(lightHeightM);
  const nVisNm = parseFloat(visRangeNm);
  const validObs = Number.isFinite(nObsH) && nObsH >= 0;
  const validLight = Number.isFinite(nLightH) && nLightH >= 0;
  const obsHorNm = validObs ? 2.08 * Math.sqrt(nObsH) : NaN;
  const lightHorNm = validLight ? 2.08 * Math.sqrt(nLightH) : NaN;
  const geoRangeNm = validObs && validLight ? obsHorNm + lightHorNm : NaN;
  const finalVisNm =
    Number.isFinite(geoRangeNm) && Number.isFinite(nVisNm) && nVisNm > 0
      ? Math.min(geoRangeNm, nVisNm)
      : geoRangeNm;

  // 3-Phase Electrical math: S(kVA) = sqrt(3)*V*I/1000, P(kW) = S*pf, Q(kVAR) = S*sin(acos(pf))
  const nV = parseFloat(elecV);
  const nI = parseFloat(elecI);
  const nPf = parseFloat(elecPf);
  const validElec = Number.isFinite(nV) && Number.isFinite(nI) && Number.isFinite(nPf) && nV > 0 && nI >= 0 && nPf >= 0 && nPf <= 1;
  const elecKva = validElec ? (Math.sqrt(3) * nV * nI) / 1000 : NaN;
  const elecKw = validElec ? elecKva * nPf : NaN;
  const elecKvar = validElec ? elecKva * Math.sqrt(Math.max(0, 1 - nPf * nPf)) : NaN;

  // ETA calculations
  const dist = parseFloat(distanceNm);
  const spd = parseFloat(speedKn);
  const cons = parseFloat(consPerDay);
  const validEta = Number.isFinite(dist) && Number.isFinite(spd) && dist >= 0 && spd > 0;
  const totalHours = validEta ? dist / spd : 0;
  const days = Math.floor(totalHours / 24);
  const remHours = Math.floor(totalHours % 24);
  const remMins = Math.round((totalHours - Math.floor(totalHours)) * 60);
  const estFuel = validEta && Number.isFinite(cons) && cons >= 0 ? (totalHours / 24) * cons : 0;
  const etaDate = validEta ? new Date(Date.now() + totalHours * 3600 * 1000) : null;

  const currentList = CHECKLISTS[activeChecklist];
  const doneCount = currentList.items.filter((it) => checkedMap[it.id]).length;

  const toggleItem = (id: string) => {
    setCheckedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resetCurrentChecklist = () => {
    setCheckedMap((prev) => {
      const next = { ...prev };
      for (const it of currentList.items) delete next[it.id];
      return next;
    });
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Header */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 flex items-center justify-center">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold">{t(lang, 'toolsTitle')}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t(lang, 'toolsSubtitle')}
            </p>
          </div>
        </div>

        <div className={`grid gap-1 ${profile === 'engine' ? 'grid-cols-5' : 'grid-cols-4'}`}>
          {(
            [
              ...(profile === 'engine'
                ? [{ id: 'interp' as const, icon: Calculator, label: lang === 'es' ? 'Interpolar' : 'Interp.' }]
                : []),
              { id: 'ops' as const, icon: Gauge, label: lang === 'es' ? 'Operac.' : 'Ops' },
              { id: 'converter' as const, icon: ArrowLeftRight, label: lang === 'es' ? 'Conversor' : 'Units' },
              { id: 'eta' as const, icon: Clock, label: 'ETA/Fuel' },
              { id: 'checklists' as const, icon: ClipboardCheck, label: 'Checklists' }
            ]
          ).map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSubTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-bold border transition ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB: INTERPOLATION (Engine Room Soundings, Steam Tables, Viscosity, Trim) */}
      {subTab === 'interp' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h3 className="font-extrabold text-sm">
                {lang === 'es' ? 'Calculadora de Interpolación' : 'Interpolation Calculator'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'es'
                  ? 'Ideal para tablas de sondaje (tanques), vapor, viscosidad y asiento.'
                  : 'Ideal for tank sounding tables, steam tables, viscosity & trim.'}
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden text-xs font-bold">
              <button
                onClick={() => setInterpMode('linear')}
                className={`px-3 py-1.5 ${
                  interpMode === 'linear'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {lang === 'es' ? 'Lineal' : 'Linear'}
              </button>
              <button
                onClick={() => setInterpMode('double')}
                className={`px-3 py-1.5 ${
                  interpMode === 'double'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {lang === 'es' ? 'Doble (Tabla)' : 'Double (2D)'}
              </button>
            </div>
          </div>

          {interpMode === 'linear' ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    X₁ ({lang === 'es' ? 'ej. Sonda 1' : 'e.g. Sounding 1'})
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={x1}
                    onChange={(e) => setX1(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    Y₁ ({lang === 'es' ? 'ej. Volumen 1' : 'e.g. Volume 1'})
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={y1}
                    onChange={(e) => setY1(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    X₂ ({lang === 'es' ? 'ej. Sonda 2' : 'e.g. Sounding 2'})
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={x2}
                    onChange={(e) => setX2(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    Y₂ ({lang === 'es' ? 'ej. Volumen 2' : 'e.g. Volume 2'})
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={y2}
                    onChange={(e) => setY2(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-blue-600 dark:text-cyan-300 mb-1">
                  {lang === 'es' ? 'Valor X a buscar (ej. Sonda medida)' : 'Target X value (e.g. Measured sounding)'}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  value={xTarget}
                  onChange={(e) => setXTarget(e.target.value)}
                  className="w-full rounded-xl border-2 border-blue-500 bg-blue-50/40 dark:bg-blue-950/30 px-3.5 py-2.5 text-base font-black"
                />
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                    {lang === 'es' ? 'Resultado Interpolado (Y)' : 'Interpolated Result (Y)'}
                  </div>
                  {isExtrapolating && (
                    <div className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 mt-0.5">
                      {lang === 'es'
                        ? 'Aviso: X está fuera de [X₁, X₂] (extrapolación)'
                        : 'Note: X is outside [X₁, X₂] (extrapolation)'}
                    </div>
                  )}
                </div>
                <div className="text-2xl font-black font-mono text-emerald-800 dark:text-emerald-200">
                  {fmtNum(linearY)}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Row X (Sounding) */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">
                    {lang === 'es' ? 'Fila X₁' : 'Row X₁'}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={dx1}
                    onChange={(e) => setDx1(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-blue-600 dark:text-cyan-300 mb-1">
                    {lang === 'es' ? 'X medida' : 'Target X'}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={dxT}
                    onChange={(e) => setDxT(e.target.value)}
                    className="w-full rounded-lg border-2 border-blue-500 bg-blue-50/40 dark:bg-blue-950/30 px-2.5 py-2 text-xs font-black"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">
                    {lang === 'es' ? 'Fila X₂' : 'Row X₂'}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={dx2}
                    onChange={(e) => setDx2(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              {/* Column Z (Trim/List) */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">
                    {lang === 'es' ? 'Col. Z₁ (Trim)' : 'Col Z₁ (Trim)'}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={dz1}
                    onChange={(e) => setDz1(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-blue-600 dark:text-cyan-300 mb-1">
                    {lang === 'es' ? 'Z real (Trim)' : 'Target Z'}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={dzT}
                    onChange={(e) => setDzT(e.target.value)}
                    className="w-full rounded-lg border-2 border-blue-500 bg-blue-50/40 dark:bg-blue-950/30 px-2.5 py-2 text-xs font-black"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">
                    {lang === 'es' ? 'Col. Z₂ (Trim)' : 'Col Z₂ (Trim)'}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={dz2}
                    onChange={(e) => setDz2(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              {/* 2x2 Table values */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="text-[11px] font-bold text-slate-500">
                  {lang === 'es' ? 'Valores de la tabla (4 esquinas):' : 'Table values (4 corners):'}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                      (X₁, Z₁)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      value={q11}
                      onChange={(e) => setQ11(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                      (X₁, Z₂)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      value={q12}
                      onChange={(e) => setQ12(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                      (X₂, Z₁)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      value={q21}
                      onChange={(e) => setQ21(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                      (X₂, Z₂)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      value={q22}
                      onChange={(e) => setQ22(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-bold"
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                    {lang === 'es' ? 'Resultado Final (X, Z)' : 'Final Result (X, Z)'}
                  </span>
                  <span className="text-2xl font-black font-mono text-emerald-800 dark:text-emerald-200">
                    {fmtNum(doubleResult)}
                  </span>
                </div>
                {validDouble && (
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 flex justify-between pt-1 border-t border-emerald-200 dark:border-emerald-800/60">
                    <span>@ Z₁: {fmtNum(rAtZ1)}</span>
                    <span>@ Z₂: {fmtNum(rAtZ2)}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}


      {/* TAB: DAILY OPS (Bunkering, Propeller Slip %, FWA/DWA & Squat) */}
      {subTab === 'ops' && (
        <div className="space-y-4">
          <div className={`grid gap-1.5 ${profile === 'engine' ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {(profile === 'engine'
              ? [
                  { id: 'bunkering' as const, es: 'Bunkering', en: 'Bunkering' },
                  { id: 'slip' as const, es: 'Slip', en: 'Slip' },
                  { id: 'electrical' as const, es: 'Eléctrica', en: '3-Phase' },
                  { id: 'sfoc' as const, es: 'SFOC / Fuel', en: 'SFOC / Fuel' }
                ]
              : [
                  { id: 'draft' as const, es: 'Calados', en: 'Drafts' },
                  { id: 'horizon' as const, es: 'Horizonte', en: 'Horizon' },
                  { id: 'slip' as const, es: 'Slip', en: 'Slip' }
                ]
            ).map((s) => (
              <button
                key={s.id}
                onClick={() => setOpsTab(s.id)}
                className={`py-2 px-2 rounded-xl text-xs font-bold border transition ${
                  opsTab === s.id
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {s[lang]}
              </button>
            ))}
          </div>

          {opsTab === 'bunkering' && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold text-sm">
                  {lang === 'es' ? 'Bunkering · Densidad y Masa (MT)' : 'Bunkering · Density & Mass (MT)'}
                </h3>
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden text-xs font-bold">
                  <button
                    onClick={() => { setBunkFuelType('hfo'); setBunkDens15('985'); }}
                    className={`px-2.5 py-1 ${bunkFuelType === 'hfo' ? 'bg-blue-600 text-white' : 'bg-slate-50 dark:bg-slate-800'}`}
                  >
                    HFO
                  </button>
                  <button
                    onClick={() => { setBunkFuelType('mdo'); setBunkDens15('850'); }}
                    className={`px-2.5 py-1 ${bunkFuelType === 'mdo' ? 'bg-blue-600 text-white' : 'bg-slate-50 dark:bg-slate-800'}`}
                  >
                    MDO/MGO
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    {lang === 'es' ? 'Volumen Obs. (m³)' : 'Observed Vol. (m³)'}
                  </label>
                  <input type="number" inputMode="decimal" value={bunkVol} onChange={(e) => setBunkVol(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-bold" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    {lang === 'es' ? 'Densidad @ 15°C (kg/m³)' : 'Density @ 15°C (kg/m³)'}
                  </label>
                  <input type="number" inputMode="decimal" value={bunkDens15} onChange={(e) => setBunkDens15(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-bold" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    {lang === 'es' ? 'Temperatura (°C)' : 'Temperature (°C)'}
                  </label>
                  <input type="number" inputMode="decimal" value={bunkTemp} onChange={(e) => setBunkTemp(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-bold" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800">
                  <div className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                    {lang === 'es' ? 'Masa en Aire (BDN)' : 'Mass in Air (BDN)'}
                  </div>
                  <div className="text-xl font-black font-mono mt-0.5">{fmtNum(massAir)} MT</div>
                  <div className="text-[11px] text-slate-500">
                    {lang === 'es' ? 'En vacío:' : 'In vacuum:'} {fmtNum(massVac)} MT
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
                  <div className="text-[11px] font-bold uppercase text-blue-700 dark:text-blue-300">
                    {lang === 'es' ? 'Densidad Corregida' : 'Corrected Density'}
                  </div>
                  <div className="text-xl font-black font-mono mt-0.5">{fmtNum(corrDens)}</div>
                  <div className="text-[11px] text-slate-500">kg/m³ @ {bunkTemp || '—'}°C</div>
                </div>
              </div>
            </div>
          )}

          {opsTab === 'slip' && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
              <h3 className="font-extrabold text-sm">
                {lang === 'es' ? 'Resbalamiento de Hélice (Propeller Slip %)' : 'Propeller Slip % (Noon Report)'}
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    {lang === 'es' ? 'Paso de hélice (m)' : 'Propeller Pitch (m)'}
                  </label>
                  <input type="number" inputMode="decimal" value={slipPitch} onChange={(e) => setSlipPitch(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-bold" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    {lang === 'es' ? 'RPM Promedio' : 'Average RPM'}
                  </label>
                  <input type="number" inputMode="decimal" value={slipRpm} onChange={(e) => setSlipRpm(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-bold" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    {lang === 'es' ? 'Horas (ej. 24)' : 'Steaming Hours'}
                  </label>
                  <input type="number" inputMode="decimal" value={slipHours} onChange={(e) => setSlipHours(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-bold" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    {lang === 'es' ? 'Distancia Real (NM)' : 'Observed Dist. (NM)'}
                  </label>
                  <input type="number" inputMode="decimal" value={slipObsDist} onChange={(e) => setSlipObsDist(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-bold" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800">
                  <div className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                    Propeller Slip
                  </div>
                  <div className="text-2xl font-black font-mono mt-0.5">
                    {Number.isFinite(slipPct) ? `${slipPct.toFixed(2)}%` : '—'}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
                  <div className="text-[11px] font-bold uppercase text-blue-700 dark:text-blue-300">
                    {lang === 'es' ? 'Dist. Teórica (Máq.)' : 'Engine Distance'}
                  </div>
                  <div className="text-xl font-black font-mono mt-0.5">
                    {Number.isFinite(engDist) ? `${engDist.toFixed(1)} NM` : '—'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {opsTab === 'draft' && (
            <div className="space-y-3">
              {/* FWA / DWA */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
                <h3 className="font-extrabold text-sm">
                  {lang === 'es' ? 'Calados · FWA y DWA (Agua Dulce / Salobre)' : 'Drafts · FWA & DWA (Fresh / Dock Water)'}
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">Δ (MT)</label>
                    <input type="number" inputMode="decimal" value={fwaDisp} onChange={(e) => setFwaDisp(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-bold" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">TPC (t/cm)</label>
                    <input type="number" inputMode="decimal" value={fwaTpc} onChange={(e) => setFwaTpc(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-bold" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">{lang === 'es' ? 'ρ Puerto (t/m³)' : 'Port ρ (t/m³)'}</label>
                    <input type="number" step="0.001" inputMode="decimal" value={dwaDens} onChange={(e) => setDwaDens(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-bold" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
                    <div className="text-[10px] font-bold uppercase text-blue-600">FWA (1.000)</div>
                    <div className="text-lg font-black font-mono">{Number.isFinite(fwaCm) ? `${fwaCm.toFixed(1)} cm` : '—'}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                    <div className="text-[10px] font-bold uppercase text-emerald-700">DWA ({dwaDens})</div>
                    <div className="text-lg font-black font-mono">{Number.isFinite(dwaCm) ? `${dwaCm.toFixed(1)} cm` : '—'}</div>
                  </div>
                </div>
              </div>

              {/* Squat (Barrass) */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-extrabold text-sm">
                    {lang === 'es' ? 'Estimación de Squat (Barrass)' : 'Squat Estimation (Barrass)'}
                  </h3>
                  <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden text-[11px] font-bold">
                    <button onClick={() => setSquatConfined(false)} className={`px-2.5 py-1 ${!squatConfined ? 'bg-blue-600 text-white' : 'bg-slate-50 dark:bg-slate-800'}`}>
                      {lang === 'es' ? 'Abiertas' : 'Open'}
                    </button>
                    <button onClick={() => setSquatConfined(true)} className={`px-2.5 py-1 ${squatConfined ? 'bg-blue-600 text-white' : 'bg-slate-50 dark:bg-slate-800'}`}>
                      {lang === 'es' ? 'Canal' : 'Confined'}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">Cb (Block Coeff.)</label>
                    <input type="number" step="0.01" inputMode="decimal" value={squatCb} onChange={(e) => setSquatCb(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-bold" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      {lang === 'es' ? 'Velocidad (kn)' : 'Speed (kn)'}
                    </label>
                    <input type="number" inputMode="decimal" value={squatSpd} onChange={(e) => setSquatSpd(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-bold" />
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-800 dark:text-amber-200">
                    {lang === 'es' ? 'Squat Máximo Estimado:' : 'Estimated Max Squat:'}
                  </span>
                  <span className="text-xl font-black font-mono text-amber-900 dark:text-amber-200">
                    {Number.isFinite(squatM) ? `${squatM.toFixed(2)} m` : '—'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {opsTab === 'sfoc' && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
              <h3 className="font-extrabold text-sm">
                {lang === 'es'
                  ? 'Consumo Específico (SFOC) y Consumo Diario'
                  : 'Specific Fuel Oil Consumption (SFOC) & Daily Fuel'}
              </h3>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">
                    {lang === 'es' ? 'MCR / Potencia (kW)' : 'MCR / Power (kW)'}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={sfocPowerKw}
                    onChange={(e) => setSfocPowerKw(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">
                    {lang === 'es' ? 'Carga (%)' : 'Load (%)'}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={sfocLoadPct}
                    onChange={(e) => setSfocLoadPct(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">
                    SFOC (g/kWh)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={sfocGramsKwh}
                    onChange={(e) => setSfocGramsKwh(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-blue-600 dark:text-cyan-300">
                      {lang === 'es' ? 'Consumo / Día' : 'Daily Fuel'}
                    </div>
                    <div className="text-lg font-black font-mono">
                      {Number.isFinite(sfocTonsDay) ? `${sfocTonsDay.toFixed(2)} t/d` : '—'}
                    </div>
                  </div>
                  <button
                    onClick={() => copyValue('sfoc_day', Number.isFinite(sfocTonsDay) ? `${sfocTonsDay.toFixed(2)} t/d` : '—')}
                    className="p-2 rounded-lg bg-white/80 dark:bg-slate-800 text-slate-500 hover:text-cyan-400"
                    title={lang === 'es' ? 'Copiar' : 'Copy'}
                  >
                    {copiedKey === 'sfoc_day' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                      {lang === 'es' ? 'Consumo / Hora' : 'Hourly Fuel'}
                    </div>
                    <div className="text-lg font-black font-mono">
                      {Number.isFinite(sfocKgHour) ? `${sfocKgHour.toFixed(1)} kg/h` : '—'}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {Number.isFinite(effPowerKw) ? `${effPowerKw.toFixed(0)} kW` : ''}
                    </div>
                  </div>
                  <button
                    onClick={() => copyValue('sfoc_hr', Number.isFinite(sfocKgHour) ? `${sfocKgHour.toFixed(1)} kg/h` : '—')}
                    className="p-2 rounded-lg bg-white/80 dark:bg-slate-800 text-slate-500 hover:text-emerald-400"
                    title={lang === 'es' ? 'Copiar' : 'Copy'}
                  >
                    {copiedKey === 'sfoc_hr' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          )}

          {opsTab === 'horizon' && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
              <h3 className="font-extrabold text-sm">
                {lang === 'es'
                  ? 'Distancia al Horizonte y Alcance de Luz'
                  : 'Distance to Horizon & Luminous Range'}
              </h3>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">
                    {lang === 'es' ? 'Alt. Ojo (m)' : 'Eye Height (m)'}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    inputMode="decimal"
                    value={obsHeightM}
                    onChange={(e) => setObsHeightM(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">
                    {lang === 'es' ? 'Alt. Luz (m)' : 'Light Elev. (m)'}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    inputMode="decimal"
                    value={lightHeightM}
                    onChange={(e) => setLightHeightM(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">
                    {lang === 'es' ? 'Alcance Carta (NM)' : 'Nominal (NM)'}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    inputMode="decimal"
                    value={visRangeNm}
                    onChange={(e) => setVisRangeNm(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
                  <div className="text-[10px] font-bold uppercase text-blue-600 dark:text-cyan-300">
                    {lang === 'es' ? 'Horizonte Observador' : 'Observer Horizon'}
                  </div>
                  <div className="text-lg font-black font-mono">
                    {Number.isFinite(obsHorNm) ? `${obsHorNm.toFixed(2)} NM` : '—'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                      {lang === 'es' ? 'Visibilidad Máx.' : 'Max Sighting'}
                    </div>
                    <div className="text-lg font-black font-mono">
                      {Number.isFinite(finalVisNm) ? `${finalVisNm.toFixed(2)} NM` : '—'}
                    </div>
                  </div>
                  <button
                    onClick={() => copyValue('vis_nm', Number.isFinite(finalVisNm) ? `${finalVisNm.toFixed(2)} NM` : '—')}
                    className="p-2 rounded-lg bg-white/80 dark:bg-slate-800 text-slate-500 hover:text-emerald-400"
                    title={lang === 'es' ? 'Copiar' : 'Copy'}
                  >
                    {copiedKey === 'vis_nm' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                {lang === 'es'
                  ? `Distancia geográfica total (ojo + luz): ${Number.isFinite(geoRangeNm) ? `${geoRangeNm.toFixed(2)} NM` : '—'}. Limitada por alcance nominal en carta si aplica.`
                  : `Total geographic range (eye + light): ${Number.isFinite(geoRangeNm) ? `${geoRangeNm.toFixed(2)} NM` : '—'}. Capped by charted nominal range if lower.`}
              </p>
            </div>
          )}

          {opsTab === 'electrical' && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
              <h3 className="font-extrabold text-sm">
                {lang === 'es' ? 'Calculadora Eléctrica Trifásica (Generadores / Motores)' : '3-Phase Electrical Calculator (Generators / Motors)'}
              </h3>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">
                    {lang === 'es' ? 'Voltaje (V)' : 'Voltage (V)'}
                  </label>
                  <input type="number" inputMode="decimal" value={elecV} onChange={(e) => setElecV(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">
                    {lang === 'es' ? 'Corriente (A)' : 'Current (A)'}
                  </label>
                  <input type="number" inputMode="decimal" value={elecI} onChange={(e) => setElecI(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">
                    cos φ (0–1)
                  </label>
                  <input type="number" step="0.05" min="0" max="1" inputMode="decimal" value={elecPf} onChange={(e) => setElecPf(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-bold" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-center">
                  <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">{lang === 'es' ? 'Activa (P)' : 'Active (P)'}</div>
                  <div className="text-base font-black font-mono mt-0.5">{Number.isFinite(elecKw) ? `${elecKw.toFixed(1)}` : '—'}</div>
                  <div className="text-[10px] text-slate-500">kW</div>
                </div>
                <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-center">
                  <div className="text-[10px] font-bold uppercase text-blue-700 dark:text-blue-300">{lang === 'es' ? 'Aparente (S)' : 'Apparent (S)'}</div>
                  <div className="text-base font-black font-mono mt-0.5">{Number.isFinite(elecKva) ? `${elecKva.toFixed(1)}` : '—'}</div>
                  <div className="text-[10px] text-slate-500">kVA</div>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-center">
                  <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">{lang === 'es' ? 'Reactiva (Q)' : 'Reactive (Q)'}</div>
                  <div className="text-base font-black font-mono mt-0.5">{Number.isFinite(elecKvar) ? `${elecKvar.toFixed(1)}` : '—'}</div>
                  <div className="text-[10px] text-slate-500">kVAR</div>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 text-center">
                P = √3 × V × I × cos φ / 1000
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB: Technical Unit Converter */}
      {subTab === 'converter' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(CONVERTERS) as ConvCat[]).map((cat) => (
              <button
                key={cat}
                onClick={() => handleCatChange(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                  convCat === cat
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {CONVERTERS[cat][lang]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">
                {lang === 'es' ? 'Valor' : 'Value'}
              </label>
              <input
                type="number"
                inputMode="decimal"
                value={convVal}
                onChange={(e) => setConvVal(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-base font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">
                {lang === 'es' ? 'Unidad de origen' : 'From unit'}
              </label>
              <select
                value={activeFrom.id}
                onChange={(e) => setFromUnit(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-bold"
              >
                {currentUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label[lang]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {currentUnits.map((u) => {
              const out = Number.isFinite(baseVal) ? u.fromBase(baseVal) : NaN;
              const formatted = Number.isFinite(out)
                ? Math.abs(out) >= 100
                  ? out.toFixed(2)
                  : out.toFixed(3).replace(/\.?0+$/, '')
                : '—';
              return (
                <div
                  key={u.id}
                  className={`p-3 rounded-xl border flex items-center justify-between ${
                    u.id === activeFrom.id
                      ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {u.label[lang]}
                  </span>
                  <span className="text-base font-black text-slate-900 dark:text-white font-mono">
                    {formatted}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: ETA / Speed / Distance / Fuel */}
      {subTab === 'eta' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">
                {lang === 'es' ? 'Distancia (NM)' : 'Distance (NM)'}
              </label>
              <input
                type="number"
                inputMode="decimal"
                value={distanceNm}
                onChange={(e) => setDistanceNm(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">
                {lang === 'es' ? 'Velocidad (Nudos)' : 'Speed (Knots)'}
              </label>
              <input
                type="number"
                inputMode="decimal"
                value={speedKn}
                onChange={(e) => setSpeedKn(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">
                {lang === 'es' ? 'Consumo (MT / día)' : 'Consumption (MT / day)'}
              </label>
              <input
                type="number"
                inputMode="decimal"
                value={consPerDay}
                onChange={(e) => setConsPerDay(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
              <div className="text-[11px] font-bold uppercase text-blue-600 dark:text-blue-300">
                {lang === 'es' ? 'Tiempo de Navegación' : 'Steaming Time'}
              </div>
              <div className="text-lg font-black mt-0.5">
                {validEta ? `${days}d ${remHours}h ${remMins}m` : '—'}
              </div>
              <div className="text-[11px] text-slate-500">
                {validEta ? `${totalHours.toFixed(1)} h` : ''}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
              <div className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                {lang === 'es' ? 'Consumo Estimado' : 'Estimated Fuel'}
              </div>
              <div className="text-lg font-black mt-0.5">
                {validEta ? `${estFuel.toFixed(2)} MT` : '—'}
              </div>
              <div className="text-[11px] text-slate-500">
                {validEta && spd > 0 ? `${(estFuel / Math.max(dist, 0.001)).toFixed(3)} MT/NM` : ''}
              </div>
            </div>
          </div>

          {etaDate && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {lang === 'es' ? 'ETA Estimada (hora local):' : 'Estimated ETA (local):'}
              </span>
              <span className="text-sm font-black text-blue-600 dark:text-cyan-300">
                {etaDate.toLocaleString()}
              </span>
            </div>
          )}
        </div>
      )}

      {/* TAB: Pocket Interactive Checklists */}
      {subTab === 'checklists' && (
        <div className="space-y-3">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {((profile === 'deck' ? ['bridge', 'psc', 'drills'] : ['engine', 'psc', 'drills']) as ChecklistKey[]).map((key) => (
              <button
                key={key}
                onClick={() => setActiveChecklist(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap border transition ${
                  activeChecklist === key
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {CHECKLISTS[key][lang]}
              </button>
            ))}
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-extrabold text-sm">{currentList[lang]}</h3>
                <p className="text-xs text-slate-500">
                  {doneCount} / {currentList.items.length}{' '}
                  {lang === 'es' ? 'completados' : 'completed'} ·{' '}
                  <span className="font-bold text-emerald-500">
                    {currentList.items.length > 0 ? Math.round((doneCount / currentList.items.length) * 100) : 0}%
                  </span>
                </p>
              </div>
              <button
                onClick={resetCurrentChecklist}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-red-600"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {lang === 'es' ? 'Reiniciar' : 'Reset'}
              </button>
            </div>

            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${(doneCount / currentList.items.length) * 100}%` }}
              />
            </div>

            <div className="space-y-2 pt-1">
              {currentList.items.map((item) => {
                const done = Boolean(checkedMap[item.id]);
                return (
                  <button
                    key={item.id}
                    onClick={() => toggleItem(item.id)}
                    className={`w-full text-left flex items-start gap-2.5 p-3 rounded-xl border transition ${
                      done
                        ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-slate-500 line-through'
                        : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {done ? (
                      <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <span className="text-xs sm:text-sm leading-snug">{item[lang]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
