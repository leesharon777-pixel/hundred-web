import { useState } from 'preact/hooks'
import { tinyIdeas } from './store.js'
import { Emblem } from './ui.jsx'

/** 큰 도전과 제일 작게 하는 법의 짝. 설명 대신 예시로 보여 준다 */
export const PAIRS = [
  { name: '책 읽기', tiny: '책 펴기', shape: 'circle', color: 'red' },
  { name: '운동하기', tiny: '운동화 신기', shape: 'square', color: 'blue' },
  { name: '일기 쓰기', tiny: '한 단어 쓰기', shape: 'tri', color: 'yellow' },
  { name: '방 정리', tiny: '물건 하나 치우기', shape: 'diamond', color: 'black' },
]

export function TinyExamples({ onPick }) {
  return (
    <div class="card shadow" style="margin-top:10px">
      {PAIRS.map((p, i) => (
        <button class="row" onClick={() => onPick(p)} style={`width:100%;height:64px;padding:0 16px;border:0;background:transparent;text-align:left;${i ? 'border-top:1.5px solid #111' : ''}`}>
          <span class="t14 soft" style="width:72px;flex:none;white-space:nowrap">{p.name}</span>
          <svg width="20" height="12" viewBox="0 0 20 12" fill="none" stroke="#111" stroke-width="2" style="margin-right:12px;flex:none" aria-hidden="true"><path d="M0 6h18M13 1l5 5-5 5" /></svg>
          <span class="b" style="flex:1;min-width:0;font-size:16px;line-height:1.25">{p.tiny}</span>
          <span class="h" style="font-size:17px;margin:0 10px 0 6px;white-space:nowrap">1번</span>
          <Emblem shape={p.shape} color={p.color} size={24} />
        </button>
      ))}
    </div>
  )
}

/** 제일 작게 하는 법 고르기. 고른 것 옆에 몇 번으로 세는지 도장과 함께 보여 준다 */
export function TinyPicker({ name, value, onChange, worth, shape, color }) {
  const ideas = tinyIdeas(name)
  const [custom, setCustom] = useState(!!value && !ideas.includes(value))
  const mark = <><span class="h" style="font-size:20px;white-space:nowrap">{worth}</span><Emblem shape={shape} color={color} size={24} stroke={color === 'yellow' ? 2 : 0} /></>
  return (
    <div role="radiogroup" style="display:flex;flex-direction:column;gap:10px;margin-top:10px">
      {ideas.map((x) => {
        const on = !custom && value === x
        return (
          <button role="radio" aria-checked={on} onClick={() => { setCustom(false); onChange(x) }} class={'card row' + (on ? ' shadow' : '')}
            style={`height:56px;padding:0 16px;gap:12px;text-align:left;width:100%;background:${on ? 'var(--yellow)' : '#fff'}`}>
            <span class={'radio' + (on ? ' on' : '')} /><span class="b" style="flex:1;font-size:16px">{x}</span>{on && mark}
          </button>
        )
      })}
      {custom
        ? <div class="row" style="gap:12px"><input class="field" style="flex:1;min-width:0" aria-label="제일 작게 하는 법" value={value} maxLength={16} placeholder="예: 앱 열어 보기" onInput={(e) => onChange(e.currentTarget.value)} />{mark}</div>
        : <button class="link" style="width:auto;align-self:flex-start;padding:0 8px 0 0" onClick={() => { setCustom(true); onChange('') }}>직접 쓰기</button>}
    </div>
  )
}
