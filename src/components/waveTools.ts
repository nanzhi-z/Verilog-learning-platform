import type { Vec, WaveSignal } from '../sim';

export type Radix = 'b' | 'd' | 'h';
export type Step = 'rise' | 'fall' | 'change';

/** Bound searches also collapse multiple delta-cycle assignments to the final value at t. */
export function upper(signal: WaveSignal, t: number): number {
  const events = signal.changes;
  let lo = 0, hi = events.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (events[mid].t <= t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export function valueAt(signal: WaveSignal, t: number): Vec | undefined {
  return signal.changes[upper(signal, t) - 1]?.v;
}

// When lengths differ the shorter trace has already stopped accepting input
// at its finish boundary. A transition on the longer trace there is unrelated.
export function lastCommonTick(a: number, b: number): number {
  return a === b ? a : Math.max(0, Math.min(a,b) - 1);
}

export function displayValue(v: Vec | undefined, radix: Radix, bit?: number): string {
  if (!v) return '—';
  if (bit !== undefined) return String(v.bit(bit)).toUpperCase();
  // Decimal would collapse an unknown or floating bus into a single x.
  if (radix === 'd') {
    if (!v.isKnown()) return v.toBinString().toUpperCase();
    if (v.width > 53) return BigInt('0b' + v.toBinString()).toString();
  }
  return v.format(radix).toUpperCase();
}

export const isAuxiliary = (name: string) =>
  /^(?:pass|passed|failed|errors?|tests?|i|j|k|idx|exp|expected|ref|golden)$/i.test(name);

/** Find a stable transition, skipping same-time glitches. No auxiliary edge index is retained. */
export function seek(
  signals: WaveSignal[], clock: WaveSignal | undefined, mode: Step, at: number,
  direction: -1 | 1, end: number
): number {
  let target = direction > 0 ? end : 0;
  for (const signal of (mode === 'change' || !clock ? signals : [clock])) {
    const events = signal.changes;
    let i = upper(signal, at);
    if (direction < 0) {
      i--;
      while (i >= 0 && events[i].t === at) i--;
    }
    while (i >= 0 && i < events.length) {
      const t = events[i].t;
      if (direction > 0 ? t >= target : t <= target) break;
      let first = i, last = i;
      while (first > 0 && events[first - 1].t === t) first--;
      while (last + 1 < events.length && events[last + 1].t === t) last++;
      const prev = events[first - 1]?.v, next = events[last].v;
      if (prev && !prev.equals(next) && (
        mode === 'change' || !clock ||
        (mode === 'rise' ? next.bit(0) === 1 : next.bit(0) === 0)
      )) {
        target = t;
        break;
      }
      i = direction > 0 ? last + 1 : first - 1;
    }
  }
  return target;
}

/** Merge two change streams only over the requested interval. Preserve a difference at the final tick. */
export function* differences(a: WaveSignal, b: WaveSignal, start: number, end: number, bit?: number) {
  let i = upper(a, start), j = upper(b, start);
  let began: number | undefined;
  for (let t = start; t <= end;) {
    const av = a.changes[i - 1]?.v, bv = b.changes[j - 1]?.v;
    const same = !av || !bv ? av === bv
      : bit === undefined ? av.equals(bv) : av.bit(bit) === bv.bit(bit);
    if (same && began !== undefined) {
      yield { from: began, to: t };
      began = undefined;
    } else if (!same && began === undefined) began = t;
    t = Math.min(a.changes[i]?.t ?? Infinity, b.changes[j]?.t ?? Infinity);
    if (t > end) break;
    while (a.changes[i]?.t === t) i++;
    while (b.changes[j]?.t === t) j++;
  }
  if (began !== undefined) yield { from: began, to: end };
}
