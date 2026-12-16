// Importar desde Claude: Claude arma un bloque de texto (JSON) y acá se valida y se suma a tus datos.
// Formato:
// {
//   "rutinas": [{ "id"?, "nombre", "emoji"?, "dias"?: ["lun","mie"], "ejercicios": [{ "nombre", "series", "reps", "kg"? }] }],
//   "recetas": [{ "id"?, "nombre", "emoji"?, "minutos"?, "porciones"?, "macros"?: [prot, carb, fibra, grasas], "etiquetas"?: [], "ingredientes": ["pollo", ...] }],
//   "habitos": [{ "nombre", "veces_por_semana"?, "grupo"?: "salud"|"estudio"|"mi", "emoji"? }],
//   "tareas": [{ "texto", "fecha"?: "AAAA-MM-DD", "hora"?: "HH:MM", "categoria"?: "facu"|"csharp"|"trabajo"|"personal", "urgente"? }],
//   "eventos": [{ "titulo", "fecha"?: "AAAA-MM-DD", "dias"?: ["lun"...], "inicio": "HH:MM", "fin": "HH:MM", "color"? }],
//   "comidas": { "AAAA-MM-DD": { "Desayuno": "nombre o id de receta" | { "texto": "..." } } }
// }
import { nuevoId } from './util.js';
import { seccionDe, TAGS_RECETA } from './salud.js';
import { GRUPOS } from './habitos.js';

const DIAS = { lun: 0, lunes: 0, mar: 1, martes: 1, mie: 2, mié: 2, miercoles: 2, miércoles: 2, jue: 3, jueves: 3, vie: 4, viernes: 4, sab: 5, sáb: 5, sabado: 5, sábado: 5, dom: 6, domingo: 6 };
const COMIDAS = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'];
const CATS = ['csharp', 'facu', 'trabajo', 'personal'];
const COLORES = ['azul', 'verde', 'violeta', 'naranja', 'rosa', 'rojo'];
const MAX = 60;

