// AssaigHub · funcions comunes a totes les pàgines.

/* ---------- D'on surten les dades ----------
   · Amb doble clic (file://): de dades.js, les dades d'exemple. Serveix per revisar el disseny sense instal·lar res.
   · Obert des de http://localhost:8000 (make api o make demo): de l'API, amb el motor de veritat.
   En tots dos casos les pàgines llegeixen el mateix objecte D amb els mateixos noms (D.alerts, D.studies...). */
const EN_LINIA = location.protocol.startsWith('http')
const API = location.port === '5173' ? '/api' : ''          // 5173 = servidor de Vite, que passa /api al backend
const D = EN_LINIA ? {} : window.DADES

// Crida a l'API. Si respon amb error, llança el missatge que ve del backend.
async function api(metode, ruta, cos, rol) {
  const r = await fetch(API + ruta, {
    method: metode,
    headers: { 'X-Role': rol || 'coord', ...(cos ? { 'Content-Type': 'application/json' } : {}) },
    body: cos ? JSON.stringify(cos) : undefined,
  })
  const json = await r.json().catch(() => null)
  if (!r.ok) { const err = new Error(json?.error?.message || `Error ${r.status} a ${ruta}`); err.details = json?.error?.details; throw err }
  return json
}

/* ---------- Rols (sense login: el rol es tria a la targeta de la barra lateral) ----------
   coord, section:<id>, participant:<id> existeixen al backend (capçalera X-Role). «professional» només és una vista:
   llegeix i marca cites com a fetes amb permisos de coordinació. */
const CLAU_ROL = 'assaighub_rol'
const CASA_ROL = { coord: 'index.html', section: 'seccio.html', participant: 'participant.html', professional: 'professional.html' }
function rolActual() { try { return localStorage.getItem(CLAU_ROL) || 'coord' } catch (e) { return 'coord' } }
function rolTipus() { return rolActual().split(':')[0] }
function rolHeader() { return rolTipus() === 'professional' ? 'coord' : rolActual() }
function desaRol(id) { try { localStorage.setItem(CLAU_ROL, id) } catch (e) { /* res */ } }
function canviaRol(id) { desaRol(id); location.href = CASA_ROL[id.split(':')[0]] }
// Crida a l'API amb el rol triat (les pàgines de coordinació fan servir api() directament, sempre com a coord)
function apiRol(metode, ruta, cos) { return api(metode, ruta, cos, rolHeader()) }
// Les pàgines d'un rol fixen el rol si l'usuari hi arriba des d'un altre
function fixaRol(tipus, defecte) { if (rolTipus() !== tipus) desaRol(defecte) }
// Les pàgines de coordinació no són per als altres rols
if (document.getElementById('lateral') && !document.body.dataset.rol && rolTipus() !== 'coord') location.replace(CASA_ROL[rolTipus()])

