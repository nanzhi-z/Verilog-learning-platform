import type { Stage } from './types';
import { ch08 } from './chapters/ch08';
import { ch09 } from './chapters/ch09';
import { ch10 } from './chapters/ch10';
import { ch11 } from './chapters/ch11';
import { ch12 } from './chapters/ch12';
import { ch13 } from './chapters/ch13';
import { ch14 } from './chapters/ch14';
import { ch15 } from './chapters/ch15';

/**
 * Stage 2 — 时序逻辑（第 08–15 章，25 个练习）
 */
export const sequential: Stage = {
  id: 'seq',
  title: '第二站 · 时序逻辑',
  tagline: '时钟、寄存器与状态机',
  desc: '给电路加上时间维度：非阻塞赋值、触发器、计数器、移位寄存器与状态机——数字设计的核心。',
  chapters: [ch08, ch09, ch10, ch11, ch12, ch13, ch14, ch15]
};
