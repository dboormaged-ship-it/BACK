/**
 * DeskAI — مساعد اللعبة فقط (ملف مستقل)
 * إجابات مركّبة حسب السؤال، مو ردود ثابتة لائحة.
 */
(function (global) {
  var win = null;
  var history = [];

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // ——— معرفة اللعبة (قطع تُركَّب حسب السؤال) ———
  var KB = {
    studio: [
      'استديو روبلوكس هو أول تطبيق تبني فيه مابات: من الأيقونة على سطح المكتب تفتح النافذة.',
      'لإنشاء ماب تضغط «انشاء ماب» وتجاوب خمس أسئلة: الاسم (5–10 أحرف)، الفكرة، سبب اللعب، عدد لاعبي السيرفر، والتعاون.',
      'بعد الإنشاء يظهر الماب بحالة «جارِ الأنشاء» وتفتحه عشان تطوّره من أدوات: تصليح، قائمة، رسوم، برمجة، مبنى.',
      'كل إجابة صحيحة على أدوات التطوير ترفع نسبة التطوير. من 50٪ تقدر تدخل إعداد النشر.',
      'عند النشر تختار شكل الأيقونة (بعضها بفلوس) وميزانية إعلان، ثم «الانتهاء» عشان ينزل الماب.',
      'الماب المنشور تفتحه مرة ثانية وتشوف إحصائيات اللاعبين والزيارات والربح، وفي تحديث وإعلانات.'
    ],
    update: [
      'التحديث من صفحة إحصائيات الماب المنشور: زر «التحديث».',
      'تظهر نفس أدوات التطوير (تصليح، قائمة، رسوم، برمجة، مبنى). تحتاج من 1 إلى 3 إجابات صحيحة ثم زر «تحديث».',
      'التحديث يرفع اللاعبين ويملأ نسبة التطوير ويؤثر على الأرقام تدريجياً.'
    ],
    money: [
      'الرصيد يظهر أسفل يمين الشاشة جنب الساعة، ويبدأ من 20.00$.',
      'أرباح المابات المنشورة تُضاف لحسابك تلقائياً مع الوقت حسب اللاعبين والإعلانات.',
      'الإعلان يُخصم من رصيدك ومن إحصائيات ربح الماب (ممكن يصير الربح سالب بالأحمر).',
      'أيقونة «قوي ومبتكر» في النشر تكلف 200$ من رصيدك إن اخترتها.'
    ],
    ads: [
      'في إحصائيات الماب في أزرار إعلان: 10$، 100$، 1000$، 10000$، 100000$.',
      'كل ما زاد مبلغ الإعلان زاد عدد اللاعبين أكثر، والربح ينقص بنفس مبلغ الإعلان من إحصائيات الماب.',
      'لازم يكون عندك رصيد يكفي؛ وإلا يظهر أن الرصيد غير كافٍ.'
    ],
    menu: [
      'أداة القائمة داخل التطوير: مربع أزرق متوسط تسحب فيه أزرار الإعدادات والنقاط والمتجر.',
      'الصحيح: الإعدادات والنقاط في الزوايا العلوية يمين أو يسار، والمتجر في منتصف الجانب يمين أو يسار.',
      'لو حطيتها بمكان غلط ما تزيد نسبة التطوير.'
    ],
    apps: [
      'على سطح المكتب: استديو روبلوكس، مصنع العملات، منصة التداول، المتجر، حاسوبي، الرسائل، وDeskAI.',
      'حالياً استديو روبلوكس وDeskAI هم اللي فيهم شغل فعلي؛ باقي التطبيقات أيقونات للمرحلة الجاية.'
    ],
    desktop: [
      'اللعبة محاكاة سطح مكتب ويندوز: خلفية، شريط مهام، ساعة، رصيد، وأيقونات تطبيقات.',
      'تفتح التطبيقات من الأيقونات على سطح المكتب.'
    ],
    progress: [
      'نسبة التطوير تزيد بالإجابات الصحيحة داخل أدوات التطوير أو التحديث.',
      'لو بقيت صفر تأكد أنك تختار الخيار الصحيح مو الخاطئ، وبعدها ترجع تشوف الشريط فوق اسم الماب.'
    ],
    multi: [
      'تقدر تسوي أكثر من ماب: كل مرة «انشاء ماب» من شاشة الاستديو الرئيسية.',
      'كل ماب له تطويره وإحصائياته وإعلاناته لوحده.'
    ]
  };

  function norm(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[أأإآ]/g, 'ا')
      .replace(/[ىي]/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[^\u0600-\u06FFa-z0-9\s$]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // مواضيع خارج اللعبة
  function isOffTopic(q) {
    var off = [
      'طقس', 'جو', 'مطر', 'سياسه', 'سياس', 'انتخاب', 'دين', 'صلاه', 'كره قدم حقيقي',
      'وصفه', 'طبخ', 'رياضيات بحت', 'فيزياء كون', 'برمجة بايثون عام', 'اخبار',
      'طبي', 'مرض', 'دواء', 'حب', 'علاقات عاطفيه', 'فيلم', 'مسلسل', 'اغنيه'
    ];
    // استثناءات: كرة داخل الماب / برمجة الماب
    if (/ماب|استديو|لعبه|روبلكس|روبلوكس|اعلان|رصيد|تطوير/.test(q)) return false;
    for (var i = 0; i < off.length; i++) {
      if (q.indexOf(off[i]) >= 0) return true;
    }
    // أسئلة عامة جداً بدون أي كلمة من عالم اللعبة
    var gameWords = [
      'ماب', 'استديو', 'روبلكس', 'روبلوكس', 'اعلان', 'فلوس', 'رصيد', 'دولار', 'تطوير',
      'تصليح', 'برمجه', 'قائمه', 'مبنى', 'لاعب', 'نشر', 'تحديث', 'سطح', 'مكتب',
      'تطبيق', 'ايقونه', 'متجر', 'تداول', 'مصنع', 'عملات', 'desk', 'ai', 'حاسوب',
      'رسائل', 'اربح', 'نسبه', 'احصائ'
    ];
    var hit = 0;
    for (var j = 0; j < gameWords.length; j++) {
      if (q.indexOf(gameWords[j]) >= 0) hit++;
    }
    if (hit === 0 && q.length > 8) {
      // ممكن سؤال عام
      if (/^(من انت|ما اسمك|كيفك|مرحبا|السلام)/.test(q)) return false;
      if (/عواصم|رؤساء|تاريخ الحرب|وصفه|كم درجه/.test(q)) return true;
    }
    return false;
  }

  function scoreTopic(q, keys) {
    var s = 0;
    keys.forEach(function (k) {
      if (q.indexOf(k) >= 0) s += 1;
    });
    return s;
  }

  function pickTopics(q) {
    var topics = [];
    var table = [
      ['studio', ['استديو', 'ماب', 'انشاء', 'انشئ', 'روبلكس', 'روبلوكس', 'نشر', 'فكره ماب']],
      ['update', ['تحديث', 'احدث', 'حدث الماب']],
      ['money', ['فلوس', 'رصيد', 'دولار', 'ربح', 'اربح', 'حسابي', '20', 'مبلغ']],
      ['ads', ['اعلان', 'اعلانات', 'دعايه']],
      ['menu', ['قائمه', 'اعدادات', 'نقاط', 'متجر موضع', 'ازرق']],
      ['progress', ['نسبه', 'تطوير', 'صفر', 'ما يزيد', 'تصليح', 'برمجه', 'مبنى', 'رسوم']],
      ['apps', ['تطبيق', 'ايقونه', 'مصنع', 'تداول', 'رسائل', 'حاسوب']],
      ['desktop', ['سطح', 'مكتب', 'ويندوز', 'خلفيه', 'ساعه']],
      ['multi', ['اكثر من ماب', 'مابات', 'مابين', 'عدة ماب']]
    ];
    table.forEach(function (row) {
      var sc = scoreTopic(q, row[1]);
      if (sc > 0) topics.push({ id: row[0], sc: sc });
    });
    topics.sort(function (a, b) { return b.sc - a.sc; });
    return topics;
  }

  function compose(q) {
    var topics = pickTopics(q);
    if (!topics.length) {
      // حاول يجاوب بشكل عام عن اللعبة
      return (
        'ما ربطت سؤالك بجزء واضح من اللعبة، بس أقدر أساعدك داخلها فقط. ' +
        'مثلاً: كيف أنشئ ماب، كيف أرفع التطوير، كيف الإعلانات، وين الرصيد، أو وش التطبيقات الموجودة. ' +
        'صِغ السؤال بكلمات من اللعبة (ماب، استديو، رصيد، إعلان، تحديث…) عشان أفصل لك الخطوات.'
      );
    }

    var parts = [];
    var used = {};
    var maxTopics = Math.min(3, topics.length);
    for (var i = 0; i < maxTopics; i++) {
      var id = topics[i].id;
      if (used[id]) continue;
      used[id] = 1;
      var lines = KB[id] || [];
      // اختر سطوراً مختلفة حسب طول السؤال وتجزئة بسيطة
      var seed = 0;
      for (var c = 0; c < q.length; c++) seed += q.charCodeAt(c);
      var nLines = lines.length <= 2 ? lines.length : 2 + (seed % Math.min(2, lines.length - 1));
      nLines = Math.min(lines.length, Math.max(1, nLines));
      var start = seed % lines.length;
      for (var k = 0; k < nLines; k++) {
        parts.push(lines[(start + k) % lines.length]);
      }
    }

    // جمل ربط حسب صيغة السؤال
    var lead = '';
    if (/كيف|وش اسوي|كيف اقدر|طريقة/.test(q)) lead = 'باختصار عملي: ';
    else if (/ليش|لماذا|سبب/.test(q)) lead = 'السبب داخل نظام اللعبة: ';
    else if (/وين|اين|فين/.test(q)) lead = 'المكان في الواجهة: ';
    else if (/كم|عدد|قديش/.test(q)) lead = 'بالنسبة للأرقام في اللعبة: ';
    else lead = 'حسب نظام اللعبة: ';

    // تفصيل إضافي لو سأل عن خطأ معيّن
    if (/ما يزيد|ما يزود|صفر|ما يشتغل/.test(q)) {
      parts.push('تأكد أنك تختار الإجابة الصحيحة مو الخاطئة، وأنك رجعت لشاشة الماب لتشوف الشريط والنسبة بعد ما تسكّر نافذة السؤال.');
    }
    if (/قائمه/.test(q) && /غلط|ما/.test(q)) {
      parts.push('جرّب سحب الإعدادات والنقاط للأعلى يمين أو يسار، والمتجر لمنتصف الطرف، ثم تأكيد المواضع.');
    }

    // إزالة تكرار متتال
    var out = [];
    parts.forEach(function (line) {
      if (out.indexOf(line) < 0) out.push(line);
    });
    return lead + out.join(' ');
  }

  function reply(raw) {
    var q = norm(raw);
    if (!q) return 'اكتب سؤالاً عن اللعبة: المابات، الاستديو، الرصيد، الإعلانات، التطوير…';

    if (/^(من انت|مين انت|ما اسمك|وش اسمك)/.test(q)) {
      return 'أنا DeskAI، مساعد داخل هاللعبة فقط. أشرح لك الاستديو والمابات والرصيد والإعلانات والتطبيقات هنا، وما أدخل بمواضيع برا اللعبة.';
    }
    if (/^(مرحبا|هلا|السلام|اهلا|كيفك)/.test(q)) {
      return 'هلا. اسألني أي شيء عن اللعبة: إنشاء ماب، التطوير، النشر، الإعلانات، الرصيد، أو باقي الأيقونات.';
    }

    if (isOffTopic(q)) {
      return 'هذا برا نطاق اللعبة، فما أقدر أرد عليه هنا. اسألني عن الاستديو، المابات، الفلوس، الإعلانات، أو التطبيقات على سطح المكتب.';
    }

    return compose(q);
  }

  function open() {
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
      bring();
      return;
    }
    win = el('div', 'win-window dai-win');
    win.innerHTML =
      '<div class="win-titlebar" id="daiTitle">' +
      '  <span class="win-title">DeskAI</span>' +
      '  <button type="button" class="win-close" id="daiClose">✕</button>' +
      '</div>' +
      '<div class="win-body dai-body">' +
      '  <div class="dai-log" id="daiLog"></div>' +
      '  <div class="dai-input-row">' +
      '    <input type="text" id="daiIn" placeholder="اسأل عن اللعبة فقط…" autocomplete="off" />' +
      '    <button type="button" id="daiSend">إرسال</button>' +
      '  </div>' +
      '</div>';
    document.getElementById('desktop').appendChild(win);
    if (global.WinDesk && global.WinDesk.enterApp) global.WinDesk.enterApp();
    win.style.left = '0';
    win.style.top = '0';
    win.style.width = '100%';
    win.style.height = '100%';
    win.style.transform = 'none';
    win.style.right = '0';
    win.style.bottom = '0';
    document.getElementById('daiClose').onclick = function () { win.style.display = 'none'; if (global.WinDesk && global.WinDesk.exitApp) global.WinDesk.exitApp(); };
    makeDrag(win, document.getElementById('daiTitle'));
    document.getElementById('daiSend').onclick = send;
    document.getElementById('daiIn').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') send();
    });
    push('ai', 'أنا DeskAI. أسألني أي سؤال عن هاللعبة (مابات، فلوس، إعلانات، تطبيقات…). برا اللعبة ما أرد.');
    bring();
  }

  function bring() {
    document.querySelectorAll('.win-window').forEach(function (w) { w.style.zIndex = '50'; });
    if (win) win.style.zIndex = '70';
  }

  function makeDrag(box, handle) {
    var ox = 0, oy = 0, dragging = false;
    handle.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      dragging = true;
      ox = e.clientX - box.offsetLeft;
      oy = e.clientY - box.offsetTop;
      try { handle.setPointerCapture(e.pointerId); } catch (err) {}
      bring();
    });
    handle.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      box.style.left = Math.max(0, e.clientX - ox) + 'px';
      box.style.top = Math.max(0, e.clientY - oy) + 'px';
      box.style.transform = 'none';
    });
    handle.addEventListener('pointerup', function () { dragging = false; });
  }

  function push(who, text) {
    var log = document.getElementById('daiLog');
    if (!log) return;
    var row = el('div', 'dai-msg ' + who);
    row.textContent = text;
    log.appendChild(row);
    log.scrollTop = log.scrollHeight;
    history.push({ who: who, text: text });
  }

  function send() {
    var inp = document.getElementById('daiIn');
    var text = (inp && inp.value || '').trim();
    if (!text) return;
    inp.value = '';
    push('me', text);
    var ans = reply(text);
    setTimeout(function () { push('ai', ans); }, 120);
  }

  global.DeskAI = { open: open };
})(typeof window !== 'undefined' ? window : globalThis);
