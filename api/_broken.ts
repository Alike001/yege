// Past questions we refuse to serve, by the first 8 characters of their id.
// On 17 Dec 2026 a second AI model answered 896 served questions without seeing the key. Every disagreement was then
// reviewed one by one, also with AI help. These are the ones whose key is wrong, that fit two options, or that need a picture or text we do not have.
const IDS = `
mathematics: 37ad5ef8 8ead5a61 bff25460 c4da2db6
chemistry: 0c786614 10c6e64b adbaee38 dd0fe18d e145e0f8
biology: 0f51500b 4192a68c 4e36b7f3 4f827956 52e7bd91 5d152fcf 781f5743 7c17e7f9 c1782081
economics: 017ea610 19ec2016 1b3170b6 9c03347e a7190e94 c0017ca8 ccd544c5 cfcf7c97 dabd15bb dd51b7bc
government: 7013e792 8c4decc4 8ef5fe0b 9cd1c59d d9113360
commerce: 1327754e 19b6ed44 1bd9c0b0 1e6b9bd8 20ebe23a 5b8d971f 5d7436d5 73f63ec4 85ea78fd 9040c8f3 a143eecd bf785b38 ca07ef96 d30457e3 d34f9b8e d6729f60 de11700f e9e0b25c
accounting: 084b9de3 2aa65415 528ccdd4 c0b77fc5 c950948b d2209e38 dc189928
geography: 1a91c13c 51bc0477 52f2d477 6c1028a6 7a2d8d07 a2eb9e5f
crk: 01b11f97 09c3e34d 0afa992c 1edbf92c 233a7676 31cd0fed 3896aae6 40f98697 4f5bc70c 5c75cdfe 6cc86820 702be5b3 73061c61 749f94b2 78edd44e 7aa53e8f 7cc8f831 9c6faa6e a101b1f9 c8afd5fe d61acc2f dbf02842
literature-in-english: 5858be71 6f7f51da 9df8161a c709e2ac e3c1f06d
english-language: 4c8e2458
`
const set = new Set(IDS.match(/\b[0-9a-f]{8}\b/g))
export const broken = (id: string) => set.has(id.slice(0, 8))
/** A question we can show: not on the list, and its picture (if any) is a real link that can load. */
export const usable = (q: { id: string; image?: string }) => !broken(q.id) && (!q.image || q.image.startsWith('https://'))
