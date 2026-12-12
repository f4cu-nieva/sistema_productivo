import { useState, useRef, useEffect } from 'react';
import Ring from '../components/Ring.jsx';
import Fuego from '../components/Fuego.jsx';
import { hoyISO, lunesDe, diasSemana, fmtMin, fmtPlata, fmtFecha, diasHasta, claveMes, CATEGORIAS, MESES } from '../lib/util.js';
import { calcularXP, rachaGeneral, calcularLogros, pctMeta, totalGuardado, XP } from '../lib/progreso.js';

const DIAS_CORTOS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export default function Inicio({ data, act, irA }) {
  const hoy = hoyISO();
  const [toast, setToast] = useState('');
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const avisar = (t) => {
    setToast(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(''), 1800);
  };

  const xp = calcularXP(data);
  const racha = rachaGeneral(data.habits);
  const logros = calcularLogros(data, xp, racha);
  const logrosOk = logros.filter((l) => l.ok);
  const logrosMostrar = [...logrosOk.slice(-2), ...logros.filter((l) => !l.ok).slice(0, 3 - Math.min(2, logrosOk.length))].slice(0, 3);

  // Estudio de la semana
  const dias = diasSemana(lunesDe(new Date()));
  const minutos = dias.map((d) => data.studyLog[d] || 0);
  const totalMin = minutos.reduce((a, b) => a + b, 0);
  const pctEstudio = Math.min(100, Math.round((totalMin / (data.studyGoal * 60)) * 100));
  const maxDia = Math.max(90, ...minutos);

  const habitosHoy = data.habits.filter((h) => h.log?.[hoy]).length;
  const pendientes = data.tasks.filter((t) => t.status !== 'done');
  const proximas = [...pendientes.filter((t) => t.status === 'doing'), ...pendientes.filter((t) => t.status === 'todo')].slice(0, 4);

  const parciales = (data.subjects || [])
    .flatMap((s) => (s.parciales || []).map((p) => ({ ...p, materia: s.name })))
    .filter((p) => !p.rendido && p.fecha && diasHasta(p.fecha) >= 0)
    .sort((a, b) => (a.fecha < b.fecha ? -1 : 1))
    .slice(0, 2);

  // Finanzas del mes
  const ahora = new Date();
  const fin = data.finance;
  const items = [...(fin.fijos || []), ...((fin.movimientos || {})[claveMes(ahora.getFullYear(), ahora.getMonth())] || [])];
  const ingresos = items.filter((i) => i.tipo === 'ingreso').reduce((a, i) => a + i.monto, 0);
  const gastos = items.filter((i) => i.tipo === 'gasto').reduce((a, i) => a + i.monto, 0);

  const metasActivas = (data.goals || []).map((g) => ({ ...g, pct: pctMeta(g, fin) })).filter((g) => g.pct < 100);
  const proxMeta = metasActivas.sort((a, b) => b.pct - a.pct)[0];

  const toggleHoy = (h) => {
    act.toggleHabito(h.id, hoy);
    avisar(h.log?.[hoy] ? `−${XP.habito} XP` : `+${XP.habito} XP`);
  };
  const completar = (t) => {
    act.moverTarea(t.id, 'done');
    avisar(`+${XP.tarea} XP · tarea terminada`);
  };

  return (
    <>
      <div className="encabezado">
        <div>
          <p className="muted" style={{ margin: 0 }}>
            {ahora.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 style={{ fontSize: 36 }}>Hola, Facu</h1>
        </div>
        <button className="btn primario" style={{ minHeight: 48 }} onClick={() => irA('pomodoro')}>
          Empezar a estudiar
        </button>
      </div>

      {/* Progreso: nivel, XP, racha, logros */}
      <section className="card oscura" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 24 }}>
        <Ring pct={(xp.enNivel / 400) * 100} size={130} grosor={10} color="#f5f4ef">
          <span style={{ fontFamily: "'Space Grotesk'", fontSize: 40, fontWeight: 700, lineHeight: 1 }}>{xp.nivel}</span>
          <span style={{ fontSize: 11, letterSpacing: '0.12em' }} className="muted">NIVEL</span>
        </Ring>
        <div style={{ flex: '1 1 220px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="fila">
            <b style={{ fontFamily: "'Space Grotesk'", fontSize: 26 }}>{xp.total.toLocaleString('es-AR')} XP</b>
            {toast && <span role="status" className="toast">{toast}</span>}
          </div>
          <div className="barra"><div style={{ width: `${(xp.enNivel / 400) * 100}%`, background: '#4ade80' }} /></div>
          <span className="muted chico">Te faltan {xp.falta} XP para el nivel {xp.nivel + 1}</span>
          <div className="fila" style={{ marginTop: 4 }}>
            <Fuego />
            <b style={{ fontSize: 16 }}>Racha · {racha} {racha === 1 ? 'día' : 'días'}</b>
            <span className="muted chico">con al menos un hábito cumplido</span>
          </div>
        </div>
        <div style={{ flex: '1 1 240px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="etiqueta-sec">LOGROS · {logrosOk.length} DE {logros.length}</span>
          {logrosMostrar.map((l) => (
            <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 10, border: '1px solid #33363f', background: l.ok ? '#26292f' : 'transparent' }}>
              <span style={{ width: 30, height: 30, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', background: l.ok ? '#4ade80' : '#33363f', color: l.ok ? '#1c1e24' : '#b8b5ac', fontWeight: 700, fontSize: 14 }}>
                {l.ok ? '✓' : '·'}
              </span>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: l.ok ? '#f5f4ef' : '#b8b5ac' }}>{l.t}</div>
                <div className="muted" style={{ fontSize: 12 }}>{l.d}</div>
              </div>
            </div>
          ))}
        </div>
        <p className="muted" style={{ flexBasis: '100%', margin: 0, fontSize: 12 }}>
          Ganás XP con lo que ya hacés: hábito +{XP.habito} · tarea terminada +{XP.tarea} · pomodoro +{XP.pomodoro} · etapa de una meta +{XP.etapa}.
        </p>
      </section>

      <div className="grid" style={{ '--min': '170px' }}>
        <div className="stat"><div className="muted">Pomodoros hoy</div><div className="num">{data.pomoLog[hoy] || 0}</div></div>
        <div className="stat"><div className="muted">Estudio esta semana</div><div className="num">{fmtMin(totalMin)}</div></div>
        <div className="stat"><div className="muted">Hábitos de hoy</div><div className="num">{habitosHoy} / {data.habits.length}</div></div>
        <div className="stat"><div className="muted">Tareas pendientes</div><div className="num">{pendientes.length}</div></div>
        <div className="stat"><div className="muted">Ahorro de {MESES[ahora.getMonth()].toLowerCase()}</div><div className={'num ' + (ingresos - gastos >= 0 ? 'verde' : 'rojo')} style={{ fontSize: 26 }}>{fmtPlata(ingresos - gastos)}</div></div>
      </div>

      <div className="grid" style={{ '--min': '320px' }}>
        <section className="card">
          <div className="fila entre">
            <h2>Horas de estudio esta semana</h2>
            <label className="fila muted chico">
              Meta
              <input type="number" min="1" max="60" value={data.studyGoal} style={{ width: 64 }}
                onChange={(e) => { const v = parseInt(e.target.value, 10); if (v >= 1 && v <= 60) act.cambiarMeta(v); }} />
              hs
            </label>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 130 }}>
            {minutos.map((m, i) => (
              <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <span className="muted" style={{ fontSize: 12 }}>{m ? fmtMin(m) : '–'}</span>
                <div style={{ width: '100%', maxWidth: 34, borderRadius: '6px 6px 0 0', height: Math.max(4, (m / maxDia) * 96), background: dias[i] === hoy ? '#c2410c' : 'var(--line3)' }} />
                <b style={{ fontSize: 13 }}>{DIAS_CORTOS[i]}</b>
              </div>
            ))}
          </div>
          <div className="barra" style={{ height: 10 }}><div style={{ width: `${pctEstudio}%` }} /></div>
          <div className="fila entre">
            <span className="muted chico">{fmtMin(totalMin)} de {data.studyGoal} hs · {pctEstudio}%</span>
            <div className="fila">
              <button className="btn" onClick={() => act.sumarEstudio(30)}>+30 min hoy</button>
              <button className="btn" onClick={() => act.sumarEstudio(60)}>+1 h hoy</button>
            </div>
          </div>
        </section>

        <section className="card">
          <h2>Horas por materia (semana)</h2>
          {(data.subjects || []).length === 0 && <p className="vacio">Agregá materias en Facultad para ver tus horas por materia.</p>}
          {(data.subjects || []).map((s) => {
            const min = dias.reduce((a, d) => a + ((s.horasLog || {})[d] || 0), 0);
            const meta = s.metaHoras || 3;
            return (
              <div key={s.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div className="fila entre chico">
                  <b style={{ fontWeight: 600, fontSize: 14 }}>{s.name}</b>
                  <span className="muted">
                    {(min / 60).toFixed(1).replace('.', ',')} /{' '}
                    <input type="number" min="1" max="40" value={meta} aria-label={`Meta de horas de ${s.name}`} style={{ width: 52, minHeight: 30 }}
                      onChange={(e) => { const v = parseInt(e.target.value, 10); if (v >= 1 && v <= 40) act.cambiarMetaMateria(s.id, v); }} />{' '}
                    hs
                  </span>
                </div>
                <div className="barra"><div style={{ width: `${Math.min(100, (min / 60 / meta) * 100)}%`, background: 'var(--ink)' }} /></div>
              </div>
            );
          })}
        </section>

        <section className="card">
          <h2>Marcá tus hábitos de hoy</h2>
          <div className="fila">
            {data.habits.map((h) => (
              <button key={h.id} className={'chip' + (h.log?.[hoy] ? ' on' : '')} aria-pressed={!!h.log?.[hoy]} onClick={() => toggleHoy(h)}>
                {h.log?.[hoy] ? '✓ ' : ''}{h.name}
              </button>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="fila entre"><h2>Próximas tareas</h2><button className="link-oculto" style={{ color: 'var(--link)' }} onClick={() => irA('tareas')}>Ver tablero</button></div>
          {proximas.length === 0 && <p className="vacio">No te quedan tareas pendientes.</p>}
          {proximas.map((t) => (
            <div key={t.id} className="lista-item">
              <button className="check" aria-label={`Completar ${t.text}`} onClick={() => completar(t)} />
              <span style={{ flex: 1 }}>{t.text}</span>
              <span className="pill" style={{ background: '#ffedd5', color: '#9a3412' }}>{CATEGORIAS.find((c) => c.id === t.cat)?.label}</span>
            </div>
          ))}
        </section>

        <section className="card">
          <div className="fila entre"><h2>Próximos parciales</h2><button className="link-oculto" style={{ color: 'var(--link)' }} onClick={() => irA('facu')}>Ver Facultad</button></div>
          {parciales.length === 0 && <p className="vacio">No tenés parciales cargados.</p>}
          {parciales.map((p) => {
            const dd = diasHasta(p.fecha);
            return (
              <div key={p.id} className="fila entre" style={{ padding: 12, borderRadius: 10, background: dd <= 7 ? 'var(--redbg)' : 'var(--bg)', flexWrap: 'nowrap' }}>
                <div><b>{p.titulo}</b><div className="muted chico">{p.materia} · {fmtFecha(p.fecha)}</div></div>
                <span className="pill" style={{ background: dd <= 7 ? '#b91c1c' : '#1c1e24', color: '#fff', fontWeight: 700 }}>
                  {dd === 0 ? '¡HOY!' : `${dd} ${dd === 1 ? 'día' : 'días'}`}
                </span>
              </div>
            );
          })}
        </section>

        <section className="card">
          <div className="fila entre"><h2>Próxima meta</h2><button className="link-oculto" style={{ color: 'var(--link)' }} onClick={() => irA('metas')}>Ver metas</button></div>
          {!proxMeta && <p className="vacio">Creá tu primera meta en la sección Metas.</p>}
          {proxMeta && (
            <>
              <b>{proxMeta.titulo}</b>
              <span className="muted chico">
                {proxMeta.tipo === 'dinero'
                  ? `${fmtPlata(totalGuardado(fin))} de ${fmtPlata(proxMeta.objetivo)}`
                  : `${(proxMeta.etapas || []).filter((e) => e.ok).length} de ${(proxMeta.etapas || []).length} etapas`}
              </span>
              <div className="barra"><div style={{ width: `${proxMeta.pct}%`, background: '#7c3aed' }} /></div>
            </>
          )}
        </section>
      </div>
    </>
  );
}
