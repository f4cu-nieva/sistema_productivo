import { useState, useEffect, useRef } from 'react';
import Ring from '../components/Ring.jsx';
import { hoyISO } from '../lib/util.js';
import { XP } from '../lib/progreso.js';

const NOMBRES = { foco: 'Foco', corto: 'Descanso', largo: 'Descanso largo' };

const pitido = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25, 0.5].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.2, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.2);
    });
  } catch {
    // Sin audio disponible
  }
};

export default function Pomodoro({ data, act, visible }) {
  const foco = data.pomoFoco || 25;
  const desc = data.pomoDescanso || 5;
  const durDe = (m) => (m === 'foco' ? foco : m === 'corto' ? desc : desc * 3) * 60;

  const [modo, setModo] = useState('foco');
  const [restante, setRestante] = useState(durDe('foco'));
  const [finEn, setFinEn] = useState(null); // timestamp de fin si está corriendo
  const [materia, setMateria] = useState('general');
  const [aviso, setAviso] = useState('');
  const panel = useRef(null);
  const [completa, setCompleta] = useState(false);
  const [vista, setVista] = useState({ w: window.innerWidth, h: window.innerHeight });

  // El reloj se agranda según el tamaño de la pantalla
  useEffect(() => {
    const medir = () => setVista({ w: window.innerWidth, h: window.innerHeight });
    const alCambiar = () => { setCompleta(!!document.fullscreenElement); medir(); };
    window.addEventListener('resize', medir);
    document.addEventListener('fullscreenchange', alCambiar);
    return () => {
      window.removeEventListener('resize', medir);
      document.removeEventListener('fullscreenchange', alCambiar);
    };
  }, []);
  const tamReloj = Math.round(
    completa
      ? Math.min(vista.h * 0.62, vista.w * 0.8)
      : Math.max(220, Math.min(vista.h * 0.5, vista.w * (vista.w > 900 ? 0.4 : 0.8), 520))
  );
  const pantallaCompleta = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else panel.current?.requestFullscreen?.().catch(() => {});
  };

  // Referencias para usar siempre los datos más nuevos dentro del intervalo
  const ref = useRef({});
  ref.current = { act, modo, materia, foco, desc, data };

  const [confirmarCorte, setConfirmarCorte] = useState(false);

  // Solo se llama cuando el reloj llega a cero: ahí se suma el tiempo y los XP
  const terminar = () => {
    const { act: a, modo: m, materia: mat, foco: f, desc: d, data: dt } = ref.current;
    pitido();
    setFinEn(null);
    setConfirmarCorte(false);
    if (m === 'foco') {
      a.registrarPomo(mat === 'general' ? null : mat, f);
      const nombre = (dt.subjects || []).find((s) => s.id === mat)?.name || 'estudio general';
      setAviso(`+${XP.pomodoro} XP · Sumaste ${f} min a ${nombre}. Tomate el descanso.`);
      setModo('corto');
      setRestante(d * 60);
    } else {
      setAviso('Terminó el descanso. ¿Arrancamos otro?');
      setModo('foco');
      setRestante(f * 60);
    }
  };

  // Cortar antes de tiempo: no se suma nada
  const cortar = () => {
    if (modo !== 'foco') {
      setFinEn(null); setConfirmarCorte(false);
      setAviso('Salteaste el descanso.');
      setModo('foco'); setRestante(foco * 60);
      return;
    }
    if (restante >= foco * 60) return;
    if (!confirmarCorte) { setConfirmarCorte(true); return; }
    setFinEn(null); setConfirmarCorte(false);
    setAviso('Cortaste el pomodoro antes de tiempo: no se sumó tiempo ni XP.');
    setRestante(foco * 60);
  };

  useEffect(() => {
    if (!finEn) return undefined;
    const t = setInterval(() => {
      const r = Math.max(0, Math.round((finEn - Date.now()) / 1000));
      setRestante(r);
      if (r === 0) terminar();
    }, 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finEn]);

  // Mantener la pantalla encendida mientras corre (tablet al costado)
  useEffect(() => {
    if (!finEn || !('wakeLock' in navigator)) return undefined;
    let lock = null;
    navigator.wakeLock.request('screen').then((l) => { lock = l; }).catch(() => {});
    return () => { if (lock) lock.release().catch(() => {}); };
  }, [finEn]);

  // Título de la pestaña con el tiempo
  const reloj = `${String(Math.floor(restante / 60)).padStart(2, '0')}:${String(restante % 60).padStart(2, '0')}`;
  useEffect(() => {
    document.title = finEn ? `${reloj} · ${NOMBRES[modo]}` : 'Sistema Productivo';
  }, [reloj, finEn, modo]);

  const corriendo = !!finEn;
  const total = durDe(modo);

  const elegirModo = (m) => {
    setModo(m);
    setFinEn(null);
    setRestante(durDe(m));
    setAviso('');
  };
  const autoCompleta = data.pomoAutoCompleta !== false; // activado salvo que lo apagues
  const toggle = () => {
    setAviso('');
    if (corriendo) {
      setFinEn(null);
    } else {
      const r = restante > 0 ? restante : total;
      setRestante(r);
      setFinEn(Date.now() + r * 1000);
      // El navegador solo deja entrar en pantalla completa justo después de un toque, por eso va acá
      if (autoCompleta && !document.fullscreenElement) panel.current?.requestFullscreen?.().catch(() => {});
    }
  };
  const cambiarCfg = (nuevoFoco, nuevoDesc) => {
    act.cambiarPomoConfig(nuevoFoco, nuevoDesc);
    if (!corriendo) {
      setRestante((modo === 'foco' ? nuevoFoco : modo === 'corto' ? nuevoDesc : nuevoDesc * 3) * 60);
    }
  };

  const hoy = hoyISO();
  const opciones = [{ id: 'general', name: 'General' }, ...(data.subjects || [])];
  const registro = (data.subjects || []).map((s) => ({ n: s.name, min: (s.horasLog || {})[hoy] || 0 }));

  if (!visible) return null;

  return (
    <>
      <h1>Pomodoro</h1>
      <div className="fila" style={{ alignItems: 'flex-start', gap: 20 }}>
        <section ref={panel} className={'card oscura pomo' + (completa ? ' completa' : '')} style={{ flex: '999 1 420px' }}>
          <div className="fila" style={{ justifyContent: 'center' }}>
            {Object.keys(NOMBRES).map((m) => (
              <button key={m} className={'pill-modo' + (modo === m ? ' on' : '')} aria-pressed={modo === m} onClick={() => elegirModo(m)}>
                {NOMBRES[m]}
              </button>
            ))}
          </div>
          <Ring pct={(restante / total) * 100} size={tamReloj} grosor={Math.max(12, tamReloj * 0.045)} color="#f97316">
            <span style={{ fontFamily: "'Space Grotesk'", fontSize: Math.round(tamReloj * 0.23), fontWeight: 700, lineHeight: 1.1 }}>{reloj}</span>
            <span className="muted" style={{ fontSize: Math.max(15, tamReloj * 0.05) }}>{NOMBRES[modo]} · {opciones.find((o) => o.id === materia)?.name}</span>
          </Ring>
          <div className="fila" style={{ justifyContent: 'center' }}>
            <button className="btn naranja" style={{ minHeight: 52, minWidth: 140, fontSize: 17 }} onClick={toggle}>
              {corriendo ? 'Pausar' : 'Iniciar'}
            </button>
            <button className="btn fantasma" style={{ minHeight: 52 }} onClick={() => { setFinEn(null); setRestante(total); }}>Reiniciar</button>
            {confirmarCorte ? (
              <>
                <button className="btn" style={{ minHeight: 52, background: '#b91c1c', color: '#fff', borderColor: '#b91c1c' }} onClick={cortar}>Sí, cortar (no suma)</button>
                <button className="btn fantasma" style={{ minHeight: 52 }} onClick={() => setConfirmarCorte(false)}>Seguir</button>
              </>
            ) : (
              <button className="btn fantasma" style={{ minHeight: 52 }} onClick={cortar}>{modo === 'foco' ? 'Terminar' : 'Saltear descanso'}</button>
            )}
            <button className="btn fantasma" style={{ minHeight: 52 }} onClick={pantallaCompleta}>
              {completa ? 'Salir de pantalla completa' : 'Pantalla completa'}
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <span className="muted chico">¿Qué estás estudiando?</span>
            <div className="fila" style={{ justifyContent: 'center' }}>
              {opciones.map((o) => (
                <button key={o.id} className={'pill-modo' + (materia === o.id ? ' on' : '')} style={{ borderRadius: 10, fontSize: 14 }} aria-pressed={materia === o.id} onClick={() => setMateria(o.id)}>
                  {o.name}
                </button>
              ))}
            </div>
          </div>
          {aviso && <div role="status" style={{ color: '#fdba74' }}>{aviso}</div>}
        </section>

        <div style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="card">
            <h2>Configuración</h2>
            <div className="fila entre">
              <span>Foco</span>
              <div className="stepper">
                <button className="btn-icono" aria-label="Menos minutos de foco" onClick={() => cambiarCfg(Math.max(5, foco - 5), desc)}>−</button>
                <b>{foco} min</b>
                <button className="btn-icono" aria-label="Más minutos de foco" onClick={() => cambiarCfg(Math.min(90, foco + 5), desc)}>+</button>
              </div>
            </div>
            <label className="fila entre" style={{ flexWrap: 'nowrap', cursor: 'pointer' }}>
              <span>Pantalla completa al iniciar</span>
              <input type="checkbox" checked={autoCompleta} onChange={(e) => act.cambiarPomoAutoCompleta(e.target.checked)}
                style={{ width: 22, minHeight: 22, accentColor: '#c2410c' }} />
            </label>
            <div className="fila entre">
              <span>Descanso</span>
              <div className="stepper">
                <button className="btn-icono" aria-label="Menos minutos de descanso" onClick={() => cambiarCfg(foco, Math.max(1, desc - 1))}>−</button>
                <b>{desc} min</b>
                <button className="btn-icono" aria-label="Más minutos de descanso" onClick={() => cambiarCfg(foco, Math.min(30, desc + 1))}>+</button>
              </div>
            </div>
          </section>
          <section className="card">
            <h2>Hoy · {data.pomoLog[hoy] || 0} {(data.pomoLog[hoy] || 0) === 1 ? 'pomodoro' : 'pomodoros'}</h2>
            <p className="vacio">Solo se suman los pomodoros que llegan a cero: si lo terminás antes, no cuenta ni da XP. La pantalla queda encendida mientras corre.</p>
            {(data.pomoLog[hoy] || 0) > 0 && (
              <button className="link-accion" style={{ color: 'var(--red)' }} onClick={() => { act.quitarPomo(foco); setAviso('Quité el último pomodoro de hoy.'); }}>Quitar el último pomodoro (si se registró por error)</button>
            )}
            {registro.map((r) => (
              <div key={r.n} className="lista-item fila entre" style={{ flexWrap: 'nowrap' }}><span>{r.n}</span><b style={{ whiteSpace: 'nowrap' }}>{r.min} min</b></div>
            ))}
          </section>
        </div>
      </div>
    </>
  );
}
