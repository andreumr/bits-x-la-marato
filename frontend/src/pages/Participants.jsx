import { useState } from 'react'
import { post } from '../api.js'
import { useApi, Dades, Capcalera, go, alerta, fmtShort, ESTAT_PARTICIPANT } from '../lib.jsx'
import { PestanyesEstudi } from './Estudi.jsx'

// Participants d'un estudi: dies a l'hospital de cadascun (planificació conjunta) i taula amb alertes desplegables.
export default function Participants({ studyId }) {
  const parts = useApi(`/studies/${studyId}/participants`)
  const alerts = useApi('/alerts?status=open')
  const [triat, setTriat] = useState(null)
  const [obert, setObert] = useState(null)
  const [enviant, setEnviant] = useState(false)
  const [error, setError] = useState(null)

  // Demana al motor una proposta nova (tots o un participant) i obre-la
  async function planificar(ids = []) {
    setEnviant(true); setError(null)
    try { const p = await post(`/studies/${studyId}/plan`, { participant_ids: ids }); go(`/propostes/${p.id}`) }
    catch (e) { setError(e.message) } finally { setEnviant(false) }
  }

  const alertesDe = (pid) => (alerts.data?.items || []).filter((a) => a.participant_ids.includes(pid))

  return (
    <>
      <PestanyesEstudi id={studyId} actiu="participants" />
      <Capcalera eyebrow={studyId} sub="Tots els participants es planifiquen junts perquè ningú carregui amb la pitjor agenda."
        accions={<button className="btn fosc" onClick={() => planificar()} disabled={enviant}>{enviant ? 'Calculant…' : 'Tornar a planificar'}</button>}>
        Els <b>participants</b>
      </Capcalera>
      {error && <p className="error">{error}</p>}

      <Dades res={parts}>{(d) => {
        const items = d.items
        const max = Math.max(1, ...items.map((p) => p.days_in_hospital || 0))
        const min = Math.min(...items.map((p) => p.days_in_hospital || 0))
        const sel = items.find((p) => p.id === triat) || items[0]
        return (
          <>
            <section className="card fila" style={{ alignItems: 'stretch', gap: 28 }}>
              <div style={{ flex: '999 1 520px', minWidth: 0 }}>
                <p className="eyebrow">Dies a l'hospital per participant</p>
                <p style={{ marginTop: 10, fontSize: 24, fontWeight: 300 }}>
                  {min === max ? <>Tots hi van <b style={{ fontWeight: 800 }}>{max} dies</b></> : <>Entre <b style={{ fontWeight: 800 }}>{min} i {max} dies</b> per participant</>}
                </p>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 200, marginTop: 18, borderBottom: '1px solid var(--linia)' }}>
                  {items.map((p) => (
                    <button key={p.id} onClick={() => setTriat(p.id)} aria-label={`${p.id}: ${p.days_in_hospital} dies`} aria-pressed={sel?.id === p.id}
                      style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: 6, height: '100%', border: 0, background: 'transparent', padding: 0, cursor: 'pointer', color: 'var(--text)' }}>
                      <span style={{ fontSize: 12, fontWeight: 800 }}>{p.days_in_hospital}</span>
                      <span style={{ width: '100%', maxWidth: 46, borderRadius: '12px 12px 6px 6px', height: `${(p.days_in_hospital / max) * 160}px`, background: sel?.id === p.id ? 'var(--marino)' : 'var(--brisa)' }} />
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                  {items.map((p) => <span key={p.id} style={{ flex: 1, textAlign: 'center', fontSize: 12, fontWeight: 700 }}>{p.id}</span>)}
                </div>
                <p className="muted" style={{ marginTop: 12, fontSize: 12 }}>Clica una barra per ajustar l'agenda d'aquell participant.</p>
              </div>
              {sel && (
                <div style={{ flex: '1 1 260px', maxWidth: 330, borderRadius: 22, padding: 22, background: 'linear-gradient(140deg,#EEF1FD,#DDE3FA)' }}>
                  <p className="eyebrow">Ajustar {sel.id}</p>
                  <p style={{ marginTop: 8, fontSize: 24, fontWeight: 800 }}>{sel.days_in_hospital} dies a l'hospital</p>
                  <p className="muted" style={{ marginTop: 4, fontSize: 13, lineHeight: 1.5 }}>D0 {fmtShort(sel.d0)} · rang {fmtShort(sel.d0_range[0])}–{fmtShort(sel.d0_range[1])}</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16 }}>
                    <button className="btn fosc" style={{ justifyContent: 'flex-start' }} onClick={() => planificar([sel.id])} disabled={enviant}>Tornar a planificar {sel.id}</button>
                    <a className="btn blanc" style={{ justifyContent: 'flex-start' }} href={`#/participants/${sel.id}`}>Veure la seva ruta</a>
                  </div>
                  <p className="muted" style={{ marginTop: 12, fontSize: 12, lineHeight: 1.45 }}>El motor reorganitza la resta i en fa una proposta; res canvia fins que la valides.</p>
                </div>
              )}
            </section>

            <section className="card" style={{ padding: '12px 14px 8px' }}>
              <div className="desplaca">
                <table className="taula">
                  <thead><tr><th>Participant</th><th>Estat</th><th>D0</th><th>Rang D0</th><th>Visita</th><th>Propera cita</th><th>Alertes</th></tr></thead>
                  <tbody>
                    {items.map((p) => {
                      const al = alertesDe(p.id)
                      const urgent = al.some((a) => alerta(a.type).urgent)
                      const obertaFila = obert === p.id
                      return (
                        <FilaParticipant key={p.id} p={p} al={al} urgent={urgent} oberta={obertaFila} onToggle={() => setObert(obertaFila ? null : p.id)} />
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )
      }}</Dades>
    </>
  )
}

function FilaParticipant({ p, al, urgent, oberta, onToggle }) {
  const c = p.next_appointment
  return (
    <>
      <tr>
        <td><a href={`#/participants/${p.id}`} style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, color: 'var(--text)', textDecoration: 'none' }}>
          <span style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--fons-suau)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: 'var(--indigo)' }}>{p.id.slice(2)}</span>{p.id}</a></td>
        <td><span className="chip">{ESTAT_PARTICIPANT[p.status] || p.status}</span></td>
        <td style={{ fontWeight: 600 }}>{fmtShort(p.d0)}</td>
        <td className="muted">{fmtShort(p.d0_range[0])}–{fmtShort(p.d0_range[1])}</td>
        <td>{p.current_visit}</td>
        <td className="muted">{c ? `${fmtShort(c.date)} · ${c.start} · ${c.activity_name}` : '—'}</td>
        <td>{al.length
          ? <button className={`chip ${urgent ? 'vermell' : 'taronja'}`} onClick={onToggle} aria-expanded={oberta}>{al.length} {al.length === 1 ? 'alerta' : 'alertes'} {oberta ? '▴' : '▾'}</button>
          : <span className="muted">—</span>}</td>
      </tr>
      {oberta && (
        <tr><td colSpan="7" style={{ padding: '0 14px 14px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {al.map((a) => {
              const t = alerta(a.type)
              return (
                <div key={a.id} className={`avis ${t.urgent ? 'vermell' : 'taronja'}`}>
                  <div style={{ flex: '1 1 320px' }}>
                    <p style={{ fontWeight: 800, fontSize: 15 }}>{a.title}</p>
                    <p style={{ marginTop: 4, fontSize: 13 }}>{a.cause}</p>
                  </div>
                  {a.proposal_id
                    ? <a className="btn fosc" href={`#/propostes/${a.proposal_id}`}>Resoldre</a>
                    : <a className="btn blanc" href="#/agenda">Veure agenda</a>}
                </div>
              )
            })}
          </div>
        </td></tr>
      )}
    </>
  )
}
