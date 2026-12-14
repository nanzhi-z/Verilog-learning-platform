import { describe, expect, it } from 'vitest';
import { chapters } from '../content';
import { simulate, Vec } from '../sim';
import { pack, unpack } from '../sim/transport';
import { comparisonSignals, describeBench, editValue, fromReference, bench, firstDiff, parseBits } from './stimulus';
import { editHistory, emptyHistory, movePoint, writePoint } from './edits';

const opts = { compactWave: true, maxTime: 500000 };
describe('interactive lab', () => {
  it('replays every exercise with the same external drive and preserves outputs', () => {
    const issues: string[] = [];
    for (const ch of chapters) for (const ex of ch.exercises) {
      const io = describeBench(ex.testbench);
      const reference = simulate([ex.solution, ex.testbench], opts);
      expect(reference.finished && reference.console.includes('ALL TESTS PASSED')).toBe(true);
      const stim = fromReference(io, reference);
      const actual = unpack(pack(simulate([ex.solution, bench(io, stim, reference.waveform)], opts)));
      const diff = firstDiff(actual, reference, io);
      if (!io.outputs.length || !actual.finished || actual.errors.length || actual.time !== reference.time || diff)
        issues.push([ch.id, ex.id, actual.errors[0]?.message, JSON.stringify(diff)].join(' '));
    }
    expect(issues).toEqual([]);
  });
  it('moves an input edge across the first sampling edge', () => {
    const ex = chapters[8].exercises[0], io = describeBench(ex.testbench);
    const r = simulate([ex.solution, ex.testbench], opts);
    expect(r.waveform.find(s=>s.name==='q')?.changes[0].v.toBinString()).toBe('x');
    const stim = movePoint(fromReference(io, r), 0, 6, 4);
    const actual = simulate([ex.solution, bench(io, stim, r.waveform)], opts);
    expect(comparisonSignals(actual,r,io,true).map(s=>s.name).sort()).toEqual(['d','q']);
    expect(comparisonSignals(actual,r,io,false).map(s=>s.name)).toEqual(['q']);
    expect(firstDiff(actual, r, io)).toMatchObject({t:5, signal:'q', actual:'0', expected:'1'});
  });
  it('can undo, redo and reset across the active edge without mutating the original', () => {
    const ex = chapters[8].exercises[0], io = describeBench(ex.testbench);
    const r = simulate([ex.solution, ex.testbench], opts);
    const original = fromReference(io,r);
    let history = editHistory(emptyHistory,original);
    const replay = () => simulate([ex.solution,bench(io,history.present!,r.waveform)], opts);
    history = editHistory(history,movePoint(history.present!,0,6,5));
    const sameEdge = replay();
    expect(firstDiff(sameEdge,r,io)).toBeUndefined();
    expect(comparisonSignals(sameEdge,r,io,true).map(s=>s.name).sort()).toEqual(['d','q']);
    history = editHistory(history,movePoint(history.present!,0,5,4));
    expect(firstDiff(replay(),r,io)?.t).toBe(5);
    history = editHistory(history,'undo');
    expect(firstDiff(replay(),r,io)).toBeUndefined();
    history = editHistory(history,'redo');
    expect(firstDiff(replay(),r,io)?.t).toBe(5);
    history = editHistory(history,original);
    expect(comparisonSignals(replay(),r,io,true).map(s=>s.name)).toEqual(['q']);
    history = editHistory(history,'undo');
    expect(firstDiff(replay(),r,io)?.t).toBe(5);
    expect(original.tracks[0].points[1].t).toBe(6);
  });
  it('clamps drags, protects t=0 and limits the edit history to 20 past inputs', () => {
    const input = { duration:10,half:0,tracks:[{name:'a',width:1,points:[
      {t:0,value:'0'}, {t:3,value:'1'}, {t:8,value:'0'}
    ]}] };
    expect(writePoint(input,0,0)).toBe(input);
    expect(movePoint(input,0,0,1)).toBe(input);
    expect(movePoint(input,0,3,10).tracks[0].points[1].t).toBe(7);
    expect(movePoint(input,0,8,1).tracks[0].points[2].t).toBe(4);
    expect(movePoint(input,0,8,12).tracks[0].points[2].t).toBe(9);
    const inserted = writePoint(input,0,6,'x');
    expect(inserted.tracks[0].points.map(p=>p.t)).toEqual([0,3,6,8]);
    expect(writePoint(inserted,0,6)).toEqual(input);
    let h = editHistory(emptyHistory,input);
    for (let i=0;i<25;i++) h=editHistory(h,writePoint(h.present!,0,1,String(i%2)));
    expect(h.past).toHaveLength(20);
    h=editHistory(h,'undo');
    expect(h.future).toHaveLength(1);
    h=editHistory(h,writePoint(h.present!,0,1,'z'));
    expect(editHistory(h,'redo')).toBe(h);
  });
  it('distinguishes a procedural output from an undriven wire through a wrapper', () => {
    const r = simulate(`
      module leaf(output reg q); initial #3 q=1; endmodule
      module mid(output q); leaf inner(q); endmodule
      module tb;
        wire [1:0] bus;
        mid outer(bus[0]);
        initial #6 $finish;
      endmodule
    `, opts);
    expect(r.errors).toEqual([]);
    expect(r.waveform.find(s=>s.name==='bus')?.changes.map(c=>[c.t,c.v.toBinString()]))
      .toEqual([[0,'zx'],[3,'z1']]);
  });
  it('handles non-nibble widths, x/z transport and invalid edits', () => {
    expect(Vec.fromNumber(48, 7).toHexString()).toBe('30');
    expect(Vec.fromNumber(799, 10).toHexString()).toBe('31f');
    expect(Vec.fromNumber(31, 5).toOctString()).toBe('37');
    const original = simulate("module tb; reg [4:0] x; initial begin x=5'bxz01z; #1 x=5'b011xz; #1 $finish; end endmodule");
    expect(unpack(pack(original))).toEqual(original);
    expect(parseBits('0xFF', 7)).toBeNull();
    expect(parseBits('0x5', 4)).toBe('0101');
    expect(parseBits('0x10', 8)).toBe('00010000');
    expect(parseBits('0x10', 4)).toBeNull();
    expect(parseBits('0b0x10', 4)).toBe('0x10');
    for(const bits of ['0x10','0x01','xz01','01zz','0x','0','0010']) {
      expect(parseBits(editValue(bits),bits.length)).toBe(bits);
    }
    expect(parseBits('0; $finish', 1)).toBeNull();
  });
  it('limits unbounded histories and console output and locates syntax errors', () => {
    const r = simulate('module tb; reg clk=0; always #1 clk=~clk; endmodule', {maxChanges: 20});
    expect(r.errors[0].message).toContain('超限');
    const c = simulate('module tb; initial forever $display("oops"); endmodule');
    expect(c.console.length).toBeLessThanOrEqual(1000);
    expect(c.errors[0].message).toContain('控制台');
    expect(simulate(['module test; endmodule', 'module x !']).errors[0].source).toBe(1);
  });
  it('transfers 10,000 DFF cycles without expanding the time axis into samples', () => {
    const ex = chapters[8].exercises[0], io = describeBench(ex.testbench);
    const baseline = simulate([ex.solution,ex.testbench],opts);
    const input = fromReference(io,baseline);
    input.duration = input.half * 20_000;
    const result = simulate([ex.solution,bench(io,input,baseline.waveform)],opts);
    expect(result.finished).toBe(true);
    expect(result.time).toBe(100000);
    const packet = pack(result);
    const bytes = packet.waveform.reduce((n,s) => n+s.times.byteLength+s.data.byteLength, 0);
    expect(bytes).toBeLessThan(180_000);
    expect(unpack(packet).waveform.find(s=>s.name==='q')?.changes).toEqual(
      result.waveform.find(s=>s.name==='q')?.changes
    );
  });
  it('schedules clock and data strictly before the finish boundary', () => {
    const ex = chapters[8].exercises[0], io = describeBench(ex.testbench);
    const r = simulate([ex.solution,ex.testbench],opts);
    const input = fromReference(io,r);
    for (const duration of [2,5,6,10,15,16,20,25,26]) {
      const replay = simulate([ex.solution,bench(io,{...input,duration},r.waveform)],opts);
      expect(replay.finished).toBe(true);
      expect(replay.time).toBe(duration);
      expect(firstDiff(replay,r,io)).toBeUndefined();
      expect(comparisonSignals(replay,r,io,true).map(s=>s.name)).toEqual(['q']);
      for (const signal of ['clk','d','q']) {
        const expected = r.waveform.find(s=>s.name===signal)!.changes.filter(c=>c.t<duration);
        expect(replay.waveform.find(s=>s.name===signal)?.changes).toEqual(expected);
      }
    }
  });
  it('stops recursive instantiation, excessive queued bits and oversized writes', () => {
    const recursive = simulate('module loop; loop u(); endmodule module tb; loop dut(); endmodule');
    expect(recursive.errors[0].message).toContain('循环例化');
    const queued = simulate('module tb; reg [65535:0] a; initial repeat(50) a <= a; endmodule');
    expect(queued.errors[0].message).toContain('非阻塞赋值过多');
    const oversized = simulate('module tb; reg x; initial x[1000000:0] = 1; endmodule');
    expect(oversized.errors[0].message).toContain('切片范围过大');
  });
});
