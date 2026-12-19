const app=$('app'), mod=x=>(x%3+3)%3
// Wardrobe and formation use three dancers. The record wheel has its own cycle.
const wrapSong=x=>(x%tracks.length+tracks.length)%tracks.length
const relativeSong=x=>wrapSong(x+tracks.length/2)-tracks.length/2
const coverImgs={}
for(const [k,src] of Object.entries(covers)){const im=new Image();im.src=src;coverImgs[k]=im}
const albums=tracks.map(({name,cover},i)=>{
 const el=document.createElement('button'),label=document.createElement('b')
 el.className='album'
 label.textContent=name
 el.style.setProperty('--art','url("'+covers[cover]+'")')
 el.style.setProperty('--title-size',Math.min(4.8,23.5/name.length)+'cqw')
 el.appendChild(document.createElement('i'))
 el.appendChild(label)
 el.addEventListener('click',e=>{if(e.detail===0)shift(relativeSong(i-song))})
 $('records').appendChild(el)
 return el
})
let page='home',song=0,skin=0,hard=false,mute=false,quiet=false,phase=0,drag=0,spin=0,last=performance.now(),epoch=0,started=0,playing=false
let ac,source,request=0,cache=new Map(),beat=.46,duration=0,scrollDelta=0
const troupe=[{root:characterRoot,b:bones,mesh:character}]
for(let j=1;j<3;j++){
 const root=new T.Group(),b=model.bones.map(data=>{let o=new T.Bone();o.position.fromArray(data.pos);root.add(o);return o})
 const mesh=new T.SkinnedMesh(geometry,characterMaterial.clone());root.add(mesh);scene.add(root);root.updateMatrixWorld(true);mesh.bind(new T.Skeleton(b));mesh.visible=false;mesh.frustumCulled=false;troupe.push({root,b,mesh})
}
function syncLooks(color,normal,surface){
 for(let t of troupe){
 const m=t.mesh.material
 Object.assign(m,{map:color,normalMap:normal,roughnessMap:surface,metalness:.38})
 m.needsUpdate=true;t.mesh.visible=true
 }
}
// Stage 2D layers (CORTIS backdrop & FX behind dancer, falling notes in front of dancer).
const setCanvas=$('set'),fxCanvas=$('fx'),notesCanvas=$('notes'),bg=setCanvas.getContext('2d'),front=fxCanvas.getContext('2d'),lane=notesCanvas.getContext('2d')
let W=390,H=812,R=390,L=812,ratio=1.5,noteTop=68,strikeY=541,stageBottom=666,ground=525,scale=119
function fitLayer(canvas,w,h,dpr){
 canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr))
 const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0)
}
function paint(){
 const c=bg,iw=backdrop.naturalWidth,ih=backdrop.naturalHeight
 c.fillStyle='#292827';c.fillRect(0,0,W,H)
 if(!iw||!ih)return
 const snap=x=>Math.round(x*ratio)/ratio
 const seam=snap(floorSeam())
 const natural=iw*seam/(ih*.85)
 const span=max(W,min(natural,W*1.075)),centre=min(span,natural*1.10)
 const top=min(.223*H,max(seam*.12,noteTop+27))
 const x=[(W-span)/2,W/2-.438*centre,W/2+.438*centre,(W+span)/2].map(snap)
 const y=[0,top,top+min(.212*span,(seam-top)*.197),seam,H].map(snap)
 const u=[0,iw*.062,iw*.938,iw],v=[0,ih*.105,ih*.273,ih*.85,ih]
 c.save();c.imageSmoothingQuality='high'
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
  c.drawImage(backdrop,u[i],v[j],u[i+1]-u[i],v[j+1]-v[j],x[i],y[j],x[i+1]-x[i],y[j+1]-y[j])
 }
 c.drawImage(backdrop,0,v[3],iw,ih-v[3],x[0],seam,x[3]-x[0],y[4]-seam)
 if('filter' in c){
  c.save();c.filter='blur('+min(2.8,scale*ratio*.0055)+'px)'
  c.drawImage(c.canvas,0,0,W,H);c.restore()
 }
 const reflection=c.createLinearGradient(0,0,W,0)
 reflection.addColorStop(0,'#d63e285e');reflection.addColorStop(.42,'#ca573d27')
 reflection.addColorStop(.56,'#1816193b');reflection.addColorStop(1,'#90caba58')
 c.fillStyle=reflection;c.fillRect(0,seam,W,H-seam)
 const contact=c.createLinearGradient(0,seam,0,seam+.39*scale)
 contact.addColorStop(0,'#140d0f96');contact.addColorStop(.12,'#22171841');contact.addColorStop(1,'#23181700')
 c.fillStyle=contact;c.fillRect(0,seam,W,.39*scale)
 const wash=c.createLinearGradient(0,0,0,H)
 for(const [p,a] of [[0,.60],[.12,.50],[.194,.11],[.32,.075],[.52,.085],[.635,.14],[.68,.30],[.8,.59],[1,.85]]){
  wash.addColorStop(p,'rgba(13,13,18,'+a+')')
 }
 c.fillStyle=wash;c.fillRect(0,0,W,H)
 const edges=c.createLinearGradient(0,0,W,0)
 for(const [p,a] of [[0,.29],[.15,.14],[.35,0],[.65,0],[.85,.14],[1,.29]])edges.addColorStop(p,'rgba(12,16,18,'+a+')')
 c.fillStyle=edges;c.fillRect(0,0,W,H)
 c.restore()
}
backdrop.addEventListener('load',()=>{if(W&&H)paint()})
function resize(){
 let w=app.clientWidth||390,h=app.clientHeight||812
 W=R=w;H=L=h;ratio=min(devicePixelRatio||1,4,1700/max(w,h))
 renderer.setPixelRatio(min(1.65,devicePixelRatio||1));renderer.setSize(w,h,false)
 camera.left=-w/h;camera.right=w/h;camera.top=1;camera.bottom=-1;camera.position.set(0,0,10);camera.updateProjectionMatrix()
 fitLayer(setCanvas,w,h,ratio);fitLayer(fxCanvas,w,h,min(ratio,1.5));fitLayer(notesCanvas,w,h,min(ratio,1.75))
 const hb=$('headbar'),hbH=hb&&hb.offsetHeight?hb.offsetTop+hb.offsetHeight:Math.round(h*.022+34)
 noteTop=hbH+11
 const floorH=max(h*.18,84)
 stageBottom=h-floorH
 strikeY=h*2/3
 ground=strikeY-min(.021*h,16)
 scale=max(.1,min(w/3.26,(ground-(noteTop+36))/3.55))
 $('play').style.setProperty('--info',noteTop+'px')
 paint()
}
new ResizeObserver(resize).observe(app);resize()

// Shared AudioContext & track decoding.
let playBus=null,sfxBus=null,playSource=null,origin=0,latency=0,fallbackStart=0,noiseBuffer=null
function stopPreview(){
 request++
 if(!source)return
 const old=source;source=null
 try{old.stop();old.disconnect();old.g.disconnect()}catch{}
}
function stopStageAudio(){
 juiceDetachAudio()
 if(playSource){const s=playSource;playSource=null;try{s.stop()}catch{}}
 if(playBus){
  const prev=playBus;playBus=null
  try{
   const at=ac.currentTime
   prev.gain.cancelScheduledValues(at);prev.gain.setValueAtTime(prev.gain.value,at);prev.gain.linearRampToValueAtTime(0,at+.015)
   setTimeout(()=>{try{prev.disconnect()}catch{}},150)
  }catch{}
 }
 if(sfxBus){
  const prev=sfxBus;sfxBus=null
  try{setTimeout(()=>{try{prev.disconnect()}catch{}},220)}catch{}
 }
}
function stopSound(){stopPreview();stopStageAudio()}
function ensureAudio(){
 if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'})
 return ac
}
function decodeSong(track){
 if(cache.has(track.id))return cache.get(track.id)
 let decoding
 if(track.audioUrl){
  decoding=fetch(track.audioUrl).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(buf=>ac.decodeAudioData(buf))
 }else{
  const encoded=track.audio??sounds[1]
  const raw=atob(encoded),bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  decoding=ac.decodeAudioData(bytes.buffer)
 }
 // Keep just the current and previous decoded tracks on mobile.
 if(cache.size>=2)cache.delete(cache.keys().next().value)
 cache.set(track.id,decoding)
 return decoding
}
function volume(preview){
 return mute ? 0 : (preview ? .44 : .78)*10**((-13-tracks[song].lufs)/20)
}
async function musicPreview(){
 stopPreview()
 const id=request,track=tracks[song]
 if(mute)return
 try{
  ensureAudio();await ac.resume()
  // Coalesce fast swipes before decoding another full MP3.
  await new Promise(resolve=>setTimeout(resolve,65))
  if(request!==id)return
  const buf=await decodeSong(track)
  if(request!==id)return
  duration=Math.min(track.seconds,buf.duration)
  source=ac.createBufferSource()
  source.buffer=buf;source.loop=true;source.loopEnd=duration
  const gain=ac.createGain();source.g=gain
  source.connect(gain);gain.connect(ac.destination)
  started=ac.currentTime
  gain.gain.setValueAtTime(0,started)
  gain.gain.linearRampToValueAtTime(volume(true),started+.025)
  source.start(started)
 }catch{
  if(id!==request)return
  cache.delete(track.id);stopPreview()
  $('sound').textContent='×'
  $('meta').textContent=track.name+'　轻点唱片重试'
 }
}

