// Layer player cues over the time-sampled clip. Keep judgement on the audio clock.
let slips=0, rehearsal=null, rehearsalCount=0
const springs=new WeakMap()
const gags=['踩空','同手同脚','手忙脚乱']
function resetAct(){
 slips=0;rehearsal=null;rehearsalCount=0
 for(const actor of troupe)springs.delete(actor.b)
}
function cueFor(i,type,t){
 const recovered=slips>0&&type!=='miss'
 slips=type==='miss'?slips+1:0
 return {i,kind:noteTypes[i],side:sides[i],start:t,strong:type==='perfect',miss:!!slips,
  gag:(slips-1)%3,recovered}
}
function cueLabel(c){
 if(c.miss)return gags[c.gag]
 if(c.kind==='tap')return c.side===BOTH?'双臂炸开':c.side===LEFT?'左手甩拍':'右手甩拍'
 return {up:'双手冲顶',down:'下蹲压拍',left:'向左甩肩',right:'向右甩肩',hold:'定格'}[c.kind]
}
function aimLimb(p,k,x,y,z,w){
 // Resolve opposite directions through a bent pose rather than a zero vector.
 const len=Math.hypot(x,y,z)||1
 const arc=p[k]*x+p[k+1]*y+p[k+2]*z<-.55*len?.38*sin(PI*w):0
 const a=mix(p[k],x/len,w),b=mix(p[k+1],y/len,w),c=mix(p[k+2],z/len,w)+arc
 const norm=Math.hypot(a,b,c)
 if(norm>.0001){p[k]=a/norm;p[k+1]=b/norm;p[k+2]=c/norm}
}
function perform(p,t,c){
 if(!c||c.i<0||isQuiet())return p
 const age=t-c.start
 if(age<0)return p
 const span=clamp(beat*(c.miss?1.04:.82),.31,.56)
 const hold=c.live
 if(!hold&&age>=span)return p
 const u=clamp(age/span)
 const strength=c.strong||hold?1:.72
 const a=hold?smooth(age/.055):c.kind==='hold'&&!c.miss?1-smooth(age/.21):strength*(.26+.74*smooth(age/.067))*(1-smooth((u-.34)/.66))
 const dir=c.side===LEFT?-1:c.side===RIGHT?1:0
 const s=dir||((c.i%2)?1:-1)
 const arm=(j,x,y,z,X,Y,Z,w=a)=>{const k=7+12*j;aimLimb(p,k,x,y,z,w);aimLimb(p,k+3,X,Y,Z,w)}
 const knee=(j,w)=>{const k=13+12*j;aimLimb(p,k,j?.2:-.2,-.34,.9,w);aimLimb(p,k+3,0,-.85,-.52,w)}
 if(c.miss){
  if(c.gag===0){
   p[1]-=.31*s*a;p[3]+=.32*a;p[6]+=.26*a
   knee(s>0?0:1,.79*a)
   for(let j=0;j<2;j++){const d=j?1:-1;arm(j,d,.36*d*s,.18,d,.65*d*s,.24)}
  }else if(c.gag===1){
   p[1]+=.21*s*a;p[6]-=.23*a
   const j=s>0?1:0
   knee(j,.92*a);arm(j,s*.52,.5,.7,0,1,.12)
   arm(1-j,-s*.65,-1,0,-s,-.5,.24)
  }else{
   const flap=sin(u*4*PI)
   p[1]+=.28*a*flap;p[6]+=.33*a;p[3]+=.24*a
   for(let j=0;j<2;j++){const d=j?1:-1;arm(j,d,.4+d*flap,.2,-d*.45,1,.55)}
  }
  return p
 }
 if(c.recovered){p[6]-=.18*a;p[5]+=.17*s*a}
 const kind=c.kind
 if(kind==='hold'){
  const tilt=c.tilt||0
  p[1]-=tilt*.39*a;p[5]+=.23*a*s
  for(let j=0;j<2;j++){const d=j?1:-1;arm(j,d,.46+tilt*d,.23,-d*.66,.58,.61)}
 }else if(kind==='down'){
  p[3]+=.34*a;p[6]+=.12*a
  for(let j=0;j<2;j++){const d=j?1:-1;knee(j,.71*a);arm(j,d*.5,-1,.35,-d*.32,-.6,.75)}
 }else if(kind==='up'){
  p[3]-=.16*a;p[6]-=.24*a
  for(let j=0;j<2;j++){const d=j?1:-1;arm(j,d*.52,1,.27,-d*.16,1,.19)}
 }else if(kind==='left'||kind==='right'){
  const d=kind==='left'?-1:1
  p[1]-=.38*d*a;p[2]+=.35*d*a
  for(let j=0;j<2;j++)arm(j,d===(j?1:-1)?d:.3*d,.22,.84,d,.17,.38)
 }else{
  p[1]-=.17*dir*a;p[5]+=.32*s*a;p[6]-=.14*a
  for(let j=0;j<2;j++)if(c.side&(j?RIGHT:LEFT)){
   const d=j?1:-1
   arm(j,d,.23,.27,d*.86,c.side===BOTH?.51:.1,.54)
  }
 }
 return p
}
// Damped offsets depend on morphology. Only secondary joints lag the input.
function followBody(p,t,bones,shape){
 if(p.portrait||isQuiet()){springs.delete(bones);return}
 let state=springs.get(bones)
 if(!state||state.song!==song||state.shape!==shape||t<state.t||t-state.t>.16){
  springs.set(bones,{song,t,shape,x:p.slice(0,31).concat(p[1]),v:Array(32).fill(0)})
  return
 }
 const dt=t-state.t;state.t=t
 const lean=p[1]
 const {x,v}=state,steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps
 function spring(i,mass,limit,goal=p[i]){
  const freq=38-20*mass
  for(let n=0;n<steps;n++){
   v[i]+=((goal-x[i])*freq*freq-(1.36-.47*mass)*freq*v[i])*h
   x[i]+=v[i]*h
  }
  const delta=clamp((x[i]-goal)*(.13+.61*mass),-limit,limit)
  if(i!==31)p[i]+=delta
  return delta
 }
 const head=clamp(shape[0]/100),bulk=clamp((shape[6]+.35*shape[2])/115),reach=clamp((shape[4]+.3*shape[10])/115)
 p.headLag=spring(31,head,.24,lean)*head
 spring(6,head,.27);spring(1,bulk,.14);spring(3,bulk,.16);spring(5,bulk,.19)
 for(const k of [10,22])for(let i=k;i<k+3;i++)spring(i,reach,.32)
}
function response(p,t){
 if(demo)return p
 const c=holding?{...holding,live:true,kind:'hold',side:sides[holding.i]}:player
 return perform(p,t,c)
}
function tryCue(kind){
 const miss=kind==='miss'
 rehearsal={i:0,start:(performance.now()-epoch)/1000,side:kind==='left'?LEFT:RIGHT,kind:'tap',
  strong:true,miss,gag:miss?rehearsalCount++%3:0}
 $('tryGag').textContent=miss?cueLabel(rehearsal):'失误'
}
