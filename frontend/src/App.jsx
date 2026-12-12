import { useRoute, useApi } from './lib.jsx'
import Inici from './pages/Inici.jsx'
import Estudis from './pages/Estudis.jsx'
import Estudi from './pages/Estudi.jsx'
import Participants from './pages/Participants.jsx'
import Ruta from './pages/Ruta.jsx'
import Propostes from './pages/Propostes.jsx'
import Proposta from './pages/Proposta.jsx'
import Agenda from './pages/Agenda.jsx'
import Historial from './pages/Historial.jsx'

// Rutes de la vista de coordinació (navegació per hash: #/estudis/NEURO-RUTA-02)
const RUTES = [
  [/^\/$/, () => <Inici />],
  [/^\/estudis$/, () => <Estudis />],
  [/^\/estudis\/([^/]+)$/, (m) => <Estudi id={m[1]} />],
  [/^\/estudis\/([^/]+)\/participants$/, (m) => <Participants studyId={m[1]} />],
  [/^\/participants\/([^/]+)$/, (m) => <Ruta id={m[1]} />],
  [/^\/propostes$/, () => <Propostes />],
  [/^\/propostes\/([^/]+)$/, (m) => <Proposta id={m[1]} />],
  [/^\/agenda$/, () => <Agenda />],
  [/^\/historial$/, () => <Historial />],
]

const ICONES = {
  inici: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  estudis: <><path d="M6 3h9l4 4v14H6z" /><path d="M9 12h7M9 16h7" /></>,
  agenda: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  propostes: <path d="M4 12l5 5L20 6" />,
  historial: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
}

function Lateral({ path }) {
  const pend = useApi('/proposals?status=pending')
  const n = pend.data?.items?.length || 0
  const items = [
    ['/', 'Inici', 'inici', (p) => p === '/'],
    ['/estudis', 'Estudis i protocols', 'estudis', (p) => p.startsWith('/estudis') || p.startsWith('/participants')],
    ['/agenda', 'Agenda i recursos', 'agenda', (p) => p.startsWith('/agenda')],
    ['/propostes', 'Propostes', 'propostes', (p) => p.startsWith('/propostes')],
    ['/historial', 'Historial', 'historial', (p) => p.startsWith('/historial')],
  ]
  return (
    <aside className="card side">
      <a href="#/" className="logo">
        <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect x="2" y="2" width="22" height="22" rx="7" fill="#1F2750" /><rect x="15" y="15" width="17" height="17" rx="6" fill="#8E9BE8" /></svg>
        <span>Assaig<b>Hub</b></span>
      </a>
      <nav className="nav" aria-label="Navegació principal">
        {items.map(([to, label, icon, actiu]) => (
          <a key={to} href={`#${to}`} className={actiu(path) ? 'actiu' : ''} aria-current={actiu(path) ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">{ICONES[icon]}</svg>
            {label}
            {icon === 'propostes' && n > 0 && <span className="comptador">{n}</span>}
          </a>
        ))}
      </nav>
      <div className="rol">
        <p className="eyebrow" style={{ fontSize: 10 }}>Rol</p>
        <p style={{ marginTop: 6, fontWeight: 700, fontSize: 14 }}>Coordinació</p>
        <p className="muted" style={{ marginTop: 2, fontSize: 12 }}>Accés a tots els estudis</p>
      </div>
    </aside>
  )
}

export default function App() {
  const path = useRoute()
  let page = <p className="buit">Aquesta pàgina no existeix. <a href="#/">Tornar a l'inici</a></p>
  for (const [re, render] of RUTES) {
    const m = path.match(re)
    if (m) { page = render(m); break }
  }
  return (
    <div className="app">
      <Lateral path={path} />
      <main className="content">{page}</main>
    </div>
  )
}
