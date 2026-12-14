import { Fragment, type ReactNode } from 'react';

/**
 * 轻量 Verilog 语法着色：只用于正文代码块与参考答案的静态展示。
 * 编辑器里用的是 CodeMirror 的 StreamLanguage，两者配色共用同一套设计令牌。
 */

const TYPES = new Set([
  'wire', 'reg', 'input', 'output', 'inout', 'integer', 'parameter', 'localparam',
  'genvar', 'tri', 'real', 'time', 'signed',
]);

const KEYWORDS = new Set([
  'module', 'endmodule', 'assign', 'always', 'initial', 'begin', 'end', 'if', 'else',
  'case', 'casex', 'casez', 'endcase', 'default', 'for', 'while', 'repeat', 'forever',
  'function', 'endfunction', 'task', 'endtask', 'posedge', 'negedge', 'or', 'and',
  'nand', 'nor', 'xor', 'xnor', 'not', 'buf', 'generate', 'endgenerate', 'disable',
  'wait', 'fork', 'join', 'supply0', 'supply1',
]);

// 优先级：注释 > 字符串 > 数字字面量 > 系统任务 > 编译指令 > 标识符/关键字 > 运算符
const RE =
  /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|("(?:\\.|[^"\\\n])*")|(\d*'[sS]?[bBoOdDhH][0-9a-fA-FxXzZ_?]+|\d+)|(\$[A-Za-z_]\w*)|(`[A-Za-z_]\w*)|([A-Za-z_][\w$]*)|([+\-*/%<>=!&|^~?:@#]+)/g;

interface Tok {
  cls: string | null;
  text: string;
}

function tokenize(code: string): Tok[] {
  const out: Tok[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  RE.lastIndex = 0;
  while ((m = RE.exec(code)) !== null) {
    if (m.index > last) out.push({ cls: null, text: code.slice(last, m.index) });
    const [all, com, str, num, sys, dir, word, op] = m;
    let cls: string | null = null;
    if (com) cls = 'hl-com';
    else if (str) cls = 'hl-str';
    else if (num) cls = 'hl-num';
    else if (sys) cls = 'hl-sys';
    else if (dir) cls = 'hl-dir';
    else if (op) cls = 'hl-op';
    else if (TYPES.has(word)) cls = 'hl-type';
    else if (KEYWORDS.has(word)) cls = 'hl-kw';
    out.push({ cls, text: all });
    last = m.index + all.length;
  }
  if (last < code.length) out.push({ cls: null, text: code.slice(last) });
  return out;
}

/** 按行返回着色后的节点：参考答案要逐行配讲解，所以保留行结构 */
export function highlightLines(code: string): ReactNode[][] {
  const lines: ReactNode[][] = [[]];
  let k = 0;
  for (const t of tokenize(code)) {
    const parts = t.text.split('\n');
    parts.forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (!part) return;
      lines[lines.length - 1].push(
        t.cls ? (
          <span key={k++} className={t.cls}>
            {part}
          </span>
        ) : (
          part
        )
      );
    });
  }
  return lines;
}

/** 整块代码（正文代码块、分步引导、多种写法对比） */
export function VerilogCode({ code }: { code: string }) {
  const lines = highlightLines(code);
  return (
    <pre>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {line}
          {i < lines.length - 1 ? '\n' : null}
        </Fragment>
      ))}
    </pre>
  );
}
