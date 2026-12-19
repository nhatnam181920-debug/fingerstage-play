// Bass Juice & Speaker Thump Feedback Engine for FingerStage V8.
// Delivers multi-sensory beat impact: subwoofer audio punch + sidechain ducking,
// real-time FFT stage speakers & floor EQ, camera zoom-punch & shake, elastic strike line,
// volumetric Fever spotlights, 3D dancer squash-stretch + rim light, and entry drop-in ritual.

const juice={
 bass:0,bassAvg:.18,bassKick:0,
 spectrum:new Float32Array(28),
 analyser:null,fftData:null,duckGain:null,subCurve:null,
 camZoom:0,camZoomV:0,
 shakeX:0,shakeY:0,shakeVX:0,shakeVY:0,
 tilt:0,tiltV:0,
 chroma:0,strobe:0,missFlash:0,fever:0,
 squash:0,squashV:0,hop:0,
 headBob:0,headBobV:0,
 wooferL:0,wooferR:0,
 lineBowL:0,lineBowR:0,lineBowT:0,
 lastHoldPulse:-1,
 entryStart:-10,entryBeatsTriggered:0,
 hitLight:null,hitLightPower:0,hitLightColor:0xe3ff4f,
 waves:[],sparks:[],slashes:[],
 prevCenter:1
}

function makeSubCurve(){
 if(juice.subCurve)return juice.subCurve
 const n=512,curve=new Float32Array(n)
 for(let i=0;i<n;i++){
  const x=i*2/n-1
  curve[i]=Math.tanh(x*2.35)/Math.tanh(2.35)
 }
 return juice.subCurve=curve
}

function juiceAttachAudio(ctx,musicBus){
 juiceDetachAudio()
 if(!ctx||!musicBus)return
 try{
  const duck=ctx.createGain()
  duck.gain.value=1
  const analyser=ctx.createAnalyser()
  analyser.fftSize=128
  analyser.smoothingTimeConstant=.72
  musicBus.connect(duck)
  duck.connect(analyser)
  analyser.connect(ctx.destination)
  juice.duckGain=duck
  juice.analyser=analyser
  juice.fftData=new Uint8Array(analyser.frequencyBinCount)
 }catch{
  try{musicBus.connect(ctx.destination)}catch{}
 }
}

function juiceDetachAudio(){
 if(juice.duckGain){const d=juice.duckGain;juice.duckGain=null;setTimeout(()=>{try{d.disconnect()}catch{}},200)}
 if(juice.analyser){const a=juice.analyser;juice.analyser=null;setTimeout(()=>{try{a.disconnect()}catch{}},200)}
 juice.fftData=null
}

// Psychoacoustic subwoofer punch: harmonic saturation ensures laptops & phones feel deep bass thump.
function juiceSubThump(now,power,kind,isBoth,isMilestone,dest){
 if(!ac||!dest||mute)return
 try{
  const sat=ac.createWaveShaper()
  sat.curve=makeSubCurve()
  sat.oversample='none'
  const out=ac.createGain()
  out.gain.value=1
  sat.connect(out).connect(dest)

  // Primary sub-bass thump (145Hz -> 44Hz)
  const osc=ac.createOscillator(),g=ac.createGain()
  osc.type='triangle'
  const startHz=isBoth?152:kind==='up'?170:136
  const endHz=isBoth?38:44
  const dur=isBoth?.22:isMilestone?.24:.15
  osc.frequency.setValueAtTime(startHz,now)
  osc.frequency.exponentialRampToValueAtTime(endHz,now+dur*.58)
  g.gain.setValueAtTime(.0001,now)
  g.gain.exponentialRampToValueAtTime(Math.min(.62,.36*power),now+.004)
  g.gain.exponentialRampToValueAtTime(.0001,now+dur)
  osc.connect(g).connect(sat)
  osc.start(now);osc.stop(now+dur+.01)

  // Crisp speaker-cone transient snap (220Hz -> 78Hz sine)
  const snap=ac.createOscillator(),sg=ac.createGain()
  snap.type='sine'
  snap.frequency.setValueAtTime(260,now)
  snap.frequency.exponentialRampToValueAtTime(72,now+.042)
  sg.gain.setValueAtTime(.0001,now)
  sg.gain.exponentialRampToValueAtTime(Math.min(.42,.24*power),now+.002)
  sg.gain.exponentialRampToValueAtTime(.0001,now+.055)
  snap.connect(sg).connect(dest)
  snap.start(now);snap.stop(now+.06)

  // Heavy double-beat / milestone sub-drop resonance
  if(isBoth||isMilestone){
   const sub=ac.createOscillator(),bg=ac.createGain()
   sub.type='sine'
   sub.frequency.setValueAtTime(98,now)
   sub.frequency.exponentialRampToValueAtTime(34,now+.26)
   bg.gain.setValueAtTime(.0001,now)
   bg.gain.exponentialRampToValueAtTime(.46,now+.006)
   bg.gain.exponentialRampToValueAtTime(.0001,now+.29)
   sub.connect(bg).connect(sat)
   sub.start(now);sub.stop(now+.30)
  }

  // Sidechain ducking: briefly dip BGM so the hit bass punches straight through like a club PA.
  if(juice.duckGain){
   const d=juice.duckGain.gain
   const floor=isBoth||isMilestone?.66:power>=1?.77:.86
   const rec=isBoth?.145:.11
   d.cancelScheduledValues(now)
   d.setValueAtTime(Math.max(.5,d.value),now)
   d.linearRampToValueAtTime(floor,now+.008)
   d.exponentialRampToValueAtTime(1,now+rec)
  }
 }catch{}
}

