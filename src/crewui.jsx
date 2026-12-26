import { useState, useEffect } from 'preact/hooks'
import { challenges, setPref, prefs, isoDay, fmt } from './store.js'
import {
  LOOKS, look, CHEERS, CHEERS_NOT, me, signIn, roomId, rooms, setRoom, dropRoom, myName, myLook, myFace, updateCode, shared, setShared, sharedFor, createRoom, preview, join, leave, watchRoom, watchMembers,
  watchPosts, syncMe, addPost, removePost, MAX_ROOMS,
} from './crew.js'
import { TopBar, Dots, Sheet, col } from './ui.jsx'
import { back } from './nav.js'

/** 방에서 쓰는 캐릭터. 오늘 도장 찍은 친구는 모자를 쓴다 */
/** 표정. 좌표는 60×60 몸 기준이고 안드로이드·시안과 같다 */
export const FACES = [['smile', '웃음'], ['joy', '신남'], ['sleepy', '졸림'], ['brave', '씩씩'], ['wink', '윙크']]
export const faceName = (id) => (FACES.find((f) => f[0] === id) || FACES[0])[1]
function Face({ f, ey, c }) {
  const ln = (x1, y1, x2, y2) => <path d={`M${x1} ${y1} L${x2} ${y2}`} stroke={c} stroke-width="2.4" stroke-linecap="round" />
  const dot = (x) => <circle cx={x} cy={ey} r="2.6" fill={c} />
  const happy = (x) => <path d={`M${x - 3.5} ${ey + 1.5} q3.5 -5 7 0`} fill="none" stroke={c} stroke-width="2.4" stroke-linecap="round" />
  const smile = <path d={`M25 ${ey + 5} q5 4.5 10 0`} fill="none" stroke={c} stroke-width="2.2" stroke-linecap="round" />
  if (f === 'joy') return <>{happy(24)}{happy(36)}<path d={`M24.5 ${ey + 5} h11 q0 6 -5.5 6 q-5.5 0 -5.5 -6 z`} fill={c} /></>
  if (f === 'sleepy') return <>{ln(21, ey, 27, ey)}{ln(33, ey, 39, ey)}<circle cx="30" cy={ey + 7} r="2.2" fill="none" stroke={c} stroke-width="2" /></>
  if (f === 'brave') return <>{dot(24)}{dot(36)}{ln(20.5, ey - 6, 27, ey - 4)}{ln(39.5, ey - 6, 33, ey - 4)}{ln(26, ey + 7, 34, ey + 7)}</>
  if (f === 'wink') return <>{dot(24)}{happy(36)}{smile}</>
  return <>{dot(24)}{dot(36)}{smile}</>
}

export function Figure({ id, size = 56, hat = false, face = 'smile', dim = false }) {
  const l = look(id); const f = col(l.color)
  // 파란색·검정색 몸은 눈과 입을 밝게 해야 잘 보인다
  const c = l.color === 'black' || l.color === 'blue' ? '#F2EFE8' : '#111'
  const ey = l.kind === 'tri' ? 40 : 27; const top = l.kind === 'square' ? 9 : 4
  return (
    <svg width={size} height={size * 82 / 60} viewBox="0 -18 60 82" style={`overflow:visible${dim ? ';opacity:.3' : ''}`} aria-hidden="true">
      <ellipse cx="30" cy="59" rx="24" ry="4" fill="#111" opacity=".18" />
      {l.kind === 'square' ? <rect x="7" y="9" width="46" height="46" fill={f} stroke="#111" stroke-width="3" />
        : l.kind === 'tri' ? <polygon points="30,4 58,56 2,56" fill={f} stroke="#111" stroke-width="3" stroke-linejoin="round" />
          : <circle cx="30" cy="30" r="26" fill={f} stroke="#111" stroke-width="3" />}
      <Face f={face} ey={ey} c={c} />
      {hat && <g transform={`translate(2 ${top - 19})`}>
        <rect x="16" y="14" width="24" height="5" fill="#111" /><rect x="20" y="0" width="16" height="15" fill="#111" /><rect x="20" y="9" width="16" height="3" fill="#E23D28" />
      </g>}
    </svg>
  )
}

export function Crew({ toast }) {
  const [joining, setJoining] = useState(0)
  useEffect(() => setJoining(0), [roomId.value])
  if (roomId.value) return <Room key={roomId.value} toast={toast} />
  if (!rooms.value.length) return <Join />
  if (joining) return <Join start={joining === 1 ? 2 : 1} making0={joining === 1} onExit={() => setJoining(0)} />
  return <RoomList onMake={() => setJoining(1)} onCode={() => setJoining(2)} />
}

