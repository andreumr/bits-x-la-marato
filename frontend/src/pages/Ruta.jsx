import { useEffect, useMemo, useState } from 'react'
import { get } from '../api.js'
import { useApi, Dades, Tornar, fmtShort, fmtDay, fmtDateTime, addDays, mondayOf, ESTAT_CITA, ESTAT_PARTICIPANT } from '../lib.jsx'

// Ruta d'un participant: finestres de les 8 visites, calendari setmanal i el que hi ha pendent.
export default function Ruta({ id }) {
  const res = useApi(`/participants/${id}`)
  const afectades = useCitesAfectades()
  return (
    <>
      <Tornar to="/estudis">Estudis</Tornar>
      <Dades res={res} buit={`Encara no hi ha dades de ${id}.`}>{(d) => <Contingut d={d} afectades={afectades} />}</Dades>
    </>
  )
}

function Contingut({ d, afectades }) {
  const p = d.participant
  const tau = p.attributes?.accepta_tau && p.attributes?.elegible_tau
  const meves = d.appointments.filter((c) => afectades[c.id])
  const incidencies = meves.filter((c) => afectades[c.id].tipus === 'incident')
  return (
    <>
      {incidencies.map((c) => (
        <div key={c.id} className="avis vermell">
          <span className="punt vermell" />
          <div style={{ flex: '1 1 300px' }}>
            <p style={{ fontWeight: 800, fontSize: 15 }}>Cita afectada: {c.activity_name} del {fmtShort(c.date)}</p>
            <p style={{ marginTop: 2, fontSize: 13 }}>{afectades[c.id].text}</p>
          </div>
          <a className="btn vermell" href={`#/propostes/${afectades[c.id].proposal}`}>Resoldre →</a>
        </div>
      ))}

      <section className="hero fila" style={{ justifyContent: 'space-between', gap: 24, padding: '28px 32px' }}>
        <div className="fila" style={{ gap: 18 }}>
          <span style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--marino)', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 18 }}>{p.id}</span>
          <div>
            <p className="eyebrow">{p.study_id} · {ESTAT_PARTICIPANT[p.status] || p.status}</p>
            <h1 className="titol" style={{ marginTop: 6, fontSize: 36 }}>Ruta de <b>{p.id}</b></h1>
            <div className="fila" style={{ gap: 8, marginTop: 10 }}>
              <span className="chip blanc">D0 {fmtShort(d.d0)} (rang {fmtShort(p.d0_min)}–{fmtShort(p.d0_max)})</span>
              <span className="chip blanc">PET tau: {tau ? 'sí' : 'no'}</span>
              <span className="chip blanc">Màx. {p.max_active_min_day} min/dia</span>
              {p.needs_companion_nps && <span className="chip blanc">Amb acompanyant</span>}
            </div>
          </div>
        </div>
      </section>

      <Finestres windows={d.windows} d0={d.d0} />

      <div className="graella-2" style={{ gridTemplateColumns: 'minmax(0, 2.2fr) minmax(0, 1fr)' }}>
        <Setmana appointments={d.appointments} windows={d.windows} afectades={afectades} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="card">
            <p className="eyebrow">Resultats pendents</p>
            {d.pending_results.map((r) => (
              <div key={r.activity_id} className="fila" style={{ marginTop: 12, gap: 12, flexWrap: 'nowrap' }}>
                <span className="punt" style={{ background: 'var(--anil)' }} />
                <div><p style={{ fontWeight: 700, fontSize: 14 }}>Informe {r.activity_id}</p><p className="muted" style={{ marginTop: 2, fontSize: 12 }}>Disponible el {fmtDateTime(r.available_at)}</p></div>
              </div>
            ))}
            {!d.pending_results.length && <p className="buit">Cap resultat pendent.</p>}
          </section>
          {(d.requests || []).map((r) => (
            <section key={r.id} className="card">
              <p className="eyebrow">Sol·licitud oberta</p>
              <p style={{ marginTop: 12, fontWeight: 700, fontSize: 14 }}>{r.type === 'cancel' ? 'Cancel·lar' : 'Canviar'} una cita</p>
              <p className="muted" style={{ marginTop: 4, fontSize: 13, lineHeight: 1.5 }}>«{r.message}»</p>
              {r.proposal_id && <a className="btn" style={{ marginTop: 14 }} href={`#/propostes/${r.proposal_id}`}>Veure alternatives</a>}
            </section>
          ))}
          <section className="card">
            <p className="eyebrow">Historial</p>
            {(d.history || []).map((h) => (
              <div key={h.id} style={{ marginTop: 12 }}>
                <p style={{ fontSize: 13, fontWeight: 700 }}>{h.reason}</p>
                <p className="muted" style={{ marginTop: 2, fontSize: 12 }}>{fmtDateTime(h.at)} · {h.actor}</p>
              </div>
            ))}
            {!d.history?.length && <p className="buit">Sense canvis.</p>}
          </section>
        </div>
      </div>
    </>
  )
}

