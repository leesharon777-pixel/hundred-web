// 친구 방: 안드로이드 앱과 같은 Firebase 프로젝트, 같은 데이터 모양
import { initializeApp } from 'firebase/app'
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth'
import {
  initializeFirestore, persistentLocalCache, doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection, query, where, limit, orderBy,
  onSnapshot, arrayUnion, arrayRemove, serverTimestamp, getDocs,
} from 'firebase/firestore'
import { signal } from '@preact/signals'
import { challenges, records, prefs, setPref, roundRecords, total, goal, isoDay, dayOf, today, cumulative, TIERS, TIER_NAMES, fmt } from './store.js'

const app = initializeApp({
  apiKey: 'AIzaSyBHhkt-2hak9Q-9EMqlFh5ZwrvHpimWE2M',
  authDomain: 'hundred-challenge.firebaseapp.com',
  projectId: 'hundred-challenge',
  storageBucket: 'hundred-challenge.firebasestorage.app',
  appId: '1:830394570198:android:6ef45638e5d5de615ec077',
})
const auth = getAuth(app)
let fs
try { fs = initializeFirestore(app, { localCache: persistentLocalCache() }) } catch { fs = initializeFirestore(app, {}) }

export const LOOKS = [
  { id: 'rc', kind: 'circle', color: 'red', label: '빨간 원' }, { id: 'bs', kind: 'square', color: 'blue', label: '파란 네모' },
  { id: 'yt', kind: 'tri', color: 'yellow', label: '노란 세모' }, { id: 'kc', kind: 'circle', color: 'black', label: '검정 원' },
  { id: 'ys', kind: 'square', color: 'yellow', label: '노란 네모' }, { id: 'bt', kind: 'tri', color: 'blue', label: '파란 세모' },
  { id: 'bc', kind: 'circle', color: 'blue', label: '파란 원' }, { id: 'rt', kind: 'tri', color: 'red', label: '빨간 세모' },
]
export const look = (id) => LOOKS.find((l) => l.id === id) || LOOKS[0]
export const CHEERS = [['a', '잘했어'], ['b', '꾸준해'], ['c', '한 번 더']]
export const CHEERS_NOT = ['힘내', '오늘 같이 하자', '한 번만 해 보자']

export const me = signal(null)
onAuthStateChanged(auth, (u) => { me.value = u ? u.uid : null })
export async function signIn() { return auth.currentUser?.uid || (await signInAnonymously(auth)).user.uid }

export const MAX_ROOMS = 5
/** 지금 열어 본 방 */
export const roomId = signal(prefs.value.roomId || null)
/** 들어가 있는 방 전부 */
export const rooms = signal(prefs.value.rooms || (prefs.value.roomId ? [prefs.value.roomId] : []))
export const setRoom = (id) => {
  setPref('roomId', id); roomId.value = id
  if (id && !rooms.value.includes(id)) { rooms.value = [...rooms.value, id]; setPref('rooms', rooms.value) }
}
export const dropRoom = (id) => {
  rooms.value = rooms.value.filter((r) => r !== id); setPref('rooms', rooms.value)
  const sb = { ...(prefs.value.sharedBy || {}) }; delete sb[id]; setPref('sharedBy', sb)
  if (roomId.value === id) { setPref('roomId', null); roomId.value = null }
}
export const myName = () => prefs.value.crewName || ''
export const myLook = () => prefs.value.crewLook || 'rc'
export const myFace = () => prefs.value.crewFace || 'smile'
/** 모양을 바꾸면 초대 코드 미리보기의 이름·모양도 맞춘다 */
export async function updateCode(code, names, looks) { if (code) await updateDoc(doc(fs, 'codes', code), { names, looks }) }
/** 방마다 공개한 도전. 예전엔 방이 하나라 shared 하나였다 */
export const sharedFor = (rid) => new Set((prefs.value.sharedBy || {})[rid] || prefs.value.shared || [])
export const setShared = (rid, ids) => setPref('sharedBy', { ...(prefs.value.sharedBy || {}), [rid]: [...ids] })
export const shared = () => (roomId.value ? sharedFor(roomId.value) : new Set(prefs.value.shared || []))

const newCode = () => { const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return Array.from({ length: 6 }, () => abc[Math.floor(Math.random() * abc.length)]).join('') }