// Procedural hit SFX (exact index(7).html drum & air synthesis).
function drum(t,hz,end,length,gain,dest){
 if(!ac||!dest)return
 const o=ac.createOscillator(),a=ac.createGain()
 o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+length*.54)
 a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(gain,t+.003)
 a.gain.exponentialRampToValueAtTime(.0001,t+length)
 o.connect(a).connect(dest);o.start(t);o.stop(t+length+.003)
}
function air(t,hz,end,length,gain,dest){
 if(!ac||!dest)return
 if(!noiseBuffer){
  noiseBuffer=ac.createBuffer(1,Math.ceil(ac.sampleRate*.36),ac.sampleRate)
  const v=noiseBuffer.getChannelData(0)
  let x=981;for(let j=0;j<v.length;j++){x=x*16807%2147483647;v[j]=2*x/2147483647-1}
 }
 const o=ac.createBufferSource(),a=ac.createGain(),f=ac.createBiquadFilter()
 o.buffer=noiseBuffer;f.type='bandpass';f.Q.value=.8
 f.frequency.setValueAtTime(hz,t);f.frequency.exponentialRampToValueAtTime(end,t+length*.8)
 a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(gain,t+(length>.12?.028:.002))
 a.gain.exponentialRampToValueAtTime(.0001,t+length)
 o.connect(f).connect(a).connect(dest);o.start(t);o.stop(t+length+.004)
}

// Dual-track chart definitions: REDRED uses exact index(7).html charts; other 6 tracks use BPM-aligned charts.
const LEFT=1,RIGHT=2,BOTH=3
const gestures={tap:'点拍',hold:'长按',up:'上滑 ↑',down:'下滑 ↓',left:'左滑 ←',right:'右滑 →'}
const genericMoveLabels=['提膝','挥臂','落脚','扬肘','收腿','弹膝','侧摆','回摆','送肩','下沉','压低','回弹','合手','俯身','起身','合掌','侧压','迈步','展肘','点地','勾腿','跳开','甩臂','冲顶']
const genericSectionNames=['起拍热身','摆臂踩点','抬手侧摆','屈膝送肩','合手下压','律动换边','展肘提膝','重拍齐舞','勾腿跳开','高潮冲顶','转身跨步','节奏收尾']
const chartCache=new Map()
function makeLevel(chart,sides){
 const targets=chart.map(q=>q[0]),noteTypes=chart.map(q=>q[1]),holdDurations=chart.map(q=>q[4]||0)
 const specialCount=noteTypes.filter(type=>type!=='tap').length
 return {chart,sides,targets,noteTypes,holdDurations,specialCount}
}
function getSongBundle(track){
 if(chartCache.has(track.id))return chartCache.get(track.id)
 let bundle
 if(track.id==='redred'){
  bundle={
   levels:[
    makeLevel(redredEasyChart,redredEasySides),
    makeLevel(redredScore.map(([at,,...data])=>[at,...data]),redredScore.map(row=>row[1]))
   ],
   cuts:redredCuts,
   names:redredSectionNames,
   isRedred:true
  }
 }else{
  const step=60/track.bpm,limit=track.seconds-.36
  // Stable phase measured across three audio windows. Keep weak or changing beats unshifted.
  let startBeat=track.first+({acai:.066,wings:.047,love:.065,lalaland:.005}[track.id]||0)
  while(startBeat<.92)startBeat+=step
  const easyChart=[],easySides=[],hardChart=[],hardSides=[]
  const beatTimes=[]
  for(let t=startBeat;t<=limit;t+=step)beatTimes.push(Number(t.toFixed(3)))
  for(let k=0;k<beatTimes.length;k++){
   const t=beatTimes[k],mod16=k%16,lbl=genericMoveLabels[k%genericMoveLabels.length],voice=k%2?'kick':'clap'
   const canHold=k+2<beatTimes.length&&beatTimes[k]+step<=limit-.15
   if(mod16===6&&canHold){
    const hd=Number((step*.98).toFixed(3))
    easyChart.push([t,'hold',lbl,voice,hd,[Number((t+hd).toFixed(3))]])
    easySides.push((k%4<2)?LEFT:RIGHT)
    k++
    continue
   }
   let kind='tap',side=(k%2)?RIGHT:LEFT
   if(mod16===3)kind='up'
   else if(mod16===11)kind='down'
   else if(mod16===14)kind='right'
   else if(mod16===7||mod16===15)side=BOTH
   easyChart.push([t,kind,lbl,voice])
   easySides.push(side)
  }
  for(let k=0;k<beatTimes.length;k++){
   const t=beatTimes[k],mod16=k%16,lbl=genericMoveLabels[(k*3)%genericMoveLabels.length],voice=k%2?'kick':'clap'
   const canHold=k+2<beatTimes.length&&beatTimes[k]+step<=limit-.15
   if((mod16===5||mod16===13)&&canHold){
    const hd=Number((step*.98).toFixed(3))
    hardChart.push([t,'hold',lbl,voice,hd,[Number((t+hd).toFixed(3))]])
    hardSides.push(mod16===5?LEFT:RIGHT)
    k++
    continue
   }
   let kind='tap',side=(k%2)?RIGHT:LEFT
   if(mod16===2)kind='up'
   else if(mod16===8)kind='down'
   else if(mod16===11)kind='right'
   else if(mod16===14)kind='left'
   else if(mod16===3||mod16===7||mod16===15)side=BOTH
   hardChart.push([t,kind,lbl,voice])
   hardSides.push(side)
   // Insert crisp eighth-note upbeat between non-chord beats
   const half=Number((t+step*.5).toFixed(3))
   if(side!==BOTH&&kind==='tap'&&k+1<beatTimes.length&&half<limit-.12&&mod16!==4&&mod16!==12){
    hardChart.push([half,'tap','接拍','hat'])
    hardSides.push(side===LEFT?RIGHT:LEFT)
   }
  }
  const cuts=[],names=[]
  for(let p=0,t=0;t<track.seconds-.5;p++,t+=step*4){
   cuts.push(Math.round(t*30))
   names.push(genericSectionNames[p%genericSectionNames.length])
  }
  if(!cuts.length){cuts.push(0);names.push(genericSectionNames[0])}
  bundle={levels:[makeLevel(easyChart,easySides),makeLevel(hardChart,hardSides)],cuts,names,isRedred:false}
 }
 chartCache.set(track.id,bundle)
 return bundle
}

// Active stage gameplay state (reused faithfully from index(7).html).
let songBundle=getSongBundle(tracks[0])
let {chart,sides,targets,noteTypes,holdDurations,specialCount}=songBundle.levels[0]
let cuts=songBundle.cuts,sectionNames=songBundle.names,endTime=tracks[0].seconds
let playState='idle',log=[],combo=0,best=0,player=null,flash=null,judgeTimer=0,playRun=0,demo=false,section=-2
let activeTouch=null,holding=null,likes=0,previousTap=-Infinity,lastTap=-Infinity
let chord=null,warning=null
const touches=[-10,-10,-10]
const windowSec=.205,perfectWin=.090,gesturePerfect=.115,epsilon=1e-8,swipeGrace=.117
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const desktop=matchMedia('(hover:hover) and (pointer:fine)')
const isQuiet=()=>quiet||reduced.matches
const limitAfter=i=>min(windowSec,((targets[i+1]??Infinity)-targets[i])/2)
const accepts=(i,dt)=>dt>=-min(windowSec,(targets[i]-(targets[i-1]??-Infinity)-(holdDurations[i-1]||0))/2)-epsilon&&dt<=limitAfter(i)+epsilon
const hitWindow=i=>noteTypes[i]==='tap'?perfectWin:gesturePerfect
const inRange=(dt,limit)=>abs(dt)<=limit+epsilon
function mayFinishSwipe(i,t){
 const a=activeTouch
 return a?.kind==='swipe'&&a.i===i&&inRange(a.start-targets[i],gesturePerfect)&&t-a.start<=swipeGrace+epsilon
}
function playClock(){
 if(playSource&&ac)return ac.currentTime-latency-origin
 return performance.now()/1000-fallbackStart
}

