import { useApi, Dades, Capcalera, fmtDateTime } from '../lib.jsx'

const MOTIU = { initial_plan: 'Planificació', incident: 'Incidència', request: 'Sol·licitud', slot_change: 'Canvi de franja' }

// Safata de propostes pendents de validar (de tots els estudis)
export default function Propostes() {
  const res = useApi('/proposals?status=pending')
  return (
    <>
      <Capcalera eyebrow="Coordinació" sub="Cap agenda canvia fins que en valides una. Les que no tenen solució expliquen per què.">
        Propostes <b>per validar</b>
      </Capcalera>
      <Dades res={res}>{(d) => (
        <section className="card">
          {d.items.map((p) => {
            const rec = p.alternatives.find((a) => a.recommended) || p.alternatives[0]
            return (
              <div key={p.id} className="llista-fila">
                <span className={`punt ${p.feasible ? '' : 'vermell'}`} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="fila" style={{ gap: 6 }}>
                    <span className="chip" style={{ fontSize: 11, padding: '3px 9px' }}>{MOTIU[p.reason.type] || p.reason.type} · {p.reason.id}</span>
                    {!p.feasible && <span className="chip vermell" style={{ fontSize: 11, padding: '3px 9px' }}>Sense solució</span>}
                  </div>
                  <p style={{ marginTop: 6, fontWeight: 700, fontSize: 15 }}>{p.reason.text}</p>
                  <p className="muted" style={{ marginTop: 2, fontSize: 13 }}>
                    {p.feasible ? `${p.alternatives.length} alternatives · recomanada: ${rec?.label} (${rec?.metrics.changed} cites canviades)` : p.infeasibility?.cause}
                    {' · '}{fmtDateTime(p.created_at)}
                  </p>
                </div>
                <a className={`btn ${p.feasible ? 'fosc' : 'vermell'}`} href={`#/propostes/${p.id}`}>{p.feasible ? 'Revisar' : 'Veure causa'}</a>
              </div>
            )
          })}
          {!d.items.length && <p className="buit">No hi ha cap proposta pendent.</p>}
        </section>
      )}</Dades>
    </>
  )
}
