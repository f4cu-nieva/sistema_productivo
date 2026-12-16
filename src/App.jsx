import { useState, useEffect } from 'react';
import Sidebar, { BarraInferior, SubPestanas, BarraSuperior } from './components/Sidebar.jsx';
import Inicio from './pages/Inicio.jsx';
import Pomodoro from './pages/Pomodoro.jsx';
import Habitos from './pages/Habitos.jsx';
import Metas from './pages/Metas.jsx';
import Tareas from './pages/Tareas.jsx';
import Facultad from './pages/Facultad.jsx';
import Finanzas from './pages/Finanzas.jsx';
import Revision from './pages/Revision.jsx';
import Calendario from './pages/Calendario.jsx';
import Nutricion from './pages/Nutricion.jsx';
import Fisico from './pages/Fisico.jsx';
import { nutricionInicial, fisicoInicial } from './lib/salud.js';
import { esEntreno } from './lib/habitos.js';
import Importar from './components/Importar.jsx';
import { aplicar } from './lib/importar.js';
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
  nutricion: nutricionInicial(),
  fisico: fisicoInicial(),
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
    // Las tareas del tablero viejo no tienen día: quedan en "Sin fecha"
    g.tasks = g.tasks.map((t) => ({ dia: null, ...(t.status ? t : { ...t, status: t.done ? 'done' : 'todo' }) }));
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
  const [importando, setImportando] = useState(false);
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
            nutricion: { ...DATOS_INICIALES.nutricion, ...(guardado.nutricion || {}) },
            fisico: { ...DATOS_INICIALES.fisico, ...(guardado.fisico || {}) },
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
    renombrarHabito: (id, name, emo) =>
      parche((d) => ({ habits: d.habits.map((h) => (h.id === id ? { ...h, name, ...(emo ? { emo } : {}) } : h)) })),
    cambiarGrupoHabito: (id, cat) =>
      parche((d) => ({ habits: d.habits.map((h) => (h.id === id ? { ...h, cat } : h)) })),
    cambiarFrecHabito: (id, frec) =>
      parche((d) => ({ habits: d.habits.map((h) => (h.id === id ? { ...h, frec } : h)) })),
    agregarHabito: (name, frec = 7, cat, emo) => {
      if (!name.trim()) return;
      parche((d) => ({ habits: [...d.habits, { id: nuevoId('h'), name: name.trim(), frec, log: {}, ...(cat ? { cat } : {}), ...(emo ? { emo } : {}) }] }));
    },
    borrarHabito: (id) => parche((d) => ({ habits: d.habits.filter((h) => h.id !== id) })),

    // Tareas
    agregarTarea: ({ text, cat = 'personal', pri = 'normal', dia = null, hora, fin }) => {
      if (!text || !text.trim()) return;
      parche((d) => ({
        tasks: [...d.tasks, { id: nuevoId('t'), text: text.trim(), cat, pri, status: 'todo', done: false, dia, ...(hora ? { hora, fin } : {}) }],
      }));
    },
    actualizarTarea: (id, cambios) =>
      parche((d) => ({ tasks: d.tasks.map((t) => (t.id === id ? { ...t, ...cambios } : t)) })),
    traerPendientes: (desde, hasta) =>
      parche((d) => ({ tasks: d.tasks.map((t) => (t.dia === desde && t.status !== 'done' ? { ...t, dia: hasta } : t)) })),
    moverTarea: (id, status) =>
      parche((d) => ({
        tasks: d.tasks.map((t) => (t.id === id ? { ...t, status, done: status === 'done' } : t)),
      })),
    borrarTarea: (id) => parche((d) => ({ tasks: d.tasks.filter((t) => t.id !== id) })),

    // Estudio / Pomodoro
    registrarPomo: (mid, minutos) =>
      parche((d) => ({
        pomoHist: [...(d.pomoHist || []).filter((x) => x.f >= hoy), { f: hoy, min: minutos, mid: mid || null }],
        pomoLog: { ...d.pomoLog, [hoy]: (d.pomoLog[hoy] || 0) + 1 },
        studyLog: { ...d.studyLog, [hoy]: (d.studyLog[hoy] || 0) + minutos },
        subjects: (d.subjects || []).map((s) =>
          s.id === mid
            ? { ...s, horasLog: { ...(s.horasLog || {}), [hoy]: ((s.horasLog || {})[hoy] || 0) + minutos } }
            : s
        ),
      })),
    // Deshace el último pomodoro de hoy (por si se registró por error)
    quitarPomo: (minPorDefecto) =>
      parche((d) => {
        if (!(d.pomoLog[hoy] > 0)) return {};
        const hist = (d.pomoHist || []).filter((x) => x.f === hoy);
        const ult = hist[hist.length - 1] || { min: minPorDefecto, mid: null };
        const resto = [...(d.pomoHist || [])];
        if (hist.length) resto.splice(resto.lastIndexOf(ult), 1);
        return {
          pomoHist: resto,
          pomoLog: { ...d.pomoLog, [hoy]: d.pomoLog[hoy] - 1 },
          studyLog: { ...d.studyLog, [hoy]: Math.max(0, (d.studyLog[hoy] || 0) - ult.min) },
          subjects: (d.subjects || []).map((s) =>
            s.id === ult.mid ? { ...s, horasLog: { ...(s.horasLog || {}), [hoy]: Math.max(0, ((s.horasLog || {})[hoy] || 0) - ult.min) } } : s
          ),
        };
      }),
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

    // Importar desde Claude
    importar: (cambios) => parche((d) => aplicar(d, cambios)),

    // Salud
    actualizarNutricion: (cambios) => parche((d) => ({ nutricion: { ...d.nutricion, ...cambios } })),
    actualizarFisico: (cambios) => parche((d) => ({ fisico: { ...d.fisico, ...cambios } })),
    // Marca el entrenamiento del día y tilda también el hábito "Entrenar"
    marcarEntreno: (r, fecha) =>
      parche((d) => {
        // El cardio tilda el hábito "Cardio" si existe; el resto, "Entrenar"
        const hab = (/cardio|cinta|correr/i.test(r.n) && d.habits.find((h) => /cardio/i.test(h.name))) || d.habits.find(esEntreno);
        return {
          fisico: { ...d.fisico, entrenos: [...(d.fisico.entrenos || []).filter((e) => e.f !== fecha), { id: nuevoId('e'), f: fecha, rid: r.id, rutina: r.n, ej: r.ej.map((x) => ({ ...x })) }] },
          habits: hab ? d.habits.map((h) => (h.id === hab.id ? { ...h, log: { ...h.log, [fecha]: true } } : h)) : d.habits,
        };
      }),
    desmarcarEntreno: (fecha) =>
      parche((d) => {
        const e = (d.fisico.entrenos || []).find((x) => x.f === fecha);
        const hab = (e && /cardio|cinta|correr/i.test(e.rutina) && d.habits.find((h) => /cardio/i.test(h.name))) || d.habits.find(esEntreno);
        return {
          fisico: { ...d.fisico, entrenos: (d.fisico.entrenos || []).filter((e) => e.f !== fecha) },
          habits: hab ? d.habits.map((h) => (h.id === hab.id ? { ...h, log: { ...h.log, [fecha]: false } } : h)) : d.habits,
        };
      }),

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
      <Sidebar tab={tab} setTab={setTab} oscuro={oscuro} cambiarTema={act.cambiarTema} abrirImportar={() => setImportando(true)} />
      <main className="contenido">
        <BarraSuperior setTab={setTab} oscuro={oscuro} cambiarTema={act.cambiarTema} abrirImportar={() => setImportando(true)} />
        <SubPestanas tab={tab} setTab={setTab} />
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
        {tab === 'nutricion' && <Nutricion {...props} />}
        {tab === 'fisico' && <Fisico {...props} />}
        {tab === 'facu' && <Facultad {...props} />}
        {tab === 'finanzas' && <Finanzas {...props} />}
        {tab === 'revision' && <Revision {...props} />}
      </main>
      <BarraInferior tab={tab} setTab={setTab} />
      {importando && <Importar data={data} act={act} cerrar={() => setImportando(false)} />}
    </div>
  );
}
