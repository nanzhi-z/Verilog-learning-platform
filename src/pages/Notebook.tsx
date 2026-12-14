import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { chapterIndex, type Exercise } from '../content';
import { useProgress } from '../progress';
import { useTitle } from '../useTitle';
import { useScrollRestore } from '../scrollMemory';
import { highlightLines } from '../components/verilogHighlight';

interface Item {
  cid: string;
  ex: Exercise;
}

const AUTOSAVE_MS = 600;

/** 对照相同的开头和结尾，突出两版之间被改写的区间。 */
function AttemptReview({ failed, passed }: { failed?: string; passed?: string }) {
  const left = failed?.split('\n') ?? [];
  const right = passed?.split('\n') ?? [];
  let start = 0;
  let end = 0;
  const length = Math.min(left.length, right.length);
  while (start < length && left[start] === right[start]) start++;
  while (end < length - start && left[left.length - 1 - end] === right[right.length - 1 - end]) end++;
  const both = failed !== undefined && passed !== undefined;
  const panel = (title: string, code: string | undefined) => {
    if (code === undefined) return null;
    const lines = highlightLines(code);
    return (
      <div className="codeblock">
        <div className="codeblock-bar">{title}</div>
        <pre tabIndex={0} aria-label={title}>
          {lines.map((line, i) => (
            <span key={i} className={both && i >= start && i < lines.length - end ? 'attempt-edit' : ''}>
              {line}{i + 1 < lines.length && '\n'}
            </span>
          ))}
        </pre>
      </div>
    );
  };
  return (
    <details className="attempt-review">
      <summary>{both ? '对照错误版与通过版' : '查看上次代码'}</summary>
      <div className="attempt-panels">
        {panel('最近一次未通过', failed)}
        {panel('最近一次通过', passed)}
      </div>
      {failed !== undefined && !both && <p>通过这道题后，可在这里对照两版代码。</p>}
    </details>
  );
}

/** 笔记：停止输入 0.6 秒或失焦时保存，并显示保存状态 */
function NoteEditor({ cid, eid }: { cid: string; eid: string }) {
  const p = useProgress();
  const [value, setValue] = useState(() => p.getNote(cid, eid));
  const [saved, setSaved] = useState(true);
  const timer = useRef(0);
  const dirty = useRef(false);
  const latest = useRef(value);

  const commit = (v: string) => {
    dirty.current = false;
    setSaved(true);
    p.setNote(cid, eid, v);
  };

  const onChange = (v: string) => {
    latest.current = v;
    dirty.current = true;
    setValue(v);
    setSaved(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => commit(v), AUTOSAVE_MS);
  };

  const onBlur = () => {
    window.clearTimeout(timer.current);
    if (dirty.current) commit(latest.current);
  };

  // 离开页面时把还没落盘的输入写进去
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      if (dirty.current) p.setNote(cid, eid, latest.current);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return (
    <div className="nb-note-wrap">
      <textarea
        className="nb-note"
        aria-label="复习笔记"
        rows={2}
        placeholder="记录你的思路、易错点（自动保存）"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
      />
      <span className="nb-saved">{saved ? '已保存' : '保存中…'}</span>
    </div>
  );
}

export default function Notebook() {
  const p = useProgress();
  const [toReview, setToReview] = useState(false);
  useTitle('错题本 · Learn Verilog');
  useScrollRestore();

  const items: Item[] = [];
  for (const key of p.starred) {
    const [cid, eid] = key.split('/');
    const ex = chapterIndex.get(cid)?.exercises.find((e) => e.id === eid);
    if (ex) items.push({ cid, ex });
  }

  const shown = toReview
    ? items.filter(({ cid, ex }) => p.attempts[`${cid}/${ex.id}`]?.lastPassed === false)
    : items;
  return (
    <main className="container notebook">
      <h1>错题本 / 收藏</h1>
      <p className="nb-sub">未通过的练习自动收录。点标题回到练习，改对后可对照两版代码。</p>
      {items.length > 0 && (
        <label className="nb-filter">
          <input type="checkbox" checked={toReview} onChange={(e) => setToReview(e.target.checked)} />
          只看最近未通过的练习
        </label>
      )}

      {items.length === 0 && (
        <div className="empty-card">
          <p>还没有错题或收藏。也可以在练习页点「☆ 收藏」手动添加。</p>
        </div>
      )}
      {items.length > 0 && !shown.length && <div className="empty-card">没有待订正的练习。</div>}

      <div className="nb-list">
        {shown.map(({ cid, ex }) => {
          const done = p.isDone(cid, ex.id);
          const attempt = p.attempts[`${cid}/${ex.id}`];
          const pending = attempt?.lastPassed === false;
          return (
            <div key={`${cid}/${ex.id}`} className="nb-item">
              <div className="nb-item-head">
                <Link to={`/ex/${cid}/${ex.id}`} className="nb-item-title">
                  {chapterIndex.get(cid)?.title} · 练习 {ex.id}：{ex.title}
                </Link>
                <span className={`chip ${!pending && done ? 'chip-done' : 'chip-todo'}`}>
                  {pending ? '待订正' : done ? (attempt?.failed !== undefined ? '已订正' : '已完成') : '未完成'}
                </span>
                <button
                  className="nb-unstar"
                  onClick={() => p.toggleStar(cid, ex.id)}
                  title="从错题本移除"
                >
                  移除
                </button>
              </div>
              {attempt && <AttemptReview failed={attempt.failed} passed={attempt.passed} />}
              <NoteEditor cid={cid} eid={ex.id} />
            </div>
          );
        })}
      </div>
    </main>
  );
}
