// AssaigHub · funcions comunes a totes les pàgines.

/* ---------- D'on surten les dades ----------
   · Amb doble clic (file://): de dades.js, les dades d'exemple. Serveix per revisar el disseny sense instal·lar res.
   · Obert des de http://localhost:8000 (make api o make demo): de l'API, amb el motor de veritat.
   En tots dos casos les pàgines llegeixen el mateix objecte D amb els mateixos noms (D.alerts, D.studies...). */
const EN_LINIA = location.protocol.startsWith('http')
const API = location.port === '5173' ? '/api' : ''          // 5173 = servidor de Vite, que passa /api al backend
const D = EN_LINIA ? {} : window.DADES

// Crida a l'API. Si respon amb error, llança el missatge que ve del backend.
async function api(metode, ruta, cos) {
  const r = await fetch(API + ruta, {
    method: metode,
    headers: { 'X-Role': 'coord', ...(cos ? { 'Content-Type': 'application/json' } : {}) },
    body: cos ? JSON.stringify(cos) : undefined,
  })
  const json = await r.json().catch(() => null)
  if (!r.ok) throw new Error(json?.error?.message || `Error ${r.status} a ${ruta}`)
  return json
}

// Omple D: { nom: ruta }. Amb doble clic les dades ja hi són (dades.js) i no fa res.
async function carrega(claus) {
  if (!EN_LINIA) return
  const parells = Object.entries(claus)
  const valors = await Promise.all(parells.map(([, ruta]) => api('GET', ruta)))
  parells.forEach(([nom], i) => { D[nom] = valors[i] })
}

// Dades que fan servir totes les pàgines (barra lateral, noms d'estudis i activitats)
async function carregaComuna() {
  await carrega({ meta: '/meta', studies: '/studies', proposals_pending: '/proposals?status=pending' })
  // L'estudi de l'adreça (?id=...) o, si no n'hi ha, el que ja té participants (un estudi acabat de crear encara no en té)
  const llista = D.studies.items
  const estudi = (llista.find((s) => s.id === param('id')) || llista.find((s) => s.participants_total > 0) || llista[0])?.id
  if (estudi) await carrega({ participants: `/studies/${estudi}/participants`, protocol: `/studies/${estudi}/protocol` })
}

// Propostes pendents amb tot el detall (D['proposal_PR-012']...), per saber quines cites queden afectades
async function carregaPropostes() {
  await carrega(Object.fromEntries(D.proposals_pending.items.map((p) => ['proposal_' + p.id, '/proposals/' + p.id])))
}

// Arrenca una pàgina: mostra «Carregant…», carrega i pinta. Si falla, ho diu a la pantalla.
function inicia(fn) {
  pinta('<p class="muted">Carregant…</p>')
  fn().catch((e) => pinta(`<p class="error">No s'han pogut carregar les dades: ${esc(e.message)}</p>`))
}

// Avís mentre el motor treballa (sense precalculats pot trigar fins a un minut)
function pensant(text) {
  pinta(`<section class="hero"><p class="eyebrow">Motor de planificació</p><h1 class="titol" style="margin-top:10px">${text}</h1>
    <p class="muted" style="margin-top:10px">Pot trigar fins a un minut. No tanquis la pàgina.</p></section>`)
}

/* ---------- Barra lateral (igual a totes les pàgines) ---------- */
function lateral(actiu) {
  const pendents = D.proposals_pending?.items.length || 0
  const items = [
    ['inici', 'index.html', 'Inici', '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],
    ['estudis', 'estudis.html', 'Estudis i protocols', '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7"/>'],
    ['agenda', 'agenda.html', 'Agenda i recursos', '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'],
    ['propostes', 'propostes.html', 'Propostes', '<path d="M4 12l5 5L20 6"/>'],
    ['historial', 'historial.html', 'Historial', '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'],
  ]
  document.getElementById('lateral').innerHTML = `
    <a href="index.html" class="logo">
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect x="2" y="2" width="22" height="22" rx="7" fill="#1F2750"/><rect x="15" y="15" width="17" height="17" rx="6" fill="#8E9BE8"/></svg>
      <span>Assaig<b>Hub</b></span>
    </a>
    <nav class="nav" aria-label="Navegació principal">
      ${items.map(([id, href, label, icona]) => `
        <a href="${href}" class="${id === actiu ? 'actiu' : ''}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${icona}</svg>
          ${label}${id === 'propostes' && pendents ? `<span class="comptador">${pendents}</span>` : ''}
        </a>`).join('')}
    </nav>
    <div class="rol">
      <p class="eyebrow" style="font-size:10px">Rol</p>
      <p style="margin-top:6px;font-weight:700;font-size:14px">Coordinació</p>
      <p class="muted" style="margin-top:2px;font-size:12px">Accés a tots els estudis</p>
    </div>`
}

// Escriu l'HTML dins del <main>
function pinta(html) { document.getElementById('contingut').innerHTML = html }

// Llegeix un paràmetre de l'adreça: ruta.html?id=P001 → param('id') = 'P001'
function param(nom) { return new URLSearchParams(window.location.search).get(nom) }

// Evita que un text trenqui l'HTML
function esc(t) { return String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])) }

