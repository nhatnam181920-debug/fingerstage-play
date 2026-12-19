// One cache per skeleton. Release contacts at cuts, on replay and during poses.
const anchors=new WeakMap()
function plantFeet(bones,t,shape,p,dirs,offsets,base,ratio){
 const key=tracks[song].id
 let prev=anchors.get(bones)
 if(p.portrait||isQuiet()){anchors.delete(bones);return}
 if(!prev||prev.key!==key||prev.shape!==shape||t<=prev.t||t-prev.t>.14)prev=null
 const dt=prev?t-prev.t:1/30
 const state={t,key,shape,feet:[]}
 let height=base.y
 for(let j=0;j<2;j++){
  const [, ,a,b]=dirs[j],A=rig.thighLength[j]*ratio,C=rig.shinLength[j]*ratio
  const hip=offsets[j].clone().add(base)
  const raw=hip.clone().addScaledVector(a,A).addScaledVector(b,C)
  const prior=prev?.feet[j],y=raw.y-ankleHeight
  const target=raw.clone()
  if(prior&&y<.14&&prior.y<.14&&p[4]<.025){
   const dist=Math.hypot(raw.x-prior.raw.x,raw.z-prior.raw.z)
   const release=.5*smooth((dist/dt-1.35)/5.4)
   const w=(1-smooth((y-.012)/.125))*(1-release)*Math.exp(-dt*(key==='brazil'?3.1:1.75))
   const correction=prior.target.clone().sub(raw);correction.y=0
   target.addScaledVector(correction.clampLength(0,.18*ratio),w)
   // Limit sudden changes in anchor error rather than snapping back to raw.
   const residual=prior.target.clone().sub(prior.raw)
   const delta=target.clone().sub(raw).sub(residual)
   if(delta.dot(residual)<0&&y<.05){
    target.copy(raw).add(residual).add(delta.clampLength(0,dt*1.05))
   }
  }
  // Bound outlier speeds only during consecutive ground contacts.
  if(prior&&y<.06&&prior.y<.06&&p[4]<.025){
   const move=target.clone().sub(prior.target);move.y=0
   const limit=dt*2.45*ratio
   if(move.length()>limit){
    const soft=prior.target.clone().add(move.setLength(limit))
    soft.y=raw.y
    target.copy(raw).add(soft.sub(raw).clampLength(0,.235*ratio))
   }
  }
  const span=(target.x-hip.x)**2+(target.z-hip.z)**2
  const available=(A+C)**2-span
  if(available<=0)target.copy(raw)
  else height=min(height,target.y+Math.sqrt(available)-offsets[j].y)
  state.feet.push({raw,target,y,A,C})
 }
 base.y=height
 for(let j=0;j<2;j++){
  const {target,A,C}=state.feet[j],a=dirs[j][2],b=dirs[j][3]
  const axis=target.clone().sub(offsets[j]).sub(base),len=axis.length()
  if(len<abs(A-C)+.00001)continue
  axis.normalize()
  const along=(A*A+len*len-C*C)/(2*len)
  const pole=a.clone().addScaledVector(axis,-a.dot(axis))
  if(pole.lengthSq()<1e-8)pole.set(0,0,1).addScaledVector(axis,-axis.z)
  const knee=pole.normalize().multiplyScalar(Math.sqrt(max(0,A*A-along*along))).addScaledVector(axis,along)
  a.copy(knee).normalize();b.copy(axis).multiplyScalar(len).sub(knee).normalize()
 }
 anchors.set(bones,state)
}
// Approximate the torso as a capsule. Preserve bone lengths and crossed-arm poses.
function clearTorso(u,l,origin,A,C,bones,bodyQ,shape){
 const line=new T.Line3(bones[B.hips].position,bones[B.chest].position)
 const radius=.294+clamp(shape[6]*.00078+shape[7]*.00035+shape[2]*.0003,-.04,.115)
 const forward=vec(0,0,1).applyQuaternion(bodyQ)
 for(let step=0;step<3;step++){
  const elbow=origin.clone().addScaledVector(u,A)
  let depth=0,at=0
  for(const part of [0,.25,.5,.75,1]){
   const q=elbow.clone().addScaledVector(l,C*part)
   const gap=q.sub(line.closestPointToPoint(q,true,vec(0,0,0)))
   const need=radius-gap.length()
   if(need>depth){depth=need;at=part}
  }
  if(depth<.001)break
  u.addScaledVector(forward,depth*(1-.5*at)/A).normalize()
  l.addScaledVector(forward,depth*at/C).normalize()
 }
}
