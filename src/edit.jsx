import { useState } from 'preact/hooks'
import { challenges, records, updateChallenge, unitPatch, units, parseRule, roundRecords, total, fmt } from './store.js'
import { syncMe } from './crew.js'
import { TopBar, Emblem, col } from './ui.jsx'
import { ModePicker } from './mode.jsx'
import { RuleSheet } from './rule.jsx'
import { TinyPicker } from './tiny.jsx'
import { back } from './nav.js'

const SHAPES = [['circle', '원'], ['square', '네모'], ['tri', '세모'], ['diamond', '마름모']]
const COLS = [['red', '빨강'], ['blue', '파랑'], ['yellow', '노랑'], ['black', '검정']]
const nameOf = (list, id) => (list.find((x) => x[0] === id) || list[0])[1]
const clean = (u) => u.replace(/\s+/g, '') // 기준 문구에서 단위를 다시 읽으므로 띄어쓰기는 뺀다

function Row({ label, value, on, onClick, children }) {
  return (
    <div class="fold">
      <button class="row" aria-expanded={on} onClick={onClick} style="width:100%;min-height:60px;padding:8px 16px;gap:12px;border:0;background:transparent;text-align:left">
        <span class="t14 soft" style="width:76px;flex:none">{label}</span>
        <span class="b row" style="flex:1;min-width:0;font-size:16px;gap:8px;line-height:1.3">{value}</span>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#111" stroke-width="2.2" style="flex:none" aria-hidden="true"><path d={on ? 'M3 10.5l5-5 5 5' : 'M3 5.5l5 5 5-5'} /></svg>
      </button>
      {on && <div style="padding:4px 16px 16px">{children}</div>}
    </div>
  )
}

/** 도전에서 정한 것을 모두 보여 주고, 누른 것만 그 자리에서 바꾼다. 찍은 도장은 건드리지 않는다 */
export function EditList({ c, onChange }) {
  const [on, setOn] = useState(null)
  const [name, setName] = useState(c.name)
  const [tiny, setTiny] = useState(c.tiny || '')
  const put = (patch, stay) => { updateChallenge(c.id, patch); onChange?.(); if (!stay) setOn(null) }
  const tap = (k) => { setName(c.name); setTiny(c.tiny || ''); setOn(on === k ? null : k) }
  const rd = parseRule(c.rule, null)
  const n = total(roundRecords(c))
  const keeps = [c.trackAmount && '숫자', c.trackTime && '시간', c.trackMemo && '메모', c.trackCondition && '컨디션'].filter(Boolean).join(', ')
  const row = (k, label, value, body) => <Row label={label} value={value} on={on === k} onClick={() => tap(k)}>{on === k && body()}</Row>
  return (
    <div>
      <div class="card shadow">
        {row('name', '이름', c.name, () => <>
          <input class="field" aria-label="도전 이름" value={name} maxLength={30} onInput={(e) => setName(e.currentTarget.value)} />
          <button class="btn" style="margin-top:12px" disabled={!name.trim()} onClick={() => { put({ name: name.trim() }); syncMe() }}>바꾸기</button></>)}
        {row('mark', '모양', <><Emblem shape={c.shape} color={c.color} size={22} />{nameOf(COLS, c.color)} {nameOf(SHAPES, c.shape)}</>, () =>
          <MarkPicker embed c={c} onDone={(shape, color) => put({ shape, color }, true)} />)}
        {row('mode', '남길 것', keeps || '없음', () => <ModePicker embed c={c} stampCount={n} onDone={put} />)}
        {c.trackAmount && row('unit', '단위', c.unit || '없음', () => <>
          <UnitPicker embed c={c} onDone={(u) => put(unitPatch(c, u), true)} />
          {rd && rd.u === c.unit && <div class="t12 soft" style="margin-top:10px">1번의 기준도 같이 바뀌어요.</div>}</>)}
        {row('rule', '1번의 기준', !rd ? '하기만 하면 1번' : rd.u === '직접' ? rd.text : `${rd.n}${rd.u}부터`, () => <RuleSheet embed c={c} onDone={(rule) => put({ rule })} />)}
        {row('tiny', '작은 시작', c.tiny || '없음', () => <>
          <TinyPicker name={c.name} value={tiny} onChange={setTiny} worth={c.rule ? '0.5번' : '1번'} shape={c.shape} color={c.color} />
          <button class="btn" style="margin-top:12px" disabled={!tiny.trim()} onClick={() => put({ tiny: tiny.trim() })}>정하기</button>
          {c.tiny && <button class="ghost" style="margin-top:4px" onClick={() => put({ tiny: '' })}>홈에서 안 보이게 하기</button>}</>)}
      </div>
      {n > 0 && <div class="row t13 b" style="gap:10px;margin-top:20px"><Emblem shape={c.shape} color={c.color} size={18} />쌓인 {fmt(n)}번은 그대로예요.</div>}
    </div>
  )
}

