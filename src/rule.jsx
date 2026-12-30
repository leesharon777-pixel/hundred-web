import { useState } from 'preact/hooks'
import { Stamp } from './ui.jsx'
import { ruleStep, josa, parseRule, ruleText, ruleUnits } from './store.js'

/** 1번의 기준 정하기·바꾸기 창. 도전 메뉴와 기록 화면에서 같이 쓴다 */
export function RuleSheet({ c, init, onDone, embed }) {
  const [rd, setRd] = useState(init || parseRule(c.rule, { n: 10, u: c.trackAmount && c.unit ? c.unit : '분' }))
  return (
    <div>
      {!embed && <h2 class="h" style="font-size:24px">{c.rule ? '1번의 기준 바꾸기' : '1번의 기준 정하기'}</h2>}
      <p class="t14 soft" style={`margin:${embed ? 0 : 6}px 0 16px;line-height:1.5`}>이미 찍은 도장은 그대로 두고, 다음 기록부터 새 기준으로 세요.</p>
      <RuleEditor d={rd} units={ruleUnits(c.unit, c.trackAmount)} shape={c.shape} color={c.color} onChange={setRd} />
      <button class="btn" style="margin-top:16px" disabled={!ruleText(rd)} onClick={() => onDone(ruleText(rd))}>정하기</button>
      {c.rule && <button class="ghost" onClick={() => onDone('')}>기준 없애기</button>}
    </div>
  )
}

/** 숫자는 −/+로, 단위는 칩으로. 아래에 도장으로 어떻게 세는지 보여 준다 */
export function RuleEditor({ d, units, shape, color, onChange }) {
  const what = d.u === '직접' ? (d.text || '').trim() || '기준만큼 하면' : `${d.n}${d.u}부터`
  return (
    <div>
      {d.u !== '직접' && <div class="row" style="gap:10px">
        <div class="step" style="background:var(--cream);height:48px">
          <button style="width:44px;height:44px;font-size:22px" aria-label="줄이기" onClick={() => onChange({ ...d, n: Math.max(1, d.n - ruleStep(d.u)) })}>−</button>
          <span class="v h" style="width:56px;flex:none;font-size:26px;line-height:44px">{d.n}</span>
          <button style="width:44px;height:44px;font-size:22px" aria-label="늘리기" onClick={() => onChange({ ...d, n: Math.min(999, d.n + ruleStep(d.u)) })}>+</button>
        </div>
        <span class="h" style="font-size:20px;white-space:nowrap">{d.u}이면 1번</span>
      </div>}
      {new Set([...units, d.u]).size > 1 && <div class="chips" style="margin-top:12px">
        {[...new Set([...units, d.u])].map((u) => <button class={'chip' + (d.u === u ? ' on' : '')} style="height:40px" onClick={() => onChange(u === d.u ? d : { ...d, u, n: u === '분' ? Math.max(15, d.n) : d.n })}>{u}</button>)}
      </div>}
      {d.u === '직접' && <input class="field" style="margin-top:10px" value={d.text || ''} placeholder="예: 한 세트 다 하면" maxLength={20} onInput={(e) => onChange({ ...d, text: e.currentTarget.value })} />}
      <div style="margin-top:12px;padding:12px;border:1.5px dashed #111;display:flex;flex-direction:column;gap:8px">
        <div class="row t13" style="gap:10px"><Stamp shape={shape} color={color} kind="F" size={22} ring />{what} 1번</div>
        <div class="row t13" style="gap:10px"><Stamp shape={shape} color={color} kind="H" size={22} ring />조금만 해도 0.5번, 두 개 모이면 1번</div>
      </div>
    </div>
  )
}

/** 기록이 쌓인 뒤 뜨는 제안 */
export function RuleSuggest({ count, s, color, onSet, onEdit, onSkip }) {
  const { n, u, vals, typical } = s
  const max = Math.max(...vals, n)
  return (
    <div>
      <div class="t13 b">기록이 {count}번 쌓였어요</div>
      <h2 class="h" style="font-size:28px;margin-top:6px">이제 1번의 기준을<br />정해 볼까요?</h2>
      <p class="t14 soft" style="line-height:1.6;margin:8px 0 0">지금까지 보통 {typical}{u}쯤 했어요.<br />{n < typical ? '조금 넉넉하게 ' : ''}{n}{u}{josa(u, '을', '를')} 1번으로 하면 어때요?</p>
      <div style="position:relative;height:120px;margin-top:18px;display:flex;gap:10px;align-items:flex-end">
        {vals.map((v) => <div style={`flex:1;height:${Math.max(22, (96 * v) / max)}px;background:${color};border:2px solid #111;display:flex;justify-content:center;align-items:flex-end;padding-bottom:2px`}><span class="h" style="color:var(--cream);font-size:15px">{v}</span></div>)}
        <div style={`position:absolute;left:0;right:0;bottom:${(96 * n) / max}px;border-top:2px dashed #111`} />
        <div class="t12 b" style={`position:absolute;left:0;bottom:${(96 * n) / max + 4}px;background:var(--cream);padding-right:4px`}>{n}{u}</div>
      </div>
      <button class="btn" style="margin-top:20px" onClick={onSet}>{n}{u}{josa(u, '으로', '로')} 정하기</button>
      <div class="row" style="margin-top:8px"><button class="link" onClick={onEdit}>숫자 바꾸기</button><button class="ghost" onClick={onSkip}>아직 안 정할래요</button></div>
      <div class="t12 soft" style="text-align:center;margin-top:4px">찍은 도장은 그대로예요. 나중에 바꿀 수도 있어요.</div>
    </div>
  )
}
