(function () {
  var timeEl = document.getElementById('clockTime');
  var dateEl = document.getElementById('clockDate');
  var moneyEl = document.getElementById('money');
  var balance = 20;

  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function formatMoney(v) { return v.toFixed(2) + '$'; }

  function tick() {
    var now = new Date();
    timeEl.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes());
    dateEl.textContent = now.getDate() + '/' + (now.getMonth() + 1) + '/' + now.getFullYear();
  }

  moneyEl.textContent = formatMoney(balance);
  tick();
  setInterval(tick, 1000);

  function noop() {}
  document.getElementById('appRobloxStudio').onclick = function () {
    if (window.RobloxStudio) RobloxStudio.open();
  };
  document.getElementById('appCoinFactory').onclick = function () {
    if (window.CoinFactory) CoinFactory.open();
  };
  document.getElementById('appTrading').onclick = function () {
    if (window.Trading) Trading.open();
  };
  document.getElementById('appShop').onclick = noop;
  document.getElementById('appMyPC').onclick = function () { if (window.MyComputer) MyComputer.open(); };
  document.getElementById('appMail').onclick = function () { if (window.MessagesApp) MessagesApp.open(); };
  var _letterBtn = document.getElementById('appLetter');
  if (_letterBtn) _letterBtn.onclick = function () { if (window.LetterApp) LetterApp.open(); };
  document.getElementById('appDeskAI').onclick = function () {
    if (window.DeskAI) DeskAI.open();
  };

  // أنظمة تعمل دائماً حتى لو التطبيقات مغلقة
  function startBackgroundSystems() {
    // أرباح المابات + أسعار التداول
    setInterval(function () {
      if (window.RobloxStudio && typeof RobloxStudio.bgTick === 'function') {
        try { RobloxStudio.bgTick(); } catch (e) {}
      }
      if (window.Trading && typeof Trading.bgTick === 'function') {
        try { Trading.bgTick(); } catch (e) {}
      }
    }, 2000);
    // تغيّر أسعار العملات كل 8 ثوانٍ
    setInterval(function () {
      if (window.Trading && typeof Trading.priceTick === 'function') {
        try { Trading.priceTick(); } catch (e) {}
      }
    }, 8000);
  }
  startBackgroundSystems();

  window.WinDesk = {
    enterApp: function () {
      document.body.classList.add('app-open');
    },
    exitApp: function () {
      document.body.classList.remove('app-open');
      // أخفِ أي نوافذ ظاهرة؟ لا — كل تطبيق يغلق نفسه
    },

    getBalance: function () { return balance; },
    setBalance: function (v) {
      balance = Math.max(0, Number(v) || 0);
      moneyEl.textContent = formatMoney(balance);
    }
  };
})();

