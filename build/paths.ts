import { join } from 'node:path';

export const ROOT = join(import.meta.dirname, '..');
export const DIST = join(ROOT, 'dist');
export const SAVED = join(ROOT, 'saved', 'github.json');

/** GitHub Pages가 이 저장소를 여는 주소. */
export const BASE = '/portfolio/';
export const OWNER = 'RuyMin';
