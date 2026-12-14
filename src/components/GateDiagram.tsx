import { useState } from 'react';
import type { Circuit, CircuitNode } from '../content/types';
import type { Levels } from './circuitLogic';

/**
 * 门级电路可视化：用网格坐标布局，渲染标准门符号与正交走线。
 * 帮助学习者把 Verilog 代码和真实门电路对应起来。
 */

const CELL_W = 120;
const CELL_H = 54;
const GATE_X = 44; // 为可切换的输入引脚留出位置
const GATE_Y = 18; // 门顶相对 cell 上的偏移（门高 40，中心 y=38）

interface Pt {
  x: number;
  y: number;
}

const cellX = (n: CircuitNode) => n.x * CELL_W;
const cellY = (n: CircuitNode) => n.y * CELL_H;

/** 门左侧第 k 个输入的 y（局部，门高 40） */
function inputYs(n: number): number[] {
  if (n <= 1) return [20];
  if (n === 2) return [12, 28];
  return [8, 20, 32];
}

/** 节点输出锚点（绝对坐标） */
function outPos(n: CircuitNode): Pt {
  const cx = cellX(n);
  const cy = cellY(n);
  switch (n.kind) {
    case 'in':
      return { x: cx + GATE_X, y: cy + 38 };
    case 'and':
    case 'or':
    case 'xor':
      return { x: cx + GATE_X + 40, y: cy + 38 };
    case 'nand':
    case 'nor':
      return { x: cx + GATE_X + 52, y: cy + 38 };
    case 'not':
      return { x: cx + GATE_X + 44, y: cy + 38 };
    case 'dff':
      return { x: cx + GATE_X + 46, y: cy + GATE_Y + 12 };
    case 'mux':
      return { x: cx + GATE_X + 38, y: cy + GATE_Y + 20 };
    case 'add':
      return { x: cx + GATE_X + 40, y: cy + GATE_Y + 20 };
    default:
      return { x: cx + GATE_X, y: cy + 38 };
  }
}

/** 节点第 k 个输入锚点（绝对坐标） */
function inPos(n: CircuitNode, k: number): Pt {
  const cx = cellX(n);
  const cy = cellY(n);
  const gx = cx + GATE_X;
  const gy = cy + GATE_Y;
  switch (n.kind) {
    case 'out':
      return { x: gx, y: cy + 38 };
    case 'dff':
      // inputs[0]=D, inputs[1]=CLK
      return k === 0 ? { x: gx, y: gy + 12 } : { x: gx, y: gy + 32 };
    case 'mux':
      // inputs[0]=数据0, inputs[1]=数据1, inputs[2]=sel
      if (k === 0) return { x: gx, y: gy + 14 };
      if (k === 1) return { x: gx, y: gy + 26 };
      return { x: gx + 20, y: gy + 37 };
    case 'add':
      return k === 0 ? { x: gx, y: gy + 12 } : { x: gx, y: gy + 28 };
    default: {
      const ys = inputYs(n.inputs?.length ?? 1);
      const curved = n.kind === 'or' || n.kind === 'nor' || n.kind === 'xor';
      return { x: gx + (curved ? 7 : 0), y: gy + ys[Math.min(k, ys.length - 1)] };
    }
  }
}

