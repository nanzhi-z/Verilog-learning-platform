import type { Stimulus, Track } from './stimulus';

// 仅保留输入轨道，未修改的轨道与变化点在历史记录之间共享。
export interface InputHistory {
  present?: Stimulus;
  past: Stimulus[];
  future: Stimulus[];
}

export const emptyHistory: InputHistory = { past: [], future: [] };
export type InputAction = Stimulus | 'undo' | 'redo';

export function editHistory(state: InputHistory, action: InputAction): InputHistory {
  const { present, past, future } = state;
  if (action === 'undo') {
    if (!present || !past.length) return state;
    return { present: past[past.length - 1], past: past.slice(0, -1), future: [present, ...future] };
  }
  if (action === 'redo') {
    if (!present || !future.length) return state;
    return { present: future[0], past: [...past, present], future: future.slice(1) };
  }
  if (action === present) return state;
  return { present: action, past: present ? [...past.slice(-19), present] : [], future: [] };
}

export function writePoint(input: Stimulus, index: number, t: number, bits?: string): Stimulus {
  const track = input.tracks[index];
  if (!track || !Number.isInteger(t) || t < 0 || t >= input.duration) return input;
  if (bits === undefined && t === 0) return input;
  if (bits !== undefined && (!/^[01xz]+$/.test(bits) || bits.length !== track.width)) return input;
  if (track.points.find(p => p.t === t)?.value === bits) return input;
  const points = track.points.filter(p => p.t !== t);
  if (bits !== undefined) points.push({ t, value: bits });
  points.sort((a, b) => a.t - b.t);
  return { ...input, tracks: input.tracks.map(s => s === track ? { ...s, points } : s) };
}

// 拖动预览与键盘微调共用同一组边界。t=0 是初值，不能移走。
export function limitTime(track: Track, from: number, to: number, duration: number): number {
  const i = track.points.findIndex(p => p.t === from);
  if (i <= 0 || from >= duration || !Number.isFinite(to)) return from;
  const lo = track.points[i - 1].t + 1;
  const hi = Math.min(track.points[i + 1]?.t ?? duration, duration) - 1;
  return Math.max(lo, Math.min(hi, Math.round(to)));
}

export function movePoint(input: Stimulus, index: number, from: number, to: number): Stimulus {
  const track = input.tracks[index];
  const t = limitTime(track, from, to, input.duration);
  if (t === from) return input;
  const points = track.points.map(p => p.t === from ? { ...p, t } : p);
  return { ...input, tracks: input.tracks.map(s => s === track ? { ...s, points } : s) };
}