function targetaRol() {
  const [t, id] = rolActual().split(':')
  const noms = { coord: ['Coordinació', 'Accés a tots els estudis'], section: ['Responsable de secció', 'Secció · ' + majuscula(id || '')],
    participant: ['Participant', id], professional: ['Professional', 'Agenda del dia'] }[t] || ['Coordinació', '']
  return `<button type="button" class="rol" onclick="menuRols()" style="border:0;width:100%;text-align:left;cursor:pointer;font:inherit;color:inherit" aria-label="Canviar de rol">
      <p class="eyebrow" style="font-size:10px">Rol · canviar ⇄</p>
      <p style="margin-top:6px;font-weight:700;font-size:14px">${esc(noms[0])}</p>
      <p class="muted" style="margin-top:2px;font-size:12px">${esc(noms[1])}</p></button>`
}
function menuRols() {
  const rols = D.meta?.roles || [{ id: 'coord', label: 'Coordinació' }]
  const seccions = rols.filter((r) => r.id.startsWith('section:'))
  const parts = rols.filter((r) => r.id.startsWith('participant:'))
  const actiu = rolActual()
  const b = (id, label, sub) => `<button type="button" class="btn ${id === actiu ? 'fosc' : 'blanc'}" style="justify-content:flex-start;min-height:48px;width:100%;text-align:left" onclick="canviaRol('${id}')"><span>${esc(label)}${sub ? `<span class="muted" style="display:block;font-size:11px;font-weight:500;${id === actiu ? 'color:#BCC5F4' : ''}">${esc(sub)}</span>` : ''}</span></button>`
  const grup = (t, html) => html ? `<p class="eyebrow" style="margin:18px 0 8px">${t}</p><div style="display:flex;flex-direction:column;gap:6px">${html}</div>` : ''
  const el = document.createElement('div')
  el.id = 'menu-rols'
  el.style.cssText = 'position:fixed;inset:0;background:rgba(20,20,40,.45);display:flex;align-items:center;justify-content:center;z-index:100;padding:16px'
  el.onclick = (e) => { if (e.target === el) el.remove() }
  el.innerHTML = `<div class="card" role="dialog" aria-modal="true" style="width:100%;max-width:420px;max-height:88vh;overflow:auto">
      <div class="fila" style="justify-content:space-between;align-items:center"><p style="font-size:20px;font-weight:700">Tria el rol</p><button type="button" class="btn blanc rodo" onclick="document.getElementById('menu-rols').remove()" aria-label="Tanca">✕</button></div>
      <p class="muted" style="margin-top:4px;font-size:13px">Demo sense login: cada rol veu la seva part de la mateixa plataforma.</p>
      ${grup('Coordinació · ordinador', b('coord', 'Coordinació', 'Accés a tots els estudis'))}
      ${grup('Responsable de secció · ordinador', seccions.map((r) => b(r.id, r.label.replace('Secció · ', ''), 'Disponibilitat dels seus recursos')).join(''))}
      ${grup('Professional · ordinador o tauleta', b('professional', 'Professional', 'Agenda del dia'))}
      ${grup('Participant · mòbil', parts.map((r) => b(r.id, r.label.replace('Participant · ', ''), 'La seva ruta i les seves cites')).join(''))}
    </div>`
  document.body.appendChild(el)
}
// Barra lateral reduïda per a les pàgines dels altres rols
function lateralRol(etiqueta, icona, items, actiu) {
  const nav = items
    ? items.map(([id, label, ic, n]) => `<a href="#${id}" class="${id === actiu ? 'actiu' : ''}" onclick="vista('${id}');return false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${ic}</svg>${label}${n ? `<span class="comptador">${n}</span>` : ''}</a>`).join('')
    : `<a href="${CASA_ROL[rolTipus()]}" class="actiu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${icona}</svg>${etiqueta}</a>`
  document.getElementById('lateral').innerHTML = `
    <a href="${CASA_ROL[rolTipus()]}" class="logo"><svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect x="2" y="2" width="22" height="22" rx="7" fill="#1F2750"/><rect x="15" y="15" width="17" height="17" rx="6" fill="#8E9BE8"/></svg><span>Assaig<b>Hub</b></span></a>
    <nav class="nav">${nav}</nav>
    ${targetaRol()}`
}

// Omple D: { nom: ruta }. Amb doble clic les dades ja hi són (dades.js) i no fa res.
async function carrega(claus) {
  if (!EN_LINIA) { fusionaDemo(); return }
  const parells = Object.entries(claus)
  const valors = await Promise.all(parells.map(([, ruta]) => api('GET', ruta)))
  parells.forEach(([nom], i) => { D[nom] = valors[i] })
  fusionaDemo()
}

/* ---------- Esdeveniments de la demo (E07–E12): es guarden al navegador i s'afegeixen als avisos ---------- */
const CLAU_DEMO = 'assaighub_demo'
function demoLlegeix() { try { return JSON.parse(localStorage.getItem(CLAU_DEMO)) || {} } catch (e) { return {} } }
function demoDesa(o) { try { localStorage.setItem(CLAU_DEMO, JSON.stringify(o)) } catch (e) { /* res */ } }
function demoCanvia(fn) { const o = demoLlegeix(); fn(o); demoDesa(o) }
function demoAfegeixAlerta(a) { demoCanvia((o) => { o.alertes = [...(o.alertes || []).filter((x) => x.id !== a.id), a] }) }
function fusionaDemo() {
  if (EN_LINIA) return          // connectat: tot surt de la base de dades, res es barreja des del navegador
  const o = demoLlegeix()
  if (D.alerts?.items) (o.alertes || []).forEach((a) => { if (!D.alerts.items.some((x) => x.id === a.id)) D.alerts.items.push(a) })
  if (D.requests?.items) (o.sol || []).forEach((a) => { if (!D.requests.items.some((x) => x.id === a.id)) D.requests.items.push(a) })
}
// Cites d'un estudi fictici que comparteix recursos (E11)
function citesFicticies() {
  if (EN_LINIA || !demoLlegeix().estudiFictici) return []   // connectat, l'estudi fictici és real (E11)
  const c = (n, d, i, f, rs, act) => ({ id: 'F-' + n, participant_id: 'F00' + n, estudi: 'ESTUDI-FICTICI', visit_id: 'S', activity_id: 'X', activity_name: act, date: d, start: i, end: f, resource_ids: rs, status: 'confirmed', location: { room: '', building: '' } })
  return [c(1, '2027-02-10', '08:00', '10:00', ['PET01', 'PET_SALA'], 'PET'), c(2, '2027-02-12', '08:00', '10:00', ['PET01', 'PET_SALA'], 'PET'), c(3, '2027-02-09', '09:00', '09:50', ['RM01', 'RM_SALA'], 'RM'), c(4, '2027-02-03', '10:00', '12:00', ['PET01', 'PET_SALA'], 'PET')]
}

