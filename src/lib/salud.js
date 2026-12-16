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

export const fmtKg = (kg) => (kg == null ? 'cargá el peso' : kg ? `${String(kg).replace('.', ',')} kg` : 'corporal');
export const aNum = (v) => { const x = parseFloat(String(v ?? '').replace(',', '.')); return isNaN(x) ? null : x; };

// ---------- Plantillas listas para cargar con un toque ----------
// Sección de la lista de compras según el nombre del ingrediente
const SECCION_POR_PALABRA = [
  [/pollo|pechuga|muslo|h[ií]gado|carne|nalga|bife|cerdo|milanesa/i, 'Carnicería'],
  [/huevo|leche|yogur|queso|manteca|crema/i, 'Lácteos y huevos'],
  [/tomate|zanahoria|zucchini|morr[oó]n|espinaca|acelga|papa|batata|zapallo|cebolla|lechuga|palta|lim[oó]n|kiwi|banana|manzana|naranja|mandarina|frutilla|ajo|verdura|fruta/i, 'Verdulería'],
  [/detergente|lavandina|jab[oó]n|esponja|papel/i, 'Limpieza'],
  [/arroz|avena|granola|ch[ií]a|at[uú]n|sardina|fideo|harina|aceite|sal\b|piment[oó]n|or[eé]gano|az[uú]car|nuez|nueces|ciruela|lata|pan\b|miel|man[ií]/i, 'Almacén'],
];
export const seccionDe = (nombre) => (SECCION_POR_PALABRA.find(([re]) => re.test(nombre || '')) || [])[1] || 'Otros';

const ing = (lista) => lista.split(',').map((x) => x.trim()).filter(Boolean).map((n) => ({ n: n.charAt(0).toUpperCase() + n.slice(1), cat: seccionDe(n) }));

export const RECETAS_PLAN = [
  { id: 'p-tortilla-avena', n: 'Tortilla de avena', emo: '🥞', min: 10, por: 2, mac: [28, 45, 9, 22], tags: ['Alta en proteína', 'Alta en fibra', 'Vegetariana'], ing: ing('huevos, avena, leche, chía, kiwi') },
  { id: 'p-avena-cocida', n: 'Avena cocida con kiwi y chía', emo: '🥣', min: 5, por: 2, mac: [16, 53, 9, 12], tags: ['Alta en fibra', 'Vegetariana'], ing: ing('avena, leche, chía, kiwi, huevos') },
  { id: 'p-yogur-granola', n: 'Yogur con granola y kiwi', emo: '🥤', min: 2, por: 2, mac: [20, 44, 5, 11], tags: ['Alta en proteína', 'Vegetariana'], ing: ing('yogur griego, granola, kiwi') },
  { id: 'p-higado-papas', n: 'Hígado con morrón y papas', emo: '🥩', min: 45, por: 4, mac: [33, 38, 4, 11], tags: ['Alta en proteína'], ing: ing('hígado, papa, morrón rojo, limón, aceite, sal') },
  { id: 'p-pollo-salteado', n: 'Pollo salteado con verduras y arroz', emo: '🥢', min: 40, por: 6, mac: [46, 58, 7, 11], tags: ['Alta en proteína', 'Alta en fibra'], ing: ing('pechuga de pollo, arroz integral, zanahoria, zucchini, morrón rojo, tomate, limón, aceite, orégano, sal') },
  { id: 'p-pollo-horno', n: 'Pollo al horno con batata y espinaca', emo: '🍗', min: 45, por: 5, mac: [52, 34, 8, 10], tags: ['Alta en proteína', 'Alta en fibra'], ing: ing('pechuga de pollo, batata, espinaca, limón, ajo, pimentón, aceite, sal') },
  { id: 'p-atun-huevo', n: 'Atún con huevo, palta y tomate', emo: '🥗', min: 10, por: 2, mac: [42, 13, 7, 21], tags: ['Alta en proteína'], ing: ing('atún, huevos, palta, tomate, limón, sal') },
];

// kg: null = todavía no cargaste el peso que usás; 0 = peso corporal
const X = (n, series, reps, kg = null) => ({ n, series, reps, kg });
export const RUTINAS_CASA = [
  { id: 'c-torso-a', n: 'Torso A · empuje', emo: '💪', dias: [0], ej: [
    X('Press de pecho con mancuernas en el piso', 4, 10), X('Press militar sentado con mancuernas', 4, 10),
    X('Remo con mancuerna a una mano', 3, 11), X('Flexiones', 3, 12, 0), X('Elevaciones laterales', 3, 13),
    X('Aperturas con mancuernas en el piso', 3, 13), X('Extensión de tríceps sobre la cabeza', 3, 11),
    X('Fondos de tríceps en silla', 2, 12, 0), X('Face pull con banda', 3, 15, 0)] },
  { id: 'c-pierna-a', n: 'Pierna A · cuádriceps', emo: '🦵', dias: [2], ej: [
    X('Sentadilla goblet', 4, 12), X('Sentadilla búlgara', 3, 10), X('Peso muerto rumano con mancuernas', 3, 11),
    X('Step-up a una silla', 3, 10), X('Zancadas hacia atrás', 3, 10), X('Sentadilla con banda y pausa', 2, 18, 0),
    X('Gemelos a una pierna', 4, 13), X('Rueda abdominal', 3, 8, 0)] },
  { id: 'c-torso-b', n: 'Torso B · tracción', emo: '🧗', dias: [4], ej: [
    X('Remo inclinado con mancuernas', 4, 10), X('Jalón con banda', 4, 13, 0), X('Remo con mancuerna a una mano', 3, 11),
    X('Press inclinado con mancuernas', 3, 11), X('Pullover con mancuerna', 3, 12), X('Curl con mancuernas', 3, 11),
    X('Curl martillo', 3, 11), X('Pájaros con mancuernas', 3, 13), X('Face pull con banda', 2, 15, 0)] },
  { id: 'c-pierna-b', n: 'Pierna B · glúteo y femoral', emo: '🍑', dias: [6], ej: [
    X('Peso muerto rumano con mancuernas', 4, 10), X('Hip thrust con mancuerna', 4, 12), X('Sentadilla búlgara inclinada', 3, 10),
    X('Peso muerto a una pierna', 3, 10), X('Curl femoral con banda', 3, 18, 0), X('Patada de glúteo con banda', 2, 15, 0),
    X('Caminata lateral con banda', 2, 15, 0), X('Rueda abdominal', 4, 8, 0), X('Pallof press con banda', 3, 12, 0)] },
  { id: 'c-cardio', n: 'Cardio en la cinta', emo: '🏃', dias: [1, 3, 5], ej: [X('Cinta (minutos)', 1, 45, 0)] },
];
