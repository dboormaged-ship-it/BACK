/**
 * استديو روبلوكس — ملف مستقل
 */
(function (global) {
  var maps = [];
  var win = null;
  var view = 'home'; // home | create | develop | publish
  var draft = null;
  var activeMap = null;
  var playerTimer = null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function load() {
    try {
      var raw = localStorage.getItem('wd_rbx_maps');
      if (raw) maps = JSON.parse(raw);
    } catch (e) { maps = []; }
  }
  function save() {
    try { localStorage.setItem('wd_rbx_maps', JSON.stringify(maps)); } catch (e) {}
  }

  function openWindow() {
    load();
    if (win) { win.style.display = 'flex';
    if (global.WinDesk && global.WinDesk.enterApp) global.WinDesk.enterApp();
    win.style.left = '0';
    win.style.top = '0';
    win.style.width = '100%';
    win.style.height = '100%';
    win.style.transform = 'none';
    win.style.right = '0';
    win.style.bottom = '0'; bringFront(); render(); return; }
    win = el('div', 'win-window rbx-win');
    win.innerHTML =
      '<div class="win-titlebar" id="rbxTitle">' +
      '  <span class="win-title">استديو روبلوكس</span>' +
      '  <button type="button" class="win-close" id="rbxClose">✕</button>' +
      '</div>' +
      '<div class="win-body" id="rbxBody"></div>';
    document.getElementById('desktop').appendChild(win);
    if (global.WinDesk && global.WinDesk.enterApp) global.WinDesk.enterApp();
    win.style.left = '0';
    win.style.top = '0';
    win.style.width = '100%';
    win.style.height = '100%';
    win.style.transform = 'none';
    win.style.right = '0';
    win.style.bottom = '0';
    $('#rbxClose', win).onclick = function () { win.style.display = 'none'; if (global.WinDesk && global.WinDesk.exitApp) global.WinDesk.exitApp(); stopPlayers(); };
    makeDrag(win, $('#rbxTitle', win));
    bringFront();
    view = 'home';
    render();
  }

  function bringFront() {
    document.querySelectorAll('.win-window').forEach(function (w) { w.style.zIndex = '50'; });
    if (win) win.style.zIndex = '60';
  }

  function makeDrag(box, handle) {
    var ox = 0, oy = 0, dragging = false;
    handle.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      dragging = true;
      ox = e.clientX - box.offsetLeft;
      oy = e.clientY - box.offsetTop;
      try { handle.setPointerCapture(e.pointerId); } catch (err) {}
      bringFront();
    });
    handle.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      box.style.left = Math.max(0, e.clientX - ox) + 'px';
      box.style.top = Math.max(0, e.clientY - oy) + 'px';
      box.style.transform = 'none';
    });
    handle.addEventListener('pointerup', function () { dragging = false; });
  }

  function stopPlayers() {
    if (playerTimer) { clearInterval(playerTimer); playerTimer = null; }
  }

  function startPlayers(map) {
    stopPlayers();
    if (!map.published) return;
    playerTimer = setInterval(function () {
      var base = map.basePlayers || 10;
      var hour = new Date().getHours();
      var boom = (hour >= 16 && hour <= 23) ? 1.4 : (hour >= 9 && hour <= 15) ? 1.1 : 0.7;
      var ad = 1 + Math.min(5, (map.adSpend || 0) / 5000);
      var quality = 0.5 + (map.devProgress || 0) / 200;
      var iconMul = map.iconStyle === 'strong' ? 1.35 : map.iconStyle === 'ai' ? 1.1 : 1;
      var target = Math.floor(base * boom * ad * quality * iconMul * (0.85 + Math.random() * 0.3));
      map.players = Math.max(0, target + ((Math.random() * 11) | 0) - 5);
      map.peak = Math.max(map.peak || 0, map.players);
      map.visits = (map.visits || 0) + Math.max(0, ((Math.random() * 4) | 0));
      // تاريخ السهم
      if (!map.history) map.history = [];
      map.history.push(map.players);
      if (map.history.length > 24) map.history.shift();
      // ربح يروح للحساب مباشرة
      var earn = (map.players * 0.015) * (1 + Math.log10(1 + (map.adSpend || 0)) * 0.35);
      earn = Math.round(earn * 100) / 100;
      map.profit = Math.round(((map.profit || 0) + earn) * 100) / 100;
      map.sessionEarn = Math.round(((map.sessionEarn || 0) + earn) * 100) / 100;
      if (earn > 0 && global.WinDesk && global.WinDesk.getBalance && global.WinDesk.setBalance) {
        global.WinDesk.setBalance(global.WinDesk.getBalance() + earn);
      }
      save();
      if (view === 'home' || view === 'stats') render();
    }, 2500);
  }

  function render() {
    var body = $('#rbxBody', win);
    if (!body) return;
    if (view === 'home') renderHome(body);
    else if (view === 'create') renderCreate(body);
    else if (view === 'develop') renderDevelop(body);
    else if (view === 'publish') renderPublish(body);
    else if (view === 'stats') renderStats(body);
    else if (view === 'update') renderUpdate(body);
  }

  function renderHome(body) {
    stopPlayers();
    maps.forEach(function (m) { if (m.published) startPlayers(m); });
    var left = el('div', 'rbx-left');
    if (!maps.length) {
      left.innerHTML = '<div class="rbx-empty">لا يوجد مابات خاصه بك حاليا</div>';
    } else {
      maps.forEach(function (m, idx) {
        var card = el('button', 'rbx-map-card');
        card.type = 'button';
        var status = m.published
          ? ('عدد اللاعبين: <b>' + (m.players || 0) + '</b>')
          : '<span class="rbx-building">جارِ الأنشاء · ' + Math.floor(m.devProgress || 0) + '%</span>';
        card.innerHTML = '<div class="rbx-map-name">' + esc(m.name) + '</div><div class="rbx-map-sub">' + status + '</div>' +
          '<div class="rbx-map-bar"><i style="width:' + Math.min(100, m.devProgress || 0) + '%"></i></div>';
        card.onclick = function () {
          activeMap = m;
          if (m.published) { view = 'stats'; render(); return; }
          view = 'develop';
          render();
        };
        left.appendChild(card);
      });
    }
    var right = el('div', 'rbx-right');
    var btn = el('button', 'rbx-create-btn');
    btn.type = 'button';
    btn.textContent = 'انشاء ماب';
    btn.onclick = function () {
      draft = { name: '', idea: '', reason: '', players: null, collab: null };
      view = 'create';
      createStep = 0;
      render();
    };
    right.appendChild(btn);
    body.innerHTML = '';
    body.className = 'win-body rbx-home';
    body.appendChild(left);
    body.appendChild(right);
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  var createStep = 0;
  var IDEAS = ['البيض', 'تلف الدماغ', 'القتال', 'الوحوش', 'التداول', 'الكرة', 'البقاء على قيد الحياه'];
  var REASONS = ['التحرك', 'العضلات', 'الحيوانات الاليفه', 'العيش في مكان قديم', 'كرة القدم', 'سرقه تلف الدماغ', 'المال'];
  var PCOUNT = [2, 4, 6, 8];
  var COLLAB = ['نعم', 'لا', 'الاثنين'];

  function renderCreate(body) {
    body.className = 'win-body rbx-create';
    body.innerHTML = '';
    var title = el('div', 'rbx-q-title');
    var box = el('div', 'rbx-q-box');

    if (createStep === 0) {
      title.textContent = 'ما اسم الماب الجديد؟ 5-10 احرف';
      box.innerHTML = '<input type="text" id="rbxName" maxlength="10" placeholder="اكتب الاسم (اجباري)" />' +
        '<p class="rbx-hint">من 5 إلى 10 أحرف</p>';
    } else if (createStep === 1) {
      title.textContent = 'ما فكره الماب الخاص بك؟';
      IDEAS.forEach(function (x) {
        var b = el('button', 'rbx-chip' + (draft.idea === x ? ' on' : ''));
        b.type = 'button'; b.textContent = x;
        b.onclick = function () { draft.idea = x; render(); };
        box.appendChild(b);
      });
    } else if (createStep === 2) {
      title.textContent = 'ماهو السبب الذي يجعل اللاعبين يلعبونها؟';
      REASONS.forEach(function (x) {
        var b = el('button', 'rbx-chip' + (draft.reason === x ? ' on' : ''));
        b.type = 'button'; b.textContent = x;
        b.onclick = function () { draft.reason = x; render(); };
        box.appendChild(b);
      });
    } else if (createStep === 3) {
      title.textContent = 'كم لاعب يلعب الماب في السيرفر الواحد؟';
      PCOUNT.forEach(function (x) {
        var b = el('button', 'rbx-chip' + (draft.players === x ? ' on' : ''));
        b.type = 'button'; b.textContent = String(x);
        b.onclick = function () { draft.players = x; render(); };
        box.appendChild(b);
      });
    } else if (createStep === 4) {
      title.textContent = 'هل تريد تعاون المستخدمين ام لا ؟';
      COLLAB.forEach(function (x) {
        var b = el('button', 'rbx-chip' + (draft.collab === x ? ' on' : ''));
        b.type = 'button'; b.textContent = x;
        b.onclick = function () { draft.collab = x; render(); };
        box.appendChild(b);
      });
    }

    body.appendChild(title);
    body.appendChild(box);
    var nav = el('div', 'rbx-nav');
    if (createStep > 0) {
      var back = el('button', 'rbx-sec');
      back.type = 'button'; back.textContent = 'رجوع';
      back.onclick = function () { createStep--; render(); };
      nav.appendChild(back);
    }
    var next = el('button', 'rbx-create-btn');
    next.type = 'button';
    next.textContent = createStep < 4 ? 'التالي' : 'انشاء';
    next.onclick = function () {
      if (createStep === 0) {
        var name = ($('#rbxName') && $('#rbxName').value || '').trim();
        if (name.length < 5 || name.length > 10) {
          alert('الاسم يجب أن يكون من 5 إلى 10 أحرف');
          return;
        }
        draft.name = name;
        createStep++;
        render();
        return;
      }
      if (createStep === 1 && !draft.idea) { alert('اختر فكرة'); return; }
      if (createStep === 2 && !draft.reason) { alert('اختر سبباً'); return; }
      if (createStep === 3 && !draft.players) { alert('اختر عدد اللاعبين'); return; }
      if (createStep === 4 && !draft.collab) { alert('اختر خيار التعاون'); return; }
      if (createStep < 4) { createStep++; render(); return; }
      // create map
      maps.push({
        id: 'm' + Date.now(),
        name: draft.name,
        idea: draft.idea,
        reason: draft.reason,
        serverPlayers: draft.players,
        collab: draft.collab,
        devProgress: 0,
        published: false,
        players: 0,
        basePlayers: draft.players * 8,
        adSpend: 0,
        iconStyle: 'clean',
        menuLayout: null
      });
      save();
      view = 'home';
      render();
    };
    nav.appendChild(next);
    body.appendChild(nav);
    if (createStep === 0) {
      setTimeout(function () {
        var inp = $('#rbxName');
        if (inp) { inp.value = draft.name || ''; inp.focus(); }
      }, 50);
    }
  }

  // ——— تطوير ———
  var fixQs = [
    {
      q: 'أحد اللاعبين يقول إن هناك خطأ في تجميع النقاط',
      a: [
        { t: 'انترنت اللاعب', ok: false },
        { t: 'لأن اللاعب غير مهتم', ok: false },
        { t: 'هناك مشكله في برمجه النقاط', ok: true }
      ]
    },
    {
      q: 'لاعب يقول إن الشخصية تعلق عند القفز',
      a: [
        { t: 'الجهاز قديم', ok: false },
        { t: 'خطأ في كود الحركة والتصادم', ok: true },
        { t: 'اللاعب يضغط كثيراً', ok: false }
      ]
    },
    {
      q: 'اللاعبون يقولون إن المتجر لا يخصم السعر الصحيح',
      a: [
        { t: 'مشكلة في منطق السعر بالبرمجة', ok: true },
        { t: 'اللاعب لا يقرأ', ok: false },
        { t: 'السيرفر مزدحم فقط', ok: false }
      ]
    }
  ];
  var codeQs = [
    {
      q: 'خطأ: النقاط لا تُحفظ بعد إعادة الدخول',
      a: [
        { t: 'localStorage.setItem("score", score);', ok: true },
        { t: 'console.log(score);', ok: false },
        { t: 'alert("saved");', ok: false }
      ]
    },
    {
      q: 'الزر لا يستجيب للضغط',
      a: [
        { t: 'btn.onclick = handler;', ok: true },
        { t: 'btn.color = "blue";', ok: false },
        { t: 'var x = 1 + 1;', ok: false }
      ]
    },
    {
      q: 'العدّاد يزيد مرتين في كل ضغطة',
      a: [
        { t: 'إضافة listener داخل loop بدون حماية', ok: false },
        { t: 'استخدام once أو إزالة المستمع القديم قبل الإضافة', ok: true },
        { t: 'تغيير لون النص', ok: false }
      ]
    }
  ];
  var buildOpts = [
    { t: 'سبب اللعب: متعة التحدي والتقدم', ok: true },
    { t: 'سبب اللعب: الإعلانات فقط', ok: false },
    { t: 'سبب اللعب: انتظار التحميل', ok: false },
    { t: 'الشراء: عملات داخلية بعد إنجاز', ok: true },
    { t: 'الشراء: إجبار قبل اللعب', ok: false },
    { t: 'الشراء: عشوائي بدون مقابل', ok: false },
    { t: 'التطوير: تحسين توازن ومستوى جديد', ok: true },
    { t: 'التطوير: حذف المحتوى', ok: false },
    { t: 'التطوير: تجاهل آراء اللاعبين', ok: false }
  ];

  function addProgress(map, amount) {
    map.devProgress = Math.min(100, (map.devProgress || 0) + amount);
    map._lastOk = true;
    map.fixWins = (map.fixWins || 0) + 1;
    // اربط النسخة داخل المصفوفة
    for (var i = 0; i < maps.length; i++) {
      if (maps[i].id === map.id) {
        maps[i].devProgress = map.devProgress;
        maps[i].fixWins = map.fixWins;
      }
    }
    save();
  }

  function renderDevelop(body) {
    body.className = 'win-body rbx-dev';
    body.innerHTML = '';
    var map = activeMap;
    if (!map) { view = 'home'; render(); return; }

    var head = el('div', 'rbx-dev-head');
    head.innerHTML = '<b>' + esc(map.name) + '</b> · التطوير: <span id="rbxProgNum">' + Math.floor(map.devProgress || 0) + '</span>%';
    body.appendChild(head);

    var bar = el('div', 'rbx-map-bar big');
    bar.innerHTML = '<i style="width:' + Math.min(100, map.devProgress) + '%"></i>';
    body.appendChild(bar);

    var tools = el('div', 'rbx-tools');
    [
      { id: 'fix', label: 'التصليح' },
      { id: 'menu', label: 'القائمه' },
      { id: 'anim', label: 'الرسوم المتحركة' },
      { id: 'code', label: 'البرمجه' },
      { id: 'build', label: 'المبنى' }
    ].forEach(function (t) {
      var b = el('button', 'rbx-tool');
      b.type = 'button';
      b.textContent = t.label;
      b.onclick = function () { openTool(t.id, map); };
      tools.appendChild(b);
    });
    body.appendChild(tools);

    var foot = el('div', 'rbx-nav');
    var back = el('button', 'rbx-sec');
    back.type = 'button'; back.textContent = 'رجوع';
    back.onclick = function () { view = 'home'; render(); };
    foot.appendChild(back);
    if (map.devProgress >= 50) {
      var pub = el('button', 'rbx-create-btn');
      pub.type = 'button';
      pub.textContent = 'إعداد النشر';
      pub.onclick = function () { view = 'publish'; render(); };
      foot.appendChild(pub);
    }
    body.appendChild(foot);
  }

  function openTool(id, map) {
    map._lastOk = false;
    var overlay = el('div', 'rbx-modal');
    var card = el('div', 'rbx-modal-card');
    overlay.appendChild(card);
    win.querySelector('.win-body').appendChild(overlay);

    function close() { overlay.remove(); render(); }

    if (id === 'fix') {
      var qi = (map._fixI || 0) % fixQs.length;
      map._fixI = qi + 1;
      var item = fixQs[qi];
      card.innerHTML = '<h3>التصليح</h3><p class="rbx-q">' + esc(item.q) + '</p>';
      item.a.forEach(function (ans) {
        var b = el('button', 'rbx-chip block');
        b.type = 'button'; b.textContent = ans.t;
        b.onclick = function () {
          if (ans.ok) { addProgress(map, 8); alert('صحيح — زاد التطوير'); }
          else alert('هذا لا يصلح المشكلة');
          close();
        };
        card.appendChild(b);
      });
    } else if (id === 'code') {
      var qi = (map._codeI || 0) % codeQs.length;
      map._codeI = qi + 1;
      var item = codeQs[qi];
      card.innerHTML = '<h3>البرمجه (JS)</h3><p class="rbx-q">' + esc(item.q) + '</p>';
      item.a.forEach(function (ans) {
        var b = el('button', 'rbx-chip block code');
        b.type = 'button'; b.textContent = ans.t;
        b.onclick = function () {
          if (ans.ok) { addProgress(map, 9); alert('كود صحيح — زاد التطوير'); }
          else alert('كود غير مناسب');
          close();
        };
        card.appendChild(b);
      });
    } else if (id === 'menu') {
      card.innerHTML = '<h3>القائمه</h3><p class="rbx-hint">حرّك الأزرار داخل المربع الأزرق. الصحيح: الإعدادات والنقاط في الزاوية العلوية يمين/يسار، المتجر في منتصف الجانب يمين/يسار.</p>';
      var stage = el('div', 'rbx-blue-stage');
      var keys = [
        { k: 'settings', label: 'الاعدادات' },
        { k: 'score', label: 'النقاط' },
        { k: 'shop', label: 'المتجر' }
      ];
      var pos = {
        settings: { x: 12, y: 12 },
        score: { x: 12, y: 56 },
        shop: { x: 12, y: 100 }
      };
      keys.forEach(function (item) {
        var d = el('div', 'rbx-float-btn');
        d.textContent = item.label;
        d.dataset.key = item.k;
        d.style.left = pos[item.k].x + 'px';
        d.style.top = pos[item.k].y + 'px';
        var dragging = false, ox = 0, oy = 0;
        d.addEventListener('pointerdown', function (e) {
          dragging = true;
          ox = e.clientX - d.offsetLeft;
          oy = e.clientY - d.offsetTop;
          try { d.setPointerCapture(e.pointerId); } catch (err) {}
          e.preventDefault();
        });
        d.addEventListener('pointermove', function (e) {
          if (!dragging) return;
          var rect = stage.getBoundingClientRect();
          var nx = e.clientX - ox;
          var ny = e.clientY - oy;
          nx = Math.max(0, Math.min(rect.width - d.offsetWidth, nx));
          ny = Math.max(0, Math.min(rect.height - d.offsetHeight, ny));
          d.style.left = nx + 'px';
          d.style.top = ny + 'px';
          pos[item.k] = { x: nx, y: ny };
        });
        d.addEventListener('pointerup', function () { dragging = false; });
        stage.appendChild(d);
      });
      card.appendChild(stage);
      var ok = el('button', 'rbx-create-btn');
      ok.type = 'button'; ok.textContent = 'تأكيد المواضع';
      ok.onclick = function () {
        var w = stage.clientWidth || 280;
        var h = stage.clientHeight || 200;
        function zoneFor(p, wbtn) {
          var cx = p.x + (wbtn || 70) / 2;
          var cy = p.y + 14;
          var top = cy < h * 0.33;
          var midY = cy >= h * 0.33 && cy <= h * 0.72;
          var left = cx < w * 0.42;
          var right = cx > w * 0.58;
          if (top && (left || right)) return 'corner';
          if (midY && (left || right)) return 'side';
          return 'bad';
        }
        var zS = zoneFor(pos.settings);
        var zP = zoneFor(pos.score);
        var zSh = zoneFor(pos.shop);
        var good = (zS === 'corner') && (zP === 'corner') && (zSh === 'side');
        if (good) { addProgress(map, 10); alert('تخطيط صحيح'); }
        else alert('المواضع غير مناسبة — لا زيادة');
        close();
      };
      card.appendChild(ok);
    } else if (id === 'anim') {
      card.innerHTML = '<h3>الرسوم المتحركة</h3><p class="rbx-q">أي إعداد أنسب لحركة الشخصية؟</p>';
      var opts = [
        { t: 'إطارات مشي سلسة + انتقال قفز', ok: true },
        { t: 'تجميد تام بدون حركة', ok: false },
        { t: 'دوران الشاشة عشوائياً', ok: false }
      ];
      opts.forEach(function (ans) {
        var b = el('button', 'rbx-chip block');
        b.type = 'button'; b.textContent = ans.t;
        b.onclick = function () {
          if (ans.ok) { addProgress(map, 8); alert('حركة جيدة'); }
          else alert('لا يناسب اللعبة');
          close();
        };
        card.appendChild(b);
      });
    } else if (id === 'build') {
      card.innerHTML = '<h3>المبنى</h3><p class="rbx-q">اختر <b>ثلاثة</b> صحيحة: سبب اللعب، الشراء، التطوير</p>';
      var selected = {};
      buildOpts.forEach(function (o, i) {
        var b = el('button', 'rbx-chip');
        b.type = 'button'; b.textContent = o.t;
        b.onclick = function () {
          if (selected[i]) { delete selected[i]; b.classList.remove('on'); }
          else { selected[i] = o; b.classList.add('on'); }
        };
        card.appendChild(b);
      });
      var ok = el('button', 'rbx-create-btn');
      ok.type = 'button'; ok.textContent = 'تأكيد';
      ok.onclick = function () {
        var vals = Object.keys(selected).map(function (k) { return selected[k]; });
        if (vals.length !== 3) { alert('اختر ثلاثة بالضبط'); return; }
        var allOk = vals.every(function (v) { return v.ok; });
        if (allOk) { addProgress(map, 12); alert('اختيار صحيح'); }
        else alert('بعض الاختيارات خاطئة');
        close();
      };
      card.appendChild(ok);
    }

    var cancel = el('button', 'rbx-sec');
    cancel.type = 'button'; cancel.textContent = 'إغلاق';
    cancel.onclick = close;
    card.appendChild(cancel);
  }

  function renderPublish(body) {
    var map = activeMap;
    if (!map) { view = 'home'; render(); return; }
    body.className = 'win-body rbx-publish';
    body.innerHTML = '';
    body.appendChild(el('div', 'rbx-q-title', 'النشر — ' + esc(map.name)));

    var row1 = el('div', 'rbx-pub-row');
    row1.innerHTML = '<span>شكل أيقونة الماب</span>';
    var iconBtn = el('button', 'rbx-chip');
    iconBtn.type = 'button';
    iconBtn.textContent = map.iconStyle === 'strong' ? 'قوي و مبتكر' : map.iconStyle === 'ai' ? 'من ذكاء اصطناعي' : map.iconStyle === 'clickbait' ? 'فخ النقر' : 'صادق و نظيف';
    iconBtn.onclick = function () {
      var pick = el('div', 'rbx-modal');
      var c = el('div', 'rbx-modal-card');
      c.innerHTML = '<h3>شكل الأيقونة</h3>';
      [
        { id: 'clickbait', t: 'فخ النقر', cost: 0 },
        { id: 'ai', t: 'من ذكاء اصطناعي', cost: 0 },
        { id: 'clean', t: 'صادق و نظيف', cost: 0 },
        { id: 'strong', t: 'قوي و مبتكر', cost: 200 }
      ].forEach(function (o) {
        var b = el('button', 'rbx-chip block');
        b.type = 'button';
        b.textContent = o.t + (o.cost ? ' (' + o.cost + '$)' : ' (مجاني)');
        b.onclick = function () {
          if (o.cost > 0) {
            var bal = global.WinDesk && global.WinDesk.getBalance ? global.WinDesk.getBalance() : 0;
            if (bal < o.cost) { alert('رصيد غير كافٍ'); return; }
            global.WinDesk.setBalance(bal - o.cost);
          }
          map.iconStyle = o.id;
          save();
          pick.remove();
          render();
        };
        c.appendChild(b);
      });
      pick.appendChild(c);
      body.appendChild(pick);
      pick.onclick = function (e) { if (e.target === pick) pick.remove(); };
    };
    row1.appendChild(iconBtn);
    body.appendChild(row1);

    var row2 = el('div', 'rbx-pub-row');
    row2.innerHTML = '<span>مع اعلانات أو بدون ؟</span>';
    var adBtn = el('button', 'rbx-chip');
    adBtn.type = 'button';
    adBtn.textContent = map.adSpend ? ('إعلان ' + map.adSpend + '$') : 'بدون / اختيار مبلغ';
    adBtn.onclick = function () {
      var pick = el('div', 'rbx-modal');
      var c = el('div', 'rbx-modal-card');
      c.innerHTML = '<h3>ميزانية الإعلان</h3>';
      [0, 10, 100, 1000, 10000, 100000].forEach(function (v) {
        var b = el('button', 'rbx-chip block');
        b.type = 'button';
        b.textContent = v === 0 ? 'بدون إعلانات' : (v + '$');
        b.onclick = function () {
          if (v > 0) {
            var bal = global.WinDesk && global.WinDesk.getBalance ? global.WinDesk.getBalance() : 0;
            if (bal < v) { alert('رصيد غير كافٍ'); return; }
            global.WinDesk.setBalance(bal - v);
          }
          map.adSpend = v;
          save();
          pick.remove();
          render();
        };
        c.appendChild(b);
      });
      pick.appendChild(c);
      body.appendChild(pick);
    };
    row2.appendChild(adBtn);
    body.appendChild(row2);

    var nav = el('div', 'rbx-nav');
    var back = el('button', 'rbx-sec');
    back.type = 'button'; back.textContent = 'رجوع';
    back.onclick = function () { view = 'develop'; render(); };
    var done = el('button', 'rbx-create-btn');
    done.type = 'button'; done.textContent = 'الانتهاء';
    done.onclick = function () {
      if ((map.devProgress || 0) < 50) { alert('تحتاج 50% تطوير على الأقل'); return; }
      // نشر مؤكد + مزامنة في المصفوفة
      map.published = true;
      map.players = Math.max(map.players || 0, map.basePlayers || 12);
      map.peak = Math.max(map.peak || 0, map.players);
      map.visits = map.visits || map.players;
      map.profit = map.profit || 0;
      map.history = map.history || [map.players];
      map.publishedAt = Date.now();
      for (var i = 0; i < maps.length; i++) {
        if (maps[i].id === map.id) {
          maps[i].published = true;
          maps[i].players = map.players;
          maps[i].peak = map.peak;
          maps[i].visits = map.visits;
          maps[i].profit = map.profit;
          maps[i].history = map.history;
          maps[i].iconStyle = map.iconStyle;
          maps[i].adSpend = map.adSpend || 0;
          maps[i].devProgress = map.devProgress;
          activeMap = maps[i];
          break;
        }
      }
      save();
      view = 'home';
      render();
    };
    nav.appendChild(back);
    nav.appendChild(done);
    body.appendChild(nav);
  }


  function renderStats(body) {
    var map = activeMap;
    if (!map) { view = 'home'; render(); return; }
    startPlayers(map);
    body.className = 'win-body rbx-stats';
    body.innerHTML = '';

    var top = el('div', 'rbx-stats-top');
    var upd = el('button', 'rbx-create-btn');
    upd.type = 'button';
    upd.textContent = 'التحديث';
    upd.onclick = function () {
      map._updAnswers = 0; // 0..3 إجابات صحيحة
      view = 'update';
      render();
    };
    top.appendChild(upd);
    body.appendChild(top);

    // مخطط سهم مثل التداول + تاريخ
    var chart = el('div', 'rbx-chart');
    var hist = map.history || [map.players || 0];
    var maxH = Math.max.apply(null, hist.concat([1]));
    var svg = '<svg class="rbx-spark" viewBox="0 0 200 60" preserveAspectRatio="none">';
    var pts = [];
    for (var i = 0; i < hist.length; i++) {
      var x = hist.length === 1 ? 100 : (i / (hist.length - 1)) * 200;
      var y = 55 - (hist[i] / maxH) * 50;
      pts.push(x + ',' + y);
    }
    svg += '<polyline fill="none" stroke="#22c55e" stroke-width="2" points="' + pts.join(' ') + '"/>';
    svg += '</svg>';
    var last = hist[hist.length - 1] || 0;
    var prev = hist.length > 1 ? hist[hist.length - 2] : last;
    var up = last >= prev;
    chart.innerHTML =
      '<div class="rbx-chart-label">حركة اللاعبين</div>' +
      svg +
      '<div class="rbx-chart-arrow ' + (up ? 'up' : 'down') + '">' + (up ? '▲' : '▼') + ' ' + last + '</div>';
    body.appendChild(chart);

    var grid = el('div', 'rbx-stat-grid');
    var profit = map.profit || 0;
    var profitClass = profit >= 0 ? 'pos' : 'neg';
    [
      { t: 'عدد اللاعبين حاليا', v: String(map.players || 0) },
      { t: 'أكثر عدد زياره', v: String(map.peak || map.players || 0) },
      { t: 'عدد الزياره', v: String(map.visits || 0) },
      { t: 'الربح من التطوير', v: (profit >= 0 ? '+' : '') + Number(profit).toFixed(2) + '$', cls: profitClass }
    ].forEach(function (c) {
      var box = el('div', 'rbx-stat-box' + (c.cls ? ' ' + c.cls : ''));
      box.innerHTML = '<div class="t">' + c.t + '</div><div class="v">' + c.v + '</div>';
      grid.appendChild(box);
    });
    body.appendChild(grid);

    // أزرار إعلانات
    var adTitle = el('div', 'rbx-ad-title');
    adTitle.textContent = 'أسعار اعلانات';
    body.appendChild(adTitle);
    var ads = el('div', 'rbx-ads');
    [10, 100, 1000, 10000, 100000].forEach(function (v) {
      var b = el('button', 'rbx-ad-btn');
      b.type = 'button';
      b.textContent = v + '$';
      b.onclick = function () {
        var bal = global.WinDesk && global.WinDesk.getBalance ? global.WinDesk.getBalance() : 0;
        if (bal < v) { alert('رصيد غير كافٍ'); return; }
        global.WinDesk.setBalance(bal - v);
        map.adSpend = (map.adSpend || 0) + v;
        // الإعلان ينقص من إحصائيات الربح
        map.profit = Math.round(((map.profit || 0) - v) * 100) / 100;
        map.basePlayers = (map.basePlayers || 10) * (1 + Math.min(0.55, v / 45000));
        map.players = Math.floor((map.players || 0) * (1 + Math.min(0.45, v / 70000))) + Math.floor(v / 180);
        map.peak = Math.max(map.peak || 0, map.players);
        if (!map.history) map.history = [];
        map.history.push(map.players);
        save();
        render();
      };
      ads.appendChild(b);
    });
    body.appendChild(ads);

    var nav = el('div', 'rbx-nav');
    var back = el('button', 'rbx-sec');
    back.type = 'button'; back.textContent = 'رجوع';
    back.onclick = function () { view = 'home'; render(); };
    nav.appendChild(back);
    body.appendChild(nav);
  }


  function renderUpdate(body) {
    var map = activeMap;
    if (!map) { view = 'home'; render(); return; }
    body.className = 'win-body rbx-update';
    body.innerHTML = '';
    body.appendChild(el('div', 'rbx-q-title', 'تحديث — ' + esc(map.name)));
    body.appendChild(el('p', 'rbx-q', 'نفس أدوات التطوير. أجب من 1 إلى 3 أسئلة صحيحة ثم اضغط تحديث. (حالياً: ' + (map._updAnswers || 0) + '/3)'));

    var tools = el('div', 'rbx-tools');
    [
      { id: 'fix', label: 'التصليح' },
      { id: 'menu', label: 'القائمه' },
      { id: 'anim', label: 'الرسوم المتحركة' },
      { id: 'code', label: 'البرمجه' },
      { id: 'build', label: 'المبنى' }
    ].forEach(function (item) {
      var b = el('button', 'rbx-tool');
      b.type = 'button';
      b.textContent = item.label;
      b.onclick = function () {
        if ((map._updAnswers || 0) >= 3) { alert('اكتفيت بـ 3 إجابات — اضغط تحديث'); return; }
        map._lastOk = false;
        openTool(item.id, map);
        var obs = setInterval(function () {
          if (!document.querySelector('.rbx-modal')) {
            clearInterval(obs);
            if (map._lastOk) {
              map._updAnswers = (map._updAnswers || 0) + 1;
              map._lastOk = false;
              save();
            }
            render();
          }
        }, 200);
      };
      tools.appendChild(b);
    });
    body.appendChild(tools);

    if ((map._updAnswers || 0) >= 1) {
      var btn = el('button', 'rbx-create-btn');
      btn.type = 'button';
      btn.textContent = 'تحديث';
      btn.style.marginTop = '12px';
      btn.onclick = function () {
        map.devProgress = 100;
        map.basePlayers = (map.basePlayers || 10) * 1.25;
        map.players = Math.floor((map.players || 0) * 1.3) + 5;
        map.peak = Math.max(map.peak || 0, map.players);
        map.visits = (map.visits || 0) + 25;
        if (!map.history) map.history = [];
        map.history.push(map.players);
        map._updAnswers = 0;
        save();
        view = 'stats';
        render();
      };
      body.appendChild(btn);
    }

    var nav = el('div', 'rbx-nav');
    var back = el('button', 'rbx-sec');
    back.type = 'button'; back.textContent = 'رجوع';
    back.onclick = function () { view = 'stats'; render(); };
    nav.appendChild(back);
    body.appendChild(nav);
  }

  function bgTick() {
    load();
    maps.forEach(function (map) {
      if (!map.published) return;
      var baseP = map.basePlayers || 10;
      var hour = new Date().getHours();
      var boom = (hour >= 16 && hour <= 23) ? 1.4 : (hour >= 9 && hour <= 15) ? 1.1 : 0.7;
      var ad = 1 + Math.min(5, (map.adSpend || 0) / 5000);
      var quality = 0.5 + (map.devProgress || 0) / 200;
      var iconMul = map.iconStyle === 'strong' ? 1.35 : map.iconStyle === 'ai' ? 1.1 : 1;
      var target = Math.floor(baseP * boom * ad * quality * iconMul * (0.85 + Math.random() * 0.3));
      map.players = Math.max(0, target + ((Math.random() * 11) | 0) - 5);
      map.peak = Math.max(map.peak || 0, map.players);
      map.visits = (map.visits || 0) + Math.max(0, ((Math.random() * 4) | 0));
      if (!map.history) map.history = [];
      map.history.push(map.players);
      if (map.history.length > 24) map.history.shift();
      var earn = (map.players * 0.015) * (1 + Math.log10(1 + (map.adSpend || 0)) * 0.35);
      earn = Math.round(earn * 100) / 100;
      map.profit = Math.round(((map.profit || 0) + earn) * 100) / 100;
      if (earn > 0 && global.WinDesk && global.WinDesk.setBalance) {
        global.WinDesk.setBalance(global.WinDesk.getBalance() + earn);
      }
    });
    save();
    // لو نافذة الاستديو مفتوحة على stats/home حدّث
    if (win && win.style.display !== 'none' && (view === 'home' || view === 'stats')) {
      try { render(); } catch (e) {}
    }
  }

  global.RobloxStudio = { open: openWindow, bgTick: bgTick };

})(typeof window !== 'undefined' ? window : globalThis);
