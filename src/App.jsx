import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar.jsx';
import Inicio from './pages/Inicio.jsx';
import Pomodoro from './pages/Pomodoro.jsx';
import Habitos from './pages/Habitos.jsx';
import Metas from './pages/Metas.jsx';
import Tareas from './pages/Tareas.jsx';
import Facultad from './pages/Facultad.jsx';
import Finanzas from './pages/Finanzas.jsx';
import Revision from './pages/Revision.jsx';
import Calendario from './pages/Calendario.jsx';
import { hoyISO, nuevoId } from './lib/util.js';

// Misma clave que la versión anterior: así se conservan todos los datos de Firebase.
const STORAGE_KEY = 'facu-prodsys-v1';

const DATOS_INICIALES = {
  habits: [
    { id: 'h1', name: 'Entrenar', frec: 5, log: {} },
    { id: 'h2', name: 'Tomar 2 litros de agua', frec: 7, log: {} },
  ],
  tasks: [],
  milestones: [],
  goals: [],
  pomoLog: {},
  studyLog: {},
  studyGoal: 15,
  reviews: {},
  subjects: [],
  events: [],
  pomoFoco: 25,
  pomoDescanso: 5,
  theme: 'claro',
  finance: { metaAhorro: 0, fijos: [], movimientos: {}, ahorros: [], guardado: [] },
};

// Migraciones de versiones anteriores (las mismas que tenía la app original)
const migrar = (g) => {
  if (g.habits) {
    g.habits = g.habits.map((h) => ({
      frec: h.meta ? Math.max(1, Math.min(7, Math.round(h.meta / 4))) : 7,
      log: {},
      ...h,
    }));
  }
  if (g.tasks) {
    g.tasks = g.tasks.map((t) => (t.status ? t : { ...t, status: t.done ? 'done' : 'todo' }));
  }
  if (g.events) {
    const mapaColor = { csharp: 'violeta', facu: 'celeste', trabajo: 'ambar', personal: 'verde' };
    g.events = g.events.map((e) =>
      e.tipo
        ? e
        : { ...e, tipo: 'puntual', inicio: e.horaInicio || '09:00', fin: e.horaFin || '10:00', color: mapaColor[e.cat] || 'violeta' }
    );
  }
  if (g.subjects) {
    g.subjects = g.subjects.map((s) => ({ metaHoras: 3, horasLog: {}, clases: [], parciales: [], ...s }));
  }
  return g;
};

