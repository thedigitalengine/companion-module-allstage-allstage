/**
 * LiveSurface items (loops, new loop, segue, gapless, rig) from AllStage's OscStateFeed
 * (/state/surface/<id>/state|label|beats), fired with /allstage/surface/fire <id> [action].
 * Mirrors the Stream Deck plug-in's surface.js so both surfaces behave the same.
 */

export type SurfaceTarget = 'loop' | 'newloop' | 'segue' | 'gapless' | 'rig'
export type SurfaceItem = { state: number; label: string; beats?: number }
export type SurfaceState = { items: Record<string, SurfaceItem>; order: string[] }

export const SURFACE_TARGETS: SurfaceTarget[] = ['loop', 'newloop', 'segue', 'gapless', 'rig']
export const MAX_SURFACE_SLOTS = 32
/** Slots offered as variables per slotted target (loop, rig). */
export const SURFACE_VARIABLE_SLOTS = 8

export const SURFACE_PREFIX: Record<SurfaceTarget, string> = {
	loop: 'song:liveloop:',
	newloop: 'song:liveloop:new',
	segue: 'song:segue',
	gapless: 'song:gapless',
	rig: 'show:rig:',
}

/** LS::FireAction on the wire. */
export const SURFACE_ACTION = { press: 0, release: 1, launch: 2, stop: 3, record: 4, overdub: 5, play: 6 } as const
export type SurfaceActionName = keyof typeof SURFACE_ACTION

/** LS::ItemState on the wire. */
export const SURFACE_STATE = {
	off: 0, armed: 1, queued: 2, playing: 3, recording: 4, on: 5,
	adjusting: 6, disabled: 7, missing: 8, overdubbing: 9, stopped: 10,
} as const

const WORDS = ['', 'Armed', 'Queued', 'Play', 'Rec', 'On', 'Adjust', 'Off', 'Missing', 'Dub', 'Stopped']

export const initialSurface = (): SurfaceState => ({ items: {}, order: [] })

const fixed = (t: SurfaceTarget): boolean => t === 'newloop' || t === 'segue' || t === 'gapless'

export function clampSlot(slot: number): number {
	const n = Math.round(Number(slot) || 1)
	return Math.min(MAX_SURFACE_SLOTS, Math.max(1, n))
}

/** The item id behind (target, 1-based slot), or '' when that slot is empty. */
export function surfaceItemId(s: SurfaceState, target: SurfaceTarget, slot: number): string {
	const prefix = SURFACE_PREFIX[target]
	if (!prefix) return ''
	if (fixed(target)) return prefix
	let n = clampSlot(slot)
	for (const id of s.order) {
		if (!id.startsWith(prefix) || id === SURFACE_PREFIX.newloop) continue
		if (--n === 0) return id
	}
	return ''
}

export function surfaceItem(s: SurfaceState, target: SurfaceTarget, slot: number): SurfaceItem | undefined {
	const id = surfaceItemId(s, target, slot)
	return id ? s.items[id] : undefined
}

/** Apply one feed message; true when something changed. */
export function applySurfaceMessage(s: SurfaceState, address: string, v: unknown): boolean {
	const m = /^\/state\/surface\/(.+)\/(state|label|beats)$/.exec(address)
	if (!m) return false
	const id = m[1]
	if (m[2] === 'beats') {
		// COUNT-IN: beats until a quantised FIRE lands (0 = none)
		const n = Math.max(0, Math.round(Number(v)))
		if (Number.isNaN(n)) return false
		const fresh = !(id in s.items)
		const it = ensure(s, id)
		if ((it.beats ?? 0) === n) return fresh
		it.beats = n
		return true
	}
	if (m[2] === 'state') {
		const code = Math.round(Number(v))
		if (Number.isNaN(code)) return false
		if (code < 0) {
			if (!(id in s.items)) return false
			delete s.items[id]
			s.order = s.order.filter((x) => x !== id)
			return true
		}
		const fresh = !(id in s.items)
		const it = ensure(s, id)
		if (it.state === code) return fresh
		it.state = code
		return true
	}
	if (typeof v !== 'string') return false
	const fresh = !(id in s.items)
	const it = ensure(s, id)
	if (it.label === v) return fresh
	it.label = v
	return true
}