const txt = (v, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : typeof v === 'number' ? String(v) : '');
const num = (v, min, max, def) => { const x = parseFloat(String(v ?? '').replace(',', '.')); return isNaN(x) ? def : Math.min(max, Math.max(min, x)); };
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const esFecha = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(new Date(v + 'T12:00:00'));
const esHora = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const lista = (v) => (Array.isArray(v) ? v.slice(0, MAX) : []);
const idSeguro = (v, pref) => { const s = txt(v, 40).replace(/[^a-zA-Z0-9_-]/g, ''); return s || nuevoId(pref); };
const dias = (v) => [...new Set(lista(v).map((d) => (typeof d === 'number' ? d : DIAS[txt(d, 12).toLowerCase()])).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort();

// Saca el JSON aunque venga dentro de ```json ... ``` o con texto alrededor
const extraerJSON = (texto) => {
  const t = (texto || '').trim();
  const bloque = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  const cuerpo = bloque ? bloque[1] : t;
  const a = cuerpo.indexOf('{'), b = cuerpo.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('No encontré el bloque de datos. Copiá todo el bloque que te pasó Claude.');
  return JSON.parse(cuerpo.slice(a, b + 1));
};

export function analizar(texto, data) {
  let crudo;
  try { crudo = extraerJSON(texto); } catch (e) {
    return { ok: false, error: e instanceof SyntaxError ? 'El texto está incompleto o mal copiado. Volvé a copiar el bloque entero.' : e.message };
  }
  if (!crudo || typeof crudo !== 'object' || Array.isArray(crudo)) return { ok: false, error: 'El bloque no tiene el formato esperado.' };

  const avisos = [];
  const res = { rutinas: [], recetas: [], habitos: [], tareas: [], eventos: [], comidas: {} };

  lista(crudo.rutinas).forEach((r, i) => {
    const n = cap(txt(r?.nombre ?? r?.n, 60));
    const ej = lista(r?.ejercicios ?? r?.ej).map((x) => ({
      n: cap(txt(x?.nombre ?? x?.n, 60)), series: Math.round(num(x?.series, 1, 20, 3)), reps: Math.round(num(x?.reps, 1, 300, 10)),
      kg: x?.kg === null || x?.kg === undefined || x?.kg === '' ? null : num(x.kg, 0, 500, 0),
    })).filter((x) => x.n);
    if (!n || !ej.length) { avisos.push(`Rutina ${i + 1}: le falta nombre o ejercicios, la salteo.`); return; }
    res.rutinas.push({ id: idSeguro(r.id, 'r'), n, emo: txt(r.emoji ?? r.emo, 8) || '💪', dias: dias(r.dias), ej });
  });

  lista(crudo.recetas).forEach((r, i) => {
    const n = cap(txt(r?.nombre ?? r?.n, 80));
    if (!n) { avisos.push(`Receta ${i + 1}: no tiene nombre, la salteo.`); return; }
    const mac = lista(r.macros ?? r.mac).slice(0, 4).map((v) => (v === null || v === undefined || v === '' ? null : num(v, 0, 500, null)));
    while (mac.length < 4) mac.push(null);
    res.recetas.push({
      id: idSeguro(r.id, 'r'), n, emo: txt(r.emoji ?? r.emo, 8) || '🍳', min: Math.round(num(r.minutos ?? r.min, 1, 600, 30)),
      por: Math.round(num(r.porciones ?? r.por, 1, 50, 2)), mac,
      tags: lista(r.etiquetas ?? r.tags).map((t) => txt(t, 30)).filter((t) => TAGS_RECETA.includes(t)),
      ing: lista(r.ingredientes ?? r.ing).map((x) => cap(txt(typeof x === 'object' ? x?.n ?? x?.nombre : x, 60))).filter(Boolean).map((x) => ({ n: x, cat: seccionDe(x) })),
    });
  });

  lista(crudo.habitos).forEach((h, i) => {
    const n = cap(txt(h?.nombre ?? h?.name, 80));
    if (!n) { avisos.push(`Hábito ${i + 1}: no tiene nombre, lo salteo.`); return; }
    if ((data.habits || []).some((x) => x.name.toLowerCase() === n.toLowerCase())) { avisos.push(`"${n}" ya existe en tus hábitos, no lo duplico.`); return; }
    const g = txt(h.grupo, 10).toLowerCase();
    res.habitos.push({ id: nuevoId('h'), name: n, frec: Math.round(num(h.veces_por_semana ?? h.frec, 1, 7, 7)), log: {},
      ...(GRUPOS.some((x) => x.id === g) ? { cat: g } : {}), ...(txt(h.emoji, 8) ? { emo: txt(h.emoji, 8) } : {}) });
  });

  lista(crudo.tareas).forEach((t, i) => {
    const text = cap(txt(t?.texto ?? t?.text, 140));
    if (!text) { avisos.push(`Tarea ${i + 1}: está vacía, la salteo.`); return; }
    const fecha = esFecha(t.fecha) ? t.fecha : null;
    if (t.fecha && !fecha) avisos.push(`"${text}": la fecha no es válida, queda en "Sin fecha".`);
    const hora = fecha && esHora(t.hora) ? t.hora : null;
    const cat = CATS.includes(t.categoria) ? t.categoria : 'personal';
    let fin;
    if (hora) { const [a, b] = hora.split(':').map(Number); fin = esHora(t.fin) ? t.fin : `${String(Math.min(23, a + 1)).padStart(2, '0')}:${String(b).padStart(2, '0')}`; }
    res.tareas.push({ id: nuevoId('t'), text, cat, pri: t.urgente ? 'alta' : 'normal', status: 'todo', done: false, dia: fecha, ...(hora ? { hora, fin } : {}) });
  });

  lista(crudo.eventos).forEach((e, i) => {
    const titulo = cap(txt(e?.titulo, 80));
    const fijo = lista(e?.dias).length > 0;
    if (!titulo || !esHora(e?.inicio) || !esHora(e?.fin) || (!fijo && !esFecha(e?.fecha))) { avisos.push(`Evento ${i + 1}: le falta título, fecha o horario válido, lo salteo.`); return; }
    res.eventos.push({ id: nuevoId('ev'), titulo, tipo: fijo ? 'fijo' : 'puntual', ...(fijo ? { dias: dias(e.dias) } : { fecha: e.fecha }),
      inicio: e.inicio, fin: e.fin, color: COLORES.includes(e.color) ? e.color : 'violeta' });
  });

  const recetasTodas = [...(data.nutricion?.recetas || []), ...res.recetas];
  Object.entries(crudo.comidas && typeof crudo.comidas === 'object' ? crudo.comidas : {}).slice(0, 31).forEach(([fecha, dia]) => {
    if (!esFecha(fecha) || !dia || typeof dia !== 'object') { avisos.push(`Comidas: "${fecha}" no es una fecha válida.`); return; }
    COMIDAS.forEach((c) => {
      const v = dia[c] ?? dia[c.toLowerCase()];
      if (v == null) return;
      if (typeof v === 'object' && txt(v.texto ?? v.t)) { (res.comidas[fecha] ||= {})[c] = { t: txt(v.texto ?? v.t, 80) }; return; }
      const clave = txt(v, 80).toLowerCase();
      const r = recetasTodas.find((x) => x.id.toLowerCase() === clave || x.n.toLowerCase() === clave);
      (res.comidas[fecha] ||= {})[c] = r ? { r: r.id } : { t: cap(txt(v, 80)) };
    });
  });

  const nRut = (data.fisico?.rutinas || []);
  const nRec = (data.nutricion?.recetas || []);
  const resumen = [
    ...res.rutinas.map((r) => `${nRut.some((x) => x.id === r.id) ? '✏️ Actualiza' : '➕ Agrega'} la rutina "${r.n}" (${r.ej.length} ejercicios)`),
    ...res.recetas.map((r) => `${nRec.some((x) => x.id === r.id || x.n.toLowerCase() === r.n.toLowerCase()) ? '✏️ Actualiza' : '➕ Agrega'} la receta "${r.n}"`),
    ...res.habitos.map((h) => `➕ Agrega el hábito "${h.name}" (${h.frec} por semana)`),
    ...res.tareas.map((t) => `➕ Agrega la tarea "${t.text}"${t.dia ? ` para el ${t.dia}` : ' sin fecha'}`),
    ...res.eventos.map((e) => `➕ Agrega el evento "${e.titulo}" (${e.inicio}–${e.fin})`),
    ...Object.entries(res.comidas).map(([f, d]) => `🍽️ Planifica ${Object.keys(d).length} comida(s) del ${f}`),
  ];
  if (!resumen.length) return { ok: false, error: 'El bloque no trae nada para agregar.', avisos };
  return { ok: true, cambios: res, resumen, avisos };
}

// Devuelve el parche para guardar: suma lo nuevo y reemplaza lo que tiene el mismo id o nombre
export function aplicar(d, c) {
  const reemplazar = (viejos, nuevos, igual) => [...viejos.filter((v) => !nuevos.some((n) => igual(v, n))), ...nuevos];
  const plan = { ...(d.nutricion?.plan || {}) };
  Object.entries(c.comidas).forEach(([f, dia]) => { plan[f] = { ...(plan[f] || {}), ...dia }; });
  return {
    habits: [...d.habits, ...c.habitos],
    tasks: [...(d.tasks || []), ...c.tareas],
    events: [...(d.events || []), ...c.eventos],
    fisico: { ...d.fisico, rutinas: reemplazar(d.fisico?.rutinas || [], c.rutinas, (a, b) => a.id === b.id) },
    nutricion: { ...d.nutricion, plan, recetas: reemplazar(d.nutricion?.recetas || [], c.recetas, (a, b) => a.id === b.id || a.n.toLowerCase() === b.n.toLowerCase()) },
  };
}
