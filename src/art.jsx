import { useState, useEffect } from 'preact/hooks'

// 홈 오른쪽 위 도형 그림. 원·사각형·삼각형 세 개가 들어올 때마다 다른 배치로 움직여 자리를 잡는다.
// 배치 기준(2026-12-18)
// 1) 그리드: 오른쪽 위 칸(x 192~360, y 64~212)을 24px 모듈로 나누고 도형의 변·중심을 모듈 선에 맞춘다. 글씨 위에는 올리지 않는다
// 2) 비례: 큰 것 하나·중간 하나·작은 것 하나. 크기는 8의 배수, 이웃끼리 약 1.6배(황금비) 이상 차이
// 3) 관계: 두 도형은 확실히 겹치거나(1/3 이상), 정확히 닿거나(접선), 확실히 떨어진다(8px 이상). 애매하게 닿을락 말락 금지
// 4) 축: 세 도형이 기준선·중심축·대각선 중 하나를 함께 쓴다
// 5) 가장자리: 화면 밖으로 잘리는 건 가장 큰 도형 하나만, 오른쪽으로만
// 화면 360 기준 좌표(왼쪽 위). c=원 s=사각형 t=삼각형, [x, y, 크기, 기울기], z=겹치는 순서(뒤→앞)
const LAYOUTS = [
  { name: '접선', c: [264, 64, 144], s: [200, 104, 64], t: [212, 69, 40] },
  { name: '겹침', c: [216, 72, 112], s: [288, 136, 64], t: [192, 165, 40] },
  { name: '기준선', c: [296, 72, 104], s: [192, 144, 32], t: [232, 128, 56] },
  { name: '크기 대비', c: [272, 64, 144], s: [228, 92, 24], t: [228, 160, 24] },
  { name: '마름모', c: [276, 116, 40], s: [252, 92, 88, 45], t: [200, 170, 32], z: 'sct' },
  { name: '가장자리', c: [312, 64, 96], s: [336, 160, 48], t: [248, 112, 64, 180] },
  { name: '포개기', c: [248, 72, 128], s: [280, 104, 64], t: [292, 119, 40] },
  { name: '세로 축', c: [288, 80, 48], s: [272, 128, 80], t: [232, 180, 32] },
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
  // 그림자는 배치와 따로, 세 번에 한 번꼴로 붙는다
  const [shadow] = useState(() => Math.random() < 0.34)
  useEffect(() => {
    const next = pick(prev)
    localStorage.setItem(KEY, String(next))
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setIdx(next)))
    return () => cancelAnimationFrame(id)
  }, [])

  const L = idx < 0 ? null : LAYOUTS[idx]
  const order = (L?.z || 'cst').split('')
  // 겹치는 순서는 z-index로만 바꾼다(요소 순서를 바꾸면 움직임이 끊김)
  return (
    <div class="art" aria-hidden="true">
      {['c', 's', 't'].map((k, i) => <Shape key={k} kind={k} p={L?.[k]} shadow={shadow && L} z={order.indexOf(k)} delay={i * 90} />)}
    </div>
  )
}

const COLOR = { c: 'var(--red)', s: 'var(--blue)', t: 'var(--yellow)' }

function Shape({ kind, p, shadow, z, delay }) {
  // p가 없으면(처음 보는 사람) 오른쪽 위 칸 가운데에 점처럼 접혀 있다가 펼쳐진다
  const [x, y, d, r = 0] = p || [280, 136, 0]
  const h = kind === 't' ? d * 0.866 : d
  return (
    <div class={`art-shape${shadow ? ' shadow' : ''}`}
      style={`width:${d}px;height:${h}px;transform:translate(${x}px,${y}px) rotate(${r}deg);transition-delay:${delay}ms;z-index:${z}`}>
      <div class={`art-fill ${kind}`} style={`background:${COLOR[kind]}`} />
    </div>
  )
}
