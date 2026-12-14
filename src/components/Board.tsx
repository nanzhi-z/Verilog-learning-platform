import { useState } from 'react';
import type { Bit, Vec, WaveSignal } from '../sim';
import type { Circuit } from '../content/types';
import PinReference from './PinDiagram';
import { upper, valueAt } from './waveTools';
import './Board.css';

// 每项依次对应本章一道题，端口用测试台里的外部名称。内部寄存器只作可选补充。
const ports: Record<string, string[]> = {
  '00': ['a b y'],
  '01': ['a y', 'a b c y', 'a b y'],
  '02': ['a b cin cout s', 'y', 'en a y'],
  '03': ['y', 'y', 'y4 y8'],
  '04': ['cout s', 'y', 'p'],
  '05': ['a b s y', 's y', 'req valid idx'],
  '06': ['y', 'y', 'y'],
  '07': ['grant', 'y', 'g'],
  '08': ['d clk q', 'rst d clk q', 'd q'],
  '09': ['en d q', 'din q dout', 'q'],
  '10': ['q', 'q', 'load up q'],
  '11': ['btn prev pe', 'clk clk2', 'q'],
  '12': ['t q', 'x state z', 'x state z', 'btn pulse'],
  '13': ['q', 'cout s', 'n'],
  '14': ['frame', 'y', 'bin g'],
  '15': ['tick', 'duty pwm', 'level'],
  '16': ['op y', 'cout zero v y', 'p'],
  '17': ['en d q', 'we wa ra rd', 'valid pos'],
  '18': ['we re full empty rdata', 'done dout', 'swap q'],
  '19': ['start data txd busy', 'txd rxdata done', 'cs sclk sdo busy'],
  '20': ['d seg', 'an seg', 'cout s'],
  '21': ['mr my mg sr sy sg', 'key_valid key fail_cnt unlock', 's_lo cs_hi cs_lo'],
  '22': ['dispense change credit', 'rx txd busy', 'a b dir cnt'],
  '23': ['fcw phase', 'sel phase wave'],
  '24': ['mdata busy done'],
  '25': ['crc done'],
  '26': ['hsync vsync active hcnt vcnt rgb'],
  '27': ['din dout sum'],
};

type Scope = (name: string, at?: number) => Vec | undefined;
const plans: Record<string, [string, string]> = {
  '08/1': ['采样指示灯', 'd 接数据开关，clk 接时钟。观察两次上升沿之间的 q。'],
  '08/2': ['异步复位', 'rst 接高有效复位，观察它在两拍之间拉高时的 q。'],
  '09/2': ['移位链', 'din 从最低位进入，末级 q[3] 接 dout。'],
  '09/3': ['流水灯', 'q[3:0] 依次接四盏灯，观察亮点从右向左移动。'],
  '10/2': ['十进制计数器', '四盏灯显示 BCD 编码，留意 1001 之后的一拍。'],
  '11/1': ['按键指示灯', 'btn 接按键。当前 btn 为 1 且采样值 prev 为 0 时，pe 亮起。'],
  '12/2': ['101 检测器', '上升沿后读取 state。进入 S3 时 z 灯应点亮。'],
  '12/3': ['1011 检测器', '状态和输入共同决定输出。试着在上升沿之前查看 x 和 z。'],
  '14/3': ['格雷码', '上下两排接二进制和格雷码输出。逐拍检查哪些灯发生了变化。'],
  '15/2': ['PWM 调光', 'pwm 接 LED。亮度示意由最近 8 个上升沿后的实际高电平比例计算。'],
  '15/3': ['呼吸灯', '用 level / 7 模拟亮度。实际电路可再接 PWM 调光器。'],
  '18/1': ['四格 FIFO', '读写指针分别指向下一次读、写的位置。灰色格中的旧数据不再有效。'],
  '19/1': ['UART 发送', 'txd 接对端 RX，双方共地。线路空闲为高，起始位为低，数据低位先发。'],
  '19/2': ['UART 接收', '测试台将发送端 txd 接到接收端 rx。done 为高时读取 rxdata。'],
  '19/3': ['SPI 发送', 'cs 接片选，sclk 接时钟，sdo 接从机 MOSI。片选为低时在上升沿采样。'],
  '20/1': ['七段数码管', 'seg[6:0] 依次接 a 到 g，1 表示点亮。观察数字 1 只亮 b、c 段。'],
  '20/2': ['四位扫描显示', 'an[3:0] 低有效，seg[6:0] 高有效。保持模式保留各位最近一次选通时的段码。'],
  '21/1': ['路口信号灯', '主路接 mr、my、mg，支路接 sr、sy、sg。各路按红、黄、绿排列。'],
  '21/2': ['密码锁面板', 'key_valid 标志按键有效，fail_cnt 记录失败次数。unlock 接解锁灯。'],
  '21/3': ['秒表', '从左到右为秒、十分之一秒、百分之一秒。每个有效 tick 增加 0.01 秒。'],
  '22/1': ['售货机面板', 'credit 显示余额，dispense 和 change 分别指示出货与找零。'],
  '22/2': ['串口回声', '对端 TX 接 rx，对端 RX 接 txd。比较接收和回传的位序。'],
  '23/1': ['相位输出', '相位总线接逻辑分析仪。观察相位累加和溢出回绕。'],
  '23/2': ['波形输出', 'wave 接 8 位数据总线。图中显示已仿真的离散样本，未做插值。'],
  '26/1': ['VGA 行扫描', 'rgb[2:0] 对应红、绿、蓝。按 hcnt 和 vcnt 绘出已采样的有效像素，斜纹表示未采到。'],
  '27/1': ['移动平均', '两路探头分别接 din 和 dout，观察输入突变后输出如何过渡。'],
};

