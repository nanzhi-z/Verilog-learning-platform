import type { Circuit, CircuitNode } from '../content/types';
import type { Bit } from '../sim';
import { and2, not1, or2, xor2 } from '../sim/values';

export type Levels = Record<string, Bit>;

// 仅用于课程给出的参考结构，不解析或替代学习者的代码。
function output(node: CircuitNode, pins: Levels, inputs: Bit[]): Bit {
  const [a, b, s] = inputs;
  switch (node.kind) {
    case 'in': return pins[node.id] ?? 0;
    case 'dff': return pins[node.id] ?? 'x';
    case 'out': return a;
    case 'not': return not1(a);
    case 'and': return inputs.reduce(and2, 1);
    case 'nand': return not1(inputs.reduce(and2, 1));
    case 'or': return inputs.reduce(or2, 0);
    case 'nor': return not1(inputs.reduce(or2, 0));
    case 'xor': return inputs.reduce(xor2, 0);
    case 'mux': return s === 0 ? a : s === 1 ? b : a === b ? a : 'x';
    case 'add': return xor2(a, b); // 单位求和，不含进位
  }
}

export function evaluateCircuit(circuit: Circuit, pins: Levels): Levels {
  const nodes = new Map(circuit.nodes.map(n => [n.id, n]));
  const values: Levels = {};
  function get(id: string): Bit {
    if (Object.hasOwnProperty.call(values, id)) return values[id];
    const n = nodes.get(id);
    values[id] = 'x';
    if (n) values[id] = output(n, pins, n.kind === 'dff' ? [] : (n.inputs ?? []).map(get));
    return values[id];
  }
  for (const n of circuit.nodes) get(n.id);
  return values;
}

export function togglePin(circuit: Circuit, pins: Levels, id: string): Levels {
  const before = evaluateCircuit(circuit, pins);
  const next = { ...pins, [id]: not1(before[id]) };
  for (const node of circuit.nodes) {
    if (node.kind !== 'dff' || !node.inputs) continue;
    const [data, clk] = node.inputs;
    if (clk === id && next[id] === 1) next[node.id] = before[data];
  }
  return next;
}
