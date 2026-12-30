// 내 도전과 기록: 이 기기 안에만 저장한다 (안드로이드 앱의 Room과 같은 모양)
import { signal, effect } from '@preact/signals'

const KEY = 'hundred.v1'
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
const saved = load()

export const challenges = signal(saved.challenges || [])
export const records = signal(saved.records || [])
export const prefs = signal(saved.prefs || {})

effect(() => {
  try { localStorage.setItem(KEY, JSON.stringify({ challenges: challenges.value, records: records.value, prefs: prefs.value })) } catch {}
})

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2))
export const setPref = (k, v) => { prefs.value = { ...prefs.value, [k]: v } }

/* ───────── 날짜 ───────── */
export const dayOf = (ms) => { const d = new Date(ms); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5) }
export const today = () => dayOf(Date.now())
export const isoDay = (ms = Date.now()) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
export const dateLabel = (ms) => { const d = new Date(ms); return `${d.getMonth() + 1}월 ${d.getDate()}일` }
const W = ['일', '월', '화', '수', '목', '금', '토']
export const weekday = (ms) => W[new Date(ms).getDay()]
export const timeLabel = (ms) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }

/* ───────── 계산 (Calc) ───────── */
export const value = (r) => (r.full ? 1 : 0.5)
export const roundRecords = (c, all = records.value) => all.filter((r) => r.cid === c.id && r.round === c.round).sort((a, b) => a.at - b.at)
export const total = (recs) => Math.min(100, recs.reduce((s, r) => s + value(r), 0))
export const fmt = (v) => (v % 1 === 0 ? String(v) : v.toFixed(1))
export const fmtN = (v) => v.toLocaleString('ko-KR', { minimumFractionDigits: v % 1 ? 1 : 0, maximumFractionDigits: 1 })
export const todayCount = (recs) => recs.filter((r) => dayOf(r.at) === today()).length
export const weekCount = (recs) => {
  const d = new Date(); const dow = (d.getDay() + 6) % 7
  const monday = today() - dow
  return recs.filter((r) => dayOf(r.at) >= monday).length
}
/** 도장판: F 꽉 찬 도장, S 반쪽 둘이 모인 도장, H 짝을 기다리는 반쪽 */
export function stamps(recs) {
  const done = []; let pending = false
  for (const r of [...recs].sort((a, b) => a.at - b.at)) {
    if (done.length >= 100) break
    if (r.full) done.push('F')
    else if (pending) { done.push('S'); pending = false }
    else pending = true
  }
  if (pending && done.length < 100) done.push('H')
  return done
}
export const STAGE_NAMES = ['초급', '중급', '고급']
export const stages = (c) => (c.stage1 > 0 && c.stage2 > c.stage1 && c.stage2 < 100 ? [c.stage1, c.stage2, 100] : [100])
export const goal = (c) => { const s = stages(c); return s.length === 3 ? s[Math.max(0, Math.min(2, c.stageLevel ?? 2))] : 100 }
export const TIERS = [10, 30, 100, 1000]
export const TIER_NAMES = ['첫걸음', '습관', '정상', '전설']
export const cumulative = (cid, all = records.value) => all.filter((r) => r.cid === cid).reduce((s, r) => s + value(r), 0)

export function due(c, tot) {
  if (c.dueStart == null || c.dueEnd == null) return null
  const t = today(); const span = Math.max(1, c.dueEnd - c.dueStart)
  const passed = Math.max(0, Math.min(span, t - c.dueStart))
  const expected = Math.round((100 * passed) / span)
  const left = Math.max(1, c.dueEnd - t + 1)
  const status = tot >= expected + 3 ? '여유' : tot >= expected - 5 ? '딱 맞음' : '조금 빠듯'
  const end = new Date(c.dueEnd * 864e5)
  return { expected, perDay: Math.max(0, (100 - tot) / left), status, endLabel: `${end.getUTCMonth() + 1}월 ${end.getUTCDate()}일까지`, daysLeft: c.dueEnd - t }
}

