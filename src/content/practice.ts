import type { Stage } from './types';
import { ch16 } from './chapters/ch16';
import { ch17 } from './chapters/ch17';
import { ch18 } from './chapters/ch18';
import { ch19 } from './chapters/ch19';
import { ch20 } from './chapters/ch20';
import { ch21 } from './chapters/ch21';
import { ch22 } from './chapters/ch22';

/** Stage 3 — 工程实践（第 16–22 章，21 个练习） */
export const practice: Stage = {
  id: 'practice',
  title: '第三站 · 工程实践',
  tagline: '把零件装配成系统',
  desc: 'ALU、FIFO、UART、交通灯……用前面学到的积木搭建接近真实项目的数字系统。',
  chapters: [ch16, ch17, ch18, ch19, ch20, ch21, ch22]
};
