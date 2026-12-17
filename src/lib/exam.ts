// UTME 2027 starts 15 March (jamb.gov.ng). Registration closes 17 January and JAMB's own mock is on 20 February (Nairametrics, 17 Dec 2026).
export const EXAM_START = Date.parse('2027-03-15T00:00:00+01:00')
export const daysToExam = (now = Date.now()) => Math.max(0, Math.ceil((EXAM_START - now) / 864e5))
export const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' })
