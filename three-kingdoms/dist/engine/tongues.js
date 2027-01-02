// Which language the game speaks. English and Korean are written beside each
// other in the code. Chinese and Japanese are kept in words.js, found by their
// English, and only loaded for players who choose them.
(function(W){
'use strict';
const codes={en:'en',ko:'ko',cn:'zh-CN',tw:'zh-TW',ja:'ja'};
const named={en:'English',ko:'한국어','zh-CN':'简体中文','zh-TW':'繁體中文',ja:'日本語'};
const usual={en:'zh',ko:'hangul','zh-CN':'hanzi','zh-TW':'hanja',ja:'kanji'};
W.uiOf=code=>codes[code]||(named[code]?code:'');
W.codeOf=ui=>Object.keys(codes).find(k=>codes[k]===ui)||ui;
W.uiName=ui=>named[ui]||'';
// The way names are written when a player has not picked another.
W.usualNames=ui=>usual[ui]||'zh';
W.uiByBrowser=()=>{const b=globalThis.navigator?.language||'';return /^ko/i.test(b)?'ko':/^ja/i.test(b)?'ja':/^zh/i.test(b)?(/tw|hant|hk|mo/i.test(b)?'zh-TW':'zh-CN'):'en'};
const far=ui=>ui==='ja'||/^zh/.test(ui||'');
W.cjk=()=>far(W.ui);

let whole=null,parts=[],found=new Map(),spoken='';
function open(){
  whole=new Map();parts=[];
  for(const [en,tw,ja] of W.words){
    if(!/\{\d\}/.test(en)){whole.set(en,[tw,ja]);continue}
    const bits=en.split(/(\{\d\})/),lit=bits.filter(b=>b&&!/^\{\d\}$/.test(b));
    parts.push({lit,size:lit.join('').length,holes:bits.filter(b=>/^\{\d\}$/.test(b)),say:[tw,ja],
      re:new RegExp('^'+bits.map(b=>/^\{\d\}$/.test(b)?'([\\s\\S]*?)':b.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('')+'$')});
  }
  parts.sort((a,b)=>b.size-a.size);
}
function look(en,k,deep){
  const hit=whole.get(en);if(hit)return hit[k];
  if(!/[A-Za-z]/.test(en))return en;
  for(const p of parts){
    if(!p.lit.every(b=>en.includes(b)))continue;
    const m=p.re.exec(en);if(!m||p.size<6&&m.slice(1).some(s=>s.length>24))continue;
    const got={};p.holes.forEach((h,i)=>{got[h]=deep<3?look(m[i+1],k,deep+1):m[i+1]});
    return p.say[k].replace(/\{\d\}/g,h=>got[h]??'');
  }
  return en;
}
// The mainland says some things on a screen its own way: a menu is 菜单 there and 選單 in Taiwan.
const mainland=Object.entries({选单:'菜单',设定:'设置',透过:'通过',点选:'点击',储存:'保存',载入:'加载',介面:'界面',装置:'设备',搜寻:'搜索',全萤幕:'全屏',萤幕:'屏幕',开启菜单:'打开菜单',连结:'链接',字级:'字号'});
W.mainland=s=>{let t=W.simplify(s);if(t==='说明')return '帮助';for(const [a,b] of mainland)t=t.replaceAll(a,b);return t};
const plain=s=>W.mainland(s).replace(/「/g,'“').replace(/」/g,'”').replace(/『/g,'‘').replace(/』/g,'’');
// One sentence in the language of the game.
W.say=(en,ko)=>{
  if(W.ui==='ko')return ko===undefined?en:ko;
  if(!far(W.ui)||typeof en!=='string'||!W.words)return en;
  if(!whole)open();
  if(spoken!==W.ui){spoken=W.ui;found=new Map()}
  // A word with two meanings is told apart by the Korean beside it: Left, the side, or Left, what stays.
  const two=ko&&en.length<12&&whole.get(en+'¦'+ko);
  if(two){const s=two[W.ui==='ja'?1:0];return W.ui==='zh-CN'?plain(s):s}
  let out=found.get(en);
  if(out===undefined){
    out=look(en,W.ui==='ja'?1:0,0);if(W.ui==='zh-CN')out=plain(out);
    if(found.size>4000)found.clear();found.set(en,out);
  }
  return out;
};
// Text that carries its own Chinese and Japanese, or else the shared words.
W.local=(en,ko,tw,ja,cn)=>W.ui==='ko'?ko:!far(W.ui)?en:tw===undefined?W.say(en,ko):W.ui==='ja'?ja??W.say(en,ko):W.ui==='zh-CN'?cn||W.mainland(tw):tw;
W.sayKey=(key,en)=>{
  const own=far(W.ui)&&W.wordsByKey?.[key];
  if(own&&own[0]===en){const s=own[W.ui==='ja'?2:1];return W.ui==='zh-CN'?plain(s):s}
  return W.say(en);
};
// Bring in the words before the language changes.
let coming=null;
W.withWords=(ui,then)=>{
  if(!far(ui)||W.words)return then();
  coming=coming||new Promise((ok,no)=>{const s=document.createElement('script');s.src=W.wordsFile;s.onload=ok;s.onerror=()=>{coming=null;s.remove();no()};document.head.append(s)});
  coming.then(then,()=>{});
};
const here=globalThis.document?.currentScript?.src||'';
W.wordsFile=here.replace(/tongues\.js.*$/,'words.js')+(here.match(/\?.*$/)?.[0]||'');
// A player who already chose Chinese or Japanese gets the words with the page.
let chosen='';
try{chosen=W.uiOf(new URLSearchParams(location.search).get('reading'))||W.uiOf(JSON.parse(localStorage.getItem('tiger:reading:v2'))?.[0])}catch(e){}
W.ui0=chosen||W.uiByBrowser();
if(far(W.ui0)&&here&&document.readyState==='loading')document.write('<script src="'+W.wordsFile+'"><\/script>');
})(window.WARFARE=window.WARFARE||{});
