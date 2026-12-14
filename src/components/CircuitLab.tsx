import { useState } from 'react';
import type { Exercise } from '../content/types';
import { evaluateCircuit, togglePin, type Levels } from './circuitLogic';
import GateDiagram from './GateDiagram';
import TruthTableView from './TruthTableView';
import PinReference from './PinDiagram';
import './CircuitLab.css';

export default function CircuitLab({ ex }: { ex: Exercise }) {
  const [pins, setPins] = useState<Levels>({});
  const { circuit, truthTable } = ex;
  if (!circuit) return truthTable ? <TruthTableView table={truthTable} /> : null;
  const ins = circuit.nodes.filter(n => n.kind === 'in').map(n => n.id);
  const outs = circuit.nodes.filter(n => n.kind === 'out').map(n => n.id);
  const levels = evaluateCircuit(circuit, pins);
  const toggle = (id: string) => setPins(prev => togglePin(circuit, prev, id));
  const selected = truthTable?.rows.findIndex(row =>
    ins.every(id => Number(row[truthTable.head.indexOf(id)]) === levels[id]));
  const isDff = circuit.nodes.some(n => n.kind === 'dff');
  return (
    <section className="gate-card circuit-lab" aria-label="交互式参考电路">
      <div className="lab-caption">
        <strong>参考电路</strong>
        <span>{isDff ? '先改 d，再把 clk 从 0 切到 1。' : '拨动输入或点真值表，观察信号。'}绿色表示 1。</span>
        <button type="button" onClick={() => setPins({})}>重置</button>
      </div>
      <div className="lab-workspace">
        <div className="lab-diagram">
          <div className="lab-ports">
            {ins.map(id =>
              <button type="button" key={id} onClick={() => toggle(id)} aria-pressed={levels[id] === 1}>
                {id} = {levels[id]}
              </button>)}
            {isDff && <button type="button" onClick={() => setPins(prev => {
              const rise = togglePin(circuit, { ...prev, clk: 0 }, 'clk');
              return { ...rise, clk: 0 };
            })}>打一拍 ↗↘</button>}
            <output>{outs.map(id => id + ' = ' + levels[id]).join('　')}</output>
          </div>
          <GateDiagram circuit={circuit} levels={levels} toggle={toggle} />
          <p className="gate-note">{circuit.note}</p>
          {isDff && <p className="gate-note">第一次采样前 q 为未知值 x。打一拍会让 clk 经过 0 → 1 → 0。</p>}
          {outs.includes('cout') && <p className="gate-note" aria-live="polite">
            {levels.a1 ? 'a 和 b 都为 1，直接产生进位。' : levels.x1 ? 'p 为 1，低位进位 cin 会传到 cout。' : 'p 和 g 都为 0，cin 不会传到 cout。'}
          </p>}
        </div>
        {truthTable && <TruthTableView table={truthTable} selected={selected}
          onSelect={row => setPins(Object.fromEntries(ins.map(id => [
            id, row[truthTable.head.indexOf(id)] === '1' ? 1 : 0,
          ])))} />}
      </div>
      <PinReference circuit={circuit} read={name=>levels[name]} toggle={toggle} />
    </section>
  );
}
