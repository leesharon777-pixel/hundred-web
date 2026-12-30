/** 접어 둔 항목. 누르면 펼쳐서 적고, "빼기"를 누르면 다시 접혀 남기지 않는다 */
export function Fold({ title, open, onToggle, children }) {
  return (
    <div class="fold">
      <button class="row" aria-expanded={open} onClick={onToggle} style="width:100%;height:56px;padding:0 16px;gap:12px;border:0;background:transparent;text-align:left">
        <span class="b" style="flex:1;font-size:16px">{title}</span>
        {open ? <span class="t13 soft">빼기</span> : <span class="h" style="font-size:22px" aria-hidden="true">+</span>}
      </button>
      {open && <div style="padding:0 16px 16px">{children}</div>}
    </div>
  )
}
