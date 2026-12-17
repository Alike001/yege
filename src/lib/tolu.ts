import { aimFor, estimateAll, pathTo } from './engine'
import { EXAMPLE_POOLS, EXAMPLE_STATS, EXAMPLE_TARGET } from './example'

// The example student's road, worked out by the real engine.
const e = estimateAll(EXAMPLE_POOLS, EXAMPLE_STATS)
export const TOLU_START = e.total
export const TOLU_TARGET = EXAMPLE_TARGET
export const TOLU_STOPS = pathTo(aimFor(e.total, EXAMPLE_TARGET), e.subjects, e.total).path
/** Tolu's estimate after the first n stops. */
export const toluAt = (n: number) => Math.round(TOLU_STOPS.slice(0, n).reduce((a, t) => a + t.gain, e.total))
