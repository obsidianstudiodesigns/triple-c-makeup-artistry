/* Small companion script for the legal pages — the main site bundle isn't needed here. */
(function () {
  'use strict';

  var yr = document.getElementById('yr');
  if (yr) yr.textContent = String(new Date().getFullYear());

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // highlight the section you're reading in the table of contents
  var links = Array.prototype.slice.call(document.querySelectorAll('.legal__toc a'));
  var targets = links
    .map(function (a) { return document.querySelector(a.getAttribute('href')); })
    .filter(Boolean);
  if (!targets.length) return;

  var ticking = false;
  function mark() {
    ticking = false;
    var line = window.scrollY + window.innerHeight * 0.22;
    var current = -1;
    targets.forEach(function (t, i) { if (t.offsetTop <= line) current = i; });
    links.forEach(function (a, i) { a.classList.toggle('is-active', i === current); });
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(mark);
  }
  mark();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  // offset anchor jumps for the fixed header
  links.forEach(function (a) {
    a.addEventListener('click', function (e) {
      var t = document.querySelector(a.getAttribute('href'));
      if (!t) return;
      e.preventDefault();
      window.scrollTo({
        top: t.getBoundingClientRect().top + window.scrollY - 96,
        behavior: reduced ? 'auto' : 'smooth'
      });
      history.replaceState(null, '', a.getAttribute('href'));
    });
  });
})();
