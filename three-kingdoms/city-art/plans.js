/* Art layout for the two-city study. Coordinates are local metres, [east, south].
   The walkable centre of the gate is the origin. All distances are for play.
   No camera or ownership data belongs here. */
(function (W) {
  'use strict';
  W.cityPlates = {
    xiangyang: {
      id:'xiangyang', name:'Xiangyang', seal:'襄陽', seed:480490,
      wash:'#eee7cd', mist:'#d1ded4', sky:'#80abb1', sun:'#d16c44',
      stone:'#b3ae95', coping:'#dee0c7', wood:'#69372a', beam:'#a04027',
      plaster:'#f3e7ca', roof:'#314951', ridge:'#adc4ba', gilt:'#dca458',
      earth:'#bbbf87', road:'#e6d4a4', water:'#498d8a', hill:'#395f56',
      // The west wall bends up into the hills. The east face follows the Han.
      wall:[[-88,0],[-88,-41],[-112,-60],[-112,-120],[-85,-143],
        [-18,-143],[30,-126],[71,-95],[88,-59],[79,-18],[57,0]],
      towers:[0,2,4,6,7,8,10], heights:[1,2,1,1,2,1,1],
      gate:{width:24,opening:7.4,tiers:2,lift:.105,slope:.182,depth:.65},
      anchors:{gate:[0,0],hall:[-29,-101],quay:[92,-42],watch:[71,-95],bridge:[0,23]},
      river:[[-520,-213],[-272,-212],[-140,-219],[-55,-207],[5,-194],
        [72,-159],[123,-117],[155,-59],[176,8],[213,68],[300,114],[510,115]],
      moat:[[-132,-214],[-129,-115],[-129,-49],[-104,-31],[-104,13],
        [-79,24],[-18,24],[23,21],[86,15],[121,-24],[160,-56]],
      // [x,z, width, depth, number of rows] for small courtyard compounds.
      wards:[[-74,-109,60,42,3],[9,-101,38,31,2],[42,-80,23,28,2],
        [-73,-70,58,25,2],[-52,-29,57,40,3],[33,-29,45,40,3],[64,-48,16,27,2]],
      walks:[[[0,68],[0,-52],[-30,-67],[-30,-105]],
        [[-92,-52],[77,-52],[91,-43]],[[-38,-57],[-38,-121]]],
      roofAccents:['#2d4348','#424949','#6c6c5b','#43575a','#5a655d'],
      banner:'#245d60'
    },
    luoyang: {
      id:'luoyang',name:'Luoyang',seal:'洛陽', seed:220222,
      wash:'#f9e6bd', mist:'#efd4a7', sky:'#92afbf', sun:'#cc4b26',
      stone:'#cca976', coping:'#efd7a3', wood:'#8d2d1f', beam:'#bd3922',
      plaster:'#ffe7be', roof:'#343541', ridge:'#bba976', gilt:'#ecb55b',
      earth:'#d9bc75', road:'#efd298', water:'#849381', hill:'#866754',
      wall:[[-105,0],[-105,-192],[105,-192],[105,0]],
      towers:[0,1,2,3], heights:[2,2,2,2],
      gate:{width:37,opening:8,tiers:3,lift:.063,slope:.141,depth:.49},
      anchors:{gate:[0,0],hall:[0,-155],watch:[-105,0],avenue:[0,-69]},
      wards:[-1,1].flatMap(s=>[-26,-75,-123,-167].map((z,i)=>
        [s*(i<2?58:81),z,i<2?76:32,i===3?32:38,3])),
      walks:[[[0,411],[0,-157]],[[-105,-50],[105,-50]],
        [[-105,-99],[105,-99]],[[-105,-144],[105,-144]]],
      roofAccents:['#4a4340','#3c3b43','#745747','#3c4352','#635345'],
      banner:'#9e3020'
    }
  };
})(window.WARFARE=window.WARFARE||{});
