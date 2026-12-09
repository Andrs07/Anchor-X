import React, { useMemo, useState } from 'react';
import { Compass, Lightbulb, Flag, Waves, ShieldAlert, Flame, BookOpen, Search, X } from 'lucide-react';
import type { Language, UserProfile } from '../types';
import { t } from '../i18n/translations';

interface ReferenceGuideViewProps {
  lang: Language;
  profile: UserProfile;
}

type GuideTab = 'colregs' | 'iala' | 'ics' | 'marpol' | 'engine' | 'logbook';
type LogSubTab = 'beaufort' | 'imdg' | 'morse';
type EngineSubTab = 'boilers' | 'turbines' | 'refrigeration' | 'faults';


const COLREG_SOUND_SIGNALS = [
  { signal: '·', meaningEs: 'Caigo a estribor (Regla 34a)', meaningEn: 'I am altering my course to starboard (Rule 34a)' },
  { signal: '··', meaningEs: 'Caigo a babor (Regla 34a)', meaningEn: 'I am altering my course to port (Rule 34a)' },
  { signal: '···', meaningEs: 'Doy atrás a toda fuerza (Regla 34a)', meaningEn: 'I am operating astern propulsion (Rule 34a)' },
  { signal: '····· (mín. 5 cortos)', meaningEs: 'Duda o no entiendo sus intenciones (Regla 34d)', meaningEn: 'Doubt or fail to understand intentions (Rule 34d)' },
  { signal: '— (cada 2 min)', meaningEs: 'Propulsión mecánica con arrancada en niebla (Regla 35a)', meaningEn: 'Power-driven vessel making way in fog (Rule 35a)' },
  { signal: '— — (cada 2 min)', meaningEs: 'Propulsión mecánica parada sin arrancada en niebla (Regla 35b)', meaningEn: 'Power-driven stopped making no way in fog (Rule 35b)' },
  { signal: '— ·· (cada 2 min)', meaningEs: 'NUC, RAM, CBD, Pesquero, Velero o Remolcador en niebla (Regla 35c)', meaningEn: 'NUC, RAM, CBD, Fishing, Sailing or Towing in fog (Rule 35c)' }
];

const COLREG_ITEMS = [
  { img: './images/svg/colreg_pdv_50.svg', rule: 'Rule 23(a)', en: 'Power-driven vessel ≥ 50 m (Head-on)', es: 'Buque de propulsión mecánica ≥ 50 m (Proa)', dayEn: 'None', dayEs: 'Ninguna', noteEn: '2 white masthead (aft higher) + red/green sidelights.', noteEs: '2 luces blancas de tope (popa más alta) + luces de costado.' },
  { img: './images/svg/colreg_nuc.svg', rule: 'Rule 27(a)', en: 'Not Under Command (NUC)', es: 'Buque Sin Gobierno (NUC)', dayEn: '2 black balls vertical', dayEs: '2 bolas negras verticales', noteEn: '2 all-round red lights vertical (+ sidelights/sternlight if making way).', noteEs: '2 luces rojas todo horizonte verticales (+ costado/alcance si tiene arrancada).' },
  { img: './images/svg/colreg_ram.svg', rule: 'Rule 27(b)', en: 'Restricted in Ability to Manoeuvre (RAM)', es: 'Capacidad de Maniobra Restringida (RAM)', dayEn: 'Ball – Diamond – Ball', dayEs: 'Bola – Rombo – Bola', noteEn: 'Red – White – Red all-round lights vertical.', noteEs: 'Luces todo horizonte Rojo – Blanco – Rojo verticales.' },
  { img: './images/svg/colreg_cbd.svg', rule: 'Rule 28', en: 'Constrained by her Draught (CBD)', es: 'Restringido por su Calado (CBD)', dayEn: '1 black cylinder', dayEs: '1 cilindro negro', noteEn: '3 all-round red lights vertical (+ power-driven lights).', noteEs: '3 luces rojas todo horizonte verticales (+ luces de propulsión mecánica).' },
  { img: './images/svg/colreg_trawling.svg', rule: 'Rule 26(b)', en: 'Engaged in Trawling', es: 'Pesca de Arrastre (Trawling)', dayEn: '2 black cones apexes together', dayEs: '2 conos negros unidos por el vértice', noteEn: 'Green over White all-round lights.', noteEs: 'Verde sobre Blanco todo horizonte.' },
  { img: './images/svg/colreg_fishing.svg', rule: 'Rule 26(c)', en: 'Fishing (other than trawling)', es: 'Pesca (no de arrastre)', dayEn: '2 black cones apexes together', dayEs: '2 conos negros unidos por el vértice', noteEn: 'Red over White all-round lights.', noteEs: 'Rojo sobre Blanco todo horizonte.' },
  { img: './images/svg/colreg_pilot.svg', rule: 'Rule 29(a)', en: 'Pilot Vessel on Duty', es: 'Buque de Práctico en Servicio', dayEn: 'Flag H (Hotel)', dayEs: 'Bandera H (Hotel)', noteEn: 'White over Red all-round lights.', noteEs: 'Blanco sobre Rojo todo horizonte.' },
  { img: './images/svg/colreg_towing_200.svg', rule: 'Rule 24(a)', en: 'Towing (tow > 200 m)', es: 'Remolcador (remolque > 200 m)', dayEn: '1 black diamond', dayEs: '1 rombo negro', noteEn: '3 white masthead lights vertical + sidelights + yellow towing light aft.', noteEs: '3 luces blancas de tope verticales + costado + luz amarilla de remolque a popa.' },
  { img: './images/svg/colreg_anchor_50.svg', rule: 'Rule 30(a)', en: 'At Anchor (≥ 50 m)', es: 'Buque Fondeado (≥ 50 m)', dayEn: '1 black ball forward', dayEs: '1 bola negra a proa', noteEn: 'Higher all-round white forward + lower all-round white aft.', noteEs: 'Luz blanca todo horizonte alta a proa + otra más baja a popa.' },
  { img: './images/svg/colreg_aground.svg', rule: 'Rule 30(d)', en: 'Vessel Aground', es: 'Buque Varado', dayEn: '3 black balls vertical', dayEs: '3 bolas negras verticales', noteEn: 'Anchor light(s) + 2 all-round red lights vertical.', noteEs: 'Luz(es) de fondeo + 2 luces rojas todo horizonte verticales.' }
];

