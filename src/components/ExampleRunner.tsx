import { lazy, Suspense, useMemo, useState } from 'react';
import { examplePlan } from './examplePlan';
import './exampleRunner.css';

const LiveExample = lazy(() => import('./LiveExample'));

/** Keep the editor, worker client and waveform viewer out of the initial reading-page load. */
export default function ExampleRunner({ code }: { code: string }) {
  const plan = useMemo(() => examplePlan(code), [code]);
  const [opened, setOpened] = useState(false);
  const [draft, setDraft] = useState<string>();
  if (!plan) return null;
  return (
    <div className="example-runner">
      <div className="example-entry">
        <button type="button" className="btn btn-ghost btn-sm" aria-expanded={opened}
          onClick={() => setOpened(!opened)}>{opened ? '收起演示' : '改写并运行'}</button>
        <span>示例演示 · 不计分</span>
      </div>
      {opened && <Suspense fallback={<p role="status">正在加载编辑器…</p>}>
        <LiveExample plan={plan} draft={draft ?? plan.code} setDraft={setDraft} />
      </Suspense>}
    </div>
  );
}
