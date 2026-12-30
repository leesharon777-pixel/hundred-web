import { useState, useEffect } from 'preact/hooks'
import {
  challenges, records, roundRecords, total, fmt, stamps, goal, weekCount, todayCount, dateLabel, timeLabel, updateChallenge, deleteChallenge,
  deleteRecord, cumulative, suggestion, skipSuggestion, parseRule, ruleText, ruleUnits, dayOf,
} from './store.js'
import { syncMe } from './crew.js'
import { TopBar, Dots, Stamp, Sheet, Num, col, Emblem } from './ui.jsx'
import { TinyPicker } from './tiny.jsx'
import { RuleEditor, RuleSuggest } from './rule.jsx'
import { ModePicker } from './mode.jsx'
import { again, openComplete } from './complete.jsx'
import { go, back } from './nav.js'

export function Detail({ cid, toast }) {
  const c = challenges.value.find((x) => x.id === cid)
  const [menu, setMenu] = useState(false)
  const [sheet, setSheet] = useState(null)
  const [name, setName] = useState(c?.name || '')
  const [rd, setRd] = useState(null)
  const [tiny, setTiny] = useState('')
  const recs = c ? roundRecords(c) : []
  const sg = c && c.status === 'active' && total(recs) < 100 ? suggestion(c, recs) : null
  const [asked, setAsked] = useState(false)
  useEffect(() => { if (sg && !asked && !sheet) { setAsked(true); setSheet('suggest') } }, [sg])
  if (!c) return <div class="screen"><TopBar onBack={back} /><div class="page">이 도전은 지워졌어요.</div></div>

  const t = total(recs); const g = goal(c)
  const cells = stamps(recs)
  const tInt = Math.floor(t); const frac = t - tInt
  const pct = Math.round((t / g) * 1000) / 10
  const cum = cumulative(c.id)
  const started = recs[0]?.at
  const sumAmount = c.trackAmount ? records.value.filter((r) => r.cid === c.id).reduce((s, r) => s + (r.amount || 0), 0) : 0
  const R = 52; const circ = 2 * Math.PI * R

  const openRule = () => { setRd(parseRule(c.rule, { n: 10, u: c.trackAmount && c.unit ? c.unit : '분' })); setSheet('rule') }

  return (
    <div class="screen">
      <div class="layer">
        <TopBar onBack={back} right={<Dots onClick={() => setMenu(true)} />} />
        <div class="page scroll">
          <div class="row" style="gap:12px;align-items:flex-start">
            <div style="flex:1;min-width:0">
              <h1 class="h" style="font-size:28px">{c.name}</h1>
              <div class="h" style="font-size:66px;line-height:1;margin-top:8px;white-space:nowrap">{tInt}{frac > 0 && <span style="font-size:34px">.5</span>}<span style="font-size:22px">/{g}</span></div>
            </div>
            <svg width="128" height="128" viewBox="0 0 128 128" aria-label={`${pct}%`}>
              <circle cx="64" cy="64" r={R} fill="none" stroke="#E3DED3" stroke-width="20" />
              <circle cx="64" cy="64" r={R} fill="none" stroke={col(c.color)} stroke-width="20" stroke-dasharray={`${(circ * t) / g} ${circ}`} transform="rotate(-90 64 64)" />
              <circle cx="64" cy="64" r={R + 10} fill="none" stroke="#111" stroke-width="2" /><circle cx="64" cy="64" r={R - 10} fill="none" stroke="#111" stroke-width="2" />
              <text x="64" y="72" text-anchor="middle" font-family="Hanbit" font-size="22">{pct}%</text>
            </svg>
          </div>
          <div class="t13" style="margin-top:8px">{c.round > 1 ? `${c.round}판째, ` : ''}{started ? `${dateLabel(started)}에 시작해 ${Math.floor((Date.now() - started) / 864e5) + 1}일째` : '첫 도장을 기다리고 있어요'}</div>
          {c.rule && <div class="t12 soft">1번의 기준은 {c.rule}</div>}

          <div class="card" style="margin-top:16px;padding:14px;display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:6px 0;justify-items:center">
            {Array.from({ length: g }, (_, i) => <Stamp shape={c.shape} color={c.color} kind={cells[i] || 'E'} size={24} ring={i === cells.length - 1 && dayOf(recs[recs.length - 1]?.at || 0) === dayOf(Date.now())} />)}
          </div>

          <div class="row" style="margin-top:12px;gap:0">
            <Stat label="이번 주" value={`${weekCount(recs)}번`} dark />
            <Stat label="오늘" value={`${todayCount(recs)}번`} />
            <Stat label="지금까지" value={c.trackAmount ? `${sumAmount.toLocaleString('ko-KR')}${c.unit}` : `${fmt(cum)}번`} yellow />
          </div>

          <div style="margin-top:28px">
            <div class="label">최근 기록</div>
            <div class="card" style="margin-top:8px">
              {recs.length === 0 && <div class="t14 soft" style="padding:16px">아직 기록이 없어요.</div>}
              {[...recs].reverse().slice(0, 30).map((r, i) => (
                <button onClick={() => go(`rec/${c.id}/${r.id}`)} class="row" style={`width:100%;gap:12px;padding:12px 16px;border:0;background:transparent;text-align:left;${i ? 'border-top:1.5px solid #111' : ''}`}>
                  <Stamp shape={c.shape} color={c.color} kind={r.full ? 'F' : 'H'} size={20} />
                  <span style="flex:1;min-width:0"><span class="t14 b">{dateLabel(r.at)} {timeLabel(r.at)}</span>
                    <span class="t12 soft" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{[c.trackAmount && r.amount ? r.amount + c.unit : '', c.trackTime && r.minutes ? r.minutes + '분' : '', r.memo, r.small ? '작게 했어요' : ''].filter(Boolean).join(', ') || (r.full ? '1번' : '0.5번')}</span></span>
                  <span class="t12 muted">고치기</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div class="bottom">{c.status === 'dropped' ? <button class="btn" onClick={() => { updateChallenge(c.id, { status: 'active' }); syncMe(); toast(`${c.name}, 다시 이어가요`) }}>다시 이어서 하기</button>
        : c.status === 'done' ? <button class="btn" onClick={() => again(c, toast)}>한 판 더</button>
          : t >= 100 ? <button class="btn" onClick={() => openComplete(c)}>다 채웠어요</button>
            : <button class="btn" onClick={() => go(`rec/${c.id}`)}>기록하기</button>}</div>

      {menu && <><div style="position:fixed;inset:0;z-index:21" onClick={() => setMenu(false)} /><div class="menu" role="menu">
        <button onClick={() => { setMenu(false); setName(c.name); setSheet('rename') }}>이름 바꾸기</button>
        <button onClick={() => { setMenu(false); setSheet('mark') }}>모양 바꾸기</button>
        <button onClick={() => { setMenu(false); setSheet('mode') }}>기록 방식 바꾸기</button>
        <button onClick={() => { setMenu(false); openRule() }}>{c.rule ? '1번의 기준 바꾸기' : '1번의 기준 정하기'}</button>
        <button onClick={() => { setMenu(false); setTiny(c.tiny || ''); setSheet('tiny') }}>{c.tiny ? '작은 시작 바꾸기' : '작은 시작 정하기'}</button>
        {c.status === 'active' && <button onClick={() => { setMenu(false); setSheet('drop') }}>잠시 내려놓기</button>}
        <button style="color:var(--red)" onClick={() => { setMenu(false); setSheet('delete') }}>이 도전 지우기</button>
      </div></>}

      <Sheet open={sheet === 'mark'} onClose={() => setSheet(null)}>
        {sheet === 'mark' && <MarkPicker c={c} onDone={(shape, color) => { updateChallenge(c.id, { shape, color }); setSheet(null) }} />}
      </Sheet>
      <Sheet open={sheet === 'mode'} onClose={() => setSheet(null)}>
        {sheet === 'mode' && <ModePicker c={c} stampCount={t} onDone={(patch) => { updateChallenge(c.id, patch); setSheet(null) }} />}
      </Sheet>
      <Sheet open={sheet === 'tiny'} onClose={() => setSheet(null)}>
        <h2 class="h" style="font-size:24px">이것만 해도 {c.rule ? '0.5번' : '1번'}</h2>
        {sheet === 'tiny' && <TinyPicker name={c.name} value={tiny} onChange={setTiny} worth={c.rule ? '0.5번' : '1번'} shape={c.shape} color={c.color} />}
        <button class="btn" style="margin-top:16px" disabled={!tiny.trim()} onClick={() => { updateChallenge(c.id, { tiny: tiny.trim() }); setSheet(null) }}>정하기</button>
        {c.tiny && <button class="ghost" onClick={() => { updateChallenge(c.id, { tiny: '' }); setSheet(null) }}>홈에서 안 보이게 하기</button>}
      </Sheet>
      <Sheet open={sheet === 'rename'} onClose={() => setSheet(null)}>
        <h2 class="h" style="font-size:24px">이름 바꾸기</h2>
        <input class="field" style="margin-top:16px" value={name} onInput={(e) => setName(e.currentTarget.value)} />
        <button class="btn" style="margin-top:16px" disabled={!name.trim()} onClick={() => { updateChallenge(c.id, { name: name.trim() }); syncMe(); setSheet(null) }}>바꾸기</button>
      </Sheet>

      <Sheet open={sheet === 'rule' && rd} onClose={() => setSheet(null)}>
        <h2 class="h" style="font-size:24px">{c.rule ? '1번의 기준 바꾸기' : '1번의 기준 정하기'}</h2>
        <p class="t14 soft" style="margin:6px 0 16px;line-height:1.5">이미 찍은 도장은 그대로 두고, 다음 기록부터 새 기준으로 세요.</p>
        {rd && <RuleEditor d={rd} units={ruleUnits(c.unit, c.trackAmount)} shape={c.shape} color={c.color} onChange={setRd} />}
        <button class="btn" style="margin-top:16px" onClick={() => { updateChallenge(c.id, { rule: ruleText(rd) }); setSheet(null) }}>정하기</button>
        {c.rule && <button class="ghost" onClick={() => { updateChallenge(c.id, { rule: '' }); setSheet(null) }}>기준 없애기</button>}
      </Sheet>

      <Sheet open={sheet === 'suggest' && !!sg} onClose={() => { skipSuggestion(c, recs.length); setSheet(null) }}>
        {sg && <RuleSuggest count={recs.length} s={sg} color={col(c.color)}
          onSet={() => { updateChallenge(c.id, { rule: `${sg.n}${sg.u} 이상` }); setSheet(null) }}
          onEdit={() => { setRd({ n: sg.n, u: sg.u }); setSheet('rule') }}
          onSkip={() => { skipSuggestion(c, recs.length); setSheet(null) }} />}
      </Sheet>

      <Sheet open={sheet === 'drop'} onClose={() => setSheet(null)}>
        <h2 class="h" style="font-size:24px">잠시 내려놓을까요?</h2>
        <p class="t14 soft" style="margin:8px 0 16px;line-height:1.5">찍은 도장은 그대로 있어요. 홈에서 배지를 누르면 보관함이 열리고, 거기서 언제든 이어서 할 수 있어요.</p>
        <button class="btn" onClick={() => { updateChallenge(c.id, { status: 'dropped', droppedAt: Date.now() }); syncMe(); toast(`${c.name}, 잠시 내려놓았어요`); location.replace('#') }}>내려놓기</button>
        <button class="ghost" style="margin-top:8px" onClick={() => setSheet(null)}>계속 하기</button>
      </Sheet>

      <Sheet open={sheet === 'delete'} onClose={() => setSheet(null)}>
        <h2 class="h" style="font-size:24px">이 도전을 지울까요?</h2>
        <p class="t14 soft" style="margin:8px 0 16px;line-height:1.5">기록 {recs.length}개도 함께 지워지고, 되돌릴 수 없어요.</p>
        <button class="btn" style="background:var(--red);border-color:var(--red);box-shadow:none" onClick={() => { deleteChallenge(c.id); syncMe(); location.replace('#') }}>지우기</button>
        <button class="ghost" style="margin-top:8px" onClick={() => setSheet(null)}>그대로 두기</button>
      </Sheet>
    </div>
  )
}

function Stat({ label, value, dark, yellow }) {
  const bg = dark ? '#111' : yellow ? 'var(--yellow)' : '#fff'
  return (
    <div style={`flex:1;padding:12px;border:2px solid #111;background:${bg};color:${dark ? 'var(--cream)' : '#111'};margin-left:-2px`}>
      <div class="t12">{label}</div>
      <div class="h" style="font-size:20px;margin-top:2px;white-space:nowrap"><Num text={value} /></div>
    </div>
  )
}

export function deleteRec(id) { deleteRecord(id) }

/* ───────── 도전 모양 바꾸기 ───────── */
export function MarkPicker({ c, onDone }) {
  const [sh, setSh] = useState(c.shape || 'circle'); const [co, setCo] = useState(c.color || 'red')
  const cell = (on) => `flex:1;min-width:0;height:80px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:#fff;color:#111;border:${on ? '3.5px solid #111' : '1.5px solid #444'};${on ? 'box-shadow:4px 4px 0 #111' : ''}`
  return (
    <div>
      <div class="row" style="gap:12px;align-items:center">
        <div style="flex:1"><h2 class="h" style="font-size:24px;margin:0">모양 바꾸기</h2>
          <p class="t13 soft" style="margin:4px 0 0;line-height:1.5">홈에 보이는 표시가 바뀌어요.</p></div>
        <div style="width:84px;height:84px;flex:none;display:flex;align-items:center;justify-content:center;background:#fff;border:2px solid #111"><Emblem shape={sh} color={co} size={44} /></div>
      </div>
      <div class="t13 b" style="margin-top:18px">모양</div>
      <div style="display:flex;gap:8px;margin-top:8px">
        {[['circle', '원'], ['square', '네모'], ['tri', '세모'], ['diamond', '마름모']].map(([id, n]) =>
          <button aria-pressed={id === sh} style={cell(id === sh)} onClick={() => setSh(id)}><Emblem shape={id} color={co} size={28} /><span class="t12 b">{n}</span></button>)}
      </div>
      <div class="t13 b" style="margin-top:16px">색</div>
      <div style="display:flex;gap:8px;margin-top:8px">
        {[['red', '빨강'], ['blue', '파랑'], ['yellow', '노랑'], ['black', '검정']].map(([id, n]) =>
          <button aria-pressed={id === co} style={cell(id === co)} onClick={() => setCo(id)}><span style={`width:28px;height:28px;background:${col(id)};${id === 'yellow' ? 'border:2px solid #111;box-sizing:border-box' : ''}`} /><span class="t12 b">{n}</span></button>)}
      </div>
      <button class="btn" style="margin-top:20px" onClick={() => onDone(sh, co)}>바꾸기</button>
    </div>
  )
}
