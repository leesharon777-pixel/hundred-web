// 배지와 명예의 전당. 배지 그림은 시안 판 "보관함 · 명예의 전당"과 같다
import { challenges, records, cumulative, roundRecords, roundsDone, total, fmt, fmtN, dateLabel, updateChallenge, TIERS, TIER_NAMES } from './store.js'
import { syncMe } from './crew.js'
import { again } from './complete.jsx'
import { Emblem, TopBar } from './ui.jsx'
import { go, back } from './nav.js'

const TIER_MEANS = ['첫 시작', '몸이 기억해요', '100번 채움', '천 번의 반복']

/** 배지 그림(SVG 글자). locked: 'dark' 어두운 바탕의 빈 자리 · 'light' 밝은 바탕의 빈 자리
 *  10 빨간 원판 가운데 처음 찍힌 점 / 30 점점 높아지는 계단 / 100 해가 뜬 산 / 1000 우주선 둥근 창 */
function art(k, locked) {
  const C = '#F2EFE8', K = '#111', R = '#FF3A1F', B = '#1E4BFF', Y = '#FFC814'
  const svg = (body) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' + body + '</svg>'
  const line = locked === 'light' ? '#111" stroke-opacity=".5' : C + '" stroke-opacity=".32'
  const slot = (shape) => svg(shape.replace('FILL', 'none" stroke="' + line + '" stroke-width="2.2" stroke-dasharray="5 5'))
  const shapes = [
    '<circle cx="60" cy="60" r="54" fill="FILL"/>',
    '<rect x="10" y="10" width="100" height="100" rx="16" fill="FILL" transform="rotate(-6 60 60)"/>',
    '<polygon points="60,10 112,104 8,104" fill="FILL" stroke-linejoin="round"/>',
    '<circle cx="60" cy="60" r="55" fill="FILL"/>',
  ]
  if (locked) return slot(shapes[k])
  const s = 'stroke="' + K + '" stroke-width="3" stroke-linejoin="round"'
  if (k === 0) return svg(
    '<circle cx="60" cy="60" r="59" fill="' + C + '"/>' +
    '<circle cx="60" cy="60" r="52" fill="' + R + '" ' + s + '/>' +
    (() => { const w = [...'일단 시작함'], step = 15.5, rr = 42, out = []; const put = (ch, deg, up) => { const t = (deg * Math.PI) / 180, x = (60 + rr * Math.cos(t)).toFixed(2), y = (60 + rr * Math.sin(t)).toFixed(2); return ch === ' ' ? '' : '<text x="' + x + '" y="' + y + '" dy=".36em" text-anchor="middle" transform="rotate(' + (up ? deg + 90 : deg - 90).toFixed(1) + ' ' + x + ' ' + y + ')" font-family="sans-serif" font-size="9.5" font-weight="900" fill="' + C + '">' + ch + '</text>'; }; const u = w.map((ch) => (ch === ' ' ? 0.45 : 1)), tot = u.reduce((a, b) => a + b, 0) - 1; let acc = -tot / 2 - 1; w.forEach((ch, i) => { acc += i ? (u[i - 1] + u[i]) / 2 : 1; const o = acc * step; out.push(put(ch, -90 + o, true)); out.push(put(ch, 90 - o, false)); }); return out.join(''); })() +
    '<circle cx="17" cy="60" r="2.2" fill="' + C + '"/><circle cx="103" cy="60" r="2.2" fill="' + C + '"/>' +
    '<clipPath id="c0"><circle cx="60" cy="60" r="32"/></clipPath>' +
    '<g clip-path="url(#c0)"><rect x="20" y="20" width="80" height="80" fill="' + Y + '"/><rect x="20" y="82" width="80" height="20" fill="' + B + '"/><line x1="20" y1="82" x2="100" y2="82" stroke="' + K + '" stroke-width="3"/></g>' +
    '<circle cx="60" cy="60" r="32" fill="none" ' + s + '/>' +
    '<circle cx="60" cy="37" r="4.5" fill="' + K + '"/>')
  if (k === 1) return svg(
    '<g transform="rotate(-6 60 60)"><rect x="4" y="4" width="112" height="112" rx="20" fill="' + C + '"/>' +
    '<rect x="11" y="11" width="98" height="98" rx="14" fill="' + K + '"/>' +
    '<clipPath id="c1"><rect x="14" y="14" width="92" height="92" rx="11"/></clipPath><g clip-path="url(#c1)">' +
    '<rect x="14" y="14" width="92" height="92" fill="' + C + '"/>' +
    '<rect x="14" y="76" width="30" height="32" fill="' + R + '" ' + s + '/>' +
    '<rect x="44" y="56" width="31" height="52" fill="' + Y + '" ' + s + '/>' +
    '<rect x="75" y="34" width="33" height="74" fill="' + B + '" ' + s + '/>' +
    '<rect x="75" y="12" width="33" height="22" fill="' + C + '" ' + s + '/></g>' +
    '<circle cx="92" cy="23" r="5" fill="' + R + '" ' + s.replace('3"', '2"') + '/></g>')
  if (k === 2) return svg(
    '<polygon points="60,6 116,108 4,108" fill="' + C + '" stroke="' + C + '" stroke-width="8" stroke-linejoin="round"/>' +
    '<clipPath id="c2"><polygon points="60,16 108,102 12,102"/></clipPath>' +
    '<polygon points="60,16 108,102 12,102" fill="' + B + '"/>' +
    '<g clip-path="url(#c2)"><circle cx="60" cy="51" r="13" fill="' + R + '" ' + s + '/>' +
    '<polygon points="4,108 31,66 46,75 66,55 116,108" fill="' + Y + '" ' + s + '/></g>' +
    '<polygon points="60,16 108,102 12,102" fill="none" stroke="' + K + '" stroke-width="4" stroke-linejoin="round"/>')
  const ringBand = (clip) => '<g transform="rotate(-18 60 50)"' + (clip ? ' clip-path="url(#fr)"' : '') + '><ellipse cx="60" cy="50" rx="34" ry="9.5" fill="none" stroke="' + K + '" stroke-width="9"/><ellipse cx="60" cy="50" rx="34" ry="9.5" fill="none" stroke="' + Y + '" stroke-width="5"/><ellipse cx="60" cy="50" rx="34" ry="9.5" fill="none" stroke="' + R + '" stroke-width="1.4"/></g>'
  return svg(
    '<circle cx="60" cy="60" r="58" fill="' + C + '"/>' +
    '<circle cx="60" cy="60" r="53.5" fill="' + Y + '" ' + s + '/>' +
    [...Array(8)].map((_, i) => { const t = (i * Math.PI) / 4 + Math.PI / 8; return '<circle cx="' + (60 + 50.2 * Math.cos(t)).toFixed(1) + '" cy="' + (60 + 50.2 * Math.sin(t)).toFixed(1) + '" r="2.3" fill="' + K + '"/>'; }).join('') +
    '<circle cx="60" cy="60" r="46.5" fill="' + K + '" ' + s + '/>' +
    '<circle cx="90" cy="72" r="4.6" fill="' + B + '" stroke="' + K + '" stroke-width="2"/>' +
    '<g transform="translate(60 49) scale(1.4) translate(-60 -50)">' +
    '<circle cx="60" cy="50" r="21.2" fill="none" stroke="' + C + '" stroke-width="1.6"/>' +
    ringBand(false) +
    '<clipPath id="pl"><circle cx="60" cy="50" r="19"/></clipPath><g clip-path="url(#pl)"><g transform="rotate(-18 60 50)">' +
    '<rect x="30" y="28" width="60" height="10" fill="' + R + '"/>' +
    '<rect x="30" y="38" width="60" height="5.5" fill="' + Y + '"/>' +
    '<rect x="30" y="43.5" width="60" height="8.5" fill="' + B + '"/>' +
    '<rect x="30" y="52" width="60" height="3.5" fill="' + C + '"/>' +
    '<rect x="30" y="55.5" width="60" height="7.5" fill="' + R + '"/>' +
    '<rect x="30" y="63" width="60" height="9" fill="' + Y + '"/>' +
    '<line x1="30" y1="38" x2="90" y2="38" stroke="' + K + '" stroke-width="1.8"/><line x1="30" y1="43.5" x2="90" y2="43.5" stroke="' + K + '" stroke-width="1.8"/><line x1="30" y1="52" x2="90" y2="52" stroke="' + K + '" stroke-width="1.8"/><line x1="30" y1="55.5" x2="90" y2="55.5" stroke="' + K + '" stroke-width="1.8"/><line x1="30" y1="63" x2="90" y2="63" stroke="' + K + '" stroke-width="1.8"/></g></g>' +
    '<circle cx="60" cy="50" r="19" fill="none" ' + s + '/>' +
    '<g transform="rotate(-18 60 50)"><clipPath id="fr"><rect x="0" y="50" width="120" height="40"/></clipPath></g>' + ringBand(true) + '</g>' +
    '<path d="M21,11 L23.86,19.14 L32,22 L23.86,24.86 L21,33 L18.14,24.86 L10,22 L18.14,19.14 Z" fill="' + Y + '" stroke="' + K + '" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<rect x="31" y="83" width="58" height="19.5" rx="4" fill="' + R + '" ' + s + '/>')
}

