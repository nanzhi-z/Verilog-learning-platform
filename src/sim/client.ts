/**
 * 仿真客户端：在 Web Worker 中运行仿真，返回 Promise<SimResult>。
 * 单个 worker 复用，按请求 id 对应响应；支持超时与取消（终止 worker，下次运行重建）。
 */
import type { SimResult, SimOptions } from './index';
import { unpack } from './transport';
import type { SimResponse } from './worker';

export type RunResult = SimResult & {
  /** 用户主动取消：页面不展示判分结果 */
  cancelled?: boolean;
};

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, (r: RunResult) => void>();
const timers = new Map<number, number>();

function errorResult(message: string, cancelled = false): RunResult {
  return {
    console: [],
    waveform: [],
    errors: [{ message }],
    finished: false,
    time: 0,
    cancelled,
  };
}

/** 终止 worker，让所有等待中的请求以错误（或取消）结束 */
function kill(message: string, cancelled = false): void {
  worker?.terminate();
  worker = null;
  timers.forEach((t) => window.clearTimeout(t));
  timers.clear();
  const waiting = [...pending.values()];
  pending.clear();
  waiting.forEach((resolve) => resolve(errorResult(message, cancelled)));
}

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent) => {
      const data = e.data as SimResponse;
      const resolve = pending.get(data.id);
      if (resolve) {
        pending.delete(data.id);
        window.clearTimeout(timers.get(data.id));
        timers.delete(data.id);
        resolve(unpack(data.result));
      }
    };
    worker.onerror = (e) => {
      kill(`仿真线程加载失败：${e.message || 'unknown error'}`);
    };
  }
  return worker;
}

/** 取消正在进行的仿真：运行中的仿真不会卡住页面，也不会产生判分结果 */
export function cancelSim(): void {
  kill('仿真已取消。', true);
}

export function runSim(
  sources: string[],
  opts?: SimOptions,
  timeoutMs?: number
): Promise<RunResult> {
  return new Promise((resolve) => {
    const id = ++seq;
    pending.set(id, resolve);
    if (timeoutMs) {
      timers.set(
        id,
        window.setTimeout(
          () =>
            kill(
              `仿真超过 ${Math.round(timeoutMs / 1000)} 秒仍未结束，已中止——请检查是否缺少 $finish，或存在死循环 / 组合逻辑振荡。`
            ),
          timeoutMs
        )
      );
    }
    try {
      getWorker().postMessage({ id, sources, opts });
    } catch {
      kill('仿真线程启动失败，请刷新页面后重试。');
    }
  });
}
