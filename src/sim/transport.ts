import type { SimResult, WaveSignal } from './index';
import { Vec, type Bit } from './values';

// Worker 只传时间戳和四态位流，避免深拷贝成千上万个临时对象。
type Trace = Pick<WaveSignal, 'name' | 'width'> & { times: Float64Array; data: Uint8Array };
export type Packet = Omit<SimResult, 'waveform'> & { waveform: Trace[] };
const states: Bit[] = [0, 1, 'x', 'z'];

export function pack(result: SimResult): Packet {
  const waveform = result.waveform.map(({ name, width, changes }) => {
    const times = new Float64Array(changes.length);
    const data = new Uint8Array(Math.ceil(width * changes.length / 4));
    let n = 0;
    changes.forEach(({ t, v }, i) => {
      times[i] = t;
      for (const bit of v.bits) {
        data[n >> 2] |= (bit === 'x' ? 2 : bit === 'z' ? 3 : bit) << (2 * (n & 3));
        n++;
      }
    });
    return { name, width, times, data };
  });
  return { ...result, waveform };
}

export function unpack(packet: Packet): SimResult {
  const waveform = packet.waveform.map(({ name, width, times, data }) => {
    let n = 0;
    const changes = Array.from(times, t => {
      const bits: Bit[] = new Array(width);
      for (let i = 0; i < width; i++, n++) {
        bits[i] = states[(data[n >> 2] >> (2 * (n & 3))) & 3];
      }
      return { t, v: new Vec(bits) };
    });
    return { name, width, changes };
  });
  return { ...packet, waveform };
}
