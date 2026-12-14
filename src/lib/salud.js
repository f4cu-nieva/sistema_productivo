import { aISO, deISO, lunesDe, sumarDias } from './util.js';
import { esEntreno } from './habitos.js';

// ---------- Nutrición ----------
export const COMIDAS = [['Desayuno', '☕'], ['Almuerzo', '🍽️'], ['Merienda', '🧉'], ['Cena', '🌙']];
export const SECCIONES_COMPRA = [['Verdulería', '🥬'], ['Carnicería', '🥩'], ['Lácteos y huevos', '🥚'], ['Almacén', '🛒'], ['Limpieza', '🧽'], ['Otros', '🧺']];
export const TAGS_RECETA = ['Alta en proteína', 'Alta en fibra', 'Vegetariana', 'Vegana'];
export const EMOJIS_RECETA = ['🍳', '🥣', '🥑', '🍗', '🥩', '🐟', '🍝', '🍚', '🥢', '🥗', '🥧', '🌮', '🍔', '🍕', '🥪', '🍲', '🥞', '🍌', '🥤', '🍰'];

const I = (n, cat) => ({ n, cat });
export const RECETAS_EJEMPLO = [
  { id: 'avena', n: 'Avena con banana', emo: '🥣', min: 10, por: 1, mac: [14, 60, 8, 9], tags: ['Alta en fibra', 'Vegetariana'], ing: [I('Avena', 'Almacén'), I('Banana', 'Verdulería'), I('Leche', 'Lácteos y huevos')] },
  { id: 'tostadas', n: 'Tostadas con palta y huevo', emo: '🥑', min: 10, por: 1, mac: [18, 30, 9, 20], tags: ['Vegetariana'], ing: [I('Pan integral', 'Almacén'), I('Palta', 'Verdulería'), I('Huevos', 'Lácteos y huevos')] },
  { id: 'pollo', n: 'Pollo con arroz y verduras', emo: '🍗', min: 40, por: 4, mac: [38, 55, 6, 10], tags: ['Alta en proteína'], ing: [I('Pollo', 'Carnicería'), I('Arroz', 'Almacén'), I('Zanahoria', 'Verdulería'), I('Cebolla', 'Verdulería')] },
  { id: 'carne', n: 'Carne con arroz y brócoli', emo: '🥩', min: 35, por: 4, mac: [40, 50, 7, 15], tags: ['Alta en proteína'], ing: [I('Carne picada', 'Carnicería'), I('Arroz', 'Almacén'), I('Brócoli', 'Verdulería')] },
  { id: 'lentejas', n: 'Ensalada de lentejas', emo: '🥗', min: 20, por: 2, mac: [22, 45, 15, 8], tags: ['Alta en fibra', 'Vegana'], ing: [I('Lentejas', 'Almacén'), I('Tomate', 'Verdulería'), I('Cebolla', 'Verdulería')] },
];

export const nutricionInicial = () => ({ plan: {}, recetas: RECETAS_EJEMPLO, carrito: {}, casa: {}, manuales: [], quitados: { sem: '', n: {} }, gymDias: {} });

export const semanaDe = (iso) => {
  const l = lunesDe(deISO(iso));
  return Array.from({ length: 7 }, (_, i) => aISO(sumarDias(l, i)));
};

// Lista de compras de la semana: ingredientes de las recetas planificadas + lo agregado a mano.
// Una receta que rinde N porciones se cuenta una vez cada N usos.
export const listaCompras = (nut, semana) => {
  const usos = {};
  semana.forEach((d) => Object.values(nut.plan?.[d] || {}).forEach((c) => { if (c?.r) usos[c.r] = (usos[c.r] || 0) + 1; }));
  const items = {};
  Object.entries(usos).forEach(([rid, n]) => {
    const r = (nut.recetas || []).find((x) => x.id === rid);
    if (!r) return;
    const tandas = Math.ceil(n / Math.max(1, r.por || 1));
    (r.ing || []).forEach((i) => {
      const it = items[i.n] || (items[i.n] = { n: i.n, cat: i.cat || 'Otros', q: 0, origen: [] });
      it.q += tandas;
      if (!it.origen.includes(r.n)) it.origen.push(r.n);
    });
  });
  (nut.manuales || []).forEach((m) => { if (!items[m.n]) items[m.n] = { n: m.n, cat: m.cat, q: 1, origen: ['Agregado a mano'], manual: true }; });
  return Object.values(items);
};

// ---------- Entrenamiento ----------
const E = (n, series, reps, kg = 0) => ({ n, series, reps, kg });
export const RUTINAS_EJEMPLO = [
  { id: 'pecho', n: 'Pecho y tríceps', emo: '🏋️', dias: [0], ej: [E('Press banca', 4, 8, 50), E('Press inclinado mancuernas', 3, 10, 18), E('Fondos', 3, 10), E('Tríceps polea', 3, 12, 20)] },
  { id: 'espalda', n: 'Espalda y bíceps', emo: '🧗', dias: [2], ej: [E('Dominadas', 4, 6), E('Remo con barra', 4, 8, 40), E('Curl con barra', 3, 10, 20)] },
  { id: 'piernas', n: 'Piernas', emo: '🦵', dias: [4], ej: [E('Sentadilla', 4, 8, 60), E('Peso muerto rumano', 3, 10, 50), E('Prensa', 3, 12, 120)] },
];
export const EMOJIS_RUTINA = ['🏋️', '💪', '🧗', '🦵', '🙆', '🏃', '🚴', '🤸', '🥊', '🏊', '🔥', '⚡'];

export const fisicoInicial = () => ({ rutinas: RUTINAS_EJEMPLO, entrenos: [], pesos: [], objetivo: null });

export const idxLunes = (iso) => (deISO(iso).getDay() + 6) % 7;
export const rutinasDelDia = (fisico, iso) => (fisico?.rutinas || []).filter((r) => (r.dias || []).includes(idxLunes(iso)));

export const entrenoHecho = (data, iso) =>
  (data.fisico?.entrenos || []).some((e) => e.f === iso) ||
  (data.habits || []).some((h) => (esEntreno(h) || /cardio/i.test(h.name)) && h.log?.[iso]);

// Día de gym planificado: según las rutinas, con excepciones marcadas a mano en Nutrición.
export const gymPlanificado = (data, iso) => {
  const x = data.nutricion?.gymDias?.[iso];
  if (x === 'si') return true;
  if (x === 'no') return false;
  return rutinasDelDia(data.fisico, iso).length > 0;
};

export const fmtKg = (kg) => (kg ? `${String(kg).replace('.', ',')} kg` : 'corporal');
export const aNum = (v) => { const x = parseFloat(String(v ?? '').replace(',', '.')); return isNaN(x) ? null : x; };
