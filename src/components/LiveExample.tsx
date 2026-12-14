import { useEffect, useRef, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { StreamLanguage } from '@codemirror/language';
import { verilog } from '@codemirror/legacy-modes/mode/verilog';
import { cancelSim, runSim, type RunResult } from '../sim/client';
import { demoOptions, type examplePlan } from './examplePlan';
import { verilogCompletion } from './verilogComplete';
import { verilogHoverDocs } from './hoverDocs';
import { VerilogCode } from './verilogHighlight';
import Waveform from './Waveform';

const extensions = [StreamLanguage.define(verilog), verilogCompletion, verilogHoverDocs];
interface Props {
  plan: NonNullable<ReturnType<typeof examplePlan>>;
  draft: string;
  setDraft: (value: string) => void;
}

// The reading route shares one worker. Only the example that started a job can abort it.
let active: symbol | undefined;

export default function LiveExample({ plan, draft, setDraft }: Props) {
  const job = useRef<symbol>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [run, setRun] = useState<{ source: string; result: RunResult }>();
  const result = run?.result;
  const stale = !!run && run.source !== draft;
  const stop = () => {
    if (job.current && job.current === active) {
      active = undefined;
      job.current = undefined;
      cancelSim();
    }
  };

  const execute = async () => {
    if (job.current) return;
    if (active) {
      setMessage('另一个示例正在运行，请稍后再试。');
      return;
    }
    const id = Symbol(plan.name);
    job.current = active = id;
    setBusy(true);
    setMessage('');
    try {
      const result = await runSim([draft, plan.testbench], demoOptions, 5000);
      if (job.current !== id) return;
      if (result.cancelled) setMessage('演示已停止。');
      else setRun({ source: draft, result });
    } catch {
      if (job.current === id) setMessage('演示启动失败，请重试。');
    } finally {
      if (job.current === id) {
        if (active === id) active = undefined;
        job.current = undefined;
        setBusy(false);
      }
    }
  };

  useEffect(() => {
    // Opening an untouched example shows the original trace immediately.
    const initial = draft === plan.code ? window.setTimeout(execute, 0) : undefined;
    return () => {
      window.clearTimeout(initial);
      stop();
    };
  }, []);

  return (
    <section className="example-live" aria-label={plan.name + ' 代码演示'}>
      <div className="example-intro">
        <strong>试一试</strong> {plan.idea}
        <details>
          <summary>查看演示测试台</summary>
          <VerilogCode code={plan.testbench} />
        </details>
      </div>
      <div className="example-edit" onKeyDownCapture={e => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          void execute();
        }
      }}>
        <CodeMirror value={draft} onChange={setDraft} theme="dark" extensions={extensions}
          maxHeight="330px" aria-label={plan.name + ' 可编辑的示例代码'} />
      </div>
      <div className="example-actions">
        <span>保留模块名和端口 · 修改仅在本页保留</span>
        <button type="button" className="btn btn-ghost btn-sm" disabled={busy || draft === plan.code}
          onClick={() => setDraft(plan.code)}>恢复示例</button>
        {busy ?
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => {
            stop();
            setBusy(false);
            setMessage('演示已停止。');
          }}>停止演示</button> :
          <button type="button" className="btn btn-primary btn-sm" title="Ctrl / ⌘ + Enter"
            onClick={execute}>运行示例</button>}
      </div>
      <div className="example-status" role="status">
        {busy ? '正在仿真…' : message || (stale ? '代码已修改，下方是上次结果。请重新运行。' :
          result && result.errors.length === 0 ? '演示结果 · t=' + result.time : '')}
      </div>
      {result && <>
        {result.errors.map((error, i) =>
          <div key={i} className="example-error">
            {error.line && (error.source === 1 ? '测试台' : '示例') + '第 ' + error.line + ' 行 · '}{error.message}
          </div>
        )}
        {result.console.some(line => !line.startsWith('$finish called at time ')) &&
          <pre className="example-output">{result.console.join('\n')}</pre>}
        <Waveform signals={result.waveform} time={result.time} />
      </>}
    </section>
  );
}
