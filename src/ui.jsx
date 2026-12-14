import { useEffect } from 'preact/hooks'

export const COLORS = { red: '#E23D28', blue: '#1F4FD1', yellow: '#F5C518', black: '#111' }
export const col = (c) => COLORS[c] || COLORS.red

/** 도전 기호: circle · square · tri · diamond */
export function Emblem({ shape = 'circle', color = 'red', size = 28, stroke = 0 }) {
  const f = col(color); const s = stroke ? { stroke: '#111', 'stroke-width': stroke, 'stroke-linejoin': 'round' } : {}
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" style="flex:none;overflow:visible" aria-hidden="true">
      {shape === 'square' ? <rect x="2" y="2" width="24" height="24" fill={f} {...s} />
        : shape === 'tri' ? <polygon points="14,1 27,26 1,26" fill={f} {...s} />
          : shape === 'diamond' ? <polygon points="14,1 27,14 14,27 1,14" fill={f} {...s} />
            : <circle cx="14" cy="14" r="13" fill={f} {...s} />}
    </svg>
  )
}

/** 도장 한 칸. kind: F 꽉 참 · S 반쪽 둘 · H 반쪽 · E 빈칸 */
export function Stamp({ shape = 'circle', color = 'red', kind = 'E', size = 26, ring = false }) {
  const f = col(color); const id = 'c' + Math.random().toString(36).slice(2, 8)
  const path = shape === 'square' ? <rect x="2" y="2" width="22" height="22" />
    : shape === 'tri' ? <polygon points="13,2 24,23 2,23" />
      : shape === 'diamond' ? <polygon points="13,1 25,13 13,25 1,13" />
        : <circle cx="13" cy="13" r="11" />
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" style="flex:none;overflow:visible" aria-hidden="true">
      <defs><clipPath id={id}>{path}</clipPath></defs>
      {kind === 'E' && <g fill="#E3DED3">{path}</g>}
      {kind === 'F' && <g fill={f}>{path}</g>}
      {kind === 'S' && <g clip-path={`url(#${id})`}><rect x="0" y="0" width="12" height="26" fill={f} /><rect x="14" y="0" width="12" height="26" fill={f} /></g>}
      {kind === 'H' && <g clip-path={`url(#${id})`}><rect x="0" y="0" width="26" height="26" fill="#E3DED3" /><rect x="0" y="0" width="13" height="26" fill={f} /></g>}
      {ring && <g fill="none" stroke="#111" stroke-width="2.5">{path}</g>}
    </svg>
  )
}

/** 숫자 뒤 단위는 작게: "3,040쪽" */
export function Num({ text, k = 'u' }) {
  const m = /^([\d.,/%]+)(.*)$/.exec(String(text))
  if (!m || !m[2]) return <>{text}</>
  return <>{m[1]}<span class={k}>{m[2]}</span></>
}

export function TopBar({ onBack, close, title, right }) {
  return (
    <div class="bar">
      {onBack && <button class="icon-btn" aria-label={close ? '닫기' : '뒤로'} onClick={onBack}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2.5">{close ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M15 5l-7 7 7 7" />}</svg>
      </button>}
      {title && <h1 class="h" style="font-size:26px;margin-left:4px">{title}</h1>}
      <div style="flex:1" />
      {right}
    </div>
  )
}

export function Dots({ onClick }) {
  return <button class="icon-btn" aria-label="메뉴" onClick={onClick}><svg width="24" height="24" viewBox="0 0 24 24" fill="#111"><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></svg></button>
}

export function Sheet({ open, onClose, children }) {
  useEffect(() => {
    if (!open) return
    const k = (e) => e.key === 'Escape' && onClose()
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [open])
  if (!open) return null
  return <><div class="sheet-bg" onClick={onClose} /><div class="sheet" role="dialog"><div class="grip" />{children}</div></>
}

export function Choice({ on, title, sub, onClick, children }) {
  return (
    <div class={'card' + (on ? ' shadow' : '')} style={`padding:16px;${on ? '' : 'background:transparent'}`}>
      <button role="radio" aria-checked={on} onClick={onClick} style="display:flex;gap:12px;align-items:flex-start;border:0;background:transparent;padding:0;width:100%;text-align:left">
        <span class={'radio' + (on ? ' on' : '')} />
        <span style="flex:1"><span class="b" style="font-size:16px;display:block">{title}</span>{sub && <span class="t13 soft" style="display:block;margin-top:4px;line-height:1.55">{sub}</span>}</span>
      </button>
      {children}
    </div>
  )
}

export function Stepper({ value, unit, onChange, step = 1, min = 0, onUnit }) {
  return (
    <div class="row" style="gap:10px">
      <div class="step" style="flex:1">
        <button aria-label="줄이기" onClick={() => onChange(Math.max(min, (value || 0) - step))}>−</button>
        <span class="v h" style="font-size:34px">{value || 0}</span>
        <button aria-label="늘리기" onClick={() => onChange((value || 0) + step)}>+</button>
      </div>
      {onUnit ? <button class="chip" style="height:44px;padding:0 10px;font-size:16px" aria-label={`단위 ${unit || '없음'}, 눌러서 바꾸기`} onClick={onUnit}>{unit || '단위'} ▾</button>
        : unit && <span class="h" style="font-size:22px">{unit}</span>}
    </div>
  )
}

export const josaRo = (w) => w