// Preload avatar note faces from classic-assets.js.
const beatFaces=[headSources,headGreySources].map(group=>group.map(src=>{const img=new Image();img.src=src;return img}))

// SVG icon helper without innerHTML (H5 validator compliant).
const SVG_NS='http://www.w3.org/2000/svg'
const judgeSpecs={
 perfect:[['path',{d:'M24 4l4.7 13.3L42 22l-13.3 4.7L24 40l-4.7-13.3L6 22l13.3-4.7L24 4z'}],['path',{class:'fill',d:'M24 17l2 5-2 5-2-5z'}],['path',{d:'M39 5v6M36 8h6'}]],
 early:[['path',{d:'M22 10L8 24l14 14M36 10L22 24l14 14'}]],
 late:[['path',{d:'M26 10l14 14-14 14M12 10l14 14-14 14'}]],
 miss:[['circle',{cx:'24',cy:'24',r:'17','stroke-dasharray':'73 12'}],['path',{d:'M16 16l16 16M32 16L16 32'}]],
 hold:[['circle',{cx:'24',cy:'24',r:'18'}],['path',{d:'M19 15v18M29 15v18'}]],
 wait:[['circle',{cx:'24',cy:'24',r:'18'}],['path',{d:'M24 14v11l8 5M14 7l-4 5M34 7l4 5'}]]
}
function setJudgeIcon(type){
 const svg=$('judgeIcon'),spec=judgeSpecs[type]||judgeSpecs.perfect
 const nodes=spec.map(([tag,attrs])=>{
  const el=document.createElementNS(SVG_NS,tag)
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)
  return el
 })
 svg.replaceChildren(...nodes)
}
function describe(i){
 if(i===section)return
 section=i
 $('part').textContent=i<0?'单人翻跳':(sectionNames[i]||sectionNames[sectionNames.length-1]||'')
 $('number').textContent=i<0?cuts.length+' 段':String(i+1).padStart(2,'0')+' / '+cuts.length
}
function popJudge(text,type,sub='',pig=false,dizzy=false){
 clearTimeout(judgeTimer)
 const el=$('stageJudge');el.className='';void el.offsetWidth
 setJudgeIcon(type)
 $('judgeText').textContent=text;$('judgeSub').textContent=sub
 $('judgeSub').style.display=sub?'block':'none'
 $('pigThumb').textContent=dizzy?'💫':'👍'
 $('play').classList.add('feedback')
 el.className=['show',type,pig?'piggy':'',dizzy?'dizzy':''].filter(Boolean).join(' ')
 const dur=pig?390:type==='perfect'?213:type==='miss'?280:245
 el.style.animationDuration=dur+'ms'
 judgeTimer=setTimeout(()=>{el.className='';$('play').classList.remove('feedback')},dur)
}
function pulseImpact(type){
 const el=$('impact')
 if(type==='miss'&&(demo||el.getAnimations?.().some(a=>a.playState==='running')))return
 el.className='';void el.offsetWidth;el.className=type
}
function vibrate(pattern){if(!demo&&navigator.vibrate)try{navigator.vibrate(pattern)}catch{}}
function judgement(type,i,cause,broken,recovered){
 const ms=Math.round(abs(log.at(-1)?.delta||0)*1000)
 if(type==='perfect'){
  if(recovered){likes++;popJudge('接回来了！','perfect','猪猪补赞',true);pulseImpact('perfect');return}
  const milestone=combo>=5&&combo%5===0,pig=milestone
  if(pig)likes++
  const text=milestone?String(combo).padStart(2,'0')+' COMBO':'PERFECT'
  const sub=milestone?'猪猪点赞':cueLabel(player)
  popJudge(text,'perfect',sub,pig);pulseImpact('perfect')
 }else if(type==='early'||type==='late'){
  const early=type==='early';popJudge('GOOD',type,(early?'‹ ':'› ')+ms+' ms');pulseImpact(type)
 }else{
  const copy=sides[i]===BOTH?'双侧一起拍':cause==='release'?'松手太早':cause==='direction'?'方向反了':cause==='no-swipe'?'需要滑动':''
  const pig=broken>=5;popJudge('MISS','miss',copy||cueLabel(player),pig,true);pulseImpact('miss');vibrate([32,35,32])
 }
}
function feedback(type,i){
 if(demo||!sfxBus||!ac)return
 const [target,kind,,voice,length,answers]=chart[i],now=ac.currentTime
 if(type==='miss'){
  if(combo===0&&i&&log[i-1]?.type!=='miss')drum(now,115,74,.074,.08,sfxBus)
  return
 }
 const held=type==='hold',tail=!held&&kind==='hold',strong=type==='perfect'||held
 const due=origin+target+(tail?length:0),at=Math.max(now,due)
 const delayed=now-due>.047,answer=due+beat/2
 const defer=delayed&&!tail&&answer<(origin+(targets[i+1]??endTime))-.10&&answer>now+.035&&answer<(origin+endTime-.13)
 const heavy=defer?answer:at
 air(now,4100,1900,.041,strong?.18:.105,sfxBus)
 if(!strong){drum(now,260,146,.065,.1,sfxBus);return}
 if(voice==='hat'){air(at,7600,4900,.084,.25,sfxBus);return}
 const gate=held?ac.createGain():sfxBus
 if(held){gate.connect(sfxBus);holding.gate=gate}
 const answered=answers?.some(t=>Math.abs(t+origin-heavy)<.044)
 if(!answered&&(!delayed||defer)&&(voice==='clap'||tail)){
  air(heavy,1750,900,.088,.29,gate);air(heavy+.012,3100,1350,.089,.24,gate)
  drum(heavy,358,171,.089,.16,gate)
 }else if(!answered&&(!delayed||defer)){
  drum(heavy,176,54,.18,.29,gate);drum(heavy,420,109,.05,.135,gate)
 }
 if(kind==='up'||kind==='down'||kind==='left'||kind==='right'){
  const up=kind==='up'
  air(at,up?540:5200,up?6800:400,kind==='right'?.285:.197,.26,gate)
 }
 if(answers&&!tail)for(const s of answers){
  const a=origin+s;if(a<now+.045)continue
  air(a,4600,2600,.074,.20,gate);drum(a,203,65,.146,.21,gate)
 }
 if(combo>=5&&type==='perfect'){
  air(at,7150,4840,.103,.14,sfxBus)
  if(combo%5===0)air(at,5900,3000,.304,.22,sfxBus)
 }
}

