import { useState, useEffect, useRef } from 'react';
import { aISO, hoyISO, deISO, lunesDe, sumarDias, MESES, MESES_CORTOS, nuevoId } from '../lib/util.js';

// [fondo, texto, color fuerte]. "celeste" y "ambar" vienen de la agenda anterior.
const COLORES = {
  azul: ['#dbeafe', '#1e3a8a', '#3b82f6'],
  verde: ['#dcfce7', '#14532d', '#22c55e'],
  violeta: ['#ede9fe', '#4c1d95', '#8b5cf6'],
  naranja: ['#ffedd5', '#7c2d12', '#f97316'],
  rosa: ['#fce7f3', '#831843', '#ec4899'],
  rojo: ['#fee2e2', '#7f1d1d', '#ef4444'],
  celeste: ['#e0f2fe', '#0c4a6e', '#0ea5e9'],
  ambar: ['#fef3c7', '#78350f', '#f59e0b'],
};
const ELEGIBLES = ['azul', 'verde', 'violeta', 'naranja', 'rosa', 'rojo'];
const colorDe = (c) => COLORES[c] || COLORES.violeta;

const DOW = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
const DL = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const PX = 44; // alto de una hora en la vista Semana

const pd = (n) => String(n).padStart(2, '0');
const aMin = (h) => { const [a, b] = (h || '00:00').split(':').map(Number); return a * 60 + b; };
const deMin = (m) => `${pd(Math.floor(m / 60))}:${pd(m % 60)}`;
const idxLunes = (iso) => (deISO(iso).getDay() + 6) % 7; // 0 = lunes
const difDias = (a, b) => Math.round((deISO(b) - deISO(a)) / 86400000);
const sumarISO = (iso, n) => aISO(sumarDias(deISO(iso), n));

// Los eventos se guardan con el mismo formato que la agenda anterior:
// puntual → { tipo: 'puntual', fecha }   ·   fijo → { tipo: 'fijo', dias: [0..6], desde? }
export const ocurre = (e, iso) => {
  if (e.tipo === 'fijo') {
    return (e.dias || []).includes(idxLunes(iso)) && (!e.desde || iso >= e.desde)
      && (!e.hasta || iso <= e.hasta) && !(e.excepciones || []).includes(iso);
  }
  return e.fecha === iso;
};
const moverDias = (dias, salto) => (dias || []).map((i) => (((i + salto) % 7) + 7) % 7);

// Aplica un cambio a UNA repetición, a esa y las siguientes, o a toda la serie (como Google Calendar).
// cambio: { inicio, fin, salto (días que se movió), titulo?, color?, borrar? }
const aplicarAlcance = (eventos, serie, occ, alcance, cambio, nuevoIdFn) => {
  const resto = eventos.filter((x) => x.id !== serie.id);
  const datos = {
    titulo: cambio.titulo ?? serie.titulo, color: cambio.color ?? serie.color,
    inicio: cambio.inicio ?? serie.inicio, fin: cambio.fin ?? serie.fin,
  };
  const salto = cambio.salto || 0;
  if (alcance === 'este') {
    const serieNueva = { ...serie, excepciones: [...(serie.excepciones || []), occ] };
    if (cambio.borrar) return [...resto, serieNueva];
    return [...resto, serieNueva, { id: nuevoIdFn('e'), tipo: 'puntual', fecha: cambio.fecha ?? sumarISO(occ, salto), ...datos }];
  }
  if (alcance === 'posteriores' && (!serie.desde || occ > serie.desde)) {
    const corte = { ...serie, hasta: sumarISO(occ, -1), excepciones: (serie.excepciones || []).filter((x) => x < occ) };
    if (cambio.borrar) return [...resto, corte];
    const nueva = {
      ...serie, ...datos, id: nuevoIdFn('e'), desde: sumarISO(occ, salto),
      dias: cambio.dias ?? moverDias(serie.dias, salto),
      excepciones: (serie.excepciones || []).filter((x) => x >= occ).map((x) => sumarISO(x, salto)),
    };
    return [...resto, corte, nueva];
  }
  // toda la serie
  if (cambio.borrar) return resto;
  return [...resto, {
    ...serie, ...datos, dias: cambio.dias ?? moverDias(serie.dias, salto),
    ...(serie.desde ? { desde: sumarISO(serie.desde, salto) } : {}),
    ...(serie.hasta ? { hasta: sumarISO(serie.hasta, salto) } : {}),
    excepciones: (serie.excepciones || []).map((x) => sumarISO(x, salto)),
  }];
};
const cruza = (e) => aMin(e.fin) <= aMin(e.inicio);
const finAbs = (e) => (cruza(e) ? aMin(e.fin) + 1440 : aMin(e.fin));