/* ───────── 이름으로 기본값 (Presets) ───────── */
export function extras(name) {
  const t = (re) => re.test(name)
  if (t(/읽|책|원서|독서/)) return { amount: true, time: false, memo: true, condition: false }
  if (t(/사진|그림|드로잉|스케치/)) return { amount: false, time: false, memo: true, condition: false }
  if (t(/운동|스트레칭|요가|걷|달리|러닝|플랭크|헬스/)) return { amount: false, time: true, memo: false, condition: true }
  if (t(/물|마시/)) return { amount: true, time: false, memo: false, condition: false }
  if (t(/문제|풀|공부|단어|강의/)) return { amount: true, time: true, memo: false, condition: false }
  return { amount: false, time: false, memo: true, condition: false }
}
export function units(name) {
  const t = (re) => re.test(name)
  if (t(/읽|책|원서|독서/)) return ['쪽', '권', '장']
  if (t(/풀|문제|기출/)) return ['문제', '개', '회']
  if (t(/마시|물/)) return ['잔', 'L', 'ml']
  if (t(/걷|걸음|산책/)) return ['걸음', 'km', '분']
  if (t(/달리|러닝|뛰/)) return ['km', '분', '회']
  if (t(/운동|스트레칭|스쿼트|푸시업|플랭크|헬스/)) return ['회', '세트', '분']
  if (t(/공부|연습|단어/)) return ['개', '분', '시간']
  return ['회', '개', '분']
}
export function unitFor(name) {
  const t = (re) => re.test(name)
  if (t(/읽|책|원서|독서/)) return '쪽'
  if (t(/문제|풀/)) return '문제'
  if (t(/단어/)) return '개'
  if (t(/물|마시/)) return '잔'
  if (t(/걷/)) return '걸음'
  if (t(/달리|러닝/)) return 'km'
  if (t(/운동|스트레칭|플랭크|헬스/)) return '회'
  return units(name)[0]
}

/** 이름에 맞는, 제일 작게 하는 법 세 가지. 맨 앞이 가장 작다 */
export function tinyIdeas(name) {
  const t = (re) => re.test(name)
  if (t(/읽|책|원서|독서/)) return ['책 펴기', '한 줄 읽기', '한 쪽 읽기']
  if (t(/(^|\s)물(\s|$)|마시/)) return ['한 모금 마시기', '반 잔 마시기', '한 잔 마시기']
  if (t(/걷|걸음|산책/)) return ['신발 신기', '문밖에 나가기', '5분 걷기']
  if (t(/달리|러닝|뛰/)) return ['운동화 신기', '문밖에 나가기', '1분 달리기']
  if (t(/요가|스트레칭/)) return ['기지개 켜기', '매트 펴기', '한 동작 하기']
  if (t(/운동|헬스|플랭크|스쿼트|푸시업/)) return ['운동화 신기', '한 개 하기', '1분 움직이기']
  if (t(/단어/)) return ['한 단어 보기', '세 단어 보기', '다섯 단어 보기']
  if (t(/공부|문제|기출|강의/)) return ['책상에 앉기', '한 문제 보기', '5분 보기']
  if (t(/그림|드로잉|스케치/)) return ['펜 들기', '선 하나 긋기', '작은 낙서 하기']
  if (t(/사진/)) return ['카메라 켜기', '한 장 찍기', '세 장 찍기']
  if (t(/정리|청소|치우/)) return ['물건 하나 치우기', '한 곳 닦기', '1분 정리하기']
  if (t(/명상|호흡/)) return ['눈 감기', '숨 한 번 쉬기', '1분 앉아 있기']
  if (t(/일기|감사|글쓰|쓰기/)) return ['한 단어 쓰기', '한 줄 쓰기', '세 줄 쓰기']
  return ['준비물 꺼내기', '하나 해 보기', '1분 해 보기']
}