export async function createRoom(name, m) {
  const u = await signIn()
  let code
  do { code = newCode() } while ((await getDoc(doc(fs, 'codes', code))).exists())
  const ref = doc(collection(fs, 'rooms'))
  await setDoc(ref, { name, code, members: [u], createdAt: serverTimestamp() })
  await setDoc(doc(fs, 'codes', code), { roomId: ref.id, name, owner: u, names: [m.name], looks: [m.look] })
  await saveMe(ref.id, m)
  return ref.id
}
export async function preview(code) {
  await signIn()
  const c = code.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (c.length < 6) return null
  const d = await getDoc(doc(fs, 'codes', c))
  if (!d.exists()) return null
  const x = d.data()
  return { roomId: x.roomId, name: x.name || '', names: x.names || [], looks: x.looks || [] }
}
export async function join(p, m) {
  const u = await signIn()
  await updateDoc(doc(fs, 'rooms', p.roomId), { members: arrayUnion(u) })
  await saveMe(p.roomId, m)
  const r = await getDoc(doc(fs, 'rooms', p.roomId))
  const code = r.data()?.code
  if (code) await updateDoc(doc(fs, 'codes', code), { names: arrayUnion(m.name), looks: arrayUnion(m.look) })
}
export async function leave(rid) {
  const u = auth.currentUser?.uid; if (!u) return
  await deleteDoc(doc(fs, 'rooms', rid, 'members', u))
  const r = (await getDoc(doc(fs, 'rooms', rid))).data()
  // 마지막 한 명이 나가면 방과 초대 코드를 지운다
  if (r && r.members?.length === 1 && r.members[0] === u) {
    if (r.code) { try { await deleteDoc(doc(fs, 'codes', r.code)) } catch {} }
    await deleteDoc(doc(fs, 'rooms', rid))
  } else await updateDoc(doc(fs, 'rooms', rid), { members: arrayRemove(u) })
}
export async function saveMe(rid, m) {
  const u = await signIn()
  await setDoc(doc(fs, 'rooms', rid, 'members', u), { name: m.name, look: m.look, face: m.face || 'smile', stampDay: m.stampDay || '', challenges: m.challenges || [] })
}
export async function addPost(rid, p) {
  const u = await signIn()
  await addDoc(collection(fs, 'rooms', rid, 'posts'), {
    uid: u, type: p.type, at: p.at || Date.now(), ch: p.ch || '', n: p.n || 0, goal: p.goal || 100,
    line: p.line || '', title: p.title || '', to: p.to || '', label: p.label || '', cheers: {},
    // 사진은 줄인 JPEG을 글 안에 같이 넣는다 (Storage 없이 무료 요금제에서 동작)
    ...(p.photo ? { photo: p.photo } : {}),
  })
}
/** 내가 올린 글을 방에서 내린다 */
export async function removePost(rid, pid) { await deleteDoc(doc(fs, 'rooms', rid, 'posts', pid)) }

/** 사진을 긴 쪽 720px, 300KB 아래의 JPEG으로 줄인다 */
export async function shrinkPhoto(file) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url })
    let side = 720
    for (;;) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight))
      const cv = document.createElement('canvas')
      cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k)
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height)
      for (const q of [0.72, 0.6, 0.5]) {
        const d = cv.toDataURL('image/jpeg', q)
        if (d.length < 300000) return d
      }
      side = Math.round(side * 0.75)
      if (side < 240) return null
    }
  } finally { URL.revokeObjectURL(url) }
}
export function watchRoom(rid, cb) { return onSnapshot(doc(fs, 'rooms', rid), (d) => cb(d.exists() ? { id: d.id, ...d.data() } : null), () => cb(null)) }
export function watchMembers(rid, cb) { return onSnapshot(collection(fs, 'rooms', rid, 'members'), (q) => cb(q.docs.map((d) => ({ uid: d.id, ...d.data() }))), () => {}) }
export function watchPosts(rid, cb) {
  return onSnapshot(query(collection(fs, 'rooms', rid, 'posts'), orderBy('at', 'desc'), limit(60)), (q) => cb(q.docs.map((d) => ({ id: d.id, ...d.data() }))), () => {})
}
export async function findMyRoom() {
  const u = auth.currentUser?.uid; if (!u) return null
  const q = await getDocs(query(collection(fs, 'rooms'), where('members', 'array-contains', u), limit(1)))
  return q.docs[0]?.id || null
}

/** 공개한 도전과 오늘 도장을 들어가 있는 모든 방의 내 자리에 맞춘다 */
export async function syncMe(stamped = false) {
  if (!rooms.value.length) return
  const actives = challenges.value.filter((c) => c.status === 'active')
  const todayAny = stamped || records.value.some((r) => dayOf(r.at) === today())
  const day = todayAny ? isoDay() : prefs.value.stampDay || ''
  setPref('stampDay', day)
  await Promise.all(rooms.value.map((rid) => {
    const sh = sharedFor(rid)
    const chs = actives.filter((c) => sh.has(c.id)).map((c) => ({ id: c.id, name: c.name, n: total(roundRecords(c)), goal: goal(c) }))
    return saveMe(rid, { name: myName(), look: myLook(), face: myFace(), stampDay: day, challenges: chs }).catch(() => {})
  }))
}

/** 도장을 찍었을 때. 그 도전을 공개한 방마다 알린다 */
export async function onRecord(c, after, before, line, photo) {
  if (!rooms.value.length) return
  let photoFailed = false
  try {
    await syncMe(true)
    const g = goal(c)
    const cumAfter = cumulative(c.id); const cumBefore = cumAfter - (after - before)
    const ti = TIERS.findIndex((t) => cumBefore < t && cumAfter >= t)
    for (const rid of rooms.value.filter((r) => sharedFor(r).has(c.id))) {
      try {
        const post = { type: 'record', ch: c.name, n: after, goal: g, line: (line || '').trim() }
        if (photo) {
          // 사진이 안 올라가면 메모만이라도 올린다
          try { await addPost(rid, { ...post, photo }) } catch { photoFailed = true; await addPost(rid, post) }
        } else await addPost(rid, post)
        if (ti >= 0) await addPost(rid, { type: 'badge', at: Date.now() + 1, ch: c.name, n: cumAfter, goal: g, title: `${TIER_NAMES[ti]} 배지를 받았어요`, label: fmt(TIERS[ti]) })
      } catch {}
    }
  } catch {}
  return { photoFailed }
}
export const inRoomWith = (c) => rooms.value.some((r) => sharedFor(r).has(c.id))
