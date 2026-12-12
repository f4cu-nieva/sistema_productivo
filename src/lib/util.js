// ---------- Fechas ----------
export const aISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;

export const hoyISO = () => aISO(new Date());

export const deISO = (iso) => new Date(iso + 'T12:00:00');

export const lunesDe = (fecha) => {
  const d = new Date(fecha);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
};

export const sumarDias = (fecha, n) => {
  const d = new Date(fecha);
  d.setDate(d.getDate() + n);
  return d;
};

export const diasSemana = (lunes) =>
  Array.from({ length: 7 }, (_, i) => aISO(sumarDias(lunes, i)));

export const diasHasta = (iso) => {
  const hoy = deISO(hoyISO());
  return Math.round((deISO(iso) - hoy) / 86400000);
};

export const claveMes = (anio, mes) =>
  `${anio}-${String(mes + 1).padStart(2, '0')}`;

export const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
export const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const DIAS_DOM = ['DO', 'LU', 'MA', 'MI', 'JU', 'VI', 'SA'];

export const fmtFecha = (iso) => {
  if (!iso) return '';
  const d = deISO(iso);
  return `${d.getDate()} ${MESES_CORTOS[d.getMonth()]}`;
};

// ---------- Formatos ----------
export const fmtPlata = (n) =>
  (n < 0 ? '−$ ' : '$ ') + Math.abs(Math.round(n)).toLocaleString('es-AR');

export const fmtMin = (min) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
};

export const aNumero = (v) => {
  const n = parseFloat(String(v).replace(/\./g, '').replace(',', '.'));
  return isNaN(n) ? 0 : n;
};

// ---------- Catálogos ----------
export const CATEGORIAS = [
  { id: 'csharp', label: 'C# / .NET' },
  { id: 'facu', label: 'Facultad' },
  { id: 'trabajo', label: 'Trabajo' },
  { id: 'personal', label: 'Personal' },
];

export const ESTADOS_TAREA = [
  { id: 'todo', label: 'Por hacer' },
  { id: 'doing', label: 'En proceso' },
  { id: 'done', label: 'Terminado' },
];

export const ESTADOS_CLASE = [
  { id: 'sin', label: 'Sin estudiar' },
  { id: 'est', label: 'Estudiando' },
  { id: 'apr', label: 'Aprendido' },
];

export const CAT_GASTO = [
  { id: 'vivienda', label: 'Vivienda', hex: '#2694C9' },
  { id: 'comida', label: 'Comida', hex: '#0E9F6E' },
  { id: 'transporte', label: 'Transporte', hex: '#D98E1B' },
  { id: 'estudio', label: 'Estudio', hex: '#2563EB' },
  { id: 'salud', label: 'Salud', hex: '#D95C77' },
  { id: 'ocio', label: 'Ocio', hex: '#78804B' },
  { id: 'otros', label: 'Otros', hex: '#6B6C80' },
];

export const nuevoId = (prefijo) =>
  prefijo + Date.now() + Math.random().toString(36).slice(2, 5);
