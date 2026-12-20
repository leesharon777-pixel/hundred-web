import { useState } from 'preact/hooks'
import { extras, units, unitFor, ruleFromName, ruleUnits, ruleText, saveChallenge, uid, challenges } from './store.js'
import { TopBar, Emblem, Choice } from './ui.jsx'
import { RuleEditor } from './rule.jsx'
import { go, back } from './nav.js'

const SHAPES = ['circle', 'square', 'tri', 'diamond']
const COLS = ['red', 'blue', 'yellow', 'black']
const EXAMPLES = ['하루 10쪽 읽기', '물 2L 마시기', '30분 걷기']

export function NewChallenge() {
  const used = challenges.value.filter((c) => c.status === 'active').length
  const [name, setName] = useState('')
  const [ex, setEx] = useState(extras(''))
  const [touched, setTouched] = useState(false)
  const [unit, setUnit] = useState(unitFor(''))
  const [unitTouched, setUnitTouched] = useState(false)
  const [ruleNow, setRuleNow] = useState(false)
  const [rd, setRd] = useState(ruleFromName('', '', false))
  const [ruleTouched, setRuleTouched] = useState(false)
  const [shape, setShape] = useState(SHAPES[used % 4])
  const [color, setColor] = useState(COLS[used % 4])

  const onName = (v) => {
    setName(v)
    const e = extras(v)
    if (!touched) setEx(e)
    const u = unitTouched ? unit : unitFor(v)
    if (!unitTouched) setUnit(u)
    if (!ruleTouched) setRd(ruleFromName(v, u, touched ? ex.amount : e.amount))
  }
  const opts = units(name)
  const ok = name.trim().length > 0 && (!ruleNow || rd.u !== '직접' || (rd.text || '').trim())

  const save = () => {
    const id = uid()
    saveChallenge({
      id, name: name.trim(), shape, color, rule: ruleNow ? ruleText(rd) : '',
      trackAmount: ex.amount, unit: ex.amount ? unit : '', trackTime: ex.time, trackMemo: ex.memo, trackCondition: ex.condition,
    })
    location.replace('#c/' + id)
  }

  const Check = ({ on, title, sub, onClick, children }) => (
    <div style="border-top:1.5px solid #111">
      <button onClick={onClick} style="display:flex;gap:14px;align-items:center;width:100%;min-height:60px;padding:0 16px;border:0;background:transparent;text-align:left">
        <span class={'check' + (on ? ' on' : '')}>{on && <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#F2EFE8" stroke-width="2.5"><path d="M2 7l3.5 3.5L12 3" /></svg>}</span>
        <span><span class="b" style="display:block">{title}</span><span class="t12 soft">{sub}</span></span>
      </button>
      {children}
    </div>
  )

  return (
    <div class="screen">
      <div class="deco" style="right:-60px;top:-40px;width:180px;height:180px;border-radius:50%;background:var(--red)" />
      <div class="layer">
        <TopBar onBack={back} close title="새 도전" />
        <div class="page scroll">
          <div class="label" style="margin-top:16px">1. 무엇을 100번 할까요?</div>
          <input class="field" style="margin-top:8px" value={name} onInput={(e) => onName(e.currentTarget.value)} placeholder="예: 하루 10쪽 읽기" maxLength={30} />
          {!name && <div class="chips" style="margin-top:8px">{EXAMPLES.map((x) => <button class="chip" onClick={() => onName(x)}>{x}</button>)}</div>}

          <div class="label" style="margin-top:28px">2. +1 할 때 함께 남길 것 <small>이름에 맞춰 골라 뒀어요. 나중에 바꿀 수 있어요</small></div>
          <div class="card shadow" style="margin-top:8px">
            <div style="margin-top:-1.5px">
              <Check on={ex.amount} title="숫자" sub="읽은 쪽수, 푼 문제 수처럼" onClick={() => { setTouched(true); setEx({ ...ex, amount: !ex.amount }) }}>
                {ex.amount && <div class="chips" style="padding:0 16px 14px 54px">
                  {opts.map((u) => <button class={'chip' + (unit === u ? ' on' : '')} onClick={() => { setUnitTouched(true); setUnit(u) }}>{u}</button>)}
                </div>}
              </Check>
            </div>
            <Check on={ex.time} title="들인 시간" sub="몇 분 했는지" onClick={() => { setTouched(true); setEx({ ...ex, time: !ex.time }) }} />
            <Check on={ex.memo} title="한 줄 메모" sub="짧게 한 줄 남겨요" onClick={() => { setTouched(true); setEx({ ...ex, memo: !ex.memo }) }} />
            <Check on={ex.condition} title="컨디션" sub="낮음, 보통, 좋음 중에 골라요" onClick={() => { setTouched(true); setEx({ ...ex, condition: !ex.condition }) }} />
          </div>

          <div class="label" style="margin-top:28px">3. 한 칸은 어느 정도로 셀까요?</div>
          <div style="display:flex;flex-direction:column;gap:12px;margin-top:10px">
            <Choice on={!ruleNow} title="일단 해 보고 정할게요" onClick={() => setRuleNow(false)}
              sub={ex.amount || ex.time ? '하기만 하면 한 칸이에요. 몇 번 해 보면 알맞은 숫자를 제안해 드릴게요.' : '하기만 하면 한 칸이에요. 기준은 나중에 메뉴에서 정할 수 있어요.'} />
            <Choice on={ruleNow} title="지금 정할게요" sub={ruleNow ? null : '이만큼 하면 한 칸, 덜 해도 반 칸으로 세요.'} onClick={() => setRuleNow(true)}>
              {ruleNow && <div style="padding:14px 0 0 34px">
                <RuleEditor d={rd} units={ruleUnits(unit, ex.amount)} shape={shape} color={color} onChange={(d) => { setRuleTouched(true); setRd(d) }} />
                {!ruleTouched && /\d/.test(name) && <div class="t12 muted" style="margin-top:8px">도전 이름에서 {rd.n}{rd.u}을 읽어 왔어요.</div>}
              </div>}
            </Choice>
          </div>

          <div class="label" style="margin-top:28px">4. 이 도전의 기호 <small>홈과 도장판에 찍혀요</small></div>
          <div class="row" style="gap:10px;margin-top:10px">
            {SHAPES.map((s) => <button aria-label={s} onClick={() => setShape(s)} style={`flex:1;height:60px;border:${shape === s ? 3 : 1.5}px solid #111;background:${shape === s ? 'var(--yellow)' : '#fff'};display:flex;align-items:center;justify-content:center`}><Emblem shape={s} color="black" size={26} /></button>)}
          </div>
          <div class="row" style="gap:10px;margin-top:10px">
            {COLS.map((c) => <button aria-label={c} onClick={() => setColor(c)} style={`flex:1;height:52px;border:${color === c ? 3 : 1.5}px solid #111;background:#fff;display:flex;align-items:center;justify-content:center`}><Emblem shape={shape} color={c} size={26} /></button>)}
          </div>
        </div>
      </div>
      <div class="bottom"><button class="btn blue" disabled={!ok} onClick={save}>도전 시작하기</button></div>
    </div>
  )
}
