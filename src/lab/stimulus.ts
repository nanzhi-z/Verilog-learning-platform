import type { SimResult, WaveSignal } from '../sim';
import { parseModule } from '../sim/parser';
import { differences, lastCommonTick, valueAt } from '../components/waveTools';

export interface EventPoint { t: number; value: string } // 固定位宽，MSB 在左
export interface Track { name: string; width: number; points: EventPoint[] }
export interface Stimulus { tracks: Track[]; half: number; duration: number }
export interface Layout { inputs: string[]; outputs: string[]; instances: string; prelude: string }

// 只分析课程维护的固定测试台。保留参数覆盖、辅助模块和端口别名。
export function describeBench(src: string): Layout {
  const tb = parseModule(src).find(m => m.name === 'tb')!;
  const nets = new Map<string, string>();
  const connected = new Set<string>();
  const instances: string[] = [];
  const lines = src.split('\n');
  for (const item of tb.items) {
    if (item.kind === 'net') item.names.forEach(n => nets.set(n, item.netType));
    if (item.kind !== 'instance') continue;
    const text = lines.slice(item.line - 1).join('\n');
    instances.push(text.slice(0, text.indexOf(';') + 1));
    for (const c of item.conns) if (c.expr?.kind === 'id') connected.add(c.expr.name);
  }
  const inputs = [...connected].filter(n => nets.get(n) === 'reg');
  const outputs = [...connected].filter(n => nets.get(n) === 'wire');
  return { inputs, outputs, instances: instances.join('\n'), prelude: lines.slice(0, tb.line - 1).join('\n') };
}

export function fromReference(layout: Layout, r: SimResult): Stimulus {
  const tracks = layout.inputs.filter(n => n !== 'clk').map(name => {
    const s = r.waveform.find(w => w.name === name)!;
    const points: EventPoint[] = [];
    for (const { t, v } of s.changes) {
      const point = { t, value: v.toBinString() };
      if (points[points.length - 1]?.t === t) points[points.length - 1] = point;
      else points.push(point);
    }
    return { name, width: s.width, points };
  });
  const clk = r.waveform.find(w => w.name === 'clk');
  return { tracks, duration: r.time, half: clk?.changes.find(c => c.t > 0)?.t ?? 0 };
}

/** Signals are driven over [0, duration). Never schedule an edge alongside
 * $finish, which can stop simulation before the edge's NBA has committed. */
export function clockEdges({ half, duration }: Stimulus): number {
  return half > 0 ? Math.floor((duration - 1) / half) : 0;
}

export function bench(layout: Layout, stimulus: Stimulus, waves: WaveSignal[]) {
  const { tracks, duration, half } = stimulus;
  const declarations = waves.filter(s=>layout.inputs.includes(s.name) || layout.outputs.includes(s.name))
    .map(s => (layout.inputs.includes(s.name) ? 'reg ' : 'wire ') +
      (s.width > 1 ? '[' + (s.width - 1) + ':0] ' : '') + s.name + ';');
  const events = tracks.flatMap(s=>s.points.map(p=>({ ...p, name:s.name, width:s.width })))
    .filter(e => e.t < duration).sort((a,b)=>a.t-b.t);
  const body = half ? ['clk = 0;'] : [];
  let time = 0;
  for (const e of events) {
    if (e.t > time) body.push('#' + (e.t - time) + ';');
    // 与采样沿重合时，先采样旧输入，再提交新的激励（UART/SPI 应答恰好在该沿释放）。
    const operator = half && e.t % (half * 2) === half ? ' <= ' : ' = ';
    body.push(e.name + operator + e.width + "'b" + e.value + ';');
    time = e.t;
  }
  body.push('#' + (duration - time) + ' $finish;');
  return [layout.prelude, 'module tb;', ...declarations, layout.instances,
    half ? 'initial repeat (' + clockEdges(stimulus) + ') #' + half + ' clk = ~clk;' : '',
    'initial begin', ...body, 'end', 'endmodule'].join('\n');
}

export function parseBits(input: string, width: number) {
  const text = input.trim().toLowerCase().replace(/_/g, '');
  // 0x10 在四态二进制里也合法，先处理明确的十六进制前缀。
  if (/^0x[0-9a-f]+$/.test(text)) {
    if (text.length > 18) return null;
    const value = BigInt(text).toString(2);
    return value.length > width ? null : value.padStart(width, '0');
  }
  const bits = text.replace(/^0b/, '');
  return /^[01xz]+$/.test(bits) && bits.length <= width ? bits.padStart(width, '0') : null;
}

export function editValue(bits: string) {
  return bits.startsWith('0x') ? '0b' + bits : bits;
}

/** Keep previous values for changed inputs alongside the outputs. Unchanged
 * inputs (especially a clock) don't need a second row or a second history. */
export function comparisonSignals(r: SimResult, reference: SimResult, layout: Layout, includeInputs: boolean) {
  const end = lastCommonTick(r.time, reference.time);
  return reference.waveform.filter(signal => {
    if (layout.outputs.includes(signal.name)) return true;
    if (!includeInputs || !layout.inputs.includes(signal.name)) return false;
    const current = r.waveform.find(s => s.name === signal.name);
    return current && !differences(current, signal, 0, end).next().done;
  });
}

export function firstDiff(r: SimResult, reference: SimResult, layout: Layout) {
  const end = lastCommonTick(r.time, reference.time);
  let first: { t:number; signal:string; expected:string; actual:string; inputs:string } | undefined;
  for (const signal of layout.outputs) {
    const a = r.waveform.find(s => s.name === signal);
    const b = reference.waveform.find(s => s.name === signal);
    if (!a || !b) continue;
    const diff = differences(a, b, 0, end).next().value;
    if (!diff || (first && first.t <= diff.from)) continue;
    const t = diff.from;
    const inputs = r.waveform.filter(s=>layout.inputs.includes(s.name))
      .map(s=>s.name + '=' + valueAt(s,t)?.toBinString()).join('  ');
    first = { t, signal, actual: valueAt(a,t)!.toBinString(), expected: valueAt(b,t)!.toBinString(), inputs };
  }
  return first;
}

export function explainError(message: string) {
  if (/undeclared|not found|unknown identifier/i.test(message)) return '检查信号名、端口名的大小写和声明位置。';
  if (/drive|procedural|reg.*wire|wire.*reg/i.test(message)) return '检查这个信号由谁驱动。过程赋值使用 reg，连续赋值通常使用 wire。';
  if (/budget|settle|time|超限|过多/i.test(message)) return '检查循环是否有等待条件、组合逻辑是否反馈到自身，以及结束脉冲有没有出现。';
  if (/port|module|instance/i.test(message)) return '请保留初始模块名、参数和端口列表，核对实例连接。';
  if (/expected|unexpected|token|parse/i.test(message)) return '从报错行和上一行开始，核对分号、括号、begin 与 end 是否匹配。';
  return '先核对模块接口和赋值位置，再逐段恢复逻辑。';
}
