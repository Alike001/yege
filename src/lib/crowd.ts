// How a score compares with other candidates, from JAMB's UTME 2025 results: the latest year with a full breakdown.
// (A 2026 newspaper story prints the 2025 bands as if they were 2026, so do not "update" this from it.)
//
// Final figures, after the 2025 resit: The Nation, 27 May 2025, and Punch, 25 May 2025.
export const CROWD_SOURCE = 'https://thenationonlineng.net/2025-utme-result-ranks-best-in-12-years-despite-glitches-says-jamb/'
export const CROWD = 1_931_467
const ABOVE_200 = 565_988
const ABOVE_250 = 117_373
const ABOVE_300 = 17_025
// The final release gives one number for everybody below 200 and one for 300 and above. JAMB's first release split both
// into bands (TheCable, 5 May 2025), so we keep those proportions and fit them to the final totals.
export const BANDS_SOURCE = 'https://www.thecable.ng/jamb-says-over-75-of-2025-utme-candidates-scored-below-200/'
const LOW: Band[] = [[0, 100, 2_031], [100, 120, 3_820], [120, 140, 57_419], [140, 160, 488_197], [160, 200, 983_187]]
const TOP: Band[] = [[300, 320, 7_658], [320, 400, 4_756]]

type Band = [from: number, to: number, people: number]
const fit = (bands: Band[], total: number): Band[] => {
  const sum = bands.reduce((a, b) => a + b[2], 0)
  return bands.map(([from, to, n]) => [from, to, (n / sum) * total])
}
const BANDS: Band[] = [
  ...fit(LOW, CROWD - ABOVE_200),
  [200, 250, ABOVE_200 - ABOVE_250],
  [250, 300, ABOVE_250 - ABOVE_300],
  ...fit(TOP, ABOVE_300),
]

/** About how many UTME 2025 candidates scored below this. Inside a band we assume scores are spread evenly, so it is an estimate. */
export const behind = (score: number) =>
  BANDS.reduce((a, [from, to, n]) => a + n * Math.min(1, Math.max(0, (score - from) / (to - from))), 0)
/** The same, out of every 100 candidates. Never 100: somebody is always ahead. */
export const ofHundred = (score: number) => Math.min(99, Math.round((behind(score) / CROWD) * 100))
/** "about 58", or "fewer than 1" rather than a cold "0". */
export const aboutOf = (score: number) => (ofHundred(score) < 1 ? 'fewer than 1' : `about ${ofHundred(score)}`)
/** Candidates passed when a score goes from a to b, rounded so it does not look more exact than it is. */
export const passed = (a: number, b: number) => {
  const n = Math.max(0, behind(b) - behind(a))
  const to = n >= 100_000 ? 10_000 : n >= 10_000 ? 1_000 : 100
  return (Math.round(n / to) * to).toLocaleString('en-NG')
}
