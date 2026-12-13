// AssaigHub · assistent de protocol (pas a pas).
// Edita un protocol amb la mateixa forma que protocols/neuro-ruta-02_v2.1.json i en treu el JSON final.
// L'esborrany es guarda al navegador (localStorage) per no perdre'l en recarregar.
// Amb doble clic funciona amb les dades d'exemple; obert des de l'API (EN_LINIA), desa, valida i publica de veritat.

const PASSOS = ["Dades de l'estudi", 'Visites', 'Activitats', 'Què es fa a cada visita', 'Regles', 'Revisió']
const CLAU = 'assaighub_esborrany_protocol'
const grups = () => D.resource_groups?.items || []
// Equips de persones (neurologia, infermeria, equip PET…) o sales i equips tecnològics (consultes, boxes, sala RM…)
const EQUIPS_PERSONES = ['NEU', 'NPS', 'ENF', 'PET', 'RM']
const esEquip = (g) => EQUIPS_PERSONES.includes(g.id)

let pas = 1
let prot = null
let avisPas = ''        // missatge curt sota el contingut (desat, publicat…)
let publicat = null
let servidor = null    // resposta de /protocol/validate quan treballem amb l'API
let enviant = false

/* ---------- Carregar ---------- */
function protocolBuit() {
  return {
    study_id: '', name: '', sponsor: '', version: '1.0', status: 'draft',
    anchor: { name: 'D0', defined_by: { visit: '', activity: '' } },
    participant_attributes: [], visits: [], activities: [], soa: [], rules: [],
    preferences: ['earliest', 'min_days', 'min_changes'],
  }
}
function copia(x) { return JSON.parse(JSON.stringify(x)) }
// Un esborrany acabat de crear pot venir amb camps buits (p. ex. sense D0): els omplim perquè res falli
function normalitza(p) {
  const b = protocolBuit()
  const q = { ...b, ...p }
  if (!q.anchor || !q.anchor.defined_by) q.anchor = b.anchor
  ;['participant_attributes', 'visits', 'activities', 'soa', 'rules'].forEach((k) => { if (!Array.isArray(q[k])) q[k] = [] })
  return q
}
// Estudis publicats (actius) que es poden clonar
const estudisPublicats = () => (D.studies?.items || []).filter((s) => s.status === 'active')
const baseClon = () => param('base') || estudisPublicats()[0]?.id || ''
function base() {
  const { _mock, ...p } = D.protocol || protocolBuit()
  return p
}
const vist = () => param('mode') === 'veure'         // només lectura
const editant = () => param('mode') === 'editar'     // editant un protocol que ja existeix
const clauDesat = () => (editant() ? CLAU + '_' + (param('id') || '') : CLAU)
// Un protocol publicat es modifica creant la versió següent (2.1 → 2.2)
const versioSeguent = (v) => { const m = String(v).match(/^(\d+)\.(\d+)$/); return m ? `${m[1]}.${+m[2] + 1}` : v }

function preparaProtocol() {
  const mode = param('mode') || 'nou'
  if (mode === 'veure' || mode === 'editar') {
    prot = normalitza(copia(base()))
    if (!prot.study_id) prot.study_id = param('id') || ''
    if (mode === 'editar') {
      let desat = null
      try { desat = JSON.parse(localStorage.getItem(clauDesat())) } catch (e) { desat = null }
      if (desat) { prot = normalitza(desat); avisPas = "He recuperat els canvis que tenies a mig fer." }
      else if (prot.status !== 'draft') prot.version = versioSeguent(prot.version)
    }
    return
  }
  let desat = null
  try { desat = JSON.parse(localStorage.getItem(CLAU)) } catch (e) { desat = null }
  if (desat && mode === 'nou') { prot = desat; avisPas = "He recuperat l'esborrany que tenies a mig fer." }
  else if (mode === 'duplicar') { prot = copia(base()); prot.study_id = ''; prot.name = prot.name + ' (còpia)'; prot.version = '1.0'; prot.status = 'draft' }
  else prot = protocolBuit()
}
// L'esborrany es desa al navegador; només mirar un protocol no el toca
function guarda() { if (vist()) return; try { localStorage.setItem(clauDesat(), JSON.stringify(prot)) } catch (e) { /* sense localStorage: només es perd en recarregar */ } }

/* ---------- Ajudes ---------- */
const nomAct = (id) => prot.activities.find((a) => a.id === id)?.name || id
const mode = (v, a) => prot.soa.find((s) => s.visit === v && s.activity === a)?.mode || '-'
const nouId = (prefix, llista) => { let i = llista.length + 1; while (llista.some((x) => x.id === prefix + String(i).padStart(2, '0'))) i++; return prefix + String(i).padStart(2, '0') }
const signe = (n) => (n > 0 ? '+' + n : String(n))
const opcionsActivitats = (sel, extra = []) => [...extra, ...prot.activities.map((a) => [a.id, `${a.id} · ${a.name}`])].map(([v, t]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(t)}</option>`).join('')
const camp = 'min-height:44px;border-radius:12px;border:1px solid var(--bruma);padding:0 12px;font:inherit;font-size:14px;color:var(--text);background:#fff'

// Text llegible d'una regla
function textRegla(r) {
  const act = (x) => (x === '*' ? 'totes les altres' : `${x} ${nomAct(x)}`)
  const vis = (v) => (v === '*' ? 'a cada visita' : `a ${v.join(', ')}`)
  switch (r.type) {
    case 'window': return `${r.visit} entre D0${signe(r.min)} i D0${signe(r.max)}`
    case 'anchor': return `${r.activity} ${nomAct(r.activity)} de ${r.visit} defineix el D0`
    case 'order': return r.after === '*' ? `${act(r.before)} va primer ${vis(r.visits)}` : r.before === '*' ? `${act(r.after)} és l'última ${vis(r.visits)}` : `${act(r.before)} abans de ${act(r.after)} ${vis(r.visits)}`
    case 'needs_result': return `${act(r.activity)} només amb el resultat de ${r.requires.join(', ')} ${vis(r.visits)}`
    case 'day_relation': return `${act(r.a)} i ${act(r.b)} ${r.relation === 'same_day' ? 'el mateix dia' : 'en dies diferents'}`
    case 'condition': return `${act(r.activity)} només si ${r.expression.split('&&').map((k) => prot.participant_attributes.find((a) => a.key === k.trim())?.label || k.trim()).join(' i ')}`
    default: return r.text || r.type
  }
}

// Les finestres, el D0 i les condicions surten dels passos 1–4: es regeneren sempre
function regenera() {
  const editables = prot.rules.filter((r) => ['order', 'needs_result', 'day_relation'].includes(r.type))
  const derivades = []
  const a = prot.anchor.defined_by
  if (a.visit && a.activity) derivades.push({ id: 'anchor', type: 'anchor', visit: a.visit, activity: a.activity })
  prot.visits.forEach((v) => derivades.push({ id: 'window-' + v.id, type: 'window', visit: v.id, min: v.window[0], max: v.window[1], anchor: 'D0' }))
  const conds = {}
  prot.soa.filter((s) => s.mode === 'O' && s.condition).forEach((s) => { conds[s.activity] = s.condition })
  Object.entries(conds).forEach(([act, expr]) => derivades.push({ id: 'condition-' + act, type: 'condition', activity: act, expression: expr }))
  prot.rules = [...derivades, ...editables].map((r) => ({ ...r, text: textRegla(r) }))
}

