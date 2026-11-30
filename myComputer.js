/**
 * حاسوبي — نفس إطار التطبيقات
 */
(function (global) {
  var win = null;
  var view = 'root';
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
  function open(){
    if(win){win.style.display='flex';
    if (global.WinDesk && global.WinDesk.enterApp) global.WinDesk.enterApp();
    win.style.left = '0';
    win.style.top = '0';
    win.style.width = '100%';
    win.style.height = '100%';
    win.style.transform = 'none';
    win.style.right = '0';
    win.style.bottom = '0';bringFront();view='root';render();return;}
    win=el('div','win-window');
    win.innerHTML='<div class="win-titlebar" id="pcTitle"><span class="win-title">حاسوبي</span><button type="button" class="win-close" id="pcClose">✕</button></div><div class="win-body" id="pcBody"></div>';
    document.getElementById('desktop').appendChild(win);
    if (global.WinDesk && global.WinDesk.enterApp) global.WinDesk.enterApp();
    win.style.left = '0';
    win.style.top = '0';
    win.style.width = '100%';
    win.style.height = '100%';
    win.style.transform = 'none';
    win.style.right = '0';
    win.style.bottom = '0';
    $('#pcClose',win).onclick=function(){win.style.display='none'; if (global.WinDesk && global.WinDesk.exitApp) global.WinDesk.exitApp();};
    makeDrag(win,$('#pcTitle',win));
    bringFront();render();
  }
  function render(){
    var body=$('#pcBody',win);if(!body)return;body.innerHTML='';
    if(view==='root'){
      body.appendChild(el('div','pc-path','هذا الكمبيوتر'));
      var grid=el('div','pc-grid');
      [['C:','القرص المحلي (C:)','root'],['📄','المستندات','docs'],['⚙️','خصائص النظام','props']].forEach(function(x){
        var b=el('button','pc-item');b.type='button';
        b.innerHTML='<span class="pc-ico">'+x[0]+'</span><span>'+x[1]+'</span>';
        b.onclick=function(){if(x[2]==='docs')view='docs';else if(x[2]==='props')view='props';render();};
        grid.appendChild(b);
      });
      body.appendChild(grid);
    } else if(view==='docs'){
      body.appendChild(el('div','pc-path','المستندات'));
      var list=el('div','pc-files');
      ['ملاحظة_طرد.txt — أمك طردتك. ابدأ من ٢٠$.','هدف.txt — اوصل المليون.','رصيد_حالي.txt — '+bal().toFixed(2)+'$'].forEach(function(line){
        list.appendChild(el('div','pc-file',esc(line)));
      });
      body.appendChild(list);
      var back=el('button','rbx-sec');back.type='button';back.textContent='رجوع';
      back.onclick=function(){view='root';render();};body.appendChild(back);
    } else {
      body.appendChild(el('div','pc-path','خصائص النظام'));
      body.appendChild(el('div','pc-props',
        '<p><b>الجهاز:</b> PC قديم — MatrixOS</p><p><b>الرام:</b> ٥ جيجا</p><p><b>الحالة:</b> طُردت · الرصيد '+bal().toFixed(2)+'$</p><p><b>الهدف:</b> المليون</p>'));
      var back2=el('button','rbx-sec');back2.type='button';back2.textContent='رجوع';
      back2.onclick=function(){view='root';render();};body.appendChild(back2);
    }
  }
  global.MyComputer={open:open};
})(typeof window!=='undefined'?window:globalThis);