export function hasBoard(cid: string, eid: string) {
  return !!ports[cid]?.[Number(eid) - 1];
}

function Lamp({ bit, color }: { bit?: Bit; color?: string }) {
  return <i className={'io-lamp ' + (color ?? '')} data-bit={bit} aria-hidden="true">
    {bit === 'x' || bit === 'z' ? bit : null}
  </i>;
}

function Bus({ name, value }: { name: string; value?: Vec }) {
  const binary = value?.toBinString() ?? '—';
  return (
    <div className="io-bus">
      <b>{name}</b>
      <span className="io-bits" aria-hidden="true">
        {value?.bits.slice().reverse().map((bit, i) => <Lamp bit={bit} key={i} />)}
      </span>
      <span className="io-word">{binary}{value && value.width > 1 && value.isKnown() ? ' · ' + value.toNumber() : ''}</span>
    </div>
  );
}

const bars = [
  [10, 5, 35, 5], [40, 10, 40, 35], [40, 45, 40, 70], [10, 75, 35, 75],
  [5, 45, 5, 70], [5, 10, 5, 35], [10, 40, 35, 40],
];

function Digit({ word }: { word: string }) {
  return (
    <svg viewBox="0 0 45 80" role="img" aria-label={'段码 ' + word} width="42">
      {bars.map(([x1, y1, x2, y2], i) =>
        <line key={i} x1={x1} x2={x2} y1={y1} y2={y2} strokeWidth="6.5"
          strokeLinecap="round" stroke={word[i] === '1' ? '#4ff7a9' : word[i] === '0' ? '#203e48' : '#f6bb6e'} />
      )}
    </svg>
  );
}

function SerialPins({ id, read }: { id: string; read: Scope }) {
  const spi = id === '19/3';
  const receiver = id === '19/2';
  const pairs = spi ? [['cs', 'CS'], ['sclk', 'SCLK'], ['sdo', 'MOSI']] :
    receiver ? [['txd', 'TX']] : id === '22/2' ? [['rx', 'TX'], ['txd', 'RX']] : [['txd', 'RX']];
  return (
    <div className="io-link">
      <div><b>FPGA</b><b>{spi ? 'SPI 从机' : receiver ? '测试台发送器' : 'UART 对端'}</b></div>
      {pairs.map(([pin,peer]) => {
        const value = read(pin)?.bit(0);
        const reverse = peer === 'TX';
        return (
          <div key={pin}>
            <span>{receiver ? 'rx' : pin}</span>
            <span className="io-link-wire" data-bit={value}>
              <i>{reverse ? '◀' : ''}</i>{value ?? '—'}<i>{reverse ? '' : '▶'}</i>
            </span>
            <span>{peer}</span>
          </div>
        );
      })}
      <div><span>GND</span><span className="io-link-wire">共地</span><span>GND</span></div>
    </div>
  );
}

function Display({ an, read, cursor }: { an?: WaveSignal; read: Scope; cursor: number }) {
  const [hold, setHold] = useState(false);
  return (
    <div className="io-display">
      <div className="io-digits">
        {(an ? [3, 2, 1, 0] : [0]).map(idx => {
          const selected = an ? read('an')?.bit(idx) : 0;
          let word = selected === 0 ? read('seg')?.toBinString() : selected === 1 ? '0000000' : undefined;
          // 查找过去最后一个选通区间，在退出选通之前读取段码。
          if (an && hold && selected === 1) {
            let j = upper(an, cursor) - 2;
            while (j >= 0 && an.changes[j].v.bit(idx) !== 0) j--;
            if (j >= 0) word = read('seg', an.changes[j + 1].t - 1)?.toBinString();
          }
          return <div key={idx}><Digit word={word ?? 'xxxxxxx'} />{an && <small>d{idx}</small>}</div>;
        })}
      </div>
      {an && <button type="button" aria-pressed={hold} onClick={() => setHold(!hold)}>
        {hold ? '保持显示 · 切回瞬时' : '瞬时显示 · 开启保持'}
      </button>}
    </div>
  );
}

