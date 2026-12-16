import { useState, useRef, useEffect } from 'react';
import { aISO, hoyISO, deISO, lunesDe, sumarDias, nuevoId, MESES_CORTOS } from '../lib/util.js';
import { esEntreno } from '../lib/habitos.js';
import { EMOJIS_RUTINA, rutinasDelDia, idxLunes, fmtKg, aNum, RUTINAS_CASA } from '../lib/salud.js';

const DLL = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const DOWL = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const fd = (iso) => { const d = deISO(iso); return `${d.getDate()} ${MESES_CORTOS[d.getMonth()]}`; };
const nf = (x, dec = 1) => (x == null || isNaN(x) ? '–' : Number(x).toFixed(dec).replace('.', ','));
const sig = (x, dec = 1) => (x > 0 ? '+' : x < 0 ? '−' : '±') + nf(Math.abs(x), dec);

function EditorRutina({ inicial, rutinas, nombresEj, guardar, cerrar, avisar }) {
  const [ed, setEd] = useState(inicial);
  const set = (k, v) => setEd({ ...ed, [k]: v });
  const setEj = (i, k, v) => set('ej', ed.ej.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const ok = () => {
    const n = ed.n.trim();
    if (!n) { avisar('Ponele un nombre a la rutina'); return; }
    const ej = ed.ej.filter((x) => x.n.trim()).map((x) => ({ n: x.n.trim().charAt(0).toUpperCase() + x.n.trim().slice(1), series: parseInt(x.series, 10) || 1, reps: parseInt(x.reps, 10) || 1, kg: aNum(x.kg) || 0 }));
    if (!ej.length) { avisar('Agregá al menos un ejercicio'); return; }
    const r = { id: ed.id || nuevoId('r'), n: n.charAt(0).toUpperCase() + n.slice(1), emo: ed.emo, dias: [...ed.dias].sort(), ej };
    guardar(ed.id ? rutinas.map((x) => (x.id === ed.id ? r : x)) : [...rutinas, r], r);
    avisar(ed.id ? 'Rutina actualizada · se usa desde ahora' : 'Rutina creada');
    cerrar();
  };
  return (
    <div className="modal-fondo" onClick={(e) => { if (e.target === e.currentTarget) cerrar(); }}>
      <div role="dialog" aria-modal="true" aria-label={ed.id ? 'Editar rutina' : 'Nueva rutina'} className="modal">
        <div className="fila entre"><h2>{ed.id ? 'Editar rutina' : 'Nueva rutina'}</h2><button className="btn-x" aria-label="Cerrar" onClick={cerrar}>×</button></div>
        <label className="campo">Nombre<input value={ed.n} onChange={(e) => set('n', e.target.value)} placeholder="Ej: Pecho y tríceps" /></label>
        <div className="fila" style={{ gap: 6 }}>
          {EMOJIS_RUTINA.map((x) => <button key={x} className={'emo-btn' + (ed.emo === x ? ' on' : '')} aria-pressed={ed.emo === x} aria-label={`Usar ${x}`} onClick={() => set('emo', x)}>{x}</button>)}
        </div>
        <span className="muted chico">¿Qué días la hacés? (opcional, para que Mi día y Nutrición sepan qué toca)</span>
        <div className="fila" style={{ gap: 6 }}>
          {DLL.map((l, d) => { const on = ed.dias.includes(d); return (
            <button key={l} className={'chip-chico' + (on ? ' on' : '')} style={{ minWidth: 48 }} aria-pressed={on} onClick={() => set('dias', on ? ed.dias.filter((x) => x !== d) : [...ed.dias, d])}>{l}</button>
          ); })}
        </div>
        <b>Ejercicios</b>
        <datalist id="ejercicios">{nombresEj.map((n) => <option key={n} value={n} />)}</datalist>
        {ed.ej.map((x, i) => (
          <div key={i} className="ej-bloque">
            <div className="fila" style={{ flexWrap: 'nowrap' }}>
              <span className="num-circ">{i + 1}</span>
              <input list="ejercicios" value={x.n} onChange={(e) => setEj(i, 'n', e.target.value)} placeholder="Ej: Press militar" aria-label="Ejercicio" style={{ flex: 1, minWidth: 0 }} />
              <button className="btn-x" aria-label="Quitar ejercicio" onClick={() => set('ej', ed.ej.filter((_, j) => j !== i))}>×</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
              <label className="campo" style={{ fontSize: 11 }}>Series<input type="number" value={x.series} onChange={(e) => setEj(i, 'series', e.target.value)} style={{ width: '100%', minWidth: 0 }} /></label>
              <label className="campo" style={{ fontSize: 11 }}>Reps<input type="number" value={x.reps} onChange={(e) => setEj(i, 'reps', e.target.value)} style={{ width: '100%', minWidth: 0 }} /></label>
              <label className="campo" style={{ fontSize: 11 }}>Peso (kg)<input inputMode="decimal" value={x.kg} placeholder="vacío = corporal" onChange={(e) => setEj(i, 'kg', e.target.value)} style={{ width: '100%', minWidth: 0 }} /></label>
            </div>
          </div>
        ))}
        <button className="btn btn-punteado" onClick={() => set('ej', [...ed.ej, { n: '', series: '3', reps: '10', kg: '' }])}>+ Agregar ejercicio</button>
        <button className="btn primario" onClick={ok}>Guardar rutina</button>
        {ed.id && <button className="link-accion" style={{ color: 'var(--red)', alignSelf: 'center' }} onClick={() => { guardar(rutinas.filter((x) => x.id !== ed.id)); avisar('Rutina borrada (tu historial queda)'); cerrar(); }}>Borrar rutina</button>}
      </div>
    </div>
  );
}

function Entrenamiento({ data, act, avisar }) {
  const hoy = hoyISO();
  const fis = data.fisico;
  const [ed, setEd] = useState(null);
  const [ejSel, setEjSel] = useState('');
  const rutinas = fis.rutinas || [];
  const entrenos = fis.entrenos || [];
  const hoyEnt = entrenos.find((e) => e.f === hoy);
  const rutHoy = rutinasDelDia(fis, hoy);
  const habEnt = data.habits.find(esEntreno);
  const META = habEnt?.frec || 4;
  const lunes = aISO(lunesDe(new Date()));
  const semana = entrenos.filter((e) => e.f >= lunes && e.f <= hoy).length;
  let racha = 0;
  for (let i = 1; i < 260; i++) {
    const a = aISO(sumarDias(lunesDe(new Date()), -7 * i)), b = aISO(sumarDias(lunesDe(new Date()), -7 * i + 6));
    if (entrenos.filter((e) => e.f >= a && e.f <= b).length >= Math.min(3, META)) racha++; else break;
  }
  if (semana >= Math.min(3, META)) racha++;
  const nombresEj = [...new Set([...entrenos.flatMap((e) => e.ej.map((x) => x.n)), ...rutinas.flatMap((r) => r.ej.map((x) => x.n))])].sort();
  const ej = ejSel || nombresEj[0] || '';
  const hist = [...entrenos].sort((a, b) => a.f.localeCompare(b.f)).map((e) => ({ f: e.f, x: e.ej.find((x) => x.n === ej) })).filter((r) => r.x);
  const usaKg = hist.some((r) => r.x.kg > 0);
  const val = (r) => (usaKg ? r.x.kg : r.x.reps);
  const maxV = Math.max(1, ...hist.map(val));
  const dif = hist.length > 1 ? val(hist[hist.length - 1]) - val(hist[0]) : 0;
  const ult = [...entrenos].sort((a, b) => b.f.localeCompare(a.f)).slice(0, 6);
  const guardarRutinas = (rs, cambiada) => {
    let ents = entrenos;
    if (cambiada) ents = entrenos.map((e) => (e.f === hoy && e.rid === cambiada.id ? { ...e, rutina: cambiada.n, ej: cambiada.ej.map((x) => ({ ...x })) } : e));
    act.actualizarFisico({ rutinas: rs, entrenos: ents });
  };
  const marcar = (r) => {
    const prs = r.ej.filter((x) => { const u = entrenos.flatMap((e) => e.ej).filter((y) => y.n === x.n); return x.kg && u.length && x.kg > Math.max(...u.map((y) => y.kg || 0)); }).map((x) => x.n);
    act.marcarEntreno(r, hoy);
    avisar(prs.length ? `🏆 ¡Récord en ${prs.join(', ')}!` : '💪 ¡Entrenamiento marcado!');
  };

  return (
    <>
      <section className="card oscura" style={{ gap: 14 }}>
        <div className="fila entre" style={{ alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontFamily: "'Space Grotesk'", fontSize: 22, fontWeight: 700 }}>
              {hoyEnt ? `✅ Hoy entrenaste ${hoyEnt.rutina}` : rutHoy.length ? `Hoy toca ${rutHoy.map((r) => `${r.emo} ${r.n}`).join(' o ')}` : 'Hoy no tenés rutina planificada'}
            </div>
            <span className="muted">{hoyEnt ? 'Se marcó GYM ✓ en Nutrición, en Mi día y en tu hábito.' : '¿Entrenaste? Tocá la rutina que hiciste y listo.'}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
            <span className="muted chico">Esta semana · 🔥 racha {racha} sem.</span>
            <b style={{ fontSize: 20 }}>{semana} de {META}</b>
            <div className="barra" style={{ width: 150 }}><div style={{ width: `${Math.min(100, (semana / META) * 100)}%`, background: '#f97316' }} /></div>
          </div>
        </div>
        {!hoyEnt && (
          <div className="fila">
            {rutinas.map((r) => {
              const toca = (r.dias || []).includes(idxLunes(hoy));
              return <button key={r.id} className={'btn ' + (toca ? 'primario' : '')} style={{ minHeight: 48 }} onClick={() => marcar(r)}>✓ {r.emo} {r.n}</button>;
            })}
            {rutinas.length === 0 && <span className="muted">Creá tu primera rutina abajo.</span>}
          </div>
        )}
        {hoyEnt && <button className="btn fantasma" style={{ alignSelf: 'flex-start' }} onClick={() => act.desmarcarEntreno(hoy)}>Deshacer</button>}
      </section>

      <div className="fila" style={{ alignItems: 'flex-start', gap: 16 }}>
        <section className="card" style={{ flex: '999 1 420px' }}>
          <div className="fila entre"><h2>Mis rutinas</h2><button className="btn" onClick={() => setEd({ id: null, n: '', emo: '💪', dias: [], ej: [{ n: '', series: '3', reps: '10', kg: '' }] })}>+ Nueva</button></div>
          <p className="muted chico" style={{ margin: 0 }}>Las armás una vez. Si un día subís el peso, tocás Editar y cambiás el número.</p>
          {!rutinas.some((r) => r.id.startsWith('c-')) && (
            <div className="aviso naranja-suave" style={{ flexWrap: 'wrap', gap: 10, padding: '10px 14px', height: 'auto' }}>
              <span>🏠 ¿Usás el plan de entrenamiento en casa? Carga las 5 rutinas (torso, pierna y cardio) con sus días.</span>
              <button className="btn primario btn-mini" onClick={() => {
                const sinEjemplos = rutinas.filter((r) => !['pecho', 'espalda', 'piernas'].includes(r.id));
                act.actualizarFisico({ rutinas: [...sinEjemplos, ...RUTINAS_CASA] });
                avisar('Rutinas cargadas · editá cada una para poner tus pesos');
              }}>Cargar plan en casa</button>
            </div>
          )}
          <div className="grid" style={{ '--min': '230px', gap: 10 }}>
            {rutinas.map((r) => (
              <div key={r.id} className="ej-bloque">
                <div className="fila" style={{ flexWrap: 'nowrap' }}>
                  <span aria-hidden="true" className="hab-icono chico-icono" style={{ background: 'var(--accentbg)' }}>{r.emo}</span>
                  <div style={{ flex: 1, minWidth: 0 }}><b>{r.n}</b><div className="muted chico">📅 {(r.dias || []).length ? [...r.dias].sort().map((d) => DLL[d]).join(' · ') : 'Sin día fijo'}</div></div>
                  <button className="btn btn-mini" onClick={() => setEd({ id: r.id, n: r.n, emo: r.emo, dias: [...(r.dias || [])], ej: r.ej.map((x) => ({ n: x.n, series: String(x.series), reps: String(x.reps), kg: x.kg ? String(x.kg).replace('.', ',') : '' })) })}>✏️ Editar</button>
                </div>
                {r.ej.map((x) => <div key={x.n} className="fila entre chico" style={{ flexWrap: 'nowrap' }}><span className="muted">{x.n}</span><b style={{ whiteSpace: 'nowrap' }}>{x.series} × {x.reps} · {fmtKg(x.kg)}</b></div>)}
              </div>
            ))}
          </div>
        </section>

        <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="card">
            <h2>📈 Progreso por ejercicio</h2>
            {hist.length === 0 && nombresEj.length === 0 && <p className="vacio">Marcá tus entrenamientos y acá vas a ver cómo subís de peso.</p>}
            {nombresEj.length > 0 && (
              <>
                <label className="campo">Ejercicio
                  <select value={ej} onChange={(e) => setEjSel(e.target.value)}>{nombresEj.map((n) => <option key={n}>{n}</option>)}</select>
                </label>
                {hist.length > 0 ? (
                  <>
                    <div className="fila"><span className="muted chico">🏆 Récord:</span><b style={{ fontFamily: "'Space Grotesk'", fontSize: 24 }}>{usaKg ? fmtKg(maxV) : `${maxV} reps`}</b></div>
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 150 }}>
                      {hist.slice(-8).map((r) => (
                        <div key={r.f} style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                          <span style={{ fontSize: 11, fontWeight: 700 }}>{usaKg ? nf(r.x.kg, r.x.kg % 1 ? 1 : 0) : r.x.reps}</span>
                          <div style={{ width: '100%', maxWidth: 36, height: Math.max(6, (val(r) / maxV) * 110), borderRadius: '6px 6px 2px 2px', background: val(r) === maxV ? '#f97316' : 'var(--line3)' }} />
                          <span className="muted" style={{ fontSize: 10, whiteSpace: 'nowrap' }}>{fd(r.f)}</span>
                        </div>
                      ))}
                    </div>
                    <b style={{ fontSize: 14 }}>{hist.length < 2 ? 'Marcalo un par de veces para ver tu progreso' : dif > 0 ? `📈 Subiste ${nf(dif, dif % 1 ? 1 : 0)}${usaKg ? ' kg' : ' reps'} desde ${fd(hist[0].f)}` : dif < 0 ? `📉 Bajaste ${nf(-dif)}${usaKg ? ' kg' : ' reps'}` : '➖ Mismo peso que al empezar: probá subir un poco'}</b>
                  </>
                ) : <p className="vacio">Todavía no hiciste este ejercicio.</p>}
              </>
            )}
          </section>
          <section className="card" style={{ gap: 4 }}>
            <h2 style={{ marginBottom: 8 }}>Últimos entrenamientos</h2>
            {ult.length === 0 && <p className="vacio">Todavía no marcaste ninguno.</p>}
            {ult.map((e) => (
              <div key={e.id} className="lista-item">
                <span aria-hidden="true" style={{ fontSize: 20 }}>{rutinas.find((r) => r.id === e.rid)?.emo || '🏋️'}</span>
                <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 14 }}>{e.rutina}</b><div className="muted chico">{DOWL[deISO(e.f).getDay()]} {fd(e.f)}</div></div>
                <button className="btn-x" aria-label="Borrar entrenamiento" onClick={() => act.actualizarFisico({ entrenos: entrenos.filter((x) => x.id !== e.id) })}>×</button>
              </div>
            ))}
          </section>
        </div>
      </div>
      {ed && <EditorRutina inicial={ed} rutinas={rutinas} nombresEj={nombresEj} guardar={guardarRutinas} cerrar={() => setEd(null)} avisar={avisar} />}
    </>
  );
}