/** 门符号（局部坐标，输入边 x=0，门高 40，中心 y=20） */
function GateShape({ n }: { n: CircuitNode }) {
  switch (n.kind) {
    case 'and':
      return <path d="M 0 0 H 20 A 20 20 0 0 1 20 40 H 0 Z" className="gate" />;
    case 'nand':
      return (
        <g className="gate">
          <path d="M 0 0 H 20 A 20 20 0 0 1 20 40 H 0 Z" />
          <circle cx={46} cy={20} r={6} />
        </g>
      );
    case 'or':
      return (
        <path
          d="M 0 0 Q 16 20 0 40 M 0 0 Q 30 2 40 20 Q 30 38 0 40"
          className="gate"
          fill="none"
        />
      );
    case 'nor':
      return (
        <g className="gate" fill="none">
          <path d="M 0 0 Q 16 20 0 40 M 0 0 Q 30 2 40 20 Q 30 38 0 40" />
          <circle cx={46} cy={20} r={6} />
        </g>
      );
    case 'xor':
      return (
        <g className="gate" fill="none">
          <path d="M 0 0 Q 16 20 0 40 M 0 0 Q 30 2 40 20 Q 30 38 0 40" />
          <path d="M -6 0 Q 10 20 -6 40" />
        </g>
      );
    case 'not':
      return (
        <g className="gate">
          <path d="M 0 4 L 32 20 L 0 36 Z" />
          <circle cx={38} cy={20} r={6} />
        </g>
      );
    case 'dff':
      return (
        <g className="gate">
          <rect x={0} y={0} width={46} height={40} rx={2} />
          <text x={7} y={15} className="gate-text">
            D
          </text>
          <text x={33} y={15} className="gate-text">
            Q
          </text>
          <path d="M 0 26 L 8 32 L 0 38" className="gate" fill="none" />
        </g>
      );
    case 'mux':
      return (
        <g className="gate">
          <path d="M 0 6 L 38 0 L 38 40 L 0 34 Z" />
          <text x={10} y={17} className="gate-text">
            0
          </text>
          <text x={10} y={29} className="gate-text">
            1
          </text>
        </g>
      );
    case 'add':
      return (
        <g className="gate">
          <circle cx={20} cy={20} r={20} />
          <text x={20} y={26} textAnchor="middle" className="gate-text">
            +
          </text>
        </g>
      );
    default:
      return null;
  }
}

/** 进入同一列的不同信号分别占一条布线通道，同一信号的分支用圆点标出。 */
function route(nodes: CircuitNode[]) {
  const byId = new Map(nodes.map(n => [n.id, n]));
  const links = nodes.flatMap(target =>
    (target.inputs ?? []).flatMap((id, k) => {
      const source = byId.get(id);
      return source ? [{ id, source, target, k }] : [];
    })
  );
  const tracks = new Map<number, string[]>();
  for (const { target, id } of links) {
    const ids = tracks.get(target.x) ?? [];
    if (!ids.includes(id)) ids.push(id);
    tracks.set(target.x, ids);
  }
  return links.map(({ id, source, target, k }) => {
    const a = outPos(source), b = inPos(target, k);
    const ids = tracks.get(target.x)!;
    const track = cellX(target) + GATE_X - (ids.indexOf(id) + 1) * 66 / (ids.length + 1);
    const midX = target.kind === 'mux' && k === 2 ? b.x : track;
    const d = 'M ' + a.x + ' ' + a.y + ' H ' + midX + ' V ' + b.y + ' H ' + b.x;
    const others = links.filter(l => l.id === id && l.target.x === target.x);
    const branches = [a.y, ...others.map(l => inPos(l.target, l.k).y)].sort((p, q) => p - q);
    const junction = others.length > 1 && others[0].target === target;
    return { id, d, junction: junction ? { x: midX, y: branches[1] } : null };
  });
}

function gateExpression(kind: CircuitNode['kind'], terms: string[]) {
  const [a,b,s] = terms;
  switch (kind) {
    case 'nand': return '~(' + terms.join(' & ') + ')';
    case 'nor': return '~(' + terms.join(' | ') + ')';
    case 'not': return '~' + a;
    case 'and': return terms.join(' & ');
    case 'or': return terms.join(' | ');
    case 'xor': return terms.join(' ^ ');
    case 'mux': return s + ' ? ' + b + ' : ' + a;
    case 'add': return a + ' + ' + b;
    default: return a;
  }
}