// Vinyl identity card (reused faithfully from index(7).html, reflecting selected song & look).
const badges=[
 [1,'SSS','全场领舞','每一拍都踩准了。今天这 {sec} 秒，你带队！'],
 [.96,'SS','节拍王牌','差一点满分，下一遍冲全准！'],
 [.88,'S','节奏担当','脚步一落，鼓点就跟上了。'],
 [.72,'A','合拍搭档','跟上了！再把几个重拍踩实。'],
 [.5,'B','律动新星','已经找到节奏，再接一段连击。'],
 [0,'C','初舞新人','从第一拍开始，下一遍跟着鼓点走。']
]
const passInk='#f3efdf',passMint='#50efae'
function currentLookTag(){
 if(typeof options==='undefined'||typeof styles==='undefined')return ''
 const s=styles[skin]
 return options[1][s.head]+' · '+options[2][s.suit]
}
function inkStamp(rank){
 const c=$('seal').getContext('2d')
 c.clearRect(0,0,620,340)
 c.save();c.translate(310,170);c.rotate(-.185)
 c.strokeStyle=c.fillStyle='#eb2938';c.lineJoin='round'
 for(const [x,y,b] of [[272,111,15],[254,94,5]]){
  c.lineWidth=b;c.beginPath()
  if(c.roundRect)c.roundRect(-x,-y,x*2,y*2,15);else c.rect(-x,-y,x*2,y*2)
  c.stroke()
 }
 c.font='1000 200px "Arial Black", Impact, Arial, sans-serif';c.textAlign='center';c.textBaseline='alphabetic'
 const m=c.measureText(rank)
 c.save();c.scale(min(1.33,456/m.width),143/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent||147))
 const base=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2||69
 c.fillText(rank,0,base);c.lineWidth=8;c.strokeText(rank,0,base);c.restore()
 c.globalCompositeOperation='destination-out'
 c.fillRect(-240,-4,480,7)
 let seed=157;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<4100;i++){
  const r=.55+rand()**6*4
  c.fillRect(rand()*560-280,rand()*244-122,r,r*.76)
 }
 c.restore()
}
function printResult(data){
 const c=$('passArt').getContext('2d'),w=1500,h=2000,track=tracks[song]
 c.save();c.setTransform(.8,0,0,.8,0,0);c.imageSmoothingQuality='high'
 const hasArt=printArt.naturalWidth>0
 c.fillStyle='#161616';c.fillRect(0,0,w,h)
 if(hasArt){
  // Reuse the supplied print above the score and frame edges, excluding sample results.
  const copy=(x,y,a,b)=>c.drawImage(printArt,x,y,a,b,x,y,a,b)
  copy(0,0,w,1212);copy(0,1212,95,788);copy(1410,1212,90,788)
  copy(95,1212,700,197);copy(95,1674,1315,49)
  // Swap vinyl center label art when playing a track with a different album cover.
  const cv=coverImgs[track.cover]
  if(track.cover!=='redred'&&cv&&cv.naturalWidth>0){
   c.save()
   c.beginPath();c.rect(938,610,200,310);c.clip()
   c.beginPath();c.arc(978,763,138,0,PI*2);c.clip()
   c.drawImage(cv,978-138,763-138,276,276)
   c.strokeStyle='rgba(0,0,0,.38)';c.lineWidth=6;c.stroke()
   c.fillStyle='#111215';c.beginPath();c.arc(978,763,16,0,PI*2);c.fill()
   c.restore()
  }
  c.save()
  c.fillStyle=passMint;c.beginPath();c.moveTo(125,1880);c.lineTo(495,1847);c.lineTo(171,1891);c.fill()
  c.fillStyle=c.strokeStyle=passInk;c.lineWidth=4
  const latin=/^[A-Za-z0-9\s\-_]+$/.test(track.name)
  c.font=(latin?'italic 1000 117px Arial':'italic 900 92px "Microsoft YaHei","PingFang SC",sans-serif')
  c.fillText(track.name,121,1856,380);c.strokeText(track.name,121,1856,380)
  c.fillStyle='#4decaa';c.fillRect(980,155,375,64)
  c.fillStyle='#084431';c.textAlign='center'
  c.font=(latin?'900 54px Arial':'900 46px "Microsoft YaHei","PingFang SC",sans-serif')
  c.fillText(track.name,1168,205,352)
  c.restore()
  copy(95,1906,1315,94)
  for(const [x,y,a,b] of [[795,1212,615,197],[95,1409,1315,265],[532,1723,878,183]]){
   c.drawImage(printArt,650,110,225,200,x,y,a,b)
  }
  copy(1383,1852,27,38);copy(1360,1890,50,16)
 }else{
  c.fillStyle=passMint;c.font='900 195px sans-serif';c.fillText('CORTIS',105,278)
  const cv=coverImgs[track.cover]
  if(cv&&cv.naturalWidth)c.drawImage(cv,180,320,1140,1140)
  c.font='900 115px sans-serif';c.fillText(track.name,102,1875,420)
 }
 const type=(text,x,y,size,width,color=passInk,weight=900)=>{
  c.save();c.fillStyle=c.strokeStyle=color
  c.font=weight+' '+size+'px "Microsoft YaHei","PingFang SC",sans-serif'
  if(weight===900){c.lineWidth=size*.037;c.lineJoin='round';c.strokeText(text,x,y,width)}
  c.fillText(text,x,y,width);c.restore()
 }
 type(data.name,126,1555,151,660)
 type(data.line,130,1640,50,1220,passInk,700)
 // Bar positions use the song clock, and height/colour encode the actual judgments.
 const span=max(.001,(targets[targets.length-1]||1)-(targets[0]||0))
 for(const {i,type:grade} of log){
  const x=552+789*((targets[i]||0)-(targets[0]||0))/span
  const hit=grade==='perfect',miss=grade==='miss'
  const hh=miss?14:hit?(sides[i]===BOTH?96:noteTypes[i]==='tap'?62:78):40
  c.fillStyle=miss?'#ff495b':hit?passMint:'#ffd578'
  const bar=hard?3:6;c.fillRect(x-bar/2,1797-hh*.5,bar,hh)
 }
 const metaLine=(data.look?data.look+' · ':'')+data.level+' '+data.perfects+'/'+targets.length+' 合拍 · 连击 '+best
 type(metaLine,550,1888,45,820,passInk,700)
 c.restore();inkStamp(data.rank)
}
function resetPass(){
 $('keepPass').hidden=true;$('passPng').removeAttribute('src')
 $('passFace').removeAttribute('data-rank')
 $('passName').textContent=''
}
function awardPass(perfects){
 const track=tracks[song]
 const [,rank,name,rawCopy]=badges.find(([threshold])=>perfects>=targets.length*threshold)
 const copy=rawCopy.replace('{sec}',String(Math.round(endTime)))
 const levelName=hard?'困难':'简单',full=best===targets.length&&targets.length>0
 const line=full&&rank!=='SSS'?'一拍没漏，连跳 '+best+' 拍！':rank==='SS'?'只差 '+(targets.length-perfects)+' 拍就全准，再来一次！':copy
 const look=currentLookTag()
 const data={rank,name,line:'夺位成功 '+crowns+' 轮 · '+(crowns===Math.floor(targets.length/4)?'全程制霸':'下次挑战 '+(crowns+1)+' 轮'),level:levelName,perfects,look}
 try{
  const key='stage.best.'+track.id+'.'+Number(hard)
  localStorage.setItem(key,String(max(perfects,Number(localStorage.getItem(key)||0))))
 }catch{}
 $('passName').textContent=name
 $('passFace').setAttribute('aria-label',track.name+' · '+name+' · '+rank+' · '+line+' · '+(look?look+' · ':'')+levelName+' '+perfects+' / '+targets.length+' 合拍，最高连击 '+best)
 $('passFace').dataset.rank=rank
 const token=playRun
 printResult(data)
 if(!printArt.complete)printArt.addEventListener('load',()=>{if(playRun===token&&playState==='done')printResult(data)},{once:true})
 const cv=coverImgs[track.cover]
 if(cv&&!cv.complete)cv.addEventListener('load',()=>{if(playRun===token&&playState==='done')printResult(data)},{once:true})
 $('play').classList.add('awarded')
 if(sfxBus&&ac&&!mute){
  const t=ac.currentTime,impactAt=t+(isQuiet()?.015:.65)
  if(!isQuiet())air(t+.13,1300,5300,.24,.105,sfxBus)
  drum(impactAt,187,52,.135,.29,sfxBus);air(impactAt,1850,650,.081,.19,sfxBus)
  if(rank.startsWith('S'))drum(impactAt+.07,1160,1170,.24,.05,sfxBus)
 }
}
function saveIdentity(){
 if(demo||playState!=='done')return
 const out=document.createElement('canvas');out.width=1200;out.height=1600
 const c=out.getContext('2d');c.drawImage($('passArt'),0,0);c.drawImage($('seal'),638,1000,496,272)
 const url=out.toDataURL('image/png')
 if(!desktop.matches){
  $('passPng').src=url;$('keepPass').hidden=false;return
 }
 const a=document.createElement('a')
 a.download=tracks[song].name+'-'+$('passName').textContent+'-'+$('passFace').dataset.rank+'.png'
 a.href=url;document.body.appendChild(a);a.click();a.remove()
}

