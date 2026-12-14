import { useState } from 'react';
import { aISO, hoyISO, sumarDias } from '../lib/util.js';
import {
  GRUPOS, EMOJIS_HABITO, separarEmoji, grupoDe, emojiDe, esEntreno,
  progresoSemana, progresoMes, rachaInfo, frecTexto,
} from '../lib/habitos.js';

const DIA_CORTO = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const FONDO_GRUPO = { salud: '#dcfce7', estudio: '#dbeafe', mi: '#ccfbf1' };

function NuevoHabito({ act, cerrar }) {
  const [nombre, setNombre] = useState('');
  const [grupo, setGrupo] = useState('salud');
  const [frec, setFrec] = useState(7);
  const [emo, setEmo] = useState('');
  const escrito = separarEmoji(nombre).emo;
  const vista = escrito || emo || GRUPOS.find((g) => g.id === grupo).emo;
  const agregar = () => {
    const { emo: e, resto } = separarEmoji(nombre);
    if (!resto) return;
    act.agregarHabito(resto.charAt(0).toUpperCase() + resto.slice(1), frec, grupo, e || emo || null);
    cerrar();
  };
  return (
    <section className="card">
      <div className="fila entre"><h2>Nuevo hábito</h2><button className="btn-x" aria-label="Cerrar" onClick={cerrar}>×</button></div>
      <div className="fila abajo">
        <div aria-hidden="true" className="hab-icono" style={{ background: 'var(--track)' }}>{vista}</div>
        <label className="campo" style={{ flex: '1 1 200px' }}>Nombre
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Hand grip 10 min"
            onKeyDown={(e) => { if (e.key === 'Enter') agregar(); }} />
        </label>
        <label className="campo">Grupo
          <select value={grupo} onChange={(e) => setGrupo(e.target.value)}>
            {GRUPOS.map((g) => <option key={g.id} value={g.id}>{g.emo} {g.label}</option>)}
          </select>
        </label>
        <label className="campo">Veces por semana
          <input type="number" min="1" max="7" value={frec} style={{ width: 90 }}
            onChange={(e) => setFrec(Math.min(7, Math.max(1, parseInt(e.target.value, 10) || 7)))} />
        </label>
      </div>
      <span className="muted chico">Elegí un emoji (o escribilo al principio del nombre)</span>
      <div className="fila" style={{ gap: 6 }}>
        {EMOJIS_HABITO.map((e) => (
          <button key={e} className={'emo-btn' + (emo === e ? ' on' : '')} aria-pressed={emo === e} aria-label={`Usar ${e}`}
            onClick={() => setEmo(emo === e ? '' : e)}>{e}</button>
        ))}
      </div>
      <button className="btn primario" style={{ alignSelf: 'flex-start' }} onClick={agregar}>Agregar hábito</button>
    </section>
  );
}

