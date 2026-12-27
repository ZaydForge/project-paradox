import type { LevelDef } from '../sim/types';
import { w1l1, w1l2, w1l3 } from './w1';
import { w2l1, w2l2, w2l3 } from './w2';
import { w3l1, w3l2, w3l3 } from './w3';
import { w4l1, w4l2, w4l3 } from './w4';
import { w5l1, w5l2, w5l3 } from './w5';

export const LEVELS: { id: string; world: number; build: () => LevelDef; title: string }[] = [
  w1l1, w1l2, w1l3, w2l1, w2l2, w2l3, w3l1, w3l2, w3l3, w4l1, w4l2, w4l3, w5l1, w5l2, w5l3,
].map(f => { const d = f(); return { id: d.id, world: d.world, title: d.title, build: f }; });

export const WORLDS = [
  { n: 1, name: 'The Welcome Center', line: 'A beautiful facility. Please do not check behind it.' },
  { n: 2, name: 'The Impossible City', line: 'Population: maintained.' },
  { n: 3, name: 'The Department of Bad Decisions', line: 'Form a queue. Form a second queue about the first.' },
  { n: 4, name: 'The Broken Timeline', line: 'Each thing keeps its own hour.' },
  { n: 5, name: 'The Truth', line: 'You may stop taking notes.' },
];
