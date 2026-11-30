/**
 * الرسائل — نفس إطار التطبيقات
 */
(function (global) {
  var win = null;
  var activeId = 'mom';
  var threads = null;

  function el(t,c,h){var n=document.createElement(t);if(c)n.className=c;if(h!=null)n.innerHTML=h;return n;}
  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
  function bal(){return global.WinDesk&&global.WinDesk.getBalance?global.WinDesk.getBalance():0;}
  function $(s,r){return (r||document).querySelector(s);}

  function defaultThreads() {
    return {
      mom: { name: 'أم', online: true, msgs: [
        { from: 'them', text: 'طلع من البيت. معك ٢٠ دولار وجهاز قديم. أثبت إنك تقدر.' },
        { from: 'them', text: 'ابن عمك كفين ترقّى. وأنت؟' },
        { from: 'them', text: 'ابحث عن شغل. أنا أشوفك.' }
      ]},
      scam: { name: 'Scammy Sam', online: true, msgs: [
        { from: 'them', text: 'Trust me bro. أرسل ٥٠$ وأرجعها لك ٢٠٠$ خلال ساعة.' },
        { from: 'them', text: 'فرصة مرة وحدة. محد راح يعرف.' }
      ]},
      kevin: { name: 'كفين', online: false, msgs: [
        { from: 'them', text: 'سمعت إن أمك طردتك. بالتوفيق… أو لا.' }
      ]}
    };
  }
  function load(){try{var r=localStorage.getItem('wd_msgs');if(r)threads=JSON.parse(r);}catch(e){}if(!threads)threads=defaultThreads();}
  function save(){try{localStorage.setItem('wd_msgs',JSON.stringify(threads));}catch(e){}}

  function maybeMom(){
    var b=bal(),t=threads.mom;if(!t)return;
    var last=t.msgs[t.msgs.length-1];
    if(b<50&&(!last||last.text.indexOf('لسا')<0)){t.msgs.push({from:'them',text:'لسا ما سويت شيء يذكر. الوقت يمشي.'});save();}
    else if(b>=10000&&(!last||last.text.indexOf('١٠')<0)){t.msgs.push({from:'them',text:'وصلت حوالي ١٠ آلاف؟ … ما توقعت. كمّل.'});save();}
    else if(b>=1000000&&(!last||last.text.indexOf('مليون')<0)){t.msgs.push({from:'them',text:'مليون. تمام. بس لا تنسى من وين جيت.'});save();}
  }

  function bringFront(){document.querySelectorAll('.win-window').forEach(function(w){w.style.zIndex='50';});if(win)win.style.zIndex='60';}
  function makeDrag(box,handle){
    var ox=0,oy=0,dragging=false;
    handle.addEventListener('pointerdown',function(e){if(e.target.closest('button'))return;dragging=true;ox=e.clientX-box.offsetLeft;oy=e.clientY-box.offsetTop;try{handle.setPointerCapture(e.pointerId);}catch(err){}bringFront();});
    handle.addEventListener('pointermove',function(e){if(!dragging)return;box.style.left=Math.max(0,e.clientX-ox)+'px';box.style.top=Math.max(0,e.clientY-oy)+'px';box.style.transform='none';});
    handle.addEventListener('pointerup',function(){dragging=false;});
  }

  function open(){
    load();maybeMom();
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
    win.innerHTML='<div class="win-titlebar" id="msgTitle"><span class="win-title">الرسائل</span><button type="button" class="win-close" id="msgClose">✕</button></div><div class="win-body" id="msgBody" style="padding:0"></div>';
    document.getElementById('desktop').appendChild(win);
    if (global.WinDesk && global.WinDesk.enterApp) global.WinDesk.enterApp();
    win.style.left = '0';
    win.style.top = '0';
    win.style.width = '100%';
    win.style.height = '100%';
    win.style.transform = 'none';
    win.style.right = '0';
    win.style.bottom = '0';
    $('#msgClose',win).onclick=function(){win.style.display='none'; if (global.WinDesk && global.WinDesk.exitApp) global.WinDesk.exitApp();};
    makeDrag(win,$('#msgTitle',win));
    bringFront();render();
  }

  function render(){
    var body=$('#msgBody',win);if(!body)return;body.innerHTML='';
    var layout=el('div','msg-layout');
    var left=el('div','msg-list');
    Object.keys(threads).forEach(function(id){
      var t=threads[id];
      var row=el('button','msg-contact'+(activeId===id?' on':''));
      row.type='button';
      row.innerHTML='<b>'+esc(t.name)+'</b><span>'+(t.online?'متصل':'غير متصل')+'</span>';
      row.onclick=function(){activeId=id;render();};
      left.appendChild(row);
    });
    layout.appendChild(left);
    var right=el('div','msg-chat');
    var th=threads[activeId];
    right.appendChild(el('div','msg-chat-head',esc(th.name)));
    var log=el('div','msg-log');
    th.msgs.forEach(function(m){log.appendChild(el('div','msg-bubble '+m.from,esc(m.text)));});
    right.appendChild(log);
    if(activeId==='scam'){
      var actions=el('div','msg-actions');
      var send=el('button','msg-danger');send.type='button';send.textContent='أرسل ٥٠$';
      send.onclick=function(){
        var b=bal();if(b<50)return;
        global.WinDesk.setBalance(b-50);
        th.msgs.push({from:'me',text:'أرسلت ٥٠$'});
        th.msgs.push({from:'them',text:'Nice try. الفلوس راحت.'});
        save();render();
      };
      var block=el('button','msg-ok');block.type='button';block.textContent='حظر';
      block.onclick=function(){th.msgs.push({from:'me',text:'[تم الحظر]'});save();render();};
      actions.appendChild(send);actions.appendChild(block);right.appendChild(actions);
    } else if(activeId==='mom'){
      var actions2=el('div','msg-actions');
      var reply=el('button','msg-ok');reply.type='button';reply.textContent='أرد: أشتغل على الكمبيوتر';
      reply.onclick=function(){
        th.msgs.push({from:'me',text:'أشتغل من الكمبيوتر. بوصل للمليون.'});
        th.msgs.push({from:'them',text:'على الكمبيوتر؟؟ شفنا.'});
        save();render();
      };
      actions2.appendChild(reply);right.appendChild(actions2);
    }
    layout.appendChild(right);body.appendChild(layout);
  }

  global.MessagesApp={open:open};
})(typeof window!=='undefined'?window:globalThis);