/* ───────── 내 친구 방 목록 ───────── */
function RoomList({ onMake, onCode }) {
  const full = rooms.value.length >= MAX_ROOMS
  useEffect(() => { signIn().catch(() => {}) }, [])
  return (
    <div class="screen">
      <div class="deco" style="right:-60px;top:-50px;width:170px;height:170px;border-radius:50%;background:var(--yellow)" />
      <div class="layer">
        <TopBar onBack={back} title="내 친구 방" />
        <div class="page scroll">
          <p class="t14 soft" style="line-height:1.6;margin:4px 0 0">도장은 모든 방에 같이 찍혀요.<br />방마다 보여 줄 도전은 따로 고를 수 있어요.</p>
          <div style={`display:flex;flex-direction:column;gap:14px;margin-top:20px;padding-bottom:${full ? 250 : 180}px`}>{rooms.value.map((rid) => <RoomCard rid={rid} key={rid} />)}</div>
        </div>
      </div>
      <div class="bottom" style="display:flex;flex-direction:column;gap:12px">
        {full && <div class="t13 soft" style="text-align:center">방은 {MAX_ROOMS}개까지 들어갈 수 있어요. 하나를 나가면 새로 들어갈 수 있어요.</div>}
        <button class="btn" disabled={full} onClick={onMake}>방 만들기</button>
        <button class="btn white" disabled={full} onClick={onCode}>초대 코드로 들어가기</button>
      </div>
    </div>
  )
}

function RoomCard({ rid }) {
  const [room, setR] = useState(null); const [members, setM] = useState([]); const [posts, setP] = useState([])
  useEffect(() => { const a = watchRoom(rid, setR); const b = watchMembers(rid, setM); const c = watchPosts(rid, setP); return () => { a(); b(); c() } }, [rid])
  const uid = me.value
  const stampedN = members.filter((m) => m.stampDay === isoDay()).length
  const cheers = posts.filter((p) => p.type === 'cheer' && p.to === uid && Date.now() - p.at < 864e5).length
  const mine = members.find((m) => m.uid === uid)?.challenges || []
  return (
    <button class="card shadow" style="padding:16px;text-align:left;width:100%" onClick={() => setRoom(rid)}>
      <div class="row" style="gap:8px">
        <span class="h" style="font-size:22px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{room?.name || (room === null ? '사라진 방' : '')}</span>
        {cheers > 0 && <span class="t12 b" style="color:#fff;background:var(--red);border-radius:9px;padding:1px 7px">응원 {cheers}</span>}
        <span style="flex:1" /><span class="t12">{members.length}명</span>
        <svg width="10" height="16" viewBox="0 0 10 16"><path d="M2 2l6 6-6 6" fill="none" stroke="#111" stroke-width="2.5" /></svg>
      </div>
      <div class="row" style="margin-top:10px">
        <span class="row" style="gap:0">{members.slice(0, 6).map((m) => <span style="margin-right:-4px"><Figure id={m.look} face={m.face} size={20} hat={m.stampDay === isoDay()} /></span>)}</span>
        <span style="flex:1" />
        {stampedN > 0 ? <span class="t12 b" style="background:var(--yellow);border:1.5px solid #111;padding:0 6px">오늘 {stampedN}명 찍음</span> : <span class="t12 muted">아직 아무도 안 찍었어요</span>}
      </div>
      <div class="t12 soft" style="margin-top:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{mine.length ? '내가 공개한 도전: ' + mine.map((c) => c.name).join(', ') : '공개한 도전이 없어요'}</div>
    </button>
  )
}