const repDe = (e) => {
  if (e.tipo !== 'fijo') return 'no';
  const d = [...(e.dias || [])].sort().join(',');
  if (d === '0,1,2,3,4,5,6') return 'diario';
  if (d === '0,1,2,3,4') return 'lunvie';
  if ((e.dias || []).length === 1) return 'semanal';
  return 'custom';
};

export default function Calendario({ data, act }) {
  const eventos = data.events || [];
  const hoy = hoyISO();
  const [vista, setVista] = useState('semana');
  const [ref, setRef] = useState(hoy);
  const [form, setForm] = useState(null); // { id?, titulo, fecha, inicio, fin, rep, color, dias? }
  const [error, setError] = useState('');
  const [ghost, setGhost] = useState(null);
  const [hoverDia, setHoverDia] = useState(null);
  const [toast, setToast] = useState('');
  // Mientras se arrastra se trabaja sobre una copia local y se guarda en Firebase al soltar
  const [borrador, setBorrador] = useState(null);
  // Pregunta "¿este evento o la serie?" pendiente: { serie, occ, cambio, accion }
  const [alcance, setAlcance] = useState(null);
  const [opcion, setOpcion] = useState('este');
  const drag = useRef(null);
  const grilla = useRef(null);
  const timer = useRef(null);
  const lista = borrador || eventos;

  const avisar = (t) => { setToast(t); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(''), 1800); };
  const guardar = (nuevos) => act.actualizarEventos(nuevos);

  useEffect(() => {
    if (vista === 'semana' && grilla.current) grilla.current.scrollTop = 6 * PX;
  }, [vista]);

  // ---------- Arrastrar ----------
  const estado = useRef({});
  estado.current = { lista, eventos, ghost };

  useEffect(() => {
    const diaBajo = (e) => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      return el?.closest?.('[data-dia]')?.getAttribute('data-dia') || null;
    };
    const cambiar = (id, fn) => {
      const d = drag.current;
      const { eventos: originales } = estado.current;
      if (d?.serie) {
        // Serie: mientras arrastrás se mueve solo esta repetición (vista previa); al soltar se pregunta el alcance
        const s = d.serie;
        const occ = d.dia;
        const base = { id: '__preview', tipo: 'puntual', titulo: s.titulo, color: s.color, fecha: occ, inicio: s.inicio, fin: s.fin };
        const prev = fn(base);
        setBorrador([
          ...originales.map((x) => (x.id === s.id ? { ...x, excepciones: [...(x.excepciones || []), occ] } : x)),
          { ...prev, tipo: 'puntual', fecha: sumarISO(occ, d.salto || 0) },
        ]);
        return;
      }
      setBorrador((estado.current.lista).map((x) => (x.id === id ? fn(x) : x)));
    };

    const terminar = () => {
      const d = drag.current;
      drag.current = null;
      if (!d) return;
      const { lista: l, eventos: originales, ghost: g } = estado.current;
      if (!d.movido) {
        setBorrador(null);
        if (d.modo === 'crear') abrirNuevo(d.dia, deMin(Math.floor(d.m0 / 60) * 60));
        else if (d.modo === 'duracion') avisar('Arrastrá la rayita hacia abajo o arriba');
        else { const ev = originales.find((x) => x.id === d.id); if (ev) abrir(ev, d.dia); }
        return;
      }
      if (d.modo === 'crear') {
        setGhost(null);
        if (g) abrirNuevo(g.dia, deMin(g.ini), deMin(g.fin % 1440));
        return;
      }
      setHoverDia(null);
      if (d.serie) {
        // Es una serie: dejamos la vista previa y preguntamos a qué repeticiones aplicar
        const ev = l.find((x) => x.id === '__preview');
        const serie = d.serie;
        setOpcion('este');
        setAlcance({ serie, occ: d.dia, cambio: { inicio: ev.inicio, fin: ev.fin, salto: d.salto || 0 }, accion: 'mover' });
        return;
      }
      guardar(l);
      setBorrador(null);
      const ev = l.find((x) => x.id === d.id);
      if (d.modo === 'duracion') avisar(`Ahora termina a las ${ev.fin}${cruza(ev) ? ' del día siguiente' : ''}`);
      else avisar(ev.tipo === 'fijo' ? 'Movido · se aplica a toda la serie' : 'Evento movido');
    };

    const mover = (e) => {
      const d = drag.current;
      if (!d) return;
      if (e.pointerType === 'mouse' && e.buttons === 0) { terminar(); return; }
      const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
      if (!d.movido && Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
      d.movido = true;
      const pasos = Math.round(((dy / PX) * 60) / 15) * 15;
      if (d.modo === 'duracion') {
        const fin = Math.min(d.iniM + 1440 - 15, Math.max(d.iniM + 15, d.finM + pasos));
        cambiar(d.id, (x) => ({ ...x, fin: deMin(fin % 1440) }));
      } else if (d.modo === 'mover' || d.modo === 'moverDia') {
        const dia = diaBajo(e) || d.dia;
        const salto = difDias(d.dia, dia);
        d.salto = salto;
        if (d.modo === 'moverDia') setHoverDia(dia);
        cambiar(d.id, (x) => {
          let r = { ...d.original };
          if (d.modo === 'mover') {
            const dur = d.finM - d.iniM;
            const ini = Math.min(1440 - 15, Math.max(0, d.iniM + pasos));
            r = { ...r, inicio: deMin(ini), fin: deMin((ini + dur) % 1440) };
          }
          if (d.serie) {
            return { ...x, inicio: r.inicio ?? x.inicio, fin: r.fin ?? x.fin };
          }
          if (r.tipo === 'fijo') {
            r.dias = (d.original.dias || []).map((i) => (((i + salto) % 7) + 7) % 7);
            if (r.desde) r.desde = sumarISO(d.original.desde, salto);
          } else {
            r.fecha = sumarISO(d.original.fecha, salto);
          }
          return { ...x, ...r };
        });
      } else if (d.modo === 'crear') {
        const a = d.m0, b = d.m0 + pasos;
        const ini = Math.max(0, Math.min(a, b));
        const fin = Math.min(1440, Math.max(Math.max(a, b), ini + 15));
        setGhost({ dia: d.dia, ini, fin });
      }
    };

    window.addEventListener('pointermove', mover, true);
    window.addEventListener('pointerup', terminar, true);
    window.addEventListener('pointercancel', terminar, true);
    window.addEventListener('blur', terminar);
    return () => {
      window.removeEventListener('pointermove', mover, true);
      window.removeEventListener('pointerup', terminar, true);
      window.removeEventListener('pointercancel', terminar, true);
      window.removeEventListener('blur', terminar);
      clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const empezar = (e, info) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    const original = eventos.find((x) => x.id === info.id);
    const serie = original?.tipo === 'fijo' && info.modo !== 'crear' ? original : null;
    drag.current = { ...info, serie, x0: e.clientX, y0: e.clientY, movido: false };
  };

  // ---------- Formulario ----------
  function abrirNuevo(fecha, inicio = '10:00', fin) {
    setError('');
    setForm({ titulo: '', fecha, inicio, fin: fin || deMin((aMin(inicio) + 60) % 1440), rep: 'no', color: 'violeta' });
  }
  function abrir(e, occ) {
    setError('');
    setForm({
      id: e.id, titulo: e.titulo, fecha: e.tipo === 'fijo' ? occ || e.desde || hoy : e.fecha, inicio: e.inicio, fin: e.fin,
      rep: repDe(e), color: e.color, dias: e.dias, occ: e.tipo === 'fijo' ? occ || null : null, esSerie: e.tipo === 'fijo',
    });
  }
  const guardarForm = () => {
    if (!form.titulo.trim()) return setError('Poné un título.');
    if (!form.fecha) return setError('Elegí una fecha.');
    if (aMin(form.fin) === aMin(form.inicio)) return setError('La hora de inicio y de fin no pueden ser iguales.');
    const base = { titulo: form.titulo.trim(), inicio: form.inicio, fin: form.fin, color: form.color };
    let ev;
    if (form.rep === 'no') ev = { ...base, tipo: 'puntual', fecha: form.fecha };
    else {
      const dias = form.rep === 'diario' ? [0, 1, 2, 3, 4, 5, 6]
        : form.rep === 'lunvie' ? [0, 1, 2, 3, 4]
        : form.rep === 'semanal' ? [idxLunes(form.fecha)]
        : form.dias || [idxLunes(form.fecha)];
      ev = { ...base, tipo: 'fijo', dias, desde: form.fecha };
    }
    if (form.id && form.esSerie && form.occ) {
      const serie = eventos.find((x) => x.id === form.id);
      setOpcion('este');
      setAlcance({ serie, occ: form.occ, accion: 'editar', evNuevo: ev,
        cambio: { titulo: ev.titulo, color: ev.color, inicio: ev.inicio, fin: ev.fin, fecha: form.fecha,
          salto: difDias(form.occ, form.fecha), dias: ev.tipo === 'fijo' ? ev.dias : undefined } });
      return;
    }
    if (form.id) guardar(eventos.map((x) => (x.id === form.id ? { id: x.id, ...ev } : x)));
    else guardar([...eventos, { id: nuevoId('e'), ...ev }]);
    setForm(null);
    setRef(form.fecha);
  };
  const borrar = () => {
    if (form.esSerie && form.occ) {
      setOpcion('este');
      setAlcance({ serie: eventos.find((x) => x.id === form.id), occ: form.occ, accion: 'borrar', cambio: { borrar: true } });
      return;
    }
    guardar(eventos.filter((x) => x.id !== form.id));
    setForm(null);
  };

  const confirmarAlcance = () => {
    const { serie, occ, cambio, accion, evNuevo } = alcance;
    let nuevos;
    if (accion === 'editar' && opcion === 'todos') {
      // Editar toda la serie desde el formulario: se reemplaza con lo que quedó en el formulario
      nuevos = eventos.map((x) => (x.id === serie.id ? { ...x, ...evNuevo, id: x.id, desde: x.desde, excepciones: x.excepciones, hasta: x.hasta } : x));
    } else if (accion === 'editar' && opcion === 'este') {
      nuevos = aplicarAlcance(eventos, serie, occ, 'este', cambio, nuevoId);
    } else {
      nuevos = aplicarAlcance(eventos, serie, occ, opcion, cambio, nuevoId);
    }
    guardar(nuevos);
    setBorrador(null);
    setAlcance(null);
    setForm(null);
    avisar(cambio.borrar ? 'Evento borrado' : opcion === 'este' ? 'Cambió solo este evento' : opcion === 'posteriores' ? 'Cambió este evento y los siguientes' : 'Cambió toda la serie');
  };
  const cancelarAlcance = () => { setBorrador(null); setAlcance(null); };

  // ---------- Datos para dibujar ----------
  const delDia = (iso) => lista.filter((e) => ocurre(e, iso)).sort((a, b) => aMin(a.inicio) - aMin(b.inicio));
  const tramos = (iso) => {
    const ayer = sumarISO(iso, -1);
    const r = [];
    lista.forEach((e) => {
      if (ocurre(e, iso)) r.push({ e, desde: aMin(e.inicio), hasta: cruza(e) ? 1440 : aMin(e.fin), sigue: false, dia: iso });
      if (cruza(e) && aMin(e.fin) > 0 && ocurre(e, ayer)) r.push({ e, desde: 0, hasta: aMin(e.fin), sigue: true, dia: ayer });
    });
    return r.sort((a, b) => a.desde - b.desde);
  };

  const refD = deISO(ref);
  const moverVista = (k) => {
    if (vista === 'mes') setRef(aISO(new Date(refD.getFullYear(), refD.getMonth() + k, 1, 12)));
    else setRef(sumarISO(ref, 7 * k));
  };

  let titulo;
  let celdas = [];
  let dias = [];
  if (vista === 'mes') {
    const ini = lunesDe(new Date(refD.getFullYear(), refD.getMonth(), 1, 12));
    const fin = new Date(refD.getFullYear(), refD.getMonth() + 1, 0, 12);
    const n = Math.ceil(((fin - ini) / 86400000 + 1) / 7) * 7;
    celdas = Array.from({ length: n }, (_, i) => sumarDias(ini, i));
    titulo = `${MESES[refD.getMonth()]} ${refD.getFullYear()}`;
  } else {
    const lun = lunesDe(refD);
    dias = Array.from({ length: 7 }, (_, i) => sumarDias(lun, i));
    titulo = `${dias[0].getDate()} ${MESES_CORTOS[dias[0].getMonth()]} – ${dias[6].getDate()} ${MESES_CORTOS[dias[6].getMonth()]} ${dias[6].getFullYear()}`;
  }

  // Próximos: solo eventos puntuales; la rutina queda en el calendario
  const proximos = [];
  for (let i = 0; i < 30 && proximos.length < 6; i++) {
    const iso = sumarISO(hoy, i);
    delDia(iso).filter((e) => e.tipo !== 'fijo').forEach((e) => {
      if (proximos.length < 6) {
        const d = deISO(iso);
        proximos.push({ e, cuando: `${i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : `${DL[d.getDay()]} ${d.getDate()}`} · ${e.inicio} a ${e.fin}${cruza(e) ? ' (+1)' : ''}` });
      }
    });
  }

  const cruzaNoche = form && aMin(form.fin) < aMin(form.inicio);
  const durTxt = form ? (() => { const m = (aMin(form.fin) - aMin(form.inicio) + 1440) % 1440; return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; })() : '';

  return (
    <>
      <div className="encabezado" style={{ alignItems: 'center' }}>
        <div className="fila" style={{ gap: 10 }}>
          <h1 style={{ marginRight: 8 }}>Calendario</h1>
          <button className="btn" onClick={() => setRef(hoy)}>Hoy</button>
          <button className="btn-icono" aria-label="Anterior" onClick={() => moverVista(-1)}>‹</button>
          <button className="btn-icono" aria-label="Siguiente" onClick={() => moverVista(1)}>›</button>
          <span style={{ fontFamily: "'Space Grotesk'", fontSize: 20, fontWeight: 700 }}>{titulo}</span>
        </div>
        <div className="fila">
          <div className="fila" style={{ gap: 4, background: 'var(--track)', padding: 4, borderRadius: 12 }}>
            {[['mes', 'Mes'], ['semana', 'Semana']].map(([k, l]) => (
              <button key={k} className="btn" aria-pressed={vista === k} onClick={() => setVista(k)}
                style={{ minHeight: 38, border: 0, background: vista === k ? 'var(--surface)' : 'transparent', color: vista === k ? 'var(--ink)' : 'var(--muted)' }}>{l}</button>
            ))}
          </div>
          <button className="btn primario" onClick={() => abrirNuevo(vista === 'mes' ? hoy : ref)}>+ Crear evento</button>
        </div>
      </div>

      <div className="fila" style={{ alignItems: 'flex-start', gap: 16 }}>
        <section className="card scroll-x" style={{ flex: '999 1 600px', minWidth: 0, padding: 14 }}>
          {vista === 'mes' ? (
            <div style={{ minWidth: 700, display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 4 }}>
              {['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'].map((c) => (
                <div key={c} className="etiqueta-sec" style={{ textAlign: 'center', padding: '4px 0' }}>{c}</div>
              ))}
              {celdas.map((d) => {
                const iso = aISO(d);
                const evs = delDia(iso);
                const delMes = d.getMonth() === refD.getMonth();
                return (
                  <div key={iso} data-dia={iso} style={{ minHeight: 112, borderRadius: 10, padding: 6, display: 'flex', flexDirection: 'column', gap: 3,
                    border: hoverDia === iso ? '2px solid #c2410c' : '1px solid var(--line2)', background: delMes ? 'var(--surface)' : 'var(--bg)' }}>
                    <div className="fila entre" style={{ flexWrap: 'nowrap' }}>
                      {iso === hoy
                        ? <span style={{ width: 26, height: 26, borderRadius: 99, background: '#c2410c', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700 }}>{d.getDate()}</span>
                        : <span style={{ fontSize: 13, fontWeight: 600, padding: 4, color: delMes ? 'var(--ink)' : 'var(--muted2)' }}>{d.getDate()}</span>}
                      <button className="btn-x" style={{ width: 26, height: 26 }} aria-label={`Crear evento el ${d.getDate()} de ${MESES_CORTOS[d.getMonth()]}`} onClick={() => abrirNuevo(iso)}>+</button>
                    </div>
                    {evs.slice(0, 3).map((e) => {
                      const [bg, fg] = colorDe(e.color);
                      return (
                        <button key={e.id} title="Arrastralo a otro día para moverlo"
                          onPointerDown={(ev) => empezar(ev, { modo: 'moverDia', id: e.id, dia: iso, original: e })}
                          onClick={(ev) => { if (ev.detail === 0) abrir(e, iso); }}
                          style={{ border: 0, borderRadius: 6, padding: '3px 6px', background: bg, color: fg, fontSize: 12, textAlign: 'left', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', cursor: 'grab', touchAction: 'none' }}>
                          <b>{e.inicio}</b> {e.titulo}
                        </button>
                      );
                    })}
                    {evs.length > 3 && (
                      <button className="link-oculto" style={{ color: 'var(--muted)', padding: '2px 6px', textDecoration: 'none', fontWeight: 600 }}
                        onClick={() => { setVista('semana'); setRef(iso); }}>+{evs.length - 3} más</button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ minWidth: 760 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '52px repeat(7, minmax(0, 1fr))', gap: 4, marginBottom: 4 }}>
                <span />
                {dias.map((d) => {
                  const h = aISO(d) === hoy;
                  return (
                    <div key={aISO(d)} style={{ textAlign: 'center', padding: '4px 0', borderRadius: 10, background: h ? '#c2410c' : 'transparent', color: h ? '#fff' : 'var(--ink)' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em' }}>{DOW[d.getDay()]}</div>
                      <div style={{ fontFamily: "'Space Grotesk'", fontSize: 20, fontWeight: 700 }}>{d.getDate()}</div>
                    </div>
                  );
                })}
              </div>
              <div ref={grilla} style={{ maxHeight: 720, overflowY: 'auto', display: 'grid', gridTemplateColumns: '52px repeat(7, minmax(0, 1fr))', gap: 4 }}>
                <div>
                  {Array.from({ length: 24 }, (_, i) => <div key={i} style={{ height: PX, fontSize: 11 }} className="muted">{pd(i)}:00</div>)}
                </div>
                {dias.map((d) => {
                  const iso = aISO(d);
                  const g = ghost && ghost.dia === iso ? ghost : null;
                  return (
                    <div key={iso} data-dia={iso} style={{ position: 'relative', height: PX * 24, borderRadius: 8, background: iso === hoy ? 'var(--today)' : 'var(--bg)', userSelect: 'none' }}>
                      {Array.from({ length: 24 }, (_, i) => (
                        <button key={i} aria-label={`Crear evento el ${DL[d.getDay()]} ${d.getDate()} a las ${pd(i)}:00`}
                          onPointerDown={(ev) => {
                            const r = ev.currentTarget.getBoundingClientRect();
                            const off = Math.floor((((ev.clientY - r.top) / PX) * 60) / 15) * 15;
                            empezar(ev, { modo: 'crear', dia: iso, m0: i * 60 + Math.max(0, Math.min(45, off)) });
                          }}
                          onClick={(ev) => { if (ev.detail === 0) abrirNuevo(iso, `${pd(i)}:00`); }}
                          style={{ display: 'block', width: '100%', height: PX, border: 0, borderTop: '1px solid var(--line2)', background: 'transparent', padding: 0, cursor: 'cell' }} />
                      ))}
                      {g && (
                        <div style={{ position: 'absolute', left: 3, right: 3, top: (g.ini / 60) * PX, height: ((g.fin - g.ini) / 60) * PX, border: '2px dashed #c2410c', borderRadius: 8, background: 'rgba(194,65,12,0.12)', color: 'var(--accent-text)', fontSize: 12, fontWeight: 700, padding: '4px 6px', pointerEvents: 'none' }}>
                          {deMin(g.ini)} – {deMin(g.fin % 1440)}
                        </div>
                      )}
                      {tramos(iso).map((tr) => {
                        const e = tr.e;
                        const [bg, fg] = colorDe(e.color);
                        const top = Math.round((tr.desde / 60) * PX);
                        const h = Math.max(22, Math.round(((tr.hasta - tr.desde) / 60) * PX) - 2);
                        const terminaAca = !cruza(e) || tr.sigue;
                        return [
                          <button key={e.id + (tr.sigue ? 's' : '')} title="Arrastralo para moverlo"
                            onPointerDown={(ev) => empezar(ev, { modo: 'mover', id: e.id, dia: tr.dia, original: e, iniM: aMin(e.inicio), finM: finAbs(e) })}
                            onClick={(ev) => { if (ev.detail === 0) abrir(e, tr.dia); }}
                            style={{ position: 'absolute', left: 3, right: 3, top, height: h, border: 0, borderLeft: `4px solid ${fg}`, borderRadius: 8, background: bg, color: fg, padding: '4px 6px', textAlign: 'left', overflow: 'hidden', fontSize: 12, lineHeight: 1.25, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'flex-start', cursor: 'grab', touchAction: 'none' }}>
                            <b>{e.titulo}{tr.sigue ? ' (sigue)' : ''}</b>
                            <span>{e.inicio} – {e.fin}{cruza(e) ? ' (+1)' : ''}</span>
                          </button>,
                          terminaAca && (
                            <button key={e.id + 'fin' + (tr.sigue ? 's' : '')} aria-label={`Alargar ${e.titulo} 15 minutos`} title="Arrastrá para cambiar la duración"
                              onPointerDown={(ev) => { ev.stopPropagation(); empezar(ev, { modo: 'duracion', id: e.id, dia: tr.dia, iniM: aMin(e.inicio), finM: finAbs(e) }); }}
                              onClick={(ev) => { if (ev.detail === 0) guardar(eventos.map((x) => (x.id === e.id ? { ...x, fin: deMin((aMin(x.fin) + 15) % 1440) } : x))); }}
                              style={{ position: 'absolute', left: 3, right: 3, top: top + h - 12, height: 12, border: 0, background: 'transparent', padding: 0, cursor: 'ns-resize', touchAction: 'none', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                              <span style={{ width: 28, height: 4, borderRadius: 99, background: fg, opacity: 0.55 }} />
                            </button>
                          ),
                        ];
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        <aside style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="card">
            <h2 style={{ fontSize: 17 }}>Próximos eventos</h2>
            <p className="vacio" style={{ fontSize: 12 }}>Solo los que no se repiten. Tu rutina queda en el calendario.</p>
            {proximos.length === 0 && <p className="vacio">No tenés eventos puntuales en los próximos 30 días.</p>}
            {proximos.map(({ e, cuando }, i) => (
              <button key={e.id + i} className="lista-item" onClick={() => abrir(e, e.fecha)} style={{ border: 0, borderBottom: '1px solid var(--line2)', background: 'transparent', textAlign: 'left', padding: '6px 0' }}>
                <span style={{ width: 10, height: 10, borderRadius: 99, background: colorDe(e.color)[2], flex: 'none' }} />
                <span style={{ flex: 1 }}>
                  <span style={{ display: 'block', fontSize: 14, fontWeight: 600 }}>{e.titulo}</span>
                  <span className="muted" style={{ fontSize: 12 }}>{cuando}</span>
                </span>
              </button>
            ))}
          </section>
          <section className="card">
            <h2 style={{ fontSize: 17 }}>Cómo se usa</h2>
            <ul className="muted chico" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
              <li><b>Crear:</b> en Semana, arrastrá sobre los horarios libres para marcar de cuándo a cuándo. En Mes, tocá el + del día.</li>
              <li><b>Mover:</b> arrastrá el evento a otro horario u otro día.</li>
              <li><b>Cambiar la duración:</b> agarrá la rayita de abajo del evento y estirala.</li>
              <li><b>Editar o borrar:</b> tocá el evento.</li>
            </ul>
          </section>
        </aside>
      </div>

      {alcance && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(12,13,16,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 60 }}>
          <div role="dialog" aria-modal="true" aria-label="Editar evento periódico" className="card" style={{ width: '100%', maxWidth: 380, borderRadius: 18, padding: 22 }}>
            <h2 style={{ fontSize: 20 }}>{alcance.accion === 'borrar' ? 'Borrar evento periódico' : 'Editar evento periódico'}</h2>
            <div role="radiogroup" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {[['este', 'Este evento'], ['posteriores', 'Este evento y los posteriores'], ['todos', 'Todos los eventos']].map(([k, l]) => (
                <label key={k} className="fila" style={{ minHeight: 44, flexWrap: 'nowrap', cursor: 'pointer', fontSize: 15 }}>
                  <input type="radio" name="alcance" checked={opcion === k} onChange={() => setOpcion(k)} style={{ width: 20, minHeight: 20, accentColor: '#c2410c' }} />
                  {l}
                </label>
              ))}
            </div>
            <div className="fila" style={{ justifyContent: 'flex-end', marginTop: 6 }}>
              <button className="btn" onClick={cancelarAlcance}>Cancelar</button>
              <button className="btn primario" autoFocus onClick={confirmarAlcance}>Aceptar</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', padding: '10px 16px', borderRadius: 999, background: '#1c1e24', color: '#f5f4ef', fontSize: 14, fontWeight: 600, zIndex: 40 }}>{toast}</div>
      )}

      {form && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(12,13,16,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 50 }}
          onKeyDown={(e) => { if (e.key === 'Escape') setForm(null); }}>
          <div role="dialog" aria-modal="true" aria-label={form.id ? 'Editar evento' : 'Nuevo evento'} className="card" style={{ width: '100%', maxWidth: 440, borderRadius: 18, padding: 22 }}>
            <h2 style={{ fontSize: 20 }}>{form.id ? 'Editar evento' : 'Nuevo evento'}</h2>
            <label className="campo">Título
              <input autoFocus value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Ej: Gimnasio, Turno médico, Estudiar LINQ" style={{ fontSize: 16, minHeight: 44 }}
                onKeyDown={(e) => { if (e.key === 'Enter') guardarForm(); }} />
            </label>
            <label className="campo">Fecha<input type="date" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} /></label>
            <div className="fila" style={{ flexWrap: 'nowrap' }}>
              <label className="campo" style={{ flex: 1 }}>Empieza<input type="time" value={form.inicio} onChange={(e) => setForm({ ...form, inicio: e.target.value })} /></label>
              <label className="campo" style={{ flex: 1 }}>Termina<input type="time" value={form.fin} onChange={(e) => setForm({ ...form, fin: e.target.value })} /></label>
            </div>
            {cruzaNoche && <span className="muted chico">Termina al día siguiente ({durTxt})</span>}
            <label className="campo">Repetir
              <select value={form.rep} onChange={(e) => setForm({ ...form, rep: e.target.value })}>
                <option value="no">No se repite</option>
                <option value="diario">Todos los días</option>
                <option value="semanal">Cada semana</option>
                <option value="lunvie">De lunes a viernes</option>
                {form.rep === 'custom' && <option value="custom">Los días que tenía elegidos</option>}
              </select>
            </label>
            <span className="muted" style={{ fontSize: 12 }}>Color</span>
            <div className="fila">
              {ELEGIBLES.map((c) => (
                <button key={c} aria-label={`Color ${c}`} aria-pressed={form.color === c} onClick={() => setForm({ ...form, color: c })}
                  style={{ width: 34, height: 34, borderRadius: 99, background: COLORES[c][2], border: form.color === c ? '3px solid var(--ink)' : '3px solid transparent', padding: 0 }} />
              ))}
            </div>
            {error && <span role="alert" className="rojo chico">{error}</span>}
            <div className="fila" style={{ marginTop: 6 }}>
              {form.id && <button className="btn" style={{ border: 0, background: 'transparent', color: 'var(--red)' }} onClick={borrar}>Borrar</button>}
              <span style={{ flex: 1 }} />
              <button className="btn" onClick={() => setForm(null)}>Cancelar</button>
              <button className="btn primario" onClick={guardarForm}>Guardar</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
