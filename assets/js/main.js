/* ============================================================
   Triple C Makeup Artistry — interactions
   Vanilla JS, no dependencies.
   ============================================================ */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };

  /* ---------------------------------------------------------
     Intro curtain
     --------------------------------------------------------- */
  (function curtain() {
    var el = $('#curtain');
    if (!el) return;
    if (reduced) { el.remove(); return; }

    doc.body.classList.add('is-locked');
    var lift = function () {
      el.classList.add('is-gone');
      doc.body.classList.remove('is-locked');
      window.setTimeout(function () { el.remove(); }, 800);
    };
    // Lift once fonts/first paint have settled, but never hang on a slow network.
    var t = window.setTimeout(lift, 1750);
    if (doc.fonts && doc.fonts.ready) {
      doc.fonts.ready.then(function () {
        window.setTimeout(function () { window.clearTimeout(t); lift(); }, 1200);
      });
    }
  })();

  /* ---------------------------------------------------------
     Split headings into masked words
     --------------------------------------------------------- */
  $$('[data-split]').forEach(function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    el.classList.add('sp-line');
    words.forEach(function (w, i) {
      var span = doc.createElement('span');
      span.className = 'sp-word';
      span.style.setProperty('--wd', (0.06 * i + 0.1) + 's');
      span.textContent = w;
      el.appendChild(span);
      if (i < words.length - 1) el.appendChild(doc.createTextNode(' '));
    });
  });

  /* ---------------------------------------------------------
     Reveal on scroll

     Deliberately geometry-based rather than IntersectionObserver:
     an element clipped by `clip-path` (our mask reveal) can fail to
     report an intersection, and a hash jump can skip straight past a
     section without ever producing an intersecting frame — either way
     the content would stay invisible for good. A plain rect test cannot
     get stuck, and revealed nodes drop out of the list.
     --------------------------------------------------------- */
  (function reveal() {
    /* Gallery tiles swing in on a hinge. Which edge they hinge from is decided by
       where the tile actually sits on screen, so the left side of the grid turns in
       from the left and the right side from the right — measured rather than derived
       from DOM order, because CSS columns reflow the order at every breakpoint. */
    var shots = $$('.shot');
    var grid = $('[data-gallery]');

    function setHinges() {
      if (!grid || !shots.length) return;
      /* Measure with the turn transform switched off — getBoundingClientRect reports
         the *transformed* box, and the tiles start rotated, so measuring as-is puts
         every hinge on the same side. */
      grid.classList.add('is-measuring');
      var g = grid.getBoundingClientRect();
      var mid = g.left + g.width / 2;
      var boxes = shots.map(function (el) { return el.getBoundingClientRect(); });
      grid.classList.remove('is-measuring');

      boxes.forEach(function (r, i) {
        var fromLeft = (r.left + r.width / 2) < mid;
        shots[i].style.setProperty('--hinge', fromLeft ? 'left' : 'right');
        shots[i].style.setProperty('--turn', fromLeft ? '-62deg' : '62deg');
        shots[i].style.setProperty('--d', (i % 3) * 0.09 + 's');
      });
    }

    setHinges();
    window.addEventListener('load', setHinges);
    window.addEventListener('resize', function () {
      // columns reflow on resize; only tiles still waiting to turn need re-hinging
      if (shots.some(function (el) { return !el.classList.contains('is-in'); })) setHinges();
    }, { passive: true });

    var pending = $$('[data-reveal], [data-split], .shot');
    if (reduced) {
      pending.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }

    var ticking = false;

    function check() {
      ticking = false;
      var vh = window.innerHeight;
      for (var i = pending.length - 1; i >= 0; i--) {
        // top edge risen past 88% of the viewport — also true for anything
        // already scrolled above the fold, which is what makes jumps safe.
        if (pending[i].getBoundingClientRect().top < vh * 0.88) {
          pending[i].classList.add('is-in');
          pending.splice(i, 1);
        }
      }
    }

    function onScroll() {
      if (!pending.length || ticking) return;
      ticking = true;
      window.requestAnimationFrame(check);
    }

    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    window.addEventListener('load', check);
  })();

  /* ---------------------------------------------------------
     Header: shrink, auto-hide, active section
     --------------------------------------------------------- */
  (function header() {
    var nav = $('#nav');
    var bar = $('#scrollbar i');
    var top = $('#totop');
    var links = $$('.nav__links a');
    var last = 0;

    var sections = links
      .map(function (a) { return doc.querySelector(a.getAttribute('href')); })
      .filter(Boolean);

    function onScroll() {
      var y = window.scrollY || window.pageYOffset;
      var max = doc.body.scrollHeight - window.innerHeight;

      nav.classList.toggle('is-stuck', y > 40);
      nav.classList.toggle('is-hidden', y > 420 && y > last && !doc.body.classList.contains('is-locked'));
      last = y;

      if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
      if (top) top.classList.toggle('is-on', y > window.innerHeight * 0.9);

      var mark = y + window.innerHeight * 0.32;
      var current = null;
      sections.forEach(function (s) { if (s.offsetTop <= mark) current = s.id; });
      links.forEach(function (a) {
        a.classList.toggle('is-active', a.getAttribute('href') === '#' + current);
      });
    }

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
  })();

  /* ---------------------------------------------------------
     Mobile menu
     --------------------------------------------------------- */
  (function menu() {
    var burger = $('#burger');
    var panel = $('#menu');
    if (!burger || !panel) return;

    var links = $$('.menu__links a', panel);
    links.forEach(function (a, i) { a.style.setProperty('--d', (0.18 + i * 0.07) + 's'); });

    function open() {
      panel.hidden = false;
      // force a frame so the clip-path transition runs
      void panel.offsetWidth;
      panel.classList.add('is-open');
      burger.setAttribute('aria-expanded', 'true');
      burger.setAttribute('aria-label', 'Close menu');
      doc.body.classList.add('is-locked');
    }
    function close() {
      panel.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Open menu');
      doc.body.classList.remove('is-locked');
      window.setTimeout(function () {
        if (!panel.classList.contains('is-open')) panel.hidden = true;
      }, 700);
    }

    burger.addEventListener('click', function () {
      panel.classList.contains('is-open') ? close() : open();
    });
    links.forEach(function (a) { a.addEventListener('click', close); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && panel.classList.contains('is-open')) close();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 900 && panel.classList.contains('is-open')) close();
    });
  })();

  /* ---------------------------------------------------------
     Parallax + hero scroll choreography
     --------------------------------------------------------- */
  (function parallax() {
    if (reduced) return;

    var layers = $$('[data-parallax]').map(function (el) {
      return { el: el, k: parseFloat(el.getAttribute('data-parallax')) || 0, y: 0 };
    });
    var heroMedia = $('[data-hero-media]');
    var heroContent = $('[data-hero-content]');
    var hero = $('.hero');
    var stepsFill = $('[data-steps-fill]');
    var steps = $$('.step');
    var ticking = false;

    function frame() {
      ticking = false;
      var vh = window.innerHeight;
      var y = window.scrollY || window.pageYOffset;

      /* hero */
      if (hero && y < vh * 1.25) {
        var p = Math.min(y / vh, 1);
        if (heroMedia) heroMedia.style.transform = 'translate3d(0,' + (y * 0.22) + 'px,0) scale(' + (1 + p * 0.07) + ')';
        if (heroContent) {
          heroContent.style.transform = 'translate3d(0,' + (y * 0.13) + 'px,0)';
          heroContent.style.opacity = String(Math.max(0, 1 - p * 1.28));
        }
      }

      /* generic layers */
      layers.forEach(function (l) {
        var r = l.el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        var prog = (r.top + r.height / 2 - vh / 2) / vh;   // -1 .. 1
        l.el.style.transform = 'translate3d(0,' + (prog * l.k * 10).toFixed(2) + 'px,0)' +
          (l.el.tagName === 'IMG' ? ' scale(1.12)' : '');
      });

      /* process line */
      if (stepsFill && steps.length) {
        var first = steps[0].getBoundingClientRect();
        var lastR = steps[steps.length - 1].getBoundingClientRect();
        var total = lastR.bottom - first.top;
        var done = (vh * 0.62 - first.top) / total;
        stepsFill.style.transform = 'scaleY(' + Math.max(0, Math.min(1, done)) + ')';
        steps.forEach(function (s) {
          s.classList.toggle('is-live', s.getBoundingClientRect().top < vh * 0.62);
        });
      }
    }

    function onScroll() {
      if (!ticking) { ticking = true; window.requestAnimationFrame(frame); }
    }
    frame();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
  })();

  /* ---------------------------------------------------------
     Accordion — animated open/close height
     --------------------------------------------------------- */
  (function accordion() {
    var wrap = $('[data-acc]');
    if (!wrap) return;
    var items = $$('.acc__i', wrap);

    items.forEach(function (item) {
      var body = $('.acc__b', item);
      var sum = $('summary', item);
      body.style.height = '0px';

      function setOpen(open) {
        if (open) {
          item.open = true;
          body.style.height = body.scrollHeight + 'px';
          var done = function () { body.style.height = 'auto'; body.removeEventListener('transitionend', done); };
          body.addEventListener('transitionend', done);
        } else {
          body.style.height = body.scrollHeight + 'px';
          void body.offsetHeight;
          body.style.height = '0px';
          var shut = function () { item.open = false; body.removeEventListener('transitionend', shut); };
          body.addEventListener('transitionend', shut);
        }
      }

      body.style.transition = reduced ? 'none' : 'height .5s cubic-bezier(.22,.61,.36,1)';

      sum.addEventListener('click', function (e) {
        e.preventDefault();
        var isOpen = item.open;
        if (!isOpen) {
          items.forEach(function (o) {
            if (o !== item && o.open) {
              var ob = $('.acc__b', o);
              ob.style.height = ob.scrollHeight + 'px';
              void ob.offsetHeight;
              ob.style.height = '0px';
              window.setTimeout(function () { o.open = false; }, 500);
            }
          });
        }
        setOpen(!isOpen);
      });
    });
  })();

  /* ---------------------------------------------------------
     Magnetic buttons + soft cursor (desktop only)
     --------------------------------------------------------- */
  if (finePointer && !reduced) {
    $$('[data-magnetic]').forEach(function (el) {
      var raf = null, tx = 0, ty = 0;
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        tx = (e.clientX - (r.left + r.width / 2)) * 0.22;
        ty = (e.clientY - (r.top + r.height / 2)) * 0.32;
        if (!raf) raf = window.requestAnimationFrame(function () {
          raf = null;
          el.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)';
        });
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });

    (function cursor() {
      var c = $('#cursor');
      if (!c) return;
      var x = 0, y = 0, cx = 0, cy = 0, on = false;

      window.addEventListener('mousemove', function (e) {
        x = e.clientX; y = e.clientY;
        if (!on) { on = true; cx = x; cy = y; c.classList.add('is-on'); }
      }, { passive: true });

      doc.addEventListener('mouseleave', function () { c.classList.remove('is-on'); on = false; });

      (function loop() {
        cx += (x - cx) * 0.16;
        cy += (y - cy) * 0.16;
        c.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
        window.requestAnimationFrame(loop);
      })();

      doc.addEventListener('mouseover', function (e) {
        var hot = e.target.closest('a, button, summary, .tile, .card');
        c.classList.toggle('is-hot', !!hot);
      });
    })();
  }

  /* ---------------------------------------------------------
     Hero video: swap desktop / portrait source on breakpoint change,
     and pause when off-screen or when motion is reduced.
     --------------------------------------------------------- */
  (function heroVideo() {
    var v = $('#heroVideo');
    if (!v) return;

    if (reduced) { try { v.pause(); } catch (e) {} v.removeAttribute('autoplay'); }

    /* Keep this condition in sync with the inline picker in index.html. */
    var mq = window.matchMedia('(max-width: 760px) and (max-aspect-ratio: 2/3)');
    var webm = $('#heroWebm');
    var mp4 = $('#heroMp4');
    var wasPortrait = mq.matches;

    var CUT = {
      portrait: { webm: 'assets/video/hero-mobile.webm', mp4: 'assets/video/hero-mobile.mp4', poster: 'assets/img/hero-poster-mobile.jpg' },
      wide:     { webm: 'assets/video/hero.webm',        mp4: 'assets/video/hero.mp4',        poster: 'assets/img/hero-poster.jpg' }
    };

    function swap() {
      if (mq.matches === wasPortrait) return;   // nothing actually changed
      wasPortrait = mq.matches;
      var cut = CUT[wasPortrait ? 'portrait' : 'wide'];
      var t = v.currentTime;

      if (webm) webm.src = cut.webm;
      if (mp4) mp4.src = cut.mp4;
      v.poster = cut.poster;
      v.load();

      v.addEventListener('loadedmetadata', function once() {
        try { v.currentTime = t % (v.duration || 1); } catch (e) {}
        v.removeEventListener('loadedmetadata', once);
      });
      if (!reduced) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    }
    mq.addEventListener ? mq.addEventListener('change', swap) : mq.addListener(swap);

    // Some browsers block autoplay until a gesture — retry politely.
    function nudge() {
      if (reduced) return;
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    }
    v.addEventListener('canplay', nudge);
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
      doc.addEventListener(ev, nudge, { once: true, passive: true });
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (reduced) return;
          e.isIntersecting ? nudge() : v.pause();
        });
      }, { threshold: 0.05 }).observe(v);
    }

    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) v.pause(); else nudge();
    });
  })();

  /* ---------------------------------------------------------
     Look book filters
     --------------------------------------------------------- */
  (function filters() {
    var bar = $('[data-filters]');
    if (!bar) return;
    var buttons = $$('.filters__b', bar);
    var shots = $$('.shot');

    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        var want = b.getAttribute('data-filter');
        buttons.forEach(function (o) { o.classList.toggle('is-on', o === b); });

        shots.forEach(function (s) {
          var cats = (s.getAttribute('data-cat') || '').split(' ');
          var show = want === 'all' || cats.indexOf(want) !== -1;
          s.classList.toggle('is-hidden', !show);
          // a tile revealed while hidden would pop in flat; re-arm it
          if (show && !s.classList.contains('is-in')) s.classList.add('is-in');
        });
      });
    });
  })();

  /* ---------------------------------------------------------
     Look book lightbox
     --------------------------------------------------------- */
  (function lightbox() {
    var box = $('#lightbox');
    var shots = $$('.shot');
    if (!box || !shots.length) return;

    var imgEl = $('#lbImg');
    var countEl = $('#lbCount');
    var altEl = $('#lbAlt');
    var opener = null;
    var index = 0;

    /* The grid shows an evenly-cropped 4:5 tile; the viewer opens the uncropped
       original, so nothing is lost to the crop once you click through. */
    var slides = shots.map(function (s) {
      var img = $('img', s);
      var webp = $('source', s);
      return {
        jpg: s.getAttribute('data-full-jpg') || img.getAttribute('src'),
        webp: s.getAttribute('data-full-webp') || (webp ? webp.getAttribute('srcset') : null),
        alt: img.alt
      };
    });

    /* The viewer walks whatever the active filter is showing, not all 22 —
       arrowing into a photo the visitor has filtered out would be confusing. */
    var active = [];
    function refreshActive() {
      active = [];
      shots.forEach(function (s, i) { if (!s.classList.contains('is-hidden')) active.push(i); });
      if (!active.length) active = shots.map(function (_, i) { return i; });
    }

    /* Feature-test webp directly rather than sniffing a thumbnail's currentSrc —
       the gallery is lazy-loaded, so a thumbnail may not have resolved yet and we
       would cache the wrong answer for the rest of the session. */
    var useWebp = (function () {
      var c = doc.createElement('canvas');
      if (!c.getContext || !c.getContext('2d')) return false;
      return c.toDataURL('image/webp').indexOf('data:image/webp') === 0;
    })();

    function pick(s) { return (useWebp && s.webp) ? s.webp : s.jpg; }

    // `pos` is a position within the active (visible) set, not a slide index
    function show(pos) {
      index = (pos + active.length) % active.length;
      var s = slides[active[index]];
      box.classList.remove('is-ready');
      var pre = new Image();
      pre.onload = pre.onerror = function () { box.classList.add('is-ready'); };
      imgEl.onerror = function () { imgEl.onerror = null; imgEl.src = s.jpg; };
      imgEl.src = pick(s);
      imgEl.alt = s.alt;
      pre.src = imgEl.src;
      countEl.textContent = (index + 1) + ' / ' + active.length;
      altEl.textContent = s.alt;
      // warm the neighbours so arrow-keying feels instant
      [index + 1, index - 1].forEach(function (n) {
        var q = new Image();
        q.src = pick(slides[active[(n + active.length) % active.length]]);
      });
    }

    function open(slideIndex, trigger) {
      opener = trigger || null;
      refreshActive();
      var pos = active.indexOf(slideIndex);
      box.hidden = false;
      void box.offsetWidth;
      box.classList.add('is-open');
      doc.body.classList.add('is-locked');
      show(pos < 0 ? 0 : pos);
      $('[data-lb-close]', box).focus();
    }

    function close() {
      box.classList.remove('is-open', 'is-ready');
      doc.body.classList.remove('is-locked');
      window.setTimeout(function () {
        if (!box.classList.contains('is-open')) { box.hidden = true; imgEl.removeAttribute('src'); }
      }, 420);
      if (opener) opener.focus();
    }

    shots.forEach(function (s, i) {
      s.addEventListener('click', function () { open(i, s); });
    });
    $('[data-lb-close]', box).addEventListener('click', close);
    $('[data-lb-prev]', box).addEventListener('click', function () { show(index - 1); });
    $('[data-lb-next]', box).addEventListener('click', function () { show(index + 1); });
    box.addEventListener('click', function (e) {
      if (e.target === box || e.target === $('.lb__stage', box)) close();
    });

    doc.addEventListener('keydown', function (e) {
      if (box.hidden) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'ArrowLeft') { show(index - 1); return; }
      if (e.key === 'ArrowRight') { show(index + 1); return; }
      if (e.key !== 'Tab') return;
      // keep focus inside the dialog
      var focusable = $$('button', box);
      var first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    // swipe on touch
    var x0 = null;
    box.addEventListener('touchstart', function (e) { x0 = e.changedTouches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 45) show(index + (dx < 0 ? 1 : -1));
      x0 = null;
    }, { passive: true });
  })();

  /* ---------------------------------------------------------
     Booking form → WhatsApp or email
     --------------------------------------------------------- */
  (function bookingForm() {
    var form = $('#bookingForm');
    if (!form) return;

    var note = $('#formNote');
    var defaultNote = note ? note.textContent : '';
    var WHATSAPP = '27619933228';
    var EMAIL = 'c.c.c.makeupartistry@gmail.com';
    var channel = 'whatsapp';

    $$('button[data-send]', form).forEach(function (b) {
      b.addEventListener('click', function () { channel = b.getAttribute('data-send'); });
    });

    // keep the floating label up once a select has a value
    $$('select', form).forEach(function (s) {
      s.addEventListener('change', function () { s.classList.toggle('has-val', !!s.value); });
    });

    function fail(field, msg) {
      var wrap = field.closest('.field');
      wrap.classList.add('is-bad');
      var err = $('.field__err', wrap);
      if (err) err.textContent = msg;
    }
    function clear(field) {
      var wrap = field.closest('.field');
      wrap.classList.remove('is-bad');
      var err = $('.field__err', wrap);
      if (err) err.textContent = '';
    }

    $$('input, select, textarea', form).forEach(function (f) {
      f.addEventListener('input', function () { clear(f); });
      f.addEventListener('change', function () { clear(f); });
    });

    function validate() {
      var ok = true;
      var name = $('#f-name'), phone = $('#f-phone'), email = $('#f-email'), occ = $('#f-occasion');

      if (!name.value.trim()) { fail(name, 'Please tell us your name.'); ok = false; }
      var digits = phone.value.replace(/\D/g, '');
      if (digits.length < 9) { fail(phone, 'Please enter a contact number we can reach you on.'); ok = false; }
      if (email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) {
        fail(email, 'That email address looks incomplete.'); ok = false;
      }
      if (!occ.value) { fail(occ, 'Which occasion is it for?'); ok = false; }

      if (!ok) {
        var first = $('.field.is-bad input, .field.is-bad select', form);
        if (first) first.focus({ preventScroll: false });
      }
      return ok;
    }

    function compose() {
      var get = function (id) { var el = $(id); return el && el.value ? el.value.trim() : ''; };
      var lines = [
        'Hi Triple C Makeup Artistry!',
        '',
        'Name: ' + get('#f-name'),
        'Phone: ' + get('#f-phone')
      ];
      if (get('#f-email')) lines.push('Email: ' + get('#f-email'));
      lines.push('Occasion: ' + get('#f-occasion'));
      if (get('#f-date')) lines.push('Date: ' + get('#f-date'));
      if (get('#f-people')) lines.push('People: ' + get('#f-people'));
      if (get('#f-service')) lines.push('Looking for: ' + get('#f-service'));
      if (get('#f-msg')) { lines.push('', get('#f-msg')); }
      lines.push('', 'Could you please send me a quote and check your availability?');
      return lines.join('\n');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (note) { note.classList.remove('is-bad', 'is-good'); note.textContent = defaultNote; }

      if (!validate()) {
        if (note) { note.classList.add('is-bad'); note.textContent = 'Please check the highlighted fields above.'; }
        return;
      }

      var body = compose();
      var url;

      if (channel === 'email') {
        var subject = 'Booking enquiry — ' + ($('#f-occasion').value || 'Makeup') +
          ($('#f-date').value ? ' — ' + $('#f-date').value : '');
        url = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
        window.location.href = url;
        if (note) { note.classList.add('is-good'); note.textContent = 'Opening your mail app with the enquiry ready to send…'; }
      } else {
        url = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(body);
        window.open(url, '_blank', 'noopener');
        if (note) { note.classList.add('is-good'); note.textContent = 'Opening WhatsApp with your enquiry ready to send…'; }
      }
    });
  })();

  /* ---------------------------------------------------------
     Small niceties
     --------------------------------------------------------- */
  var yr = $('#yr');
  if (yr) yr.textContent = String(new Date().getFullYear());

  // anchor scrolling that accounts for the fixed header
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      var target = doc.querySelector(id);
      if (!target) return;
      e.preventDefault();
      var offset = parseInt(getComputedStyle(root).getPropertyValue('--nav-h'), 10) || 80;
      var top = target.getBoundingClientRect().top + window.scrollY - (target.id === 'home' ? 0 : offset - 8);
      window.scrollTo({ top: top, behavior: reduced ? 'auto' : 'smooth' });
    });
  });
})();
