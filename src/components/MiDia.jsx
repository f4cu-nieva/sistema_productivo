import { hoyISO, lunesDe, aISO } from '../lib/util.js';
import { XP } from '../lib/progreso.js';
import { emojiDe } from '../lib/habitos.js';
import { ocurre } from '../pages/Calendario.jsx';
import { COMIDAS, rutinasDelDia, entrenoHecho } from '../lib/salud.js';

const aMin = (h) => { const [a, b] = (h || '0:0').split(':').map(Number); return a * 60 + b; };

function Tarjeta({ titulo, link, onLink, abierta = true, children }) {
  return (
    <details open={abierta}>
      <summary>
        <h2>{titulo}</h2>
        <span className="fila" style={{ gap: 10, flexWrap: 'nowrap' }}>
          <button className="link-accion" style={{ minHeight: 24 }} onClick={(e) => { e.preventDefault(); onLink(); }}>{link} →</button>
          <span className="chev" aria-hidden="true">▼</span>
        </span>
      </summary>
      <div className="cuerpo">{children}</div>
    </details>
  );
}

export default function MiDia({ data, act, irA, avisar }) {
  const hoy = hoyISO();
  const ahora = new Date();
  const minAhora = ahora.getHours() * 60 + ahora.getMinutes();

  const tareasHoy = (data.tasks || []).filter((t) => t.dia === hoy);
  const tarOk = tareasHoy.filter((t) => t.status === 'done').length;
  const habOk = data.habits.filter((h) => h.log?.[hoy]).length;
  const rutHoy = rutinasDelDia(data.fisico, hoy);
  const entrenado = entrenoHecho(data, hoy);
  const hayEntreno = rutHoy.length > 0 || entrenado;
  const total = tareasHoy.length + data.habits.length + (hayEntreno ? 1 : 0);
  const hechos = tarOk + habOk + (hayEntreno && entrenado ? 1 : 0);
  const pct = total ? Math.round((hechos / total) * 100) : 0;

  const agenda = [
    ...(data.events || []).filter((e) => ocurre(e, hoy)).map((e) => ({ id: e.id, ini: e.inicio, fin: e.fin, t: e.titulo })),
    ...tareasHoy.filter((t) => t.hora).map((t) => ({ id: t.id, ini: t.hora, fin: t.fin, t: t.text })),
  ].sort((a, b) => aMin(a.ini) - aMin(b.ini));

  const plan = data.nutricion?.plan?.[hoy] || {};
  const recetas = data.nutricion?.recetas || [];
  const comidas = COMIDAS.map(([c, emo]) => {
    const v = plan[c];
    const r = v?.r ? recetas.find((x) => x.id === v.r) : null;
    return { c, emo, t: r ? `${r.emo || '🍳'} ${r.n}` : v?.t || '' };
  });
  const comPlan = comidas.filter((c) => c.t).length;

  const lunes = aISO(lunesDe(new Date()));
  const semEnt = (data.fisico?.entrenos || []).filter((e) => e.f >= lunes && e.f <= hoy).length;
  const pesos = [...(data.fisico?.pesos || [])].sort((a, b) => a.f.localeCompare(b.f));
  const ultPeso = pesos[pesos.length - 1];
  const pesadoHoy = ultPeso?.f === hoy;
  const esDomingo = ahora.getDay() === 0;

  const tildarTarea = (t) => {
    const ok = t.status === 'done';
    act.moverTarea(t.id, ok ? 'todo' : 'done');
    avisar(ok ? `−${XP.tarea} XP` : `+${XP.tarea} XP · tarea terminada`);
  };
  const tildarHabito = (h) => {
    act.toggleHabito(h.id, hoy);
    avisar(h.log?.[hoy] ? `−${XP.habito} XP` : `+${XP.habito} XP`);
  };

  return (
    <section aria-label="Mi día" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="card oscura" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px' }}>
        <div>
          <b style={{ fontFamily: "'Space Grotesk'", fontSize: 22 }}>☀️ Mi día</b>
          <div className="muted">{pct === 100 ? '¡Día completo! 🎉' : pct >= 50 ? 'Vas bien, te queda poco 💪' : 'Arrancá por lo más fácil 🙂'}</div>
        </div>
        <div className="fila" style={{ flex: '1 1 220px', maxWidth: 360, flexWrap: 'nowrap', gap: 12 }}>
          <div className="barra" style={{ flex: 1, height: 10 }}><div style={{ width: `${pct}%`, background: '#f97316' }} /></div>
          <b style={{ whiteSpace: 'nowrap' }}>{hechos} de {total}</b>
        </div>
      </div>
      <div className="mi-dia">
        <Tarjeta titulo="📅 Agenda de hoy" link="Calendario" onLink={() => irA('calendario')}>
          {agenda.length === 0 && <p className="vacio">No tenés nada con horario hoy.</p>}
          {agenda.map((a) => {
            const paso = a.fin && aMin(a.fin) > aMin(a.ini) && aMin(a.fin) < minAhora;
            const ahoraSi = aMin(a.ini) <= minAhora && (!a.fin || aMin(a.fin) <= aMin(a.ini) || aMin(a.fin) > minAhora);
            return (
              <div key={a.id} className="agenda-item" style={{ opacity: paso ? 0.55 : 1 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-text)', minWidth: 84 }}>{a.ini}{a.fin ? ` – ${a.fin}` : ''}</span>
                <span style={{ flex: 1, fontSize: 14 }}>{a.t}</span>
                <span className="muted" style={{ fontSize: 11 }}>{paso ? 'Hecho' : ahoraSi ? 'Ahora' : ''}</span>
              </div>
            );
          })}
        </Tarjeta>

        <Tarjeta titulo={`✅ Tareas de hoy · ${tarOk}/${tareasHoy.length}`} link="Planificador" onLink={() => irA('tareas')}>
          {tareasHoy.length === 0 && <p className="vacio">No cargaste tareas para hoy.</p>}
          {tareasHoy.map((t) => {
            const ok = t.status === 'done';
            return (
              <button key={t.id} className="fila" style={{ flexWrap: 'nowrap', minHeight: 40, border: 0, background: 'transparent', textAlign: 'left', padding: '0 4px' }} aria-pressed={ok} onClick={() => tildarTarea(t)}>
                <span aria-hidden="true" className="check" style={{ width: 22, height: 22, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#fff', background: ok ? '#15803d' : 'transparent', borderColor: ok ? '#15803d' : 'var(--line3)' }}>{ok ? '✓' : ''}</span>
                <span style={{ fontSize: 14, textDecoration: ok ? 'line-through' : 'none', color: ok ? 'var(--muted)' : 'var(--ink)' }}>{t.text}</span>
                {t.status === 'doing' && <span className="pill" style={{ background: 'var(--accentbg)', color: 'var(--accent-text)', marginLeft: 'auto' }}>En proceso</span>}
              </button>
            );
          })}
        </Tarjeta>

        <Tarjeta titulo={`🔥 Hábitos · ${habOk}/${data.habits.length}`} link="Hábitos" onLink={() => irA('habitos')}>
          <div className="fila">
            {data.habits.map((h) => (
              <button key={h.id} className={'chip' + (h.log?.[hoy] ? ' on' : '')} style={{ minHeight: 40 }} aria-pressed={!!h.log?.[hoy]} onClick={() => tildarHabito(h)}>
                {h.log?.[hoy] ? '✓ ' : ''}{emojiDe(h)} {h.name}
              </button>
            ))}
          </div>
        </Tarjeta>

        <Tarjeta titulo={`🍽️ Comidas · ${comPlan}/4`} link="Nutrición" onLink={() => irA('nutricion')} abierta={false}>
          {comidas.map((c) => (
            <div key={c.c} className="fila chico" style={{ flexWrap: 'nowrap' }}>
              <span className="muted" style={{ width: 96 }}>{c.emo} {c.c}</span>
              <span style={{ fontWeight: c.t ? 600 : 400, color: c.t ? 'var(--ink)' : 'var(--muted)' }}>{c.t || 'Sin planificar'}</span>
            </div>
          ))}
        </Tarjeta>

        <Tarjeta titulo="🏋️ Entrenamiento" link="Físico" onLink={() => irA('fisico')}>
          {entrenado ? (
            <div className="aviso verde-suave">✅ Ya entrenaste hoy. ¡Bien ahí!</div>
          ) : (
            <>
              <p style={{ margin: '0 0 4px' }}>
                {rutHoy.length ? <>Hoy toca <b>{rutHoy.map((r) => `${r.emo} ${r.n}`).join(' o ')}</b>.</> : 'Hoy no tenés rutina: día de descanso 😌.'} Llevás {semEnt} esta semana.
              </p>
              {rutHoy.length === 1 ? (
                <button className="btn primario" style={{ alignSelf: 'flex-start' }} onClick={() => { act.marcarEntreno(rutHoy[0], hoy); avisar('💪 ¡Entrenamiento marcado!'); }}>Marcar que entrené</button>
              ) : (
                <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => irA('fisico')}>Elegir rutina</button>
              )}
            </>
          )}
        </Tarjeta>

        <Tarjeta titulo="⚖️ Pesaje semanal" link="Progreso" onLink={() => irA('fisico')} abierta={false}>
          {pesadoHoy
            ? <p style={{ margin: 0 }}>✅ Ya te pesaste hoy: <b>{String(ultPeso.peso).replace('.', ',')} kg</b>.</p>
            : <p style={{ margin: 0 }}>{esDomingo ? 'Hoy es domingo: día de pesaje.' : 'Pesate una vez por semana, el domingo.'} {ultPeso ? <>La última vez: <b>{String(ultPeso.peso).replace('.', ',')} kg</b>.</> : ''}</p>}
          {pesos.length > 1 && (() => { const d = ultPeso.peso - pesos[0].peso; return <b className="chico" style={{ color: d <= 0 ? 'var(--green)' : 'var(--red)' }}>{d <= 0 ? '📉' : '📈'} {d > 0 ? '+' : '−'}{Math.abs(d).toFixed(1).replace('.', ',')} kg desde que empezaste</b>; })()}
        </Tarjeta>
      </div>
    </section>
  );
}