// Dades que fan servir totes les pàgines (barra lateral, noms d'estudis i activitats)
async function carregaComuna() {
  await carrega({ meta: '/meta', studies: '/studies', proposals_pending: '/proposals?status=pending', alerts: '/alerts?status=open', requests: '/requests?status=pending' })
  // L'estudi de l'adreça (?id=...) o, si no n'hi ha, el que ja té participants (un estudi acabat de crear encara no en té)
  const llista = D.studies.items
  const estudi = (llista.find((s) => s.id === param('id')) || llista.find((s) => s.participants_total > 0) || llista[0])?.id
  if (estudi) {
    await carrega({ participants: `/studies/${estudi}/participants` })
    // Un estudi que encara és un esborrany no té cap protocol publicat: llavors fem servir l'esborrany
    try { await carrega({ protocol: `/studies/${estudi}/protocol` }) }
    catch (e) { try { await carrega({ protocol: `/studies/${estudi}/protocol?version=draft` }) } catch (e2) { D.protocol = null } }
  }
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

/* ---------- Planificar amb progrés (polling) ----------
   const proposta = await planificaAmbProgres(`/studies/${id}/plan`, { participant_ids: ids }, 'Planificant…')
   Llança la planificació en segon pla (?async=true) i, mentre el motor treballa, pinta a #contingut en quina
   etapa és, si ja té una agenda viable i com és la millor d'ara. El botó «Prou» el fa acabar amb la millor
   que tingui. Torna la Proposal (la mateixa que la crida síncrona) o llança un Error si falla. */
let feinaPla = null
async function planificaAmbProgres(ruta, cos, titol) {
  let j = await api('POST', ruta + (ruta.includes('?') ? '&' : '?') + 'async=true', cos)
  feinaPla = j.id
  while (!['done', 'failed', 'cancelled'].includes(j.status)) {
    pintaProgres(j, titol)
    await new Promise((r) => setTimeout(r, 700))
    j = await api('GET', '/jobs/' + j.id)
  }
  feinaPla = null
  if (j.status === 'failed') throw new Error(j.error?.message || 'El motor ha fallat.')
  if (j.status === 'cancelled') throw new Error("S'ha aturat abans de començar.")
  return j.proposal
}
async function aturaPla() {
  if (!feinaPla) return
  try { pintaProgres(await api('POST', `/jobs/${feinaPla}/stop`)) } catch (e) { /* ja havia acabat */ }
}
function pintaProgres(j, titol) {
  pintaProgres.titol = titol || pintaProgres.titol || 'Planificant…'
  const e = j.stage || {}, pct = j.status === 'queued' ? 0 : Math.round(100 * Math.max(0, (e.step || 0) - 1) / Math.max(1, e.of || 1))
  pinta(`<section class="hero"><p class="eyebrow">Motor de planificació</p><h1 class="titol" style="margin-top:10px">${pintaProgres.titol}</h1>
    <p style="margin-top:14px;font-size:15px;font-weight:700">${j.status === 'queued' ? "En cua: s'està acabant una altra planificació" : esc(e.label || 'Preparant')}</p>
    <div style="margin-top:10px;height:10px;border-radius:6px;background:var(--linia);overflow:hidden"><div style="height:100%;width:${pct}%;background:var(--indigo);transition:width .4s"></div></div>
    <p class="muted" style="margin-top:6px;font-size:12px">Pas ${e.step || 0} de ${e.of || '…'} · ${Math.round(j.elapsed_s || 0)} s</p>
    <p style="margin-top:14px;font-size:14px">${j.feasible_found ? `✓ Primera agenda viable als ${j.first_solution_s} s. ${j.stopping ? 'Acabant amb la millor de cada pas.' : "Ara l'està millorant."}` : 'Buscant una primera agenda viable…'}</p>
    <div class="fila" style="margin-top:18px;gap:12px">
      <button class="btn fosc" onclick="aturaPla()" ${j.stopping || !j.feasible_found ? 'disabled' : ''}>${j.stopping ? 'Acabant amb la millor agenda…' : 'Prou, fes servir la millor fins ara'}</button>
      <span class="muted" style="font-size:12px">${j.feasible_found ? "Parar dona una proposta vàlida, però potser no la millor." : 'Es podrà parar quan hi hagi una agenda viable.'}</span></div>
  </section>`)
}

/* ---------- Seguiments que el motor no ha pogut programar ----------
   alt.unscheduled = [{ participant_id, visit_id, from, to, title, cause, suggestions }]: no tenen cita (no s'inventa
   res); la resta de la proposta és vàlida i es pot validar. Es pinta igual a Planificar i a la proposta. */
function htmlSenseProgramar(llista) {
  if (!llista?.length) return ''
  return `<section class="card" style="border:2px solid var(--taronja)">
    <p class="eyebrow">${llista.length === 1 ? '1 visita de seguiment sense programar' : llista.length + ' visites de seguiment sense programar'}</p>
    <p class="muted" style="margin-top:6px;font-size:13px;line-height:1.5">El motor no hi ha trobat lloc i les ha deixat sense cita (no n'inventa cap). La resta de la proposta és vàlida i es pot validar; aquestes visites caldrà programar-les més endavant.</p>
    ${llista.map((u) => `<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--linia)">
      <p style="font-weight:800;font-size:14px">${esc(u.title)}</p>
      <p style="margin-top:4px;font-size:14px;line-height:1.5">${esc(u.cause)}</p>
      ${u.suggestions?.length ? `<p class="muted" style="margin-top:6px;font-size:13px">Què es pot fer: ${u.suggestions.map(esc).join(' · ')}</p>` : ''}
    </div>`).join('')}
  </section>`
}

