import { lazy, Suspense, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { chapterIndex, chapterNeighbors, exKey, type Chapter, type Exercise } from '../content';
import { useProgress } from '../progress';
import { useTitle } from '../useTitle';
import { useScrollRestore } from '../scrollMemory';
import { useExperiment, type Strategy } from '../lab/useExperiment';
import { explainError } from '../lab/stimulus';
import { InlineMD } from '../components/md';
import StepsGuide from '../components/StepsGuide';
import SolutionView from '../components/SolutionView';
import AlternativesView from '../components/AlternativesView';
import './workshop.css';

const EditorPane = lazy(() => import('../components/EditorPane'));
const StimulusEditor = lazy(() => import('../components/StimulusEditor'));
const Waveform = lazy(() => import('../components/Waveform'));
const Board = lazy(() => import('../components/Board'));
const CircuitLab = lazy(() => import('../components/CircuitLab'));

function load(key: string, starter: string) {
  try { return localStorage.getItem(key) ?? starter } catch { return starter }
}

export default function ExercisePage() {
  const {cid,eid}=useParams();
  const [query]=useSearchParams();
  const ch=chapterIndex.get(cid??'');
  const ex=ch?.exercises.find(e=>e.id===eid);
  const p=useProgress();
  const free=query.get('lab')==='1';
  useTitle(ch&&ex ? (free?'自由实验':'练习 '+ex.id)+' · '+ex.title : undefined);
  useScrollRestore();
  if (!ch || !ex) return <Navigate to="/" replace/>;
  const unlocked=p.unlocked(ch.id,ex.id);
  if (!free && !unlocked) return <main className="container locked-page">
    <span className="chip">未解锁</span><h1>{ex.title}</h1>
    <p>完成前面的练习即可正式提交。现在可以先试试参考电路。</p>
    <Link className="btn btn-primary" to="?lab=1">自由实验</Link>{' '}
    <Link className="btn btn-ghost" to={'/read/'+ch.id}>返回本章</Link>
  </main>;
  return <Workshop key={String(free)+String(unlocked)} ch={ch} ex={ex} free={free} unlocked={unlocked}/>;
}

type WorkshopProps={ch:Chapter;ex:Exercise;free:boolean;unlocked:boolean};
function Workshop({ch,ex,free,unlocked}:WorkshopProps) {
  const p=useProgress();
  const id=exKey(ch.id,ex.id);
  const draft='lv-code-'+id;
  const [code,setCode]=useState(()=>load(draft,ex.starter));
  const [jump,setJump]=useState<{line:number}>();
  const [section,setSection]=useState<'task'|'tips'|'answer'>('task');
  const [hint,setHint]=useState(1);
  const [collapse,setCollapse]=useState(false);
  const [fraction,setFraction]=useState(40);
  const [wide,setWide]=useState(false);
  const [logs,setLogs]=useState(false);
  const [board,setBoard]=useState(true);
  const wrap=useRef<HTMLDivElement>(null);
  const work=useRef<HTMLDivElement>(null);
  const feedback=useRef<HTMLDivElement>(null);
  const wave=useRef<HTMLDivElement>(null);
  const lab=useExperiment(ex,id,free,code,()=>p.complete(ch.id,ex.id));
  const {trial, running, dirty, diff, strategy}=lab;
  const result=trial?.actual;
  const error=result?.errors[0];
  const prev=ch.exercises[ch.exercises.indexOf(ex)-1];
  const next=ch.exercises[ch.exercises.indexOf(ex)+1];
  const nextChapter=chapterNeighbors(ch.id).next;
  const useCode=unlocked && strategy!=='demo';
  const link=(e:Exercise)=>'/ex/'+ch.id+'/'+e.id+(free?'?lab=1':'');
  const isStar=p.isStarred(ch.id,ex.id);
  const modName=ex.starter.match(/module\s+(\w+)/)?.[1]??'design';

  const write=useCallback((v:string)=>{
    setCode(v);
    try {localStorage.setItem(draft,v)} catch { /* 编辑仍可继续 */ }
  },[draft]);
  const reset=useCallback(()=>{
    if(code===ex.starter || window.confirm('要放弃本题的修改，恢复初始代码吗？'))write(ex.starter);
  },[code,write,ex]);
  useEffect(()=>{
    if (!trial) return;
    setLogs(!!trial.actual.errors.length || (!trial.actual.waveform.length && !!trial.actual.console.length));
    if (!free) feedback.current?.scrollIntoView({block:'nearest',behavior:'smooth'});
  },[trial,free]);
  useEffect(()=>{
    const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')setWide(false)};
    window.addEventListener('keydown',esc);
    return ()=>window.removeEventListener('keydown',esc);
  },[]);
  function showTips(){
    setCollapse(false);
    if (section==='tips')setHint(n=>Math.min(n+1,ex.hints.length));
    setSection('tips');
    setWide(false);
    requestAnimationFrame(()=>work.current?.scrollIntoView({block:'start',behavior:'smooth'}));
  }
  function changeSplit(f:number){setFraction(Math.max(30,Math.min(62,Math.round(f))))}
  const returnPath='/read/'+ch.id;
  const changeMode=(v:Strategy)=>{
    lab.setStrategy(v);
    lab.setVsLast(false);
    if(v==='demo')setSection('task');
  };
  return <main className={'workshop'+(wide?' wave-expanded':'')}>
    <div className="ws-top">
      <div className="read-breadcrumb">
        <Link to={returnPath}>第 {ch.id} 章 · {ch.title}</Link>
        <span aria-hidden>/</span>练习 {ex.id}
        {p.isDone(ch.id,ex.id) && <span className="chip">已完成</span>}
      </div>
      <div className="ws-title">
        <h1>{ex.title}</h1>
        {unlocked && <button className="ws-star" aria-pressed={isStar} onClick={()=>p.toggleStar(ch.id,ex.id)}>{isStar?'★ 已收藏':'☆ 收藏'}</button>}
      </div>
    </div>
    <div className="ws-actions">
      {unlocked ? <div className="ws-switch" aria-label="练习模式">
        <Link to={'/ex/'+id} aria-current={!free?'page':undefined}>正式练习</Link>
        <Link to={'/ex/'+id+'?lab=1'} aria-current={free?'page':undefined}>自由实验</Link>
      </div> : <strong className="ws-demo">自由实验 · 参考电路</strong>}
      <span className="ws-sub">{free?'不计分 · 可调输入':'内置测试台 · Ctrl + Enter 运行'}</span>
      <button className={'btn '+(running?'btn-ghost':'btn-primary')+' ws-run'} onClick={running?lab.cancel:lab.run}>
        {running?'取消仿真':free?'运行实验':'运行仿真'}
      </button>
    </div>
    {free && <div className="ws-settings">
      {unlocked ? <label>比较方案
        <select value={strategy} onChange={e=>changeMode(e.target.value as Strategy)}>
          <option value="demo">参考电路 · 修改前后</option>
          <option value="own">我的代码 · 对照参考答案</option>
          <option value="edit">我的代码 · 修改前后</option>
        </select>
      </label> : <span>对比修改前后的波形，完成前置练习后可编辑代码。</span>}
      <label><input type="checkbox" checked={lab.auto} onChange={e=>lab.setAuto(e.target.checked)}/>改输入后自动运行</label>
    </div>}

    <div ref={work} className="ws-anchor">
      {!useCode && <details className="ws-short"><summary>{ex.circuit?'题目 · 交互电路与接线':'题目与参考资料'}</summary><InlineMD t={ex.desc}/>
        {ex.expectedWave && <p><InlineMD t={ex.expectedWave}/></p>}
        {(ex.circuit||ex.truthTable) && <Suspense fallback="加载参考资料…"><CircuitLab ex={ex}/></Suspense>}
      </details>}
      {useCode && <div ref={wrap} className={'ws-split'+(collapse?' ws-folded':'')} style={{'--split':fraction+'%'} as CSSProperties}>
        <section className="ws-left">
          <nav className="ws-tabs" aria-label="题目资料">
            {!collapse && <>
              <button aria-pressed={section==='task'} onClick={()=>setSection('task')}>题目</button>
              <button aria-pressed={section==='tips'} onClick={()=>setSection('tips')}>提示</button>
              <button aria-pressed={section==='answer'} onClick={()=>setSection('answer')}>参考答案</button>
            </>}
            <button className="ws-fold" aria-expanded={!collapse} onClick={()=>setCollapse(!collapse)}>{collapse?'展开题目':'收起'}</button>
          </nav>
          {!collapse && <div className="ws-material" key={section}>
            {section==='task' && <>
              <div className="ws-desc"><InlineMD t={ex.desc}/></div>
              {ex.expectedWave && <div className="ws-expect"><strong>预期波形</strong><p><InlineMD t={ex.expectedWave}/></p></div>}
              {(ex.circuit||ex.truthTable) && <Suspense fallback="加载参考资料…"><CircuitLab ex={ex}/></Suspense>}
              <button className="ws-inline" onClick={showTips}>需要提示？</button>
            </>}
            {section==='tips' && <>
              <ol>{ex.hints.slice(0,hint).map((t,i)=><li key={i}><InlineMD t={t}/></li>)}</ol>
              {hint<ex.hints.length && <button className="ws-inline" onClick={()=>setHint(hint+1)}>再看一条提示</button>}
              {ex.steps && <StepsGuide steps={ex.steps}/>}
              <Link className="ws-study" to={returnPath}>回到本章复习 →</Link>
            </>}
            {section==='answer' && <>
              <SolutionView solution={ex.solution} explain={ex.explain}/>
              {ex.alternatives && <AlternativesView alternatives={ex.alternatives}/>}
            </>}
          </div>}
        </section>
        {!collapse && <div className="ws-divider" role="separator" tabIndex={0} aria-label="拖动或按左右键调整左右栏宽度"
          aria-orientation="vertical" aria-valuenow={fraction} aria-valuemin={30} aria-valuemax={62}
          onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={e=>{
            if(!e.currentTarget.hasPointerCapture(e.pointerId)||!wrap.current)return;
            const b=wrap.current.getBoundingClientRect();changeSplit((e.clientX-b.left)*100/b.width);
          }} onKeyDown={e=>{
            if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();changeSplit(fraction+(e.key==='ArrowRight'?3:-3))}
          }} />}
        <Suspense fallback={<div className="ws-empty">载入编辑器…</div>}>
          <EditorPane modName={modName} code={code} onCode={write} reset={reset} jump={jump}/>
        </Suspense>
      </div>}
    </div>
    {free && (lab.input && lab.original ?
      <Suspense fallback="加载输入时序…"><StimulusEditor value={lab.input} original={lab.original} onChange={lab.setInput}
        canUndo={lab.canUndo} canRedo={lab.canRedo} cursor={!logs && result?.waveform.length ? lab.cursor : undefined}
        suggestion={id==='08/1'?'把 d 的第一个圆点从 t=6 拖到 t=4，猜猜 t=5 的 q 会变成什么？':undefined}/></Suspense> :
      <p role="status" className="ws-empty">{lab.initError || (running?'正在提取本题激励…':'请点「运行实验」加载输入。')}</p>)}

    <div className="ws-feedback" ref={feedback}>
      {trial && result && <>
        {(!free || dirty || error || diff || !!trial.other?.errors.length) &&
        <div className={'ws-verdict '+(dirty?'stale':error?'err':trial.passed===false?'fail':free?'experiment':'ok')} role="status">
          <div>
            <strong>{dirty?'上次运行结果 · 代码或输入已修改，请重新运行':error?'仿真未完成':free?'自由实验 · 不计分':trial.passed?'全部测试通过！':'未通过 · 检查输出和测试用例'}</strong>
            {!dirty && error && <p>{error.message}　{explainError(error.message)}</p>}
            {!dirty && !error && diff && <p className="ws-mismatch">
              首个{trial.isAnswer?'输出差异':'输出变化'} <b>t={diff.t}</b>　{diff.inputs}　{diff.signal} = {diff.actual}（{trial.label} {diff.expected}）
              {trial.isAnswer && trial.passed!==true && (diff.actual.includes('z')?' · 输出含高阻位，请检查连线和驱动。':
                diff.actual.includes('x')?' · 输出含未知位，请检查初值、复位和分支赋值。':
                lab.io.inputs.includes('clk')?' · 注意当前时钟沿和上一拍的值。':' · 检查输入组合与输出位宽。')}
            </p>}
            {!dirty && trial.other?.errors.length ? <p>对照仿真未完成，无法完整比较。</p> : null}
          </div>
          <div className="ws-links">
            {!dirty && trial.passed && <Link to={next?link(next):nextChapter?'/read/'+nextChapter.id:'/'}>{next?'下一题 →':nextChapter?'进入下一章 →':'返回首页'}</Link>}
            {!dirty && error?.line && useCode && error.source!==1 && error.line<=code.split('\n').length &&
              <button onClick={()=>{setWide(false);setJump({line:error.line!})}}>查看第 {error.line} 行</button>}
            {diff && <button onClick={()=>{lab.setCursor(diff.t);setLogs(false);requestAnimationFrame(()=>wave.current?.scrollIntoView({block:'nearest'}))}}>定位波形</button>}
            {useCode && !trial.passed && <button onClick={showTips}>分步提示</button>}
          </div>
        </div>}
        <section className="ws-results" ref={wave}>
          <div className="ws-tabs">
            <button aria-pressed={!logs} disabled={!result.waveform.length} onClick={()=>setLogs(false)}>波形对比</button>
            <button aria-pressed={logs} onClick={()=>setLogs(true)}>控制台{result.errors.length?' · 错误':''}</button>
            {!!result.waveform.length && <>
              <button aria-pressed={board} onClick={()=>{setBoard(!board);setLogs(false)}}>虚拟外设</button>
              <button className="ws-fold" onClick={()=>setWide(!wide)}>{wide?'恢复布局':'放大面板'}</button>
            </>}
          </div>
          {logs ? <div className="console-card">
            <div className="panel-title">console · t = {result.time}</div>
            {result.errors.map((e,i)=><div key={i} className="sim-error">{e.message}{e.line?'（'+(e.source===1?'测试台':e.source===0?'设计':'源码')+'第 '+e.line+' 行）':''}</div>)}
            <div className="console">
              {result.console.map((l,i)=><div key={i} className={l.includes('FAIL')?'con-fail':undefined}>{l}</div>)}
              {!result.console.length && !error && '（无输出）'}
            </div>
          </div> : <Suspense fallback={<div className="ws-empty">正在绘制波形…</div>}>
            <Waveform signals={result.waveform} time={result.time}
              compare={trial.other?.errors.length?undefined:trial.other?.waveform} compareTime={trial.other?.time}
              compareLabel={trial.label} cursor={lab.cursor} onCursor={lab.setCursor}
              outputs={lab.io.outputs} focusSignals={lab.focus}/>
            {board && (lab.cursor>result.time ? <p className="ws-empty">游标已超出本次仿真范围，外设暂无读数。</p> :
              <Board cid={ch.id} eid={ex.id} signals={result.waveform} cursor={lab.cursor} circuit={ex.circuit}/>)}
          </Suspense>}
        </section>
        {!error && <label className="ws-last">
          <input type="checkbox" checked={lab.vsLast} onChange={e=>lab.setVsLast(e.target.checked)}/>
          下次运行与本次输出对比{!free?'（正式判分仍使用内置测试台）':''}
        </label>}
      </>}
      {!trial && !free && <div className="ws-empty">运行仿真后，这里会显示测试结果、波形与虚拟外设。</div>}
    </div>
    {useCode && <p className="ex-shortcuts">Ctrl / ⌘ + Enter 运行　·　Ctrl / ⌘ + / 注释　·　悬停关键字查看说明</p>}
    <nav className="chapter-nav">
      <Link to={prev?link(prev):returnPath} className="btn btn-ghost">{prev?'← 上一题':'← 返回本章'}</Link>
      {next && (free||p.unlocked(ch.id,next.id)) && <Link to={link(next)} className="btn btn-ghost">下一题 →</Link>}
    </nav>
  </main>;
}
