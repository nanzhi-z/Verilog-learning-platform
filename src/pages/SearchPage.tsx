import { useMemo, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { chapters, type Block } from '../content';
import { useProgress } from '../progress';
import { useTitle } from '../useTitle';
import { useScrollRestore } from '../scrollMemory';
import { experimentSummary } from '../components/ChapterLab';

type Kind = 'chapter' | 'section' | 'exercise';

interface Entry {
  kind: Kind;
  cid: string;
  eid?: string;
  block?: number;
  /** 所属章节标题，作为结果里的上下文 */
  chapter: string;
  title: string;
  text: string;
}

const LIMIT = 60;
const KIND_LABEL: Record<Kind, string> = { chapter: '章节', section: '正文', exercise: '练习' };
const SUGGESTIONS = ['非阻塞赋值', 'posedge', 'FIFO', '状态机', '复位'];

const strip = (s: string) => s.replace(/`|\*\*/g, '');
const flat = (s: string) => s.replace(/\s+/g, ' ').trim();

/** 把一个正文块拆成「标题 + 可检索文本」 */
function blockText(b: Block): { title: string; text: string } {
  switch (b.k) {
    case 'lab':
      return experimentSummary(b.id);
    case 'h2':
    case 'h3':
      return { title: b.t, text: '' };
    case 'p':
      return { title: '', text: strip(b.t) };
    case 'code':
      return { title: b.label ?? '', text: b.code };
    case 'ul':
    case 'ol':
      return { title: '', text: b.items.map(strip).join(' ') };
    case 'note':
      return { title: b.title, text: strip(b.t) };
    case 'table':
      return { title: '', text: [...b.head, ...b.rows.flat()].map(strip).join(' ') };
  }
}

function buildIndex(): Entry[] {
  const out: Entry[] = [];
  for (const ch of chapters) {
    const chapter = `第 ${ch.id} 章 · ${ch.title}`;
    out.push({ kind: 'chapter', cid: ch.id, chapter, title: ch.title, text: ch.subtitle });
    let section = ch.title;
    for (const [block, b] of ch.blocks.entries()) {
      const { title, text } = blockText(b);
      if (b.k === 'h2' || b.k === 'h3') section = title;
      out.push({
        kind: 'section',
        block,
        cid: ch.id,
        chapter,
        title: title || section,
        text: flat(text),
      });
    }
    for (const ex of ch.exercises) {
      out.push({
        kind: 'exercise',
        cid: ch.id,
        eid: ex.id,
        chapter,
        title: `练习 ${ex.id} · ${ex.title}`,
        text: flat([ex.desc, ...ex.hints].map(strip).join(' ')),
      });
    }
  }
  return out;
}

/** 在 text 里标出所有关键词 */
function highlight(text: string, terms: string[]): ReactNode[] {
  const lower = text.toLowerCase();
  const out: ReactNode[] = [];
  let i = 0;
  let k = 0;
  while (i < text.length) {
    let best = -1;
    let bestLen = 0;
    for (const t of terms) {
      const j = lower.indexOf(t, i);
      if (j >= 0 && (best === -1 || j < best)) {
        best = j;
        bestLen = t.length;
      }
    }
    if (best === -1) {
      out.push(text.slice(i));
      break;
    }
    if (best > i) out.push(text.slice(i, best));
    out.push(<mark key={k++}>{text.slice(best, best + bestLen)}</mark>);
    i = best + bestLen;
  }
  return out;
}

/** 取关键词前后一小段作为摘要 */
function snippet(entry: Entry, terms: string[]): ReactNode[] {
  const text = entry.text || entry.title;
  const lower = text.toLowerCase();
  const first = terms.map((t) => lower.indexOf(t)).filter((i) => i >= 0).sort((a, b) => a - b)[0] ?? 0;
  const start = Math.max(0, first - 18);
  const end = Math.min(text.length, first + 70);
  return [
    ...(start > 0 ? ['…'] : []),
    ...highlight(text.slice(start, end), terms),
    ...(end < text.length ? ['…'] : []),
  ];
}

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const setQ = (value: string) => setParams(value ? { q: value } : {}, { replace: true });
  const p = useProgress();
  useTitle('全站搜索 · Learn Verilog');
  useScrollRestore();

  const index = useMemo(buildIndex, []);
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);

  const hits = useMemo(() => {
    if (!terms.length) return [];
    const scored: { e: Entry; score: number }[] = [];
    for (const e of index) {
      const title = e.title.toLowerCase();
      const hay = `${title} ${e.text.toLowerCase()}`;
      if (!terms.every((t) => hay.includes(t))) continue;
      const base = e.kind === 'chapter' ? 4 : e.kind === 'exercise' ? 3 : 2;
      scored.push({ e, score: base + (terms.some((t) => title.includes(t)) ? 2 : 0) });
    }
    // 稳定排序：同分时保持章节顺序
    return scored.sort((a, b) => b.score - a.score).map((x) => x.e);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, q]);

  return (
    <main className="container search-page">
      <h1>全站搜索</h1>
      <p className="nb-sub">
        搜索 {chapters.length} 章正文与练习的标题、描述；输入多个词时只显示同时包含它们的条目。
      </p>
      <input
        className="cheat-search"
        type="search"
        autoFocus
        placeholder="搜索，如 非阻塞赋值、posedge、UART、FIFO…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      {!terms.length && (
        <p className="search-hint">
          试试：
          {SUGGESTIONS.map((s) => (
            <button key={s} className="link-btn" onClick={() => setQ(s)}>
              {s}
            </button>
          ))}
        </p>
      )}
      {terms.length > 0 && hits.length === 0 && (
        <p className="cheat-empty">没有匹配「{q}」的内容。</p>
      )}
      {hits.length > 0 && (
        <>
          <p className="search-count">
            共 {hits.length} 条{hits.length > LIMIT ? `，显示前 ${LIMIT} 条` : ''}
          </p>
          <div className="search-list">
            {hits.slice(0, LIMIT).map((h, i) => {
              const locked = h.eid && !p.unlocked(h.cid, h.eid);
              const href = h.eid
                ? `/ex/${h.cid}/${h.eid}${locked ? '?lab=1' : ''}`
                : `/read/${h.cid}?${h.block === undefined ? 'section=0' : 'block=' + h.block}`;
              const inner = (
                <>
                  <span className={`chip search-kind search-kind-${h.kind}`}>
                    {KIND_LABEL[h.kind]}
                  </span>
                  <div>
                    <h3>{highlight(h.title, terms)}</h3>
                    <p>
                      {h.text ? (
                        <>
                          {h.chapter} · {snippet(h, terms)}
                        </>
                      ) : (
                        h.chapter
                      )}
                    </p>
                  </div>
                </>
              );
              const key = `${h.kind}-${h.cid}-${h.eid ?? ''}-${i}`;
              return (
                <Link key={key} to={href} className="search-item">
                  {inner}
                  {locked && <span className="search-lock">仅自由实验</span>}
                </Link>
              );
            })}
          </div>
        </>
      )}
    </main>
  );
}
