import type { Stage } from './types';
import { ch23 } from './chapters/ch23';
import { ch24 } from './chapters/ch24';
import { ch25 } from './chapters/ch25';
import { ch26 } from './chapters/ch26';
import { ch27 } from './chapters/ch27';

/** Stage 4 — 实际应用挑战（第 23 章起，FPGA 真实应用主题） */
export const apps: Stage = {
  id: 'apps',
  title: '第四站 · 实际应用挑战',
  tagline: '把 Verilog 变成 FPGA 上能解决真实问题的电路',
  desc: '信号发生器、线路编码、数据校验、视频显示、数字滤波——每一章都对应一类 FPGA 真实主流应用。',
  chapters: [ch23, ch24, ch25, ch26, ch27]
};
