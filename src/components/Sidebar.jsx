// Seis secciones; las que juntan dos pantallas muestran pestañas arriba.
export const GRUPOS = [
  { id: 'inicio', ico: '☀️', label: 'Inicio', tabs: [['inicio', '☀️ Mi día'], ['metas', '🎯 Metas']] },
  { id: 'habitos', ico: '🔥', label: 'Hábitos', tabs: [['habitos', 'Hábitos']] },
  { id: 'agenda', ico: '✅', label: 'Agenda', tabs: [['tareas', '✅ Tareas'], ['calendario', '📅 Calendario']] },
  { id: 'salud', ico: '💪', label: 'Salud', tabs: [['nutricion', '🍽️ Nutrición'], ['fisico', '🏋️ Físico']] },
  { id: 'estudio', ico: '📚', label: 'Estudio', tabs: [['pomodoro', '⏱️ Pomodoro'], ['facu', '🎓 Facultad']] },
  { id: 'finanzas', ico: '💰', label: 'Finanzas', tabs: [['finanzas', 'Finanzas']] },
];

export const grupoDeTab = (tab) => GRUPOS.find((g) => g.tabs.some(([t]) => t === tab));

export default function Sidebar({ tab, setTab, oscuro, cambiarTema, abrirImportar }) {
  const activo = grupoDeTab(tab)?.id;
  return (
    <aside className="sidebar">
      <div className="marca">Sistema<span>.</span>Productivo</div>
      <nav aria-label="Secciones">
        {GRUPOS.map((g) => (
          <button key={g.id} className={'nav-item' + (activo === g.id ? ' activo' : '')}
            aria-current={activo === g.id ? 'page' : undefined} onClick={() => setTab(g.tabs[0][0])}>
            <span aria-hidden="true" style={{ marginRight: 10 }}>{g.ico}</span>{g.label}
          </button>
        ))}
      </nav>
      <div className="pie">
        <button className="btn-tema" onClick={abrirImportar}>📥 Importar desde Claude</button>
        <button className="btn-tema" onClick={cambiarTema}>{oscuro ? 'Modo claro' : 'Modo oscuro'}</button>
        <button className="link-oculto" onClick={() => setTab('revision')}>Revisión semanal</button>
        <span>Sincronizado con Firebase</span>
      </div>
    </aside>
  );
}

// Celular: marca + modo oscuro + revisión arriba
export function BarraSuperior({ setTab, oscuro, cambiarTema, abrirImportar }) {
  return (
    <div className="barra-superior">
      <span className="marca-chica">Sistema<span>.</span>Productivo</span>
      <span className="fila" style={{ gap: 6 }}>
        <button className="btn-icono" aria-label="Importar desde Claude" onClick={abrirImportar}>📥</button>
        <button className="btn-icono" aria-label="Revisión semanal" onClick={() => setTab('revision')}>📋</button>
        <button className="btn-icono" aria-label={oscuro ? 'Modo claro' : 'Modo oscuro'} onClick={cambiarTema}>🌓</button>
      </span>
    </div>
  );
}

export function SubPestanas({ tab, setTab }) {
  const g = grupoDeTab(tab);
  if (!g || g.tabs.length < 2) return null;
  return (
    <div className="segmentos" role="tablist" style={{ alignSelf: 'flex-start' }}>
      {g.tabs.map(([id, l]) => (
        <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{l}</button>
      ))}
    </div>
  );
}

// Celular: barra fija abajo con las 6 secciones
export function BarraInferior({ tab, setTab }) {
  const activo = grupoDeTab(tab)?.id;
  return (
    <nav className="barra-inferior" aria-label="Secciones">
      {GRUPOS.map((g) => (
        <button key={g.id} className={activo === g.id ? 'on' : ''} aria-current={activo === g.id ? 'page' : undefined} onClick={() => setTab(g.tabs[0][0])}>
          <span aria-hidden="true" style={{ fontSize: 20 }}>{g.ico}</span>{g.label}
        </button>
      ))}
    </nav>
  );
}
