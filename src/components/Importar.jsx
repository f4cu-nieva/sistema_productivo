import { useState } from 'react';
import { analizar } from '../lib/importar.js';

export default function Importar({ data, act, cerrar }) {
  const [texto, setTexto] = useState('');
  const [res, setRes] = useState(null);
  const [listo, setListo] = useState(false);

  const pegar = async () => {
    try { const t = await navigator.clipboard.readText(); setTexto(t); setRes(analizar(t, data)); } catch { /* sin permiso: se pega a mano */ }
  };

  return (
    <div className="modal-fondo" onClick={(e) => { if (e.target === e.currentTarget) cerrar(); }}>
      <div role="dialog" aria-modal="true" aria-label="Importar desde Claude" className="modal">
        <div className="fila entre"><h2>📥 Importar desde Claude</h2><button className="btn-x" aria-label="Cerrar" onClick={cerrar}>×</button></div>
        {listo ? (
          <>
            <div className="aviso verde-suave">✅ Listo, ya está cargado en tu app.</div>
            <button className="btn primario" onClick={cerrar}>Cerrar</button>
          </>
        ) : (
          <>
            <p className="muted chico" style={{ margin: 0 }}>Pegá el bloque que te pasó Claude. Antes de guardar te muestro qué se va a agregar.</p>
            <textarea value={texto} rows={8} placeholder='{ "rutinas": [ ... ] }' aria-label="Bloque para importar"
              style={{ width: '100%', boxSizing: 'border-box', fontFamily: 'monospace', fontSize: 13, padding: 10, borderRadius: 10, border: '1px solid var(--line3)', background: 'var(--bg)', color: 'var(--ink)' }}
              onChange={(e) => { setTexto(e.target.value); setRes(null); }} />
            <div className="fila">
              {navigator.clipboard?.readText && <button className="btn" onClick={pegar}>📋 Pegar</button>}
              <button className="btn primario" disabled={!texto.trim()} onClick={() => setRes(analizar(texto, data))}>Revisar</button>
            </div>
            {res && !res.ok && <div className="aviso" style={{ background: 'var(--redbg)', color: 'var(--red)', height: 'auto', padding: '10px 14px' }}>{res.error}</div>}
            {res?.ok && (
              <>
                <span className="etiqueta-sec">SE VA A CARGAR</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 220, overflowY: 'auto' }}>
                  {res.resumen.map((r, i) => <div key={i} className="chico">{r}</div>)}
                </div>
                {res.avisos.length > 0 && (
                  <div className="muted chico" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {res.avisos.map((a, i) => <span key={i}>⚠️ {a}</span>)}
                  </div>
                )}
                <button className="btn primario" onClick={() => { act.importar(res.cambios); setListo(true); }}>Aplicar en mi app</button>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
