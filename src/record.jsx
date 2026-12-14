import { useState } from 'preact/hooks'
import { challenges, records, updateChallenge, units, roundRecords, total, addRecord, updateRecord, autoFull, parseRule, dateLabel, fmt, today, dayOf } from './store.js'
import { onRecord, inRoomWith } from './crew.js'
import { TopBar, Stepper, Sheet, col } from './ui.jsx'
import { back } from './nav.js'

export function RecordScreen({ cid, rid, toast }) {
  const c = challenges.value.find((x) => x.id === cid)
  const existing = rid ? records.value.find((r) => r.id === rid) : null
  const [full, setFull] = useState(existing ? existing.full : null)
  const [amount, setAmount] = useState(existing?.amount ?? null)
  const [unitOpen, setUnitOpen] = useState(false)
  const [minutes, setMinutes] = useState(existing?.minutes ?? null)
  const [memo, setMemo] = useState(existing?.memo || '')
  const [cond, setCond] = useState(existing?.cond ?? null)
  const [dayBack, setDayBack] = useState(existing ? today() - dayOf(existing.at) : 0)
  const [line, setLine] = useState('')
  if (!c) return null

  const recs = roundRecords(c)
  const hasRule = !!c.rule
  const auto = autoFull(c.rule, c.unit, c.trackAmount ? amount : null, c.trackTime ? minutes : null)
  const isFull = !hasRule || (full ?? auto ?? true)
  const whenMs = (() => {
    const base = existing?.at ?? Date.now()
    if (!dayBack && !existing) return base
    const d = new Date(base); const t = new Date(); t.setDate(t.getDate() - dayBack)
    t.setHours(d.getHours(), d.getMinutes(), 0, 0); return Math.min(t.getTime(), Date.now())
  })()
  const ordinal = recs.filter((r) => r.at <= whenMs && r.id !== existing?.id).length + 1
  const rd = parseRule(c.rule, { n: 0, u: '직접' })
  const have = rd.u === '분' ? minutes : rd.u === c.unit ? amount : null
  const inRoom = !existing && dayBack === 0 && inRoomWith(c)

  const save = () => {
    const r = { cid: c.id, round: c.round, at: whenMs, full: isFull, amount: c.trackAmount ? amount : null, minutes: c.trackTime ? minutes : null, memo: memo.trim(), cond }
    if (existing) { updateRecord({ ...existing, ...r }); back(); return }
    const before = total(recs)
    addRecord(r)
    const after = total(roundRecords(c))
    if (dayBack === 0) onRecord(c, after, before, line)
    toast(`${isFull ? '한 칸' : '반 칸'}이 쌓였어요. 지금 ${fmt(after)}칸`)
    back()
  }

  return (
    <div class="screen">
      <div class="deco" style={`right:-60px;top:-30px;width:170px;height:170px;border-radius:50%;background:${col(c.color)}`} />
      <div class="layer">
        <TopBar onBack={back} />
        <div class="page scroll">
          <div class="t13">{dateLabel(whenMs)}, {ordinal}번째 기록</div>
          <h1 class="h" style="font-size:30px;margin-top:6px;padding-right:80px">{c.name}</h1>
          <div class="chips" style="margin-top:12px">
            {[['오늘', 0], ['어제', 1], ['그저께', 2]].map(([l, d]) => <button class={'chip' + (dayBack === d ? ' on' : '')} onClick={() => setDayBack(d)}>{l}</button>)}
          </div>

          {hasRule && <div style="margin-top:20px">
            <div class="seg"><button class={isFull ? 'on' : ''} onClick={() => setFull(true)}>기준만큼 했어요</button><button class={!isFull ? 'on' : ''} onClick={() => setFull(false)}>조금만 했어요</button></div>
            <div class="row t12" style="margin-top:8px;justify-content:space-between"><span class="b">한 칸의 기준은 {c.rule}</span><span class="muted">{full == null && auto != null ? '양에 맞춰 골랐어요' : full != null ? '직접 골랐어요' : ''}</span></div>
            {!isFull && rd.u !== '직접' && have != null && have > 0 && have < rd.n &&
              <div class="t13" style="margin-top:6px;line-height:1.55">반 칸이 쌓여요. {rd.n}{rd.u}까지 {rd.n - have}{rd.u} 남았는데, 이것도 충분해요.</div>}
          </div>}

          {c.trackAmount && <div style="margin-top:24px"><div class="row" style="justify-content:space-between;align-items:center;height:28px"><div class="label">오늘 {c.unit || '양'}</div>
            <button class="link" style="width:auto;height:44px;margin-right:-8px;padding:0 8px;font-size:13px" aria-label={`단위 바꾸기, 지금 ${c.unit || '없음'}`} onClick={() => setUnitOpen(true)}>단위 바꾸기</button></div>
            <div style="margin-top:8px"><Stepper value={amount} unit={c.unit} onChange={setAmount} /></div></div>}

          {c.trackTime && <div style="margin-top:24px">
            <div class="label">들인 시간</div>
            <div class="chips" style="margin-top:8px">{[15, 30, 60].map((m) => <button class={'chip' + (minutes === m ? ' on' : '')} style="flex:1" onClick={() => setMinutes(m)}>{m === 60 ? '1시간' : m + '분'}</button>)}</div>
            <div style="margin-top:8px"><Stepper value={minutes} unit="분" step={5} onChange={(v) => setMinutes(v || null)} /></div>
          </div>}

          {c.trackCondition && <div style="margin-top:24px">
            <div class="label">컨디션 <small>힘든 날에도 해낸 기록을 모아 볼 수 있어요</small></div>
            <div class="row" style="gap:8px;margin-top:8px">{['낮음', '보통', '좋음'].map((l, i) => <button class="chip" style={`flex:1;${cond === i ? 'background:#111;color:var(--cream)' : ''}`} onClick={() => setCond(cond === i ? null : i)}>{l}</button>)}</div>
          </div>}

          {c.trackMemo && <div style="margin-top:24px"><div class="label">한 줄 메모</div><input class="field" style="margin-top:8px" value={memo} onInput={(e) => setMemo(e.currentTarget.value)} placeholder="남기고 싶은 한 줄" /></div>}

          {inRoom && <div style="margin-top:24px">
            <div class="label">친구 방에 한마디 <small>선택</small></div>
            <input class="field" style="margin-top:8px" value={line} maxLength={40} onInput={(e) => setLine(e.currentTarget.value)} placeholder="친구들에게 보일 한마디" />
            <div class="t12 muted" style="margin-top:6px">메모와 따로, 이 말만 친구 방에 올라가요.</div>
          </div>}
        </div>
      </div>
      <div class="bottom"><button class="btn" onClick={save}>{existing ? '고치기' : '도장 찍기'}</button></div>
      <Sheet open={unitOpen} onClose={() => setUnitOpen(false)}>
        {unitOpen && <UnitPicker c={c} onDone={(nu) => {
          // 한 칸의 기준에 예전 단위가 들어 있으면 같이 바꾼다 (예: 10쪽 이상 → 10페이지 이상)
          const esc = (c.unit || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
          const rule = c.unit && c.rule ? c.rule.replace(new RegExp('(\\d+)\\s*' + esc, 'g'), '$1' + nu) : c.rule
          updateChallenge(c.id, { unit: nu, rule }); setUnitOpen(false)
        }} />}
      </Sheet>
    </div>
  )
}

/* ───────── 단위 바꾸기 ───────── */
export function UnitPicker({ c, onDone }) {
  const common = [...new Set([...units(c.name), '쪽', '번', '개', '분', 'km'])].slice(0, 8)
  const [u, setU] = useState(c.unit || ''); const [custom, setCustom] = useState(!!c.unit && !common.includes(c.unit))
  return (
    <div>
      <h2 class="h" style="font-size:24px;margin:0">단위 바꾸기</h2>
      <p class="t14 soft" style="margin:6px 0 0;line-height:1.5">이 도전의 단위가 바뀌어요. 지난 기록의 숫자는 그대로 둬요.</p>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px">
        {common.map((x) => <button class={'chip' + (!custom && u === x ? ' on' : '')} aria-pressed={!custom && u === x} onClick={() => { setCustom(false); setU(x) }}>{x}</button>)}
      </div>
      <button class={'chip' + (custom ? ' on' : '')} style="width:100%;margin-top:8px" onClick={() => { setCustom(true); if (common.includes(u)) setU('') }}>직접 쓰기</button>
      {custom && <input class="field" style="margin-top:10px" maxLength={4} placeholder="예: 페이지" value={u} onInput={(e) => setU(e.currentTarget.value)} />}
      <button class="btn" style="margin-top:18px" disabled={!u.trim()} onClick={() => onDone(u.trim())}>바꾸기</button>
    </div>
  )
}