/* ---------- Comprovacions (pas 6) ---------- */
function comprova() {
  const c = []
  const err = (text) => c.push({ level: 'error', text })
  const avis = (text) => c.push({ level: 'warning', text })
  if (!prot.name.trim()) err("L'estudi no té nom.")
  if (!prot.study_id.trim()) err("L'estudi no té codi.")
  if (!prot.visits.length) err('No hi ha cap visita.')
  if (!prot.activities.length) err('No hi ha cap activitat.')
  prot.visits.forEach((v, i) => {
    if (v.window[0] > v.window[1]) err(`La finestra de ${v.id} comença després d'acabar (D0${signe(v.window[0])} a D0${signe(v.window[1])}).`)
    else if (v.window[1] - v.window[0] + 1 <= 5) avis(`La finestra de ${v.id} és de només ${v.window[1] - v.window[0] + 1} dies.`)
    const ant = prot.visits[i - 1]
    if (ant && v.window[1] < ant.window[0]) err(`${v.id} ha d'acabar abans que comenci ${ant.id}: l'ordre de visites és impossible.`)
  })
  prot.activities.forEach((a) => {
    if (!a.resource_groups.length) err(`${a.id} ${a.name} no té cap recurs assignat.`)
    if (!(a.duration_min > 0)) err(`${a.id} ${a.name} no té durada.`)
    if (!prot.soa.some((s) => s.activity === a.id && s.mode !== '-')) avis(`${a.id} ${a.name} no es fa a cap visita.`)
  })
  prot.soa.filter((s) => s.mode === 'O').forEach((s) => {
    if (!s.condition) err(`${s.activity} és opcional a ${s.visit} però no té condició.`)
    else s.condition.split('&&').map((k) => k.trim()).filter((k) => !prot.participant_attributes.some((a) => a.key === k)).forEach((k) => err(`La condició de ${s.activity} fa servir «${k}», que no és cap atribut per a proves opcionals (pas 1).`))
  })
  const a = prot.anchor.defined_by
  if (!a.visit || !a.activity) err('Falta dir quina activitat defineix el D0 (pas 4).')
  else if (mode(a.visit, a.activity) === '-') err(`El D0 el defineix ${a.activity} a ${a.visit}, però aquesta activitat no es fa a ${a.visit}.`)
  // Cicles en les regles d'ordre
  const arestes = prot.rules.filter((r) => r.type === 'order' && r.before !== '*' && r.after !== '*').map((r) => [r.before, r.after])
  const cicle = arestes.find(([x, y]) => arriba(y, x, arestes))
  if (cicle) err(`Cicle a les regles d'ordre: ${cicle[0]} abans de ${cicle[1]} i, per un altre camí, ${cicle[1]} abans de ${cicle[0]}.`)
  prot.rules.filter((r) => r.type === 'needs_result').forEach((r) => r.requires.forEach((x) => {
    if (!prot.activities.find((a) => a.id === x)?.result_delay) avis(`${r.activity} espera el resultat de ${x}, però ${x} no té temps de resultat definit (pas 3).`)
  }))
  return c
}
function arriba(des, fins, arestes, vist = new Set()) {
  if (des === fins) return true
  if (vist.has(des)) return false
  vist.add(des)
  return arestes.filter(([x]) => x === des).some(([, y]) => arriba(y, fins, arestes, vist))
}

/* ---------- Pintar ---------- */
function dibuixa() {
  if (vist()) { pinta(vistaProtocol()); return }
  regenera(); guarda()
  const titols = { nou: 'Nou <b>estudi</b>', duplicar: 'Nou estudi <b>a partir d\'un altre</b>', editar: `Editar el protocol de <b>${esc(prot.name)}</b>` }
  const enrere = editant() ? tornar(`protocol.html?mode=veure&id=${encodeURIComponent(prot.study_id)}`, 'Tornar a la vista del protocol') : tornar('estudis.html', 'Estudis')
  pinta(`
    ${enrere}
    ${capcalera(`Assistent de protocol · pas ${pas} de 6`, titols[param('mode') || 'nou'], "El protocol és un input: el que defineixis aquí és exactament el que farà servir el motor.")}
    <nav class="fila" aria-label="Passos" style="gap:8px">
      ${PASSOS.map((t, i) => `<button class="chip ${pas === i + 1 ? 'fosc' : 'blanc'}" style="min-height:36px;padding:0 14px;font-size:13px" onclick="ves(${i + 1})">${i + 1} · ${t}</button>`).join('')}
    </nav>
    ${[pas1, pas2, pas3, pas4, pas5, pas6][pas - 1]()}
    ${avisPas ? `<p class="avis blau">${avisPas}</p>` : ''}
    <div class="card fila" style="justify-content:space-between;padding:16px 20px">
      <p class="muted" style="font-size:13px">${editant() ? `Editant el protocol · es guardarà com a versió ${esc(prot.version)}` : 'Esborrany desat automàticament'} · ${prot.visits.length} visites · ${prot.activities.length} activitats · ${prot.rules.length} regles</p>
      <div class="fila">
        ${pas > 1 ? `<button class="btn" onclick="ves(${pas - 1})">← ${PASSOS[pas - 2]}</button>` : ''}
        ${pas < 6 ? `<button class="btn fosc" onclick="ves(${pas + 1})">Següent: ${PASSOS[pas]} →</button>` : ''}
      </div>
    </div>`)
}
function ves(n) { pas = n; avisPas = ''; dibuixa(); window.scrollTo(0, 0); if (n === 6) { servidor = null; validaServidor() } }

/* Pas 1 · Dades */
function pas1() {
  return `
    ${editant() ? '' : `<section class="card">
      <p class="eyebrow">Com vols començar?</p>
      <div class="fila" style="gap:8px;margin-top:12px">
        <a class="btn ${param('mode') !== 'duplicar' ? 'fosc' : ''}" href="protocol.html?mode=nou" onclick="localStorage.removeItem('${CLAU}')">Començar de zero</a>
        <select class="btn ${param('mode') === 'duplicar' ? 'fosc' : ''}" style="cursor:pointer;font:inherit" onchange="if (this.value) location.href = 'protocol.html?mode=duplicar&base=' + encodeURIComponent(this.value)" aria-label="Clonar un estudi publicat">
          <option value="">Clonar un estudi publicat…</option>
          ${estudisPublicats().map((s) => `<option value="${esc(s.id)}" ${param('mode') === 'duplicar' && baseClon() === s.id ? 'selected' : ''}>${esc(s.name)} · v${esc(s.protocol_version || '')}</option>`).join('')}
        </select>
      </div>
    </section>`}
    <section class="card">
      <p class="eyebrow">L'estudi</p>
      <div class="graella-2" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-top:14px">
        ${input('Nom de l\'estudi', prot.name, "prot.name=this.value;guarda()", 'Ex.: MEMO-LITE')}
        ${input('Codi (sense espais)', prot.study_id, "prot.study_id=this.value.toUpperCase().replace(/\\s+/g,'-');guarda()", 'Ex.: MEMO-LITE')}
        ${input('Promotor', prot.sponsor, "prot.sponsor=this.value;guarda()", 'Ex.: Promotor fictici 2')}
        ${input('Versió del protocol', prot.version, "prot.version=this.value;guarda()", '1.0')}
      </div>
    </section>
    <section class="card">
      <p class="eyebrow">Atributs per a proves opcionals</p>
      <p class="muted" style="margin-top:6px;font-size:13px">Característiques que decideixen si una prova opcional s'ha de fer o no (per exemple, «Accepta PET tau»). Després, a cada participant se li indica si les compleix.</p>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:14px">
        ${prot.participant_attributes.map((a, i) => `<div class="fila" style="gap:8px">
          <input aria-label="Nom de l'atribut" value="${esc(a.label)}" oninput="prot.participant_attributes[${i}].label=this.value;guarda()" style="${camp};flex:1">
          <span class="chip gris">${esc(a.key)}</span>
          <button class="btn rodo" aria-label="Treure ${esc(a.label)}" onclick="prot.participant_attributes.splice(${i},1);dibuixa()">✕</button></div>`).join('') || '<p class="buit">Encara cap atribut.</p>'}
        <div class="fila" style="gap:8px">
          <input id="nouAtribut" aria-label="Nou atribut" placeholder="Ex.: Accepta PET tau" style="${camp};flex:1">
          <button class="btn" onclick="afegeixAtribut()">+ Afegir atribut</button>
        </div>
      </div>
    </section>`
}
function input(label, valor, accio, ph) {
  return `<label style="display:flex;flex-direction:column;gap:6px;font-size:12px;font-weight:700;color:var(--text-suau)">${label}
    <input value="${esc(valor)}" placeholder="${esc(ph)}" oninput="${accio}" style="${camp}"></label>`
}
function afegeixAtribut() {
  const el = document.getElementById('nouAtribut')
  const label = el.value.trim()
  if (!label) { el.placeholder = 'Escriu el nom de l\'atribut'; el.focus(); return }
  const key = label.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
  prot.participant_attributes.push({ key, type: 'boolean', label })
  dibuixa()
}

