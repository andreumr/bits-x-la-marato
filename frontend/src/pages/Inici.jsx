import { useEffect, useState } from 'react'
import { get } from '../api.js'
import { useApi, Dades, alerta, fmtDayLong, fmtMonth, dayNum, addDays, capital } from '../lib.jsx'

// Inici de coordinació: el que cal resoldre a TOTS els estudis, amb filtre per estudi.
export default function Inici() {
  const meta = useApi('/meta')
  const studies = useApi('/studies')
  const alerts = useApi('/alerts?status=open')
  const proposals = useApi('/proposals?status=pending')
  const requests = useApi('/requests?status=pending')
  const today = meta.data?.today
  const appts = useApi(today ? `/appointments?from=${today}&to=${addDays(today, 7)}` : null)
  const [filtre, setFiltre] = useState('tots')
  const studyOf = useStudyOfParticipant(studies.data?.items)

  const llistaEstudis = studies.data?.items || []
  const nomEstudi = (id) => llistaEstudis.find((s) => s.id === id)?.name || id
  const estudisDe = (pids = []) => [...new Set(pids.map((p) => studyOf[p]).filter(Boolean))]
  const passa = (ids) => filtre === 'tots' || ids.includes(filtre)

  // Llista única «per resoldre»: alertes obertes + sol·licituds de participants
  const perResoldre = [
    ...(alerts.data?.items || []).map((a) => ({
      key: a.id, estudis: estudisDe(a.participant_ids), tipus: alerta(a.type), titol: a.title, text: a.cause,
      href: a.proposal_id ? `#/propostes/${a.proposal_id}` : '#/agenda', accio: a.proposal_id ? 'Resoldre' : 'Veure agenda', priority: a.priority,
    })),
    ...(requests.data?.items || []).map((r) => ({
      key: r.id, estudis: estudisDe([r.participant_id]), tipus: { label: 'Sol·licitud', chip: '', punt: '' },
      titol: `${r.participant_id} demana ${r.type === 'cancel' ? 'cancel·lar' : 'canviar'} una cita`, text: `«${r.message}»`,
      href: r.proposal_id ? `#/propostes/${r.proposal_id}` : `#/participants/${r.participant_id}`, accio: 'Obrir', priority: 50,
    })),
  ].filter((x) => passa(x.estudis)).sort((a, b) => a.priority - b.priority)

  const urgents = perResoldre.filter((x) => x.tipus.urgent).length
  const cites = (appts.data?.items || []).filter((c) => passa([studyOf[c.participant_id]]))
  const nPropostes = proposals.data?.items?.length ?? 0
  const nSol = (requests.data?.items || []).filter((r) => passa([studyOf[r.participant_id]])).length

  return (
    <>
      <section className="hero">
        <div className="fila" style={{ justifyContent: 'space-between', alignItems: 'flex-end', gap: 24 }}>
          <div style={{ maxWidth: 660 }}>
            {today && <span className="chip blanc">{capital(fmtDayLong(today))}</span>}
            <p style={{ marginTop: 16, fontSize: 18 }}>Bon dia,</p>
            <h1 className="titol" style={{ marginTop: 4, fontSize: 44 }}>
              {perResoldre.length ? <>Hi ha <b>{perResoldre.length} coses</b> per resoldre</> : <>Tot <b>al dia</b></>}
            </h1>
            <p className="muted" style={{ marginTop: 12, fontSize: 15 }}>
              {filtre === 'tots' ? 'Tots els estudis de la unitat. Filtra per veure només un estudi.' : `Mostrant només ${nomEstudi(filtre)}.`}
            </p>
          </div>
        </div>
        <div className="fila" role="group" aria-label="Filtrar per estudi" style={{ marginTop: 22, gap: 8 }}>
          {[{ id: 'tots', name: 'Tots els estudis' }, ...llistaEstudis].map((s) => (
            <button key={s.id} className={`chip ${filtre === s.id ? 'fosc' : 'blanc'}`} style={{ minHeight: 38, padding: '0 16px', fontSize: 13 }}
              aria-pressed={filtre === s.id} onClick={() => setFiltre(s.id)}>{s.name}</button>
          ))}
        </div>
      </section>

      <div className="graella-4">
        <Kpi label="Estudis actius" valor={filtre === 'tots' ? llistaEstudis.length : 1} sub={filtre === 'tots' ? 'a la unitat' : nomEstudi(filtre)} />
        <Kpi label="Per resoldre ara" valor={urgents} sub="crítiques i per validar" vermell={urgents > 0} />
        <Kpi label="Propostes per validar" valor={nPropostes} sub="esperant la teva decisió" />
        <Kpi label="Sol·licituds de participants" valor={nSol} sub="esperant resposta" />
      </div>

      <div className="graella-2">
        <section className="card">
          <div className="fila" style={{ justifyContent: 'space-between' }}>
            <p className="eyebrow">Per resoldre</p><span className="muted" style={{ fontSize: 12 }}>ordenat per prioritat</span>
          </div>
          <Dades res={alerts}>{() => (
            <div style={{ marginTop: 6 }}>
              {perResoldre.map((x) => (
                <div key={x.key} className="llista-fila">
                  <span className={`punt ${x.tipus.punt}`} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="fila" style={{ gap: 6 }}>
                      {(x.estudis.length ? x.estudis.map(nomEstudi) : ['Recursos compartits']).map((n) => <span key={n} className="chip" style={{ fontSize: 11, padding: '3px 9px' }}>{n}</span>)}
                      <span className={`chip ${x.tipus.chip}`} style={{ fontSize: 11, padding: '3px 9px' }}>{x.tipus.label}</span>
                    </div>
                    <p style={{ marginTop: 6, fontWeight: 700, fontSize: 15 }}>{x.titol}</p>
                    <p className="muted" style={{ marginTop: 2, fontSize: 13 }}>{x.text}</p>
                  </div>
                  <a className={`btn ${x.tipus.urgent ? 'vermell' : ''}`} href={x.href} style={{ minHeight: 40 }}>{x.accio}</a>
                </div>
              ))}
              {!perResoldre.length && <p className="buit">Res per resoldre.</p>}
            </div>
          )}</Dades>
        </section>

        <section className="card">
          <p className="eyebrow">Properes cites</p>
          <Dades res={appts}>{() => (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 14 }}>
              {cites.slice(0, 7).map((c) => (
                <a key={c.id} href={`#/participants/${c.participant_id}`} style={{ display: 'flex', gap: 14, alignItems: 'center', textDecoration: 'none', color: 'inherit' }}>
                  <div style={{ width: 52, textAlign: 'center', borderRadius: 14, background: 'var(--fons-suau)', padding: '8px 0', flex: 'none' }}>
                    <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--indigo)' }}>{fmtMonth(c.date)}</p>
                    <p style={{ fontSize: 18, fontWeight: 800 }}>{dayNum(c.date)}</p>
                  </div>
                  <div>
                    <p style={{ fontWeight: 700, fontSize: 14 }}>{c.participant_id} · {c.activity_name}</p>
                    <p className="muted" style={{ marginTop: 2, fontSize: 12 }}>{c.start}–{c.end} · {c.location?.room} · {nomEstudi(studyOf[c.participant_id])}</p>
                  </div>
                </a>
              ))}
              {!cites.length && <p className="buit">Cap cita els propers 7 dies.</p>}
            </div>
          )}</Dades>
        </section>
      </div>

      <section>
        <div className="fila" style={{ justifyContent: 'space-between', padding: '0 4px' }}>
          <p className="eyebrow">Estudis actius</p><a href="#/estudis" style={{ fontSize: 13, fontWeight: 600 }}>Veure tots</a>
        </div>
        <div className="graella-3" style={{ marginTop: 12 }}>
          {llistaEstudis.map((s) => (
            <a key={s.id} href={`#/estudis/${s.id}`} className="card" style={{ display: 'block', textDecoration: 'none', color: 'inherit', outline: filtre === s.id ? '2px solid var(--indigo)' : 'none', opacity: filtre !== 'tots' && filtre !== s.id ? .55 : 1 }}>
              <div className="fila" style={{ justifyContent: 'space-between' }}>
                <p style={{ fontSize: 18, fontWeight: 800 }}>{s.name}</p>
                <span className={`chip ${s.open_alerts ? 'vermell-suau' : ''}`}>{s.open_alerts ? `${s.open_alerts} alertes` : 'Al dia'}</span>
              </div>
              <p className="muted" style={{ marginTop: 4, fontSize: 13 }}>Protocol v{s.protocol_version} · {s.participants_total} participants</p>
            </a>
          ))}
        </div>
      </section>
    </>
  )
}

function Kpi({ label, valor, sub, vermell }) {
  return (
    <div className="card kpi" style={{ padding: '20px 22px' }}>
      <p className="muted" style={{ fontSize: 13 }}>{label}</p>
      <p className={`valor ${vermell ? 'vermell' : ''}`}>{valor}</p>
      <p className="muted" style={{ marginTop: 2, fontSize: 12 }}>{sub}</p>
    </div>
  )
}

// Relaciona cada participant amb el seu estudi (les alertes i cites no porten l'estudi)
function useStudyOfParticipant(studies) {
  const [map, setMap] = useState({})
  useEffect(() => {
    if (!studies) return
    Promise.all(studies.map((s) => get(`/studies/${s.id}/participants`).then((d) => [s.id, d.items]).catch(() => [s.id, []])))
      .then((rows) => { const m = {}; rows.forEach(([sid, ps]) => ps.forEach((p) => { m[p.id] = sid })); setMap(m) })
  }, [studies])
  return map
}
