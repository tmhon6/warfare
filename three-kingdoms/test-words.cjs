// Every text of the campaign in Chinese and Japanese, and every name in ten styles. Run: node test-words.cjs
const assert=require('assert');global.window=global;
for(const f of ['engine/tongues','engine/words','engine/simplified','engine/core','scenarios/three-kingdoms','engine/roster','engine/namesakes','engine/places'])require('./dist/'+f+'.js');
const W=global.WARFARE,S=W.scenarios['three-kingdoms'];
const holes=s=>[...new Set(s.match(/\{\d\}|\$\d/g)||[])].sort().join();
const tags=s=>[...new Set(s.match(/\{[a-z]:[^}]+\}|<\w+/g)||[])].sort().join();
const english=s=>/[A-Za-z]{3,}/.test(s.replace(/\{[a-z]:[a-z]+\}|\{kingdom\}|<[^>]*>|PDF|WASD|Esc|Language|TM Hong|Rafe de Crespigny|Generals of the South|C\. H\. Brewitt-Taylor|CC0/g,''));
let n=0;
// The table itself: no text is blank, loses a number or a tag, or still holds English or Korean.
const seen=new Set();
for(const [en,tw,ja] of W.words){
  assert(!seen.has(en),'twice: '+en);seen.add(en);n++;
  for(const s of [tw,ja]){
    assert(s,'blank: '+en);assert(!/[\uAC00-\uD7A3]/.test(s),'Korean: '+s);assert(!english(s),'English left in: '+s);
    for(const h of (s.match(/\{\d\}/g)||[]))assert(en.includes(h),'extra '+h+' in '+s);
    assert.equal(tags(s),tags(en),'tags differ: '+en);assert.equal((s.match(/\$\d/g)||[]).length>0,/\$\d/.test(en),en);
  }
}
for(const k in W.wordsByKey){const [en,tw,ja]=W.wordsByKey[k];assert.equal(holes(tw),holes(en),k);assert.equal(holes(ja),holes(en),k);}
// Whatever the campaign can say comes out in the chosen language.
const all=[];(function walk(o,at){if(!o||typeof o!=='object')return;if(typeof o.en==='string'&&typeof o.ko==='string'){all.push([at,o]);return}for(const k in o)walk(o[k],at+'.'+k)})(S,'scenario');
for(const ui of ['zh-TW','zh-CN','ja']){
  W.ui=ui;W.lang=W.usualNames(ui);
  for(const [at,o] of all)if(!/langs|\.name$/.test(at)||/starts|events/.test(at))assert(!english(W.tx(o)),ui+' '+at+': '+W.tx(o));
  for(const k in W.STR.en)assert(!english(W.t(k,1,2,3)),ui+' '+k+': '+W.t(k,1,2,3));
  assert.equal(W.say('Hold 12 cities to win.'),ui==='ja'?'12城を保有すれば勝利です。':ui==='zh-TW'?'據有 12 城即可獲勝。':'据有 12 城即可获胜。');
  assert.equal(W.say('A name nobody knows'),'A name nobody knows');
}
W.ui='en';assert.equal(W.say('Menu','메뉴'),'Menu');W.ui='ko';assert.equal(W.say('Menu','메뉴'),'메뉴');
// Names
const thai=/[\u0E00-\u0E7F]/,plain=/^[A-Za-z' -]+$/;
for(const x of [...S.generals,...S.provinces,...S.factions.filter(f=>!f.neutral)]){
  const m=x.name;for(const k of W.nameKeys)assert(m[k],m.zh+' has no '+k);
  assert(thai.test(m.th),m.zh+' in Thai');assert(plain.test(m.thl),m.zh+' in Thai, our alphabet: '+m.thl);assert(!/[\u3400-\u9fff]/.test(m.vi),m.zh+' in Vietnamese');
}
for(const row of W.castIndex)assert(row[1][7]&&!/undefined/.test(row[1][7]));
console.log('Words passed: '+n+' texts in Chinese and Japanese, '+all.length+' campaign texts, and '+W.castIndex.length+' people in ten name styles.');
