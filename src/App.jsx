import { useState, useEffect, useRef } from 'react';

// ---------- Utilidades ----------
const aISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;

const hoyISO = () => aISO(new Date());

const ultimosDias = (n) => {
  const dias = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dias.push(aISO(d));
  }
  return dias;
};

const lunesDe = (fecha) => {
  const d = new Date(fecha);
  d.setHours(12, 0, 0, 0);
  const offset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - offset);
  return d;
};

const diasSemanaActual = () => {
  const lunes = lunesDe(new Date());
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(lunes);
    d.setDate(lunes.getDate() + i);
    return aISO(d);
  });
};

const DIAS_DOM = ['DO', 'LU', 'MA', 'MI', 'JU', 'VI', 'SA'];
const DIAS_LUN = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const SEMANA_COLORES = [
  { fondo: '#EAF5DC', fuerte: '#7CB342', texto: '#33691E' },
  { fondo: '#FDEFD3', fuerte: '#F5A623', texto: '#8A5A00' },
  { fondo: '#DFF2FB', fuerte: '#29ABE2', texto: '#0B5E86' },
  { fondo: '#EEEBDD', fuerte: '#B0A68B', texto: '#5F5843' },
  { fondo: '#E4E6D6', fuerte: '#78804B', texto: '#3E4426' },
];

const DATOS_INICIALES = {
  habits: [
    { id: 'h1', name: 'Entrenar', frec: 5, log: {} },
    { id: 'h2', name: 'Tomar 2 litros de agua', frec: 7, log: {} },
    { id: 'h3', name: 'No consumir azúcar', frec: 7, log: {} },
    { id: 'h4', name: 'Dormir 6hs a 8hs', frec: 7, log: {} },
    { id: 'h5', name: 'Limpiar casa', frec: 2, log: {} },
  ],
  tasks: [],
  milestones: [
    {
      id: 'm1',
      title: 'App de consola en C#',
      desc: 'OOP aplicado: clases, herencia, colecciones',
      done: false,
    },
    {
      id: 'm2',
      title: 'Persistencia con SQL Server',
      desc: 'Conectar la app a una base real (ADO.NET)',
      done: false,
    },
    {
      id: 'm3',
      title: 'Migrar a EF Core',
      desc: 'Reemplazar ADO.NET por Entity Framework',
      done: false,
    },
    {
      id: 'm4',
      title: 'Interfaz web con Razor Pages',
      desc: 'El mismo proyecto, ahora con front web',
      done: false,
    },
    {
      id: 'm5',
      title: 'Pulir GitHub y README',
      desc: 'Que el repo cuente la historia del proyecto',
      done: false,
    },
    {
      id: 'm6',
      title: 'CV listo y primeras postulaciones',
      desc: 'Aplicar a posiciones trainee .NET',
      done: false,
    },
  ],
  pomoLog: {},
  studyLog: {},
  studyGoal: 15,
  reviews: {},
  subjects: [],
  events: [
    {
      id: 'e1',
      titulo: 'Ventana de estudio',
      tipo: 'fijo',
      dias: [0, 1, 2, 3, 4],
      inicio: '17:00',
      fin: '21:00',
      color: 'violeta',
    },
  ],
  pomoFoco: 25,
  pomoDescanso: 5,
  theme: 'claro',
  finance: { metaAhorro: 0, fijos: [], movimientos: {}, ahorros: [] },
};

const CATEGORIAS = [
  { id: 'csharp', label: 'C# / .NET' },
  { id: 'facu', label: 'Facultad' },
  { id: 'trabajo', label: 'Trabajo' },
  { id: 'personal', label: 'Personal' },
];

const ESTADOS = [
  { id: 'todo', label: 'Por hacer' },
  { id: 'doing', label: 'En proceso' },
  { id: 'done', label: 'Terminado' },
];

const ESTADOS_CLASE = [
  { id: 'sin', label: 'Sin estudiar' },
  { id: 'est', label: 'Estudiando' },
  { id: 'apr', label: 'Aprendido' },
];

const COLORES_EVENTO = [
  { id: 'violeta', hex: '#2563EB' },
  { id: 'celeste', hex: '#2694C9' },
  { id: 'verde', hex: '#0E9F6E' },
  { id: 'ambar', hex: '#D98E1B' },
  { id: 'rosa', hex: '#D95C77' },
  { id: 'oliva', hex: '#78804B' },
];
const hexEvento = (id) =>
  (COLORES_EVENTO.find((c) => c.id === id) || COLORES_EVENTO[0]).hex;

const CAT_GASTO = [
  { id: 'vivienda', label: 'Vivienda', hex: '#2694C9' },
  { id: 'comida', label: 'Comida', hex: '#0E9F6E' },
  { id: 'transporte', label: 'Transporte', hex: '#D98E1B' },
  { id: 'estudio', label: 'Estudio', hex: '#2563EB' },
  { id: 'salud', label: 'Salud', hex: '#D95C77' },
  { id: 'ocio', label: 'Ocio', hex: '#78804B' },
  { id: 'otros', label: 'Otros', hex: '#6B6C80' },
];
const fmtPlata = (n) => '$ ' + Math.round(n).toLocaleString('es-AR');

const STORAGE_KEY = 'facu-prodsys-v1';

