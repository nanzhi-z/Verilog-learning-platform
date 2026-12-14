import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const key = (pathname: string) => `lv-scroll:${pathname}`;

function save(pathname: string) {
  try {
    sessionStorage.setItem(key(pathname), String(Math.round(window.scrollY)));
  } catch {
    /* storage unavailable — skip */
  }
}

function load(pathname: string): number {
  try {
    const y = Number(sessionStorage.getItem(key(pathname)));
    return Number.isFinite(y) && y > 0 ? y : 0;
  } catch {
    return 0;
  }
}

/**
 * 在 App 里挂一次：离开当前路由之前把滚动位置记进 sessionStorage。
 * 必须在 DOM 还停在旧页面时记录，所以监听捕获阶段的 click / popstate，
 * 而不是 React effect 的清理函数（那时新页面已经渲染、滚动位置可能已被截断）。
 */
export function useScrollMemory(): void {
  const { pathname } = useLocation();
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a[href]');
      if (a && a.getAttribute('href')?.startsWith('#/')) save(pathname);
    };
    const onLeave = () => save(pathname);
    document.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onLeave);
    window.addEventListener('pagehide', onLeave);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', onLeave);
      window.removeEventListener('pagehide', onLeave);
    };
  }, [pathname]);
}

/** 在各页面组件里调用：挂载后恢复该路由上次的滚动位置（没有记录则回到页首） */
export function useScrollRestore(): void {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, load(pathname));
  }, [pathname]);
}
