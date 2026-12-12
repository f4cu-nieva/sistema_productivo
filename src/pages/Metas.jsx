import { useState, useRef, useEffect } from 'react';
import Ring from '../components/Ring.jsx';
import { fmtPlata, aNumero, hoyISO, nuevoId } from '../lib/util.js';
import { pctMeta, totalGuardado, XP } from '../lib/progreso.js';

// [fondo de portada, color del ícono, acento de la barra]
const TIPOS = {
  estudio: { label: 'Estudio', c: ['#dbeafe', '#1e40af', '#2563eb'] },
  trabajo: { label: 'Trabajo', c: ['#ede9fe', '#5b21b6', '#7c3aed'] },
  fisico: { label: 'Físico', c: ['#ffedd5', '#9a3412', '#ea580c'] },
  dinero: { label: 'Ahorro', c: ['#dcfce7', '#166534', '#15803d'] },
  otro: { label: 'Otra', c: ['#fce7f3', '#9d174d', '#db2777'] },
};

function Icono({ tipo, color }) {
  const p = { width: 52, height: 52, viewBox: '0 0 24 24', fill: 'none', stroke: color, strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (tipo === 'estudio') return <svg {...p}><path d="M2 9l10-5 10 5-10 5z" /><path d="M6 11v5c3 2 9 2 12 0v-5" /></svg>;
  if (tipo === 'dinero') return <svg {...p}><circle cx="12" cy="12" r="9" /><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6.5v11" /></svg>;
  if (tipo === 'fisico') return <svg {...p}><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" /></svg>;
  if (tipo === 'trabajo') return <svg {...p}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" /></svg>;
  return <svg {...p}><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" /></svg>;
}

export default function Metas({ data, act }) {
  const metas = data.goals || [];
  const fin = data.finance;
  const [selId, setSelId] = useState(metas[0]?.id || null);
  const [toast, setToast] = useState('');
  const [aporte, setAporte] = useState('');
  const [etapaNueva, setEtapaNueva] = useState('');
  const [titulo, setTitulo] = useState('');
  const [tipo, setTipo] = useState('estudio');
  const [monto, setMonto] = useState('');
  const [borrando, setBorrando] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const avisar = (t) => {
    setToast(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(''), 1800);
  };

  const sel = metas.find((g) => g.id === selId) || metas[0];
  const guardado = totalGuardado(fin);
  const pcts = metas.map((g) => pctMeta(g, fin));
  const etapasOk = metas.reduce((a, g) => a + (g.etapas || []).filter((e) => e.ok).length, 0);

  const detalle = (g) =>
    g.tipo === 'dinero'
      ? `${fmtPlata(guardado)} de ${fmtPlata(g.objetivo || 0)}`
      : `${(g.etapas || []).filter((e) => e.ok).length} de ${(g.etapas || []).length} etapas`;

  const cambiarMeta = (id, fn) => act.actualizarMetas(metas.map((g) => (g.id === id ? fn(g) : g)));

  const toggleEtapa = (e) => {
    cambiarMeta(sel.id, (g) => ({ ...g, etapas: g.etapas.map((x) => (x.id === e.id ? { ...x, ok: !x.ok } : x)) }));
    if (!e.ok) avisar(`+${XP.etapa} XP · etapa cumplida`);
  };

  const agregarEtapa = () => {
    if (!etapaNueva.trim()) return;
    cambiarMeta(sel.id, (g) => ({ ...g, etapas: [...(g.etapas || []), { id: nuevoId('e'), t: etapaNueva.trim(), ok: false }] }));
    setEtapaNueva('');
  };

  const sumarAporte = () => {
    const n = Math.round(aNumero(aporte));
    if (n <= 0) return;
    const mov = { id: nuevoId('g'), fecha: hoyISO(), monto: n, nota: `Aporte a ${sel.titulo}` };
    act.actualizarFinanzas({ ...fin, guardado: [mov, ...(fin.guardado || [])] });
    setAporte('');
    avisar('Aporte sumado a tus ahorros');
  };

  const crear = () => {
    if (!titulo.trim()) return;
    const objetivo = Math.round(aNumero(monto));
    const g = tipo === 'dinero'
      ? { id: nuevoId('m'), titulo: titulo.trim(), tipo: 'dinero', objetivo: objetivo || 0 }
      : { id: nuevoId('m'), titulo: titulo.trim(), tipo, etapas: [] };
    act.actualizarMetas([...metas, g]);
    setSelId(g.id);
    setTitulo('');
    setMonto('');
  };

  const borrar = () => {
    act.actualizarMetas(metas.filter((g) => g.id !== sel.id));
    setSelId(null);
    setBorrando(false);
  };

  return (
    <>
      <div className="encabezado">
        <div><p className="eyebrow">PASO A PASO</p><h1>Tus metas</h1></div>
        {toast && <span role="status" className="toast">{toast}</span>}
      </div>

      <div className="grid" style={{ '--min': '160px' }}>
        <div className="stat"><div className="muted">Metas activas</div><div className="num">{pcts.filter((p) => p < 100).length}</div></div>
        <div className="stat"><div className="muted">Cumplidas</div><div className="num verde">{pcts.filter((p) => p >= 100).length}</div></div>
        <div className="stat"><div className="muted">Avance promedio</div><div className="num">{pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : 0}%</div></div>
        <div className="stat"><div className="muted">XP ganada en metas</div><div className="num" style={{ color: 'var(--accent-text)' }}>{etapasOk * XP.etapa} XP</div></div>
      </div>

      <div className="fila" style={{ alignItems: 'flex-start', gap: 16 }}>
        <div style={{ flex: '999 1 480px', minWidth: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
          {metas.length === 0 && <p className="vacio">Todavía no tenés metas. Creá la primera con el formulario.</p>}
          {metas.map((g, i) => {
            const [bg, fg, ac] = (TIPOS[g.tipo] || TIPOS.otro).c;
            return (
              <button key={g.id} className={'meta-card' + (sel?.id === g.id ? ' sel' : '')} onClick={() => setSelId(g.id)}>
                <div className="meta-portada" style={{ background: bg }}>
                  <Icono tipo={g.tipo} color={fg} />
                  <span className="meta-pct">{pcts[i]}%</span>
                  {pcts[i] >= 100 && <span className="meta-ok">✓ Cumplida</span>}
                </div>
                <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
                  <b style={{ fontSize: 16, fontWeight: 600 }}>{g.titulo}</b>
                  <span className="muted chico">{detalle(g)}</span>
                  <div className="barra" style={{ height: 6 }}><div style={{ width: `${pcts[i]}%`, background: ac }} /></div>
                </div>
              </button>
            );
          })}
        </div>

        <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {sel && (
            <section className="card oscura" style={{ gap: 14 }}>
              <div className="fila" style={{ gap: 16, flexWrap: 'nowrap' }}>
                <Ring pct={pctMeta(sel, fin)} size={92}>
                  <span style={{ fontFamily: "'Space Grotesk'", fontSize: 20, fontWeight: 700 }}>{pctMeta(sel, fin)}%</span>
                </Ring>
                <div><h2 style={{ fontSize: 21 }}>{sel.titulo}</h2><div className="muted chico" style={{ marginTop: 4 }}>{detalle(sel)}</div></div>
              </div>

              {sel.tipo === 'dinero' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <span className="muted chico">Conectada con "Mis ahorros" de Finanzas</span>
                  <div className="fila abajo" style={{ flexWrap: 'nowrap' }}>
                    <label className="campo" style={{ flex: 1, color: 'var(--dark-muted)' }}>
                      Sumar aporte
                      <input value={aporte} onChange={(e) => setAporte(e.target.value)} inputMode="numeric" placeholder="Ej: 50000" />
                    </label>
                    <button className="btn" style={{ background: '#4ade80', borderColor: '#4ade80', color: '#1c1e24' }} onClick={sumarAporte}>Sumar</button>
                  </div>
                  <label className="campo" style={{ color: 'var(--dark-muted)' }}>
                    Objetivo
                    <input value={sel.objetivo || ''} inputMode="numeric"
                      onChange={(e) => cambiarMeta(sel.id, (g) => ({ ...g, objetivo: Math.round(aNumero(e.target.value)) }))} />
                  </label>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span className="etiqueta-sec">ETAPAS · +{XP.etapa} XP CADA UNA</span>
                  {(sel.etapas || []).length === 0 && <p className="muted chico" style={{ margin: 0 }}>Sumá las etapas para llegar a esta meta.</p>}
                  {(sel.etapas || []).map((e) => (
                    <button key={e.id} className="etapa" aria-pressed={e.ok} onClick={() => toggleEtapa(e)}>
                      <span className={'punto' + (e.ok ? ' ok' : '')}>{e.ok ? '✓' : ''}</span>
                      <span>{e.t}</span>
                    </button>
                  ))}
                  <div className="fila" style={{ marginTop: 6, flexWrap: 'nowrap' }}>
                    <label style={{ flex: 1, display: 'flex' }}>
                      <span className="sr-only">Nueva etapa</span>
                      <input value={etapaNueva} onChange={(e) => setEtapaNueva(e.target.value)} placeholder="Nueva etapa" style={{ flex: 1 }}
                        onKeyDown={(e) => { if (e.key === 'Enter') agregarEtapa(); }} />
                    </label>
                    <button className="btn fantasma" onClick={agregarEtapa}>Agregar</button>
                  </div>
                </div>
              )}
              {borrando ? (
                <div className="fila">
                  <span className="chico">¿Seguro?</span>
                  <button className="btn" style={{ background: '#b91c1c', borderColor: '#b91c1c', color: '#fff' }} onClick={borrar}>Sí, borrar</button>
                  <button className="btn fantasma" onClick={() => setBorrando(false)}>Cancelar</button>
                </div>
              ) : (
                <button style={{ alignSelf: 'flex-start', border: 0, background: 'transparent', color: '#fca5a5', fontSize: 13, padding: 0 }} onClick={() => setBorrando(true)}>Borrar meta</button>
              )}
            </section>
          )}

          <section className="card">
            <h2 style={{ fontSize: 17 }}>Nueva meta</h2>
            <label className="campo">Meta<input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej: Comprar una notebook" /></label>
            <div className="fila" style={{ flexWrap: 'nowrap' }}>
              <label className="campo" style={{ flex: 1 }}>
                Categoría
                <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
                  {Object.entries(TIPOS).map(([id, t]) => <option key={id} value={id}>{t.label}</option>)}
                </select>
              </label>
              {tipo === 'dinero' && (
                <label className="campo" style={{ flex: 1 }}>Monto objetivo<input value={monto} onChange={(e) => setMonto(e.target.value)} inputMode="numeric" /></label>
              )}
            </div>
            <button className="btn primario" onClick={crear}>Crear meta</button>
          </section>
        </div>
      </div>
    </>
  );
}
