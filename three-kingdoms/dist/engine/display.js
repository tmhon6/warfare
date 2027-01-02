/* Fullscreen belongs to the document. Replacing the map with a duel keeps the same session. */
(function(W){
  'use strict';
  const root=document.documentElement;
  const enter=root.requestFullscreen||root.webkitRequestFullscreen;
  const exit=document.exitFullscreen||document.webkitExitFullscreen;
  const active=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
  // Media and gallery pages share this menu but do not load the book editions.
  const local=(en,ko,tw,ja,cn)=>W.local(en,ko,tw,ja,cn);
  const label=()=>active()?local('Exit full screen','전체 화면 종료','退出全螢幕','全画面を終了','退出全屏'):
    local('Full screen','전체 화면','全螢幕','全画面','全屏');
  const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+
    '<path class="expand" d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>'+
    '<path class="shrink" d="M3 8h5V3m8 0v5h5m0 8h-5v5M8 21v-5H3"/></svg>';
  // The same bare icon wherever it appears. Its name stays in the title and label for screen readers.
  W.screenButton=()=>'<button type="button" class="screenToggle" title="'+label()+'" aria-label="'+label()+'" aria-pressed="'+active()+'">'+icon+'</button>';
  W.syncScreen=()=>{
    for(const el of document.querySelectorAll('.screenToggle')){
      el.title=label();el.setAttribute('aria-label',el.title);
      el.setAttribute('aria-pressed',String(active()));
      const span=el.querySelector('span');if(span)span.textContent=el.title;
    }
  };
  const message=document.createElement('div');
  message.id='screenNotice';message.setAttribute('role','status');message.hidden=true;document.body.append(message);
  let timeout,busy=false;
  function hide(){clearTimeout(timeout);message.hidden=true;}
  function notice(text){
    hide();
    const dialogs=document.querySelectorAll('dialog[open]');
    (dialogs[dialogs.length-1]||document.body).append(message);
    message.textContent=text;message.hidden=false;
    timeout=setTimeout(hide,4500);
  }
  // Which edge of a full screen the camera takes a strip from: top, left or right.
  const probe=document.createElement('div');
  probe.style.cssText='position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;box-sizing:content-box;width:0;height:0;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) 0 env(safe-area-inset-left,0px)';
  document.body.append(probe);
  function edges(){
    const s=getComputedStyle(probe),[top,right,left]=[s.paddingTop,s.paddingRight,s.paddingLeft].map(parseFloat);
    const cut=!active()?'':top>14&&innerHeight>innerWidth?'top':left>14&&left>=right?'left':right>14?'right':'';
    if((root.dataset.cut||'')===cut)return;
    if(cut)root.dataset.cut=cut;else delete root.dataset.cut;
    window.dispatchEvent(new Event('resize'));
  }
  if(window.ResizeObserver)new ResizeObserver(edges).observe(probe,{box:'border-box'});
  window.addEventListener('resize',edges);
  function changed(){hide();W.syncScreen();edges();}
  function unavailable(){
    notice(local('Full screen is unavailable here. Try opening the game in your browser.',
      '여기에서는 전체 화면을 사용할 수 없습니다. 브라우저에서 게임을 열어 보세요.',
      '這裡不支援全螢幕。請用瀏覽器開啟遊戲。','ここでは全画面にできません。ブラウザでゲームを開いてください。'));
  }
  async function toggle(){
    if(busy)return;
    hide();busy=true;
    const leaving=active();
    try{
      // Keep the request inside the tap and let the device handle rotation.
      if(leaving)await exit.call(document);
      else if(!enter||!exit)unavailable();
      else await enter.call(root,{navigationUI:'hide'});
    }catch{
      if(leaving)notice(local('Use Back or Esc to exit full screen.','뒤로 가기 또는 Esc로 전체 화면을 종료하세요.','按返回或 Esc 退出全螢幕。','戻るか Esc で全画面を終了します。'));
      else if(document.fullscreenEnabled)notice(local('Your browser didn’t allow full screen.',
        '브라우저에서 전체 화면을 허용하지 않았습니다.','瀏覽器未允許全螢幕。','ブラウザが全画面表示を許可しませんでした。'));
      else unavailable();
    }finally{busy=false;W.syncScreen();}
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('.screenToggle');
    if(!button)return;
    event.preventDefault();event.stopPropagation();
    // Close just the menu, preserving the current chapter, scene or order.
    const menu=button.closest('dialog.navList');
    if(menu)menu.close();
    else if(button.closest('.menuSheet.menu,.practiceMenu'))button.closest('#box').querySelector('.sheetHead .navBack').click();
    void toggle();
  },true);
  document.addEventListener('fullscreenchange',changed);
  document.addEventListener('webkitfullscreenchange',changed);
  window.addEventListener('pageshow',changed);
})(window.WARFARE);