export function EditScreen({ cid }) {
  const c = challenges.value.find((x) => x.id === cid)
  records.value // 기록이 바뀌면 다시 그린다
  return (
    <div class="screen">
      <TopBar onBack={back} title="도전 바꾸기" />
      <div class="page" style="padding-top:12px;padding-bottom:40px">{c ? <EditList c={c} /> : '이 도전은 지워졌어요.'}</div>
    </div>
  )
}

/* ───────── 단위 바꾸기 ───────── */
export function UnitPicker({ c, onDone, embed }) {
  const common = [...new Set([...units(c.name), '쪽', '회', '개', '분', 'km'])].slice(0, 8)
  const [u, setU] = useState(c.unit || ''); const [custom, setCustom] = useState(!!c.unit && !common.includes(c.unit))
  return (
    <div>
      {!embed && <h2 class="h" style="font-size:24px;margin:0">단위 바꾸기</h2>}
      <p class="t14 soft" style={`margin:${embed ? 0 : 6}px 0 0;line-height:1.5`}>{embed ? '' : '이 도전의 단위가 바뀌어요. '}지난 기록의 숫자는 그대로 둬요.</p>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px">
        {common.map((x) => <button class={'chip' + (!custom && u === x ? ' on' : '')} aria-pressed={!custom && u === x} onClick={() => { setCustom(false); setU(x); if (embed) onDone(x) }}>{x}</button>)}
      </div>
      <button class={'chip' + (custom ? ' on' : '')} style="width:100%;margin-top:8px" onClick={() => { setCustom(true); if (common.includes(u)) setU('') }}>직접 쓰기</button>
      {custom && <input class="field" style="margin-top:10px" aria-label="단위" maxLength={6} placeholder="예: 페이지" value={u} onInput={(e) => setU(e.currentTarget.value)} />}
      {(!embed || custom) && <button class="btn" style="margin-top:18px" disabled={!clean(u)} onClick={() => onDone(clean(u))}>바꾸기</button>}
    </div>
  )
}

/* ───────── 도전 모양 바꾸기 ───────── */
export function MarkPicker({ c, onDone, embed }) {
  const [sh, setSh] = useState(c.shape || 'circle'); const [co, setCo] = useState(c.color || 'red')
  const cell = (on) => `flex:1;min-width:0;height:80px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:#fff;color:#111;border:${on ? '3.5px solid #111' : '1.5px solid #444'};${on ? 'box-shadow:4px 4px 0 #111' : ''}`
  const pick = (s, k) => { setSh(s); setCo(k); if (embed) onDone(s, k) }
  return (
    <div>
      {!embed && <div class="row" style="gap:12px;align-items:center">
        <div style="flex:1"><h2 class="h" style="font-size:24px;margin:0">모양 바꾸기</h2>
          <p class="t13 soft" style="margin:4px 0 0;line-height:1.5">홈에 보이는 표시가 바뀌어요.</p></div>
        <div style="width:84px;height:84px;flex:none;display:flex;align-items:center;justify-content:center;background:#fff;border:2px solid #111"><Emblem shape={sh} color={co} size={44} /></div>
      </div>}
      <div class="t13 b" style={embed ? '' : 'margin-top:18px'}>모양</div>
      <div style="display:flex;gap:8px;margin-top:8px">
        {SHAPES.map(([id, n]) =>
          <button aria-pressed={id === sh} style={cell(id === sh)} onClick={() => pick(id, co)}><Emblem shape={id} color={co} size={28} /><span class="t12 b">{n}</span></button>)}
      </div>
      <div class="t13 b" style="margin-top:16px">색</div>
      <div style="display:flex;gap:8px;margin-top:8px">
        {COLS.map(([id, n]) =>
          <button aria-pressed={id === co} style={cell(id === co)} onClick={() => pick(sh, id)}><span style={`width:28px;height:28px;background:${col(id)};${id === 'yellow' ? 'border:2px solid #111;box-sizing:border-box' : ''}`} /><span class="t12 b">{n}</span></button>)}
      </div>
      {!embed && <button class="btn" style="margin-top:20px" onClick={() => onDone(sh, co)}>바꾸기</button>}
    </div>
  )
}