const uri = (k, locked) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(art(k, locked))
const cache = {}
const src = (k, locked) => (cache[k + (locked || '')] ??= uri(k, locked))

/** 배지마다 숫자가 놓이는 자리. fs는 배지 크기에 대한 비율 */
const NUM = [
  { top: 54, left: 0, align: 'center', fs: 0.22, rot: 0, c: '#111' },
  { top: 33, left: 18, align: 'left', fs: 0.27, rot: -6, c: '#111' },
  { top: 73.5, left: 0, align: 'center', fs: 0.15, rot: 0, c: '#111' },
  { top: 77.3, left: 0, align: 'center', fs: 0.135, rot: 0, c: '#F2EFE8' },
]
/** 배지 하나. k는 TIERS의 순서, top은 가장 높은 배지에만 까는 어긋난 빨간 판과 노란 망점 */
export function Badge({ k, size, locked, top }) {
  const n = NUM[k]; const url = src(k, locked)
  const mask = `url("${url}") 0 0/100% 100% no-repeat`
  return (
    <span class="bdg" style={{ width: size + 'px', height: size + 'px' }} aria-hidden="true">
      {top && <><i class="dots" /><i class="ghost" style={{ WebkitMask: mask, mask }} /></>}
      <img src={url} alt="" />
      <span class="num" style={{ top: n.top + '%', left: n.left + '%', textAlign: n.align, fontSize: Math.round(size * n.fs * 0.82) + 'px', color: locked === 'light' ? '#444' : locked ? 'rgba(242,239,232,.5)' : n.c, transform: `translateY(-50%) rotate(${n.rot}deg)` }}>{TIERS[k]}</span>
    </span>
  )
}

