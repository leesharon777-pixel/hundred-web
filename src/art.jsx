import { useState, useEffect, useRef } from 'preact/hooks'

// 홈 오른쪽 위 도형 그림. 들어올 때마다 배치 하나를 고르고,
// 원은 데굴데굴 굴러 들어오고, 삼각형은 위에서 통통 떨어지고, 사각형은 텀블링으로 넘어온다.
// 셋이 자리 잡으면 차례로 깡총 인사, 그 뒤로는 가끔 갸웃·말랑·콩닥·깡총깡총. 음영은 넣지 않는다(Sharon 결정: 색면은 평평하게).
//
// 배치 기준(2026-12-18, 2차)
// 1) 칸: 그림은 오른쪽 위 144×144 정사각 칸(x 192~336, y 64~208) 안에만. 오른쪽 끝은 카드 오른쪽 선(여백 24px)에 맞추고 화면 밖으로 잘리지 않게
// 2) 그리드: 칸을 24px 모듈로 나누고 도형의 변·중심을 모듈 선에 맞춘다. 글씨 위에는 올리지 않는다
// 3) 비례: 큰 것 하나·중간 하나·작은 것 하나. 이웃끼리 약 1.5배 이상 차이
// 4) 관계: 확실히 겹치거나(1/3 이상), 정확히 닿거나(접선), 그림자까지 쳐서 확실히 떨어진다(12px 이상)
// 5) 그림자·음영은 평소엔 없음. 진짜 필요할 때 강조로만(+1 기록 순간 한 번). 색면은 평평하게, 움직임은 은근하게(Sharon 결정)
// 360 기준 좌표(왼쪽 위). c=원 s=사각형 t=삼각형, [x, y, 크기, 기울기], z=겹치는 순서(뒤→앞)
export const LAYOUTS = [
  { name: '접선', c: [240, 112, 96], s: [192, 136, 48], t: [202, 111.75, 28] },
  { name: '겹침', c: [192, 64, 96], s: [240, 112, 64], t: [304, 64, 32] },
  { name: '포개기', c: [192, 64, 144], s: [220, 92, 88], t: [240, 115, 48] },
  { name: '마름모', c: [240, 112, 48], s: [220, 92, 88, 45], t: [192, 184, 24], z: 'sct' },
  { name: '모서리', c: [240, 64, 96], s: [272, 160, 32], t: [192, 112, 48, 180] },
  { name: '세로 축', c: [244, 64, 40], s: [232, 104, 64], t: [196, 155, 24] },
  { name: '기준선', c: [248, 120, 88], s: [196, 168, 40], t: [204, 147, 24] },
]

const ZONE_LEFT = 192 // 도형 칸이 시작하는 x(360 기준)
const KEY = 'homeArt'
const pick = (prev) => {
  let i
  do i = Math.floor(Math.random() * LAYOUTS.length)
  while (LAYOUTS.length > 1 && i === prev)
  return i
}
const readPrev = () => { const n = parseInt(localStorage.getItem(KEY), 10); return n >= 0 && n < LAYOUTS.length ? n : -1 }
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const SPRING = 'cubic-bezier(.34,1.56,.64,1)'
const ROLL = 'cubic-bezier(.15,.8,.3,1)'

