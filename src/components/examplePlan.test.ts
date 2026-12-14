import { describe, expect, it } from 'vitest';
import { chapters } from '../content';
import { simulate } from '../sim';
import { demoOptions, examplePlan } from './examplePlan';
import { valueAt } from './waveTools';

describe('runnable reading examples', () => {
  const ready = chapters.flatMap(ch => ch.blocks.flatMap(block => {
    const plan = block.k === 'code' && examplePlan(block.code);
    return plan ? [{ ...plan, chapter: ch.id }] : [];
  }));
  it('offers complete examples and skips fragments', () => {
    expect(ready.length).toBeGreaterThanOrEqual(22);
    expect(examplePlan('assign y = ~a;')).toBeNull();
    expect(examplePlan('module dff (input d);')).toBeNull();
    expect(examplePlan('module dff; // TODO\nendmodule')).toBeNull();
  });
  function trace(name: string, signals: string[], times: number[]) {
    const plan = ready.find(p => p.name === name)!;
    const result = simulate([plan.code, plan.testbench], demoOptions);
    return times.map(t => signals.map(id =>
      valueAt(result.waveform.find(s => s.name === id)!, t)?.toNumber()
    ));
  }
  it('contrasts inverting the output with inverting both inputs', () => {
    const times = [0,4,8,12];
    expect(trace('nand_pair', ['dut.ab','y'], times)).toEqual([[0,1],[0,1],[0,1],[1,0]]);
    expect(trace('top', ['y'], times)).toEqual([[1],[0],[0],[0]]);
  });
  it('keeps carry generation and propagation in sync with the worked examples', () => {
    expect(trace('fulladd', ['dut.p', 'dut.g', 'cout'], [4,12])).toEqual([[1,0,1],[0,1,1]]);
    expect(trace('adder4', ['dut.c1','dut.c2','dut.c3','cout','s'], [0,5]))
      .toEqual([[0,0,0,0,15],[1,1,1,1,0]]);
  });
  it('uses matching inputs and outputs for the two mux implementations', () => {
    const pins = ['a','b','s','y'], times = [0,4,8,12];
    expect(trace('mux21', pins, times)).toEqual(trace('mux21b', pins, times));
  });
  it('matches the sampling instants and durations explained in the text', () => {
    expect(trace('edge_detect', ['btn','prev','pe'], [5,10,14,15]))
      .toEqual([[0,0,0],[1,0,1],[1,0,1],[1,1,0]]);
    expect(trace('fsm', ['go','done'], [12,15,25])).toEqual([[1,0],[1,1],[0,0]]);
    expect(trace('regfile4', ['ra','rd'], [15,25,32])).toEqual([[0,5],[0,5],[2,9]]);
    expect(trace('traffic', ['dut.timer','mg','my'], [5,15,25,35]))
      .toEqual([[2,1,0],[1,1,0],[0,1,0],[1,0,1]]);
  });
  for (const plan of ready) {
    it('runs ' + plan.chapter + '/' + plan.name + ' and shows output activity', () => {
      const result = simulate([plan.code, plan.testbench], demoOptions);
      expect(result.errors).toEqual([]);
      expect(result.finished).toBe(true);
      expect(result.time).toBeGreaterThan(0);
      const output = plan.testbench.match(/^  wire (.*);$/m)![1].replace(/\[\d+:\d+\]/g, '').match(/\w+/)![0];
      const signal = result.waveform.find(s => s.name === output);
      expect(signal?.changes.some(c => c.t > 0 && c.v.isKnown())).toBe(true);
    });
  }
});
