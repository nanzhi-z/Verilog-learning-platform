import { Link } from 'react-router-dom';
import { stages, chapters, chapterIndex } from '../content';
import { useProgress, totalExercises, exportProgress, importProgress } from '../progress';
import { useTitle } from '../useTitle';
import { useScrollRestore } from '../scrollMemory';
import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';

const totalChapters = chapters.length;

function AndDemo() {
  const [a, setA] = useState(true);
  const [b, setB] = useState(false);
  const y = a && b;
  return (
    <section className="and-demo" aria-label="二输入与门实验">
      <div className="and-caption">
        <strong>二输入与门</strong>
        <code>assign y = a &amp; b;</code>
      </div>
      <div className="and-network">
        <div className="and-switches">
          <button aria-pressed={a} onClick={() => setA(!a)}>a <b>{Number(a)}</b></button>
          <button aria-pressed={b} onClick={() => setB(!b)}>b <b>{Number(b)}</b></button>
        </div>
        <svg viewBox="0 0 240 120" preserveAspectRatio="none" aria-hidden>
          <path d="M0 30H48V46H84" className={a ? 'lit' : ''} />
          <path d="M0 90H48V74H84" className={b ? 'lit' : ''} />
          <path d="M156 60H240" className={y ? 'lit' : ''} />
          <path className="and-gate" d="M84 26H122A34 34 0 0 1 122 94H84Z" />
        </svg>
        <output aria-live="polite" className={y ? 'lit' : ''}>y {Number(y)}</output>
      </div>
      <p>点击 a 或 b 切换输入。{y ? '两个输入都是 1，输出灯亮了。' : '试着让输出灯亮起来。'}</p>
      <Link className="demo-next" to="/ex/08/1?lab=1">试试时序实验 · 拖动输入，比较两次采样 →</Link>
    </section>
  );
}

export default function Home() {
  useTitle();
  const p = useProgress();
  useScrollRestore();

  // 查阅任意一章不会改变正式练习的推进顺序。
  const nextTarget = (() => {
    for (const ch of chapters) {
      for (const ex of ch.exercises) {
        if (!p.isDone(ch.id, ex.id)) {
          return { ch, ex };
        }
      }
    }
    return null;
  })();
  const doneCount = p.totalDone;
  const resume = p.reading && chapterIndex.get(p.reading.cid);
  const readChapter = resume ?? nextTarget?.ch ?? chapters[0];
  const section = p.reading?.section ?? 0;
  const heading = readChapter.blocks.filter((b) => b.k === 'h2')[section - 1];

  const fileRef = useRef<HTMLInputElement>(null);

  const onExport = () => {
    const url = URL.createObjectURL(new Blob([exportProgress()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'learn-verilog-progress.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!window.confirm('导入会覆盖当前浏览器里的学习进度、笔记与代码草稿，确定继续吗？')) return;
    const ok = importProgress(await file.text());
    window.alert(ok ? '导入成功，学习进度已恢复。' : '导入失败：这不是本站在「导出进度」时生成的文件。');
  };

  return (
    <main>
      <section className="hero home-hero">
        <div className="container hero-grid">
          <div>
            <span className="chip">交互式 Verilog 教程</span>
            <h1>Learn Verilog</h1>
            <p className="hero-sub">
              从一个与门到一套数字系统。在浏览器里写代码、改输入、看波形，理解每一拍电路发生了什么。
            </p>
            {resume && (
              <p className="home-resume">上次读到第 {resume.id} 章 · {heading?.t ?? resume.title}</p>
            )}
            <div className="hero-actions">
              <Link className="btn btn-primary" to={`/read/${readChapter.id}?section=${section}`}>
                {resume || doneCount ? '继续阅读' : '开始学习'} →
              </Link>
              {nextTarget && (
                <Link className="btn btn-ghost" to={`/ex/${nextTarget.ch.id}/${nextTarget.ex.id}`}>
                  去练习 {nextTarget.ch.id} / {nextTarget.ex.id}
                </Link>
              )}
            </div>
            <div className="hero-meta">
              <span>{totalChapters} 章</span>
              <span>{totalExercises} 道练习</span>
              <span>
                已完成 {doneCount} / {totalExercises}
              </span>
            </div>
          </div>
          <AndDemo />
        </div>
      </section>

      <section className="stages container">
        {stages.map((s) => {
          const stageDone = s.chapters.filter((c) =>
            c.exercises.every((e) => p.isDone(c.id, e.id))
          ).length;
          return (
            <div className="stage-block" key={s.id}>
              <div className="stage-head">
                <div>
                  <h2>{s.title}</h2>
                  <p className="stage-tagline">{s.tagline}</p>
                </div>
                <span className="stage-count">
                  {stageDone} / {s.chapters.length} 章
                </span>
              </div>
              <p className="stage-desc">{s.desc}</p>
              <div className="ch-grid">
                {s.chapters.map((ch) => {
                  const d = ch.exercises.filter((e) => p.isDone(ch.id, e.id)).length;
                  const unlocked = p.chapterUnlocked(ch.id);
                  const inner: ReactNode = (
                    <>
                      <div className="ch-card-top">
                        <span className="ch-num">{ch.id}</span>
                        {ch.exercises.every((e) => p.isDone(ch.id, e.id)) ? (
                          <span className="ch-done-badge">✓</span>
                        ) : d > 0 ? (
                          <span className="ch-progress">{d}/{ch.exercises.length}</span>
                        ) : null}
                      </div>
                      <h3>{ch.title}</h3>
                      <p className="ch-sub">{ch.subtitle}</p>
                      <span className="ch-count">
                        {ch.exercises.length} 道练习 · {unlocked ? '可练习' : '可阅读与实验'}
                      </span>
                    </>
                  );
                  return (
                    <Link
                      to={`/read/${ch.id}`}
                      className={`ch-card ${d === ch.exercises.length ? 'done' : ''}`}
                      key={ch.id}
                    >
                      {inner}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      <footer className="home-footer container">
        <p>
          纯静态站点 · 学习进度保存在浏览器本地 · 源码与文档见 <code>TECHNICAL.md</code>
        </p>
        <div className="home-data">
          <button className="link-btn" onClick={onExport}>
            导出进度
          </button>
          <button className="link-btn" onClick={() => fileRef.current?.click()}>
            导入进度
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={onImport}
          />
        </div>
      </footer>
    </main>
  );
}
