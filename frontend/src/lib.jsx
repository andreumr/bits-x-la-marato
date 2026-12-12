// Utilitats compartides: navegació, càrrega de dades, dates i peces petites de la interfície.
import { useEffect, useState, useCallback } from 'react'
import { get } from './api.js'

/* ---------- Navegació per hash (#/participants/P001) ---------- */
export function useRoute() {
  const read = () => (window.location.hash.replace(/^#/, '') || '/').split('?')[0]
  const [path, setPath] = useState(read)
  useEffect(() => {
    const on = () => { setPath(read()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return path
}
export const go = (path) => { window.location.hash = path }

/* ---------- Càrrega de dades ---------- */
// useApi('/alerts?status=open') -> { data, error, loading, reload }
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const load = useCallback(() => {
    if (!path) return
    setState((s) => ({ ...s, loading: true }))
    get(path)
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => setState({ data: null, error, loading: false }))
  }, [path])
  useEffect(load, [load])
  return { ...state, reload: load }
}

/* ---------- Dates en català ---------- */
const DIES = ['dg', 'dl', 'dt', 'dc', 'dj', 'dv', 'ds']
const DIES_LLARGS = ['diumenge', 'dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte']
const MESOS = ['gen', 'feb', 'març', 'abr', 'maig', 'juny', 'jul', 'ag', 'set', 'oct', 'nov', 'des']
const MESOS_LLARGS = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre']
const parse = (iso) => { const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)) }
export const toIso = (dt) => dt.toISOString().slice(0, 10)
export const addDays = (iso, n) => { const d = parse(iso); d.setUTCDate(d.getUTCDate() + n); return toIso(d) }
export const mondayOf = (iso) => { const d = parse(iso); const wd = (d.getUTCDay() + 6) % 7; return addDays(iso, -wd) }
export const fmtDay = (iso) => { const d = parse(iso); return `${DIES[d.getUTCDay()]} ${d.getUTCDate()} ${MESOS[d.getUTCMonth()]}` }
export const fmtDayLong = (iso) => { const d = parse(iso); return `${DIES_LLARGS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESOS_LLARGS[d.getUTCMonth()]}` }
export const fmtShort = (iso) => { const d = parse(iso); return `${d.getUTCDate()} ${MESOS[d.getUTCMonth()]}` }
export const fmtMonth = (iso) => MESOS[parse(iso).getUTCMonth()].toUpperCase()
export const dayNum = (iso) => parse(iso).getUTCDate()
export const fmtDateTime = (s) => (s ? `${fmtShort(s)} · ${s.slice(11, 16)}` : '')
export const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1)

/* ---------- Tipus d'alerta: color i etiqueta ---------- */
// vermell = cal resoldre-ho ara; taronja = vigilar; blau = informatiu
export const ALERTA = {
  critical: { label: 'Crítica', chip: 'vermell', punt: 'vermell', urgent: true },
  conflict: { label: 'Conflicte', chip: 'vermell', punt: 'vermell', urgent: true },
  pending_validation: { label: 'Per validar', chip: 'vermell-suau', punt: 'vermell', urgent: true },
  operational: { label: 'Operativa', chip: 'taronja', punt: 'taronja' },
  preventive: { label: 'Preventiva', chip: 'taronja', punt: 'taronja' },
  info: { label: 'Informativa', chip: '', punt: '' },
}
export const alerta = (type) => ALERTA[type] || ALERTA.info

export const PERFILS = { earliest: 'El més aviat possible', min_days: "Menys dies a l'hospital", min_changes: 'Menys canvis' }
export const ESTAT_PARTICIPANT = { screening: 'En selecció', pending_eligibility: "Pendent d'elegibilitat", eligible: 'Elegible', not_eligible: 'No elegible', active: 'Actiu', finished: 'Finalitzat', withdrawn: 'Retirat' }
export const ESTAT_CITA = { proposed: 'Proposada', confirmed: 'Confirmada', done: 'Realitzada', cancelled: 'Cancel·lada' }

/* ---------- Peces ---------- */
export function Carregant() { return <p className="buit">Carregant…</p> }
export function ErrorBox({ error, text }) {
  return <p className="error">{text || "No s'han pogut carregar les dades."}{error?.message ? ` (${error.message})` : ''}</p>
}
// Mostra càrrega o error; si tot va bé, pinta els fills amb les dades
export function Dades({ res, children, buit }) {
  if (res.loading && !res.data) return <Carregant />
  if (res.error) return <ErrorBox error={res.error} text={buit} />
  return children(res.data)
}
export function Capcalera({ eyebrow, children, sub, accions }) {
  return (
    <div className="capcalera">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="titol" style={{ marginTop: 8 }}>{children}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {accions && <div className="fila">{accions}</div>}
    </div>
  )
}
export function Tornar({ to, children }) {
  return <a href={`#${to}`} className="chip blanc" style={{ alignSelf: 'flex-start', minHeight: 34, padding: '0 14px' }}>← {children}</a>
}
export function Exemple({ children = "Dades d'exemple" }) {
  return <span className="chip exemple">{children}</span>
}
