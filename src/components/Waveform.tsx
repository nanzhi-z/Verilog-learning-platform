import {
  useEffect, useLayoutEffect, useMemo, useRef, useState,
  type KeyboardEvent, type PointerEvent,
} from 'react';
import type { WaveSignal } from '../sim';
import { differences, displayValue, isAuxiliary, lastCommonTick, seek, valueAt, type Radix, type Step } from './waveTools';
import { AXIS, INSET, paintWave, ROW, type WaveRow } from './waveCanvas';
import './wave.css';

export interface WaveformProps {
  signals: WaveSignal[];
  time: number;
  compare?: WaveSignal[];
  compareLabel?: string;
  compareTime?: number;
  cursor?: number;
  onCursor?: (t: number) => void;
  outputs?: string[];
  focusSignals?: string[];
}

const clamp = (x: number, end: number) => Math.max(0, Math.min(x, end));
const toggle = (set: Set<string>, name: string) => {
  const copy = new Set(set);
  if (copy.has(name)) copy.delete(name);
  else copy.add(name);
  return copy;
};

function WaveViewer({
  signals, time, compare, compareLabel = '参考', compareTime = time, cursor, onCursor, outputs, focusSignals,
}: WaveformProps) {
  const scroll = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 640, h: 180 });
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [radix, setRadix] = useState<Radix>('h');
  const [step, setStep] = useState<Step>('rise');
  const [playing, setPlaying] = useState(false);
  const [innerA, setInnerA] = useState(0);
  const [marker, setMarker] = useState<number | null>(null);
  const [selection, setSelection] = useState<Set<string> | null>(null);
  const [expanded, setExpanded] = useState(new Set<string>());
  const [menu, setMenu] = useState(false);
  const [filter, setFilter] = useState('');
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const jump = useRef<string | null>(null);
  const drag = useRef<'a' | 'b' | null>(null);

  const end = compare ? Math.max(time, compareTime) : time;
  const overlap = lastCommonTick(time, compareTime);
  const changeOnly = compareLabel === '上次' || compareLabel === '原始';
  const a = clamp(cursor ?? innerA, end);
  const b = marker === null ? null : clamp(marker, end);
  const move = (t: number) => {
    t = clamp(Math.round(t), end);
    if (cursor === undefined) setInnerA(t);
    onCursor?.(t);
  };
  const clock = signals.find(s => s.width === 1 && /(^|\.)(clk|clock)$/i.test(s.name));
  // A parent may pass a fresh array literal on every cursor movement.
  const focusKey = JSON.stringify(focusSignals ?? []);
  const outputKey = JSON.stringify(outputs ?? []);
  const defaultVisible = useMemo(() => {
    const specified = new Set<string>(JSON.parse(focusKey));
    const names = signals.filter(s => specified.size ? specified.has(s.name) : !isAuxiliary(s.name));
    return new Set((names.length ? names : signals).map(s => s.name));
  }, [signals, focusKey]);
  const visible = selection ?? defaultVisible;
  const selected = useMemo(() => signals.filter(s => visible.has(s.name)), [signals, visible]);
  const pairs = useMemo(() => {
    const wanted = new Set<string>(JSON.parse(outputKey));
    const current = new Map(signals.map(s => [s.name, s]));
    const refs = new Map(compare?.map(s => [s.name, s]));
    const pairs = new Map<WaveSignal, WaveSignal>();
    for (const name of wanted.size ? wanted : current.keys()) {
      const s = current.get(name);
      const ref = refs.get(name);
      if (s && ref && (wanted.size || !isAuxiliary(name))) pairs.set(s, ref);
    }
    return pairs;
  }, [signals, compare, outputKey]);
  const firstDiff = useMemo(() => {
    let first: { name: string; t: number } | undefined;
    for (const [s, ref] of pairs) {
      const diff = differences(s, ref, 0, first?.t ?? overlap).next();
      if (!diff.done && (!first || diff.value.from < first.t)) {
        first = { name: s.name, t: diff.value.from };
      }
    }
    return first;
  }, [pairs, overlap]);
  // Also show the input that caused a change, but only output pairs count
  // towards the verdict and "first difference" navigation.
  const rowPairs = useMemo(() => {
    if (!changeOnly || !compare) return pairs;
    const extra = new Map(pairs);
    for (const ref of compare) {
      const signal = signals.find(s => s.name === ref.name);
      if (signal) extra.set(signal, ref);
    }
    return extra;
  }, [pairs, compare, changeOnly, signals]);
  const rows = useMemo(() => {
    const all: WaveRow[] = [];
    for (const signal of selected) {
      const other = rowPairs.get(signal);
      const append = (bit?: number) => {
        all.push({ signal, other, bit });
        if (other) all.push({ signal: other, other: signal, reference: true, bit });
      };
      append();
      if (expanded.has(signal.name)) {
        for (let i = signal.width - 1; i >= 0; i--) append(i);
      }
    }
    return all;
  }, [selected, expanded, rowPairs]);
  const stepSignals = useMemo(() => selected.concat(selected.flatMap(s => rowPairs.get(s) ?? [])), [selected, rowPairs]);
  const go = (direction: -1 | 1) => move(seek(stepSignals, clock, step, a, direction, end));
  // The playhead reuses captured values. No simulation or history is added by playback.
  const advance = useRef(() => go(1));
  advance.current = () => go(1);
  useEffect(() => {
    if (!playing) return;
    if (a >= end) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => advance.current(), 420);
    return () => window.clearTimeout(id);
  }, [playing, a, end]);
  useEffect(() => { setPlaying(false); }, [signals]);

  const labelW = Math.min(b === null ? 228 : 294, Math.round(size.w * (size.w < 520 ? .48 : .38)));
  const width = Math.max(1, size.w - labelW);
  const range = Math.max(1, end);
  const scale = Math.max(1, width - INSET * 2) * zoom / range;
  const first = Math.max(0, Math.floor(offset.y / ROW));
  const windowRows = useMemo(
    () => rows.slice(first, first + Math.ceil(size.h / ROW) + 1),
    [rows, first, size.h]
  );
  const viewportHeight = Math.min(424, Math.max(1, rows.length) * ROW + AXIS + (zoom > 1 ? 18 : 0));
  useLayoutEffect(() => {
    const el = scroll.current!;
    const update = () => {
      if (el.clientWidth && el.clientHeight) setSize({ w: el.clientWidth, h: el.clientHeight });
    };
    const observer = new ResizeObserver(update);
    observer.observe(el);
    update();
    return () => observer.disconnect();
  }, []);

  const panTo = (t: number, center = false) => {
    const el = scroll.current!;
    const pos = t * scale + INSET;
    if (center || pos < el.scrollLeft + INSET || pos > el.scrollLeft + width - INSET) {
      el.scrollLeft = Math.max(0, pos - width / 2);
    }
  };
  useLayoutEffect(() => { panTo(a); }, [a, scale]);
  useLayoutEffect(() => {
    if (!jump.current) return;
    const index = rows.findIndex(r => r.signal.name === jump.current);
    if (index >= 0) scroll.current!.scrollTop = Math.max(0, index * ROW - ROW);
    jump.current = null;
  }, [rows]);
  useLayoutEffect(() => {
    if (!canvas.current) return;
    paintWave(canvas.current, {
      rows: windowRows, first, radix, width, height: size.h, scale, changeOnly,
      left: offset.x, top: offset.y, time, compareTime: compare ? compareTime : time,
    });
  }, [windowRows, first, radix, width, size.h, scale, offset, time, compare, compareTime, changeOnly]);

  const visitDiff = () => {
    if (!firstDiff) return;
    setPlaying(false);
    jump.current = firstDiff.name;
    setSelection(new Set(visible).add(firstDiff.name));
    move(firstDiff.t);
    panTo(firstDiff.t, true);
  };
  const cursorX = (t: number) => INSET + t * scale - offset.x;
  // Never read a future value while hovering near the right edge of a one-tick interval.
  const timeAt = (x: number) => clamp(Math.floor((x + offset.x - INSET) / scale + 1e-8), end);
  const pointerTime = (event: PointerEvent<HTMLDivElement>) => {
    const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
    return timeAt(x);
  };
  const tooltip = () => {
    if (!hover) return null;
    const { x, y } = hover;
    const t = timeAt(x);
    const row = y >= AXIS ? rows[Math.floor((y - AXIS + offset.y) / ROW)] : undefined;
    const label = row && row.signal.name + (row.bit !== undefined ? '[' + row.bit + ']' : '');
    const val = row && displayValue(t <= (row.reference ? compareTime : time) ? valueAt(row.signal, t) : undefined, radix, row.bit);
    return <>
      <div className="wv-hoverline" style={{ left: x }} />
      <div className="wv-tooltip" style={{
        top: y > size.h - 46 ? Math.max(0, y - 37) : y + 12,
        [x > width / 2 ? 'right' : 'left']: (x > width / 2 ? width - x : x) + 7,
      }}>t={t}{row && ' · ' + (row.reference ? compareLabel + ' ' : '') + label + '=' + val}</div>
    </>;
  };
  const point = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current === 'b') setMarker(pointerTime(event));
    else if (drag.current === 'a') move(pointerTime(event));
  };
  const keyMove = (event: KeyboardEvent<HTMLDivElement>) => {
    const key = event.key;
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return;
    event.preventDefault();
    setPlaying(false);
    const t = event.shiftKey ? b ?? a : a;
    const next = key === 'Home' ? 0 : key === 'End' ? end :
      seek(stepSignals, clock, step, t, key === 'ArrowLeft' ? -1 : 1, end);
    if (event.shiftKey) {
      setMarker(next);
      panTo(next);
    } else move(next);
  };
  const cursorLine = (t: number, id: 'A' | 'B') => {
    const x = cursorX(t);
    if (x < 0 || x > width) return null;
    return <div className={'wv-line wv-line-' + id} style={{ left: x }} aria-hidden>
      <span>{id}</span>
    </div>;
  };
  const outputCount = new Set(outputs).size;
  return (
    <div className="wv">
      <div className="wv-toolbar">
        <div className="wv-group">
          <button type="button" aria-label="上一步" title="上一步（←）" disabled={!a}
            onClick={() => { setPlaying(false); go(-1); }}>‹</button>
          <button type="button" className="wv-play" disabled={!end}
            onClick={() => {
              if (!playing && a >= end) move(0);
              setPlaying(!playing);
            }}>{playing ? '暂停' : '播放'}</button>
          <button type="button" aria-label="下一步" title="下一步（→）" disabled={a >= end}
            onClick={() => { setPlaying(false); go(1); }}>›</button>
          <select value={clock ? step : 'change'} aria-label="步进方式" onChange={e => setStep(e.target.value as Step)}>
            {clock && <><option value="rise">上升沿</option><option value="fall">下降沿</option></>}
            <option value="change">信号变化</option>
          </select>
        </div>
        <div className="wv-group">
          <button type="button" disabled={zoom <= 1} aria-label="缩小波形" onClick={() => setZoom(zoom / 2)}>−</button>
          <button type="button" className="wv-zoom" title="适应窗口" aria-label="适应窗口" onClick={() => setZoom(1)}>{zoom}×</button>
          <button type="button" disabled={zoom >= 1024} aria-label="放大波形" onClick={() => setZoom(zoom * 2)}>+</button>
        </div>
        <div className="wv-group">
          <select aria-label="总线显示进制" value={radix} onChange={e => setRadix(e.target.value as Radix)}>
            <option value="h">十六进制</option>
            <option value="b">二进制</option>
            <option value="d">十进制</option>
          </select>
          <button type="button" aria-expanded={menu} onClick={() => setMenu(!menu)}>信号 {selected.length}/{signals.length}</button>
          <button type="button" aria-pressed={b !== null} onClick={() => {
            setMarker(b === null ? a : null);
          }}>双游标</button>
        </div>
      </div>
      {menu && <div className="wv-menu">
        <div className="wv-group">
          <input aria-label="筛选信号" placeholder="搜索信号名" value={filter} onChange={e => setFilter(e.target.value)} />
          <button type="button" onClick={() => setSelection(null)}>默认</button>
          <button type="button" onClick={() => setSelection(new Set(signals.map(s => s.name)))}>全选</button>
          <button type="button" onClick={() => setSelection(new Set())}>清空</button>
        </div>
        <div className="wv-checks">
          {signals.filter(s => s.name.toLowerCase().includes(filter.trim().toLowerCase())).map(s =>
            <label key={s.name}>
              <input type="checkbox" checked={visible.has(s.name)} onChange={() => setSelection(toggle(visible, s.name))} />
              {s.name}
            </label>
          )}
        </div>
      </div>}
      {compare && <div className="wv-compare">
        <span className="wv-main">━ 当前</span>
        <span className="wv-ref">━ {compareLabel}</span>
        {firstDiff
          ? <button type="button" className={changeOnly ? 'wv-changed' : 'wv-diff'} onClick={visitDiff}>
              {changeOnly ? '首个输出变化' : '首处输出差异'} · {firstDiff.name} · t={firstDiff.t} ↗
            </button>
          : <span>{pairs.size ? '对比范围内输出一致' : '暂无同名输出'}</span>}
        {rowPairs.size > pairs.size && <span>已标出 {rowPairs.size-pairs.size} 路输入变化</span>}
        {pairs.size < outputCount && <span>已对比 {pairs.size}/{outputCount} 路输出</span>}
        {time !== compareTime && <span>仅对比共同区间 0–{overlap}</span>}
      </div>}
      <div className="wv-readout">
        <button type="button" className="wv-a" title="定位到游标 A" onClick={() => panTo(a, true)}>A · t={a}</button>
        {b !== null && <>
          <button type="button" className="wv-b" title="定位到游标 B" onClick={() => panTo(b, true)}>B · t={b}</button>
          <strong>Δt = {Math.abs(a - b)}</strong>
          <button type="button" onClick={() => setMarker(a)}>将 B 移至 A</button>
        </>}
        <span>{b !== null ? '拖动 A 或 B 测距，Shift + 单击设 B' : '悬停读数，点击定位，← → 单步'}</span>
      </div>
      <div ref={scroll} className="wv-scroll" style={{ height: viewportHeight }}
        onScroll={e => setOffset({ x: e.currentTarget.scrollLeft, y: e.currentTarget.scrollTop })}>
        <div style={{ width: Math.max(size.w, labelW + scale * range + 2 * INSET), height: Math.max(size.h, AXIS + rows.length * ROW) }}>
          <div className="wv-stage" style={{ width: size.w, height: size.h, gridTemplateColumns: labelW + 'px 1fr' }}>
            <div className={'wv-labels' + (b !== null ? ' wv-dual' : '')}>
              <div className="wv-header" style={{ height: AXIS }}>
                <span>信号</span><span className="wv-a">A</span>{b !== null && <span className="wv-b">B</span>}
              </div>
              {windowRows.map(({ signal, reference, bit, other }, i) => {
                const name = signal.name + (bit !== undefined ? '[' + bit + ']' : '');
                const bus = bit === undefined && signal.width > 1 && !reference;
                const until = reference ? compareTime : time;
                const read = (t: number) => displayValue(t <= until ? valueAt(signal, t) : undefined, radix, bit);
                const vA = read(a), vB = b !== null ? read(b) : '';
                const title = (reference ? compareLabel + ' · ' : '') + name + '   A=' + vA + (b !== null ? '   B=' + vB : '');
                return <div key={first + i} className={'wv-row' + (reference ? ' wv-ref' : other ? ' wv-main' : '')}
                  title={title} style={{ top: AXIS + (first + i) * ROW - offset.y, height: ROW }}>
                  {bus
                    ? <button type="button" className="wv-expand" aria-expanded={expanded.has(signal.name)}
                        aria-label={'逐位展开或收起 ' + name} onClick={() => setExpanded(toggle(expanded, signal.name))}>
                        {expanded.has(signal.name) ? '▾ ' : '▸ '}{name}
                      </button>
                    : <span>{reference ? '↳ ' : ''}{name}</span>}
                  <span>{vA}</span>
                  {b !== null && <span>{vB}</span>}
                </div>;
              })}
            </div>
            <div className="wv-plot" role="slider" tabIndex={0} aria-label="波形时间游标 A"
              aria-valuemin={0} aria-valuemax={end} aria-valuenow={a} onKeyDown={keyMove}
              onPointerDown={e => {
                if (!e.isPrimary || e.button !== 0) return;
                setHover(null);
                setPlaying(false);
                e.currentTarget.setPointerCapture(e.pointerId);
                const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
                drag.current = e.shiftKey || (b !== null && b !== a &&
                  Math.abs(x - cursorX(b)) < Math.abs(x - cursorX(a)) && Math.abs(x - cursorX(b)) < 12) ? 'b' : 'a';
                point(e);
              }}
              onPointerMove={e => {
                if (!e.isPrimary) return;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) point(e);
                else if (e.pointerType !== 'touch') {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setHover({ x: e.clientX - rect.left, y: e.clientY - rect.top });
                }
              }}
              onPointerLeave={() => setHover(null)}
              onLostPointerCapture={() => { drag.current = null; }}>
              <canvas ref={canvas} aria-hidden />
              {b !== null && cursorLine(b, 'B')}
              {cursorLine(a, 'A')}
              {tooltip()}
            </div>
            {!rows.length && <span className="wv-empty">请在「信号」中选择要显示的波形。</span>}
          </div>
        </div>
      </div>
      <div className="wv-foot">
        <span className="wv-x">X 未知</span><span className="wv-z">Z 高阻</span>
        <span>t 为仿真时间</span>
        {selected.some(s => s.width > 1) && <span>点击总线名按位展开</span>}
        {zoom > 1 && <span>横向滚动查看 · 点倍率复位</span>}
      </div>
    </div>
  );
}

export default function Waveform(props: WaveformProps) {
  return props.signals.length ? <WaveViewer {...props} /> : null;
}