// ---------- Componente principal ----------
export default function SistemaProductividad() {
  const [tab, setTab] = useState('hoy');
  const [data, setData] = useState(DATOS_INICIALES);
  const [cargado, setCargado] = useState(false);
  const [ahora, setAhora] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setAhora(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await window.storage.get(STORAGE_KEY);
        if (res && res.value) {
          const guardado = JSON.parse(res.value);
          // Migraciones de versiones anteriores
          if (guardado.habits) {
            guardado.habits = guardado.habits.map((h) => ({
              frec: h.meta
                ? Math.max(1, Math.min(7, Math.round(h.meta / 4)))
                : 7,
              ...h,
            }));
          }
          if (guardado.tasks) {
            guardado.tasks = guardado.tasks.map((t) =>
              t.status ? t : { ...t, status: t.done ? 'done' : 'todo' }
            );
          }
          if (guardado.subjects) {
            guardado.subjects = guardado.subjects.map((s) => ({
              metaHoras: 3,
              horasLog: {},
              ...s,
            }));
          }
          if (guardado.events) {
            const mapaColor = {
              csharp: 'violeta',
              facu: 'celeste',
              trabajo: 'ambar',
              personal: 'verde',
            };
            guardado.events = guardado.events.map((e) =>
              e.tipo
                ? e
                : {
                    ...e,
                    tipo: 'puntual',
                    inicio: e.horaInicio || '09:00',
                    fin: e.horaFin || '10:00',
                    color: mapaColor[e.cat] || 'violeta',
                  }
            );
          }
          setData({ ...DATOS_INICIALES, ...guardado });
        }
      } catch (e) {
        // Primera vez: sin datos guardados
      }
      setCargado(true);
    })();
  }, []);

  const actualizar = (nuevo) => {
    setData(nuevo);
    (async () => {
      try {
        await window.storage.set(STORAGE_KEY, JSON.stringify(nuevo));
      } catch (e) {
        console.error('No se pudo guardar', e);
      }
    })();
  };

  const hoy = hoyISO();

  // ---------- Hábitos ----------
  const toggleHabito = (id, fecha) => {
    const habits = data.habits.map((h) =>
      h.id === id ? { ...h, log: { ...h.log, [fecha]: !h.log[fecha] } } : h
    );
    actualizar({ ...data, habits });
  };

  const renombrarHabito = (id, name) => {
    const habits = data.habits.map((h) => (h.id === id ? { ...h, name } : h));
    actualizar({ ...data, habits });
  };

  const cambiarFrecHabito = (id, frec) => {
    const habits = data.habits.map((h) => (h.id === id ? { ...h, frec } : h));
    actualizar({ ...data, habits });
  };

  const agregarHabito = (name) => {
    if (!name.trim() || data.habits.length >= 10) return;
    const h = { id: 'h' + Date.now(), name: name.trim(), frec: 7, log: {} };
    actualizar({ ...data, habits: [...data.habits, h] });
  };

  const borrarHabito = (id) => {
    actualizar({ ...data, habits: data.habits.filter((h) => h.id !== id) });
  };

  const rachaDe = (h) => {
    let racha = 0;
    const d = new Date();
    if (!h.log[hoyISO()]) d.setDate(d.getDate() - 1);
    while (true) {
      const k = aISO(d);
      if (h.log[k]) {
        racha++;
        d.setDate(d.getDate() - 1);
      } else break;
    }
    return racha;
  };

  // ---------- Tareas (kanban) ----------
  const agregarTarea = (text, cat, pri) => {
    if (!text.trim()) return;
    const t = {
      id: 't' + Date.now(),
      text: text.trim(),
      cat,
      pri,
      status: 'todo',
      done: false,
    };
    actualizar({ ...data, tasks: [t, ...data.tasks] });
  };

  const moverTarea = (id, status) => {
    actualizar({
      ...data,
      tasks: data.tasks.map((t) =>
        t.id === id ? { ...t, status, done: status === 'done' } : t
      ),
    });
  };

  const borrarTarea = (id) => {
    actualizar({ ...data, tasks: data.tasks.filter((t) => t.id !== id) });
  };

  // ---------- Estudio ----------
  const sumarEstudio = (min) => {
    const studyLog = {
      ...data.studyLog,
      [hoy]: (data.studyLog[hoy] || 0) + min,
    };
    actualizar({ ...data, studyLog });
  };

  const sumarEstudioMateria = (mid, min) => {
    const studyLog = {
      ...data.studyLog,
      [hoy]: (data.studyLog[hoy] || 0) + min,
    };
    const subjects = (data.subjects || []).map((s) =>
      s.id === mid
        ? {
            ...s,
            horasLog: {
              ...(s.horasLog || {}),
              [hoy]: ((s.horasLog || {})[hoy] || 0) + min,
            },
          }
        : s
    );
    actualizar({ ...data, studyLog, subjects });
  };

  const registrarPomo = (mid, min) => {
    const minutos = min || data.pomoFoco || 25;
    const pomoLog = { ...data.pomoLog, [hoy]: (data.pomoLog[hoy] || 0) + 1 };
    const studyLog = {
      ...data.studyLog,
      [hoy]: (data.studyLog[hoy] || 0) + minutos,
    };
    let subjects = data.subjects || [];
    if (mid) {
      subjects = subjects.map((s) =>
        s.id === mid
          ? {
              ...s,
              horasLog: {
                ...(s.horasLog || {}),
                [hoy]: ((s.horasLog || {})[hoy] || 0) + minutos,
              },
            }
          : s
      );
    }
    actualizar({ ...data, pomoLog, studyLog, subjects });
  };

  const cambiarPomoConfig = (foco, descanso) => {
    actualizar({ ...data, pomoFoco: foco, pomoDescanso: descanso });
  };

  // ---------- Agenda ----------
  const agregarEvento = (ev) => {
    actualizar({
      ...data,
      events: [...(data.events || []), { id: 'e' + Date.now(), ...ev }],
    });
  };

  const editarEvento = (id, cambios) => {
    actualizar({
      ...data,
      events: (data.events || []).map((e) =>
        e.id === id ? { ...e, ...cambios } : e
      ),
    });
  };

  const borrarEvento = (id) => {
    actualizar({
      ...data,
      events: (data.events || []).filter((e) => e.id !== id),
    });
  };

  const cambiarMeta = (horas) => {
    actualizar({ ...data, studyGoal: horas });
  };

  const cambiarMetaMateria = (mid, horas) => {
    const subjects = (data.subjects || []).map((s) =>
      s.id === mid ? { ...s, metaHoras: horas } : s
    );
    actualizar({ ...data, subjects });
  };

  // ---------- Revisión ----------
  const guardarRevision = (weekKey, rev) => {
    actualizar({ ...data, reviews: { ...data.reviews, [weekKey]: rev } });
  };

  // ---------- Tema ----------
  const cambiarTema = () => {
    actualizar({
      ...data,
      theme: data.theme === 'oscuro' ? 'claro' : 'oscuro',
    });
  };

  // ---------- Facultad ----------
  const actualizarMaterias = (subjects) => {
    actualizar({ ...data, subjects });
  };

  // ---------- Finanzas ----------
  const actualizarFinanzas = (finance) => {
    actualizar({ ...data, finance });
  };

  if (!cargado) {
    return (
      <div className="ps-root">
        <Estilos />
        <div className="ps-cargando">Cargando tu sistema…</div>
      </div>
    );
  }

  const habitosHoy = data.habits.filter((h) => h.log[hoy]).length;
  const tareasPend = data.tasks.filter((t) => t.status !== 'done').length;

  const TITULOS = {
    hoy: 'Hoy',
    habitos: 'Hábitos y metas',
    tareas: 'Tablero de tareas',
    facu: 'Facultad',
    agenda: 'Agenda',
    revision: 'Revisión semanal',
    finanzas: 'Finanzas',
  };

  return (
    <div className={'ps-root' + (data.theme === 'oscuro' ? ' oscuro' : '')}>
      <Estilos />

      <header className="ps-header">
        <div>
          <div className="ps-eyebrow">Sistema de productividad</div>
          <h1 className="ps-titulo">{TITULOS[tab]}</h1>
        </div>
        <div className="ps-header-der">
          <span className="ps-fecha">
            {ahora.toLocaleDateString('es-AR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </span>
          <button
            className="ps-tema"
            onClick={cambiarTema}
            aria-label={
              data.theme === 'oscuro'
                ? 'Cambiar a modo claro'
                : 'Cambiar a modo oscuro'
            }
            title={data.theme === 'oscuro' ? 'Modo claro' : 'Modo oscuro'}
          >
            {data.theme === 'oscuro' ? '☀️' : '🌙'}
          </button>
        </div>
      </header>

      <nav className="ps-tabs">
        {[
          ['hoy', 'Hoy'],
          ['habitos', 'Hábitos'],
          ['tareas', 'Tareas'],
          ['facu', 'Facultad'],
          ['agenda', 'Agenda'],
          ['revision', 'Revisión'],
          ['finanzas', 'Plata'],
        ].map(([id, label]) => (
          <button
            key={id}
            className={'ps-tab' + (tab === id ? ' activa' : '')}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === 'hoy' && (
        <VistaHoy
          data={data}
          hoy={hoy}
          habitosHoy={habitosHoy}
          tareasPend={tareasPend}
          toggleHabito={toggleHabito}
          moverTarea={moverTarea}
          registrarPomo={registrarPomo}
          sumarEstudio={sumarEstudio}
          sumarEstudioMateria={sumarEstudioMateria}
          cambiarMeta={cambiarMeta}
          cambiarMetaMateria={cambiarMetaMateria}
          cambiarPomoConfig={cambiarPomoConfig}
        />
      )}
      {tab === 'habitos' && (
        <VistaHabitos
          data={data}
          toggleHabito={toggleHabito}
          renombrarHabito={renombrarHabito}
          cambiarFrecHabito={cambiarFrecHabito}
          agregarHabito={agregarHabito}
          borrarHabito={borrarHabito}
          rachaDe={rachaDe}
        />
      )}
      {tab === 'tareas' && (
        <VistaKanban
          data={data}
          agregarTarea={agregarTarea}
          moverTarea={moverTarea}
          borrarTarea={borrarTarea}
        />
      )}
      {tab === 'facu' && (
        <VistaFacu
          subjects={data.subjects || []}
          onChange={actualizarMaterias}
        />
      )}
      {tab === 'agenda' && (
        <VistaAgenda
          events={data.events || []}
          subjects={data.subjects || []}
          agregarEvento={agregarEvento}
          editarEvento={editarEvento}
          borrarEvento={borrarEvento}
        />
      )}
      {tab === 'revision' && (
        <VistaRevision data={data} guardarRevision={guardarRevision} />
      )}
      {tab === 'finanzas' && (
        <VistaFinanzas
          finance={data.finance || DATOS_INICIALES.finance}
          onChange={actualizarFinanzas}
        />
      )}
    </div>
  );
}

// ---------- Vista: Hoy ----------
function VistaHoy({
  data,
  hoy,
  habitosHoy,
  tareasPend,
  toggleHabito,
  moverTarea,
  registrarPomo,
  sumarEstudio,
  sumarEstudioMateria,
  cambiarMeta,
  cambiarMetaMateria,
  cambiarPomoConfig,
}) {
  // En curso primero, después por hacer
  const tareasHoy = [
    ...data.tasks.filter((t) => t.status === 'doing'),
    ...data.tasks.filter((t) => t.status === 'todo'),
  ].slice(0, 4);
  const pomosHoy = data.pomoLog[hoy] || 0;

  const eventosHoy = (data.events || [])
    .filter((e) => e.fecha === hoy)
    .sort((a, b) => ((a.horaInicio || '') < (b.horaInicio || '') ? -1 : 1));
  const parcialesHoy = (data.subjects || []).flatMap((s) =>
    (s.parciales || [])
      .filter((p) => p.fecha === hoy && !p.rendido)
      .map((p) => ({ ...p, materia: s.name }))
  );

  return (
    <div className="ps-grid">
      {(eventosHoy.length > 0 || parcialesHoy.length > 0) && (
        <section className="ps-card">
          <div className="ps-card-titulo">Agenda de hoy</div>
          <ul className="ps-lista">
            {parcialesHoy.map((p) => (
              <li key={p.id} className="ps-item">
                <span className="ps-cuenta urgente">PARCIAL</span>
                <span className="ps-item-texto">
                  <b>{p.titulo}</b> · {p.materia}
                </span>
              </li>
            ))}
            {eventosHoy.map((e) => (
              <li key={e.id} className="ps-item">
                <span className="ps-evento-hora">
                  {e.horaInicio || '—'}
                  {e.horaFin ? `–${e.horaFin}` : ''}
                </span>
                <span className="ps-item-texto">{e.titulo}</span>
                <span className={`ps-badge ${e.cat || 'personal'}`}>
                  {
                    CATEGORIAS.find((c) => c.id === (e.cat || 'personal'))
                      ?.label
                  }
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <HorasSemana
        data={data}
        sumarEstudio={sumarEstudio}
        cambiarMeta={cambiarMeta}
      />

      <HorasPorMateria
        subjects={data.subjects || []}
        sumarEstudioMateria={sumarEstudioMateria}
        cambiarMetaMateria={cambiarMetaMateria}
      />

      <Pomodoro
        pomosHoy={pomosHoy}
        registrarPomo={registrarPomo}
        subjects={data.subjects || []}
        foco={data.pomoFoco || 25}
        descanso={data.pomoDescanso || 5}
        cambiarPomoConfig={cambiarPomoConfig}
      />

      <section className="ps-card">
        <div className="ps-card-titulo">Resumen del día</div>
        <div className="ps-stats">
          <div className="ps-stat">
            <span className="ps-stat-num">
              {habitosHoy}/{data.habits.length}
            </span>
            <span className="ps-stat-label">hábitos</span>
          </div>
          <div className="ps-stat">
            <span className="ps-stat-num">{tareasPend}</span>
            <span className="ps-stat-label">tareas pendientes</span>
          </div>
        </div>
      </section>

      <section className="ps-card">
        <div className="ps-card-titulo">Marcá tus hábitos de hoy</div>
        <div className="ps-chips">
          {data.habits.map((h) => (
            <button
              key={h.id}
              className={'ps-chip' + (h.log[hoy] ? ' ok' : '')}
              onClick={() => toggleHabito(h.id, hoy)}
            >
              {h.log[hoy] ? '✓ ' : ''}
              {h.name}
            </button>
          ))}
        </div>
      </section>

      <section className="ps-card">
        <div className="ps-card-titulo">Próximas tareas</div>
        {tareasHoy.length === 0 ? (
          <div className="ps-vacio">
            Nada pendiente. Cargá tareas en la pestaña Tareas.
          </div>
        ) : (
          <ul className="ps-lista">
            {tareasHoy.map((t) => (
              <li key={t.id} className="ps-item">
                <button
                  className="ps-check"
                  onClick={() => moverTarea(t.id, 'done')}
                  aria-label="Completar tarea"
                />
                <span className="ps-item-texto">
                  {t.status === 'doing' && (
                    <span className="ps-encurso">● </span>
                  )}
                  {t.text}
                </span>
                <span className={`ps-badge ${t.cat}`}>
                  {CATEGORIAS.find((c) => c.id === t.cat)?.label}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// ---------- Horas de estudio semanales ----------
function HorasSemana({ data, sumarEstudio, cambiarMeta }) {
  const dias = diasSemanaActual();
  const hoy = hoyISO();
  const minutos = dias.map((d) => data.studyLog[d] || 0);
  const totalMin = minutos.reduce((a, b) => a + b, 0);
  const horas = totalMin / 60;
  const metaMin = data.studyGoal * 60;
  const pct = Math.min(100, (totalMin / metaMin) * 100);
  const maxDia = Math.max(...minutos, 90);

  const fmt = (min) => {
    const h = Math.floor(min / 60);
    const m = min % 60;
    if (h === 0) return `${m}m`;
    return m === 0 ? `${h}h` : `${h}h ${m}m`;
  };

  return (
    <section className="ps-card">
      <div className="ps-card-titulo">
        Horas de estudio esta semana · meta{' '}
        <input
          className="ps-meta-input"
          type="number"
          min="1"
          max="60"
          value={data.studyGoal}
          onChange={(e) => {
            const v = parseInt(e.target.value, 10);
            if (v >= 1 && v <= 60) cambiarMeta(v);
          }}
        />{' '}
        hs
      </div>

      <div className="ps-horas-fila">
        <div className="ps-horas-num">
          {horas.toFixed(1).replace('.', ',')}
          <span> / {data.studyGoal} hs</span>
        </div>
        <div className="ps-horas-barra">
          <div className="ps-ventana-barra">
            <div
              className={'ps-ventana-fill' + (pct >= 100 ? ' verde' : '')}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="ps-mini-dias">
        {dias.map((d, i) => (
          <div key={d} className="ps-mini-dia">
            <div className="ps-mini-barra-cont">
              <div
                className={'ps-mini-barra' + (d === hoy ? ' hoy' : '')}
                style={{
                  height: `${Math.max(4, (minutos[i] / maxDia) * 44)}px`,
                }}
                title={fmt(minutos[i])}
              />
            </div>
            <span className={'ps-mini-label' + (d === hoy ? ' hoy' : '')}>
              {DIAS_LUN[i]}
            </span>
            <span className="ps-mini-valor">
              {minutos[i] > 0 ? fmt(minutos[i]) : '–'}
            </span>
          </div>
        ))}
      </div>

      <div className="ps-horas-acciones">
        <span className="ps-nota sin-margen">
          Los pomodoros suman solos. ¿Estudiaste sin timer?
        </span>
        <button className="ps-btn chico" onClick={() => sumarEstudio(30)}>
          +30 min
        </button>
        <button className="ps-btn chico" onClick={() => sumarEstudio(60)}>
          +1 h
        </button>
      </div>
    </section>
  );
}

// ---------- Horas de estudio por materia ----------
function HorasPorMateria({
  subjects,
  sumarEstudioMateria,
  cambiarMetaMateria,
}) {
  const dias = diasSemanaActual();

  if (subjects.length === 0) {
    return (
      <section className="ps-card">
        <div className="ps-card-titulo">Horas por materia (semana)</div>
        <div className="ps-vacio">
          Cargá tus materias en la pestaña Facu y acá vas a poder definir
          cuántas horas semanales le dedicás a cada una.
        </div>
      </section>
    );
  }

  const fmt = (min) => {
    const h = Math.floor(min / 60);
    const m = min % 60;
    if (h === 0) return `${m}m`;
    return m === 0 ? `${h}h` : `${h}h ${m}m`;
  };

  return (
    <section className="ps-card">
      <div className="ps-card-titulo">
        Horas por materia (semana) · definí la meta de cada una
      </div>
      <div className="ps-materias-horas">
        {subjects.map((s) => {
          const minutos = dias.reduce(
            (acc, d) => acc + ((s.horasLog || {})[d] || 0),
            0
          );
          const meta = s.metaHoras || 3;
          const pct = Math.min(100, (minutos / (meta * 60)) * 100);
          return (
            <div key={s.id} className="ps-materia-hora">
              <div className="ps-materia-hora-cabecera">
                <span className="ps-materia-hora-nombre">{s.name}</span>
                <span className="ps-materia-hora-valor">
                  {fmt(minutos)} /{' '}
                  <input
                    className="ps-meta-input"
                    type="number"
                    min="1"
                    max="40"
                    value={meta}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (v >= 1 && v <= 40) cambiarMetaMateria(s.id, v);
                    }}
                  />{' '}
                  hs
                </span>
              </div>
              <div className="ps-materia-hora-fila">
                <div className="ps-ventana-barra fina">
                  <div
                    className={'ps-ventana-fill' + (pct >= 100 ? ' verde' : '')}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <button
                  className="ps-btn mini"
                  onClick={() => sumarEstudioMateria(s.id, 30)}
                >
                  +30m
                </button>
                <button
                  className="ps-btn mini"
                  onClick={() => sumarEstudioMateria(s.id, 60)}
                >
                  +1h
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="ps-nota">
        Los pomodoros que hagas con una materia seleccionada suman acá y también
        al total semanal.
      </div>
    </section>
  );
}

// ---------- Pomodoro ----------
function Pomodoro({
  pomosHoy,
  registrarPomo,
  subjects,
  foco,
  descanso,
  cambiarPomoConfig,
}) {
  const [modo, setModo] = useState('foco');
  const [restante, setRestante] = useState(foco * 60);
  const [activo, setActivo] = useState(false);
  const [materia, setMateria] = useState('general');
  const refRegistrar = useRef(registrarPomo);
  refRegistrar.current = registrarPomo;
  const refMateria = useRef(materia);
  refMateria.current = materia;
  const refFoco = useRef(foco);
  refFoco.current = foco;
  const refDescanso = useRef(descanso);
  refDescanso.current = descanso;

  // Si cambia la config y el timer está quieto, sincronizar el reloj
  useEffect(() => {
    if (!activo) {
      setRestante((modo === 'foco' ? foco : descanso) * 60);
    }
  }, [foco, descanso, modo, activo]);

  useEffect(() => {
    if (!activo) return;
    const t = setInterval(() => {
      setRestante((r) => {
        if (r <= 1) {
          setActivo(false);
          if (modo === 'foco') {
            refRegistrar.current(
              refMateria.current === 'general' ? null : refMateria.current,
              refFoco.current
            );
            setModo('descanso');
            return refDescanso.current * 60;
          } else {
            setModo('foco');
            return refFoco.current * 60;
          }
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [activo, modo]);

  const cambiarModo = (nuevo) => {
    if (activo || nuevo === modo) return;
    setModo(nuevo);
    setRestante((nuevo === 'foco' ? foco : descanso) * 60);
  };

  const mm = String(Math.floor(restante / 60)).padStart(2, '0');
  const ss = String(restante % 60).padStart(2, '0');
  const nombreMateria =
    materia === 'general' ? null : subjects.find((s) => s.id === materia)?.name;

  return (
    <section className="ps-card ps-pomo">
      <div className="ps-card-titulo">
        Pomodoro · {pomosHoy} completados hoy
        {nombreMateria && modo === 'foco'
          ? ` · estudiando ${nombreMateria}`
          : ''}
      </div>

      <div className="ps-modo-grupo">
        <button
          className={'ps-chip chico' + (modo === 'foco' ? ' ok' : '')}
          onClick={() => cambiarModo('foco')}
          disabled={activo}
        >
          Enfoque {foco}'
        </button>
        <button
          className={'ps-chip chico' + (modo === 'descanso' ? ' ok' : '')}
          onClick={() => cambiarModo('descanso')}
          disabled={activo}
        >
          Descanso {descanso}'
        </button>
      </div>

      <div className="ps-pomo-reloj">
        {mm}:{ss}
      </div>

      {!activo && (
        <div className="ps-pomo-config">
          Enfoque{' '}
          <input
            className="ps-meta-input"
            type="number"
            min="5"
            max="120"
            value={foco}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              if (v >= 5 && v <= 120) cambiarPomoConfig(v, descanso);
            }}
          />{' '}
          min · Descanso{' '}
          <input
            className="ps-meta-input"
            type="number"
            min="1"
            max="60"
            value={descanso}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              if (v >= 1 && v <= 60) cambiarPomoConfig(foco, v);
            }}
          />{' '}
          min
        </div>
      )}

      {modo === 'foco' && (
        <div className="ps-pomo-materias">
          <button
            className={'ps-chip chico' + (materia === 'general' ? ' ok' : '')}
            onClick={() => setMateria('general')}
          >
            General
          </button>
          {subjects.map((s) => (
            <button
              key={s.id}
              className={'ps-chip chico' + (materia === s.id ? ' ok' : '')}
              onClick={() => setMateria(s.id)}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      <div className="ps-pomo-botones">
        <button className="ps-btn primario" onClick={() => setActivo(!activo)}>
          {activo ? 'Pausar' : 'Arrancar'}
        </button>
        <button
          className="ps-btn"
          onClick={() => {
            setActivo(false);
            setRestante((modo === 'foco' ? foco : descanso) * 60);
          }}
        >
          Reiniciar
        </button>
      </div>
    </section>
  );
}

// ---------- Vista: Hábitos ----------
function VistaHabitos({
  data,
  toggleHabito,
  renombrarHabito,
  cambiarFrecHabito,
  agregarHabito,
  borrarHabito,
  rachaDe,
}) {
  const [vista, setVista] = useState('mes');

  return (
    <div className="ps-grid">
      <div className="ps-select-grupo">
        <button
          className={'ps-chip chico' + (vista === 'mes' ? ' ok' : '')}
          onClick={() => setVista('mes')}
        >
          Tablero del mes
        </button>
        <button
          className={'ps-chip chico' + (vista === 'semana' ? ' ok' : '')}
          onClick={() => setVista('semana')}
        >
          Últimos 7 días
        </button>
      </div>

      {vista === 'mes' ? (
        <TableroMensual
          data={data}
          toggleHabito={toggleHabito}
          renombrarHabito={renombrarHabito}
          cambiarFrecHabito={cambiarFrecHabito}
          agregarHabito={agregarHabito}
          borrarHabito={borrarHabito}
        />
      ) : (
        <HabitosSemana
          data={data}
          toggleHabito={toggleHabito}
          renombrarHabito={renombrarHabito}
          rachaDe={rachaDe}
        />
      )}
    </div>
  );
}

// ---------- Gráfico de progreso mensual ----------
function GraficoMes({ diasEnMes, conteos, maxHabitos, hoyDia }) {
  const paso = 26;
  const ancho = 40 + diasEnMes * paso;
  const alto = 150;
  const margenSup = 14;
  const margenInf = 26;
  const zonaAlto = alto - margenSup - margenInf;
  const maxY = Math.max(maxHabitos, 1);

  const x = (d) => 30 + (d - 0.5) * paso;
  const y = (v) => margenSup + zonaAlto - (v / maxY) * zonaAlto;

  const puntos = conteos.map((v, i) => `${x(i + 1)},${y(v)}`).join(' ');

  // Líneas de guía horizontales (como el rayado de la planilla)
  const guias = [];
  for (let v = 0; v <= maxY; v++) guias.push(v);

  return (
    <div className="ps-grafico-scroll">
      <svg
        width={ancho}
        height={alto}
        role="img"
        aria-label="Hábitos completados por día del mes"
      >
        {guias.map((v) => (
          <g key={v}>
            <line
              x1={30}
              y1={y(v)}
              x2={ancho - 10}
              y2={y(v)}
              stroke="var(--linea)"
              strokeWidth="1"
            />
            <text
              x={24}
              y={y(v) + 3}
              textAnchor="end"
              fontSize="9"
              fill="var(--gris)"
              fontFamily="'JetBrains Mono', monospace"
            >
              {v}
            </text>
          </g>
        ))}
        <polyline
          points={puntos}
          fill="none"
          stroke="var(--grafico)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {conteos.map((v, i) => {
          const d = i + 1;
          const esHoy = d === hoyDia;
          return (
            <g key={d}>
              <circle
                cx={x(d)}
                cy={y(v)}
                r={esHoy ? 5 : 3.5}
                fill={esHoy ? 'var(--violeta)' : 'var(--grafico)'}
              >
                <title>{`Día ${d}: ${v} hábito${v === 1 ? '' : 's'}`}</title>
              </circle>
              <text
                x={x(d)}
                y={alto - 8}
                textAnchor="middle"
                fontSize="9"
                fontWeight={esHoy ? '700' : '400'}
                fill={esHoy ? 'var(--violeta)' : 'var(--gris)'}
                fontFamily="'JetBrains Mono', monospace"
              >
                {d}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ---------- Tablero mensual (estilo planilla) ----------
function TableroMensual({
  data,
  toggleHabito,
  renombrarHabito,
  cambiarFrecHabito,
  agregarHabito,
  borrarHabito,
}) {
  const hoy = new Date();
  const [anio, setAnio] = useState(hoy.getFullYear());
  const [mes, setMes] = useState(hoy.getMonth());
  const [editando, setEditando] = useState(null);
  const [nuevoHabito, setNuevoHabito] = useState(null);
  const [confirmandoBorrar, setConfirmandoBorrar] = useState(null);

  const mover = (delta) => {
    let m = mes + delta;
    let a = anio;
    if (m < 0) {
      m = 11;
      a--;
    }
    if (m > 11) {
      m = 0;
      a++;
    }
    setMes(m);
    setAnio(a);
  };

  const diasEnMes = new Date(anio, mes + 1, 0).getDate();
  const hoyStr = hoyISO();
  const esMesActual = anio === hoy.getFullYear() && mes === hoy.getMonth();

  const fechaDe = (d) =>
    `${anio}-${String(mes + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const semanas = [];
  for (let d = 1; d <= diasEnMes; d += 7) {
    semanas.push({ desde: d, hasta: Math.min(d + 6, diasEnMes) });
  }

  const habitos = data.habits;
  const frecDe = (h) => h.frec || 7;
  // Meta mensual derivada de la frecuencia semanal
  const metaMensualDe = (h) =>
    Math.max(1, Math.round((frecDe(h) * diasEnMes) / 7));

  const hechasDe = (h) => {
    let c = 0;
    for (let d = 1; d <= diasEnMes; d++) if (h.log[fechaDe(d)]) c++;
    return c;
  };
  const realizadasTotal = habitos.reduce((acc, h) => acc + hechasDe(h), 0);
  const metaTotal = habitos.reduce((acc, h) => acc + metaMensualDe(h), 0);
  const pctMes =
    metaTotal > 0
      ? Math.round(
          (habitos.reduce(
            (acc, h) => acc + Math.min(hechasDe(h), metaMensualDe(h)),
            0
          ) /
            metaTotal) *
            100
        )
      : 0;

  const conteoDia = (d) => {
    const f = fechaDe(d);
    return habitos.filter((h) => h.log[f]).length;
  };

  const conteos = Array.from({ length: diasEnMes }, (_, i) => conteoDia(i + 1));

  const pctDia = (d) => {
    if (habitos.length === 0) return 0;
    return Math.round((conteoDia(d) / habitos.length) * 100);
  };

  const statsSemana = (s) => {
    const dias = s.hasta - s.desde + 1;
    // Objetivo de cada hábito prorrateado al largo de la semana (semanas cortas de fin de mes)
    let total = 0;
    let realizadas = 0;
    let efectivas = 0; // hechas contadas hasta el objetivo de cada hábito
    habitos.forEach((h) => {
      const objetivo = Math.round((frecDe(h) * dias) / 7);
      let hechas = 0;
      for (let d = s.desde; d <= s.hasta; d++) if (h.log[fechaDe(d)]) hechas++;
      total += objetivo;
      realizadas += hechas;
      efectivas += Math.min(hechas, objetivo);
    });
    return {
      total,
      realizadas,
      porHacer: Math.max(0, total - efectivas),
      pct: total > 0 ? Math.round((efectivas / total) * 100) : 0,
    };
  };

  return (
    <>
      {/* Resumen del mes */}
      <section className="ps-card ps-tablero-resumen">
        <div className="ps-mes-nav">
          <button
            className="ps-btn chico"
            onClick={() => mover(-1)}
            aria-label="Mes anterior"
          >
            ‹
          </button>
          <div>
            <div className="ps-tablero-anio">{anio}</div>
            <div className="ps-tablero-mes">{MESES[mes].toUpperCase()}</div>
          </div>
          <button
            className="ps-btn chico"
            onClick={() => mover(1)}
            aria-label="Mes siguiente"
          >
            ›
          </button>
        </div>
        <div className="ps-stats">
          <div className="ps-stat">
            <span className="ps-stat-num">{pctMes}%</span>
            <span className="ps-stat-label">del mes</span>
          </div>
          <div className="ps-stat">
            <span className="ps-stat-num">
              {realizadasTotal}
              <span className="ps-stat-sub">/{metaTotal}</span>
            </span>
            <span className="ps-stat-label">de meta total</span>
          </div>
          <div className="ps-stat">
            <span className="ps-stat-num">{habitos.length}</span>
            <span className="ps-stat-label">hábitos activos</span>
          </div>
        </div>
      </section>

      {/* Gráfico de progreso */}
      <section className="ps-card">
        <div className="ps-lema arriba">1% mejor cada día</div>
        <div className="ps-card-titulo centrado">
          Hábitos completados por día
        </div>
        <GraficoMes
          diasEnMes={diasEnMes}
          conteos={conteos}
          maxHabitos={habitos.length}
          hoyDia={esMesActual ? hoy.getDate() : -1}
        />
      </section>

      {/* Tablero */}
      <section className="ps-card ps-tablero-card">
        <div className="ps-tablero-scroll">
          <table className="ps-tabla">
            <thead>
              <tr>
                <th className="ps-th-fijo ps-th-vacio" />
                <th className="ps-th-obj">FREC</th>
                {semanas.map((s, i) => (
                  <th
                    key={i}
                    colSpan={s.hasta - s.desde + 1}
                    className="ps-th-semana"
                    style={{
                      background: SEMANA_COLORES[i].fuerte,
                      color: '#fff',
                    }}
                  >
                    SEMANA {i + 1}
                  </th>
                ))}
                <th className="ps-th-hechas">HECHAS</th>
              </tr>
              <tr>
                <th className="ps-th-fijo ps-th-vacio" />
                <th className="ps-th-obj" />
                {semanas.map((s, i) =>
                  Array.from({ length: s.hasta - s.desde + 1 }, (_, j) => {
                    const d = s.desde + j;
                    return (
                      <th
                        key={d}
                        className="ps-th-pct"
                        style={{
                          background: SEMANA_COLORES[i].fondo,
                          color: SEMANA_COLORES[i].texto,
                        }}
                      >
                        {pctDia(d)}%
                      </th>
                    );
                  })
                )}
                <th className="ps-th-hechas" />
              </tr>
              <tr>
                <th className="ps-th-fijo ps-th-habitos">HÁBITOS</th>
                <th className="ps-th-obj" />
                {semanas.map((s, i) =>
                  Array.from({ length: s.hasta - s.desde + 1 }, (_, j) => {
                    const d = s.desde + j;
                    const fecha = new Date(anio, mes, d);
                    const esHoy = fechaDe(d) === hoyStr;
                    return (
                      <th
                        key={d}
                        className={'ps-th-dia' + (esHoy ? ' hoy' : '')}
                        style={{
                          background: SEMANA_COLORES[i].fondo,
                          color: SEMANA_COLORES[i].texto,
                        }}
                      >
                        <span className="ps-th-dia-nombre">
                          {DIAS_DOM[fecha.getDay()]}
                        </span>
                        <span className="ps-th-dia-num">{d}</span>
                      </th>
                    );
                  })
                )}
                <th className="ps-th-hechas" />
              </tr>
            </thead>
            <tbody>
              {habitos.map((h) => (
                <tr key={h.id}>
                  <td className="ps-td-fijo">
                    {editando === h.id ? (
                      <input
                        className="ps-input chico"
                        defaultValue={h.name}
                        autoFocus
                        onBlur={(e) => {
                          if (e.target.value.trim())
                            renombrarHabito(h.id, e.target.value.trim());
                          setEditando(null);
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
                      />
                    ) : (
                      <div className="ps-td-nombre">
                        <button
                          className="ps-nombre-btn"
                          onClick={() => setEditando(h.id)}
                          title="Tocá para renombrar"
                        >
                          {h.name}
                        </button>
                        {confirmandoBorrar === h.id ? (
                          <button
                            className="ps-borrar confirmar"
                            onClick={() => {
                              borrarHabito(h.id);
                              setConfirmandoBorrar(null);
                            }}
                            aria-label={`Confirmar borrado de ${h.name}`}
                          >
                            ¿Borrar?
                          </button>
                        ) : (
                          <button
                            className="ps-borrar"
                            onClick={() => {
                              setConfirmandoBorrar(h.id);
                              setTimeout(
                                () =>
                                  setConfirmandoBorrar((c) =>
                                    c === h.id ? null : c
                                  ),
                                3500
                              );
                            }}
                            aria-label={`Borrar ${h.name}`}
                          >
                            ×
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="ps-td-obj">
                    <input
                      className="ps-meta-input"
                      type="number"
                      min="1"
                      max="7"
                      value={frecDe(h)}
                      onChange={(e) => {
                        const v = parseInt(e.target.value, 10);
                        if (v >= 1 && v <= 7) cambiarFrecHabito(h.id, v);
                      }}
                      title="Frecuencia semanal (veces por semana)"
                    />
                    <span className="ps-frec-sufijo">x/sem</span>
                  </td>
                  {semanas.map((s, i) =>
                    Array.from({ length: s.hasta - s.desde + 1 }, (_, j) => {
                      const d = s.desde + j;
                      const f = fechaDe(d);
                      const futuro = f > hoyStr;
                      return (
                        <td
                          key={d}
                          className="ps-td-celda"
                          style={{ background: SEMANA_COLORES[i].fondo + '66' }}
                        >
                          <button
                            className={
                              'ps-tick' +
                              (h.log[f] ? ' ok' : '') +
                              (futuro ? ' futuro' : '')
                            }
                            style={
                              h.log[f]
                                ? {
                                    background: SEMANA_COLORES[i].fuerte,
                                    borderColor: SEMANA_COLORES[i].fuerte,
                                  }
                                : {}
                            }
                            disabled={futuro}
                            onClick={() => toggleHabito(h.id, f)}
                            aria-label={`${h.name} ${f}`}
                          >
                            {h.log[f] ? '✓' : ''}
                          </button>
                        </td>
                      );
                    })
                  )}
                  <td className="ps-td-hechas">
                    {hechasDe(h)}
                    <span className="ps-td-hechas-meta">
                      /{metaMensualDe(h)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="ps-td-fijo ps-tf-label">TOTAL</td>
                <td className="ps-td-obj" />
                {semanas.map((s, i) => (
                  <td
                    key={i}
                    colSpan={s.hasta - s.desde + 1}
                    className="ps-tf-valor"
                  >
                    {statsSemana(s).total}
                  </td>
                ))}
                <td className="ps-td-hechas" />
              </tr>
              <tr>
                <td className="ps-td-fijo ps-tf-label">REALIZADAS</td>
                <td className="ps-td-obj" />
                {semanas.map((s, i) => (
                  <td
                    key={i}
                    colSpan={s.hasta - s.desde + 1}
                    className="ps-tf-valor"
                    style={{ color: SEMANA_COLORES[i].texto, fontWeight: 700 }}
                  >
                    {statsSemana(s).realizadas}
                  </td>
                ))}
                <td className="ps-td-hechas" />
              </tr>
              <tr>
                <td className="ps-td-fijo ps-tf-label">POR HACER</td>
                <td className="ps-td-obj" />
                {semanas.map((s, i) => (
                  <td
                    key={i}
                    colSpan={s.hasta - s.desde + 1}
                    className="ps-tf-valor gris"
                  >
                    {statsSemana(s).porHacer}
                  </td>
                ))}
                <td className="ps-td-hechas" />
              </tr>
              <tr>
                <td className="ps-td-fijo ps-tf-label">% SEMANAL</td>
                <td className="ps-td-obj" />
                {semanas.map((s, i) => (
                  <td
                    key={i}
                    colSpan={s.hasta - s.desde + 1}
                    className="ps-tf-valor"
                    style={{ fontWeight: 700 }}
                  >
                    {statsSemana(s).pct}%
                  </td>
                ))}
                <td className="ps-td-hechas" />
              </tr>
              <tr>
                <td className="ps-td-fijo" />
                <td className="ps-td-obj" />
                {semanas.map((s, i) => {
                  const st = statsSemana(s);
                  return (
                    <td
                      key={i}
                      colSpan={s.hasta - s.desde + 1}
                      className="ps-tf-dona"
                    >
                      <Dona
                        pct={st.pct}
                        color={SEMANA_COLORES[i].fuerte}
                        fondo={SEMANA_COLORES[i].fondo}
                      />
                    </td>
                  );
                })}
                <td className="ps-td-hechas" />
              </tr>
            </tfoot>
          </table>
        </div>

        {habitos.length < 10 && (
          <div className="ps-agregar-habito">
            {nuevoHabito === null ? (
              <button
                className="ps-btn chico"
                onClick={() => setNuevoHabito('')}
              >
                + Agregar hábito
              </button>
            ) : (
              <div className="ps-form-fila">
                <input
                  className="ps-input chico crecer"
                  placeholder="Nombre del nuevo hábito"
                  value={nuevoHabito}
                  autoFocus
                  onChange={(e) => setNuevoHabito(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      agregarHabito(nuevoHabito);
                      setNuevoHabito(null);
                    }
                    if (e.key === 'Escape') setNuevoHabito(null);
                  }}
                />
                <button
                  className="ps-btn chico primario"
                  onClick={() => {
                    agregarHabito(nuevoHabito);
                    setNuevoHabito(null);
                  }}
                >
                  Agregar
                </button>
              </div>
            )}
          </div>
        )}
        <div className="ps-nota">
          FREC es cuántas veces por semana querés cumplir cada hábito (un hábito
          diario es 7, uno de dos veces por semana es 2). Todos los porcentajes
          se calculan contra esa frecuencia, así que cumplir 2 de 2 es un 100%
          aunque no lo hagas todos los días. HECHAS compara contra la meta del
          mes, derivada de la frecuencia. Tocá el nombre para renombrar, la ×
          para borrar.
        </div>
      </section>
    </>
  );
}

// ---------- Dona semanal ----------
function Dona({ pct, color, fondo }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const lleno = (pct / 100) * c;
  return (
    <svg
      width="70"
      height="70"
      viewBox="0 0 70 70"
      role="img"
      aria-label={`${pct}% semanal`}
    >
      <circle
        cx="35"
        cy="35"
        r={r}
        fill="none"
        stroke={fondo}
        strokeWidth="12"
      />
      <circle
        cx="35"
        cy="35"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="12"
        strokeDasharray={`${lleno} ${c - lleno}`}
        strokeLinecap="round"
        transform="rotate(-90 35 35)"
      />
      <text
        x="35"
        y="39"
        textAnchor="middle"
        fontSize="13"
        fontWeight="700"
        fill={color}
        fontFamily="'JetBrains Mono', monospace"
      >
        {pct}%
      </text>
    </svg>
  );
}

// ---------- Hábitos: últimos 7 días ----------
function HabitosSemana({ data, toggleHabito, renombrarHabito, rachaDe }) {
  const dias = ultimosDias(7);
  const [editando, setEditando] = useState(null);

  return (
    <section className="ps-card">
      <div className="ps-card-titulo">
        Últimos 7 días · tocá una celda para marcar
      </div>
      <div className="ps-habitos-tabla">
        <div className="ps-habitos-fila cabecera">
          <div className="ps-habitos-nombre" />
          {dias.map((d) => {
            const fecha = new Date(d + 'T12:00:00');
            return (
              <div key={d} className="ps-habitos-dia">
                {DIAS_DOM[fecha.getDay()]}
                <span>{fecha.getDate()}</span>
              </div>
            );
          })}
          <div className="ps-habitos-racha">Racha</div>
        </div>

        {data.habits.map((h) => (
          <div key={h.id} className="ps-habitos-fila">
            <div className="ps-habitos-nombre">
              {editando === h.id ? (
                <input
                  className="ps-input chico"
                  defaultValue={h.name}
                  autoFocus
                  onBlur={(e) => {
                    if (e.target.value.trim())
                      renombrarHabito(h.id, e.target.value.trim());
                    setEditando(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.target.blur();
                  }}
                />
              ) : (
                <button
                  className="ps-nombre-btn"
                  onClick={() => setEditando(h.id)}
                  title="Tocá para renombrar"
                >
                  {h.name}
                </button>
              )}
            </div>
            {dias.map((d) => (
              <button
                key={d}
                className={'ps-celda' + (h.log[d] ? ' ok' : '')}
                onClick={() => toggleHabito(h.id, d)}
                aria-label={`${h.name} ${d}`}
              />
            ))}
            <div className="ps-habitos-racha num">{rachaDe(h)}🔥</div>
          </div>
        ))}
      </div>
      <div className="ps-nota">
        Tocá el nombre de un hábito para renombrarlo.
      </div>
    </section>
  );
}

// ---------- Vista: Kanban de tareas ----------
function VistaKanban({ data, agregarTarea, moverTarea, borrarTarea }) {
  const [texto, setTexto] = useState('');
  const [cat, setCat] = useState('csharp');
  const [pri, setPri] = useState('normal');

  const enviar = () => {
    agregarTarea(texto, cat, pri);
    setTexto('');
  };

  const ordenar = (lista) =>
    [...lista].sort((a, b) => {
      if (a.pri !== b.pri) return a.pri === 'alta' ? -1 : 1;
      return 0;
    });

  const columnas = ESTADOS.map((e) => ({
    ...e,
    tareas: ordenar(data.tasks.filter((t) => (t.status || 'todo') === e.id)),
  }));

  return (
    <div className="ps-grid">
      <section className="ps-card">
        <div className="ps-card-titulo">Nueva tarea (entra en "Por hacer")</div>
        <input
          className="ps-input"
          placeholder="Ej: repasar herencia y polimorfismo"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && enviar()}
        />
        <div className="ps-form-fila">
          <div className="ps-select-grupo">
            {CATEGORIAS.map((c) => (
              <button
                key={c.id}
                className={'ps-chip chico' + (cat === c.id ? ' ok' : '')}
                onClick={() => setCat(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
          <button
            className={'ps-chip chico' + (pri === 'alta' ? ' alta' : '')}
            onClick={() => setPri(pri === 'alta' ? 'normal' : 'alta')}
          >
            {pri === 'alta' ? '★ Prioridad alta' : '☆ Prioridad'}
          </button>
          <button className="ps-btn primario" onClick={enviar}>
            Agregar
          </button>
        </div>
      </section>

      <div className="ps-kanban">
        {columnas.map((col, ci) => (
          <section key={col.id} className={'ps-card ps-col ps-col-' + col.id}>
            <div className="ps-col-cabecera">
              <span className="ps-col-titulo">{col.label}</span>
              <span className="ps-col-contador">{col.tareas.length}</span>
            </div>

            {col.tareas.length === 0 ? (
              <div className="ps-vacio chico">
                {col.id === 'todo' && 'Todo despejado por acá.'}
                {col.id === 'doing' &&
                  'Nada en proceso. Traé algo de la izquierda.'}
                {col.id === 'done' && 'Todavía no terminaste tareas.'}
              </div>
            ) : (
              <div className="ps-col-tarjetas">
                {col.tareas.map((t) => (
                  <div
                    key={t.id}
                    className={
                      'ps-tarjeta' + (col.id === 'done' ? ' hecha' : '')
                    }
                  >
                    <div className="ps-tarjeta-texto">
                      {t.pri === 'alta' && col.id !== 'done' && (
                        <span className="ps-estrella">★ </span>
                      )}
                      {t.text}
                    </div>
                    <div className="ps-tarjeta-pie">
                      <span className={`ps-badge ${t.cat}`}>
                        {CATEGORIAS.find((c) => c.id === t.cat)?.label}
                      </span>
                      <div className="ps-tarjeta-acciones">
                        {ci > 0 && (
                          <button
                            className="ps-mover"
                            onClick={() => moverTarea(t.id, ESTADOS[ci - 1].id)}
                            aria-label={`Mover a ${ESTADOS[ci - 1].label}`}
                            title={`← ${ESTADOS[ci - 1].label}`}
                          >
                            ←
                          </button>
                        )}
                        {ci < ESTADOS.length - 1 && (
                          <button
                            className="ps-mover avanzar"
                            onClick={() => moverTarea(t.id, ESTADOS[ci + 1].id)}
                            aria-label={`Mover a ${ESTADOS[ci + 1].label}`}
                            title={`${ESTADOS[ci + 1].label} →`}
                          >
                            →
                          </button>
                        )}
                        <button
                          className="ps-borrar"
                          onClick={() => borrarTarea(t.id)}
                          aria-label="Borrar tarea"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
      <div className="ps-nota">
        Usá las flechas para mover cada tarjeta entre columnas: Por hacer → En
        proceso → Terminado.
      </div>
    </div>
  );
}

// ---------- Vista: Facultad ----------
function VistaFacu({ subjects, onChange }) {
  const [nuevaMateria, setNuevaMateria] = useState('');
  const [editando, setEditando] = useState(null);
  const [confirmandoMateria, setConfirmandoMateria] = useState(null);

  const hoyStr = hoyISO();

  const fmtFecha = (iso) => {
    if (!iso) return '';
    const d = new Date(iso + 'T12:00:00');
    return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3).toLowerCase()}`;
  };

  const diasHasta = (iso) => {
    const d = new Date(iso + 'T12:00:00');
    const hoy = new Date(hoyStr + 'T12:00:00');
    return Math.round((d - hoy) / (1000 * 60 * 60 * 24));
  };

  // ---- Mutaciones ----
  const agregarMateria = () => {
    if (!nuevaMateria.trim()) return;
    onChange([
      ...subjects,
      {
        id: 's' + Date.now(),
        name: nuevaMateria.trim(),
        clases: [],
        parciales: [],
      },
    ]);
    setNuevaMateria('');
  };

  const modificarMateria = (id, cambios) => {
    onChange(subjects.map((s) => (s.id === id ? { ...s, ...cambios } : s)));
  };

  const borrarMateria = (id) => {
    onChange(subjects.filter((s) => s.id !== id));
  };

  const agregarClase = (mid, clase) => {
    const s = subjects.find((x) => x.id === mid);
    modificarMateria(mid, {
      clases: [...s.clases, { id: 'c' + Date.now(), estado: 'sin', ...clase }],
    });
  };

  const cambiarEstadoClase = (mid, cid, estado) => {
    const s = subjects.find((x) => x.id === mid);
    modificarMateria(mid, {
      clases: s.clases.map((c) => (c.id === cid ? { ...c, estado } : c)),
    });
  };

  const borrarClase = (mid, cid) => {
    const s = subjects.find((x) => x.id === mid);
    modificarMateria(mid, { clases: s.clases.filter((c) => c.id !== cid) });
  };

  const agregarParcial = (mid, parcial) => {
    const s = subjects.find((x) => x.id === mid);
    modificarMateria(mid, {
      parciales: [
        ...(s.parciales || []),
        { id: 'p' + Date.now(), rendido: false, ...parcial },
      ],
    });
  };

  const toggleParcial = (mid, pid) => {
    const s = subjects.find((x) => x.id === mid);
    modificarMateria(mid, {
      parciales: s.parciales.map((p) =>
        p.id === pid ? { ...p, rendido: !p.rendido } : p
      ),
    });
  };

  const borrarParcial = (mid, pid) => {
    const s = subjects.find((x) => x.id === mid);
    modificarMateria(mid, {
      parciales: s.parciales.filter((p) => p.id !== pid),
    });
  };

  // ---- Próximos parciales (todas las materias) ----
  const proximos = subjects
    .flatMap((s) =>
      (s.parciales || []).map((p) => ({ ...p, materia: s.name, mid: s.id }))
    )
    .filter((p) => !p.rendido && diasHasta(p.fecha) >= 0)
    .sort((a, b) => (a.fecha < b.fecha ? -1 : 1))
    .slice(0, 4);

  return (
    <div className="ps-grid">
      {/* Próximos parciales */}
      {proximos.length > 0 && (
        <section className="ps-card">
          <div className="ps-card-titulo">Próximos parciales</div>
          <div className="ps-proximos">
            {proximos.map((p) => {
              const dias = diasHasta(p.fecha);
              return (
                <div key={p.id} className="ps-proximo">
                  <div>
                    <div className="ps-proximo-titulo">{p.titulo}</div>
                    <div className="ps-proximo-materia">
                      {p.materia} · {fmtFecha(p.fecha)}
                    </div>
                  </div>
                  <span className={'ps-cuenta' + (dias <= 7 ? ' urgente' : '')}>
                    {dias === 0
                      ? '¡HOY!'
                      : `${dias} día${dias === 1 ? '' : 's'}`}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Nueva materia */}
      <section className="ps-card">
        <div className="ps-card-titulo">Nueva materia</div>
        <div className="ps-form-fila">
          <input
            className="ps-input chico crecer"
            placeholder="Ej: Programación III"
            value={nuevaMateria}
            onChange={(e) => setNuevaMateria(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && agregarMateria()}
          />
          <button className="ps-btn primario" onClick={agregarMateria}>
            Agregar
          </button>
        </div>
      </section>

      {subjects.length === 0 && (
        <section className="ps-card">
          <div className="ps-vacio">
            Todavía no cargaste materias. Agregá la primera arriba y después
            sumale sus clases y parciales.
          </div>
        </section>
      )}

      {subjects.map((s) => {
        const aprendidas = s.clases.filter((c) => c.estado === 'apr').length;
        const pct =
          s.clases.length > 0
            ? Math.round((aprendidas / s.clases.length) * 100)
            : 0;
        return (
          <section key={s.id} className="ps-card">
            {/* Cabecera de materia */}
            <div className="ps-materia-cabecera">
              {editando === s.id ? (
                <input
                  className="ps-input chico"
                  defaultValue={s.name}
                  autoFocus
                  onBlur={(e) => {
                    if (e.target.value.trim())
                      modificarMateria(s.id, { name: e.target.value.trim() });
                    setEditando(null);
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
                />
              ) : (
                <button
                  className="ps-materia-nombre"
                  onClick={() => setEditando(s.id)}
                  title="Tocá para renombrar"
                >
                  {s.name}
                </button>
              )}
              <div className="ps-materia-der">
                <span className="ps-materia-progreso">
                  {aprendidas}/{s.clases.length} aprendidas
                </span>
                {confirmandoMateria === s.id ? (
                  <button
                    className="ps-borrar confirmar"
                    onClick={() => {
                      borrarMateria(s.id);
                      setConfirmandoMateria(null);
                    }}
                    aria-label={`Confirmar borrado de ${s.name}`}
                  >
                    ¿Borrar todo?
                  </button>
                ) : (
                  <button
                    className="ps-borrar"
                    onClick={() => {
                      setConfirmandoMateria(s.id);
                      setTimeout(
                        () =>
                          setConfirmandoMateria((c) => (c === s.id ? null : c)),
                        3500
                      );
                    }}
                    aria-label={`Borrar ${s.name}`}
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
            {s.clases.length > 0 && (
              <div className="ps-ventana-barra fina margen-abajo">
                <div
                  className={'ps-ventana-fill' + (pct >= 100 ? ' verde' : '')}
                  style={{ width: `${pct}%` }}
                />
              </div>
            )}

            {/* Parciales de la materia */}
            {(s.parciales || []).length > 0 && (
              <div className="ps-parciales">
                {s.parciales.map((p) => {
                  const dias = diasHasta(p.fecha);
                  return (
                    <div
                      key={p.id}
                      className={'ps-parcial' + (p.rendido ? ' rendido' : '')}
                    >
                      <button
                        className={'ps-check' + (p.rendido ? ' ok' : '')}
                        onClick={() => toggleParcial(s.id, p.id)}
                        aria-label={
                          p.rendido
                            ? 'Marcar como pendiente'
                            : 'Marcar como rendido'
                        }
                        title={p.rendido ? 'Rendido' : 'Marcar como rendido'}
                      >
                        {p.rendido ? '✓' : ''}
                      </button>
                      <div className="ps-parcial-info">
                        <span className="ps-parcial-titulo">{p.titulo}</span>
                        <span className="ps-parcial-fecha">
                          {fmtFecha(p.fecha)}
                        </span>
                      </div>
                      {!p.rendido && dias >= 0 && (
                        <span
                          className={
                            'ps-cuenta' + (dias <= 7 ? ' urgente' : '')
                          }
                        >
                          {dias === 0 ? '¡HOY!' : `${dias}d`}
                        </span>
                      )}
                      {p.rendido && (
                        <span className="ps-cuenta ok">rendido</span>
                      )}
                      <button
                        className="ps-borrar"
                        onClick={() => borrarParcial(s.id, p.id)}
                        aria-label="Borrar parcial"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
            <FormParcial onAgregar={(p) => agregarParcial(s.id, p)} />

            {/* Clases */}
            <div className="ps-clases">
              {s.clases.length === 0 ? (
                <div className="ps-vacio chico">
                  Sin clases cargadas todavía.
                </div>
              ) : (
                s.clases.map((c) => (
                  <div key={c.id} className="ps-clase">
                    <div className="ps-clase-info">
                      <div className="ps-clase-linea1">
                        <span className="ps-clase-nombre">{c.name}</span>
                        {c.fecha && (
                          <span className="ps-clase-fecha">
                            {fmtFecha(c.fecha)}
                          </span>
                        )}
                      </div>
                      {c.contenido && (
                        <div className="ps-clase-contenido">{c.contenido}</div>
                      )}
                    </div>
                    <div className="ps-clase-der">
                      <div className="ps-estado-grupo">
                        {ESTADOS_CLASE.map((e) => (
                          <button
                            key={e.id}
                            className={
                              'ps-estado ' +
                              e.id +
                              (c.estado === e.id ? ' activo' : '')
                            }
                            onClick={() => cambiarEstadoClase(s.id, c.id, e.id)}
                          >
                            {e.label}
                          </button>
                        ))}
                      </div>
                      <button
                        className="ps-borrar"
                        onClick={() => borrarClase(s.id, c.id)}
                        aria-label="Borrar clase"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <FormClase onAgregar={(c) => agregarClase(s.id, c)} />
          </section>
        );
      })}
    </div>
  );
}

function FormClase({ onAgregar }) {
  const [abierto, setAbierto] = useState(false);
  const [name, setName] = useState('');
  const [fecha, setFecha] = useState('');
  const [contenido, setContenido] = useState('');

  const enviar = () => {
    if (!name.trim()) return;
    onAgregar({ name: name.trim(), fecha, contenido: contenido.trim() });
    setName('');
    setFecha('');
    setContenido('');
    setAbierto(false);
  };

  if (!abierto) {
    return (
      <div className="ps-agregar-habito">
        <button className="ps-btn chico" onClick={() => setAbierto(true)}>
          + Agregar clase
        </button>
      </div>
    );
  }

  return (
    <div className="ps-form-clase">
      <div className="ps-form-fila">
        <input
          className="ps-input chico crecer"
          placeholder="Nombre de la clase (ej: Clase 5 - Herencia)"
          value={name}
          autoFocus
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="ps-input chico"
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
        />
      </div>
      <textarea
        className="ps-textarea"
        rows={2}
        placeholder="Contenido / temas de la clase (opcional)"
        value={contenido}
        onChange={(e) => setContenido(e.target.value)}
      />
      <div className="ps-form-fila">
        <button className="ps-btn chico primario" onClick={enviar}>
          Agregar clase
        </button>
        <button className="ps-btn chico" onClick={() => setAbierto(false)}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

function FormParcial({ onAgregar }) {
  const [abierto, setAbierto] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [fecha, setFecha] = useState('');

  const enviar = () => {
    if (!titulo.trim() || !fecha) return;
    onAgregar({ titulo: titulo.trim(), fecha });
    setTitulo('');
    setFecha('');
    setAbierto(false);
  };

  if (!abierto) {
    return (
      <div className="ps-agregar-parcial">
        <button className="ps-btn chico" onClick={() => setAbierto(true)}>
          + Agregar parcial
        </button>
      </div>
    );
  }

  return (
    <div className="ps-form-clase">
      <div className="ps-form-fila">
        <input
          className="ps-input chico crecer"
          placeholder="Ej: 1er parcial - Unidades 1 a 4"
          value={titulo}
          autoFocus
          onChange={(e) => setTitulo(e.target.value)}
        />
        <input
          className="ps-input chico"
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
        />
        <button className="ps-btn chico primario" onClick={enviar}>
          Agregar
        </button>
        <button className="ps-btn chico" onClick={() => setAbierto(false)}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

// ---------- Vista: Agenda ----------
const aMin = (hhmm) => {
  const [h, m] = (hhmm || '0:0').split(':').map((x) => parseInt(x, 10) || 0);
  return h * 60 + m;
};

const HORA_INI = 6;
const HORA_FIN = 23;
const ALTO_HORA = 40;

const minAHora = (m) => {
  const tope = Math.max(0, Math.min(m, 23 * 60 + 59));
  return `${String(Math.floor(tope / 60)).padStart(2, '0')}:${String(
    tope % 60
  ).padStart(2, '0')}`;
};

function VistaAgenda({
  events,
  subjects,
  agregarEvento,
  editarEvento,
  borrarEvento,
}) {
  const hoyStr = hoyISO();
  const [vista, setVista] = useState('semana');
  const [refFecha, setRefFecha] = useState(new Date());
  const [formInicial, setFormInicial] = useState(null);

  const ahora = new Date();

  // Parciales como eventos de día completo
  const parcialesDe = (iso) =>
    subjects.flatMap((s) =>
      (s.parciales || [])
        .filter((p) => p.fecha === iso)
        .map((p) => ({ ...p, materia: s.name }))
    );

  const lunes = lunesDe(refFecha);
  const diasSemana = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(lunes);
    d.setDate(lunes.getDate() + i);
    return aISO(d);
  });

  const eventosDia = (iso, idx) => {
    const lista = (events || []).filter((e) =>
      e.tipo === 'fijo' ? (e.dias || []).includes(idx) : e.fecha === iso
    );
    return lista.sort((a, b) => aMin(a.inicio) - aMin(b.inicio));
  };

  // Asigna una "columna" a cada evento para que los solapados se corran
  const colocar = (evs) => {
    const res = [];
    evs.forEach((ev) => {
      const ini = aMin(ev.inicio);
      const fin = Math.max(aMin(ev.fin), ini + 30);
      let col = 0;
      while (res.some((r) => r.col === col && ini < r.finM && fin > r.iniM))
        col++;
      res.push({ ...ev, iniM: ini, finM: fin, col });
    });
    return res;
  };

  const moverSemana = (delta) => {
    const d = new Date(refFecha);
    d.setDate(d.getDate() + delta * 7);
    setRefFecha(d);
  };

  const moverMes = (delta) => {
    const d = new Date(refFecha);
    d.setDate(1);
    d.setMonth(d.getMonth() + delta);
    setRefFecha(d);
  };

  const irHoy = () => setRefFecha(new Date());

  const etiquetaSemana = () => {
    const fin = new Date(lunes);
    fin.setDate(lunes.getDate() + 6);
    return `${lunes.getDate()} ${MESES[lunes.getMonth()]
      .slice(0, 3)
      .toLowerCase()} – ${fin.getDate()} ${MESES[fin.getMonth()]
      .slice(0, 3)
      .toLowerCase()}`;
  };

  const abrirForm = (iso, hora) => {
    const d = new Date(iso + 'T12:00:00');
    const idx = (d.getDay() + 6) % 7;
    setFormInicial({
      fecha: iso,
      inicio: `${String(hora).padStart(2, '0')}:00`,
      fin: `${String(Math.min(hora + 1, HORA_FIN)).padStart(2, '0')}:00`,
      dia: idx,
    });
  };

  const [evSel, setEvSel] = useState(null);
  const [portapapeles, setPortapapeles] = useState(null); // {titulo, color, durMin}

  const borrarConConfirmar = (ev) => {
    setEvSel(ev);
  };

  const copiarEvento = (ev) => {
    const durMin = Math.max(30, aMin(ev.fin) - aMin(ev.inicio));
    setPortapapeles({ titulo: ev.titulo, color: ev.color, durMin });
    setEvSel(null);
  };

  const pegarEn = (iso, hora) => {
    if (!portapapeles) return;
    const ini = Math.min(hora * 60, HORA_FIN * 60 - 30);
    const fin = Math.min(ini + portapapeles.durMin, HORA_FIN * 60);
    agregarEvento({
      titulo: portapapeles.titulo,
      tipo: 'puntual',
      fecha: iso,
      inicio: minAHora(ini),
      fin: minAHora(fin),
      color: portapapeles.color,
    });
  };

  // ---- Arrastre de eventos (mover y estirar) ----
  const gridRef = useRef(null);
  const dragRef = useRef(null);
  const [drag, setDrag] = useState(null); // vista previa: {id, modo, idx, iniM, finM}

  const iniciarDrag = (e, ev, idx, modo) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const grid = gridRef.current;
    const col = e.currentTarget.closest('.ps-gcal-col');
    if (!grid || !col) return;
    const rectG = grid.getBoundingClientRect();
    const rectC = col.getBoundingClientRect();
    const iniM = aMin(ev.inicio);
    const finM = Math.max(aMin(ev.fin), iniM + 30);
    dragRef.current = {
      ev,
      modo,
      origIdx: idx,
      gridLeft: rectG.left,
      gridWidth: rectG.width,
      colTop: rectC.top,
      startX: e.clientX,
      startY: e.clientY,
      grabOffset:
        modo === 'mover'
          ? e.clientY - (rectC.top + ((iniM - HORA_INI * 60) / 60) * ALTO_HORA)
          : 0,
      dur: finM - iniM,
      moved: false,
      preview: null,
    };
    setDrag({ id: ev.id, modo, idx, iniM, finM });
  };

  useEffect(() => {
    if (!drag) return;

    const mover = (e) => {
      const d = dragRef.current;
      if (!d) return;
      if (
        !d.moved &&
        Math.abs(e.clientX - d.startX) + Math.abs(e.clientY - d.startY) < 5
      )
        return;
      d.moved = true;

      const colW = (d.gridWidth - 48) / 7;
      let idx = Math.floor((e.clientX - d.gridLeft - 48) / colW);
      idx = Math.max(0, Math.min(6, idx));
      const yMin =
        ((e.clientY - d.colTop - (d.modo === 'mover' ? d.grabOffset : 0)) /
          ALTO_HORA) *
        60;

      let preview;
      if (d.modo === 'mover') {
        let ini = Math.round((HORA_INI * 60 + yMin) / 15) * 15;
        ini = Math.max(HORA_INI * 60, Math.min(ini, HORA_FIN * 60 - d.dur));
        preview = {
          id: d.ev.id,
          modo: d.modo,
          idx,
          iniM: ini,
          finM: ini + d.dur,
        };
      } else {
        const ini = aMin(d.ev.inicio);
        let fin = Math.round((HORA_INI * 60 + yMin) / 15) * 15;
        fin = Math.max(ini + 30, Math.min(fin, HORA_FIN * 60));
        preview = {
          id: d.ev.id,
          modo: d.modo,
          idx: d.origIdx,
          iniM: ini,
          finM: fin,
        };
      }
      d.preview = preview;
      setDrag(preview);
    };

    const soltar = () => {
      const d = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (!d) return;
      if (!d.moved || !d.preview) {
        // Fue un toque corto: abrir confirmación de borrado
        setEvSel(d.ev);
        return;
      }
      const p = d.preview;
      if (d.modo === 'estirar') {
        editarEvento(d.ev.id, { fin: minAHora(p.finM) });
      } else {
        const cambios = { inicio: minAHora(p.iniM), fin: minAHora(p.finM) };
        if (d.ev.tipo === 'fijo') {
          const dias = [
            ...new Set(
              (d.ev.dias || []).map((x) => (x === d.origIdx ? p.idx : x))
            ),
          ].sort((a, b) => a - b);
          editarEvento(d.ev.id, { ...cambios, dias });
        } else {
          editarEvento(d.ev.id, { ...cambios, fecha: diasSemana[p.idx] });
        }
      }
    };

    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
    return () => {
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', soltar);
    };
  }, [drag !== null]);

  const horas = [];
  for (let h = HORA_INI; h < HORA_FIN; h++) horas.push(h);
  const altoTotal = (HORA_FIN - HORA_INI) * ALTO_HORA;
  const minAhora = ahora.getHours() * 60 + ahora.getMinutes();

  // ----- Vista mensual (para orientarse y saltar a una semana) -----
  const anio = refFecha.getFullYear();
  const mes = refFecha.getMonth();
  const diasEnMes = new Date(anio, mes + 1, 0).getDate();
  const offset = (new Date(anio, mes, 1).getDay() + 6) % 7;
  const celdas = [];
  for (let i = 0; i < offset; i++) celdas.push(null);
  for (let d = 1; d <= diasEnMes; d++) {
    celdas.push(
      `${anio}-${String(mes + 1).padStart(2, '0')}-${String(d).padStart(
        2,
        '0'
      )}`
    );
  }

  return (
    <div className="ps-grid">
      {/* Modo pegar */}
      {portapapeles && (
        <section className="ps-card ps-pegando-banner">
          <div className="ps-pegando-texto">
            📋 Copiando <b>{portapapeles.titulo}</b> (
            {portapapeles.durMin >= 60
              ? `${portapapeles.durMin / 60} h`
              : `${portapapeles.durMin} min`}
            ) — tocá cualquier casillero libre para pegarlo. Podés pegarlo
            varias veces.
          </div>
          <button
            className="ps-btn chico"
            onClick={() => setPortapapeles(null)}
          >
            Listo
          </button>
        </section>
      )}

      {/* Acciones sobre un evento */}
      {evSel && (
        <section className="ps-card ps-confirmar-card">
          <div className="ps-card-titulo">Evento seleccionado</div>
          <div className="ps-confirmar-detalle">
            <span
              className="ps-confirmar-color"
              style={{ background: hexEvento(evSel.color) }}
            />
            <div>
              <div className="ps-confirmar-titulo">{evSel.titulo}</div>
              <div className="ps-confirmar-info">
                {evSel.inicio}–{evSel.fin}
                {evSel.tipo === 'fijo'
                  ? ' · ↻ fijo semanal (borrar lo elimina de todas las semanas)'
                  : ` · ${evSel.fecha}`}
              </div>
            </div>
          </div>
          <div className="ps-form-fila">
            <button
              className="ps-btn chico primario"
              onClick={() => copiarEvento(evSel)}
            >
              📋 Copiar
            </button>
            <button
              className="ps-btn chico peligro"
              onClick={() => {
                borrarEvento(evSel.id);
                setEvSel(null);
              }}
            >
              Borrar evento
            </button>
            <button className="ps-btn chico" onClick={() => setEvSel(null)}>
              Cancelar
            </button>
          </div>
        </section>
      )}

      {/* Formulario de evento */}
      {formInicial && (
        <FormEvento
          inicial={formInicial}
          onAgregar={(ev) => {
            agregarEvento(ev);
            setFormInicial(null);
          }}
          onCerrar={() => setFormInicial(null)}
        />
      )}

      <section className="ps-card ps-tablero-card">
        {/* Controles */}
        <div className="ps-agenda-controles">
          <div className="ps-select-grupo">
            <button
              className={'ps-chip chico' + (vista === 'semana' ? ' ok' : '')}
              onClick={() => setVista('semana')}
            >
              Semana
            </button>
            <button
              className={'ps-chip chico' + (vista === 'mes' ? ' ok' : '')}
              onClick={() => setVista('mes')}
            >
              Mes
            </button>
          </div>
          <div className="ps-agenda-nav">
            <button
              className="ps-btn chico"
              onClick={() =>
                vista === 'semana' ? moverSemana(-1) : moverMes(-1)
              }
              aria-label="Anterior"
            >
              ‹
            </button>
            <span className="ps-agenda-titulo">
              {vista === 'semana' ? etiquetaSemana() : `${MESES[mes]} ${anio}`}
            </span>
            <button
              className="ps-btn chico"
              onClick={() =>
                vista === 'semana' ? moverSemana(1) : moverMes(1)
              }
              aria-label="Siguiente"
            >
              ›
            </button>
            <button className="ps-btn chico" onClick={irHoy}>
              Hoy
            </button>
            <button
              className="ps-btn chico primario"
              onClick={() => abrirForm(hoyStr, 17)}
            >
              + Evento
            </button>
          </div>
        </div>

        {vista === 'semana' ? (
          <div className="ps-gcal-scroll">
            <div
              className={
                'ps-gcal' +
                (drag ? ' arrastrando' : '') +
                (portapapeles ? ' pegando' : '')
              }
              ref={gridRef}
            >
              {/* Cabecera de días */}
              <div className="ps-gcal-esquina" />
              {diasSemana.map((iso, idx) => {
                const d = new Date(iso + 'T12:00:00');
                const parciales = parcialesDe(iso);
                return (
                  <div
                    key={iso}
                    className={
                      'ps-gcal-dia-head' + (iso === hoyStr ? ' hoy' : '')
                    }
                  >
                    <span className="ps-gcal-dia-nombre">
                      {DIAS_DOM[d.getDay()]}
                    </span>
                    <span className="ps-gcal-dia-num">{d.getDate()}</span>
                    {parciales.map((p) => (
                      <span
                        key={p.id}
                        className={'ps-gcal-parcial' + (p.rendido ? ' ok' : '')}
                        title={`${p.titulo} · ${p.materia}`}
                      >
                        PARCIAL
                      </span>
                    ))}
                  </div>
                );
              })}

              {/* Columna de horas */}
              <div className="ps-gcal-gutter" style={{ height: altoTotal }}>
                {horas.map((h) => (
                  <div
                    key={h}
                    className="ps-gcal-hora"
                    style={{ height: ALTO_HORA }}
                  >
                    {h}:00
                  </div>
                ))}
              </div>

              {/* Columnas de días */}
              {diasSemana.map((iso, idx) => {
                const evs = colocar(eventosDia(iso, idx));
                const esHoy = iso === hoyStr;
                return (
                  <div
                    key={iso}
                    className={'ps-gcal-col' + (esHoy ? ' hoy' : '')}
                    style={{ height: altoTotal }}
                  >
                    {horas.map((h) => (
                      <button
                        key={h}
                        className="ps-gcal-slot"
                        style={{ height: ALTO_HORA }}
                        onClick={() =>
                          portapapeles ? pegarEn(iso, h) : abrirForm(iso, h)
                        }
                        aria-label={
                          portapapeles
                            ? `Pegar "${portapapeles.titulo}" el ${iso} a las ${h}:00`
                            : `Agregar evento el ${iso} a las ${h}:00`
                        }
                      />
                    ))}
                    {evs.map((ev) => {
                      const top = Math.max(
                        0,
                        ((ev.iniM - HORA_INI * 60) / 60) * ALTO_HORA
                      );
                      const alto = Math.max(
                        20,
                        ((ev.finM - ev.iniM) / 60) * ALTO_HORA - 2
                      );
                      const enDrag =
                        drag && drag.id === ev.id && dragRef.current?.moved;
                      return (
                        <div
                          key={ev.id}
                          role="button"
                          tabIndex={0}
                          className={
                            'ps-gcal-evento' + (enDrag ? ' origen' : '')
                          }
                          style={{
                            top,
                            height: alto,
                            left: 2 + ev.col * 14,
                            background: hexEvento(ev.color),
                            zIndex: 2 + ev.col,
                          }}
                          onPointerDown={(e) =>
                            iniciarDrag(e, ev, idx, 'mover')
                          }
                          onKeyDown={(e) => e.key === 'Enter' && setEvSel(ev)}
                          title={`${ev.titulo} · ${ev.inicio}–${ev.fin}${
                            ev.tipo === 'fijo' ? ' · fijo semanal' : ''
                          } — arrastrá para mover, estirá desde abajo, tocá para borrar`}
                        >
                          <span className="ps-gcal-evento-hora">
                            {ev.inicio}–{ev.fin}
                            {ev.tipo === 'fijo' ? ' ↻' : ''}
                          </span>
                          <span className="ps-gcal-evento-titulo">
                            {ev.titulo}
                          </span>
                          <span
                            className="ps-gcal-estirar"
                            onPointerDown={(e) =>
                              iniciarDrag(e, ev, idx, 'estirar')
                            }
                            aria-hidden="true"
                          />
                        </div>
                      );
                    })}
                    {drag &&
                      drag.idx === idx &&
                      dragRef.current?.moved &&
                      dragRef.current?.ev && (
                        <div
                          className="ps-gcal-evento fantasma"
                          style={{
                            top: ((drag.iniM - HORA_INI * 60) / 60) * ALTO_HORA,
                            height: Math.max(
                              20,
                              ((drag.finM - drag.iniM) / 60) * ALTO_HORA - 2
                            ),
                            left: 2,
                            background: hexEvento(dragRef.current.ev.color),
                            zIndex: 30,
                          }}
                        >
                          <span className="ps-gcal-evento-hora">
                            {minAHora(drag.iniM)}–{minAHora(drag.finM)}
                          </span>
                          <span className="ps-gcal-evento-titulo">
                            {dragRef.current.ev.titulo}
                          </span>
                        </div>
                      )}
                    {esHoy &&
                      minAhora >= HORA_INI * 60 &&
                      minAhora <= HORA_FIN * 60 && (
                        <div
                          className="ps-gcal-linea"
                          style={{
                            top: ((minAhora - HORA_INI * 60) / 60) * ALTO_HORA,
                          }}
                        >
                          <span className="ps-gcal-linea-punto" />
                        </div>
                      )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            <div className="ps-cal-cabecera">
              {DIAS_LUN.map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="ps-agenda-grilla">
              {celdas.map((iso, i) =>
                iso === null ? (
                  <div key={'v' + i} />
                ) : (
                  <button
                    key={iso}
                    className={'ps-agenda-dia' + (iso === hoyStr ? ' hoy' : '')}
                    onClick={() => {
                      setRefFecha(new Date(iso + 'T12:00:00'));
                      setVista('semana');
                    }}
                    title="Ver la semana de este día"
                  >
                    <span className="ps-agenda-num">
                      {parseInt(iso.slice(8), 10)}
                    </span>
                    <span className="ps-agenda-puntos">
                      {eventosDia(
                        iso,
                        (new Date(iso + 'T12:00:00').getDay() + 6) % 7
                      )
                        .slice(0, 3)
                        .map((e) => (
                          <span
                            key={e.id}
                            className="ps-punto"
                            style={{ background: hexEvento(e.color) }}
                          />
                        ))}
                      {parcialesDe(iso).length > 0 && (
                        <span className="ps-punto parcial" />
                      )}
                    </span>
                  </button>
                )
              )}
            </div>
            <div className="ps-nota">Tocá un día para saltar a su semana.</div>
          </>
        )}
        {vista === 'semana' && (
          <div className="ps-nota">
            Tocá un casillero libre para crear un evento ahí. Arrastrá un evento
            para moverlo de horario o de día, estiralo desde el borde de abajo
            para cambiar su duración (imán de 15 min), y tocalo sin arrastrar
            para borrarlo. Los eventos con ↻ son fijos semanales.
          </div>
        )}
      </section>
    </div>
  );
}

function FormEvento({ inicial, onAgregar, onCerrar }) {
  const [titulo, setTitulo] = useState('');
  const [tipo, setTipo] = useState('puntual');
  const [fecha, setFecha] = useState(inicial.fecha);
  const [inicio, setInicio] = useState(inicial.inicio);
  const [fin, setFin] = useState(inicial.fin);
  const [dias, setDias] = useState([inicial.dia]);
  const [color, setColor] = useState('violeta');

  const deMin = (m) => {
    const tope = Math.max(0, Math.min(m, 23 * 60 + 59));
    return `${String(Math.floor(tope / 60)).padStart(2, '0')}:${String(
      tope % 60
    ).padStart(2, '0')}`;
  };

  const duracionMin = Math.max(0, aMin(fin) - aMin(inicio));

  const fmtDur = (min) => {
    const h = Math.floor(min / 60);
    const m = min % 60;
    if (h === 0) return `${m} min`;
    return m === 0 ? `${h} h` : `${h} h ${m} min`;
  };

  // Al mover el inicio, el fin se corre manteniendo la duración
  const cambiarInicio = (v) => {
    const dur = duracionMin > 0 ? duracionMin : 60;
    setInicio(v);
    setFin(deMin(aMin(v) + dur));
  };

  const fijarDuracion = (min) => {
    setFin(deMin(aMin(inicio) + min));
  };

  const toggleDia = (i) => {
    setDias((prev) =>
      prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i].sort()
    );
  };

  const valido =
    titulo.trim() && duracionMin > 0 && (tipo === 'puntual' || dias.length > 0);

  const enviar = () => {
    if (!valido) return;
    if (tipo === 'fijo') {
      onAgregar({
        titulo: titulo.trim(),
        tipo: 'fijo',
        dias,
        inicio,
        fin,
        color,
      });
    } else {
      onAgregar({
        titulo: titulo.trim(),
        tipo: 'puntual',
        fecha,
        inicio,
        fin,
        color,
      });
    }
  };

  return (
    <section className="ps-card">
      <div className="ps-card-titulo">Nuevo evento</div>
      <input
        className="ps-input"
        placeholder="Ej: Gimnasio, Clase de Programación web, Turno médico"
        value={titulo}
        autoFocus
        onChange={(e) => setTitulo(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && enviar()}
      />

      <div className="ps-form-fila margen-abajo-chico">
        <button
          className={'ps-chip chico' + (tipo === 'puntual' ? ' ok' : '')}
          onClick={() => setTipo('puntual')}
        >
          Fecha puntual
        </button>
        <button
          className={'ps-chip chico' + (tipo === 'fijo' ? ' ok' : '')}
          onClick={() => setTipo('fijo')}
        >
          ↻ Fijo semanal
        </button>
      </div>

      {tipo === 'puntual' ? (
        <div className="ps-form-fila margen-abajo-chico">
          <input
            className="ps-input chico"
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
          />
        </div>
      ) : (
        <div className="ps-form-fila margen-abajo-chico">
          {DIAS_LUN.map((d, i) => (
            <button
              key={i}
              className={'ps-dia-chip' + (dias.includes(i) ? ' ok' : '')}
              onClick={() => toggleDia(i)}
              aria-label={`Repetir los ${d}`}
            >
              {d}
            </button>
          ))}
        </div>
      )}

      <div className="ps-form-fila margen-abajo-chico">
        <label className="ps-hora-label">
          De{' '}
          <input
            className="ps-input chico"
            type="time"
            value={inicio}
            onChange={(e) => cambiarInicio(e.target.value)}
          />
        </label>
        <label className="ps-hora-label">
          a{' '}
          <input
            className="ps-input chico"
            type="time"
            value={fin}
            onChange={(e) => setFin(e.target.value)}
          />
        </label>
        <span className={'ps-duracion' + (duracionMin <= 0 ? ' error' : '')}>
          {duracionMin > 0
            ? `Duración: ${fmtDur(duracionMin)}`
            : 'El fin debe ser después del inicio'}
        </span>
      </div>

      <div className="ps-form-fila margen-abajo-chico">
        <span className="ps-nota sin-margen" style={{ flex: 'none' }}>
          Rápido:
        </span>
        {[30, 60, 120, 180, 240].map((m) => (
          <button
            key={m}
            className={'ps-chip chico' + (duracionMin === m ? ' ok' : '')}
            onClick={() => fijarDuracion(m)}
          >
            {m < 60 ? `${m}m` : `${m / 60}h`}
          </button>
        ))}
      </div>

      <div className="ps-form-fila margen-abajo-chico">
        {COLORES_EVENTO.map((c) => (
          <button
            key={c.id}
            className={'ps-swatch' + (color === c.id ? ' sel' : '')}
            style={{ background: c.hex }}
            onClick={() => setColor(c.id)}
            aria-label={`Color ${c.id}`}
          />
        ))}
      </div>

      <div className="ps-form-fila">
        <button
          className={'ps-btn chico primario' + (valido ? '' : ' deshabilitado')}
          onClick={enviar}
          disabled={!valido}
        >
          Guardar evento
        </button>
        <button className="ps-btn chico" onClick={onCerrar}>
          Cancelar
        </button>
      </div>
    </section>
  );
}

// ---------- Vista: Revisión semanal ----------
function VistaRevision({ data, guardarRevision }) {
  const lunes = lunesDe(new Date());
  const weekKey = aISO(lunes);
  const guardada = data.reviews[weekKey];

  const [avance, setAvance] = useState(guardada?.avance || '');
  const [trabas, setTrabas] = useState(guardada?.trabas || '');
  const [prioridad, setPrioridad] = useState(guardada?.prioridad || '');
  const [confirmado, setConfirmado] = useState(false);

  const dias = diasSemanaActual();
  const hoyStr = hoyISO();
  const diasTranscurridos = dias.filter((d) => d <= hoyStr).length;
  const totalMin = dias.reduce((acc, d) => acc + (data.studyLog[d] || 0), 0);
  const horas = (totalMin / 60).toFixed(1).replace('.', ',');
  const pomos = dias.reduce((acc, d) => acc + (data.pomoLog[d] || 0), 0);
  const marcasPosibles = data.habits.reduce(
    (acc, h) => acc + Math.round(((h.frec || 7) * diasTranscurridos) / 7),
    0
  );
  const marcas = data.habits.reduce((acc, h) => {
    const hechas = dias.filter((d) => d <= hoyStr && h.log[d]).length;
    const objetivo = Math.round(((h.frec || 7) * diasTranscurridos) / 7);
    return acc + Math.min(hechas, objetivo);
  }, 0);
  const pctHabitos =
    marcasPosibles > 0 ? Math.round((marcas / marcasPosibles) * 100) : 0;

  const guardar = () => {
    guardarRevision(weekKey, {
      avance: avance.trim(),
      trabas: trabas.trim(),
      prioridad: prioridad.trim(),
      savedAt: new Date().toISOString(),
      statsHoras: horas,
      statsHabitos: pctHabitos,
    });
    setConfirmado(true);
    setTimeout(() => setConfirmado(false), 2500);
  };

  const anteriores = Object.entries(data.reviews)
    .filter(([k]) => k !== weekKey)
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .slice(0, 8);

  const etiquetaSemana = (iso) => {
    const d = new Date(iso + 'T12:00:00');
    return `Semana del ${d.getDate()} de ${MESES[d.getMonth()].toLowerCase()}`;
  };

  return (
    <div className="ps-grid">
      <section className="ps-card">
        <div className="ps-card-titulo">
          {etiquetaSemana(weekKey)} · así viene la mano
        </div>
        <div className="ps-stats">
          <div className="ps-stat">
            <span className="ps-stat-num">{horas}</span>
            <span className="ps-stat-label">hs de estudio</span>
          </div>
          <div className="ps-stat">
            <span className="ps-stat-num">{pomos}</span>
            <span className="ps-stat-label">pomodoros</span>
          </div>
          <div className="ps-stat">
            <span className="ps-stat-num">{pctHabitos}%</span>
            <span className="ps-stat-label">hábitos cumplidos</span>
          </div>
        </div>
      </section>

      <section className="ps-card">
        <div className="ps-card-titulo">Tu revisión de esta semana</div>

        <label className="ps-label">¿Qué avanzaste?</label>
        <textarea
          className="ps-textarea"
          rows={3}
          placeholder="Ej: terminé el CRUD de la app de consola, repasé interfaces"
          value={avance}
          onChange={(e) => setAvance(e.target.value)}
        />

        <label className="ps-label">¿Qué se trabó?</label>
        <textarea
          className="ps-textarea"
          rows={3}
          placeholder="Ej: me perdí con LINQ, llegué muy cansado del hospital el jueves"
          value={trabas}
          onChange={(e) => setTrabas(e.target.value)}
        />

        <label className="ps-label">Prioridad para la semana que viene</label>
        <textarea
          className="ps-textarea"
          rows={2}
          placeholder="Ej: dejar lista la conexión a SQL Server"
          value={prioridad}
          onChange={(e) => setPrioridad(e.target.value)}
        />

        <div className="ps-form-fila">
          <button className="ps-btn primario" onClick={guardar}>
            {guardada ? 'Actualizar revisión' : 'Guardar revisión'}
          </button>
          {confirmado && <span className="ps-confirmacion">Guardado ✓</span>}
        </div>
      </section>

      {anteriores.length > 0 && (
        <section className="ps-card">
          <div className="ps-card-titulo">Revisiones anteriores</div>
          <div className="ps-revs">
            {anteriores.map(([k, r]) => (
              <div key={k} className="ps-rev">
                <div className="ps-rev-cabecera">
                  <span className="ps-rev-semana">{etiquetaSemana(k)}</span>
                  <span className="ps-rev-stats">
                    {r.statsHoras} hs · {r.statsHabitos}% hábitos
                  </span>
                </div>
                {r.avance && (
                  <div className="ps-rev-linea">
                    <b>Avance:</b> {r.avance}
                  </div>
                )}
                {r.trabas && (
                  <div className="ps-rev-linea">
                    <b>Trabas:</b> {r.trabas}
                  </div>
                )}
                {r.prioridad && (
                  <div className="ps-rev-linea">
                    <b>Prioridad:</b> {r.prioridad}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

// ---------- Vista: Finanzas ----------
function VistaFinanzas({ finance, onChange }) {
  const hoyD = new Date();
  const [anio, setAnio] = useState(hoyD.getFullYear());
  const [mes, setMes] = useState(hoyD.getMonth());
  const [confirmando, setConfirmando] = useState(null);

  // Formulario de movimiento
  const [tipo, setTipo] = useState('gasto');
  const [concepto, setConcepto] = useState('');
  const [monto, setMonto] = useState('');
  const [cat, setCat] = useState('comida');
  const [esFijo, setEsFijo] = useState(false);

  // Formulario de ajustes del saldo
  const [montoAh, setMontoAh] = useState('');
  const [notaAh, setNotaAh] = useState('');

  // Formulario de ahorro (plata apartada)
  const [montoG, setMontoG] = useState('');
  const [notaG, setNotaG] = useState('');
  const [avisoG, setAvisoG] = useState('');

  const key = `${anio}-${String(mes + 1).padStart(2, '0')}`;
  const esMesActual = anio === hoyD.getFullYear() && mes === hoyD.getMonth();

  const fijos = finance.fijos || [];
  const movsMes = (finance.movimientos || {})[key] || [];
  const items = [...fijos.map((f) => ({ ...f, fijo: true })), ...movsMes];

  const ingresos = items
    .filter((i) => i.tipo === 'ingreso')
    .reduce((a, i) => a + i.monto, 0);
  const gastos = items
    .filter((i) => i.tipo === 'gasto')
    .reduce((a, i) => a + i.monto, 0);
  const balance = ingresos - gastos;
  const pctAhorro = ingresos > 0 ? Math.round((balance / ingresos) * 100) : 0;
  const meta = finance.metaAhorro || 0;
  const pctMeta =
    meta > 0 ? Math.min(100, Math.max(0, (balance / meta) * 100)) : 0;

  const ahorros = finance.ahorros || [];
  const ajustes = ahorros.reduce((a, m) => a + m.monto, 0);

  // Saldo total: balances de todos los meses (desde el primero con datos hasta hoy) + ajustes manuales
  const movTodos = finance.movimientos || {};
  const claveActual = `${hoyD.getFullYear()}-${String(
    hoyD.getMonth() + 1
  ).padStart(2, '0')}`;
  const clavesConDatos = Object.keys(movTodos).filter(
    (k) => (movTodos[k] || []).length > 0
  );
  const primeraClave =
    clavesConDatos.length > 0
      ? [...clavesConDatos, claveActual].sort()[0]
      : claveActual;

  const balanceDe = (k) => {
    const its = [...fijos, ...(movTodos[k] || [])];
    const ing = its
      .filter((i) => i.tipo === 'ingreso')
      .reduce((a, i) => a + i.monto, 0);
    const gas = its
      .filter((i) => i.tipo === 'gasto')
      .reduce((a, i) => a + i.monto, 0);
    return ing - gas;
  };

  let balanceAcumulado = 0;
  {
    let [aa, mm] = primeraClave.split('-').map(Number);
    const [aH, mH] = claveActual.split('-').map(Number);
    let guardia = 0;
    while ((aa < aH || (aa === aH && mm <= mH)) && guardia < 240) {
      balanceAcumulado += balanceDe(`${aa}-${String(mm).padStart(2, '0')}`);
      mm++;
      if (mm > 12) {
        mm = 1;
        aa++;
      }
      guardia++;
    }
  }
  const saldoTotal = balanceAcumulado + ajustes;

  const guardadoArr = finance.guardado || [];
  const totalGuardado = guardadoArr.reduce((a, m) => a + m.monto, 0);
  const disponible = saldoTotal - totalGuardado;

  const moverGuardado = (signo) => {
    const n = Math.round(parseFloat(String(montoG).replace(',', '.')) || 0);
    if (n <= 0) return;
    if (signo > 0 && n > disponible) {
      setAvisoG(
        `No te alcanza el disponible (${fmtPlata(
          disponible
        )}) para guardar eso.`
      );
      return;
    }
    if (signo < 0 && n > totalGuardado) {
      setAvisoG(`Solo tenés ${fmtPlata(totalGuardado)} ahorrados.`);
      return;
    }
    const mov = {
      id: 'g' + Date.now(),
      fecha: hoyISO(),
      monto: n * signo,
      nota: notaG.trim(),
    };
    onChange({ ...finance, guardado: [mov, ...guardadoArr] });
    setMontoG('');
    setNotaG('');
    setAvisoG('');
  };
  const etiquetaPrimera = (() => {
    const [a, m] = primeraClave.split('-').map(Number);
    return `${MESES[m - 1].toLowerCase()} ${a}`;
  })();

  const mover = (delta) => {
    let m = mes + delta;
    let a = anio;
    if (m < 0) {
      m = 11;
      a--;
    }
    if (m > 11) {
      m = 0;
      a++;
    }
    setMes(m);
    setAnio(a);
  };

  const agregarMovimiento = () => {
    const n = parseFloat(String(monto).replace(',', '.'));
    if (!concepto.trim() || !n || n <= 0) return;
    const nuevo = {
      id: 'f' + Date.now(),
      tipo,
      concepto: concepto.trim(),
      monto: Math.round(n),
      cat: tipo === 'gasto' ? cat : null,
    };
    if (esFijo) {
      onChange({ ...finance, fijos: [...fijos, nuevo] });
    } else {
      onChange({
        ...finance,
        movimientos: {
          ...(finance.movimientos || {}),
          [key]: [...movsMes, nuevo],
        },
      });
    }
    setConcepto('');
    setMonto('');
  };

  const borrarItem = (item) => {
    if (item.fijo) {
      onChange({ ...finance, fijos: fijos.filter((f) => f.id !== item.id) });
    } else {
      onChange({
        ...finance,
        movimientos: {
          ...(finance.movimientos || {}),
          [key]: movsMes.filter((m) => m.id !== item.id),
        },
      });
    }
    setConfirmando(null);
  };

  const moverAhorro = (signo) => {
    const n = parseFloat(String(montoAh).replace(',', '.'));
    if (!n || n <= 0) return;
    const mov = {
      id: 'a' + Date.now(),
      fecha: hoyISO(),
      monto: Math.round(n) * signo,
      nota: notaAh.trim(),
    };
    onChange({ ...finance, ahorros: [mov, ...ahorros] });
    setMontoAh('');
    setNotaAh('');
  };

  const cambiarMetaAhorro = (v) => {
    onChange({ ...finance, metaAhorro: v });
  };

  // Reinicios (con confirmación de dos toques)
  const [confirmandoReset, setConfirmandoReset] = useState(null);

  const pedirReset = (cual) => {
    setConfirmandoReset(cual);
    setTimeout(() => setConfirmandoReset((x) => (x === cual ? null : x)), 4000);
  };

  const vaciarMes = () => {
    onChange({
      ...finance,
      movimientos: { ...(finance.movimientos || {}), [key]: [] },
    });
    setConfirmandoReset(null);
  };

  const reiniciarTodo = () => {
    onChange({
      metaAhorro: 0,
      fijos: [],
      movimientos: {},
      ahorros: [],
      guardado: [],
    });
    setConfirmandoReset(null);
  };

  // Gastos por categoría del mes
  const porCategoria = CAT_GASTO.map((c) => ({
    ...c,
    total: items
      .filter((i) => i.tipo === 'gasto' && i.cat === c.id)
      .reduce((a, i) => a + i.monto, 0),
  }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);
  const maxCat = Math.max(...porCategoria.map((c) => c.total), 1);

  const ordenados = [...items].sort((a, b) => {
    if (a.tipo !== b.tipo) return a.tipo === 'ingreso' ? -1 : 1;
    if (!!a.fijo !== !!b.fijo) return a.fijo ? -1 : 1;
    return b.monto - a.monto;
  });

  return (
    <div className="ps-grid">
      {/* Resumen del mes */}
      <section className="ps-card">
        <div className="ps-mes-nav">
          <button
            className="ps-btn chico"
            onClick={() => mover(-1)}
            aria-label="Mes anterior"
          >
            ‹
          </button>
          <div>
            <div className="ps-tablero-anio">{anio}</div>
            <div className="ps-tablero-mes">{MESES[mes].toUpperCase()}</div>
          </div>
          <button
            className="ps-btn chico"
            onClick={() => mover(1)}
            aria-label="Mes siguiente"
          >
            ›
          </button>
        </div>
        <div className="ps-stats">
          <div className="ps-stat">
            <span className="ps-stat-num verde">{fmtPlata(ingresos)}</span>
            <span className="ps-stat-label">ingresos</span>
          </div>
          <div className="ps-stat">
            <span className="ps-stat-num rojo">{fmtPlata(gastos)}</span>
            <span className="ps-stat-label">gastos</span>
          </div>
          <div className="ps-stat">
            <span
              className={'ps-stat-num ' + (balance >= 0 ? 'verde' : 'rojo')}
            >
              {fmtPlata(balance)}
            </span>
            <span className="ps-stat-label">
              balance{ingresos > 0 ? ` · ${pctAhorro}% ahorrado` : ''}
            </span>
          </div>
        </div>

        <div className="ps-meta-ahorro">
          <span className="ps-nota sin-margen" style={{ flex: 'none' }}>
            Meta de ahorro del mes:{' '}
            <input
              className="ps-meta-input plata"
              type="number"
              min="0"
              value={meta}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                if (!isNaN(v) && v >= 0) cambiarMetaAhorro(v);
              }}
            />
          </span>
          {meta > 0 && (
            <div className="ps-ventana-barra fina">
              <div
                className={'ps-ventana-fill' + (pctMeta >= 100 ? ' verde' : '')}
                style={{ width: `${pctMeta}%` }}
              />
            </div>
          )}
          {meta > 0 && (
            <span className="ps-materia-hora-valor">
              {Math.round(pctMeta)}%
            </span>
          )}
        </div>
      </section>

      {/* Saldo total */}
      <section className="ps-card">
        <div className="ps-card-titulo">
          Saldo total · se actualiza con cada ingreso y gasto que cargues
        </div>
        <div
          className={'ps-ahorro-total ' + (saldoTotal >= 0 ? 'verde' : 'rojo')}
        >
          {fmtPlata(saldoTotal)}
        </div>
        <div className="ps-saldo-detalle">
          Balance acumulado desde {etiquetaPrimera}:{' '}
          <b className={balanceAcumulado >= 0 ? 'ps-verde' : 'ps-rojo'}>
            {fmtPlata(balanceAcumulado)}
          </b>
          {' · '}Ajustes manuales:{' '}
          <b className={ajustes >= 0 ? 'ps-verde' : 'ps-rojo'}>
            {fmtPlata(ajustes)}
          </b>
        </div>
        <div className="ps-stats margen-abajo-chico">
          <div className="ps-stat">
            <span className="ps-stat-num violeta">
              {fmtPlata(totalGuardado)}
            </span>
            <span className="ps-stat-label">ahorrado (apartado)</span>
          </div>
          <div className="ps-stat">
            <span
              className={'ps-stat-num ' + (disponible >= 0 ? 'verde' : 'rojo')}
            >
              {fmtPlata(disponible)}
            </span>
            <span className="ps-stat-label">disponible para gastar</span>
          </div>
        </div>
        <div className="ps-form-fila margen-abajo-chico">
          <input
            className="ps-input chico"
            type="number"
            min="0"
            placeholder="Monto"
            value={montoAh}
            onChange={(e) => setMontoAh(e.target.value)}
          />
          <input
            className="ps-input chico crecer"
            placeholder="Nota (ej: ahorros que ya tenía, gasto fuera de la app)"
            value={notaAh}
            onChange={(e) => setNotaAh(e.target.value)}
          />
          <button
            className="ps-btn chico primario"
            onClick={() => moverAhorro(1)}
          >
            ＋ Sumar
          </button>
          <button className="ps-btn chico" onClick={() => moverAhorro(-1)}>
            － Restar
          </button>
        </div>
        {ahorros.length > 0 && (
          <ul className="ps-lista">
            {ahorros.slice(0, 6).map((m) => (
              <li key={m.id} className="ps-item">
                <span
                  className={
                    'ps-plata-signo ' + (m.monto >= 0 ? 'verde' : 'rojo')
                  }
                >
                  {m.monto >= 0 ? '＋' : '－'}
                </span>
                <span className="ps-item-texto">
                  {fmtPlata(Math.abs(m.monto))}
                  {m.nota ? ` · ${m.nota}` : ''}
                </span>
                <span className="ps-clase-fecha">{m.fecha}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Ahorros */}
      <section className="ps-card">
        <div className="ps-card-titulo">
          Mis ahorros · plata apartada del disponible
        </div>
        <div className="ps-ahorro-total violeta">{fmtPlata(totalGuardado)}</div>
        <div className="ps-form-fila margen-abajo-chico">
          <input
            className="ps-input chico"
            type="number"
            min="0"
            placeholder="Monto"
            value={montoG}
            onChange={(e) => {
              setMontoG(e.target.value);
              setAvisoG('');
            }}
          />
          <input
            className="ps-input chico crecer"
            placeholder="Nota (ej: fondo para septiembre)"
            value={notaG}
            onChange={(e) => setNotaG(e.target.value)}
          />
          <button
            className="ps-btn chico primario"
            onClick={() => moverGuardado(1)}
          >
            Guardar
          </button>
          <button className="ps-btn chico" onClick={() => moverGuardado(-1)}>
            Sacar
          </button>
        </div>
        {avisoG && <div className="ps-aviso-rojo">{avisoG}</div>}
        {guardadoArr.length > 0 && (
          <ul className="ps-lista">
            {guardadoArr.slice(0, 6).map((m) => (
              <li key={m.id} className="ps-item">
                <span
                  className={
                    'ps-plata-signo ' + (m.monto >= 0 ? 'verde' : 'rojo')
                  }
                >
                  {m.monto >= 0 ? '＋' : '－'}
                </span>
                <span className="ps-item-texto">
                  {fmtPlata(Math.abs(m.monto))}
                  {m.nota ? ` · ${m.nota}` : ''}
                </span>
                <span className="ps-clase-fecha">{m.fecha}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Nuevo movimiento */}
      <section className="ps-card">
        <div className="ps-card-titulo">
          Nuevo movimiento de {MESES[mes].toLowerCase()}
        </div>
        <div className="ps-form-fila margen-abajo-chico">
          <button
            className={'ps-chip chico' + (tipo === 'ingreso' ? ' ok' : '')}
            onClick={() => setTipo('ingreso')}
          >
            ＋ Ingreso
          </button>
          <button
            className={'ps-chip chico' + (tipo === 'gasto' ? ' alta' : '')}
            onClick={() => setTipo('gasto')}
          >
            － Gasto
          </button>
          <button
            className={'ps-chip chico' + (esFijo ? ' ok' : '')}
            onClick={() => setEsFijo(!esFijo)}
            title="Se repite todos los meses (sueldo, alquiler, cuota...)"
          >
            ↻ Fijo mensual
          </button>
        </div>
        <div className="ps-form-fila margen-abajo-chico">
          <input
            className="ps-input chico crecer"
            placeholder={
              tipo === 'ingreso' ? 'Ej: Sueldo hospital' : 'Ej: Supermercado'
            }
            value={concepto}
            onChange={(e) => setConcepto(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && agregarMovimiento()}
          />
          <input
            className="ps-input chico"
            type="number"
            min="0"
            placeholder="Monto $"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && agregarMovimiento()}
          />
          <button className="ps-btn chico primario" onClick={agregarMovimiento}>
            Agregar
          </button>
        </div>
        {tipo === 'gasto' && (
          <div className="ps-select-grupo">
            {CAT_GASTO.map((c) => (
              <button
                key={c.id}
                className={'ps-chip chico' + (cat === c.id ? ' ok' : '')}
                onClick={() => setCat(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Movimientos del mes */}
      <section className="ps-card">
        <div className="ps-card-titulo">
          Movimientos de {MESES[mes].toLowerCase()}{' '}
          {esMesActual ? '(mes actual)' : ''}
        </div>
        {ordenados.length === 0 ? (
          <div className="ps-vacio">
            Sin movimientos este mes. Cargá tus ingresos y gastos arriba — los
            marcados como fijos aparecen todos los meses solos.
          </div>
        ) : (
          <ul className="ps-lista">
            {ordenados.map((item) => (
              <li key={item.id} className="ps-item">
                <span
                  className={
                    'ps-plata-signo ' +
                    (item.tipo === 'ingreso' ? 'verde' : 'rojo')
                  }
                >
                  {item.tipo === 'ingreso' ? '＋' : '－'}
                </span>
                <span className="ps-item-texto">
                  {item.concepto}
                  {item.fijo ? ' ↻' : ''}
                </span>
                {item.tipo === 'gasto' && item.cat && (
                  <span
                    className="ps-badge"
                    style={{
                      background:
                        (CAT_GASTO.find((c) => c.id === item.cat)?.hex ||
                          '#6B6C80') + '22',
                      color: CAT_GASTO.find((c) => c.id === item.cat)?.hex,
                    }}
                  >
                    {CAT_GASTO.find((c) => c.id === item.cat)?.label}
                  </span>
                )}
                <span
                  className={
                    'ps-plata-monto ' +
                    (item.tipo === 'ingreso' ? 'verde' : 'rojo')
                  }
                >
                  {fmtPlata(item.monto)}
                </span>
                {confirmando === item.id ? (
                  <button
                    className="ps-borrar confirmar"
                    onClick={() => borrarItem(item)}
                  >
                    {item.fijo ? '¿Borrar fijo?' : '¿Borrar?'}
                  </button>
                ) : (
                  <button
                    className="ps-borrar"
                    onClick={() => {
                      setConfirmando(item.id);
                      setTimeout(
                        () => setConfirmando((c) => (c === item.id ? null : c)),
                        3500
                      );
                    }}
                    aria-label={`Borrar ${item.concepto}`}
                  >
                    ×
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Gastos por categoría */}
      {porCategoria.length > 0 && (
        <section className="ps-card">
          <div className="ps-card-titulo">
            Gastos por categoría · {MESES[mes].toLowerCase()}
          </div>
          <div className="ps-pct-lista">
            {porCategoria.map((c) => (
              <div key={c.id} className="ps-pct-fila">
                <span className="ps-pct-nombre">{c.label}</span>
                <div className="ps-ventana-barra fina">
                  <div
                    className="ps-ventana-fill"
                    style={{
                      width: `${(c.total / maxCat) * 100}%`,
                      background: c.hex,
                    }}
                  />
                </div>
                <span className="ps-plata-cat">
                  {fmtPlata(c.total)}
                  {gastos > 0
                    ? ` · ${Math.round((c.total / gastos) * 100)}%`
                    : ''}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Reiniciar */}
      <section className="ps-card">
        <div className="ps-card-titulo">Reiniciar valores</div>
        <div className="ps-form-fila">
          {confirmandoReset === 'mes' ? (
            <button className="ps-btn chico peligro" onClick={vaciarMes}>
              ¿Seguro? Vaciar {MESES[mes].toLowerCase()}
            </button>
          ) : (
            <button className="ps-btn chico" onClick={() => pedirReset('mes')}>
              Vaciar {MESES[mes].toLowerCase()} {anio}
            </button>
          )}
          {confirmandoReset === 'todo' ? (
            <button className="ps-btn chico peligro" onClick={reiniciarTodo}>
              ¿Seguro? Borrar TODO
            </button>
          ) : (
            <button className="ps-btn chico" onClick={() => pedirReset('todo')}>
              Reiniciar todas las finanzas
            </button>
          )}
        </div>
        <div className="ps-nota">
          "Vaciar el mes" borra los movimientos variables del mes que estás
          viendo (los fijos ↻ no se tocan; para eliminarlos, borralos de la
          lista). "Reiniciar todas las finanzas" borra movimientos de todos los
          meses, fijos, ajustes, ahorros y la meta — el saldo vuelve a $ 0. Los
          botones piden confirmación con un segundo toque.
        </div>
      </section>
    </div>
  );
}

// ---------- Estilos ----------
function Estilos() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Archivo:wght@600;800&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;700&display=swap');

      .ps-root {
        --bg: #F3F4F8;
        --card: #FFFFFF;
        --ink: #17172B;
        --gris: #6B6C80;
        --linea: #E2E3EC;
        --violeta: #2563EB;
        --violeta-fill: #2563EB;
        --violeta-suave: #E7EEFC;
        --verde: #0E9F6E;
        --verde-suave: #E2F5EE;
        --ambar: #E8A33D;
        --grafico: #5B6B3A;
        min-height: 100vh;
        background: var(--bg);
        color: var(--ink);
        font-family: 'Inter', sans-serif;
        padding: 20px 16px 48px;
        max-width: 980px;
        margin: 0 auto;
      }
      .ps-cargando { padding: 60px 0; text-align: center; color: var(--gris); }

      /* ---------- Modo oscuro ---------- */
      .ps-root.oscuro {
        --bg: #131420;
        --card: #1C1E2B;
        --ink: #EDEEF6;
        --gris: #9C9EB3;
        --linea: #303345;
        --violeta: #7FA6F7;
        --violeta-fill: #3D6FE0;
        --violeta-suave: #223250;
        --verde: #2FBD8B;
        --verde-suave: #17392C;
        --ambar: #E5A94F;
        --grafico: #A3BD6E;
      }
      .ps-root.oscuro .ps-badge.facu { background: #1C3550; color: #84C0EF; }
      .ps-root.oscuro .ps-badge.trabajo { background: #3B2F16; color: #E9C27C; }
      .ps-root.oscuro .ps-chip.alta { background: #3B2F16; color: #E9C27C; border-color: #8A6A2B; }
      .ps-root.oscuro .ps-tick { background: var(--card); border-color: rgba(255,255,255,0.18); }
      .ps-root.oscuro .ps-th-dia, .ps-root.oscuro .ps-th-pct { filter: saturate(0.85); }
      .ps-root.oscuro .ps-estado.activo.est { background: #3B2F16; color: #E9C27C; border-color: #8A6A2B; }

      .ps-header-der { display: flex; align-items: center; gap: 10px; }
      .ps-tema {
        border: 1px solid var(--linea); background: var(--card); border-radius: 999px;
        width: 38px; height: 38px; cursor: pointer; font-size: 16px;
        display: flex; align-items: center; justify-content: center;
      }

      /* ---------- Facultad ---------- */
      .ps-proximos { display: grid; gap: 8px; }
      .ps-proximo {
        display: flex; justify-content: space-between; align-items: center; gap: 10px;
        background: var(--bg); border-radius: 12px; padding: 10px 12px;
      }
      .ps-proximo-titulo { font-size: 14px; font-weight: 600; }
      .ps-proximo-materia { font-size: 12px; color: var(--gris); }
      .ps-cuenta {
        font-family: 'JetBrains Mono', monospace; font-size: 12px; font-weight: 700;
        background: var(--violeta-suave); color: var(--violeta);
        border-radius: 999px; padding: 4px 10px; white-space: nowrap;
      }
      .ps-cuenta.urgente { background: #FBE4E4; color: #C43B3B; }
      .ps-root.oscuro .ps-cuenta.urgente { background: #46201F; color: #F09A9A; }
      .ps-cuenta.ok { background: var(--verde-suave); color: var(--verde); }

      .ps-materia-cabecera { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 8px; flex-wrap: wrap; }
      .ps-materia-nombre {
        border: none; background: none; cursor: pointer; padding: 0; color: var(--ink);
        font-family: 'Archivo', sans-serif; font-weight: 800; font-size: 18px; text-align: left;
      }
      .ps-materia-der { display: flex; align-items: center; gap: 8px; }
      .ps-materia-progreso { font-family: 'JetBrains Mono', monospace; font-size: 12px; font-weight: 700; color: var(--gris); }
      .ps-ventana-barra.margen-abajo { margin-bottom: 14px; }

      .ps-parciales { display: grid; gap: 6px; margin-bottom: 8px; }
      .ps-parcial { display: flex; align-items: center; gap: 10px; background: var(--bg); border-radius: 12px; padding: 8px 12px; }
      .ps-parcial.rendido .ps-parcial-titulo { text-decoration: line-through; color: var(--gris); }
      .ps-parcial-info { flex: 1; display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
      .ps-parcial-titulo { font-size: 13px; font-weight: 600; }
      .ps-parcial-fecha { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--gris); }

      .ps-clases { display: grid; gap: 8px; margin-top: 12px; }
      .ps-clase { display: flex; gap: 10px; align-items: flex-start; background: var(--bg); border-radius: 12px; padding: 10px 12px; flex-wrap: wrap; }
      .ps-clase-info { flex: 1; min-width: 180px; }
      .ps-clase-linea1 { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
      .ps-clase-nombre { font-size: 14px; font-weight: 600; }
      .ps-clase-fecha { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--gris); }
      .ps-clase-contenido { font-size: 12px; color: var(--gris); margin-top: 3px; }
      .ps-clase-der { display: flex; align-items: center; gap: 6px; }
      .ps-estado-grupo { display: flex; gap: 4px; flex-wrap: wrap; }
      .ps-estado {
        border: 1px solid var(--linea); background: var(--card); color: var(--gris);
        font-size: 11px; font-weight: 600; padding: 4px 9px; border-radius: 999px;
        cursor: pointer; font-family: inherit;
      }
      .ps-estado.activo.sin { background: var(--linea); color: var(--ink); border-color: var(--gris); }
      .ps-estado.activo.est { background: #FCF3E3; color: #9A6A1B; border-color: var(--ambar); }
      .ps-estado.activo.apr { background: var(--verde-suave); color: var(--verde); border-color: var(--verde); }
      .ps-estado:focus-visible { outline: 2px solid var(--violeta); outline-offset: 2px; }
      .ps-form-clase { margin-top: 10px; padding: 12px; background: var(--bg); border-radius: 12px; }
      .ps-form-clase .ps-form-fila { margin-bottom: 8px; }
      .ps-form-clase .ps-form-fila:last-child { margin-bottom: 0; }
      .ps-form-clase .ps-textarea { background: var(--card); margin-bottom: 8px; }
      .ps-form-clase .ps-input { background: var(--card); }
      .ps-agregar-parcial { margin-bottom: 4px; }

      .ps-header { display: flex; justify-content: space-between; align-items: end; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
      .ps-eyebrow { font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--violeta); font-weight: 700; }
      .ps-titulo { font-family: 'Archivo', sans-serif; font-weight: 800; font-size: 30px; margin: 2px 0 0; letter-spacing: -0.02em; }
      .ps-fecha { color: var(--gris); font-size: 13px; text-transform: capitalize; }

      .ps-tabs { display: flex; gap: 6px; margin-bottom: 18px; flex-wrap: wrap; }
      .ps-tab {
        border: 1px solid var(--linea); background: var(--card); color: var(--gris);
        padding: 8px 14px; border-radius: 999px; font-size: 14px; font-weight: 600;
        cursor: pointer; font-family: inherit;
      }
      .ps-tab.activa { background: var(--violeta-fill); border-color: var(--violeta-fill); color: #fff; }
      .ps-tab:focus-visible, .ps-btn:focus-visible, .ps-chip:focus-visible,
      .ps-celda:focus-visible, .ps-check:focus-visible, .ps-tick:focus-visible, .ps-mover:focus-visible {
        outline: 2px solid var(--violeta); outline-offset: 2px;
      }

      .ps-grid { display: grid; gap: 14px; }
      .ps-grid > * { min-width: 0; max-width: 100%; }
      .ps-root { overflow-x: hidden; }
      .ps-tablero-scroll, .ps-grafico-scroll, .ps-gcal-scroll { max-width: 100%; }
      .ps-card { background: var(--card); border: 1px solid var(--linea); border-radius: 16px; padding: 18px; }
      .ps-card-titulo { font-size: 13px; font-weight: 600; color: var(--gris); margin-bottom: 12px; }
      .ps-card-titulo.centrado { text-align: center; }

      /* Barras de progreso */
      .ps-ventana-barra { position: relative; height: 14px; background: var(--violeta-suave); border-radius: 999px; overflow: visible; flex: 1; }
      .ps-ventana-fill { height: 100%; background: var(--violeta-fill); border-radius: 999px; transition: width 0.6s ease; }
      .ps-ventana-fill.verde { background: var(--verde); }
      .ps-ventana-marca {
        position: absolute; top: -4px; width: 4px; height: 22px; background: var(--ink);
        border-radius: 2px; transform: translateX(-50%);
      }
      .ps-ventana-estado { margin-top: 10px; font-size: 14px; font-weight: 500; }

      /* Horas de estudio */
      .ps-meta-input {
        width: 46px; border: 1px solid var(--linea); border-radius: 6px; padding: 2px 4px;
        font-family: 'JetBrains Mono', monospace; font-size: 12px; font-weight: 700; text-align: center;
        background: var(--bg); color: var(--ink);
      }
      .ps-horas-fila { display: flex; align-items: center; gap: 14px; margin-bottom: 14px; }
      .ps-horas-num { font-family: 'JetBrains Mono', monospace; font-size: 26px; font-weight: 700; white-space: nowrap; }
      .ps-horas-num span { font-size: 14px; color: var(--gris); font-weight: 500; }
      .ps-horas-barra { flex: 1; }
      .ps-mini-dias { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; margin-bottom: 12px; }
      .ps-mini-dia { text-align: center; }
      .ps-mini-barra-cont { height: 48px; display: flex; align-items: flex-end; justify-content: center; }
      .ps-mini-barra { width: 60%; max-width: 26px; background: var(--violeta-suave); border-radius: 6px 6px 3px 3px; }
      .ps-mini-barra.hoy { background: var(--violeta-fill); }
      .ps-mini-label { display: block; font-size: 11px; font-weight: 600; color: var(--gris); margin-top: 4px; }
      .ps-mini-label.hoy { color: var(--violeta); }
      .ps-mini-valor { display: block; font-size: 10px; color: var(--gris); font-family: 'JetBrains Mono', monospace; }
      .ps-horas-acciones { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

      /* Pomodoro */
      .ps-pomo { text-align: center; }
      .ps-pomo-reloj { font-family: 'JetBrains Mono', monospace; font-size: 56px; font-weight: 700; letter-spacing: 0.02em; margin: 6px 0 14px; }
      .ps-pomo-botones { display: flex; gap: 10px; justify-content: center; }
      .ps-modo-grupo { display: flex; gap: 6px; justify-content: center; margin-bottom: 4px; }
      .ps-modo-grupo .ps-chip:disabled { opacity: 0.55; cursor: default; }
      .ps-pomo-materias { display: flex; gap: 6px; justify-content: center; flex-wrap: wrap; margin-bottom: 14px; }

      .ps-pomo-config { font-size: 13px; color: var(--gris); margin-bottom: 12px; }

      /* Agenda */
      .ps-agenda-controles { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; }
      .ps-agenda-nav { display: flex; align-items: center; gap: 8px; }
      .ps-agenda-titulo { font-family: 'Archivo', sans-serif; font-weight: 800; font-size: 16px; min-width: 130px; text-align: center; }
      .ps-cal-cabecera {
        display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px;
        font-size: 11px; font-weight: 600; color: var(--gris); text-align: center; margin-bottom: 6px;
      }
      .ps-agenda-grilla { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; }
      .ps-agenda-dia {
        aspect-ratio: 1; border-radius: 10px; border: 1px solid var(--linea); background: var(--bg);
        cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 3px; padding: 2px; font-family: inherit;
      }
      .ps-agenda-num { font-family: 'JetBrains Mono', monospace; font-size: 13px; font-weight: 600; color: var(--ink); }
      .ps-agenda-dia.hoy { border: 2px solid var(--violeta); }
      .ps-agenda-dia.sel { background: var(--violeta-suave); border-color: var(--violeta); }
      .ps-agenda-dia:focus-visible { outline: 2px solid var(--violeta); outline-offset: 2px; }
      .ps-agenda-puntos { display: flex; gap: 2px; align-items: center; min-height: 8px; }
      .ps-punto { width: 6px; height: 6px; border-radius: 999px; background: var(--violeta); }
      .ps-punto.parcial { background: #C43B3B; }
      .ps-punto-mas { font-size: 8px; color: var(--gris); font-family: 'JetBrains Mono', monospace; }

      .ps-semana-lista { display: grid; gap: 8px; }
      .ps-semana-dia { display: flex; gap: 12px; align-items: flex-start; padding: 8px 10px; border-radius: 12px; background: var(--bg); }
      .ps-semana-dia.hoy { outline: 2px solid var(--violeta); outline-offset: -2px; }
      .ps-semana-fecha {
        border: none; background: none; cursor: pointer; text-align: center; padding: 2px 6px;
        border-radius: 8px; min-width: 42px; font-family: inherit;
      }
      .ps-semana-fecha.sel { background: var(--violeta-suave); }
      .ps-semana-nombre { display: block; font-size: 10px; font-weight: 700; color: var(--gris); }
      .ps-semana-num { display: block; font-family: 'JetBrains Mono', monospace; font-size: 17px; font-weight: 700; color: var(--ink); }
      .ps-semana-eventos { flex: 1; display: flex; flex-direction: column; gap: 4px; padding-top: 3px; }
      .ps-semana-libre { color: var(--gris); font-size: 13px; }
      .ps-evento-chip {
        font-size: 12px; background: var(--violeta-suave); color: var(--ink);
        border-radius: 8px; padding: 4px 8px; align-self: flex-start;
      }
      .ps-evento-chip-hora { font-family: 'JetBrains Mono', monospace; font-weight: 700; color: var(--violeta); }
      .ps-evento-chip.parcial { background: #FBE4E4; color: #8E2A2A; }
      .ps-root.oscuro .ps-evento-chip.parcial { background: #46201F; color: #F0A5A5; }
      .ps-evento-hora {
        font-family: 'JetBrains Mono', monospace; font-size: 11px; font-weight: 700;
        color: var(--violeta); min-width: 74px;
      }
      .ps-hora-label { font-size: 13px; color: var(--gris); display: flex; align-items: center; gap: 6px; }
      .ps-card-titulo.estilo-capital { text-transform: capitalize; }

      /* Horas por materia */
      .ps-materias-horas { display: grid; gap: 12px; }
      .ps-materia-hora-cabecera { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-bottom: 6px; flex-wrap: wrap; }
      .ps-materia-hora-nombre { font-size: 14px; font-weight: 600; }
      .ps-materia-hora-valor { font-family: 'JetBrains Mono', monospace; font-size: 12px; font-weight: 700; color: var(--gris); }
      .ps-materia-hora-fila { display: flex; align-items: center; gap: 8px; }
      .ps-btn.mini { padding: 4px 9px; font-size: 12px; }
      .ps-btn {
        border: 1px solid var(--linea); background: var(--card); color: var(--ink);
        padding: 10px 20px; border-radius: 10px; font-weight: 600; font-size: 14px; cursor: pointer; font-family: inherit;
      }
      .ps-btn.primario { background: var(--violeta-fill); border-color: var(--violeta-fill); color: #fff; }
      .ps-btn.chico { padding: 6px 12px; font-size: 13px; }

      /* Stats */
      .ps-stats { display: flex; gap: 10px; }
      .ps-stat { flex: 1; background: var(--bg); border-radius: 12px; padding: 12px; text-align: center; }
      .ps-stat-num { display: block; font-family: 'JetBrains Mono', monospace; font-size: 22px; font-weight: 700; }
      .ps-stat-sub { font-size: 13px; color: var(--gris); }
      .ps-stat-label { font-size: 12px; color: var(--gris); }

      /* Chips */
      .ps-chips { display: flex; flex-wrap: wrap; gap: 8px; }
      .ps-chip {
        border: 1px solid var(--linea); background: var(--card); padding: 9px 14px;
        border-radius: 999px; font-size: 14px; font-weight: 500; cursor: pointer; font-family: inherit; color: var(--ink);
      }
      .ps-chip.ok { background: var(--verde-suave); border-color: var(--verde); color: var(--verde); font-weight: 600; }
      .ps-chip.alta { background: #FCF3E3; border-color: var(--ambar); color: #9A6A1B; font-weight: 600; }
      .ps-chip.chico { padding: 6px 12px; font-size: 13px; }

      /* Listas simples */
      .ps-lista { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
      .ps-item { display: flex; align-items: center; gap: 10px; padding: 10px 12px; background: var(--bg); border-radius: 12px; }
      .ps-item-texto { flex: 1; font-size: 14px; }
      .ps-encurso { color: var(--ambar); }
      .ps-estrella { color: var(--ambar); }
      .ps-check {
        width: 24px; height: 24px; min-width: 24px; border-radius: 8px; border: 2px solid var(--linea);
        background: var(--card); cursor: pointer; color: #fff; font-size: 13px; font-weight: 700;
        display: flex; align-items: center; justify-content: center; font-family: inherit;
      }
      .ps-check.ok { background: var(--verde); border-color: var(--verde); }
      .ps-check.grande { width: 32px; height: 32px; min-width: 32px; border-radius: 10px; color: var(--gris); }
      .ps-check.grande.ok { color: #fff; }
      .ps-badge { font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 999px; white-space: nowrap; }
      .ps-badge.csharp { background: var(--violeta-suave); color: var(--violeta); }
      .ps-badge.facu { background: #E3F0FB; color: #1D6FB8; }
      .ps-badge.trabajo { background: #FCF3E3; color: #9A6A1B; }
      .ps-badge.personal { background: var(--verde-suave); color: var(--verde); }
      .ps-borrar { border: none; background: none; color: var(--gris); font-size: 18px; cursor: pointer; padding: 0 4px; }
      .ps-vacio { color: var(--gris); font-size: 14px; padding: 8px 0; }
      .ps-vacio.chico { font-size: 13px; }

      /* Formulario */
      .ps-input {
        width: 100%; box-sizing: border-box; border: 1px solid var(--linea); border-radius: 10px;
        padding: 11px 14px; font-size: 14px; font-family: inherit; margin-bottom: 10px; background: var(--bg);
      }
      .ps-input.chico { padding: 6px 10px; margin: 0; font-size: 13px; width: auto; }
      .ps-input.crecer { flex: 1; min-width: 160px; }
      .ps-textarea {
        width: 100%; box-sizing: border-box; border: 1px solid var(--linea); border-radius: 10px;
        padding: 11px 14px; font-size: 14px; font-family: inherit; margin-bottom: 12px; background: var(--bg);
        resize: vertical;
      }
      .ps-label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; }
      .ps-form-fila { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
      .ps-select-grupo { display: flex; flex-wrap: wrap; gap: 6px; }
      .ps-select-grupo.margen { margin-bottom: 12px; }
      .ps-confirmacion { color: var(--verde); font-weight: 600; font-size: 14px; }

      /* Kanban */
      .ps-kanban { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; align-items: start; }
      .ps-col { padding: 14px; }
      .ps-col-todo { border-top: 4px solid var(--ambar); }
      .ps-col-doing { border-top: 4px solid var(--violeta); }
      .ps-col-done { border-top: 4px solid var(--verde); }
      .ps-col-cabecera { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
      .ps-col-titulo { font-size: 13px; font-weight: 700; letter-spacing: 0.03em; }
      .ps-col-contador {
        font-family: 'JetBrains Mono', monospace; font-size: 12px; font-weight: 700;
        background: var(--bg); border-radius: 999px; padding: 2px 9px; color: var(--gris);
      }
      .ps-col-tarjetas { display: grid; gap: 8px; }
      .ps-tarjeta { background: var(--bg); border-radius: 12px; padding: 10px 12px; }
      .ps-tarjeta.hecha .ps-tarjeta-texto { text-decoration: line-through; color: var(--gris); }
      .ps-tarjeta-texto { font-size: 14px; margin-bottom: 8px; }
      .ps-tarjeta-pie { display: flex; justify-content: space-between; align-items: center; gap: 6px; flex-wrap: wrap; }
      .ps-tarjeta-acciones { display: flex; align-items: center; gap: 2px; }
      .ps-mover {
        border: 1px solid var(--linea); background: var(--card); color: var(--ink);
        width: 26px; height: 26px; border-radius: 8px; cursor: pointer; font-size: 13px; font-weight: 700;
        display: flex; align-items: center; justify-content: center;
      }
      .ps-mover.avanzar { background: var(--violeta-fill); border-color: var(--violeta-fill); color: #fff; }

      /* Gráfico mensual */
      .ps-lema { text-align: center; font-size: 12px; font-style: italic; color: var(--gris); letter-spacing: 0.06em; text-transform: uppercase; }
      .ps-lema.arriba { margin-bottom: 4px; }
      .ps-grafico-scroll { overflow-x: auto; }

      /* Tablero mensual */
      .ps-mes-nav { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
      .ps-tablero-anio { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: var(--gris); text-align: center; }
      .ps-tablero-mes { font-family: 'Archivo', sans-serif; font-weight: 800; font-size: 26px; text-align: center; letter-spacing: 0.02em; }

      .ps-tablero-card { padding: 14px; }
      .ps-tablero-scroll { overflow-x: auto; }
      .ps-tabla { border-collapse: separate; border-spacing: 2px; font-size: 12px; }
      .ps-th-fijo, .ps-td-fijo {
        position: sticky; left: 0; background: var(--card); z-index: 2;
        min-width: 150px; max-width: 190px; text-align: left; padding: 4px 8px 4px 2px;
      }
      .ps-th-habitos { font-size: 11px; font-weight: 700; color: var(--gris); letter-spacing: 0.06em; vertical-align: bottom; }
      .ps-th-vacio { background: var(--card); }
      .ps-th-obj, .ps-td-obj { min-width: 58px; text-align: center; font-size: 10px; font-weight: 700; color: var(--gris); }
      .ps-frec-sufijo { display: block; font-size: 8px; color: var(--gris); font-weight: 600; margin-top: 2px; }
      .ps-th-semana { padding: 5px 4px; font-size: 11px; font-weight: 700; letter-spacing: 0.05em; border-radius: 6px; }
      .ps-th-pct { padding: 3px 2px; font-size: 9px; font-weight: 600; border-radius: 4px; min-width: 26px; }
      .ps-th-dia { padding: 3px 2px; border-radius: 4px; min-width: 26px; }
      .ps-th-dia.hoy { outline: 2px solid var(--ink); outline-offset: -2px; }
      .ps-th-dia-nombre { display: block; font-size: 8px; font-weight: 600; }
      .ps-th-dia-num { display: block; font-family: 'JetBrains Mono', monospace; font-size: 12px; font-weight: 700; }
      .ps-td-nombre { display: flex; align-items: center; justify-content: space-between; gap: 4px; }
      .ps-nombre-btn { border: none; background: none; font: inherit; font-size: 13px; font-weight: 500; text-align: left; cursor: pointer; padding: 0; color: var(--ink); }
      .ps-td-celda { padding: 1px; border-radius: 5px; text-align: center; }
      .ps-tick {
        width: 24px; height: 24px; border-radius: 6px; border: 1.5px solid rgba(0,0,0,0.15);
        background: #fff; cursor: pointer; color: #fff; font-size: 12px; font-weight: 700;
        display: inline-flex; align-items: center; justify-content: center; font-family: inherit;
      }
      .ps-tick.futuro { opacity: 0.3; cursor: default; }
      .ps-td-hechas {
        min-width: 56px; text-align: center; font-family: 'JetBrains Mono', monospace;
        font-size: 13px; font-weight: 700;
      }
      .ps-td-hechas-meta { font-size: 10px; color: var(--gris); font-weight: 500; }
      .ps-tf-label { font-size: 10px; font-weight: 700; color: var(--gris); letter-spacing: 0.05em; }
      .ps-tf-valor { text-align: center; font-family: 'JetBrains Mono', monospace; font-size: 12px; padding: 3px 0; }
      .ps-tf-valor.gris { color: var(--gris); }
      .ps-tf-dona { text-align: center; padding-top: 6px; }
      .ps-agregar-habito { margin-top: 12px; }

      /* Tabla semanal de hábitos */
      .ps-habitos-tabla { display: grid; gap: 6px; overflow-x: auto; }
      .ps-habitos-fila { display: grid; grid-template-columns: minmax(110px, 1fr) repeat(7, 34px) 56px; gap: 6px; align-items: center; }
      .ps-habitos-fila.cabecera { color: var(--gris); font-size: 11px; }
      .ps-habitos-dia { text-align: center; font-weight: 600; }
      .ps-habitos-dia span { display: block; font-weight: 400; }
      .ps-habitos-nombre { font-size: 13px; font-weight: 500; overflow: hidden; }
      .ps-celda { width: 34px; height: 34px; border-radius: 9px; border: 1px solid var(--linea); background: var(--bg); cursor: pointer; }
      .ps-celda.ok { background: var(--verde); border-color: var(--verde); }
      .ps-habitos-racha { font-size: 12px; text-align: center; color: var(--gris); }
      .ps-habitos-racha.num { font-family: 'JetBrains Mono', monospace; font-weight: 700; color: var(--ink); }
      .ps-nota { margin-top: 10px; font-size: 12px; color: var(--gris); }
      .ps-nota.sin-margen { margin: 0; flex: 1; min-width: 160px; }

      /* Ruta */
      .ps-ruta-header { display: flex; gap: 20px; align-items: center; flex-wrap: wrap; }
      .ps-ruta-countdown { display: flex; align-items: center; gap: 10px; }
      .ps-ruta-dias { font-family: 'JetBrains Mono', monospace; font-size: 48px; font-weight: 700; color: var(--violeta); }
      .ps-ruta-label { font-size: 12px; color: var(--gris); line-height: 1.4; }
      .ps-ruta-progreso { flex: 1; min-width: 200px; }
      .ps-hitos { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; }
      .ps-hito { display: flex; gap: 14px; align-items: flex-start; }
      .ps-hito.hecho .ps-hito-titulo { color: var(--gris); text-decoration: line-through; }
      .ps-hito-titulo { font-weight: 600; font-size: 15px; }
      .ps-hito-desc { font-size: 13px; color: var(--gris); margin-top: 2px; }

      /* Revisiones anteriores */
      .ps-revs { display: grid; gap: 12px; }
      .ps-rev { background: var(--bg); border-radius: 12px; padding: 12px 14px; }
      .ps-rev-cabecera { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
      .ps-rev-semana { font-weight: 600; font-size: 13px; }
      .ps-rev-stats { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--gris); }
      .ps-rev-linea { font-size: 13px; margin-top: 4px; color: var(--ink); }
      .ps-rev-linea b { font-weight: 600; }

      /* Agenda estilo Google Calendar */
      .ps-gcal-scroll { overflow-x: auto; margin-top: 10px; }
      .ps-gcal {
        display: grid;
        grid-template-columns: 48px repeat(7, minmax(118px, 1fr));
        border: 1px solid var(--linea); border-radius: 12px; overflow: hidden;
        min-width: 880px;
      }
      .ps-gcal-esquina { background: var(--bg); border-bottom: 1px solid var(--linea); }
      .ps-gcal-dia-head {
        background: var(--bg); border-bottom: 1px solid var(--linea); border-left: 1px solid var(--linea);
        text-align: center; padding: 7px 4px 6px; display: flex; flex-direction: column; align-items: center; gap: 2px;
      }
      .ps-gcal-dia-head.hoy .ps-gcal-dia-num { background: var(--violeta-fill); color: #fff; }
      .ps-gcal-dia-nombre { font-size: 10px; font-weight: 700; color: var(--gris); letter-spacing: 0.06em; }
      .ps-gcal-dia-num {
        font-family: 'JetBrains Mono', monospace; font-size: 15px; font-weight: 700;
        width: 28px; height: 28px; border-radius: 999px; display: flex; align-items: center; justify-content: center;
      }
      .ps-gcal-parcial {
        font-size: 8px; font-weight: 800; letter-spacing: 0.05em; border-radius: 999px; padding: 2px 7px;
        background: #FBE4E4; color: #C43B3B;
      }
      .ps-gcal-parcial.ok { background: var(--verde-suave); color: var(--verde); }
      .ps-root.oscuro .ps-gcal-parcial { background: #46201F; color: #F09A9A; }
      .ps-root.oscuro .ps-gcal-parcial.ok { background: var(--verde-suave); color: var(--verde); }

      .ps-gcal-gutter { position: relative; background: var(--bg); }
      .ps-gcal-hora {
        box-sizing: border-box; border-top: 1px solid var(--linea);
        font-family: 'JetBrains Mono', monospace; font-size: 9px; color: var(--gris);
        text-align: right; padding: 2px 5px 0 0;
      }
      .ps-gcal-col { position: relative; border-left: 1px solid var(--linea); }
      .ps-gcal-col.hoy { background: color-mix(in srgb, var(--violeta) 4%, transparent); }
      .ps-gcal-slot {
        display: block; width: 100%; box-sizing: border-box; border: none;
        border-top: 1px solid var(--linea); background: transparent; cursor: pointer; padding: 0;
      }
      .ps-gcal-slot:hover { background: var(--violeta-suave); }
      .ps-gcal-slot:focus-visible { outline: 2px solid var(--violeta); outline-offset: -2px; }
      .ps-gcal-evento {
        position: absolute; right: 2px; border: none; border-radius: 8px; cursor: grab;
        color: #fff; text-align: left; padding: 3px 6px; overflow: hidden;
        box-shadow: 0 1px 3px rgba(0,0,0,0.25); font-family: inherit;
        touch-action: none; user-select: none;
      }
      .ps-gcal-evento.origen { opacity: 0.35; }
      .ps-gcal-evento.fantasma {
        pointer-events: none; opacity: 0.92; box-shadow: 0 4px 14px rgba(0,0,0,0.35);
        outline: 2px dashed rgba(255,255,255,0.7); outline-offset: -2px;
      }
      .ps-gcal.arrastrando { user-select: none; cursor: grabbing; }
      .ps-gcal.arrastrando .ps-gcal-evento { cursor: grabbing; }
      .ps-gcal.arrastrando .ps-gcal-slot:hover { background: transparent; }
      .ps-gcal-estirar {
        position: absolute; left: 0; right: 0; bottom: 0; height: 8px; cursor: ns-resize;
        touch-action: none;
      }
      .ps-gcal-estirar::after {
        content: ""; position: absolute; left: 50%; bottom: 2px; transform: translateX(-50%);
        width: 22px; height: 3px; border-radius: 999px; background: rgba(255,255,255,0.55);
      }
      .ps-gcal-evento-hora { display: block; font-family: 'JetBrains Mono', monospace; font-size: 9px; opacity: 0.9; }
      .ps-gcal-evento-titulo { display: block; font-size: 11px; font-weight: 600; line-height: 1.25; }
      .ps-gcal-linea { position: absolute; left: 0; right: 0; height: 2px; background: #E14D4D; z-index: 6; pointer-events: none; }
      .ps-gcal-linea-punto {
        position: absolute; left: -4px; top: -3px; width: 8px; height: 8px;
        border-radius: 999px; background: #E14D4D;
      }

      .ps-dia-chip {
        width: 34px; height: 34px; border-radius: 999px; border: 1px solid var(--linea);
        background: var(--card); color: var(--gris); font-weight: 700; font-size: 12px; cursor: pointer; font-family: inherit;
      }
      .ps-dia-chip.ok { background: var(--violeta-fill); border-color: var(--violeta-fill); color: #fff; }
      .ps-swatch { width: 28px; height: 28px; border-radius: 999px; border: 2px solid transparent; cursor: pointer; }
      .ps-swatch.sel { border-color: var(--ink); box-shadow: 0 0 0 2px var(--card) inset; }
      .ps-duracion { font-family: 'JetBrains Mono', monospace; font-size: 12px; font-weight: 700; color: var(--verde); }
      .ps-duracion.error { color: #C43B3B; }
      .ps-root.oscuro .ps-duracion.error { color: #F09A9A; }
      .ps-btn.deshabilitado { opacity: 0.5; cursor: default; }
      .ps-btn.peligro { background: #C43B3B; border-color: #C43B3B; color: #fff; }
      .ps-borrar.confirmar {
        color: #C43B3B; font-size: 12px; font-weight: 700; white-space: nowrap;
        border: 1px solid #C43B3B; border-radius: 999px; padding: 2px 9px;
      }
      .ps-root.oscuro .ps-borrar.confirmar { color: #F09A9A; border-color: #F09A9A; }
      .ps-confirmar-card { border-color: #C43B3B; }
      .ps-confirmar-detalle { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
      .ps-confirmar-color { width: 14px; height: 14px; min-width: 14px; border-radius: 5px; }
      .ps-confirmar-titulo { font-weight: 600; font-size: 14px; }
      .ps-confirmar-info { font-size: 12px; color: var(--gris); font-family: 'JetBrains Mono', monospace; }
      .ps-pegando-banner {
        display: flex; align-items: center; justify-content: space-between; gap: 12px;
        border-color: var(--violeta); background: var(--violeta-suave); flex-wrap: wrap;
      }
      .ps-pegando-texto { font-size: 14px; }
      .ps-gcal.pegando .ps-gcal-slot { cursor: copy; }
      .ps-gcal.pegando .ps-gcal-slot:hover { background: var(--verde-suave); }

      /* Finanzas */
      .ps-stat-num.verde { color: var(--verde); }
      .ps-stat-num.rojo { color: #C43B3B; }
      .ps-root.oscuro .ps-stat-num.rojo { color: #F09A9A; }
      .ps-meta-ahorro { display: flex; align-items: center; gap: 10px; margin-top: 14px; flex-wrap: wrap; }
      .ps-meta-input.plata { width: 90px; }
      .ps-ahorro-total { font-family: 'JetBrains Mono', monospace; font-size: 34px; font-weight: 700; margin-bottom: 12px; }
      .ps-ahorro-total.verde { color: var(--verde); }
      .ps-ahorro-total.rojo { color: #C43B3B; }
      .ps-plata-signo { font-weight: 800; font-size: 14px; min-width: 18px; text-align: center; }
      .ps-plata-signo.verde, .ps-plata-monto.verde { color: var(--verde); }
      .ps-plata-signo.rojo, .ps-plata-monto.rojo { color: #C43B3B; }
      .ps-root.oscuro .ps-plata-signo.rojo, .ps-root.oscuro .ps-plata-monto.rojo, .ps-root.oscuro .ps-ahorro-total.rojo { color: #F09A9A; }
      .ps-plata-monto { font-family: 'JetBrains Mono', monospace; font-size: 13px; font-weight: 700; white-space: nowrap; }
      .ps-plata-cat { font-family: 'JetBrains Mono', monospace; font-size: 11px; font-weight: 700; color: var(--gris); white-space: nowrap; min-width: 110px; text-align: right; }
      .ps-saldo-detalle { font-size: 13px; color: var(--gris); margin: -4px 0 12px; }
      .ps-saldo-detalle b { font-family: 'JetBrains Mono', monospace; font-weight: 700; }
      .ps-verde { color: var(--verde); }
      .ps-rojo { color: #C43B3B; }
      .ps-root.oscuro .ps-rojo { color: #F09A9A; }
      .ps-stat-num.violeta, .ps-ahorro-total.violeta { color: var(--violeta); }
      .ps-aviso-rojo { font-size: 13px; font-weight: 600; color: #C43B3B; margin-bottom: 10px; }
      .ps-root.oscuro .ps-aviso-rojo { color: #F09A9A; }
      .ps-stats.margen-abajo-chico { margin-top: 12px; }
      .ps-margen-abajo-chico, .ps-form-fila.margen-abajo-chico { margin-bottom: 10px; }

      @media (prefers-reduced-motion: reduce) {
        .ps-ventana-fill { transition: none; }
      }
      @media (max-width: 720px) {
        .ps-kanban { grid-template-columns: 1fr; }
      }
      @media (max-width: 480px) {
        .ps-titulo { font-size: 24px; }
        .ps-pomo-reloj { font-size: 44px; }
        .ps-stats { flex-direction: column; }
        .ps-horas-fila { flex-direction: column; align-items: stretch; gap: 8px; }
        .ps-th-fijo, .ps-td-fijo { min-width: 110px; }
      }
    `}</style>
  );
}