function Fifo({ read }: { read: Scope }) {
  const count = read('dut.count')?.toNumber();
  const r = read('dut.rptr')?.toNumber(), w = read('dut.wptr')?.toNumber();
  if (r == null || w == null || count == null) return <span>内部指针或计数暂不可读</span>;
  return (
    <div className="io-slots">
      {[0, 1, 2, 3].map(i =>
        <div key={i} data-active={(i - r + 4) % 4 < count}>
          <small>mem{i}</small>
          <strong>{read('dut.mem' + i)?.toHexString() ?? '—'}</strong>
          <span>{i === r && '读'} {i === w && '写'}</span>
        </div>)}
    </div>
  );
}

function SampledData({ read, clock, cursor }: { read: Scope; clock?: WaveSignal; cursor: number }) {
  if (!clock) return null;
  const q = read('q')?.bit(0) ?? '—';
  for (let i = upper(clock, cursor) - 1; i > 0; i--) {
    const { t, v } = clock.changes[i];
    if (v.bit(0) !== 1 || clock.changes[i-1].v.bit(0) !== 0) continue;
    const data = read('d', t-1)?.bit(0);
    const settled = read('d', t)?.bit(0);
    if (data === undefined) return null;
    return <div className="io-sampled">
      <span>上次上升沿 · t={t}</span>
      <strong>沿前 d = {data}　当前 q = {q}</strong>
      <span>{data!==settled ? '同一时刻 d 变为 '+settled+'，本拍采样的是变化前的值。'
        : q!==data ? '按 D 触发器的规则，q 应保持沿前 d 的值。'
        : '下一次上升沿到来前，q 保持采样值。'}</span>
    </div>;
  }
  return <div className="io-sampled"><span>尚未出现上升沿</span><strong>当前 q = {q}</strong></div>;
}

function Pwm({ read, clock, cursor }: { read: Scope; clock?: WaveSignal; cursor: number }) {
  const samples: (Bit | undefined)[] = [];
  if (clock) {
    for (let i = upper(clock, cursor) - 1; i > 0 && samples.length < 8; i--) {
      const { v, t } = clock.changes[i];
      if (v.bit(0) === 1 && clock.changes[i - 1].v.bit(0) === 0) samples.unshift(read('pwm', t)?.bit(0));
    }
  }
  const known = samples.length > 0 && samples.every(b => b === 0 || b === 1);
  const count = samples.filter(b => b === 1).length;
  return <div className="io-pwm">
    <span className="io-bits">{samples.map((b, i) => <Lamp bit={b} key={i} />)}</span>
    <span>最近 {samples.length} 拍 · 高电平 {known ? count : '—'} 拍</span>
    {known && <meter min={0} max={samples.length} value={count} aria-label="高电平占比" />}
  </div>;
}

function PixelLine({ hcnt, read, cursor }: { hcnt?: WaveSignal; read: Scope; cursor: number }) {
  if (!hcnt) return null;
  const line = read('vcnt')?.toNumber();
  const colors = ['#000', '#255cff', '#00ef47', '#00e7ff', '#ff3141', '#fb26fb', '#ffea23', '#fff'];
  const rows = new Map<number, Map<number, string>>();
  // 默认测试台停在第二行的第一个像素，因此同时保留刚扫完的一行。
  for (let i = upper(hcnt, cursor) - 1, n = 0; i >= 0 && n < 1600; i--, n++) {
    const { t, v } = hcnt.changes[i];
    const col = v.toNumber();
    const row = read('vcnt', t)?.toNumber();
    if (line == null || row == null || (!rows.has(row) && rows.size === 2)) break;
    const pixels = rows.get(row) ?? new Map<number, string>();
    rows.set(row, pixels);
    if (col == null || col >= 640 || pixels.has(col) || read('active', t)?.bit(0) !== 1) continue;
    const rgb = read('rgb', t)?.toNumber();
    if (rgb != null) pixels.set(col, colors[rgb]);
  }
  return <div className="io-pixels">{Array.from(rows, ([row, pixels]) => {
    const segments = [];
    for (let x = 0; x < 640;) {
      const fill = pixels.get(x);
      let end = x + 1;
      while (end < 640 && pixels.get(end) === fill) end++;
      if (fill) segments.push(<rect key={x} x={x} width={end - x} height={52} fill={fill} />);
      x = end;
    }
    return <div key={row}>
      <span>{row === line ? '当前行' : '上一行'} {row} · {pixels.size} / 640 像素</span>
      <svg viewBox="0 0 640 52" role="img" aria-label={'行号 ' + row + ' 已采样的彩条'} shapeRendering="crispEdges">
        {segments}
      </svg>
    </div>;
  })}</div>;
}

