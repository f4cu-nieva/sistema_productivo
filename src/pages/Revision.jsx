import { useState } from 'react';
import { aISO, hoyISO, lunesDe, diasSemana, deISO, MESES } from '../lib/util.js';

const etiquetaSemana = (iso) => {
  const d = deISO(iso);
  return `Semana del ${d.getDate()} de ${MESES[d.getMonth()].toLowerCase()}`;
};

export default function Revision({ data, act }) {
  const weekKey = aISO(lunesDe(new Date()));
  const guardada = data.reviews[weekKey];
  const [avance, setAvance] = useState(guardada?.avance || '');
  const [trabas, setTrabas] = useState(guardada?.trabas || '');
  const [prioridad, setPrioridad] = useState(guardada?.prioridad || '');
  const [ok, setOk] = useState(false);

  const dias = diasSemana(lunesDe(new Date()));
  const hoy = hoyISO();
  const transcurridos = dias.filter((d) => d <= hoy).length;
  const totalMin = dias.reduce((a, d) => a + (data.studyLog[d] || 0), 0);
  const horas = (totalMin / 60).toFixed(1).replace('.', ',');
  const pomos = dias.reduce((a, d) => a + (data.pomoLog[d] || 0), 0);
  const posibles = data.habits.reduce((a, h) => a + Math.round(((h.frec || 7) * transcurridos) / 7), 0);
  const marcas = data.habits.reduce((a, h) => {
    const hechas = dias.filter((d) => d <= hoy && h.log?.[d]).length;
    return a + Math.min(hechas, Math.round(((h.frec || 7) * transcurridos) / 7));
  }, 0);
  const pctHabitos = posibles ? Math.round((marcas / posibles) * 100) : 0;
  const terminadas = data.tasks.filter((t) => t.status === 'done').length;

  const guardar = () => {
    act.guardarRevision(weekKey, {
      avance: avance.trim(),
      trabas: trabas.trim(),
      prioridad: prioridad.trim(),
      savedAt: new Date().toISOString(),
      statsHoras: horas,
      statsHabitos: pctHabitos,
    });
    setOk(true);
    setTimeout(() => setOk(false), 2500);
  };

  const anteriores = Object.entries(data.reviews)
    .filter(([k]) => k !== weekKey)
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .slice(0, 8);

  return (
    <>
      <h1>Revisión semanal</h1>
      <section className="card oscura">
        <h2>{etiquetaSemana(weekKey)} · así viene la mano</h2>
        <div className="grid" style={{ '--min': '150px' }}>
          <div><div className="num" style={{ fontSize: 34 }}>{horas}</div><div className="muted">hs de estudio</div></div>
          <div><div className="num" style={{ fontSize: 34 }}>{pomos}</div><div className="muted">pomodoros</div></div>
          <div><div className="num" style={{ fontSize: 34 }}>{pctHabitos}%</div><div className="muted">hábitos cumplidos</div></div>
          <div><div className="num" style={{ fontSize: 34 }}>{terminadas}</div><div className="muted">tareas terminadas</div></div>
        </div>
      </section>
      <div className="fila" style={{ alignItems: 'flex-start', gap: 16 }}>
        <section className="card" style={{ flex: '999 1 420px' }}>
          <h2>Tu revisión de esta semana</h2>
          <label className="campo" style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>
            ¿Qué avanzaste?
            <textarea rows={3} value={avance} onChange={(e) => setAvance(e.target.value)} placeholder="Ej: terminé el CRUD de la app de consola, repasé interfaces" />
          </label>
          <label className="campo" style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>
            ¿Qué se trabó?
            <textarea rows={3} value={trabas} onChange={(e) => setTrabas(e.target.value)} placeholder="Ej: me perdí con LINQ, llegué muy cansado del hospital el jueves" />
          </label>
          <label className="campo" style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>
            Prioridad de la semana que viene
            <textarea rows={2} value={prioridad} onChange={(e) => setPrioridad(e.target.value)} placeholder="Ej: preparar el parcial de Laboratorio" />
          </label>
          <div className="fila">
            <button className="btn primario" onClick={guardar}>Guardar revisión</button>
            {ok && <span role="status" className="verde" style={{ fontWeight: 600 }}>✓ Guardada</span>}
          </div>
        </section>
        <section className="card" style={{ flex: '1 1 280px' }}>
          <h2>Revisiones anteriores</h2>
          {anteriores.length === 0 && <p className="vacio">Todavía no hay revisiones guardadas.</p>}
          {anteriores.map(([k, r]) => (
            <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 12, borderRadius: 12, background: 'var(--bg)' }}>
              <div className="fila entre"><b style={{ fontSize: 14 }}>{etiquetaSemana(k)}</b><span className="muted" style={{ fontSize: 12 }}>{r.statsHoras} hs · {r.statsHabitos}%</span></div>
              {r.avance && <span className="chico"><b>Avancé:</b> {r.avance}</span>}
              {r.trabas && <span className="chico"><b>Se trabó:</b> {r.trabas}</span>}
              {r.prioridad && <span className="chico"><b>Prioridad:</b> {r.prioridad}</span>}
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
