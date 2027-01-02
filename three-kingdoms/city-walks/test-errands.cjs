// Run with node test-errands.cjs. Exercise the same buttons and saves as a city visit.
const assert=require('node:assert/strict');
global.window={WARFARE:{}};
require('./dist/engine/cityerrands.js');

// Seasonal orders and sheet music, in the order shown to the visitor.
const cargo=[[0,0,2],[1,0,2],[0,0,0,1],[2,1,1]];
const tunes=[[1,2,1,0,1],[0,0,2,1,0],[2,1,0,1,0],[2,0,1,2,2]];
let wins=0;
function visit(river,season){
  let engine,panel,keys,state,saved=JSON.stringify({raised:season%2===0}),completed=0;
  const close=()=>{panel=null};
  function show(view){
    panel=view;
    assert(view.title&&view.body&&(view.actions.length||view.mount));
    assert.doesNotMatch(view.title+view.body+(view.markup||''),/undefined|NaN/);
    if(!view.mount)return;
    // Only the data-pick keys need a DOM. Let the real mount function bind taps.
    keys=new Map();
    for(const [tag,pick] of view.markup.matchAll(/<button\b[^>]*data-pick="(\d+)"[^>]*>/g))
      keys.set(Number(pick),{dataset:{pick},disabled:/\bdisabled\b/.test(tag)});
    const root={querySelectorAll:()=>keys.values(),contains:key=>keys.get(+key.dataset.pick)===key};
    view.mount({querySelector:()=>root});
  }
  function reload(){
    close();state=JSON.parse(saved);
    engine=window.WARFARE.cityErrands({state,river,season,show,close,
      lead(){expectGoal('second');close()},
      changed(){saved=JSON.stringify(state)},
      done(summary){assert(state.won&&summary.length>20);completed++;wins++;close()}
    });
  }
  function expectGoal(role){
    const goal=engine.goal();
    assert.equal(goal.role,role);assert(goal.label.length<34);
  }
  function go(role){engine.interact(role);assert(panel,'No panel at '+role)}
  function act(label){
    const button=panel.actions.find(a=>a.label===label);
    assert(button&&!button.disabled,panel.title+' needs '+label);button.run();
  }
  function tap(i){
    const button=keys.get(i);
    assert(button&&!button.disabled,panel.title+' needs key '+i);
    button.onclick({preventDefault(){},stopPropagation(){}});
  }
  function smith(round){
    go('second');
    if(river)return act(round%2?'Take the cover':'Take the spare oar');
    const target=(season+round)%3;
    tap((target+1)%3);act('Try again');tap(target);act('Take the mallet');
  }
  function shop(round){
    go('shop');
    if(!river)return act('Take the score');
    tap(12);tap(12); // Two timbers fill the hold but never match both orders.
    assert(panel.actions[0].disabled&&keys.get(12).disabled);
    tap(0);tap(0);
    for(const item of cargo[(season+round)%4])tap(10+item);
    act('Seal the cargo');
  }
  function ferry(round,detour){
    const left=(detour?10:9)+(state.raised?1:0);
    assert.equal(keys.size,15);
    assert.equal((panel.markup.match(/data-ferry="here"/g)||[]).length,1);
    assert.equal((panel.markup.match(/data-ferry="move"/g)||[]).length,3);
    assert.equal((panel.markup.match(/data-ferry="hint"/g)||[]).length,1);
    assert.match(panel.markup,/>Ferry<\/text>/);
    assert.match(panel.markup,/data-river-chart/);
    assert.match(panel.markup,/Pilot cord · Row/);
    assert(panel.markup.includes(left+' strokes left'));
    tap(6); // Diagonal from the start must not spend a stroke.
    assert(!state.chart?.length);
    tap(7);tap(12);tap(7);tap(12);tap(7);tap(12);
    assert(panel.actions.find(a=>a.label==='Hint').disabled,'A dead end should offer recovery');
    act('Undo');assert.deepEqual(state.chart,[7,12,7,12,7]);
    act('Start over');assert.deepEqual(state.chart,[]);
    if(!round){
      // The shorter crossing must win even without a rescue.
      [11,6,5,6,7,8,9].forEach(tap);
    }else{
      // Follow only the displayed pilot hints. Both fittings must be able to rescue.
      let here=12;
      for(let step=0;step<9;step++){
        if(round===1)act('Hint');
        else assert.match(panel.markup,/Pilot cord · Row/);
        const direction=panel.markup.match(/Row (left|right|up|down)/)?.[1];
        assert(direction,'The hint should name a legal next stroke');
        here+={left:-1,right:1,up:-5,down:5}[direction];
        tap(here);
        if(step===4){reload();go('table');assert.equal(state.chart.length,5)}
      }
      assert(panel.markup.includes((left-9)+' stroke'));
    }
    act('Approve the route');expectGoal('instrument');
    assert.equal(state.rescued,round>0);
    const route=state.chart.slice(),removed=state.cargo[0];
    go('shop');tap(0);reload();expectGoal('shop');
    go('shop');tap(10+removed);act('Seal the cargo');reload();
    assert.deepEqual(state.chart,route);expectGoal('table');
    go('table');act('Approve the route');assert.equal(state.rescued,round>0);
    go('instrument');act('Beat the drum');
  }
  function music(round,detour){
    const score=tunes[season].map(n=>(n+round)%3);
    if(round%2)score.reverse();
    act(round%2?'Reverse the tune':'As written');expectGoal('instrument');
    go('instrument');assert.equal(panel.markup.includes('Watch signal'),state.raised&&!detour);act(detour?'Hear next note':'Show score');
    tap(score[0]);tap((score[1]+1)%3);act('Continue');
    reload();go('table');assert.match(panel.body,/resets/);
    act(round%2?'Reverse the tune':'As written');
    reload();go('instrument');assert.equal(state.hits,1);assert.equal(state.misses,1);
    score.slice(1).forEach(tap);
  }

  reload();expectGoal('magistrate');
  engine.box();act('Leave the box');assert(!state.ledge);
  engine.box();
  if(river)act('Take the cord');
  else{
    act('Write a tune');tap(0);tap(2);act('Undo');
    [1,2,1,0].forEach(tap);act('Hear it');act('Save call');
    reload();assert.deepEqual(state.encore,[0,1,2,1,0]);
  }
  reload();assert(state.ledge);expectGoal('magistrate');
  if(!river){go('instrument');act('Play my call');act('Return')}
  go('instrument');act(river?'Test the drum':'Try the bells');act('Continue');
  go('table');act('Back to the street');expectGoal('second');
  for(let round=0;round<3;round++){
    const detour=round===(river?2:1);
    go('magistrate');
    if(round){
      const last=window.WARFARE.readVisitPage(state,river,season);
      assert(last);act('Play again');reload();
      assert.deepEqual(window.WARFARE.readVisitPage(state,river,season),last);
      go('magistrate');
    }
    assert(!state.won&&state.raised===(season%2===0));act('Guide me there');
    if(detour){shop(round);expectGoal('second');smith(round);go('traveler');act('Continue')}
    else{smith(round);expectGoal('shop');shop(round)}
    reload();expectGoal('table');go('table');
    if(river)ferry(round,detour);else music(round,detour);
    reload();expectGoal('magistrate');assert(state.won&&state.raised===(season%2===0));
    if(!river){go('instrument');act('Play my call');act('Hear again');act('Return')}
    const reports=new Set();
    for(const id of ['second','traveler','shop','table','instrument']){go(id);reports.add(panel.body);act('Keep exploring')}
    assert.equal(reports.size,5);assert.equal(completed,round+1);
  }
}
for(const river of [true,false])for(let season=0;season<4;season++)visit(river,season);
console.log(wins+' errands passed across both cities and all four seasons.');