export default function HabitosHoy({ data, act, irA }) {
  const hoy = hoyISO();
  const [formAbierto, setFormAbierto] = useState(false);
  const ahora = new Date();
  ahora.setHours(12, 0, 0, 0);
  const ult7 = Array.from({ length: 7 }, (_, i) => sumarDias(ahora, i - 6));

  return (
    <>
      {GRUPOS.map((g) => {
        const hs = data.habits.filter((h) => grupoDe(h) === g.id);
        if (!hs.length) return null;
        const hechosHoy = hs.filter((h) => h.log?.[hoy]).length;
        return (
          <div key={g.id} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="fila" style={{ flexWrap: 'nowrap' }}>
              <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 99, background: g.color }} />
              <span aria-hidden="true">{g.emo}</span>
              <b style={{ fontSize: 13, letterSpacing: '0.1em' }}>{g.label.toUpperCase()}</b>
              <span className="muted chico">· {hechosHoy}/{hs.length} hoy</span>
              <span style={{ flex: 1, height: 1, background: 'var(--line3)' }} />
            </div>
            <div className="grid" style={{ '--min': '300px' }}>
              {hs.map((h) => {
                const ok = !!h.log?.[hoy];
                const sem = progresoSemana(h);
                const mes = progresoMes(h, ahora.getFullYear(), ahora.getMonth());
                const r = rachaInfo(h);
                return (
                  <article key={h.id} className={'hab-card' + (ok ? ' hecho' : '')}>
                    <div className="fila" style={{ flexWrap: 'nowrap', gap: 12 }}>
                      <div aria-hidden="true" className="hab-icono" style={{ background: FONDO_GRUPO[g.id] }}>{emojiDe(h)}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 16, fontWeight: 600 }}>{h.name}</div>
                        <div className="muted chico">
                          <span aria-hidden="true" style={{ filter: r.fuego ? 'none' : 'grayscale(1)', opacity: r.fuego ? 1 : 0.6 }}>🔥</span> {r.txt}
                        </div>
                      </div>
                      <button className={'hab-check' + (ok ? ' on' : '')} aria-pressed={ok} aria-label={`Marcar ${h.name} hoy`}
                        onClick={() => act.toggleHabito(h.id, hoy)}>{ok ? '✓' : ''}</button>
                    </div>
                    <div className="hab-semana">
                      <div className="fila entre chico"><span className="muted">🎯 Esta semana · {frecTexto(sem.frec)}</span><b>{sem.hechas} de {sem.frec}</b></div>
                      <div className="fila" style={{ gap: 5 }}>
                        {Array.from({ length: sem.frec }, (_, k) => (
                          <span key={k} aria-hidden="true" className={'pip' + (k < sem.hechas ? (sem.cumplida ? ' verde' : ' on') : '')}>{k < sem.hechas ? '✓' : ''}</span>
                        ))}
                        {sem.cumplida
                          ? <span className="badge-ok">✓ Meta semanal cumplida</span>
                          : <span className="muted chico">Te {sem.frec - sem.hechas === 1 ? 'falta 1' : `faltan ${sem.frec - sem.hechas}`}</span>}
                        {sem.extra > 0 && <span className="badge-extra" title="Días de más: no inflan tu progreso">⭐ +{sem.extra} extra</span>}
                      </div>
                    </div>
                    <div className="fila entre chico">
                      <span className="muted">Este mes</span>
                      <span>{mes.extra > 0 && <span style={{ color: '#b45309', fontWeight: 600, marginRight: 6 }}>+{mes.extra} extra 💪</span>}<b>{mes.validas}</b> de {mes.meta}</span>
                    </div>
                    <div className="barra" style={{ height: 6 }}><div style={{ width: `${mes.meta ? Math.min(100, (mes.validas / mes.meta) * 100) : 0}%`, background: '#f97316' }} /></div>
                    {esEntreno(h) && (
                      <button className="link-accion" onClick={() => irA('fisico')}>🏋️ Marcar la rutina de hoy →</button>
                    )}
                    <div className="hab-ult7">
                      {ult7.map((d) => {
                        const iso = aISO(d);
                        const on = !!h.log?.[iso];
                        return (
                          <div key={iso} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                            <button className={'dia-btn' + (on ? ' on' : '')} aria-pressed={on}
                              aria-label={`${h.name} ${iso === hoy ? 'hoy' : DIA_CORTO[d.getDay()] + ' ' + d.getDate()}`}
                              onClick={() => act.toggleHabito(h.id, iso)}>{on ? '✓' : ''}</button>
                            <span style={{ fontSize: 11, fontWeight: 600, color: iso === hoy ? 'var(--accent-text)' : 'var(--muted)' }}>{iso === hoy ? 'Hoy' : DIA_CORTO[d.getDay()]}</span>
                          </div>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        );
      })}
      {data.habits.length === 0 && <p className="vacio">Todavía no tenés hábitos. Creá el primero abajo.</p>}
      {formAbierto
        ? <NuevoHabito act={act} cerrar={() => setFormAbierto(false)} />
        : <button className="btn btn-punteado" onClick={() => setFormAbierto(true)}>+ Nuevo hábito</button>}
    </>
  );
}
