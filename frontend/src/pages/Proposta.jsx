import { useEffect, useState } from 'react'
import { post } from '../api.js'
import { useApi, Dades, Tornar, fmtDay, fmtDateTime } from '../lib.jsx'

// Detall d'una proposta: comparar alternatives, veure què canvia i validar-ne una.
export default function Proposta({ id }) {
  const res = useApi(`/proposals/${id}`)
  return (
    <>
      <Tornar to="/propostes">Propostes</Tornar>
      <Dades res={res} buit={`No trobo la proposta ${id}.`}>{(p) => p.feasible ? <Viable p={p} /> : <Inviable p={p} />}</Dades>
    </>
  )
}

const MOTIU = { initial_plan: 'Planificació', incident: 'Incidència', request: 'Sol·licitud del participant', slot_change: 'Canvi de franja' }
const ACCIO = { move: 'Es mou', create: 'Nova', cancel: "S'anul·la" }

function Viable({ p }) {
  const inicial = (p.alternatives.find((a) => a.recommended) || p.alternatives[0]).profile
  const [perfil, setPerfil] = useState(inicial)
  const [resultat, setResultat] = useState(null)
  const [rebutjant, setRebutjant] = useState(false)
  const [motiu, setMotiu] = useState('')
  const [error, setError] = useState(null)
  const [enviant, setEnviant] = useState(false)
  const noms = useNomsActivitats()
  const alt = p.alternatives.find((a) => a.profile === perfil)
  const pendent = p.status === 'pending' && !resultat

  async function validar() {
    setEnviant(true); setError(null)
    try { setResultat({ tipus: 'approved', ...(await post(`/proposals/${p.id}/approve`, { profile: perfil })) }) }
    catch (e) { setError(e.message) } finally { setEnviant(false) }
  }
  async function rebutjar() {
    if (!motiu.trim()) { setError('Escriu el motiu abans de rebutjar.'); return }
    setEnviant(true); setError(null)
    try { await post(`/proposals/${p.id}/reject`, { reason: motiu }); setResultat({ tipus: 'rejected' }) }
    catch (e) { setError(e.message) } finally { setEnviant(false) }
  }

  const participants = [...new Set(alt.diff.map((x) => x.participant_id))]
  return (
    <>
      <section className="hero">
        <div className="fila" style={{ gap: 8 }}>
          <span className="chip blanc">{MOTIU[p.reason.type]} {p.reason.id}</span>
          <span className="chip fosc">{{ pending: 'Pendent de validació', approved: 'Validada', rejected: 'Rebutjada' }[resultat?.tipus || p.status]}</span>
        </div>
        <h1 className="titol" style={{ marginTop: 14 }}>{p.reason.text}</h1>
        <p className="muted" style={{ marginTop: 10, fontSize: 15, lineHeight: 1.55, maxWidth: 780 }}>
          El motor proposa {p.alternatives.length} alternatives. Cap agenda canvia fins que en validis una. · {fmtDateTime(p.created_at)}
        </p>
      </section>

      <div className="graella-3">
        {p.alternatives.map((a, i) => {
          const on = a.profile === perfil
          return (
            <button key={a.profile} className="card" onClick={() => setPerfil(a.profile)} aria-pressed={on}
              style={{ textAlign: 'left', border: 0, cursor: 'pointer', color: 'var(--text)', padding: '22px 24px', outline: on ? '2px solid var(--indigo)' : '1px solid transparent', outlineOffset: -2 }}>
              <div className="fila" style={{ justifyContent: 'space-between' }}>
                <p className="eyebrow">Alternativa {String.fromCharCode(65 + i)}</p>
                <span className="fila" style={{ gap: 6 }}>
                  {a.recommended && <span className="chip">Recomanada</span>}
                  {on && <span className="chip" style={{ background: 'var(--indigo)', color: '#fff' }}>Seleccionada</span>}
                </span>
              </div>
              <p style={{ margin: '8px 0 12px', fontSize: 20, fontWeight: 800 }}>{a.label}</p>
              <Metrica l="Cites canviades" v={a.metrics.changed} />
              <Metrica l="Participants afectats" v={a.metrics.participants_affected} />
              <Metrica l="Dies màx. a l'hospital" v={a.metrics.max_days} />
              <Metrica l="Espera mitjana" v={`${a.metrics.avg_wait_min} min`} />
              <Metrica l="Obligatòries dins de finestra" v={`${a.metrics.in_window_pct}%`} />
            </button>
          )
        })}
      </div>

      <div className="graella-2" style={{ gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)' }}>
        <section className="card">
          <p className="eyebrow">Què canvia amb «{alt.label}»</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
            {alt.diff.map((x, i) => (
              <div key={i} className="fila" style={{ gap: 14 }}>
                <Caixa titol={`ABANS · ${x.participant_id}`} dades={x.before} nom={noms[x.activity_id]} ratllat />
                <span style={{ fontSize: 22, color: 'var(--indigo)' }} aria-hidden="true">→</span>
                <Caixa titol={ACCIO[x.action]?.toUpperCase() || 'DESPRÉS'} dades={x.after} nom={noms[x.activity_id]} fosc />
              </div>
            ))}
            {!alt.diff.length && <p className="buit">Aquesta alternativa no canvia cap cita.</p>}
          </div>
        </section>
        <Equitat alt={alt} />
      </div>

      {error && <p className="error">{error}</p>}
      {resultat?.tipus === 'approved' && (
        <div className="avis blau">
          <span className="punt" />
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 800 }}>Proposta validada · agendes actualitzades</p>
            {(resultat.notifications || []).map((n) => <p key={n.id} className="muted" style={{ marginTop: 4, fontSize: 13 }}>SMS a {n.to}: {n.text}</p>)}
          </div>
        </div>
      )}
      {resultat?.tipus === 'rejected' && <div className="avis taronja"><p style={{ fontWeight: 800 }}>Proposta rebutjada. Les agendes no han canviat.</p></div>}

      {pendent && (
        <div className="card fila" style={{ justifyContent: 'space-between', padding: '16px 20px' }}>
          <p className="muted" style={{ fontSize: 13 }}>{alt.label} · {alt.metrics.changed} {alt.metrics.changed === 1 ? 'cita canviada' : 'cites canviades'} · {participants.length} {participants.length === 1 ? 'participant avisat' : 'participants avisats'}</p>
          <div className="fila">
            {rebutjant && <input aria-label="Motiu del rebuig" placeholder="Motiu del rebuig" value={motiu} onChange={(e) => setMotiu(e.target.value)} style={{ minHeight: 44, borderRadius: 999, border: '1px solid var(--bruma)', padding: '0 16px', font: 'inherit', minWidth: 240 }} />}
            <button className="btn" onClick={() => (rebutjant ? rebutjar() : setRebutjant(true))} disabled={enviant}>{rebutjant ? 'Confirmar rebuig' : 'Rebutjar'}</button>
            <button className="btn fosc" onClick={validar} disabled={enviant}>{enviant ? 'Enviant…' : 'Validar i notificar'}</button>
          </div>
        </div>
      )}
    </>
  )
}

