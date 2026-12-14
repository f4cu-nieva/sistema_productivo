import { useState } from 'react';
import Ring from '../components/Ring.jsx';
import Fuego from '../components/Fuego.jsx';
import { aISO, hoyISO, lunesDe, sumarDias, MESES, MESES_CORTOS, DIAS_DOM } from '../lib/util.js';
import { rachaDe, rachaGeneral, proximoHito } from '../lib/progreso.js';
import { emojiDe, progresoMes, separarEmoji, grupoDe, GRUPOS } from '../lib/habitos.js';
import HabitosHoy from './HabitosHoy.jsx';

// Colores de cada semana del tablero: [fondo, texto, acento]
const SEMANAS = [
  ['#ecfccb', '#3f6212', '#65a30d'],
  ['#fef3c7', '#92400e', '#d97706'],
  ['#e0f2fe', '#075985', '#0284c7'],
  ['#f5f5f4', '#44403c', '#78716c'],
  ['#f3e8ff', '#6b21a8', '#9333ea'],
];

const metaDe = (h, dias) => Math.round(((h.frec || 7) * dias) / 7);

export default function Habitos({ data, act, irA }) {
  const [vista, setVista] = useState('hoy');
  const hoyD = new Date();
  hoyD.setHours(12, 0, 0, 0);
  const hoy = hoyISO();
  const [anio, setAnio] = useState(hoyD.getFullYear());
  const [mes, setMes] = useState(hoyD.getMonth());
  const [semOff, setSemOff] = useState(0);
  const [editando, setEditando] = useState(null);
  const [nombre, setNombre] = useState('');
  const [borrando, setBorrando] = useState(null);

  const hs = data.habits;
  const N = Math.max(1, hs.length);
  const hecho = (h, iso) => !!h.log?.[iso];
  const futuro = (d) => d > hoyD;

  // ----- Mes -----
  const nDias = new Date(anio, mes + 1, 0).getDate();
  const fechaDia = (d) => new Date(anio, mes, d, 12);
  const isoDia = (d) => aISO(fechaDia(d));
  const diasNums = Array.from({ length: nDias }, (_, i) => i + 1);
  const cuenta = (iso) => hs.filter((h) => hecho(h, iso)).length;
  const semanas = [];
  for (let a = 1; a <= nDias; a += 7) semanas.push({ a, b: Math.min(nDias, a + 6) });
  const semDe = (d) => Math.floor((d - 1) / 7);
  const hechasEn = (h, a, b) => { let c = 0; for (let d = a; d <= b; d++) if (hecho(h, isoDia(d))) c++; return c; };
  const metaMes = hs.reduce((acc, h) => acc + metaDe(h, nDias), 0);
  const hechasMes = hs.reduce((acc, h) => acc + progresoMes(h, anio, mes).validas, 0);
  const pasados = diasNums.filter((d) => !futuro(fechaDia(d)));
  const conteos = pasados.map((d) => cuenta(isoDia(d)));
  const mejor = conteos.length ? Math.max(...conteos) : 0;
  const mejorDia = mejor ? pasados[conteos.indexOf(mejor)] : null;
  const rachas = hs.map((h) => ({ n: h.name, r: rachaDe(h) })).sort((a, b) => b.r - a.r);
  const racha = rachaGeneral(hs);
  const hito = proximoHito(racha);
  const puntosHito = Math.round(((racha - hito.base) / (hito.hito - hito.base)) * 7);

  const moverMes = (d) => {
    let m = mes + d, a = anio;
    if (m < 0) { m = 11; a--; }
    if (m > 11) { m = 0; a++; }
    setMes(m); setAnio(a);
  };

  // ----- Semana -----
  const lunes = sumarDias(lunesDe(hoyD), semOff * 7);
  const semana = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
  const metaSemana = hs.reduce((a, h) => a + (h.frec || 7), 0);
  const hechasSemana = hs.reduce((a, h) => a + Math.min(semana.filter((d) => hecho(h, aISO(d))).length, h.frec || 7), 0);

  // ----- Gráfico -----
  const X = (d) => 40 + ((d - 1) / Math.max(1, nDias - 1)) * 610;
  const Y = (c) => 140 - (c / N) * 120;
  const puntos = pasados.map((d, i) => `${X(d).toFixed(1)},${Y(conteos[i]).toFixed(1)}`).join(' ');

  const esHoyMes = (d) => isoDia(d) === hoy;

  return (
    <>
      <div className="encabezado">
        <div><p className="eyebrow">1% MEJOR CADA DÍA</p><h1>Hábitos</h1></div>
        <div className="segmentos" role="tablist">
          {[['hoy', 'Hoy'], ['constancia', 'Constancia']].map(([id, l]) => (
            <button key={id} role="tab" aria-selected={vista === id} className={vista === id ? 'on' : ''} onClick={() => setVista(id)}>{l}</button>
          ))}
        </div>
      </div>

      {vista === 'hoy' && <HabitosHoy data={data} act={act} irA={irA} />}
      {vista === 'constancia' && (<>
      <div className="fila" style={{ justifyContent: 'flex-end' }}>
        <button className="btn-icono" aria-label="Mes anterior" onClick={() => moverMes(-1)}>‹</button>
        <div style={{ textAlign: 'center', minWidth: 150 }}>
          <div className="muted chico">{anio}</div>
          <div style={{ fontFamily: "'Space Grotesk'", fontWeight: 700, fontSize: 20 }}>{MESES[mes].toUpperCase()}</div>
        </div>
        <button className="btn-icono" aria-label="Mes siguiente" onClick={() => moverMes(1)}>›</button>
      </div>

      <div className="grid" style={{ '--min': '160px' }}>
        <div className="stat"><div className="muted">Progreso del mes</div><div className="num">{metaMes ? Math.round((hechasMes / metaMes) * 100) : 0}%</div><div className="muted chico">{hechasMes} de {metaMes} marcas</div></div>
        <div className="stat"><div className="muted">Hoy</div><div className="num">{cuenta(hoy)} / {hs.length}</div><div className="muted chico">hábitos cumplidos</div></div>
        <div className="stat"><div className="muted">Mejor día</div><div className="num">{mejorDia ? `${mejorDia} ${MESES_CORTOS[mes]}` : '—'}</div><div className="muted chico">{mejor ? `${mejor} hábitos cumplidos` : 'Sin marcas todavía'}</div></div>
        <div className="stat"><div className="muted">Mejor racha actual</div><div className="num">{rachas[0]?.r || 0} días</div><div className="muted chico">{rachas[0]?.r ? rachas[0].n : 'Arrancá hoy'}</div></div>
      </div>

      <section className="card oscura" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: '14px 22px' }}>
        <Fuego size={40} />
        <div className="fila" style={{ alignItems: 'baseline', gap: 10 }}>
          <span style={{ fontFamily: "'Space Grotesk'", fontSize: 52, fontWeight: 500, lineHeight: 1 }}>{racha}</span>
          <span className="muted" style={{ fontSize: 16 }}>días seguidos</span>
        </div>
        <div style={{ flex: '1 1 220px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="fila" aria-hidden="true">
            {Array.from({ length: 7 }, (_, i) => (
              <span key={i} style={{ width: 16, height: 16, borderRadius: 99, background: i < puntosHito ? '#fb923c' : '#33363f' }} />
            ))}
          </div>
          <span className="muted chico">Te faltan {hito.falta} {hito.falta === 1 ? 'día' : 'días'} para la racha de {hito.hito}. Cuenta cada día con al menos un hábito cumplido.</span>
        </div>
      </section>

      {/* Semana */}
      <section className="card">
        <div className="fila entre">
          <div><h2>Esta semana</h2><p className="vacio chico">Lo que tildes acá se marca también en el tablero del mes y en el gráfico.</p></div>
          <div className="fila">
            <button className="btn-icono" aria-label="Semana anterior" onClick={() => setSemOff(semOff - 1)}>‹</button>
            <b style={{ minWidth: 150, textAlign: 'center', fontSize: 14 }}>
              {semana[0].getDate()} {MESES_CORTOS[semana[0].getMonth()]} – {semana[6].getDate()} {MESES_CORTOS[semana[6].getMonth()]}
            </b>
            <button className="btn-icono" aria-label="Semana siguiente" onClick={() => setSemOff(semOff + 1)}>›</button>
          </div>
        </div>
        <div className="scroll-x">
          <div className="semana-grid">
            <span className="etiqueta-sec">HÁBITO</span>
            {semana.map((d) => (
              <div key={d.getTime()} className={'dia-cab' + (aISO(d) === hoy ? ' hoy' : '')}>
                <small>{DIAS_DOM[d.getDay()]}</small><b>{d.getDate()}</b>
              </div>
            ))}
            <span className="etiqueta-sec" style={{ textAlign: 'center' }}>SEMANA</span>
            {hs.map((h) => {
              const n = semana.filter((d) => hecho(h, aISO(d))).length;
              return [
                <span key={h.id + 'n'} style={{ fontWeight: 500 }}>{emojiDe(h)} {h.name}</span>,
                ...semana.map((d) => {
                  const iso = aISO(d);
                  if (futuro(d)) return <span key={h.id + iso} className="celda futuro" />;
                  const on = hecho(h, iso);
                  return (
                    <button key={h.id + iso} className={'celda' + (on ? ' on' : iso === hoy ? ' hoy' : '')}
                      aria-pressed={on} aria-label={`${h.name} ${DIAS_DOM[d.getDay()]} ${d.getDate()}`}
                      onClick={() => act.toggleHabito(h.id, iso)}>
                      {on ? '✓' : ''}
                    </button>
                  );
                }),
                <b key={h.id + 's'} style={{ textAlign: 'center', fontSize: 14 }} className={n >= (h.frec || 7) ? 'verde' : ''}>{n}/{h.frec || 7}</b>,
              ];
            })}
            <span className="etiqueta-sec">CUMPLIDOS</span>
            {semana.map((d) => <b key={'c' + d.getTime()} style={{ textAlign: 'center', fontSize: 13 }}>{futuro(d) ? '–' : cuenta(aISO(d))}</b>)}
            <b style={{ textAlign: 'center', color: 'var(--accent-text)' }}>{metaSemana ? Math.round((hechasSemana / metaSemana) * 100) : 0}%</b>
          </div>
        </div>
      </section>

      {/* Gráfico */}
      <section className="card">
        <h2>Hábitos completados por día</h2>
        <div className="scroll-x">
          <svg viewBox="0 0 660 175" role="img" aria-label="Gráfico de hábitos completados por día" style={{ width: '100%', minWidth: 560, height: 'auto', display: 'block' }}>
            {[20, 80, 140].map((y) => <line key={y} x1="40" x2="650" y1={y} y2={y} style={{ stroke: y === 140 ? 'var(--line3)' : 'var(--line2)' }} />)}
            <text x="30" y="24" textAnchor="end" fontSize="11" style={{ fill: 'var(--muted)' }}>{N}</text>
            <text x="30" y="84" textAnchor="end" fontSize="11" style={{ fill: 'var(--muted)' }}>{Math.round(N / 2)}</text>
            <text x="30" y="144" textAnchor="end" fontSize="11" style={{ fill: 'var(--muted)' }}>0</text>
            <polyline points={puntos} fill="none" stroke="#65a30d" strokeWidth="2.5" strokeLinejoin="round" />
            {pasados.map((d, i) => (
              <circle key={d} cx={X(d)} cy={Y(conteos[i])} r={esHoyMes(d) ? 6 : 3.5} fill={esHoyMes(d) ? '#c2410c' : '#65a30d'} />
            ))}
            {diasNums.map((d) => (
              <text key={d} x={X(d)} y="164" textAnchor="middle" fontSize="10" fontWeight={esHoyMes(d) ? 700 : 400}
                style={{ fill: esHoyMes(d) ? 'var(--accent-text)' : 'var(--muted)' }}>{d}</text>
            ))}
          </svg>
        </div>
      </section>

      {/* Tablero del mes */}
      <section className="card">
        <h2>Tablero del mes</h2>
        <div className="scroll-x" style={{ paddingBottom: 6 }}>
          <div className="mes-grid" style={{ gridTemplateColumns: `190px 64px repeat(${nDias}, 38px)` }}>
            <span className="fijo" /><span className="fijo2 etiqueta-sec" style={{ textAlign: 'center' }}>FREC</span>
            {semanas.map((w, i) => (
              <div key={i} className="sem-cab" style={{ gridColumn: `span ${w.b - w.a + 1}`, background: SEMANAS[i][0], color: SEMANAS[i][1] }}>SEMANA {i + 1}</div>
            ))}
            <span className="fijo" /><span className="fijo2" />
            {diasNums.map((d) => (
              <div key={'p' + d} className="dia-mes" style={{ background: SEMANAS[semDe(d)][0], color: SEMANAS[semDe(d)][1] }}>
                {futuro(fechaDia(d)) ? 0 : Math.round((cuenta(isoDia(d)) / N) * 100)}%
              </div>
            ))}
            <span className="fijo etiqueta-sec">HÁBITOS</span><span className="fijo2" />
            {diasNums.map((d) => (
              <div key={'d' + d} className="dia-mes" style={{ background: SEMANAS[semDe(d)][0], color: SEMANAS[semDe(d)][1], outline: esHoyMes(d) ? '2px solid #c2410c' : 'none' }}>
                <div style={{ fontSize: 10 }}>{DIAS_DOM[fechaDia(d).getDay()]}</div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{d}</div>
              </div>
            ))}
            {hs.map((h) => [
              <div key={h.id + 'nom'} className="fijo fila" style={{ minHeight: 40, flexWrap: 'nowrap', gap: 4 }}>
                {editando === h.id ? (
                  <>
                    <input value={nombre} onChange={(e) => setNombre(e.target.value)} aria-label="Nuevo nombre" style={{ flex: 1, minWidth: 0, minHeight: 34 }}
                      onKeyDown={(e) => { if (e.key === 'Enter') { if (nombre.trim()) { const r = separarEmoji(nombre); act.renombrarHabito(h.id, r.resto || nombre.trim(), r.emo); } setEditando(null); } }} />
                    <select aria-label="Grupo" value={grupoDe(h)} style={{ minHeight: 34, padding: '0 4px', fontSize: 13 }} onChange={(e) => act.cambiarGrupoHabito(h.id, e.target.value)}>
                      {GRUPOS.map((g) => <option key={g.id} value={g.id}>{g.emo}</option>)}
                    </select>
                    <button className="btn primario" style={{ minHeight: 34, padding: '0 8px' }} onClick={() => { if (nombre.trim()) { const r = separarEmoji(nombre); act.renombrarHabito(h.id, r.resto || nombre.trim(), r.emo); } setEditando(null); }}>OK</button>
                  </>
                ) : (
                  <button style={{ flex: 1, border: 0, background: 'transparent', textAlign: 'left', fontSize: 14, fontWeight: 500, padding: '4px 0' }}
                    onClick={() => { setEditando(h.id); setNombre(h.name); }}>{emojiDe(h)} {h.name}</button>
                )}
                {borrando === h.id ? (
                  <button className="pill" style={{ border: 0, background: '#b91c1c', color: '#fff' }} onClick={() => { act.borrarHabito(h.id); setBorrando(null); }}>¿Borrar?</button>
                ) : (
                  <button className="btn-x" aria-label={`Borrar ${h.name}`} onClick={() => { setBorrando(h.id); setTimeout(() => setBorrando(null), 3000); }}>×</button>
                )}
              </div>,
              <label key={h.id + 'f'} className="fijo2" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 10, color: 'var(--muted)' }}>
                <input type="number" min="1" max="7" value={h.frec || 7} aria-label={`Veces por semana de ${h.name}`}
                  style={{ width: 48, minHeight: 32, padding: 0, textAlign: 'center', fontWeight: 700 }}
                  onChange={(e) => { const v = parseInt(e.target.value, 10); if (v >= 1 && v <= 7) act.cambiarFrecHabito(h.id, v); }} />
                x/sem
              </label>,
              ...diasNums.map((d) => {
                const f = fechaDia(d);
                const iso = isoDia(d);
                if (futuro(f)) return <span key={h.id + iso} className="celda-mes futuro" />;
                const on = hecho(h, iso);
                return (
                  <button key={h.id + iso} className="celda-mes" aria-pressed={on} aria-label={`${h.name} día ${d}`}
                    style={on ? { background: SEMANAS[semDe(d)][2], borderColor: SEMANAS[semDe(d)][2] } : iso === hoy ? { background: 'var(--today)' } : undefined}
                    onClick={() => act.toggleHabito(h.id, iso)}>
                    {on ? '✓' : ''}
                  </button>
                );
              }),
            ])}
          </div>
        </div>
      </section>

      {/* Resumen por semana */}
      <section className="card">
        <h2>Resumen por semana</h2>
        <div className="grid" style={{ '--min': '150px', gap: 12 }}>
          {semanas.map((w, i) => {
            const len = w.b - w.a + 1;
            const total = hs.reduce((a, h) => a + metaDe(h, len), 0);
            const hechas = hs.reduce((a, h) => a + Math.min(hechasEn(h, w.a, w.b), metaDe(h, len)), 0);
            const pct = total ? Math.round((hechas / total) * 100) : 0;
            const [bg, fg, ac] = SEMANAS[i];
            return (
              <div key={i} style={{ borderRadius: 14, background: bg, color: fg, padding: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <b style={{ fontSize: 13, letterSpacing: '0.05em' }}>SEMANA {i + 1}</b>
                <Ring pct={pct} size={76} grosor={9} color={ac} fondo="#ffffff">
                  <span style={{ fontFamily: "'Space Grotesk'", fontWeight: 700, fontSize: 17 }}>{pct}%</span>
                </Ring>
                <div style={{ width: '100%', fontSize: 13, display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div className="fila entre"><span>Total</span><b>{total}</b></div>
                  <div className="fila entre"><span>Realizadas</span><b>{hechas}</b></div>
                  <div className="fila entre"><span>Por hacer</span><b>{total - hechas}</b></div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Progreso por hábito */}
      <section className="card">
        <h2>Progreso de cada hábito en el mes</h2>
        <div className="grid" style={{ '--min': '280px', gap: '12px 28px' }}>
          {hs.map((h) => {
            const meta = metaDe(h, nDias);
            const n = hechasEn(h, 1, nDias);
            const pct = meta ? Math.min(100, Math.round((n / meta) * 100)) : 0;
            return (
              <div key={h.id} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div className="fila entre" style={{ flexWrap: 'nowrap' }}>
                  <b style={{ fontWeight: 600, fontSize: 14 }}>{h.name}</b>
                  <span className="muted chico" style={{ whiteSpace: 'nowrap' }}>{n}/{meta} · racha {rachaDe(h)}</span>
                </div>
                <div className="barra"><div style={{ width: `${pct}%`, background: pct >= 50 ? '#15803d' : pct >= 20 ? '#d97706' : '#b91c1c' }} /></div>
              </div>
            );
          })}
        </div>
        <p className="vacio chico" style={{ lineHeight: 1.5 }}>
          FREC es cuántas veces por semana querés cumplir cada hábito (diario = 7). Los porcentajes se calculan contra esa frecuencia: cumplir 2 de 2 es 100% aunque no lo hagas todos los días. Tocá el nombre para renombrar y la × para borrar.
        </p>
      </section>
      </>)}
    </>
  );
}