/* ───────── 방 만들기, 들어가기 ───────── */
function Join({ start = 0, making0 = false, onExit }) {
  const [step, setStep] = useState(start)
  const [making, setMaking] = useState(making0)
  const [code, setCode] = useState('')
  const [found, setFound] = useState(null)
  const [name, setName] = useState(myName())
  const [roomName, setRoomName] = useState('')
  const [lk, setLk] = useState(myLook())
  const actives = challenges.value.filter((c) => c.status === 'active')
  const [picked, setPicked] = useState(new Set(actives.map((c) => c.id)))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)

  useEffect(() => {
    const c = code.toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (c.length !== 6) { setFound(null); return }
    let live = true
    preview(c).then((p) => live && setFound(p)).catch(() => live && setErr('연결이 잘 안 돼요. 인터넷을 확인해 주세요.'))
    return () => { live = false }
  }, [code])
  const taken = new Set(found?.looks || [])
  useEffect(() => { if (taken.has(lk)) setLk(LOOKS.find((l) => !taken.has(l.id))?.id || 'rc') }, [found])

  const finish = async () => {
    setBusy(true); setErr(null)
    setPref('crewName', name.trim()); setPref('crewLook', lk)
    try {
      const m = { name: name.trim(), look: lk, stampDay: '' }
      const id = making ? await createRoom(roomName.trim(), m) : (await join(found, m), found.roomId)
      setShared(id, picked); setRoom(id); syncMe()
    } catch { setErr('연결이 잘 안 돼요. 인터넷을 확인하고 다시 눌러 주세요.') }
    setBusy(false)
  }
  const dots = step > 0 && <div class="row" style="gap:6px" aria-label={`${step}/3단계`}>{[1, 2, 3].map((i) => <div style={`width:${i === step ? 24 : 10}px;height:10px;border-radius:5px;border:1.5px solid #111;background:${i <= step ? '#111' : 'transparent'}`} />)}</div>

  return (
    <div class="screen">
      <TopBar onBack={() => (step === start && onExit ? onExit() : step > 0 ? setStep(step === 2 && making ? 0 : step - 1) : back())} right={dots} />
      {step === 0 && <div class="page" style="padding-top:24px">
        <div style="position:relative;height:190px" aria-hidden="true">
          <svg style="position:absolute;left:0;right:0;bottom:0" width="100%" height="80" viewBox="0 0 342 80" preserveAspectRatio="none">
            <ellipse cx="171" cy="44" rx="166" ry="32" fill="#E23D28" stroke="#111" stroke-width="3" />
            <ellipse cx="171" cy="44" rx="122" ry="21" fill="none" stroke="#F2EFE8" stroke-width="2" stroke-dasharray="4 5" />
          </svg>
          <div class="row" style="position:absolute;left:0;right:0;bottom:30px;justify-content:center;gap:14px;align-items:flex-end">
            {['rc', 'bs', 'yt', 'kc'].map((id) => <Figure id={id} size={58} />)}
          </div>
        </div>
        <h1 class="h" style="font-size:32px;text-align:center;margin-top:32px">친구랑 같이<br />100번을 채워요</h1>
        <p class="t14 soft" style="text-align:center;line-height:1.6;margin:12px 0 0">작은 방을 만들어 친구를 부르면,<br />서로 도장 찍는 걸 보고 응원할 수 있어요.</p>
        <div style="display:flex;flex-direction:column;gap:12px;margin-top:28px">
          <button class="btn" onClick={() => { setMaking(true); setStep(2) }}>방 만들기</button>
          <button class="btn white" onClick={() => { setMaking(false); setStep(1) }}>초대 코드로 들어가기</button>
        </div>
      </div>}

      {step === 1 && <div class="page scroll" style="padding-top:16px">
        <h1 class="h" style="font-size:28px">친구에게 받은<br />초대 코드를 넣어 주세요</h1>
        <input class="field h" style="margin-top:28px;height:76px;text-align:center;font-size:36px;letter-spacing:.14em;box-shadow:4px 4px 0 #111" maxLength={7} autocapitalize="characters" autocomplete="off"
          value={code} onInput={(e) => setCode(e.currentTarget.value.toUpperCase())} aria-label="초대 코드" />
        {found && <div class="card" style="margin-top:20px;padding:14px 16px;background:var(--yellow)">
          <div class="h" style="font-size:19px">{found.name}</div>
          <div class="t12" style="margin-top:2px">{found.names.join(', ')}{found.names.length ? '이 있어요' : ''}</div>
        </div>}
        {code.replace(/[^A-Z0-9]/gi, '').length === 6 && !found && <div class="t13 soft" style="margin-top:16px">그런 방을 찾지 못했어요. 코드를 다시 확인해 주세요.</div>}
      </div>}

      {step === 2 && <div class="page scroll" style="padding-top:16px">
        <h1 class="h" style="font-size:28px">{making ? '방 이름과 내 모양을' : '방에서 쓸 이름과'}<br />{making ? '정해 주세요' : '모양을 골라 주세요'}</h1>
        <p class="t14 soft" style="margin:10px 0 0">따로 가입하지 않아도 돼요.</p>
        {making && <><div class="label" style="margin-top:20px">방 이름</div><input class="field" style="margin-top:8px" value={roomName} maxLength={16} placeholder="예: 새벽 루틴 모임" onInput={(e) => setRoomName(e.currentTarget.value)} /></>}
        <div class="label" style="margin-top:20px">방에서 쓸 이름</div>
        <input class="field" style="margin-top:8px" value={name} maxLength={8} placeholder="예: 샤론" onInput={(e) => setName(e.currentTarget.value)} />
        <div class="label" style="margin-top:20px">모양</div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:8px">
          {LOOKS.map((l) => {
            const t = taken.has(l.id); const on = lk === l.id
            return <button disabled={t} aria-label={l.label} onClick={() => setLk(l.id)} style={`height:84px;border:${on ? 3 : 1.5}px solid #111;background:${on ? 'var(--yellow)' : '#fff'};opacity:${t ? 0.35 : 1};display:flex;align-items:center;justify-content:center`}><Figure id={l.id} size={34} /></button>
          })}
        </div>
      </div>}

      {step === 3 && <div class="page scroll" style="padding-top:16px">
        <h1 class="h" style="font-size:28px">공개할 도전 고르기</h1>
        <p class="t14 soft" style="margin:10px 0 0;line-height:1.6">이 방 친구들에게 보여 줄 도전을 골라요. 도전 이름과 횟수만 보이고, 메모는 나만 봐요.</p>
        <SharePicker items={actives} picked={picked} onChange={setPicked} />
        {err && <div class="t13" style="color:var(--red);margin-top:16px">{err}</div>}
      </div>}

      {step > 0 && <div class="bottom">
        {step === 1 && <button class="btn" disabled={!found || found.names.length >= 8} onClick={() => setStep(2)}>이 방으로 들어가기</button>}
        {step === 2 && <button class="btn" disabled={!name.trim() || (making && !roomName.trim())} onClick={() => setStep(3)}>다음</button>}
        {step === 3 && <button class="btn" disabled={busy} onClick={finish}>{busy ? '들어가는 중' : '방으로 들어가기'}</button>}
      </div>}
    </div>
  )
}

