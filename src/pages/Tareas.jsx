import { useState } from 'react';
import Ring from '../components/Ring.jsx';
import { aISO, hoyISO, deISO, lunesDe, sumarDias, CATEGORIAS, MESES } from '../lib/util.js';

const COLOR_CAT = {
  csharp: ['#ede9fe', '#5b21b6'],
  facu: ['#dbeafe', '#1e40af'],
  trabajo: ['#ffedd5', '#9a3412'],
  personal: ['#dcfce7', '#166534'],
};
const DOW = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
const DN = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const COLUMNAS = [
  ['todo', 'Por hacer', '#5e6270'],
  ['doing', 'En proceso', '#f97316'],
  ['done', 'Hecho', '#16a34a'],
];
const ORDEN = ['todo', 'doing', 'done'];
const ordenar = (a, b) => ((b.pri === 'alta') - (a.pri === 'alta')) || (a.hora || '99').localeCompare(b.hora || '99');

function Tarjeta({ t, act, enBacklog, diaCorto, alDia }) {
  const [bg, fg] = COLOR_CAT[t.cat] || COLOR_CAT.personal;
  const i = ORDEN.indexOf(t.status);
  const hecha = t.status === 'done';
  return (
    <div className="tarjeta" style={{ padding: '10px 12px', gap: 8, border: '1px solid var(--line)' }}>
      <div className="fila" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
        <span style={{ flex: 1, minWidth: 0, fontWeight: 600, fontSize: 14, textDecoration: hecha ? 'line-through' : 'none', color: hecha ? 'var(--muted)' : 'var(--ink)' }}>{t.text}</span>
        <button className="btn-x" style={{ width: 28, height: 28, fontSize: 16 }} aria-label={`Borrar ${t.text}`} onClick={() => act.borrarTarea(t.id)}>×</button>
      </div>
      <div className="fila" style={{ gap: 6 }}>
        {t.hora && <span className="pill" style={{ background: '#1c1e24', color: '#fdba74', borderRadius: 99 }}>🕐 {t.hora}{t.fin ? `–${t.fin}` : ''}</span>}
        <span className="pill" style={{ background: bg, color: fg, borderRadius: 99 }}>{CATEGORIAS.find((c) => c.id === t.cat)?.label || 'Personal'}</span>
        {t.pri === 'alta' && !hecha && <span className="pill" style={{ background: '#fee2e2', color: '#b91c1c', borderRadius: 99 }}>🔥 Urgente</span>}
      </div>
      <div className="fila" style={{ justifyContent: 'flex-end', gap: 6 }}>
        {enBacklog ? (
          <>
            {t.status === 'doing' && <span style={{ fontSize: 11, fontWeight: 700, color: '#f97316', marginRight: 'auto' }}>● En proceso</span>}
            <button className="btn primario btn-mini" onClick={alDia}>📅 Pasar al {diaCorto}</button>
          </>
        ) : (
          <>
            {i > 0 && <button className="btn btn-mini" onClick={() => act.moverTarea(t.id, ORDEN[i - 1])}>{i === 2 ? '↺ Reabrir' : '◀'}</button>}
            {i < 2 && <button className="btn oscuro btn-mini" onClick={() => act.moverTarea(t.id, ORDEN[i + 1])}>{i === 0 ? '▶ Empezar' : '✓ Terminar'}</button>}
          </>
        )}
      </div>
    </div>
  );
}

