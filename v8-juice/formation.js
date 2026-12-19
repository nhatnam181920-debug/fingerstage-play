// A phrase is four judged notes, including chords as one note.
let center=1,previousCenter=1,swapTime=-10,crowns=0
function resetFormation(){
 center=previousCenter=1;swapTime=-10;crowns=0
 $('crown').textContent='抢 C 位 · 四拍中三拍'
}
function compete(t){
 const hits=log.slice(-4).filter(n=>n.type!=='miss').length
 if(log.length%4===0){
  previousCenter=center
  if(hits>=3){center=0;crowns++}
  else if(hits<2)center=center===1?2:1
  if(previousCenter!==center)swapTime=t
 }
 const remaining=log.length%4
 const score=remaining?log.slice(-remaining).filter(n=>n.type!=='miss').length:0
 $('crown').textContent=(center?'抢 C 位':'★ 守 C 位')+'  '+score+'/3  ·  '+(4-remaining)+' 拍'
}
function formation(j,t){
 const id=mod(j-skin)
 const lane=c=>id===c?0:(id===0?c:id)===1?-1:1
 return mix(lane(previousCenter),lane(center),smooth(clamp((t-swapTime)/.38)))
}
function danceAt(t){
 const c=captures[tracks[song].id]
 if(!c)return sample(t)
 const f=max(0,(t+c[0])*24),a=c[1],i=min(Math.floor(f),a.length-1)
 const pose=a[i].map((v,k)=>mix(v,a[min(i+1,a.length-1)][k],f-i))
 if(tracks[song].id==='lalaland'&&t<1.65){
  const rest=portrait(t),w=smooth((t-.95)/.70)
  return pose.map((v,k)=>mix(rest[k],v,w))
 }
 if(f>a.length-1){
  const end=portrait(t),weight=smooth(clamp((f-a.length+1)/14))
  return pose.map((v,k)=>mix(v,end[k],weight))
 }
 return pose
}