// Stage deck & level sync.
const sleeve=$('sleeve'),progressBar=$('progressBar')
function syncStageSong(){
 const track=tracks[song]
 songBundle=getSongBundle(track)
 cuts=songBundle.cuts;sectionNames=songBundle.names
 endTime=track.seconds
 sleeve.src=covers[track.cover]
 $('trackName').textContent=track.name
 $('easyCount').textContent=songBundle.levels[0].targets.length+' 拍'
 $('hardCount').textContent=songBundle.levels[1].targets.length+' 拍'
 applyStageLevel(hard)
}
function applyStageLevel(fast){
 hard=fast;
 ({chart,sides,targets,noteTypes,holdDurations,specialCount}=songBundle.levels[+hard])
 $('meter').replaceChildren(...targets.map(()=>document.createElement('i')))
 $('stageEasy').setAttribute('aria-pressed',String(!hard))
 $('stageHard').setAttribute('aria-pressed',String(hard))
 $('hard').classList.toggle('chosen',hard);$('easy').classList.toggle('chosen',!hard)
 $('playSong').setAttribute('aria-label','开始跳舞，'+(hard?'困难':'简单')+'，'+targets.length+'拍')
}
 let lastSpotX=.5
 function stopStage(){
 juiceReset()
 resetPass()
 sleeve.style.transform='';progressBar.setAttribute('width',0)
 chord=warning=null;touches.fill(-10);playRun++;stopStageAudio()
 playState='idle';playing=false;demo=false;log=[];combo=best=likes=0;section=-2
 resetFormation();resetAct();player=flash=activeTouch=holding=null;previousTap=lastTap=-Infinity;clearTimeout(judgeTimer)
 $('play').className='';$('combo').textContent='00';$('mode').textContent='连击'
 $('watch').textContent='看示范';$('stageJudge').className='';$('impact').className=''
 app.classList.remove('leading')
 for(const el of $('meter').children)el.className=''
 describe(-1);$('part').textContent=desktop.matches?'F 左 · J 右':'点同侧';$('number').textContent='头像到线'
}
async function startStage(autoplay=false){
 stopStage()
 const token=playRun,track=tracks[song]
 playState='load';demo=autoplay
 try{
  ensureAudio()
  const decoded=decodeSong(track)
  const [buf]=await Promise.all([decoded,ac.resume().catch(()=>{})])
  if(token!==playRun||page!=='play')return
  duration=min(track.seconds,buf.duration);endTime=duration
  latency=min(.12,(ac.baseLatency||0)+(ac.outputLatency||0))
  origin=ac.currentTime+.070
  playBus=ac.createGain();playBus.gain.value=volume(false);juiceAttachAudio(ac,playBus)
  sfxBus=ac.createGain();sfxBus.gain.value=mute?0:.85;sfxBus.connect(ac.destination)
  playSource=ac.createBufferSource();playSource.buffer=buf;playSource.connect(playBus)
  playSource.start(origin,0,endTime)
 }catch{
  if(token!==playRun||page!=='play')return
  cache.delete(track.id);stopStageAudio()
  endTime=track.seconds;fallbackStart=performance.now()/1000+.070
 }
 if(token!==playRun||page!=='play')return
 playState='play';playing=true;player={i:-1,start:0};flash={t:0,type:'start'}
 juiceOnStart(autoplay)
 $('play').className=demo?'demo':'playing'
 $('mode').textContent=demo?'示范':'连击'
 $('watch').textContent=demo?'结束示范':'看示范'
}

