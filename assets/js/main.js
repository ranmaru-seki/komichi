(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 文字サイズ切替 */
  var sizeButtons = document.querySelectorAll('.fontsize button');
  function setSize(size) {
    root.setAttribute('data-size', size);
    sizeButtons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.size === size));
    });
    try { localStorage.setItem('komichi-size', size); } catch (e) {}
    requestAnimationFrame(layoutAll);
  }
  try {
    var saved = localStorage.getItem('komichi-size');
    if (saved) setSize(saved);
  } catch (e) {}
  sizeButtons.forEach(function (b) {
    b.addEventListener('click', function () { setSize(b.dataset.size); });
  });

  /* 一日の流れ：スクロールで伸びる道 */
  var wrap = document.querySelector('.flow-wrap');
  var flowSvg = wrap && wrap.querySelector('.flow__path');
  var base = flowSvg && flowSvg.querySelector('.flow__path-base');
  var draw = flowSvg && flowSvg.querySelector('.flow__path-draw');
  var flowLen = 0;

  function layoutFlow() {
    if (!wrap) return;
    var w = wrap.getBoundingClientRect();
    var items = wrap.querySelectorAll('.flow__item');
    var pts = [];
    items.forEach(function (li) {
      var r = li.getBoundingClientRect();
      var cs = getComputedStyle(li, '::before');
      var x = parseFloat(cs.left) + parseFloat(cs.width) / 2;
      var y = r.top - w.top + parseFloat(cs.top) + parseFloat(cs.height) / 2;
      pts.push([x, y]);
    });
    if (!pts.length) return;
    var last = items[items.length - 1].getBoundingClientRect();
    flowSvg.setAttribute('viewBox', '0 0 ' + w.width + ' ' + w.height);
    flowSvg.style.width = w.width + 'px';
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i];
      var sway = (i % 2 ? 1 : -1) * 14;
      var dy = b[1] - a[1];
      d += ' C ' + (a[0] + sway) + ' ' + (a[1] + dy * 0.35) + ', ' + (b[0] + sway) + ' ' + (b[1] - dy * 0.35) + ', ' + b[0] + ' ' + b[1];
    }
    base.setAttribute('d', d);
    draw.setAttribute('d', d);
    flowLen = draw.getTotalLength();
    draw.style.strokeDasharray = flowLen;
    updateFlow();
  }

  function updateFlow() {
    if (!wrap || !flowLen) return;
    if (reduce) { draw.style.strokeDashoffset = 0; return; }
    var r = wrap.getBoundingClientRect();
    var vh = window.innerHeight;
    var progress = (vh * 0.6 - r.top) / r.height;
    progress = Math.max(0, Math.min(1, progress));
    draw.style.strokeDashoffset = flowLen * (1 - progress);
  }

  /* 教室：曜日で絞り込み */
  var dayButtons = document.querySelectorAll('.classes__filter button');
  var classItems = document.querySelectorAll('.class-item');
  var emptyMsg = document.querySelector('.classes__empty');
  dayButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var day = btn.dataset.day;
      dayButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      var count = 0;
      classItems.forEach(function (item) {
        var show = day === 'all' || item.dataset.days.split(' ').indexOf(day) !== -1;
        item.hidden = !show;
        item.classList.remove('is-shown');
        if (show) { void item.offsetWidth; item.classList.add('is-shown'); count++; }
      });
      if (emptyMsg) emptyMsg.hidden = count > 0;
    });
  });

  function layoutAll() { layoutFlow(); }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { updateFlow(); ticking = false; });
  }, { passive: true });
  window.addEventListener('resize', layoutAll);

  function start() { layoutAll(); }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(start);
  } else {
    window.addEventListener('load', start);
  }
})();