/* ───────── 1번의 기준 (Rules) ───────── */
export const ruleText = (d) => (d.u === '직접' ? (d.text || '').trim() : `${d.n}${d.u} 이상`)
export function parseRule(rule, fb) {
  if (!rule || !rule.trim()) return fb
  const m = /^(\d+)\s*(\S+?)\s*이상/.exec(rule.trim())
  return m ? { n: +m[1], u: m[2] } : { n: fb?.n ?? 10, u: '직접', text: rule }
}
export function ruleFromName(name, unit, amountOn) {
  const u = amountOn && unit ? unit : '분'
  const m = new RegExp(`(\\d+)\\s*${u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).exec(name)
  const n = m ? +m[1] : u === '분' ? 15 : 10
  return { n: Math.max(1, Math.min(999, n)), u }
}
export const ruleUnits = (unit, amountOn) => [...new Set([...(amountOn && unit ? [unit] : []), '분', '회'])].concat('직접')
export const ruleStep = (u) => (u === '분' ? 5 : 1)
/** 단위를 바꾼다. 1번의 기준에 예전 단위가 들어 있으면 같이 (예: 10쪽 이상 → 10페이지 이상) */
export function unitPatch(c, unit) {
  const esc = (c.unit || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return { unit, rule: c.unit && c.rule ? c.rule.replace(new RegExp('(\\d+)\\s*' + esc, 'g'), (_, n) => n + unit) : c.rule }
}
/** 기준 문구에서 숫자를 읽어 다 했는지 */
export function autoFull(rule, unit, amount, minutes) {
  const m = new RegExp(`(\\d+)\\s*(분|${(unit || '@@').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`).exec(rule || '')
  if (!m) return null
  const n = +m[1]
  const v = m[2] !== '분' ? amount : unit === '분' ? amount ?? minutes : minutes // 숫자의 단위가 분이면 적은 숫자로 센다
  return v == null ? null : v >= n
}
export const ASK_AFTER = 4
export function suggestion(c, recs) {
  if (c.rule) return null
  let u, vals
  if (c.trackAmount && c.unit) { u = c.unit; vals = recs.map((r) => r.amount).filter((a) => a > 0) }
  else if (c.trackTime) { u = '분'; vals = recs.map((r) => r.minutes).filter((m) => m > 0) }
  else return null
  if (vals.length < ASK_AFTER) return null
  const skipped = (prefs.value.ruleSkip || {})[c.id]
  if (skipped != null && vals.length < skipped + 10) return null
  const sorted = [...vals].sort((a, b) => a - b); const median = sorted[Math.floor(sorted.length / 2)]
  return { n: nice(median, u), u, vals: vals.slice(-6), typical: median }
}
export const nice = (m, u) => (u === '분' ? Math.max(5, Math.floor(m / 5) * 5) : m >= 10 ? Math.max(1, Math.floor(m / 5) * 5) : Math.max(1, m))
export const skipSuggestion = (c, count) => setPref('ruleSkip', { ...(prefs.value.ruleSkip || {}), [c.id]: count })

/** 받침에 따라 을/를, 으로/로 */
export function josa(word, withB, without) {
  const c = word.charCodeAt(word.length - 1)
  if (!(c >= 0xac00 && c <= 0xd7a3)) return without
  const jong = (c - 0xac00) % 28
  if (jong === 0) return without
  if (withB === '으로' && jong === 8) return without
  return withB
}

/* ───────── 바꾸기 ───────── */
export function saveChallenge(c) {
  const now = Date.now()
  const list = challenges.value
  const i = list.findIndex((x) => x.id === c.id)
  if (i >= 0) challenges.value = list.map((x) => (x.id === c.id ? { ...c, updatedAt: now } : x))
  else challenges.value = [...list, { round: 1, status: 'active', stage1: 0, stage2: 0, stageLevel: 2, createdAt: now, ...c, updatedAt: now }]
}
export const updateChallenge = (id, patch) => { challenges.value = challenges.value.map((x) => (x.id === id ? { ...x, ...patch, updatedAt: Date.now() } : x)) }
/** 다음 판: 지난 판의 기록은 남기고 0번부터. 기한은 새 판에 이어지지 않는다 */
export const nextRound = (id) => { const c = challenges.value.find((x) => x.id === id); if (c) updateChallenge(id, { round: c.round + 1, status: 'active', dueStart: null, dueEnd: null }) }
/** 다 채운 판의 수 */
export const roundsDone = (c) => { let n = 0; for (let i = 1; i <= c.round; i++) if (total(roundRecords({ id: c.id, round: i })) >= 100) n++; return n }
export function deleteChallenge(id) {
  challenges.value = challenges.value.filter((x) => x.id !== id)
  records.value = records.value.filter((r) => r.cid !== id)
}
export function addRecord(r) { const n = { id: uid(), at: Date.now(), ...r }; records.value = [...records.value, n]; return n.id }
export const patchRecord = (id, patch) => { records.value = records.value.map((x) => (x.id === id ? { ...x, ...patch } : x)) }
export const updateRecord = (r) => { records.value = records.value.map((x) => (x.id === r.id ? r : x)) }
export const deleteRecord = (id) => { records.value = records.value.filter((x) => x.id !== id) }
