// AssaigHub · assistent de protocol (pas a pas).
// Edita un protocol amb la mateixa forma que protocols/neuro-ruta-02_v2.1.json i en treu el JSON final.
// L'esborrany es guarda al navegador (localStorage) per no perdre'l en recarregar.
// Amb doble clic funciona amb les dades d'exemple; obert des de l'API (EN_LINIA), desa, valida i publica de veritat.

const PASSOS = ["Dades de l'estudi", 'Visites', 'Activitats', 'Què es fa a cada visita', 'Regles', 'Revisió']
const CLAU = 'assaighub_esborrany_protocol'
const grups = () => D.resource_groups?.items || []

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
function base() {
  const { _mock, ...p } = D.protocol || protocolBuit()
  return p
}
function preparaProtocol() {
  const mode = param('mode') || 'nou'
  if (mode === 'editar') { prot = copia(base()); return }
  let desat = null
  try { desat = JSON.parse(localStorage.getItem(CLAU)) } catch (e) { desat = null }
  if (desat && mode === 'nou') { prot = desat; avisPas = "He recuperat l'esborrany que tenies a mig fer." }
  else if (mode === 'duplicar') { prot = copia(base()); prot.study_id = ''; prot.name = prot.name + ' (còpia)'; prot.version = '1.0'; prot.status = 'draft' }
  else prot = protocolBuit()
}
// Només es desa l'esborrany d'un estudi nou; veure un protocol existent no el toca
function guarda() { if (param('mode') === 'editar') return; try { localStorage.setItem(CLAU, JSON.stringify(prot)) } catch (e) { /* sense localStorage: només es perd en recarregar */ } }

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
    else s.condition.split('&&').map((k) => k.trim()).filter((k) => !prot.participant_attributes.some((a) => a.key === k)).forEach((k) => err(`La condició de ${s.activity} fa servir «${k}», que no és cap atribut del participant.`))
  })
  const a = prot.anchor.defined_by
  if (!a.visit || !a.activity) err('Falta dir quina activitat defineix el D0 (pas 1).')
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
  regenera(); guarda()
  const titols = { nou: 'Nou <b>estudi</b>', duplicar: 'Nou estudi <b>a partir d\'un altre</b>', editar: `Protocol de <b>${esc(prot.name)}</b>` }
  pinta(`
    ${tornar('estudis.html', 'Estudis')}
    ${capcalera(`Assistent de protocol · pas ${pas} de 6`, titols[param('mode') || 'nou'], "El protocol és un input: el que defineixis aquí és exactament el que farà servir el motor.")}
    <nav class="fila" aria-label="Passos" style="gap:8px">
      ${PASSOS.map((t, i) => `<button class="chip ${pas === i + 1 ? 'fosc' : 'blanc'}" style="min-height:36px;padding:0 14px;font-size:13px" onclick="ves(${i + 1})">${i + 1} · ${t}</button>`).join('')}
    </nav>
    ${[pas1, pas2, pas3, pas4, pas5, pas6][pas - 1]()}
    ${avisPas ? `<p class="avis blau">${avisPas}</p>` : ''}
    <div class="card fila" style="justify-content:space-between;padding:16px 20px">
      <p class="muted" style="font-size:13px">${param('mode') === 'editar' ? 'Consulta (els canvis no es desen)' : 'Esborrany desat automàticament'} · ${prot.visits.length} visites · ${prot.activities.length} activitats · ${prot.rules.length} regles</p>
      <div class="fila">
        ${pas > 1 ? `<button class="btn" onclick="ves(${pas - 1})">← ${PASSOS[pas - 2]}</button>` : ''}
        ${pas < 6 ? `<button class="btn fosc" onclick="ves(${pas + 1})">Següent: ${PASSOS[pas]} →</button>` : ''}
      </div>
    </div>`)
}
function ves(n) { pas = n; avisPas = ''; dibuixa(); window.scrollTo(0, 0); if (n === 6) { servidor = null; validaServidor() } }

