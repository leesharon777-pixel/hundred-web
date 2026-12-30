import { challenges, records, roundRecords, total, fmt, todayCount, due, goal, addRecord, patchRecord, today, dayOf, dateLabel, weekday } from './store.js'
import { onRecord, rooms } from './crew.js'
import { Emblem, Num, col } from './ui.jsx'
import { Badge, myBadges } from './badges.jsx'
import { openComplete } from './complete.jsx'
import { go } from './nav.js'

export function Home({ toast }) {
  const list = challenges.value.filter((c) => c.status === 'active')
  const all = records.value
  const todayRecs = all.filter((r) => dayOf(r.at) === today())
  const byC = list.map((c) => ({ c, n: todayRecs.filter((r) => r.cid === c.id).length })).filter((x) => x.n > 0)
  const withDue = list.filter((c) => c.dueEnd != null)
  const slow = list.filter((c) => c.dueEnd == null)
  const now = Date.now()
  const bdg = myBadges()

  const plus = (c, e) => {
    e.stopPropagation()
    const before = total(roundRecords(c))
    const id = addRecord({ cid: c.id, round: c.round, full: true, quick: true })
    const now = () => total(roundRecords(c))
    // 기준이 있으면 "작게 했어요"로 0.5번이 될 수 있어서, 알림이 닫힐 때 친구 방에 알린다
    let sent = false
    const send = () => { if (!sent) { sent = true; onRecord(c, now(), before, '') } }
    if (!c.rule) send()
    if (!c.rule && now() >= 100) return // 100번째는 축하 화면이 바로 열린다
    toast({
      text: `1번 쌓였어요. 지금 ${fmt(now())}번`, sub: '여기서 끝내도 충분해요.', onClose: send,
      actions: [
        ['작게 했어요', () => {
          patchRecord(id, { small: true, full: !c.rule, quick: false })
          toast(c.rule ? `0.5번으로 남겼어요. 지금 ${fmt(now())}번` : `작게 해도 1번이에요. 지금 ${fmt(now())}번`)
        }],
        ['더 남기기', () => go(`rec/${c.id}/${id}`)], // 화면이 바뀌면 알림도 닫힌다
      ],
    })
  }

  return (
    <div class="screen">
      <div class="deco" style="right:-70px;top:-50px;width:220px;height:220px;border-radius:50%;background:var(--red)" />
      <div class="deco" style="right:96px;top:calc(var(--top) + 64px);width:64px;height:64px;background:var(--blue)" />
      <div class="layer page scroll">
        <div class="t14 b" style="padding-top:18px">{dateLabel(now)} {weekday(now)}요일</div>
        <div class="t14 b" style="margin-top:20px">오늘 쌓은 기록</div>
        <div class="h" style="font-size:76px;line-height:1;margin-top:6px"><Num text={`${todayRecs.length}번`} k="u5" /></div>
        <div class="row t13" style="gap:12px;margin-top:8px;flex-wrap:wrap;min-height:20px">
          {byC.map(({ c, n }) => <span class="row" style="gap:4px"><Emblem shape={c.shape} color={c.color} size={12} /><span class="b">{c.name.split(' ')[0]} {n}</span></span>)}
          {list.length > byC.length && <span class="soft">아직 {list.length - byC.length}개</span>}
        </div>

        {list.length === 0 && (
          <div style="margin-top:40px">
            <h2 class="h" style="font-size:30px">첫 도전을<br />만들어 볼까요?</h2>
            <p class="t14 soft" style="line-height:1.6;margin:10px 0 0">무엇이든 100번. 하루에 몇 번을 해도, 며칠을 쉬어도 괜찮아요.</p>
          </div>
        )}
        {withDue.length > 0 && <Section title="기한 있는 도전" sub="빠듯한 것부터">{withDue.map((c) => <Card c={c} onPlus={plus} />)}</Section>}
        {slow.length > 0 && <Section title="천천히 쌓는 도전" sub="기한 없음">{slow.map((c) => <Card c={c} onPlus={plus} />)}</Section>}

        <button class="card shadow row" style="width:100%;margin-top:24px;padding:16px;background:var(--yellow);gap:12px;text-align:left" onClick={() => go('crew')}>
          <span style="display:flex"><Emblem shape="circle" color="red" size={20} stroke={2} /><span style="margin-left:-6px"><Emblem shape="square" color="blue" size={20} stroke={2} /></span></span>
          <span class="h" style="flex:1;font-size:19px">{rooms.value.length > 1 ? `친구 방 ${rooms.value.length}개` : rooms.value.length ? '친구 방 들어가기' : '친구랑 같이 하기'}</span>
          <span class="t12 b">열기</span>
        </button>
        <button class="card shadow row" style="width:100%;margin-top:12px;padding:10px 16px;gap:12px;text-align:left" onClick={() => go('badges')}>
          <Badge k={Math.max(0, bdg.top)} size={40} locked={bdg.top < 0 && 'light'} />
          <span class="h" style="flex:1;font-size:19px">{bdg.count ? `모은 배지 ${bdg.count}개` : '배지 모으기'}</span>
          <span class="t12 b">열기</span>
        </button>
      </div>
      <div class="bottom"><button class="btn blue" onClick={() => go('new')}>+ 새 도전 시작</button></div>
    </div>
  )
}

