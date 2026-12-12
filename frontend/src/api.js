// Punt únic d'accés a dades. Amb USE_MOCK = true llegeix public/mock/; després, la API real.
const USE_MOCK = true

const MOCK_FILES = {
  '/studies': 'studies.json',
  '/alerts': 'alerts.json',
  '/notifications': 'notifications.json',
}

export async function get(path, role = 'coord') {
  if (USE_MOCK && MOCK_FILES[path]) {
    const res = await fetch(`/mock/${MOCK_FILES[path]}`)
    return res.json()
  }
  const res = await fetch(`/api${path}`, { headers: { 'X-Role': role } })
  if (!res.ok) throw new Error(`${res.status} ${path}`)
  return res.json()
}