export default function Tareas({ data, act }) {
  const hoy = hoyISO();
  const [semOff, setSemOff] = useState(0);
  const [sel, setSel] = useState(hoy);
  const [texto, setTexto] = useState('');
  const [cat, setCat] = useState('personal');
  const [hora, setHora] = useState('');
  const [urgente, setUrgente] = useState(false);
  const [destino, setDestino] = useState('dia');

  const lunes = sumarDias(lunesDe(new Date()), semOff * 7);
  const semana = Array.from({ length: 7 }, (_, i) => aISO(sumarDias(lunes, i)));
  const dia = semana.includes(sel) ? sel : semana[0];
  const tareas = data.tasks || [];
  const deSem = tareas.filter((t) => semana.includes(t.dia));
  const hechas = deSem.filter((t) => t.status === 'done').length;
  const pct = deSem.length ? Math.round((hechas / deSem.length) * 100) : 0;
  const delDia = tareas.filter((t) => t.dia === dia);
  const hechasDia = delDia.filter((t) => t.status === 'done').length;
  const ayer = aISO(sumarDias(deISO(dia), -1));
  const pendAyer = tareas.filter((t) => t.dia === ayer && t.status !== 'done');
  const backlog = tareas.filter((t) => !t.dia && t.status !== 'done').sort(ordenar);
  const dD = deISO(dia);
  const diaCorto = DN[dD.getDay()].slice(0, 3).toLowerCase() + ' ' + dD.getDate();
  const ult = deISO(semana[6]);

  const cambiarSemana = (d) => { setSemOff(semOff + d); setSel(aISO(sumarDias(deISO(dia), 7 * d))); };
  const agregar = () => {
    if (!texto.trim()) return;
    let fin = '';
    if (hora && destino === 'dia') { const [h, m] = hora.split(':').map(Number); fin = `${String(Math.min(23, h + 1)).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }
    act.agregarTarea({ text: texto.trim().charAt(0).toUpperCase() + texto.trim().slice(1), cat, pri: urgente ? 'alta' : 'normal', dia: destino === 'dia' ? dia : null, hora: destino === 'dia' && hora ? hora : undefined, fin: fin || undefined });
    setTexto(''); setHora(''); setUrgente(false);
  };

  return (
    <>
      <div>
        <h1>Tareas</h1>
        <p className="muted" style={{ margin: '4px 0 0' }}>Planificá tu semana y mové cada tarea de "Por hacer" a "Hecho".</p>
      </div>

      <section className="card oscura" style={{ gap: 16 }}>
        <div className="fila entre" style={{ flexWrap: 'nowrap' }}>
          <button className="btn-icono redondo" aria-label="Semana anterior" onClick={() => cambiarSemana(-1)}>‹</button>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: "'Space Grotesk'", fontSize: 19, fontWeight: 700 }}>{deISO(semana[0]).getDate()} al {ult.getDate()} de {MESES[ult.getMonth()]}</div>
            <div style={{ fontSize: 13, color: '#fdba74', fontWeight: 600 }}>{semOff === 0 ? 'Semana actual' : semOff < 0 ? 'Semana pasada' : 'Semana que viene'}</div>
          </div>
          <button className="btn-icono redondo" aria-label="Semana siguiente" onClick={() => cambiarSemana(1)}>›</button>
        </div>
        <div className="fila" style={{ justifyContent: 'center', gap: 14 }}>
          <Ring pct={pct} size={64} grosor={7} color="#f97316"><b style={{ fontSize: 14 }}>{pct}%</b></Ring>
          <div>
            <div style={{ fontFamily: "'Space Grotesk'", fontSize: 24, fontWeight: 700 }}>{hechas} de {deSem.length}</div>
            <div className="muted chico">tareas hechas · {deSem.filter((t) => t.status === 'doing').length} en proceso</div>
          </div>
        </div>
        <div className="dias-semana">
          {semana.map((iso) => {
            const ts = tareas.filter((t) => t.dia === iso);
            const ok = ts.filter((t) => t.status === 'done').length;
            const p = ts.length ? Math.round((ok / ts.length) * 100) : 0;
            const esSel = iso === dia;
            const d = deISO(iso);
            return (
              <button key={iso} aria-pressed={esSel} className={'dia-pill' + (esSel ? ' sel' : '') + (iso === hoy ? ' hoy' : '')} onClick={() => setSel(iso)}>
                <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em' }}>{DOW[d.getDay()]}</span>
                <span style={{ fontFamily: "'Space Grotesk'", fontSize: 20, fontWeight: 700 }}>{d.getDate()}{ts.length > 0 && ok === ts.length && <span className="tilde"> ✓</span>}</span>
                <span className="mini-barra"><span style={{ width: `${p}%` }} /></span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="card" style={{ gap: 14 }}>
        <div className="fila" style={{ gap: 14 }}>
          <div className="fecha-chip"><b>{dD.getDate()}</b><span>{MESES[dD.getMonth()].slice(0, 3).toUpperCase()}</span></div>
          <div style={{ flex: '1 1 160px' }}>
            <h2 style={{ fontSize: 20 }}>{DN[dD.getDay()]}{dia === hoy ? ' · hoy' : ''}</h2>
            <span className="muted chico">{hechasDia} de {delDia.length} hechas</span>
          </div>
          {pendAyer.length > 0 && (
            <button className="btn" onClick={() => act.traerPendientes(ayer, dia)}>↻ Traer {pendAyer.length === 1 ? '1 pendiente' : `${pendAyer.length} pendientes`} de ayer</button>
          )}
        </div>
        <div className="barra" style={{ height: 6 }}><div style={{ width: `${delDia.length ? (hechasDia / delDia.length) * 100 : 0}%`, background: '#f97316' }} /></div>
        <div className="grid" style={{ '--min': '220px', gap: 12, alignItems: 'start' }}>
          {COLUMNAS.map(([id, label, color]) => {
            const ts = delDia.filter((t) => t.status === id).sort(ordenar);
            return (
              <div key={id} className="columna" style={{ padding: 10, gap: 8, minHeight: 90 }}>
                <div className="fila" style={{ padding: '2px 4px' }}>
                  <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 99, background: color }} />
                  <b style={{ fontSize: 14 }}>{label}</b><span className="muted chico">{ts.length}</span>
                </div>
                {ts.map((t) => <Tarjeta key={t.id} t={t} act={act} />)}
                {ts.length === 0 && <span className="muted chico" style={{ padding: '6px 4px' }}>Nada por acá</span>}
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 12, borderTop: '1px solid var(--line2)' }}>
          <div className="fila" style={{ gap: 4 }}>
            {[['dia', `Para el ${DN[dD.getDay()].toLowerCase()} ${dD.getDate()}`], ['sin', 'Sin fecha']].map(([k, l]) => (
              <button key={k} className={'chip-chico' + (destino === k ? ' on' : '')} aria-pressed={destino === k} onClick={() => setDestino(k)}>{l}</button>
            ))}
          </div>
          <div className="fila abajo">
            <label className="campo" style={{ flex: '1 1 200px' }}>Nueva tarea
              <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ej: Repasar parcial" onKeyDown={(e) => { if (e.key === 'Enter') agregar(); }} />
            </label>
            <label className="campo">Categoría
              <select value={cat} onChange={(e) => setCat(e.target.value)}>
                {CATEGORIAS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </label>
            {destino === 'dia' && (
              <label className="campo">Hora (opcional)<input type="time" value={hora} onChange={(e) => setHora(e.target.value)} /></label>
            )}
            <button className="btn" aria-pressed={urgente} style={urgente ? { background: '#fee2e2', color: '#b91c1c', borderColor: '#fecaca' } : undefined} onClick={() => setUrgente(!urgente)}>{urgente ? '🔥 Urgente' : '☆ Urgente'}</button>
            <button className="btn primario" onClick={agregar}>Agregar</button>
          </div>
        </div>
      </section>

      <section className="card">
        <div>
          <h2>📥 Sin fecha · {backlog.length}</h2>
          <p className="muted chico" style={{ margin: '4px 0 0' }}>Proyectos y pendientes que todavía no tienen día. Cuando sepas cuándo, pasalos al día que elegiste arriba.</p>
        </div>
        {backlog.length === 0 && <p className="vacio">No tenés pendientes sin fecha.</p>}
        <div className="grid" style={{ '--min': '240px', gap: 10 }}>
          {backlog.map((t) => (
            <Tarjeta key={t.id} t={t} act={act} enBacklog diaCorto={diaCorto} alDia={() => act.actualizarTarea(t.id, { dia })} />
          ))}
        </div>
      </section>
    </>
  );
}
