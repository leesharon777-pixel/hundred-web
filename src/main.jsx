import { render } from 'preact'
import { useState, useEffect } from 'preact/hooks'
import './style.css'
import { route } from './nav.js'
import { Home } from './home.jsx'
import { NewChallenge } from './new.jsx'
import { RecordScreen } from './record.jsx'
import { Detail } from './detail.jsx'
import { Crew } from './crewui.jsx'

function App() {
  const [msg, setMsg] = useState(null)
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 2400); return () => clearTimeout(t) }, [msg])
  const toast = (m) => setMsg(m)
  const r = route.value.split('/')
  let screen
  if (r[0] === 'new') screen = <NewChallenge />
  else if (r[0] === 'c') screen = <Detail cid={r[1]} key={r[1]} />
  else if (r[0] === 'rec') screen = <RecordScreen cid={r[1]} rid={r[2]} toast={toast} key={route.value} />
  else if (r[0] === 'crew') screen = <Crew toast={toast} />
  else screen = <Home toast={toast} />
  return <>{screen}{msg && <div class="toast" role="status">{msg}</div>}</>
}
render(<App />, document.getElementById('app'))
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {})
