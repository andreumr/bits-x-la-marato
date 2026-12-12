import { useApi, Dades, Tornar, alerta, fmtMonth, dayNum, addDays } from '../lib.jsx'

// Pestanyes d'un estudi (Resum · Participants · Propostes · Historial)
export function PestanyesEstudi({ id, actiu }) {
  const tabs = [['resum', 'Resum', `/estudis/${id}`], ['participants', 'Participants', `/estudis/${id}/participants`], ['propostes', 'Propostes', '/propostes'], ['historial', 'Historial', '/historial']]
  return (
    <div className="fila" style={{ justifyContent: 'space-between' }}>
      <Tornar to="/estudis">Estudis</Tornar>
      <nav aria-label="Seccions de l'estudi" className="fila" style={{ gap: 4, background: '#fff', borderRadius: 999, padding: 4, boxShadow: 'var(--ombra)' }}>
        {tabs.map(([k, label, to]) => (
          <a key={k} href={`#${to}`} className={`chip ${actiu === k ? 'fosc' : ''}`} style={{ minHeight: 36, padding: '0 16px', background: actiu === k ? undefined : 'transparent' }}>{label}</a>
        ))}
      </nav>
    </div>
  )
}

// Resum d'un estudi: el que cal resoldre i el que ve, només d'aquest estudi.
export default function Estudi({ id }) {
  const meta = useApi('/meta')
  const studies = useApi('/studies')
  const parts = useApi(`/studies/${id}/participants`)
  const alerts = useApi('/alerts?status=open')
  const requests = useApi('/requests?status=pending')
  const today = meta.data?.today
  const appts = useApi(today ? `/appointments?from=${today}&to=${addDays(today, 7)}` : null)

  const s = studies.data?.items?.find((x) => x.id === id)
  const ids = new Set((parts.data?.items || []).map((p) => p.id))
  const meves = (alerts.data?.items || []).filter((a) => a.participant_ids.some((p) => ids.has(p)))
  const sol = (requests.data?.items || []).filter((r) => ids.has(r.participant_id))
  const cites = (appts.data?.items || []).filter((c) => ids.has(c.participant_id))
  const urgents = meves.filter((a) => alerta(a.type).urgent).length

  return (
    <>
      <PestanyesEstudi id={id} actiu="resum" />
      <Dades res={studies}>{() => !s ? <p className="error">No trobo l'estudi {id}.</p> : (
        <section className="hero fila" style={{ justifyContent: 'space-between', alignItems: 'flex-end', gap: 24 }}>
          <div style={{ maxWidth: 680 }}>
            <span className="chip blanc">Protocol v{s.protocol_version} · {s.participants_total} participants</span>
            <p style={{ marginTop: 18, fontSize: 18, fontWeight: 700 }}>{s.name}</p>
            <h1 className="titol" style={{ marginTop: 4, fontSize: 44 }}>
              {urgents ? <>Aquest estudi té <b>{urgents} coses</b> urgents</> : <>Aquest estudi està <b>al dia</b></>}
            </h1>
            <p className="muted" style={{ marginTop: 12, fontSize: 15 }}>{s.sponsor} · cap agenda canvia fins que validis les propostes.</p>
          </div>
          <a className="btn fosc" href="#/propostes">Revisar propostes →</a>
        </section>
      )}</Dades>

      <div className="graella-2">
        <section className="card">
          <p className="eyebrow">Alertes de l'estudi</p>
          <div style={{ marginTop: 6 }}>
            {meves.map((a) => {
              const t = alerta(a.type)
              return (
                <div key={a.id} className="llista-fila">
                  <span className={`chip ${t.chip}`}>{t.label}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontWeight: 700, fontSize: 15 }}>{a.title}</p>
                    <p className="muted" style={{ marginTop: 3, fontSize: 13 }}>{a.cause}</p>
                  </div>
                  <a className={`btn ${t.urgent ? 'vermell' : ''}`} style={{ minHeight: 40 }} href={a.proposal_id ? `#/propostes/${a.proposal_id}` : '#/agenda'}>{a.proposal_id ? 'Resoldre' : 'Veure'}</a>
                </div>
              )
            })}
            {!meves.length && <p className="buit">Cap alerta oberta.</p>}
          </div>
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {sol.map((r) => (
            <section key={r.id} className="card">
              <p className="eyebrow">Sol·licitud de participant</p>
              <p style={{ marginTop: 12, fontWeight: 700, fontSize: 15 }}>{r.participant_id} · {r.type === 'cancel' ? 'Cancel·lació' : 'Canvi de cita'}</p>
              <p className="muted" style={{ marginTop: 4, fontSize: 14, lineHeight: 1.5 }}>«{r.message}»</p>
              <p className="muted" style={{ marginTop: 8, fontSize: 12 }}>La cita es manté fins que validis.</p>
              {r.proposal_id && <a className="btn fosc" style={{ marginTop: 16 }} href={`#/propostes/${r.proposal_id}`}>Veure alternatives</a>}
            </section>
          ))}
          <section className="card">
            <p className="eyebrow">Properes activitats</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 14 }}>
              {cites.slice(0, 5).map((c) => (
                <a key={c.id} href={`#/participants/${c.participant_id}`} style={{ display: 'flex', gap: 14, alignItems: 'center', textDecoration: 'none', color: 'inherit' }}>
                  <div style={{ width: 52, textAlign: 'center', borderRadius: 14, background: 'var(--fons-suau)', padding: '8px 0', flex: 'none' }}>
                    <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--indigo)' }}>{fmtMonth(c.date)}</p>
                    <p style={{ fontSize: 18, fontWeight: 800 }}>{dayNum(c.date)}</p>
                  </div>
                  <div>
                    <p style={{ fontWeight: 700, fontSize: 14 }}>{c.participant_id} · {c.activity_name}</p>
                    <p className="muted" style={{ marginTop: 2, fontSize: 12 }}>{c.start}–{c.end} · {c.location?.room}</p>
                  </div>
                </a>
              ))}
              {!cites.length && <p className="buit">Cap activitat els propers dies.</p>}
            </div>
          </section>
        </div>
      </div>
    </>
  )
}
