import { useEffect, useState } from 'react'
import t from './i18n/ca.json'
import { get } from './api.js'

export default function App() {
  const [studies, setStudies] = useState([])

  useEffect(() => {
    get('/studies').then((d) => setStudies(d.items ?? []))
  }, [])

  return (
    <main style={{ fontFamily: 'system-ui', padding: 24 }}>
      <h1>{t.app.name}</h1>
      <p>{t.app.tagline}</p>
      <h2>{t.nav.studies}</h2>
      <ul>
        {studies.map((s) => (
          <li key={s.id}>
            {s.name} · v{s.protocol_version} · {s.participants_total}
          </li>
        ))}
      </ul>
    </main>
  )
}