const IALA_CARDINALS_AND_SPECIAL = [
  { img: './images/svg/iala_north.svg', en: 'North Cardinal', es: 'Cardinal Norte', light: 'White: Q or VQ (continuous)', descEn: 'Black over Yellow · 2 cones UP · Pass NORTH', descEs: 'Negro sobre Amarillo · 2 conos ARRIBA · Pasar por el NORTE' },
  { img: './images/svg/iala_east.svg', en: 'East Cardinal', es: 'Cardinal Este', light: 'White: Q(3) or VQ(3)', descEn: 'Black-Yellow-Black · Base-to-base · Pass EAST', descEs: 'Negro-Amarillo-Negro · Bases unidas · Pasar por el ESTE' },
  { img: './images/svg/iala_south.svg', en: 'South Cardinal', es: 'Cardinal Sur', light: 'White: Q(6)+LFl or VQ(6)+LFl', descEn: 'Yellow over Black · 2 cones DOWN · Pass SOUTH', descEs: 'Amarillo sobre Negro · 2 conos ABAJO · Pasar por el SUR' },
  { img: './images/svg/iala_west.svg', en: 'West Cardinal', es: 'Cardinal Oeste', light: 'White: Q(9) or VQ(9)', descEn: 'Yellow-Black-Yellow · Point-to-point · Pass WEST', descEs: 'Amarillo-Negro-Amarillo · Vértices unidos · Pasar por el OESTE' },
  { img: './images/svg/iala_isolated_danger.svg', en: 'Isolated Danger', es: 'Peligro Aislado', light: 'White: Fl(2)', descEn: 'Black-Red-Black · 2 black spheres · Danger directly beneath', descEs: 'Negro-Rojo-Negro · 2 esferas negras · Peligro puntual debajo' },
  { img: './images/svg/iala_safe_water.svg', en: 'Safe Water Mark', es: 'Aguas Navegables', light: 'White: Iso / Oc / LFl 10s / Mo(A)', descEn: 'Red & White vertical stripes · 1 red sphere · Safe water all around', descEs: 'Franjas verticales rojas y blancas · 1 esfera roja · Aguas seguras alrededor' },
  { img: './images/svg/iala_special.svg', en: 'Special Mark', es: 'Marca Especial', light: 'Yellow (any rhythm ≠ white)', descEn: 'All Yellow · Yellow X topmark · Cables, ODAS, anchorage, etc.', descEs: 'Toda amarilla · Tope X amarillo · Cables, ODAS, fondeadero, etc.' }
];

const ICS_FLAGS = [
  ['A', 'Alfa', 'I have a diver down; keep well clear at slow speed.', 'Tengo buzo sumergido; manténgase bien alejado y a poca velocidad.'],
  ['B', 'Bravo', 'I am taking in, or discharging, or carrying dangerous goods.', 'Estoy cargando, descargando o transportando mercancías peligrosas.'],
  ['C', 'Charlie', 'Affirmative (Yes).', 'Afirmativo (Sí).'],
  ['D', 'Delta', 'Keep clear of me; I am manoeuvring with difficulty.', 'Manténgase alejado de mí; maniobro con dificultad.'],
  ['E', 'Echo', 'I am altering my course to starboard.', 'Caigo a estribor.'],
  ['F', 'Foxtrot', 'I am disabled; communicate with me.', 'Estoy averiado; comuníquese conmigo.'],
  ['G', 'Golf', 'I require a pilot. (Fishing: I am hauling nets.)', 'Necesito práctico. (Pesqueros: cobrando redes.)'],
  ['H', 'Hotel', 'I have a pilot on board.', 'Tengo práctico a bordo.'],
  ['I', 'India', 'I am altering my course to port.', 'Caigo a babor.'],
  ['J', 'Juliett', 'I am on fire and have dangerous cargo on board: keep well clear.', 'Tengo incendio y carga peligrosa a bordo; manténgase bien alejado.'],
  ['K', 'Kilo', 'I wish to communicate with you.', 'Deseo comunicarme con usted.'],
  ['L', 'Lima', 'You should stop your vessel instantly.', 'Pare su buque inmediatamente.'],
  ['M', 'Mike', 'My vessel is stopped and making no way through the water.', 'Mi buque está parado y sin arrancada.'],
  ['N', 'November', 'Negative (No).', 'Negativo (No).'],
  ['O', 'Oscar', 'Man overboard.', 'Hombre al agua.'],
  ['P', 'Papa', 'In harbour: All persons report on board (vessel about to sail).', 'En puerto: Todo el personal a bordo (buque próximo a zarpar).'],
  ['Q', 'Quebec', 'My vessel is "healthy" and I request free pratique.', 'Mi buque está "sano" y solicito libre plática.'],
  ['R', 'Romeo', '(No single-letter meaning; used in procedures / distance).', '(Sin significado individual de alerta; usado en procedimientos).'],
  ['S', 'Sierra', 'I am operating astern propulsion.', 'Estoy dando atrás.'],
  ['T', 'Tango', 'Keep clear of me; I am engaged in pair trawling.', 'Manténgase alejado; estoy pescando al arrastre en pareja.'],
  ['U', 'Uniform', 'You are running into danger.', 'Se dirige usted hacia un peligro.'],
  ['V', 'Victor', 'I require assistance.', 'Necesito auxilio.'],
  ['W', 'Whiskey', 'I require medical assistance.', 'Necesito asistencia médica.'],
  ['X', 'X-ray', 'Stop carrying out your intentions and watch for my signals.', 'Suspenda sus maniobras y esté atento a mis señales.'],
  ['Y', 'Yankee', 'I am dragging my anchor.', 'Estoy garreando el ancla.'],
  ['Z', 'Zulu', 'I require a tug. (Fishing: I am shooting nets.)', 'Necesito remolcador. (Pesqueros: largando redes.)']
] as const;

