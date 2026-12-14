import { memo, useState, type PointerEvent } from 'react';
import { clockEdges, editValue, parseBits, type Stimulus, type Track } from '../lab/stimulus';
import { limitTime, movePoint, writePoint, type InputAction } from '../lab/edits';

interface Props {
  value: Stimulus;
  original: Stimulus;
  canUndo: boolean;
  canRedo: boolean;
  onChange: (v: InputAction) => void;
  cursor?: number;
  suggestion?: string;
}

function Numeric({ label, value, min, max, step = 1, onSet }: {
  label: string; value: number; min: number; max: number; step?: number; onSet: (v:number)=>void;
}) {
  return <label>{label}
    <input key={value} type="number" min={min} max={max} step={step} defaultValue={value}
      title={min+' 到 '+max+(step>1?'，步长 '+step:'')}
      onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
      onBlur={e=>{
        const el = e.currentTarget;
        if (!el.value || !el.validity.valid) el.value = String(value);
        else if (+el.value !== value) onSet(+el.value);
      }}/>
  </label>;
}

export default memo(function StimulusEditor({value, original, canUndo, canRedo, onChange, cursor, suggestion}:Props) {
  const [selection,setSelection] = useState({i:0,t:0});
  const [drag,setDrag] = useState<{i:number; from:number; to:number; anchor:number} | null>(null);
  const [invalid,setInvalid] = useState(false);
  const {duration,half,tracks} = value;
  const track=tracks[selection.i];
  const at=Math.min(selection.t,duration-1);
  const point=track?.points.filter(p=>p.t<=at).pop();
  const select=(i:number,t:number)=>{setSelection({i,t});setInvalid(false)};
  const edit=(next:InputAction)=>{
    onChange(next);
    setDrag(null);
    setInvalid(false);
  };
  const write=(i:number,t:number,bits?:string)=>{
    edit(writePoint(value,i,t,bits));
    select(i,t);
  };
  const move=(i:number,from:number,to:number)=>{
    const t=limitTime(tracks[i],from,to,duration);
    if(from!==t)edit(movePoint(value,i,from,t));
    select(i,t);
  };
  const apply=(bits:string)=>{
    const v=parseBits(bits,track.width);
    if(v===null){setInvalid(true);return}
    if(v!==point?.value || at!==point.t)write(selection.i,at,v);
    else setInvalid(false);
  };
  const draw=(s:Track,i:number)=>{
    const points=s.points.filter(p=>p.t<duration).map(p=>drag?.i===i && drag.from===p.t?{...p,t:drag.to}:p);
    const pct=(t:number)=>t/duration*100+'%';
    const y=(bits:string)=>s.width>1 || /[xz]/.test(bits)?20:bits==='1'?8:32;
    const time=(e:PointerEvent<SVGSVGElement>)=>{
      const box=e.currentTarget.getBoundingClientRect();
      return Math.max(0,Math.min(duration-1,Math.round((e.clientX-box.left)*duration/box.width)));
    };
    return <div className="stim-row" key={s.name} data-active={i===selection.i}>
      <button title="选择输入" onClick={()=>select(i,at)}>{s.name}{s.width>1?' ['+s.width+']':''}</button>
      <svg role="img" aria-label={s.name+' 输入波形，可拖动圆点，或使用下方时间和值编辑'} height="40"
        onPointerDown={e=>{
          if(!e.isPrimary || e.button!==0)return;
          const t=time(e), w=e.currentTarget.getBoundingClientRect().width;
          const nearest=points.reduce((a,p)=>Math.abs(p.t-t)<Math.abs(a.t-t)?p:a);
          e.currentTarget.setPointerCapture(e.pointerId);
          if(nearest.t>0 && Math.abs(nearest.t-t)*w/duration<=8){
            select(i,nearest.t);
            setDrag({i,from:nearest.t,to:nearest.t,anchor:t});
          }else{
            select(i,t);
          }
        }}
        onPointerMove={e=>{
          if(!e.isPrimary||!drag||i!==drag.i)return;
          const t=limitTime(s,drag.from,drag.from+time(e)-drag.anchor,duration);
          setDrag({...drag,to:t});
          select(i,t);
        }}
        onPointerCancel={()=>setDrag(null)}
        onPointerUp={e=>{
          if(!e.isPrimary || e.button!==0 || !e.currentTarget.hasPointerCapture(e.pointerId))return;
          if(drag?.i===i)move(i,drag.from,drag.from+time(e)-drag.anchor);
          else if(!drag && s.width===1){
            // 触屏上下滑动会触发 pointercancel，松手后才确认翻转。
            const t=time(e);
            write(i,t,points.filter(p=>p.t<=t).pop()?.value==='1'?'0':'1');
          }
          setDrag(null);
        }}>
        {points.map((p,k)=>{
          const x=pct(p.t),end=points[k+1]?.t??duration, y0=y(p.value);
          return <g key={k} stroke="currentColor" strokeWidth="2">
            <title>{s.name+' · t='+p.t+' · '+p.value}</title>
            {s.width===1?<line x1={x} x2={pct(end)} y1={y0} y2={y0}/>:
              <rect x={x} y="8" width={pct(end-p.t)} height="24" rx="3" strokeWidth="1" fill="var(--green-bg)"/>}
            {s.width>1 && (end-p.t)/duration>0.13 && <text x={pct((end+p.t)/2)} y="24" textAnchor="middle" fill="var(--text)" stroke="none">{/[xz]/.test(p.value)?p.value:parseInt(p.value,2).toString(16).toUpperCase()}</text>}
            {s.width===1 && /[xz]/.test(p.value) && (end-p.t)/duration>0.08 &&
              <text x={pct((end+p.t)/2)} y="15" textAnchor="middle" fill="var(--text)" stroke="none">{p.value.toUpperCase()}</text>}
            {k>0 && <>
              <line x1={x} x2={x} y1={y(points[k-1].value)} y2={y0}/>
              <circle cx={x} cy={(y0+y(points[k-1].value))/2} r="5" fill="var(--surface)" style={{cursor:'ew-resize'}}/>
            </>}
          </g>
        })}
        <line x1={pct(at)} x2={pct(at)} y1="0" y2="40" stroke="var(--warn)" strokeDasharray="3 2"/>
      </svg>
    </div>;
  };
  const coincident=half>0 && tracks.some(s=>s.points.some(p=>p.t<duration && p.t%(2*half)===half));
  const max=half?Math.min(half*20000,500000):100000;
  const edges=clockEdges(value);
  return <section className="stim" aria-label="输入时序编辑器">
    <div className="stim-head">
      <strong>输入时序</strong>
      {half>0 && <Numeric label="时钟周期" value={half*2} step={2} min={2} max={200} onSet={p=>edit({...value,half:p/2,duration:Math.min(duration,p*10000)})}/>}
      <Numeric label="结束 t" value={duration} min={2} max={max} onSet={d=>edit({...value,duration:d})}/>
      <button disabled={!canUndo} onClick={()=>edit('undo')}>撤销</button>
      <button disabled={!canRedo} onClick={()=>edit('redo')}>重做</button>
      <button disabled={value===original} onClick={()=>{edit(original);select(0,0)}}>还原输入</button>
    </div>
    {track ? <>
      <div className="stim-help">
        {suggestion && value===original ? <strong>{suggestion}</strong> : '拖动圆点移动跳变。'}
        {tracks.some(s=>s.width===1) && ' 点击单比特波形可翻转电平。'}
        {tracks.some(s=>s.width>1) && ' 总线显示十六进制。写入可用 0x 表示十六进制、0b 表示四态二进制。'}
      </div>
      <div className="stim-grid">
        <div className="stim-scale"><span>t = 0</span><span>{Math.floor(duration/2)}</span><span>{duration}</span></div>
        {half>0 && <div className="stim-row"><span>clk</span>
          {edges<=180?<svg height="40" viewBox={'0 0 '+duration+' 40'} preserveAspectRatio="none" aria-label="时钟" role="img">
            <path d={'M0 32 '+Array.from({length:edges},(_,i)=>'H'+(i+1)*half+'V'+(i%2?32:8)).join(' ')+'H'+duration} fill="none" stroke="currentColor" strokeWidth="1.7" vectorEffect="non-scaling-stroke"/>
          </svg>:<small>共 {Math.ceil(edges/2)} 个上升沿，放大下方波形查看</small>}
        </div>}
        {tracks.map(draw)}
      </div>
      <div className="stim-actions">
        <strong className="mono">{track.name}</strong>
        <Numeric label="t" min={0} max={duration-1} value={at} onSet={t=>select(selection.i,t)}/>
        {cursor!==undefined && <button disabled={cursor>=duration} onClick={()=>select(selection.i,cursor)}
          title={cursor>=duration?'请选择结束时间之前的时刻':'将编辑时间设为 t='+cursor}>取游标 A</button>}
        <form key={track.name+at+point?.value} onSubmit={e=>{e.preventDefault();apply(String(new FormData(e.currentTarget).get('bits')));}}>
          <label>值<input name="bits" type="text" spellCheck={false} maxLength={34} defaultValue={editValue(point?.value??'')} aria-invalid={invalid}/></label>
          <button>写入</button>
        </form>
        {track.width===1 && <button onClick={()=>apply(point?.value==='1'?'0':'1')}>翻转</button>}
        <select aria-label="选择跳变时刻" value={at===point?.t?at:''} onChange={e=>select(selection.i,+e.target.value)}>
          <option value="" disabled>跳到变化点</option>
          {track.points.filter(p=>p.t<duration).map(p=><option key={p.t} value={p.t}>t={p.t} → {p.value}</option>)}
        </select>
        <div className="stim-move" role="group" aria-label="移动选中的跳变">
          <button disabled={limitTime(track,at,at-1,duration)===at} onClick={()=>move(selection.i,at,at-1)}>提前 1</button>
          <button disabled={limitTime(track,at,at+1,duration)===at} onClick={()=>move(selection.i,at,at+1)}>推后 1</button>
        </div>
        <button disabled={!at||point?.t!==at} onClick={()=>write(selection.i,at)}>删除跳变</button>
      </div>
      {invalid && <small className="stim-warning" role="alert">请输入不超过 {track.width} 位的 0、1、x、z 或等值的十六进制数。</small>}
      {coincident && <small className="stim-warning">输入与时钟上升沿同时变化时，先采样旧输入，再更新输入。</small>}
      {half>0 && duration%half===0 && <small className="stim-warning">
        t={duration} 是结束边界，不产生新跳变。{duration<max && '要包含该时钟沿，可将结束时间改为 '+(duration+1)+'。'}
      </small>}
    </>:<p>本题没有外部输入。修改结束时间可以观察更长或更短的输出。</p>}
  </section>;
});
