import type { OscMessage } from './osc.js'

/** What AllStage's optional OSC state feed tells us (see AllStage-Core OscStateFeed). */
export type AllStageState = {
	playing: boolean
	itemIndex: number
	itemName: string
	timeSeconds: number
	remainingSeconds: number
	hazardsArmed: boolean
	/** Control Grid cell count (rows x cols). */
	gridCount: number
	/** Control Grid cells, index n-1 for /state/grid/<n>. An empty label is an empty cell. */
	grid: GridCell[]
}

export type GridCell = { label: string; colour: number; on: boolean }

/** AllStage never sends more cells than this (OscStateFeed::kMaxGridCells). */
export const MAX_GRID_CELLS = 128

const emptyCell = (): GridCell => ({ label: '', colour: 0, on: false })

/** The cell for 1-based n, or an empty cell. */
export function gridCell(state: AllStageState, n: number): GridCell {
	return state.grid[n - 1] ?? emptyCell()
}

/** ARGB int from AllStage to Companion's 0xRRGGBB. */
export function argbToRgb(argb: number): number {
	return (argb >>> 0) & 0xffffff
}

export const initialState = (): AllStageState => ({
	playing: false,
	itemIndex: 0,
	itemName: '',
	timeSeconds: 0,
	remainingSeconds: 0,
	hazardsArmed: false,
	gridCount: 0,
	grid: [],
})

/** m:ss (h:mm:ss from one hour). */
export function formatClock(seconds: number): string {
	const t = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0))
	const h = Math.floor(t / 3600)
	const m = Math.floor((t % 3600) / 60)
	const s = t % 60
	const ss = String(s).padStart(2, '0')
	return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

/** Apply one decoded message; returns true when it changed the state. */
export function applyStateMessage(state: AllStageState, msg: OscMessage): boolean {
	const v = msg.args[0]
	const num = typeof v === 'number' ? v : Number.NaN
	switch (msg.address) {
		case '/state/playing':
			if (Number.isNaN(num)) return false
			return set(state, 'playing', num !== 0)
		case '/state/item/index':
			if (Number.isNaN(num)) return false
			return set(state, 'itemIndex', Math.round(num))
		case '/state/item/name':
			if (typeof v !== 'string') return false
			return set(state, 'itemName', v)
		case '/state/time':
			if (Number.isNaN(num)) return false
			return set(state, 'timeSeconds', num)
		case '/state/remaining':
			if (Number.isNaN(num)) return false
			return set(state, 'remainingSeconds', num)
		case '/state/hazards/armed':
			if (Number.isNaN(num)) return false
			return set(state, 'hazardsArmed', num !== 0)
		case '/state/grid/count':
			if (Number.isNaN(num)) return false
			return set(state, 'gridCount', Math.min(MAX_GRID_CELLS, Math.max(0, Math.round(num))))
		default:
			return applyGridMessage(state, msg.address, v, num)
	}
}

function applyGridMessage(state: AllStageState, address: string, v: unknown, num: number): boolean {
	const m = /^\/state\/grid\/(\d+)\/(label|colour|on)$/.exec(address)
	if (!m) return false
	const n = Number.parseInt(m[1], 10)
	if (n < 1 || n > MAX_GRID_CELLS) return false
	while (state.grid.length < n) state.grid.push(emptyCell())
	const cell = state.grid[n - 1]
	if (m[2] === 'label') {
		if (typeof v !== 'string' || cell.label === v) return false
		cell.label = v
		return true
	}
	if (Number.isNaN(num)) return false
	if (m[2] === 'colour') {
		const c = argbToRgb(num)
		if (cell.colour === c) return false
		cell.colour = c
		return true
	}
	const on = num !== 0
	if (cell.on === on) return false
	cell.on = on
	return true
}

function set<K extends keyof AllStageState>(state: AllStageState, key: K, value: AllStageState[K]): boolean {
	if (state[key] === value) return false
	state[key] = value
	return true
}