const MARPOL_ROWS = [
  { annex: 'Annex I', titleEn: 'Oil (Machinery Space Bilges)', titleEs: 'Hidrocarburos (Sentinas de Máquinas)', limitEn: '≤ 15 ppm via approved OWS + oil filtering equipment; ship en route; outside Antarctic.', limitEs: '≤ 15 ppm mediante OWS aprobado; buque en ruta; prohibido en Antártida.' },
  { annex: 'Annex II', titleEn: 'Noxious Liquid Substances (NLS)', titleEs: 'Sustancias Nocivas Líquidas (SNL)', limitEn: 'Categories X (prohibited), Y, Z, OS. Discharge ≥ 12 NM, depth ≥ 25 m, speed ≥ 7 kn (self-propelled).', limitEs: 'Categorías X (prohibida), Y, Z, OS. Descarga ≥ 12 MN, sonda ≥ 25 m, velocidad ≥ 7 nudos.' },
  { annex: 'Annex III', titleEn: 'Harmful Substances in Packaged Form', titleEs: 'Sustancias Perjudiciales en Bultos', limitEn: 'Jettisoning prohibited except for safety of ship or saving life at sea (IMDG Code).', limitEs: 'Prohibida la echazón salvo para seguridad del buque o salvar vidas (Código IMDG).' },
  { annex: 'Annex IV', titleEn: 'Sewage', titleEs: 'Aguas Sucias', limitEn: 'Comminuted & disinfected: > 3 NM. Untreated: > 12 NM at ≥ 4 kn. Approved STP: permitted.', limitEs: 'Desmenuzadas y desinfectadas: > 3 MN. Sin tratar: > 12 MN a ≥ 4 nudos. Planta aprobada: permitida.' },
  { annex: 'Annex V', titleEn: 'Garbage (MEPC.295(71))', titleEs: 'Basuras (MEPC.295(71))', limitEn: 'Plastics: STRICTLY PROHIBITED everywhere. Food waste (comminuted ≤ 25 mm): ≥ 3 NM (≥ 12 NM in Special Areas). Uncomminuted food: ≥ 12 NM outside Special Areas.', limitEs: 'Plásticos: PROHIBIDOS en todo el mar. Restos de comida triturados (≤ 25 mm): ≥ 3 MN (≥ 12 MN en Zonas Especiales). Sin triturar: ≥ 12 MN fuera de Zonas Especiales.' },
  { annex: 'Annex VI', titleEn: 'Air Pollution (SOx / NOx)', titleEs: 'Contaminación Atmosférica (SOx / NOx)', limitEn: 'Global fuel sulphur cap: ≤ 0.50% m/m. Emission Control Areas (ECA): ≤ 0.10% m/m.', limitEs: 'Límite global de azufre en combustible: ≤ 0,50% m/m. Zonas ECA: ≤ 0,10% m/m.' }
];


const BOILER_TYPES = [
  {
    es: 'Caldera Pirotubular (Fire-tube / Escocesa)',
    en: 'Fire-Tube Boiler (Scotch / Auxiliary)',
    descEs: 'Los gases calientes de combustión pasan por el interior de los tubos sumergidos en agua. Se usa como caldera auxiliar en buques mercantes para vapor de servicio (calentamiento de HFO, acomodación).',
    descEn: 'Hot combustion gases pass inside tubes surrounded by water. Common auxiliary boiler for low-pressure ship services (HFO heating, accommodation).',
    specs: 'Presión típica: 7 – 16 bar · Gran volumen de agua · Respuesta lenta pero estable'
  },
  {
    es: 'Caldera Acuotubular (Water-tube)',
    en: 'Water-Tube Boiler (High Pressure)',
    descEs: 'El agua circula por el interior de los tubos y los gases calientes los rodean por fuera. Soporta altas presiones y temperaturas; se usa en buques de propulsión a vapor (LNG) y calderas de gran capacidad.',
    descEn: 'Water circulates inside the tubes while hot combustion gases flow outside. Handles high pressures & superheated steam (LNG carriers, steam propulsion).',
    specs: 'Presión típica: 40 – 100+ bar · Respuesta rápida · Requiere agua de muy alta pureza'
  },
  {
    es: 'Caldera de Gases de Escape / Economizador (EGB)',
    en: 'Exhaust Gas Boiler / Economizer (EGB)',
    descEs: 'Aprovecha el calor residual de los gases de escape del motor principal para generar vapor en navegación sin quemar combustible adicional.',
    descEn: 'Recovers waste heat from main engine exhaust gases at sea to generate steam without burning extra fuel.',
    specs: 'Uso: Navegación a régimen normal · Evita consumo de fuel en caldera auxiliar'
  },
  {
    es: 'Caldera Compuesta (Composite Boiler)',
    en: 'Composite Boiler',
    descEs: 'Combina en un mismo casco una sección de quemador de combustible (para puerto/maniobra) y una sección de gases de escape (para navegación).',
    descEn: 'Combines an oil-fired furnace (for port/manoeuvring) and an exhaust-gas section (for sea passage) in one shell.',
    specs: 'Ahorra espacio en sala de máquinas · Operación dual continua'
  }
];

const RANKINE_STEPS = [
  { n: '1', es: 'Bombeo (1→2): La bomba de alimentación eleva la presión del agua condensada y la envía a la caldera.', en: 'Pumping (1→2): Feed pump raises condensed water pressure and delivers it to the boiler.' },
  { n: '2', es: 'Calentamiento y Vaporización (2→3): En la caldera el agua absorbe calor a presión constante hasta convertirse en vapor saturado o sobrecalentado.', en: 'Heating & Boiling (2→3): Water absorbs heat at constant pressure in the boiler, becoming saturated or superheated steam.' },
  { n: '3', es: 'Expansión (3→4): El vapor a alta presión se expande en la turbina (o servicios de calentamiento) entregando trabajo mecánico o calor.', en: 'Expansion (3→4): High-pressure steam expands through the turbine (or heating coils), producing mechanical work or heat transfer.' },
  { n: '4', es: 'Condensación (4→1): El vapor de escape pasa al condensador (enfriado por agua de mar) y vuelve a estado líquido para reiniciar el ciclo.', en: 'Condensation (4→1): Exhaust steam enters the seawater-cooled condenser and returns to liquid condensate to repeat the cycle.' }
];

