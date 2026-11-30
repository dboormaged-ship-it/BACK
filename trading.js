/**
 * منصة التداول — ملف مستقل
 */
(function (global) {
  var win = null;
  var markets = [];
  var selected = null;
  var holdings = {}; // short -> amount
  var tickTimer = null;
  var history = {}; // short -> price[]
  var tradeView = 'trade'; // trade | alert
  var alerts = []; // { short, threshold, dir: '+'|'-', id }
  var alertUiTimer = null;

  var SEED = [
    { short: 'BTC', name: 'Bitcoin', price: 42000, famous: true },
    { short: 'ETH', name: 'Ethereum', price: 2800, famous: true },
    { short: 'SOL', name: 'Solana', price: 145, famous: true },
    { short: 'BNB', name: 'BNB Coin', price: 520, famous: true },
    { short: 'XRP', name: 'Ripple', price: 0.62, famous: true },
    { short: 'ADA', name: 'Cardano', price: 0.48, famous: false },
    { short: 'DOGE', name: 'Dogecoin', price: 0.12, famous: true },
    { short: 'AVAX', name: 'Avalanche', price: 38, famous: false },
    { short: 'LINK', name: 'Chainlink', price: 16, famous: false },
    { short: 'DOT', name: 'Polkadot', price: 7.5, famous: false }
  ];

  function el(t, c, h) {
    var n = document.createElement(t);
    if (c) n.className = c;
    if (h != null) n.innerHTML = h;
    return n;
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function $(id) { return document.getElementById(id); }

  function loadHold() {
    try {
      var r = localStorage.getItem('wd_holdings');
      if (r) holdings = JSON.parse(r);
    } catch (e) { holdings = {}; }
  }
  function saveHold() {
    try { localStorage.setItem('wd_holdings', JSON.stringify(holdings)); } catch (e) {}
  }
  function loadAlerts() {
    try {
      var r = localStorage.getItem('wd_trade_alerts');
      if (r) alerts = JSON.parse(r);
    } catch (e) { alerts = []; }
  }
  function saveAlerts() {
    try { localStorage.setItem('wd_trade_alerts', JSON.stringify(alerts)); } catch (e) {}
  }

  function buildMarkets() {
    markets = SEED.map(function (s) {
      return {
        short: s.short,
        name: s.name,
        price: s.price,
        open: s.price,
        change: 0,
        famous: s.famous,
        user: false
      };
    });
    // عملات اللاعب من المصنع
    if (global.CoinFactory && global.CoinFactory.getCoins) {
      var mine = global.CoinFactory.getCoins() || [];
      mine.forEach(function (c) {
        var exists = markets.some(function (m) { return m.short === c.short; });
        if (exists) return;
        var base = 0.5 + (c.holders || 10) * 0.08;
        markets.push({
          short: c.short,
          name: c.name,
          price: Math.round(base * 100) / 100,
          open: base,
          change: 0,
          famous: false,
          user: true
        });
      });
    }
    // احرص على عرض 10 على الأقل من البذرة؛ عملات المستخدم تُضاف فوقها
    markets.forEach(function (m) {
      if (!history[m.short]) history[m.short] = [m.price];
    });
  }

  function open() {
    loadHold();
    loadAlerts();
    buildMarkets();
    if (!selected) selected = markets[0];
    else {
      selected = markets.find(function (m) { return m.short === selected.short; }) || markets[0];
    }
    if (win) {
      win.style.display = 'flex';
    if (global.WinDesk && global.WinDesk.enterApp) global.WinDesk.enterApp();
    win.style.left = '0';
    win.style.top = '0';
    win.style.width = '100%';
    win.style.height = '100%';
    win.style.transform = 'none';
    win.style.right = '0';
    win.style.bottom = '0';
      startTick();
      if (tradeView !== 'alert') tradeView = 'trade';
      render();
      return;
    }
    win = el('div', 'win-window tr-win');
    win.innerHTML =
      '<div class="win-titlebar" id="trTitle">' +
      '  <span class="win-title">منصه التداول</span>' +
      '  <button type="button" class="win-close" id="trClose">✕</button>' +
      '</div>' +
      '<div class="win-body tr-body" id="trBody"></div>';
    document.getElementById('desktop').appendChild(win);
    if (global.WinDesk && global.WinDesk.enterApp) global.WinDesk.enterApp();
    win.style.left = '0';
    win.style.top = '0';
    win.style.width = '100%';
    win.style.height = '100%';
    win.style.transform = 'none';
    win.style.right = '0';
    win.style.bottom = '0';
    $('trClose').onclick = function () {
      win.style.display = 'none'; if (global.WinDesk && global.WinDesk.exitApp) global.WinDesk.exitApp();
      stopTick();
    };
    drag(win, $('trTitle'));
    startTick();
    render();
  }

  function drag(box, handle) {
    var ox, oy, on = false;
    handle.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      on = true; ox = e.clientX - box.offsetLeft; oy = e.clientY - box.offsetTop;
      try { handle.setPointerCapture(e.pointerId); } catch (err) {}
    });
    handle.addEventListener('pointermove', function (e) {
      if (!on) return;
      box.style.left = Math.max(0, e.clientX - ox) + 'px';
      box.style.top = Math.max(0, e.clientY - oy) + 'px';
      box.style.transform = 'none';
    });
    handle.addEventListener('pointerup', function () { on = false; });
  }

  function stopTick() {
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
  }
  function startTick() {
    // التحديث العالمي من main.js — لا حاجة لتايمر محلي
    stopTick();
  }

  function tick() {
    if (!markets.length) {
      loadHold();
      loadAlerts();
      buildMarkets();
    }
    markets.forEach(function (m) {
      // تقلب: المشهور أقل عنفاً أحياناً، الغالي يتحرك بمبالغ أكبر نسبياً
      var vol = m.famous ? 0.035 : 0.06;
      if (m.price > 1000) vol = 0.025;
      if (m.user) vol = 0.08;
      var delta = 1 + (Math.random() * 2 - 1) * vol;
      m.price = Math.max(0.0001, m.price * delta);
      if (m.price >= 1) m.price = Math.round(m.price * 100) / 100;
      else m.price = Math.round(m.price * 10000) / 10000;
      m.change = ((m.price - m.open) / m.open) * 100;
      if (!history[m.short]) history[m.short] = [];
      history[m.short].push(m.price);
      if (history[m.short].length > 20) history[m.short].shift();
    });
    if (selected) {
      selected = markets.find(function (m) { return m.short === selected.short; }) || selected;
    }
    checkAlerts();
    if (win && win.style.display !== 'none' && tradeView === 'trade') render();
  }

  function checkAlerts() {
    if (!alerts.length) return;
    var remain = [];
    alerts.forEach(function (a) {
      var m = markets.find(function (x) { return x.short.toUpperCase() === String(a.short).toUpperCase(); });
      if (!m) { remain.push(a); return; }
      var ch = m.change || 0;
      var hit = false;
      if (a.dir === '+' && ch >= a.threshold) hit = true;
      if (a.dir === '-' && ch <= -Math.abs(a.threshold)) hit = true;
      if (hit) showAlertToast(m, a);
      else remain.push(a);
    });
    alerts = remain;
    saveAlerts();
  }

  function showAlertToast(m, a) {
    var host = document.getElementById('desktop') || document.body;
    var old = document.getElementById('trAlertToast');
    if (old) old.remove();
    var toast = el('div', 'tr-toast');
    toast.id = 'trAlertToast';
    var sign = a.dir === '+' ? (a.threshold + '%+') : ('-' + Math.abs(a.threshold) + '%');
    var kind = a.dir === '+' ? 'ارتفاع' : 'انخفاض';
    toast.innerHTML = 'لقد وصل سهم ' + kind + ' العمله (' + esc(m.short) + ') إلى ' + sign;
    toast.onclick = function () {
      toast.remove();
      open();
      selected = markets.find(function (x) { return x.short === m.short; }) || m;
      render();
    };
    host.appendChild(toast);
    setTimeout(function () {
      if (toast.parentNode) toast.remove();
    }, 20000);
  }

  function fmtPrice(p) {
    if (p >= 1000) return p.toLocaleString(undefined, { maximumFractionDigits: 2 });
    if (p >= 1) return p.toFixed(2);
    return p.toFixed(4);
  }
  function fmtPct(c) {
    var v = Math.round(c * 100) / 100;
    return (v >= 0 ? '+' : '') + v.toFixed(2) + '%';
  }

  function render() {
    var body = $('trBody');
    if (!body) return;
    body.innerHTML = '';
    body.className = 'win-body tr-body';

    if (tradeView === 'alert') {
      renderAlertPage(body);
      return;
    }

    var bar = el('div', 'tr-bar');
    var alertBtn = el('button', 'tr-alert-btn');
    alertBtn.type = 'button';
    alertBtn.textContent = 'تنبيه +';
    alertBtn.onclick = function () { tradeView = 'alert'; render(); };
    bar.appendChild(alertBtn);
    body.appendChild(bar);

    var layout = el('div', 'tr-layout');

    // يسار: قائمة العملات
    var left = el('div', 'tr-left');
    markets.forEach(function (m) {
      var row = el('button', 'tr-row' + (selected && selected.short === m.short ? ' on' : ''));
      row.type = 'button';
      var pct = fmtPct(m.change || 0);
      var cls = (m.change || 0) >= 0 ? 'up' : 'down';
      row.innerHTML =
        '<div class="tr-row-top"><span class="tr-short">' + esc(m.short) + '</span>' +
        '<span class="tr-pct ' + cls + '">' + pct + '</span></div>' +
        '<div class="tr-long">' + esc(m.name) + '</div>' +
        '<div class="tr-price">' + fmtPrice(m.price) + '$</div>';
      row.onclick = function () {
        selected = m;
        render();
      };
      left.appendChild(row);
    });
    layout.appendChild(left);

    // يمين: مخطط + شراء
    var right = el('div', 'tr-right');
    if (!selected) selected = markets[0];

    var chart = el('div', 'tr-chart');
    var hist = history[selected.short] || [selected.price];
    var maxP = Math.max.apply(null, hist);
    var minP = Math.min.apply(null, hist);
    var span = Math.max(0.0001, maxP - minP);
    var pts = hist.map(function (p, i) {
      var x = hist.length === 1 ? 100 : (i / (hist.length - 1)) * 200;
      var y = 55 - ((p - minP) / span) * 48;
      return x + ',' + y;
    }).join(' ');
    var up = (selected.change || 0) >= 0;
    chart.innerHTML =
      '<div class="tr-chart-head">' + esc(selected.short) + ' · ' + fmtPrice(selected.price) + '$</div>' +
      '<svg class="tr-spark" viewBox="0 0 200 60" preserveAspectRatio="none">' +
      '<polyline fill="none" stroke="' + (up ? '#22c55e' : '#ef4444') + '" stroke-width="2.5" points="' + pts + '"/>' +
      '</svg>' +
      '<div class="tr-arrow ' + (up ? 'up' : 'down') + '">' + (up ? '▲' : '▼') + ' ' + fmtPct(selected.change || 0) + '</div>';
    right.appendChild(chart);

    var own = holdings[selected.short] || 0;
    var buyBox = el('div', 'tr-buy');
    buyBox.innerHTML =
      '<div class="tr-buy-title">شراء العمله</div>' +
      '<div class="tr-own">لديك: <b>' + own + '</b></div>';
    var qty = el('input', 'tr-qty');
    qty.type = 'number';
    qty.min = '1';
    qty.step = '1';
    qty.placeholder = 'الكمية';
    qty.value = '1';
    buyBox.appendChild(qty);

    var buyBtn = el('button', 'tr-buy-btn');
    buyBtn.type = 'button';
    buyBtn.textContent = 'شراء';
    buyBtn.onclick = function () {
      var n = parseInt(qty.value, 10);
      if (!n || n < 1) { alert('أدخل كمية صحيحة'); return; }
      var cost = n * selected.price;
      var bal = global.WinDesk && global.WinDesk.getBalance ? global.WinDesk.getBalance() : 0;
      if (bal < cost) { alert('رصيد غير كافٍ · يلزم ' + fmtPrice(cost) + '$'); return; }
      global.WinDesk.setBalance(bal - cost);
      holdings[selected.short] = (holdings[selected.short] || 0) + n;
      saveHold();
      render();
    };
    buyBox.appendChild(buyBtn);

    var sellBtn = el('button', 'tr-sell-btn');
    sellBtn.type = 'button';
    sellBtn.textContent = 'بيع';
    sellBtn.onclick = function () {
      var n = parseInt(qty.value, 10);
      if (!n || n < 1) { alert('أدخل كمية صحيحة'); return; }
      var have = holdings[selected.short] || 0;
      if (n > have) { alert('لا تملك هذه الكمية'); return; }
      var gain = n * selected.price;
      holdings[selected.short] = have - n;
      if (holdings[selected.short] <= 0) delete holdings[selected.short];
      saveHold();
      if (global.WinDesk && global.WinDesk.setBalance) {
        global.WinDesk.setBalance(global.WinDesk.getBalance() + gain);
      }
      render();
    };
    buyBox.appendChild(sellBtn);
    right.appendChild(buyBox);

    layout.appendChild(right);
    body.appendChild(layout);
  }


  function renderAlertPage(body) {
    body.className = 'win-body tr-body tr-alert-page';
    var wrap = el('div', 'tr-alert-full');
    wrap.innerHTML = '<h3 class="tr-alert-h">تنبيه سعر</h3>';

    var lab1 = el('div', 'tr-form-lab');
    lab1.textContent = 'اسم العمله المختصر';
    wrap.appendChild(lab1);
    var shortIn = el('input', 'tr-qty');
    shortIn.type = 'text';
    shortIn.placeholder = 'مثلاً BTC';
    shortIn.maxLength = 8;
    shortIn.id = 'trAlertShort';
    wrap.appendChild(shortIn);

    var lab2 = el('div', 'tr-form-lab');
    lab2.textContent = 'حد الارتفاع / الانخفاض %';
    wrap.appendChild(lab2);

    var row = el('div', 'tr-thresh-row');
    var dirBtn = el('button', 'tr-dir-btn');
    dirBtn.type = 'button';
    var dir = '+';
    dirBtn.textContent = '+';
    dirBtn.onclick = function () {
      dir = dir === '+' ? '-' : '+';
      dirBtn.textContent = dir;
      dirBtn.className = 'tr-dir-btn' + (dir === '-' ? ' neg' : '');
    };
    var thrIn = el('input', 'tr-qty tr-thresh');
    thrIn.type = 'number';
    thrIn.min = '1';
    thrIn.placeholder = '20';
    thrIn.value = '20';
    thrIn.id = 'trAlertThr';
    row.appendChild(dirBtn);
    row.appendChild(thrIn);
    wrap.appendChild(row);

    var hint = el('div', 'tr-form-hint');
    hint.textContent = '+ = عند الارتفاع لتلك النسبة · - = عند الانخفاض · اضغط رجوع للخروج فقط';
    wrap.appendChild(hint);

    var saveBtn = el('button', 'tr-buy-btn');
    saveBtn.type = 'button';
    saveBtn.textContent = 'حفظ التنبيه';
    saveBtn.onclick = function () {
      var sh = (shortIn.value || '').trim().toUpperCase();
      var thr = parseFloat(thrIn.value);
      if (!sh) { alert('اكتب الاسم المختصر'); return; }
      var m = markets.find(function (x) { return x.short.toUpperCase() === sh; });
      if (!m) { alert('لا توجد عملة بهذا الاختصار'); return; }
      if (!thr || thr <= 0) { alert('أدخل حد نسبة صحيح'); return; }
      alerts.push({
        id: 'a' + Date.now(),
        short: m.short,
        threshold: thr,
        dir: dir
      });
      saveAlerts();
      alert('تم حفظ التنبيه لـ ' + m.short + ' عند ' + dir + thr + '%');
    };
    wrap.appendChild(saveBtn);

    var back = el('button', 'rbx-sec tr-alert-back');
    back.type = 'button';
    back.textContent = 'رجوع';
    back.onclick = function () {
      tradeView = 'trade';
      render();
    };
    wrap.appendChild(back);
    body.appendChild(wrap);
  }

  global.Trading = {
    open: open,
    priceTick: tick,
    bgTick: function () {
      if (!markets.length) {
        loadHold();
        loadAlerts();
        buildMarkets();
      }
      checkAlerts();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
