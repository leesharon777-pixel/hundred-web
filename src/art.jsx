import { useState, useEffect, useRef } from 'preact/hooks'

// 홈 오른쪽 위 도형 그림. 들어올 때마다 배치 하나를 고르고,
// 원은 데굴데굴 굴러 들어오고, 삼각형은 위에서 통통 떨어지고, 사각형은 텀블링으로 넘어온다.
// 셋이 자리 잡으면 그림자가 쾅 생기고, 그 뒤로는 원의 그늘이 천천히 돌며 가끔 작은 움직임이 나온다.
//
// 배치 기준(2026-12-18)
// 1) 그리드: 오른쪽 위 칸(x 192~360, y 64~212)을 24px 모듈로 나누고 도형의 변·중심을 모듈 선에 맞춘다. 글씨 위에는 올리지 않는다
// 2) 비례: 큰 것 하나·중간 하나·작은 것 하나. 크기는 8의 배수, 이웃끼리 약 1.6배(황금비) 이상 차이
// 3) 관계: 두 도형은 확실히 겹치거나(1/3 이상), 정확히 닿거나(접선), 확실히 떨어진다(8px 이상). 애매하게 닿을락 말락 금지
// 4) 축: 세 도형이 기준선·중심축·대각선 중 하나를 함께 쓴다
// 5) 가장자리: 화면 밖으로 잘리는 건 가장 큰 도형 하나만, 오른쪽으로만
// 화면 360 기준 좌표(왼쪽 위). c=원 s=사각형 t=삼각형, [x, y, 크기, 기울기], z=겹치는 순서(뒤→앞)
export const LAYOUTS = [
  { name: '접선', c: [264, 64, 144], s: [200, 104, 64], t: [212, 69, 40] },
  { name: '겹침', c: [216, 72, 112], s: [280, 128, 64], t: [192, 170, 40] },
  { name: '기준선', c: [296, 72, 104], s: [192, 144, 32], t: [240, 128, 56] },
  { name: '크기 대비', c: [272, 64, 144], s: [236, 88, 24], t: [220, 150, 40] },
  { name: '마름모', c: [272, 112, 48], s: [252, 92, 88, 45], t: [200, 170, 24], z: 'sct' },
  { name: '가장자리', c: [304, 64, 112], s: [328, 176, 32], t: [240, 120, 64, 180] },
  { name: '포개기', c: [248, 72, 128], s: [280, 104, 64], t: [292, 119, 40] },
  { name: '세로 축', c: [288, 80, 48], s: [272, 128, 80], t: [224, 180, 32] },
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
const SHADOW = 'drop-shadow(4px 4px 0 #111)' // 그라운드룰: 그림자는 4px 4px 0 단색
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

    // 1) 원: 오른쪽 밖에서 굴러 들어와 살짝 되굴렀다 멈춤(구른 거리만큼 돌아서 진짜 구르는 것처럼)
    const [cx, , cd] = L.c
    const dist = 360 - cx + 24
    const turn = (dist / (Math.PI * cd)) * 360
    play(get('c', 'move'), [{ transform: `translateX(${dist}px)` }, { transform: 'translateX(-5px)', offset: 0.82 }, { transform: 'none' }],
      { duration: 1300, delay: 150, easing: ROLL })
    play(get('c', 'fill'), [{ transform: `rotate(${turn}deg)` }, { transform: `rotate(${(-5 / (Math.PI * cd)) * 360}deg)`, offset: 0.82 }, { transform: 'none' }],
      { duration: 1300, delay: 150, easing: ROLL })

    // 2) 삼각형: 위에서 떨어져 찌그러지며 통통
    const [, ty, td] = L.t
    play(get('t', 'move'), [
      { transform: `translateY(${-(ty + td + 40)}px)` },
      { transform: 'translateY(0) scale(1.28,.68)', offset: 0.45, easing: 'ease-out' },
      { transform: 'translateY(-28px) scale(.93,1.08)', offset: 0.66, easing: 'ease-in' },
      { transform: 'translateY(0) scale(1.1,.9)', offset: 0.83 },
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
        kf.push({ transform: `translateX(${i * sd}px) rotate(0deg)`, offset: o, easing: 'cubic-bezier(.5,0,.5,1.3)' })
        kf.push({ transform: `translateX(${i * sd}px) rotate(-90deg)`, offset: o + 1 / n - 0.0001, easing: 'step-end' })
      }
      kf.push({ transform: 'translateX(0) rotate(0deg)', offset: 1 })
      play(sm, kf, { duration: step * n + 100, delay: 1000 })
    } else {
      play(sm, [{ transform: 'translateX(260px)' }, { transform: 'translateX(-8px)', offset: 0.7 }, { transform: 'none' }],
        { duration: 700, delay: 1000, easing: 'cubic-bezier(.2,.9,.3,1)' })
    }

    // 4) 그림자 쾅: 셋이 자리 잡으면 차례로 살짝 들리며 그림자가 딱 생김
    const settle = 2450
    ;['c', 't', 's'].forEach((k, i) => {
      const lift = get(k, 'lift')
      if (lift) anims.push(lift.animate([{ filter: 'none', transform: 'none' }, { filter: SHADOW, transform: 'translate(-2px,-2px)' }],
        { duration: 1, delay: settle + i * 90, fill: 'forwards' }))
    })

    // 5) 평소: 원의 그늘이 천천히 돌고, 가끔 작은 움직임 하나
    const shade = get('c', 'shade')
    if (shade) anims.push(shade.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 14000, delay: settle + 400, iterations: Infinity }))
    const extras = [
      () => get('t', 'fill')?.animate([{ transform: 'none' }, { transform: 'scale(1.2,.8)', offset: 0.15 }, { transform: 'scale(.88,1.12) skewX(7deg)', offset: 0.35 },
        { transform: 'scale(1.06,.95) skewX(-4deg)', offset: 0.55 }, { transform: 'none' }], { duration: 1000 }), // 말랑
      () => get('s', 'fill')?.animate([{ transform: 'perspective(240px) rotateY(0)' }, { transform: 'perspective(240px) rotateY(180deg)' }], { duration: 700, easing: SPRING }), // 뒤집기
      () => get('c', 'shine')?.animate([{ transform: 'translateX(-200%) rotate(25deg)' }, { transform: 'translateX(700%) rotate(25deg)' }], { duration: 800, easing: 'ease-in-out' }), // 반짝
      () => get('c', 'move')?.animate([{ transform: 'none' }, { transform: 'translateY(-10px)', offset: 0.4 }, { transform: 'none' }], { duration: 600, easing: SPRING }), // 통
    ]
    let k = 0
    const timer = setInterval(() => { if (!document.hidden) extras[k++ % extras.length]() }, 3800)
    return () => { clearInterval(timer); anims.forEach((a) => a.cancel()) }
  }, [])

  return (
    <div class="art" aria-hidden="true" ref={box} style={fit < 1 ? `transform:scale(${fit.toFixed(3)})` : ''}>
      {['c', 's', 't'].map((k) => <Shape key={k} kind={k} p={L[k]} z={order.indexOf(k)} />)}
    </div>
  )
}

const COLOR = { c: 'var(--red)', s: 'var(--blue)', t: 'var(--yellow)' }

// 층: 자리(위치) > 들어오기(움직임) > 들림(그림자) > 기울기 > 칠(모양·그늘)
function Shape({ kind, p, z }) {
  const [x, y, d, r = 0] = p
  const h = kind === 't' ? d * 0.866 : d
  return (
    <div class="art-shape" data-k={kind} style={`width:${d}px;height:${h}px;transform:translate(${x}px,${y}px);z-index:${z}`}>
      <div class="art-move">
        <div class="art-lift" style={still() ? `filter:${SHADOW}` : ''}>
          <div class="art-rot" style={r ? `transform:rotate(${r}deg)` : ''}>
            <div class={`art-fill ${kind}`} style={`background:${COLOR[kind]}`}>
              {kind === 'c' && <><div class="art-shade" /><div class="art-shine" /></>}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