const TURBINE_TYPES = [
  {
    es: 'Turbina de Vapor de Acción (Impulso)',
    en: 'Impulse Steam Turbine',
    descEs: 'Toda la caída de presión ocurre en las toberas fijas, transformando energía térmica en velocidad. El chorro de vapor golpea los álabes móviles sin cambio de presión en el rotor.',
    descEn: 'Pressure drop occurs entirely in fixed nozzles, converting thermal energy into kinetic energy. High-velocity steam strikes moving blades at constant pressure.',
    specs: 'Ej.: Rueda Curtis / Rateau · Menor empuje axial'
  },
  {
    es: 'Turbina de Vapor de Reacción',
    en: 'Reaction Steam Turbine',
    descEs: 'La presión cae tanto en los álabes fijos como en los móviles (que actúan como toberas). El rotor gira por impulso más fuerza de reacción al acelerarse el vapor.',
    descEn: 'Pressure drops across both fixed and moving blades (acting as nozzles). Rotor turns by combined impulse and reaction force.',
    specs: 'Ej.: Parsons · Alta eficiencia · Requiere pistón de equilibrio (empuje axial)'
  },
  {
    es: 'Turbina de Gas (Ciclo Brayton)',
    en: 'Gas Turbine (Brayton Cycle)',
    descEs: 'Un compresor axial comprime aire, se inyecta y quema combustible a presión constante en la cámara de combustión y los gases calientes se expanden en la turbina moviendo el eje y el compresor.',
    descEn: 'Axial compressor compresses air, fuel burns at constant pressure in the combustor, and hot gases expand across the turbine driving both shaft and compressor.',
    specs: 'Alta relación potencia/peso · Arranque rápido · Uso en buques rápidos y navales'
  },
  {
    es: 'Turbocompresor (Turbocharger)',
    en: 'Exhaust Gas Turbocharger',
    descEs: 'Turbina movida por los gases de escape del motor diésel acoplada por un eje a un compresor centrífugo que sobrealimenta los cilindros con aire a presión (enfriado luego en el intercooler).',
    descEn: 'Turbine driven by diesel engine exhaust gases coupled to a centrifugal compressor supplying pressurized air (cooled via intercooler) to cylinders.',
    specs: 'Aumenta potencia y eficiencia del motor principal y auxiliares'
  }
];

const REFRIG_TYPES = [
  {
    es: 'Sistema de Compresión de Vapor (Estándar)',
    en: 'Vapour-Compression System (Standard)',
    descEs: 'Es el sistema universal a bordo para cámaras de provisiones (carne -18°C, verduras +4°C) y aire acondicionado. Utiliza refrigerantes (R404A, R407C, R134a, CO₂) en circuito cerrado.',
    descEn: 'Standard onboard system for provision rooms (meat -18°C, veg +4°C) and A/C. Uses closed-loop refrigerants (R404A, R407C, R134a, CO₂).',
    specs: 'Componentes clave: Compresor, Condensador, Filtro secador, Válvula TXV, Evaporador'
  },
  {
    es: 'Expansión Directa (DX) vs. Indirecta (Salmuera/Agua fría)',
    en: 'Direct Expansion (DX) vs. Indirect (Brine/Chilled Water)',
    descEs: 'En DX el refrigerante evapora directamente en el espacio a enfriar. En sistemas indirectos el evaporador enfría un fluido secundario (agua fría o salmuera) que se bombea a las unidades terminales.',
    descEn: 'In DX, refrigerant evaporates directly in the cooled space. In indirect systems, the evaporator chills a secondary fluid (chilled water or brine) pumped to fan-coils.',
    specs: 'DX: cámaras de provisiones · Indirecto: A/C centralizado en buques grandes'
  }
];

const REFRIG_CYCLE_STEPS = [
  { n: '1', es: 'Compresión (Compresor): Aspira gas refrigerante a baja presión y baja temperatura (BP/BT) y lo comprime a gas a alta presión y alta temperatura (AP/AT).', en: 'Compression (Compressor): Draws in low-pressure, low-temp vapour and compresses it to high-pressure, high-temp superheated vapour.' },
  { n: '2', es: 'Condensación (Condensador): El gas AP/AT cede calor al agua de mar (o aire) y se condensa pasando a líquido subenfriado a alta presión.', en: 'Condensation (Condenser): High-pressure vapour rejects heat to seawater (or air) and condenses into high-pressure liquid.' },
  { n: '3', es: 'Expansión (Válvula TXV): El líquido AP pasa por un estrechamiento; su presión y temperatura caen bruscamente convirtiéndose en mezcla líquido-vapor fría (BP/BT).', en: 'Expansion (TXV Valve): High-pressure liquid is throttled; pressure and temperature drop sharply into a cold low-pressure liquid-vapour mixture.' },
  { n: '4', es: 'Evaporación (Evaporador): La mezcla fría absorbe el calor de la cámara o aire y se evapora totalmente a gas BP/BT, regresando a la aspiración del compresor.', en: 'Evaporation (Evaporator): Cold mixture absorbs heat from the room/air and evaporates completely into low-pressure vapour returning to the compressor.' }
];