function Metrica({ l, v }) {
  return <div className="fila" style={{ justifyContent: 'space-between', padding: '9px 0', borderTop: '1px solid var(--linia)', fontSize: 13 }}><span className="muted">{l}</span><b>{v}</b></div>
}

function Caixa({ titol, dades, nom, ratllat, fosc }) {
  const st = fosc ? { background: 'var(--marino)', color: '#fff' } : { background: 'var(--fons)' }
  return (
    <div style={{ flex: '1 1 220px', borderRadius: 18, padding: '14px 18px', ...st }}>
      <p style={{ fontSize: 12, fontWeight: 700, color: fosc ? 'var(--brisa)' : 'var(--text-suau)' }}>{titol}</p>
      {dades ? (
        <>
          <p style={{ marginTop: 6, fontSize: 15, fontWeight: 700, textDecoration: ratllat ? 'line-through' : 'none', color: ratllat ? 'var(--text-suau)' : undefined }}>{fmtDay(dades.date)} · {dades.start}–{dades.end}</p>
          <p style={{ marginTop: 4, fontSize: 12, color: fosc ? 'var(--bruma)' : 'var(--text-suau)' }}>{nom} · {dades.resource_ids.join(' · ')}</p>
        </>
      ) : <p style={{ marginTop: 6, fontSize: 15, fontWeight: 700 }}>—</p>}
    </div>
  )
}

