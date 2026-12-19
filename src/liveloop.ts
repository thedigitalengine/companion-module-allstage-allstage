import type { OscArg } from './osc.js'

/** Host addresses (AllStage IncomingProtocolListener defaults). */
export const LIVE_LOOP_ADDRESS = { record: '/liveloop/record', overdub: '/liveloop/overdub' } as const
export const MAX_LIVE_LOOPS = 8

/** Pad 0 = the selected live loop (no argument); 1..8 = that pad. */
export function liveLoopMessage(kind: keyof typeof LIVE_LOOP_ADDRESS, pad: number): { address: string; args: OscArg[] } {
	const n = Math.min(MAX_LIVE_LOOPS, Math.max(0, Math.round(Number(pad) || 0)))
	return { address: LIVE_LOOP_ADDRESS[kind], args: n > 0 ? [n] : [] }
}
