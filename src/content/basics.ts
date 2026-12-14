import type { Stage } from './types';
import { ch00 } from './chapters/ch00';
import { ch01 } from './chapters/ch01';
import { ch02 } from './chapters/ch02';
import { ch03 } from './chapters/ch03';
import { ch04 } from './chapters/ch04';
import { ch05 } from './chapters/ch05';
import { ch06 } from './chapters/ch06';
import { ch07 } from './chapters/ch07';

/**
 * Stage 1 — 语言基础（第 00–07 章，22 个练习）
 */
export const basics: Stage = {
  id: 'basics',
  title: '第一站 · 语言基础',
  tagline: '认识模块、端口、向量与组合逻辑',
  desc: '从「硬件和软件有什么不同」出发，掌握 Verilog 的模块结构、数据类型、运算符，用 assign 与 always @(*) 写出第一批组合逻辑电路。',
  chapters: [ch00, ch01, ch02, ch03, ch04, ch05, ch06, ch07]
};
