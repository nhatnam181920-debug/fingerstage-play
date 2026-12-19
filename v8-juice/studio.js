let tab=0,part=0,previewing=false
const preset=[[0,0,0,0],[10,38,5,0],[-12,-5,-35,36]]
const initial=j=>({head:j,suit:j,shape:[...preset[j],...Array(8).fill(0)]})
const HEAD_COUNT=8
const styles=[0,1,2].map(initial),storeKey='finger.stage.looks.8'
try{
 const data=JSON.parse(localStorage.getItem(storeKey))
 if(data&&[0,1,2].includes(data.skin)&&data.styles.length===3&&data.styles.every(x=>[0,1,2].includes(x.suit)&&Number.isInteger(x.head)&&x.head>=0&&x.head<HEAD_COUNT&&x.shape.length===12&&x.shape.every(n=>Number.isFinite(n)&&abs(n)<=100))){
 skin=data.skin;styles.splice(0,3,...data.styles)
 }
}catch{}
function saveLooks(){try{localStorage.setItem(storeKey,JSON.stringify({skin,styles}))}catch{}}
const sphereGeo=new T.SphereGeometry(1,32,20),coneGeo=new T.ConeGeometry(1,2,24),boxGeo=new T.BoxGeometry(1,1,1),cylGeo=new T.CylinderGeometry(1,1,1,24),torusGeo=new T.TorusGeometry(1,.14,10,28),materials=new Map()
function piece(parent,color,x,y,z,w,h,d,geo=sphereGeo){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.45,metalness:.12}))
 const obj=new T.Mesh(geo,materials.get(color));obj.position.set(x,y,z);obj.scale.set(w,h,d);parent.add(obj);return obj
}
function facePlane(parent,w,h,x,y,z,draw){
 const cv=document.createElement('canvas');cv.width=256;cv.height=Math.round(256*h/w)
 draw(cv.getContext('2d'),cv.width,cv.height)
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true}))
 mesh.position.set(x,y,z);parent.add(mesh);return mesh
}
function makeHead(kind){
 const g=new T.Group(),dark=0x111421,acid=0xdfff16
 if(kind===1){
  const base=0x212233
  piece(g,base,0,.115,0,.322,.29,.295)
  for(const s of [-1,1]){
   piece(g,base,s*.195,.35,0,.131,.17,.108,coneGeo).rotation.z=-s*.25
   piece(g,0xfb778b,s*.198,.357,.058,.077,.107,.046,coneGeo).rotation.z=-s*.25
   piece(g,acid,s*.125,.13,.264,.06,.076,.024)
   piece(g,dark,s*.125,.13,.287,.017,.052,.009)
   piece(g,0xff99b3,s*.164,.046,.241,.037,.013,.012)
   piece(g,0xf5f0e0,s*.031,.019,.29,.032,.008,.009).rotation.z=-s*.44
  }
  piece(g,0xff90ac,0,.057,.294,.026,.018,.012)
 }else if(kind===2){
  piece(g,0xecebe6,0,.115,0,.322,.29,.295)
  piece(g,dark,0,.111,.135,.316,.184,.207)
  for(const s of [-1,1]){
   piece(g,0x53ffdf,s*.112,.107,.328,.024,.064,.012)
   piece(g,0x303140,s*.3,.1,0,.064,.135,.135)
   piece(g,acid,s*.344,.1,0,.04,.085,.085)
  }
  piece(g,dark,0,.434,0,.012,.084,.012)
  piece(g,acid,0,.514,0,.046,.046,.046)
 }else if(kind===3){
  // 冰美式头：半透明冷饮杯 + 深棕美式 + 悬浮冰块 + 穹顶盖 + 绿吸管 + 死鱼眼
  const coffee=new T.Mesh(new T.CylinderGeometry(.255,.175,.41,24),new T.MeshStandardMaterial({color:0x4a2512,roughness:.24,metalness:.06}))
  coffee.position.set(0,.12,0);g.add(coffee)
  const iceMat=new T.MeshStandardMaterial({color:0xe5f8ff,roughness:.12,transparent:true,opacity:.86})
  for(const [ix,iy,iz,r] of [[-.09,.31,.06,.3],[.09,.30,-.03,.8],[0,.32,.09,1.2]]){
   const cube=new T.Mesh(boxGeo,iceMat);cube.scale.set(.095,.085,.095);cube.position.set(ix,iy,iz);cube.rotation.set(r,r*.7,.2);g.add(cube)
  }
  const cupMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.15,transparent:true,opacity:.34,depthWrite:false})
  const cup=new T.Mesh(new T.CylinderGeometry(.285,.20,.48,24,1,true),cupMat);cup.position.set(0,.15,0);g.add(cup)
  const rim=new T.Mesh(torusGeo,cupMat);rim.rotation.x=PI/2;rim.scale.setScalar(.288);rim.position.set(0,.39,0);g.add(rim)
  const lid=new T.Mesh(new T.SphereGeometry(.285,24,14,0,PI*2,0,PI*.5),cupMat);lid.scale.set(1,.62,1);lid.position.set(0,.39,0);g.add(lid)
  const straw=piece(g,0x43e5a6,.035,.52,0,.024,.46,.024,cylGeo);straw.rotation.z=-.24
  facePlane(g,.38,.19,0,.155,.268,(c,w,h)=>{
   for(const cx of [82,174]){
    c.fillStyle='#fff';c.beginPath();c.arc(cx,58,30,0,PI*2);c.fill();c.lineWidth=8;c.strokeStyle='#1f1924';c.stroke()
    c.fillStyle='#1f1924';c.beginPath();c.arc(cx,65,12,0,PI*2);c.fill()
    c.fillStyle='#5c3119';c.fillRect(cx-32,24,64,30);c.beginPath();c.moveTo(cx-32,54);c.lineTo(cx+32,54);c.stroke()
   }
   c.beginPath();c.moveTo(110,104);c.lineTo(146,104);c.lineWidth=9;c.lineCap='round';c.strokeStyle='#1f1924';c.stroke()
  })
 }else if(kind===4){
  // 垃圾袋头：高光褶皱黑垃圾袋 + 顶上两个打结兔耳提手 + 荧光黄抽绳 + 无语大眼贴纸
  const bagMat=new T.MeshStandardMaterial({color:0x17181f,roughness:.22,metalness:.32})
  const bag=new T.Mesh(new T.SphereGeometry(.33,24,18),bagMat);bag.scale.set(1.04,1.02,.96);bag.position.set(0,.12,0);g.add(bag)
  for(const [bx,by,bz,sw,sh] of [[-.22,.02,.15,.13,.15],[.23,.05,.12,.14,.14],[0,-.04,-.20,.2,.14],[-.15,.26,-.12,.14,.12],[.17,.24,-.11,.13,.12]]){
   const fold=new T.Mesh(sphereGeo,bagMat);fold.position.set(bx,by,bz);fold.scale.set(sw,sh,.12);g.add(fold)
  }
  // 打结小兔耳提手
  const knot=new T.Mesh(sphereGeo,bagMat);knot.scale.set(.095,.075,.085);knot.position.set(0,.44,0);g.add(knot)
  for(const s of [-1,1]){
   const ear=new T.Mesh(coneGeo,bagMat);ear.scale.set(.08,.16,.055);ear.position.set(s*.105,.54,0);ear.rotation.z=-s*.42;g.add(ear)
  }
  const tie=piece(g,acid,0,-.12,0,.22,.22,.22,torusGeo);tie.rotation.x=PI/2
  facePlane(g,.36,.20,0,.135,.326,(c)=>{
   c.fillStyle='#e3ff4f';c.fillRect(46,18,164,96);c.strokeStyle='#14151a';c.lineWidth=7;c.strokeRect(46,18,164,96)
   for(const cx of [96,160]){
    c.fillStyle='#fff';c.beginPath();c.arc(cx,58,18,0,PI*2);c.fill();c.lineWidth=5;c.stroke()
    c.fillStyle='#14151a';c.beginPath();c.arc(cx+(cx<128?5:-5),58,7,0,PI*2);c.fill()
   }
   c.fillStyle='#14151a';c.font='900 22px Microsoft YaHei,sans-serif';c.textAlign='center';c.fillText('可回收显眼包',128,103)
  })
 }else if(kind===5){
  // 墨镜头：潮酷明黄潮玩圆头 + 超大黑框荧光边墨镜 + 拽笑
  piece(g,0xffd83b,0,.12,0,.318,.295,.298)
  const glassMat=new T.MeshStandardMaterial({color:0x0f1016,roughness:.10,metalness:.55})
  for(const s of [-1,1]){
   const lens=new T.Mesh(boxGeo,glassMat);lens.scale.set(.245,.135,.05);lens.position.set(s*.142,.155,.278);g.add(lens)
   piece(g,acid,s*.142,.225,.285,.25,.018,.04,boxGeo)
   const arm=new T.Mesh(boxGeo,glassMat);arm.scale.set(.03,.032,.26);arm.position.set(s*.295,.165,.14);g.add(arm)
  }
  const bridge=new T.Mesh(boxGeo,glassMat);bridge.scale.set(.09,.036,.045);bridge.position.set(0,.185,.278);g.add(bridge)
  facePlane(g,.24,.12,0,.025,.296,(c)=>{
   c.strokeStyle='#1c1720';c.lineWidth=11;c.lineCap='round'
   c.beginPath();c.moveTo(58,48);c.quadraticCurveTo(132,96,198,38);c.stroke()
  })
 }else if(kind===6){
  // 自信纸箱头：瓦楞纸箱 + 胶带 + 马克笔手绘自信狂笑
  const sideMat=new T.MeshStandardMaterial({color:0xc99a69,roughness:.84})
  const cv=document.createElement('canvas');cv.width=cv.height=256
  const c=cv.getContext('2d')
  c.fillStyle='#d4a676';c.fillRect(0,0,256,256)
  c.fillStyle='rgba(235,208,168,.75)';c.fillRect(106,0,44,48)
  c.strokeStyle='#1d1922';c.fillStyle='#1d1922';c.lineWidth=11;c.lineCap='round'
  c.beginPath();c.moveTo(38,88);c.lineTo(106,108);c.stroke()
  c.beginPath();c.moveTo(218,88);c.lineTo(150,108);c.stroke()
  for(const cx of [78,178]){
   c.fillStyle='#fff';c.beginPath();c.ellipse(cx,132,28,18,0,0,PI*2);c.fill();c.stroke()
   c.fillStyle='#1d1922';c.beginPath();c.arc(cx+5,132,9,0,PI*2);c.fill()
  }
  c.beginPath();c.moveTo(92,194);c.quadraticCurveTo(132,216,172,182);c.stroke()
  const frontTex=new T.CanvasTexture(cv);frontTex.colorSpace=T.SRGBColorSpace
  const box=new T.Mesh(new T.BoxGeometry(.56,.52,.52),[sideMat,sideMat,sideMat,sideMat,new T.MeshStandardMaterial({map:frontTex,roughness:.82}),sideMat])
  box.position.set(0,.16,0);g.add(box)
 }else{
  // 发芽土豆头：圆润金黄大土豆 + 麻点 + 头顶两片翠绿嫩芽 + 拽拽眯眯眼
  piece(g,0xdfb068,0,.15,0,.31,.355,.295)
  for(const [fx,fy,fz] of [[-.19,.24,.18],[.20,.05,.18],[-.16,-.02,.21],[.15,.30,.15]])piece(g,0xa67437,fx,fy,fz,.026,.02,.014)
  piece(g,0x5ad647,0,.54,0,.022,.12,.022,cylGeo)
  for(const s of [-1,1]){
   const leaf=piece(g,0x67df50,s*.105,.60,0,.11,.048,.062);leaf.rotation.z=s*.45
  }
  facePlane(g,.36,.18,0,.16,.298,(c)=>{
   c.strokeStyle='#271d18';c.fillStyle='#271d18';c.lineWidth=10;c.lineCap='round'
   c.beginPath();c.moveTo(52,50);c.lineTo(102,56);c.stroke();c.beginPath();c.arc(80,66,8,0,PI*2);c.fill()
   c.beginPath();c.moveTo(154,56);c.lineTo(204,50);c.stroke();c.beginPath();c.arc(176,66,8,0,PI*2);c.fill()
   c.beginPath();c.arc(128,88,18,.12*PI,.86*PI);c.stroke()
  })
 }
 return g
}
for(const t of troupe){
 t.heads=[null,...Array.from({length:HEAD_COUNT-1},(_,k)=>makeHead(k+1))]
 t.root.add(...t.heads.slice(1))
 t.mesh.geometry=geometry.clone()
 t.mesh.frustumCulled=false
}
const thumbnails=['#783851','#2367eb','#ff6424'].map((c,i)=>{
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 80"><path d="M38 5L14 14 2 56 17 62 28 37 26 74H74L72 37 83 62 98 56 86 14 62 5Z" fill="'+(i===2?'#ece3d4':c)+'" stroke="#16171b" stroke-width="3"/>'+[
 '<path d="M36 4L50 23 64 4M50 23V73M27 67H73" fill="none" stroke="#fcdbb2" stroke-width="4"/>',
 '<path d="M36 4L50 19 64 4M8 36L22 42M78 42L92 36M26 64H74" fill="none" stroke="white" stroke-width="4"/><text x="50" y="54" font-size="29" font-weight="900" text-anchor="middle" fill="white">07</text>',
 '<rect x="23" y="6" width="54" height="55" rx="9" fill="'+c+'"/><path d="M50 6V61M23 23H77M23 41H77" stroke="#54250b" stroke-width="3"/><rect x="33" width="34" height="13" rx="5" fill="'+c+'"/>'][i]+'</svg>'
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
})
// Garment coordinates stay in the reference T-pose through every dance pose.
const jerseyInk=document.createElement('canvas');jerseyInk.width=jerseyInk.height=256
const pen=jerseyInk.getContext('2d');pen.font='italic 1000 175px Arial';pen.textAlign='center';pen.fillStyle='#fff';pen.fillText('07',128,190)
const numberMap=new T.CanvasTexture(jerseyInk)
for(const t of troupe){
 const m=t.mesh.material
 t.mode={value:0}
 t.mesh.geometry.setAttribute('tailor',geometry.attributes.position)
 m.onBeforeCompile=shader=>{
 shader.uniforms.lookMode=t.mode;shader.uniforms.numeral={value:numberMap}
 shader.vertexShader='attribute vec3 tailor; varying vec3 garment;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n garment=tailor;')
 shader.fragmentShader='varying vec3 garment; uniform float lookMode; uniform sampler2D numeral;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 float x=abs(garment.x),y=garment.y,z=garment.z;
 bool sleeve=x>.34 && y>2.18;
 vec3 ink=vec3(.014,.019,.035), cream=vec3(.92,.87,.75);
 if(lookMode>.5 && y>.21 && y<2.55 && x<.87){
 vec3 cloth=ink;
 if(y<1.69){
  cloth=lookMode<1.5?vec3(.035,.053,.105):vec3(.075,.055,.052);
  if(x>.31&&lookMode<1.5)cloth=cream;
  if(y<.29)cloth=ink;
 }else if(lookMode<1.5){
  cloth=vec3(.018,.102,.74);
  if(sleeve&&x>.58)cloth=ink;
  if((sleeve&&((x>.49&&x<.518)||(x>.544&&x<.567)))|| (y>1.736&&y<1.77)||(!sleeve&&x>.246&&y<2.29))cloth=cream;
  if(y>2.37+abs(garment.x)*.84)cloth=y>2.405+x*.84?ink:cream;
  vec2 uvN=vec2(garment.x/.44+.5,(y-1.925)/.43);
  if(z>.055&&x<.22&&y>1.925&&y<2.355)cloth=mix(cloth,cream,texture2D(numeral,uvN).a);
 }else{
  cloth=cream;
  if(!sleeve&&y>1.888){
   cloth=vec3(.98,.138,.016);
   float seam=abs(sin((y-1.89)*20.));
   cloth*=.48+.52*smoothstep(.0,.42,seam);
   if(x<.019&&z>0. || y<1.926)cloth=ink;
   if(garment.x>.085&&garment.x<.20&&y>2.27&&y<2.33&&z>.06)cloth=ink;
  }
  if(sleeve&&x>.77)cloth=ink;
 }
 float shade=clamp(.8+dot(diffuseColor.rgb,vec3(.52)),.8,1.28);
 diffuseColor.rgb=cloth*shade;
 }
 `)
 }
}
const armRatio=a=>1+a[4]*(a[4]>0?.007:.0049)
const fun=[
 ['长臂猿',[8,60,-24,4,100,5,-8]],
 ['小霸王',[98,66,28,-92,-72,56,46]],
 ['筷子精',[-38,-24,-42,100,28,-90,-67]],
 ['气球侠',[35,18,65,-44,-32,52,100]],
 ['灯笼腿',[-12,10,-28,-22,0,100,15]],
 ['快乐土豆',[83,12,61,-96,-43,26,85,26,-70,40,0,68]],
 ['举铁达人',[-29,90,-44,0,12,-15,12,100,18,-25,40,0]],
 ['大脚队长',[22,20,-10,-34,0,5,0,-18,8,8,60,100]],
 ['五五开',[32,-15,5,-88,-18,10,4,0,100,0,0,15]],
 ['弹簧人',[-10,-26,-40,96,62,-28,-20,0,-86,0,80,48]]
]
fun.forEach(([,a])=>{while(a.length<12)a.push(0)})
const historyBody=[null,null,null]
function remember(){historyBody[skin]=styles[skin].shape.slice();$('undo').disabled=false;$('undo').textContent='撤回'}
function dress(j){
 const t=troupe[j],s=styles[j],attr=t.mesh.geometry.attributes.position,raw=geometry.attributes.position
 t.mode.value=s.suit
 t.heads.slice(1).forEach((o,k)=>o.visible=k+1===s.head)
 for(let i=0;i<raw.count;i++){
 let x=raw.getX(i),y=raw.getY(i),z=raw.getZ(i),u=abs(x)
 const waist=smooth((y-1.32)/.41)*smooth((2.32-y)/.35),chest=smooth((y-2.03)/.35)*smooth((2.61-y)/.16)*smooth((.49-u)/.26)
 const cut=s.head?smooth((y-2.56)/.09):0
 let width=1+.0042*s.shape[2]*waist+.0018*s.shape[1]*chest
 const sleeve=smooth((u-.3)/.13)*smooth((y-2.2)/.09)
 const trunk=smooth((y-1.64)/.11)*smooth((2.59-y)/.09)*(1-sleeve)
 let puff=0,arm=1
 if(s.suit===1){
 puff=trunk*(.09+.19*smooth((2.26-y)/.56))
 arm+=sleeve*(.45-.64*smooth((u-.545)/.07))*smooth((.91-u)/.1)
 }else if(s.suit===2){
 puff=trunk*smooth((y-1.84)/.09)*(.19+.16*abs(sin((y-1.89)*20)))
 arm-=.19*sleeve*smooth((.9-u)/.1)
 }
 const build=s.shape[6]/100, bulk=s.shape[5]/100
 const core=smooth((y-1.23)/.52)*smooth((2.61-y)/.26)*smooth((.55-u)/.23)
 const belly=build*core*(build>0?.65:.32)
 width=clamp(width+belly,.46,2.02)+puff
 arm*=1+clamp(build*.32+s.shape[7]*.0065,-.53,.87)*sleeve*smooth((1.07-u)/.22)
 width+=s.shape[9]*.002*smooth((y-1.19)/.25)*smooth((1.85-y)/.22)
 const taper=smooth((y-.15)/.33)*smooth((1.52-y)/.38)
 const girth=clamp(bulk*(bulk>0?.80:.47)+build*.24,-.65,.97)*taper
 if(taper>0){
  const axis=.167*clamp(x/.105,-1,1)
  x+=((x-axis)+max(0,girth)*0.085*clamp(x/.105,-1,1))*girth
  z*=1+girth
 }
 z+=max(0,build)*waist*.082
 
 let depth=1+.67*(width-1)+puff*.24
 if(y<1.57&&s.suit===1){let a=.15*smooth((1.57-y)/.3)*smooth((y-.19)/.16);x+=(x-Math.sign(x)*.16)*a;depth+=a}
 const pivot=2.42-.08*u
 attr.setXYZ(i,x*width*(1-cut),mix(pivot+(y-pivot)*arm,2.705,cut),((z+.055)*arm-.055)*depth*(1-cut))
 }
 attr.needsUpdate=true
}
function fitBody(s){return 1/(1+max(0,s.shape[3])*.00155+(s.head?.095:0)+max(0,s.shape[0])*.0012+max(0,s.shape[8])*.001)}
function shapeDancer(j,pick){
 const t=troupe[j],s=styles[j],b=t.b,h=b[B.head],k=1+s.shape[0]*(s.shape[0]>0?.008:.004)
 const leg=s.shape[3]*.0036
 for(const side of ['R','L']){
 b[B['arm'+side]].scale.x=armRatio(s.shape)
 b[B['forearm'+side]].scale.x=armRatio(s.shape)
 b[B['thigh'+side]].scale.y=1+leg
 b[B['shin'+side]].scale.y=1+leg
 }
 for(const bone of handSet)b[bone].scale.setScalar(1+s.shape[10]*.006)
 for(const side of ['R','L'])b[B['shoe'+side]].scale.set(1+s.shape[11]*.004,1,1+s.shape[11]*.006)
 h.scale.setScalar(s.head?1:k)
 if(s.head){let o=t.heads[s.head];o.position.copy(h.position);o.quaternion.copy(h.quaternion);o.scale.setScalar(k);o.position.y+=(k-1)*.12}
}

const options=[['阿澈','夜猫','电波'],['原生','夜猫','电波','冰美式','垃圾袋','墨镜头','自信纸箱','发芽土豆'],['复古夹克','街球队服','短款棉马甲']]
const headIcons=['✦','▲','◉','🧋','🛍','🕶','📦','🥔']
const handSet=model.bones.flatMap((o,i)=>o.name.includes('Hand')?[i]:[])
const parts=['头身','肩宽','腰围','腿长','臂长','腿粗','胖瘦','臂粗','身长','胯宽','手掌','脚掌'],labels=[['小','大'],['窄','宽'],['细','宽'],['短','长'],['短','长'],['细','粗'],['瘦','胖'],['细','粗'],['短','长'],['窄','宽'],['小','大'],['小','大']]
function buttons(parent,list,action){list.forEach((name,i)=>{const e=document.createElement('button');e.textContent=name;e.addEventListener('click',()=>action(i));parent.append(e)})}
function rebuildChoices(){
 const box=$('choices');box.replaceChildren()
 const list=options[tab]||[]
 list.forEach((name,i)=>{
  const e=document.createElement('button')
  e.dataset.kind=tab
  if(tab===2){const img=document.createElement('img');img.src=thumbnails[i];img.alt='';e.append(img)}
  if(tab===1){const ic=document.createElement('i');ic.className='head-ico';ic.textContent=headIcons[i]||'✦';e.append(ic)}
  e.append(document.createTextNode(name))
  e.addEventListener('click',()=>{
   if(tab===0){turn(mod(i-skin+1)-1);return}
   const s=styles[skin]
   if(tab===1)s.head=i
   if(tab===2)s.suit=i
   apply()
  })
  box.append(e)
 })
}
buttons($('combos'),fun.map(x=>x[0]),i=>{
 remember();styles[skin].shape=fun[i][1].slice();apply()
})
click('undo',()=>{if(historyBody[skin]){const old=historyBody[skin];remember();styles[skin].shape=old;apply()}})
buttons($('parts'),parts,i=>{part=i;refresh()})
function selectButton(el,i){Array.from(el.children).forEach((e,j)=>e.setAttribute('aria-pressed',String(i===j)))}
function meter(){
 const val=styles[skin].shape[part]
 const which=fun.findIndex(x=>x[1].every((v,i)=>v===styles[skin].shape[i]))
 selectButton($('combos'),which)
 $('undo').disabled=!historyBody[skin]
 $('random').textContent=tab===3?'随机身形':'随机搭配'
 $('amount').textContent=parts[part]+'  '+(val>0?'+':'')+val
 $('slider').value=val
 $('slider').setAttribute('aria-label',parts[part])
 $('slider').setAttribute('aria-valuetext',String(val))
}
let renderedTab=-1
function refresh(){
 meter()
 $('amount').hidden=tab!==3
 $('revert').hidden=tab!==3
 $('resetLook').textContent=tab===3?'重置身形':tab===2?'原装':'还原'

 const s=styles[skin]
 $('look').textContent=options[0][skin]+'　/　'+options[1][s.head]+' · '+options[2][s.suit]
 $('demoLook').textContent=previewing?'停止':'试跳'
 $('tryBar').hidden=!previewing||isQuiet()
 selectButton($('tabs'),tab);selectButton($('parts'),part)
 $('choices').hidden=tab===3;$('custom').hidden=tab!==3
 if(tab!==3){
  if(renderedTab!==tab){rebuildChoices();renderedTab=tab}
  selectButton($('choices'),[skin,s.head,s.suit][tab])
 }
 $('slider').value=s.shape[part];$('low').textContent=labels[part][0];$('high').textContent=labels[part][1]
 $('tip').textContent=['左右滑动切换角色','8 款有梗头套，全程跟随舞步','换装保留身形',''][tab]
 $('undo').hidden=tab!==3
}
function setTab(i){tab=i;spin=drag=0;app.dataset.tab=i;refresh()}
function apply(){dress(skin);refresh();saveLooks()}
Array.from($('tabs').children).forEach((el,i)=>el.addEventListener('click',()=>setTab(i)))
click('tryLeft',()=>tryCue('left'))
click('tryRight',()=>tryCue('right'))
click('tryGag',()=>tryCue('miss'))
click('demoLook',()=>{resetAct();$('tryGag').textContent='失误';previewing=!previewing;epoch=performance.now();refresh()})
click('resetLook',()=>{
 if(tab===3){remember();styles[skin].shape=parts.map(()=>0)}
 else if(tab===2)styles[skin].suit=initial(skin).suit
 else if(tab===1)styles[skin].head=initial(skin).head
 else styles[skin]=initial(skin)
 apply()
})
click('revert',()=>{remember();styles[skin].shape[part]=0;apply()})
click('random',()=>{remember();if(tab===3){styles[skin].shape=parts.map(()=>Math.round(Math.random()*200-100));apply();return}styles[skin]={head:(styles[skin].head+1+Math.floor(Math.random()*(HEAD_COUNT-1)))%HEAD_COUNT,suit:Math.floor(Math.random()*3),shape:parts.map(()=>Math.round(Math.random()*150-75))};apply()})
$('slider').addEventListener('pointerdown',remember)
$('slider').addEventListener('keydown',e=>{if(!e.repeat)remember()})
$('slider').addEventListener('input',e=>{styles[skin].shape[part]=+e.target.value;dress(skin);meter();saveLooks()})
let pinch=null
$('turn').addEventListener('pointerdown',e=>{
 if(tab!==3||pinch)return
 previewing=false;$('tryBar').hidden=true
 const r=app.getBoundingClientRect(),y=(e.clientY-r.top)/r.height
 const h=troupe[skin],ys=[B.Neck,B.chest,B.hips].map(i=>.535-h.b[i].position.y*h.root.scale.y/2)
 remember()
 const edge=abs((e.clientX-r.left)/r.width-.5)
 if(y<ys[0])part=0
 else if(edge>.145&&y>ys[1]&&y<ys[2]+.09)part=4
 else if(y<ys[1]+.015)part=1
 else if(y<ys[2])part=part===6?6:2
 else part=part===5?5:3
 pinch={id:e.pointerId,x:e.clientX,y:e.clientY,start:styles[skin].shape[part],side:e.clientX<r.left+r.width/2?-1:1}
 $('turn').setPointerCapture(e.pointerId);refresh()
})
$('turn').addEventListener('pointermove',e=>{
 if(!pinch||pinch.id!==e.pointerId)return
 const dist=part===4?e.clientY-pinch.y:part===3?pinch.y-e.clientY:(e.clientX-pinch.x)*pinch.side
 styles[skin].shape[part]=Math.round(clamp(pinch.start+dist/app.clientWidth*600,-100,100))
 dress(skin);meter()
})
for(let ev of ['pointerup','pointercancel','lostpointercapture'])$('turn').addEventListener(ev,e=>{if(pinch?.id===e.pointerId){pinch=null;saveLooks()}})
styles.forEach((_,j)=>dress(j))
change('home');requestAnimationFrame(frame)
