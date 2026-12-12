import { useApi, Dades, Capcalera, fmtDateTime, fmtShort } from '../lib.jsx'

const VALIDACIO = { approved: ['Validat', 'verd'], pending: ['Pendent', 'vermell-suau'], rejected: ['Rebutjat', 'gris'] }
const ROL = { coord: 'Coordinació', participant: 'Participant', section: 'Secció', engine: 'Motor' }

// Mostra un valor abans/després de forma llegible
const resum = (v) => {
  if (!v) return '—'
  if (v.date) return `${fmtShort(v.date)}${v.start ? ` · ${v.start}` : ''}`
  if (v.status) return v.status === 'approved' ? 'Validada' : v.status
  return Object.values(v).join(' · ')
}

// Traçabilitat: qui ha canviat què, quan, per què i si s'ha validat
export default function Historial() {
  const res = useApi('/changelog')
  return (
    <>
      <Capcalera eyebrow="Traçabilitat" sub="Qui ha canviat què, quan, per què i si s'ha validat.">
        L'<b>historial</b> de canvis
      </Capcalera>
      <Dades res={res}>{(d) => (
        <section className="card desplaca" style={{ padding: '12px 14px 8px' }}>
          <table className="taula">
            <thead><tr><th>Quan</th><th>Qui</th><th>Què</th><th>Abans</th><th>Després</th><th>Motiu</th><th>Estat</th></tr></thead>
            <tbody>
              {d.items.map((h) => {
                const [label, cls] = VALIDACIO[h.validation] || [h.validation, '']
                return (
                  <tr key={h.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{fmtDateTime(h.at)}</td>
                    <td><b>{h.actor}</b><br /><span className="muted" style={{ fontSize: 12 }}>{ROL[h.role] || h.role}</span></td>
                    <td>{h.entity.type} {h.entity.id}</td>
                    <td className="muted" style={{ textDecoration: h.before ? 'line-through' : 'none' }}>{resum(h.before)}</td>
                    <td style={{ fontWeight: 700 }}>{resum(h.after)}</td>
                    <td className="muted">{h.reason}</td>
                    <td><span className={`chip ${cls}`}>{label}</span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!d.items.length && <p className="buit">Encara no hi ha canvis.</p>}
        </section>
      )}</Dades>
    </>
  )
}
