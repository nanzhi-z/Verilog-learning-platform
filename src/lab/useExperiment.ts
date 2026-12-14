import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { Exercise } from '../content';
import type { SimResult } from '../sim';
import { cancelSim, runSim } from '../sim/client';
import { recordAttempt } from '../progress';
import { editHistory, emptyHistory } from './edits';
import { bench, comparisonSignals, describeBench, firstDiff, fromReference, type Stimulus } from './stimulus';

const opts = { maxTime: 500_000, budget: 200_000_000, compactWave: true };
const simulate = (code: string, tb: string) => runSim([code, tb], opts, 20000);

export type Strategy = 'demo' | 'own' | 'edit';
type Trial = {
  actual: SimResult;
  other?: SimResult;
  label: string;
  source: string;
  input?: Stimulus;
  passed?: boolean;
  isAnswer: boolean;
  strategy: Strategy;
};

export function useExperiment(ex: Exercise, id: string, free: boolean, code: string, complete: () => void) {
  const io = useMemo(()=>describeBench(ex.testbench),[ex]);
  const focus = useMemo(()=>[...io.inputs,...io.outputs],[io]);
  const [strategy, setStrategy] = useState<Strategy>(free?'demo':'own');
  const [vsLast, setVsLast] = useState(false);
  const [running, setRunning] = useState(false);
  const [history, setInput] = useReducer(editHistory, emptyHistory);
  const input = history.present;
  const [trial, setTrial] = useState<Trial>();
  const [cursor, setCursor] = useState(0);
  const [auto, setAuto] = useState(true);
  const [initError, setInitError] = useState('');
  const init = useRef<{ stimulus: Stimulus; reference: SimResult }>();
  const seq = useRef(0);
  const source = strategy==='demo' ? ex.solution : code;
  const dirty = !!trial && (source!==trial.source || input!==trial.input || strategy!==trial.strategy);
  const diff = useMemo(()=>trial?.other && firstDiff(trial.actual,trial.other,io),[trial,io]);

  const stop = useCallback(()=>{
    seq.current++;
    cancelSim();
    setRunning(false);
  },[]);
  useEffect(()=>()=>{ seq.current++; cancelSim() },[]);

  async function run() {
    const job = ++seq.current;
    if (running) cancelSim();
    setRunning(true);
    setInitError('');
    // 内置测试台只在正式提交时用于判分。实验通过独立测试台回放输入。
    if (free && !init.current) {
      const reference = await simulate(ex.solution,ex.testbench);
      if (seq.current!==job || reference.cancelled) return;
      if (reference.errors.length || !reference.finished) {
        setInitError(reference.errors[0]?.message || '实验初始化未完成，请重试。');
        setRunning(false);
        return;
      }
      const stimulus = fromReference(io, reference);
      init.current = { stimulus, reference: { ...reference, waveform: reference.waveform.filter(s=>focus.includes(s.name)) } };
      setInput(stimulus);
      setRunning(false);
      return;
    }
    const base = init.current;
    const tb = free && input && base ? bench(io,input,base.reference.waveform) : ex.testbench;
    const actual = await simulate(source,tb);
    if (seq.current!==job || actual.cancelled) return;
    const passed = free ? undefined : actual.finished && !actual.errors.length &&
      !actual.console.some(l=>l.includes('FAIL')) && actual.console.some(l=>l.includes('ALL TESTS PASSED'));
    let other: SimResult | undefined;
    const previous = vsLast && trial?.actual.waveform.length && !trial.actual.errors.length ? trial.actual : undefined;
    const isAnswer = strategy==='own' && !previous;
    const label = previous?'上次':isAnswer?'参考':'原始';
    if (!actual.errors.length && actual.waveform.length) {
      // 串行仿真，当前与比较数据只保留一轮，避免通过历史链引用整组结果。
      if (previous) other=previous;
      else if (isAnswer) other=await simulate(ex.solution,tb);
      else if (base && strategy==='demo') other=base.reference;
      else if (base) other=await simulate(source,bench(io,base.stimulus,base.reference.waveform));
    }
    if (seq.current!==job) return;
    if (other) other={...other,waveform:comparisonSignals(actual,other,io,free && !isAnswer)};
    if (passed!==undefined) {
      recordAttempt(id,source,passed);
      if (passed) complete();
    }
    const changed=other && firstDiff(actual,other,io);
    const start=actual.waveform.find(s=>s.name==='clk')?.changes.find(c=>c.t>0 && c.v.bit(0)===1)?.t;
    setCursor(changed?.t ?? Math.min(actual.time, start ?? 0));
    setTrial({actual,other,source,input,label,passed,isAnswer,strategy});
    setRunning(false);
  }

  // 输入改动停止后再运行。代码键入不触发仿真或正式提交。
  const currentRun = useRef(run);
  currentRun.current = run;
  const pending = useRef<number>();
  const launch = () => {
    window.clearTimeout(pending.current);
    void currentRun.current();
  };
  useEffect(()=>{
    if (!free) return;
    if (input && !auto && trial) return;
    pending.current=window.setTimeout(launch,input?210:0);
    return ()=>window.clearTimeout(pending.current);
  },[free,input,strategy,auto]);
  useEffect(()=>{
    const keys=(e:KeyboardEvent)=>{
      if ((e.ctrlKey||e.metaKey) && e.key==='Enter') {
        e.preventDefault();
        if (!running) launch();
      }
    };
    window.addEventListener('keydown',keys);
    return ()=>window.removeEventListener('keydown',keys);
  },[running]);

  return {trial, running, run:launch, cancel:()=>{window.clearTimeout(pending.current);stop()},
    original:init.current?.stimulus, initError, input, setInput, strategy, setStrategy, vsLast, setVsLast,
    canUndo: history.past.length > 0, canRedo: history.future.length > 0,
    dirty, cursor, setCursor, auto, setAuto, diff, io, focus};
}
