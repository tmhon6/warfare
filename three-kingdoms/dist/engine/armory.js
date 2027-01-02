// The novel's weapons are narrative clues. They do not change an officer's stats.
// Columns are chapter, English, Korean, Hanja, simplified, Japanese, Pinyin,
// Korean romanization and Japanese romanization. Row order follows the art.
(function(W){
 'use strict';
 W.stageRoles=['jiangwei','dianwei','sunquan','guanyu','zhangfei','caocao','masu','zhanghe','zhaoyun','lubu','zhugeliang','zhouyu'];
 // Accessible introductions to the cast. The campaign can also give a ruler
 // or a strategist command of troops, independently of this narrative role.
 const cast={
   ruler:['Ruler','군주','君主','君主','caocao caopi caorui sunquan sunliang liubei liushan gongsunkang gongsunyuan menghuo shixie liuzhang zhanglu'],
   strategist:['Strategist','책사','軍師','軍師','zhugeliang simayi pangtong masu xunyu lusu zhugeke'],
   commander:['Commander','도독','都督','都督','zhouyu luxun lumeng'],
   bodyguard:['Bodyguard','호위 무장','護衛','護衛','dianwei'],
   general:['General','장군','將軍','将軍','']
 };
 const index=new Map(Object.values(cast).flatMap(row=>row[4].split(' ').map(id=>[id,row])));
 W.characterRole=id=>{
   const [en,ko,tw,ja]=index.get(id)||cast.general;
   return W.local(en,ko,tw,ja,W.simplify(tw));
 };
 const items={
  guanyu:[1,'Green Dragon Crescent Blade','청룡언월도','青龍偃月刀','青龙偃月刀','青龍偃月刀','Qīnglóng Yǎnyuèdāo','Cheongnyong Eonwoldo','Seiryū Engetsutō'],
  zhangfei:[5,'Serpent Spear','장팔사모','丈八蛇矛','丈八蛇矛','丈八蛇矛','Zhàngbā Shémáo','Jangpal Samo','Jōhachi Dabō'],
  liubei:[1,'Twin Swords','쌍고검','雙股劍','双股剑','双股剣','Shuānggǔ Jiàn','Ssanggo Geom','Sōko Ken'],
  lubu:[5,'Fangtian Halberd','방천화극','方天畫戟','方天画戟','方天画戟','Fāngtiān Huàjǐ','Bangcheon Hwageuk','Hōten Gageki'],
  dianwei:[16,'Twin Iron Halberds','쌍철극','雙鐵戟','双铁戟','双鉄戟','Shuāng Tiějǐ','Ssang Cheolgeuk','Sō Tetsugeki'],
  huangzhong:[53,'Bow and Arrow','활과 화살','弓箭','弓箭','弓矢','Gōngjiàn','Hwal-gwa hwasal','Yumiya'],
  caocao:[41,'Heaven’s Sword','의천검','倚天劍','倚天剑','倚天剣','Yǐtiān Jiàn','Uicheon Geom','Iten Ken'],
  zhaoyun:[41,'Qinggang Sword','청강검','青釭劍','青釭剑','青釭剣','Qīnggāng Jiàn','Cheonggang Geom','Seikō Ken'],
  xuhuang:[13,'Great Axe','큰 도끼','大斧','大斧','大斧','Dàfǔ','Keun dokki','Ōono']
 };
 const ids=Object.keys(items);
 const script={en:1,hangul:2,hanja:3,hanzi:4,kanji:5,zh:6,ko:7,ja:8};
 const bySlot={'-3':'guanyu','-2':'zhangfei','-1':'caocao',1:'dianwei',5:'zhaoyun',6:'lubu'};
 function name(r){
   const i=script[W.lang]||1;
   // Explain the term in the player's UI, without repeating identical forms.
   const main=W.local(r[1],r[2],r[3],r[5],r[4]);
   const alt=!script[W.lang]?'':main===r[i]?([2,6,7].includes(i)?r[3]:''):r[i];
   return '<span class="relicName"><strong>'+main+'</strong>'+(alt?'<small>'+alt+((i===2||i===7)&&alt!==r[3]?' ('+r[3]+')':i===8?' ('+r[5]+')':'')+'</small>':'')+'</span>';
 }
 function icon(id){
   const k=ids.indexOf(id);
   return '<i class="weaponInk" aria-hidden="true" style="--ix:'+k%3*50+'%;--iy:'+Math.floor(k/3)*50+'%"></i>';
 }
 W.armory={
   terms(id){return items[id]?[...items[id].slice(1),...({guanyu:['guandao','crescent','green dragon','青龍刀'],zhangfei:['snake spear','사모'],lubu:['sky piercer'],zhaoyun:['qinghong','blue steel']}[id]||[])]:[];},
   card(id){
     const r=items[id];if(!r)return '';
     const ch=r[0],source=W.local('Novel · Ch. '+ch,'삼국지연의 · 제'+ch+'회','三國演義 · 第'+ch+'回','三国志演義 · 第'+ch+'回');
     return '<span class="relic">'+icon(id)+'<span><small class="relicSource">'+source+'</small>'+name(r)+'</span></span>';
   },
   line(id){const r=items[id];return r?'<span class="relic mini">'+icon(id)+name(r)+'</span>':'';},
   stage(slot){return this.card(bySlot[slot]);}
 };
})(window.WARFARE);