// Drawing helpers for dual-track canvas & stage FX.
function oval(c,x,y,w,h,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);c.fill()}
function line(c,x,y,u,v,color,r){c.strokeStyle=color;c.lineWidth=r;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
function star(c,x,y,r,color,rot=0){
 c.beginPath();for(let i=0;i<10;i++){const a=i*PI/5+rot,f=i%2?r*.51:r;c.lineTo(x+sin(a)*f,y-cos(a)*f)}c.closePath();c.fillStyle=color;c.fill()
}
function swipeNote(c,x,y,r,type,missed){
 oval(c,x,y,r*.839,r*.839,'#131319e6')
 oval(c,x,y,r*.76,r*.76,missed?'#686872':'#80eaff')
 c.save();c.translate(x,y);c.scale(r,r);c.fillStyle='#18181d'
 c.rotate(type==='down'?PI:type==='right'?PI/2:type==='left'?-PI/2:0)
 c.beginPath();c.moveTo(0,-.52);c.lineTo(.45,-.02);c.lineTo(.16,-.02);c.lineTo(.16,.43)
 c.lineTo(-.16,.43);c.lineTo(-.16,-.02);c.lineTo(-.45,-.02);c.closePath();c.fill();c.restore()
}
function trackGeometry(){
 const y=strikeY,r=min(R*.079,L*.073,55)
 const inset=R*.146,top=noteTop
 const runway=stageBottom-top,fastRadius=min(R*.075,L*.071,55)
 const v=hard?runway/clamp(runway/(11.6*fastRadius),.92,1.32)
             :(y-top)/clamp((y-top)/(9*r),1.08,1.72)
 return {y,r,top,left:inset,right:R-inset,v}
}
function drawFx(spotX,t){
 const c=front;c.clearRect(0,0,W,H)
 if(playState==='done')return
 juiceDrawBackdropFx(c,spotX,t)
 if(playState==='play'&&!isQuiet()){
  const dt=flash?t-flash.t:2,on=holding||flash?.type==='perfect'
  const age=holding?((t-holding.start)%beat)/beat:dt/.285
  if(on&&age>=0&&age<1){
   const r=W*(.12+.22*age)
   c.save();c.globalAlpha=.82*(1-age);c.lineWidth=max(1.5,W*.009*(1-.5*age))
   c.strokeStyle=holding?'#ffd276':'#e3ff4f'
   c.beginPath();c.ellipse(spotX*W,ground,r,.16*r,0,0,PI*2);c.stroke();c.restore()
  }
 }
}
function rail(t){
 const c=lane,{y,r,top,left,right,v}=trackGeometry()
 c.clearRect(0,0,R,L)
 if(playState==='done')return
 const active=playState==='play',time=active?t:0,acid='#e3ff4f',blue='#80eaff',gold='#ffd276'
 const held=holding?.i??(demo&&holdDurations[log.length-1]&&targets[log.length-1]+holdDurations[log.length-1]>t?log.length-1:-1)
 const age=active&&flash?t-flash.t:10
 const impact=flash&&!['start','wait','miss'].includes(flash.type)?clamp(1-age/.23):0
 const lit=impact?(sides[held>=0?held:log.length-1]||0):0
 const pos=offset=>y-offset*v
 for(const side of [LEFT,RIGHT]){
  const x=side===LEFT?left:right,hot=active&&(sides[log.length]&side)
  const tap=active&&!isQuiet()?clamp(1-(t-touches[side])/.25):0
  const power=hot?.26:active?.055:.095
  const haze=c.createLinearGradient(0,y,0,L)
  haze.addColorStop(0,'rgba(225,255,75,'+(power+tap*.29)+')');haze.addColorStop(1,'rgba(225,255,75,0)')
  c.fillStyle=haze;c.beginPath();c.moveTo(x-r*1.1,y);c.lineTo(x+r*1.1,y)
  c.lineTo(x+r*2.9,L);c.lineTo(x-r*2.9,L);c.closePath();c.fill()
  if(hot&&!demo){
   const fy=y+min((L-y)*.5,r*2.2)
   c.save();c.globalAlpha=.84;c.lineCap='round'
   for(let j=-2;j<=2;j++){
    const cx=x+j*r*.17,level=(.09+.14*(2-abs(j)))*r*(isQuiet()?1:.86+.24*cos((t-targets[log.length])*2*PI/beat+j))
    line(c,cx,fy-level,cx,fy+level,acid,max(1.6,r*.078))
   }
   c.restore()
  }
 }
 function spark(x,cy,size,color,rot=0){
  star(c,x,cy,size,color,rot)
  c.strokeStyle='#181914e6';c.lineWidth=max(1.5,size*.108);c.lineJoin='round';c.stroke()
 }
 // Horizontal elastic strike line drawn on FX canvas behind the dancer.
 juiceDrawStrikeLine(front,y,r,left,right,active,lit,impact)
 for(const side of [LEFT,RIGHT]){
  const x=side===LEFT?left:right
  const pressed=held>=0&&sides[held]===side,partial=chord?.side===side
  const glow=(lit&side)?impact:0
  const bad=warning?.side===side&&t-warning.t<.18
  const color=bad?'#ff796a':pressed?gold:partial||glow?'#fff':acid
  for(const d of [-1,1]){
   const edge=x+d*r*1.16,fade=c.createLinearGradient(0,top,0,y)
   fade.addColorStop(0,'#ffffff00');fade.addColorStop(.68,'#ffffff40');fade.addColorStop(1,'#e3ff4f99')
   line(c,edge,top,edge,y-r*.65,fade,max(1,r*.04))
  }
  oval(c,x,y,r*1.22,r*1.22,pressed?'#ffd27632':'#e3ff4f25')
  oval(c,x,y,r,r,pressed?gold:partial?'#e3ff4fa8':glow?'#697826d0':'#14151799')
  c.strokeStyle=color;c.lineWidth=max(2,r*.094);c.stroke()
  for(const d of [-1,1])for(const s of [-1,1]){
   line(c,x+d*r*1.22,y,x+d*r*1.49,y+s*r*.26,color,max(1.5,r*.086))
  }
  if(pressed){
   const p=clamp((t-targets[held])/holdDurations[held])
   c.beginPath();c.arc(x,y,r*1.22,-PI/2,-PI/2+PI*2*p)
   c.lineWidth=max(2,r*.116);c.strokeStyle='#fff';c.stroke()
  }
  function face(cy,index,grey,size){
   const img=beatFaces[grey?1:0][(index+(side===LEFT?0:2))%5]
   if(!img.naturalWidth){spark(x,cy,size*.7,grey?'#aaa':acid);return}
   const w=size*img.naturalWidth/img.naturalHeight
   c.drawImage(img,x-w,cy-size,w*2,size*2)
  }
  if(glow&&!pressed&&['tap','hold'].includes(noteTypes[log.length-1])){
   face(y,log.length-1,false,r*(isQuiet()?.91:.85+.32*glow))
  }else if(!active||partial||glow&&!pressed){
   oval(c,x,y,r*.28,r*.28,partial?'#fff':acid)
  }else{
   oval(c,x,y,r*.125,r*.125,'#ffffff87')
  }
  if(glow&&!pressed&&!isQuiet()){
   for(let i=0;i<8;i++){
    const a=PI*(i+.5)/4,d=r*(1.12+(1-glow)*1.05)
    line(c,x+cos(a)*d,y+sin(a)*d,x+cos(a)*(d+glow*r*.42),y+sin(a)*(d+glow*r*.42),'#ffffbc',max(1.6,r*.085))
   }
  }
  function moving(cy,type,tail,missed,down,index,alpha=1){
   if(cy<top||tail>y+r*2.6)return
   const col=missed?'#99999e':type==='tap'?acid:type==='hold'?gold:blue
   c.save();c.beginPath();c.rect(x-r*1.65,top-r*.45,r*3.3,L);c.clip()
   c.globalAlpha=alpha*clamp((cy-top)/(.85*r))*clamp((y+r*2.55-tail)/r)
   if(type==='hold'&&tail<cy){
    c.lineCap='round';const end=max(top,tail)
    line(c,x,end,x,cy,'#25242aa1',r*.65);line(c,x,end,x,cy,col,r*.47)
    line(c,x,end,x,cy,'#fff8d5',r*.09);oval(c,x,end,r*.27,r*.27,col)
   }else if(!missed&&!isQuiet()&&cy>top+r*1.4){
    const opacity=c.globalAlpha
    for(let j=-1;j<=1;j++){
     c.globalAlpha=opacity*(j?.32:.52)
     line(c,x+j*r*.23,cy-r*.39,x+j*r*.23,cy-r*(j?1.09:1.61),col,max(1.6,r*.105))
    }
    c.globalAlpha=opacity
   }
   if(type==='tap'){
    oval(c,x,cy,r*.88,r*.88,missed?'#454551':acid)
    face(cy,index,missed,r*1.04)
   }else if(type==='hold'){
    oval(c,x,cy,r*.96,r*.96,'#111622')
    oval(c,x,cy,r*.89,r*.89,col)
    oval(c,x,cy,r*.77,r*.77,missed?'#c2c3c8':'#fff2cb')
    face(cy-r*.09,index,missed,r*1.01)
   }else swipeNote(c,x,cy,r,type,missed)
   c.restore()
  }
  if(!active){
   const p=isQuiet()?.12:(t*.79)%1
   for(let i=0;i<3;i++){
    const progress=(p+i+(side===LEFT?.42:0))/2.4
    const cy=top+(y-top)*progress
    if(progress<1)moving(cy,'tap',cy,false,false,i,.98*clamp((y-cy-1.39*r)/r))
   }
   continue
  }
  for(let i=0;i<targets.length;i++){
   if(!(sides[i]&side)||(chord?.i===i&&chord.side===side))continue
   const off=targets[i]-time,down=held===i
   if(log[i]&&log[i].type!=='miss'&&!down)continue
   const cy=down?y:pos(off),tail=pos(off+holdDurations[i])
   moving(cy,noteTypes[i],tail,log[i]?.type==='miss',down,i)
  }
 }
 juiceDrawNoteFx(c)
}
function spinDisc(t){
 if(playState!=='play')return
 if(!isQuiet())sleeve.style.transform='rotate('+t/(beat*8)+'turn)'
 progressBar.setAttribute('width',208*clamp(t/max(.001,endTime)))
}

// Stage gameplay judgment & input handling.
function record(i,delta,t,cause=null){
 const type=delta===null?'miss':inRange(delta,hitWindow(i))?'perfect':delta<0?'early':'late'
 const broken=combo,recovered=type==='perfect'&&log.at(-1)?.type==='miss'
 const heldTilt=holding?.i===i?holding.tilt:0
 if(activeTouch?.i===i)activeTouch=null;if(holding?.i===i)holding=null
 chord=warning=null;log.push({i,type,delta,cause})
 combo=type==='miss'?0:combo+1;best=max(combo,best)
 $('combo').textContent=String(combo).padStart(2,'0')
 const meterEl=$('meter').children[i]
 if(meterEl)meterEl.className=type==='miss'?'bad':type==='perfect'?'on':'off'
 app.classList.toggle('leading',combo>=5)
 player=cueFor(i,type,t);player.tilt=heldTilt;flash={t,type,cause}
 juiceOnHit(type,i,cause,broken,recovered,lastSpotX)
 if(demo)return
 const prevC=center
 compete(t)
 if(center!==prevC)juiceOnCrownSwap(center,lastSpotX)
 judgement(type,i,cause,broken,recovered)
 if(cause==='release'||type!=='miss'||t-targets[i]<.30)feedback(type,i)
}
function advance(t){
 if(demo){while(log.length<targets.length&&t>=targets[log.length])record(log.length,0,targets[log.length])}
 else{
  if(chord&&t-chord.t>.16)chord=null
  if(holding&&t>=holding.end){const h=holding;record(h.i,h.delta,t)}
  while(log.length<targets.length&&t>targets[log.length]+limitAfter(log.length)+epsilon){
   if(holding?.i===log.length||mayFinishSwipe(log.length,t))break
   record(log.length,null,t)
  }
 }
 let secIdx=0;for(let k=cuts.length-1;k>=0;k--){if(cuts[k]<=t*30){secIdx=k;break}}
 describe(secIdx)
 if(t>=endTime){
  if(holding){const h=holding;record(h.i,h.delta,t)}
  while(log.length<targets.length)record(log.length,demo?0:null,t)
  playState='done';playing=false;activeTouch=holding=null
  $('play').className='done'
  const count=x=>log.filter(v=>v.type===x).length,perfects=count('perfect')
  $('watch').textContent='看示范'
  $('again').textContent=demo?'我来跳':'再跳一次'
  if(demo){
   $('verdict').textContent='示范结束'
   $('detail').textContent='轮到你了，跟着原声踩拍'
  }else{
   awardPass(perfects)
  }
 }
}
function showWait(text){popJudge('WAIT','wait',text);flash={t:playClock(),type:'wait'}}
function tapAt(t){
 const i=log.length;if(i>=targets.length)return
 const dt=t-targets[i],mash=t-previousTap<.24;previousTap=lastTap;lastTap=t
 if(!mash&&accepts(i,dt))record(i,dt,t)
 else if(t-(flash?.t??-9)>.16){if(mash){combo=0;$('combo').textContent='00'}showWait(mash?'别连点':'等头像进圈')}
}
function press(x,y,id,keyboard=false){
 if(playState==='done'||playState==='load')return
 if(playState==='idle'||demo){startStage(false);return}
 const t=playClock();advance(t);if(playState!=='play'||holding||activeTouch)return
 const i=log.length;if(i>=targets.length)return
 const type=noteTypes[i],dt=t-targets[i]
 if(type==='tap'){tapAt(t);return}
 if(type==='hold'){
  if(accepts(i,dt)){
   holding={i,delta:dt,start:t,end:targets[i]+holdDurations[i]}
   activeTouch={i,kind:'hold',id,x,y};flash={t,type:'hold'}
   popJudge('HOLD','hold','按住左右拖动');feedback('hold',i);vibrate(10);juiceOnHoldStart(i)
  }else if(t-(flash?.t??-9)>.16)showWait('等长条进圈')
  return
 }
 activeTouch={i,kind:'swipe',id,x,y,start:t}
 if(keyboard){
  activeTouch=null;const ok=keyboard===true||keyboard===type
  if(accepts(i,dt))record(i,ok?dt:null,t,ok?null:'direction')
  else showWait('等箭头进圈')
 }
}
function moveGesture(e){
 if(holding&&activeTouch?.kind==='hold'&&activeTouch.id===e.pointerId){
  e.preventDefault();holding.tilt=clamp((e.clientX-activeTouch.x)/(W*.21),-1,1);return
 }
 if(page!=='play'||!activeTouch||activeTouch.id!==e.pointerId||activeTouch.kind!=='swipe')return
 e.preventDefault()
 const dx=e.clientX-activeTouch.x,dy=e.clientY-activeTouch.y,threshold=max(14,min(28,W*.045))
 if(Math.hypot(dx,dy)<threshold)return
 const touch=activeTouch,t=playClock();advance(t);if(playState!=='play'||activeTouch!==touch)return
 const i=touch.i,wanted=noteTypes[i],got=abs(dx)>abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down')
 const dt=(mayFinishSwipe(i,t)?touch.start:t)-targets[i];activeTouch=null
 if(accepts(i,dt))record(i,got===wanted?dt:null,t,got===wanted?null:'direction')
 else showWait('箭头进圈再滑')
}
function releaseGesture(e,cancelled=false){
 if(!activeTouch||activeTouch.id!==e.pointerId)return
 const touch=activeTouch,t=playClock(),onTime=mayFinishSwipe(touch.i,t);activeTouch=null
 if(playState!=='play'){holding=null;return}
 if(touch.kind==='hold'&&holding?.i===touch.i){
  const h=holding
  if(!cancelled&&t>=h.end-.065)record(h.i,h.delta,t)
  else{if(h.gate&&ac)try{h.gate.gain.setTargetAtTime(0,ac.currentTime,.003)}catch{};record(h.i,null,t,'release')}
 }else if(touch.kind==='swipe'&&!cancelled){
  const i=log.length;if(i===touch.i&&(onTime||accepts(i,t-targets[i])))record(i,null,t,'no-swipe');else advance(t)
 }
}
function lanePress(side,id,x,y,kind){
 if(playState!=='play'||demo){press(x,y,id);return}
 const t=playClock();advance(t)
 if(playState!=='play'||holding)return
 if(activeTouch?.kind==='swipe'&&t>targets[activeTouch.i]+limitAfter(activeTouch.i)&&id!==activeTouch.id){
  record(activeTouch.i,null,t,'no-swipe')
 }
 if(activeTouch)return
 const i=log.length,want=sides[i];if(!want)return
 const delta=t-targets[i]
 if(accepts(i,delta)&&(side&want))touches[side]=t
 if(want===BOTH&&kind==='mouse'&&accepts(i,delta))touches[LEFT]=touches[RIGHT]=t
 if(want===BOTH&&kind!=='mouse'){
  if(!accepts(i,delta))return
  if(!chord||t-chord.t>.16){
   chord={i,side,t,id,delta}
   if(sfxBus&&ac)air(ac.currentTime,3900,2100,.052,.15,sfxBus)
   vibrate(5);return
  }
  if(chord.side===side||chord.id===id)return
  const worse=abs(delta)>abs(chord.delta)?delta:chord.delta
  record(i,worse,t);return
 }
 if(want!==BOTH&&want!==side){if(accepts(i,delta))warning={side,i,t};return}
 press(x,y,id,kind==='keyboard')
}

// Page & navigation controls (home, songs, pick preserved from V4; play uses index(7).html stage).
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&page==='play'&&(playState==='play'||playState==='load'))stopStage()
 if(document.hidden&&page==='songs'){stopPreview()}
 if(!document.hidden&&page==='songs')musicPreview()
})
function select(){
 const track=tracks[song]
 motion=track.id==='redred'?longDance:captures[track.id][1]
 beat=60/track.bpm
 duration=track.seconds
 $('meta').textContent=track.name+'　/　'+Math.round(duration)+' 秒'
 $('sound').textContent=mute?'×':'♫'
 $('stageSound').classList.toggle('muted',mute)
 $('stageSound').setAttribute('aria-label',mute?'开声音':'静音')
}
function wheel(offset=0){
 albums.forEach((el,i)=>{
  const d=relativeSong(i-song+offset),a=abs(d)
  el.hidden=a>=1.64
  if(el.hidden)return
  const k=smooth(a/1.22),scale=1-.4*k
  const x=(1-cos(d*.52))/(1-cos(.52))
  const y=sin(d*.52)/sin(.52)
  el.style.transform='translate('+(-x*19)+'%,-50%) translateY('+(y*16.1)+'cqh) scale('+scale+') rotate('+(-d*5)+'deg)'
  el.style.filter='grayscale('+(k*.79)+') blur('+(k*.15)+'cqw)'
  el.style.opacity=(1-smooth((a-1)/.64))*(1-k*.21)
  el.style.setProperty('--glow',1-smooth(a/.85))
  el.style.zIndex=Math.round(5-a*3)
  el.style.pointerEvents=a>1.2?'none':'auto'
  el.setAttribute('aria-current',String(i===song))
 })
}
function shift(n){
 const step=relativeSong(n)
 scrollDelta=isQuiet()?0:relativeSong(scrollDelta+drag+step)
 song=wrapSong(song+step)
 select();wheel(scrollDelta)
 musicPreview()
}
function change(p){
 resetAct()
 const wasPlay=page==='play'
 page=p;app.dataset.page=p;epoch=performance.now();select();stopSound();spin=drag=scrollDelta=0
 if(wasPlay&&p!=='play'){stopStage();front.clearRect(0,0,W,H);lane.clearRect(0,0,R,L)}
 if(p==='songs'){wheel();musicPreview()}
 if(p==='pick'){previewing=false;setTab(0)}
 if(p==='play'){
  saveLooks();syncStageSong();resize()
  startStage(false)
 }
}
const names=['梅子紫','深海蓝','琥珀金'],click=(id,fn)=>$(id).addEventListener('click',fn)
click('start',()=>change('songs'));click('up',()=>shift(-1));click('down',()=>shift(1));click('confirmSong',()=>change('pick'))
click('back',()=>change(({songs:'home',pick:'songs',play:'pick'})[page]||'home'))
function turn(n,delta=0){skin=mod(skin+n);spin=isQuiet()||tab?0:delta+n;refresh();saveLooks()}
click('prev',()=>turn(-1));click('next',()=>turn(1))
function level(x){hard=x;$('hard').classList.toggle('chosen',x);$('easy').classList.toggle('chosen',!x)}
level(false);click('easy',()=>level(false));click('hard',()=>level(true))
click('dance',()=>change('play'))
click('settings',()=>$('options').showModal());click('close',()=>$('options').close())
function toggleMute(){
 mute=!mute
 $('musicSwitch').checked=!mute
 $('sound').textContent=mute?'×':'♫'
 $('stageSound').classList.toggle('muted',mute)
 $('stageSound').setAttribute('aria-label',mute?'开声音':'静音')
 if(source&&ac){
  source.g.gain.cancelScheduledValues(ac.currentTime)
  source.g.gain.setTargetAtTime(volume(true),ac.currentTime,.012)
 }else if(!mute&&page==='songs')musicPreview()
 if(playBus&&ac){
  playBus.gain.cancelScheduledValues(ac.currentTime)
  playBus.gain.setTargetAtTime(volume(false),ac.currentTime,.012)
 }
 if(sfxBus&&ac){
  sfxBus.gain.cancelScheduledValues(ac.currentTime)
  sfxBus.gain.setTargetAtTime(mute?0:.77,ac.currentTime,.012)
 }
}
click('sound',toggleMute);$('musicSwitch').addEventListener('change',toggleMute)
$('reduce').addEventListener('change',e=>{quiet=e.target.checked;app.classList.toggle('reduced',quiet)})

