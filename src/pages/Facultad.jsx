import { useState } from 'react';
import { ESTADOS_CLASE, diasHasta, fmtFecha, hoyISO, nuevoId } from '../lib/util.js';

const COLOR_ESTADO = {
  sin: ['#f3f4f6', '#374151'],
  est: ['#fef3c7', '#92400e'],
  apr: ['#dcfce7', '#166534'],
};
const SIGUIENTE = { sin: 'est', est: 'apr', apr: 'sin' };

export default function Facultad({ data, act }) {
  const subjects = data.subjects || [];
  const [nuevaMateria, setNuevaMateria] = useState('');
  const [borradores, setBorradores] = useState({});
  const [pTitulo, setPTitulo] = useState('');
  const [pMateria, setPMateria] = useState('');
  const [pFecha, setPFecha] = useState('');
  const [borrando, setBorrando] = useState(null);

  const guardar = (nuevas) => act.actualizarMaterias(nuevas);
  const modificar = (id, fn) => guardar(subjects.map((s) => (s.id === id ? fn(s) : s)));

  const agregarMateria = () => {
    if (!nuevaMateria.trim()) return;
    guardar([...subjects, { id: nuevoId('s'), name: nuevaMateria.trim(), clases: [], parciales: [], metaHoras: 3, horasLog: {} }]);
    setNuevaMateria('');
  };

  const agregarClase = (s) => {
    const t = (borradores[s.id] || '').trim();
    if (!t) return;
    modificar(s.id, (m) => ({ ...m, clases: [...(m.clases || []), { id: nuevoId('c'), name: t, fecha: hoyISO(), estado: 'sin' }] }));
    setBorradores({ ...borradores, [s.id]: '' });
  };

  const agregarParcial = () => {
    const mid = pMateria || subjects[0]?.id;
    if (!pTitulo.trim() || !pFecha || !mid) return;
    modificar(mid, (m) => ({ ...m, parciales: [...(m.parciales || []), { id: nuevoId('p'), titulo: pTitulo.trim(), fecha: pFecha, rendido: false }] }));
    setPTitulo('');
    setPFecha('');
  };

  const proximos = subjects
    .flatMap((s) => (s.parciales || []).map((p) => ({ ...p, materia: s.name, mid: s.id })))
    .filter((p) => !p.rendido && p.fecha && diasHasta(p.fecha) >= 0)
    .sort((a, b) => (a.fecha < b.fecha ? -1 : 1));

  return (
    <>
      <h1>Facultad</h1>

      <section className="card">
        <h2>Próximos parciales</h2>
        {proximos.length === 0 && <p className="vacio">No tenés parciales próximos.</p>}
        <div className="grid" style={{ '--min': '260px', gap: 10 }}>
          {proximos.map((p) => {
            const d = diasHasta(p.fecha);
            return (
              <div key={p.id} className="fila entre" style={{ flexWrap: 'nowrap', padding: 14, borderRadius: 12, background: d <= 7 ? 'var(--redbg)' : 'var(--bg)' }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{p.titulo}</div>
                  <div className="muted chico">{p.materia} · {fmtFecha(p.fecha)}</div>
                  <button className="link-oculto" style={{ color: 'var(--link)', marginTop: 4 }}
                    onClick={() => modificar(p.mid, (m) => ({ ...m, parciales: m.parciales.map((x) => (x.id === p.id ? { ...x, rendido: true } : x)) }))}>
                    Marcar como rendido
                  </button>
                </div>
                <span className="pill" style={{ flex: 'none', background: d <= 7 ? '#b91c1c' : '#1c1e24', color: '#fff', fontWeight: 700, fontSize: 13 }}>
                  {d === 0 ? '¡HOY!' : `${d} ${d === 1 ? 'día' : 'días'}`}
                </span>
              </div>
            );
          })}
        </div>
        {subjects.length > 0 && (
          <div className="fila abajo" style={{ paddingTop: 10, borderTop: '1px solid var(--line2)' }}>
            <label className="campo" style={{ flex: '1 1 200px' }}>
              Nuevo parcial
              <input value={pTitulo} onChange={(e) => setPTitulo(e.target.value)} placeholder="Ej: 1er parcial - Unidades 1 a 4" />
            </label>
            <label className="campo">
              Materia
              <select value={pMateria || subjects[0]?.id} onChange={(e) => setPMateria(e.target.value)} style={{ maxWidth: 220 }}>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
            <label className="campo">Fecha<input type="date" value={pFecha} onChange={(e) => setPFecha(e.target.value)} /></label>
            <button className="btn primario" onClick={agregarParcial}>Agregar</button>
          </div>
        )}
      </section>

      <div className="grid" style={{ '--min': '320px' }}>
        {subjects.map((s) => {
          const clases = s.clases || [];
          const ok = clases.filter((c) => c.estado === 'apr').length;
          return (
            <section key={s.id} className="card">
              <div className="fila entre" style={{ flexWrap: 'nowrap' }}>
                <h2>{s.name}</h2>
                {borrando === s.id ? (
                  <button className="pill" style={{ border: 0, background: '#b91c1c', color: '#fff' }} onClick={() => { guardar(subjects.filter((x) => x.id !== s.id)); setBorrando(null); }}>¿Borrar materia?</button>
                ) : (
                  <button className="btn-x" aria-label={`Borrar ${s.name}`} onClick={() => { setBorrando(s.id); setTimeout(() => setBorrando(null), 3000); }}>×</button>
                )}
              </div>
              <div className="muted chico">{ok} de {clases.length} clases aprendidas · tocá el estado para cambiarlo</div>
              <div className="barra"><div style={{ width: `${clases.length ? (ok / clases.length) * 100 : 0}%`, background: '#15803d' }} /></div>
              {clases.map((c) => {
                const [bg, fg] = COLOR_ESTADO[c.estado] || COLOR_ESTADO.sin;
                return (
                  <div key={c.id} className="lista-item fila entre" style={{ flexWrap: 'nowrap' }}>
                    <div style={{ flex: 1 }}>
                      <div>{c.name}</div>
                      {c.fecha && <div className="muted" style={{ fontSize: 12 }}>{fmtFecha(c.fecha)}</div>}
                    </div>
                    <button className="pill" style={{ flex: 'none', border: 0, minHeight: 34, padding: '0 10px', borderRadius: 999, background: bg, color: fg }}
                      onClick={() => modificar(s.id, (m) => ({ ...m, clases: m.clases.map((x) => (x.id === c.id ? { ...x, estado: SIGUIENTE[x.estado] || 'sin' } : x)) }))}>
                      {ESTADOS_CLASE.find((e) => e.id === c.estado)?.label || 'Sin estudiar'}
                    </button>
                    <button className="btn-x" aria-label={`Borrar ${c.name}`}
                      onClick={() => modificar(s.id, (m) => ({ ...m, clases: m.clases.filter((x) => x.id !== c.id) }))}>×</button>
                  </div>
                );
              })}
              <div className="fila" style={{ flexWrap: 'nowrap' }}>
                <label style={{ flex: 1, display: 'flex' }}>
                  <span className="sr-only">Nueva clase de {s.name}</span>
                  <input value={borradores[s.id] || ''} onChange={(e) => setBorradores({ ...borradores, [s.id]: e.target.value })}
                    placeholder="Nueva clase (ej: Clase 6 - Sesiones)" style={{ flex: 1 }}
                    onKeyDown={(e) => { if (e.key === 'Enter') agregarClase(s); }} />
                </label>
                <button className="btn" onClick={() => agregarClase(s)}>Agregar</button>
              </div>
            </section>
          );
        })}
      </div>

      <section className="card" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 8 }}>
        <label className="campo" style={{ flex: '1 1 240px' }}>
          Nueva materia
          <input value={nuevaMateria} onChange={(e) => setNuevaMateria(e.target.value)} placeholder="Ej: Programación III"
            onKeyDown={(e) => { if (e.key === 'Enter') agregarMateria(); }} />
        </label>
        <button className="btn oscuro" onClick={agregarMateria}>Agregar materia</button>
      </section>
    </>
  );
}