function Section({ title, sub, children }) {
  return (
    <div style="margin-top:28px">
      <div class="row" style="justify-content:space-between"><span class="b" style="font-size:16px">{title}</span><span class="t12 soft">{sub}</span></div>
      <div style="display:flex;flex-direction:column;gap:12px;margin-top:10px">{children}</div>
    </div>
  )
}

function Card({ c, onPlus }) {
  const recs = roundRecords(c)
  const t = total(recs); const g = goal(c)
  const d = due(c, t)
  const tc = todayCount(recs)
  return (
    <div class="card shadow" style="padding:16px;cursor:pointer" onClick={() => go('c/' + c.id)}>
      <div class="row" style="gap:14px">
        <Emblem shape={c.shape} color={c.color} size={30} />
        <div style="flex:1;min-width:0">
          <div class="b" style="font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{c.name}</div>
          <div class="row" style="gap:2px 6px;margin-top:2px;flex-wrap:wrap">
            <span class="h" style="font-size:24px;white-space:nowrap">{fmt(t)}<span class="u5">/{g}</span></span>
            {d && <span class="t12 b" style="border:1.5px solid #111;padding:0 4px;background:#fff;white-space:nowrap">{d.status}</span>}
            {!d && t < 100 && tc > 0 && <span class="t12 soft">오늘 {tc}번</span>}
          </div>
        </div>
        {t >= 100 ? <button onClick={(e) => { e.stopPropagation(); openComplete(c) }}
          style="height:44px;padding:0 14px;border:2px solid #111;border-radius:22px;background:var(--yellow);box-shadow:3px 3px 0 #111;font-size:14px;font-weight:700;white-space:nowrap">다 채웠어요</button>
        : <button aria-label={`${c.name} 한 번 더`} onClick={(e) => onPlus(c, e)}
          style="width:64px;height:44px;border:2px solid #111;border-radius:22px;background:#fff;box-shadow:3px 3px 0 #111;font-family:'Hanbit';font-size:18px">+1</button>}
      </div>
      <div style="margin-top:12px;height:8px;background:rgba(17,17,17,.12);border-radius:4px;position:relative">
        <div style={`height:8px;border-radius:4px;width:${Math.min(100, (t / g) * 100)}%;background:${c.color === 'yellow' ? '#111' : col(c.color)}`} />
        {d && <div style={`position:absolute;top:-4px;left:${d.expected}%;width:2px;height:16px;background:var(--red)`} />}
      </div>
      {c.tiny && <div class="t12" style="margin-top:8px"><span class="b">{c.tiny}</span>만 해도 {c.rule ? '0.5번' : '1번'}</div>}
      {d && <div class="row t12 soft" style="justify-content:space-between;margin-top:8px"><span>{d.endLabel} 하루 {Math.ceil(d.perDay * 10) / 10}번이면 돼요</span><span>지금쯤 {d.expected}번</span></div>}
    </div>
  )
}
