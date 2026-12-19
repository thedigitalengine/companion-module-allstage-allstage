import test from 'node:test'
import assert from 'node:assert/strict'
import { liveLoopMessage } from './liveloop.js'

test('selected live loop sends no argument', () => {
	assert.deepEqual(liveLoopMessage('record', 0), { address: '/liveloop/record', args: [] })
})

test('pad number is sent 1-based and clamped to 8', () => {
	assert.deepEqual(liveLoopMessage('overdub', 3), { address: '/liveloop/overdub', args: [3] })
	assert.deepEqual(liveLoopMessage('record', 12), { address: '/liveloop/record', args: [8] })
	assert.deepEqual(liveLoopMessage('record', -2), { address: '/liveloop/record', args: [] })
})
