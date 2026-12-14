import { describe, it, expect } from 'vitest';
import { simulate } from '../sim';
import { chapters } from './index';

const SIM_OPTS = { maxTime: 500000, budget: 200_000_000 } as const;

describe('course content integrity', () => {
  it('has 28 chapters', () => {
    expect(chapters.length).toBe(28);
  });

  it('every solution passes its testbench', () => {
    const failures: string[] = [];
    for (const ch of chapters) {
      for (const ex of ch.exercises) {
        const r = simulate([ex.solution, ex.testbench], SIM_OPTS);
        const ok =
          r.finished && r.errors.length === 0 && !r.console.some(l => l.includes('FAIL')) &&
          r.console.join('\n').includes('ALL TESTS PASSED');
        if (!ok) {
          failures.push(
            `ch${ch.id} ex${ex.id} "${ex.title}": ` +
              (r.errors.length
                ? r.errors.map((e) => e.message).join('; ')
                : `console=${JSON.stringify(r.console)}`)
          );
        }
      }
    }
    expect(failures, failures.join('\n')).toEqual([]);
  });

  it('maps explanations to non-empty solution lines', () => {
    for (const ch of chapters) for (const e of ch.exercises) {
      const lines = e.solution.split('\n');
      for (const { line } of e.explain ?? []) expect(lines[line-1]?.trim(), ch.id + '/' + e.id + ':' + line).toBeTruthy();
    }
  });

  it('starter code is not the solution and mentions TODO', () => {
    for (const ch of chapters) {
      for (const ex of ch.exercises) {
        expect(ex.starter).not.toBe(ex.solution);
        expect(ex.starter).toMatch(/TODO/);
      }
    }
  });
});
