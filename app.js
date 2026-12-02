/* Portfolio interactions: the game select, the picture viewers, the wear slider and the music player.
   Each one upgrades markup that already works without scripts. */
(function () {
  'use strict';

  var doc = document;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var roomy = window.matchMedia('(min-width: 52.01rem)');
  var saver = !!(navigator.connection && navigator.connection.saveData);

  function all(selector, root) {
    return Array.prototype.slice.call((root || doc).querySelectorAll(selector));
  }

  /* ---------- Game select: one panel open at a time ---------- */

  var panels = all('.panel');
  var selectInView = true;

  function film(panel, on) {
    var video = panel.querySelector('video');
    if (!video) return;
    if (on && selectInView && roomy.matches && !reduce.matches && !saver) {
      var started = video.play();
      if (started && started.then) {
        started.then(function () {
          if (panel.classList.contains('is-open')) panel.classList.add('is-playing');
          else video.pause();
        }).catch(function () { /* autoplay refused: the still stays */ });
      } else {
        panel.classList.add('is-playing');
      }
    } else {
      video.pause();
      if (!on) panel.classList.remove('is-playing');
    }
  }

  function openPanel(panel) {
    panels.forEach(function (p) {
      var isIt = p === panel;
      p.classList.toggle('is-open', isIt);
      p.querySelector('.pick').setAttribute('aria-expanded', isIt ? 'true' : 'false');
      film(p, isIt);
    });
  }

  panels.forEach(function (panel) {
    var title = panel.querySelector('h3');
    var more = panel.querySelector('.more');
    var pick = doc.createElement('button');
    var wait;
    pick.type = 'button';
    pick.className = 'pick';
    pick.textContent = title.textContent;
    if (more && more.id) pick.setAttribute('aria-controls', more.id);
    title.textContent = '';
    title.appendChild(pick);

    panel.addEventListener('focusin', function () { openPanel(panel); });
    panel.addEventListener('click', function () {
      if (!panel.classList.contains('is-open')) openPanel(panel);
    });
    panel.addEventListener('pointerenter', function (event) {
      if (event.pointerType !== 'mouse') return;
      wait = setTimeout(function () { openPanel(panel); }, 80);
    });
    panel.addEventListener('pointerleave', function () { clearTimeout(wait); });
  });

  if (panels.length) {
    openPanel(doc.querySelector('.panel[data-open]') || panels[0]);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        selectInView = entries[entries.length - 1].isIntersecting;
        var current = doc.querySelector('.panel.is-open');
        if (current) film(current, true);
      }, { threshold: 0.15 }).observe(doc.querySelector('.panels'));
    }
  }

  /* ---------- Picture viewers: the strip swaps pictures into the stage ---------- */

  all('[data-viewer]').forEach(function (viewer) {
    var stage = viewer.querySelector('.stage');
    var video = stage.querySelector('video');
    var still = stage.querySelector('img.still');
    var caption = viewer.querySelector('.cap');
    var thumbs = all('.thumb', viewer);

    thumbs.forEach(function (thumb) {
      thumb.addEventListener('click', function (event) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
        event.preventDefault();
        thumbs.forEach(function (other) {
          other.classList.toggle('is-on', other === thumb);
          if (other === thumb) other.setAttribute('aria-current', 'true');
          else other.removeAttribute('aria-current');
        });
        if (thumb.getAttribute('data-kind') === 'video') {
          still.hidden = true;
          video.hidden = false;
        } else {
          if (video) { video.pause(); video.hidden = true; }
          still.removeAttribute('width');
          still.removeAttribute('height');
          still.removeAttribute('loading');
          still.classList.toggle('contain', thumb.getAttribute('data-fit') === 'contain');
          stage.style.background = thumb.getAttribute('data-bg') || '';
          still.src = thumb.getAttribute('href');
          still.hidden = false;
        }
        caption.textContent = thumb.getAttribute('data-cap') || thumb.querySelector('img').alt;
      });
    });
  });

  /* ---------- Wear slider ---------- */

  var wear = doc.querySelector('.wear');
  if (wear) {
    var figures = all('.wear-stage figure', wear);
    var range = wear.querySelector('input[type="range"]');
    var stops = all('.wear-stops button', wear);
    var wearCaption = wear.querySelector('.wear-cap');
    var names = ['Factory New', 'Minimal Wear', 'Field-Tested', 'Well-Worn', 'Battle-Scarred'];
    var floats = ['0.00 to 0.07', '0.07 to 0.15', '0.15 to 0.38', '0.38 to 0.45', '0.45 to 1.00'];

    var setWear = function (index) {
      figures.forEach(function (figure, n) { figure.classList.toggle('is-on', n === index); });
      stops.forEach(function (button, n) { button.setAttribute('aria-pressed', n === index ? 'true' : 'false'); });
      range.value = index;
      range.style.setProperty('--fill', (index / (names.length - 1) * 100) + '%');
      range.setAttribute('aria-valuetext', names[index]);
      wearCaption.textContent = names[index] + ': wear ' + floats[index] + '. The renders are from the Workshop tools.';
    };

    range.addEventListener('input', function () { setWear(Number(range.value)); });
    stops.forEach(function (button, n) {
      button.addEventListener('click', function () { setWear(n); });
    });
    figures.forEach(function (figure) {
      var img = figure.querySelector('img');
      if (img) img.removeAttribute('loading');
    });
    setWear(0);
  }

  /* ---------- Music player ---------- */

  function clock(seconds) {
    seconds = Math.max(0, Math.floor(seconds || 0));
    var s = seconds % 60;
    return Math.floor(seconds / 60) + ':' + (s < 10 ? '0' : '') + s;
  }

  all('.track').forEach(function (track) {
    var audio = track.querySelector('audio');
    var name = track.querySelector('strong').textContent;
    var length = track.getAttribute('data-len') || '';

    var play = doc.createElement('button');
    play.type = 'button';
    play.className = 'play';
    play.setAttribute('aria-label', 'Play ' + name);

    var time = doc.createElement('span');
    time.className = 'time';
    time.textContent = length;

    var seek = doc.createElement('input');
    seek.type = 'range';
    seek.className = 'seek';
    seek.min = 0; seek.max = 1000; seek.step = 1; seek.value = 0;
    seek.disabled = true;
    seek.setAttribute('aria-label', 'Position in ' + name);

    audio.removeAttribute('controls');
    track.insertBefore(play, track.firstChild);
    track.appendChild(time);
    track.appendChild(seek);

    function paint() {
      var total = isFinite(audio.duration) ? audio.duration : 0;
      var part = total ? audio.currentTime / total : 0;
      seek.value = Math.round(part * 1000);
      seek.style.setProperty('--fill', (part * 100) + '%');
      seek.setAttribute('aria-valuetext', clock(audio.currentTime) + ' of ' + (total ? clock(total) : length));
      time.textContent = audio.currentTime > 0 || !audio.paused
        ? clock(audio.currentTime) + ' / ' + (total ? clock(total) : length)
        : length;
    }

    play.addEventListener('click', function () {
      if (audio.paused) audio.play(); else audio.pause();
    });
    audio.addEventListener('play', function () {
      track.classList.add('is-playing');
      play.setAttribute('aria-label', 'Pause ' + name);
    });
    audio.addEventListener('pause', function () {
      track.classList.remove('is-playing');
      play.setAttribute('aria-label', 'Play ' + name);
    });
    audio.addEventListener('loadedmetadata', function () { seek.disabled = false; paint(); });
    audio.addEventListener('timeupdate', paint);
    audio.addEventListener('ended', function () { audio.currentTime = 0; paint(); });
    seek.addEventListener('input', function () {
      if (!isFinite(audio.duration)) return;
      audio.currentTime = seek.value / 1000 * audio.duration;
      paint();
    });
  });

  /* ---------- Only one thing makes sound at a time ---------- */

  var players = all('audio, video[controls]');
  players.forEach(function (player) {
    player.addEventListener('play', function () {
      players.forEach(function (other) { if (other !== player) other.pause(); });
    });
  });

  /* ---------- The bar at the top marks where you are ---------- */

  var jump = doc.querySelector('.jump');
  var links = all('.jump a');
  if (jump && links.length && 'IntersectionObserver' in window) {
    var current = null;
    var mark = function () {
      links.forEach(function (link) {
        if (link.getAttribute('href') === '#' + current) {
          link.setAttribute('aria-current', 'true');
          if (jump.scrollWidth > jump.clientWidth) jump.scrollLeft = Math.max(0, link.offsetLeft - jump.offsetLeft - 16);
        } else {
          link.removeAttribute('aria-current');
        }
      });
    };
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) current = entry.target.id;
        else if (current === entry.target.id) current = null;
      });
      mark();
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (link) {
      var section = doc.getElementById(link.getAttribute('href').slice(1));
      if (section) spy.observe(section);
    });
  }
})();