function ensure(s: SurfaceState, id: string): SurfaceItem {
	if (!s.items[id]) {
		s.items[id] = { state: SURFACE_STATE.off, label: '' }
		s.order.push(id)
	}
	return s.items[id]
}

/** Short state word for a button (segue/gapless read On/Off). */
export function surfaceWord(target: SurfaceTarget, it: SurfaceItem | undefined): string {
	if (!it) return ''
	if (target === 'segue' || target === 'gapless')
		return it.state === SURFACE_STATE.on || it.state === SURFACE_STATE.armed ? 'On' : 'Off'
	return WORDS[it.state] ?? ''
}

export function surfaceName(target: SurfaceTarget, slot: number, it: SurfaceItem | undefined): string {
	if (it?.label) return it.label
	switch (target) {
		case 'newloop': return 'New loop'
		case 'segue': return 'Segue'
		case 'gapless': return 'Gapless'
		case 'rig': return `Rig ${clampSlot(slot)}`
		default: return `Loop ${clampSlot(slot)}`
	}
}

/** Button colours per state; unknown/empty keeps the button's own style. */
export const SURFACE_LOOK: Record<number, { bgcolor: number; color: number }> = {
	[SURFACE_STATE.armed]: { bgcolor: 0xcc9900, color: 0x000000 },
	[SURFACE_STATE.queued]: { bgcolor: 0x0060c0, color: 0xffffff },
	[SURFACE_STATE.playing]: { bgcolor: 0x00a000, color: 0xffffff },
	[SURFACE_STATE.recording]: { bgcolor: 0xe00000, color: 0xffffff },
	[SURFACE_STATE.on]: { bgcolor: 0x00a000, color: 0xffffff },
	[SURFACE_STATE.adjusting]: { bgcolor: 0x0060c0, color: 0xffffff },
	[SURFACE_STATE.disabled]: { bgcolor: 0x202020, color: 0x808080 },
	[SURFACE_STATE.missing]: { bgcolor: 0x602000, color: 0xffffff },
	[SURFACE_STATE.overdubbing]: { bgcolor: 0xff7000, color: 0x000000 },
	[SURFACE_STATE.stopped]: { bgcolor: 0x404040, color: 0xffffff },
}

/** The OSC message that fires (target, slot) with an action; undefined when the slot is empty. */
export function surfaceFireMessage(
	s: SurfaceState, target: SurfaceTarget, slot: number, action: SurfaceActionName,
): { address: string; args: [string, number] } | undefined {
	const id = surfaceItemId(s, target, slot)
	const code = SURFACE_ACTION[action]
	if (!id || code === undefined) return undefined
	return { address: '/allstage/surface/fire', args: [id, code] }
}

/** Variable values: surface_<target>[_<slot>]_label / _state / _beats. */
export function surfaceVariables(s: SurfaceState): Record<string, string> {
	const out: Record<string, string> = {}
	for (const t of SURFACE_TARGETS) {
		const slots = fixed(t) ? [0] : Array.from({ length: SURFACE_VARIABLE_SLOTS }, (_, i) => i + 1)
		for (const n of slots) {
			const key = n ? `surface_${t}_${n}` : `surface_${t}`
			const it = surfaceItem(s, t, n || 1)
			out[`${key}_label`] = it ? surfaceName(t, n || 1, it) : ''
			out[`${key}_state`] = surfaceWord(t, it)
			out[`${key}_beats`] = it?.beats ? String(it.beats) : ''
		}
	}
	return out
}

export function surfaceVariableDefs(): Record<string, { name: string }> {
	const names: Record<SurfaceTarget, string> = { loop: 'Live loop', newloop: 'New loop', segue: 'Segue', gapless: 'Gapless', rig: 'Rig' }
	const out: Record<string, { name: string }> = {}
	for (const key of Object.keys(surfaceVariables(initialSurface()))) {
		const m = /^surface_([a-z]+)(?:_(\d+))?_(label|state|beats)$/.exec(key)!
		const base = `${names[m[1] as SurfaceTarget]}${m[2] ? ` ${m[2]}` : ''}`
		out[key] = { name: `${base} ${m[3]}` }
	}
	return out
}
