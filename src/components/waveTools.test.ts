import { describe, expect, it } from 'vitest';
import { Vec, type WaveSignal } from '../sim';
import { differences, displayValue, isAuxiliary, seek, valueAt } from './waveTools';

function trace(events: [number, string][], name = 'q'): WaveSignal {
  const width = events[0][1].length;
  return {
    name, width,
    changes: events.map(([t, bits]) => ({ t, v: Vec.parseBits(bits, 2, width) })),
  };
}

describe('wave viewer time tools', () => {
  const clk = trace([[0, 'x'], [0, '0'], [5, '1'], [10, '0'], [15, '1'], [20, '0']], 'clk');
  const q = trace([[0, 'x'], [5, '0'], [5, '1'], [15, '0']]);
  it('reads the last settled value at the cursor', () => {
    expect(valueAt(q, -1)).toBeUndefined();
    expect(valueAt(q, 0)?.bit(0)).toBe('x');
    expect(valueAt(q, 5)?.bit(0)).toBe(1);
    expect(valueAt(q, 14)?.bit(0)).toBe(1);
    expect(valueAt(q, 15)?.bit(0)).toBe(0);
  });
  it('steps strictly to the previous or next edge even at an exact change', () => {
    expect(seek([clk, q], clk, 'rise', 5, 1, 21)).toBe(15);
    expect(seek([clk, q], clk, 'rise', 15, -1, 21)).toBe(5);
    expect(seek([clk, q], clk, 'fall', 15, -1, 21)).toBe(10);
    expect(seek([clk, q], clk, 'fall', 20, 1, 21)).toBe(21);
    expect(seek([clk, q], clk, 'change', 6, 1, 21)).toBe(10);
    expect(seek([q], undefined, 'change', 15, -1, 21)).toBe(5);
    expect(seek([q], undefined, 'change', 4, -1, 21)).toBe(0);
    const glitch = trace([[0, '0'], [3, '1'], [3, '0'], [6, '1']]);
    expect(seek([glitch], undefined, 'change', 0, 1, 8)).toBe(6);
  });
  it('compares same-time events and merges continuous mismatches over a clipped interval', () => {
    const other = trace([[0, 'x'], [5, '1'], [11, 'z'], [14, '0'], [21, '1']]);
    expect([...differences(q, other, 0, 21)]).toEqual([{ from: 11, to: 15 }, { from: 21, to: 21 }]);
    expect([...differences(q, other, 12, 13)]).toEqual([{ from: 12, to: 13 }]);
    expect([...differences(q, other, 15, 20)]).toEqual([]);
    expect([...differences(q, other, 0, 5)]).toEqual([]);
    expect([...differences(q, q, 0, 30)]).toEqual([]);
  });
  it('keeps x, z, bit indices and wide unsigned values distinct', () => {
    const bus = trace([[0, 'zx01']]), other = trace([[0, 'xx01']]);
    const v = valueAt(bus, 0);
    expect(displayValue(v, 'd')).toBe('ZX01');
    expect(displayValue(v, 'b', 3)).toBe('Z');
    expect(displayValue(v, 'h', 2)).toBe('X');
    expect(displayValue(v, 'h', 0)).toBe('1');
    expect([...differences(bus, other, 0, 3, 3)]).toEqual([{ from: 0, to: 3 }]);
    expect([...differences(bus, other, 0, 3, 2)]).toEqual([]);
    expect(displayValue(Vec.ones(64), 'd')).toBe('18446744073709551615');
    expect(displayValue(Vec.fromNumber(0xA5, 8), 'h')).toBe('A5');
  });
  it('only treats top-level test counters as auxiliary', () => {
    expect(isAuxiliary('pass')).toBe(true);
    expect(isAuxiliary('i')).toBe(true);
    expect(isAuxiliary('dut.i')).toBe(false);
    expect(isAuxiliary('i_data')).toBe(false);
    expect(isAuxiliary('fail_cnt')).toBe(false);
    expect(isAuxiliary('q')).toBe(false);
  });
});