// Les 8 visites sobre una línia de temps, amb el D0 marcat
function Finestres({ windows, d0 }) {
  const t = (iso) => Date.parse(iso) / 864e5
  const lo = t(windows[0].from), hi = t(windows[windows.length - 1].to)
  const x = (iso) => ((t(iso) - lo) / (hi - lo)) * 100
  return (
    <section className="card">
      <div className="fila" style={{ justifyContent: 'space-between' }}>
        <p className="eyebrow">Les visites · finestres del protocol</p>
        <p className="muted" style={{ fontSize: 12 }}>{fmtShort(windows[0].from)} – {fmtShort(windows[windows.length - 1].to)} · ratllades = encara sense data</p>
      </div>
      <div style={{ position: 'relative', height: 118, marginTop: 22 }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 44, height: 2, background: 'var(--linia)' }} />
        {windows.map((w) => {
          const fet = w.status === 'scheduled' || w.status === 'completed'
          return (
            <div key={w.visit_id} style={{ position: 'absolute', top: 30, left: `${x(w.from)}%`, width: `${Math.max(x(w.to) - x(w.from), 1.6)}%` }}>
              <div style={{ height: 30, borderRadius: 10, ...(fet ? { background: 'var(--indigo)' } : { background: 'var(--bruma)', border: '1px dashed var(--anil)' }) }} title={w.name} />
              <p style={{ marginTop: 10, fontSize: 13, fontWeight: 800, whiteSpace: 'nowrap' }}>{w.visit_id}</p>
              <p className="muted" style={{ marginTop: 2, fontSize: 11, whiteSpace: 'nowrap' }}>{fmtShort(w.from)}–{fmtShort(w.to)}</p>
            </div>
          )
        })}
        <div style={{ position: 'absolute', left: `${x(d0)}%`, top: 14, height: 62, borderLeft: '2px dashed var(--indigo)' }} />
        <span className="chip" style={{ position: 'absolute', left: `${x(d0)}%`, top: -6, transform: 'translateX(-50%)', background: 'var(--indigo)', color: '#fff', padding: '2px 8px', fontSize: 11 }}>D0</span>
      </div>
    </section>
  )
}

// Calendari de dilluns a divendres amb fletxes i salts directes a les setmanes amb cites
function Setmana({ appointments, windows, afectades }) {
  const setmanesAmbCites = useMemo(() => [...new Set(appointments.map((c) => mondayOf(c.date)))].sort(), [appointments])
  const [dl, setDl] = useState(setmanesAmbCites[0] || mondayOf(windows[0].from))
  const dies = [0, 1, 2, 3, 4].map((i) => addDays(dl, i))
  const visita = windows.find((w) => w.from <= addDays(dl, 4) && w.to >= dl)
  const salts = setmanesAmbCites.map((m) => ({ m, label: `${appointments.find((c) => mondayOf(c.date) === m).visit_id} · ${fmtShort(m)}` }))
  return (
    <section className="card">
      <div className="fila" style={{ justifyContent: 'space-between' }}>
        <div className="fila" style={{ gap: 10 }}>
          <button className="btn rodo" aria-label="Setmana anterior" onClick={() => setDl(addDays(dl, -7))}>‹</button>
          <div>
            <p className="eyebrow">{visita ? visita.name : 'Entre visites'}</p>
            <p style={{ marginTop: 2, fontSize: 18, fontWeight: 800 }}>{fmtShort(dl)} – {fmtShort(addDays(dl, 4))}</p>
          </div>
          <button className="btn rodo" aria-label="Setmana següent" onClick={() => setDl(addDays(dl, 7))}>›</button>
        </div>
      </div>
      <div className="fila" style={{ gap: 6, marginTop: 14 }}>
        {salts.map((s) => <button key={s.m} className={`chip ${s.m === dl ? 'fosc' : ''}`} onClick={() => setDl(s.m)}>{s.label}</button>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 10, marginTop: 18 }}>
        {dies.map((dia) => {
          const delDia = appointments.filter((c) => c.date === dia).sort((a, b) => a.start.localeCompare(b.start))
          return (
            <div key={dia} style={{ display: 'flex', flexDirection: 'column', gap: 8, minHeight: 220, borderRadius: 16, padding: 10, background: '#FAFBFE' }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-suau)' }}>{fmtDay(dia)}</p>
              {delDia.map((c) => <Cita key={c.id} c={c} af={afectades[c.id]} />)}
              {!delDia.length && <p className="muted" style={{ fontSize: 12, marginTop: 6 }}>Sense cites</p>}
            </div>
          )
        })}
      </div>
    </section>
  )
}

function Cita({ c, af }) {
  const cls = af ? (af.tipus === 'incident' ? 'afectada' : 'pendent') : c.provisional ? 'provisional' : c.status === 'confirmed' ? 'confirmada' : ''
  const etiqueta = af ? (af.tipus === 'incident' ? `Afectada · ${af.ref}` : 'Canvi demanat') : c.provisional ? 'Provisional' : ESTAT_CITA[c.status]
  return (
    <div className={`cita ${cls}`}>
      <p className="hora">{c.start}–{c.end}</p>
      <p className="nom">{c.activity_name}</p>
      <p className="lloc">{c.location?.room} · edifici {c.location?.building}</p>
      <span className={`chip ${af?.tipus === 'incident' ? 'vermell' : ''}`} style={{ marginTop: 8, fontSize: 11, ...(cls === 'confirmada' ? { background: 'rgba(255,255,255,.18)', color: '#fff' } : {}) }}>{etiqueta}</span>
    </div>
  )
}

// Cites que alguna proposta pendent vol moure o anul·lar: { AP002: { tipus, ref, text, proposal } }
function useCitesAfectades() {
  const [map, setMap] = useState({})
  useEffect(() => {
    get('/proposals?status=pending').then(async (llista) => {
      const det = await Promise.all(llista.items.map((p) => get(`/proposals/${p.id}`).catch(() => p)))
      const m = {}
      det.forEach((p) => {
        const diffs = p.feasible ? (p.alternatives[0]?.diff || []) : []
        diffs.filter((x) => x.action !== 'create').forEach((x) => {
          // una incidència mana sobre una sol·licitud: la cita es marca en vermell
          if (m[x.appointment_id]?.tipus === 'incident') return
          m[x.appointment_id] = { tipus: p.reason.type, ref: p.reason.id, text: p.reason.text, proposal: p.id }
        })
      })
      setMap(m)
    }).catch(() => {})
  }, [])
  return map
}
