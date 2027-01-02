// Every officer, city and kingdom in all ten name styles. Run: node test-names.cjs
const assert=require('assert');global.window=global;
for(const f of ['engine/core','scenarios/three-kingdoms','engine/roster','engine/simplified','engine/namesakes','engine/names'])require('./dist/'+f+'.js');
const W=global.WARFARE,S=W.scenarios['three-kingdoms'],thai=/[\u0E00-\u0E7F]/,plain=/^[A-Za-z' -]+$/;
assert.deepEqual(new Set(S.langs.map(l=>l.id)),new Set(W.nameKeys));
for(const ui of ['en','ko'])for(const x of [...S.generals,...S.provinces,...S.factions.filter(f=>!f.neutral)]){
  W.ui=ui;const m=x.name;
  for(const k of W.nameKeys){W.lang=k;assert(m[k],m.zh+' has no '+k);assert(W.nm(x).includes(m[k].split('(')[0]),k+' '+W.nm(x));assert(W.mapName(x,true).primary);}
  assert(thai.test(m.th),m.zh+' in Thai');assert(plain.test(m.thl),m.zh+' in Thai, our alphabet: '+m.thl);assert(!/[\u3400-\u9fff]/.test(m.vi),m.zh+' in Vietnamese');
}
const is=(zh,vi,th)=>{const g=S.generals.find(g=>g.name.zh===zh).name;assert.equal(g.vi,vi);assert.equal(g.th,th);};
is('Cao Cao','Tào Tháo','โจโฉ');is('Liu Bei','Lưu Bị','เล่าปี่');is('Zhuge Liang','Gia Cát Lượng','ขงเบ้ง');is('Sima Yi','Tư Mã Ý','สุมาอี้');is('Shi Xie','Sĩ Nhiếp','ซื่อเซี่ย');
// Family names: two words in Vietnamese where they are two characters, and never half a Thai letter.
assert.equal(W.familyOf('Gia Cát Lượng'),'Gia Cát');assert.equal(W.familyOf('เตียวหุย'),'เตียว');
// A campaign saved before these styles existed still finds them.
W.lang='vi';assert.equal(W.nm({name:{zh:'Guan Yu',hanja:'關羽',hangul:'관우'}}),'Quan Vũ');
for(const row of W.castIndex)assert(row[1][7]&&row[1][8]&&row[1][9]&&!/undefined/.test(row[1][7]));
console.log('Names passed: '+S.generals.length+' officers, '+S.provinces.length+' cities and '+W.castIndex.length+' characters in ten styles.');
