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

/* ---------- Barra lateral (igual a totes les pàgines) ---------- */
function lateral(actiu) {
  const pendents = D.alerts ? D.alerts.items.filter((a) => alerta(a.type).urgent).length : (D.proposals_pending?.items.length || 0)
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
const FILTRE_AVISOS = { urg: 'tots', ordre: 'urgencia', avisDe: '', avisA: '', afDe: '', afA: '' }
const iso10 = (x) => (x || '').slice(0, 10)

// Data a la qual afecta un avís: la de les cites que la proposta vol moure, la de la incidència o la de la cita sol·licitada
function dataAfectada(propostaId, citaId) {
  const p = propostaId && proposta(propostaId)
  if (p) {
    const dates = (p.alternatives?.[0]?.diff || []).map((x) => x.before?.date).filter(Boolean).sort()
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

// Alertes i sol·licituds en una sola llista. estudi = id → només els participants d'aquell estudi
function llistaAvisos(estudi) {
  const ids = new Set(participantsDe(estudi || D.participants?.study_id).map((p) => p.id))
  const dEstudi = (pids) => !estudi || pids.some((p) => ids.has(p))
  const href = (pid) => `proposta.html?id=${pid}${estudi ? '&estudi=' + encodeURIComponent(estudi) : ''}`
  const alertes = D.alerts.items.filter((a) => dEstudi(a.participant_ids)).map((a) => { const t = alerta(a.type); return {
    k: 'alerta', estudi: estudiDe(a.participant_ids.find((p) => ids.has(p)) || ''), tipus: t, urgent: !!t.urgent, titol: a.title, text: a.cause, prioritat: a.priority,
    creat: a.created_at, afectada: dataAfectada(a.proposal_id), href: a.proposal_id ? href(a.proposal_id) : 'agenda.html', accio: a.proposal_id ? 'Resoldre' : 'Veure',
  } })
  const sol = D.requests.items.filter((r) => dEstudi([r.participant_id])).map((r) => ({
    k: 'sol', estudi: estudiDe(r.participant_id), tipus: { label: r.participant_id, chip: '' }, urgent: false, prioritat: 50,
    titol: r.type === 'cancel' ? 'Cancel·lació de cita' : 'Canvi de cita', text: `«${r.message}» · la cita es manté fins que validis.`,
    creat: r.created_at, afectada: dataAfectada(r.proposal_id, r.appointment_id),
    href: r.proposal_id ? href(r.proposal_id) : 'ruta.html?id=' + r.participant_id, accio: r.proposal_id ? 'Veure alternatives' : 'Obrir',
  }))
  return [...alertes, ...sol]
}

// Barra de filtres + dues seccions (Alertes · Sol·licituds). El filtre es refà amb dibuixa() de la pàgina.
function htmlAvisos(items, mostraEstudi) {
  const F = FILTRE_AVISOS
  const dins = (v, de, a) => (!de && !a) || (v && (!de || iso10(v) >= de) && (!a || iso10(v) <= a))
  const ok = (x) => (F.urg === 'tots' || (F.urg === 'urgents') === x.urgent) && dins(x.creat, F.avisDe, F.avisA) && dins(x.afectada, F.afDe, F.afA)
  const ordena = { urgencia: (a, b) => a.prioritat - b.prioritat, avis: (a, b) => (b.creat || '').localeCompare(a.creat || ''), afectada: (a, b) => (a.afectada || '9999').localeCompare(b.afectada || '9999') }[F.ordre]
  const vis = items.filter(ok).sort(ordena)
  const camp = 'min-height:38px;border-radius:12px;border:1px solid var(--bruma);padding:0 10px;font:inherit;font-size:13px;color:var(--text);background:#fff'
  const grup = (t, c) => `<label style="display:flex;flex-direction:column;gap:4px;font-size:11px;font-weight:700;color:var(--text-suau)">${t}${c}</label>`
  const dates = (t, de, a, kde, ka) => grup(t, `<span class="fila" style="gap:6px;flex-wrap:nowrap"><input type="date" value="${de}" onchange="FILTRE_AVISOS.${kde}=this.value;dibuixa()" style="${camp}"><span class="muted">–</span><input type="date" value="${a}" onchange="FILTRE_AVISOS.${ka}=this.value;dibuixa()" style="${camp}"></span>`)
  const fila = (x) => `<div class="llista-fila"><span class="chip ${x.tipus.chip}">${x.tipus.label}</span>
      <div style="flex:1;min-width:0"><p style="font-weight:700;font-size:15px">${esc(x.titol)}${mostraEstudi && x.estudi ? ` <span class="muted" style="font-weight:600;font-size:12px">· ${esc(nomEstudi(x.estudi))}</span>` : ''}</p>
        <p class="muted" style="margin-top:3px;font-size:13px">${esc(x.text)}</p>
        <p class="muted" style="margin-top:4px;font-size:12px">Avís: ${diaHora(x.creat)} · Afecta: ${x.afectada ? curt(x.afectada) : '—'}</p></div>
      <a class="btn ${x.urgent ? 'vermell' : x.k === 'sol' ? 'fosc' : ''}" style="min-height:40px" href="${x.href}">${x.accio}</a></div>`
  const seccio = (t, k, buit) => { const l = vis.filter((x) => x.k === k); return `<section class="card"><p class="eyebrow">${t} · ${l.length}</p><div style="margin-top:6px">${l.map(fila).join('') || `<p class="buit">${buit}</p>`}</div></section>` }
  const chips = [['tots', 'Totes'], ['urgents', 'Urgents'], ['vigilar', 'Per vigilar']].map(([v, l]) => `<button class="chip ${F.urg === v ? 'fosc' : ''}" onclick="FILTRE_AVISOS.urg='${v}';dibuixa()">${l}</button>`).join('')
  return `<section class="card"><div class="fila" style="gap:18px;align-items:flex-end">
      ${grup('Urgència', `<span class="fila" style="gap:6px">${chips}</span>`)}
      ${dates("Data de l'avís", F.avisDe, F.avisA, 'avisDe', 'avisA')}
      ${dates('Data afectada', F.afDe, F.afA, 'afDe', 'afA')}
      ${grup('Ordenar per', `<select onchange="FILTRE_AVISOS.ordre=this.value;dibuixa()" style="${camp}">${[['urgencia', 'Urgència'], ['avis', "Data de l'avís (més recents)"], ['afectada', 'Data afectada (més properes)']].map(([v, l]) => `<option value="${v}" ${F.ordre === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}
      <button class="chip" onclick="Object.assign(FILTRE_AVISOS,{urg:'tots',ordre:'urgencia',avisDe:'',avisA:'',afDe:'',afA:''});dibuixa()">Netejar filtres</button>
    </div></section>
    ${seccio('Alertes', 'alerta', 'Cap alerta amb aquests filtres.')}
    ${seccio('Sol·licituds de participants', 'sol', 'Cap sol·licitud amb aquests filtres.')}`
}