// Dies a l'hospital de cada participant amb l'alternativa triada
function Equitat({ alt }) {
  const pp = alt.metrics.per_participant || []
  const max = Math.max(1, ...pp.map((x) => x.days))
  return (
    <section className="card">
      <p className="eyebrow">Dies a l'hospital per participant</p>
      <p className="muted" style={{ marginTop: 6, fontSize: 13 }}>Màxim {alt.metrics.max_days} · mitjana {alt.metrics.avg_days}</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 14 }}>
        {pp.map((x) => (
          <div key={x.participant_id} className="fila" style={{ gap: 10, flexWrap: 'nowrap' }}>
            <span style={{ width: 40, fontSize: 12, fontWeight: 700 }}>{x.participant_id}</span>
            <span style={{ flex: 1, height: 12, borderRadius: 6, background: 'var(--fons)' }}>
              <span style={{ display: 'block', height: '100%', width: `${(x.days / max) * 100}%`, borderRadius: 6, background: x.days === max ? 'var(--indigo)' : 'var(--brisa)' }} />
            </span>
            <span style={{ width: 20, fontSize: 12, fontWeight: 800, textAlign: 'right' }}>{x.days}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

function Inviable({ p }) {
  const inf = p.infeasibility
  return (
    <>
      <section className="hero vermell">
        <div className="fila" style={{ gap: 8 }}><span className="chip vermell">Sense solució · {p.reason.id}</span><span className="chip blanc">Escalat a coordinació</span></div>
        <h1 className="titol" style={{ marginTop: 14, color: '#4A140E' }}>No hi ha cap <b>agenda vàlida</b></h1>
        <p style={{ marginTop: 10, fontSize: 15, lineHeight: 1.55, maxWidth: 780, color: 'var(--vermell-text)' }}>{p.reason.text}. {inf.cause}</p>
      </section>
      <div className="graella-3">
        <section className="card">
          <p className="eyebrow">Què ho bloqueja</p>
          <div className="fila" style={{ gap: 8, marginTop: 12 }}>{inf.blocking.resources.map((r) => <span key={r} className="chip vermell-suau">{r}</span>)}</div>
          <p className="muted" style={{ marginTop: 12, fontSize: 13 }}>Regles implicades: {inf.blocking.rules.join(', ')}</p>
        </section>
        <section className="card">
          <p className="eyebrow">Qui queda afectat</p>
          <div className="fila" style={{ gap: 6, marginTop: 12 }}>{inf.affected.map((a) => <a key={a} className="chip" href={`#/participants/${a}`}>{a}</a>)}</div>
        </section>
        <section className="card">
          <p className="eyebrow">Què no farà el sistema</p>
          {['Ampliar finestres del protocol', 'Saltar-se proves obligatòries', 'Proposar cites que no compleixen les regles'].map((t) => (
            <p key={t} style={{ marginTop: 10, fontSize: 13 }}><b style={{ color: 'var(--vermell)' }}>✕</b> {t}</p>
          ))}
        </section>
      </div>
      <section className="card">
        <p className="eyebrow">Opcions per valorar</p>
        <div className="graella-3" style={{ marginTop: 14 }}>
          {inf.suggestions.map((s, i) => (
            <div key={s} style={{ borderRadius: 18, padding: 18, background: i === 0 ? 'var(--degradat)' : 'var(--fons)' }}>
              <p style={{ fontSize: 16, fontWeight: 800 }}>{s}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}

// Noms de les activitats (A05 → RM cerebral) a partir del protocol del primer estudi
function useNomsActivitats() {
  const studies = useApi('/studies')
  const sid = studies.data?.items?.[0]?.id
  const prot = useApi(sid ? `/studies/${sid}/protocol` : null)
  const [noms, setNoms] = useState({})
  useEffect(() => {
    if (prot.data?.activities) setNoms(Object.fromEntries(prot.data.activities.map((a) => [a.id, a.name])))
  }, [prot.data])
  return noms
}