function Plot({ names, read, cursor }: { names: string[]; read: Scope; cursor: number }) {
  const start = Math.max(0, cursor - 128);
  const width = Math.max(1, cursor - start);
  return <div className="io-plot">
    <div>{names.map((name, i) => <span key={name} style={{ color: i ? '#93c5fd' : '#4ff7a9' }}>{name}　</span>)}
      t = {start} – {cursor}</div>
    <svg viewBox="0 0 300 76" role="img" aria-label="最近 128 个时间单位的总线幅值，范围 0 到 255">
      {names.map((name, i) => {
        let path = '', known = false;
        for (let t = start; t <= cursor; t++) {
          const v = read(name, t)?.toNumber();
          if (v == null) { known = false; continue; }
          const x = (t - start) / width * 300, y = 73 - (v / 255) * 70;
          path += known ? 'H' + x + 'V' + y : 'M' + x + ' ' + y;
          known = true;
        }
        return <path key={name} d={path} fill="none" strokeWidth="2" stroke={i ? '#93c5fd' : '#4ff7a9'} />;
      })}
    </svg>
  </div>;
}

function Instrument({ id, signals, read, cursor }: {
  id: string; signals: Map<string, WaveSignal>; read: Scope; cursor: number;
}) {
  switch (id) {
    case '08/1': return <SampledData read={read} clock={signals.get('clk')} cursor={cursor} />;
    case '12/2':
    case '12/3':
      return <div className="io-slots">
        {['空', '1', '10', '101'].map((prefix, i) =>
          <div key={i} data-active={read('state')?.toNumber() === i}><strong>S{i}</strong><span>{prefix}</span></div>)}
      </div>;
    case '15/2': return <Pwm clock={signals.get('clk')} cursor={cursor} read={read} />;
    case '15/3': {
      const level = read('level')?.toNumber();
      return level == null ? null : <div className="io-breathe">
        <span style={{ opacity: level / 7 }} />亮度等级 {level} / 7
      </div>;
    }
    case '18/1': return <Fifo read={read} />;
    case '19/1':
    case '19/2':
    case '19/3':
    case '22/2': return <SerialPins id={id} read={read} />;
    case '20/1':
    case '20/2': return <Display an={signals.get('an')} read={read} cursor={cursor} />;
    case '21/1':
      return <div className="io-road">
        {['m', 's'].map(p =>
          <div key={p}>
            {p === 'm' ? '主路' : '支路'}
            {['r', 'y', 'g'].map(c => <Lamp key={c} bit={read(p + c)?.bit(0)} color={c}/>)}
          </div>)}
      </div>;
    case '21/3': return <div className="io-watch">
      {read('s_lo')?.toHexString() ?? '—'}.{read('cs_hi')?.toHexString() ?? '—'}{read('cs_lo')?.toHexString() ?? '—'}
    </div>;
    case '23/1':
    case '23/2':
    case '27/1':
      return <Plot names={id === '23/1' ? ['phase'] : id === '23/2' ? ['wave'] : ['din', 'dout']}
        read={read} cursor={cursor} />;
    case '26/1': return <PixelLine hcnt={signals.get('hcnt')} cursor={cursor} read={read}/>;
    default: return null;
  }
}

export default function Board({ cid, eid, signals, cursor, circuit }: {
  cid: string; eid: string; signals: WaveSignal[]; cursor: number; circuit?: Circuit;
}) {
  if (!hasBoard(cid, eid) || !signals.length) return null;
  const id = cid + '/' + eid;
  const [title, note] = plans[id] ?? ['逻辑指示灯', '每个信号从高位到低位接一排指示灯。1 亮，0 灭，x 表示未知，z 表示高阻。'];
  const names = ports[cid][Number(eid) - 1].split(' ');
  const map = new Map(signals.map(s => [s.name, s]));
  const read: Scope = (name, at = cursor) => {
    const signal = map.get(name);
    return signal && valueAt(signal, at);
  };
  return (
    <section className="io-board" aria-label={'虚拟外设 · ' + title}>
      <div className="io-title"><strong>虚拟外设 · {title}</strong><span>仿真游标　t = {cursor}</span></div>
      <div className="io-panel">
        <Instrument id={id} read={read} signals={map} cursor={cursor} />
        <div className="io-buses">
          {names.map(name => <Bus key={name} name={name} value={read(name)} />)}
        </div>
      </div>
      <p>{note}</p>
      {circuit && <PinReference circuit={circuit} read={name=>read(name)?.bit(0)} cursor={cursor} />}
    </section>
  );
}