function juiceMissAudio(now){
 if(!ac||mute)return
 try{
  if(juice.duckGain){
   const d=juice.duckGain.gain
   d.cancelScheduledValues(now)
   d.setValueAtTime(Math.max(.4,d.value),now)
   d.linearRampToValueAtTime(.58,now+.012)
   d.exponentialRampToValueAtTime(1,now+.13)
  }
 }catch{}
}

function juiceEntryAudio(){
 if(!ac||!sfxBus||mute)return
 try{
  const now=ac.currentTime
  // Deep stage speaker power-on thump
  const osc=ac.createOscillator(),g=ac.createGain()
  osc.type='triangle'
  osc.frequency.setValueAtTime(118,now)
  osc.frequency.exponentialRampToValueAtTime(40,now+.26)
  g.gain.setValueAtTime(.0001,now)
  g.gain.exponentialRampToValueAtTime(.34,now+.012)
  g.gain.exponentialRampToValueAtTime(.0001,now+.28)
  osc.connect(g).connect(sfxBus)
  osc.start(now);osc.stop(now+.29)
  air(now,480,3400,.24,.15,sfxBus)
 }catch{}
}

function ensureBeatLight(){
 if(juice.hitLight||typeof scene==='undefined')return
 juice.hitLight=new T.PointLight(0xe3ff4f,0,14,1.4)
 juice.hitLight.position.set(0,.45,2.6)
 scene.add(juice.hitLight)
}

function juiceReset(){
 juice.camZoom=juice.camZoomV=0
 juice.shakeX=juice.shakeY=juice.shakeVX=juice.shakeVY=0
 juice.tilt=juice.tiltV=0
 juice.chroma=juice.strobe=juice.missFlash=0
 juice.squash=juice.squashV=juice.hop=0
 juice.headBob=juice.headBobV=0
 juice.wooferL=juice.wooferR=0
 juice.lineBowL=juice.lineBowR=juice.lineBowT=0
 juice.lastHoldPulse=-1
 juice.entryStart=-10;juice.entryBeatsTriggered=0
 juice.hitLightPower=0
 juice.waves.length=0;juice.sparks.length=0;juice.slashes.length=0
 juice.prevCenter=1
 if(juice.hitLight)juice.hitLight.intensity=0
 clearStageTransform()
 for(const t of troupe){
  if(t.mesh?.material?.emissive){t.mesh.material.emissive.setHex(0x000000);t.mesh.material.emissiveIntensity=0}
 }
 $('stageIntro')?.classList.remove('show','drop')
 $('app')?.classList.remove('fever1','fever2','fever3','chroma-hit')
}

function clearStageTransform(){
 for(const id of ['set','fx','rail']){
  const el=$(id);if(el)el.style.transform=''
 }
 const pl=$('platter');if(pl)pl.style.transform=''
 const ct=$('count');if(ct)ct.style.transform=''
 if(typeof camera!=='undefined'){
  if(camera.zoom!==1){camera.zoom=1;camera.updateProjectionMatrix()}
  camera.position.set(0,0,10);camera.rotation.z=0
 }
}

function juiceOnStart(autoplay){
 juiceReset()
 ensureBeatLight()
 juice.entryStart=0
 juice.entryBeatsTriggered=0
 // Dramatic hero zoom-in settle on stage entry
 if(!isQuiet()){
  juice.camZoom=.135;juice.camZoomV=-.22
  juice.strobe=.65
  juice.wooferL=juice.wooferR=.95
  juice.squash=.55
  juice.hitLightColor=0xe3ff4f;juice.hitLightPower=2.4
  spawnWave(W*.5,ground,W*.12,W*.68,'#e3ff4f',.46,3.5,true)
  const intro=$('stageIntro')
  if(intro){
   const sub=$('introSub'),big=$('introBig')
   if(big)big.textContent=autoplay?'DEMO LIVE':'STAGE LIVE'
   if(sub)sub.textContent=tracks[song].name+' · 跟随重低音踩点'
   intro.classList.remove('show','drop');void intro.offsetWidth;intro.classList.add('show')
  }
 }
 if(!autoplay)juiceEntryAudio()
}

function spawnWave(x,y,r0,r1,color,dur=.34,width=3.2,flat=false){
 if(juice.waves.length>18)juice.waves.shift()
 juice.waves.push({x,y,r0,r1,color,dur,t:0,width,flat})
}

