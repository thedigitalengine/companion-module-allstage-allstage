import test from 'node:test'
import assert from 'node:assert/strict'
import {
	applySurfaceMessage, initialSurface, surfaceFireMessage, surfaceItemId, surfaceName, surfaceVariables, surfaceWord,
} from './surface.js'

function fed() {
	const s = initialSurface()
	applySurfaceMessage(s, '/state/surface/song:liveloop:new/state', 0)
	applySurfaceMessage(s, '/state/surface/song:liveloop:a/state', 3)
	applySurfaceMessage(s, '/state/surface/song:liveloop:a/label', 'Verse')
	applySurfaceMessage(s, '/state/surface/song:liveloop:b/state', 4)
	applySurfaceMessage(s, '/state/surface/song:segue/state', 1)
	applySurfaceMessage(s, '/state/surface/song:gapless/state', 0)
	applySurfaceMessage(s, '/state/surface/show:rig:p1/state', 5)
	return s
}

test('slots skip the new-loop id and follow feed order', () => {
	const s = fed()
	assert.equal(surfaceItemId(s, 'loop', 1), 'song:liveloop:a')
	assert.equal(surfaceItemId(s, 'loop', 2), 'song:liveloop:b')
	assert.equal(surfaceItemId(s, 'loop', 3), '')
	assert.equal(surfaceItemId(s, 'newloop', 5), 'song:liveloop:new')
	assert.equal(surfaceItemId(s, 'rig', 1), 'show:rig:p1')
})

test('state -1 removes the item and shifts slots', () => {
	const s = fed()
	assert.equal(applySurfaceMessage(s, '/state/surface/song:liveloop:a/state', -1), true)
	assert.equal(surfaceItemId(s, 'loop', 1), 'song:liveloop:b')
	assert.equal(applySurfaceMessage(s, '/state/surface/song:liveloop:a/state', -1), false)
})

test('unchanged values report no change', () => {
	const s = fed()
	assert.equal(applySurfaceMessage(s, '/state/surface/song:liveloop:a/state', 3), false)
	assert.equal(applySurfaceMessage(s, '/state/surface/song:liveloop:a/label', 'Verse'), false)
	assert.equal(applySurfaceMessage(s, '/state/other', 1), false)
	// A new item reports a change even when its state is the default (off).
	assert.equal(applySurfaceMessage(s, '/state/surface/show:rig:z/state', 0), true)
})

test('fire sends id and action code; empty slot sends nothing', () => {
	const s = fed()
	assert.deepEqual(surfaceFireMessage(s, 'loop', 2, 'overdub'), { address: '/allstage/surface/fire', args: ['song:liveloop:b', 5] })
	assert.deepEqual(surfaceFireMessage(s, 'segue', 1, 'press'), { address: '/allstage/surface/fire', args: ['song:segue', 0] })
	assert.equal(surfaceFireMessage(s, 'loop', 9, 'press'), undefined)
})

test('words and names match the Stream Deck plug-in', () => {
	const s = fed()
	assert.equal(surfaceWord('loop', s.items['song:liveloop:b']), 'Rec')
	assert.equal(surfaceWord('segue', s.items['song:segue']), 'On')
	assert.equal(surfaceWord('gapless', s.items['song:gapless']), 'Off')
	assert.equal(surfaceName('loop', 1, s.items['song:liveloop:a']), 'Verse')
	assert.equal(surfaceName('rig', 1, s.items['show:rig:p1']), 'Rig 1')
	const v = surfaceVariables(s)
	assert.equal(v.surface_loop_1_label, 'Verse')
	assert.equal(v.surface_loop_2_state, 'Rec')
	assert.equal(v.surface_segue_state, 'On')
	assert.equal(v.surface_rig_2_label, '')
})

test('count-in beats feed the _beats variable and clear at 0', () => {
	const s = fed()
	assert.equal(applySurfaceMessage(s, '/state/surface/song:liveloop:a/beats', 3), true)
	assert.equal(surfaceVariables(s).surface_loop_1_beats, '3')
	assert.equal(applySurfaceMessage(s, '/state/surface/song:liveloop:a/beats', 3), false)
	assert.equal(applySurfaceMessage(s, '/state/surface/song:liveloop:a/beats', 0), true)
	assert.equal(surfaceVariables(s).surface_loop_1_beats, '')
})
