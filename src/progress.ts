import { useCallback, useEffect, useState } from 'react';
import { chapters, chapterIndex, exKey } from './content';

const KEY = 'lv-progress-v1';

interface Attempt {
  failed?: string;
  passed?: string;
  lastPassed: boolean;
}

export interface Progress {
  completed: string[]; // exKeys "01/2"
  read: string[]; // chapter ids
  starred: string[]; // bookmarked / wrong-question exKeys
  notes: Record<string, string>; // exKey → personal note
  quiz: Record<string, (number | null)[]>; // chapter id → 每题所选选项下标（未作答为 null）
  attempts: Record<string, Attempt>;
  reading: { cid: string; section: number } | null;
}

const empty: Progress = {
  completed: [], read: [], starred: [], notes: {}, quiz: {}, attempts: {}, reading: null,
};

const strArray = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

/** 兼容只有基础进度的旧备份。浏览器启动和文件导入共用解析。 */
function parseProgress(data: unknown): Progress | null {
  if (!data || typeof data !== 'object') return null;
  const p = data as Partial<Progress>;
  if (!Array.isArray(p.completed) || !Array.isArray(p.read)) return null;
  const attempts: Progress['attempts'] = {};
  for (const [key, a] of Object.entries(p.attempts ?? {})) {
    if (!/^\d+\/\d+$/.test(key) || !a || typeof a !== 'object') continue;
    attempts[key] = {
      failed: typeof a.failed === 'string' ? a.failed : undefined,
      passed: typeof a.passed === 'string' ? a.passed : undefined,
      lastPassed: a.lastPassed === true,
    };
  }
  const r = p.reading;
  return {
    completed: strArray(p.completed),
    read: strArray(p.read),
    starred: strArray(p.starred),
    notes: Object.fromEntries(Object.entries(p.notes ?? {}).filter(([, note]) => typeof note === 'string')),
    quiz: Object.fromEntries(Object.entries(p.quiz ?? {}).filter(([, answers]) => Array.isArray(answers))),
    attempts,
    reading: r && chapterIndex.has(r.cid) && Number.isInteger(r.section) && r.section >= 0 ? r : null,
  };
}

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty;
    return parseProgress(JSON.parse(raw)) ?? empty;
  } catch {
    return empty;
  }
}

let current: Progress = load();
const listeners = new Set<() => void>();

function emit() {
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* storage unavailable — keep in memory */
  }
  listeners.forEach((l) => l());
}

/** 每题只保留最近一次错误版和通过版。自由实验不应调用此函数。 */
export function recordAttempt(key: string, code: string, passed: boolean) {
  const attempt = { ...current.attempts[key], [passed ? 'passed' : 'failed']: code, lastPassed: passed };
  current = {
    ...current,
    attempts: { ...current.attempts, [key]: attempt },
    starred: passed || current.starred.includes(key) ? current.starred : [key, ...current.starred],
  };
  emit();
}

/** section 从 1 开始，0 表示章首。 */
export function rememberReading(cid: string, section: number, finished: boolean) {
  const mark = finished && !current.read.includes(cid);
  if (!mark && current.reading?.cid === cid && current.reading.section === section) return;
  current = {
    ...current,
    reading: { cid, section },
    read: mark ? [...current.read, cid] : current.read,
  };
  emit();
}