/* ---------- Barra lateral (igual a totes les pàgines) ---------- */
function lateral(actiu) {
  const pendents = D.alerts ? D.alerts.items.filter((a) => alerta(a.type).urgent).length + (D.requests?.items || []).filter((r) => r.type !== 'question' && !r.proposal_id).length : (D.proposals_pending?.items.length || 0)
  const items = [
    ['inici', 'index.html', 'Inici', '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],
    ['estudis', 'estudis.html', 'Estudis i protocols', '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7"/>'],
    ['agenda', 'agenda.html', 'Recursos', '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'],
    ['avisos', 'avisos.html', 'Avisos', '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z"/><path d="M10 21h4"/>'],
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
          ${label}${id === 'avisos' && pendents ? `<span class="comptador">${pendents}</span>` : ''}
        </a>`).join('')}
    </nav>
    <a href="demo.html" class="demo ${actiu === 'demo' ? 'actiu' : ''}" style="display:block;margin:0 0 10px;padding:12px 14px;border-radius:16px;border:1px dashed var(--anil);color:var(--text);text-decoration:none;${actiu === 'demo' ? 'background:var(--bruma)' : ''}">
      <p class="eyebrow" style="font-size:10px">Demo</p>
      <p style="margin-top:4px;font-weight:700;font-size:13px">Simular incidències</p>
      <p class="muted" style="margin-top:2px;font-size:11px">Només per a la presentació</p></a>
    ${targetaRol()}`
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


/* ---------- Pestanyes d'un estudi: Resum · Participants · Planificar · Avisos · Historial ----------
   Totes les pàgines d'un estudi les comparteixen. «Avisos» i «Historial» només mostren el que és d'aquest estudi. */
function pestanyesEstudi(id, actiu) {
  const nom = D.studies.items.find((s) => s.id === id)?.name || id
  const t = [['resum', 'Resum', `estudi.html?id=${id}`], ['participants', 'Participants', `participants.html?id=${id}`], ['planificar', 'Planificar', `planificar.html?id=${id}`], ['avisos', 'Avisos', `avisos.html?id=${id}`], ['historial', 'Historial', `historial.html?id=${id}`]]
  return `<div class="fila" style="justify-content:space-between">
    <div class="fila" style="gap:10px">${tornar('estudis.html', 'Estudis')}<b style="font-size:16px">${esc(nom)}</b></div>
    <nav class="fila" aria-label="Pàgines de l'estudi" style="gap:4px;background:#fff;border-radius:999px;padding:4px;box-shadow:var(--ombra)">
      ${t.map(([k, l, h]) => `<a href="${h}" class="chip ${actiu === k ? 'fosc' : ''}" style="min-height:36px;padding:0 16px;${actiu === k ? '' : 'background:transparent'}">${l}</a>`).join('')}
    </nav></div>`
}
// Proposta, enllaç des d'un estudi: sap a quin estudi tornar
const enllacProposta = (propostaId, estudi) => `proposta.html?id=${propostaId}${estudi ? '&estudi=' + encodeURIComponent(estudi) : ''}`

/* ---------- Setmanes i hores lliures dels recursos (Planificar i Recursos) ---------- */
const BUFFER_RECURS = 10   // minuts de preparació d'un recurs després de cada activitat
const minutsDe = (t) => +t.slice(0, 2) * 60 + +t.slice(3, 5)
const hhmmDe = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
// 90 → «1 h 30 min»; 120 → «2 h»; 40 → «40 min»
function fmtHores(m) { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h && r ? `${h} h ${r} min` : h ? `${h} h` : `${r} min` }
// Dilluns de la setmana d'avui (si és cap de setmana, el de la setmana que ve)
function dillunsAvui() { const t = D.meta.today; return ((_d(t).getUTCDay() + 6) % 7) >= 5 ? sumaDies(dilluns(t), 7) : dilluns(t) }
// Control de setmana amb mida fixa: les fletxes no es mouen quan canvia el text. Les tres funcions són noms de funció globals.
function controlSetmana(dl, prev, next, avui) {
  return `<div class="fila" style="gap:8px;flex-wrap:nowrap">
    <button class="btn rodo" aria-label="Setmana anterior" onclick="${prev}">‹</button>
    <div style="width:210px;text-align:center"><p class="eyebrow">Setmana</p><p style="margin-top:2px;font-size:20px;font-weight:800;white-space:nowrap">${curt(dl)} – ${curt(sumaDies(dl, 4))}</p></div>
    <button class="btn rodo" aria-label="Setmana següent" onclick="${next}">›</button>
    <button class="btn" style="min-height:40px;margin-left:6px" onclick="${avui}">Avui</button></div>`
}
// Franges (en minuts) en què un recurs no es pot fer servir un dia: cites (+ preparació) i franges ocupades del calendari
function ocupacionsRecurs(rid, dat, cites, calendari) {
  const v = cites.filter((c) => c.date === dat && c.resource_ids.includes(rid)).map((c) => [minutsDe(c.start), minutsDe(c.end) + BUFFER_RECURS])
  ;(calendari?.resources.find((r) => r.id === rid)?.slots || []).filter((s) => s.date === dat && s.status === 'BUSY').forEach((s) => v.push([minutsDe(s.start), minutsDe(s.end)]))
  return v
}
// Minuts lliures d'un recurs un dia: horari habitual menys el que està ocupat
function lliureMin(res, dat, ocupacions) {
  const wd = ((_d(dat).getUTCDay() + 6) % 7) + 1
  if (!res.usual_weekdays.includes(wd)) return 0
  const a = minutsDe(res.usual_start), b = minutsDe(res.usual_end)
  const iv = ocupacions.map(([x, y]) => [Math.max(a, x), Math.min(b, y)]).filter(([x, y]) => y > x).sort((p, q) => p[0] - q[0])
  let ocupat = 0, fi = a
  iv.forEach(([x, y]) => { const ini = Math.max(x, fi); if (y > ini) { ocupat += y - ini; fi = y } })
  return b - a - ocupat
}
function lliureSetmana(res, dl, cites, calendari) {
  let lliure = 0, total = 0
  for (let i = 0; i < 5; i++) {
    const dat = sumaDies(dl, i), wd = i + 1
    if (!res.usual_weekdays.includes(wd)) continue
    total += minutsDe(res.usual_end) - minutsDe(res.usual_start)
    lliure += lliureMin(res, dat, ocupacionsRecurs(res.id, dat, cites, calendari))
  }
  return { lliure, total }
}


/* ---------- Avisos: alertes i sol·licituds (globals i d'un estudi) ---------- */
const FILTRE_AVISOS = { ordre: 'urgencia' }
const iso10 = (x) => (x || '').slice(0, 10)

// Data a la qual afecta un avís: la de les cites que la proposta vol moure, la de la incidència o la de la cita sol·licitada
function dataAfectada(propostaId, citaId) {
  const p = propostaId && proposta(propostaId)
  if (p) {
    const dates = (p.alternatives?.[0]?.diff || []).map((x) => x.before?.date || x.after?.date).filter(Boolean).sort()
    if (dates.length) return dates[0]
    const inc = [D.incident_E01_created, D.incident_E06_created].map((x) => x?.incident).find((i) => i && i.id === p.reason?.id)
    if (inc) return inc.date_from
    const m = (p.reason?.text || '').match(/\d{4}-\d{2}-\d{2}/)
    if (m) return m[0]
  }
  if (citaId) {
    const c = [...(D.appointments_week?.items || []), ...(D.participant_P001?.appointments || [])].find((x) => x.id === citaId)
    if (c) return c.date
  }
  return null
}

// Avisos que afecten un mes sencer («…de març», «…al febrer»): torna 'AAAA-MM' o null
function mesDeText(text) {
  const t = (text || '').toLowerCase()
  const k = MESOS_LLARGS.findIndex((m) => new RegExp('(^|[^a-zà-ú])(de |d\'|al |a |del )?' + m + '([^a-zà-ú]|$)').test(t))
  if (k < 0) return null
  const avui = D.meta?.today || new Date().toISOString().slice(0, 10)
  const any = +avui.slice(0, 4) + (k < +avui.slice(5, 7) - 1 ? 1 : 0)
  return `${any}-${String(k + 1).padStart(2, '0')}`
}

// Alertes i sol·licituds en una sola llista. estudi = id → només els participants d'aquell estudi
function llistaAvisos(estudi) {
  const ids = new Set(participantsDe(estudi || D.participants?.study_id).map((p) => p.id))
  const dEstudi = (pids) => !estudi || pids.some((p) => ids.has(p))
  const href = (pid) => `proposta.html?id=${pid}${estudi ? '&estudi=' + encodeURIComponent(estudi) : ''}`
  const alertes = D.alerts.items.filter((a) => dEstudi(a.participant_ids)).map((a) => { const t = alerta(a.type); return {
    k: 'alerta', id: a.id, info: a.kind === 'slot_change', estudi: estudiDe(a.participant_ids.find((p) => ids.has(p)) || ''), tipus: t, urgent: !!t.urgent, titol: a.title, text: a.cause, prioritat: a.priority,
    creat: a.created_at, afectada: dataAfectada(a.proposal_id) || a.afectada || ((m) => m && m + '-01')(mesDeText(a.title + ' ' + a.cause)), mesSencer: !!a.mes_sencer || (!dataAfectada(a.proposal_id) && !a.afectada && !!mesDeText(a.title + ' ' + a.cause)), autoritzada: !!a.authorized, diesExtra: a.opened_days || [], preventiva: a.type === 'preventive', id: a.id, recursos: a.resource_ids || [], estudiId: estudi || D.participants?.study_id,
    href: a.kind === 'slot_change' && a.resource_ids?.[0] ? `agenda.html?recurs=${encodeURIComponent(a.resource_ids[0])}${a.afectada ? '&dia=' + a.afectada : ''}` : a.href || (a.kind === 'slot_request' || a.kind === 'incident_request' ? 'proposta.html?calc=alert:' + a.id : a.proposal_id ? href(a.proposal_id) : /actualitzar/i.test(a.title) ? 'agenda.html#seccions' : 'agenda.html'), accio: a.accio || (a.proposal_id ? 'Resoldre' : 'Veure'),
  } })
  // Una sol·licitud que ja té proposta surt com a alerta (Per validar): aquí només les que encara no s'han obert
  const sol = D.requests.items.filter((r) => dEstudi([r.participant_id]) && (r.type === 'question' || !r.proposal_id)).map((r) => r.type === 'question' ? ({
    k: 'sol', estudi: estudiDe(r.participant_id), tipus: { label: r.participant_id, chip: '' }, urgent: false, prioritat: 50,
    titol: 'Missatge del participant', text: `«${r.message}»`, creat: r.created_at, afectada: null,
    href: 'ruta.html?id=' + r.participant_id + '#xat', accio: 'Respondre',
  }) : ({
    k: 'sol', estudi: estudiDe(r.participant_id), tipus: { label: r.participant_id, chip: 'vermell-suau', punt: 'vermell' }, urgent: true, prioritat: 50,
    titol: r.origin === 'professional' ? 'Activitat no realitzada · cal reprogramar-la' : r.type === 'cancel' ? 'Cancel·lació de cita' : 'Canvi de cita', text: `«${r.message}» · la cita es manté fins que validis.`,
    creat: r.created_at, afectada: dataAfectada(r.proposal_id, r.appointment_id),
    href: r.proposal_id ? href(r.proposal_id) : 'proposta.html?calc=req:' + r.id, accio: 'Veure alternatives',
  }))
  return [...alertes, ...sol]
}

/* ---------- Xat coordinació ↔ participant: missatges, sol·licituds de cita i avisos automàtics en una sola conversa ---------- */
const XAT = { text: '', enviant: false, error: '' }
const ESTAT_SOL = { pending: ['Pendent', 'taronja'], resolved: ['Resolta', 'verd'], approved: ['Aplicada', 'verd'], rejected: ['Rebutjada', 'gris'] }
function xatHtml(items, jo, gran) {
  const fs = gran ? 16 : 14
  const cita = (a) => a ? `${esc(a.activity_name)} (${dia(a.date)} ${a.start})` : 'una cita'
  const text = (m) => m.kind === 'request'
    ? `<b>${{ change: 'Demana canviar', cancel: 'Demana anul·lar', confirm: 'Ha confirmat' }[m.type] || 'Sol·licitud:'} ${cita(m.appointment)}</b>${m.text ? `<br>«${esc(m.text)}»` : ''}`
    : esc(m.text)
  const bombolla = (m) => {
    if (m.from === 'system') return `<div style="align-self:center;max-width:92%;text-align:center"><p class="muted" style="font-size:${fs - 2}px;line-height:1.4">Avís automàtic · ${diaHora(m.at)}<br>${esc(m.text)}</p></div>`
    const meu = m.from === jo
    const est = m.kind === 'request' && m.type !== 'confirm' ? ESTAT_SOL[m.status] || [m.status, 'gris'] : null
    return `<div style="align-self:${meu ? 'flex-end' : 'flex-start'};max-width:86%"><div style="padding:10px 14px;border-radius:18px;font-size:${fs}px;line-height:1.4;${meu ? 'background:var(--marino);color:#fff;border-bottom-right-radius:6px' : 'background:var(--fons-suau);border-bottom-left-radius:6px'}">${text(m)}</div>
      <p class="muted" style="font-size:11px;margin:3px 6px 0;text-align:${meu ? 'right' : 'left'}">${m.from === 'coord' ? 'Equip' : 'Participant'} · ${diaHora(m.at)}${est ? ` · <span class="chip ${est[1]}" style="padding:1px 8px;font-size:10px">${est[0]}</span>` : ''}${jo === 'coord' && m.proposal_id && m.status === 'pending' ? ` · <a href="proposta.html?id=${m.proposal_id}">Veure alternatives</a>` : ''}</p></div>`
  }
  return `<div id="xat" style="display:flex;flex-direction:column;gap:10px;max-height:${gran ? 420 : 340}px;overflow:auto;padding:4px 2px">${items.map(bombolla).join('') || '<p class="buit">Encara no hi ha cap missatge.</p>'}</div>
    ${XAT.error ? `<p class="error" style="margin-top:8px">${esc(XAT.error)}</p>` : ''}
    <div style="display:flex;gap:8px;margin-top:12px;align-items:flex-end">
      <textarea id="xat-text" rows="2" placeholder="${jo === 'coord' ? 'Respon al participant…' : 'Escriu un missatge a l\'equip…'}" oninput="XAT.text=this.value" style="flex:1;padding:12px;border-radius:16px;border:1px solid var(--brisa);font:inherit;font-size:${fs}px;resize:none">${esc(XAT.text)}</textarea>
      <button class="btn fosc" style="min-height:${gran ? 56 : 44}px" ${XAT.enviant ? 'disabled' : ''} onclick="xatEnvia('${jo}')">${XAT.enviant ? '…' : 'Envia'}</button></div>`
}
// Envia el missatge: el participant crea un missatge (POST /requests), coordinació respon al seu xat
async function xatEnvia(jo) {
  const t = XAT.text.trim(); if (!t) return
  XAT.enviant = true; XAT.error = ''; dibuixa()
  try {
    if (jo === 'coord') await api('POST', `/participants/${XAT.pid}/messages`, { text: t })
    else await apiRol('POST', '/requests', { type: 'question', message: t })
    XAT.text = ''
    await XAT.recarrega()
  } catch (e) { XAT.error = e.message }
  XAT.enviant = false; dibuixa()
  const c = document.getElementById('xat'); if (c) c.scrollTop = c.scrollHeight
}
function xatAlFinal() { const c = document.getElementById('xat'); if (c) c.scrollTop = c.scrollHeight; if (location.hash === '#xat') c?.scrollIntoView({ block: 'center' }) }


// Avís informatiu (p. ex. una secció ha canviat franges sense afectar cites): coordinació el dona per llegit
async function entesAvis(id) {
  try { await api('POST', `/alerts/${id}/resolve`); await carrega({ alerts: '/alerts?status=open' }) } catch (e) { FILTRE_AVISOS.error = e.message }
  dibuixa()
}

// Selector «Ordenar per» + dues seccions (Alertes · Sol·licituds). Es refà amb dibuixa() de la pàgina.
function htmlAvisos(items, mostraEstudi) {
  const F = FILTRE_AVISOS
  const ordena = { urgencia: (a, b) => a.prioritat - b.prioritat, avis: (a, b) => (b.creat || '').localeCompare(a.creat || ''), afectada: (a, b) => (a.afectada || '9999').localeCompare(b.afectada || '9999') || (b.mesSencer ? 1 : 0) - (a.mesSencer ? 1 : 0) }[F.ordre]
  const vis = [...items].sort(ordena)
  const camp = 'min-height:38px;border-radius:12px;border:1px solid var(--bruma);padding:0 10px;font:inherit;font-size:13px;color:var(--text);background:#fff'
  const fila = (x) => `<div class="llista-fila"><span class="chip ${x.tipus.chip}">${x.tipus.label}</span>
      <div style="flex:1;min-width:0"><p style="font-weight:700;font-size:15px">${esc(x.titol)}${mostraEstudi && x.estudi ? ` <span class="muted" style="font-weight:600;font-size:12px">· ${esc(nomEstudi(x.estudi))}</span>` : ''}</p>
        <p class="muted" style="margin-top:3px;font-size:13px">${esc(x.text)}</p>
        ${x.preventiva ? detallPreventiu(x) : ''}
        <p class="muted" style="margin-top:4px;font-size:12px">Avís: ${diaHora(x.creat)} · Afecta: ${x.afectada ? (x.mesSencer ? MESOS_LLARGS[+x.afectada.slice(5, 7) - 1] : curt(x.afectada)) : '—'}</p></div>
      ${x.preventiva ? '' : `<a class="btn ${x.urgent ? 'vermell' : x.k === 'sol' ? 'fosc' : ''}" style="min-height:40px" href="${x.href}">${x.accio}</a>`}${x.info && EN_LINIA ? `<button class="btn" style="min-height:40px" onclick="entesAvis('${x.id}')">Entès</button>` : ''}</div>`
  const seccio = (t, k, buit) => { const l = vis.filter((x) => x.k === k && !x.preventiva); return `<section class="card"><p class="eyebrow">${t} · ${l.length}</p><div style="margin-top:6px">${l.map(fila).join('') || `<p class="buit">${buit}</p>`}</div></section>` }
  const barra = `<div class="fila" style="justify-content:flex-end;gap:10px"><label class="fila" style="gap:8px;font-size:13px;font-weight:700;color:var(--text-suau)">Ordenar per
      <select onchange="FILTRE_AVISOS.ordre=this.value;dibuixa()" style="${camp}">${[['urgencia', 'Gravetat (el que més afecta primer)'], ['avis', "Data de l'avís (més recents)"], ['afectada', 'Data afectada (més properes)']].map(([v, l]) => `<option value="${v}" ${F.ordre === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>`
  return `${barra}
    ${F.error ? `<p class="error">${esc(F.error)}</p>` : ''}
    ${seccio('Alertes', 'alerta', 'Cap alerta oberta.')}
    ${seccio('Sol·licituds de participants', 'sol', 'Cap sol·licitud pendent.')}
    ${(() => { const l = vis.filter((x) => x.preventiva); return l.length ? `<section class="card"><p class="eyebrow">Avisos preventius · ${l.length} · no cal resoldre'ls ara</p><div style="margin-top:6px">${l.map(fila).join('')}</div></section>` : '' })()}`
}


// E09 · alerta preventiva: recursos i període afectats, capacitat habitual i què es pot fer
function detallPreventiu(x) {
  const res = (D.resources?.items || []).filter((r) => x.recursos.includes(r.id))
  const noms = (res.length ? res.map((r) => r.name) : x.recursos).join(', ')
  const mesIso = x.afectada ? x.afectada.slice(0, 7) : null
  let cap = ''
  if (res[0] && mesIso) {
    let h = 0
    for (let d = `${mesIso}-01`; d.slice(0, 7) === mesIso; d = sumaDies(d, 1)) { const wd = ((_d(d).getUTCDay() + 6) % 7) + 1; if (res[0].usual_weekdays.includes(wd)) h += (minutsDe(res[0].usual_end) - minutsDe(res[0].usual_start)) / 60 }
    cap = ` · capacitat habitual de ${esc(res[0].name)}: ${Math.round(h)} h`
  }
  const aut = EN_LINIA ? x.autoritzada : demoLlegeix().capacitat?.[x.id]
  return `<p style="margin-top:6px;font-size:13px"><b>Recursos:</b> ${esc(noms)} · <b>Període:</b> ${mesIso ? MESOS_LLARGS[+mesIso.slice(5, 7) - 1] : '—'}${cap}</p>
    <div class="fila" style="gap:8px;margin-top:8px">
      <a class="btn" style="min-height:36px" href="agenda.html">Veure recursos</a>
      <a class="btn" style="min-height:36px" href="planificar.html?id=${esc(x.estudiId)}">Veure alternatives</a>
      ${aut ? `<span class="chip">✓ Capacitat addicional autoritzada${x.diesExtra?.length ? ' · ' + x.diesExtra.map(curt).join(', ') : ''}</span>` : `<button class="btn fosc" style="min-height:36px" onclick="autoritzaCapacitat('${x.id}')">Autoritzar capacitat addicional</button>`}</div>`
}
async function autoritzaCapacitat(id) {
  if (!EN_LINIA) { demoCanvia((o) => { (o.capacitat ||= {})[id] = true }); dibuixa(); return }
  try { await api('POST', `/alerts/${id}/authorize-capacity`); await carrega({ alerts: '/alerts?status=open' }); dibuixa() }
  catch (e) { FILTRE_AVISOS.error = e.message; dibuixa() }
}
// Esdeveniment advers pendent de revisió d'un participant (E12): surt d'una alerta oberta
function tagAE(pid) { return EN_LINIA ? !!D.alerts?.items.some((a) => a.kind === 'adverse_event' && a.participant_ids.includes(pid)) : !!demoLlegeix().ae?.[pid] }
