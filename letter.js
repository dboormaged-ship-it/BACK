/**
 * خطاب — تطبيق جديد فقط
 */
(function (global) {
  var win = null;
  var selected = 0;
  function el(t,c,h){var n=document.createElement(t);if(c)n.className=c;if(h!=null)n.innerHTML=h;return n;}
  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
  function bal(){return global.WinDesk&&global.WinDesk.getBalance?global.WinDesk.getBalance():0;}
  function $(s,r){return (r||document).querySelector(s);}
  function bringFront(){document.querySelectorAll('.win-window').forEach(function(w){w.style.zIndex='50';});if(win)win.style.zIndex='60';}
  function makeDrag(box,handle){
    var ox=0,oy=0,dragging=false;
    handle.addEventListener('pointerdown',function(e){if(e.target.closest('button'))return;dragging=true;ox=e.clientX-box.offsetLeft;oy=e.clientY-box.offsetTop;try{handle.setPointerCapture(e.pointerId);}catch(err){}bringFront();});
    handle.addEventListener('pointermove',function(e){if(!dragging)return;box.style.left=Math.max(0,e.clientX-ox)+'px';box.style.top=Math.max(0,e.clientY-oy)+'px';box.style.transform='none';});
    handle.addEventListener('pointerup',function(){dragging=false;});
  }
  function letters(){
    var b=bal();
    return [
      {title:'إشعار الطرد',from:'أم',body:'بسم الله.\n\nمن اليوم ما لك غرفة هنا. معك عشرين دولار والجهاز القديم.\nابحث عن رزقك. لا ترجع إلا وإنت واقف على رجلك.\n\n— أمك'},
      {title:'تذكير',from:'أم',body:'سمعت إنك لسا على الكمبيوتر.\nابن عمك كفين يشتغل. وأنت؟\nأثبت لي إن الطرد ما كان نهاية.\n\n— أمك'},
      {title:'إثبات',from:'أم',body:b>=10000?'وصلني إن معك تقريباً عشرة آلاف.\nما صدّقت من أول مرة.\nكمّل. الهدف أكبر.\n\n— أمك':'لسا مقفول.\nيلزم ١٠٬٠٠٠$ لفتح محتوى هذا الخطاب.\n\n— النظام'},
      {title:'المليون',from:'النظام',body:b>=1000000?'تجاوزت المليون.\nالخطاب هذا يفتح لك باب النهاية… لاحقاً.\n\n— MatrixOS':'مقفول.\nيلزم ١٬٠٠٠٬٠٠٠$.'}
    ];
  }
  function open(){
    if(win){win.style.display='flex';
    if (global.WinDesk && global.WinDesk.enterApp) global.WinDesk.enterApp();
    win.style.left = '0';
    win.style.top = '0';
    win.style.width = '100%';
    win.style.height = '100%';
    win.style.transform = 'none';
    win.style.right = '0';
    win.style.bottom = '0';bringFront();render();return;}
    win=el('div','win-window');
    win.innerHTML='<div class="win-titlebar" id="letTitle"><span class="win-title">خطاب</span><button type="button" class="win-close" id="letClose">✕</button></div><div class="win-body" id="letBody" style="padding:0"></div>';
    document.getElementById('desktop').appendChild(win);
    if (global.WinDesk && global.WinDesk.enterApp) global.WinDesk.enterApp();
    win.style.left = '0';
    win.style.top = '0';
    win.style.width = '100%';
    win.style.height = '100%';
    win.style.transform = 'none';
    win.style.right = '0';
    win.style.bottom = '0';
    $('#letClose',win).onclick=function(){win.style.display='none'; if (global.WinDesk && global.WinDesk.exitApp) global.WinDesk.exitApp();};
    makeDrag(win,$('#letTitle',win));
    bringFront();render();
  }
  function render(){
    var body=$('#letBody',win);if(!body)return;body.innerHTML='';
    var list=letters();
    var layout=el('div','let-layout');
    var side=el('div','let-side');
    list.forEach(function(L,i){
      var b=el('button','let-item'+(selected===i?' on':''));b.type='button';
      b.innerHTML='<b>'+esc(L.title)+'</b><span>'+esc(L.from)+'</span>';
      b.onclick=function(){selected=i;render();};
      side.appendChild(b);
    });
    layout.appendChild(side);
    var paper=el('div','let-paper');
    var L=list[selected]||list[0];
    paper.innerHTML='<div class="let-meta">من: '+esc(L.from)+'</div><h3>'+esc(L.title)+'</h3><pre class="let-text">'+esc(L.body)+'</pre>';
    layout.appendChild(paper);body.appendChild(layout);
  }
  global.LetterApp={open:open};
})(typeof window!=='undefined'?window:globalThis);
