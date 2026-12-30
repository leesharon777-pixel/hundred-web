import { useState } from 'preact/hooks'
import { units, parseRule, ruleText, fmt, josa } from './store.js'
import { Emblem } from './ui.jsx'
import { RuleEditor } from './rule.jsx'

const KEYS = [
  ['trackAmount', '숫자', '읽은 쪽수, 푼 문제 수처럼'],
  ['trackTime', '들인 시간', '몇 분 했는지'],
  ['trackMemo', '한 줄 메모', '짧게 한 줄 남겨요'],
  ['trackCondition', '컨디션', '낮음, 보통, 좋음 중에 골라요'],
]
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** 1번의 기준이 무엇으로 세어지는지: 'time' · 'amount' · null(직접 고르기) */
const ruleBasis = (rule, unit) => {
  const d = parseRule(rule, null)
  if (!d || d.u === '직접') return null
  if (d.u === '분') return 'time'
  return unit && d.u === unit ? 'amount' : null
}

/**
 * 기록 방식 바꾸기: 1) 함께 남길 것 켜고 끄기 2) 무엇이 바뀌는지 한 번 알려 주기.
 * 1번의 기준은 바꾼 것에 걸릴 때만 2)에서 꺼낸다. 찍은 도장과 예전 값은 건드리지 않는다.
 */