export function HomeArt() {
  const [idx] = useState(() => {
    const forced = parseInt(new URLSearchParams(location.search).get('art'), 10) // 검수용: ?art=0~7
    if (forced >= 0 && forced < LAYOUTS.length) return forced
    const n = pick(readPrev()); localStorage.setItem(KEY, String(n)); return n
  })
  const [fit, setFit] = useState(1)
  const box = useRef()
  const L = LAYOUTS[idx]
  const order = (L.z || 'cst').split('')

  // 큰 숫자(100번 등)나 긴 오늘 기록 줄이 도형 칸까지 오면, 그림을 오른쪽 위로 줄여서 글씨와 겹치지 않게 한다
  useEffect(() => {
    const art = box.current
    if (!art) return
    const measure = () => {
      const a = art.getBoundingClientRect()
      const w = art.offsetWidth // 줄이기 전 너비
      const left = a.right - w
      const zoneLeft = left + ZONE_LEFT
      let right = 0
      art.parentNode.querySelectorAll('[data-hero]').forEach((el) => {
        const r = document.createRange(); r.selectNodeContents(el)
        const q = r.getBoundingClientRect()
        if (q.bottom > a.top + 60 && q.top < a.top + 216) right = Math.max(right, q.right)
      })
      const free = a.right - (right + 16) // 글씨 오른쪽 끝에서 16px 띄움
      setFit(right + 16 > zoneLeft ? Math.max(0.5, free / (a.right - zoneLeft)) : 1)
    }
    measure()
    document.fonts?.ready.then(measure)
  }, [])

  // 들어오는 움직임과 평소 움직임
  useEffect(() => {
    const art = box.current
    if (!art || still()) return
    const get = (k, part) => art.querySelector(`[data-k="${k}"] .art-${part}`)
    const anims = []
    const play = (el, kf, o) => { if (el) anims.push(el.animate(kf, { fill: 'backwards', ...o })) }

    // 1) 원: 오른쪽 밖에서 굴러 들어와 살짝 되굴렀다 멈추며 눌림
    const [cx] = L.c
    const dist = 360 - cx + 24
    play(get('c', 'move'), [{ transform: `translateX(${dist}px)` }, { transform: 'translateX(-3px)', offset: 0.82 }, { transform: 'none' }],
      { duration: 1300, delay: 150, easing: ROLL })
    play(get('c', 'fill'), [{ transform: 'none' }, { transform: 'none', offset: 0.7 }, { transform: 'scale(1.06,.94)', offset: 0.8 }, { transform: 'scale(.98,1.02)', offset: 0.9 }, { transform: 'none' }],
      { duration: 1300, delay: 150 })

    // 2) 삼각형: 위에서 떨어져 찌그러지며 통통
    const [, ty, td] = L.t
    play(get('t', 'move'), [
      { transform: `translateY(${-(ty + td + 40)}px)` },
      { transform: 'translateY(0) scale(1.12,.88)', offset: 0.5, easing: 'ease-out' },
      { transform: 'translateY(-12px) scale(.97,1.03)', offset: 0.7, easing: 'ease-in' },
      { transform: 'translateY(0) scale(1.04,.96)', offset: 0.86 },
      { transform: 'none' },
    ], { duration: 1100, delay: 650, easing: 'ease-in' })

    // 3) 사각형: 기울지 않았으면 오른쪽에서 모서리를 축으로 텀블링, 기울었으면 휙 미끄러져 들어옴
    const [sx, , sd, sr] = L.s
    const sm = get('s', 'move')
    if (!sr) {
      const n = Math.max(2, Math.ceil((364 - sx) / sd)) // 화면 오른쪽 밖에서 출발하도록
      const step = Math.min(260, 1500 / n)
      const kf = []
      for (let i = n; i >= 1; i--) {
        const o = (n - i) / n
        kf.push({ transform: `translateX(${i * sd}px) rotate(0deg)`, offset: o, easing: 'cubic-bezier(.5,0,.5,1.1)' })
        kf.push({ transform: `translateX(${i * sd}px) rotate(-90deg)`, offset: o + 1 / n - 0.0001, easing: 'step-end' })
      }
      kf.push({ transform: 'translateX(0) rotate(0deg)', offset: 1 })
      play(sm, kf, { duration: step * n + 100, delay: 1000 })
      play(get('s', 'fill'), [{ transform: 'scale(1.08,.92)' }, { transform: 'scale(.97,1.03)', offset: 0.45 }, { transform: 'none' }],
        { duration: 450, delay: 1000 + step * n + 100, fill: 'none', easing: 'ease-out' })
    } else {
      play(sm, [{ transform: 'translateX(260px)' }, { transform: 'translateX(-8px)', offset: 0.7 }, { transform: 'none' }],
        { duration: 700, delay: 1000, easing: 'cubic-bezier(.2,.9,.3,1)' })
    }

    const settle = 2450 // 셋이 다 자리 잡는 때. 그림자·음영은 넣지 않는다(Sharon 결정)

    // 5) 평소: 가끔 작은 움직임 하나
    // 귀여운 작은 움직임들(차례로 하나씩). 모두 바닥 가운데를 축으로 찌그러졌다 펴진다
    const hop = (k, h, delay = 0) => {
      get(k, 'move')?.animate([{ transform: 'none' }, { transform: `translateY(${-h}px)`, offset: 0.45, easing: 'ease-in' }, { transform: 'none', offset: 0.8 }, { transform: 'none' }],
        { duration: 520, delay, easing: 'ease-out' })
      get(k, 'fill')?.animate([{ transform: 'scale(1.05,.95)' }, { transform: 'scale(.98,1.03)', offset: 0.3 }, { transform: 'none', offset: 0.7 }, { transform: 'scale(1.04,.96)', offset: 0.82 }, { transform: 'none' }],
        { duration: 520, delay })
    }
    const extras = [
      () => ['c', 's', 't'].forEach((k, i) => hop(k, 6, i * 140)), // 인사: 셋이 차례로 깡총
      () => get('t', 'fill')?.animate([{ transform: 'none' }, { transform: 'rotate(-7deg)', offset: 0.3 }, { transform: 'rotate(4deg)', offset: 0.6 }, { transform: 'rotate(-1.5deg)', offset: 0.8 }, { transform: 'none' }],
        { duration: 900, easing: 'ease-in-out' }), // 갸웃
      () => get('s', 'fill')?.animate([{ transform: 'none' }, { transform: 'scale(1.08,.92)', offset: 0.2 }, { transform: 'scale(.96,1.04)', offset: 0.45 }, { transform: 'scale(1.02,.99)', offset: 0.7 }, { transform: 'none' }],
        { duration: 800, easing: 'ease-out' }), // 말랑
      () => get('c', 'fill')?.animate([{ transform: 'none' }, { transform: 'scale(1.035)', offset: 0.25 }, { transform: 'none', offset: 0.5 }, { transform: 'scale(1.02)', offset: 0.7 }, { transform: 'none' }],
        { duration: 700, easing: 'ease-in-out' }), // 콩닥
      () => { hop('t', 5); hop('t', 3, 520) }, // 깡총깡총
    ]
    let k = 0
    // 자리 잡자마자 한 번 인사하고, 그 뒤로 3.6초마다 하나씩
    const hello = setTimeout(() => extras[0](), settle + 500)
    k = 1
    const timer = setInterval(() => { if (!document.hidden) extras[k++ % extras.length]() }, 5000)
    // 강조: 그림자는 평소엔 없고, +1로 기록한 순간에만 그 도전의 도형이 한 번 들리며 그림자가 생겼다 사라진다
    const KIND = { circle: 'c', square: 's', tri: 't' }
    const onStamp = (e) => {
      const m = get(KIND[e.detail] || 'c', 'move')
      m?.animate([{ transform: 'none', filter: 'none' }, { transform: 'translate(-3px,-3px)', filter: 'drop-shadow(4px 4px 0 #111)', offset: 0.2 },
        { transform: 'translate(-3px,-3px)', filter: 'drop-shadow(4px 4px 0 #111)', offset: 0.75 }, { transform: 'none', filter: 'none' }], { duration: 1200, easing: 'ease-out' })
    }
    addEventListener('home-art-stamp', onStamp)
    return () => { removeEventListener('home-art-stamp', onStamp); clearTimeout(hello); clearInterval(timer); anims.forEach((a) => a.cancel()) }
  }, [])

  return (
    <div class="art" aria-hidden="true" ref={box} style={fit < 1 ? `transform:scale(${fit.toFixed(3)})` : ''}>
      {['c', 's', 't'].map((k) => <Shape key={k} kind={k} p={L[k]} z={order.indexOf(k)} />)}
    </div>
  )
}

const COLOR = { c: 'var(--red)', s: 'var(--blue)', t: 'var(--yellow)' }

// 층: 자리(위치) > 들어오기(움직임) > 기울기 > 칠(모양). 그림자 없음
function Shape({ kind, p, z }) {
  const [x, y, d, r = 0] = p
  const h = kind === 't' ? d * 0.866 : d
  return (
    <div class="art-shape" data-k={kind} style={`width:${d}px;height:${h}px;transform:translate(${x}px,${y}px);z-index:${z}`}>
      <div class="art-move">
        <div class="art-rot" style={r ? `transform:rotate(${r}deg)` : ''}>
          <div class={`art-fill ${kind}`} style={`background:${COLOR[kind]}`}>
            
          </div>
        </div>
      </div>
    </div>
  )
}