const BEAUFORT_ROWS = [
  { f: '0', kn: '< 1', es: 'Calma', en: 'Calm', seaEs: 'Mar llana (Douglas 0 · 0 m)', seaEn: 'Calm glassy (Douglas 0 · 0 m)' },
  { f: '1', kn: '1–3', es: 'Ventolina', en: 'Light air', seaEs: 'Rizada (Douglas 1 · 0.1 m)', seaEn: 'Calm rippled (Douglas 1 · 0.1 m)' },
  { f: '2', kn: '4–6', es: 'Flojito', en: 'Light breeze', seaEs: 'Marejadilla (Douglas 2 · 0.2–0.5 m)', seaEn: 'Smooth (Douglas 2 · 0.2–0.5 m)' },
  { f: '3', kn: '7–10', es: 'Flojo', en: 'Gentle breeze', seaEs: 'Marejadilla (Douglas 3 · 0.6–1.0 m)', seaEn: 'Slight (Douglas 3 · 0.6–1.0 m)' },
  { f: '4', kn: '11–16', es: 'Bonancible', en: 'Moderate breeze', seaEs: 'Marejada (Douglas 3–4 · 1–2 m)', seaEn: 'Slight–Moderate (Douglas 3–4 · 1–2 m)' },
  { f: '5', kn: '17–21', es: 'Fresquito', en: 'Fresh breeze', seaEs: 'Marejada (Douglas 4 · 2–2.5 m)', seaEn: 'Moderate (Douglas 4 · 2–2.5 m)' },
  { f: '6', kn: '22–27', es: 'Fresco', en: 'Strong breeze', seaEs: 'Fuerte marejada (Douglas 5 · 3–4 m)', seaEn: 'Rough (Douglas 5 · 3–4 m)' },
  { f: '7', kn: '28–33', es: 'Frescachón', en: 'Near gale', seaEs: 'Gruesa (Douglas 6 · 4–5.5 m)', seaEn: 'Very rough (Douglas 6 · 4–5.5 m)' },
  { f: '8', kn: '34–40', es: 'Temporal', en: 'Gale', seaEs: 'Gruesa (Douglas 6 · 5.5–7.5 m)', seaEn: 'Very rough–High (Douglas 6–7 · 5.5–7.5 m)' },
  { f: '9', kn: '41–47', es: 'Temporal fuerte', en: 'Strong gale', seaEs: 'Muy gruesa (Douglas 7 · 7–10 m)', seaEn: 'High (Douglas 7 · 7–10 m)' },
  { f: '10', kn: '48–55', es: 'Temporal duro', en: 'Storm', seaEs: 'Arbolada (Douglas 8 · 9–12.5 m)', seaEn: 'Very high (Douglas 8 · 9–12.5 m)' },
  { f: '11', kn: '56–63', es: 'Temporal muy duro', en: 'Violent storm', seaEs: 'Arbolada (Douglas 8 · 11.5–16 m)', seaEn: 'Very high (Douglas 8 · 11.5–16 m)' },
  { f: '12', kn: '≥ 64', es: 'Huracán', en: 'Hurricane', seaEs: 'Enorme (Douglas 9 · > 14 m)', seaEn: 'Phenomenal (Douglas 9 · > 14 m)' }
];

const IMDG_CLASSES = [
  { cls: '1', color: 'bg-orange-500 text-white', es: 'Explosivos', en: 'Explosives', ex: 'Div. 1.1–1.6 · Bengalas, munición, dinamita' },
  { cls: '2', color: 'bg-red-600 text-white', es: 'Gases', en: 'Gases', ex: '2.1 Inflamables (GLP), 2.2 No inflamables (CO₂/N₂), 2.3 Tóxicos (Cl₂)' },
  { cls: '3', color: 'bg-red-500 text-white', es: 'Líquidos Inflamables', en: 'Flammable Liquids', ex: 'Gasolina, pinturas, alcoholes, combustibles' },
  { cls: '4', color: 'bg-rose-600 text-white', es: 'Sólidos Inflamables', en: 'Flammable Solids', ex: '4.1 Sólidos, 4.2 Combustión espontánea, 4.3 Peligrosos con agua' },
  { cls: '5', color: 'bg-yellow-400 text-slate-950', es: 'Comburentes y Peróxidos', en: 'Oxidizing & Organic Peroxides', ex: '5.1 Comburentes (nitratos), 5.2 Peróxidos orgánicos' },
  { cls: '6', color: 'bg-slate-200 text-slate-900', es: 'Tóxicos e Infecciosos', en: 'Toxic & Infectious', ex: '6.1 Sustancias tóxicas (pesticidas), 6.2 Infecciosas' },
  { cls: '7', color: 'bg-amber-300 text-slate-950', es: 'Materiales Radiactivos', en: 'Radioactive Materials', ex: 'Isótopos médicos, fuentes nucleares' },
  { cls: '8', color: 'bg-slate-800 text-white', es: 'Sustancias Corrosivas', en: 'Corrosive Substances', ex: 'Ácidos (sulfúrico, clorhídrico), soda cáustica, baterías' },
  { cls: '9', color: 'bg-slate-600 text-white', es: 'Mercancías Peligrosas Varias', en: 'Miscellaneous Dangerous Goods', ex: 'Baterías de litio, contaminantes marinos, hielo seco' }
];

const MORSE_TABLE = [
  ['A', 'Alfa', '· −'], ['B', 'Bravo', '− · · ·'], ['C', 'Charlie', '− · − ·'], ['D', 'Delta', '− · ·'],
  ['E', 'Echo', '·'], ['F', 'Foxtrot', '· · − ·'], ['G', 'Golf', '− − ·'], ['H', 'Hotel', '· · · ·'],
  ['I', 'India', '· ·'], ['J', 'Juliett', '· − − −'], ['K', 'Kilo', '− · −'], ['L', 'Lima', '· − · ·'],
  ['M', 'Mike', '− −'], ['N', 'November', '− ·'], ['O', 'Oscar', '− − −'], ['P', 'Papa', '· − − ·'],
  ['Q', 'Quebec', '− − · −'], ['R', 'Romeo', '· − ·'], ['S', 'Sierra', '· · ·'], ['T', 'Tango', '−'],
  ['U', 'Uniform', '· · −'], ['V', 'Victor', '· · · −'], ['W', 'Whiskey', '· − −'], ['X', 'X-ray', '− · · −'],
  ['Y', 'Yankee', '− · − −'], ['Z', 'Zulu', '− − · ·'],
  ['0', 'Nadazero', '− − − − −'], ['1', 'Unaone', '· − − − −'], ['2', 'Bissotwo', '· · − − −'],
  ['3', 'Terrathree', '· · · − −'], ['4', 'Kartefour', '· · · · −'], ['5', 'Pantafive', '· · · · ·'],
  ['6', 'Soxisix', '− · · · ·'], ['7', 'Setteseven', '− − · · ·'], ['8', 'Oktoeight', '− − − · ·'],
  ['9', 'Novenine', '− − − − ·']
] as const;


