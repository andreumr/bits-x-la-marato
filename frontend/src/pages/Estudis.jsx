import { useApi, Dades, Capcalera, fmtShort, ESTAT_PARTICIPANT } from '../lib.jsx'

// Llista d'estudis de la unitat. Cada estudi porta el seu protocol versionat.
export default function Estudis() {
  const studies = useApi('/studies')
  return (
    <>
      <Capcalera eyebrow="Unitat de Memòria" sub="Cada estudi té el seu protocol versionat. Els recursos de l'hospital són compartits."
        accions={<button className="btn fosc" disabled title="Ve amb l'assistent de protocol">+ Nou estudi</button>}>
        Els <b>estudis</b>
      </Capcalera>
      <Dades res={studies}>{(d) => (
        <div className="graella-2" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          {d.items.map((s) => (
            <section key={s.id} className="hero" style={{ padding: '28px 30px' }}>
              <div className="fila" style={{ justifyContent: 'space-between' }}>
                <span className={`chip ${s.status === 'active' ? 'fosc' : ''}`}>{s.status === 'active' ? 'Actiu' : 'Esborrany'}</span>
                <span className="chip blanc">Protocol v{s.protocol_version}</span>
              </div>
              <p style={{ marginTop: 16, fontSize: 30, fontWeight: 800, letterSpacing: '-.02em' }}>{s.name}</p>
              <p className="muted" style={{ marginTop: 4, fontSize: 14 }}>{s.sponsor}</p>
              <div className="graella-3" style={{ marginTop: 20, gap: 10 }}>
                <Xifra label="Participants" valor={s.participants_total} />
                <Xifra label="Alertes obertes" valor={s.open_alerts} />
                <Xifra label="Propera visita" valor={s.next_visit ? fmtShort(s.next_visit) : '—'} />
              </div>
              <p className="muted" style={{ marginTop: 12, fontSize: 12 }}>
                {Object.entries(s.participants_by_status || {}).map(([k, v]) => `${v} ${(ESTAT_PARTICIPANT[k] || k).toLowerCase()}`).join(' · ')}
              </p>
              <div className="fila" style={{ marginTop: 18 }}>
                <a className="btn fosc" href={`#/estudis/${s.id}`}>Obrir estudi</a>
                <a className="btn blanc" href={`#/estudis/${s.id}/participants`}>Participants</a>
              </div>
            </section>
          ))}
        </div>
      )}</Dades>
    </>
  )
}

function Xifra({ label, valor }) {
  return (
    <div style={{ background: 'rgba(255,255,255,.75)', borderRadius: 16, padding: '12px 14px' }}>
      <p className="muted" style={{ fontSize: 12 }}>{label}</p>
      <p style={{ marginTop: 4, fontSize: 24, fontWeight: 800 }}>{valor}</p>
    </div>
  )
}