export default function App() {
  const [tab, setTab] = useState('inicio');
  const [data, setData] = useState(DATOS_INICIALES);
  const [cargado, setCargado] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await window.storage.get(STORAGE_KEY);
        if (res && res.value) {
          const guardado = migrar(JSON.parse(res.value));
          setData({
            ...DATOS_INICIALES,
            ...guardado,
            finance: { ...DATOS_INICIALES.finance, ...(guardado.finance || {}) },
          });
        }
      } catch {
        // Primera vez: sin datos guardados
      }
      setCargado(true);
    })();
  }, []);

  const actualizar = (nuevo) => {
    setData(nuevo);
    window.storage
      .set(STORAGE_KEY, JSON.stringify(nuevo))
      .then(() => setErrorGuardado(false))
      .catch((e) => {
        console.error('No se pudo guardar', e);
        setErrorGuardado(true);
      });
  };

  // Cambia una parte de los datos a partir del estado más reciente
  const parche = (fn) => actualizar({ ...data, ...fn(data) });

  const hoy = hoyISO();

  const act = {
    // Hábitos
    toggleHabito: (id, fecha) =>
      parche((d) => ({
        habits: d.habits.map((h) =>
          h.id === id ? { ...h, log: { ...h.log, [fecha]: !h.log?.[fecha] } } : h
        ),
      })),
    renombrarHabito: (id, name) =>
      parche((d) => ({ habits: d.habits.map((h) => (h.id === id ? { ...h, name } : h)) })),
    cambiarFrecHabito: (id, frec) =>
      parche((d) => ({ habits: d.habits.map((h) => (h.id === id ? { ...h, frec } : h)) })),
    agregarHabito: (name, frec = 7) => {
      if (!name.trim()) return;
      parche((d) => ({ habits: [...d.habits, { id: nuevoId('h'), name: name.trim(), frec, log: {} }] }));
    },
    borrarHabito: (id) => parche((d) => ({ habits: d.habits.filter((h) => h.id !== id) })),

    // Tareas
    agregarTarea: (text, cat, pri) => {
      if (!text.trim()) return;
      parche((d) => ({
        tasks: [{ id: nuevoId('t'), text: text.trim(), cat, pri, status: 'todo', done: false }, ...d.tasks],
      }));
    },
    moverTarea: (id, status) =>
      parche((d) => ({
        tasks: d.tasks.map((t) => (t.id === id ? { ...t, status, done: status === 'done' } : t)),
      })),
    borrarTarea: (id) => parche((d) => ({ tasks: d.tasks.filter((t) => t.id !== id) })),

    // Estudio / Pomodoro
    registrarPomo: (mid, minutos) =>
      parche((d) => ({
        pomoLog: { ...d.pomoLog, [hoy]: (d.pomoLog[hoy] || 0) + 1 },
        studyLog: { ...d.studyLog, [hoy]: (d.studyLog[hoy] || 0) + minutos },
        subjects: (d.subjects || []).map((s) =>
          s.id === mid
            ? { ...s, horasLog: { ...(s.horasLog || {}), [hoy]: ((s.horasLog || {})[hoy] || 0) + minutos } }
            : s
        ),
      })),
    sumarEstudio: (min) =>
      parche((d) => ({ studyLog: { ...d.studyLog, [hoy]: (d.studyLog[hoy] || 0) + min } })),
    cambiarMeta: (horas) => parche(() => ({ studyGoal: horas })),
    cambiarMetaMateria: (mid, horas) =>
      parche((d) => ({ subjects: d.subjects.map((s) => (s.id === mid ? { ...s, metaHoras: horas } : s)) })),
    cambiarPomoConfig: (foco, descanso) => parche(() => ({ pomoFoco: foco, pomoDescanso: descanso })),
    cambiarPomoAutoCompleta: (valor) => parche(() => ({ pomoAutoCompleta: valor })),

    // Facultad
    actualizarMaterias: (subjects) => parche(() => ({ subjects })),

    // Metas
    actualizarMetas: (goals) => parche(() => ({ goals })),

    // Finanzas
    actualizarFinanzas: (finance) => parche(() => ({ finance })),

    // Calendario (usa el mismo campo "events" que la agenda anterior)
    actualizarEventos: (events) => parche(() => ({ events })),

    // Revisión
    guardarRevision: (weekKey, rev) => parche((d) => ({ reviews: { ...d.reviews, [weekKey]: rev } })),

    // Tema
    cambiarTema: () => parche((d) => ({ theme: d.theme === 'oscuro' ? 'claro' : 'oscuro' })),
  };

  const oscuro = data.theme === 'oscuro';

  if (!cargado) {
    return (
      <div className={'app' + (oscuro ? ' oscuro' : '')}>
        <div className="cargando">Cargando tu sistema…</div>
      </div>
    );
  }

  const props = { data, act, irA: setTab };

  return (
    <div className={'app' + (oscuro ? ' oscuro' : '')}>
      <Sidebar tab={tab} setTab={setTab} oscuro={oscuro} cambiarTema={act.cambiarTema} />
      <main className="contenido">
        {errorGuardado && (
          <div role="alert" className="card" style={{ background: 'var(--redbg)' }}>
            No se pudieron guardar los últimos cambios. Revisá tu conexión.
          </div>
        )}
        {tab === 'inicio' && <Inicio {...props} />}
        {/* El Pomodoro queda montado siempre para que el timer siga corriendo al cambiar de sección */}
        <div hidden={tab !== 'pomodoro'}>
          <Pomodoro {...props} visible={tab === 'pomodoro'} />
        </div>
        {tab === 'habitos' && <Habitos {...props} />}
        {tab === 'metas' && <Metas {...props} />}
        {tab === 'tareas' && <Tareas {...props} />}
        {tab === 'calendario' && <Calendario {...props} />}
        {tab === 'facu' && <Facultad {...props} />}
        {tab === 'finanzas' && <Finanzas {...props} />}
        {tab === 'revision' && <Revision {...props} />}
      </main>
    </div>
  );
}
