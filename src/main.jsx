import { render } from 'preact'
import { useState, useEffect } from 'preact/hooks'
import './style.css'
import { route } from './nav.js'
import { Home } from './home.jsx'
import { NewChallenge } from './new.jsx'
import { RecordScreen } from './record.jsx'
import { Detail } from './detail.jsx'
import { EditScreen, MarkPicker, UnitPicker } from './edit.jsx'
import { challenges, records } from './store.js'
import { Complete, freshlyDone, openComplete } from './complete.jsx'
import { Fame } from './badges.jsx'
import { Crew, LookPicker } from './crewui.jsx'

function App() {
  const [msg, setMsg] = useState(null)
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(null), msg.actions ? 7000 : 2400)
    const hide = () => document.hidden && msg.onClose?.()
    document.addEventListener('visibilitychange', hide)
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', hide); msg.onClose?.() }
  }, [msg])
  const toast = (m) => setMsg(m)
  // 버튼이 있는 알림은 다른 화면으로 가면 닫는다 (그 화면의 아래 버튼을 가리지 않게)
  useEffect(() => { setMsg((m) => (m?.actions ? null : m)) }, [route.value])
  const r = route.value.split('/')
  // 100번을 막 채우면 축하 화면으로. 기록 화면은 저장하고 스스로 닫힌 다음에, +1 알림이 떠 있으면(0.5번으로 바꿀 수 있으니) 닫힌 다음에 넘어간다
  useEffect(() => { if (msg?.actions || r[0] === 'rec' || r[0] === 'done') return; const c = freshlyDone(); if (c) openComplete(c) }, [route.value, challenges.value, records.value, msg])
  let screen
  if (r[0] === 'new') screen = <NewChallenge />
  else if (r[0] === 'c') screen = <Detail cid={r[1]} toast={toast} key={r[1]} />
  else if (r[0] === 'edit') screen = <EditScreen cid={r[1]} key={r[1]} />
  else if (r[0] === 'rec') screen = <RecordScreen cid={r[1]} rid={r[2]} toast={toast} key={route.value} />
  else if (r[0] === 'crew') screen = <Crew toast={toast} />
  else if (r[0] === 'badges') screen = <Fame tab={r[1]} toast={toast} />
  else if (r[0] === 'done') screen = <Complete cid={r[1]} toast={toast} key={r[1]} />
  // 자동 QA 전용: 서버 없이 고르기 창만 띄운다
  else if (r[0] === 'qa-unit') screen = <div class="screen"><div class="page" style="padding-top:24px"><UnitPicker c={{ name: '영어 원서 읽기', unit: '쪽', rule: '10쪽 이상' }} onDone={() => {}} /></div></div>
  else if (r[0] === 'qa-mark') screen = <div class="screen"><div class="page" style="padding-top:24px"><MarkPicker c={{ shape: 'tri', color: 'yellow' }} onDone={() => {}} /></div></div>
  else if (r[0] === 'qa-look') screen = <div class="screen"><div class="page" style="padding-top:24px"><LookPicker uid="me" onDone={() => {}}
    members={[{ uid: 'me', name: '나', look: 'rc' }, { uid: 'a', name: '지윤', look: 'bs' }, { uid: 'b', name: '민수', look: 'yt' }, { uid: 'c', name: '현영', look: 'kc' }]} /></div></div>
  else screen = <Home toast={toast} />
  return <>{screen}{msg && !msg.actions && <div class="toast" role="status">{msg}</div>}
    {msg?.actions && <div class="toast ask" role="status">
      <div style="font-size:16px">{msg.text}</div>
      <div class="t13" style="font-weight:400;margin-top:4px">{msg.sub}</div>
      <div class="row" style="gap:8px;margin-top:12px">{msg.actions.map(([label, run]) => <button onClick={run}>{label}</button>)}</div>
    </div>}
  </>
}
render(<App />, document.getElementById('app'))
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {})
