(function () {
  var AR = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  function num(n) { return String(n).split('').map(function (d) { return AR[+d]; }).join(''); }

  var LINES = [
    'أول مرة شفتك، ضحكت من غير سبب.',
    'إنتي الوحيدة اللي بتسألي «إنت فين؟» وإنتي عارفة.',
    'صوتك وهو بيقول اسمي بيحلّ أي يوم وحش.',
    'بتفتكري تفاصيل قلتها مرة واحدة.',
    'بتعتذري لما تغلطي، وده أندر حاجة.',
    'بتفرحي ليا أكتر مني.',
    'بتسمعيني وأنا بتكلم في نفس الموضوع للمرة الخامسة.',
    'بتخافي عليّا من حاجات أنا مش خايف منها.',
    'بتضحكي على نفس النكتة كل مرة.',
    'وبتختاريني، كل يوم، من غير ما حد يطلب منك.'
  ];

  var game = document.getElementById('game');
  var field = document.getElementById('field');
  var basket = document.getElementById('basket');
  var scoreEl = document.getElementById('score');
  var timeEl = document.getElementById('time');
  var bar = document.getElementById('bar');
  var startOv = document.getElementById('start');
  var resultOv = document.getElementById('result');
  var rtitle = document.getElementById('rtitle');
  var rtext = document.getElementById('rtext');
  var linesUl = document.getElementById('lines');
  var win = document.getElementById('win');
  var tip = document.getElementById('tip');

  var DURATION = 25;
  var TARGET = 10;

  var running = false;
  var score = 0;
  var bx = 0;                 /* مركز السلة */
  var hearts = [];
  var lastT = 0;
  var timeLeft = DURATION;
  var spawnAcc = 0;
  var raf = null;
  var keys = {};

  function fieldW() { return field.clientWidth; }
  function fieldH() { return field.clientHeight; }
  function basketW() { return basket.offsetWidth; }

  function placeBasket(x) {
    var w = fieldW(), bw = basketW();
    var half = bw / 2;
    bx = Math.max(half + 2, Math.min(w - half - 2, x));
    basket.style.transform = 'translateX(' + (bx - w / 2) + 'px)';
  }

  function spawn() {
    var el = document.createElement('div');
    el.className = 'heart' + (Math.random() < 0.22 ? ' bad' : '');
    var x = 16 + Math.random() * (fieldW() - 52);
    el.style.transform = 'translate(' + x + 'px,' + (-30) + 'px)';
    field.appendChild(el);
    hearts.push({ el: el, x: x, y: -30, v: 95 + Math.random() * 70, bad: el.classList.contains('bad') });
  }

  function addLine(i) {
    if (linesUl.children.length > i) return;
    var li = document.createElement('li');
    li.textContent = LINES[i];
    linesUl.appendChild(li);
  }

  function hit(h) {
    score += h.bad ? -1 : 1;
    if (score < 0) score = 0;
    scoreEl.textContent = num(score);
    if (!h.bad) addLine(score - 1);
    if (!h.bad && score >= TARGET && running) finish(true);
  }

  function step(t) {
    if (!running) return;
    if (!lastT) lastT = t;
    var dt = Math.min(0.05, (t - lastT) / 1000);
    lastT = t;

    timeLeft -= dt;
    if (timeLeft <= 0) { timeLeft = 0; finish(false); return; }
    timeEl.textContent = num(Math.ceil(timeLeft));
    bar.style.width = (timeLeft / DURATION * 100) + '%';

    spawnAcc += dt;
    var gap = 0.62 - (DURATION - timeLeft) * 0.012;
    if (gap < 0.34) gap = 0.34;
    if (spawnAcc >= gap) { spawnAcc = 0; spawn(); }

    var bw = basketW(), catchY = fieldH() - 52;
    for (var i = hearts.length - 1; i >= 0; i--) {
      var h = hearts[i];
      h.y += h.v * dt;
      h.el.style.transform = 'translate(' + h.x + 'px,' + h.y + 'px)';
      var cx = h.x + 13;
      if (h.y + 26 >= catchY && h.y < catchY + 30 && Math.abs(cx - bx) < bw / 2 + 6) {
        field.removeChild(h.el);
        hearts.splice(i, 1);
        hit(h);
        if (!running) return;
        continue;
      }
      if (h.y > fieldH() + 30) {
        field.removeChild(h.el);
        hearts.splice(i, 1);
      }
    }
    raf = requestAnimationFrame(step);
  }

  function reset() {
    running = false;
    cancelAnimationFrame(raf);
    hearts.forEach(function (h) { if (h.el.parentNode) h.el.parentNode.removeChild(h.el); });
    hearts = [];
    score = 0; scoreEl.textContent = num(0);
    timeLeft = DURATION; timeEl.textContent = num(DURATION);
    bar.style.width = '100%';
    lastT = 0; spawnAcc = 0;
    placeBasket(fieldW() / 2);
    linesUl.innerHTML = '';
    win.hidden = true;
    resultOv.hidden = true;
    startOv.hidden = false;
  }

  function start() {
    reset();
    startOv.hidden = true;
    running = true;
    lastT = 0;
    raf = requestAnimationFrame(step);
  }

  function finish(won) {
    running = false;
    cancelAnimationFrame(raf);
    rtitle.textContent = won ? 'كسبتي!' : 'خلص الوقت';
    rtext.textContent = won
      ? 'جمعتي ' + num(score) + ' قلوب. تحت اللعبة في حاجة مستنياكي.'
      : 'جمعتي ' + num(score) + ' من ' + num(TARGET) + '. عادي، الهدية مش مربوطة باللعبة.';
    resultOv.hidden = false;
    if (won) {
      win.hidden = false;
      tip.textContent = 'الأسطر اللي جمعتها:';
      setTimeout(function () { win.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 400);
    }
  }

  /* تحريك السلة */
  function pointerTo(e) {
    var r = field.getBoundingClientRect();
    var x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
    placeBasket(x);
  }
  field.addEventListener('touchstart', function (e) { pointerTo(e); }, { passive: true });
  field.addEventListener('touchmove', function (e) { pointerTo(e); }, { passive: true });
  field.addEventListener('mousemove', function (e) { if (running) pointerTo(e); });
  field.addEventListener('mousedown', function (e) { pointerTo(e); });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      placeBasket(bx + (e.key === 'ArrowLeft' ? -26 : 26));
    }
  });

  document.getElementById('go').addEventListener('click', start);
  document.getElementById('again').addEventListener('click', start);

  window.addEventListener('resize', function () { placeBasket(bx); });

  placeBasket(fieldW() / 2);
  setTimeout(function () { placeBasket(fieldW() / 2); }, 60);

  /* الأغنية */
  var audio = document.getElementById('audio');
  var player = document.getElementById('player');
  var plabel = document.getElementById('plabel');
  player.addEventListener('click', function () {
    if (audio.paused) {
      audio.play().then(function () {
        player.setAttribute('aria-pressed', 'true');
        plabel.textContent = 'اقفل الأغنية';
      }).catch(function () {});
    } else {
      audio.pause();
      player.setAttribute('aria-pressed', 'false');
      plabel.textContent = 'شغّل الأغنية';
    }
  });
})();