/* Pas 2 · Visites */
function pas2() {
  const vs = prot.visits
  return `
    <section class="card">
      <p class="eyebrow">Línia de temps</p>
      <p class="muted" style="margin-top:6px;font-size:13px">Arrossega una barra per moure la finestra de la visita. Arrossega'n un extrem per fer-la més llarga o més curta. Els dies es compten des del D0.</p>
      ${linia(true)}
    </section>
    <section class="card">
      <p class="eyebrow">Visites, en ordre</p>
      <table class="taula" style="margin-top:6px">
        <thead><tr><th>Ordre</th><th>Codi</th><th>Nom</th><th>Des del dia</th><th>Fins al dia</th><th></th></tr></thead>
        <tbody>${vs.map((v, i) => `<tr>
          <td><div class="fila" style="gap:4px"><button class="btn rodo" style="min-height:36px;width:36px" aria-label="Pujar" onclick="mou(prot.visits,${i},-1)" ${i ? '' : 'disabled'}>↑</button><button class="btn rodo" style="min-height:36px;width:36px" aria-label="Baixar" onclick="mou(prot.visits,${i},1)" ${i < vs.length - 1 ? '' : 'disabled'}>↓</button></div></td>
          <td><input aria-label="Codi" value="${esc(v.id)}" onchange="canviaIdVisita(${i},this.value)" style="${camp};width:90px"></td>
          <td><input aria-label="Nom" value="${esc(v.name)}" oninput="prot.visits[${i}].name=this.value;guarda()" style="${camp};width:100%"></td>
          <td><input aria-label="Des del dia" type="number" value="${v.window[0]}" onchange="prot.visits[${i}].window[0]=+this.value;dibuixa()" style="${camp};width:100px"></td>
          <td><input aria-label="Fins al dia" type="number" value="${v.window[1]}" onchange="prot.visits[${i}].window[1]=+this.value;dibuixa()" style="${camp};width:100px"></td>
          <td><button class="btn rodo" aria-label="Treure ${esc(v.id)}" onclick="treuVisita(${i})">✕</button></td></tr>`).join('')}</tbody>
      </table>
      <button class="btn" style="margin-top:14px" onclick="afegeixVisita()">+ Afegir visita</button>
      <p class="muted" style="margin-top:10px;font-size:12px">−28 vol dir 28 dies abans del D0.</p>
    </section>`
}

/* Línia de temps: una fila per visita. Amb edita=true les barres s'arrosseguen. */
const FILA_TL = 38
let eixTL = { lo: -30, hi: 30 }
function linia(edita) {
  const vs = prot.visits
  if (!vs.length) return '<p class="buit" style="margin-top:14px">Afegeix la primera visita a sota.</p>'
  const lo = Math.min(-7, ...vs.map((v) => v.window[0] - 14)), hi = Math.max(7, ...vs.map((v) => v.window[1] + 24))
  eixTL = { lo, hi }
  const x = (d) => ((d - lo) / (hi - lo)) * 100
  const marques = []
  for (let d = Math.ceil(lo / 28) * 28; d <= hi; d += 28) marques.push(d)
  return `<div style="display:flex;margin-top:34px">
    <div style="width:78px;flex:none">${vs.map((v) => `<p style="height:${FILA_TL}px;line-height:${FILA_TL}px;font-size:13px;font-weight:800">${esc(v.id)}</p>`).join('')}</div>
    <div id="areaTL" style="position:relative;flex:1;height:${vs.length * FILA_TL}px;border-radius:10px;background:var(--fons)">
      ${marques.map((d) => `<div style="position:absolute;left:${x(d)}%;top:0;bottom:0;border-left:1px solid var(--linia)"></div><span class="muted" style="position:absolute;left:${x(d)}%;top:-20px;transform:translateX(-50%);font-size:11px">${d === 0 ? '' : signe(d)}</span>`).join('')}
      <div style="position:absolute;left:${x(0)}%;top:0;bottom:0;border-left:2px dashed var(--marino)"></div>
      <span class="chip fosc" style="position:absolute;left:${x(0)}%;top:-26px;transform:translateX(-50%);padding:2px 8px;font-size:11px">D0</span>
      ${vs.map((v, i) => { const mal = v.window[0] > v.window[1]; return `
        <div id="bar-${i}" title="${esc(v.name)}" ${edita ? `onpointerdown="arrossega(event,${i},'mou')"` : ''}
          style="position:absolute;top:${i * FILA_TL + 5}px;height:${FILA_TL - 10}px;left:${x(v.window[0])}%;width:${Math.max(x(v.window[1] + 1) - x(v.window[0]), 0.8)}%;border-radius:9px;background:${mal ? 'var(--vermell)' : 'var(--indigo)'};color:#fff;overflow:hidden;user-select:none;${edita ? 'cursor:grab;touch-action:none' : ''}">
          ${edita ? `<span onpointerdown="event.stopPropagation();arrossega(event,${i},'esq')" style="position:absolute;left:0;top:0;bottom:0;width:min(8px,28%);cursor:ew-resize;background:rgba(255,255,255,.3)"></span>
          <span onpointerdown="event.stopPropagation();arrossega(event,${i},'dre')" style="position:absolute;right:0;top:0;bottom:0;width:min(8px,28%);cursor:ew-resize;background:rgba(255,255,255,.3)"></span>` : ''}
        </div>
        <span id="et-${i}" class="muted" style="position:absolute;top:${i * FILA_TL + 5}px;height:${FILA_TL - 10}px;display:flex;align-items:center;left:calc(${x(v.window[1] + 1)}% + 8px);font-size:11px;font-weight:700;white-space:nowrap;pointer-events:none">${etiquetaFinestra(v.window)}</span>`}).join('')}
    </div></div>`
}
const etiquetaFinestra = (w) => `D0${signe(w[0])} … ${signe(w[1])}`
function arrossega(ev, i, tipus) {
  ev.preventDefault()
  const area = document.getElementById('areaTL')
  const { lo, hi } = eixTL
  const diesPerPixel = (hi - lo) / area.getBoundingClientRect().width
  const x0 = ev.clientX
  const [a0, b0] = prot.visits[i].window
  const bar = document.getElementById('bar-' + i)
  const x = (d) => ((d - lo) / (hi - lo)) * 100
  document.body.style.cursor = tipus === 'mou' ? 'grabbing' : 'ew-resize'
  const mouRatoli = (e) => {
    const dd = Math.round((e.clientX - x0) * diesPerPixel)
    let a = a0, b = b0
    if (tipus === 'mou') { const w = b0 - a0; a = Math.max(lo, Math.min(a0 + dd, hi - 1 - w)); b = a + w }
    else if (tipus === 'esq') a = Math.max(lo, Math.min(a0 + dd, b0))
    else b = Math.min(hi - 1, Math.max(b0 + dd, a0))
    prot.visits[i].window = [a, b]
    bar.style.left = x(a) + '%'; bar.style.width = Math.max(x(b + 1) - x(a), 0.8) + '%'
    const et = document.getElementById('et-' + i); et.textContent = etiquetaFinestra([a, b]); et.style.left = `calc(${x(b + 1)}% + 8px)`
  }
  const sol = () => {
    window.removeEventListener('pointermove', mouRatoli); window.removeEventListener('pointerup', sol); window.removeEventListener('pointercancel', sol)
    document.body.style.cursor = ''
    dibuixa()   // actualitza la taula, les regles i l'esborrany
  }
  window.addEventListener('pointermove', mouRatoli); window.addEventListener('pointerup', sol); window.addEventListener('pointercancel', sol)
}
function mou(llista, i, d) { const [x] = llista.splice(i, 1); llista.splice(i + d, 0, x); llista.forEach((v, k) => { if ('order' in v) v.order = k + 1 }); dibuixa() }
function afegeixVisita() {
  const ult = prot.visits[prot.visits.length - 1]
  const ini = ult ? ult.window[1] + 7 : -28
  prot.visits.push({ id: 'V' + (prot.visits.length + 1), name: 'Visita ' + (prot.visits.length + 1), order: prot.visits.length + 1, window: [ini, ini + 6], anchor: 'D0' })
  dibuixa()
}
function treuVisita(i) { const id = prot.visits[i].id; prot.visits.splice(i, 1); prot.soa = prot.soa.filter((s) => s.visit !== id); prot.visits.forEach((v, k) => { v.order = k + 1 }); dibuixa() }
function canviaIdVisita(i, nou) {
  nou = nou.trim().toUpperCase(); const vell = prot.visits[i].id
  if (!nou || prot.visits.some((v, k) => k !== i && v.id === nou)) { dibuixa(); return }
  prot.visits[i].id = nou
  prot.soa.forEach((s) => { if (s.visit === vell) s.visit = nou })
  if (prot.anchor.defined_by.visit === vell) prot.anchor.defined_by.visit = nou
  prot.rules.forEach((r) => { if (Array.isArray(r.visits)) r.visits = r.visits.map((v) => (v === vell ? nou : v)) })
  dibuixa()
}

