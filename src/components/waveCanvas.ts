import type { WaveSignal } from '../sim';
import { differences, displayValue, lastCommonTick, upper, type Radix } from './waveTools';

export interface WaveRow {
  signal: WaveSignal;
  other?: WaveSignal;
  reference?: boolean;
  bit?: number;
}

export const ROW = 36;
export const AXIS = 30;
export const INSET = 8;
const primary = '#40dfa1', secondary = '#8abfff';
const unknown = '#ffac76', floating = '#d3a3ff';
const font = '12px "JetBrains Mono", Consolas, monospace';

interface View {
  rows: WaveRow[];
  first: number;
  radix: Radix;
  width: number;
  height: number;
  left: number;
  top: number;
  scale: number;
  time: number;
  compareTime: number;
  changeOnly: boolean;
}

/** The backing store is the viewport, independent of duration, zoom and expanded bus count. */
export function paintWave(canvas: HTMLCanvasElement, view: View) {
  const { width, height, scale, left, top, time, compareTime } = view;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.ceil(width * dpr)) canvas.width = Math.ceil(width * dpr);
  if (canvas.height !== Math.ceil(height * dpr)) canvas.height = Math.ceil(height * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx || width < 1 || height < 1) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.font = font;
  ctx.textBaseline = 'middle';
  const x = (t: number) => t * scale - left + INSET;
  const start = Math.max(0, (left - INSET) / scale);
  const end = Math.min(Math.max(time, compareTime), (left + width - INSET) / scale);
  const rough = Math.max(1, 84 / scale);
  const unit = 10 ** Math.floor(Math.log10(rough));
  const tick = ([1, 2, 5, 10].find(n => n * unit >= rough) ?? 10) * unit;
  ctx.fillStyle = '#0b1425';
  ctx.fillRect(0, 0, width, AXIS);
  ctx.fillStyle = '#2b3950';
  ctx.fillRect(0, AXIS - 1, width, 1);
  for (let t = tick * Math.ceil(start / tick); t <= end; t += tick) {
    const xx = Math.round(x(t));
    const label = String(t);
    ctx.fillStyle = '#26364d';
    ctx.fillRect(xx, AXIS - 6, 1, height);
    ctx.fillStyle = '#a6b5cd';
    const half = ctx.measureText(label).width / 2;
    ctx.fillText(label, Math.max(2, Math.min(width - 2 * half - 2, xx - half)), AXIS / 2);
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, AXIS, width, height - AXIS);
  ctx.clip();
  for (let i = 0; i < view.rows.length; i++) {
    const { signal, reference, other, bit } = view.rows[i];
    const y = AXIS + (i + view.first) * ROW - top;
    const limit = reference ? compareTime : time;
    const stop = Math.min(limit, end);
    const color = reference ? secondary : primary;
    ctx.fillStyle = '#1c2b42';
    ctx.fillRect(0, y + ROW - 1, width, 1);
    if (limit < end) {
      ctx.fillStyle = '#080e1c99';
      ctx.fillRect(x(limit), y, width - x(limit), ROW - 1);
    }
    if (other) {
      for (const diff of differences(signal, other, start, Math.min(lastCommonTick(time,compareTime), end), bit)) {
        const dx = x(diff.from), dw = Math.max(2, x(diff.to) - dx);
        ctx.fillStyle = view.changeOnly ? '#ffcd6930' : '#ff807634';
        ctx.fillRect(dx, y, dw, ROW - 1);
        ctx.fillStyle = view.changeOnly ? '#ffcd69' : '#ff918b';
        ctx.fillRect(dx, y + ROW - 3, dw, 2);
      }
    }
    const changes = signal.changes;
    let prevY: number | undefined;
    let p = Math.max(0, upper(signal, start) - 1);
    while (p < changes.length && changes[p].t <= stop) {
      const { t, v } = changes[p];
      const next = changes[p + 1]?.t ?? limit;
      p++;
      if (next === t && p < changes.length) continue;
      const x0 = Math.max(0, x(t));
      const w = Math.min(width, x(next)) - x0;
      if (w < 0) continue;
      // One dense column denotes transitions too close to resolve. Zoom to inspect them.
      if (w < 1 && next < limit) {
        ctx.fillStyle = color + '88';
        ctx.fillRect(x0, y + 7, 1, ROW - 14);
        p = Math.max(p, upper(signal, (x0 + 1 + left - INSET) / scale) - 1);
        prevY = undefined;
        continue;
      }
      const mid = y + ROW / 2;
      if (bit !== undefined || signal.width === 1) {
        const value = v.bit(bit ?? 0);
        const yy = value === 1 ? mid - 10 : value === 0 ? mid + 10 : mid;
        ctx.strokeStyle = value === 'x' ? unknown : value === 'z' ? floating : color;
        ctx.lineWidth = 1.8;
        if (value === 'z') ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(x0, prevY ?? yy);
        ctx.lineTo(x0, yy);
        ctx.lineTo(x0 + w, yy);
        ctx.stroke();
        if (value === 'z') ctx.setLineDash([]);
        if (typeof value === 'string' && w >= 15) {
          ctx.fillStyle = ctx.strokeStyle;
          ctx.fillText(value.toUpperCase(), x0 + 3, mid - 8);
        }
        prevY = yy;
      } else {
        const ink = v.bits.includes('x') ? unknown : v.bits.includes('z') ? floating : color;
        ctx.fillStyle = ink + '14';
        ctx.strokeStyle = ink + 'a0';
        ctx.lineWidth = 1;
        const bevel = Math.min(4, w / 2);
        ctx.beginPath();
        ctx.moveTo(x0, mid);
        ctx.lineTo(x0 + bevel, mid - 11);
        ctx.lineTo(x0 + w - bevel, mid - 11);
        ctx.lineTo(x0 + w, mid);
        ctx.lineTo(x0 + w - bevel, mid + 11);
        ctx.lineTo(x0 + bevel, mid + 11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (w >= 16) {
          const label = displayValue(v, view.radix);
          const textW = ctx.measureText(label).width;
          if (textW <= w - 8) {
            ctx.fillStyle = ink;
            ctx.fillText(label, x0 + (w - textW) / 2, mid);
          }
        }
      }
    }
  }
  ctx.restore();
}
