import { useState } from 'react';
import { CATEGORIAS, ESTADOS_TAREA } from '../lib/util.js';

const COLOR_CAT = {
  csharp: ['#ede9fe', '#5b21b6'],
  facu: ['#dbeafe', '#1e40af'],
  trabajo: ['#ffedd5', '#9a3412'],
  personal: ['#dcfce7', '#166534'],
};

export default function Tareas({ data, act }) {
  const [texto, setTexto] = useState('');
  const [cat, setCat] = useState('csharp');
  const [pri, setPri] = useState('normal');

  const agregar = () => {
    act.agregarTarea(texto, cat, pri);
    setTexto('');
  };

  return (
    <>
      <h1>Tablero de tareas</h1>
      <section className="card">
        <h2 style={{ fontSize: 17 }}>Nueva tarea (entra en "Por hacer")</h2>
        <div className="fila abajo">
          <label className="campo" style={{ flex: '1 1 240px' }}>
            Tarea
            <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ej: repasar herencia y polimorfismo"
              onKeyDown={(e) => { if (e.key === 'Enter') agregar(); }} />
          </label>
          <label className="campo">
            Categoría
            <select value={cat} onChange={(e) => setCat(e.target.value)}>
              {CATEGORIAS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
          <label className="campo">
            Prioridad
            <select value={pri} onChange={(e) => setPri(e.target.value)}>
              <option value="normal">Normal</option>
              <option value="alta">Alta</option>
            </select>
          </label>
          <button className="btn primario" onClick={agregar}>Agregar</button>
        </div>
      </section>

      <div className="grid" style={{ '--min': '240px' }}>
        {ESTADOS_TAREA.map((col, ci) => {
          const tareas = data.tasks
            .filter((t) => t.status === col.id)
            .sort((a, b) => (b.pri === 'alta') - (a.pri === 'alta'));
          return (
            <div key={col.id} className="columna">
              <h2 style={{ fontSize: 17, marginBottom: 4 }}>{col.label} · {tareas.length}</h2>
              {tareas.length === 0 && <p className="vacio">Sin tareas.</p>}
              {tareas.map((t) => {
                const [bg, fg] = COLOR_CAT[t.cat] || COLOR_CAT.personal;
                return (
                  <div key={t.id} className="tarjeta">
                    <div className="fila">
                      <span className="pill" style={{ background: bg, color: fg }}>{CATEGORIAS.find((c) => c.id === t.cat)?.label || 'Personal'}</span>
                      {t.pri === 'alta' && <span className="pill" style={{ background: '#b91c1c', color: '#fff', fontWeight: 700 }}>Alta</span>}
                    </div>
                    <span style={{ fontWeight: 500, textDecoration: t.status === 'done' ? 'line-through' : 'none' }}>{t.text}</span>
                    <div className="fila entre">
                      <button className="btn-x" aria-label={`Borrar ${t.text}`} onClick={() => act.borrarTarea(t.id)}>×</button>
                      <div className="fila">
                        {ci > 0 && (
                          <button className="btn-icono" aria-label={`Mover a ${ESTADOS_TAREA[ci - 1].label}`} onClick={() => act.moverTarea(t.id, ESTADOS_TAREA[ci - 1].id)}>←</button>
                        )}
                        {ci < 2 && (
                          <button className="btn-icono" aria-label={`Mover a ${ESTADOS_TAREA[ci + 1].label}`} onClick={() => act.moverTarea(t.id, ESTADOS_TAREA[ci + 1].id)}>→</button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </>
  );
}