// Stage button actions + touch-WebView fast-release protection from index(7).html.
const stageActions={
 stageBack:()=>change('pick'),
 resultBack:()=>change('songs'),
 stageSound:toggleMute,
 stageRestart:()=>stopStage(),
 watch:()=>demo&&playState==='play'?stopStage():startStage(true),
 playSong:()=>{if(playState==='idle')startStage(false)},
 stageEasy:()=>{if(playState==='idle')applyStageLevel(false)},
 stageHard:()=>{if(playState==='idle')applyStageLevel(true)},
 chooseLevel:()=>stopStage(),
 savePass:saveIdentity,
 backToScore:()=>{$('keepPass').hidden=true},
 again:()=>startStage(false)
}
for(const [id,activate] of Object.entries(stageActions)){
 const el=$(id)
 let finger=null,lastRelease=-Infinity
 el.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')finger={id:e.pointerId,x:e.clientX,y:e.clientY}})
 el.addEventListener('pointercancel',()=>{finger=null})
 el.addEventListener('pointerup',e=>{
  if(!finger||finger.id!==e.pointerId)return
  const f=finger;finger=null
  if(Math.hypot(e.clientX-f.x,e.clientY-f.y)>18)return
  lastRelease=performance.now();activate()
 })
 el.addEventListener('click',e=>{if(e.detail===0||performance.now()-lastRelease>520)activate()})
}