function PesoMedidas({ data, act, avisar }) {
  const hoy = hoyISO();
  const fis = data.fisico;
  const reg = [...(fis.pesos || [])].sort((a, b) => a.f.localeCompare(b.f));
  const [f, setF] = useState({ peso: '', cintura: '', pecho: '', brazo: '', muslo: '' });
  const ult = reg[reg.length - 1], pri = reg[0], hace4 = reg[Math.max(0, reg.length - 5)];
  const objetivo = fis.objetivo;
  const registrar = () => {
    const peso = aNum(f.peso);
    if (!peso) { avisar('Poné al menos tu peso'); return; }
    const r = { f: hoy, peso, cintura: aNum(f.cintura), pecho: aNum(f.pecho), brazo: aNum(f.brazo), muslo: aNum(f.muslo) };
    act.actualizarFisico({ pesos: [...(fis.pesos || []).filter((x) => x.f !== hoy), r] });
    setF({ peso: '', cintura: '', pecho: '', brazo: '', muslo: '' });
    avisar(ult && ult.f !== hoy ? `Registro guardado · ${sig(peso - ult.peso)} kg vs la vez anterior` : 'Registro guardado');
  };
  const W = 640, H = 200, PL = 40, PR = 16, PT = 16, PB = 28;
  const ps = reg.map((r) => r.peso);
  const lo = reg.length ? Math.floor(Math.min(...ps, objetivo || Infinity) - 0.5) : 0;
  const hi = reg.length ? Math.ceil(Math.max(...ps) + 0.5) : 1;
  const X = (i) => PL + (reg.length <= 1 ? (W - PL - PR) / 2 : (i * (W - PL - PR)) / (reg.length - 1));
  const Y = (v) => PT + ((hi - v) * (H - PT - PB)) / Math.max(1, hi - lo);
  const paso = hi - lo > 8 ? 2 : 1;
  const ticks = []; for (let v = lo; v <= hi; v += paso) ticks.push(v);
  const med = (k, ultima) => { const xs = reg.filter((r) => r[k] != null); return xs.length ? (ultima ? xs[xs.length - 1][k] : xs[0][k]) : null; };
  const MED = [['cintura', 'Cintura', '📏', -1], ['pecho', 'Pecho', '🫁', 1], ['brazo', 'Brazo', '💪', 1], ['muslo', 'Muslo', '🦵', 1]];
  const esDomingo = new Date().getDay() === 0;

  return (
    <>
      <div className="grid" style={{ '--min': '160px' }}>
        <div className="stat" style={{ background: '#1c1e24', color: '#f5f4ef', border: 0 }}><div style={{ color: '#b9bcc6', fontSize: 13 }}>⚖️ Peso actual</div><div className="num">{ult ? `${nf(ult.peso)} kg` : '–'}</div><div style={{ color: '#b9bcc6', fontSize: 12 }}>{ult ? fd(ult.f) : 'Registrá tu primer peso'}</div></div>
        <div className="stat"><div className="muted chico">Desde que empezaste</div><div className="num" style={{ fontSize: 26 }}>{reg.length > 1 ? `${sig(ult.peso - pri.peso)} kg` : '–'}</div><div className="muted chico">{pri ? `desde el ${fd(pri.f)}` : ''}</div></div>
        <div className="stat"><div className="muted chico">Último mes</div><div className="num" style={{ fontSize: 26 }}>{reg.length > 1 ? `${sig(ult.peso - hace4.peso)} kg` : '–'}</div></div>
        <div className="stat" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label className="fila entre muted chico">🎯 Objetivo
            <span className="fila" style={{ gap: 4 }}><input type="number" step="0.5" value={objetivo ?? ''} placeholder="kg" aria-label="Peso objetivo en kg" style={{ width: 76, minHeight: 34, fontWeight: 700 }}
              onChange={(e) => { const v = aNum(e.target.value); act.actualizarFisico({ objetivo: v && v > 30 && v < 250 ? v : null }); }} />kg</span>
          </label>
          {objetivo && ult && pri ? (() => { const pct = Math.max(0, Math.min(100, Math.round(((pri.peso - ult.peso) / Math.max(0.1, pri.peso - objetivo)) * 100))); return (<>
            <div className="barra"><div style={{ width: `${pct}%`, background: '#f97316' }} /></div>
            <span className="muted chico">{ult.peso - objetivo > 0 ? `Te faltan ${nf(ult.peso - objetivo)} kg` : '¡Llegaste a tu objetivo! 🎉'} · {pct}%</span>
          </>); })() : <span className="muted chico">Poné tu peso objetivo</span>}
        </div>
      </div>

      <div className="fila" style={{ alignItems: 'flex-start', gap: 16 }}>
        <section className="card" style={{ flex: '999 1 460px', minWidth: 0 }}>
          <h2>Evolución del peso</h2>
          {reg.length === 0 ? <p className="vacio">Cuando registres tu peso vas a ver el gráfico acá.</p> : (
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Gráfico de peso" style={{ width: '100%', height: 'auto', display: 'block' }}>
              {ticks.map((v) => <g key={v}><line x1={PL} x2={W - PR} y1={Y(v)} y2={Y(v)} style={{ stroke: 'var(--line)' }} /><text x="32" y={Y(v) + 4} textAnchor="end" fontSize="11" style={{ fill: 'var(--muted)' }}>{v}</text></g>)}
              {objetivo && objetivo >= lo && <><line x1={PL} x2={W - PR} y1={Y(objetivo)} y2={Y(objetivo)} stroke="#16a34a" strokeWidth="1.5" strokeDasharray="6 5" /><text x={W - PR} y={Y(objetivo) - 5} textAnchor="end" fontSize="11" fontWeight="700" fill="#16a34a">Objetivo {nf(objetivo)} kg</text></>}
              {reg.length > 1 && <polyline points={reg.map((r, i) => `${X(i)},${Y(r.peso)}`).join(' ')} fill="none" stroke="#f97316" strokeWidth="3" strokeLinejoin="round" />}
              {reg.map((r, i) => <circle key={r.f} cx={X(i)} cy={Y(r.peso)} r={i === reg.length - 1 ? 6 : 3.5} fill="#f97316"><title>{fd(r.f)}: {nf(r.peso)} kg</title></circle>)}
              {reg.map((r, i) => (i % 3 === 0 || i === reg.length - 1) && <text key={'t' + r.f} x={X(i)} y={H - 8} textAnchor="middle" fontSize="11" style={{ fill: 'var(--muted)' }}>{fd(r.f)}</text>)}
            </svg>
          )}
          <p className="muted chico" style={{ margin: 0 }}>Pesate una vez por semana, el mismo día y en ayunas: lo que importa es la tendencia.</p>
        </section>
        <section className="card" style={{ flex: '1 1 280px' }}>
          {esDomingo && <div className="aviso naranja-suave">📅 Hoy es domingo: día de pesaje</div>}
          <h2>Registrar esta semana</h2>
          <label className="campo">Peso (kg)<input inputMode="decimal" value={f.peso} onChange={(e) => setF({ ...f, peso: e.target.value })} placeholder="Ej: 81,2" /></label>
          <span className="muted chico">Medidas en cm (opcional, alcanza con una vez al mes)</span>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
            {MED.map(([k, l, emo]) => <label key={k} className="campo">{emo} {l}<input inputMode="decimal" value={f[k]} placeholder="–" style={{ width: '100%', minWidth: 0 }} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}
          </div>
          <button className="btn primario" onClick={registrar}>Guardar registro</button>
        </section>
      </div>

      <div className="grid" style={{ '--min': '320px' }}>
        <section className="card">
          <h2>Medidas</h2>
          <p className="muted chico" style={{ margin: 0 }}>Si bajás cintura y subís brazo, estás recomponiendo aunque la balanza se mueva poco.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            {MED.map(([k, l, emo, bueno]) => {
              const a = med(k, true), b = med(k, false);
              const d = a != null && b != null ? a - b : 0;
              const okd = d * bueno > 0;
              return (
                <div key={k} className="ej-bloque" style={{ gap: 4 }}>
                  <span className="muted chico">{emo} {l}</span>
                  <b style={{ fontFamily: "'Space Grotesk'", fontSize: 22 }}>{a != null ? `${nf(a)} cm` : '–'}</b>
                  <span className="pill" style={{ alignSelf: 'flex-start', borderRadius: 99, background: !d ? 'var(--track)' : okd ? '#dcfce7' : '#fee2e2', color: !d ? 'var(--muted)' : okd ? '#15803d' : '#b91c1c' }}>{d ? `${sig(d)} cm` : 'sin cambios'}</span>
                </div>
              );
            })}
          </div>
        </section>
        <section className="card" style={{ gap: 4 }}>
          <h2 style={{ marginBottom: 8 }}>Historial</h2>
          {reg.length === 0 && <p className="vacio">Sin registros todavía.</p>}
          {[...reg].reverse().slice(0, 8).map((r, i, arr) => {
            const prev = reg[reg.length - 2 - i];
            const d = prev ? r.peso - prev.peso : 0;
            return (
              <div key={r.f} className="lista-item">
                <span className="muted chico" style={{ width: 56 }}>{fd(r.f)}</span>
                <b style={{ flex: 1 }}>{nf(r.peso)} kg <span className="muted chico" style={{ fontWeight: 400 }}>{[r.cintura != null ? `Cintura ${nf(r.cintura)}` : '', r.brazo != null ? `Brazo ${nf(r.brazo)}` : ''].filter(Boolean).join(' · ')}</span></b>
                <b className="chico" style={{ color: !prev || !d ? 'var(--muted)' : d < 0 ? 'var(--green)' : 'var(--red)' }}>{prev ? sig(d) : '–'}</b>
                <button className="btn-x" aria-label={`Borrar registro del ${fd(r.f)}`} onClick={() => act.actualizarFisico({ pesos: (fis.pesos || []).filter((x) => x.f !== r.f) })}>×</button>
              </div>
            );
          })}
        </section>
      </div>
    </>
  );
}

export default function Fisico({ data, act }) {
  const [tab, setTab] = useState('entreno');
  const [toast, setToast] = useState('');
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const avisar = (t) => { setToast(t); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(''), 2200); };
  return (
    <>
      <div className="encabezado">
        <div><h1>Físico</h1><p className="muted" style={{ margin: '4px 0 0' }}>Tus entrenamientos, tu peso y tus medidas.</p></div>
        <div className="segmentos" role="tablist">
          {[['entreno', '🏋️ Entrenamiento'], ['peso', '⚖️ Peso y medidas']].map(([id, l]) => (
            <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{l}</button>
          ))}
        </div>
      </div>
      {tab === 'entreno' ? <Entrenamiento data={data} act={act} avisar={avisar} /> : <PesoMedidas data={data} act={act} avisar={avisar} />}
      {toast && <div role="status" className="toast-flotante">{toast}</div>}
    </>
  );
}