/** 도전마다 누적과 가장 높은 배지(top, 없으면 -1). 많이 쌓은 순서 */
export function myBadges() {
  const list = challenges.value.map((c) => {
    const cum = cumulative(c.id)
    return { c, cum, top: TIERS.filter((t) => cum >= t).length - 1 }
  }).sort((a, b) => b.cum - a.cum)
  return { list, count: list.reduce((s, x) => s + x.top + 1, 0), top: list.length ? list[0].top : -1 }
}

const since = (cid) => {
  const at = Math.min(...records.value.filter((r) => r.cid === cid).map((r) => r.at))
  if (!isFinite(at)) return '첫 도장을 기다리고 있어요'
  const d = new Date(at); const y = d.getFullYear()
  return `${y === new Date().getFullYear() ? '' : y + '년 '}${d.getMonth() + 1}월 ${d.getDate()}일에 시작`
}

function Tabs({ drop, n }) {
  const tab = (on, label, to) => <button role="tab" aria-selected={on} onClick={() => location.replace(to)}>{label}</button>
  return <div class="page"><div class="tabs" role="tablist">{tab(!drop, '명예의 전당', '#badges')}{tab(drop, `내려놓은 도전${n ? ' ' + n : ''}`, '#badges/drop')}</div></div>
}

export function Fame({ tab, toast }) {
  const dropped = challenges.value.filter((c) => c.status === 'dropped').sort((a, b) => (b.droppedAt || 0) - (a.droppedAt || 0))
  if (tab === 'drop') return <Dropped list={dropped} toast={toast} />
  const { list, count, top } = myBadges()
  const best = list[0]
  const grand = list.reduce((s, x) => s + x.cum, 0)
  return (
    <div class="screen fame">
      <TopBar onBack={back} title="보관함" />
      <Tabs n={dropped.length} />
      <div class="page" style="padding-bottom:calc(40px + var(--bottom))">
        <div style="text-align:center;padding-top:20px">
          <div class="t13 dim">지금까지 쌓은 기록</div>
          <div class="h" style="font-size:56px;line-height:1.1;margin-top:4px">{fmtN(grand)}</div>
          <div class="t12 dim" style="margin-top:4px">{count ? `도전 ${list.length}개에서 배지 ${count}개` : '10번을 채우면 첫 배지를 받아요'}</div>
          <div style="height:210px;margin-top:8px;display:flex;align-items:center;justify-content:center">
            <Badge k={Math.max(0, top)} size={150} locked={top < 0 && 'dark'} top={top >= 0} />
          </div>
          <div class="t12 b" style="color:var(--yellow)">{top < 0 ? '첫 배지 자리' : '가장 높은 배지'}</div>
          {top >= 0 && <div class="h" style="font-size:24px;margin-top:4px">{best.c.name} {fmtN(TIERS[top])}<span class="u">번</span></div>}
          {top >= 0 && <div class="t12 dim" style="margin-top:4px">{since(best.c.id)}</div>}
        </div>

        <div class="fame-box" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin-top:24px;padding:16px 4px">
          {TIERS.map((_, k) => (
            <div style="display:flex;flex-direction:column;align-items:center;text-align:center">
              <span style="height:64px;display:flex;align-items:center"><Badge k={k} size={k === 3 ? 62 : 54} /></span>
              <span class="t12 b" style="margin-top:8px">{TIER_NAMES[k]}</span>
              <span class="t12 dim" style="margin-top:2px;line-height:1.35">{TIER_MEANS[k]}</span>
            </div>
          ))}
        </div>

        {list.length > 0 && <div class="row" style="justify-content:space-between;margin-top:28px"><h2 style="margin:0;font-size:15px">도전별 배지</h2><span class="t12 dim">가장 높은 것을 크게 보여 줘요</span></div>}
        <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">{list.map((x) => <FameCard {...x} toast={toast} />)}</div>
      </div>
    </div>
  )
}

