const START = 0xd8;
const END = 0xd9;
const SCAN = 0xda;
/** 사진의 점을 푸는 데 쓰는 칸: 크기와 압축 방법. */
const isPicture = (marker: number) => (marker >= 0xc0 && marker <= 0xcf) || [SCAN, 0xdb, 0xdd].includes(marker);
/** 그 밖에 허락하는 칸과 그 첫 글: 모양 표시, 색 정보. 촬영 정보는 다른 칸에 들어 있다. */
const ALLOWED: Record<number, string> = { 0xe0: 'JFIF\0', 0xe2: 'ICC_PROFILE\0', 0xee: 'Adobe' };

/** 사진 점들 사이에 나오는 표시. 칸의 시작이 아니다. */
const isInsideScan = (marker: number) => marker === 0 || (marker >= 0xd0 && marker <= 0xd7);

export const isJpg = (file: Buffer) => file[0] === 0xff && file[1] === START;

/** JPG에 사진 말고 다른 것(찍은 곳, 날짜, 메모, 숨은 사진)이 들어 있거나 끝까지 읽을 수 없으면 false. */
export function isCleanJpg(file: Buffer): boolean {
  if (!isJpg(file)) return false;
  let at = 2;
  while (at + 4 <= file.length || file[at + 1] === END) {
    const marker = file[at + 1]!;
    if (file[at] !== 0xff) return false;
    if (marker === END) return at + 2 === file.length;
    const size = file.readUInt16BE(at + 2);
    const allowed = ALLOWED[marker];
    if (!isPicture(marker) && !(allowed && file.toString('latin1', at + 4, at + 4 + allowed.length) === allowed)) return false;
    at += 2 + size;
    if (marker === SCAN) while (at < file.length && !(file[at] === 0xff && !isInsideScan(file[at + 1]!))) at++;
  }
  return false;
}
