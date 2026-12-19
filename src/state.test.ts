import test from 'node:test'
import assert from 'node:assert/strict'
import { applyStateMessage, formatClock, gridCell, initialState, LIVE_LOOP_STATE, liveLoopState } from './state.js'

test('state messages update the state and report changes', () => {
	const s = initialState()
	assert.equal(applyStateMessage(s, { address: '/state/playing', args: [1] }), true)
	assert.equal(applyStateMessage(s, { address: '/state/playing', args: [1] }), false)
	applyStateMessage(s, { address: '/state/item/index', args: [3] })
	applyStateMessage(s, { address: '/state/item/name', args: ['Encore'] })
	applyStateMessage(s, { address: '/state/time', args: [61.5] })
	applyStateMessage(s, { address: '/state/remaining', args: [30] })
	applyStateMessage(s, { address: '/state/hazards/armed', args: [1] })
	assert.deepEqual(s, {
		playing: true,
		itemIndex: 3,
		itemName: 'Encore',
		timeSeconds: 61.5,
		remainingSeconds: 30,
		hazardsArmed: true,
		gridCount: 0,
		grid: [],
		liveLoops: [0, 0, 0, 0, 0, 0, 0, 0],
		surface: { items: {}, order: [] },
	})
})

test('wrong types and unknown addresses are ignored', () => {
	const s = initialState()
	assert.equal(applyStateMessage(s, { address: '/state/playing', args: ['x'] }), false)
	assert.equal(applyStateMessage(s, { address: '/state/item/name', args: [5] }), false)
	assert.equal(applyStateMessage(s, { address: '/other', args: [1] }), false)
	assert.deepEqual(s, initialState())
})

test('formatClock', () => {
	assert.equal(formatClock(0), '0:00')
	assert.equal(formatClock(61.9), '1:01')
	assert.equal(formatClock(3725), '1:02:05')
	assert.equal(formatClock(-4), '0:00')
})

test('Control Grid cells from the state feed', () => {
	const s = initialState()
	assert.equal(applyStateMessage(s, { address: '/state/grid/count', args: [16] }), true)
	assert.equal(applyStateMessage(s, { address: '/state/grid/3/label', args: ['Intro'] }), true)
	assert.equal(applyStateMessage(s, { address: '/state/grid/3/colour', args: [0xff112233 | 0] }), true)
	assert.equal(applyStateMessage(s, { address: '/state/grid/3/on', args: [1] }), true)
	assert.equal(applyStateMessage(s, { address: '/state/grid/3/on', args: [1] }), false)
	assert.deepEqual(gridCell(s, 3), { label: 'Intro', colour: 0x112233, on: true })
	assert.deepEqual(gridCell(s, 1), { label: '', colour: 0, on: false })
	assert.deepEqual(gridCell(s, 99), { label: '', colour: 0, on: false })
	assert.equal(s.gridCount, 16)
})

test('Control Grid rejects bad pads and types', () => {
	const s = initialState()
	assert.equal(applyStateMessage(s, { address: '/state/grid/0/label', args: ['x'] }), false)
	assert.equal(applyStateMessage(s, { address: '/state/grid/129/on', args: [1] }), false)
	assert.equal(applyStateMessage(s, { address: '/state/grid/2/label', args: [5] }), false)
	assert.equal(applyStateMessage(s, { address: '/state/grid/2/size', args: [1] }), false)
	assert.equal(applyStateMessage(s, { address: '/state/grid/count', args: [999] }), true)
	assert.equal(s.gridCount, 128)
})

test('live loop pad states', () => {
	const s = initialState()
	assert.equal(liveLoopState(s, 1), LIVE_LOOP_STATE.empty)
	assert.equal(applyStateMessage(s, { address: '/state/liveloop/1/state', args: [2] }), true)
	assert.equal(applyStateMessage(s, { address: '/state/liveloop/1/state', args: [2] }), false)
	assert.equal(liveLoopState(s, 1), LIVE_LOOP_STATE.recording)
	applyStateMessage(s, { address: '/state/liveloop/8/state', args: [3] })
	assert.equal(liveLoopState(s, 8), LIVE_LOOP_STATE.playing)
	assert.equal(applyStateMessage(s, { address: '/state/liveloop/9/state', args: [3] }), false)
	assert.equal(applyStateMessage(s, { address: '/state/liveloop/0/state', args: [3] }), false)
	assert.equal(applyStateMessage(s, { address: '/state/liveloop/count', args: [8] }), false)
})
