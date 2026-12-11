/* Shared light/dark theme logic — used by both the public site and the admin dashboard. */
(function () {
  'use strict';

  function apply(theme, persist) {
    document.documentElement.setAttribute('data-theme', theme);
    if (persist) {
      try { localStorage.setItem('theme', theme); } catch (e) { /* private mode */ }
    }
  }

  function current() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  document.addEventListener('DOMContentLoaded', function () {
    let saved = null;
    try { saved = localStorage.getItem('theme'); } catch (e) { /* private mode */ }
    if (saved === 'dark' || saved === 'light') {
      apply(saved, false);
    } else {
      // No saved choice yet — follow the visitor's system preference without saving,
      // so the site keeps following the system until they pick manually.
      const systemDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      apply(systemDark ? 'dark' : 'light', false);
    }

    const btn = document.getElementById('themeToggle');
    if (btn) {
      btn.addEventListener('click', function () {
        apply(current() === 'dark' ? 'light' : 'dark', true);
      });
    }
  });
})();
