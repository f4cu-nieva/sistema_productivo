import { aISO, hoyISO, lunesDe, sumarDias } from './util.js';

export const GRUPOS = [
  { id: 'salud', label: 'Salud y deporte', emo: '💪', color: '#16a34a' },
  { id: 'estudio', label: 'Estudio', emo: '📚', color: '#2563eb' },
  { id: 'mi', label: 'Tiempo para mí', emo: '🧘', color: '#0d9488' },
];

export const EMOJIS_HABITO = ['💧', '😴', '🏋️', '🏃', '✊', '🧘', '🚶', '🚴', '🥗', '🍎', '📖', '📚', '✍️', '💻', '🗣️', '🧠', '🚿', '🧴', '📵', '🛏️', '💊', '🎸', '🎨', '💰', '🙏', '🌞', '🧹', '🐶'];

// Emoji al principio de un texto (incluye banderas y emojis compuestos)
export const EMO_RE = /^((?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:️|‍\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}]|\p{Regional_Indicator})*)\s*/u;

export const separarEmoji = (texto) => {
  const t = (texto || '').trim();
  const m = t.match(EMO_RE);
  if (!m) return { emo: null, resto: t };
  return { emo: m[1], resto: t.slice(m[0].length).trim() };
};

const PISTAS = [
  [/agua|hidrat/i, '💧', 'salud'], [/dorm|sueñ/i, '😴', 'salud'], [/entren|gym|gimnasio|pesas/i, '🏋️', 'salud'],
  [/cardio|correr|running|caminar/i, '🏃', 'salud'], [/az[uú]car|comer|dieta|comida/i, '🥗', 'salud'],
  [/ingl[eé]s|idioma/i, '🗣️', 'estudio'], [/leer|lectura|libro/i, '📖', 'estudio'], [/estudi|repas|program|c#|\.net/i, '📚', 'estudio'],
  [/medit/i, '🧘', 'mi'], [/celu|pantalla|redes/i, '📵', 'mi'], [/skin|piel|cara/i, '🧴', 'mi'], [/duch/i, '🚿', 'mi'],
  [/limpi|orden/i, '🧹', 'mi'],
];

export const grupoDe = (h) => h.cat || (PISTAS.find(([re]) => re.test(h.name || '')) || [])[2] || 'mi';
export const emojiDe = (h) =>
  h.emo || (PISTAS.find(([re]) => re.test(h.name || '')) || [])[1] || GRUPOS.find((g) => g.id === grupoDe(h))?.emo || '✨';

export const esEntreno = (h) => /entren|gym|gimnasio/i.test(h.name || '');

// ----- Semana (lunes a domingo) -----
export const semanaISO = (fecha = new Date()) => {
  const l = lunesDe(fecha);
  return Array.from({ length: 7 }, (_, i) => aISO(sumarDias(l, i)));
};

export const vecesEn = (h, isos) => isos.filter((d) => h.log?.[d]).length;

export const progresoSemana = (h, fecha = new Date()) => {
  const frec = h.frec || 7;
  const real = vecesEn(h, semanaISO(fecha));
  return { frec, hechas: Math.min(real, frec), extra: Math.max(0, real - frec), cumplida: real >= frec };
};

// Marcas del mes que cuentan para el progreso: como máximo "frec" por semana.
export const progresoMes = (h, anio, mes) => {
  const n = new Date(anio, mes + 1, 0).getDate();
  const frec = h.frec || 7;
  let validas = 0, total = 0;
  let semana = [];
  const cerrar = () => { const c = semana.filter((d) => h.log?.[d]).length; validas += Math.min(frec, c); total += c; semana = []; };
  for (let d = 1; d <= n; d++) {
    const f = new Date(anio, mes, d, 12);
    semana.push(aISO(f));
    if (f.getDay() === 0) cerrar();
  }
  if (semana.length) cerrar();
  const meta = Math.round((frec * n) / 7);
  const v = Math.min(validas, meta);
  return { validas: v, meta, extra: total - v };
};

// Racha: días seguidos para hábitos diarios; semanas cumpliendo la meta para el resto.
export const rachaInfo = (h) => {
  const frec = h.frec || 7;
  const hoy = hoyISO();
  if (frec >= 7) {
    const d = new Date(); d.setHours(12, 0, 0, 0);
    if (!h.log?.[hoy]) d.setDate(d.getDate() - 1);
    let r = 0;
    while (h.log?.[aISO(d)] && r < 3650) { r++; d.setDate(d.getDate() - 1); }
    if (r) return { txt: `${r} ${r === 1 ? 'día seguido' : 'días seguidos'}`, fuego: true };
    let guard = 0;
    while (!h.log?.[aISO(d)] && guard < 60) { d.setDate(d.getDate() - 1); guard++; }
    let p = 0;
    while (h.log?.[aISO(d)] && p < 3650) { p++; d.setDate(d.getDate() - 1); }
    return { txt: p ? `Se cortó · venías de ${p} ${p === 1 ? 'día' : 'días'}` : 'Arrancá hoy tu racha', fuego: false };
  }
  let w = 0;
  const lunes = lunesDe(new Date());
  for (let i = 0; i < 520; i++) {
    const isos = Array.from({ length: 7 }, (_, k) => aISO(sumarDias(lunes, k - 7 * i)));
    if (vecesEn(h, isos) >= frec) w++;
    else if (i === 0) continue;
    else break;
  }
  return w
    ? { txt: `${w} ${w === 1 ? 'semana cumpliendo' : 'semanas cumpliendo'}`, fuego: true }
    : { txt: '0 semanas · cumplí la meta de esta semana para arrancar', fuego: false };
};

export const frecTexto = (frec) => (frec >= 7 ? 'Todos los días' : `${frec} ${frec === 1 ? 'vez' : 'veces'} por semana`);
