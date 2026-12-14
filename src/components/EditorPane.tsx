import { memo, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import CodeMirror, { type ReactCodeMirrorRef } from '@uiw/react-codemirror';
import { StreamLanguage } from '@codemirror/language';
import { verilog } from '@codemirror/legacy-modes/mode/verilog';
import { toggleComment } from '@codemirror/commands';
import { keymap } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { verilogCompletion } from '../components/verilogComplete';
import { commentCompartment, commentHidingExtension } from '../components/commentToggle';
import { verilogHoverDocs } from '../components/hoverDocs';

const EDITOR_H_KEY = 'lv-editor-h';
const EDITOR_DEFAULT_H = 355;
const EDITOR_MIN_H = 240;
const clampEditorHeight = (h: number) =>
  Math.min(Math.max(Math.round(h), EDITOR_MIN_H), Math.round(window.innerHeight * 0.8));

function loadEditorHeight(): number {
  try {
    const v = Number(localStorage.getItem(EDITOR_H_KEY));
    return Number.isFinite(v) && v >= EDITOR_MIN_H ? v : EDITOR_DEFAULT_H;
  } catch {
    return EDITOR_DEFAULT_H;
  }
}

// Verilog 高亮
const verilogLang = StreamLanguage.define(verilog);
// 注释符号，供 toggleComment 命令读取
const commentData = EditorState.languageData.of(() => [
  { commentTokens: { line: '//', block: { open: '/*', close: '*/' } } },
]);


type Props = {
  modName:string; code:string; onCode:(s:string)=>void; reset:()=>void;
  jump?:{ line:number };
};

export default memo(function EditorPane({modName,code,onCode,reset,jump}:Props) {
  const [commentsHidden,setCommentsHidden]=useState(false);
  const cmRef = useRef<ReactCodeMirrorRef>(null);
  const [editorH, setEditorH] = useState(loadEditorHeight);
  const editorHRef = useRef(editorH);
  editorHRef.current = editorH;


  useEffect(()=>{
    const view=cmRef.current?.view;
    if(!view || !jump || jump.line<1 || jump.line>view.state.doc.lines)return;
    const {from,to}=view.state.doc.line(jump.line);
    view.dispatch({ selection:{anchor:from,head:to}, scrollIntoView:true });
    view.focus();
  },[jump]);

  const extensions = useMemo(
    () => [
      verilogLang,
      commentData,
      verilogCompletion,
      verilogHoverDocs,
      keymap.of([{ key: 'Mod-/', run: toggleComment }]),
      commentCompartment.of(commentHidingExtension(false)),
    ],
    []
  );

  // 注释显示/隐藏开关
  const toggleCommentVisibility = () => {
    const next = !commentsHidden;
    setCommentsHidden(next);
    const view = cmRef.current?.view;
    if (view) {
      view.dispatch({
        effects: commentCompartment.reconfigure(commentHidingExtension(next)),
      });
    }
  };

  // 拖动底部把手调整编辑器高度（记忆到 localStorage）
  const startResize = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startY = e.clientY;
    const startH = editorHRef.current;
    const onMove = (ev: PointerEvent) => {
      const next = clampEditorHeight(startH + ev.clientY - startY);
      editorHRef.current = next;
      setEditorH(next);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      try {
        localStorage.setItem(EDITOR_H_KEY, String(editorHRef.current));
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const onResizeKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const next = clampEditorHeight(editorHRef.current + (e.key === 'ArrowDown' ? 40 : -40));
    editorHRef.current = next;
    setEditorH(next);
    try {
      localStorage.setItem(EDITOR_H_KEY, String(next));
    } catch {
      /* ignore */
    }
  };

  return (
    <section className="editor-card" aria-label="Verilog 编辑器">
      <div className="editor-toolbar">
        <span className="editor-file mono">{modName}.v</span>
        <div className="editor-actions">
          <button onClick={toggleCommentVisibility}>{commentsHidden?'显示注释':'隐藏注释'}</button>
          <button onClick={reset}>恢复初始</button>
        </div>
      </div>
        <div className="ex-editor">
          <CodeMirror
            ref={cmRef}
            value={code}
            height={`${editorH}px`}
            theme="dark"
            extensions={extensions}
            onChange={onCode}
          />
        </div>
        <div
          className="editor-resize"
          role="separator"
          aria-orientation="horizontal"
          aria-label="拖动调整编辑器高度"
          tabIndex={0}
          onPointerDown={startResize}
          onKeyDown={onResizeKey}
        />

    </section>
  );
});
