import { useState } from 'preact/hooks'
import { Fold } from './fold.jsx'
import { ModePicker } from './mode.jsx'
import { RuleSheet } from './rule.jsx'
import { challenges, records, updateChallenge, units, roundRecords, total, addRecord, updateRecord, autoFull, parseRule, dateLabel, fmt, today, dayOf } from './store.js'
import { onRecord, inRoomWith, shrinkPhoto } from './crew.js'
import { TopBar, Stepper, Sheet, col } from './ui.jsx'
import { back } from './nav.js'

export function RecordScreen({ cid, rid, toast }) {
  const c = challenges.value.find((x) => x.id === cid)
  const existing = rid ? records.value.find((r) => r.id === rid) : null
  const [full, setFull] = useState(existing && !existing.quick ? existing.full : null) // 홈의 +1로 찍은 기록은 양을 적으면 기준에 맞춰 다시 고른다
  const [amount, setAmount] = useState(existing?.amount ?? null)
  const [unitOpen, setUnitOpen] = useState(false)
  const [sheet, setSheet] = useState(null) // 'mode' | 'rule'
  const [minutes, setMinutes] = useState(existing?.minutes ?? null)
  const [memo, setMemo] = useState(existing?.memo || '')
  const [open, setOpen] = useState({ amount: existing?.amount > 0, time: existing?.minutes > 0, cond: existing?.cond != null, memo: !!existing?.memo })
  const [cond, setCond] = useState(existing?.cond ?? null)
  const [dayBack, setDayBack] = useState(existing ? today() - dayOf(existing.at) : 0)
  const [share, setShare] = useState(false)
  const [photo, setPhoto] = useState(null)
  const [photoBusy, setPhotoBusy] = useState(false)
  if (!c) return null

  const recs = roundRecords(c)
  const hasRule = !!c.rule
  // 접어 둔 항목은 남기지 않는다. 적던 값은 다시 펼치면 돌아온다
  const amt = c.trackAmount && open.amount ? amount : null
  const min = c.trackTime && open.time ? minutes : null
  const auto = autoFull(c.rule, c.unit, amt, min)
  // 적은 양으로 셀 수 없는 기준이면 "조금만 했어요"를 직접 고르게 한다
  const byHand = hasRule && autoFull(c.rule, c.unit, c.trackAmount ? 0 : null, c.trackTime ? 0 : null) == null
  const isFull = hasRule ? full ?? auto ?? existing?.full ?? true : existing?.full ?? true
  const whenMs = (() => {
    const base = existing?.at ?? Date.now()
    if (!dayBack && !existing) return base
    const d = new Date(base); const t = new Date(); t.setDate(t.getDate() - dayBack)
    t.setHours(d.getHours(), d.getMinutes(), 0, 0); return Math.min(t.getTime(), Date.now())
  })()
  const ordinal = recs.filter((r) => r.at <= whenMs && r.id !== existing?.id).length + 1
  const inRoom = !existing && dayBack === 0 && inRoomWith(c)
  const showMemo = c.trackMemo || inRoom
  const text = showMemo ? (open.memo ? memo.trim() : '') : existing?.memo || ''
  const last = (k) => [...recs].reverse().find((r) => r.id !== existing?.id && r[k] > 0)?.[k] ?? null
  // 기준을 바꿔도 이미 찍은 도장은 그대로 둔다
  const keepStamp = () => setFull(existing && !existing.quick ? existing.full : null)
  const toggle = (k) => {
    if (k === 'amount' || k === 'time') setFull(null)
    // 처음 펼치면 지난번에 적은 만큼에서 시작한다
    if (k === 'amount' && !open.amount && amount == null) setAmount(last('amount'))
    if (k === 'time' && !open.time && minutes == null) setMinutes(last('minutes'))
    setOpen({ ...open, [k]: !open[k] })
  }
  const half = !isFull && auto === false && <div class="t13" style="margin-top:10px">0.5번 쌓여요. 이것도 충분해요.</div>
  const timeRule = parseRule(c.rule, { u: '' }).u === '분'

  const save = () => {
    const r = { cid: c.id, round: c.round, at: whenMs, full: isFull, amount: c.trackAmount ? amt : existing?.amount ?? null, minutes: c.trackTime ? min : existing?.minutes ?? null, memo: text, cond: c.trackCondition ? (open.cond ? cond : null) : existing?.cond ?? null }
    if (existing) { updateRecord({ ...existing, ...r, quick: false }); back(); return }
    const before = total(recs)
    addRecord(r)
    const after = total(roundRecords(c))
    if (dayBack === 0) onRecord(c, after, before, share ? text : '', share ? photo : null)
      .then((r) => r?.photoFailed && toast('사진은 올라가지 않았어요. 메모만 친구 방에 올렸어요.'))
    toast(`${isFull ? '1번' : '0.5번'} 쌓였어요. 지금 ${fmt(after)}번`)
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

          <div style="margin-top:20px">
            <div class="row" style="justify-content:space-between"><div class="label">더 남기고 싶다면</div>
              <button class="link" style="width:auto;padding:0;font-size:13px" onClick={() => setSheet('mode')}>기록 방식 바꾸기</button></div>
            {(byHand || c.trackAmount || c.trackTime || c.trackCondition || showMemo) && <div class="card shadow" style="margin-top:4px">
              {c.trackAmount && <Fold title={!c.unit ? '숫자' : c.unit === '쪽' ? '쪽수' : `몇 ${c.unit}`} open={open.amount} onToggle={() => toggle('amount')}>
                <Stepper value={amount} unit={c.unit} onChange={(v) => { setFull(null); setAmount(v || null) }} />
                {!timeRule && half}
                <button class="link" style="width:auto;margin-bottom:-12px;padding:0;font-size:13px" aria-label={`단위 바꾸기, 지금 ${c.unit || '없음'}`} onClick={() => setUnitOpen(true)}>단위 바꾸기</button>
              </Fold>}
              {c.trackTime && <Fold title="들인 시간" open={open.time} onToggle={() => toggle('time')}>
                <div class="chips">{[15, 30, 60].map((m) => <button class={'chip' + (minutes === m ? ' on' : '')} style="flex:1" onClick={() => { setFull(null); setMinutes(m) }}>{m === 60 ? '1시간' : m + '분'}</button>)}</div>
                <div style="margin-top:8px"><Stepper value={minutes} unit="분" step={5} onChange={(v) => { setFull(null); setMinutes(v || null) }} /></div>
                {timeRule && half}
              </Fold>}
              {c.trackCondition && <Fold title="컨디션" open={open.cond} onToggle={() => toggle('cond')}>
                <div class="row" style="gap:8px">{['낮음', '보통', '좋음'].map((l, i) => <button class="chip" aria-pressed={cond === i} style={`flex:1;${cond === i ? 'background:#111;color:var(--cream)' : ''}`} onClick={() => setCond(cond === i ? null : i)}>{l}</button>)}</div>
              </Fold>}
              {showMemo && <Fold title="한 줄 메모" open={open.memo} onToggle={() => toggle('memo')}>
                <input class="field" aria-label="한 줄 메모" value={memo} maxLength={80} onInput={(e) => setMemo(e.currentTarget.value)} placeholder="남기고 싶은 한 줄" />
              </Fold>}
              {byHand && <Fold title="조금만 했어요" open={!isFull} onToggle={() => setFull(!isFull)}>
                <div class="t13">0.5번 쌓여요. 이것도 충분해요.</div>
              </Fold>}
            </div>}
            {!existing && isFull && <div class="t12 soft" style="margin-top:12px">안 적어도 1번이에요</div>}
          </div>

          {inRoom && <div class="card shadow" style="margin-top:24px">
            <button role="switch" aria-checked={share} onClick={() => { if (!share) setOpen({ ...open, memo: true }); setShare(!share) }} class="row" style="width:100%;min-height:56px;gap:12px;padding:0 16px;border:0;background:transparent;text-align:left">
              <span class="b" style="flex:1;font-size:15px">친구 방에도 보여 주기</span>
              <span aria-hidden="true" style={`width:48px;height:28px;border:2px solid #111;background:${share ? 'var(--blue)' : '#fff'};position:relative;flex:none`}><span style={`position:absolute;top:2px;left:${share ? 22 : 2}px;width:20px;height:20px;background:${share ? '#fff' : '#111'};border:${share ? '2px solid #111' : '0'};transition:left .2s`} /></span>
              <span class="t12 b" style="width:20px">{share ? '켬' : '끔'}</span>
            </button>
            <div style="border-top:1.5px solid #111;padding:12px 16px 14px">
              <div class="t12 soft" style="line-height:1.5">{share ? '메모는 방에 한마디로, 사진과 함께 이 도전을 공개한 친구 방에 보여요.' : '꺼 두면 메모와 사진은 나만 봐요.'}</div>
              {share && <div class="row" style="gap:10px;margin-top:12px;align-items:stretch">
                {photo && <div style="position:relative;width:96px;height:96px;border:2px solid #111;flex:none">
                  <img src={photo} alt="올릴 사진" style="width:100%;height:100%;object-fit:cover;display:block" />
                  <button aria-label="사진 빼기" onClick={() => setPhoto(null)} style="position:absolute;right:-12px;top:-12px;width:44px;height:44px;border:0;background:transparent;padding:0;display:flex;align-items:center;justify-content:center"><span style="width:24px;height:24px;border-radius:50%;background:#111;color:#fff;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700">×</span></button>
                </div>}
                <label style="position:relative;width:96px;height:96px;border:2px dashed #111;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:13px;cursor:pointer">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2" aria-hidden="true"><rect x="3" y="6" width="18" height="14" /><circle cx="12" cy="13" r="3.5" /><path d="M8 6l1.5-2h5L16 6" /></svg>
                  {photoBusy ? '줄이는 중' : photo ? '바꾸기' : '사진 추가'}
                  <input type="file" accept="image/*" style="position:absolute;width:1px;height:1px;opacity:0" onChange={async (e) => {
                    const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (!f) return
                    setPhotoBusy(true)
                    try { const d = await shrinkPhoto(f); d ? setPhoto(d) : toast('이 사진은 올릴 수 없어요') } catch { toast('이 사진은 열 수 없어요') }
                    setPhotoBusy(false)
                  }} />
                </label>
                <div class="t12 soft" style="align-self:center;line-height:1.5">사진은 작게 줄여서 올라가요. 나중에 방에서 내릴 수 있어요.</div>
              </div>}
            </div>
          </div>}
        </div>
      </div>
      <div class="bottom"><button class="btn" onClick={save}>{existing ? '고치기' : '도장 찍기'}</button></div>
      <Sheet open={!!sheet} onClose={() => setSheet(null)}>
        {sheet === 'mode' && <ModePicker c={c} stampCount={total(recs)} onRule={() => setSheet('rule')} onDone={(patch) => { updateChallenge(c.id, patch); keepStamp(); setSheet(null) }} />}
        {sheet === 'rule' && <RuleSheet c={c} onDone={(rule) => { updateChallenge(c.id, { rule }); keepStamp(); setSheet(null) }} />}
      </Sheet>
      <Sheet open={unitOpen} onClose={() => setUnitOpen(false)}>
        {unitOpen && <UnitPicker c={c} onDone={(nu) => {
          // 1번의 기준에 예전 단위가 들어 있으면 같이 바꾼다 (예: 10쪽 이상 → 10페이지 이상)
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
  const common = [...new Set([...units(c.name), '쪽', '회', '개', '분', 'km'])].slice(0, 8)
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
