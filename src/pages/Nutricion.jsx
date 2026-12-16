import { useState, useRef, useEffect } from 'react';
import { hoyISO, deISO, nuevoId, MESES } from '../lib/util.js';
import { separarEmoji } from '../lib/habitos.js';
import {
  COMIDAS, SECCIONES_COMPRA, TAGS_RECETA, EMOJIS_RECETA, semanaDe, listaCompras,
  gymPlanificado, entrenoHecho, rutinasDelDia, aNum, seccionDe, RECETAS_PLAN,
} from '../lib/salud.js';

const DOW = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
const DN = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const FONDOS = ['#ffedd5', '#dbeafe', '#dcfce7', '#fce7f3', '#ede9fe', '#fef3c7'];

function Semana({ data, nut, guardar, sel, setSel }) {
  const semana = semanaDe(sel);
  const [picker, setPicker] = useState(null);
  const [libre, setLibre] = useState('');
  const plan = nut.plan || {};
  const recetas = nut.recetas || [];
  const hecho = entrenoHecho(data, sel);
  const planeado = gymPlanificado(data, sel);
  const rutHoy = rutinasDelDia(data.fisico, sel);
  const porRutina = rutHoy.length > 0 && nut.gymDias?.[sel] !== 'si';
  const organizadas = semana.reduce((a, d) => a + Object.values(plan[d] || {}).filter(Boolean).length, 0);

  const setComida = (c, v) => guardar({ plan: { ...plan, [sel]: { ...(plan[sel] || {}), [c]: v } } });
  const toggleGym = () => {
    const g = { ...(nut.gymDias || {}) };
    const tiene = rutHoy.length > 0;
    if (planeado) { if (tiene) g[sel] = 'no'; else delete g[sel]; } else { if (tiene) delete g[sel]; else g[sel] = 'si'; }
    guardar({ gymDias: g });
  };

  return (
    <section className="card">
      <div className="fila entre">
        <h2 style={{ fontSize: 22 }}>{deISO(semana[0]).getDate()} – {deISO(semana[6]).getDate()} de {MESES[deISO(semana[6]).getMonth()].toLowerCase()}</h2>
        <span className="muted chico">{organizadas} de 28 comidas organizadas</span>
      </div>
      <div className="dias-semana claro">
        {semana.map((iso) => {
          const d = deISO(iso);
          const gym = entrenoHecho(data, iso) ? 'GYM ✓' : gymPlanificado(data, iso) ? 'GYM' : '';
          return (
            <button key={iso} aria-pressed={iso === sel} className={'dia-pill' + (iso === sel ? ' sel' : '')} onClick={() => setSel(iso)}>
              <span style={{ fontSize: 11, fontWeight: 700 }}>{DOW[d.getDay()]}</span>
              <span style={{ fontFamily: "'Space Grotesk'", fontSize: 20, fontWeight: 700 }}>{d.getDate()}</span>
              <span style={{ fontSize: 11, minHeight: 13 }}>{gym}</span>
            </button>
          );
        })}
      </div>
      {hecho ? (
        <div className="aviso verde-suave">✅ Entrenaste este día</div>
      ) : planeado ? (
        <div className="fila">
          <span className="aviso naranja-suave">🏋️ {porRutina ? `Toca ${rutHoy.map((r) => `${r.emo} ${r.n}`).join(' o ')} (de tus rutinas)` : 'Día de gym (agregado a mano)'}</span>
          <button className="btn btn-mini" onClick={toggleGym}>{porRutina ? 'Este día no voy' : 'Quitar'}</button>
        </div>
      ) : (
        <button className="btn btn-punteado" style={{ alignSelf: 'flex-start' }} onClick={toggleGym}>🏋️ Entreno este día</button>
      )}
      {COMIDAS.map(([c, emo]) => {
        const v = plan[sel]?.[c];
        const r = v?.r ? recetas.find((x) => x.id === v.r) : null;
        const texto = r ? r.n : v?.t;
        return (
          <div key={c} className="fila" style={{ flexWrap: 'nowrap' }}>
            <span style={{ width: 120, flex: 'none', fontWeight: 600, color: 'var(--muted)' }}><span aria-hidden="true">{emo}</span> {c}</span>
            {texto ? (
              <div className="comida-llena">
                <span aria-hidden="true" style={{ fontSize: 20 }}>{r ? r.emo || '🍳' : '✏️'}</span>
                <button style={{ flex: 1, border: 0, background: 'transparent', textAlign: 'left', fontSize: 15, fontWeight: 600, padding: 0 }} onClick={() => setPicker(c)}>{texto}</button>
                {r && <span className="pill" style={{ background: 'var(--accentbg)', color: 'var(--accent-text)' }}>R</span>}
                <button className="btn-x" aria-label={`Quitar ${c}`} onClick={() => setComida(c, null)}>×</button>
              </div>
            ) : (
              <button className="comida-vacia" aria-label={`Agregar ${c.toLowerCase()}`} onClick={() => setPicker(c)}>+</button>
            )}
          </div>
        );
      })}
      <p className="muted chico" style={{ margin: 0 }}><span className="pill" style={{ background: 'var(--accentbg)', color: 'var(--accent-text)' }}>R</span> Desde una receta: suma sus ingredientes a la compra · <b style={{ color: 'var(--accent-text)' }}>GYM</b> toca entrenar (según tus rutinas) · <b style={{ color: 'var(--accent-text)' }}>GYM ✓</b> ya entrenaste</p>

      {picker && (
        <div className="modal-fondo" onClick={(e) => { if (e.target === e.currentTarget) setPicker(null); }}>
          <div role="dialog" aria-modal="true" aria-label={`Elegir ${picker}`} className="modal">
            <div className="fila entre"><h2>{picker} del {DN[deISO(sel).getDay()]}</h2><button className="btn-x" aria-label="Cerrar" onClick={() => setPicker(null)}>×</button></div>
            <div className="fila abajo">
              <label className="campo" style={{ flex: 1 }}>Escribilo
                <input value={libre} onChange={(e) => setLibre(e.target.value)} placeholder="Ej: Fruta y mate" />
              </label>
              <button className="btn primario" onClick={() => { if (libre.trim()) { setComida(picker, { t: libre.trim() }); setLibre(''); setPicker(null); } }}>Usar</button>
            </div>
            <span className="etiqueta-sec">O ELEGÍ UNA RECETA</span>
            {recetas.map((r) => (
              <button key={r.id} className="fila receta-opcion" onClick={() => { setComida(picker, { r: r.id }); setPicker(null); }}>
                <span aria-hidden="true" style={{ fontSize: 20 }}>{r.emo || '🍳'}</span><b style={{ flex: 1, textAlign: 'left' }}>{r.n}</b><span className="muted chico">{r.min} min</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function Compras({ nut, guardar, sel, avisar }) {
  const semana = semanaDe(sel);
  const [manual, setManual] = useState('');
  const [manualCat, setManualCat] = useState('Almacén');
  const [ocultar, setOcultar] = useState(false);
  const [verQ, setVerQ] = useState(false);
  const QUIT = nut.quitados?.sem === semana[0] ? nut.quitados.n : {};
  const lista = listaCompras(nut, semana).filter((it) => !QUIT[it.n]);
  const carrito = nut.carrito || {}, casa = nut.casa || {};
  const necesarios = lista.filter((it) => !casa[it.n]);
  const enCarrito = necesarios.filter((it) => carrito[it.n]).length;
  const quitados = Object.keys(QUIT);

  const compartir = () => {
    const txt = '🛒 Lista de compras\n' + SECCIONES_COMPRA.map(([s]) => {
      const its = necesarios.filter((i) => i.cat === s && !carrito[i.n]);
      return its.length ? `\n${s}:\n` + its.map((i) => `• ${i.n}`).join('\n') : '';
    }).join('');
    if (navigator.share) navigator.share({ text: txt }).catch(() => {});
    else navigator.clipboard?.writeText(txt).then(() => avisar('Lista copiada: pegala en WhatsApp'));
  };
  const quitar = (it) => {
    if (it.manual) guardar({ manuales: (nut.manuales || []).filter((m) => m.n !== it.n) });
    else guardar({ quitados: { sem: semana[0], n: { ...QUIT, [it.n]: true } } });
    avisar(`${it.n} eliminado de la lista`);
  };

  return (
    <section className="card">
      <div className="fila entre">
        <div><h2>Lista de compras</h2><span className="muted chico">{enCarrito} de {necesarios.length} en el carrito · se arma sola con las recetas de tu semana</span></div>
        <div className="fila">
          <button className="btn" onClick={compartir}>Compartir lista</button>
          <button className="btn" aria-pressed={ocultar} onClick={() => setOcultar(!ocultar)}>{ocultar ? 'Mostrar tildados' : 'Ocultar tildados'}</button>
        </div>
      </div>
      <div className="fila abajo">
        <label className="campo" style={{ flex: '1 1 180px' }}>Agregar a mano
          <input value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Ej: Yerba, detergente"
            onKeyDown={(e) => { if (e.key === 'Enter' && manual.trim()) { guardar({ manuales: [...(nut.manuales || []), { n: manual.trim(), cat: manualCat }] }); setManual(''); } }} />
        </label>
        <label className="campo">Sección
          <select value={manualCat} onChange={(e) => setManualCat(e.target.value)}>{SECCIONES_COMPRA.map(([s]) => <option key={s}>{s}</option>)}</select>
        </label>
        <button className="btn primario" onClick={() => { if (manual.trim()) { guardar({ manuales: [...(nut.manuales || []), { n: manual.trim().charAt(0).toUpperCase() + manual.trim().slice(1), cat: manualCat }] }); setManual(''); } }}>Agregar</button>
      </div>
      {lista.length === 0 && <p className="vacio">Planificá comidas con recetas en la pestaña Semana y la lista se arma sola.</p>}
      {SECCIONES_COMPRA.map(([s, emo]) => {
        const its = lista.filter((it) => it.cat === s && !(ocultar && (carrito[it.n] || casa[it.n])));
        if (!its.length) return null;
        return (
          <div key={s} style={{ display: 'flex', flexDirection: 'column' }}>
            <span className="etiqueta-sec" style={{ padding: '6px 0' }}>{emo} {s.toUpperCase()}</span>
            {its.map((it) => {
              const ok = !!carrito[it.n], enCasa = !!casa[it.n];
              return (
                <div key={it.n} className="lista-item" style={{ opacity: enCasa ? 0.55 : 1 }}>
                  <button className={'check redondo' + (ok ? ' on' : '')} aria-pressed={ok} aria-label={(ok ? 'Sacar del carrito ' : 'Poner en el carrito ') + it.n}
                    onClick={() => guardar({ carrito: { ...carrito, [it.n]: !ok } })}>{ok ? '✓' : ''}</button>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ textDecoration: ok || enCasa ? 'line-through' : 'none' }}>{it.n}</div>
                    <div className="muted chico">{enCasa ? 'Ya lo tenés en casa' : it.origen.join(', ')}</div>
                  </div>
                  {it.q > 1 && <b className="muted">{it.q}</b>}
                  <button className="btn-icono" aria-pressed={enCasa} title="Ya lo tengo en casa" aria-label={(enCasa ? 'Ya no lo tengo: ' : 'Lo tengo en casa: ') + it.n}
                    style={enCasa ? { background: '#dcfce7', borderColor: '#16a34a' } : undefined}
                    onClick={() => guardar({ casa: { ...casa, [it.n]: !enCasa } })}>🏠</button>
                  <button className="btn-x" aria-label={`Eliminar ${it.n} de la lista`} onClick={() => quitar(it)}>×</button>
                </div>
              );
            })}
          </div>
        );
      })}
      {quitados.length > 0 && (
        <div style={{ borderTop: '1px solid var(--line2)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button className="link-accion muted" aria-expanded={verQ} onClick={() => setVerQ(!verQ)}>🗑️ {quitados.length === 1 ? '1 producto eliminado' : `${quitados.length} productos eliminados`} · <b style={{ color: 'var(--accent-text)' }}>{verQ ? 'Ocultar ▲' : 'Ver ▼'}</b></button>
          {verQ && (
            <>
              <div className="fila" style={{ gap: 6 }}>
                {quitados.map((n) => (
                  <button key={n} className="chip-chico" aria-label={`Restaurar ${n}`} onClick={() => { const q = { ...QUIT }; delete q[n]; guardar({ quitados: { sem: semana[0], n: q } }); }}>↩ {n}</button>
                ))}
                <button className="chip-chico on" onClick={() => { guardar({ quitados: { sem: semana[0], n: {} } }); setVerQ(false); }}>Restaurar todos</button>
              </div>
              <span className="muted chico">Tocá uno para devolverlo a la lista. Se limpian solos cuando empieza la semana nueva.</span>
            </>
          )}
        </div>
      )}
      <p className="muted chico" style={{ margin: 0 }}>La casita marca lo que ya tenés en casa: no cuenta para la compra.</p>
    </section>
  );
}

function NuevaReceta({ guardar, recetas, cerrar, avisar }) {
  const [n, setN] = useState('');
  const [emo, setEmo] = useState('');
  const [min, setMin] = useState('30');
  const [por, setPor] = useState('2');
  const [tags, setTags] = useState([]);
  const [mac, setMac] = useState(['', '', '', '']);
  const [ing, setIng] = useState('');
  const crear = () => {
    const { emo: e, resto } = separarEmoji(n);
    if (!resto) return;
    const r = {
      id: nuevoId('r'), n: resto.charAt(0).toUpperCase() + resto.slice(1), emo: e || emo || '🍳',
      min: parseInt(min, 10) || 30, por: parseInt(por, 10) || 1,
      mac: mac.map((v) => aNum(v)), tags,
      ing: ing.split(',').map((x) => x.trim()).filter(Boolean).map((x) => ({ n: x.charAt(0).toUpperCase() + x.slice(1), cat: seccionDe(x) })),
    };
    guardar({ recetas: [...recetas, r] });
    avisar('Receta guardada');
    cerrar();
  };
  return (
    <div className="modal-fondo" onClick={(e) => { if (e.target === e.currentTarget) cerrar(); }}>
      <div role="dialog" aria-modal="true" aria-label="Nueva receta" className="modal">
        <div className="fila entre"><h2>Nueva receta</h2><button className="btn-x" aria-label="Cerrar" onClick={cerrar}>×</button></div>
        <div className="fila abajo" style={{ flexWrap: 'nowrap' }}>
          <div aria-hidden="true" className="hab-icono" style={{ background: 'var(--track)' }}>{separarEmoji(n).emo || emo || '🍳'}</div>
          <label className="campo" style={{ flex: 1 }}>Nombre<input value={n} onChange={(e) => setN(e.target.value)} placeholder="Ej: Fideos con atún" /></label>
        </div>
        <div className="fila" style={{ gap: 6 }}>
          {EMOJIS_RECETA.map((x) => <button key={x} className={'emo-btn' + (emo === x ? ' on' : '')} aria-pressed={emo === x} aria-label={`Usar ${x}`} onClick={() => setEmo(emo === x ? '' : x)}>{x}</button>)}
        </div>
        <span className="muted chico">Etiquetas (para los filtros)</span>
        <div className="fila" style={{ gap: 6 }}>
          {TAGS_RECETA.map((t) => { const on = tags.includes(t); return <button key={t} className={'chip-chico' + (on ? ' on' : '')} aria-pressed={on} onClick={() => setTags(on ? tags.filter((x) => x !== t) : [...tags, t])}>{on ? '✓ ' : ''}{t}</button>; })}
        </div>
        <div className="fila" style={{ flexWrap: 'nowrap' }}>
          <label className="campo" style={{ flex: 1, minWidth: 0 }}>Minutos<input type="number" value={min} onChange={(e) => setMin(e.target.value)} style={{ width: '100%' }} /></label>
          <label className="campo" style={{ flex: 1, minWidth: 0 }}>Porciones<input type="number" value={por} onChange={(e) => setPor(e.target.value)} style={{ width: '100%' }} /></label>
        </div>
        <span className="muted chico">Macros por porción en gramos (opcional)</span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
          {['Proteína', 'Carbohidratos', 'Fibra', 'Grasas'].map((l, i) => (
            <label key={l} className="campo" style={{ fontSize: 11 }}>{l}
              <input inputMode="decimal" value={mac[i]} placeholder="–" style={{ width: '100%', minWidth: 0 }} onChange={(e) => { const m = [...mac]; m[i] = e.target.value; setMac(m); }} />
            </label>
          ))}
        </div>
        <label className="campo">Ingredientes (separados por coma)
          <input value={ing} onChange={(e) => setIng(e.target.value)} placeholder="Ej: fideos, atún, tomate, cebolla" />
        </label>
        <button className="btn primario" onClick={crear}>Guardar</button>
      </div>
    </div>
  );
}

function Recetas({ nut, guardar, avisar }) {
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState('Todas');
  const [nueva, setNueva] = useState(false);
  const [borrando, setBorrando] = useState(null);
  const recetas = nut.recetas || [];
  const q = busca.trim().toLowerCase();
  const lista = recetas.filter((r) => (filtro === 'Todas' || (r.tags || []).includes(filtro)) &&
    (!q || r.n.toLowerCase().includes(q) || (r.ing || []).some((i) => i.n.toLowerCase().includes(q))));
  const fmt = (v) => (v == null ? '–' : String(v).replace('.', ','));
  return (
    <section className="card">
      <div className="fila entre"><h2>Recetas · {recetas.length}</h2><button className="btn primario" onClick={() => setNueva(true)}>+ Receta</button></div>
      {RECETAS_PLAN.some((p) => !recetas.some((r) => r.id === p.id || r.n.toLowerCase() === p.n.toLowerCase())) && (
        <div className="aviso naranja-suave" style={{ flexWrap: 'wrap', gap: 10, padding: '10px 14px', height: 'auto' }}>
          <span>🍽️ ¿Usás el plan de hierro y buen tránsito? Carga sus 7 recetas con ingredientes y macros.</span>
          <button className="btn primario btn-mini" onClick={() => {
            const faltan = RECETAS_PLAN.filter((p) => !recetas.some((r) => r.id === p.id || r.n.toLowerCase() === p.n.toLowerCase()));
            guardar({ recetas: [...recetas, ...faltan] });
            avisar(`${faltan.length} recetas cargadas`);
          }}>Cargar recetas del plan</button>
        </div>
      )}
      <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nombre o ingrediente" aria-label="Buscar recetas" />
      <div className="fila" style={{ gap: 6 }}>
        {['Todas', ...TAGS_RECETA].map((t) => <button key={t} className={'chip-chico' + (filtro === t ? ' on' : '')} aria-pressed={filtro === t} onClick={() => setFiltro(t)}>{t}</button>)}
      </div>
      {lista.length === 0 && <p className="vacio">No hay recetas con ese filtro.</p>}
      <div className="grid" style={{ '--min': '300px', gap: 12 }}>
        {lista.map((r, i) => (
          <article key={r.id} className="receta-card">
            <div aria-hidden="true" className="receta-icono" style={{ background: FONDOS[i % FONDOS.length] }}>{r.emo || '🍳'}</div>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className="fila entre" style={{ flexWrap: 'nowrap' }}>
                <b style={{ fontSize: 16 }}>{r.n}</b>
                {borrando === r.id
                  ? <button className="pill" style={{ border: 0, background: '#b91c1c', color: '#fff' }} onClick={() => { guardar({ recetas: recetas.filter((x) => x.id !== r.id) }); setBorrando(null); }}>¿Borrar?</button>
                  : <button className="btn-x" aria-label={`Borrar ${r.n}`} onClick={() => { setBorrando(r.id); setTimeout(() => setBorrando(null), 3000); }}>×</button>}
              </div>
              <span className="muted chico">{r.min} min · {r.por} {r.por === 1 ? 'porción' : 'porciones'}</span>
              <div className="fila" style={{ gap: 6 }}>
                {['prot.', 'carb.', 'fibra', 'grasas'].map((l, k) => <span key={l} className="pill" style={{ background: 'var(--track)' }}><b>{fmt(r.mac?.[k])} g</b> {l}</span>)}
              </div>
              {(r.tags || []).length > 0 && <div className="fila" style={{ gap: 6 }}>{r.tags.map((t) => <span key={t} className="pill" style={{ border: '1px solid var(--line3)', borderRadius: 99 }}>{t}</span>)}</div>}
              <span className="muted chico">Lleva: {(r.ing || []).map((x) => x.n).join(', ') || '–'}</span>
            </div>
          </article>
        ))}
      </div>
      {nueva && <NuevaReceta guardar={guardar} recetas={recetas} cerrar={() => setNueva(false)} avisar={avisar} />}
    </section>
  );
}

export default function Nutricion({ data, act }) {
  const [tab, setTab] = useState('semana');
  const [sel, setSel] = useState(hoyISO());
  const [toast, setToast] = useState('');
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const avisar = (t) => { setToast(t); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(''), 2000); };
  const nut = data.nutricion;
  const guardar = (cambios) => act.actualizarNutricion(cambios);
  return (
    <>
      <div className="encabezado">
        <div><h1>Nutrición</h1><p className="muted" style={{ margin: '4px 0 0' }}>Planificá tus comidas y la lista de compras se arma sola.</p></div>
        <div className="segmentos" role="tablist">
          {[['semana', 'Semana'], ['compras', 'Compras'], ['recetas', 'Recetas']].map(([id, l]) => (
            <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{l}</button>
          ))}
        </div>
      </div>
      {tab === 'semana' && <Semana data={data} nut={nut} guardar={guardar} sel={sel} setSel={setSel} />}
      {tab === 'compras' && <Compras nut={nut} guardar={guardar} sel={sel} avisar={avisar} />}
      {tab === 'recetas' && <Recetas nut={nut} guardar={guardar} avisar={avisar} />}
      {toast && <div role="status" className="toast-flotante">{toast}</div>}
    </>
  );
}
