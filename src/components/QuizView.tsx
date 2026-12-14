import type { QuizQ } from '../content/types';
import { useProgress } from '../progress';
import { InlineMD } from './md';

/** 以题目为种子，只打乱显示顺序。重载、返回和导入后仍按题库中的原始下标判分。 */
function optionOrder(cid: string, q: QuizQ) {
  let seed = 2166136261;
  for (const c of cid + q.q) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  const order = q.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const j = (seed >>> 0) % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** 章末自测：单选，即时反馈对错与讲解；作答记录随进度保存，可随时重做 */
export default function QuizView({ quiz, cid }: { quiz: QuizQ[]; cid: string }) {
  const p = useProgress();
  const saved = p.getQuiz(cid);
  const picked = quiz.map((q, i) => {
    const v = saved[i];
    return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < q.options.length ? v : null;
  });
  const answered = picked.filter((v) => v !== null).length;
  const correct = picked.filter((v, i) => v === quiz[i].answer).length;

  const choose = (i: number, j: number) => {
    const next = picked.slice();
    next[i] = j;
    p.setQuiz(cid, next);
  };

  const retry = () => {
    p.setQuiz(cid, []);
  };

  return (
    <div className="quiz-card">
      <div className="tt-title">章末自测 · {quiz.length} 题</div>
      {quiz.map((q, i) => {
        const sel = picked[i];
        return (
          <div key={i} className="quiz-q">
            <div className="quiz-qtext">
              {i + 1}. <InlineMD t={q.q} />
            </div>
            <div className="quiz-opts">
              {optionOrder(cid, q).map((j, n) => {
                let cls = 'quiz-opt';
                if (sel !== null) {
                  if (j === q.answer) cls += ' correct';
                  else if (j === sel) cls += ' wrong';
                }
                return (
                  <button
                    key={j}
                    className={cls}
                    disabled={sel !== null}
                    onClick={() => choose(i, j)}
                  >
                    <span className="quiz-letter">{String.fromCharCode(65 + n)}</span>
                    <InlineMD t={q.options[j]} />
                    {sel !== null && j === q.answer && <strong> ✓ {sel === j ? '回答正确' : '正确答案'}</strong>}
                    {j === sel && j !== q.answer && <strong> × 你的选择</strong>}
                  </button>
                );
              })}
            </div>
            {sel !== null && q.explain && (
              <div className="quiz-explain">
                <InlineMD t={q.explain} />
              </div>
            )}
          </div>
        );
      })}
      {answered === quiz.length && (
        <div className="quiz-score">
          得分：{correct} / {quiz.length}
          {correct === quiz.length ? ' · 全部答对，掌握得不错！' : ' · 可回到上文复习对应知识点。'}
          <button className="quiz-retry" onClick={retry}>
            重做
          </button>
        </div>
      )}
    </div>
  );
}