function SharePicker({ items, picked, onChange }) {
  return (
    <div class="card shadow" style="margin-top:20px">
      {items.length === 0 && <div class="t14" style="padding:16px">아직 진행 중인 도전이 없어요. 도전을 만들면 여기서 고를 수 있어요.</div>}
      {items.map((c, i) => {
        const on = picked.has(c.id)
        return <button onClick={() => { const n = new Set(picked); on ? n.delete(c.id) : n.add(c.id); onChange(n) }} aria-pressed={on}
          class="row" style={`width:100%;min-height:64px;padding:0 16px;border:0;background:transparent;text-align:left;${i ? 'border-top:1.5px solid #111' : ''}`}>
          <span class="b" style="flex:1">{c.name}</span>
          <span style={`width:48px;height:28px;border:2px solid #111;background:${on ? 'var(--yellow)' : '#fff'};position:relative`}><span style={`position:absolute;top:2px;left:${on ? 22 : 2}px;width:20px;height:20px;background:#111;transition:left .2s`} /></span>
        </button>
      })}
    </div>
  )
}

/* ───────── 방 ───────── */
const SPOTS = [[72, 318], [156, 344], [318, 322], [240, 298]]
const dayMs = 864e5

function Room({ toast }) {
  const rid = roomId.value
  const [room, setRoomData] = useState(undefined)
  const [members, setMembers] = useState([])
  const [posts, setPosts] = useState([])
  const [flip, setFlip] = useState(false)
  const [menu, setMenu] = useState(false)
  const [sheet, setSheet] = useState(null)
  const [who, setWho] = useState(null)
  const [view, setView] = useState(null)
  const [picked, setPicked] = useState(shared())
  useEffect(() => {
    signIn().then(() => syncMe()).catch(() => {})
    const a = watchRoom(rid, setRoomData); const b = watchMembers(rid, setMembers); const c = watchPosts(rid, setPosts)
    return () => { a(); b(); c() }
  }, [rid])
  const uid = me.value || 'me'
  const hour = new Date().getHours()
  const day = (hour >= 6 && hour <= 17) !== flip
  const now = Date.now()
  const sorted = [...members].sort((x, y) => (x.uid !== uid) - (y.uid !== uid) || (x.name || '').localeCompare(y.name || ''))
  const stamped = (m) => m.stampDay === isoDay()
  const bubble = {}
  posts.forEach((p) => { if (p.uid !== uid && p.type !== 'cheer' && p.line && now - p.at < dayMs && !bubble[p.uid]) bubble[p.uid] = p.line })
  const myCheer = posts.find((p) => p.uid === uid && p.type === 'cheer' && now - p.at < dayMs)
  const nameOf = (u) => members.find((m) => m.uid === u)?.name || '친구'
  if (myCheer) bubble[uid] = `${nameOf(myCheer.to)}, ${myCheer.label}!`
  const got = (u) => posts.filter((p) => p.type === 'cheer' && p.to === u && now - p.at < dayMs).length
    + posts.filter((p) => p.uid === u && now - p.at < dayMs).reduce((s, p) => s + Object.values(p.cheers || {}).reduce((a, l) => a + l.length, 0), 0)
  const target = members.find((m) => m.uid === who)

  const cheer = async (m, label) => {
    setWho(null)
    try { await addPost(rid, { type: 'cheer', to: m.uid, label }); toast(`${m.name}에게 ${label}! 보냈어요`) } catch { toast('보내지 못했어요. 인터넷을 확인해 주세요.') }
  }
  const inviteText = () => `100번 챌린지 친구 방 "${room?.name}"에 들어와요. 초대 코드는 ${room?.code}`
  const invite = () => setSheet('invite')
  const share = async () => { try { await navigator.share({ text: inviteText() }) } catch {} }
  const copy = async () => { try { await navigator.clipboard.writeText(room?.code || ''); toast('초대 코드를 복사했어요') } catch {} }
  if (room === null) return <div class="screen"><TopBar onBack={() => setRoom(null)} /><div class="page"><p class="t14">이 방을 찾을 수 없어요. 방이 없어졌거나 나간 방이에요.</p><button class="btn" onClick={() => dropRoom(rid)}>목록에서 빼기</button></div></div>

  const th = day ? { wall: '#F2EFE8', floor: '#E3DED3', win: '#9CC3F0', ink: '#111' } : { wall: '#1B1F3A', floor: '#2A2440', win: '#0F1430', ink: '#F2EFE8' }
  return (
    <div class="screen" style={`background:${th.wall};color:${th.ink}`}>
      <div class="bar">
        <button class="icon-btn" aria-label="뒤로" onClick={() => setRoom(null)}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={th.ink} stroke-width="2.5"><path d="M15 5l-7 7 7 7" /></svg></button>
        <div style="flex:1;min-width:0"><div class="t12">친구 방, {members.length}명</div><div class="h" style="font-size:24px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{room?.name || ''}</div></div>
        <button class="chip" style="height:40px;border-radius:20px;background:var(--yellow);box-shadow:3px 3px 0 #111;color:#111" onClick={invite}>친구 초대</button>
        <button class="icon-btn" aria-label="메뉴" onClick={() => setMenu(true)}><svg width="24" height="24" viewBox="0 0 24 24" fill={th.ink}><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></svg></button>
      </div>

      <div style="position:relative;height:400px;overflow:hidden">
        <button aria-label="낮과 밤 바꾸기" onClick={() => setFlip(!flip)} style={`position:absolute;left:32px;top:24px;width:124px;height:104px;border:3px solid #111;background:${th.win};padding:0`}>
          <span style="position:absolute;left:50%;top:0;bottom:0;width:3px;background:#111" /><span style="position:absolute;top:50%;left:0;right:0;height:3px;background:#111" />
          {day ? <span style="position:absolute;right:10px;top:8px;width:22px;height:22px;border-radius:50%;background:var(--yellow)" /> : <span style="position:absolute;right:14px;top:10px;width:20px;height:20px;border-radius:50%;box-shadow:-6px 4px 0 0 var(--yellow)" />}
        </button>
        <div style={`position:absolute;left:0;right:0;top:236px;bottom:0;background:${th.floor};border-top:3px solid #111`} />
        <svg style="position:absolute;left:0;top:250px" width="100%" height="150" viewBox="0 0 390 150" preserveAspectRatio="none" aria-hidden="true">
          <ellipse cx="195" cy="80" rx="170" ry="52" fill="#E23D28" stroke="#111" stroke-width="3" />
          <ellipse cx="195" cy="80" rx="128" ry="36" fill="none" stroke="#F2EFE8" stroke-width="2" stroke-dasharray="4 5" />
        </svg>
        {sorted.slice(0, 8).map((m, i) => {
          const [x, y] = SPOTS[i % 4]; const dx = (i >= 4 ? 30 : 0)
          return (
            <button key={m.uid} onClick={() => setWho(m.uid)} aria-label={`${m.name}${stamped(m) ? ', 오늘 도장 찍음' : ''}`}
              style={`position:absolute;left:${x + dx - 30}px;top:${y - 90}px;width:60px;border:0;background:transparent;padding:0;display:flex;flex-direction:column;align-items:center;animation:walk${i % 4} ${16 + i}s ease-in-out ${-i * 3}s infinite`}>
              {bubble[m.uid] && <span class="t12 b" style="position:absolute;bottom:100%;margin-bottom:4px;width:max-content;max-width:160px;line-height:1.35;text-align:center;background:#fff;color:#111;border:2px solid #111;padding:4px 8px;border-radius:12px;z-index:1"><span style="display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden">{bubble[m.uid]}</span></span>}
              <Figure id={m.look} face={m.face} size={48} hat={stamped(m)} />
              <span class="t12 b" style={`margin-top:2px;height:22px;padding:0 8px;border:1.5px solid #111;border-radius:11px;background:${m.uid === uid ? 'var(--yellow)' : '#F2EFE8'};color:#111;line-height:19px;white-space:nowrap`}>{m.uid === uid ? '나' : m.name}</span>
            </button>
          )
        })}
      </div>

      <div style="background:var(--cream);color:#111;padding:20px 24px calc(40px + var(--bottom));border-top:3px solid #111;min-height:calc(100dvh - 452px)">
        <div class="t12 soft">모자 쓴 친구는 오늘 도장을 찍은 친구예요. 누르면 응원할 수 있어요.</div>
        <div class="b" style="margin-top:16px">도전 현황</div>
        <div style="display:flex;flex-direction:column;gap:12px;margin-top:10px">
          {sorted.map((m) => {
            const line = posts.find((p) => p.uid === m.uid && p.line && now - p.at < dayMs)?.line
            const pic = posts.find((p) => p.uid === m.uid && p.photo && now - p.at < dayMs)
            const g = got(m.uid)
            return (
              <div class="card shadow" style="padding:14px 16px">
                <div class="row" style="gap:10px">
                  <Figure id={m.look} face={m.face} size={22} />
                  <span class="b" style="flex:1">{m.uid === uid ? '나' : m.name}</span>
                  {stamped(m) ? <span class="t12 b" style="background:var(--yellow);border:1.5px solid #111;padding:0 6px">오늘 찍음</span> : <span class="t12 muted">아직</span>}
                </div>
                {(m.challenges || []).map((c) => (
                  <div style="margin-top:10px">
                    <div class="row t13" style="justify-content:space-between"><span>{c.name}</span><span class="h" style="font-size:16px">{fmt(c.n)}<span class="u5">/{c.goal}</span></span></div>
                    <div style="margin-top:4px;height:6px;background:rgba(17,17,17,.12);border-radius:3px"><div style={`height:6px;border-radius:3px;width:${Math.min(100, (c.n / c.goal) * 100)}%;background:${col(look(m.look).color === 'yellow' ? 'black' : look(m.look).color)}`} /></div>
                  </div>
                ))}
                {pic && <button aria-label={`${m.uid === uid ? '내' : m.name + '의'} 사진 크게 보기`} onClick={() => setView(pic.id)} style="display:block;width:100%;margin-top:12px;padding:0;border:2px solid #111;background:#ddd;aspect-ratio:16/9;overflow:hidden">
                  <img src={pic.photo} alt="" style="width:100%;height:100%;object-fit:cover;display:block" /></button>}
                {(line || g > 0) && <div class="row t12" style="margin-top:10px;gap:8px;align-items:flex-start;line-height:1.5">{line && <span class="soft" style="flex:1;min-width:0">{line}</span>}{g > 0 && <span class="b" style="flex:none;margin-left:auto">오늘 받은 응원 {g}</span>}</div>}
                {m.uid !== uid && <button class="link" style="text-align:left;padding:0;margin-top:4px;min-height:36px" onClick={() => setWho(m.uid)}>응원 보내기</button>}
              </div>
            )
          })}
        </div>
      </div>

      {menu && <><div style="position:fixed;inset:0;z-index:21" onClick={() => setMenu(false)} /><div class="menu" style="color:#111">
        <button onClick={() => { setMenu(false); setSheet('look') }}>내 모양 바꾸기</button>
        <button onClick={() => { setMenu(false); setPicked(shared()); setSheet('share') }}>공개 도전 바꾸기</button>
        <button onClick={() => { setMenu(false); invite() }}>친구 초대</button>
        <button style="color:var(--red)" onClick={() => { setMenu(false); setSheet('leave') }}>방 나가기</button>
      </div></>}

      <Sheet open={!!target} onClose={() => setWho(null)}>
        {target && <div style="color:#111">
          <div class="row" style="gap:12px"><Figure id={target.look} face={target.face} size={40} hat={stamped(target)} /><div><div class="h" style="font-size:24px">{target.uid === uid ? '나' : target.name}</div><div class="t13 soft">{stamped(target) ? '오늘 도장을 찍었어요' : '아직 오늘 도장 전이에요'}</div></div></div>
          {(target.challenges || []).map((c) => <div class="row t14" style="justify-content:space-between;margin-top:12px"><span>{c.name}</span><span class="h">{fmt(c.n)}/{c.goal}</span></div>)}
          {target.uid === uid && <div class="row" style="gap:10px;margin-top:20px">
            <button class="btn white" style="height:48px;font-size:15px" onClick={() => { setWho(null); setSheet('look') }}>내 모양 바꾸기</button>
            <button class="btn white" style="height:48px;font-size:15px" onClick={() => { setWho(null); setPicked(shared()); setSheet('share') }}>공개 도전 바꾸기</button></div>}
          {target.uid !== uid && <><div class="t13 b" style="margin-top:20px">한마디 보내기</div>
            <CheerTags labels={stamped(target) ? CHEERS.map((x) => x[1]) : CHEERS_NOT} onPick={(l) => cheer(target, l)} />
            <div class="t12 soft" style="margin-top:6px">누르면 바로 보내지고, 방에서 내 캐릭터가 대신 말해 줘요.</div></>}
        </div>}
      </Sheet>
      {(() => {
        const p = posts.find((x) => x.id === view); if (!p) return null
        const m = members.find((x) => x.uid === p.uid) || { name: '친구', look: 'rc' }
        const mine = p.uid === uid
        const t = new Date(p.at); const hm = `${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}`
        return <div role="dialog" aria-label="사진 크게 보기" style="position:fixed;inset:0;z-index:25;background:#111;color:var(--cream);display:flex;flex-direction:column;padding:var(--top) 0 calc(24px + var(--bottom))">
          <div class="row" style="gap:10px;padding:4px 14px 0 24px;height:56px">
            <Figure id={m.look} face={m.face} size={26} />
            <div style="flex:1;min-width:0"><div class="b t14">{mine ? '나' : m.name}</div><div class="t12" style="color:#C9C4B8">{hm} · {p.ch} {fmt(p.n)}/{p.goal}</div></div>
            <button class="icon-btn" aria-label="닫기" onClick={() => setView(null)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F2EFE8" stroke-width="2.5"><path d="M5 5l14 14M19 5L5 19" /></svg></button>
          </div>
          <div style="flex:1;min-height:0;display:flex;align-items:center;justify-content:center;margin-top:12px"><img src={p.photo} alt={p.line || '올린 사진'} style="max-width:100%;max-height:100%;object-fit:contain;display:block" /></div>
          <div style="padding:16px 24px 0">
            {p.line && <div class="t14" style="line-height:1.5">{p.line}</div>}
            {!mine && <CheerTags dark labels={stamped(m) ? CHEERS.map((x) => x[1]) : CHEERS_NOT} onPick={(l) => { setView(null); cheer(m, l) }} />}
            {mine && <button class="link" style="color:var(--cream);text-align:left;padding:0;margin-top:8px" onClick={async () => { setView(null); try { await removePost(rid, p.id); toast('방에서 내렸어요') } catch { toast('내리지 못했어요. 인터넷을 확인해 주세요.') } }}>방에서 내리기</button>}
          </div>
        </div>
      })()}
      <Sheet open={sheet === 'invite'} onClose={() => setSheet(null)}>
        <div style="color:#111"><h2 class="h" style="font-size:24px">친구 초대</h2>
          <p class="t14 soft" style="margin:6px 0 0">이 코드를 친구에게 보내 주세요. 8명까지 들어올 수 있어요.</p>
          <div class="h card shadow" style="margin-top:16px;height:84px;display:flex;align-items:center;justify-content:center;font-size:40px;letter-spacing:.16em;background:var(--yellow)">{room?.code}</div>
          <button class="btn" style="margin-top:20px" onClick={copy}>코드 복사하기</button>
          {navigator.share && <button class="btn white" style="margin-top:12px" onClick={share}>카톡 등으로 보내기</button>}</div>
      </Sheet>
      <Sheet open={sheet === 'look'} onClose={() => setSheet(null)}>
        {sheet === 'look' && <LookPicker members={members} uid={uid} onDone={(lk, fc) => {
          setPref('crewLook', lk); setPref('crewFace', fc); setSheet(null); toast('모양을 바꿨어요')
          const all = [...members.filter((m) => m.uid !== uid).map((m) => [m.name, m.look]), [myName(), lk]]
          syncMe().catch(() => {}); updateCode(room?.code, all.map((x) => x[0]), all.map((x) => x[1])).catch(() => {})
        }} />}
      </Sheet>
      <Sheet open={sheet === 'share'} onClose={() => setSheet(null)}>
        <div style="color:#111"><h2 class="h" style="font-size:24px">공개 도전 바꾸기</h2>
          <SharePicker items={challenges.value.filter((c) => c.status === 'active')} picked={picked} onChange={setPicked} />
          <button class="btn" style="margin-top:16px" onClick={() => { setShared(rid, picked); syncMe(); setSheet(null) }}>바꾸기</button></div>
      </Sheet>
      <Sheet open={sheet === 'leave'} onClose={() => setSheet(null)}>
        <div style="color:#111"><h2 class="h" style="font-size:24px">이 방에서 나갈까요?</h2>
          <p class="t14 soft" style="line-height:1.5;margin:8px 0 16px">내 도전과 기록은 그대로 남아요. 초대 코드가 있으면 다시 들어올 수 있어요.</p>
          <button class="btn" onClick={async () => { try { await leave(rid) } catch {} dropRoom(rid); setSheet(null) }}>나가기</button>
          <button class="ghost" onClick={() => setSheet(null)}>그대로 있기</button></div>
      </Sheet>
    </div>
  )
}

/** 응원 문구: 낮은 라벨이 줄줄이. 보이는 높이 34px, 누르는 곳은 44px */
function CheerTags({ labels, onPick, dark = false }) {
  return (
    <div style="display:flex;flex-wrap:wrap;gap:0 6px;margin-top:6px">
      {labels.map((l) => <button onClick={() => onPick(l)} style="height:44px;padding:0;border:0;background:transparent;display:flex;align-items:center">
        <span style={`height:34px;display:flex;align-items:center;padding:0 12px;border:2px solid ${dark ? 'var(--cream)' : '#111'};border-radius:17px;background:${dark ? 'var(--cream)' : '#fff'};color:#111;font-size:13px;font-weight:700;white-space:nowrap;box-shadow:2px 2px 0 ${dark ? 'var(--red)' : '#111'}`}>{l}</span>
      </button>)}
    </div>
  )
}

/* ───────── 내 모양과 표정 바꾸기 ───────── */
export function LookPicker({ members, uid, onDone }) {
  const [lk, setLk] = useState(myLook()); const [fc, setFc] = useState(myFace())
  const takenBy = Object.fromEntries(members.filter((m) => m.uid !== uid).map((m) => [m.look, m.name]))
  const cell = (on, dis) => `height:84px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border:2px solid ${dis ? '#ccc' : '#111'};background:${on ? 'var(--yellow)' : '#fff'};${on ? 'box-shadow:3px 3px 0 #111;' : ''}color:${dis ? '#999' : '#111'}`
  return (
    <div style="color:#111">
      <div class="row" style="gap:12px;align-items:center">
        <div style="flex:1"><h2 class="h" style="font-size:24px;margin:0">내 모양 바꾸기</h2>
          <p class="t13 soft" style="margin:4px 0 0;line-height:1.5">들어가 있는 모든 방에서 이 모양으로 보여요.</p></div>
        <div style="width:84px;height:92px;flex:none;display:flex;align-items:center;justify-content:center;background:#fff;border:2px solid #111"><Figure id={lk} face={fc} size={54} /></div>
      </div>
      <div class="t13 b" style="margin-top:18px">모양</div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:8px">
        {LOOKS.map((l) => { const owner = takenBy[l.id]; const on = l.id === lk
          return <button disabled={!!owner} aria-pressed={on} aria-label={owner ? `${l.label}, ${owner}가 쓰는 중` : l.label} onClick={() => setLk(l.id)} style={cell(on, !!owner)}>
            <Figure id={l.id} face={fc} size={34} dim={!!owner} /><span class="t12 b">{owner || l.label}</span></button> })}
      </div>
      {Object.keys(takenBy).length > 0 && <div class="t12 soft" style="margin-top:8px">흐린 모양은 이 방 친구가 쓰고 있어요.</div>}
      <div class="t13 b" style="margin-top:16px">표정</div>
      <div style="display:flex;gap:6px;margin-top:8px">
        {FACES.map(([id, name]) => { const on = id === fc
          return <button aria-pressed={on} onClick={() => setFc(id)} style={cell(on, false) + ';flex:1;height:76px;min-width:0'}><Figure id={lk} face={id} size={28} /><span class="t12 b">{name}</span></button> })}
      </div>
      <button class="btn" style="margin-top:20px" onClick={() => onDone(lk, fc)}>바꾸기</button>
    </div>
  )
}
