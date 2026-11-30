/**
 * مصنع العملات — ملف مستقل
 */
(function (global) {
  var win = null;
  var coins = [];
  var view = 'home'; // home | create | detail
  var draft = null;
  var active = null;
  var gameStart = Date.now();

  function el(t, c, h) {
    var n = document.createElement(t);
    if (c) n.className = c;
    if (h != null) n.innerHTML = h;
    return n;
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function $(id, root) { return (root || document).getElementById(id); }

  function load() {
    try {
      var r = localStorage.getItem('wd_coins');
      if (r) coins = JSON.parse(r);
    } catch (e) { coins = []; }
  }
  function save() {
    try { localStorage.setItem('wd_coins', JSON.stringify(coins)); } catch (e) {}
    global.__WD_COINS = coins;
  }

  // 1 دقيقة حقيقية = 1 ساعة لعبة
  function gameHours() {
    return (Date.now() - gameStart) / 60000;
  }

  function open() {
    load();
    if (win) { win.style.display = 'flex';
    if (global.WinDesk && global.WinDesk.enterApp) global.WinDesk.enterApp();
    win.style.left = '0';
    win.style.top = '0';
    win.style.width = '100%';
    win.style.height = '100%';
    win.style.transform = 'none';
    win.style.right = '0';
    win.style.bottom = '0'; bring(); render(); return; }
    win = el('div', 'win-window cf-win');
    win.innerHTML =
      '<div class="win-titlebar" id="cfTitle">' +
      '  <span class="win-title">مصنع العملات</span>' +
      '  <button type="button" class="win-close" id="cfClose">✕</button>' +
      '</div>' +
      '<div class="win-body" id="cfBody"></div>';
    document.getElementById('desktop').appendChild(win);
    if (global.WinDesk && global.WinDesk.enterApp) global.WinDesk.enterApp();
    win.style.left = '0';
    win.style.top = '0';
    win.style.width = '100%';
    win.style.height = '100%';
    win.style.transform = 'none';
    win.style.right = '0';
    win.style.bottom = '0';
    $('cfClose').onclick = function () { win.style.display = 'none'; if (global.WinDesk && global.WinDesk.exitApp) global.WinDesk.exitApp(); };
    drag(win, $('cfTitle'));
    bring();
    view = 'home';
    render();
  }

  function bring() {
    document.querySelectorAll('.win-window').forEach(function (w) { w.style.zIndex = '50'; });
    win.style.zIndex = '65';
  }

  function drag(box, handle) {
    var ox, oy, on = false;
    handle.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      on = true; ox = e.clientX - box.offsetLeft; oy = e.clientY - box.offsetTop;
      try { handle.setPointerCapture(e.pointerId); } catch (err) {}
      bring();
    });
    handle.addEventListener('pointermove', function (e) {
      if (!on) return;
      box.style.left = Math.max(0, e.clientX - ox) + 'px';
      box.style.top = Math.max(0, e.clientY - oy) + 'px';
      box.style.transform = 'none';
    });
    handle.addEventListener('pointerup', function () { on = false; });
  }

  function render() {
    var body = $('cfBody');
    if (!body) return;
    if (view === 'home') renderHome(body);
    else if (view === 'create') renderCreate(body);
    else if (view === 'detail') renderDetail(body);
  }

  function renderHome(body) {
    body.className = 'win-body cf-home';
    body.innerHTML = '';
    var top = el('div', 'cf-top');
    var add = el('button', 'cf-new-btn');
    add.type = 'button';
    add.textContent = 'عمله جديده +';
    add.onclick = function () {
      draft = {
        name: '', short: '', edge: 'none', face: 'rock',
        wear: { laser: false, crown: false, chain: false },
        color: 'gold'
      };
      view = 'create';
      render();
    };
    top.appendChild(add);
    body.appendChild(top);

    if (!coins.length) {
      body.appendChild(el('div', 'cf-empty', 'لا توجد عملات بعد — اصنع عملة جديدة'));
      return;
    }
    var list = el('div', 'cf-list');
    coins.forEach(function (c) {
      var card = el('button', 'cf-card');
      card.type = 'button';
      card.innerHTML =
        '<div class="cf-mini">' + coinSVG(c, 36) + '</div>' +
        '<div class="cf-card-info"><b>' + esc(c.name) + '</b><span>' + esc(c.short) + ' · حاملين: ' + (c.holders | 0) + '</span></div>';
      card.onclick = function () { active = c; view = 'detail'; render(); };
      list.appendChild(card);
    });
    body.appendChild(list);
  }

  function lettersOnly(s) {
    return String(s).replace(/[^a-zA-Z\u0600-\u06FF]/g, '');
  }

  function shortValid(name, short) {
    name = lettersOnly(name).toLowerCase();
    short = lettersOnly(short).toLowerCase();
    if (short.length < 3 || short.length > 5) return false;
    for (var i = 0; i < short.length; i++) {
      if (name.indexOf(short[i]) < 0) return false;
    }
    return true;
  }

  function renderCreate(body) {
    body.className = 'win-body cf-create';
    body.innerHTML = '';
    body.appendChild(el('div', 'cf-title', 'اصنع عملتك الجديده'));

    var row = el('div', 'cf-name-row');
    var nameWrap = el('div', 'cf-name-wrap');
    nameWrap.innerHTML = '<label>اسم العملة (6–7 أحرف)</label>';
    var nameIn = el('input', 'cf-input');
    nameIn.type = 'text';
    nameIn.maxLength = 7;
    nameIn.placeholder = 'مثلاً Crypto';
    nameIn.value = draft.name || '';
    nameIn.oninput = function () {
      draft.name = nameIn.value;
      refreshPreview();
    };
    nameWrap.appendChild(nameIn);
    row.appendChild(nameWrap);

    var prev = el('div', 'cf-preview-box');
    prev.id = 'cfPreview';
    prev.innerHTML = coinSVG(draft, 64);
    row.appendChild(prev);
    body.appendChild(row);

    var shortWrap = el('div', 'cf-short-wrap');
    shortWrap.innerHTML = '<label>اختصار لعملتك (3–5 من أحرف الاسم)</label>';
    var shortIn = el('input', 'cf-input sm');
    shortIn.type = 'text';
    shortIn.maxLength = 5;
    shortIn.placeholder = 'مثلاً CPO';
    shortIn.value = draft.short || '';
    shortIn.oninput = function () { draft.short = shortIn.value; };
    shortWrap.appendChild(shortIn);
    body.appendChild(shortWrap);

    // حواف
    body.appendChild(el('div', 'cf-sec', 'تفاصيل الأطراف'));
    var edges = el('div', 'cf-chips');
    [['none', 'بدون'], ['circles', 'دوائر'], ['stars', 'النجوم'], ['rings', 'خطوط دائريه']].forEach(function (x) {
      var b = el('button', 'cf-chip' + (draft.edge === x[0] ? ' on' : ''));
      b.type = 'button'; b.textContent = x[1];
      b.onclick = function () { draft.edge = x[0]; render(); };
      edges.appendChild(b);
    });
    body.appendChild(edges);

    // شخصية
    body.appendChild(el('div', 'cf-sec', 'الشخصيه'));
    var faces = el('div', 'cf-chips');
    [
      ['dog', 'كلب'], ['rock', 'صخره'], ['alien', 'كائن فضائي'],
      ['human', 'بشري'], ['cat', 'قطة'], ['rocket', 'صاروخ']
    ].forEach(function (x) {
      var b = el('button', 'cf-chip' + (draft.face === x[0] ? ' on' : ''));
      b.type = 'button'; b.textContent = x[1];
      b.onclick = function () { draft.face = x[0]; render(); };
      faces.appendChild(b);
    });
    body.appendChild(faces);

    // لبس
    body.appendChild(el('div', 'cf-sec', 'اللبس'));
    var wear = el('div', 'cf-chips');
    [
      ['laser', 'عيون ليزر'], ['crown', 'تاج'], ['chain', 'سلسة فضه']
    ].forEach(function (x) {
      var b = el('button', 'cf-chip' + (draft.wear[x[0]] ? ' on' : ''));
      b.type = 'button'; b.textContent = x[1];
      b.onclick = function () { draft.wear[x[0]] = !draft.wear[x[0]]; render(); };
      wear.appendChild(b);
    });
    body.appendChild(wear);

    // لون
    body.appendChild(el('div', 'cf-sec', 'لون العمله'));
    var colors = el('div', 'cf-chips');
    [
      ['black', 'اسود'], ['green', 'اخضر'], ['gold', 'اصفر ذهبي'],
      ['red', 'احمر'], ['gray', 'رمادي'], ['silver', 'فضي'], ['orange', 'برتقالي']
    ].forEach(function (x) {
      var b = el('button', 'cf-chip' + (draft.color === x[0] ? ' on' : ''));
      b.type = 'button'; b.textContent = x[1];
      b.onclick = function () { draft.color = x[0]; render(); };
      colors.appendChild(b);
    });
    body.appendChild(colors);

    function refreshPreview() {
      var box = $('cfPreview');
      if (box) box.innerHTML = coinSVG(draft, 64);
    }

    var nav = el('div', 'rbx-nav');
    var back = el('button', 'rbx-sec');
    back.type = 'button'; back.textContent = 'رجوع';
    back.onclick = function () { view = 'home'; render(); };
    var create = el('button', 'rbx-create-btn');
    create.type = 'button'; create.textContent = 'الانشاء';
    create.onclick = function () {
      var name = lettersOnly(draft.name);
      var short = lettersOnly(draft.short).toUpperCase();
      if (name.length < 6 || name.length > 7) {
        alert('اسم العملة من 6 إلى 7 أحرف');
        return;
      }
      if (!shortValid(name, short)) {
        alert('الاختصار 3–5 أحرف ويجب أن تكون من أحرف الاسم فقط');
        return;
      }
      var coin = {
        id: 'c' + Date.now(),
        name: name,
        short: short,
        edge: draft.edge,
        face: draft.face,
        wear: Object.assign({}, draft.wear),
        color: draft.color,
        holders: 10 + ((Math.random() * 20) | 0),
        lastAdGameHour: -999,
        createdAt: Date.now()
      };
      coins.push(coin);
      save();
      active = coin;
      view = 'detail';
      render();
    };
    nav.appendChild(back);
    nav.appendChild(create);
    body.appendChild(nav);

    // re-bind preview after full render
    setTimeout(refreshPreview, 0);
  }

  function colorHex(c) {
    return {
      black: '#222', green: '#2e7d32', gold: '#f5d76e', red: '#c62828',
      gray: '#9e9e9e', silver: '#e0e0e0', orange: '#ef6c00'
    }[c] || '#f5d76e';
  }

  function coinSVG(c, size) {
    var fill = colorHex(c.color || 'gold');
    var shine = c.color === 'silver' ? '<ellipse cx="26" cy="24" rx="10" ry="6" fill="rgba(255,255,255,0.55)"/>' : '';
    var edge = '';
    if (c.edge === 'circles') {
      edge = '<circle cx="16" cy="16" r="3" fill="none" stroke="#fff" stroke-width="1.2" opacity="0.7"/>' +
        '<circle cx="48" cy="16" r="3" fill="none" stroke="#fff" stroke-width="1.2" opacity="0.7"/>' +
        '<circle cx="16" cy="48" r="3" fill="none" stroke="#fff" stroke-width="1.2" opacity="0.7"/>' +
        '<circle cx="48" cy="48" r="3" fill="none" stroke="#fff" stroke-width="1.2" opacity="0.7"/>';
    } else if (c.edge === 'stars') {
      edge = '<text x="12" y="18" font-size="8" fill="#fff">★</text><text x="46" y="18" font-size="8" fill="#fff">★</text>' +
        '<text x="12" y="52" font-size="8" fill="#fff">★</text><text x="46" y="52" font-size="8" fill="#fff">★</text>';
    } else if (c.edge === 'rings') {
      edge = '<circle cx="32" cy="32" r="26" fill="none" stroke="#fff" stroke-width="1" opacity="0.4"/>' +
        '<circle cx="32" cy="32" r="22" fill="none" stroke="#fff" stroke-width="1" opacity="0.35"/>';
    }

    var face = faceSVG(c.face || 'rock', c.wear || {});
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 64 64">' +
      '<rect width="64" height="64" fill="#fff"/>' +
      '<circle cx="32" cy="32" r="28" fill="' + fill + '" stroke="#333" stroke-width="2"/>' +
      shine + edge + face +
      '</svg>';
  }

  function faceSVG(face, wear) {
    var eyeFill = wear.laser ? '#ff1744' : '#111';
    var eye = function (x, y) {
      if (wear.laser) {
        return '<circle cx="' + x + '" cy="' + y + '" r="3" fill="' + eyeFill + '"/>' +
          '<line x1="' + x + '" y1="' + (y + 3) + '" x2="' + x + '" y2="' + (y + 12) + '" stroke="#ff1744" stroke-width="2"/>';
      }
      return '<circle cx="' + x + '" cy="' + y + '" r="2.5" fill="' + eyeFill + '"/>';
    };
    var crown = wear.crown ? '<path d="M22 14 l4 6 6-8 6 8 4-6 v8 H22 z" fill="#ffd54f" stroke="#b8860b" stroke-width="1"/>' : '';
    var chain = wear.chain ? '<path d="M24 42 q8 6 16 0" fill="none" stroke="#c0c0c0" stroke-width="2"/>' +
      '<circle cx="32" cy="46" r="2" fill="#ddd"/>' : '';

    var body = '';
    if (face === 'rock') {
      body = '<ellipse cx="32" cy="34" rx="12" ry="10" fill="#8d6e63"/>' + eye(27, 32) + eye(37, 32);
    } else if (face === 'dog') {
      body = '<ellipse cx="32" cy="36" rx="11" ry="9" fill="#a1887f"/>' +
        '<ellipse cx="22" cy="28" rx="4" ry="5" fill="#8d6e63"/><ellipse cx="42" cy="28" rx="4" ry="5" fill="#8d6e63"/>' +
        eye(28, 34) + eye(36, 34);
    } else if (face === 'cat') {
      body = '<ellipse cx="32" cy="36" rx="11" ry="9" fill="#ffb74d"/>' +
        '<path d="M22 28 l4 8 h-6 z" fill="#ffb74d"/><path d="M42 28 l-4 8 h6 z" fill="#ffb74d"/>' +
        eye(28, 34) + eye(36, 34);
    } else if (face === 'alien') {
      body = '<ellipse cx="32" cy="34" rx="13" ry="11" fill="#81c784"/>' +
        '<ellipse cx="26" cy="32" rx="4" ry="5" fill="' + eyeFill + '"/><ellipse cx="38" cy="32" rx="4" ry="5" fill="' + eyeFill + '"/>';
    } else if (face === 'human') {
      body = '<circle cx="32" cy="34" r="11" fill="#f5cba7"/>' + eye(27, 32) + eye(37, 32) +
        '<path d="M27 40 q5 3 10 0" fill="none" stroke="#c0392b" stroke-width="1.2"/>';
    } else if (face === 'rocket') {
      body = '<rect x="26" y="22" width="12" height="22" rx="4" fill="#90a4ae"/>' +
        '<path d="M26 22 h12 l-6 -8 z" fill="#ef5350"/>' +
        eye(29, 32) + eye(35, 32) +
        '<path d="M26 44 l-4 6 h6 z" fill="#ff9800"/><path d="M38 44 l4 6 h-6 z" fill="#ff9800"/>';
    }
    return crown + body + chain;
  }

  function renderDetail(body) {
    var c = active;
    if (!c) { view = 'home'; render(); return; }
    body.className = 'win-body cf-detail';
    body.innerHTML = '';

    var head = el('div', 'cf-detail-head');
    head.innerHTML =
      '<div class="cf-detail-name">' + esc(c.name) + '</div>' +
      '<div class="cf-detail-sub">' + esc(c.short) + ' · حاملين: <b id="cfHolders">' + (c.holders | 0) + '</b></div>';
    body.appendChild(head);

    var art = el('div', 'cf-detail-art');
    art.innerHTML = coinSVG(c, 96);
    body.appendChild(art);

    // إعلان
    var ad = el('div', 'cf-action');
    ad.innerHTML = '<div class="cf-action-t">اعلان</div><div class="cf-action-p">50,000$</div>';
    var adBtn = el('button', 'cf-action-btn');
    adBtn.type = 'button';
    adBtn.textContent = 'ادفع';
    adBtn.onclick = function () {
      var gh = gameHours();
      if (gh - (c.lastAdGameHour || -999) < 5) {
        var left = (5 - (gh - c.lastAdGameHour)).toFixed(1);
        alert('انتظر ' + left + ' ساعة داخل اللعبة (كل دقيقة حقيقية = ساعة)');
        return;
      }
      var bal = global.WinDesk && global.WinDesk.getBalance ? global.WinDesk.getBalance() : 0;
      if (bal < 50000) { alert('رصيد غير كافٍ (يلزم 50,000$)'); return; }
      global.WinDesk.setBalance(bal - 50000);
      c.holders = Math.floor((c.holders || 0) * 1.75);
      c.lastAdGameHour = gh;
      save();
      render();
    };
    ad.appendChild(adBtn);
    body.appendChild(ad);

    // بث
    var live = el('div', 'cf-action');
    live.innerHTML = '<div class="cf-action-t">بث مباشر</div>';
    var liveBtn = el('button', 'cf-action-btn');
    liveBtn.type = 'button';
    liveBtn.textContent = 'افعل';
    liveBtn.onclick = function () { openLiveQuiz(c); };
    live.appendChild(liveBtn);
    body.appendChild(live);

    var nav = el('div', 'rbx-nav');
    var back = el('button', 'rbx-sec');
    back.type = 'button'; back.textContent = 'رجوع';
    back.onclick = function () { view = 'home'; render(); };
    nav.appendChild(back);
    body.appendChild(nav);
  }

  function openLiveQuiz(coin) {
    var overlay = el('div', 'rbx-modal');
    var card = el('div', 'rbx-modal-card');
    overlay.appendChild(card);
    $('cfBody').appendChild(overlay);

    var qs = [
      {
        q: 'لماذا عملتك مميزة؟',
        a: ['شكلها فريد', 'اسمها قوي', 'مجتمعها']
      },
      {
        q: 'كيف تجذب حاملين جدد؟',
        a: ['محتوى مضحك', 'شروحات بسيطة', 'مسابقات']
      },
      {
        q: 'ماذا تقول في نهاية البث؟',
        a: ['اشتركوا', 'شكراً للحضور', 'إلى اللقاء']
      }
    ];
    var step = 0;

    function show() {
      card.innerHTML = '<h3>بث مباشر</h3><p class="rbx-q">' + esc(qs[step].q) + ' (' + (step + 1) + '/3)</p>';
      qs[step].a.forEach(function (ans) {
        var b = el('button', 'rbx-chip block');
        b.type = 'button';
        b.textContent = ans;
        b.onclick = function () {
          step++;
          if (step >= 3) {
            coin.holders = Math.floor((coin.holders || 0) * 1.2);
            save();
            overlay.remove();
            render();
            return;
          }
          show();
        };
        card.appendChild(b);
      });
    }
    show();
  }

  global.CoinFactory = {
    open: open,
    getCoins: function () { load(); return coins.slice(); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
