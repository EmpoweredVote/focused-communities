// Loaded as a plain blocking <script src> in <head>, so it still runs before first paint.
// Kept in a file, not inline, so the site's Content-Security-Policy can forbid inline
// scripts (security audit 2026-12, F6-03). The code below is unchanged from index.html.
(function(){var s=localStorage.getItem('ev:color-scheme');if(s==='dark'||(!s&&!window.matchMedia('(prefers-color-scheme: light)').matches))document.documentElement.classList.add('dark')})();