export function useProgress(): Progress & {
  isDone: (cid: string, eid: string) => boolean;
  isRead: (cid: string) => boolean;
  complete: (cid: string, eid: string) => void;
  markRead: (cid: string) => void;
  reset: () => void;
  /** exercise unlocked? (first of chapter always; else previous done; chapter needs prev chapter complete) */
  unlocked: (cid: string, eid: string) => boolean;
  /** all exercises of a chapter completed */
  chapterDone: (cid: string) => boolean;
  /** 仅控制本章练习开放，正文可自由阅读 */
  chapterUnlocked: (cid: string) => boolean;
  totalDone: number;
  /** starred / wrong-question book */
  isStarred: (cid: string, eid: string) => boolean;
  toggleStar: (cid: string, eid: string) => void;
  getNote: (cid: string, eid: string) => string;
  setNote: (cid: string, eid: string, text: string) => void;
  /** 章末自测作答记录（未作答的题为 null） */
  getQuiz: (cid: string) => (number | null)[];
  setQuiz: (cid: string, picked: (number | null)[]) => void;
} {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((v) => v + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);

  const doneSet = new Set(current.completed);
  const readSet = new Set(current.read);

  const isDone = useCallback(
    (cid: string, eid: string) => doneSet.has(exKey(cid, eid)),
    [doneSet]
  );
  const isRead = useCallback((cid: string) => readSet.has(cid), [readSet]);

  const chapterDone = useCallback(
    (cid: string) => {
      const ch = chapterIndex.get(cid);
      if (!ch) return false;
      return ch.exercises.every((e) => doneSet.has(exKey(cid, e.id)));
    },
    [doneSet]
  );

  const chapterUnlocked = useCallback(
    (cid: string) => {
      const i = chapters.findIndex((c) => c.id === cid);
      if (i <= 0) return true;
      return chapterDone(chapters[i - 1].id);
    },
    [chapterDone]
  );

  const unlocked = useCallback(
    (cid: string, eid: string) => {
      if (!chapterUnlocked(cid)) return false;
      const ch = chapterIndex.get(cid);
      if (!ch) return false;
      const i = ch.exercises.findIndex((e) => e.id === eid);
      if (i <= 0) return true;
      return doneSet.has(exKey(cid, ch.exercises[i - 1].id));
    },
    [chapterUnlocked, doneSet]
  );

  const complete = useCallback((cid: string, eid: string) => {
    const k = exKey(cid, eid);
    if (current.completed.includes(k)) return;
    current = { ...current, completed: [...current.completed, k] };
    emit();
  }, []);

  const markRead = useCallback((cid: string) => {
    if (current.read.includes(cid)) return;
    current = { ...current, read: [...current.read, cid] };
    emit();
  }, []);

  const reset = useCallback(() => {
    current = empty;
    emit();
  }, []);

  const isStarred = useCallback(
    (cid: string, eid: string) => current.starred.includes(exKey(cid, eid)),
    []
  );

  const toggleStar = useCallback((cid: string, eid: string) => {
    const k = exKey(cid, eid);
    if (current.starred.includes(k)) {
      current = { ...current, starred: current.starred.filter((x) => x !== k) };
    } else {
      current = { ...current, starred: [...current.starred, k] };
    }
    emit();
  }, []);

  const getNote = useCallback(
    (cid: string, eid: string) => current.notes[exKey(cid, eid)] ?? '',
    []
  );

  const setNote = useCallback((cid: string, eid: string, text: string) => {
    const k = exKey(cid, eid);
    const notes = { ...current.notes };
    if (text.trim()) notes[k] = text;
    else delete notes[k];
    current = { ...current, notes };
    emit();
  }, []);

  const getQuiz = useCallback((cid: string) => current.quiz[cid] ?? [], []);

  const setQuiz = useCallback((cid: string, picked: (number | null)[]) => {
    const quiz = { ...current.quiz };
    if (picked.some((v) => v !== null)) quiz[cid] = picked;
    else delete quiz[cid];
    current = { ...current, quiz };
    emit();
  }, []);

  return {
    ...current,
    isDone,
    isRead,
    complete,
    markRead,
    reset,
    unlocked,
    chapterDone,
    chapterUnlocked,
    totalDone: current.completed.length,
    isStarred,
    toggleStar,
    getNote,
    setNote,
    getQuiz,
    setQuiz,
  };
}

const DRAFT_PREFIX = 'lv-code-';

/** 导出进度与代码草稿为 JSON 文本（用于备份或换浏览器） */
export function exportProgress(): string {
  const drafts: Record<string, string> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(DRAFT_PREFIX)) drafts[k] = localStorage.getItem(k) ?? '';
    }
  } catch {
    /* storage unavailable — export progress only */
  }
  return JSON.stringify({ version: 1, progress: current, drafts }, null, 2);
}

/** 导入 exportProgress 生成的 JSON；格式不对返回 false，不改动现有进度 */
export function importProgress(json: string): boolean {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return false;
  }
  const d = data as { progress?: Record<string, unknown>; drafts?: Record<string, unknown> };
  const p = parseProgress(d?.progress);
  if (!p) return false;
  current = p;
  try {
    for (const [k, v] of Object.entries(d.drafts ?? {})) {
      if (k.startsWith(DRAFT_PREFIX) && typeof v === 'string') localStorage.setItem(k, v);
    }
  } catch {
    /* storage unavailable — progress stays in memory */
  }
  emit();
  return true;
}

export const totalExercises = chapters.reduce((a, c) => a + c.exercises.length, 0);