// Stage touch/mouse playfield listeners.
$('play').addEventListener('pointerdown',e=>{
 if(page!=='play'||e.target.closest('#headbar,#watch,#result,#difficulty,#playSong')||e.button!==0)return
 if(!e.isPrimary&&(playState!=='play'||demo))return
 e.preventDefault()
 try{$('play').setPointerCapture(e.pointerId)}catch{}
 const box=app.getBoundingClientRect()
 lanePress(e.clientX-box.left<box.width*.5?LEFT:RIGHT,e.pointerId,e.clientX,e.clientY,e.pointerType)
})
$('play').addEventListener('pointermove',moveGesture)
$('play').addEventListener('pointerup',e=>releaseGesture(e))
$('play').addEventListener('pointercancel',e=>releaseGesture(e,true))

// Song wheel & character turntable gestures (preserved from V4).
for(let id of ['records','turn']){
 const el=$(id),isSongs=id==='records';let down=null
 el.addEventListener('pointerdown',e=>{if((!isSongs&&tab!==0)||down||(!isSongs&&e.target.closest('button')))return;down={id:e.pointerId,x:e.clientX,y:e.clientY,i:albums.indexOf(e.target.closest('.album'))};el.setPointerCapture(e.pointerId)})
 el.addEventListener('pointermove',e=>{if(down?.id!==e.pointerId)return;drag=clamp(isSongs?(e.clientY-down.y)/(app.clientHeight*.174):(e.clientX-down.x)/(app.clientWidth*.32),-1,1);if(isSongs){if(down.origin===undefined)down.origin=scrollDelta;scrollDelta=0;wheel(down.origin+drag)}})
 el.addEventListener('pointerup',e=>{if(down?.id!==e.pointerId)return;let n=abs(drag)>.22?-Math.sign(drag):0
 if(isSongs){
  scrollDelta=down.origin??scrollDelta
  if(n)shift(n)
  else if(down.i>=0&&abs(drag)<.06)shift(down.i-song)
  else{scrollDelta+=drag;wheel(scrollDelta)}
 }else{if(!n&&abs(drag)<.04){let x=(down.x-app.getBoundingClientRect().left)/app.clientWidth;n=x<.33?-1:x>.67?1:0}turn(n,drag)}drag=0;down=null})
 el.addEventListener('pointercancel',()=>{drag=0;down=null;wheel()})
 let at=0;el.addEventListener('wheel',e=>{if(!isSongs&&tab)return;if(performance.now()-at<230)return;at=performance.now();(isSongs?shift:turn)(Math.sign(e.deltaY))})
}

// Unified keyboard controls.
window.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'||$('options').open)return
 if(page==='play'){
  if(e.altKey||e.ctrlKey||e.metaKey)return
  if(e.key==='Escape'){
   e.preventDefault()
   if(!$('keepPass').hidden){$('keepPass').hidden=true;return}
   change(playState==='done'?'songs':'pick');return
  }
  if(['KeyF','KeyJ','KeyD','KeyK'].includes(e.code)){
   if(e.repeat)return;e.preventDefault()
   if(playState==='done'){startStage(false);return}
   lanePress(e.code==='KeyF'||e.code==='KeyD'?LEFT:RIGHT,e.code,0,0,'keyboard');return
  }
  const key={Space:true,ArrowUp:'up',ArrowDown:'down',ArrowRight:'right',ArrowLeft:'left'}[e.code]
  if(e.code==='Space'&&e.target.closest?.('button')&&playState!=='play')return
  if(!key)return;e.preventDefault();if(e.repeat)return
  if(key===true)playState==='done'?startStage(false):press(0,0,'key',true)
  else if(playState==='play'&&!demo&&!['tap','hold'].includes(noteTypes[log.length]))press(0,0,'key',key)
  return
 }
 if(e.repeat)return
 if(e.key==='Escape')$('back').click()
 if(e.key.startsWith('Arrow')&&!(page==='pick'&&tab!==0)){
  let n=['ArrowUp','ArrowLeft'].includes(e.key)?-1:1
  if(page==='songs')shift(n)
  if(page==='pick')turn(n)
 }
})
window.addEventListener('keyup',e=>{
 if(page!=='play')return
 if(['KeyF','KeyJ','KeyD','KeyK'].includes(e.code))releaseGesture({pointerId:e.code})
 if(e.code==='Space'&&playState==='play'){e.preventDefault();releaseGesture({pointerId:'key'})}
})

// Dancer pose sampling with index(7).html torso hit accent.
function frame(now){
 let dt=min(.1,(now-last)/1000);last=now;spin*=Math.exp(-dt*15)
 if(page==='songs'&&scrollDelta){scrollDelta*=Math.exp(-dt*18);if(abs(scrollDelta)<.01)scrollDelta=0;wheel(scrollDelta)}
 const pick=page==='pick',home=page==='home',songs=page==='songs',isPlay=page==='play'
 const r=W/max(1,H)
 if(isPlay){
  const idle=playState==='idle'||playState==='load'
  const t=idle?now/1000:playState==='done'?endTime:max(0,playClock())
  if(playState==='play')advance(t)
  juiceUpdate(dt,t,true)
  const yNorm=ground/max(1,H)
  troupe.forEach(({root,b,mesh,heads},j)=>{
   const foot=$('foot'+j),mine=j===skin
   root.visible=true;foot.hidden=playState==='done'
   const lane=formation(j,t),depth=abs(lane),x=.5+lane*.244,y=yNorm-depth*.055
   const size=(.278-.089*depth)*min(1,r/.52)*fitBody(styles[j])
   root.scale.setScalar(size);root.position.set((x-.5)*2*r,1-2*y,-depth*1.5)
   let pose=idle?portrait(t):danceAt(t)
   if(mine&&!idle)pose=response(pose,t)
   if(!idle&&!demo)followBody(pose,t,b,styles[j].shape)
   pose[0]*=.24
   const spotX=x+pose[0]*size/(2*r)
   if(mine){lastSpotX=spotX;$('meTag').style.left=spotX*100+'%';$('meTag').style.top=y*100+'%'}
   foot.style.left=spotX*100+'%';foot.style.top=y*100+'%';foot.style.opacity=clamp(1-pose[4]*2)
   showPose(pose,t,b,styles[j].shape);shapeDancer(j,false)
   juiceApplyDancer(root,mesh,styles[j].head&&heads?heads[styles[j].head]:null,j,mine,size,t)
   if(mine)drawFx(spotX,t)
  })
  renderer.render(scene,camera);rail(t);spinDisc(t)
  requestAnimationFrame(frame);return
 }
 juiceUpdate(dt,0,false)
 let t=(now-epoch)/1000
 let solo=home||songs,x=home?.665:songs?.705:.5,y=home?.765:pick?.535:.765
 for(let key of ['deck','shade']){$(key).style.left=x*100+'%';$(key).style.top=y*100+'%'}
 troupe.forEach(({root,b},j)=>{
  let side=mod(j-skin+1)-1;root.visible=!(solo||(pick&&tab!==0))||!side;let foot=$('foot'+j);foot.hidden=!root.visible;if(!root.visible)return
  let u=side+spin+drag,ang=u*PI*2/3,f=pick?(1-cos(ang))/1.5:abs(side)
  let dx=pick?.36*sin(ang):side*.26,dy=pick?.068*f:.055*f
  let size=(home?.337:songs?.322:.266)*(1-(pick?.34:.28)*f)*min(1,r/.52)
  size*=fitBody(styles[j]);root.scale.setScalar(size);root.position.set((x+dx-.5)*2*r,1-2*(y-dy),-f*1.5)
  const previewClock=songs&&source&&ac?max(0,ac.currentTime-started-min(.12,(ac.baseLatency||0)+(ac.outputLatency||0))):null
  let time=isQuiet()?1.4:previewClock!==null?previewClock%max(.1,duration):(max(0,t)+(home?1.3:0))%max(.1,duration)
  let pose=pick&&!previewing?portrait(now/1000+j):danceAt(time)
  if(pick&&previewing&&j===skin)perform(pose,t,rehearsal)
  if(!pick||previewing)followBody(pose,time,b,styles[j].shape)
  pose[0]*=solo?.21:.22
  let spotX=x+dx+pose[0]*size/(2*r)
  foot.style.left=spotX*100+'%';foot.style.top=(y-dy)*100+'%';foot.style.opacity=(1-.6*f)*clamp(1-pose[4]*2)
  showPose(pose,time,b,styles[j].shape);shapeDancer(j,pick)
 })
 renderer.render(scene,camera);requestAnimationFrame(frame)
}

