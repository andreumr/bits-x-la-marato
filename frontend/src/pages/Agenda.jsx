import { useState } from 'react'
import { post } from '../api.js'
import { useApi, Dades, Capcalera, go, fmtDay, fmtShort, addDays, mondayOf } from '../lib.jsx'

// Escenaris d'incidència del repte (data/csv/incidencies.csv), per simular-los a la demo
const ESCENARIS = [
  { id: 'E01', type: 'BLOCK_RESOURCE', text: 'Avaria de la RM' },
  { id: 'E02', type: 'CANCEL_APPOINTMENT', text: 'P001 cancel·la el consentiment' },
  { id: 'E03', type: 'BLOCK_RESOURCE', text: 'PET fora de servei un dia' },
  { id: 'E04', type: 'RESULT_DELAY', text: "L'informe de RM triga 3 dies més" },
  { id: 'E05', type: 'LIMIT_AVAILABILITY', text: 'P003 només pot dt i dv al matí' },
  { id: 'E06', type: 'BLOCK_GROUP', text: 'PET bloquejat febrer i març' },
]

// Ocupació dels recursos compartits per dia, amb el detall de cada franja i el simulador d'incidències.
export default function Agenda() {
  const meta = useApi('/meta')
  const [dl, setDl] = useState(null)
  const inici = dl || (meta.data ? mondayOf(addDays(meta.data.today, 1)) : null)
  const cal = useApi(inici ? `/resources/calendar?from=${inici}&to=${addDays(inici, 6)}` : null)
  const [cel, setCel] = useState(null)
  const [enviant, setEnviant] = useState(null)
  const [error, setError] = useState(null)

  async function simular(e) {
    setEnviant(e.id); setError(null)
    try { const r = await post('/incidents', { scenario: e.id, type: e.type }); go(`/propostes/${r.proposal.id}`) }
    catch (err) { setError(`${e.id}: ${err.message}`) } finally { setEnviant(null) }
  }

  return (
    <>
      <Capcalera eyebrow="Recursos compartits · tots els estudis" sub="Ocupació de cada recurs per dia. Clica una cel·la per veure'n les franges.">
        Agenda i <b>recursos</b>
      </Capcalera>

      <section className="card">
        <p className="eyebrow">Simular una incidència (demo)</p>
        <div className="fila" style={{ gap: 8, marginTop: 12 }}>
          {ESCENARIS.map((e) => (
            <button key={e.id} className={`btn ${e.id === 'E06' ? 'vermell' : ''}`} style={{ minHeight: 40 }} disabled={!!enviant} onClick={() => simular(e)}>
              {enviant === e.id ? 'Calculant…' : `${e.id} · ${e.text}`}
            </button>
          ))}
        </div>
        {error && <p className="error" style={{ marginTop: 12 }}>{error}</p>}
      </section>

      <div className="graella-2" style={{ gridTemplateColumns: 'minmax(0, 2.4fr) minmax(0, 1fr)' }}>
        <section className="card desplaca">
          <div className="fila" style={{ gap: 10, marginBottom: 12 }}>
            <button className="btn rodo" aria-label="Setmana anterior" onClick={() => inici && setDl(addDays(inici, -7))}>‹</button>
            <p style={{ fontSize: 17, fontWeight: 800 }}>{inici ? `${fmtShort(inici)} – ${fmtShort(addDays(inici, 4))}` : ''}</p>
            <button className="btn rodo" aria-label="Setmana següent" onClick={() => inici && setDl(addDays(inici, 7))}>›</button>
          </div>
          <Dades res={cal} buit="No hi ha calendari per a aquesta setmana.">{(d) => {
            const dies = [0, 1, 2, 3, 4].map((i) => addDays(d.from, i))
            return (
              <>
                <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 5 }}>
                  <thead><tr><th className="muted" style={{ textAlign: 'left', fontSize: 11, textTransform: 'uppercase', letterSpacing: '.1em' }}>Recurs</th>
                    {dies.map((x) => <th key={x} className="muted" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '.1em' }}>{fmtDay(x)}</th>)}</tr></thead>
                  <tbody>
                    {d.resources.map((r) => (
                      <tr key={r.id}>
                        <td style={{ fontSize: 13, whiteSpace: 'nowrap', padding: '0 8px' }}><b>{r.id}</b> <span className="muted">· {r.name}</span></td>
                        {dies.map((dia) => {
                          const occ = r.occupancy.find((o) => o.date === dia)
                          const on = cel?.r === r.id && cel?.dia === dia
                          return (
                            <td key={dia} style={{ padding: 0 }}>
                              <button onClick={() => setCel({ r: r.id, dia })} aria-label={`${r.id} ${fmtDay(dia)}: ${occ ? occ.pct + '%' : 'no treballa'}`}
                                style={{ width: '100%', minWidth: 72, height: 44, border: 0, borderRadius: 12, cursor: 'pointer', fontWeight: 700, fontSize: 12, ...colorOcupacio(occ), outline: on ? '3px solid var(--indigo)' : 'none', outlineOffset: 2 }}>
                                {occ ? `${occ.pct}%` : '—'}
                              </button>
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="fila" style={{ gap: 14, padding: '12px 8px 2px', fontSize: 12, fontWeight: 600 }}>
                  <span>Ocupació:</span>
                  {[['baixa', 0], ['mitjana', 40], ['alta', 80]].map(([l, v]) => <span key={l} className="fila" style={{ gap: 5 }}><span style={{ width: 14, height: 14, borderRadius: 4, ...colorOcupacio({ pct: v }) }} />{l}</span>)}
                  <span className="fila" style={{ gap: 5 }}><span style={{ width: 14, height: 14, borderRadius: 4, ...colorOcupacio(null) }} />no treballa</span>
                </div>
              </>
            )
          }}</Dades>
        </section>
        <Detall cal={cal.data} cel={cel} />
      </div>
    </>
  )
}

function colorOcupacio(occ) {
  if (!occ) return { background: 'var(--fons)', color: '#A0A5BF' }
  if (occ.pct >= 80) return { background: 'var(--marino)', color: '#fff' }
  if (occ.pct >= 40) return { background: 'var(--anil)', color: 'var(--text)' }
  if (occ.pct > 0) return { background: 'var(--brisa)', color: 'var(--text)' }
  return { background: 'var(--fons-suau)', color: 'var(--text)' }
}

function Detall({ cal, cel }) {
  const r = cal?.resources?.find((x) => x.id === cel?.r)
  const slots = r ? r.slots.filter((s) => s.date === cel.dia) : []
  const ESTAT = { FREE: 'Lliure', BUSY: 'Ocupat (activitat externa)', RESERVED: 'Reservat' }
  return (
    <section className="card">
      <p className="eyebrow">{r ? `${r.id} · ${fmtDay(cel.dia)}` : 'Detall'}</p>
      {!r && <p className="buit">Clica una cel·la per veure'n les franges.</p>}
      {r && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
          {slots.map((s, i) => (
            <div key={i} style={{ borderRadius: 14, padding: '11px 13px', background: s.status === 'RESERVED' ? 'var(--fons-suau)' : s.status === 'BUSY' ? '#F1F3FA' : '#fff', border: s.status === 'FREE' ? '1px dashed var(--brisa)' : 0 }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--indigo)' }}>{s.start}–{s.end}</p>
              <p style={{ marginTop: 3, fontSize: 14, fontWeight: 700 }}>
                {s.participant_id ? <a href={`#/participants/${s.participant_id}`}>{s.participant_id}</a> : ESTAT[s.status]}
                {s.appointment_id && s.participant_id ? ` · ${s.appointment_id}` : ''}
              </p>
            </div>
          ))}
          {!slots.length && <p className="buit">Aquest recurs no treballa aquest dia.</p>}
        </div>
      )}
    </section>
  )
}
