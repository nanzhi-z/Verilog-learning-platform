import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { useEffect, useState, type ReactNode } from 'react';
import { chapterIndex, chapterNeighbors, type Block } from '../content';
import { rememberReading, useProgress } from '../progress';
import { useTitle } from '../useTitle';
import { useScrollRestore } from '../scrollMemory';
import { BlockView, InlineMD } from '../components/md';
import QuizView from '../components/QuizView';
import ChapterLab from '../components/ChapterLab';

function useReadingPosition(cid?: string) {
  const [params] = useSearchParams();
  const [active, setActive] = useState('');
  const match = params.get('block');
  const section = params.get('section');
  useEffect(() => {
    if (!cid) return;
    const blocks = Array.from(document.querySelectorAll<HTMLElement>('.read-body > [id] > .read-h2'));
    const bottom = document.getElementById('exercises');
    const quiz = document.getElementById('quiz');
    const header = document.querySelector('.site-header');
    const toc = document.querySelector<HTMLElement>('.read-toc');
    const target = match !== null ? `block-${match}` : `sec-${section}`;
    if (section === '0' && match === null) window.scrollTo(0, 0);
    else if (match !== null || section !== null) document.getElementById(target)?.scrollIntoView();

    let frame = 0;
    const measure = () => {
      frame = 0;
      const tocH = toc && window.innerWidth <= 1120 ? toc.clientHeight : 0;
      const threshold = (header?.clientHeight ?? 60) + tocH + 36;
      const n = blocks.filter((h) => h.getBoundingClientRect().top <= threshold).length;
      const exercisesTop = bottom?.getBoundingClientRect().top ?? Infinity;
      if (quiz && quiz.getBoundingClientRect().top <= threshold) setActive('quiz');
      else if (exercisesTop <= threshold) setActive('exercises');
      else setActive(`sec-${n}`);
      rememberReading(cid, n, exercisesTop < window.innerHeight);
    };
    const queue = () => { if (!frame) frame = window.requestAnimationFrame(measure); };
    measure();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      window.cancelAnimationFrame(frame);
    };
  }, [cid, match, section]);
  useEffect(() => {
    const toc = document.querySelector<HTMLElement>('.read-toc');
    const item = toc?.querySelector<HTMLElement>('[aria-current]');
    if (!toc || !item) return;
    const x = item.offsetLeft;
    if (x < toc.scrollLeft || x + item.offsetWidth > toc.scrollLeft + toc.clientWidth) {
      toc.scrollLeft = x - 8;
    }
    const y = item.offsetTop;
    if (y < toc.scrollTop || y + item.offsetHeight > toc.scrollTop + toc.clientHeight) {
      toc.scrollTop = y - 8;
    }
  }, [active]);
  return { active, match };
}

export default function ReadPage() {
  const { cid } = useParams();
  const ch = chapterIndex.get(cid ?? '');
  const p = useProgress();
  const { prev, next } = chapterNeighbors(cid ?? '');

  useTitle(ch ? `第 ${ch.id} 章 · ${ch.title}` : undefined);
  useScrollRestore();

  const { active, match } = useReadingPosition(ch?.id);

  if (!ch) return <Navigate to="/" replace />;

  const doneCount = ch.exercises.filter((e) => p.isDone(ch.id, e.id)).length;

  // 正文小节：目录与锚点共用同一套 id
  const sections = ch.blocks.filter((b): b is Extract<Block, { k: 'h2' }> => b.k === 'h2');
  const tocItems = [
    ...sections.map((s, i) => ({ id: `sec-${i + 1}`, title: s.t })),
    { id: 'exercises', title: '本章练习' },
    ...(ch.quiz ? [{ id: 'quiz', title: '章末自测' }] : []),
  ];
  let secNo = 0;
  const blockIds = ch.blocks.map((b) => (b.k === 'h2' ? `sec-${++secNo}` : undefined));

  return (
    <main className="container read-page lesson">
      <nav className="read-breadcrumb">
        <Link to="/">首页</Link>
        <span className="crumb-sep">/</span>
        <span>第 {ch.id} 章</span>
      </nav>

      <header className="read-head">
        <span className="ch-num large">{ch.id}</span>
        <h1>{ch.title}</h1>
        <p className="read-subtitle">{ch.subtitle}</p>
        <div className="read-progress">
          <div className="read-progress-bar" style={{ width: `${(doneCount / ch.exercises.length) * 100}%` }} />
        </div>
        <span className="read-progress-label">
          {doneCount} / {ch.exercises.length} 练习完成
        </span>
      </header>

      <div className="lesson-layout">
        <nav className="read-toc" aria-label="本章目录">
          <span className="read-toc-title">本章目录</span>
          <ol>
            {tocItems.map(({ id, title }) => (
              <li key={id}>
                <button
                  className="read-toc-link"
                  aria-current={active === id ? 'location' : undefined}
                  onClick={() =>
                    document
                      .getElementById(id)
                      ?.scrollIntoView({ block: 'start' })
                  }
                >
                  {title}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="lesson-content">
          <article className="read-body">
            {ch.blocks.map((b, i) => (
              <div key={i} id={`block-${i}`} className={match === String(i) ? 'lesson-hit' : undefined}>
                {b.k === 'lab' ? <ChapterLab cid={b.id} /> : <BlockView block={b} id={blockIds[i]} />}
              </div>
            ))}
          </article>

          <section className="read-exercises" id="exercises">
            <h2>本章练习</h2>
            {!p.chapterUnlocked(ch.id) && prev && (
              <div className="note note-info">
                正文与自测可自由查阅。完成 <Link to={`/read/${prev.id}`}>第 {prev.id} 章</Link> 的练习后即可开始本章练习。
              </div>
            )}
            {ch.exercises.map((e) => {
              const done = p.isDone(ch.id, e.id);
              const unlocked = p.unlocked(ch.id, e.id);
              const inner: ReactNode = (
                <>
                  <div className="ex-item-left">
                    <span className="ex-num">{e.id}</span>
                    <div>
                      <h3>{e.title}</h3>
                      <p>
                        <InlineMD t={e.desc} />
                      </p>
                    </div>
                  </div>
                  <span className={`ex-status ${done ? 'done' : ''}`}>
                    {done ? '✓ 已完成' : unlocked ? '开始 →' : '🔒'}
                  </span>
                </>
              );
              const url = `/ex/${ch.id}/${e.id}`;
              return (
                <div key={e.id} className="lesson-task">
                  {unlocked ? (
                    <Link to={url} className={`ex-item ${done ? 'done' : ''}`}>
                      {inner}
                    </Link>
                  ) : (
                    <div className="ex-item locked" aria-disabled="true">
                      {inner}
                    </div>
                  )}
                  <Link to={`${url}?lab=1`} className="task-lab" aria-label={`${e.title} · 自由实验`}>
                    自由实验
                  </Link>
                </div>
              );
            })}
          </section>

          {ch.quiz && <section id="quiz"><QuizView quiz={ch.quiz} cid={ch.id} /></section>}

          <nav className="chapter-nav">
            {prev ? (
              <Link to={`/read/${prev.id}`} className="btn btn-ghost">
                ← 第 {prev.id} 章
              </Link>
            ) : (
              <Link to="/" className="btn btn-ghost">
                ← 首页
              </Link>
            )}
            {next && (
              <Link to={`/read/${next.id}`} className="btn btn-ghost">
                第 {next.id} 章 →
              </Link>
            )}
          </nav>
        </div>
      </div>
    </main>
  );
}
