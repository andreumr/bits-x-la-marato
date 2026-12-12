// Punt únic d'accés a dades. Formes: docs/contracte-api.md.
// Amb USE_MOCK = true, cada crida llegeix un JSON de public/mock/; amb false, crida la API real (/api/...).
// Es pot passar a false crida a crida: si una ruta no té mock, va sempre a la API.
const USE_MOCK = true

let role = localStorage.getItem('role') || 'coord'
export const getRole = () => role
export function setRole(r) {
  role = r
  localStorage.setItem('role', r)
}

// [mètode, patró de ruta (sense query), fitxer de mock]
const MOCKS = [
  ['GET', /^\/meta$/, 'meta.json'],
  ['GET', /^\/studies$/, 'studies.json'],
  ['POST', /^\/studies$/, 'study_created.json'],
  ['GET', /^\/studies\/[^/]+\/protocol$/, 'protocol.json'],
  ['GET', /^\/resource-groups$/, 'resource_groups.json'],
  ['POST', /^\/studies\/[^/]+\/protocol\/drafts$/, 'protocol_draft_saved.json'],
  ['POST', /^\/studies\/[^/]+\/protocol\/validate$/, 'protocol_validate_ok.json'], // o protocol_validate_errors.json
  ['POST', /^\/studies\/[^/]+\/protocol\/publish$/, 'protocol_published.json'],
  ['GET', /^\/studies\/[^/]+\/participants$/, 'participants.json'],
  ['POST', /^\/studies\/[^/]+\/plan$/, 'proposal_plan.json'],
  ['GET', /^\/participants\/P001$/, () => (role.startsWith('participant:') ? 'participant_P001_self.json' : 'participant_P001.json')],
  ['GET', /^\/appointments$/, 'appointments_week.json'],
  ['GET', /^\/resources$/, 'resources.json'],
  ['GET', /^\/resources\/calendar$/, 'resources_calendar.json'],
  ['PUT', /^\/resources\/[^/]+\/slots$/, (q) => (q.get('dry_run') === 'true' ? 'slots_dry_run.json' : 'slots_saved.json')],
  ['POST', /^\/incidents$/, (q, body) => (body?.type === 'BLOCK_GROUP' ? 'incident_E06_created.json' : 'incident_E01_created.json')],
  ['GET', /^\/proposals$/, 'proposals_pending.json'],
  ['GET', /^\/proposals\/(PR-01[234])$/, (q, body, m) => `proposal_${m[1]}.json`],
  ['POST', /^\/proposals\/[^/]+\/approve$/, 'proposal_approved.json'],
  ['POST', /^\/proposals\/[^/]+\/reject$/, 'proposal_rejected.json'],
  ['GET', /^\/alerts$/, 'alerts.json'],
  ['GET', /^\/requests$/, 'requests.json'],
  ['POST', /^\/requests$/, 'request_created.json'],
  ['GET', /^\/changelog$/, 'changelog.json'],
  ['GET', /^\/notifications$/, 'notifications.json'],
]

function findMock(method, path, body) {
  const [p, qs = ''] = path.split('?')
  const query = new URLSearchParams(qs)
  for (const [m, re, file] of MOCKS) {
    const match = m === method && p.match(re)
    if (match) return typeof file === 'function' ? file(query, body, match) : file
  }
  return null
}

async function request(method, path, body) {
  const mock = USE_MOCK && findMock(method, path, body)
  if (mock) {
    const res = await fetch(`/mock/${mock}`)
    return res.json()
  }
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'X-Role': role, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw Object.assign(new Error(data?.error?.message || `${res.status} ${path}`), { status: res.status, data })
  return data
}

export const get = (path) => request('GET', path)
export const post = (path, body = {}) => request('POST', path, body)
export const put = (path, body = {}) => request('PUT', path, body)
