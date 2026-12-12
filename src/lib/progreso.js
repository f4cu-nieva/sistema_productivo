import { aISO, hoyISO, lunesDe, diasSemana, claveMes } from './util.js';

// XP que da cada acción. Se calcula a partir de los datos que ya existen,
// así que no hay que guardar nada extra en Firebase.
export const XP = { habito: 10, tarea: 15, pomodoro: 25, etapa: 50 };
export const XP_POR_NIVEL = 400;

const contarMarcas = (habits) =>
  habits.reduce((acc, h) => acc + Object.values(h.log || {}).filter(Boolean).length, 0);

export const calcularXP = (data) => {
  const marcas = contarMarcas(data.habits || []);
  const tareas = (data.tasks || []).filter((t) => t.status === 'done').length;
  const pomos = Object.values(data.pomoLog || {}).reduce((a, n) => a + n, 0);
  const etapas = (data.goals || []).reduce(
    (a, g) => a + (g.etapas || []).filter((e) => e.ok).length,
    0
  );
  const total =
    marcas * XP.habito + tareas * XP.tarea + pomos * XP.pomodoro + etapas * XP.etapa;
  const nivel = Math.floor(total / XP_POR_NIVEL) + 1;
  const enNivel = total % XP_POR_NIVEL;
  return { total, nivel, enNivel, falta: XP_POR_NIVEL - enNivel, marcas, tareas, pomos, etapas };
};

// Racha general: días seguidos con al menos un hábito cumplido.
// Si hoy todavía no marcaste nada, la racha cuenta hasta ayer.
export const rachaGeneral = (habits) => {
  const algun = (iso) => habits.some((h) => h.log && h.log[iso]);
  const d = new Date();
  if (!algun(aISO(d))) d.setDate(d.getDate() - 1);
  let r = 0;
  while (algun(aISO(d)) && r < 3650) {
    r++;
    d.setDate(d.getDate() - 1);
  }
  return r;
};

export const rachaDe = (h) => {
  const d = new Date();
  if (!h.log?.[hoyISO()]) d.setDate(d.getDate() - 1);
  let r = 0;
  while (h.log?.[aISO(d)] && r < 3650) {
    r++;
    d.setDate(d.getDate() - 1);
  }
  return r;
};

export const proximoHito = (racha) => {
  const hitos = [7, 14, 21, 30, 60, 100, 365];
  const hito = hitos.find((x) => x > racha) || racha + 30;
  const idx = hitos.indexOf(hito);
  const base = idx > 0 ? hitos[idx - 1] : 0;
  return { hito, base, falta: hito - racha };
};

export const totalGuardado = (finance) =>
  (finance?.guardado || []).reduce((a, m) => a + m.monto, 0);

export const pctMeta = (g, finance) => {
  if (g.tipo === 'dinero') {
    if (!g.objetivo) return 0;
    return Math.min(100, Math.round((totalGuardado(finance) / g.objetivo) * 100));
  }
  const et = g.etapas || [];
  return et.length ? Math.round((et.filter((e) => e.ok).length / et.length) * 100) : 0;
};

export const calcularLogros = (data, xp, racha) => {
  const pomosSemana = diasSemana(lunesDe(new Date())).reduce(
    (a, d) => a + ((data.pomoLog || {})[d] || 0),
    0
  );
  const metasCumplidas = (data.goals || []).filter((g) => pctMeta(g, data.finance) >= 100).length;
  const hoy = new Date();
  const movsMes = (data.finance?.movimientos || {})[claveMes(hoy.getFullYear(), hoy.getMonth())] || [];
  return [
    { id: 'pomo1', t: 'Primer pomodoro', d: 'Completaste tu primer pomodoro', ok: xp.pomos >= 1 },
    { id: 'concentrado', t: 'Concentrado', d: `10 pomodoros en una semana · ${Math.min(pomosSemana, 10)}/10`, ok: pomosSemana >= 10 },
    { id: 'racha7', t: 'Una semana firme', d: `Racha de 7 días · ${Math.min(racha, 7)}/7`, ok: racha >= 7 },
    { id: 'racha30', t: 'Imparable', d: `Racha de 30 días · ${Math.min(racha, 30)}/30`, ok: racha >= 30 },
    { id: 'marcas100', t: 'Constante', d: `100 hábitos cumplidos · ${Math.min(xp.marcas, 100)}/100`, ok: xp.marcas >= 100 },
    { id: 'tareas25', t: 'Organizado', d: `25 tareas terminadas · ${Math.min(xp.tareas, 25)}/25`, ok: xp.tareas >= 25 },
    { id: 'meta1', t: 'Primera meta', d: 'Cumpliste una meta completa', ok: metasCumplidas >= 1 },
    { id: 'finanzas', t: 'Cuentas claras', d: 'Cargaste movimientos este mes', ok: movsMes.length > 0 },
  ];
};
