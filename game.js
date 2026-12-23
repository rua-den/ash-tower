window.addEventListener("error",e=>console.error(e.error?.stack))
import * as T from './three.js'
import {software} from './software.js'
const $=s=>document.querySelector(s),C=$('canvas'),gpu=C.getContext('webgl2',{antialias:true}),R=gpu?new T.WebGLRenderer({canvas:C,context:gpu}):software(C),S=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.04,200)
const {sin,cos,PI,abs,hypot,min,max,atan2,random:r}=Math,V=T.Vector3,clamp=(x,a,b)=>max(a,min(b,x)),mix=T.MathUtils.lerp
onresize=()=>{R.setPixelRatio(min(devicePixelRatio,1.65,Math.sqrt(2400000/(innerWidth*innerHeight))));R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};onresize()
S.background=new T.Color(0x29434c)
const sky=new T.Mesh(new T.SphereGeometry(130,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{tex:{value:new T.TextureLoader().load('sky.png')}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v;uniform sampler2D tex;void main(){
vec3 d=normalize(v);float a=atan(d.x,-d.z),b=abs(a),h=d.y/length(d.xz);
float u=b<.88?.5+.4*tan(a):.5+sign(a)*(.484-.25*sin((b-.88)*3.2)*sin((b-.88)*3.2));
float y=.44+.96*h/max(.86,cos(a));
vec3 c=texture2D(tex,vec2(u,clamp(y,.004,.996))).rgb;
c=mix(c,vec3(.035,.114,.15),smoothstep(.72,1.08,b)*.46+smoothstep(2.85,3.15,b)*.54);
c=mix(c,vec3(.055,.112,.14),smoothstep(.97,1.25,y)+(1.-smoothstep(-.19,.01,y)));gl_FragColor=vec4(c,1.);}`}))
sky.renderOrder=-5;S.add(sky)
S.add(new T.HemisphereLight(0xfff1dd,0x869ab1,1.55))
let sun=new T.DirectionalLight(0xffcc85,3.3);sun.position.set(5,6,-10);S.add(sun)
S.fog=new T.FogExp2(0x59727a,.018)
function add(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
const g=(p,...a)=>add(p,new T.Group(),...a),mats={},box=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(1,1),tube=new T.CylinderGeometry(.5,.5,1,14),tip=new T.ConeGeometry(.5,1,6)
function mesh(p,geo,c,x,y,z,w=1,h=1,d=1){let mat=c.isMaterial?c:mats[c]??=new T.MeshStandardMaterial({color:c,flatShading:true});let o=add(p,new T.Mesh(geo,mat),x,y,z);o.scale.set(w,h,d);return o}
const B=(p,...a)=>mesh(p,box,...a),E=(p,...a)=>mesh(p,ball,...a),Y=(p,...a)=>mesh(p,tube,...a),lit=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide})
const orange=lit(0xff7624),gold=lit(0xffde91),red=lit(0xff3321),iron=0x273338,black=0x11161c,brass=0xb17a41
function tex(size,fn){let c=document.createElement('canvas');c.width=c.height=size;fn(c.getContext('2d'),size);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
let cement=tex(1024,(q,n)=>{q.fillStyle='#4a5254';q.fillRect(0,0,n,n);for(let j=0;j<85000;j++){q.fillStyle=r()>.48?'#14161820':'#c7c0ac18';let a=r()**9*16+1;q.fillRect(r()*n,r()*n,a,a*.46)}for(let i=0;i<4;i++)for(let j=0;j<4;j++){q.strokeStyle='#222927';q.lineWidth=2;q.strokeRect(256*i,256*j,256,256);q.strokeStyle='#999991';q.lineWidth=1;q.strokeRect(256*i+3,256*j+3,253,253)}for(let i=0;i<44;i++){let x=r()*n,y=r()*n;q.strokeStyle='#171f2177';q.beginPath();q.moveTo(x,y);for(let k=0;k<10;k++)q.lineTo(x+=r()*15,y+=r()*23-12);q.stroke()}})
cement.wrapS=cement.wrapT=T.RepeatWrapping;cement.repeat.set(4,4);cement.anisotropy=8
const roof=new T.MeshStandardMaterial({map:cement,roughness:.74})
B(S,roof,0,-.25,0,24,.5,24)
for(let i of [-1,1]){
B(S,roof,0,.13,i*12,24,.26,.26);B(S,roof,i*12,.13,0,.26,.26,24)
for(let j=-11;j<=11;j+=2){B(S,0xb88949,j,.004,11.43*i,1.35,.008,.074);B(S,0xb88949,11.43*i,.004,j,.074,.008,1.35)}
let tower=g(S,i*11,0,i*10);tower.name="tank"
for(let k of [-1,1])for(let j of [-1,1])B(tower,iron,k*.74,.7,j*.74,.09,1.4,.09)
Y(tower,0x697879,0,2.45,0,2.08,2.55,2.08)
for(let k=0;k<8;k++)Y(tower,iron,0,1.23+k*.35,0,2.14,.048,2.14)
Y(tower,iron,0,3.8,0,.68,.16,.68)
let pole=g(S,i*7.4,0,-11.78);Y(pole,iron,0,2,0,.053,4,.053);for(let j=0;j<5;j++)B(pole,iron,.1,3.1+j*.2,0,1.45-j*.17,.029,.04).rotation.z=.14
for(let j=0;j<3;j++){
let curve=new T.QuadraticBezierCurve3(new V(i*7.4,2.9+j*.13,-11.78),new V(i*12,.3,-11.8-j*.3),new V(i*16,4,-10));mesh(S,new T.TubeGeometry(curve,16,.016,4),black,0,0,0)}
}
for(let i=0;i<65;i++){let a=r()*6.28,d=19+r()*24,h=-3-r()*9+(cos(a)<.6?r()*15:0),b=g(S,sin(a)*d,h,-cos(a)*d);B(b,0x27393f,0,-10,0,4,20,4);B(b,iron,0,0,0,4.3,.2,4.3);for(let j=0;j<6;j++)B(b,j%4?black:gold,0,-1-j*2,0,4.04,.42,4.04)}
let shadow=new T.MeshBasicMaterial({map:tex(128,(q)=>{let t=q.createRadialGradient(64,64,0,64,64,64);t.addColorStop(0,'#000d');t.addColorStop(1,'#0000');q.fillStyle=t;q.fillRect(0,0,128,128)}),transparent:true,depthWrite:false})
function actor(z,x,l){
const bones=[]
function bone(parent,name,x=0,y=0,z=0){
  const joint=add(parent,new T.Bone(),x,y,z)
  joint.name=name
  bones.push(joint)
  return joint
}
let root=g(S,x,0,l),body=bone(root,'Hips',0,.93),ch=bone(body,'Spine'),neck=bone(ch,'Neck',0,.58),head=bone(neck,'Head',0,.12),skin=z?0x819380:0xbf8160,coat=z?[0x684036,0x506358,0x545058][z%3]:0x243141,pants=z?0x302d30:0x19242c
let sh=mesh(root,new T.PlaneGeometry(),shadow,-.2,.012,.35,1.22,2.25,1);sh.rotation.order='YXZ';sh.rotation.set(-PI/2,-.46,0)
E(ch,coat,0,.31,0,.285,.39,.175);B(ch,coat,0,.12,0,.414,.26,.29);Y(ch,black,0,.025,0,.49,.092,.35)
Y(ch,skin,0,.59,0,.17,.19,.15);E(head,skin,0,.05,0,.15,.19,.148);B(head,skin,0,-.028,-.043,.199,.151,.18)
let arms=[],legs=[],sword
for(let s of [-1,1]){
B(head,black,s*.063,.038,-.133,.102,.045,.044).rotation.z=-s*.27
B(head,z?red:black,s*.066,.032,-.16,.055,.019,.008)
let side=s>0?'R':'L',thigh=bone(body,'Thigh.'+side,.126*s),knee=bone(thigh,'Shin.'+side,0,-.425),foot=bone(knee,'Foot.'+side,0,-.421)
Y(thigh,pants,0,-.215,0,.202,.435,.219);E(thigh,pants,0,-.19,0,.123,.257,.127);B(thigh,coat,s*.094,-.24,0,.05,.166,.18)
E(knee,pants,0,-.14,0,.096,.245,.103);Y(knee,black,0,-.305,0,.17,.195,.18);E(foot,black,0,0,-.041,.097,.085,.162);B(foot,0x403831,0,-.057,-.041,.177,.043,.29)
B(knee,iron,0,0,-.077,.148,.164,.086);legs.push({thigh,knee,foot})
let arm=bone(ch,'UpperArm.'+side,.282*s,.47),el=bone(arm,'Forearm.'+side,0,-.319),hand=bone(el,'Hand.'+side,0,-.31);arms.push({arm,el,hand})
E(arm,coat,0,-.1,0,.117,.21,.129);Y(arm,coat,0,-.205,0,.19,.234,.199);Y(arm,z?0x473336:black,0,-.262,0,.205,.072,.214)
E(el,skin,0,-.132,0,.079,.191,.083);Y(el,z?skin:black,0,-.241,0,.14,.114,.15);E(hand,z?skin:black,0,-.016,0,.076,.103,.081)
if(!z&&s===1){sword=bone(hand,"Sword");Y(sword,black,0,0,0,.055,.38,.055);B(sword,brass,0,.16,0,.29,.047,.08);B(sword,0xc0d0d6,0,.71,0,.091,1.06,.042);B(sword,gold,.049,.73,0,.012,1.08,.044);B(sword,iron,-.024,.71,0,.028,1.08,.046);mesh(sword,tip,0xd6dce0,0,1.31,0,.105,.15,.045)}
}
let tails=[]
if(z){
B(head,0x362123,0,-.057,-.14,.136,.069,.035);for(let i=0;i<7;i++)E(ch,0x552524,r()*.33-.16,r()*.43+.1,-.148,.043,.079,.032)
for(let i=0;i<5;i++)mesh(ch,tip,i%2?red:0x762d22,.17-i*.08,.55+i*.033,.121,.103,.29,.097).rotation.x=.8
}else{
E(head,black,0,.125,.022,.186,.176,.184)
for(let j=0;j<36;j++){let a=j*2.4,o=mesh(head,tip,j%3?black:0x242326,.138*sin(a),.122+r()*.135,.143*cos(a),.109,.224,.118);o.rotation.x=cos(a)*.92+.36;o.rotation.z=-sin(a)*.96-.35}
for(let i=0;i<3;i++)Y(ch,i===1?0xe95110:0xb22e08,0,.527+i*.047,0,.478-i*.034,.091,.406).rotation.z=(i-1)*.13
for(let j=0;j<2;j++){let tail=g(ch,.09,.58,.17);for(let i=0;i<11;i++){let joint=g(tail,i?.093:0,0,0);B(joint,j?0xd73906:0xff6012,.047,0,0,.112,(j?.071:.117)*(1-i*.044),.033);tails.push(joint);tail=joint}}
for(let s of [-1,1])B(ch,0x503929,s*.166,.34,.101,.061,.45,.203).rotation.z=-s*.16
let bag=g(ch,-.028,.266,.213);bag.rotation.z=.09;B(bag,0x422f23,0,0,0,.4,.419,.191);B(bag,0x775439,0,.091,.08,.431,.188,.094);B(bag,0x65452e,0,-.109,.106,.339,.135,.084)
for(let s of [-1,1]){B(bag,0x2e2119,.126*s,.049,.138,.037,.28,.032);B(bag,brass,.126*s,.014,.155,.052,.045,.018)}
B(bag,0xd3b989,0,.119,.136,.126,.049,.014)
}
root.updateMatrixWorld(true)
const rig=new T.Skeleton(bones)
const previous=bones.map(b=>b.quaternion.clone())
return {rig,previous,gait:0,root,body,ch,neck,head,legs,arms,tails,sword,z,hp:z?3:100,p:root.position,stun:0,wind:0,cd:0,phase:z*2,death:0}
}
const H=actor(0,0,-9),Z=[actor(1,-6,-5),actor(2,7,-1),actor(3,-3,6),actor(4,6,9)],K={},menu=$('section')
let aim=0,yaw=0,pitch=.069,time=0,awake=false,paused=false,over=false,attack=0,heavy=false,combo=1,dodge=0,dx=0,dz=0,shake=0,joyX=0,joyY=0,drag,ctx,mute=false,dirty=0
let arc=mesh(H.root,new T.RingGeometry(1.91,2,48,1,0,3.3),new T.MeshBasicMaterial({color:0xffbf60,side:T.DoubleSide,transparent:true}),0,1,0)
arc.rotation.order='YXZ';arc.rotation.x=-PI/2
const sparks=Array.from({length:50},()=>{let o=E(S,gold,0,-1,0,.024,.024,.024);o.life=0;return o})
const motes=Array.from({length:95},()=>{let o=B(S,r()>.5?orange:gold,r()*30-15,r()*10,r()*32-19,.017,.055,.015);o.rotation.z=-.6;return o})
function audio(){if(!ctx&&window.AudioContext)ctx=new AudioContext();if(ctx?.state==='suspended')ctx.resume()}
function play(f,d,v){if(!ctx||mute)return;let a=ctx.createOscillator(),b=ctx.createGain();a.type='triangle';a.frequency.value=f;a.frequency.exponentialRampToValueAtTime(32,ctx.currentTime+d);b.gain.value=v;b.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+d);a.connect(b).connect(ctx.destination);a.start();a.stop(ctx.currentTime+d)}
function icon(){$('#sound').innerHTML='<svg viewBox="0 0 24 24" width="20" fill="none" stroke="white" stroke-width="1.8"><path d="M3 9H7L12 5V19L7 15H3Z"/><path d="'+(mute?'M16 9L22 15M22 9L16 15':'M15 8Q19 12 15 16M18 5Q25 12 18 19')+'"/></svg>'}icon()
$('#sound').onclick=()=>{audio();mute=!mute;icon();play(500,.14,.25)}
function pause(msg){paused=!!msg;if(paused&&document.pointerLockElement===C)document.exitPointerLock();menu.hidden=!paused;$('h1').textContent=msg;$('#go').hidden=over;drag=null;joyX=joyY=0;$('#stick').style.transform='';for(let k in K)K[k]=false}
$('#pause').onclick=()=>pause('Tạm dừng');$('#go').onclick=()=>{pause('');if(mouseActive)captureMouse()};$('#reset').onclick=()=>location.reload()
onblur=()=>{if(awake&&!paused)pause('Tạm dừng')}
function turn(o,t,k){o.rotation.y+=atan2(sin(t-o.rotation.y),cos(t-o.rotation.y))*k}
function move(){let x=+!!K.KeyD-!!K.KeyA+joyX,z=+!!K.KeyS-!!K.KeyW+joyY,n=max(1,hypot(x,z));return [(x*cos(yaw)+z*sin(yaw))/n,(z*cos(yaw)-x*sin(yaw))/n]}
function action(k){
if(paused||over||attack>0||dodge>0||H.stun>0)return
awake=true;audio()
if(k===0){if(H.cd>0)return;[dx,dz]=move();if(hypot(dx,dz)<.1){dx=-sin(yaw);dz=-cos(yaw)}dodge=.32;H.cd=.76;play(210,.19,.22);return}
heavy=k===2;combo*=-1;attack=heavy?.78:.43;dirty=0;play(heavy?360:580,.26,.2)
let target=Z.filter(a=>a.hp>0&&H.p.distanceTo(a.p)<3.25).sort((a,b)=>H.p.distanceTo(a.p)-H.p.distanceTo(b.p))[0]
aim=target?atan2(H.p.x-target.p.x,H.p.z-target.p.z):yaw
}
onkeydown=e=>{if(e.code==='Escape'&&!over){if(!paused)pause('Tạm dừng');return}if(paused)return;K[e.code]=true;if(e.repeat)return;audio();if(['KeyJ','KeyK','Space'].includes(e.code))action({KeyJ:1,KeyK:2,Space:0}[e.code])}
onkeyup=e=>K[e.code]=false
for(let [i,n] of ['dash','hit','spin'].entries())$('#'+n).onpointerdown=()=>action(i)

let mouseActive=false,locked=false
function captureMouse(){
  mouseActive=true
  try {C.requestPointerLock?.()?.catch(()=>{})} catch {}
}
document.addEventListener('pointerlockchange',()=>{
  const wasLocked=locked
  locked=document.pointerLockElement===C
  if(wasLocked&&!locked&&!paused)pause('Tạm dừng')
})
function look(x,y){yaw-=x;pitch=clamp(pitch-y,-.88,.39)}
document.addEventListener('mousemove',e=>{
  if(!paused&&mouseActive&&(locked||e.target===C))look(e.movementX*.0036,e.movementY*.0031)
})
C.onpointerdown=e=>{
  if(paused)return
  audio()
  if(e.pointerType==='mouse'){
    if(!mouseActive){captureMouse();return}
    if(e.button===0||e.button===2)action(e.button===2?2:1)
    return
  }
  C.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY}
}
C.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  look((e.clientX-drag.x)*5/max(innerWidth,560),(e.clientY-drag.y)*2.1/max(innerHeight,540))
  drag.x=e.clientX;drag.y=e.clientY
}
C.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null}
C.oncontextmenu=e=>e.preventDefault()
const pad=$('#pad');pad.onpointerdown=e=>{audio();pad.setPointerCapture(e.pointerId);pad.onpointermove(e)}
pad.onpointermove=e=>{if(!pad.hasPointerCapture(e.pointerId))return;let b=pad.getBoundingClientRect(),x=e.clientX-b.x-48,y=e.clientY-b.y-48,l=max(32,hypot(x,y));joyX=x/l;joyY=y/l;$('#stick').style.transform='translate('+joyX*32+'px,'+joyY*32+'px)'}
pad.onlostpointercapture=()=>{joyX=joyY=0;$('#stick').style.transform=''}
function damage(a,n,from){
a.hp=max(0,a.hp-n);a.stun=a.z?.36:.16;a.wind=0;shake=a.z?.055:.11;play(a.z?135:93,.33,.52)
let u=a.p.clone().sub(from.p).normalize();a.p.addScaledVector(u,n>1?.84:.32)
for(let o of sparks.filter(o=>o.life<=0).slice(0,14)){o.position.copy(a.p);o.position.y=1;o.vel=new V(r()*7-3.5,r()*6-1,r()*7-3.5);o.life=.18+r()*.22}
if(!a.z)$('#hurt').style.opacity=1
}
function pose(a,d,speed){

const {body,ch,arms,legs,neck,head,z,rig,previous}=a
const follow=1-Math.exp(-13*d)
a.gait=mix(a.gait,speed,follow)
const stride=min(1,a.gait/2.4),run=clamp((a.gait-3)/2.7,0,1)
a.phase+=d*(6.5+stride*3.8+run*2.8)*min(1,a.gait*1.65)
const w=sin(a.phase)*stride,t=sin(time*2.65+z),height=body.position.y
rig.bones.forEach((b,i)=>previous[i].copy(b.quaternion))
body.position.y=.919+.005*t-.046*w*w-.028*run
body.rotation.set(0,w*.066,w*.026)
ch.rotation.set(a.stun>0?.32:z?-.35+t*.08:-.02-a.gait*.046+t*.014,w*.18,-w*.06)
neck.rotation.set(z?.18:-ch.rotation.x*.6,-w*.13,0)
head.rotation.set(z?.09:.02+t*.019,z?0:sin(time*1.3)*.047,z?.24*t:-w*.032)
for(let i=0;i<2;i++){
  let side=i?1:-1,{arm,el,hand}=arms[i],{thigh,knee,foot}=legs[i]
  // Two-link leg IK. The support foot stays on the roof, the other lifts on its return.
  const swing=max(0,cos(a.phase)*side)*stride
  const reach=(.294+run*.123)*w*side
  const drop=body.position.y-.082-(.145+run*.136)*swing
  const bend=Math.acos(clamp((reach*reach+drop*drop-.425**2-.421**2)/(2*.425*.421),-1,1))
  thigh.rotation.x=atan2(reach,drop)+bend*.498
  knee.rotation.x=-bend
  foot.rotation.x=-thigh.rotation.x+bend-swing*.4
  arm.rotation.set(z?1.28+.19*side+t*.24-a.wind*2.8:-side*w*(.5+run*.3)-.16*stride+t*.022,.02,side*(.14+.04*stride))
  el.rotation.x=z?.32:.22+stride*.34+run*.31
  hand.rotation.x=z?-.38:.04*t
}
if(!z){
a.sword.rotation.set(-2.31,0,-.76);arms[1].arm.rotation.x*=.42
a.tails.forEach((o,i)=>{let j=i%11;o.rotation.y=j===0?-.82-speed*.08:-.032*sin(time*5-j*.55);o.rotation.z=.086*cos(time*6-j*.61+i*.04)+(j===0?(i?.01:.24):0)})
arc.visible=attack>0
if(attack>0){let p=1-attack/(heavy?.78:.43),u=clamp((p-.11)*1.7,0,1),q=u*u*(3-2*u)
const blend=min(1,p*8,(1-p)*5)
if(heavy){body.rotation.y=q*PI*2;ch.rotation.y=.26*sin(p*PI*2)}
else ch.rotation.y=combo*(q-.5)*2.96*blend
arms[1].arm.rotation.x=mix(arms[1].arm.rotation.x,1.48+.23*sin(q*PI),blend);arms[1].el.rotation.x=mix(arms[1].el.rotation.x,.06,blend);a.sword.rotation.set(mix(-2.31,-PI,blend),0,mix(-.76,.03,blend));arc.rotation.y=body.rotation.y+ch.rotation.y-(combo>0?3.06:.13);arc.rotation.z=.14;arc.scale.setScalar(heavy?1.32:1);arc.material.opacity=.82*sin(PI*q);arc.position.y=1.1+.32*sin(q*PI)
}
if(dodge>0){let duck=sin(dodge/.32*PI);ch.rotation.x-=.72*duck;body.position.y-=.17*duck;legs[0].thigh.rotation.x+=.81*duck;legs[0].knee.rotation.x-=.78*duck}
}
body.position.y=mix(height,body.position.y,1-Math.exp(-28*d))
const smooth=1-Math.exp(-(attack&&!z?43:26)*d)
rig.bones.forEach((b,i)=>b.quaternion.slerp(previous[i],1-smooth))
}
function bounds(a){let p=a.p;p.x=clamp(p.x,-11.41,11.41);p.z=clamp(p.z,-11.41,11.41);for(let s of [-1,1]){let x=p.x-11*s,z=p.z-10*s,l=hypot(x,z);if(l<1.48){p.x=11*s+x/l*1.48;p.z=10*s+z/l*1.48}}}
function tick(d){
time+=d;let [x,z]=move(),v=hypot(x,z),speed=(K.ShiftLeft?5.7:3.45)
if(v>.1)awake=true;if(attack)turn(H.root,aim,1-Math.exp(-26*d))
if(K.ArrowLeft||K.ArrowRight)yaw+=d*(K.ArrowLeft?2:-2)
if(dodge>0){H.p.x+=dx*d*8;H.p.z+=dz*d*8}
else if(v>.05&&!H.stun){H.p.x+=x*d*speed;H.p.z+=z*d*speed;if(!attack)turn(H.root,atan2(-x,-z),1-Math.exp(-16*d))}
H.stun=max(0,H.stun-d);H.cd-=d;attack=max(0,attack-d);dodge=max(0,dodge-d)
if(attack&&!dirty&&attack<(heavy?.44:.259)){dirty=1;for(let a of Z){let l=H.p.distanceTo(a.p),b=atan2(H.p.x-a.p.x,H.p.z-a.p.z);if(a.hp&&l<(heavy?2.85:2.36)&&(heavy||cos(b-H.root.rotation.y)>.19))damage(a,heavy?2:1,H)}}
pose(H,d,v*speed)
for(let a of Z){
if(!a.hp){a.death+=d;a.body.rotation.x=-min(1.5,a.death*4);a.body.position.y=max(.17,.93-a.death*2);a.root.visible=a.death<2;continue}
let u=H.p.clone().sub(a.p),l=u.length(),s=0;u.normalize();a.stun=max(0,a.stun-d);a.cd-=d
if(awake&&!a.stun){
turn(a.root,atan2(-u.x,-u.z),min(1,6*d))
if(a.wind>0){a.wind-=d;if(a.wind<=0){if(l<1.67&&!dodge&&!H.stun)damage(H,12,a);a.cd=1.3}}
else if(l>1.13){s=1.01+a.z*.104;a.p.addScaledVector(u,s*d)}
else if(a.cd<=0)a.wind=.5
}
if(l<.84)a.p.addScaledVector(u,l-.84)
for(let b of Z)if(b!==a&&b.hp){let delta=a.p.clone().sub(b.p),n=delta.length();if(n<.88)a.p.addScaledVector(delta.normalize(),(.88-n)*.5)}
bounds(a);pose(a,d,s)
}
bounds(H)
for(let o of sparks){o.life-=d;o.visible=o.life>0;if(o.visible&&o.vel){o.vel.y-=10*d;o.position.addScaledVector(o.vel,d)}}
for(let o of motes){o.position.x+=d*.66;o.position.y+=d*.32;if(o.position.x>15)o.position.x=-15;if(o.position.y>10)o.position.y=0}
let remaining=Z.filter(a=>a.hp).length
$('#hp').style.width=H.hp+'%';$('#num').textContent=H.hp;$('#score').textContent='Zombie  '+(4-remaining)+' / 4';$('#hurt').style.opacity=max(0,+$('#hurt').style.opacity-2*d)
$('#note').textContent=!mouseActive&&matchMedia('(pointer:fine)').matches?'Bấm vào sân để điều khiển camera':awake?'':'Xoay lại phía sau để tìm zombie'
if(!H.hp||!remaining){over=true;pause(H.hp?'Đã dọn sạch sân thượng':'Bạn đã gục ngã')}
}
let last=performance.now()
function frame(t){
let d=clamp((t-last)*.001,.0001,.055);last=t
if(!paused){
tick(d)
let dist=cam.aspect<1?4.12:3.66,side=cam.aspect<1?.35:.87
let offset=new V(side,0,dist).applyAxisAngle(new V(0,1,0),yaw)
cam.position.copy(H.p).add(offset);cam.position.y=max(.56,1.32-Math.tan(pitch)*dist+.18)
cam.rotation.order='YXZ';cam.rotation.set(pitch,yaw,0)
shake*=Math.exp(-d*14);cam.position.y+=(r()-.5)*shake;sky.position.copy(cam.position);for(let obj of S.children)if(obj.name==="tank"){let v=obj.position.clone().sub(cam.position),u=H.p.clone().sub(cam.position);v.y=u.y=0;obj.visible=v.addScaledVector(u,-clamp(v.dot(u)/u.lengthSq(),0,1)).length()>1.2}
R.render(S,cam)}
requestAnimationFrame(frame)}
requestAnimationFrame(frame)
