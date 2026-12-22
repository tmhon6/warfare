// Shared modal layers. A side story never replaces a battlefield or reading surface.
(function(W){
'use strict';
const tx=(en,ko)=>W.ui==='ko'?ko:en;
const btn=(key,label,style='')=>'<button type="button" class="'+style+'" data-side="'+key+'">'+label+'</button>';
const red=()=>({hangul:'적토마 (赤兔馬)',ko:'Jeoktoma (赤兔馬)',hanja:'赤兔馬',hanzi:'赤兔马',kanji:'赤兎馬',ja:'Sekitoba (赤兎馬)'})[W.lang]||'Red Hare (赤兔馬)';
const sheet=(name,title,onclose)=>{
 const d=document.createElement('dialog');
 d.className='extraView '+name;
 d.setAttribute('aria-label',title);
 d.innerHTML='<header>'+W.nav.menu()+'<h2>'+title+'</h2>'+btn('close',W.nav.back(),'navKey navBack')+'</header><main></main>';
 const old=document.activeElement;
 d.addEventListener('click',e=>{if(e.target.closest('.battlePicker a[href]'))return;e.stopPropagation();const b=e.target.closest('[data-side]');if(!b)return;const k=b.dataset.side;if(k==='close')d.close();else d.act?.(k);});
 for(const k of ['keydown','keyup','pointerdown'])d.addEventListener(k,e=>e.stopPropagation());
 d.onclose=()=>{d.remove();onclose?.();if(old?.isConnected)old.focus({preventScroll:true});};
 document.body.append(d);d.showModal();d.view=d.querySelector('main');return d;
};
W.granary=g=>{
 const s=g.s,me=s.player,stock=s.fac[me].grain,linked=g.supplyRoads(me),cut=g.owned(me).filter(id=>!linked.has(id));
 const d=sheet('watchCouncil',tx('Grain reserves','군량 창고'));
 const names=cut.map(id=>W.nm(g.P[id])).join(', ');
 d.view.innerHTML='<div class="watchPlan"><section class="watchBanner"><small>'+g.date()+'</small><h3>'+
   tx('Grain ','군량 ')+stock+' / 30</h3><p>'+g.date(s.turn+1)+'  +'+Math.min(30-stock,g.grainDue(me,s.turn+1))+'</p></section>'+
   '<div class="supplyNotes"><p>'+tx('Autumn harvest','가을 수확')+'  +'+g.harvest(me)+' · '+linked.size+tx(' cities linked to your capital. Other seasons bring 1 grain each.','개 성이 수도와 연결됩니다. 다른 계절에는 1씩 들어옵니다.')+'</p>'+
   '<p>'+tx('Attacks cost 1 grain per 5,000 troops, rounded up. A cut road costs 1 more. Short rations reduce attack by up to 20%. Friendly marches are free.',
    '공격 시 5천 명마다 군량 1을 씁니다(올림). 보급로가 끊기면 1이 더 듭니다. 부족하면 공격력이 최대 20% 낮아집니다. 아군 이동은 무료입니다.')+'</p>'+
   '<p>'+tx('Send 1 grain to a city for +50% defense this season. If empty, buy the delivery for 2 gold.','한 성에 군량 1을 보내면 이번 계절 수비력 +50%. 군량이 없으면 금 2로 구입합니다.')+'</p>'+
   (names?'<p>'+tx('Cut off · ','고립 · ')+names+'</p>':'')+
   '<p class="hint">'+tx('At Wuzhang Plains, soldiers grew food near the front to keep the expedition supplied.','오장원에서 병사들은 군량을 확보하기 위해 전선 가까이에서 농사를 지었습니다.')+'</p></div></div>';
};
W.intercept=(g,b,resolve)=>{
 const d=document.createElement('dialog');
 d.className='defenseChoice';d.setAttribute('aria-labelledby','defenseTitle');
 d.innerHTML='<section><small>'+g.date()+' · '+W.nm(g.F[b.att])+'</small><h2 id="defenseTitle">'+tx('Defend ','방어 · ')+W.nm(g.P[b.to])+'</h2><p>'+
   W.nm(g.P[b.from])+' → '+W.nm(g.P[b.to])+'</p><p>'+Math.round(b.n*1000).toLocaleString()+tx(' attacking · ','명 공격 · ')+Math.round(b.D*1000).toLocaleString()+tx(' defending','명 수비')+
   '</p><p>'+tx('Chance to hold on the map · ','지도 수비 성공률 · ')+Math.round(100*(1-W.captureChance(g.forecast(b.from,b.to,b.n))))+'%</p>'+
   btn('lead',tx('Lead the defense','직접 수비'),'btn gold')+btn('auto',tx('Resolve on map','지도에서 해결'),'btn')+
   '<small>'+tx('You may take command once per season.','한 계절에 한 번 직접 지휘할 수 있습니다.')+'</small></section>';
 d.oncancel=e=>e.preventDefault();
 d.onclick=e=>{e.stopPropagation();const el=e.target.closest('[data-side]');if(!el||!d.open)return;d.close();d.remove();resolve(el.dataset.side==='lead');};
 document.body.append(d);d.showModal();
};
// One planning surface for the campaign and the rewindable spring lesson.
W.defenseCouncil=(g,city,lesson,commit)=>{
 const s=g.s,me=s.player,own=s.prov[city];
 if(!own||own.owner!==me||s.over)return;
 const place=id=>W.nm(g.P[id]),count=n=>Math.round(n*1000).toLocaleString('en-US');
 const watch=s.grainWatch?.turn===s.turn?s.grainWatch.city:null;
 const routes=g.adj[city].filter(id=>g.owns(me,id)&&g.maxSend(id));
 const title=tx('Defend ','수비 · ')+place(city);
 const d=sheet('watchCouncil',title);
 const cost=g.rules.recruitCost,price=g.guardPrice();
 const option=id=>'<option value="'+id+'">'+(id===city?tx('Recruit here · '+cost+' gold per 1,000','현지 모집 · 1천 명당 금 '+cost):place(id)+' → '+place(city))+'</option>';
 d.view.innerHTML='<div class="watchPlan"><section class="watchBanner"><small></small><h3></h3><p></p></section>'+
 '<div class="watchOrders"><label>'+tx('Reinforce from','지원 출발지')+'<select>'+[...routes,city].map(option).join('')+'</select></label>'+
 '<div class="watchCount">'+btn('less','−')+'<strong></strong>'+btn('more','+')+'</div><small class="stay"></small>'+
 '<label class="ration"><input type="checkbox"><span><b>'+(price?tx('Send grain · 2 gold','군량 수송 · 금 2'):tx('Send 1 grain · ','군량 1 수송 · 보유 ')+s.fac[me].grain)+'</b><small></small></span></label></div>'+
 '<div class="watchRead" role="status"><b></b><div><i></i></div><p></p></div></div>'+
 '<footer>'+btn('commit',tx('Give orders','명령 확정'),'gold')+'</footer>';
 const q=key=>d.view.querySelector(key),source=q('select'),box=q('input'),go=q('[data-side=commit]'),minus=q('[data-side=less]'),plus=q('[data-side=more]');
 source.setAttribute('aria-label',tx('Reinforce from','지원 출발지'));
 minus.setAttribute('aria-label',tx('Send 1,000 fewer','1천 명 감소'));plus.setAttribute('aria-label',tx('Send 1,000 more','1천 명 증가'));
 q('.ration small').textContent=watch?tx('This season’s grain went to ','이번 계절 수송지 · ')+place(watch):
 tx('One city per season. +50% defense until next turn.','계절마다 한 성에만 보냅니다. 다음 턴까지 수비력 +50%.');
 let n=lesson?2:0;
 const order=()=>({from:source.value,n,grain:box.checked});
 function paint(){
   const from=source.value,local=from===city,gold=s.fac[me].gold;
   const cap=local?Math.min(g.recruitMax(me),Math.floor((gold-(box.checked?price:0))/cost)):g.maxSend(from);
   n=Math.min(Math.max(0,n),Math.max(0,cap));
   box.disabled=!!watch||gold-(local?n*cost:0)<price;
   const {ok,held,threat,def,gold:left,source:origin,leaders}=g.guardTrial(city,order());
   minus.disabled=!n;plus.disabled=n>=cap;go.disabled=!ok;
   q('.watchCount strong').textContent=(local?tx('Raise ','모집 '):tx('Send ','지원 '))+count(n);
   q('.stay').textContent=local?tx('New recruits can march next season.','새 병력은 다음 계절부터 출진할 수 있습니다.'):
     place(from)+' · '+count(origin.troops)+tx(' stay behind',' 잔류')+(n&&n*2>=s.prov[from].troops&&g.gensAt(from,me).length?tx(' · Officers ride too',' · 장수 동행'):'');
   q('.watchBanner small').textContent=lesson?tx('PRACTICE  /  Try grain with 2,000','연습  /  2천 명과 군량을 보내세요'):g.date();
   q('.watchBanner h3').textContent=place(city)+'   '+count(own.troops)+' → '+count(held.troops);
   q('.watchBanner p').textContent=tx('Defense ×','수비력 ×')+def.toFixed(2)+'   ·   '+tx('Gold left ','남는 금 ')+left;
   const risk=threat?W.captureChance(threat.r):0;
   q('.watchRead b').textContent=threat?tx('Risk if ','적군 ')+count(threat.n)+tx(' march from ',' 출발 · ')+place(threat.from)+'   ·   '+W.campaign.chance(threat.r):tx('No open enemy road with spare troops.','지금 공격할 수 있는 적군이 없습니다.');
   q('.watchRead i').style.width=risk*100+'%';
   q('.watchRead p').textContent=threat?tx('Map estimate for the strongest road now. Rivals may recruit or hold back.','현재 가장 위험한 길의 지도 예상치입니다. 적은 모집하거나 공격을 보류할 수 있습니다.'):tx('Keep grain for another city or protect this one.','다른 성에 군량을 남겨 둘 수 있습니다.');
 }
 d.refreshNames=()=>{
   const current=source.value;
   d.querySelector('header h2').textContent=tx('Defend ','수비 · ')+place(city);
   source.innerHTML=[...routes,city].map(option).join('');
   source.value=current;paint();
 };
 source.onchange=()=>{n=0;paint()};box.onchange=paint;
 d.act=k=>{
   if(k==='commit'){
     if(go.disabled)return;
     go.disabled=true;
     if(commit(order())){W.play('march');d.close();}else paint();
   }else{n=Math.ceil(n)+(k==='more'?1:-1);paint();}
 };
 paint();
};
W.contextArt=(panel,paint)=>{
 const canvas=document.createElement('canvas');canvas.className='contextArt';
 canvas.setAttribute('aria-hidden','true');panel.view.querySelector('h3').after(canvas);
 const draw=()=>{if(panel.open&&canvas.clientWidth)paint(canvas);};
 const observer=new ResizeObserver(draw);observer.observe(canvas);
 const refresh=panel.refreshNames;
 panel.refreshNames=()=>{refresh?.();draw();};
 panel.addEventListener('close',()=>observer.disconnect(),{once:true});draw();
};
W.contextView=function(title,lines,onclose,actions=[],heading){
 const d=sheet('recap',heading||tx('Context','상황 설명'),onclose);
 d.view.innerHTML='<article><h3>'+title+'</h3>'+lines.filter(x=>x[1]).map(([k,v])=>'<section><h4>'+k+'</h4><p>'+v+'</p></section>').join('')+
  '<footer>'+actions.map(([label],i)=>btn(String(i),label)).join('')+'</footer></article>';
 d.act=k=>{const a=actions[+k];if(!a)return;d.close();a[1]();};
 const linesInView=[...d.view.querySelectorAll('h3,p')].map(el=>[el,el.textContent]);
 d.refreshNames=()=>{
   for(const [el,raw] of linesInView)el.textContent=W.nameText(raw);
   W.markNames(d);
 };
 d.refreshNames();return d;
};
W.hanCoast=()=>new Path2D("M400.7 700.0 398.9 691.4 398.3 683.2 396.3 679.8 396.4 674.9 397.3 673.5 402.6 679.0 405.4 678.7 406.2 676.8 404.9 669.4 405.1 664.8 406.5 660.9 406.7 658.2 406.8 651.2 405.7 647.2 409.6 629.8 413.0 627.9 417.6 627.7 425.5 632.5 431.2 634.3 432.6 633.4 434.3 630.3 435.5 630.0 437.0 633.6 434.9 638.7 434.4 646.7 435.8 651.3 438.2 653.9 438.5 656.4 440.3 657.5 438.8 663.5 434.2 676.3 428.6 678.5 425.5 681.3 425.0 683.5 425.7 686.6 422.3 693.5 424.7 700.0 400.7 700.0ZM783.8 0.0 789.5 16.4 790.9 19.0 795.0 22.6 795.4 27.2 792.6 22.1 784.8 15.0 779.7 13.8 774.1 14.2 769.7 16.0 768.4 17.9 761.2 38.6 760.9 45.2 763.9 51.0 767.0 53.5 771.5 64.1 774.2 63.9 775.8 65.0 777.3 72.8 774.9 79.4 773.6 70.5 772.5 68.8 765.3 67.9 763.1 65.8 761.2 66.0 758.5 68.9 755.3 78.2 753.2 81.7 751.4 79.7 749.3 71.0 749.9 66.1 752.6 57.2 751.4 48.3 754.9 39.7 754.2 34.2 749.9 25.0 752.3 18.4 754.3 8.6 754.4 0.0 783.8 0.0ZM780.1 117.4 785.6 118.0 791.7 121.0 796.8 121.2 805.9 113.5 805.6 115.4 802.0 122.6 801.6 124.7 802.2 126.7 805.5 133.9 807.8 134.4 810.8 132.2 813.3 132.3 810.0 134.2 808.1 136.5 805.6 136.5 798.7 140.0 794.1 141.1 787.2 140.5 783.5 142.4 777.3 148.0 774.9 151.6 773.3 155.6 773.0 158.3 771.8 160.0 760.1 154.8 749.6 148.4 742.5 149.1 735.8 153.2 731.4 148.9 727.7 148.8 725.6 151.3 725.2 154.1 728.4 157.4 731.7 157.7 738.4 163.9 736.0 165.3 730.6 163.7 727.8 166.6 726.2 169.6 724.3 170.9 722.4 171.5 720.6 170.5 719.9 168.5 721.7 161.7 720.9 158.7 717.4 154.4 717.8 148.4 718.3 147.0 721.8 145.3 726.9 140.9 727.8 139.0 726.4 136.7 726.3 133.9 727.8 133.2 733.1 135.9 738.2 136.4 740.7 136.0 742.0 134.4 742.6 132.4 742.4 127.1 746.3 119.6 746.6 114.7 748.2 110.3 748.5 105.7 747.5 101.2 745.3 96.9 746.7 92.0 751.0 89.8 769.2 109.3 780.1 117.4ZM740.3 172.9 743.3 171.9 742.4 178.1 742.9 185.5 743.4 187.8 746.3 190.5 748.8 194.2 751.9 204.2 751.6 211.4 750.4 217.8 746.5 220.5 744.7 224.7 743.5 231.9 737.7 233.2 735.4 237.0 734.8 241.0 736.6 250.7 736.0 257.7 735.5 260.0 732.7 263.1 731.7 265.4 730.0 269.9 729.2 275.4 730.0 278.8 734.0 285.5 730.2 286.8 727.3 289.8 726.7 294.7 725.7 296.4 720.9 299.2 718.7 302.0 717.5 301.7 716.8 300.9 717.5 299.8 717.2 294.1 721.6 288.3 719.8 286.6 717.4 286.8 716.6 287.8 716.3 290.1 714.4 291.8 714.6 293.6 715.9 295.0 714.8 297.0 714.2 297.2 711.6 294.0 708.0 294.4 706.1 296.9 705.4 303.2 703.7 306.0 701.4 307.6 700.2 306.0 700.8 300.5 702.5 299.5 699.5 297.5 697.2 298.3 692.1 305.3 691.0 308.1 680.7 306.7 673.0 308.3 676.6 305.9 676.4 304.5 672.5 304.7 671.4 303.3 671.1 305.6 669.9 305.3 669.6 300.4 670.4 299.3 668.9 299.0 667.0 300.3 664.5 306.4 670.1 311.3 669.7 313.5 661.3 316.5 654.7 328.8 651.1 330.3 647.2 328.9 642.0 319.9 641.6 314.2 644.9 311.7 646.6 309.1 646.7 307.7 645.7 306.9 640.7 307.4 635.8 304.7 627.9 305.7 623.5 309.5 615.1 311.3 610.3 314.0 608.3 313.4 602.5 315.1 598.7 312.9 597.0 313.5 595.8 315.5 594.3 323.2 587.8 319.0 579.7 321.0 577.2 319.6 574.7 320.5 574.2 314.8 576.1 312.1 581.7 311.7 596.2 299.6 601.9 293.9 603.2 291.6 606.8 289.8 612.3 288.9 614.0 290.8 617.8 289.8 623.7 289.9 642.8 285.1 644.2 285.6 643.7 288.2 645.2 289.5 650.9 289.9 654.4 287.9 657.5 284.6 656.4 282.5 656.1 280.2 657.1 277.7 661.7 272.8 667.2 265.2 668.0 261.0 667.5 256.0 669.5 252.4 677.2 249.6 677.4 251.3 674.4 254.3 670.8 256.6 670.4 257.6 671.9 259.5 672.3 263.3 675.9 264.9 677.5 264.6 680.2 261.0 693.1 255.6 698.1 250.6 702.2 243.1 709.8 238.0 712.3 229.9 716.8 222.4 718.6 215.4 720.6 211.8 721.0 207.5 719.9 202.9 715.9 201.6 718.5 199.6 720.2 194.8 718.8 188.0 720.5 185.3 723.2 184.5 724.5 183.1 725.5 179.9 725.0 176.8 725.5 175.9 726.2 175.4 730.0 176.1 730.9 182.1 732.0 183.4 735.0 181.2 737.9 182.4 739.6 180.2 739.9 175.9 739.2 175.1 732.8 177.2 732.8 174.9 733.8 171.5 735.0 169.9 740.3 172.9ZM631.9 315.7 634.2 315.5 634.2 319.1 635.1 321.4 634.8 323.0 635.8 323.6 630.0 327.8 627.9 331.2 626.9 335.1 623.3 331.0 618.1 329.8 612.6 332.8 610.3 338.3 608.3 340.3 607.6 343.2 605.9 344.9 602.3 344.8 603.3 342.0 599.9 341.7 599.9 339.8 598.8 338.8 600.2 334.1 598.5 333.4 598.6 331.4 592.5 333.2 602.3 326.2 604.5 320.2 607.0 318.1 607.8 318.2 610.1 321.5 617.3 319.7 618.3 317.3 617.6 315.1 619.3 315.3 623.2 313.0 625.2 312.8 631.9 315.7ZM580.9 328.5 585.3 327.0 587.1 327.9 587.4 330.0 584.6 334.5 590.3 334.9 589.6 337.6 591.2 339.1 590.6 340.5 592.1 341.6 592.0 342.4 586.6 350.7 583.4 362.3 583.4 366.6 581.4 371.9 577.1 371.3 576.6 372.4 577.6 374.9 571.0 379.7 572.6 374.6 571.3 368.5 572.7 367.5 572.4 365.9 570.5 365.6 568.9 368.7 568.6 371.9 570.3 374.7 569.4 376.4 563.2 374.2 562.4 371.8 564.7 371.0 565.2 368.0 563.0 364.6 563.1 358.2 566.3 355.6 570.2 347.6 568.0 346.9 569.1 345.3 568.8 343.4 566.1 338.1 563.8 336.4 562.0 337.9 562.8 339.7 562.8 343.0 565.2 342.9 565.4 346.0 563.9 346.5 560.9 344.6 556.3 348.6 557.2 345.5 555.0 342.5 554.9 338.8 557.3 342.1 559.9 343.0 558.3 339.6 553.3 335.3 553.8 333.1 557.5 333.6 557.2 331.3 561.2 329.6 562.7 328.0 565.8 327.3 567.7 323.3 571.4 321.4 575.2 322.6 576.9 326.5 580.9 328.5ZM415.2 549.9 413.4 561.5 411.9 560.9 409.3 552.9 405.1 549.0 403.7 545.6 401.2 537.0 402.3 532.0 402.1 526.9 410.1 510.4 416.7 499.3 421.8 496.8 423.2 495.0 425.5 494.5 430.5 498.9 430.9 500.5 429.1 503.5 429.2 509.3 425.8 518.9 423.6 531.5 421.6 538.7 415.2 549.9ZM255.0 601.0 256.2 606.9 253.2 608.8 250.3 614.2 247.2 625.0 240.8 629.9 241.1 631.0 240.3 631.7 237.0 632.1 235.2 634.8 232.3 635.6 224.5 632.6 219.2 629.3 218.2 621.8 218.6 613.9 228.4 604.8 226.8 604.6 228.2 602.3 232.2 601.9 234.4 600.3 241.3 600.1 242.7 598.9 245.5 599.2 246.3 600.5 246.3 598.8 249.4 600.5 249.6 598.0 250.4 597.2 255.0 601.0ZM810.8 625.5 810.4 624.9 810.3 623.9 811.3 624.2 810.8 625.5ZM811.0 673.4 810.2 673.0 810.1 672.4 811.1 672.4 811.0 673.4ZM307.3 556.1 306.2 554.6 306.2 554.2 308.0 554.7 307.3 556.1ZM508.3 314.1 507.0 313.9 506.4 312.2 507.2 312.1 508.3 314.1ZM630.0 309.6 628.0 311.5 626.9 309.6 630.0 309.6ZM811.7 638.9 812.6 636.9 812.9 636.5 813.4 637.3 811.7 638.9ZM812.0 697.9 810.9 697.5 811.4 695.7 813.2 694.7 812.0 697.9ZM810.5 700.0 809.4 699.4 810.4 698.8 810.5 700.0ZM429.3 700.0 429.4 699.2 431.5 699.1 432.6 700.0 429.3 700.0ZM429.7 623.5 429.2 623.1 429.8 621.3 431.1 619.8 431.8 620.9 429.7 623.5ZM419.9 619.7 419.0 618.0 419.4 616.3 419.9 617.1 419.9 619.7ZM424.5 614.6 422.1 613.4 422.3 612.0 424.3 612.8 424.5 614.6ZM432.5 590.6 430.6 592.8 431.1 590.9 432.5 590.6ZM429.3 586.0 428.7 586.0 428.7 585.1 429.9 583.2 429.3 586.0ZM816.0 116.7 812.3 121.2 809.4 123.1 808.9 126.7 807.0 125.3 807.4 122.6 812.0 118.6 816.0 113.0 816.0 116.7ZM467.7 512.8 466.2 513.0 465.4 511.3 467.4 510.8 468.8 508.3 469.2 508.7 467.7 512.8ZM462.2 514.4 458.9 514.2 460.3 511.7 463.0 512.8 462.2 514.4ZM487.1 505.1 484.3 505.3 484.5 502.6 487.1 505.1ZM533.0 465.6 530.0 469.0 525.9 471.2 526.5 473.4 524.6 474.9 524.9 476.9 522.5 478.1 523.7 471.3 525.1 470.7 527.1 468.1 526.3 467.4 526.5 466.1 528.7 467.1 529.6 466.6 532.1 462.4 533.3 463.8 533.0 465.6ZM543.3 446.0 542.4 445.4 542.1 443.2 543.2 441.8 544.3 444.6 543.3 446.0ZM549.9 437.4 546.6 435.0 555.0 429.7 555.4 431.4 551.3 434.6 551.2 435.8 549.9 437.4ZM549.3 438.4 547.7 438.0 547.1 436.2 548.1 436.5 549.3 438.4ZM570.0 394.7 567.1 394.7 566.2 392.2 568.0 390.7 570.8 392.7 570.0 394.7ZM574.0 392.3 575.2 386.6 577.0 383.4 576.9 387.2 575.4 392.1 574.0 392.3ZM538.6 344.3 541.4 344.7 542.3 347.0 540.6 347.3 540.0 348.3 539.1 347.9 538.4 346.8 538.6 344.3ZM560.1 356.1 559.4 355.1 560.3 354.2 559.7 353.1 560.2 349.6 562.7 349.2 563.2 353.2 560.1 356.1ZM564.7 351.6 563.9 350.7 565.8 349.5 567.4 349.7 566.1 351.5 564.7 351.6ZM613.2 276.7 611.0 275.3 611.3 274.1 612.7 273.2 614.1 275.1 613.2 276.7ZM692.0 243.6 693.2 240.6 691.9 240.1 692.0 238.4 696.1 233.7 695.3 238.5 697.2 238.7 696.0 241.9 693.5 243.6 692.0 243.6ZM711.3 158.5 710.6 156.8 710.9 156.0 712.9 155.3 712.1 158.1 711.3 158.5ZM736.5 94.6 735.7 92.7 735.5 90.7 736.9 91.0 737.2 93.3 736.5 94.6ZM739.6 97.8 738.3 96.9 738.2 95.9 739.1 95.0 741.3 97.0 739.6 97.8ZM717.2 339.1 716.4 338.4 716.4 337.5 718.0 338.1 717.2 339.1ZM711.1 306.4 709.9 305.6 709.9 304.5 710.8 304.5 711.1 306.4ZM637.2 315.9 635.7 315.8 634.7 314.1 637.3 310.5 640.1 309.1 638.5 312.0 638.9 314.2 637.2 315.9ZM544.8 343.4 544.0 341.0 545.8 337.3 546.9 340.1 544.8 343.4ZM550.7 336.5 549.9 336.5 551.4 333.4 553.1 332.8 550.7 336.5ZM555.6 325.9 554.8 325.2 555.5 322.8 556.4 323.4 556.7 325.0 555.6 325.9ZM547.4 318.3 547.0 317.1 547.4 313.6 549.4 314.3 548.5 317.5 547.4 318.3ZM549.8 313.9 548.3 312.6 549.2 307.9 551.2 306.3 551.6 309.2 550.1 311.7 549.8 313.9ZM600.8 318.5 599.4 318.3 600.7 316.5 601.3 317.7 600.8 318.5ZM597.0 321.8 598.9 321.5 599.1 321.7 597.8 323.1 595.3 322.5 595.2 321.4 596.3 321.1 597.0 321.8ZM375.2 510.9 374.9 511.7 372.7 511.3 372.6 510.5 374.5 509.6 375.2 510.9ZM370.4 511.3 369.4 511.1 369.7 509.0 370.9 510.1 370.4 511.3ZM538.3 305.3 535.8 302.7 539.6 299.7 539.9 304.0 538.3 305.3ZM528.9 305.8 527.7 305.9 527.1 304.7 526.0 305.3 525.3 302.5 526.6 301.6 528.6 302.4 528.9 305.8ZM524.6 308.3 523.8 307.4 524.6 306.4 524.8 307.7 524.6 308.3ZM500.5 336.0 498.7 333.8 501.4 330.8 507.1 329.0 510.4 329.7 510.9 331.1 510.0 333.2 505.3 335.2 500.5 336.0ZM498.7 312.9 497.7 312.0 498.0 311.1 500.0 308.7 501.5 309.1 502.1 310.0 501.4 311.5 498.7 312.9ZM504.3 247.9 502.5 247.0 501.9 244.6 502.6 243.5 504.3 245.3 504.3 247.9ZM428.5 370.7 421.4 367.1 419.4 363.9 423.4 364.9 425.2 367.3 428.9 369.0 429.8 370.2 428.5 370.7ZM436.5 401.1 432.4 399.7 431.5 397.1 433.8 397.2 436.6 398.6 437.2 399.4 436.5 401.1ZM434.7 406.8 432.7 405.3 433.0 404.5 433.9 404.4 434.7 406.8ZM438.3 403.1 437.3 401.3 437.6 400.9 438.4 401.0 438.3 403.1ZM395.9 491.8 395.2 491.3 395.1 488.2 396.4 486.9 397.4 488.2 397.3 490.4 395.9 491.8ZM246.8 578.8 248.3 578.3 248.6 579.6 248.1 580.6 244.2 579.5 246.2 578.1 246.8 578.8ZM199.3 578.2 198.5 578.1 199.6 574.6 201.6 575.7 199.3 578.2ZM200.3 581.5 198.4 581.9 200.8 579.3 200.3 581.5ZM191.8 585.1 190.6 583.5 191.3 582.7 193.0 583.7 191.8 585.1ZM189.7 584.1 188.3 582.7 188.7 581.4 189.7 582.8 189.7 584.1ZM40.6 675.2 39.7 673.9 39.5 670.8 40.7 669.9 41.6 671.4 41.2 674.9 40.6 675.2ZM555.0 367.2 555.3 365.6 556.6 364.3 556.7 365.2 555.0 367.2ZM502.5 271.4 501.4 270.6 501.1 267.7 502.2 268.6 502.5 271.4ZM477.6 209.8 477.5 208.8 479.0 207.8 478.5 209.3 477.6 209.8ZM420.0 438.3 418.1 438.7 418.1 437.3 419.3 435.9 420.0 438.3ZM297.0 544.8 294.8 542.8 294.5 541.9 295.4 541.9 297.0 544.8ZM284.3 568.4 283.4 566.0 284.5 564.6 285.4 564.7 284.3 568.4ZM280.7 567.6 280.9 566.5 282.4 565.8 282.3 567.2 280.7 567.6ZM304.0 555.8 301.4 555.2 302.1 554.4 304.7 553.3 304.0 555.8ZM498.5 305.9 496.1 302.7 497.3 301.7 498.7 303.4 498.5 305.9ZM754.7 467.7 753.7 465.6 755.2 467.0 754.7 467.7ZM573.9 251.0 573.0 249.8 574.5 248.9 574.9 249.4 573.9 251.0ZM0.0 0.0 728.8 0.0 727.4 1.8 728.3 8.1 724.9 18.9 726.1 20.7 723.6 24.5 721.8 31.5 710.0 42.3 704.0 52.3 697.4 58.9 694.3 65.1 693.4 69.1 691.4 70.7 689.7 75.0 683.0 83.6 668.9 96.6 660.0 106.7 658.3 110.2 654.0 112.5 648.5 120.6 647.7 123.3 644.2 126.3 642.1 129.5 624.2 141.1 619.3 143.4 617.4 143.4 610.6 146.1 608.9 145.5 607.9 143.8 605.8 144.1 603.3 142.5 599.7 141.8 596.9 142.3 597.0 133.7 591.2 138.1 589.9 138.1 592.2 134.4 591.0 134.0 588.7 134.9 578.5 147.5 571.3 146.9 573.3 149.5 571.7 153.5 570.2 154.5 567.3 154.0 563.8 156.3 556.1 165.8 555.0 168.1 554.9 170.1 556.1 172.2 556.3 173.9 555.4 177.5 555.9 181.4 555.3 182.9 549.5 185.5 545.8 190.2 539.2 193.6 536.2 197.4 532.9 199.3 527.5 200.1 525.9 202.1 521.1 204.4 520.4 206.1 520.8 210.8 520.4 212.5 518.8 212.5 518.3 215.8 524.6 218.3 527.5 222.0 533.3 226.4 537.9 236.5 544.8 246.4 549.4 254.5 550.7 258.8 551.6 265.2 550.3 273.5 550.5 279.0 551.3 279.9 553.2 279.0 553.0 281.0 550.7 290.0 547.4 296.4 543.7 298.0 536.2 298.0 534.7 299.7 535.1 302.6 529.5 301.3 528.6 299.6 523.4 300.9 522.2 302.2 523.9 304.3 523.4 305.6 522.1 306.2 520.4 303.2 518.5 303.5 518.2 305.1 519.7 307.5 517.2 310.7 514.8 309.1 516.2 306.8 516.0 304.9 512.5 307.9 510.4 311.2 508.1 309.8 505.8 311.9 505.3 313.6 504.5 313.7 503.7 310.1 500.2 306.5 500.8 305.6 504.4 306.0 503.6 304.9 505.5 303.5 502.7 303.5 500.7 296.9 501.8 295.7 503.9 290.0 505.8 288.6 503.8 287.9 503.8 287.1 507.5 284.6 508.0 282.6 506.4 281.6 507.1 279.7 504.6 276.7 504.8 270.4 503.8 266.1 502.2 267.0 498.9 266.2 498.6 264.6 499.5 262.6 503.8 259.9 505.2 259.6 508.6 261.0 510.0 263.5 511.6 261.2 509.9 260.5 507.9 256.1 508.6 254.1 506.4 251.1 506.5 249.0 505.0 245.7 506.1 244.4 501.9 242.4 499.2 243.4 497.9 245.1 496.8 242.6 495.1 242.5 492.3 240.3 491.1 240.7 489.3 243.7 487.2 245.4 485.7 245.5 485.0 243.1 479.8 241.4 483.9 238.9 483.3 238.4 475.1 237.4 478.0 235.3 478.1 233.2 481.1 228.9 485.0 226.7 488.9 226.3 482.7 223.9 482.5 222.6 486.6 214.2 485.8 209.5 481.6 208.2 476.4 204.8 475.8 205.2 475.7 207.0 474.2 207.7 472.9 204.2 469.6 201.9 469.6 199.8 465.7 203.2 460.2 203.6 458.4 202.4 457.3 204.3 453.6 204.7 451.6 206.3 448.5 206.5 445.4 208.0 437.4 212.7 431.7 218.9 429.8 220.1 426.8 219.9 426.1 220.9 426.4 222.7 421.1 223.8 418.6 225.4 417.7 221.6 426.9 217.8 426.0 215.6 429.1 212.3 420.4 212.3 420.8 211.0 420.3 209.1 424.3 207.2 423.6 204.9 424.3 203.1 428.8 201.0 435.1 192.8 436.2 190.0 436.4 189.2 434.9 187.9 434.2 186.2 429.7 183.2 429.4 180.5 427.7 183.1 418.8 182.0 412.3 188.2 407.7 195.4 393.5 201.9 390.3 205.0 388.2 208.8 387.6 211.8 383.6 216.3 378.0 216.5 372.8 218.7 370.4 216.1 368.7 215.5 364.6 217.3 360.9 226.2 362.5 231.5 364.3 233.8 368.2 236.3 376.7 238.1 380.8 237.5 383.0 239.1 385.4 246.0 383.9 247.2 383.2 253.4 385.8 256.0 388.6 257.2 396.2 256.9 398.2 254.9 398.1 253.0 405.0 247.5 404.1 246.4 412.0 243.3 416.8 245.5 419.5 248.0 422.2 248.4 426.2 250.8 431.4 251.1 432.9 249.4 437.4 251.9 442.7 251.9 441.2 253.6 441.4 256.4 439.1 258.6 440.4 259.9 440.3 261.1 437.5 263.4 435.9 263.0 434.6 260.8 430.9 260.8 416.9 267.8 413.0 267.3 414.3 271.1 412.4 270.9 411.4 271.7 410.9 276.6 410.2 277.4 406.3 278.9 405.3 277.8 405.2 275.4 402.9 276.0 401.5 277.6 402.9 279.7 404.6 280.3 400.9 282.8 399.7 285.2 395.5 288.2 392.4 292.8 390.9 294.0 389.6 297.7 387.5 299.8 386.6 303.0 387.2 305.0 389.6 305.0 393.3 308.4 399.4 311.0 404.3 314.5 408.1 327.2 413.9 339.7 414.4 343.1 413.7 346.8 421.5 351.5 422.4 352.6 422.5 355.9 423.2 356.9 426.8 359.0 429.3 362.0 429.9 365.9 428.2 366.0 421.6 362.8 415.6 362.6 412.7 359.4 408.3 357.9 400.6 361.3 403.1 361.9 408.0 359.6 411.4 360.3 412.6 363.6 416.9 365.6 421.6 370.3 426.6 373.6 429.4 378.8 430.0 381.7 422.7 384.2 416.0 388.8 414.4 392.1 413.1 392.9 407.2 392.2 403.1 395.2 407.9 393.9 410.1 397.3 414.5 396.8 418.5 394.0 420.1 393.9 422.9 395.5 426.8 400.4 433.3 402.6 424.1 410.3 427.0 409.8 430.2 407.4 431.1 407.9 431.5 410.2 430.7 417.3 429.7 417.4 428.7 415.5 427.5 414.9 424.5 415.3 423.2 417.4 426.6 419.8 426.9 420.9 426.3 421.7 424.6 421.4 426.6 423.0 426.1 424.6 424.3 425.7 423.6 427.2 425.8 434.2 424.2 433.5 420.4 435.6 419.5 433.1 418.3 433.5 415.3 439.3 412.0 439.8 413.3 441.2 413.3 442.2 409.4 448.4 410.1 450.4 409.7 451.8 406.2 456.9 404.5 458.1 402.2 462.3 401.4 466.6 400.7 467.3 399.5 468.3 398.1 467.8 398.1 466.3 397.1 465.3 397.2 463.1 395.4 465.4 393.4 464.3 394.2 467.6 395.6 467.8 396.6 469.1 398.1 473.3 391.4 478.9 386.2 477.6 389.3 481.0 392.0 479.8 393.9 479.9 394.4 481.6 392.6 488.2 394.0 492.2 393.5 492.6 390.7 490.8 386.9 491.0 386.3 491.7 386.7 492.9 388.6 495.4 383.6 495.8 382.6 497.5 383.3 499.9 382.5 501.4 378.2 503.3 379.5 505.1 378.5 507.6 377.0 508.4 372.7 508.5 369.4 507.5 368.2 508.8 368.1 510.4 365.5 510.5 366.1 512.1 368.4 512.4 368.9 515.1 365.4 519.8 363.9 519.7 362.1 523.3 359.5 523.2 358.9 524.2 359.4 525.3 357.9 528.2 357.3 525.8 356.7 525.7 353.3 528.4 350.6 527.1 349.8 530.9 346.1 532.9 347.2 534.4 344.6 536.4 344.3 539.9 343.5 541.1 340.0 540.4 338.5 542.3 333.6 544.0 330.2 542.9 329.0 543.5 328.0 545.6 326.1 545.6 323.1 543.7 318.6 546.3 317.7 547.7 316.0 547.5 315.4 545.2 314.4 544.9 312.7 547.6 312.9 549.4 309.5 548.1 308.3 549.2 309.4 552.1 308.3 554.1 302.4 552.1 304.2 549.8 301.3 547.9 297.9 542.8 297.4 539.6 297.9 537.5 296.3 538.0 295.1 538.9 295.1 541.2 293.3 541.8 296.8 548.1 296.8 551.9 297.4 553.0 296.8 555.5 292.3 558.2 290.4 558.5 289.4 555.8 288.1 557.6 287.3 561.9 286.5 562.4 284.9 561.1 281.4 564.5 278.7 562.4 278.9 560.8 277.8 560.4 278.2 564.0 276.9 565.2 271.1 563.0 270.0 565.7 268.4 565.6 265.6 568.8 262.3 569.3 261.1 570.3 256.3 569.8 255.9 571.4 252.3 572.3 249.1 575.7 247.3 575.4 246.6 573.2 246.0 576.6 243.1 579.2 242.5 581.1 242.9 582.8 245.8 583.2 246.2 584.2 245.0 586.6 248.2 589.6 247.2 592.9 245.5 594.1 242.0 594.7 239.0 594.1 238.2 591.7 239.7 591.9 239.5 591.0 237.8 589.7 236.7 587.6 236.9 585.8 234.6 581.7 235.3 578.9 234.9 577.4 236.2 575.4 236.5 573.3 238.7 572.5 238.9 570.4 237.3 570.3 236.2 568.8 235.0 569.5 233.5 566.6 232.3 566.1 232.7 569.2 229.5 570.9 225.3 571.2 226.1 569.1 225.6 568.2 224.5 567.5 220.3 567.4 217.9 564.6 217.5 562.0 215.7 561.9 216.0 567.3 215.1 567.9 213.2 566.1 211.9 568.8 204.9 570.1 202.2 572.6 198.6 574.3 197.7 578.9 194.6 581.0 193.2 580.0 190.2 581.0 186.9 580.0 188.1 585.3 184.8 589.5 185.2 592.2 184.3 594.2 178.7 600.2 175.7 601.2 173.0 608.3 172.7 614.1 169.9 620.7 174.2 630.0 177.0 633.7 179.8 635.6 184.0 641.1 183.3 642.5 183.7 645.6 181.9 645.1 184.3 646.7 187.8 652.7 193.9 658.9 194.9 662.0 200.8 667.1 200.7 667.8 204.8 671.9 205.3 673.6 208.5 673.4 211.3 678.2 212.3 678.2 212.6 680.2 217.2 688.3 221.1 692.4 223.0 700.0 44.9 700.0 44.8 696.3 43.9 693.9 44.4 691.4 43.4 682.5 41.3 679.6 42.2 674.9 42.1 670.8 43.6 668.6 38.0 669.5 35.4 662.1 35.2 658.1 29.6 652.0 30.6 653.9 29.6 655.9 30.5 659.4 29.0 664.4 26.0 668.7 24.1 669.7 21.8 669.6 20.5 668.1 20.0 664.7 19.0 664.6 19.8 668.7 21.2 671.1 20.7 671.8 16.7 673.2 16.2 674.9 12.2 676.6 10.9 680.5 6.2 685.5 4.8 684.9 5.8 680.3 5.5 678.0 2.8 683.5 0.0 683.5 0.0 0.0ZM476.1 240.6 475.1 241.6 474.0 241.1 474.2 240.4 476.1 240.6Z");
W.locator=()=>{
 const d=sheet('recap locator',tx('Present-day map','오늘날의 지도'));
 d.view.innerHTML='<article><canvas width="1632" height="1400" style="width:100%;background:#19445b;border-radius:6px"></canvas><p>'+tx('Modern cities for orientation. The game board compresses distances and uses names from its own era.','위치를 가늠하기 위한 현대 도시입니다. 게임에서는 거리를 줄이고 당시 지명을 씁니다.')+'</p><small>Natural Earth · naturalearthdata.com</small>'+'</article>';
 const map=d.querySelector('canvas'),c=map.getContext('2d');
 c.scale(2,2);c.fillStyle='#b6c9ad';
 const coast=W.hanCoast();
 c.fill(coast);c.lineWidth=1.3;c.strokeStyle='#e2e6ca';c.stroke(coast);
 const labels=[[116.394,39.902,'Beijing','베이징',-1],[108.893,34.277,'Xi’an','시안',-1],[104.068,30.672,'Chengdu','청두',-1],[118.778,32.052,'Nanjing','난징',-1],[113.262,23.125,'Guangzhou','광저우',-1]];
 map.setAttribute('aria-label',labels.map(q=>tx(q[2],q[3])).join(', '));
 c.font='bold 26px sans-serif';c.textBaseline='middle';c.lineJoin='round';
 for(const [lon,lat,en,ko,side] of labels){
  const x=(lon-95)*16,y=(50-lat)*20,label=tx(en,ko);
  c.beginPath();c.arc(x,y,6,0,Math.PI*2);c.fillStyle='#f7cd79';c.fill();c.lineWidth=3;c.strokeStyle='#132c37';c.stroke();
  c.lineWidth=6;c.textAlign=side===1?'left':'right';c.strokeText(label,x+side*12,y);c.fillStyle='#fff8de';c.fillText(label,x+side*12,y);
 }
};
// Show the center falling back, the pursuit decision and the closing wings.
// These pieces illustrate the order without advancing the combat clock.
function ambushMap(caught,step){
 const rank=(x,y,enemy,wedge=false)=>{
   const pos=wedge?[[0,0],[-12,-10],[12,-10],[-23,-20],[23,-20]]:[[-26,0],[-13,0],[0,0],[13,0],[26,0]];
   return '<g style="transform:translate('+x+'px,'+y+'px)" fill="'+(enemy?'#b73522':'#126367')+'" stroke="#fff2ce" stroke-width="1.4">'+pos.map(([a,b])=>enemy?'<path transform="translate('+a+' '+b+')" d="M-6 -5H6V2L0 7L-6 2Z"/>':'<circle cx="'+a+'" cy="'+b+'" r="6"/>').join('')+'</g>';
 };
 const shut=caught&&step===2,follow=caught&&step>0;
 return '<svg class="lureMap" viewBox="0 0 320 148" aria-hidden="true"><path fill="#c4b495" d="M0 0H320V148H0Z"/>'+
 '<path fill="#645e50" d="M0 24L44 49L70 34L90 61L73 62L105 94L36 80L0 105ZM320 25L285 48L258 31L222 64L242 60L216 95L280 83L320 108Z"/>'+
 '<path stroke="#403e34" stroke-width="2" stroke-dasharray="5 4" d="M99 64H221"/>'+
 '<path stroke="#194c50" stroke-width="3" fill="none" d="M160 89V116M152 107L160 117L168 107"/>'+
 (shut?'<path stroke="#194c50" stroke-width="3" fill="none" d="M54 82Q60 20 132 46L121 34M132 46L115 50M266 82Q260 20 188 46L200 34M188 46L205 50"/>':'')+
 (step===1?'<path stroke="#982918" stroke-width="4" fill="none" d="'+(caught?'M160 10V53M151 43L160 54L169 43':'M115 50H205')+'"/>':'')+
 rank(160,follow?89:32,true,caught)+rank(160,131,false)+rank(shut?125:55,shut?62:80,false)+rank(shut?195:265,shut?62:80,false)+'</svg>';
}
function coach(container,caught){
 let step=0;
 const box=document.createElement('section');
 box.className='lureCoach';
 box.innerHTML='<h4>'+tx('Practice · Will they chase?','연습 · 적이 쫓아올까요?')+'</h4><div><button>'+tx('Wedge','쐐기진')+'</button><button>'+tx('Shield wall','방패진')+'</button></div><figure></figure><p role="status"></p><div><button>'+tx('Previous','이전')+'</button><button>'+tx('Next','다음')+'</button></div>';
 const [wedge,wall,prev,next]=box.querySelectorAll('button');
 function paint(){
   wedge.setAttribute('aria-pressed',String(caught));wall.setAttribute('aria-pressed',String(!caught));
   prev.disabled=!step;next.textContent=step===2?tx('Replay','다시 보기'):tx('Next','다음');
   box.querySelector('figure').innerHTML=ambushMap(caught,step);
   box.querySelector('p').textContent=(step+1)+' / 3 · '+[
     tx('Hide wings on the ridges. Send infantry. Your blue center falls back.','양익을 언덕에 숨기고 보병을 보내세요. 아군 중앙이 후퇴합니다.'),
     caught?tx('The red wedge crosses the dotted line. Now it is between your wings.','적 쐐기진이 점선을 넘어 양익 사이로 들어옵니다.'):tx('The red wall stays above the line. Nobody enters the gap.','적 방패진이 점선 앞에서 멈춥니다. 아무도 들어오지 않습니다.'),
     caught?tx('Your wings close behind the wedge. Its way back is blocked!','양익이 적의 뒤를 막아 포위했습니다!'):tx('The wings cannot reach them. Use Wide wings against a wall instead.','양익이 닿지 않습니다. 방패진에는 학익진을 쓰세요.')
   ][step];
 }
 wedge.onclick=()=>{caught=true;step=0;paint()};wall.onclick=()=>{caught=false;step=0;paint()};
 prev.onclick=()=>{step=Math.max(0,step-1);paint()};next.onclick=()=>{step=(step+1)%3;paint()};
 container.querySelector('h3').after(box);paint();
}
W.battleContext=c=>{
 if(c.closed||c.panelOpen)return;
 const b=c.b,g=c.game,duel=c.phase==='duel',was=c.paused;
 const from=W.nm(g.P[b.from]),place=W.nm(g.P[b.to]),me=c.nameOf(c.me),rival=c.nameOf(c.foe);
 c.panelOpen=true;c.paused=true;c.arena?.clearInputs();
 const last=b.log.at(-1);
 const event=duel?tx('Clean hits','유효타')+' · '+b.duel.score[c.me]+' – '+b.duel.score[c.foe]:
  last?.round?tx('Round ','제')+last.round+tx(' · Enemy order ','합 · 적 전술 ')+(c.formationNames?.[last['t'+c.foe]]||W.t(last['t'+c.foe])):
  tx('The duel ended level. The armies are ready.','일기토는 무승부입니다. 이제 양군이 맞섭니다.');
 const who=W.nm(g.F[c.ids[0]])+' · '+me+' ('+Math.round(1000*b[c.me]).toLocaleString()+') &nbsp; / &nbsp; '+W.nm(g.F[c.ids[1]])+' · '+rival+' ('+Math.round(1000*b[c.foe]).toLocaleString()+')';
 const lead=c.arena?.chain?tx('Tap Spin or Lift before the gold bar empties to land a second hit.','금빛 게이지가 사라지기 전에 회전이나 올리기를 누르면 한 번 더 공격합니다.'):c.arena?.hide?tx('You are in cover. Strike as you emerge.','엄폐 중입니다. 모습을 드러내며 기습하세요.'):c.arena?.q?.wind>0?tx('Your rival is winding up. Watch the cue for Block or Dodge.','상대가 공격을 준비합니다. 막기 또는 회피 신호를 보세요.'):tx('Tap Charge at a distance. Aim for the gold timing window. Block a strike, then tap Thrust to counter.','거리가 멀면 돌진하세요. 금빛 구간을 노리세요. 적의 공격을 막은 뒤 찌르기로 반격하세요.');
 const options=[];

 const panel=W.contextView(from+' → '+place,[
 [tx('What happened','지금까지'),event],
 [tx('Who is here','참전한 장수'),who],
 [tx('Your goal','목표'),duel?tx('Land '+(b.rescue?2:3)+' hits first. Use cover to line up a surprise attack.',(b.rescue?2:3)+'번 먼저 맞히세요. 엄폐물을 이용해 기습할 수 있어요.'):tx('Break their formation in three rounds. Right now you have '+b.arrows[c.me]+' volleys left.','세 번의 교전 안에 적진을 무너뜨리세요. 남은 일제 사격은 '+b.arrows[c.me]+'회입니다.')],
 [tx('Your next move','다음 행동'),duel?lead:tx('Use archers before contact. Wedge beats wide wings. Wide wings surround a shield wall. A shield wall stops a wedge.','접전 전에 궁병을 쓰세요. 쐐기진은 학익진을 뚫고, 학익진은 방패진을 포위하고, 방패진은 쐐기진을 막아요.')],
 [tx('Pursuit','추격'),duel?'':last?.lure?(last.lure==='caught'?tx('The wedge followed your center. Your wings cut off its escape.','쐐기진이 중앙을 쫓다가 포위됐어요.'):tx('The enemy stopped short. Your wings could not close.','적이 멈춰서 포위할 수 없었어요.')):b.lure?tx('Your center is falling back. Watch for a wedge in the gap.','중앙이 물러납니다. 쐐기진이 들어오는지 보세요.'):c.drill&&!b.round?tx('This drill fixes the first enemy order. Later rounds are free play.','첫 합에서만 적의 전술이 정해져 있습니다.'):''],
 [tx('Set a trap','매복'),duel?'':tx('Tap Hide wings before contact, then send infantry. Or tap Feigned retreat during a round. Both use your one ambush. A wedge gives chase and gets surrounded. Other formations leave your center exposed. Withdraw ends the battle.','교전 전에는 양익 숨기기 후 보병을 보내고, 교전 중에는 거짓 후퇴로 유인하세요. 매복은 한 번뿐이에요. 쐐기진은 포위되지만 다른 진형에는 중앙이 노출됩니다. 철수하면 전투가 끝나요.')]
 ],()=>{if(!c.closed){c.panelOpen=false;c.paused=was;c.frameAt=0;c.field.dirty=true;c.sync();}},options);
 if(duel)W.contextArt(panel,canvas=>W.storyMap(canvas,W.orderMap(g,b,'field'),.48));
 else coach(panel,last?.lure?last.lure==='caught':c.drill!=='hold');
};
W.battleMenu=(openRide=false)=>{
 const d=sheet('battlePicker',tx('Mini-games','미니 게임'));
 d.refreshNames=()=>{
 const link=(url,label,line,art)=>'<a href="'+url+'" class="'+art+'"><strong>'+label+'</strong><span>'+line+'</span></a>';
 d.view.innerHTML='<article>'+btn('practice','<strong>'+tx('Hulao Pass','호로관')+'</strong><span>'+tx('Learn to duel · Stop Red Hare. Practice at your pace or race the clock.','일기토 연습 · 적토마를 막으세요. 천천히 배우거나 시간에 도전하세요.')+'</span>','spearSchool')+link('?scene=duel',tx('Mounted duel','기마 일기토'),tx('Land three hits. Block or dodge, then counter and chain a bonus hit.','세 번 먼저 맞히세요. 막거나 피한 뒤 반격하고 추가 공격을 이어 가세요.'),'spears')+
 link('?scene=duel&role=command',tx('Command the ranks','부대 지휘'),tx('Choose a formation. Practice an ambush against a wedge or a wall.','진형을 고르고 쐐기진이나 방패진을 상대로 매복을 연습하세요.'),'ranks')+
 link('?scene=changban',tx('Hold the bridge','장판교를 지켜라'),tx('Zhang Fei at Changban. Switch lanes, strike and roar to hold back the pursuit.','장판교의 장비. 길을 바꿔 가며 치고 호통쳐 추격을 막으세요.'),'spearSchool')+
 link('?scene=convoy',tx('Guard the convoy','군량 수송대 호위'),tx('Three night watches on the road to Jieting. Choose guards and routes, on Standard or Veteran.','가정으로 가는 길의 세 번의 야경. 호위와 길을 고르세요. 보통과 고급이 있습니다.'),'ranks')+
 btn('naval','<strong>'+tx('River battle','수전')+'</strong><span>'+tx('Aim at enemy ships and brace for return fire.','적선을 조준하고 반격에 대비하세요.')+'</span>','boatCard')+
 btn('ride','<strong>'+red()+'</strong><span>'+tx('Race a message through the mountains.','산을 넘어 급보를 전하세요.')+'</span>','horseCard')+
 '<p>'+tx('Practice freely. Your campaign stays where you left it.','자유롭게 연습하세요. 진행 중인 게임은 그대로 유지됩니다.')+'</p></article>';
 };d.refreshNames();
 d.act=k=>{if(k==='naval')W.riverBattle();if(k==='practice')W.passDuel(sheet,d);if(k==='ride')W.redPrologue(()=>W.courier(null));};
 if(openRide===true)d.act('ride');
};
// A self-contained retelling before the fictional courier game.
W.redPrologue=start=>{
 const d=sheet('hareFilm',red());
 const cuts=[
  ['曹操',tx('A gift of fire','불빛 같은 선물'),tx('Cao Cao has given Guan Yu gold and silk. Today he brings out a horse whose coat glows like hot coals.','조조가 관우에게 금과 비단을 주었습니다. 오늘은 숯불처럼 붉은 말을 끌고 옵니다.')],
  ['關羽',null,tx('Guan Yu knows this horse. He bows again and again. Why does a single horse mean more to him than a room full of treasure?','관우는 적토마를 알아보고 몇 번이고 절합니다. 어째서 보물보다 말 한 필을 더 반길까요?')],
  ['關羽',tx('A promise kept','변치 않는 약속'),tx('“Once I learn where my brother Liu Bei is, I can reach him in a day!” Cao Cao had hoped to win a friend. He has given him a way home.','“형님 유비가 계신 곳만 알면 하루에 닿을 수 있습니다!” 조조는 관우의 마음을 얻고 싶었지만 돌아갈 길을 열어 준 셈입니다.')]
 ];
 let i=0,paused=matchMedia('(prefers-reduced-motion:reduce)').matches,timer;
 function show(){
  clearTimeout(timer);
  const [key,title,line]=cuts[i],row=W.castIndex.find(r=>r[1][2]===key);
  d.view.innerHTML='<div class="harePlate" aria-hidden="true"><div></div></div><article aria-live="polite"><small>'+tx('Novel · Chapter 25 · Retold','원작 제25회 · 쉬운 이야기')+'　'+(i+1)+' / 3</small><h3>'+(title||red())+'</h3><p>'+W.nameText(line)+'</p><div class="cameo">'+W.castFace({art:row[5],code:row[0],type:row[6]})+W.nameText(row[1][0])+'</div></article>'+
   '<footer>'+btn('prev',tx('Previous','이전'))+btn('pause',i===2?tx('Replay','다시 보기'):paused?tx('Play','재생'):tx('Pause','일시 정지'))+btn('next',i===2?tx('Ride','출발'):tx('Next','다음'),'gold')+'</footer>';

  d.querySelector('[data-side=prev]').disabled=!i;
   d.classList.toggle('held',paused);d.dataset.cut=i;
  if(!paused&&i<2)timer=setTimeout(()=>{if(d.open&&!document.hidden){i++;show();}},Math.max(6300,line.length*60));
 }
 const ride=()=>{d.close();start();};
 d.querySelector('header h2').insertAdjacentHTML('afterend',btn('book',tx('Read','원작')));
 d.holdPicker=()=>{const run=!paused;paused=true;show();return ()=>{if(run&&d.open){paused=false;show();}};};
 d.refreshNames=()=>{
   d.querySelector('header h2').textContent=red();
   show();
 };
 d.querySelector('header h2').after(Object.assign(document.createElement('button'),{textContent:tx('Skip','건너뛰기'),onclick:ride}));
 d.act=k=>{
   if(k==='book'){
     if(document.querySelector('#bookReader[open]'))return;
     if(!paused&&i!==2)d.act('pause');
     W.readChapter(25,()=>{if(d.open)d.querySelector('[data-side=book]').focus({preventScroll:true});});
     return;
   }
   if(k==='prev'&&!i)return;
   if(k==='pause'){if(i===2){i=0;paused=false;}else {
     paused=!paused;d.classList.toggle('held',paused);
     d.querySelector('[data-side=pause]').textContent=paused?tx('Play','재생'):tx('Pause','일시 정지');
     clearTimeout(timer);
     if(!paused)timer=setTimeout(()=>{if(d.open&&!document.hidden){i++;show();}},7000);
     return;
   }}
   else if(k==='next'&&i===2)return ride();
   else i=Math.max(0,i+(k==='prev'?-1:1));
   show();
 };
 const hide=()=>{if(document.hidden&&d.open){paused=true;show();}};
 document.addEventListener('visibilitychange',hide);
 d.addEventListener('close',()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',hide);});
 show();
};
// The route log is also the undo stack. Replay has no reference to the
// campaign reward callback, and never reruns the route choices.
function roads(){
 return [
  [tx('The pass','고갯길'),tx('A patrol guards the road. Race past or slip behind the ridge.','순찰대가 길을 지킵니다. 달려가거나 능선 뒤로 숨으세요.'),tx('Race the sentry','보초 따돌리기'),tx('Take the ridge','능선으로 가기')],
  [tx('The ford','여울목'),tx('The river is rising. Cross the shallows or take the bridge upstream.','물이 불어납니다. 여울을 건너거나 상류의 다리로 가세요.'),tx('Splash across','여울 건너기'),tx('Find a bridge','다리 찾기')],
  [tx('The gate','성문'),tx('The lamps are lit. Reach the gate by dusk. Arriving on the last beat counts!','등불이 켜졌습니다. 남은 시간이 0이어도 도착하면 성공입니다!'),tx('Sprint uphill','언덕 내달리기'),tx('Ride the bends','굽은 길 타기')]
 ];
}
const price=(turn,i,fast)=>{
 const n=(turn+i)%3;
 return fast?[n===2?2:1,n===0?3:2]:[n===2?4:3,0];
};
const signalLine=ok=>ok?tx('The patrol crossed the line. Your wings closed behind it. Red Hare caught a breath. +1 stamina.','적이 선을 넘자 양익이 길을 막았습니다. 적토마가 숨을 돌렸습니다. 기력 +1.'):
 tx('The patrol saw your wings too soon. You had to keep racing. Let them cross the line first.','적이 복병을 미리 보아 계속 달렸습니다. 다음에는 선을 넘을 때까지 기다리세요.');
const rideLine=(leg,fast)=>[
 [tx('The patrol gives chase. Your friends wait behind both ridges.','순찰대가 뒤쫓습니다. 아군은 양쪽 언덕 뒤에 있습니다.'),tx('High above the sentry, the reeds hide your red coat.','높은 갈대밭이 붉은 털을 가려 줍니다.')],
 [tx('Four splashes echo off the riverbank. The message stays dry.','물소리가 네 번 울립니다. 편지는 젖지 않았습니다.'),tx('Planks drum underfoot. Across the river, the road turns uphill.','발굽 아래 나무판이 울립니다. 강 건너에는 오르막길입니다.')],
 [tx('Red Hare takes the steep trail in a burst of speed.','적토마가 가파른 오솔길을 내달립니다.'),tx('One bend and then another. Lanterns guide you home.','굽이를 돌 때마다 등불이 길을 밝혀 줍니다.')]
][leg][fast?0:1];
function shot(canvas,leg,fast,freeze,finish){
 const paint=W.courierShot(canvas,leg,fast);
 let now=freeze?1.58:0,frame,last=0,stopped=true;
 const resize=new ResizeObserver(()=>paint(now));resize.observe(canvas);
 const tick=t=>{
   if(stopped)return;
   if(last&&t-last<23){frame=requestAnimationFrame(tick);return;}
   if(last)now+=Math.min(.50,(t-last)/1000);
   last=t;paint(now,true);
   if(now>=3.48){stopped=true;finish?.();return;}
   frame=requestAnimationFrame(tick);
 };
 function pause(on){
   stopped=on;last=0;cancelAnimationFrame(frame);
   if(!on)frame=requestAnimationFrame(tick);
 }
 paint(now);pause(freeze);
 return {pause,stop(){pause(true);resize.disconnect();}};
}
W.courier=(g,commit)=>{
 const d=sheet('courier relay',W.nameText('Red Hare')),seed=g?.s.turn||0;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const stops=roads(),log=[];
 let state='plan',film,paused=false,claimed=false,phase=0;
 const paid=()=>g?.s.courierTurn===seed;
 const budget=()=>{
   let time=6,energy=4;
   log.forEach(({fast,caught},i)=>{
     const [t,e]=price(seed,i,fast);time-=t;energy-=e-(caught?1:0);
   });
   return {time,energy};
 };
 const cost=([t,e])=>tx(t+(t===1?' beat':' beats')+' · '+e+' stamina','시간 '+t+' · 기력 '+e);
 const label=i=>stops[i][log[i].fast?2:3];
 function arrive(){
   if(state!=='ride'||!d.open)return;
   state=log.length===1&&log[0].fast?'signal':'plan';
   if(log.length===3||budget().time<0)state='end';
   if(state==='end'&&budget().time>=0){
     if(g&&!paid()&&!g.s.over&&g.s.turn===seed){
       const s=g.s;
       s.courierTurn=seed;s.fac[s.player].gold+=2;
       s.acts=[...(s.acts||[]),{kind:'courier',turn:seed,route:log.map(q=>({...q}))}].slice(-12);
       claimed=true;commit();
     }
     W.play('win');
   }
   draw();
 }
 function draw(){
   film?.stop();film=null;paused=false;
   const {time,energy}=budget(),last=log.length-1,done=state==='end',play=state==='ride';
   const signal=state==='signal',report=state==='report',diagram=signal||report;
   const i=Math.min(2,play||diagram||done?last:log.length),row=stops[i],choice=log[i];
   let title=row[0],line=row[1],buttons='',note=g?(paid()?tx('Reward claimed this season','이번 계절 보상 수령 완료'):tx('Deliver the message for 2 gold.','급보 전달 보상은 금 2입니다.')):tx('Side quest · Spend up to 6 beats','창작 임무 · 시간 6 안에 도착');
   if(play){
     title=label(i);line=rideLine(i,choice.fast);
     buttons=btn('pause',tx('Pause','일시 정지'))+btn('skip',tx('Skip','건너뛰기'),'gold');
   }else if(signal){
     title=tx('Bait the patrol','순찰대 유인');
     line=phase?tx('They crossed the dotted line. Signal your friends on both sides!','적이 점선을 넘었습니다. 양쪽 아군에게 신호하세요!'):tx('Your wings are hidden. Draw the red wedge past the dotted line before you signal.','양익이 숨어 있습니다. 적 쐐기진을 점선 너머로 유인한 뒤 신호하세요.');
     buttons=phase?btn('spring',tx('Close the wings','양익 포위'),'gold'):btn('early',tx('Signal now','지금 신호'))+btn('lure',tx('Fall back','후퇴 유인'),'gold');
     note=tx('Trap the patrol to recover 1 stamina.','포위 성공 시 기력 +1');
   }else if(report){
     title=choice.caught?tx('A perfect decoy','유인 성공'):tx('Spotted too soon','너무 이른 신호');
     line=signalLine(choice.caught);
     buttons=btn('continue',tx('To the ford','여울로'),'gold');
   }else if(done){
     const won=time>=0;
     title=won?tx('Message delivered','급보 전달 성공')+(claimed?tx(' · +2 gold',' · 금 +2'):''):tx('The gate has closed','성문이 닫혔습니다');
     line=won?tx('The scouts warn the garrison in time.','정찰병들이 늦지 않게 수비대에 소식을 전했습니다.'):
       tx('You arrived '+(-time)+' beats late. Save stamina for two fast paths, or lure the patrol into the gap.','시간이 '+(-time)+'만큼 부족합니다. 빠른 길 두 곳에 쓸 기력을 남기거나 적을 유인하세요.');
     buttons=btn('again',tx('Retry','다시 도전'))+btn('watch',tx('Replay ride','질주 다시 보기'),'gold');
     note=log.map((q,j)=>label(j)).join(' › ');
   }else{
     buttons=[true,false].map((fast,j)=>{
       const pair=price(seed,i,fast),low=pair[1]>energy;
       return '<button data-side="'+(fast?'fast':'slow')+'" '+(low?'disabled':'')+'>'+row[j+2]+'<small>'+cost(pair)+'</small></button>';
     }).join('');
     if(energy<price(seed,i,true)[1])note=tx('Low stamina. Take the long road or use Undo.','기력이 부족합니다. 먼 길을 택하거나 이전으로 돌아가세요.');
   }
   d.dataset.state=state;
   d.view.innerHTML='<div class="trail">'+(diagram?ambushMap(true,report?(choice.caught?2:0):phase):'<canvas aria-hidden="true"></canvas>')+
     '<div class="milestones">'+stops.map(([name],j)=>'<span class="'+(j===i?'here':'')+'">'+(j<i?'✓ ':'')+name+'</span>').join('')+'</div></div>'+
     '<article><div class="rations"><b>'+tx('Beats left ','시간 ')+Math.max(0,time)+'</b><b>'+tx('Stamina ','기력 ')+energy+'</b></div>'+
     '<div role="status"><h3>'+title+'</h3><p>'+line+'</p></div><div class="fork">'+buttons+'</div><small>'+note+'</small></article>';
   d.view.querySelector('article').scrollTop=0;
   const back=d.querySelector('[data-side=back]');
   back.hidden=!log.length||done&&time>=0;
   if(!diagram){
     const preview=state==='plan';
     film=shot(d.view.querySelector('canvas'),i,preview||choice.fast,!play,arrive);
   }
   d.view.querySelector('button:enabled')?.focus({preventScroll:true});
 }
 function pause(on){
   if(state!=='ride')return;
   paused=on;film.pause(on);
   d.querySelector('[data-side=pause]').textContent=on?tx('Resume','계속'):tx('Pause','일시 정지');
 }
 d.querySelector('header h2').insertAdjacentHTML('afterend',btn('back',tx('Undo','되돌리기'))+btn('context',tx('Context','상황 설명')));
 d.refreshNames=()=>{d.querySelector('header h2').textContent=W.nameText('Red Hare');};
 d.holdPicker=()=>{
   const run=state==='ride'&&!paused;
   if(run)pause(true);
   return ()=>{if(run&&d.open)pause(false);};
 };
 d.act=k=>{
   if(k==='context'){
     pause(true);
     const {time,energy}=budget();
     const context=W.contextView(tx('Red Hare','적토마'),[
       [tx('Your ride','지나온 길'),log.length?log.map((q,i)=>label(i)).join(' → '):tx('A messenger sets out before dusk.','해 질 무렵 급보를 전하러 나섭니다.')],
       [tx('Where','위치'),stops[Math.min(2,state==='plan'?log.length:Math.max(0,log.length-1))][0]],
       [tx('Your goal','목표'),tx('You have six beats to reach the gate. Each path costs beats and some cost stamina. Take your time deciding. '+(time<0?'Late by '+(-time)+' beats.':'Beats left · '+time)+' Stamina · '+energy+'.','시간과 기력을 0 이상 남기고 도착하세요. 남은 시간 '+time+', 기력 '+energy+'.')],
       [tx('The patrol','순찰대'),tx('Your blue allies hide on both ridges. Let the red wedge chase you across the dotted line, then signal. A shield wall would stay put.','아군은 양쪽 능선에 숨어 있습니다. 적 쐐기진이 점선을 넘으면 신호하세요. 방패진은 따라오지 않습니다.')],
       ...stops.map(([name],i)=>[name,tx('Fast · ','빠른 길 · ')+cost(price(seed,i,true))+tx(' / Slow · ',' / 먼 길 · ')+cost(price(seed,i,false))]),
       [tx('The novel','원작'),tx('Cao Cao gives Red Hare to Guan Yu in Chapter 25. This message run is an imagined adventure.','제25회에서 조조가 관우에게 적토마를 선물합니다. 급보 전달은 창작 임무입니다.')]
     ]);
     const trail=d.view.querySelector('.trail');
     if(trail?.querySelector('svg'))context.view.querySelector('h3').after(trail.cloneNode(true));
     else W.contextArt(context,canvas=>W.courierShot(canvas,Math.min(2,Math.max(0,log.length-1)),true)(.46));
     return;
   }
   if(k==='back'){
     if(!log.length||state==='end'&&budget().time>=0){d.close();return;}
     if(state==='report'||state==='signal'&&phase){phase=0;delete log[0].caught;state='signal';}
     else{log.pop();phase=0;state='plan';}
   }else if(k==='again'){log.length=0;phase=0;state='plan';claimed=false;}
   else if(k==='watch'){
     W.playOpera(null,{route:log.map(q=>({...q})),turn:seed});return;
   }else if(k==='pause'){pause(!paused);return;}
   else if(k==='skip'){arrive();return;}
   else if(k==='lure'){phase=1;W.play('march');}
   else if(k==='spring'||k==='early'){log[0].caught=k==='spring';state='report';W.play(k==='spring'?'drums':'cue');}
   else if(k==='continue'){state='plan';}
   else if(state==='plan'&&(k==='fast'||k==='slow')){
     log.push({fast:k==='fast'});state='ride';phase=0;
     if(reduced){arrive();return;}
     W.play('march');
   }else return;
   draw();
 };
 const hide=()=>{if(document.hidden&&d.open)pause(true);};
 document.addEventListener('visibilitychange',hide);
 d.addEventListener('close',()=>{film?.stop();document.removeEventListener('visibilitychange',hide);});
 draw();
};
// The replay reads resolved events. It never runs a combat calculation.
function replayMap(canvas,board,duration,frozen){
 let frame=0,position=0,start=null;
 function draw(){W.storyMap(canvas,board,Math.min(1,.05+position/duration));}
 const observer=new ResizeObserver(draw);observer.observe(canvas);
 function tick(now){
   if(start===null)start=now-position;
   position=now-start;draw();
   if(position<duration)frame=requestAnimationFrame(tick);
 }
 function pause(on){
   cancelAnimationFrame(frame);start=null;
   if(!on)frame=requestAnimationFrame(tick);
 }
 draw();pause(frozen);return {pause,stop(){pause(true);observer.disconnect();}};
}
// Recompute the outcome with the original luck roll and the legal pre-battle
// troop range. None of these controls issue orders or consume randomness.
W.reviewOdds=(ev,n,boost)=>{
 const r=ev.review,bonus=count=>count*2>=r.home?r.officer:1;
 const base=r.base*(n/ev.n)*(bonus(n)/bonus(ev.n))*(boost?W.fieldBoost:1);
 return {chance:W.captureChance(base),won:base*r.roll>1,ratio:base*r.roll};
};
W.reviewOrders=(game,button)=>{
 const orders=game.s.acts.slice().reverse(),name=id=>W.nm(game.P[id]);
 const label={guard:tx('Defense','수비'),courier:tx('Courier','급보'),win:tx('City taken','점령 성공'),
   lose:tx('Repelled','공격 실패'),move:tx('Reinforced','지원')};
 W.nav.choose(button,tx('Recent orders','최근 명령'),orders.map((ev,i)=>[i,
   (ev.from&&ev.from!==ev.to?name(ev.from)+' → ':'')+(ev.to?name(ev.to):label.courier),
   game.date(ev.turn)+(ev.to?' · '+label[ev.kind]:'')]),null,i=>{
   const ev=orders[i];
   if(ev.kind==='courier'&&ev.route)return W.playOpera(null,ev);
   if(ev.review&&ev.def&&ev.was!=null)return W.reviewBattle(game,ev);
   const from=ev.from||ev.to,to=ev.to||from;if(!to)return;
   const force=Math.round((ev.n||0)*1000).toLocaleString();
   const context=W.contextView(game.date(ev.turn)+' · '+name(to),[
     [tx('Order','명령'),[name(from),from===to?'':name(to)].filter(Boolean).join(' → ')],
     [label[ev.kind],(ev.n?force+tx(' troops','명'):'')+(ev.grain?tx(' · Grain delivered',' · 군량 도착'):'')+
       (ev.aLoss?tx(' · Losses ',' · 손실 ')+Math.round(ev.aLoss*1000).toLocaleString():'')],
     [tx('Defense','수비'),typeof ev.held==='boolean'?(ev.held?tx('City held','방어 성공'):tx('City lost','방어 실패')):null],
     [tx('Map','지도'),tx('The route is shown on the current board.','현재 지도에서 경로를 확인하세요.')]
   ]);
   W.contextArt(context,canvas=>W.turnMap(canvas,game,from,to));
 },{kind:'episodes'});
};
W.reviewBattle=(game,ev)=>{
 if(!ev)return;
 // An old battle must show its own borders even if another army now owns the city.
 if(ev.territory?.length===game.ids.length){
   const prov=Object.fromEntries(game.ids.map((id,i)=>[id,{owner:ev.territory[i]}]));
   game={...game,s:{...game.s,prov}};
 }
 const d=sheet('battleReview',tx('Battle review','전투 분석')),r=ev.review,won=ev.kind==='win';
 const num=x=>Math.round(x*1000).toLocaleString(),percent=x=>Math.round(100*x)+'%';
 let sent=ev.n,field=r?.field;
 const amount=(name,initial,loss,color)=>'<section><strong>'+name+'</strong><span>'+num(initial)+' → '+num(initial-loss)+'</span>'+
  '<div class="balanceLine"><i style="width:'+percent((initial-loss)/Math.max(.001,initial))+';background:'+color+'"></i></div>'+
  '<small>'+tx('Losses','손실')+' · '+num(loss)+'</small></section>';
 function update(){
   const result=W.reviewOdds(ev,sent,field);
   const actual=sent===ev.n&&field===r.field;
   d.view.querySelector('output').textContent=num(sent);
   const odds=d.view.querySelector('.trialOdds');
   odds.textContent=percent(result.chance)+' · '+(result.won?tx('City taken','점령 성공'):tx('Attack repelled','점령 실패'));
   odds.classList.toggle('won',result.won);
   d.view.querySelector('[data-side=reset]').disabled=actual;
   d.view.querySelector('.decision').textContent=actual?
    tx('Original order. Try a different force with the same luck.','실제 명령입니다. 운은 그대로 두고 병력을 바꿔 보세요.'):
    (result.won!==won?tx('That would have changed the result.','그렇게 했다면 결과가 바뀝니다.'):
      tx('The same side wins with this order.','이 명령으로도 승패는 같습니다.'));
 }
 const paint=()=>{const canvas=d.querySelector('canvas');if(canvas&&d.open)W.turnMap(canvas,game,ev.from,ev.to);};
 const resize=new ResizeObserver(paint);d.addEventListener('close',()=>resize.disconnect(),{once:true});
 function draw(){
   resize.disconnect();
   const a=W.nm(game.P[ev.from]),b=W.nm(game.P[ev.to]);
   const after=won?tx(num(ev.n-ev.aLoss)+' now guard '+b+'.',b+'에 '+num(ev.n-ev.aLoss)+'명이 남았습니다.'):
    tx(num(ev.n-ev.aLoss)+' returned to '+a+'.',a+'에 '+num(ev.n-ev.aLoss)+'명이 돌아왔습니다.');
   const boosts=r?[
     r.naval&&tx('Fleet +50%','수군 +50%'),r.plan>1&&tx('Plan +25%','작전 +25%'),
     r.field&&tx('Field victory +25%','야전 승리 +25%'),
     r.officer>1&&ev.n*2>=r.home&&tx('Commander +','장수 +')+percent(r.officer-1)
   ].filter(Boolean):[];
   d.view.innerHTML='<article><canvas aria-label="'+a+' → '+b+'"></canvas><div class="reviewCopy">'+
    '<h3>'+a+' <span class="routeArrow">→</span> '+b+'</h3><p>'+(won?tx('Captured. ','점령했습니다. '):tx('Repelled. ','공격이 막혔습니다. '))+after+'</p>'+
    '<div class="forcesLeft">'+amount(tx('Attackers','공격군'),ev.n,ev.aLoss,game.F[ev.att].color)+
    amount(tx('Defenders','수비군'),ev.was,ev.dLoss,game.F[ev.def].color)+'</div>'+
    (r?'<p>'+tx('Defense at ','수비력 · ')+b+' ×'+r.ground.toFixed(2)+(boosts.length?' · '+boosts.join(' · '):'')+'</p>'+
      '<section class="tryOrder"><header><strong>'+tx('What if?','다른 선택')+'</strong>'+btn('reset',tx('Reset','초기화'))+'</header>'+
      '<label>'+tx('Send','출진')+' <output></output><input type="range" aria-label="'+tx('Troops to send','출진 병력')+'" min="1000" max="'+Math.round(r.available*1000)+'" step="1" value="'+Math.round(sent*1000)+'"></label>'+
      '<label><input type="checkbox" '+(field?'checked':'')+'> '+tx('Win the field battle (+25%)','야전 승리 (+25%)')+'</label>'+
      '<strong class="trialOdds" role="status"></strong><p class="decision"></p><small>'+tx('Practice only. Your campaign stays unchanged.','연습 결과는 캠페인에 반영되지 않습니다.')+'</small></section>':
      '<p>'+(ev.field==='won'||ev.field==='lost'?tx('You led this battle yourself. The duel and then the armies decided it.','직접 지휘한 전투입니다. 일기토와 양군의 싸움으로 승부가 났습니다.'):tx('This older report only saved the outcome.','이전 전투는 결과만 저장되어 있습니다.'))+'</p>')+'</div></article>';
   const canvas=d.querySelector('canvas');resize.observe(canvas);paint();
   if(!r)return;
   const slider=d.querySelector('input[type=range]'),both=d.querySelector('input[type=checkbox]');
   slider.oninput=()=>{sent=Number(slider.value)/1000;update();};
   both.onchange=()=>{field=both.checked;update();};
   d.act=k=>{if(k==='reset'){sent=ev.n;field=r.field;slider.value=Math.round(sent*1000);both.checked=field;update();}};
   update();
 }
 d.refreshNames=draw;draw();
};
W.playOpera=(g,selection)=>{
 const solo=!g&&selection,lastOnly=g&&selection===true;
 const d=sheet('operaRecap',solo?tx('Courier replay','급보 다시 보기'):tx('Campaign replay','캠페인 다시 보기')),s=g?.s;
 const cast=id=>g.s.gens.find(q=>q.name.hanja===id)||g.s.gens[s.fac[s.player].ruler]||g.s.gens.find(q=>q.fac===s.player)||g.s.gens[0];
 const stage=[],events=(s?.acts||[]).slice(lastOnly?-1:-5);
 function compose(){
 stage.length=0;
 const add=(actor,title,line,style,trap,board)=>stage.push({actor,title,line,style,trap,board});
 function addRide(ev){
   const stops=roads();
   let time=6;
   ev.route.forEach(({fast,caught},leg)=>{
     time-=price(ev.turn,leg,fast)[0];
     stage.push({style:'rideAct',ride:{leg,fast},title:stops[leg][fast?2:3],line:rideLine(leg,fast)});
     if(typeof caught==='boolean')add(null,tx('The signal','신호'),signalLine(caught),'duel',caught?'caught':'early');
   });
   const won=time>=0&&ev.route.length===3;
   add(null,won?tx('Before the bell','종이 울리기 전에'):tx('Too late','늦은 도착'),won?
     tx(time?'The messenger arrived early. Time left · '+time:'The message arrived just as the bell rang!','급보가 도착했습니다. 남은 시간 '+time+'.'):
     tx('The gates shut. A different route could save '+(-time)+' time.','성문이 닫혔습니다. 다른 길로 시간을 '+(-time)+'만큼 아껴 보세요.'),'giftAct');
 }
 if(solo)addRide(solo);
 else{
 for(const ev of events){
   if(ev.kind==='courier'){addRide(ev);continue;}
   const map=phase=>W.orderMap(g,ev,phase);
   const p=W.nm(g.P[ev.from]||g.P[ev.to]),q=W.nm(g.P[ev.to]),r=cast(ev.hero),a=Math.round(ev.n*1000).toLocaleString();
   if(ev.kind==='guard'){
     const action=ev.n?(ev.from===ev.to?tx(a+' new recruits stand watch. ',a+'명이 새로 수비합니다. '):tx(a+' arrive from '+p+'. ',p+'에서 '+a+'명이 왔습니다. ')):'';
     const grain=ev.grain?tx('Grain carts reach the gate. The watch gets a hot meal. ','군량 수레가 도착해 수비대에 따뜻한 밥을 나눕니다. '):'';
     const end=ev.held===true?tx('At dawn, our banners still fly.','새벽에도 우리 깃발이 휘날립니다.'):ev.held===false?tx('At dawn, rival banners fly.','새벽에는 적의 깃발이 걸렸습니다.'):tx('The night watch begins.','야간 경계가 시작됩니다.');
     add(r,q,action+grain+end,ev.held===false?'loss':'watch',null,map('guard'));continue;
   }
   add(r,p+' → '+q,tx(a+' march from '+p+'.',p+'에서 '+a+'명이 출발합니다.'),'march',null,map('march'));
   if(ev.trap)add(r,tx('In the pass','고갯길에서'),ev.trap==='caught'?tx('The center gives ground. The wedge follows. From both ridges your hidden wings sweep down!','중앙을 따라온 쐐기진을 양쪽 능선의 복병이 포위합니다!'):tx('Your center falls back, but the enemy holds its ground. The wings wait in vain.','중앙은 물러나지만 적은 추격하지 않습니다. 복병은 기다립니다.'),'duel',ev.trap);
   if(ev.field)add(r,tx('On the field','야전'),ev.field==='won'?tx('A victory in the field strengthens the attack.','야전에서 이겨 공격에 힘이 실립니다.'):tx('The armies meet at the gate.','성문 앞에서 양군이 맞섭니다.'),'duel',null,map('field'));
   add(r,q,ev.kind==='move'?tx('Reinforcements reach '+q+'.',q+'에 지원군이 도착합니다.'):ev.kind==='win'?tx(q+' falls. '+Math.round((ev.n-ev.aLoss)*1000).toLocaleString()+' remain to hold the city.',q+' 점령. '+((ev.n-ev.aLoss)*1000).toLocaleString()+'명이 성을 지킵니다.'):tx(q+' holds. The attack ends in retreat.',q+'의 수비를 뚫지 못하고 물러납니다.'),ev.kind==='lose'?'loss':'dawn',null,map('result'));
 }
 const holdings=g.owned(s.player).length;
 add(cast(),g.date(),tx('Your banners fly over '+holdings+(holdings===1?' city.':' cities.'),holdings+'개 성에 깃발이 휘날립니다.'),'dawn');
 }
 }
 compose();
 let i=0,paused=matchMedia('(prefers-reduced-motion:reduce)').matches,timer,film,start,remaining;
 d.holdPicker=()=>{const was=paused;hold(true);return ()=>hold(was);};
 d.refreshNames=()=>{compose();show();};
 function schedule(){
   if(paused||i===stage.length-1)return;
   start=performance.now();timer=setTimeout(()=>{if(d.open){i++;show();}},remaining);
 }
 function show(){
  clearTimeout(timer);film?.stop();film=null;
  const cut=stage[i],last=i===stage.length-1;
  d.view.innerHTML='<div class="theStage '+cut.style+'"><div class="scenery"></div><div class="player">'+
    (cut.ride||cut.board?'<canvas aria-hidden="true"></canvas>':cut.trap?ambushMap(cut.trap==='caught'||cut.trap==='early',cut.trap==='early'?0:2):cut.actor?W.campaign.face(cut.actor):'<div class="giftStill"></div>')+
    '<span>'+(cut.actor?W.nm(cut.actor):red())+'</span></div><div class="operaWords" role="status"><small>'+tx('Scene ','장면 ')+(i+1)+' / '+stage.length+'</small><h3>'+cut.title+'</h3><p>'+cut.line+'</p></div></div>'+
    '<footer>'+btn('prev',tx('Previous','이전'))+btn('pause',last?tx('Replay','다시 보기'):paused?tx('Play','재생'):tx('Pause','일시 정지'))+btn('next',tx('Next','다음'),'gold')+'</footer>';
  d.querySelector('[data-side=prev]').disabled=!i;
  d.querySelector('[data-side=next]').disabled=last;
  if(cut.ride)film=shot(d.view.querySelector('canvas'),cut.ride.leg,cut.ride.fast,paused);
  W.markNames(d.view);d.classList.toggle('held',paused);
  d.classList.toggle('stillAct',paused);
  remaining=Math.max(cut.ride?4950:3700,cut.line.length*75);
  if(cut.board)film=replayMap(d.view.querySelector('canvas'),cut.board,remaining,paused);
  if(!paused&&!last)W.play(cut.ride||cut.style==='march'?'march':'drums');
  schedule();
 }
 function hold(on){
   if(i===stage.length-1||on===paused)return;
   paused=on;clearTimeout(timer);film?.pause(on);
   d.classList.toggle('held',paused);
   d.querySelector('[data-side=pause]').textContent=paused?tx('Play','재생'):tx('Pause','일시 정지');
   d.classList.toggle('stillAct',on);
   if(on)remaining=Math.max(200,remaining-(performance.now()-start));else schedule();
 }
 d.act=k=>{
   if(k==='pause'){
     if(i<stage.length-1){hold(!paused);return;}
     i=0;paused=matchMedia('(prefers-reduced-motion:reduce)').matches;
   }else if(k==='prev'&&!i)return;
   else i=Math.min(stage.length-1,Math.max(0,i+(k==='prev'?-1:1)));
   show();
 };
 const hide=()=>{if(document.hidden&&d.open)hold(true);};
 document.addEventListener('visibilitychange',hide);
 d.addEventListener('close',()=>{clearTimeout(timer);film?.stop();document.removeEventListener('visibilitychange',hide);});show();
};
})(window.WARFARE);
