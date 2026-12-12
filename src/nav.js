import { signal } from '@preact/signals'

export const route = signal(location.hash.slice(1) || '')
addEventListener('hashchange', () => { route.value = location.hash.slice(1); scrollTo(0, 0) })
export const go = (r) => { location.hash = r }
export const back = () => { if (history.length > 1) history.back(); else go('') }
