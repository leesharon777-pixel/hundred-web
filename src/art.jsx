import { useState, useEffect } from 'preact/hooks'

// 홈 오른쪽 위 도형 그림. 원·사각형·삼각형 세 개가 들어올 때마다 다른 배치로 움직여 자리를 잡는다.
// 좌표는 오른쪽 위 200×170 칸 기준(글씨가 없는 자리). x,y는 왼쪽 위, s는 크기, r은 기울기.
const LAYOUTS = [
  { name: '지금', c: { x: 20, y: -106, s: 330 }, s: { x: -12, y: 64, s: 62 }, t: { x: 110, y: 104, s: 60 } },
  { name: '세 친구', c: { x: 94, y: 4, s: 112 }, s: { x: 40, y: 96, s: 48 }, t: { x: 118, y: 128, s: 46 } },
  { name: '쌓기', c: { x: 116, y: 46, s: 60 }, s: { x: 116, y: 106, s: 60 }, t: { x: 118, y: 0, s: 56 } },
  { name: '비스듬한 줄', c: { x: 30, y: 10, s: 60 }, s: { x: 100, y: 62, s: 60 }, t: { x: 158, y: 108, s: 62 } },
  { name: '겹치기', c: { x: 42, y: 52, s: 116 }, s: { x: 100, y: 20, s: 100 }, t: { x: 150, y: 118, s: 46 }, z: ['s', 'c', 't'] },
  { name: '크기 대비', c: { x: 112, y: -4, s: 168 }, s: { x: 30, y: 140, s: 22 }, t: { x: 70, y: 40, s: 24 } },
  { name: '기울이기', c: { x: 88, y: 48, s: 60 }, s: { x: 70, y: 30, s: 96, r: 45 }, t: { x: 20, y: 110, s: 44, r: -15 }, z: ['s', 'c', 't'] },
  { name: '그림자', c: { x: 108, y: 16, s: 84 }, s: { x: 58, y: 96, s: 54 }, t: { x: 130, y: 110, s: 50 }, shadow: true },
  { name: '반쪽만', c: { x: 144, y: -16, s: 112 }, s: { x: 150, y: 96, s: 70 }, t: { x: 80, y: 110, s: 56, r: 180 } },
]

const KEY = 'homeArt'
const pick = (prev) => {
  let i
  do i = Math.floor(Math.random() * LAYOUTS.length)
  while (LAYOUTS.length > 1 && i === prev)
  return i
}
const readPrev = () => { const n = parseInt(localStorage.getItem(KEY), 10); return n >= 0 && n < LAYOUTS.length ? n : -1 }

export function HomeArt() {
  // 처음엔 지난번 배치(없으면 작게 접힌 상태)로 그렸다가, 다음 프레임에 새 배치로 옮겨 가며 움직인다
  const [prev] = useState(readPrev)
  const [idx, setIdx] = useState(prev)
  useEffect(() => {
    const next = pick(prev)
    localStorage.setItem(KEY, String(next))
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setIdx(next)))
    return () => cancelAnimationFrame(id)
  }, [])

  const L = idx < 0 ? null : LAYOUTS[idx]
  const order = L?.z || ['c', 's', 't']
  // 겹치는 순서는 z-index로만 바꾼다(요소 순서를 바꾸면 움직임이 끊김)
  return (
    <div class="art" aria-hidden="true">
      {['c', 's', 't'].map((k, i) => <Shape key={k} kind={k} p={L?.[k]} shadow={L?.shadow} z={order.indexOf(k)} delay={i * 90} />)}
    </div>
  )
}

const COLOR = { c: 'var(--red)', s: 'var(--blue)', t: 'var(--yellow)' }

function Shape({ kind, p, shadow, z, delay }) {
  // p가 없으면(처음 보는 사람) 칸 가운데에 점처럼 접혀 있다가 펼쳐진다
  const q = p || { x: 100, y: 85, s: 0 }
  const h = kind === 't' ? q.s * 0.866 : q.s
  return (
    <div class={`art-shape${shadow ? ' shadow' : ''}`}
      style={`width:${q.s}px;height:${h}px;transform:translate(${q.x}px,${q.y}px) rotate(${q.r || 0}deg);transition-delay:${delay}ms;z-index:${z}`}>
      <div class={`art-fill ${kind}`} style={`background:${COLOR[kind]}`} />
    </div>
  )
}
