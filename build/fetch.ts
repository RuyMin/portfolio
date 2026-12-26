import { SAVED } from './paths.ts';
import { refresh } from './refresh.ts';

console.log(await refresh(SAVED));