const ENGINE_FAULTS = [
  {
    symEs: 'Humo de escape NEGRO (Motor Diésel)',
    symEn: 'BLACK Exhaust Smoke (Diesel Engine)',
    causesEs: 'Combustión incompleta por falta de aire o exceso de combustible: filtro de aire/intercooler sucio, turbocompresor dañado, sobrecarga o inyectores con mala atomización.',
    causesEn: 'Incomplete combustion (air shortage or excess fuel): fouled air filter/intercooler, turbocharger fault, overload, or poor fuel injector atomization.'
  },
  {
    symEs: 'Humo de escape AZUL',
    symEn: 'BLUE Exhaust Smoke',
    causesEs: 'Quema de aceite lubricante en la cámara de combustión: aros rascadores desgastados, guías de válvulas con holgura o fuga de aceite por sellos del turbocompresor.',
    causesEn: 'Burning lubricating oil in cylinders: worn oil scraper rings, worn valve guides, or turbocharger oil seal leakage.'
  },
  {
    symEs: 'Humo de escape BLANCO / Gris claro',
    symEn: 'WHITE / Light Grey Exhaust Smoke',
    causesEs: 'Agua en la cámara de combustión (junta de culata o camisa fisurada), agua en el combustible o motor operando demasiado frío en arranque.',
    causesEn: 'Water entering combustion chamber (cracked liner/head gasket), water in fuel, or engine running too cold.'
  },
  {
    symEs: 'Purificadora desbordando por salida de agua (Overflow)',
    symEn: 'Purifier Overflowing Through Water Outlet',
    causesEs: 'Sello de agua roto, anillo de gravedad (gravity disc) incorrecto, temperatura del combustible muy baja, bol sin cerrar completamente o lodos excesivos.',
    causesEn: 'Broken water seal, wrong gravity disc size, fuel temperature too low, bowl not fully closed, or excessive sludge build-up.'
  },
  {
    symEs: 'Alta temperatura de escape en UN solo cilindro',
    symEn: 'High Exhaust Temperature in ONE Cylinder',
    causesEs: 'Inyector goteando o con baja presión de apertura, válvula de escape quemada o con fuga, bomba de inyección descalibrada o sobrecarga local.',
    causesEn: 'Leaking/dripping fuel injector, burnt or leaking exhaust valve, fuel pump timing/rack error, or local overload.'
  },
  {
    symEs: 'Cavitación en bomba centrífuga (ruido a "piedras" + caída de presión)',
    symEn: 'Centrifugal Pump Cavitation (gravel noise + pressure drop)',
    causesEs: 'NPSH insuficiente: filtro de aspiración obstruido, válvula de succión parcialmente cerrada, temperatura del líquido muy alta o entrada de aire por prensaestopas.',
    causesEn: 'Insufficient NPSH: clogged suction strainer, partially closed suction valve, liquid temp too high, or air ingress through gland.'
  }
];