function Dropped({ list, toast }) {
  return (
    <div class="screen">
      <TopBar onBack={back} title="보관함" />
      <Tabs drop n={list.length} />
      <div class="page" style="padding-bottom:calc(40px + var(--bottom))">
        <p class="t14 soft" style="line-height:1.6;margin:20px 0 12px">{list.length ? <>잠시 내려놓은 도전이에요.<br />찍은 도장은 그대로 있어요.</> : <>내려놓은 도전이 없어요.<br />쉬고 싶은 도전은 도전 화면의 ⋮ 메뉴에서 잠시 내려놓을 수 있어요.</>}</p>
        <div style="display:flex;flex-direction:column;gap:12px">
          {list.map((c) => <div class="card" style="padding:16px">
            <button class="row" style="width:100%;gap:14px;padding:0;border:0;background:transparent;text-align:left" onClick={() => go('c/' + c.id)}>
              <Emblem shape={c.shape} color={c.color} size={30} />
              <span style="flex:1;min-width:0"><span class="b" style="display:block;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{c.name}</span>
                <span class="h" style="display:block;font-size:24px">{fmt(total(roundRecords(c)))}<span class="u5">/100</span></span></span>
            </button>
            {c.droppedAt && <div class="t12 soft" style="margin-top:8px">{dateLabel(c.droppedAt)}에 내려놓았어요</div>}
            <button class="btn white" style="height:48px;margin-top:12px" onClick={() => { updateChallenge(c.id, { status: 'active' }); syncMe(); toast(`${c.name}, 다시 이어가요`) }}>다시 이어서 하기</button>
          </div>)}
        </div>
      </div>
    </div>
  )
}

function FameCard({ c, cum, top, toast }) {
  const boards = roundsDone(c)
  const next = TIERS[top + 1]; const prev = top < 0 ? 0 : TIERS[top]
  const pct = next ? ((cum - prev) / (next - prev)) * 100 : 100
  return (
    <div class="fame-box" style="padding:16px;overflow:hidden">
      <div class="row" style="gap:20px">
        <Badge k={Math.max(0, top)} size={72} locked={top < 0 && 'dark'} top={top >= 0} />
        <div style="flex:1;min-width:0">
          <div class="row" style="gap:6px"><span class={c.color === 'black' ? 'on-dark' : ''} style="display:flex"><Emblem shape={c.shape} color={c.color} size={12} /></span>
            <span class="b" style="font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{c.name}</span></div>
          <div class="h" style="font-size:26px;margin-top:2px">{fmtN(cum)}<span class="u5"> 번</span></div>
          <div class="t12 dim">{since(c.id)}{boards > 0 && `, ${boards}판 다 채웠어요`}</div>
        </div>
      </div>
      <div class="row" style="gap:8px;margin-top:14px" role="img" aria-label={top < 0 ? '아직 받은 배지가 없어요' : `받은 배지 ${TIER_NAMES.slice(0, top + 1).join(', ')}`}>
        {TIERS.map((_, k) => <Badge k={k} size={k === 3 ? 39 : 34} locked={k > top && 'dark'} />)}
        <div style="flex:1;height:4px;border-radius:2px;background:rgba(242,239,232,.16);margin-left:4px"><div style={`height:4px;border-radius:2px;width:${pct}%;background:var(--yellow)`} /></div>
      </div>
      <div class="t12" style="margin-top:8px">{next ? `${TIER_NAMES[top + 1]} 배지까지 ${fmtN(next - cum)}번 남았어요` : '배지를 모두 모았어요'}</div>
      {c.status === 'done' && <button class="pill" style="margin-top:12px" onClick={() => again(c, toast)}>한 판 더, {c.round + 1}판째</button>}
    </div>
  )
}