/* Pas 1 · Dades */
function pas1() {
  const visitesSoa = prot.visits.map((v) => [v.id, `${v.id} · ${v.name}`])
  return `
    <section class="card">
      <p class="eyebrow">Com vols començar?</p>
      <div class="fila" style="gap:8px;margin-top:12px">
        <a class="btn ${param('mode') !== 'duplicar' ? 'fosc' : ''}" href="protocol.html?mode=nou" onclick="localStorage.removeItem('${CLAU}')">Començar de zero</a>
        <a class="btn ${param('mode') === 'duplicar' ? 'fosc' : ''}" href="protocol.html?mode=duplicar">Duplicar NEURO-RUTA 02</a>
      </div>
      <p class="muted" style="margin-top:10px;font-size:13px">Duplicar un protocol existent és el més habitual: només cal canviar el que és diferent.</p>
    </section>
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
      <p class="eyebrow">Atributs del participant</p>
      <p class="muted" style="margin-top:6px;font-size:13px">Dades de cada participant que el protocol fa servir per decidir proves opcionals.</p>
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
    </section>
    <section class="card">
      <p class="eyebrow">Dia 0 (D0)</p>
      <p class="muted" style="margin-top:6px;font-size:13px">Les finestres de totes les visites es compten des d'aquest dia.</p>
      ${prot.visits.length && prot.activities.length ? `<div class="fila" style="gap:10px;margin-top:14px;font-size:15px">
        <select aria-label="Activitat del D0" onchange="prot.anchor.defined_by.activity=this.value;dibuixa()" style="${camp}"><option value="">Tria activitat</option>${opcionsActivitats(prot.anchor.defined_by.activity)}</select>
        <span>de la visita</span>
        <select aria-label="Visita del D0" onchange="prot.anchor.defined_by.visit=this.value;dibuixa()" style="${camp}"><option value="">Tria visita</option>${visitesSoa.map(([v, t]) => `<option value="${v}" ${v === prot.anchor.defined_by.visit ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
        <span>és el D0</span></div>`
      : '<p class="buit">Ho podràs triar quan hi hagi visites i activitats (passos 2 i 3).</p>'}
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
  const lo = Math.min(-5, ...vs.map((v) => v.window[0])), hi = Math.max(5, ...vs.map((v) => v.window[1]))
  const x = (d) => ((d - lo) / (hi - lo)) * 100
  return `
    <section class="card">
      <p class="eyebrow">Línia de temps</p>
      ${vs.length ? `<div style="position:relative;height:110px;margin-top:22px">
        <div style="position:absolute;left:0;right:0;top:44px;height:2px;background:var(--linia)"></div>
        ${vs.map((v) => `<div style="position:absolute;top:30px;left:${x(v.window[0])}%;width:${Math.max(x(v.window[1]) - x(v.window[0]), 1.2)}%">
          <div style="height:30px;border-radius:10px;background:${v.window[0] > v.window[1] ? 'var(--vermell)' : 'var(--indigo)'}"></div>
          <p style="margin-top:10px;font-size:13px;font-weight:800;white-space:nowrap">${esc(v.id)}</p>
          <p class="muted" style="font-size:11px;white-space:nowrap">D0${signe(v.window[0])}…${signe(v.window[1])}</p></div>`).join('')}
        <div style="position:absolute;left:${x(0)}%;top:14px;height:62px;border-left:2px dashed var(--marino)"></div>
        <span class="chip fosc" style="position:absolute;left:${x(0)}%;top:-6px;transform:translateX(-50%);padding:2px 8px;font-size:11px">D0</span>
      </div>` : '<p class="buit">Afegeix la primera visita a sota.</p>'}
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
      <p class="muted" style="margin-top:10px;font-size:12px">Els dies es compten respecte al D0: −28 vol dir 28 dies abans.</p>
    </section>`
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
        <p style="margin-top:14px;font-size:12px;font-weight:700;color:var(--text-suau)">Recursos que necessita alhora</p>
        <div class="fila" style="gap:6px;margin-top:8px">
          ${grups().map((g) => { const on = a.resource_groups.includes(g.id); return `<button class="chip ${on ? 'fosc' : ''}" aria-pressed="${on}" onclick="alternaGrup(${i},'${g.id}')">${esc(g.name)}</button>` }).join('')}
        </div>
      </section>`).join('')}
    </div>
    <section class="card fila" style="gap:10px">
      <input id="novaActivitat" aria-label="Nova activitat" placeholder="Nom de la nova activitat (ex.: Visita neurològica)" style="${camp};flex:1 1 320px">
      <button class="btn fosc" onclick="afegeixActivitat()">+ Afegir activitat</button>
    </section>`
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
          : '<p class="buit">Primer afegeix atributs del participant al pas 1.</p>'}`
        : `<p class="eyebrow">Com funciona</p><p class="muted" style="margin-top:10px;font-size:14px;line-height:1.5">Clica una cel·la per canviar-la: X → O → – → X. Quan posis una O, aquí podràs triar la condició.</p>`}
      </section>
    </div>`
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
let nova = { type: 'order', before: '', after: '', a: '', b: '', activity: '', requires: '', relation: 'different_day', visites: '*' }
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
  const sel = (camp_, valor, extra = []) => `<select aria-label="${camp_}" onchange="nova.${camp_}=this.value" style="${camp}"><option value="">Tria…</option>${opcionsActivitats(valor, extra)}</select>`
  const visites = `<select aria-label="Visites" onchange="nova.visites=this.value" style="${camp}"><option value="*">a cada visita</option>${prot.visits.map((v) => `<option value="${v.id}" ${nova.visites === v.id ? 'selected' : ''}>només a ${esc(v.id)}</option>`).join('')}</select>`
  let cos = ''
  if (nova.type === 'order') cos = `${sel('before', nova.before, [['*', 'Totes les altres']])}<span>abans de</span>${sel('after', nova.after, [['*', 'totes les altres']])}${visites}`
  if (nova.type === 'needs_result') cos = `${sel('activity', nova.activity)}<span>només amb el resultat de</span>${sel('requires', nova.requires)}${visites}`
  if (nova.type === 'day_relation') cos = `${sel('a', nova.a)}<span>i</span>${sel('b', nova.b)}<select aria-label="Relació" onchange="nova.relation=this.value" style="${camp}"><option value="different_day" ${nova.relation === 'different_day' ? 'selected' : ''}>en dies diferents</option><option value="same_day" ${nova.relation === 'same_day' ? 'selected' : ''}>el mateix dia</option></select>`
  return `<div class="fila" style="gap:8px;margin-top:14px;font-size:15px">
      <select aria-label="Tipus de regla" onchange="nova.type=this.value;dibuixa()" style="${camp}">
        <option value="order" ${nova.type === 'order' ? 'selected' : ''}>Ordre</option>
        <option value="needs_result" ${nova.type === 'needs_result' ? 'selected' : ''}>Requereix resultat</option>
        <option value="day_relation" ${nova.type === 'day_relation' ? 'selected' : ''}>Mateix o diferent dia</option>
      </select>${cos}
      <button class="btn fosc" onclick="afegeixRegla()">Afegir</button></div>
    <p id="errRegla" class="muted" style="margin-top:8px;font-size:12px">La finestra, el D0 i les condicions no s'afegeixen aquí: surten sols dels passos anteriors.</p>`
}
function afegeixRegla() {
  const vis = nova.visites === '*' ? '*' : [nova.visites]
  let r = null
  if (nova.type === 'order' && nova.before && nova.after && nova.before !== nova.after && !(nova.before === '*' && nova.after === '*')) r = { type: 'order', before: nova.before, after: nova.after, scope: 'same_visit', visits: vis }
  if (nova.type === 'needs_result' && nova.activity && nova.requires && nova.activity !== nova.requires) r = { type: 'needs_result', activity: nova.activity, requires: [nova.requires], visits: vis === '*' ? prot.visits.map((v) => v.id) : vis }
  if (nova.type === 'day_relation' && nova.a && nova.b && nova.a !== nova.b) r = { type: 'day_relation', a: nova.a, b: nova.b, relation: nova.relation }
  if (!r) { const e = document.getElementById('errRegla'); e.textContent = 'Tria dues activitats diferents abans d\'afegir la regla.'; e.style.color = 'var(--vermell)'; return }
  r.id = 'R' + Date.now().toString(36)
  prot.rules.push(r)
  nova = { ...nova, before: '', after: '', a: '', b: '', activity: '', requires: '' }
  dibuixa()
}
function treuRegla(id) { prot.rules = prot.rules.filter((r) => r.id !== id); dibuixa() }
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
  const checks = EN_LINIA && servidor ? servidor.checks : comprova()
  const errors = checks.filter((c) => c.level === 'error')
  const ruta = EN_LINIA ? servidor?.test_route : D.protocol_validate_ok?.test_route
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
          <button class="btn fosc" onclick="publica()" ${errors.length || enviant ? 'disabled' : ''} ${errors.length ? 'title="Corregeix els errors abans de publicar"' : ''}>${enviant ? 'Enviant…' : 'Publicar versió ' + esc(prot.version)}</button>
          ${EN_LINIA ? `<button class="btn" onclick="desaServidor()" ${enviant ? 'disabled' : ''}>Desar esborrany a AssaigHub</button>` : ''}
          <button class="btn" onclick="descarrega()">Descarregar el protocol (JSON)</button>
        </div>
        ${publicat ? `<div class="avis blau" style="margin-top:12px"><p>Versió ${esc(publicat.version)} publicada. A partir d'ara el motor ja pot planificar aquest estudi.</p>${EN_LINIA ? '<a class="btn fosc" href="estudis.html">Veure-ho a Estudis</a>' : ''}</div>` : ''}
        ${!EN_LINIA ? '<p class="muted" style="margin-top:12px;font-size:12px">Obert amb doble clic: publicar és una simulació. Des de l\'API (make demo) es crea l\'estudi de veritat.</p>' : ''}
      </section>
    </div>
    ${!errors.length && ruta ? `<section class="card">
      <div class="fila" style="justify-content:space-between"><p class="eyebrow">Ruta de prova amb un participant fictici</p><span class="chip exemple">Exemple del motor</span></div>
      <p class="muted" style="margin-top:6px;font-size:13px">Abans de publicar, el motor intenta planificar un participant inventat per veure que el protocol es pot complir.</p>
      <div class="fila" style="gap:8px;margin-top:14px">
        ${ruta.appointments.slice(0, 12).map((c) => `<div class="cita" style="min-width:150px"><p class="hora">${dia(c.date)} · ${c.start}</p><p class="nom">${esc(c.activity_name)}</p><p class="lloc">${c.visit_id} · ${esc(c.location.room)}</p></div>`).join('')}
      </div>
    </section>` : ''}`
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
    if (!silenci) avisPas = `Esborrany desat a AssaigHub (${diaHora(r.saved_at)}).`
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
async function publica() {
  if (!EN_LINIA) { publicat = { version: prot.version }; prot.status = 'published'; dibuixa(); return }
  if (!(await desaServidor(true))) return
  enviant = true; dibuixa()
  try {
    publicat = await api('POST', `/studies/${prot.study_id}/protocol/publish`, { version: prot.version })
    prot.status = 'published'
    try { localStorage.removeItem(CLAU) } catch (e) { /* res */ }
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
  lateral('estudis')
  preparaProtocol()
  dibuixa()
})