export function ModePicker({ c, stampCount, onDone, onRule }) {
  const [step, setStep] = useState(1)
  const [m, setM] = useState({ trackAmount: !!c.trackAmount, trackTime: !!c.trackTime, trackMemo: !!c.trackMemo, trackCondition: !!c.trackCondition })
  const opts = [...new Set([...(c.unit ? [c.unit] : []), ...units(c.name)])]
  const [unit, setUnit] = useState(c.unit || opts[0])
  const [ruleAct, setRuleAct] = useState(null) // 'keep' | 'switch' | 'clear'
  const [rd, setRd] = useState(null)

  const turnedOn = KEYS.filter(([k]) => m[k] && !c[k])
  const turnedOff = KEYS.filter(([k]) => !m[k] && c[k])
  const unitChanged = m.trackAmount && c.trackAmount && unit !== c.unit
  const changed = turnedOn.length + turnedOff.length > 0 || unitChanged || (m.trackAmount && !c.trackAmount && unit !== c.unit)

  // 1번의 기준과 엮이는지
  const basis = ruleBasis(c.rule, c.unit)
  const broken = (basis === 'time' && !m.trackTime) || (basis === 'amount' && !m.trackAmount)
  const altUnit = basis === 'time' ? (m.trackAmount ? unit : null) : basis === 'amount' ? (m.trackTime ? '분' : null) : null
  const newMeasure = !c.rule ? null
    : m.trackAmount && !c.trackAmount && basis !== 'amount' ? unit
      : m.trackTime && !c.trackTime && basis !== 'time' ? '분' : null
  const ruleAsk = broken ? 'broken' : newMeasure ? 'offer' : null
  const target = broken ? altUnit : newMeasure

  const next = () => {
    if (ruleAsk) {
      const d = { n: target === '분' ? 30 : 10, u: target }
      setRd(target ? d : null)
      setRuleAct(broken ? (target ? 'switch' : 'keep') : 'keep')
    }
    setStep(2)
  }

  const apply = () => {
    let rule = c.rule || ''
    if (ruleAsk && ruleAct === 'switch' && rd) rule = ruleText(rd)
    else if (ruleAsk && ruleAct === 'clear') rule = ''
    else if (c.unit && rule && m.trackAmount && unit !== c.unit) rule = rule.replace(new RegExp('(\\d+)\\s*' + esc(c.unit), 'g'), '$1' + unit)
    // 숫자를 꺼도 단위는 남겨 둔다: 다시 켜면 예전 값이 같은 단위로 돌아온다
    onDone({ ...m, unit: m.trackAmount ? unit : c.unit || '', rule })
  }

  const Check = ({ on, title, sub, onClick, children }) => (
    <div style="border-top:1.5px solid #111">
      <button role="checkbox" aria-checked={on} onClick={onClick} style="display:flex;gap:14px;align-items:center;width:100%;min-height:64px;padding:0 16px;border:0;background:transparent;text-align:left">
        <span class={'check' + (on ? ' on' : '')}>{on && <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#F2EFE8" stroke-width="2.5"><path d="M2 7l3.5 3.5L12 3" /></svg>}</span>
        <span><span class="b" style="display:block;font-size:16px">{title}</span><span class="t12 soft">{sub}</span></span>
      </button>
      {children}
    </div>
  )

  if (step === 1) return (
    <div>
      <h2 class="h" style="font-size:24px;margin:0">기록 방식 바꾸기</h2>
      <p class="t13 soft" style="margin:6px 0 0;line-height:1.55">+1 할 때 함께 남길 것을 골라요. 안 남겨도 기록은 쌓여요.</p>
      <div class="card shadow" style="margin-top:16px"><div style="margin-top:-1.5px">
        {KEYS.map(([k, title, sub]) => (
          <Check on={m[k]} title={title} sub={sub} onClick={() => setM({ ...m, [k]: !m[k] })}>
            {k === 'trackAmount' && m.trackAmount && <div class="chips" style="padding:0 16px 14px 54px">
              {opts.map((u) => <button class={'chip' + (unit === u ? ' on' : '')} onClick={() => setUnit(u)}>{u}</button>)}
            </div>}
          </Check>
        ))}
      </div></div>
      <div class="t12 soft" style="margin-top:14px;line-height:1.55">{stampCount > 0 ? `지금까지 쌓인 ${fmt(stampCount)}번은 그대로예요.` : '바꿔도 쌓인 기록은 그대로예요.'}</div>
      <button class="btn" style="margin-top:14px" disabled={!changed} onClick={next}>다음</button>
      <button class="link" style="margin-top:8px" onClick={onRule}>{c.rule ? '1번의 기준 바꾸기' : '1번의 기준 정하기'}</button>
    </div>
  )

  const Item = ({ tag, title, children }) => (
    <div style="border-top:1.5px solid #111;padding:14px 16px">
      <div class="row" style="gap:8px;flex-wrap:wrap"><span class="t12 b" style={`padding:3px 8px;border:2px solid #111;background:${tag === '새로 남겨요' ? 'var(--yellow)' : tag === '1번의 기준' ? 'var(--cream)' : '#fff'}`}>{tag}</span><span class="b">{title}</span></div>
      <div class="t13" style="margin-top:8px;line-height:1.6">{children}</div>
    </div>
  )
  const nameOf = (k, title) => (k === 'trackAmount' ? `숫자(${m.trackAmount ? unit : c.unit || '양'})` : title)
  const tw = target === '분' ? '시간' : target || ''
  const lostW = basis === 'time' ? '시간' : `숫자(${c.unit})`
  const gotW = target === '분' ? '시간' : `숫자(${target})`
  const choice = (on, label, onClick) => <button class={'chip' + (on ? ' on' : '')} style="height:auto;min-height:44px;white-space:normal;text-align:left;padding:8px 14px" onClick={onClick}>{label}</button>

  return (
    <div>
      <h2 class="h" style="font-size:24px;margin:0">이렇게 바뀌어요</h2>
      <div class="card shadow" style="margin-top:16px"><div style="margin-top:-1.5px">
        {turnedOn.map(([k, title]) => <Item tag="새로 남겨요" title={nameOf(k, title)}>다음 기록부터 물어봐요. 예전 기록은 빈칸으로 두고, 원하면 하나씩 눌러 채울 수 있어요.</Item>)}
        {turnedOff.map(([k, title]) => <Item tag="그만 남겨요" title={nameOf(k, title)}>
          {k === 'trackAmount' || k === 'trackTime' ? `예전 기록의 ${k === 'trackTime' ? '시간은' : '숫자는'} 지우지 않고 숨겨 둬요. 다시 켜면 그대로 돌아와요.` : '예전에 남긴 건 지우지 않아요. 다음 기록부터 묻지 않아요.'}
        </Item>)}
        {unitChanged && <Item tag="단위" title={`${c.unit} → ${unit}`}>예전 기록의 숫자는 그대로 두고 단위 이름만 바꿔요.</Item>}
        {ruleAsk && <Item tag="1번의 기준" title={`지금은 ${c.rule}`}>
          {broken
            ? `${lostW}${josa(lostW, '을', '를')} 안 남기면 기준을 자동으로 못 세요.${target ? ` 기준을 ${tw}${josa(tw, '으로', '로')} 바꿀까요?` : ' 어떻게 할까요?'}`
            : `이제 ${gotW}도 남겨요. 기준을 ${tw}${josa(tw, '으로', '로')} 바꿀 수도 있어요.`}
        </Item>}
      </div></div>

      {ruleAsk && <div style="margin-top:12px">
        <div style="display:flex;flex-direction:column;gap:6px">
          {target && choice(ruleAct === 'switch', `${tw}${josa(tw, '으로', '로')} 바꿀게요`, () => setRuleAct('switch'))}
          {choice(ruleAct === 'keep', broken ? '기록할 때 직접 고를게요' : '지금 기준 그대로 둘게요', () => setRuleAct('keep'))}
          {broken && choice(ruleAct === 'clear', '기준 없이, 하기만 하면 1번', () => setRuleAct('clear'))}
        </div>
        {ruleAct === 'switch' && rd && <div style="margin-top:12px">
          <RuleEditor d={rd} units={[target]} shape={c.shape} color={c.color} onChange={setRd} />
        </div>}
        {ruleAct === 'keep' && broken && <div class="t12 soft" style="margin-top:8px;line-height:1.55">그냥 찍으면 1번, "조금만 했어요"를 누르면 0.5번으로 세요.</div>}
      </div>}

      <div class="row" style="gap:10px;margin-top:16px;padding:12px;border:1.5px dashed #111">
        <Emblem shape={c.shape} color={c.color} size={22} /><span class="t13 b">{stampCount > 0 ? `쌓인 ${fmt(stampCount)}번은 하나도 안 바뀌어요.` : '쌓인 기록은 하나도 안 바뀌어요.'}</span>
      </div>
      <button class="btn" style="margin-top:16px" onClick={apply}>이렇게 바꾸기</button>
      <button class="ghost" onClick={() => setStep(1)}>다시 고르기</button>
    </div>
  )
}