export default function GateDiagram({ circuit, levels, toggle }: {
  circuit: Circuit;
  levels: Levels;
  toggle: (id: string) => void;
}) {
  const [active, setActive] = useState<string>();
  const nodes = circuit.nodes;
  const W = Math.max(...nodes.map(n => n.x)) * CELL_W + 144;
  const H = Math.max(...nodes.map(n => n.y)) * CELL_H + 76;
  const wires = route(nodes);
  const names: Record<string, string> = nodes.some(n => n.id === 'cout') ? { x1: 'p', a1: 'g' } :
    nodes.some(n => n.id === 'u4') ? { u1: 'na', u2: 'nb', u3: 'w' } : {};
  for (const out of nodes) {
    if (out.kind === 'out' && out.inputs) names[out.inputs[0]] = out.id;
  }
  const selected = nodes.find(n => n.id === active);
  const vars = (selected?.inputs ?? []).map(pin => names[pin] ?? pin);
  const vals = (selected?.inputs ?? []).map(pin => String(levels[pin]));
  const select = (id: string) => setActive(prev => prev === id ? undefined : id);
  return (
    <>
    <div className="gate-scroll">
      <svg className="gate-svg" viewBox={`-28 0 ${W} ${H}`} style={{ maxWidth: W, minWidth: W * 0.78 }}
        role="group" aria-label="参考电路，点选左侧输入可翻转电平">
        {wires.map(({ id, d }, i) => (
          <g key={i} data-level={levels[id]}>
            <path d={d} className="wire-gap" fill="none" />
            <path d={d} className="gate-wire" fill="none" />
          </g>
        ))}
        {wires.map(({ id, junction }, i) => junction &&
          <circle key={i} data-level={levels[id]} className="wire-dot" cx={junction.x} cy={junction.y} r="3.2" />
        )}
        {nodes.map(n => {
          const x = cellX(n) + GATE_X, y = cellY(n) + GATE_Y;
          const v = levels[n.id];
          if (n.kind === 'in' || n.kind === 'out') {
            const input = n.kind === 'in';
            const label = n.label ?? n.id;
            return (
              <g key={n.id} transform={`translate(${input ? x - 66 : x} ${y + 20})`}
                className={input ? 'lab-pin lab-switch' : 'lab-pin'} data-level={v}
                aria-label={label + ' = ' + v} role={input ? 'switch' : 'img'}
                aria-checked={input ? v === 1 : undefined} tabIndex={input ? 0 : undefined}
                onClick={input ? () => toggle(n.id) : undefined}
                onKeyDown={input ? e => {
                  if (e.key !== 'Enter' && e.key !== ' ') return;
                  e.preventDefault();
                  toggle(n.id);
                } : undefined}>
                <rect width="66" height="34" y="-17" rx="8" />
                <text x="33" y="5" textAnchor="middle">{label} {v}</text>
              </g>
            );
          }
          const p = outPos(n);
          return (
            <g key={n.id} data-level={v} role="button" className="lab-gate" tabIndex={0}
              aria-label={'查看 ' + (names[n.id] ?? n.id) + ' 的逻辑表达式'} aria-pressed={active === n.id}
              onClick={() => select(n.id)} onKeyDown={e => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                select(n.id);
              }}>
              <rect className="lab-hit" x={x - 9} y={y - 3} width={64} height={46} rx={6}/>
              <g transform={`translate(${x} ${y})`}><GateShape n={n} /></g>
              <text x={x + 20} y={y - 5} className="lab-net" textAnchor="middle">
                {names[n.id] ?? n.id}={v}
              </text>
              <circle cx={p.x} cy={p.y} r={2.2} className="wire-dot" />
            </g>
          );
        })}
      </svg>
    </div>
    <div className="lab-expression" aria-live="polite">
      {selected ? selected.kind === 'dff' ?
        <code>always @(posedge clk) q &lt;= d;　d = {levels.d}，q = {levels.q}</code> :
        <code>{names[selected.id] ?? selected.id} = {gateExpression(selected.kind, vars)}
          {'　'}({gateExpression(selected.kind, vals)}) → {levels[selected.id]}</code>
        : '点选逻辑门，查看对应表达式和当前值。'}
    </div>
    </>
  );
}