/* ---------- Dates en català (sense data → «—») ---------- */
const DIES = ['dg', 'dl', 'dt', 'dc', 'dj', 'dv', 'ds']
const DIES_LLARGS = ['diumenge', 'dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte']
const MESOS = ['gen', 'feb', 'març', 'abr', 'maig', 'juny', 'jul', 'ag', 'set', 'oct', 'nov', 'des']
const MESOS_LLARGS = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre']
function _d(iso) { const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)) }
function sumaDies(iso, n) { const d = _d(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
function dilluns(iso) { return sumaDies(iso, -((_d(iso).getUTCDay() + 6) % 7)) }
function dia(iso) { if (!iso) return '—'; const d = _d(iso); return `${DIES[d.getUTCDay()]} ${d.getUTCDate()} ${MESOS[d.getUTCMonth()]}` }
function diaLlarg(iso) { if (!iso) return '—'; const d = _d(iso); return `${DIES_LLARGS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESOS_LLARGS[d.getUTCMonth()]}` }
function curt(iso) { if (!iso) return '—'; const d = _d(iso); return `${d.getUTCDate()} ${MESOS[d.getUTCMonth()]}` }
function mes(iso) { if (!iso) return '—'; return MESOS[_d(iso).getUTCMonth()].toUpperCase() }
function numDia(iso) { if (!iso) return '—'; return _d(iso).getUTCDate() }
function diaHora(s) { return s ? `${curt(s)} · ${s.slice(11, 16)}` : '' }
function majuscula(s) { return s.charAt(0).toUpperCase() + s.slice(1) }

/* ---------- Tipus d'alerta: vermell = resoldre ara, taronja = vigilar ---------- */
const ALERTA = {
  critical: { label: 'Crítica', chip: 'vermell', punt: 'vermell', urgent: true },
  conflict: { label: 'Conflicte', chip: 'vermell', punt: 'vermell', urgent: true },
  pending_validation: { label: 'Per validar', chip: 'vermell-suau', punt: 'vermell', urgent: true },
  operational: { label: 'Operativa', chip: 'taronja', punt: 'taronja' },
  preventive: { label: 'Preventiva', chip: 'taronja', punt: 'taronja' },
  info: { label: 'Informativa', chip: '', punt: '' },
}
function alerta(tipus) { return ALERTA[tipus] || ALERTA.info }

const ESTAT_PARTICIPANT = { screening: 'En selecció', pending_eligibility: "Pendent d'elegibilitat", eligible: 'Elegible', not_eligible: 'No elegible', active: 'Actiu', finished: 'Finalitzat', withdrawn: 'Retirat' }
const ESTAT_CITA = { proposed: 'Proposada', confirmed: 'Confirmada', done: 'Realitzada', cancelled: 'Cancel·lada' }

/* ---------- Ajudes sobre les dades ---------- */
// Proposta completa per id (només hi ha les d'exemple PR-012, PR-013 i PR-014)
function proposta(id) { return D['proposal_' + id] || null }
// Participants d'un estudi
function participantsDe(estudi) { return D.participants?.study_id === estudi ? D.participants.items : [] }
// A quin estudi pertany cada participant
function estudiDe(pid) { return D.participants?.items.some((p) => p.id === pid) ? D.participants.study_id : null }
function nomEstudi(id) { return D.studies.items.find((s) => s.id === id)?.name || id }
// Nom d'una activitat (A05 → RM cerebral)
function nomActivitat(id) { return D.protocol?.activities.find((a) => a.id === id)?.name || id }

// Cites que alguna proposta pendent vol moure o anul·lar. Una incidència mana sobre una sol·licitud.
function citesAfectades() {
  const m = {}
  D.proposals_pending.items.forEach((resum) => {
    const p = proposta(resum.id) || resum
    if (!p.feasible || !p.alternatives[0]?.diff) return
    p.alternatives[0].diff.filter((x) => x.action !== 'create').forEach((x) => {
      if (m[x.appointment_id]?.tipus === 'incident') return
      m[x.appointment_id] = { tipus: p.reason.type, ref: p.reason.id, text: p.reason.text, proposta: p.id }
    })
  })
  return m
}

// Capçalera estàndard d'una pàgina
function capcalera(eyebrow, titol, sub, accions = '') {
  return `<div class="capcalera"><div>
      ${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ''}
      <h1 class="titol" style="margin-top:8px">${titol}</h1>
      ${sub ? `<p class="muted">${sub}</p>` : ''}
    </div>${accions ? `<div class="fila">${accions}</div>` : ''}</div>`
}
function tornar(href, text) { return `<a href="${href}" class="chip blanc" style="align-self:flex-start;min-height:34px;padding:0 14px">← ${text}</a>` }
