import { useLayoutEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useProgress, totalExercises } from '../progress';
import '../reading.css';

function getDarkMode() {
  try {
    const saved = localStorage.getItem('lv-theme');
    if (saved) return saved === 'dark';
  } catch { /* 隐私模式按系统配色显示 */ }
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
}

export default function Header() {
  const p = useProgress();
  const [dark, setDark] = useState(getDarkMode);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);
  const themeLabel = dark ? '切换到浅色模式' : '切换到深色模式';
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="logo" aria-label="Learn Verilog 首页">
          <span className="logo-badge mono">LV</span>
          <span>
            Learn&nbsp;<b>Verilog</b>
          </span>
        </Link>
        <nav className="header-nav" aria-label="辅助功能">
          <NavLink to="/search" className="header-link">
            搜索
          </NavLink>
          <NavLink to="/cheatsheet" className="header-link">
            语法速查
          </NavLink>
          <NavLink to="/notebook" className="header-link">
            错题本
            {p.starred.length > 0 ? ` (${p.starred.length})` : ''}
          </NavLink>
        </nav>
        <div className="header-right">
          <button className="theme-switch" aria-label={themeLabel} title={themeLabel} onClick={() => {
            setDark(!dark);
            try { localStorage.setItem('lv-theme', dark ? 'light' : 'dark'); } catch { /* 本次有效 */ }
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              {dark ? (
                <>
                  <circle cx={12} cy={12} r={4} />
                  <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5" />
                </>
              ) : <path d="M21 13A9 9 0 0 1 11 3a9.2 9.2 0 1 0 10 10Z" />}
            </svg>
          </button>
          <span className="chip" title="已完成练习数">
            {p.totalDone} / {totalExercises} 题
          </span>
          {p.totalDone > 0 && (
            <button
              className="header-reset"
              title="清空全部学习进度"
              onClick={() => {
                if (window.confirm('确定要清空全部学习进度吗？此操作不可撤销。')) p.reset();
              }}
            >
              重置
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