/* Pas 3 · Activitats */
function pas3() {
  return `
    <div class="graella-2" style="grid-template-columns:repeat(2,minmax(0,1fr))">
      ${prot.activities.map((a, i) => `<section class="card">
        <div class="fila" style="justify-content:space-between"><span class="chip fosc">${esc(a.id)}</span>
          <button class="btn rodo" aria-label="Treure ${esc(a.id)}" onclick="treuActivitat(${i})">✕</button></div>
        <input aria-label="Nom de l'activitat" value="${esc(a.name)}" oninput="prot.activities[${i}].name=this.value;guarda()" style="${camp};width:100%;margin-top:12px;font-weight:700;font-size:16px">
        <div class="graella-3" style="margin-top:12px;gap:10px">
          <label style="font-size:12px;font-weight:700;color:var(--text-suau);display:flex;flex-direction:column;gap:4px">Durada (min)<input type="number" min="5" step="5" value="${a.duration_min}" onchange="prot.activities[${i}].duration_min=+this.value;dibuixa()" style="${camp}"></label>
          <label style="font-size:12px;font-weight:700;color:var(--text-suau);display:flex;flex-direction:column;gap:4px">Descans després (min)<input type="number" min="0" step="5" value="${a.rest_after_min || 0}" onchange="prot.activities[${i}].rest_after_min=+this.value;dibuixa()" style="${camp}"></label>
          <label style="font-size:12px;font-weight:700;color:var(--text-suau);display:flex;flex-direction:column;gap:4px">Resultat (dies després)<input type="number" min="0" placeholder="sense" value="${a.result_delay ? a.result_delay.days : ''}" onchange="prot.activities[${i}].result_delay=this.value===''?null:{days:+this.value,at:'08:00'};dibuixa()" style="${camp}"></label>
        </div>
        ${avisResultat(prot.activities[i])}
        ${registreActivitat(a, i)}
        <p style="margin-top:14px;font-size:12px;font-weight:700;color:var(--text-suau)">Recursos que necessita alhora</p>
        ${[['Equips de persones', grups().filter(esEquip)], ['Sales i equips tecnològics', grups().filter((g) => !esEquip(g))]].map(([titol, gs]) => `
          <p class="muted" style="margin-top:10px;font-size:12px">${titol}</p>
          <div class="fila" style="gap:6px;margin-top:6px">
            ${gs.map((g) => { const on = a.resource_groups.includes(g.id); return `<button class="chip ${on ? 'fosc' : ''}" aria-pressed="${on}" onclick="alternaGrup(${i},'${g.id}')">${esc(g.name)}</button>` }).join('') || '<span class="muted" style="font-size:12px">—</span>'}
          </div>`).join('')}
      </section>`).join('')}
    </div>
    <section class="card fila" style="gap:10px">
      <input id="novaActivitat" aria-label="Nova activitat" placeholder="Nom de la nova activitat (ex.: Visita neurològica)" style="${camp};flex:1 1 320px">
      <button class="btn fosc" onclick="afegeixActivitat()">+ Afegir activitat</button>
    </section>`
}
// Registre de l'activitat per al professional: plantilla del tipus de prova, instruccions i resultats propis
const TIPUS_CAMP = [['text', 'Text curt'], ['textarea', 'Text llarg'], ['number', 'Número'], ['bool', 'Sí / No'], ['date', 'Data'], ['time', 'Hora']]
function plantilles() { return D.record_templates?.items || [] }
function registreActivitat(a, i) {
  const pl = plantilles().find((x) => x.id === a.record_template)
  const lbl = 'font-size:12px;font-weight:700;color:var(--text-suau);display:flex;flex-direction:column;gap:4px'
  const extra = a.extra_fields || []
  return `<div style="margin-top:14px;padding:14px;border-radius:16px;background:var(--fons)">
    <p style="font-size:13px;font-weight:800">Registre del professional</p>
    <label style="${lbl};margin-top:10px">Plantilla de registre (tipus de prova)
      <select onchange="prot.activities[${i}].record_template=this.value||null;dibuixa()" style="${camp}">
        <option value="">Automàtica, segons el nom i els recursos</option>
        ${plantilles().map((x) => `<option value="${x.id}" ${a.record_template === x.id ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}</select></label>
    ${pl ? `<p class="muted" style="margin-top:6px;font-size:12px">Camps: ${pl.fields.map((f) => esc(f.label) + (f.required ? '*' : '') + (f.conditional ? ' (condicional)' : '')).join(' · ')}${pl.blocks.length ? ' · i esdeveniments adversos i medicació a partir de la basal' : ''}</p>` : ''}
    <label style="${lbl};margin-top:10px">Instruccions per al professional (una per línia)
      <textarea rows="3" placeholder="Ex.: Comprova que el participant ve en dejú." oninput="prot.activities[${i}].instructions=this.value;guarda()" style="${camp};padding:10px 12px;min-height:72px;resize:vertical">${esc(a.instructions || '')}</textarea></label>
    <p style="${lbl};margin-top:10px">Resultats propis d'aquest estudi</p>
    ${extra.map((x, k) => `<div class="fila" style="gap:6px;margin-top:6px;flex-wrap:nowrap">
      <input aria-label="Nom del camp" placeholder="Ex.: Hores de son" value="${esc(x.label || '')}" oninput="prot.activities[${i}].extra_fields[${k}].label=this.value;guarda()" style="${camp};flex:1">
      <select aria-label="Tipus" onchange="prot.activities[${i}].extra_fields[${k}].type=this.value;guarda()" style="${camp}">${TIPUS_CAMP.map(([v, l]) => `<option value="${v}" ${x.type === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <label style="font-size:12px;white-space:nowrap"><input type="checkbox" ${x.required ? 'checked' : ''} onchange="prot.activities[${i}].extra_fields[${k}].required=this.checked;guarda()"> Obligatori</label>
      <button class="btn rodo" aria-label="Treure el camp" onclick="prot.activities[${i}].extra_fields.splice(${k},1);dibuixa()">✕</button></div>`).join('')}
    <button class="chip blanc" style="margin-top:8px;cursor:pointer" onclick="(prot.activities[${i}].extra_fields ||= []).push({label:'',type:'text',required:false});dibuixa()">+ Afegir un camp de resultat</button>
  </div>`
}
function alternaGrup(i, g) { const l = prot.activities[i].resource_groups; const k = l.indexOf(g); k >= 0 ? l.splice(k, 1) : l.push(g); dibuixa() }
function afegeixActivitat() {
  const el = document.getElementById('novaActivitat'); const nom = el.value.trim()
  if (!nom) { el.placeholder = "Escriu el nom de l'activitat"; el.focus(); return }
  prot.activities.push({ id: nouId('A', prot.activities), name: nom, duration_min: 30, resource_groups: [], service: '', rest_after_min: 0, result_delay: null, note: '' })
  dibuixa()
}
function treuActivitat(i) {
  const id = prot.activities[i].id
  prot.activities.splice(i, 1)
  prot.soa = prot.soa.filter((s) => s.activity !== id)
  prot.rules = prot.rules.filter((r) => ![r.before, r.after, r.activity, r.a, r.b].includes(id) && !(r.requires || []).includes(id))
  if (prot.anchor.defined_by.activity === id) prot.anchor.defined_by.activity = ''
  dibuixa()
}

/* Pas 4 · Matriu visites × activitats */
let celaOberta = null   // {visit, activity} quan cal triar la condició d'una O
function pas4() {
  if (!prot.visits.length || !prot.activities.length) return '<section class="card"><p class="buit">Primer cal tenir visites (pas 2) i activitats (pas 3).</p></section>'
  const estil = { X: 'background:var(--marino);color:#fff', O: 'background:var(--bruma);color:var(--text)', '-': 'background:var(--fons);color:#8A90AD' }
  const s = celaOberta && prot.soa.find((x) => x.visit === celaOberta.visit && x.activity === celaOberta.activity)
  return `
    <div class="graella-2" style="grid-template-columns:minmax(0,2.4fr) minmax(0,1fr)">
      <section class="card desplaca" style="padding:18px 20px">
        <table style="width:100%;border-collapse:separate;border-spacing:4px">
          <thead><tr><th class="muted" style="text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.1em">Activitat</th>
            ${prot.visits.map((v) => `<th class="muted" style="font-size:11px;letter-spacing:.1em">${esc(v.id)}</th>`).join('')}</tr></thead>
          <tbody>${prot.activities.map((a) => `<tr><td style="padding:6px 8px;font-size:13px;white-space:nowrap"><b>${esc(a.id)}</b> · ${esc(a.name)}</td>
            ${prot.visits.map((v) => { const m = mode(v.id, a.id); const cel = prot.soa.find((x) => x.visit === v.id && x.activity === a.id); const falta = m === 'O' && !cel?.condition; return `
              <td style="padding:0"><button onclick="cicle('${v.id}','${a.id}')" aria-label="${a.id} a ${v.id}: ${m}" style="width:100%;min-width:44px;height:40px;border:0;border-radius:10px;font:inherit;font-weight:800;font-size:14px;cursor:pointer;${estil[m]};${falta ? 'outline:2px solid var(--vermell);outline-offset:-2px' : ''}">${m === '-' ? '–' : m}${falta ? ' !' : ''}</button></td>` }).join('')}</tr>`).join('')}</tbody>
        </table>
        <div class="fila" style="gap:16px;padding:12px 8px 4px;font-size:12px;font-weight:600">
          <span><span class="chip fosc">X</span> obligatòria</span><span><span class="chip" style="background:var(--bruma)">O</span> opcional amb condició</span><span><span class="chip gris">–</span> no es fa</span>
        </div>
      </section>
      <section class="card">
        ${s ? `<p class="eyebrow">Condició de ${esc(s.activity)} a ${esc(s.visit)}</p>
          <p style="margin-top:10px;font-size:15px;font-weight:700">${esc(nomAct(s.activity))} només si el participant…</p>
          ${prot.participant_attributes.length ? `<div style="display:flex;flex-direction:column;gap:8px;margin-top:12px">
            ${prot.participant_attributes.map((at) => { const on = (s.condition || '').split('&&').map((k) => k.trim()).includes(at.key); return `
              <label class="fila" style="gap:10px;font-size:14px"><input type="checkbox" ${on ? 'checked' : ''} onchange="alternaCondicio('${s.visit}','${s.activity}','${at.key}')"> ${esc(at.label)}</label>` }).join('')}
          </div><p class="muted" style="margin-top:10px;font-size:12px">S'han de complir totes les marcades. La mateixa condició s'aplica a totes les visites on l'activitat és opcional.</p>`
          : '<p class="buit">Primer afegeix atributs per a proves opcionals al pas 1.</p>'}`
        : `<p class="eyebrow">Com funciona</p><p class="muted" style="margin-top:10px;font-size:14px;line-height:1.5">Clica una cel·la per canviar-la: X → O → – → X. Quan posis una O, aquí podràs triar la condició.</p>`}
      </section>
    </div>
    ${cartaD0()}`
}
// El D0 es tria aquí perquè ja hi ha visites i activitats definides
function cartaD0() {
  const visites = prot.visits.map((v) => [v.id, `${v.id} · ${v.name}`])
  return `<section class="card">
      <p class="eyebrow">Dia 0 (D0)</p>
      <p class="muted" style="margin-top:6px;font-size:13px">Les finestres de totes les visites es compten des d'aquest dia. Tria quina activitat el marca.</p>
      <div class="fila" style="gap:10px;margin-top:14px;font-size:15px">
        <select aria-label="Activitat del D0" onchange="prot.anchor.defined_by.activity=this.value;dibuixa()" style="${camp}"><option value="">Tria activitat</option>${opcionsActivitats(prot.anchor.defined_by.activity)}</select>
        <span>de la visita</span>
        <select aria-label="Visita del D0" onchange="prot.anchor.defined_by.visit=this.value;dibuixa()" style="${camp}"><option value="">Tria visita</option>${visites.map(([v, t]) => `<option value="${v}" ${v === prot.anchor.defined_by.visit ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
        <span>és el D0</span></div>
    </section>`
}
function cicle(v, a) {
  const seg = { X: 'O', O: '-', '-': 'X' }
  const i = prot.soa.findIndex((s) => s.visit === v && s.activity === a)
  const nou = seg[i >= 0 ? prot.soa[i].mode : '-']
  if (nou === '-') prot.soa.splice(i, 1)
  else if (i >= 0) prot.soa[i] = { visit: v, activity: a, mode: nou, ...(nou === 'O' ? { condition: condicioActual(a) } : {}) }
  else prot.soa.push({ visit: v, activity: a, mode: nou })
  celaOberta = nou === 'O' ? { visit: v, activity: a } : null
  dibuixa()
}
const condicioActual = (a) => prot.soa.find((s) => s.activity === a && s.mode === 'O' && s.condition)?.condition || ''
function alternaCondicio(v, a, key) {
  const s = prot.soa.find((x) => x.visit === v && x.activity === a)
  const ks = (s.condition || '').split('&&').map((k) => k.trim()).filter(Boolean)
  const k = ks.indexOf(key); k >= 0 ? ks.splice(k, 1) : ks.push(key)
  const expr = ks.join(' && ')
  prot.soa.filter((x) => x.activity === a && x.mode === 'O').forEach((x) => { x.condition = expr })
  dibuixa()
}

/* Pas 5 · Regles */
let nova = { type: 'order', before: '', after: '', a: '', b: '', activity: '', requires: '', relation: 'different_day', tots: true, visites: [] }
function pas5() {
  const COLOR = { window: 'fosc', anchor: '', order: '', needs_result: '', day_relation: '', condition: '' }
  const NOM = { window: 'Finestra', anchor: 'Dia 0', order: 'Ordre', needs_result: 'Resultat', day_relation: 'Dia', condition: 'Condició' }
  const derivades = prot.rules.filter((r) => ['window', 'anchor', 'condition'].includes(r.type))
  const editables = prot.rules.filter((r) => !['window', 'anchor', 'condition'].includes(r.type))
  return `
    <div class="graella-2" style="grid-template-columns:minmax(0,2fr) minmax(0,1fr)">
      <div style="display:flex;flex-direction:column;gap:16px">
        <section class="card">
          <p class="eyebrow">Afegir una regla</p>
          ${prot.activities.length ? constructorRegla() : '<p class="buit">Primer cal tenir activitats (pas 3).</p>'}
        </section>
        <section class="card">
          <p class="eyebrow">Regles del protocol · ${editables.length}</p>
          <div style="display:flex;flex-direction:column;gap:10px;margin-top:14px">
            ${editables.map((r) => `<div class="fila" style="gap:10px;flex-wrap:nowrap">
              <span class="chip" style="min-width:90px;justify-content:center">${NOM[r.type]}</span>
              <span style="flex:1;font-size:14px">${esc(r.text)}</span>
              <button class="btn rodo" aria-label="Treure la regla" onclick="treuRegla('${r.id}')">✕</button></div>`).join('') || '<p class="buit">Encara cap regla d\'ordre, resultat o dia.</p>'}
          </div>
        </section>
        <section class="card">
          <p class="eyebrow">Regles que surten dels passos anteriors · ${derivades.length}</p>
          <p class="muted" style="margin-top:6px;font-size:13px">Es canvien als passos 1, 2 i 4.</p>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:12px">
            ${derivades.map((r) => `<div class="fila" style="gap:10px;flex-wrap:nowrap"><span class="chip ${COLOR[r.type]}" style="min-width:90px;justify-content:center">${NOM[r.type]}</span><span style="font-size:14px">${esc(r.text)}</span></div>`).join('')}
          </div>
        </section>
      </div>
      <div style="display:flex;flex-direction:column;gap:16px">
        ${suggeriments().map((s) => `<section class="hero" style="padding:22px 24px"><p class="eyebrow">Suggeriment</p>
          <p style="margin-top:10px;font-size:15px;font-weight:700;line-height:1.4">${esc(s.text)}</p>
          <button class="btn fosc" style="margin-top:14px" onclick="${s.accio}">Afegir-la</button></section>`).join('')}
        <section class="card"><p class="eyebrow">Regles generals</p>
          <p class="muted" style="margin-top:10px;font-size:13px;line-height:1.5">Sense solapaments, només franges lliures, 10 min de preparació, trasllats entre edificis, ordre de visites i validació humana: les aplica el motor sempre, per a qualsevol estudi.</p></section>
      </div>
    </div>`
}
function constructorRegla() {
  const sel = (c, valor, extra = []) => `<select aria-label="${c}" onchange="nova.${c}=this.value" style="${camp};width:230px;max-width:100%"><option value="">Tria activitat…</option>${opcionsActivitats(valor, extra)}</select>`
  const frase = (t) => `<span class="chip gris" style="font-size:13px;min-height:34px">${t}</span>`
  const etiqueta = (n, t) => `<p style="margin:18px 0 8px;font-size:12px;font-weight:700;color:var(--text-suau)">${n} · ${t}</p>`
  let activitats = ''
  if (nova.type === 'order') activitats = `${sel('before', nova.before, [['*', 'Totes les altres']])}${frase('va abans de')}${sel('after', nova.after, [['*', 'Totes les altres']])}`
  if (nova.type === 'needs_result') activitats = `${sel('activity', nova.activity)}${frase('només es pot fer amb el resultat de')}${sel('requires', nova.requires)}`
  if (nova.type === 'day_relation') activitats = `${sel('a', nova.a)}<select aria-label="Relació" onchange="nova.relation=this.value" style="${camp}"><option value="different_day" ${nova.relation === 'different_day' ? 'selected' : ''}>en dies diferents de</option><option value="same_day" ${nova.relation === 'same_day' ? 'selected' : ''}>el mateix dia que</option></select>${sel('b', nova.b)}`
  const quan = nova.type === 'day_relation'
    ? `<p class="muted" style="font-size:13px">Aquesta regla s'aplica sempre, a totes les visites.</p>`
    : `<div class="fila" style="gap:8px">
        <button class="chip ${nova.tots ? 'fosc' : 'blanc'}" style="min-height:36px;padding:0 14px" aria-pressed="${nova.tots}" onclick="nova.tots=true;dibuixa()">Sempre (a totes les visites)</button>
        <button class="chip ${nova.tots ? 'blanc' : 'fosc'}" style="min-height:36px;padding:0 14px" aria-pressed="${!nova.tots}" onclick="nova.tots=false;dibuixa()">Només a algunes visites</button></div>
      ${nova.tots ? '' : `<div class="fila" style="gap:6px;margin-top:10px">${prot.visits.map((v) => `<button class="chip ${nova.visites.includes(v.id) ? 'fosc' : ''}" aria-pressed="${nova.visites.includes(v.id)}" onclick="alternaVisitaRegla('${v.id}')">${esc(v.id)}</button>`).join('') || '<span class="muted" style="font-size:13px">Primer afegeix visites (pas 2).</span>'}</div>`}`
  return `
    ${etiqueta(1, 'Tipus de regla')}
    <select aria-label="Tipus de regla" onchange="nova.type=this.value;dibuixa()" style="${camp};min-width:260px">
      <option value="order" ${nova.type === 'order' ? 'selected' : ''}>Ordre entre activitats</option>
      <option value="needs_result" ${nova.type === 'needs_result' ? 'selected' : ''}>Cal esperar un resultat</option>
      <option value="day_relation" ${nova.type === 'day_relation' ? 'selected' : ''}>Mateix dia o dies diferents</option>
    </select>
    ${etiqueta(2, 'Activitats')}
    <div class="fila" style="gap:8px;font-size:15px">${activitats}</div>
    ${etiqueta(3, 'Quan s\'aplica')}
    ${quan}
    <div class="fila" style="margin-top:20px;gap:12px"><button class="btn fosc" onclick="afegeixRegla()">Afegir la regla</button>
      <p id="errRegla" class="muted" style="font-size:12px">La finestra, el D0 i les condicions surten sols dels passos anteriors.</p></div>`
}
function alternaVisitaRegla(id) { const k = nova.visites.indexOf(id); k >= 0 ? nova.visites.splice(k, 1) : nova.visites.push(id); dibuixa() }
function afegeixRegla() {
  const triades = prot.visits.map((v) => v.id).filter((v) => nova.visites.includes(v))
  const err = (t) => { const e = document.getElementById('errRegla'); e.textContent = t; e.style.color = 'var(--vermell)' }
  if (nova.type !== 'day_relation' && !nova.tots && !triades.length) { err('Tria almenys una visita.'); return }
  const vis = nova.tots ? '*' : triades
  let r = null
  if (nova.type === 'order' && nova.before && nova.after && nova.before !== nova.after && !(nova.before === '*' && nova.after === '*')) r = { type: 'order', before: nova.before, after: nova.after, scope: 'same_visit', visits: vis }
  if (nova.type === 'needs_result' && nova.activity && nova.requires && nova.activity !== nova.requires) r = { type: 'needs_result', activity: nova.activity, requires: [nova.requires], visits: vis === '*' ? prot.visits.map((v) => v.id) : vis }
  if (nova.type === 'day_relation' && nova.a && nova.b && nova.a !== nova.b) r = { type: 'day_relation', a: nova.a, b: nova.b, relation: nova.relation }
  if (!r) { err('Tria dues activitats diferents abans d\'afegir la regla.'); return }
  r.id = 'R' + Date.now().toString(36)
  prot.rules.push(r)
  nova = { ...nova, before: '', after: '', a: '', b: '', activity: '', requires: '', visites: [] }
  dibuixa()
}
function treuRegla(id) { prot.rules = prot.rules.filter((r) => r.id !== id); dibuixa() }
// E04 · en editar un protocol ja publicat, si canvia el temps de resultat d'una activitat s'avisa de l'impacte
function canvisResultat() {
  if (param('mode') !== 'editar') return []
  return prot.activities.map((a) => ({ a, antic: D.protocol?.activities.find((x) => x.id === a.id)?.result_delay?.days ?? null, nou: a.result_delay?.days ?? null })).filter((x) => x.antic !== x.nou && D.protocol?.activities.some((y) => y.id === x.a.id))
}
function avisResultat(a) {
  const c = canvisResultat().find((x) => x.a.id === a.id); if (!c) return ''
  const n = D.participants?.items.length || 0
  if (!n) return ''
  return `<p class="avis taronja" style="margin-top:12px;font-size:13px;line-height:1.5">El resultat de ${esc(a.id)} passa de ${c.antic ?? 'sense temps'} a ${c.nou ?? 'sense temps'} dies. ${n} ${n === 1 ? 'participant pot tenir' : 'participants poden tenir'} cites posteriors que s'hauran de replanificar: en publicar el protocol et sortirà un avís a Avisos.</p>`
}
async function avisCanviResultat() {
  const canvis = canvisResultat(); if (!canvis.length) return
  if (EN_LINIA) {
    // Avís real: participants de l'estudi que encara no han acabat
    const actius = (D.participants?.items || []).filter((p) => !['withdrawn', 'finished', 'not_eligible'].includes(p.status)).map((p) => p.id)
    // Només s'avisa si hi ha participants amb cites futures pendents (si no, no hi ha res a replanificar)
    let ids = []
    try {
      const avui = D.meta?.today || new Date().toISOString().slice(0, 10)
      const futures = (await api('GET', `/appointments?from=${avui}&to=2999-12-31`)).items.filter((c) => c.status !== 'cancelled')
      const amb = new Set(futures.map((c) => c.participant_id))
      ids = actius.filter((p) => amb.has(p))
    } catch (e) { ids = actius }
    if (!ids.length) return
    try {
      await api('POST', '/alerts', { type: 'conflict', priority: 2, title: `Canvi de protocol: resultat de ${canvis.map((c) => c.a.id).join(', ')}`,
        cause: canvis.map((c) => `${c.a.name}: de ${c.antic ?? 'sense temps'} a ${c.nou ?? 'sense temps'} dies`).join(' · ') + '. Cal revisar les cites que depenen d\'aquest resultat.',
        participant_ids: ids, href: 'planificar.html?id=' + prot.study_id, accio: 'Replanificar' })
    } catch (e) { /* l'avís no és crític */ }
    return
  }
  demoAfegeixAlerta({ id: 'DM-E04', type: 'conflict', priority: 2, title: `Canvi de protocol: resultat de ${canvis.map((c) => c.a.id).join(', ')}`,
    cause: canvis.map((c) => `${c.a.name}: de ${c.antic ?? 'sense temps'} a ${c.nou ?? 'sense temps'} dies`).join(' · ') + '. Cal revisar les cites que depenen d\'aquest resultat.',
    resource_ids: [], participant_ids: (D.participants?.items || []).map((p) => p.id), proposal_id: null, created_at: (D.meta?.today || '2027-01-31') + 'T09:20', status: 'open',
    href: 'planificar.html?id=' + prot.study_id, accio: 'Replanificar' })
}

// Exemple: una activitat que surt a totes les visites i encara no és l'última → proposar-ho
function suggeriments() {
  const s = []
  prot.activities.forEach((a) => {
    const aTotes = prot.visits.length > 1 && prot.visits.every((v) => mode(v.id, a.id) !== '-')
    const jaUltima = prot.rules.some((r) => r.type === 'order' && r.before === '*' && r.after === a.id)
    if (aTotes && jaUltima === false && /tancament|cierre|closing/i.test(a.name)) s.push({ text: `${a.id} ${a.name} és a totes les visites. La vols marcar com a última activitat de cada visita?`, accio: `prot.rules.push({id:'R'+Date.now().toString(36),type:'order',before:'*',after:'${a.id}',scope:'same_visit',visits:'*'});dibuixa()` })
  })
  return s.slice(0, 2)
}

/* Pas 6 · Revisió */
function pas6() {
  // Amb l'API manen les comprovacions del backend; amb doble clic, les locals
  const checks = (EN_LINIA && servidor ? servidor.checks : comprova()).filter((c) => c.code !== 'test_route_pending')
  const errors = checks.filter((c) => c.level === 'error')
  return `
    <div class="graella-2" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1fr)">
      <section class="card">
        <p class="eyebrow">Comprovacions</p>
        <p style="margin-top:10px;font-size:24px;font-weight:300">${errors.length ? `Hi ha <b style="font-weight:800;color:var(--vermell)">${errors.length} ${errors.length === 1 ? 'error' : 'errors'}</b> per corregir` : 'El protocol és <b style="font-weight:800">coherent</b>'}</p>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:14px">
          ${checks.map((c) => `<div class="avis ${c.level === 'error' ? 'vermell' : 'taronja'}" style="padding:10px 14px"><span class="punt ${c.level === 'error' ? 'vermell' : 'taronja'}"></span><span style="font-size:14px">${esc(c.text)}</span></div>`).join('')}
          ${!checks.length ? '<p class="muted" style="font-size:14px">✓ Cap problema trobat: finestres, ordre, recursos i condicions quadren.</p>' : ''}
        </div>
      </section>
      <section class="card">
        <p class="eyebrow">Resum</p>
        ${[['Estudi', prot.name || '—'], ['Codi', prot.study_id || '—'], ['Versió', prot.version], ['Visites', prot.visits.length], ['Activitats', prot.activities.length], ['Activitats programades', prot.soa.length], ['Regles', prot.rules.length]].map(([l, v]) => `<div class="fila" style="justify-content:space-between;padding:9px 0;border-top:1px solid var(--linia);font-size:14px"><span class="muted">${l}</span><b>${esc(v)}</b></div>`).join('')}
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:16px">
          <button class="btn fosc" onclick="publica()" ${errors.length || enviant ? 'disabled' : ''} ${errors.length ? 'title="Corregeix els errors abans de guardar"' : ''}>${enviant ? 'Enviant…' : 'Guardar protocol (versió ' + esc(prot.version) + ')'}</button>
          <button class="btn" onclick="guardaEsborrany()" ${enviant ? 'disabled' : ''}>Guardar esborrany</button>
          <button class="btn" onclick="descarrega()">Descarregar el protocol (JSON)</button>
        </div>
        <p class="muted" style="margin-top:12px;font-size:12px;line-height:1.5"><b>Guardar</b> publica la versió ${esc(prot.version)}: l'estudi passa a actiu i surt a l'Inici. <b>Esborrany</b> el pots acabar més tard i només surt a Estudis.</p>
        ${publicat ? popupGuardat() : ''}
        ${!EN_LINIA ? '<p class="muted" style="margin-top:12px;font-size:12px">Obert amb doble clic: guardar és una simulació. Des de l\'API (make demo) es crea l\'estudi de veritat.</p>' : ''}
      </section>
    </div>`
}
// Pop-up en guardar (publicar) el protocol: missatge d'èxit i accés directe a afegir participants
function popupGuardat() {
  return `<div style="position:fixed;inset:0;background:rgba(20,20,40,.45);display:flex;align-items:center;justify-content:center;z-index:50" onclick="if(event.target===this){publicat=null;dibuixa()}">
    <div class="card" role="dialog" aria-modal="true" style="max-width:440px;width:calc(100% - 32px);text-align:center;padding:32px">
      <div style="width:56px;height:56px;border-radius:50%;background:var(--indigo,#3b3a9e);color:#fff;display:flex;align-items:center;justify-content:center;font-size:28px;margin:0 auto 16px">✓</div>
      <p style="font-size:22px;font-weight:700">Protocol guardat</p>
      <p class="muted" style="margin-top:8px;font-size:14px;line-height:1.5">La versió ${esc(publicat.version)} de ${esc(prot.name || prot.study_id)} s'ha guardat correctament. Ara ja hi pots afegir participants perquè el motor els planifiqui.</p>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:20px">
        <a class="btn fosc" href="participants.html?id=${encodeURIComponent(prot.study_id)}&afegir=1">Afegir participants</a>
        <a class="btn" href="estudis.html">Veure-ho a Estudis</a>
      </div>
    </div></div>`
}
/* ---------- API (només quan la pàgina s'obre des del backend) ---------- */
// Crea l'estudi si encara no existeix (409 = ja existeix, no passa res)
async function assegurEstudi() {
  try { await api('POST', '/studies', { id: prot.study_id, name: prot.name, sponsor: prot.sponsor || null }) }
  catch (e) { if (!/Ja existeix/.test(e.message)) throw e }
}
async function desaServidor(silenci) {
  if (!prot.study_id.trim() || !prot.name.trim()) { avisPas = "Posa nom i codi a l'estudi (pas 1) abans de desar."; dibuixa(); return false }
  enviant = true; if (!silenci) dibuixa()
  try {
    await assegurEstudi()
    const r = await api('POST', `/studies/${prot.study_id}/protocol/drafts`, prot)
    if (!silenci) avisPas = `Esborrany desat (${diaHora(r.saved_at)}). A Estudis hi surt com a esborrany; ${D.studies.items.find((x) => x.id === prot.study_id)?.status === 'active' ? 'la versió publicada no canvia fins que guardis el protocol.' : "a l'Inici no hi sortirà fins que guardis el protocol."}`
    return true
  } catch (e) { avisPas = `No s'ha pogut desar: ${esc(e.message)}`; return false }
  finally { enviant = false; dibuixa() }
}
// Comprovacions del backend (es criden en entrar al pas 6)
async function validaServidor() {
  if (!EN_LINIA || !prot.study_id.trim() || !prot.name.trim()) return
  try {
    await assegurEstudi()
    servidor = await api('POST', `/studies/${prot.study_id}/protocol/validate`, prot)
  } catch (e) { servidor = null; avisPas = `No s'han pogut fer les comprovacions al servidor: ${esc(e.message)}` }
  dibuixa()
}
// Guardar esborrany: amb l'API es desa al servidor; amb doble clic, al navegador
async function guardaEsborrany() {
  if (EN_LINIA) { await desaServidor(); return }
  guarda(); avisPas = "Esborrany guardat en aquest navegador. A Estudis hi sortirà com a esborrany; a l'Inici no."; dibuixa()
}
async function publica() {
  if (!EN_LINIA) { await avisCanviResultat() }
  if (!EN_LINIA) { publicat = { version: prot.version }; prot.status = 'published'; try { localStorage.removeItem(clauDesat()) } catch (e) { /* res */ } dibuixa(); return }
  if (!(await desaServidor(true))) return
  enviant = true; dibuixa()
  try {
    publicat = await api('POST', `/studies/${prot.study_id}/protocol/publish`, { version: prot.version })
    await avisCanviResultat()
    prot.status = 'published'
    try { localStorage.removeItem(clauDesat()) } catch (e) { /* res */ }
    avisPas = ''
  } catch (e) { avisPas = `No s'ha pogut publicar: ${esc(e.message)}` }
  finally { enviant = false; dibuixa() }
}
function descarrega() {
  const nom = `${(prot.study_id || 'protocol').toLowerCase()}_v${prot.version}.json`
  const blob = new Blob([JSON.stringify(prot, null, 2)], { type: 'application/json' })
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; a.click()
}

// Arrencada: carrega les dades (de dades.js o de l'API) i pinta
inicia(async () => {
  await carregaComuna()
  await carrega({ resource_groups: '/resource-groups' })
  if (EN_LINIA) { try { await carrega({ record_templates: '/record-templates' }) } catch (e) { /* sense plantilles: el registre farà servir l'automàtica */ } }
  if (EN_LINIA && param('mode') === 'duplicar' && baseClon()) await carrega({ protocol: '/studies/' + baseClon() + '/protocol' })
  lateral('estudis')
  preparaProtocol()
  dibuixa()
})


/* ---------- Vista de només lectura (Veure protocol) ---------- */
const NOM_REGLA = { window: 'Finestra', anchor: 'Dia 0', order: 'Ordre', needs_result: 'Resultat', day_relation: 'Dia', condition: 'Condició' }
function vistaProtocol() {
  const nomGrup = (id) => grups().find((g) => g.id === id)?.name || id
  const a = prot.anchor?.defined_by || {}
  const id = prot.study_id || param('id') || ''
  const fila = (l, v) => `<div class="fila" style="justify-content:space-between;padding:9px 0;border-top:1px solid var(--linia);font-size:14px"><span class="muted">${l}</span><b style="text-align:right">${esc(v)}</b></div>`
  const estil = { X: 'background:var(--marino);color:#fff', O: 'background:var(--bruma);color:var(--text)', '-': 'background:var(--fons);color:#8A90AD' }
  const botoEditar = `<a class="btn fosc" href="protocol.html?mode=editar&id=${encodeURIComponent(id)}">✎ Editar protocol</a>`
  return `
    ${tornar('estudis.html', 'Estudis')}
    <section class="hero fila" style="justify-content:space-between;align-items:flex-end;gap:24px">
      <div style="max-width:700px">
        <span class="chip blanc">Protocol v${esc(prot.version || '—')} · ${prot.status === 'draft' ? 'Esborrany' : 'Publicat'}</span>
        <p style="margin-top:18px;font-size:18px;font-weight:700">${esc(prot.name || id)}</p>
        <h1 class="titol" style="margin-top:4px;font-size:42px">El <b>protocol</b> de l'estudi</h1>
        <p class="muted" style="margin-top:12px;font-size:15px">Només lectura. Per canviar alguna cosa, clica «Editar protocol»: es guardarà com a versió nova.</p>
      </div>
      ${botoEditar}
    </section>
    <div class="graella-2" style="grid-template-columns:repeat(2,minmax(0,1fr))">
      <section class="card"><p class="eyebrow">L'estudi</p>
        ${fila('Codi', prot.study_id || '—')}${fila('Promotor', prot.sponsor || '—')}${fila('Versió', prot.version || '—')}
        ${fila('Dia 0 (D0)', a.activity ? `${a.activity} ${nomAct(a.activity)} de ${a.visit}` : 'Sense definir')}</section>
      <section class="card"><p class="eyebrow">Atributs per a proves opcionals</p>
        <div class="fila" style="gap:8px;margin-top:14px">${prot.participant_attributes.map((x) => `<span class="chip">${esc(x.label)}</span>`).join('') || '<p class="buit">Cap atribut.</p>'}</div></section>
    </div>
    <section class="card"><p class="eyebrow">Visites · ${prot.visits.length}</p>${linia(false)}</section>
    <section class="card desplaca"><p class="eyebrow">Activitats · ${prot.activities.length}</p>
      <table class="taula" style="margin-top:6px">
        <thead><tr><th>Activitat</th><th>Durada</th><th>Resultat</th><th>Equips de persones</th><th>Sales i equips tecnològics</th></tr></thead>
        <tbody>${prot.activities.map((x) => { const gs = x.resource_groups.map((g) => grups().find((q) => q.id === g) || { id: g, name: g }); return `<tr>
          <td><b>${esc(x.id)}</b> · ${esc(x.name)}</td><td>${x.duration_min} min</td>
          <td class="muted">${x.result_delay ? `${x.result_delay.days} ${x.result_delay.days === 1 ? 'dia' : 'dies'}` : '—'}</td>
          <td>${gs.filter(esEquip).map((g) => `<span class="chip">${esc(g.name)}</span>`).join(' ') || '—'}</td>
          <td>${gs.filter((g) => !esEquip(g)).map((g) => `<span class="chip">${esc(g.name)}</span>`).join(' ') || '—'}</td></tr>` }).join('')}</tbody>
      </table></section>
    <section class="card desplaca"><p class="eyebrow">Què es fa a cada visita</p>
      <table style="width:100%;border-collapse:separate;border-spacing:4px;margin-top:8px">
        <thead><tr><th class="muted" style="text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.1em">Activitat</th>${prot.visits.map((v) => `<th class="muted" style="font-size:11px;letter-spacing:.1em">${esc(v.id)}</th>`).join('')}</tr></thead>
        <tbody>${prot.activities.map((x) => `<tr><td style="padding:6px 8px;font-size:13px;white-space:nowrap"><b>${esc(x.id)}</b> · ${esc(x.name)}</td>
          ${prot.visits.map((v) => { const m = mode(v.id, x.id); return `<td style="padding:0"><div style="height:36px;min-width:40px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;${estil[m]}">${m === '-' ? '–' : m}</div></td>` }).join('')}</tr>`).join('')}</tbody>
      </table>
      <div class="fila" style="gap:16px;padding:12px 8px 0;font-size:12px;font-weight:600"><span><span class="chip fosc">X</span> obligatòria</span><span><span class="chip" style="background:var(--bruma)">O</span> opcional amb condició</span><span><span class="chip gris">–</span> no es fa</span></div></section>
    <section class="card"><p class="eyebrow">Regles · ${prot.rules.length}</p>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:12px">
        ${prot.rules.map((r) => `<div class="fila" style="gap:10px;flex-wrap:nowrap"><span class="chip ${r.type === 'window' ? 'fosc' : ''}" style="min-width:90px;justify-content:center">${NOM_REGLA[r.type] || r.type}</span><span style="font-size:14px">${esc(r.text || textRegla(r))}</span></div>`).join('') || '<p class="buit">Cap regla.</p>'}
      </div></section>
    <div class="card fila" style="justify-content:space-between;padding:16px 20px"><p class="muted" style="font-size:13px">Vista de només lectura.</p>${botoEditar}</div>`
}
