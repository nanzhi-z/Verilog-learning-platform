import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { chapters } from '../content';
import { simulate } from '../sim';
import { evaluateCircuit, togglePin, type Levels } from './circuitLogic';
import Board, { hasBoard } from './Board';
import ChapterLab, { experimentSummary, GateComparison } from './ChapterLab';
import { demoOptions, examplePlan } from './examplePlan';
import CircuitLab from './CircuitLab';
import { PinDiagram } from './PinDiagram';
import { valueAt } from './waveTools';
import { bench, describeBench, fromReference } from '../lab/stimulus';
import { movePoint } from '../lab/edits';
import StimulusEditor from './StimulusEditor';

describe('course labs', () => {
  it('renders an input editor for each built-in testbench including the input-free one', () => {
    for (const ch of chapters) for (const ex of ch.exercises) {
      const ref = simulate([ex.solution,ex.testbench], {compactWave:true,maxTime:500000});
      const original = fromReference(describeBench(ex.testbench),ref);
      const editor = renderToStaticMarkup(createElement(StimulusEditor,{
        original, value:original, onChange:()=>{}, canUndo:false, canRedo:false, cursor:0
      }));
      expect(editor).toContain('结束 t');
      expect(editor).not.toContain('NaN');
      expect(editor).toContain(original.tracks.length?'取游标 A':'没有外部输入');
      for (const s of original.tracks) expect(editor).toContain(s.name+' 输入波形');
      if (original.half) expect(editor).toContain('时钟周期');
    }
  });
  it('renders an experiment in each chapter and checks every linked truth table row', () => {
    for (const ch of chapters) {
      const labs = ch.blocks.flatMap(block => block.k === 'lab' ? [block.id] : []);
      expect(labs, ch.title).toContain(ch.id);
      expect(new Set(labs).size, ch.title).toBe(labs.length);
      for (const cid of labs) {
        const html = renderToStaticMarkup(createElement(ChapterLab, { cid }));
        expect(html, ch.title).toContain('随堂微实验');
        expect(html, ch.title).toContain(experimentSummary(cid).title);
      }
      for (const ex of ch.exercises) {
        const { circuit, truthTable } = ex;
        if (!circuit) continue;
        expect(renderToStaticMarkup(createElement(CircuitLab, { ex }))).toContain('参考电路');
        if (!truthTable) continue;
        for (const row of truthTable.rows) {
          const pins: Levels = {};
          for (const node of circuit.nodes) {
            if (node.kind === 'in') pins[node.id] = row[truthTable.head.indexOf(node.id)] === '1' ? 1 : 0;
          }
          const values = evaluateCircuit(circuit, pins);
          expect(truthTable.head.map(id => String(values[id])), ex.title).toEqual(row);
        }
      }
    }
  });
  it('matches all four rows in the gate comparison to the actual modules and exercises', () => {
    const chapter = chapters.find(ch => ch.id === '01')!;
    const plan = chapter.blocks.flatMap(b => b.k === 'code' ? [examplePlan(b.code)] : [])
      .find(p => p?.name === 'top')!;
    const sim = simulate([plan.code, plan.testbench], demoOptions);
    const read = (name: string, t: number) =>
      valueAt(sim.waveform.find(s => s.name === name)!,t)?.toNumber();
    const [, nand, or] = chapter.exercises;
    expect(chapter.blocks.some(b => b.k === 'lab' && b.id === 'nor')).toBe(true);
    for (let i = 0; i < 4; i++) {
      const [a,b,n1,n2,y] = ['a','b','dut.n1','dut.n2','y'].map(name => read(name, i * 4));
      expect([a,b,n1,n2,y]).toEqual([i >> 1, i & 1, +(i < 2), 1 - (i & 1), +(i === 0)]);
      const html = renderToStaticMarkup(createElement(GateComparison, { initial: i }));
      expect(html).toContain('n1 &amp; n2 = ' + n1 + ' &amp; ' + n2 + ' = ' + y);
      const pins: Levels = {a:i >> 1 ? 1 : 0, b:i & 1 ? 1 : 0};
      expect(html).toContain('~(a &amp; b) = ' + evaluateCircuit(nand.circuit!, {...pins, c:1}).y);
      expect(html).toContain('~w = ' + evaluateCircuit(or.circuit!, pins).y + '（w = ' + y + '）');
    }
  });
  it('holds the unknown initial state until the first rising edge and ignores changes while high', () => {
    const circuit = chapters.find(ch => ch.id === '08')!.exercises[0].circuit!;
    let pins: Levels = {};
    const flip = (id: string) => {
      pins = togglePin(circuit, pins, id);
      return evaluateCircuit(circuit, pins).q;
    };
    expect(['d', 'clk', 'd', 'clk', 'clk'].map(flip)).toEqual(['x', 1, 1, 1, 0]);
  });
  it('finds all virtual board connections in actual course simulations', () => {
    for (const ch of chapters) for (const ex of ch.exercises) {
      expect(hasBoard(ch.id, ex.id)).toBe(true);
      const r = simulate([ex.solution, ex.testbench], { maxTime: 500000, budget: 200_000_000 });
      const board = renderToStaticMarkup(createElement(Board, {
        cid: ch.id, eid: ex.id, cursor: r.time, signals: r.waveform, circuit: ex.circuit,
      }));
      expect(board, ch.id + '/' + ex.id).toContain('io-bus');
      expect(board, ch.id + '/' + ex.id).not.toContain('io-word">—');
      if (ex.circuit) expect(board).toContain('仿真接线图');
      if (ch.id === '21' && ex.id === '3') expect(board).toContain('1.09');
    }
  });
  it('shows every input and output of each wiring diagram at the waveform cursor', () => {
    for (const ch of chapters) for (const ex of ch.exercises) {
      const { circuit } = ex;
      if (!circuit) continue;
      const r = simulate([ex.solution, ex.testbench], { compactWave:true });
      const map = new Map(r.waveform.map(s=>[s.name,s]));
      for (const t of [0,5,r.time]) {
        const diagram = renderToStaticMarkup(createElement(PinDiagram, {
          circuit, read: name => valueAt(map.get(name)!,t)?.bit(0)
        }));
        for (const pin of circuit.nodes.filter(n=>n.kind==='in' || n.kind==='out')) {
          const signal = map.get(pin.id)!;
          expect(signal.width).toBe(1);
          expect(diagram).toContain(pin.id+'='+valueAt(signal,t)?.bit(0));
        }
        if(ch.id==='02') expect(diagram.match(/>LED</g)).toHaveLength(2);
        if(ch.id==='08') expect(diagram).toContain(t===0?'q=x':'时钟源');
      }
    }
  });
  it('explains sampling when the data and clock change on the same tick', () => {
    const ex = chapters[8].exercises[0], layout = describeBench(ex.testbench);
    const opts = {compactWave:true};
    const ref = simulate([ex.solution,ex.testbench],opts);
    const input = movePoint(fromReference(layout,ref),0,6,5);
    const actual = simulate([ex.solution,bench(layout,input,ref.waveform)],opts);
    const show = (cursor:number) => renderToStaticMarkup(createElement(Board,{
      cid:'08',eid:'1',signals:actual.waveform,cursor
    }));
    expect(show(4)).toContain('当前 q = x');
    expect(show(5)).toContain('沿前 d = 1　当前 q = 1');
    expect(show(5)).toContain('同一时刻 d 变为 0');
    expect(show(15)).toContain('沿前 d = 0　当前 q = 0');
  });
});