function spawnSparks(x,y,color,count,speedMul=1,dirX=0,dirY=0){
 for(let n=0;n<count;n++){
  if(juice.sparks.length>90)juice.sparks.shift()
  const a=Math.random()*PI*2
  const spd=(120+Math.random()*280)*speedMul
  juice.sparks.push({
   x,y,
   vx:cos(a)*spd+dirX*220,
   vy:sin(a)*spd+dirY*220-35,
   size:3+Math.random()*5.5,
   color:n%4===0?'#ffffff':color,
   life:0,dur:.24+Math.random()*.22,
   rot:Math.random()*PI,vrot:(Math.random()-.5)*14
  })
 }
}

function spawnSlashes(kind,color){
 const dir={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[kind]
 if(!dir)return
 for(let n=0;n<7;n++){
  if(juice.slashes.length>24)juice.slashes.shift()
  juice.slashes.push({
   x:W*(.15+Math.random()*.70),
   y:H*(.22+Math.random()*.48),
   dx:dir[0],dy:dir[1],
   len:70+Math.random()*115,
   color:n%3===0?'#ffffff':color,
   life:0,dur:.20+Math.random()*.12
  })
 }
}

function juiceOnHoldStart(i){
 if(isQuiet())return
 const side=sides[i]||LEFT
 const {y,left,right}=trackGeometry()
 const hx=side===LEFT?left:side===RIGHT?right:W*.5
 juice.camZoomV+=.38
 juice.shakeY+=4
 if(side&LEFT){juice.wooferL=max(juice.wooferL,.85);juice.lineBowL=1}
 if(side&RIGHT){juice.wooferR=max(juice.wooferR,.85);juice.lineBowR=1}
 juice.lineBowT=0
 juice.squash=.45;juice.headBobV+=5.5
 juice.hitLightColor=0xffd276;juice.hitLightPower=2.0
 spawnWave(hx,y,24,135,'#ffd276',.32,3.2,false)
 spawnSparks(hx,y,'#ffd276',12,.85)
 juice.lastHoldPulse=0
 if(sfxBus&&ac)juiceSubThump(ac.currentTime,.85,'hold',false,false,sfxBus)
}

function juiceOnHit(type,i,cause,broken,recovered,spotX){
 const kind=noteTypes[i]||'tap',side=sides[i]||LEFT
 const isBoth=side===BOTH
 const isSwipe=kind==='up'||kind==='down'||kind==='left'||kind==='right'
 const isHoldEnd=kind==='hold'&&type!=='miss'
 const milestone=type==='perfect'&&combo>=5&&combo%5===0
 const feverTier=combo>=20?3:combo>=10?2:combo>=5?1:0
 app.classList.toggle('fever1',feverTier>=1)
 app.classList.toggle('fever2',feverTier>=2)
 app.classList.toggle('fever3',feverTier>=3)

 if(type==='miss'){
  if(!demo)juiceMissAudio(ac?ac.currentTime:0)
  if(isQuiet())return
  juice.missFlash=1
  juice.shakeVX+=(Math.random()<.5?-1:1)*380
  juice.tiltV+=(Math.random()<.5?-1:1)*18
  juice.squash=-.35
  juice.headBobV-=8
  juice.hitLightColor=0xff3b4d;juice.hitLightPower=1.6
  return
 }

 const perfect=type==='perfect'
 const power=isBoth||isHoldEnd||milestone?1.35:perfect?1.0:.55
 if(!demo&&sfxBus&&ac){
  juiceSubThump(ac.currentTime,power,kind,isBoth,milestone||recovered,sfxBus)
 }
 // Upgraded tactile haptic patterns for Android
 if(!demo){
  if(milestone||recovered)vibrate([16,16,26,16,32])
  else if(isBoth)vibrate([22,18,28])
  else if(isHoldEnd)vibrate([14,16,24])
  else if(isSwipe)vibrate([10,14,18])
  else if(perfect)vibrate(14)
  else vibrate(6)
 }

 if(isQuiet())return

 const {y,r,left,right}=trackGeometry()
 const dir=side===LEFT?-1:side===RIGHT?1:0
 const col=isHoldEnd?'#ffd276':isSwipe?'#80eaff':isBoth||milestone?'#ffffff':'#e3ff4f'
 const hexCol=isHoldEnd?0xffd276:isSwipe?0x80eaff:milestone?0x70ffea:0xe3ff4f

 // 1. Camera zoom-punch + directional shake + tilt
 const zBoost=(isBoth?.072:milestone?.065:isHoldEnd?.062:isSwipe?.052:perfect?.042:.020)
 juice.camZoom=min(.11,juice.camZoom+zBoost)
 juice.camZoomV+=zBoost*7.5
 if(isSwipe){
  const dx=kind==='left'?-1:kind==='right'?1:0
  const dy=kind==='up'?-1:kind==='down'?1:0
  juice.shakeVX+=dx*340;juice.shakeVY+=dy*340
  juice.tiltV+=dx*26
  spawnSlashes(kind,'#80eaff')
 }else{
  juice.shakeVX+=dir*(perfect?185:90)
  juice.shakeVY+=(isBoth?340:perfect?210:95)
  juice.tiltV+=dir*(perfect?19:9)
 }

 // 2. Subwoofer cone slam & elastic strike line bow
 if(side&LEFT){juice.wooferL=min(1.25,juice.wooferL+(perfect?1.0:.55));juice.lineBowL=perfect?1.0:.55}
 if(side&RIGHT){juice.wooferR=min(1.25,juice.wooferR+(perfect?1.0:.55));juice.lineBowR=perfect?1.0:.55}
 juice.lineBowT=0

 // 3. Chroma split & strobe flash on heavy beats / milestones
 if(isBoth||milestone||isHoldEnd||recovered){
  juice.chroma=1
  juice.strobe=max(juice.strobe,isBoth?.72:.55)
  app.classList.remove('chroma-hit');void app.offsetWidth;app.classList.add('chroma-hit')
 }else if(perfect){
  juice.strobe=max(juice.strobe,.24)
 }

 // 4. 3D dancer squash-stretch + micro-hop + headgear spring kick + rim light
 juice.squash=min(1.3,juice.squash+(isBoth?1.15:perfect?.82:.4))
 juice.squashV+=isBoth?5.5:perfect?3.6:1.6
 if(isBoth||kind==='up'||milestone)juice.hop=max(juice.hop,isBoth?.052:.036)
 juice.headBobV+=(dir||((i%2)?1:-1))*(isBoth?16:perfect?11:5.5)
 juice.hitLightColor=hexCol
 juice.hitLightPower=max(juice.hitLightPower,isBoth?3.4:milestone?3.2:perfect?2.35:1.15)
 ensureBeatLight()
 if(juice.hitLight){
  juice.hitLight.position.set(dir*.95,.35,2.6)
 }

 // 5. Acoustic shockwaves & hit sparks at exact hit ring(s) + dancer feet
 const targetsX=isBoth?[left,right]:[side===LEFT?left:right]
 for(const hx of targetsX){
  spawnWave(hx,y,r*.7,r*(isBoth?3.8:perfect?3.0:2.1),col,isBoth?.38:.28,isBoth?4.2:3.0,false)
  if(perfect)spawnWave(hx,y,r*.55,r*2.1,'#ffffff',.19,2.2,false)
  const dx=kind==='left'?-1:kind==='right'?1:0
  const dy=kind==='up'?-1:kind==='down'?1:0
  spawnSparks(hx,y,col,isBoth?20:perfect?14:6,isBoth?1.25:1,dx,dy)
 }
 const fxX=(spotX??.5)*W
 spawnWave(fxX,ground,W*.09,W*(isBoth?.54:perfect?.38:.24),col,isBoth?.42:.30,isBoth?4:2.6,true)
 if(milestone){
  spawnWave(fxX,ground,W*.06,W*.65,'#80eaff',.48,3.2,true)
  spawnSparks(W*.08,ground-H*.165,'#e3ff4f',12,1.25,1,-.4)
  spawnSparks(W*.92,ground-H*.165,'#80eaff',12,1.25,-1,-.4)
 }

 // 6. HUD combo pop & turntable platter bass thump
 const ct=$('count')
 if(ct){ct.style.transform='scale('+(isBoth||milestone?1.28:1.16)+')'}
 const pl=$('platter')
 if(pl){pl.style.transform='scale('+(isBoth?1.09:1.05)+')'}
}

function juiceOnCrownSwap(newCenter,spotX){
 if(isQuiet())return
 if(newCenter===0){
  juice.camZoom=min(.11,juice.camZoom+.055)
  juice.strobe=max(juice.strobe,.62)
  juice.chroma=1
  juice.hitLightColor=0xffe45e;juice.hitLightPower=3.5
  spawnWave((spotX??.5)*W,ground,W*.08,W*.68,'#ffd276',.48,4.2,true)
  spawnSparks((spotX??.5)*W,ground-H*.18,'#ffd276',26,1.4)
  if(!demo)vibrate([18,16,30,16,36])
 }
}

function juiceUpdate(dt,t,isPlay){
 if(!isPlay||playState==='done'){
  clearStageTransform()
  if(juice.hitLight)juice.hitLight.intensity=0
  return
 }

 // 1. Sample live FFT bass & spectrum
 let rawBass=0
 if(juice.analyser&&juice.fftData&&playState==='play'){
  juice.analyser.getByteFrequencyData(juice.fftData)
  const d=juice.fftData
  // Bins 0..5 correspond to ~0..180Hz sub/kick bass
  let sum=0
  for(let k=0;k<6;k++)sum+=d[k]
  rawBass=sum/(6*255)
  const bins=juice.spectrum.length
  for(let k=0;k<bins;k++){
   const idx=Math.min(d.length-1,Math.floor(k*d.length*.72/bins))
   const val=d[idx]/255
   juice.spectrum[k]=max(val,juice.spectrum[k]*Math.exp(-dt*11))
  }
 }else if(playState==='play'){
  const phase=(t%beat)/beat
  rawBass=Math.pow(Math.max(0,1-phase*2.4),2)*.75
  for(let k=0;k<juice.spectrum.length;k++){
   const w=Math.abs(sin(t*7+k*.55))*.45+rawBass*.55
   juice.spectrum[k]=w*(1-Math.abs(k-13.5)/18)
  }
 }else{
  rawBass=.15+.08*sin(t*3)
  for(let k=0;k<juice.spectrum.length;k++)juice.spectrum[k]*=Math.exp(-dt*8)
 }
 juice.bass=mix(juice.bass,rawBass,1-Math.exp(-dt*22))
 juice.bassAvg=mix(juice.bassAvg,rawBass,1-Math.exp(-dt*3.5))
 const kickSpike=max(0,rawBass-juice.bassAvg*1.16)
 juice.bassKick=max(kickSpike*2.4,juice.bassKick*Math.exp(-dt*14))

 // 2. Entry countdown cue during song intro (unobstructed, clears before targets[0] lands)
 const firstT=targets[0]||.95
 const dropAt=min(.30,firstT*.42)
 const hideAt=min(.62,max(.42,firstT-.10))
 if(playState==='play'&&t<hideAt){
  const intro=$('stageIntro')
  if(intro){
   if(t>=dropAt&&!intro.classList.contains('drop')){
    intro.classList.add('drop')
    const big=$('introBig'),sub=$('introSub')
    if(big)big.textContent='DROP!'
    if(sub)sub.textContent='踩准第一拍！'
    if(!isQuiet()){
     juice.camZoom=max(juice.camZoom,.052);juice.strobe=max(juice.strobe,.48)
     juice.wooferL=max(juice.wooferL,.95);juice.wooferR=max(juice.wooferR,.95)
    }
   }
  }
 }else{
  $('stageIntro')?.classList.remove('show','drop')
 }

 // 3. Hold tension pulse
 if(holding&&playState==='play'&&!isQuiet()){
  const ht=t-holding.start
  const pulseIdx=Math.floor(ht/(beat*.5))
  if(pulseIdx>juice.lastHoldPulse){
   juice.lastHoldPulse=pulseIdx
   juice.camZoom=max(juice.camZoom,.042)
   juice.shakeVY+=95
   juice.wooferL=max(juice.wooferL,.6);juice.wooferR=max(juice.wooferR,.6)
   if(!demo)vibrate(6)
  }
 }

 // 4. Spring-damped camera & character physics
 const step=min(dt,.033)
 const springStep=(val,vel,target,k,damp)=>{
  const acc=(target-val)*k-vel*damp
  vel+=acc*step;val+=vel*step
  return [val,vel]
 }
 const holdTargetZoom=holding&&!isQuiet()?.032:0
 const bassZoom=!isQuiet()&&playState==='play'?juice.bassKick*.014:0
 ;[juice.camZoom,juice.camZoomV]=springStep(juice.camZoom,juice.camZoomV,holdTargetZoom+bassZoom,310,20)
 ;[juice.shakeX,juice.shakeVX]=springStep(juice.shakeX,juice.shakeVX,0,460,24)
 ;[juice.shakeY,juice.shakeVY]=springStep(juice.shakeY,juice.shakeVY,0,460,24)
 ;[juice.tilt,juice.tiltV]=springStep(juice.tilt,juice.tiltV,0,340,20)
 ;[juice.squash,juice.squashV]=springStep(juice.squash,juice.squashV,0,340,18)
 ;[juice.headBob,juice.headBobV]=springStep(juice.headBob,juice.headBobV,0,210,11)

 juice.hop*=Math.exp(-dt*16)
 juice.chroma*=Math.exp(-dt*18)
 if(juice.chroma<.08&&app.classList.contains('chroma-hit'))app.classList.remove('chroma-hit')
 juice.strobe*=Math.exp(-dt*13)
 juice.missFlash*=Math.exp(-dt*10)
 juice.wooferL*=Math.exp(-dt*11)
 juice.wooferR*=Math.exp(-dt*11)
 juice.lineBowL*=Math.exp(-dt*12)
 juice.lineBowR*=Math.exp(-dt*12)
 juice.lineBowT+=dt
 juice.hitLightPower*=Math.exp(-dt*12)
 const targetFever=combo>=20?1:combo>=10?.68:combo>=5?.36:0
 juice.fever=mix(juice.fever,targetFever,1-Math.exp(-dt*5))

 // Update pooled waves, sparks, slashes
 for(let i=juice.waves.length-1;i>=0;i--){
  const w=juice.waves[i];w.t+=dt;if(w.t>=w.dur)juice.waves.splice(i,1)
 }
 for(let i=juice.sparks.length-1;i>=0;i--){
  const s=juice.sparks[i];s.life+=dt
  if(s.life>=s.dur){juice.sparks.splice(i,1);continue}
  s.x+=s.vx*dt;s.y+=s.vy*dt
  s.vx*=Math.exp(-dt*5.5);s.vy=s.vy*Math.exp(-dt*4.5)+420*dt
  s.rot+=s.vrot*dt
 }
 for(let i=juice.slashes.length-1;i>=0;i--){
  const s=juice.slashes[i];s.life+=dt;if(s.life>=s.dur)juice.slashes.splice(i,1)
 }

 // 5. Apply synced transforms to Three.js camera & stage canvases
 if(!isQuiet()&&playState==='play'){
  const z=1+clamp(juice.camZoom,-.04,.16)
  const sx=clamp(juice.shakeX,-16,16)
  const sy=clamp(juice.shakeY,-16,16)
  const rot=clamp(juice.tilt,-2.6,2.6)
  // Three.js orthographic camera sync
  camera.zoom=z
  camera.position.set(-sx/max(1,H)*2,sy/max(1,H)*2,10)
  camera.rotation.z=-rot*PI/180
  camera.updateProjectionMatrix()
  // Backdrop & FX canvas sync (slightly deeper scale on backdrop to avoid edge gaps)
  const setEl=$('set'),fxEl=$('fx'),railEl=$('rail')
  const bgScale=max(1.03,z+0.025)
  if(setEl)setEl.style.transform=`translate3d(${(sx*.55).toFixed(1)}px,${(sy*.55).toFixed(1)}px,0) scale(${bgScale.toFixed(4)}) rotate(${(rot*.45).toFixed(2)}deg)`
  if(fxEl)fxEl.style.transform=`translate3d(${(sx*.8).toFixed(1)}px,${(sy*.8).toFixed(1)}px,0) scale(${z.toFixed(4)}) rotate(${(rot*.7).toFixed(2)}deg)`
  if(railEl)railEl.style.transform=`translate3d(${(sx*.35).toFixed(1)}px,${(sy*.35).toFixed(1)}px,0) scale(${(1+(z-1)*.45).toFixed(4)})`
  // Smoothly recover HUD combo & vinyl platter bounce
  const ct=$('count')
  if(ct&&ct.style.transform){
   const cur=parseFloat(ct.style.transform.slice(6))||1
   const next=1+(cur-1)*Math.exp(-dt*16)
   ct.style.transform=next>1.005?`scale(${next.toFixed(3)})`:''
  }
  const pl=$('platter')
  if(pl){
   const bassS=1+juice.bassKick*.045
   pl.style.transform=`scale(${bassS.toFixed(3)})`
  }
 }else{
  clearStageTransform()
 }

 // 6. Update 3D scene point light & emissive beat flash
 ensureBeatLight()
 if(juice.hitLight){
  const bassGlow=playState==='play'&&!isQuiet()?(juice.bass*.65+juice.fever*.45):0
  juice.hitLight.color.setHex(juice.hitLightPower>.25?juice.hitLightColor:(juice.fever>.6?0x66f2ff:0xe3ff4f))
  juice.hitLight.intensity=juice.hitLightPower+bassGlow
 }
}

function juiceApplyDancer(root,mesh,headObj,j,mine,size,t){
 if(playState!=='play'||isQuiet())return
 const bBounce=juice.bassKick*(mine?.032:.022)
 const sq=mine?clamp(juice.squash,-.45,1.25):bBounce*4.5
 const sx=size*(1+sq*.095+bBounce)
 const sy=size*(1-sq*.082-bBounce*.7)
 const sz=size*(1+sq*.095+bBounce)
 root.scale.set(sx,sy,sz)
 if(mine&&juice.hop>.001)root.position.y+=juice.hop
 // Subtle rim/emissive pop on the player dancer
 if(mesh?.material?.emissive){
  if(mine&&juice.missFlash>.08){
   mesh.material.emissive.setHex(0x881122)
   mesh.material.emissiveIntensity=juice.missFlash*.38
  }else if(mine&&juice.hitLightPower>.2){
   mesh.material.emissive.setHex(juice.hitLightColor)
   mesh.material.emissiveIntensity=min(.36,juice.hitLightPower*.11)
  }else{
   mesh.material.emissive.setHex(0x1a2208)
   mesh.material.emissiveIntensity=juice.bass*.08
  }
 }
 // Extra spring wobble & squash on meme headgear (iced coffee, cardboard box, potato, etc.)
 if(headObj&&mine&&abs(juice.headBob)>.004){
  const hb=clamp(juice.headBob,-.28,.28)
  headObj.rotation.z+=hb*.55
  headObj.scale.multiplyScalar(1+abs(hb)*.18)
 }
}

// Stage background FX rendered behind 3D dancers on #fx canvas:
// volumetric Fever spotlights, twin subwoofer cones, real-time floor EQ, ground shockwaves, entry flash.
function juiceDrawBackdropFx(c,spotX,t){
 if(playState==='done')return
 const quietMode=isQuiet()
 const bass=juice.bass,kick=juice.bassKick,fever=juice.fever

 // 1. Subwoofer atmospheric bass pulse & strobe wash
 if(!quietMode&&(bass>.05||juice.strobe>.01||fever>.05)){
  const pulseA=min(.42,bass*.16+kick*.22+juice.strobe*.26)
  const glowCol=juice.missFlash>.2?'255,45,65':fever>.65?'92,240,255':fever>.3?'227,255,79':'227,255,79'
  const g=c.createRadialGradient(spotX*W,ground*.86,W*.05,W*.5,H*.5,H*.68)
  g.addColorStop(0,`rgba(${glowCol},${(pulseA*.55).toFixed(3)})`)
  g.addColorStop(.6,`rgba(${glowCol},${(pulseA*.14).toFixed(3)})`)
  g.addColorStop(1,'rgba(0,0,0,0)')
  c.save();c.fillStyle=g;c.fillRect(0,0,W,H);c.restore()
 }

 // 2. Volumetric sweeping stage spotlights (scale up with Fever combo)
 if(!quietMode&&playState==='play'){
  const beams=fever>=.65?4:fever>=.3?3:2
  c.save()
  c.globalCompositeOperation='screen'
  for(let b=0;b<beams;b++){
   const anchorX=W*((b+.5)/beams)
   const sweep=sin(t*(1.4+fever*2.2)+b*1.85)*W*(.22+fever*.12)
   const targetX=b===0&&center===0?spotX*W:anchorX+sweep
   const beamW=W*(.12+.06*bass+.05*juice.strobe)
   const alpha=.065+bass*.09+fever*.09+juice.strobe*.11
   const grad=c.createLinearGradient(anchorX,0,targetX,ground*1.12)
   const beamRgb=b%2===0?(fever>.65?'227,255,79':'255,250,210'):(fever>.65?'96,238,255':'255,170,115')
   grad.addColorStop(0,`rgba(${beamRgb},${min(.38,alpha*1.6).toFixed(3)})`)
   grad.addColorStop(.75,`rgba(${beamRgb},${min(.18,alpha*.65).toFixed(3)})`)
   grad.addColorStop(1,'rgba(0,0,0,0)')
   c.fillStyle=grad
   c.beginPath()
   c.moveTo(anchorX-beamW*.16,0)
   c.lineTo(anchorX+beamW*.16,0)
   c.lineTo(targetX+beamW,ground*1.12)
   c.lineTo(targetX-beamW,ground*1.12)
   c.closePath()
   c.fill()
  }
  c.restore()
 }

 // 3. Twin stylized stage subwoofer cones (left & right flanks) that physically thump on bass & beat hits
 if(!quietMode){
  const spkY=ground-H*.165
  const baseR=min(W*.135,54)
  for(const side of [LEFT,RIGHT]){
   const sx=side===LEFT?W*.065:W*.935
   const kickAmp=side===LEFT?juice.wooferL:juice.wooferR
   const thump=clamp(bass*.55+kick*.5+kickAmp*.85,0,1.45)
   const rOuter=baseR*(1+thump*.14)
   const rCone=baseR*.68*(1+thump*.22)
   const rCap=baseR*.27*(1+thump*.30)
   const neon=kickAmp>.25?'#e3ff4f':fever>.65?'#80eaff':'#e3ff4f'

   c.save()
   // Outer acoustic air pressure ring when hit
   if(kickAmp>.05){
    const airR=baseR*(1.15+(1-min(1,kickAmp))*1.45)
    c.strokeStyle=neon
    c.globalAlpha=min(.72,kickAmp*.68)
    c.lineWidth=max(1.5,3.5*kickAmp)
    c.beginPath();c.arc(sx,spkY,airR,0,PI*2);c.stroke()
   }
   // Speaker cabinet ring
   c.globalAlpha=.34+thump*.32
   c.fillStyle='#0d0e14'
   c.beginPath();c.arc(sx,spkY,rOuter,0,PI*2);c.fill()
   c.strokeStyle=neon
   c.lineWidth=max(1.4,2.2+thump*2.2)
   c.beginPath();c.arc(sx,spkY,rOuter,0,PI*2);c.stroke()
   // Woofer diaphragm
   c.globalAlpha=.24+thump*.38
   c.strokeStyle='#ffffff'
   c.lineWidth=1.4
   c.beginPath();c.arc(sx,spkY,rCone,0,PI*2);c.stroke()
   // Center dust cap glow
   const capG=c.createRadialGradient(sx,spkY,1,sx,spkY,rCap*1.6)
   capG.addColorStop(0,neon)
   capG.addColorStop(1,'rgba(227,255,79,0)')
   c.fillStyle=capG
   c.globalAlpha=.35+thump*.5
   c.beginPath();c.arc(sx,spkY,rCap*1.5,0,PI*2);c.fill()
   c.restore()
  }
 }

 // 4. Real-time stage floor EQ spectrum bars along the floor seam
 if(!quietMode&&playState==='play'){
  const bars=juice.spectrum.length
  const totalW=W*.86,startX=(W-totalW)/2,stepX=totalW/bars,barW=max(2,stepX*.58)
  const maxH=H*(.055+fever*.03)
  c.save()
  for(let k=0;k<bars;k++){
   const v=juice.spectrum[k]
   if(v<.03)continue
   const bh=max(2,v*maxH*(1+juice.strobe*.45))
   const bx=startX+k*stepX
   c.globalAlpha=.22+v*.46
   c.fillStyle=k%3===0&&fever>.5?'#80eaff':(v>.72?'#ffffff':'#e3ff4f')
   c.fillRect(bx,ground-bh,barW,bh)
   // Floor mirror reflection
   c.globalAlpha=.09+v*.18
   c.fillRect(bx,ground+2,barW,bh*.45)
  }
  c.restore()
 }

 // 5. Ground elliptical shockwaves
 for(const w of juice.waves){
  if(!w.flat)continue
  const p=clamp(w.t/w.dur),ease=1-(1-p)*(1-p)
  const rx=mix(w.r0,w.r1,ease)
  c.save()
  c.globalAlpha=(1-p)*.88
  c.strokeStyle=w.color
  c.lineWidth=max(1.2,w.width*(1-p*.65))
  c.beginPath();c.ellipse(w.x,w.y,rx,rx*.18,0,0,PI*2);c.stroke()
  c.restore()
 }

 // 6. C-spot player spotlight halo on ground
 if(!quietMode&&playState==='play'&&center===0){
  const haloR=W*(.18+bass*.04)
  c.save()
  const hg=c.createRadialGradient(spotX*W,ground,2,spotX*W,ground,haloR)
  hg.addColorStop(0,'rgba(227,255,79,.36)')
  hg.addColorStop(1,'rgba(227,255,79,0)')
  c.fillStyle=hg
  c.beginPath();c.ellipse(spotX*W,ground,haloR,haloR*.24,0,0,PI*2);c.fill()
  c.restore()
 }

 // 7. Swipe speed lines
 for(const s of juice.slashes){
  const p=clamp(s.life/s.dur)
  const travel=p*s.len*1.3
  const x1=s.x+s.dx*travel,y1=s.y+s.dy*travel
  const x2=x1-s.dx*s.len*(1-p*.5),y2=y1-s.dy*s.len*(1-p*.5)
  c.save()
  c.globalAlpha=(1-p)*.85
  c.strokeStyle=s.color;c.lineWidth=max(1.5,4*(1-p));c.lineCap='round'
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()
  c.restore()
 }
}

// Draw elastic vibrating strike line on #fx canvas
function juiceDrawStrikeLine(c,y,r,left,right,active,lit,impact){
 const thickness=max(1.7,r*.082),dash=active&&lit===BOTH?impact:0
 const acid='#e3ff4f'
 const vib=sin(juice.lineBowT*58)
 const bowL=isQuiet()?0:juice.lineBowL*r*.46*vib
 const bowR=isQuiet()?0:juice.lineBowR*r*.46*vib
 const bowC=(bowL+bowR)*.35

 const strokeWave=(col,lw,alpha=1)=>{
  c.save();c.globalAlpha=alpha;c.strokeStyle=col;c.lineWidth=lw;c.lineCap='round'
  c.beginPath()
  c.moveTo(0,y)
  c.quadraticCurveTo(left,y+bowL,R*.5,y+bowC)
  c.quadraticCurveTo(right,y+bowR,R,y)
  c.stroke();c.restore()
 }
 strokeWave('#090b118a',thickness+4,1)
 strokeWave(dash?'#fff':acid,thickness+dash*3.5+juice.bassKick*1.8,1)
 if((dash||juice.bassKick>.25)&&!isQuiet()){
  const glowA=max(dash*.42,juice.bassKick*.28)
  strokeWave(acid,r*(.32+dash*.35),glowA)
 }
}

// Foreground hit shockwaves & geometric sparks rendered on #notes canvas
function juiceDrawNoteFx(c){
 if(isQuiet()||playState==='done')return
 for(const w of juice.waves){
  if(w.flat)continue
  const p=clamp(w.t/w.dur),ease=1-(1-p)*(1-p)
  const rad=mix(w.r0,w.r1,ease)
  c.save()
  c.globalAlpha=(1-p)*.92
  c.strokeStyle=w.color
  c.lineWidth=max(1.2,w.width*(1-p*.6))
  c.beginPath();c.arc(w.x,w.y,rad,0,PI*2);c.stroke()
  c.restore()
 }
 for(const s of juice.sparks){
  const p=clamp(s.life/s.dur),sz=s.size*(1-p*.7)
  c.save()
  c.translate(s.x,s.y);c.rotate(s.rot)
  c.globalAlpha=(1-p)*.95
  c.fillStyle=s.color
  c.beginPath()
  c.moveTo(0,-sz*1.3);c.lineTo(sz*.75,0);c.lineTo(0,sz*1.3);c.lineTo(-sz*.75,0)
  c.closePath();c.fill()
  c.restore()
 }
}
