/* Frame budget for the review viewer only. One slow startup frame or a pause
   between finger movements should never qualify as sustained load. */
(function(W){
  'use strict';
  W.motionBudget=function(){
    let avg=0,slow=0,fast=0,frames=0,factor=1;
    return {
      get fps(){return avg?Math.round(1000/avg):0},
      get scale(){return factor},
      step(ms){
        if(!(ms>0&&ms<250)){slow=fast=0;return factor}
        avg=avg?avg*.78+ms*.22:ms;
        slow=avg>29?slow+1:0;
        fast=avg<20?fast+1:0;
        frames++;
        if(slow>=8&&frames>=10){
          factor=Math.max(.55,factor*.8);slow=frames=0;
        }else if(fast>=44&&frames>=44){
          factor=Math.min(1,factor+.1);fast=frames=0;
        }
        return factor;
      }
    };
  };
})(window.WARFARE);
