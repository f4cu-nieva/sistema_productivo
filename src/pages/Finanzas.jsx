import { useState } from 'react';
import { MESES, MESES_CORTOS, claveMes, fmtPlata, aNumero, hoyISO, fmtFecha, nuevoId, CAT_GASTO } from '../lib/util.js';
import { totalGuardado } from '../lib/progreso.js';

export default function Finanzas({ data, act }) {
  const fin = data.finance;
  const guardar = (cambios) => act.actualizarFinanzas({ ...fin, ...cambios });
  const hoyD = new Date();
  const [anio, setAnio] = useState(hoyD.getFullYear());
  const [mes, setMes] = useState(hoyD.getMonth());

  const [tipo, setTipo] = useState('gasto');
  const [concepto, setConcepto] = useState('');
  const [monto, setMonto] = useState('');
  const [cat, setCat] = useState('comida');
  const [esFijo, setEsFijo] = useState(false);
  const [editandoSaldo, setEditandoSaldo] = useState(false);
  const [borrador, setBorrador] = useState('');
  const [montoG, setMontoG] = useState('');
  const [aviso, setAviso] = useState('');
  const [confirmar, setConfirmar] = useState(null);

  const key = claveMes(anio, mes);
  const fijos = fin.fijos || [];
  const movTodos = fin.movimientos || {};
  const itemsDe = (k) => [...fijos.map((f) => ({ ...f, fijo: true })), ...(movTodos[k] || [])];
  const balanceDe = (k) => itemsDe(k).reduce((a, i) => a + (i.tipo === 'ingreso' ? i.monto : -i.monto), 0);

  const items = itemsDe(key);
  const ingresos = items.filter((i) => i.tipo === 'ingreso').reduce((a, i) => a + i.monto, 0);
  const gastos = items.filter((i) => i.tipo === 'gasto').reduce((a, i) => a + i.monto, 0);
  const balance = ingresos - gastos;
  const meta = fin.metaAhorro || 0;

  // Saldo total = balance de todos los meses con datos hasta hoy + ajustes manuales.
  // Editar el saldo agrega un ajuste por la diferencia, así no se pierde el historial.
  const claveHoy = claveMes(hoyD.getFullYear(), hoyD.getMonth());
  const conDatos = Object.keys(movTodos).filter((k) => (movTodos[k] || []).length > 0);
  const primera = [...conDatos, claveHoy].sort()[0];
  let acumulado = 0;
  {
    let [a, m] = primera.split('-').map(Number);
    const [aH, mH] = claveHoy.split('-').map(Number);
    let guardia = 0;
    while ((a < aH || (a === aH && m <= mH)) && guardia < 240) {
      acumulado += balanceDe(`${a}-${String(m).padStart(2, '0')}`);
      m++;
      if (m > 12) { m = 1; a++; }
      guardia++;
    }
  }
  const ajustes = (fin.ahorros || []).reduce((a, x) => a + x.monto, 0);
  const saldo = acumulado + ajustes;
  const apartado = totalGuardado(fin);
  const disponible = saldo - apartado;
  const ultimoAjuste = (fin.ahorros || [])[0];

  const guardarSaldo = () => {
    const nuevo = Math.round(aNumero(borrador));
    if (borrador.trim() !== '' && nuevo !== saldo) {
      guardar({ ahorros: [{ id: nuevoId('a'), fecha: hoyISO(), monto: nuevo - saldo, nota: 'Ajuste manual del saldo' }, ...(fin.ahorros || [])] });
    }
    setEditandoSaldo(false);
  };

  const moverGuardado = (signo) => {
    const n = Math.round(aNumero(montoG));
    if (n <= 0) return;
    if (signo > 0 && n > disponible) return setAviso(`No te alcanza el disponible (${fmtPlata(disponible)}).`);
    if (signo < 0 && n > apartado) return setAviso(`Solo tenés ${fmtPlata(apartado)} ahorrados.`);
    guardar({ guardado: [{ id: nuevoId('g'), fecha: hoyISO(), monto: n * signo, nota: '' }, ...(fin.guardado || [])] });
    setMontoG('');
    setAviso('');
  };

  const agregar = () => {
    const n = Math.round(aNumero(monto));
    if (!concepto.trim() || n <= 0) return;
    const nuevo = { id: nuevoId('f'), tipo, concepto: concepto.trim(), monto: n, cat: tipo === 'gasto' ? cat : null };
    if (esFijo) guardar({ fijos: [...fijos, nuevo] });
    else guardar({ movimientos: { ...movTodos, [key]: [...(movTodos[key] || []), nuevo] } });
    setConcepto('');
    setMonto('');
    setEsFijo(false);
  };

  const borrar = (item) => {
    if (item.fijo) guardar({ fijos: fijos.filter((f) => f.id !== item.id) });
    else guardar({ movimientos: { ...movTodos, [key]: (movTodos[key] || []).filter((m) => m.id !== item.id) } });
    setConfirmar(null);
  };

  const moverMes = (d) => {
    let m = mes + d, a = anio;
    if (m < 0) { m = 11; a--; }
    if (m > 11) { m = 0; a++; }
    setMes(m); setAnio(a);
  };

  const porCat = CAT_GASTO.map((c) => ({ ...c, total: items.filter((i) => i.tipo === 'gasto' && i.cat === c.id).reduce((a, i) => a + i.monto, 0) }))
    .filter((c) => c.total > 0).sort((a, b) => b.total - a.total);
  const ordenados = [...items].sort((a, b) => (a.tipo !== b.tipo ? (a.tipo === 'ingreso' ? -1 : 1) : !!b.fijo - !!a.fijo || b.monto - a.monto));

  // Ahorro de los últimos 4 meses hasta el mes elegido
  const barras = Array.from({ length: 4 }, (_, i) => {
    const d = new Date(anio, mes - 3 + i, 1);
    const k = claveMes(d.getFullYear(), d.getMonth());
    return { k, l: MESES_CORTOS[d.getMonth()], v: balanceDe(k), actual: i === 3 };
  });
  const maxB = Math.max(1, ...barras.map((b) => Math.abs(b.v)));

  return (
    <>
      <h1>Finanzas</h1>

      <div className="grid" style={{ '--min': '300px' }}>
        <section className="card oscura">
          <div className="fila entre">
            <span className="muted chico">Saldo total acumulado</span>
            {editandoSaldo
              ? <button className="btn naranja" onClick={guardarSaldo}>Guardar</button>
              : <button className="btn fantasma" onClick={() => { setBorrador(String(saldo)); setEditandoSaldo(true); }}>Editar</button>}
          </div>
          {editandoSaldo ? (
            <label className="campo" style={{ color: 'var(--dark-muted)' }}>
              Cuánta plata tenés hoy en total
              <input value={borrador} onChange={(e) => setBorrador(e.target.value)} inputMode="numeric" style={{ fontSize: 24, maxWidth: 260 }}
                onKeyDown={(e) => { if (e.key === 'Enter') guardarSaldo(); }} autoFocus />
            </label>
          ) : (
            <div className="num" style={{ fontSize: 38, color: saldo < 0 ? '#f87171' : '#f5f4ef' }}>{fmtPlata(saldo)}</div>
          )}
          <span className="muted chico">
            Se actualiza con cada ingreso y gasto.{ultimoAjuste ? ` Último ajuste: ${fmtFecha(ultimoAjuste.fecha)}.` : ''}
          </span>
          <div className="fila" style={{ gap: 18, paddingTop: 10, borderTop: '1px solid var(--dark-line)' }}>
            <div><div className="muted chico">Disponible</div><b style={{ fontSize: 18 }}>{fmtPlata(disponible)}</b></div>
            <div><div className="muted chico">Ahorrado</div><b style={{ fontSize: 18, color: '#c4b5fd' }}>{fmtPlata(apartado)}</b></div>
          </div>
        </section>

        <section className="card">
          <h2>Mis ahorros · plata apartada</h2>
          <div className="num" style={{ color: '#7c3aed' }}>{fmtPlata(apartado)}</div>
          <div className="fila abajo">
            <label className="campo" style={{ flex: '1 1 120px' }}>Monto<input value={montoG} onChange={(e) => setMontoG(e.target.value)} inputMode="numeric" /></label>
            <button className="btn" style={{ background: '#5b21b6', borderColor: '#5b21b6', color: '#fff' }} onClick={() => moverGuardado(1)}>Apartar</button>
            <button className="btn" onClick={() => moverGuardado(-1)}>Retirar</button>
          </div>
          {aviso && <span role="alert" className="rojo chico">{aviso}</span>}
          <span className="muted chico">Tus metas de ahorro usan este monto.</span>
        </section>
      </div>

      <div className="fila" style={{ justifyContent: 'center', gap: 12 }}>
        <button className="btn-icono" aria-label="Mes anterior" onClick={() => moverMes(-1)}>‹</button>
        <h2 style={{ fontSize: 22, minWidth: 200, textAlign: 'center' }}>{MESES[mes]} {anio}</h2>
        <button className="btn-icono" aria-label="Mes siguiente" onClick={() => moverMes(1)}>›</button>
      </div>

      <div className="grid" style={{ '--min': '180px', gap: 14 }}>
        <div className="stat"><div className="muted">Ingresos</div><div className="num verde" style={{ fontSize: 26 }}>{fmtPlata(ingresos)}</div></div>
        <div className="stat"><div className="muted">Gastos</div><div className="num rojo" style={{ fontSize: 26 }}>{fmtPlata(gastos)}</div></div>
        <div className="stat"><div className="muted">Ahorro del mes</div><div className="num" style={{ fontSize: 26 }}>{fmtPlata(balance)}</div><div className="muted chico">{ingresos ? Math.round((balance / ingresos) * 100) : 0}% de lo que ganaste</div></div>
        <div className="stat" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label className="fila entre muted" style={{ fontSize: 14, flexWrap: 'nowrap' }}>
            Meta de ahorro
            <input value={meta || ''} inputMode="numeric" style={{ width: 110, minHeight: 34 }} placeholder="0"
              onChange={(e) => guardar({ metaAhorro: Math.round(aNumero(e.target.value)) })} />
          </label>
          <div className="barra" style={{ height: 10 }}><div style={{ width: `${meta ? Math.max(0, Math.min(100, (balance / meta) * 100)) : 0}%`, background: '#15803d' }} /></div>
          <span className="muted chico">{meta ? `${Math.max(0, Math.round((balance / meta) * 100))}% de la meta` : 'Definí una meta mensual'}</span>
        </div>
      </div>

      <div className="grid" style={{ '--min': '320px' }}>
        <section className="card">
          <h2 style={{ fontSize: 17 }}>Movimientos de {MESES[mes].toLowerCase()}</h2>
          {items.every((i) => i.fijo) && <p className="vacio">Mes nuevo: arranca de cero{fijos.length ? ', solo con tus gastos fijos' : ''}.</p>}
          {ordenados.map((i) => (
            <div key={i.id} className="lista-item" style={{ gap: 10 }}>
              <span style={{ width: 10, height: 10, borderRadius: 99, flex: 'none', background: i.tipo === 'ingreso' ? '#15803d' : CAT_GASTO.find((c) => c.id === i.cat)?.hex || '#6b6c80' }} />
              <span style={{ flex: 1 }}>{i.concepto}</span>
              {i.fijo && <span className="pill" style={{ background: 'var(--track)', color: 'var(--ink)', fontSize: 11 }}>FIJO</span>}
              <b className={i.tipo === 'ingreso' ? 'verde' : 'rojo'}>{i.tipo === 'ingreso' ? '+ ' : '− '}{fmtPlata(i.monto)}</b>
              {confirmar === i.id ? (
                <button className="pill" style={{ border: 0, background: '#b91c1c', color: '#fff' }} onClick={() => borrar(i)}>¿Borrar?</button>
              ) : (
                <button className="btn-x" aria-label={`Borrar ${i.concepto}`} onClick={() => { setConfirmar(i.id); setTimeout(() => setConfirmar(null), 3000); }}>×</button>
              )}
            </div>
          ))}
          <div className="fila abajo" style={{ marginTop: 6, paddingTop: 10, borderTop: '1px solid var(--line2)' }}>
            <button className="btn" style={{ background: 'var(--bg)' }} onClick={() => setTipo(tipo === 'gasto' ? 'ingreso' : 'gasto')}>
              {tipo === 'gasto' ? 'Gasto ⇄' : 'Ingreso ⇄'}
            </button>
            <label className="campo" style={{ flex: '1 1 130px' }}>Concepto<input value={concepto} onChange={(e) => setConcepto(e.target.value)} /></label>
            <label className="campo" style={{ width: 110 }}>Monto<input value={monto} onChange={(e) => setMonto(e.target.value)} inputMode="numeric" onKeyDown={(e) => { if (e.key === 'Enter') agregar(); }} /></label>
            {tipo === 'gasto' && (
              <label className="campo">Categoría
                <select value={cat} onChange={(e) => setCat(e.target.value)}>
                  {CAT_GASTO.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </label>
            )}
            <label className="fila" style={{ minHeight: 44, fontSize: 14 }}>
              <input type="checkbox" checked={esFijo} onChange={(e) => setEsFijo(e.target.checked)} style={{ width: 20, minHeight: 20 }} />
              Fijo todos los meses
            </label>
            <button className="btn primario" onClick={agregar}>Agregar</button>
          </div>
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="card">
            <h2 style={{ fontSize: 17 }}>Gastos por categoría · {MESES[mes].toLowerCase()}</h2>
            {porCat.length === 0 && <p className="vacio">Todavía no hay gastos este mes.</p>}
            {porCat.map((c) => (
              <div key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div className="fila entre chico" style={{ fontSize: 14 }}><span>{c.label}</span><b>{fmtPlata(c.total)}</b></div>
                <div className="barra"><div style={{ width: `${(c.total / porCat[0].total) * 100}%`, background: c.hex }} /></div>
              </div>
            ))}
          </section>
          <section className="card">
            <h2 style={{ fontSize: 17 }}>Ahorro por mes</h2>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 18, height: 160, paddingTop: 6 }}>
              {barras.map((b) => (
                <div key={b.k} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <span className="muted" style={{ fontSize: 12 }}>{fmtPlata(b.v)}</span>
                  <div style={{ width: '100%', maxWidth: 48, borderRadius: '8px 8px 0 0', height: Math.max(4, (Math.abs(b.v) / maxB) * 110), background: b.actual ? '#c2410c' : b.v < 0 ? '#f87171' : 'var(--line3)' }} />
                  <b style={{ fontSize: 13 }}>{b.l}</b>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <section className="card">
        <h2 style={{ fontSize: 17 }}>Reiniciar valores</h2>
        <div className="fila">
          {confirmar === 'mes' ? (
            <button className="btn" style={{ background: '#b91c1c', borderColor: '#b91c1c', color: '#fff' }}
              onClick={() => { guardar({ movimientos: { ...movTodos, [key]: [] } }); setConfirmar(null); }}>Confirmar: vaciar {MESES[mes].toLowerCase()}</button>
          ) : (
            <button className="btn" onClick={() => { setConfirmar('mes'); setTimeout(() => setConfirmar(null), 4000); }}>Vaciar este mes</button>
          )}
        </div>
        <p className="vacio chico">Borra solo los movimientos del mes que estás viendo. Los gastos fijos y el resto de los meses no se tocan.</p>
      </section>
    </>
  );
}
