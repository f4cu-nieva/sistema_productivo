export const SECCIONES = [
  ['inicio', 'Inicio'],
  ['pomodoro', 'Pomodoro'],
  ['habitos', 'Hábitos'],
  ['metas', 'Metas'],
  ['tareas', 'Tareas'],
  ['calendario', 'Calendario'],
  ['facu', 'Facultad'],
  ['finanzas', 'Finanzas'],
];

export default function Sidebar({ tab, setTab, oscuro, cambiarTema }) {
  return (
    <aside className="sidebar">
      <div className="marca">Sistema<span>.</span>Productivo</div>
      <nav aria-label="Secciones">
        {SECCIONES.map(([id, label]) => (
          <button
            key={id}
            className={'nav-item' + (tab === id ? ' activo' : '')}
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      <div className="pie">
        <button className="btn-tema" onClick={cambiarTema}>
          {oscuro ? 'Modo claro' : 'Modo oscuro'}
        </button>
        <button className="link-oculto" onClick={() => setTab('revision')}>
          Revisión semanal
        </button>
        <span>Sincronizado con Firebase</span>
      </div>
    </aside>
  );
}