export const ReferenceGuideView: React.FC<ReferenceGuideViewProps> = ({ lang, profile }) => {
  const [subTab, setSubTab] = useState<GuideTab>(profile === 'engine' ? 'engine' : 'colregs');
  const [engTab, setEngTab] = useState<EngineSubTab>('boilers');
  const [logTab, setLogTab] = useState<LogSubTab>('beaufort');
  const [ialaRegion, setIalaRegion] = useState<'B' | 'A'>('B');
  const [flagSearch, setFlagSearch] = useState('');
  const [colregSearch, setColregSearch] = useState('');

  const filteredColregs = useMemo(() => {
    const q = colregSearch.trim().toLowerCase();
    if (!q) return COLREG_ITEMS;
    return COLREG_ITEMS.filter(
      (item) =>
        item.rule.toLowerCase().includes(q) ||
        item.en.toLowerCase().includes(q) ||
        item.es.toLowerCase().includes(q) ||
        item.dayEn.toLowerCase().includes(q) ||
        item.dayEs.toLowerCase().includes(q) ||
        item.noteEn.toLowerCase().includes(q) ||
        item.noteEs.toLowerCase().includes(q)
    );
  }, [colregSearch]);

  const filteredFlags = useMemo(() => {
    const q = flagSearch.trim().toLowerCase();
    if (!q) return ICS_FLAGS;
    return ICS_FLAGS.filter(
      ([letter, name, en, es]) =>
        letter.toLowerCase().includes(q) ||
        name.toLowerCase().includes(q) ||
        en.toLowerCase().includes(q) ||
        es.toLowerCase().includes(q)
    );
  }, [flagSearch]);

  return (
    <div className="space-y-4 pb-24">
      {/* Header */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 flex items-center justify-center">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold">{t(lang, 'refGuideTitle')}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t(lang, 'refGuideSubtitle')}
            </p>
          </div>
        </div>

        {/* 6 Category Tabs */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {(
            [
              { id: 'colregs', icon: Lightbulb, label: 'COLREGs' },
              { id: 'iala', icon: Waves, label: 'IALA A/B' },
              { id: 'ics', icon: Flag, label: 'ICS' },
              { id: 'marpol', icon: ShieldAlert, label: 'MARPOL' },
              { id: 'engine', icon: Flame, label: lang === 'es' ? 'Máquinas' : 'Engine' },
              { id: 'logbook', icon: BookOpen, label: lang === 'es' ? 'Diario/IMDG' : 'Log/IMDG' }
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSubTab(item.id)}
                className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl text-[11px] font-bold border transition ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: COLREGs Lights & Shapes */}
      {subTab === 'colregs' && (
        <div className="space-y-4">
          {/* Search filter for rules, lights and shapes */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={colregSearch}
              onChange={(e) => setColregSearch(e.target.value)}
              placeholder={lang === 'es' ? 'Buscar regla, buque o marca (ej. NUC, remolque, 23a)...' : 'Search rule, vessel or shape (e.g. NUC, towing, 23a)...'}
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {colregSearch && (
              <button
                onClick={() => setColregSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredColregs.map((item) => (
              <div
                key={item.rule + item.en}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                    {lang === 'es' ? item.es : item.en}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[10px] font-bold shrink-0">
                    {item.rule}
                  </span>
                </div>
                <img
                  src={item.img}
                  alt={item.en}
                  className="w-full h-32 object-contain rounded-xl bg-slate-950 p-1"
                />
                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  {lang === 'es' ? item.noteEs : item.noteEn}
                </p>
                <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1.5 rounded-lg">
                  {lang === 'es' ? 'Marca diurna: ' : 'Day shape: '}
                  {lang === 'es' ? item.dayEs : item.dayEn}
                </div>
              </div>
            ))}
          </div>

          {/* Manoeuvring & Fog Sound Signals */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
            <div>
              <h3 className="font-extrabold text-sm text-blue-600 dark:text-cyan-300">
                {lang === 'es'
                  ? 'Señales Acústicas y de Maniobra (Reglas 34 y 35)'
                  : 'Manoeuvring & Fog Sound Signals (Rules 34 & 35)'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {lang === 'es'
                  ? 'Pif / Toque corto (·) ≈ 1 s · Pitada larga (—) ≈ 4 a 6 s.'
                  : 'Short blast (·) ≈ 1 s · Prolonged blast (—) ≈ 4 to 6 s.'}
              </p>
            </div>
            <div className="space-y-2">
              {COLREG_SOUND_SIGNALS.map((s, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700"
                >
                  <span className="font-mono text-sm font-black text-amber-500 bg-amber-500/10 px-2 py-1 rounded-lg shrink-0">
                    {s.signal}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-right text-slate-700 dark:text-slate-200">
                    {lang === 'es' ? s.meaningEs : s.meaningEn}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: IALA Buoyage */}
      {subTab === 'iala' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-extrabold text-sm">
                {lang === 'es' ? 'Marcas Laterales (Entrando a puerto)' : 'Lateral Marks (Entering Port)'}
              </h3>
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden text-xs font-bold">
                <button
                  onClick={() => setIalaRegion('B')}
                  className={`px-3 py-1 ${ialaRegion === 'B' ? 'bg-blue-600 text-white' : 'bg-slate-50 dark:bg-slate-800'}`}
                >
                  {lang === 'es' ? 'Región B (América)' : 'Region B (Americas)'}
                </button>
                <button
                  onClick={() => setIalaRegion('A')}
                  className={`px-3 py-1 ${ialaRegion === 'A' ? 'bg-blue-600 text-white' : 'bg-slate-50 dark:bg-slate-800'}`}
                >
                  {lang === 'es' ? 'Región A (Europa)' : 'Region A (Europe)'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-center space-y-2">
                <span className="text-xs font-extrabold uppercase text-slate-500">
                  {lang === 'es' ? 'Babor (Port)' : 'Port Hand'}
                </span>
                <img
                  src={ialaRegion === 'B' ? './images/svg/iala_lat_green_can.svg' : './images/svg/iala_lat_red_can.svg'}
                  alt="Port lateral mark"
                  className="w-full h-28 object-contain rounded-lg"
                />
                <div className="text-xs font-bold">
                  {ialaRegion === 'B'
                    ? (lang === 'es' ? 'Verde · Cilíndrica (Impar)' : 'Green · Can (Odd)')
                    : (lang === 'es' ? 'Roja · Cilíndrica' : 'Red · Can')}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-center space-y-2">
                <span className="text-xs font-extrabold uppercase text-slate-500">
                  {lang === 'es' ? 'Estribor (Starboard)' : 'Starboard Hand'}
                </span>
                <img
                  src={ialaRegion === 'B' ? './images/svg/iala_lat_red_cone.svg' : './images/svg/iala_lat_green_cone.svg'}
                  alt="Starboard lateral mark"
                  className="w-full h-28 object-contain rounded-lg"
                />
                <div className="text-xs font-bold">
                  {ialaRegion === 'B'
                    ? (lang === 'es' ? 'Roja · Cónica (Par)' : 'Red · Conical (Even)')
                    : (lang === 'es' ? 'Verde · Cónica' : 'Green · Conical')}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {IALA_CARDINALS_AND_SPECIAL.map((b) => (
              <div
                key={b.en}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3 shadow-sm"
              >
                <img src={b.img} alt={b.en} className="w-20 h-20 object-contain rounded-xl shrink-0" />
                <div className="space-y-1">
                  <h4 className="font-extrabold text-sm">{lang === 'es' ? b.es : b.en}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {lang === 'es' ? b.descEs : b.descEn}
                  </p>
                  <div className="text-[11px] font-bold text-blue-600 dark:text-cyan-300">
                    {b.light}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: ICS Signal Flags (All 26) */}
      {subTab === 'ics' && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={flagSearch}
              onChange={(e) => setFlagSearch(e.target.value)}
              placeholder={lang === 'es' ? 'Buscar bandera (ej. Alfa, Bravo, Piloto, Buzo)...' : 'Search flag (e.g. Alfa, Bravo, Pilot, Diver)...'}
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {flagSearch && (
              <button
                onClick={() => setFlagSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {filteredFlags.map(([letter, name, en, es]) => (
              <div
                key={letter}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 flex items-center gap-3 shadow-sm"
              >
                <img
                  src={`./images/svg/ics_${letter.toLowerCase()}.svg`}
                  alt={`Flag ${name}`}
                  className="w-16 h-11 object-contain rounded shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-extrabold text-sm">
                    {letter} — {name}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                    {lang === 'es' ? es : en}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: MARPOL Quick Table */}
      {subTab === 'marpol' && (
        <div className="space-y-3">
          {MARPOL_ROWS.map((row) => (
            <div
              key={row.annex}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 text-xs font-black">
                  {row.annex}
                </span>
                <h3 className="font-extrabold text-sm">
                  {lang === 'es' ? row.titleEs : row.titleEn}
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {lang === 'es' ? row.limitEs : row.limitEn}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* TAB 5: ENGINE DEPARTMENT (Boilers, Turbines, Refrigeration & Cycles) */}
      {subTab === 'engine' && (
        <div className="space-y-4">
          <div className="grid grid-cols-4 gap-1">
            {(
              [
                { id: 'boilers', es: 'Calderas', en: 'Boilers' },
                { id: 'turbines', es: 'Turbinas', en: 'Turbines' },
                { id: 'refrigeration', es: 'Refrig.', en: 'Refrig.' },
                { id: 'faults', es: 'Fallas', en: 'Faults' }
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                onClick={() => setEngTab(s.id)}
                className={`py-2 px-2 rounded-xl text-xs font-bold border transition ${
                  engTab === s.id
                    ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {s[lang]}
              </button>
            ))}
          </div>

          {engTab === 'boilers' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
                <h3 className="font-extrabold text-sm">
                  {lang === 'es' ? 'Ciclo de Agua–Vapor (Ciclo Rankine)' : 'Water–Steam Cycle (Rankine Cycle)'}
                </h3>
                <img
                  src="./images/svg/eng_cycle_rankine.svg"
                  alt="Rankine Cycle"
                  className="w-full max-h-52 object-contain rounded-xl bg-slate-950"
                />
                <div className="space-y-2">
                  {RANKINE_STEPS.map((st) => (
                    <div key={st.n} className="flex items-start gap-2.5 text-xs sm:text-sm">
                      <span className="w-5 h-5 rounded-full bg-orange-500 text-white font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                        {st.n}
                      </span>
                      <p className="text-slate-700 dark:text-slate-200 leading-snug">{st[lang]}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                {BOILER_TYPES.map((b) => (
                  <div
                    key={b.en}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-1.5"
                  >
                    <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                      {lang === 'es' ? b.es : b.en}
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {lang === 'es' ? b.descEs : b.descEn}
                    </p>
                    <div className="text-[11px] font-bold text-blue-600 dark:text-cyan-300 pt-0.5">
                      {b.specs}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {engTab === 'turbines' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
                <h3 className="font-extrabold text-sm">
                  {lang === 'es' ? 'Ciclo de Turbina de Gas (Ciclo Brayton)' : 'Gas Turbine Cycle (Brayton Cycle)'}
                </h3>
                <img
                  src="./images/svg/eng_cycle_brayton.svg"
                  alt="Brayton Cycle"
                  className="w-full max-h-48 object-contain rounded-xl bg-slate-950"
                />
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {lang === 'es'
                    ? '1) Admisión y compresión adiabática de aire. 2) Combustión a presión constante. 3) Expansión en la turbina generando potencia en el eje (parte acciona el compresor). 4) Escape de gases.'
                    : '1) Air intake & adiabatic compression. 2) Constant-pressure combustion. 3) Expansion through turbine producing shaft power (partly driving compressor). 4) Exhaust.'}
                </p>
              </div>

              <div className="space-y-2.5">
                {TURBINE_TYPES.map((tb) => (
                  <div
                    key={tb.en}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-1.5"
                  >
                    <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                      {lang === 'es' ? tb.es : tb.en}
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {lang === 'es' ? tb.descEs : tb.descEn}
                    </p>
                    <div className="text-[11px] font-bold text-blue-600 dark:text-cyan-300 pt-0.5">
                      {tb.specs}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {engTab === 'refrigeration' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
                <h3 className="font-extrabold text-sm">
                  {lang === 'es' ? 'Ciclo de Refrigeración por Compresión de Vapor' : 'Vapour-Compression Refrigeration Cycle'}
                </h3>
                <img
                  src="./images/svg/eng_cycle_refrigeration.svg"
                  alt="Refrigeration Cycle"
                  className="w-full max-h-52 object-contain rounded-xl bg-slate-950"
                />
                <div className="space-y-2">
                  {REFRIG_CYCLE_STEPS.map((st) => (
                    <div key={st.n} className="flex items-start gap-2.5 text-xs sm:text-sm">
                      <span className="w-5 h-5 rounded-full bg-cyan-600 text-white font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                        {st.n}
                      </span>
                      <p className="text-slate-700 dark:text-slate-200 leading-snug">{st[lang]}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                {REFRIG_TYPES.map((rf) => (
                  <div
                    key={rf.en}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-1.5"
                  >
                    <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                      {lang === 'es' ? rf.es : rf.en}
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {lang === 'es' ? rf.descEs : rf.descEn}
                    </p>
                    <div className="text-[11px] font-bold text-blue-600 dark:text-cyan-300 pt-0.5">
                      {rf.specs}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {engTab === 'faults' && (
            <div className="space-y-2.5">
              {ENGINE_FAULTS.map((f) => (
                <div
                  key={f.symEn}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-1.5"
                >
                  <h4 className="font-extrabold text-sm text-amber-700 dark:text-amber-300">
                    {lang === 'es' ? f.symEs : f.symEn}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {lang === 'es' ? f.causesEs : f.causesEn}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: LOGBOOK, BEAUFORT/DOUGLAS, IMDG, MORSE */}
      {subTab === 'logbook' && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'beaufort', es: 'Beaufort / Mar', en: 'Beaufort / Sea' },
                { id: 'imdg', es: 'Clases IMDG', en: 'IMDG Classes' },
                { id: 'morse', es: 'Fonético / Morse', en: 'Phonetic / Morse' }
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                onClick={() => setLogTab(s.id)}
                className={`py-2 px-2 rounded-xl text-xs font-bold border transition ${
                  logTab === s.id
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {s[lang]}
              </button>
            ))}
          </div>

          {logTab === 'beaufort' && (
            <div className="space-y-2">
              {BEAUFORT_ROWS.map((row) => (
                <div
                  key={row.f}
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 flex items-center gap-3 shadow-sm"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-black text-base flex items-center justify-center shrink-0">
                    B{row.f}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-sm">{lang === 'es' ? row.es : row.en}</span>
                      <span className="text-xs font-mono font-bold text-blue-600 dark:text-cyan-300">
                        {row.kn} kn
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {lang === 'es' ? row.seaEs : row.seaEn}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {logTab === 'imdg' && (
            <div className="space-y-2.5">
              {IMDG_CLASSES.map((item) => (
                <div
                  key={item.cls}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 flex items-start gap-3 shadow-sm"
                >
                  <div className={`w-10 h-10 rounded-xl font-black text-sm flex items-center justify-center shrink-0 ${item.color}`}>
                    C{item.cls}
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm">{lang === 'es' ? item.es : item.en}</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{item.ex}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {logTab === 'morse' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {MORSE_TABLE.map(([char, word, morse]) => (
                <div
                  key={char}
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 flex items-center justify-between gap-2 shadow-sm"
                >
                  <div>
                    <span className="font-black text-sm text-blue-600 dark:text-cyan-300 mr-1.5">
                      {char}
                    </span>
                    <span className="text-xs font-bold">{word}</span>
                  </div>
                  <span className="font-mono text-xs font-black text-slate-500 dark:text-slate-300">
                    {morse}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
