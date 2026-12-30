// 100번을 다 채웠을 때: 축하 화면에서 한 판 더 하거나 명예의 전당에 둔다
import { useEffect, useState } from 'preact/hooks'
import { challenges, records, roundRecords, total, stamps, fmtN, dateLabel, dayOf, updateChallenge, nextRound } from './store.js'
import { syncMe } from './crew.js'
import { Num, Stamp, TopBar } from './ui.jsx'
import { go } from './nav.js'

/** 이번 판을 막 채웠는데 아직 축하 화면을 못 본 도전 */
export const freshlyDone = () => challenges.value.find((c) => c.status === 'active' && c.cheered !== c.round && total(roundRecords(c)) >= 100)

/** 이 판은 그대로 남기고 0번부터 새 판을 시작한다 */
export function again(c, toast) {
  nextRound(c.id); syncMe()
  toast(`${c.name} ${c.round + 1}판째를 시작했어요`)
}

export function Complete({ cid, toast }) {
  // 한 판 더를 누르는 순간 새 판(0번)으로 바뀌어 보이지 않게, 처음 연 판을 붙잡아 둔다
  const [view] = useState(() => { const c = challenges.value.find((x) => x.id === cid); return c && { c, recs: roundRecords(c, records.value) } })
  // 뒤로 가기로 나가도 다시 뜨지 않게, 열린 때에 본 것으로 적는다
  useEffect(() => { if (view) updateChallenge(cid, { cheered: view.c.round }) }, [])
  const home = () => location.replace('#')
  if (!view || total(view.recs) < 100) return <div class="screen"><TopBar onBack={home} /><div class="page">아직 채우는 중이에요.</div></div>
  const { c, recs } = view
  const cells = stamps(recs); const split = cells.filter((k) => k === 'S').length
  const first = recs[0].at; const last = recs[recs.length - 1].at
  const amount = c.trackAmount ? recs.reduce((s, r) => s + (r.amount || 0), 0) : 0
  const minutes = c.trackTime ? recs.reduce((s, r) => s + (r.minutes || 0), 0) : 0
  const facts = [
    ['걸린 날', `${fmtN(dayOf(last) - dayOf(first) + 1)}일`],
    amount > 0 && ['다 더하면', `${fmtN(amount)}${c.unit}`],
    minutes > 0 && ['들인 시간', minutes >= 60 ? `${fmtN(Math.floor(minutes / 60))}시간` : `${minutes}분`],
  ].filter(Boolean)
  if (facts.length < 3) facts.splice(1, 0, ['기록한 횟수', `${fmtN(recs.length)}번`])

  return (
    <div class="screen">
      <div class="deco sun" style="left:50%;top:calc(var(--top) + 8px);margin-left:-170px;width:340px;height:340px;border-radius:50%;background:var(--yellow)" />
      <div class="layer">
        <TopBar onBack={home} close />
        <div class="page scroll" style="text-align:center">
          <div class="b" style="font-size:15px">{c.name}{c.round > 1 && ` ${c.round}판째`}</div>
          <div class="h" style="font-size:80px;line-height:1;margin-top:4px">100<span style="font-size:32px">/100</span></div>
          <div style="width:260px;margin:20px auto 0;display:grid;grid-template-columns:repeat(10,1fr);gap:5px;justify-items:center" role="img" aria-label="100번이 모두 찍힌 도장판">
            {cells.map((k, i) => <span class="stamp-in" style={`display:flex;animation-delay:${i * 15}ms`}><Stamp shape={c.shape} color={c.color} kind={k} size={21} /></span>)}
          </div>
          <h1 class="h" style="font-size:28px;margin-top:28px">100번을 다 채웠어요</h1>
          <p class="t14" style="margin:8px 0 0;line-height:1.6">{split ? `꽉 찬 도장 ${100 - split}개, 0.5번 둘이 모인 도장 ${split}개예요.` : '꽉 찬 도장 100개예요.'}</p>
          <div class="card" style={`margin-top:20px;display:grid;grid-template-columns:repeat(${facts.length},minmax(0,1fr));text-align:left`}>
            {facts.map(([l, v], i) => <div style={`padding:12px clamp(6px,2.6vw,12px);${i ? 'border-left:1.5px solid #111' : ''}`}><div class="t12">{l}</div><div class="h" style="font-size:clamp(16px,5.1vw,20px);white-space:nowrap"><Num text={v} /></div></div>)}
          </div>
          <div class="t12 soft" style="margin-top:12px">{dateLabel(first)} ~ {dateLabel(last)}</div>
        </div>
      </div>
      <div class="bottom" style="display:grid;grid-template-columns:2fr 3fr;gap:12px">
        <button class="btn white" style="padding:0" onClick={() => { again(c, toast); home() }}>한 판 더</button>
        <button class="btn" style="padding:0" onClick={() => { updateChallenge(c.id, { status: 'done' }); syncMe(); location.replace('#badges') }}>명예의 전당에 두기</button>
      </div>
    </div>
  )
}

export const openComplete = (c) => go('done/' + c.id)
