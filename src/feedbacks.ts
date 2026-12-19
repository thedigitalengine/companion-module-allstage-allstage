import type ModuleInstance from './main.js'
import { gridCell, LIVE_LOOP_PADS, LIVE_LOOP_STATE, liveLoopState, MAX_GRID_CELLS } from './state.js'

const padOption = { id: 'pad', type: 'number', label: 'Pad (1-based, row by row)', default: 1, min: 1, max: MAX_GRID_CELLS }
const loopPadOption = { id: 'pad', type: 'number', label: 'Live loop pad', default: 1, min: 1, max: LIVE_LOOP_PADS }

/** Button look per live loop state code; empty keeps the preset's own style. */
const LIVE_LOOP_LOOK: Record<number, { bgcolor: number; color: number }> = {
	[LIVE_LOOP_STATE.armed]: { bgcolor: 0xcc9900, color: 0x000000 },
	[LIVE_LOOP_STATE.recording]: { bgcolor: 0xe00000, color: 0xffffff },
	[LIVE_LOOP_STATE.playing]: { bgcolor: 0x00a000, color: 0xffffff },
	[LIVE_LOOP_STATE.overdub]: { bgcolor: 0xff7000, color: 0x000000 },
	[LIVE_LOOP_STATE.stopped]: { bgcolor: 0x404040, color: 0xffffff },
}

export type FeedbacksSchema = {
	playing: { type: 'boolean'; options: Record<string, never> }
	hazards_armed: { type: 'boolean'; options: Record<string, never> }
	grid_pad: { type: 'advanced'; options: { pad: number } }
	grid_on: { type: 'boolean'; options: { pad: number } }
	liveloop_look: { type: 'advanced'; options: { pad: number } }
	liveloop_is: { type: 'boolean'; options: { pad: number; state: number } }
}

export function UpdateFeedbacks(self: ModuleInstance): void {
	// Both need AllStage's State Feedback switched on (Settings > Protocols > OSC).
	self.setFeedbackDefinitions({
		playing: {
			type: 'boolean',
			name: 'AllStage is playing',
			options: [],
			defaultStyle: { bgcolor: 0x008000, color: 0xffffff },
			callback: () => self.state.playing,
		},
		hazards_armed: {
			type: 'boolean',
			name: 'Hazards are armed',
			options: [],
			defaultStyle: { bgcolor: 0xff6600, color: 0x000000 },
			callback: () => self.state.hazardsArmed,
		},
		grid_pad: {
			type: 'advanced',
			name: 'Control Grid pad look (label and colour)',
			description: 'Shows the pad as AllStage draws it: its label, its colour, brighter while on.',
			options: [padOption],
			callback: (fb: { options: { pad: number } }) => {
				const c = gridCell(self.state, Math.round(Number(fb.options.pad)))
				if (!c.label) return { text: '', bgcolor: 0x000000 }
				const bg = c.on ? c.colour : dim(c.colour)
				return { text: c.label, bgcolor: bg, color: luma(bg) > 140 ? 0x000000 : 0xffffff }
			},
		},
		grid_on: {
			type: 'boolean',
			name: 'Control Grid pad is on',
			options: [padOption],
			defaultStyle: { bgcolor: 0xffffff, color: 0x000000 },
			callback: (fb: { options: { pad: number } }) => gridCell(self.state, Math.round(Number(fb.options.pad))).on,
		},
		liveloop_look: {
			type: 'advanced',
			name: 'Live loop pad state colour',
			description: 'Amber armed, red recording, green playing, orange overdub; empty keeps the button style.',
			options: [loopPadOption],
			callback: (fb: { options: { pad: number } }) => LIVE_LOOP_LOOK[liveLoopState(self.state, Math.round(Number(fb.options.pad)))] ?? {},
		},
		liveloop_is: {
			type: 'boolean',
			name: 'Live loop pad is in a state',
			options: [
				loopPadOption,
				{
					id: 'state',
					type: 'dropdown',
					label: 'State',
					default: LIVE_LOOP_STATE.recording,
					choices: [
						{ id: LIVE_LOOP_STATE.empty, label: 'Empty' },
						{ id: LIVE_LOOP_STATE.armed, label: 'Armed' },
						{ id: LIVE_LOOP_STATE.recording, label: 'Recording' },
						{ id: LIVE_LOOP_STATE.playing, label: 'Playing' },
						{ id: LIVE_LOOP_STATE.overdub, label: 'Overdub' },
					],
				},
			],
			defaultStyle: { bgcolor: 0xe00000, color: 0xffffff },
			callback: (fb: { options: { pad: number; state: number } }) =>
				liveLoopState(self.state, Math.round(Number(fb.options.pad))) === Number(fb.options.state),
		},
	} as never)
}

function dim(rgb: number): number {
	return (((rgb >> 16) & 0xff) * 0.35) << 16 | (((rgb >> 8) & 0xff) * 0.35) << 8 | ((rgb & 0xff) * 0.35)
}

function luma(rgb: number): number {
	return 0.299 * ((rgb >> 16) & 0xff) + 0.587 * ((rgb >> 8) & 0xff) + 0.114 * (rgb & 0xff)
}
