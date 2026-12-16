(()=>{
const $=s=>document.querySelector(s),c=$('canvas'),g=c.getContext('2d'),box=$('main'),
{sin,cos,min,max,hypot,random,PI}=Math,T=2*PI,ink='#130e38',white='#fffaff',gold='#ffda52',
clamp=(x,a,b)=>max(a,min(x,b)),rnd=(a,b)=>a+random()*(b-a);
const ASSETS={
 "catPhoto": "assets/cat.556562f1.webp",
 "hiddenCatPhoto": "assets/cat-hidden.06673943.webp",
 "endPhoto": "assets/end.d8f13581.png",
 "menuPhoto": "assets/menu.75877473.webp",
 "visitorPhoto": "assets/visitor.927de61d.webp",
 "alienPhoto": "assets/alien.83e1e8ad.webp",
 "solarDust": "assets/solar-dust.5a9bd86d.webp",
 "rubyClouds": "assets/ruby-clouds.96e22aa4.webp",
 "corona": "assets/corona.9bf600d9.webp",
 "crimsonWorld": "assets/crimson-world.5dd5caf8.webp",
 "biomeChime": "assets/chime.01324b1d.wav",
 "dogBark": "assets/bark.89391e59.wav",
 "freezeHiss": "assets/hiss.4d74e579.mp3",
 "cloakMeow": "assets/meow.e9bd94b3.mp3",
 "fishMeow": "assets/fish-meow.a2747146.mp3",
 "track4": "assets/track-glitch-cat.f95d708e.mp3",
 "ufoCat": "assets/ufo-cat.3279b22e.mp3",
 "trackKitty": "assets/track-kitty-cat-dance.9a1f4d0c.mp3"
};
// Static screens are repainted only after something changed.
let stale=true;
const refresh=()=>{stale=true};
// Decode pictures ahead of the frame that first shows them.
function warm(...list){
 for(const img of list)if(img&&img.complete&&img.naturalWidth&&img.decode)img.decode().catch(()=>{})
}
function photo(id){
 const img=new Image();
 img.decoding='async';
 img.onload=()=>{warm(img);refresh()};
 img.src=ASSETS[id];
 return img
}
const live=$('#live');
function announce(msg){if(live)live.textContent=msg}
let W,H,k,screenW,view=1,t=0,mode='menu',back,muted=false,audio,best=0,reason='',record=false;
try{
 if(localStorage.spaceCatBestResetMicina01!=='1'){
  localStorage.spaceCatBest='0';
  localStorage.spaceCatBestResetMicina01='1';
 }
 best=+localStorage.spaceCatBest||0
}catch{}
function at(x,y,s,a,f){
 g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);f();g.restore()
}
function paint(p,f,b,w=1){
 if(f){g.fillStyle=f;g.fill(p)}
 if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke(p)}
}
// Parsed outlines are reused. Outlines built from changing numbers use sketch() instead.
const sketch=(d,...a)=>paint(new Path2D(d),...a);
const shapes=new Map();
function path(d,...a){
 let p=shapes.get(d);
 if(!p){
  if(shapes.size>1500)shapes.clear();
  p=new Path2D(d);shapes.set(d,p)
 }
 paint(p,...a)
}
function paintCurrent(f,b,w=1){
 if(f){g.fillStyle=f;g.fill()}
 if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke()}
}
function oval(x,y,r,h,...a){
 g.beginPath();g.ellipse(x,y,r,h,0,0,T);paintCurrent(...a)
}
function rect(x,y,w,h,r,...a){
 g.beginPath();
 if(!r)g.rect(x,y,w,h);
 else if(g.roundRect)g.roundRect(x,y,w,h,r);
 else{
  const d=max(0,min(r,w/2,h/2));
  g.moveTo(x+d,y);g.arcTo(x+w,y,x+w,y+h,d);
  g.arcTo(x+w,y+h,x,y+h,d);g.arcTo(x,y+h,x,y,d);g.arcTo(x,y,x+w,y,d);g.closePath()
 }
 paintCurrent(...a)
}
function grad(y,z,...colors){
 let l=g.createLinearGradient(0,y,0,z);
 colors.forEach((v,i)=>l.addColorStop(i/(colors.length-1),v));return l
}
// Each glow colour is rendered once and then stretched to the requested radius.
const glows=new Map();
function glow(x,y,r,color){
 let s=glows.get(color);
 if(!s){
  s=document.createElement('canvas');s.width=s.height=256;
  const p=s.getContext('2d'),l=p.createRadialGradient(128,128,0,128,128,128);
  l.addColorStop(0,color);l.addColorStop(1,color.slice(0,7)+'00');
  p.fillStyle=l;p.fillRect(0,0,256,256);glows.set(color,s)
 }
 g.drawImage(s,x-r,y-r,2*r,2*r)
}
function star(x,y,r,f){
 at(x,y,r,0,()=>path('M0 -1Q.1 -.1 .8 0Q.1 .1 0 1Q-.1 .1 -.8 0Q-.1 -.1 0 -1',f))
}
const fonts={};
const fontOf=size=>fonts[size]||(fonts[size]='900 '+size+'px "Arial Black","Segoe UI",system-ui,sans-serif');
function text(str,x,y,size,color=white,width=1e4,border=0){
 g.font=fontOf(size);
 g.textAlign='center';g.textBaseline='middle';
 if(border){g.lineWidth=border;g.strokeStyle=ink;g.strokeText(str,x,y,width)}
 g.fillStyle=color;g.fillText(str,x,y,width)
}
const regions=['Mléčná dráha','Sluneční opar','Rudá mlhovina'],tones=['#b5cdff','#ff8838','#ff365f'];
const CLASSIC=0,SUN=1,RED=2;
const BIOME_SECONDS=20,METEOR_GROWTH=1.20,ASTEROID_PACE=.80*.87;
const meteorRate=level=>METEOR_GROWTH**level;
// Keep the existing pilot and pickup clocks independent of meteor progression.
const handlingRate=level=>min(2,1.15**Math.floor(level/2));
const BONUS_INTERVAL=10,BONUS_POINTS=5;
// Each completed second earns the rate of the biome it was flown in.
function timePoints(seconds){
 const completed=Math.floor(seconds/BIOME_SECONDS);
 const progress=seconds%BIOME_SECONDS;
 const earned=BIOME_SECONDS*completed*(completed+1)/2+progress*(completed+1);
 return earned+BONUS_POINTS*Math.floor(seconds/BONUS_INTERVAL)
}
// Only in-flight objects use OBJECT_SCALE. The pilot, controls, UI and scenery keep their original scale.
const EFFECT=5,PACE=1.40,CONTROL_PACE=1.30,AREA=1.30,
 OBJECT_SCALE=1.10,SIZE_FACTOR=.85,OBSTACLE_SCALE=1.10*SIZE_FACTOR*OBJECT_SCALE,PILOT_SCALE=.70*1.25,HIT_SCALE=PILOT_SCALE*.85,EXTRA_CLEARANCE=5.25,
 BASE_MOVE=487.5,PILOT_SPEED=BASE_MOVE*1.20*.90*.60,SIDE_SPEED=1.30,FORWARD_SPEED=.90,GRACE=2.5,ROCK_BOOST=1.70,
 CLOAK_TIME=2,CLOAK_COOLDOWN=6,WALL_SIZE=.85,METEOR_SIZE=WALL_SIZE*SIZE_FACTOR*OBJECT_SCALE,METEOR_DENSITY=.70,METEOR_FREQUENCY=1.20*1.30,EVENT_INTERVAL=.80,
 BASE=1.35,ZOOM=1.37,UI=1.16;
let total=0,music=true,freeMode=false;
const asteroid=q=>q==='rock'||q==='giant'||q==='side'||q==='wall'||q==='weaver';
const SLOW_RATE=.5,SLOW_TIME=2,SLOW_COOLDOWN=6,PORTRAIT_SCALE=1.5,ALIEN_SCALE=PORTRAIT_SCALE*.70*1.07;
const ROTOR_PACE=.30,WEATHER_SIZE=.70,WEATHER_FORCE=.80;
const FIELD_SCALE=.80*OBSTACLE_SCALE*1.20*WEATHER_SIZE;
const alienPhoto=photo('alienPhoto'),menuPhoto=photo('menuPhoto'),visitorPhoto=photo('visitorPhoto');
const PULL_TIME=3,ARRIVAL=.78,DEPARTURE=.62,PULL_FORCE=1.5,FIELD_DELAY=3;
const METEOR_RATE=.93,HEAD_RATE=1.15,BEAM_WIDTH_RATE=.90*.80;
const RED_INTERVAL=5,STREAM_SPEED=.49*1.50*1.30*1.30,STREAM_DENSITY=1.50*METEOR_RATE*1.50;
// Compensate for fewer total spawns so the split encounters themselves rise by 20%.
const SPLIT_CHANCE=.16*1.20/METEOR_RATE;
const TURN_GAP=.75;
let meteorResumeAt=0;
let streamFraction=0;
const DANGER_RATE=1.20,TRAP_RATE=1.20*DANGER_RATE,FIELD_RATE=1.30*DANGER_RATE,CIRCLE_NOTICE=2;
const FLARE_TIME=5,FLARE_NOTICE=2,FLARE_SLOT=FLARE_TIME+FLARE_NOTICE;
let solarPreview=null,extraBlast=Infinity;
const blastCredits=[0,0,0];
let nextVisitor=Infinity,crosswind=false,riverLane=0,streamDir=1;
let blast=null,nextBlast=Infinity;
const echoes=[],bonusTraps=[],trapCredits=Object.create(null);
const driftRate=()=>crosswind?.5:1;
const obstacleUnit=()=>k*OBSTACLE_SCALE;
const hunterScale=()=>ALIEN_SCALE*OBJECT_SCALE;
try{
 total=Math.max(0,+localStorage.catTotal||0);
 music=localStorage.catMusic!=='0';muted=localStorage.catMute==='1';
}catch{}
// Sound settings and results are stored separately, so a toggle never rewrites a record.
function save(){
 try{localStorage.catMusic=+music;localStorage.catMute=+muted}catch{}
}
function readResults(){
 try{
  best=max(best,+localStorage.spaceCatBest||0);
  const sum=localStorage.catTotal;
  if(sum!=null)total=max(0,+sum||0)
 }catch{}
}
// Bank the run at the moment it ends. Another tab may have saved a result meanwhile.
let banked=false;
function bank(){
 if(banked||freeMode)return;
 banked=true;
 readResults();
 record=score>best;best=max(score,best);total+=score;
 try{localStorage.spaceCatBest=best;localStorage.catTotal=total}catch{}
 if(runToken&&score>0){
  pendingRun={token:runToken,score,age:Math.round(age*100)/100,fish:n,near,peak,cleared};
  runToken=null;
  sendRun()
 }
 announce('Konec letu. Skóre '+score+(record?', nový rekord.':'.'))
}
window.addEventListener('storage',()=>{if(mode!=='dying'&&mode!=='over'){readResults();refresh()}});
// Online leaderboard. Every call fails quietly: the game is complete without a server.
const online=location.protocol!=='file:';
let player='',nick='',runToken=null,runSerial=0,pendingRun=null,board=null,boardState='idle',myRank=0,nameAsked=false;
try{player=localStorage.catPlayer||'';nick=localStorage.catName||''}catch{}
if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(player)){
 // The identifier only tells the server which row is this player's own.
 player=crypto.randomUUID?crypto.randomUUID():
  '10000000-1000-4000-8000-100000000000'.replace(/[018]/g,d=>(d^crypto.getRandomValues(new Uint8Array(1))[0]&15>>d/4).toString(16));
 try{localStorage.catPlayer=player}catch{}
}
function call(path,body){
 const options=body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:true}:undefined;
 return fetch('api/'+path,options).then(r=>r.ok?r.json():Promise.reject(new Error(r.status)))
}
// The server notes when a scored flight begins and later checks the result against that time.
function openRun(){
 const serial=++runSerial;
 runToken=null;
 if(!online||freeMode)return;
 call('run',{}).then(d=>{if(serial===runSerial)runToken=d.token}).catch(()=>{})
}
function showBoard(data){
 board=data;boardState='ready';myRank=data.me?data.me.rank:0;refresh()
}
function sendRun(){
 if(!pendingRun||!nick)return;
 const run=pendingRun;
 pendingRun=null;
 call('scores',{...run,player,name:nick}).then(showBoard).catch(()=>{})
}
function loadBoard(){
 if(!online){boardState='offline';return}
 boardState=board?'ready':'loading';
 call('scores?player='+player).then(showBoard).catch(()=>{boardState=board?'ready':'offline';refresh()})
}
function openBoard(){
 back=mode;loadBoard();change('board')
}
// The nickname is typed into a real input laid over the canvas.
const nameBox=$('#nameBox'),nameInput=$('#nameInput');
const cleanName=v=>Array.from(v.replace(/[\u0000-\u001f\u007f]/g,'').replace(/\s+/g,' ').trim()).slice(0,16).join('').trim();
function askName(){
 if(!nameBox||!online)return;
 nameInput.value=nick;nameBox.hidden=false;
 nameInput.focus();nameInput.select()
}
function closeName(){
 nameBox.hidden=true;refresh()
}
if(nameBox){
 nameBox.querySelector('form').addEventListener('submit',e=>{
  e.preventDefault();
  const name=cleanName(nameInput.value);
  if(Array.from(name).length<2){nameInput.focus();return}
  nick=name;
  try{localStorage.catName=name}catch{}
  closeName();
  // Send the flight that was waiting for a name, or just rename the existing row.
  if(pendingRun)sendRun();
  else call('scores',{player,name}).then(showBoard).catch(()=>{})
 });
 $('#nameSkip').addEventListener('click',closeName);
 // Keys typed into the dialog never reach the game.
 nameBox.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.key==='Escape')closeName()
 });
 nameBox.addEventListener('keyup',e=>e.stopPropagation())
}
const catPhoto=photo('catPhoto'),hiddenCatPhoto=photo('hiddenCatPhoto');
const endPhoto=photo('endPhoto');
const END_FADE=3.2,MAX_STEPS=48;
let breakdown=false;
const PICKUP_TIME=1;
let happyUntil=0,tilt=0;
function celebrating(){return age+1e-8<happyUntil}
// Portraits drawn at a few dozen pixels are reduced once instead of on every frame.
const sprites=new Map();
function sprite(img,size){
 if(!img.complete||!img.naturalWidth)return null;
 let s=sprites.get(img);
 if(!s){
  s=document.createElement('canvas');
  s.width=size;s.height=Math.round(size*img.naturalHeight/img.naturalWidth);
  const ctx=s.getContext('2d');
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(img,0,0,s.width,s.height);
  sprites.set(img,s)
 }
 return s
}
const catSprites=new Map();
function catSprite(live,hidden=false){
 const photo=hidden?hiddenCatPhoto:catPhoto;
 if(!photo.complete||!photo.naturalWidth)return null;
 const size=live?192:768,key=hidden?'cloak':size;
 if(!catSprites.has(key)){
  const canvas=document.createElement('canvas');
  canvas.width=size;canvas.height=Math.round(size*photo.naturalHeight/photo.naturalWidth);
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(photo,0,0,size,canvas.height);
  catSprites.set(key,canvas)
 }
 return catSprites.get(key)
}
function captain(x,y,s,a,sad=false,live=false){
 at(x,y,s,a,()=>{
  const shell='#151338',rim='#93f8ff',ready=live&&cloakReady();
  const happy=live&&celebrating();
  for(let d of [-1,1]){
   g.save();g.scale(d,1);
   at(37,76,1,-.14,()=>{
    if(!sad&&!reduce){
     const length=49+6*sin(30*t+d)+(live?min(27,BASE*speed*9):8);
     glow(0,20,36,'#49efffb0');
     sketch('M-11 0 Q-13 22 0 '+length+' Q13 22 11 0Z',grad(0,length,'#ffffff','#43f4ff','#5272ff22'));
     oval(0,10,5,14,white)
    }
    path('M-13 -21H13L15 7H-15Z','#666eb5',shell,4);
    rect(-13,1,26,8,4,ready?rim:gold,shell,3)
   });
   g.restore()
  }
  at(0,12,1,0,()=>{
   const trim=happy?gold:rim;
   if(happy)glow(0,0,128,'#ffb32ac0');
   if(live)oval(0,0,83,94,null,trim,6);
   oval(0,0,79,90,happy?grad(-90,88,'#fffac1','#ffdc5a','#fb863d'):grad(-90,88,'#f1ffff','#4deaff','#7770d8'),shell,5);
   oval(0,0,72,83,grad(-82,82,'#504dab','#23224c','#714ed3'),shell,3);
   glow(10,4,83,'#83ccffc4');
   for(let d of [-1,1]){
    g.save();g.scale(d,1);
    rect(68,-16,15,36,7,'#6d78bf',shell,3.8);
    rect(72,-10,7,23,3,ready?'#74ffcf':trim);
    g.restore()
   }
   path('M-65 -28Q-60 -46 -45 -60',null,'#ffffffda',5);
   oval(-67,-19,2.7,3.5,white);
   path('M61 38Q57 48 48 56',null,'#a4eeff',4);
   const cat=catSprite(live);
   if(cat){
    const w=live?192:198,h=w*cat.height/cat.width;
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    g.drawImage(cat,4-w/2,-h/2,w,h)
   }else star(0,0,27,rim);
   if(happy){
    const p=reduce?.5:clamp(1-(happyUntil-age)/PICKUP_TIME,0,1);
    g.globalAlpha*=min(1,5*(1-p));
    star(48,-61-25*p,15+3*sin(PI*p),gold);
    star(20,-74-18*p,12,gold);star(72,-52-18*p,10,white)
   }
  })
 })
}
const GOLD_POINTS=5,FISH_COLOR='#ffae22',MAX_LIVES=3;
function heart(x,y,s,on){
 at(x,y,s,0,()=>{
 path('M0 13C-5 8 -16 2 -14 -7Q-11 -17 0 -9Q11 -17 14 -7C16 2 5 8 0 13Z',on?grad(-12,13,'#ff889a','#ff2455'):'#343459',on?'#ffd3e5':'#767699',2);
 if(on)oval(-7,-6,3,2,'#fff5ff')
 })
}
function fish(x,y,s,a=0){
 at(x,y,s,a,()=>{
 const f=FISH_COLOR,line='#3b2056';
 glow(0,0,44,f+'88');
 path('M10 0Q33 -25 27 -3L27 3Q33 25 10 0M-8 -8Q5 -27 12 -8M-5 9Q5 23 11 8',f,line,3);
 oval(-3,0,19,13,grad(-12,12,white,f,f),line,3);
 path('M-18 5Q-9 13 3 8',null,'#fff6b8',3);
 oval(-12,-2,3.8,4,ink);oval(-13,-3,1.3,1.3,white);
 path('M-1 0Q13 -9 8 3Q4 7 -1 0',f,line,1.7);
 })
}
// Render the original meteor design to reusable textures once, including split warnings.
function makeMeteor(split){
 const sheet=document.createElement('canvas');
 sheet.width=sheet.height=512;
 const p=sheet.getContext('2d');
 p.translate(256,256);p.scale(7,7);p.lineJoin=p.lineCap='round';
 function shape(d,fill,stroke,width=1){
  const q=typeof d==='string'?new Path2D(d):d;
  if(fill){p.fillStyle=fill;p.fill(q)}
  if(stroke){p.lineWidth=width;p.strokeStyle=stroke;p.stroke(q)}
 }
 function dot(x,y,w,h,...style){
  const q=new Path2D();q.ellipse(x,y,w,h,0,0,T);shape(q,...style)
 }
 const shade=p.createLinearGradient(0,-31,0,30);
 shade.addColorStop(0,'#d8b7cf');shade.addColorStop(.5,'#8b699c');shade.addColorStop(1,'#473974');
 const rim='M-30 -9L-17 -27L3 -32L23 -22L32 1L22 23L3 31L-20 25L-32 10Z';
 shape(rim,shade,ink,4);
 shape('M-28 -8L-16 -25L2 -29L19 -21L2 -24L-13 -19Z','#ffe0c1');
 shape('M30 0L21 22L3 29L-19 24L-13 22L4 24L17 17Z','#31285988');
 for(const [u,v,z] of [[-12,-6,9],[10,10,7],[12,-12,4],[-14,14,4]]){
  dot(u,v,z,z*.82,'#e1adc3');dot(u,v-2,z,z*.82,'#604977');
  dot(u-1,v-3,z*.76,z*.56,'#49336699')
 }
 if(split){
  const crack='M-3 -30L4 -11L-6 2L8 12L4 29';
  shape(rim,null,'#ff815a',1.8);
  shape(crack,null,'#9b382f',7);shape(crack,null,'#ff7643',5);shape(crack,null,'#fff297',2);
  shape('M-6 2L-15 5L-20 1M4 -11L12 -7L23 -11',null,'#ffc056',2)
 }
 return sheet
}
const meteors=[makeMeteor(false),makeMeteor(true)];
function spawnWeaver(x,y,r,u,v){
 const o=spawn('weaver',x,y,r,u,v);
 o.phase=rnd(0,T);o.span=min(W*.094,83*k)
}
function advanceWeaver(o,step){
 const before=o.phase;
 o.phase+=step*4.45;
 o.x=clamp(o.x+o.span*(sin(o.phase)-sin(before)),o.r,W-o.r)
}
function flightGap(o,reach){
 const dx=px-o.x,dy=py-o.y;
 return min(hypot(dx,dy)-21*reach,hypot(dx,dy+23*reach)-13*reach)-o.r*(o.type==='fish'?1.25:.91)
}
function specialRock(o){
 const {x,y,r,phase,span}=o,accent='#5ef8ff';
 if(!reduce&&o.v){
  g.save();
  for(let j=1;j<=7;j++){
   const past=j*.033;
   g.globalAlpha=(8-j)*.084;
   const tx=x+span*(sin(phase-past*4.45)-sin(phase))-past*o.u;
   oval(tx,y-past*o.v,r*(8-j)*.066,r*(8-j)*.066,accent)
  }
  g.restore()
 }
 glow(x,y,r*1.65,accent+'5b');
 at(x,y,r/32,reduce?0:o.a,()=>{
  path('M-30 -9L-17 -27L3 -32L23 -22L32 1L22 23L3 31L-20 25L-32 10Z',null,accent,7)
 });
 meteor(x,y,r,o.a,false);
 at(x,y,r/32,0,()=>{
  const d='M-20 4 Q-11 -16 0 0 T20 -4';
  path(d,null,ink,9);path(d,null,accent,5)
 })
}
function meteor(x,y,r,a,split){
 const half=r*8/7;
 g.save();g.translate(x,y);if(!reduce)g.rotate(a);
 g.drawImage(meteors[split?1:0],-half,-half,half*2,half*2);g.restore()
}
const stars=Array.from({length:212},()=>[random(),random(),rnd(.4,2.1)]);
function planet(x,y,r,ring){
 at(x,y,r/100,-.36,()=>{
 glow(0,0,152,ring?'#56aaffaa':'#f056bcaa');
 if(ring)oval(0,0,159,31,null,'#8e89f9',14);
 g.save();g.beginPath();g.arc(0,0,100,0,T);g.clip();
 rect(-101,-101,202,202,0,ring?grad(-100,90,'#affff6','#4184ea','#432b94'):grad(-100,95,'#ffb763','#dd407c','#5a2aab'));
 for(let j=0;j<7;j++){
 let q=j*26-95;
 path('M-110 '+q+'q100 28 220 0',null,j%2?'#16055429':'#ffffff26',j%3*7+4)
 }
 oval(58,54,112,113,'#220e662f');
 path('M-96 1A96 96 0 0 1 43 -86',null,'#ffffff82',5);g.restore();
 if(ring){
 path('M-158 0C-158 42 158 42 158 0',null,'#b4aeff',14);
 path('M-158 0C-158 42 158 42 158 0',null,'#f5eaff',4)
 }
 })
}
const mediaQuery=q=>typeof matchMedia==='function'?matchMedia(q):{matches:false};
const reduce=mediaQuery('(prefers-reduced-motion: reduce)').matches;
const skies=[
 ['#020415','#09112b','#060922'],['#260d24','#592121','#261128'],['#240722','#581239','#1b0b27']
];
// A separate seeded sky keeps the game’s random sequence unchanged on resize.
let milkySky,resizedAt=-1e9,skyTimer;
function galaxy(){
 const ratio=c.width/max(1,c.height);
 // While the window is still being dragged, stretch the previous sky.
 if(milkySky&&(Math.abs(milkySky.ratio-ratio)<.005||performance.now()-resizedAt<300))return milkySky;
 const w=Math.round(1750*min(1,ratio)),h=Math.round(1750*min(1,1/ratio));
 const layer=document.createElement('canvas');
 layer.width=w;layer.height=h;layer.ratio=ratio;
 const p=layer.getContext('2d');
 let seed=12724;
 const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 const field=new Float32Array(256*256);
 for(let i=0;i<field.length;i++)field[i]=rand()-.5;
 const smooth=u=>u*u*(3-2*u);
 function noise(x,y){
  const i=x|0,j=y|0,f=smooth(x-i),a=(j&255)*256,b=((j+1)&255)*256,m=i&255,n=(i+1)&255;
  const lo=field[a+m]*(1-f)+field[a+n]*f,hi=field[b+m]*(1-f)+field[b+n]*f;
  return lo+(hi-lo)*smooth(y-j)
 }
 // Build a band of interstellar dust at low resolution, then add pin-sharp stars.
 const mist=document.createElement('canvas');
 const mw=mist.width=Math.ceil(w/4),mh=mist.height=Math.ceil(h/4);
 const ctx=mist.getContext('2d'),im=ctx.createImageData(mw,mh);
 const exp=Math.exp;
 const plane=(u,v)=>v+.69*u-.885+.032*sin(6.7*u+.24);
 for(let j=0;j<mh;j++)for(let i=0;i<mw;i++){
  const u=i/mw,v=j/mh,x=u*9+13,y=v*9+7;
  const dust=noise(x,y)+.62*noise(x*2,y*2)+.36*noise(x*4,y*4)+.25*noise(x*8,y*8)+.16*noise(x*16,y*16);
  const a=plane(u,v)+dust*.056+.054*noise(x*.42,y*.42);
  const core=exp(-16*(u-.56)**2);
  const width=.072+.038*core;
  const cloud=exp(-(a*a)/(width*width))*(.58+.42*core);
  const veil=exp(-a*a*17);
  const lane=a-.02*sin(17*u)+.014+noise(4*x,4*y)*.022;
  const light=cloud*(1-.79*exp(-lane*lane*1800))*(.92+dust*.91);
  const warm=exp(-62*(u-.59)**2),q=(j*mw+i)*4;
  im.data[q]=3+veil*13+(73+warm*48)*light;
  im.data[q+1]=5+veil*16+(88+warm*21)*light;
  im.data[q+2]=17+veil*36+(114-warm*23)*light;
  im.data[q+3]=255
 }
 ctx.putImageData(im,0,0);p.drawImage(mist,0,0,w,h);
 const hues=['#ffe9c9','#a4caff','#dbe7ff','#f4f3ff','#e4deff'];
 for(let i=0;i<Math.round(w*h*.019);i++){
  const u=rand(),v=rand(),a=plane(u,v);
  const band=exp(-a*a*59);
  if(rand()>.075+.925*band)continue;
  const size=.47+rand()**6*1.46;
  p.fillStyle=hues[Math.floor(rand()*hues.length)];
  p.globalAlpha=(.16+.63*rand())*(.58+.42*band);
  p.fillRect(u*w,v*h,size,size)
 }
 p.globalAlpha=1;
 milkySky=layer;return layer
}
// Seeded textures are loaded as files so a biome change never has to synthesize a sky.
const cosmicArt=[photo('solarDust'),photo('rubyClouds'),photo('corona'),photo('crimsonWorld')];
function landscape(i,pos){
 const clock=reduce?0:world,solar=i===SUN,small=min(W,H),long=max(W,H);
 const cloud=cosmicArt[solar?0:1],body=cosmicArt[solar?2:3];
 const phase=reduce?.5:pos;
 if(cloud?.naturalWidth){
  // Turn the nebula to follow the longer axis of the screen.
  g.save();
  g.translate(W*.5,H*.5);
  if(W<H)g.transform(0,1,1,0,0,0);
  const a=max(long,small*1.6)*1.09,b=a/1.6;
  g.drawImage(cloud,(-.5+.033*sin(clock*.055))*a,(-.5+.035*cos(clock*.064))*b,a,b);
  g.restore()
 }
 if(solar){
  const x=W*(.995-.028*sin(PI*phase)),y=H*(.32+.26*phase);
  const r=small*(W<H?.322:.259);
  glow(x,y,r*3.1,'#ff91264a');glow(x,y,r*1.80,'#ff961c77');
  at(x,y,r/345,clock*.019,()=>{
   g.globalAlpha=.87;
   if(body?.naturalWidth)g.drawImage(body,-640,-640,1280,1280);
   else oval(0,0,345,345,'#f87c27')
  });
  // Small, diffuse glints along the rotating limb stay behind the active band.
  for(let n=0;n<6;n++){
   const a=2.15+n*.40+.16*sin(.7*n+clock*.18);
   glow(x+cos(a)*r,y+sin(a)*r,r*(.19+.07*sin(2*n+clock*.93)),'#ffd6805a')
  }
 }else{
  const x=W*(.056+.067*phase),y=H*(.29+.14*phase);
  const r=small*(W<H?.285:.202);
  glow(x+r*.75,y+r*.48,r*1.72,'#e70e413e');
  at(x,y,r/328,-.20+.07*sin(clock*.08),()=>{
   if(body?.naturalWidth)g.drawImage(body,-440,-440,880,880);
   else oval(0,0,328,328,'#130d27')
  });
  const a=.43+.20*sin(clock*.13),lx=x+r*cos(a),ly=y+r*sin(a);
  glow(lx,ly,r*.52,'#ff214657');glow(lx,ly,r*.14,'#ff987073');
  if(crosswind){
   glow(streamDir>0?0:W,H*.5,small*.8,'#ff314a32');
   if(!reduce)for(let j=0;j<22;j++){
    const u=(W+140)*((j*.781+clock*.143)%1)-100,v=H*((j*.618+.07)%1);
    rect(streamDir>0?u:W-u,v,45+j%6*12,1.8*k,k,'#ff838326')
   }
  }
 }
 // Subtle cool shadows preserve contrast behind the pilot and meteorites.
 const veil=g.createRadialGradient(W*.5,H*.52,0,W*.5,H*.52,long*.52);
 veil.addColorStop(0,solar?'#10071f49':'#0a052a3b');veil.addColorStop(1,'#10051d09');
 g.fillStyle=veil;g.fillRect(0,0,W,H)
}
function sky(playing){
 const i=playing?zone:0,pos=playing?clamp(age/BIOME_SECONDS-section,0,1):.5;
 if(i===CLASSIC){
  g.drawImage(galaxy(),0,0,W,H);
  if(!playing)rect(0,0,W,H,0,grad(0,H,'#15134333','#25165562','#120d39bb'))
 }else{
  rect(0,0,W,H,0,grad(0,H,...skies[i]));
  landscape(i,pos)
 }
 if(playing){
  if(i===CLASSIC){
   g.globalAlpha=.38;
   const x=W*.03,y=H*(pos*1.35-.18);
   at(x,y,1,.15,()=>{
    glow(0,0,180,'#48bdff88');oval(0,0,120,120,grad(-120,120,'#66e4ff','#4481f7','#26217c'),'#90fff9',4);
    path('M-29 -104L17 -115L66 -88L49 -66L8 -59L-17 -32L-39 -61ZM20 -21L61 -21L74 17L35 75L3 25Z','#4aebaa')
   })
  }
 }else{
  let z=clamp(W/1100,.56,1);
  planet(0,H*.86,108*z,true);planet(W,H*.91,151*z,false);
  if(W>720)planet(W*.65,H*.075,25,false)
 }
 g.globalAlpha=playing?(i===CLASSIC?.58:.40):1;
 // All dots share one colour, so they are filled as a single path.
 const sideways=playing&&crosswind;
 const starX=(x,z)=>sideways?(x*W+streamDir*scroll*z%W+W)%W:x*W;
 const starY=(y,z)=>sideways?y*H:(y*H+scroll*z)%H;
 g.beginPath();
 for(const [x,y,z] of stars){
  const u=starX(x,z),v=starY(y,z);
  g.moveTo(u+z,v);g.arc(u,v,z,0,T)
 }
 g.fillStyle=sideways?'#ffe9eeaa':'#d7e4ff99';g.fill();
 for(const [x,y,z] of stars){
  if(z<=1.55)continue;
  const u=starX(x,z),v=starY(y,z);
  if(sideways){
   if(!reduce)rect(streamDir>0?u-13*z:u,v,13*z,z*.7,z,'#ffcad93b');
   continue
  }
  if(playing&&!reduce){
   let len=(5+min(4,BASE*speed)*(storm?6:4))*z;
   g.fillStyle='#c3d7ff51';g.fillRect(u,v-len,z*.81,len)
  }
  if(z>1.92)star(u,v,7+3*sin(t*3+x*50),x>.5?'#ffeb99':white)
 }
 g.globalAlpha=1
}
let px,py,vx,vy,age,world,score,n,lives,safe,speed,zone,obs,fx,nextRock,nextFish,storm,scroll=0,
 near,combo,peak,peakMult,death,shake,finalized,brake,alert,alertEnd,section,page=0;
let keys={},aim=null,dragID;
let slowLeft=0,slowReadyAt=0;
const canSlow=()=>slowLeft<=0&&age+1e-8>=slowReadyAt;
const worldRate=()=>driftRate()*(slowLeft>0?SLOW_RATE:1);
let cloakEnd=0,cloakAvailable=0,lastSeenX=0,lastSeenY=0,waveFraction=0,wallSeries=0;
let flightSeconds=0,biomeBannerUntil=0,fishClock=0;
// This clock advances with play time and Shift, independently of biome speed.
let rockClock=0,meteorTime=0,clearUntil=0,extraRock=null,flareOrder=[],lastFlare=-1;
const singleCredit={side:0,giant:0};
let wave=0,opening=0,drift=1,nextRaid=0,raidNumber=0,course=0,nextEvent=0,eventIndex=0,cleared=0;
const topY=()=>max(view*(screenW/(UI*view)<960?148:122),view*UI*(screenW/(UI*view)<960?93:70)+31*k*PILOT_SCALE),
 bottom=()=>H-max(120*view,64*UI*view+41*k*PILOT_SCALE),
multi=()=>combo>=5?3:combo>=3?2:1,
cloaked=()=>age+1e-8<cloakEnd,cloakReady=()=>age+1e-8>=cloakAvailable,
targetX=(lead=0)=>cloaked()?lastSeenX:px+vx*lead,
targetY=(lead=0)=>cloaked()?lastSeenY:py+vy*lead,
inv=()=>age+1e-8<safe||cloaked(),
num=(x,d=1)=>x.toFixed(d).replace('.',','),
timeLeft=x=>num(Math.ceil(max(0,x-age-1e-8)*10)/10);
function reset(style=false){
 freeMode=style==='free';breakdown=false;
 nextVisitor=Infinity;crosswind=false;riverLane=0;streamDir=1;streamFraction=0;meteorResumeAt=0;
 solarPreview=null;
 for(let i=0;i<blastCredits.length;i++)blastCredits[i]=random();
 planBlasts(0,0);
 echoes.length=bonusTraps.length=0;
 for(const type of coursePlan)delete trapCredits[type];
 happyUntil=tilt=0;
 px=W/2;py=H*.72;vx=vy=score=n=age=world=zone=0;lives=MAX_LIVES;speed=1;
 slowLeft=slowReadyAt=flightSeconds=biomeBannerUntil=fishClock=rockClock=meteorTime=clearUntil=0;
 extraRock=null;flareOrder=[];lastFlare=-1;
 safe=cloakEnd=cloakAvailable=shake=near=combo=peak=death=brake=alertEnd=0;
 waveFraction=.5;wallSeries=0;singleCredit.side=singleCredit.giant=.5;lastSeenX=px;lastSeenY=py;
 peakMult=1;section=0;
 obs=[];fx=[];nextRock=.08;nextFish=.14;storm=record=finalized=banked=false;
 corridors.length=0;wave=raidNumber=eventIndex=course=cleared=0;opening=.5;drift=random()<.5?1:-1;nextEvent=1.6*EVENT_INTERVAL;nextRaid=5.1*EVENT_INTERVAL/DANGER_RATE
}
function change(m){
 if(m!=='play'){stopPickups();stopCues()}
 if(m==='menu'){freeMode=false;breakdown=false}
 mode=m;keys={};aim=null;dragID=null;
 if(m==='play'){
  // The button that started or resumed the flight must not keep Space for itself.
  const focused=document.activeElement;
  if(focused&&focused.tagName==='BUTTON')focused.blur();
  beamSound()
 }
 if(m==='dying'){
  stopCatSound();playCue('lost');
  switchTrack('trackKitty');syncMusic()
 }else if(m==='menu'&&musicTrack==='trackKitty'){
  switchTrack('track4');syncMusic()
 }
 if(slowLeft>0){
  if(m==='play')playCatSound(true)
  else{stopCatSound();if(m!=='pause'&&m!=='help')slowLeft=0}
  mixMusic()
 }
 refresh()
}
// Music and effects share one audio clock. Music streams from its file instead of
// being decoded into memory, and disabling it leaves the effects available.
const AudioEngine=window.AudioContext||window.webkitAudioContext;
let musicOut,activated=false,wantsMusic=false;
let musicTrack='track4',tune,tuneWired=false,tuneTrack;
const tuneFiles={};
function ensureAudio(){
 if(audio||!AudioEngine)return;
 try{
  audio=new AudioEngine();
  musicOut=audio.createGain();musicOut.connect(audio.destination);
  // suspend() and resume() settle later: check again once the state has really changed.
  audio.onstatechange=syncClock
 }catch{audio=undefined}
}
// Fetch the next song ahead of time so that a change of track starts without a network wait.
// The song that is playing streams on its own and is not fetched a second time.
function fetchTune(id){
 if(tuneFiles[id])return;
 const file=tuneFiles[id]={url:ASSETS[id]};
 fetch(ASSETS[id]).then(r=>{if(!r.ok)throw new Error(r.status);return r.blob()})
  .then(b=>{file.url=URL.createObjectURL(b)}).catch(()=>{})
}
// A single element plays every song: once a tap has started it, mobile browsers
// let it change songs later without another tap.
function loadTune(){
 if(!tune){tune=new Audio();tune.loop=true;tune.preload='auto'}
 // Element volume is ignored on iOS, so the level is set on a gain node where possible.
 if(!tuneWired&&audio&&location.protocol!=='file:'){
  try{audio.createMediaElementSource(tune).connect(musicOut);tuneWired=true}catch{}
 }
 if(tuneTrack!==musicTrack){
  tuneTrack=musicTrack;tune.src=(tuneFiles[musicTrack]||{url:ASSETS[musicTrack]}).url
 }
}
function switchTrack(id){
 musicTrack=id;
 if(!tune)return;
 tune.pause();
 if(tuneTrack===id){try{tune.currentTime=0}catch{}}
}
function playTrack(){
 if(!wantsMusic)return;
 loadTune();mixMusic();
 if(tune.paused){
  const started=tune.play();
  if(started&&started.catch)started.catch(()=>{})
 }
}
// The clock sleeps while the tab is hidden or the sound is off.
function syncClock(){
 if(!audio)return;
 const sleep=document.hidden||muted;
 let change;
 if(sleep&&audio.state==='running')change=audio.suspend();
 else if(!sleep&&activated&&audio.state!=='running')change=audio.resume();
 if(change&&change.catch)change.catch(()=>{})
}
function syncMusic(){
 wantsMusic=activated&&music&&!muted&&!document.hidden;
 if(wantsMusic)ensureAudio();
 syncClock();
 if(wantsMusic)playTrack();
 else if(tune)tune.pause()
}
function unlockMusic(){
 if(!activated||wantsMusic&&(!tune||tune.paused||audio&&audio.state!=='running')){
  activated=true;syncMusic()
 }
}
document.addEventListener('click',unlockMusic,true);
document.addEventListener('keydown',unlockMusic,true);
document.addEventListener('visibilitychange',syncMusic);
function mixMusic(){
 const level=slowLeft>0&&mode==='play'?.075:.29;
 if(musicOut)musicOut.gain.value=level;
 if(tune)tune.volume=tuneWired?1:level
}
// Short effects are fetched and decoded once. Older Safari only has the callback form.
const clips={};
function clip(id){
 return clips[id]||(clips[id]=fetch(ASSETS[id])
  .then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()})
  .then(data=>new Promise((ok,fail)=>{
   const pending=audio.decodeAudioData(data,ok,fail);
   if(pending&&pending.catch)pending.catch(fail)
  }))
  .catch(()=>{clips[id]=null;return null}))
}
let meowBuffer,hissBuffer;
const cloakVoice={source:null,ticket:0},slowVoice={source:null,ticket:0};
let chimeBuffer,barkBuffer,ufoBuffer,cueGeneration=0;
const beamVoice={source:null,ticket:0};
const cues=new Set();
function stopCues(){
 cueGeneration++;stopVoice(beamVoice);
 for(const src of cues)src.stop();
 cues.clear()
}
// The beam plays at the original pitch. Resume at the current position in the pull.
async function beamSound(){
 if(!audio||!ufoBuffer||muted||document.hidden||mode!=='play'||beamVoice.source)return;
 const guest=obs.find(o=>o.type==='visitor'&&o.pulling);
 if(!guest)return;
 const ticket=++beamVoice.ticket,buffer=await ufoBuffer;
 if(!buffer||muted||document.hidden||ticket!==beamVoice.ticket||!obs.includes(guest)||!guest.pulling||mode!=='play')return;
 const offset=max(0,age-guest.begin);
 const remaining=min(guest.until-age,buffer.duration-offset);
 if(remaining<.025)return;
 const now=audio.currentTime,src=audio.createBufferSource(),gain=audio.createGain();
 src.buffer=buffer;
 gain.gain.setValueAtTime(0,now);
 gain.gain.linearRampToValueAtTime(.72,now+.009);
 gain.gain.setValueAtTime(.72,now+max(.01,remaining-.20));
 gain.gain.linearRampToValueAtTime(0,now+remaining);
 src.connect(gain);gain.connect(audio.destination);
 beamVoice.source=src;
 src.onended=()=>{src.disconnect();gain.disconnect();if(beamVoice.source===src)beamVoice.source=null};
 src.start(now,offset,remaining)
}
async function playCue(kind){
 if(!audio||muted||document.hidden)return;
 const generation=cueGeneration;
 const sad=kind==='lost';
 const buffer=await (sad?fishBuffer:kind==='biome'?chimeBuffer:barkBuffer);
 if(!buffer||muted||document.hidden||generation!==cueGeneration)return;
 if(mode!=='play'&&mode!=='dying')return;
 const src=audio.createBufferSource(),gain=audio.createGain(),now=audio.currentTime;
 src.buffer=buffer;
 if(sad){
  // Stretch the meow into a plaintive, falling call.
  src.playbackRate.setValueAtTime(.92,now);
  src.playbackRate.linearRampToValueAtTime(.81,now+.25);
  src.playbackRate.exponentialRampToValueAtTime(.55,now+.93);
  src.playbackRate.linearRampToValueAtTime(.49,now+1.24);
  gain.gain.setValueAtTime(.77,now);
  gain.gain.linearRampToValueAtTime(.68,now+.74);
  gain.gain.exponentialRampToValueAtTime(.06,now+1.28)
 }else gain.gain.value=kind==='biome' ? .46 : .65;
 src.connect(gain);gain.connect(audio.destination);
 cues.add(src);
 src.onended=()=>{cues.delete(src);src.disconnect();gain.disconnect()};
 src.start(now)
}
let fishBuffer,fishGeneration=0;
const fishSounds=new Set();
function stopPickups(){
 fishGeneration++;
 for(const src of fishSounds)src.stop();
 fishSounds.clear()
}
// Let rapid catches and the cloak sound play independently.
async function playPickup(){
 if(muted||!audio||!fishBuffer||document.hidden||mode!=='play')return;
 const generation=fishGeneration;
 const clip=await fishBuffer;
 if(!clip||generation!==fishGeneration||muted||document.hidden||mode!=='play')return;
 const src=audio.createBufferSource(),gain=audio.createGain();
 src.buffer=clip;gain.gain.value=.62;
 src.connect(gain);gain.connect(audio.destination);
 fishSounds.add(src);
 src.onended=()=>{fishSounds.delete(src);src.disconnect();gain.disconnect()};
 src.start()
}
function sound(){
 activated=true;ensureAudio();syncMusic();
 if(!audio)return;
 try{
  chimeBuffer=clip('biomeChime');barkBuffer=clip('dogBark');ufoBuffer=clip('ufoCat');
  fishBuffer=clip('fishMeow');meowBuffer=clip('cloakMeow');hissBuffer=clip('freezeHiss');
  if(muted){stopCatSound();stopCues();stopPickups()}
  else if(slowLeft>0&&mode==='play'&&!slowVoice.source)playCatSound(true)
  if(!muted)beamSound()
 }catch{}
}
function stopVoice(voice){
 voice.ticket++;
 if(voice.source){voice.source.stop();voice.source=null}
}
function stopCatSound(){
 stopVoice(slowVoice);stopVoice(cloakVoice)
}
async function playCatSound(hiss=false){
 if(muted||!audio)return;
 const voice=hiss?slowVoice:cloakVoice;
 stopVoice(voice);
 const ticket=voice.ticket,buffer=await (hiss?hissBuffer:meowBuffer);
 if(!buffer||muted||ticket!==voice.ticket||document.hidden||hiss&&slowLeft<=0)return;
 const src=audio.createBufferSource(),gain=audio.createGain();
 src.buffer=buffer;gain.gain.value=.72;
 src.connect(gain);gain.connect(audio.destination);
 src.onended=()=>{src.disconnect();gain.disconnect();if(voice.source===src)voice.source=null};
 voice.source=src;
 if(hiss){
  const rate=buffer.duration/SLOW_TIME;
  src.playbackRate.value=rate;
  src.start(0,(SLOW_TIME-slowLeft)*rate)
 }else src.start()
}
function slowTime(){
 if(mode!=='play'||!canSlow())return;
 slowLeft=SLOW_TIME;
 slowReadyAt=age+SLOW_TIME+SLOW_COOLDOWN;
 mixMusic();playCatSound(true)
}
function tone(f,d=.12,end=f,volume=.07,type='sine'){
 if(muted||!audio)return;
 const o=audio.createOscillator(),v=audio.createGain(),a=audio.currentTime;
 o.type=type;o.connect(v);v.connect(audio.destination);o.frequency.value=f;
 o.frequency.exponentialRampToValueAtTime(end,a+d);
 v.gain.setValueAtTime(.0001,a);v.gain.linearRampToValueAtTime(volume,a+.009);
 v.gain.exponentialRampToValueAtTime(.0001,a+d);o.start();o.stop(a+d)
}
const fullScreen=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
let firstLaunch=true,changingScreen=false,screenUntil=0,hintTimeout;
function screenChanged(){
 screenUntil=Date.now()+900;
 size()
}
async function switchScreen(silent=false){
 if(changingScreen)return;
 firstLaunch=false;
 const root=document.documentElement,leaving=fullScreen(),hint=$('#screenHint');
 const action=leaving?(document.exitFullscreen||document.webkitExitFullscreen):(root.requestFullscreen||root.webkitRequestFullscreen);
 clearTimeout(hintTimeout);hint.hidden=true;
 changingScreen=true;
 try{
  if(!action)throw new Error('Fullscreen unavailable');
  await action.call(leaving?document:root);
  screenUntil=Date.now()+900
 }catch{
  // Only an explicit request (F or the button) explains why nothing happened.
  if(silent===true)return;
  hint.textContent=leaving?'Pro návrat do okna stiskněte Esc.':window.top!==window.self?'Pro celou obrazovku otevřete hru v samostatném okně.':mediaQuery('(pointer: coarse)').matches?'Tento prohlížeč nepovolil celou obrazovku.':'Pro celou obrazovku stiskněte F11.';
  hint.hidden=false;hintTimeout=setTimeout(()=>{hint.hidden=true},3500)
 }finally{changingScreen=false}
}
document.addEventListener('fullscreenchange',screenChanged);
document.addEventListener('webkitfullscreenchange',screenChanged);
function start(style=false){
 switchTrack('track4');
 stopCatSound();stopCues();stopPickups();
 if(firstLaunch&&!fullScreen())switchScreen(true);
 firstLaunch=false;
 reset(style);sound();change('play');tone(350,.25,860);
 openRun();
 announce(freeMode?'Volný let začíná.':'Let začíná.');
 fetchTune('trackKitty');
 warm(catPhoto,hiddenCatPhoto,endPhoto,...cosmicArt)
}
function pause(){
 if(mode==='play')change('pause');
 else if(mode==='pause'){sound();change('play')}
}
function finish(msg){
 if(finalized)return;
 finalized=true;reason=msg;
 bank();
 change('over');
 if(pendingRun&&!nick&&!nameAsked){nameAsked=true;askName()}
}
function flash(msg,d=1.7){alert=msg;alertEnd=age+d}
function pop(x,y,msg,col=gold){fx.push({x,y,msg,col,b:age})}
// Free flights share the same world and effects but never award or display points.
function award(amount,x,y,label='',color=gold){
 if(freeMode)return;
 score+=amount;
 if(x!==undefined)pop(x,y,(label?label+' ':'')+'+'+amount,color)
}
function burst(x,y,col,count=12){
 for(let j=0;j<count;j++){
 let a=rnd(0,T),v=rnd(52,192);
  fx.push({x,y,col,b:age,dx:cos(a)*v,dy:sin(a)*v,r:rnd(3,8)*.70})
 }
}
function cloak(){
 if(mode!=='play'||!cloakReady())return;
 lastSeenX=px;lastSeenY=py;
 cloakEnd=age+CLOAK_TIME;cloakAvailable=cloakEnd+CLOAK_COOLDOWN;
 if(!reduce)burst(px,py,'#88faff',7);
 playCatSound()
}
function direction(){
 if(aim)return [(aim.x-px)/(25*ZOOM*k),(aim.y-py)/(25*ZOOM*k)];
 return [(keys.ArrowRight||keys.KeyD||0)-(keys.ArrowLeft||keys.KeyA||0),
 (keys.ArrowDown||keys.KeyS||0)-(keys.ArrowUp||keys.KeyW||0)]
}
function spawn(type,x,y,r,u=0,v=0,i=0){
 let o={type,x,y,r,u,v,i,a:rnd(0,T),spin:rnd(-2,2),closest:Infinity};
 obs.push(o);return o
}
function pickup(o){
 n++;
 happyUntil=age+PICKUP_TIME;
 if(!freeMode){
  peakMult=max(peakMult,multi());
  award(GOLD_POINTS*multi(),o.x,min(o.y,py-15*k*PILOT_SCALE),'',gold)
 }
 burst(o.x,o.y,FISH_COLOR,8);playPickup()
}
function graze(o){
 if(o.group?.done)return;
 if(o.group)o.group.done=true;
 if(freeMode)return;
 near++;combo++;peak=max(peak,combo);peakMult=max(peakMult,multi());
 award(1,px,py,'TĚSNĚ','#ffec93');tone(755,.13,985);
 if(combo===3||combo===5)flash('Série '+combo+'  •  body ×'+multi(),1)
}
function hit(o){
 if(o.group)o.group.done=true;
 if(inv()){
  burst(px,py,'#6dfaff',18);tone(180,.13,52);return
 }
 combo=0;
 if(freeMode){burst(px,py,'#75ffea',9);tone(215,.10,115);return}
 lives--;safe=age+GRACE;shake=.28;
 burst(px,py,'#ff748e',18);
 if(lives){
  playCue('lost');pop(px,py,'−1 ♥','#ff7495');
  announce('Zásah. Zbývající životy: '+lives+'.');return
 }
 reason=({blast:'Zasáhl Vás výbuch.',weaver:'Do cesty Vám vletěl Kličkař.',gate:'Narazili jste do pohyblivé brány.',rotor:'Zasáhlo Vás rameno rotoru.',pulse:'Zasáhl Vás energetický pulz.',alien:'Dostihl Vás mimozemšťan.',flare:'Zasáhla Vás sluneční erupce.',wall:'Náraz do stěny meteoritů.',giant:'Srazili jste se s obřím meteoritem.',side:'Meteorit přiletěl z boku.'})[o.type]||'Narazili jste do meteoritu.';
 // Save now: the tab may be closed or sent to the background during the fade.
 death=0;bank();change('dying')
}
const coursePlan=[
 'gate','wall','wind','rotor','ice','pulse','gate','side','gate',
 'wall','rotor','pulse','giant','ice','flare','gate','wind',
 'wall','rotor','side','pulse','flare','gate','ice',
 'wall','rotor','pulse','side','gate','giant','wind','rotor','flare'
];
let fieldParity=false;
const routeTypes=new Set(['gate','rotor','pulse','wind','ice']);
const SPECIAL_LIMIT=2;
// One slalom is one obstacle. Count individual pulse circles, heads (including
// queued attacks), weavers, giant and side meteors as separate hazards.
function specialRoom(){
 let room=SPECIAL_LIMIT,wallSeen=false;
 for(const o of obs){
  if(o.type==='rock'||o.type==='fish')continue;
  if(o.type==='wall'){
   if(wallSeen)continue;
   wallSeen=true
  }
  if(--room===0)return 0
 }
 return room
}
function inField(o,x,y){
 return age+1e-8>=o.activeAt&&Math.abs(x-o.x)<=o.halfWidth&&Math.abs(y-o.y)<=o.r
}
// Route geometry is recomputed from elapsed flight time, also after rotation or resize.
function layoutRoute(o){
 const ageInRoute=o.type==='rotor'?o.elapsed*ROTOR_PACE:o.elapsed;
 if(o.type==='gate'){
  const ramp=max(0,ageInRoute-.65);
  o.r=max(79*k,min(133*k,W*.139))+EXTRA_CLEARANCE*k;
  const pad=o.r+45*k,span=min(W*.15,139*k);
  const low=pad+span,high=W-low;
  const middle=low<high?clamp(W*o.lane,low,high):W/2;
  // Grow each rail from the screen edge. Keep a flyable opening on ultrawide displays.
  const center=clamp(middle+o.dir*span*sin(ramp*1.85),pad,W-pad);
  const railScale=min(OBSTACLE_SCALE,(W/2-62*k)/(W/2-o.r));
  o.x=W/2+(center-W/2)*railScale;
  o.r=W/2+(o.r-W/2)*railScale;
  o.y=topY()-46*k+H*ramp*.444
 }else if(o.type==='rotor'){
  o.r=min(W*.245,157*k)*OBSTACLE_SCALE;
  o.r=min(o.r,(W/2-78*k)*OBJECT_SCALE);
  o.x=clamp(W*o.lane,o.r+40*k,W-o.r-40*k);
  o.y=-o.r+H*ageInRoute*.343;
  o.a=o.phase+o.dir*ageInRoute*2.90
 }else if(o.type==='pulse'){
  o.r=min(W*.18,124*k)*OBSTACLE_SCALE;
  o.x=clamp(W*o.lane,o.r+7*k,W-o.r-7*k);
  o.y=clamp(H*o.row,topY()+o.r*.48,bottom()-o.r*.45)
 }else{
  // Scale reach independently of duration. Clip to the playfield.
  o.halfWidth=W*.5*min(1,FIELD_SCALE);
  o.r=H*(o.type==='wind'?.127:.41/(2*ZOOM))*FIELD_SCALE;
  o.x=o.halfWidth+o.lane*(W-2*o.halfWidth);
  const ceiling=topY()*.95+o.r;
  o.y=o.floor?H-o.r:ceiling+o.row*max(0,bottom()-o.r-ceiling);
 }
}
function launchRoute(type,dir){
 const spawnRoute=(lane,row=0)=>{
  const o=spawn(type,0,0,0);
  Object.assign(o,{dir,lane,row,elapsed:0,phase:o.a});
  if(type==='pulse')o.activeAt=age+CIRCLE_NOTICE;
  layoutRoute(o);
  return o
 };
 if(type==='wind'||type==='ice'){
  const floor=random()<.5;
  const o=spawnRoute(floor?.5:random(),floor?1:random());
  o.floor=floor;o.activeAt=age+FIELD_DELAY;
  o.duration=type==='ice'?EFFECT:4.25;
  layoutRoute(o);
 }else if(type==='pulse'){
  const count=specialRoom();
  const lane=targetX()/W, row=targetY()/H;
  spawnRoute(lane,row);
  if(count>1)spawnRoute((lane+.5)%1,clamp(row+(row>.55?-.23:.23),.24,.79))
 }else{
  const lane=type==='gate'?clamp(targetX()/W+dir*.16,.26,.74):clamp(targetX()/W+dir*.042,.2,.8);
  spawnRoute(lane)
 }

}
function stepRoute(o,dt){
 if((o.type==='wind'||o.type==='ice')&&age<o.activeAt+1e-8)return false;
 if(o.type==='pulse'&&age+1e-8<o.activeAt)return false;
 o.elapsed+=dt;
 layoutRoute(o);
 const q=o.type,dx=px-o.x,dy=py-o.y,body=k*HIT_SCALE,unit=obstacleUnit();
 let touch=false;
 if(q==='wind'||q==='ice')return o.elapsed>=o.duration;
 if(q==='gate'){
  if(o.elapsed<.65)return false;
   const outside=Math.abs(dx)>o.r-5*unit-21*body;
   const tail=12*unit+36*body;
   if(dy>=-tail&&dy<=9*unit+21*body){
   o.entered=true;
   if(outside){touch=true;o.missed=true}
  }
  if(dy< -tail&&o.entered&&!o.missed&&!o.scored){
   o.scored=true;award(3,px,py,'BRÁNA','#70ffdc');tone(750,.16,1180)
  }
 }else if(q==='rotor'){
  const ex=cos(o.a),ey=sin(o.a);
  function arm(y,r){
   const along=clamp(dx*ex+y*ey,-o.r,o.r);
   return hypot(dx-along*ex,y-along*ey)<r+10*unit||hypot(dx,y)<r+25*unit
  }
  touch=arm(dy,21*body)||arm(dy+23*body,13*body)
 }else if(q==='pulse'){
  if(o.elapsed>.78)return true;
  touch=hypot(dx,dy)<=o.r
 }
 if(touch&&!o.hit&&!inv()){o.hit=true;hit(o)}
 return o.y>H+o.r+45*k
}
// Deflect nearby stones to the edges of the opening without removing any spawns.
let corridors=[];
function clearOpening(o,dt){
 for(const b of corridors){
  const dist=Math.abs(o.y-b.y);
  if(dist>=o.r+134*k)continue;
  const pad=min(b.half*.77,(62+EXTRA_CLEARANCE)*k)+o.r;
  const sep=o.x-b.x;
  if(Math.abs(sep)<pad){
   const d=sep<0?-1:1;
   o.x+=d*min(pad-Math.abs(sep),dt*k*670);
   o.u=d*max(30*k,Math.abs(o.u))
  }
 }
}
function findCorridors(){
 corridors.length=0;
 for(const b of obs){
  if(b.type==='gate')corridors.push({x:b.x,y:b.y,half:b.r});
  if(b.type==='wall'&&b.y>-180*k&&b.y<H+180*k&&!corridors.some(z=>z.group===b.group&&z.row===b.row)){
   corridors.push({x:b.group.gaps[b.row],y:b.y,half:b.group.width/2,row:b.row,group:b.group})
  }
 }
}
// The visitor uses elapsed play time. Pauses freeze it and Shift reduces force,
// without ever changing the three-second window in a faster biome.
function layoutVisitor(o){
 const size=min(155*k,W*.36,H*.32)*OBJECT_SCALE;
 const approach=clamp((o.begin-age)/ARRIVAL,0,1);
 const leaving=clamp((age-o.until)/DEPARTURE,0,1);
 const nearEdge=max(size*.6+10*k,W*.19);
 const target=o.dir>0?nearEdge:W-nearEdge;
 const side=o.dir>0?-size*.6:W+size*.6;
 o.size=size;
 o.x=target+(side-target)*(approach**3+leaving**2);
 o.y=max(topY()+size*1.02,H*.315)-H*.12*(approach+leaving);
 o.pulling=age+1e-8>=o.begin&&age+1e-8<o.until
}
function launchVisitor(){
 const o=spawn('visitor',0,0,0);
 o.dir=px>=W/2?1:-1;
 o.begin=age+ARRIVAL;o.until=o.begin+PULL_TIME;
 layoutVisitor(o);
 nextVisitor=Infinity
}
function pullShip(o,dt,rate){
 layoutVisitor(o);
 if(o.pulling&&!o.beamStarted){
  o.beamStarted=true;beamSound()
 }
 const overlap=max(0,min(age,o.until)-max(age-dt,o.begin));
 if(!overlap||cloaked())return;
 const dx=o.x-px,dy=o.y-py,d=hypot(dx,dy);
 const travel=PULL_FORCE*min(275*k,min(W,H)*.255)*overlap*rate;
 const share=min(1,travel/max(74*k,d));
 // The beam drifts a stationary touch target with the ship. Moving the pointer
 // or pressing a movement key is enough to steer against it.
 const x=clamp(px+dx*share,31*k*PILOT_SCALE,W-31*k*PILOT_SCALE);
 const y=clamp(py+dy*share,topY(),bottom());
 if(aim){
  aim.x=clamp(aim.x+x-px,0,W);aim.y=clamp(aim.y+y-py,0,H)
 }
 px=x;py=y
}
function launchRaid(dir,copyCount=0){
 const pair=copyCount?copyCount===2:age>=30&&raidNumber%3===2&&specialRoom()>=2;
 function sendAlien(d,delay){
  const o=spawn('alien',W*(d>0?.16:.84),-37*k*hunterScale(),32*k*hunterScale());
  Object.assign(o,{born:rockClock+delay,dir:d,stage:0,markX:0,markY:0,charge:0})
 }
 sendAlien(dir,0);if(pair)sendAlien(-dir,.88);
 if(!copyCount){
  // Replay each actual raid in the second half of the nebula, including pairs.
  if(zone===RED)echoes.push({at:age+BIOME_SECONDS/2,dir:-dir,count:pair?2:1});
  raidNumber++
 }

}
function chase(o,clock){
 const elapsed=rockClock-o.born;
 if(elapsed<0)return;
 const tracking=1.28,locking=.70;
 if(elapsed<tracking){
  const x=clamp(targetX(.25)+o.dir*W*.13,48*k,W-48*k);
  const y=clamp(targetY()-H*.33,topY()+40*k,H*.50);
  const a=Math.atan2(y-o.y,x-o.x),len=min(hypot(x-o.x,y-o.y),clock*max(H*.57,428*k)*HEAD_RATE);
  o.x+=cos(a)*len;o.y+=sin(a)*len;
  return
 }
 if(o.stage===0)o.stage=1;
 o.charge=clamp((elapsed-tracking)/locking,0,1);
 if(o.charge<1)return;
 if(o.stage===1){
  // Sample the pilot once on launch. Later movement must allow a dodge.
  o.markX=px;o.markY=py;
  const angle=Math.atan2(py-o.y,px-o.x);
  o.dx=cos(angle);o.dy=sin(angle);
  o.stage=2;playCue('bark')
 }
 const jump=clock*max(W,H)*1.12*HEAD_RATE;
 o.x+=o.dx*jump;o.y+=o.dy*jump
}
// The last row controls both the quiet period and the next event.
const WALL_SPEED=.315,WALL_STEP=.233*1.30,WALL_START=6,WALL_LIMIT=10;
const wallDiameter=()=>63*k*WALL_SIZE*OBJECT_SCALE;
function wallOpening(){return 3*wallDiameter()}
function buildWallRow(group,row,y){
 // Place whole, equally sized rocks outward from the gap. Only the screen
 // edges may clip a rock, so the passage is exactly three diameters wide.
 const middle=group.gaps[row],half=group.width/2,d=wallDiameter();
 for(const side of [-1,1]){
  const extent=(side<0?middle:W-middle)-half;
  const count=Math.ceil(extent/d);
  for(let j=0;j<count;j++){
   const x=middle+side*(half+(j+.5)*d);
   const o=spawn('wall',x,y,d/2,0,H*WALL_SPEED);
   o.group=group;o.row=row
  }
 }
}
function launchWall(dir){
 const rows=min(WALL_LIMIT,WALL_START+wallSeries++);
 const width=wallOpening(),pad=width/2+57*k;
 const step=min(.17*W,128*k,(W-2*pad)/2);
 const start=clamp(targetX()+(targetX()<W/2?1:-1)*step,pad,W-pad);
 const group={done:false,gaps:[],width};
 let position=start;
 for(let row=0;row<rows;row++){
  if(row){
   if(position+dir*step<pad||position+dir*step>W-pad)dir*=-1;
   position=clamp(position+dir*step,pad,W-pad);
  }
  group.gaps.push(position);
  buildWallRow(group,row,-44*k-row*H*WALL_STEP);
  if(row%2===0&&row>0)dir*=-1
 }
 // Leave time for the last passage to clear the field before the next hazard.
 const duration=(1+(rows-1)*WALL_STEP+132*k/H)/(WALL_SPEED*PACE*ASTEROID_PACE*speed);
 clearUntil=max(clearUntil,course+duration-1.6/speed);
 return duration
}
function resizeWalls(oldWidth,oldHeight){
 const walls=new Map();
 for(const o of obs)if(o.type==='wall'){
  if(!walls.has(o.group))walls.set(o.group,new Map());
  walls.get(o.group).set(o.row,o.y*H/oldHeight)
 }
 if(!walls.size)return;
 obs=obs.filter(o=>o.type!=='wall');
 for(const [group,rows] of walls){
  group.width=wallOpening();
  const pad=group.width/2+57*k;
  const span=Math.max(...group.gaps)-Math.min(...group.gaps);
  const fit=min(W/oldWidth,min(W-2*pad,256*k)/max(1,span));
  const mid=(Math.max(...group.gaps)+Math.min(...group.gaps))/2;
  const center=clamp(mid*W/oldWidth,pad+span*fit/2,W-pad-span*fit/2);
  group.gaps=group.gaps.map(x=>center+(x-mid)*fit);
  for(const [row,y] of rows)buildWallRow(group,row,y)
 }
}
// Visit vertical, horizontal and both diagonal directions once per shuffle.
function nextFlare(){
 if(!flareOrder.length)flareOrder=[0,1,2,3];
 const choices=flareOrder.filter(id=>id!==lastFlare);
 lastFlare=choices[Math.floor(random()*choices.length)];
 flareOrder.splice(flareOrder.indexOf(lastFlare),1);
 return lastFlare
}

function layoutFlare(o){
 const width=(.35/ZOOM)*BEAM_WIDTH_RATE*OBSTACLE_SCALE;
 const d=o.dir;
 o.x=W/2;o.y=H/2;
 if(o.axis===0){
  o.nx=1;o.ny=0;o.r=W*width/2;o.x+=d*(W/2-o.r)
 }else if(o.axis===1){
  o.nx=0;o.ny=1;o.r=H*width/2;o.y+=d*(H/2-o.r)
 }else{
  const side=o.axis===2?1:-1,span=hypot(W,H);
  o.nx=H/span;o.ny=side*W/span;
  o.r=width*.54*W*H/span;
  o.x+=d*.07*W;o.y+=d*side*.07*H
 }
 o.a=Math.atan2(o.ny,o.nx)
}
function inFlare(o,x,y,radius){
 return Math.abs((x-o.x)*o.nx+(y-o.y)*o.ny)<o.r+radius
}
// The preview is never a collider. On the exact changeover frame it becomes
// the only live ray, with the very same position and width that were shown.
function planSunbeam(at,level){
 const first=at===level*BIOME_SECONDS;
 if(first)flareOrder=[];
 const o={type:'flare',solar:true,activeAt:at,endAt:at+FLARE_TIME};
 // Start away from the pilot. Subsequent beams use the other directions.
 let best=-Infinity,chosen;
 for(let j=0;j<(first?4:1);j++){
  o.axis=nextFlare();
  for(const sign of [-1,1]){
   o.dir=sign;layoutFlare(o);
   const gap=Math.abs((px-o.x)*o.nx+(py-o.y)*o.ny)-o.r;
   if(gap>best){chosen=[o.axis,sign];best=gap}
   if(gap>86*k)return o
  }
 }
 [o.axis,o.dir]=chosen;layoutFlare(o);return o
}
function sunbeam(at){
 const o=solarPreview&&solarPreview.activeAt===at?solarPreview:planSunbeam(at,section);
 solarPreview=null;
 o.wait=world;
 const i=obs.findIndex(item=>item.solar);
 if(i<0)obs.push(o);else obs[i]=o
}
function solarCycle(local){
 const start=section*BIOME_SECONDS;
 if(zone===CLASSIC){
  if(!solarPreview&&local+1e-8>=BIOME_SECONDS-FLARE_NOTICE)
   solarPreview=planSunbeam(start+BIOME_SECONDS,section+1);
 }else if(zone===SUN){
  const at=start+FLARE_TIME*Math.floor((local+1e-8)/FLARE_TIME);
  const ray=obs.find(o=>o.solar);
  if(!ray||ray.activeAt!==at)sunbeam(at);
  if(!solarPreview&&at+FLARE_TIME<start+BIOME_SECONDS&&age+1e-8>=at+FLARE_TIME-FLARE_NOTICE)
   solarPreview=planSunbeam(at+FLARE_TIME,section)
 }
}
function event(type){
 if(!specialRoom())return 0;
 const dir=random()<.5?1:-1,from=dir===1?0:W;
 if(routeTypes.has(type)){
  launchRoute(type,dir)
 }else if(type==='side'){
  const r=26.1*METEOR_SIZE*k;
  const y=clamp(targetY()+rnd(-70,70)*k,topY()+5,bottom()),u=dir*max(330,W*.46)*BASE;
  const o=spawn(type,from-dir*(r+3),y,r,u,0);
  o.meteorAt=meteorTime+.78
 }else if(type==='giant'){
  let r=min(.21*W,174*k)*METEOR_SIZE;spawn('giant',clamp(targetX(.10),r,W-r),-r,r,0,H*.32);brake=course+1.3
 }else if(type==='wall'){
  return launchWall(dir)
 }else if(type==='alien'){
  launchRaid(dir)
 }else if(type==='flare'){
  const o=spawn(type,0,0,0);
  o.dir=dir;o.axis=nextFlare();layoutFlare(o);
  o.activeAt=age+FLARE_NOTICE;o.endAt=o.activeAt+FLARE_TIME;
  brake=course+2.4
 }
}
// The wave size is independent of the meteor clock that sets its cadence.
const meteorFactor=()=>.75*METEOR_FREQUENCY*METEOR_RATE;
function meteorCount(original){
 const budget=original*METEOR_DENSITY*meteorFactor()+waveFraction;
 const count=clamp(Math.floor(budget+1e-8),0,original);
 waveFraction=budget-count;
 return count
}
// Credit only actual encounters. Do not multiply the two special rates together.
// A random starting fraction avoids always giving the first bonus to the same trap.
function creditTrap(type){
 const factor=(type==='wind'||type==='ice')?FIELD_RATE:TRAP_RATE;
 const value=(trapCredits[type]??random())+(factor-1);
 const due=value+1e-9>=1;
 trapCredits[type]=value-(due?1:0);
 if(due){
  // Spread fields and pulses over the three skies rather than always consuming
  // them in the long opening just after the first slalom.
  const flexible=type==='wind'||type==='ice'||type==='pulse';
  const earliest=section+(flexible?Math.floor(random()*regions.length):0);
  bonusTraps.push({type,earliest})
 }
}
function dispatchBonus(beforeBeam,local){
 if(!specialRoom()||course<clearUntil||obs.some(o=>o.type==='wall')||echoes.length)return;
 const room=min(beforeBeam,BIOME_SECONDS-local);
 if(room<2.6)return;
 // Use otherwise vacant slots. Never interrupt a wall, a pull or a pending raid.
 for(let i=0;i<bonusTraps.length;i++){
  const {type,earliest,deferred}=bonusTraps[i];
  if(section<earliest||asteroid(type)&&!meteorsReady())continue;
  const field=type==='wind'||type==='ice';
  if((type==='wall'||type==='gate'||type==='flare')&&zone!==CLASSIC)continue;
  if(zone===RED&&(!crosswind||type==='side'||type==='giant'))continue;
  if(field&&obs.some(o=>o.type==='wind'||o.type==='ice'))continue;
  if(type==='wall'&&(blast&&!blast.fired||obs.some(o=>routeTypes.has(o.type)||o.type==='alien'||o.type==='flare')))continue;
  if(obs.some(o=>o.type===type))continue;
  const travel=driftRate()*(asteroid(type)?speed:1);
  const need=type==='wall'?(1+(min(WALL_LIMIT,WALL_START+wallSeries)-1)*WALL_STEP+132*k/H)/(WALL_SPEED*PACE*ASTEROID_PACE*travel):
      field?FIELD_DELAY+EFFECT/travel:type==='rotor'?12/travel:type==='flare'?FLARE_SLOT:3.3/travel;
  // A field can finish before the next visitor, like the regular field at the end of the first biome.
  if(need+.2>room+((zone===RED&&field)||(type==='rotor'&&zone===CLASSIC&&beforeBeam===Infinity)?4.7:0))continue;
  bonusTraps.splice(i,1);
  const duration=event(type);
  if(deferred)creditTrap(type);
  if(type==='wall')nextEvent=max(nextEvent,course+duration);
  return
 }
}
function scheduledEvent(){
 let type=coursePlan[eventIndex++%coursePlan.length];
 if(type==='wind'||type==='ice'){
  if(eventIndex===3)fieldParity=random()<.5;
  type=fieldParity?'ice':'wind';fieldParity=!fieldParity
 }
 if(type!=='side'&&type!=='giant')return type;
 // Special encounters belong to the unchanged course schedule.
 const credit=singleCredit[type]+meteorFactor();
 const count=Math.floor(credit+1e-8);
 singleCredit[type]=credit-count;
 if(count>1)extraRock={type,at:course+1.25};
 return count?type:null
}
// Staggered formations leave a moving passage and press players away from the edges.
function meteorWave(){
 const cols=clamp(Math.round(W/(104*k)),6,9),cell=W/cols;
 const passage=2;
 if(meteorResumeAt){
  opening=clamp(px/W,.17,.83)
 }else if(wave>0){
  if(opening>.69)drift=-1;
  else if(opening<.31)drift=1;
  else if(random()<.23)drift*=-1;
  opening=clamp(opening+drift*rnd(.136,.205),.17,.83)
 }
 const slot=clamp(Math.round(opening*cols-passage/2),0,cols-passage);
 let lanes=[];
 for(let i=0;i<cols;i++)if(i<slot||i>=slot+passage)lanes.push(i);
 const target=clamp(Math.floor(targetX()/cell),0,cols-1);
 for(let i=lanes.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));[lanes[i],lanes[j]]=[lanes[j],lanes[i]]
 }
 if(wave%2&&lanes.includes(target))lanes.unshift(lanes.splice(lanes.indexOf(target),1)[0]);
 const busy=course<brake;
 const base=cols>=8?4:3;
 const count=meteorCount(min(lanes.length,busy?max(2,base-2):base+(storm||wave%4===2?1:0)));
 const pace=H*.31*BASE;
 for(let j=0;j<count;j++){
  const lane=lanes[j],x=(lane+rnd(.38,.62))*cell;
  const r=min(cell*.41,rnd(24,43)*k);
  const u=(lane<slot?1:-1)*rnd(-.17,.23)*cell;
  const v=pace*rnd(.92,1.08);
  const special=zone!==SUN&&age+3<nextVisitor&&!busy&&wave%6===1&&j===count-1&&specialRoom()>0;
  const split=!special&&age>8&&!busy&&r>32*k&&random()<SPLIT_CHANCE;
  const radius=r*METEOR_SIZE,y=-radius-rnd(0,H*.088);
  if(special)spawnWeaver(x,y,radius,u,v);
  else spawn('rock',x,y,radius,u,v,split?rnd(.28,.43)*H:0)
 }
 wave++;
 const beat=.54/DANGER_RATE;
 nextRock=meteorTime+beat*rnd(.92,1.08)*(busy?1.12:storm?.81:1)
}
// The first 20 s teach steering. Later arrivals are timed in real flight seconds.
function startRegion(){
 const base=section*BIOME_SECONDS;
 nextVisitor=base+rnd(5,zone===RED?6.12:9.94-ARRIVAL);
 // Retire the old band at the exact boundary, even during a slow-down.
 obs=obs.filter(o=>!o.solar&&!(o.type==='flare'&&zone!==CLASSIC));
 echoes.length=0;
 planBlasts(base,section);
 if(crosswind)resetMeteorField(false,base);
 if(zone===RED){
  // Start the hunt early enough to clear the beam.
  nextRaid=course+.35;nextEvent=max(nextEvent,course+.6)
 }
 if(zone===SUN){
  clearUntil=course;brake=course;
  sunbeam(base);
  nextRaid=course+BIOME_SECONDS
 }else if(zone===CLASSIC){
  nextRaid=course+.4;nextEvent=course+.2
 }
}
// Replace the entire meteor field at each turn, including off-screen rocks
// and fragments. Use play time for the grace period, even during Shift.
function resetMeteorField(sideways,at){
 crosswind=sideways;extraRock=null;clearUntil=course;
 obs=obs.filter(o=>!asteroid(o.type));
 meteorResumeAt=at+TURN_GAP;
 nextRock=meteorTime
}
function meteorsReady(){return age+1e-8>=meteorResumeAt}
function sideWave(){
 const top=topY(),extent=bottom()-top;
 const rows=clamp(Math.floor(extent/(105*k)),6,11),cell=extent/rows;
 // Adjacent openings always overlap by at least one lane.
 if(meteorResumeAt)riverLane=clamp((py-top)/extent,0,1);
 const gap=clamp(Math.round(riverLane*rows)-1,0,rows-2);
 riverLane=clamp((gap+1+(random()<.5?1:-1))/rows,1/rows,(rows-1)/rows);
 const order=[];
 for(let i=0;i<rows;i++)if(i<gap||i>=gap+2)order.push(i);
 for(let i=order.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]]
 }
 // Carry fractional spawns into the next wave instead of rounding small waves down.
 const baseCount=min(order.length,Math.round(rows*.58));
 const budget=baseCount*STREAM_DENSITY+streamFraction;
 const count=Math.floor(budget+1e-8);
 streamFraction=budget-count;
 for(let j=0;j<count;j++){
  const r=min(cell*.33*OBJECT_SCALE,rnd(24,43)*k*METEOR_SIZE);
  const offset=r+rnd(0,22*k);
  const row=order[j%order.length];
  const o=spawn('rock',streamDir===1?-offset:W+offset,top+(row+rnd(.38,.62))*cell,r,W*STREAM_SPEED*streamDir,0);
  o.stream=true;
  // Send the extra group slightly later so the two-lane route stays open.
  if(j>=baseCount)o.meteorAt=meteorTime+.085*Math.floor(j/baseCount)
 }
 nextRock=meteorTime+.57/DANGER_RATE
}
function updateFlightClock(){
 const seconds=Math.floor(age+1e-8);
 if(seconds===flightSeconds)return;
 award(timePoints(seconds)-timePoints(flightSeconds));
 flightSeconds=seconds;
 if(seconds%BIOME_SECONDS===BIOME_SECONDS-4){
  const coming=(section+1)%regions.length;
  if(coming===SUN)warm(cosmicArt[0],cosmicArt[2]);
  else if(coming===RED)warm(cosmicArt[1],cosmicArt[3])
 }
 const next=Math.floor(seconds/BIOME_SECONDS);
 if(next===section)return;
 section=cleared=next;
 zone=section%regions.length;
 speed=meteorRate(section);
 startRegion();
 biomeBannerUntil=age+1.65;
 announce(regions[zone]+'.');
 playCue('biome')
}
function schedule(){
 const local=age-section*BIOME_SECONDS;
 solarCycle(local);
 if(zone===RED&&local+1e-8>=BIOME_SECONDS/2){
  const phase=Math.floor((local-BIOME_SECONDS/2+1e-8)/RED_INTERVAL);
  const dir=phase%2?-1:1;
  if(!crosswind||streamDir!==dir){
   streamDir=dir;
   resetMeteorField(true,section*BIOME_SECONDS+BIOME_SECONDS/2+phase*RED_INTERVAL)
  }
 }
 if(!blast&&age+1e-8>=nextBlast&&(local>=17.8||extraBlast<Infinity&&local>=8||!obs.some(o=>o.type==='wall')))armBlast();
 // Reserve enough time for a clear, predictable arrival. A shift or a long
 // slalom may leave a late hazard. Retire only that hazard before the pull.
 if(age+1e-8>=nextVisitor){
  for(let j=obs.length-1;j>=0;j--){
   const o=obs[j];
   if(o.solar||o.type==='rock'||o.type==='fish'||o.type==='weaver')continue;
   if(o.type==='wall'||routeTypes.has(o.type))clearUntil=course;
   obs.splice(j,1)
  }
  extraRock=null;launchVisitor()
 }
 const visiting=obs.some(o=>o.type==='visitor');
 if(!visiting&&echoes.length&&age+1e-8>=echoes[0].at&&specialRoom()>=echoes[0].count){
  const echo=echoes.shift();launchRaid(echo.dir,echo.count)
 }
 const beforeBeam=nextVisitor-age;
 const hold=visiting||crosswind||zone===SUN||zone===RED&&local>=5;
 const roomTime=min(beforeBeam,BIOME_SECONDS-local+(zone===CLASSIC?4.7:0));
 if(!hold&&roomTime>3&&!extraRock&&course>=nextEvent&&specialRoom()>0){
  const queued=coursePlan[eventIndex%coursePlan.length];
  const wall=queued==='wall',field=queued==='wind'||queued==='ice';
  const need=wall?(1+(min(WALL_LIMIT,WALL_START+wallSeries)-1)*WALL_STEP+132*k/H)/(WALL_SPEED*PACE*ASTEROID_PACE*speed):
   field?FIELD_DELAY+EFFECT:queued==='rotor'?12:queued==='flare'?FLARE_SLOT:asteroid(queued)?3.3/speed:3.3;
  const conflict=asteroid(queued)&&!meteorsReady()||queued==='flare'&&obs.some(o=>o.type==='flare')||wall&&obs.some(o=>routeTypes.has(o.type)||o.type==='alien'||o.type==='flare')||
    obs.some(o=>o.type==='wall'||field&&(o.type==='wind'||o.type==='ice'));
  const available=(wall||queued==='gate'||queued==='flare')?min(roomTime,BIOME_SECONDS-local):roomTime;
  if(conflict||need+.2>available||queued==='flare'&&zone!==CLASSIC){
   // A constant-speed rotor needs a long opening. Reserve the next suitable
   // slot without letting it block all subsequent traps for several biomes.
   if(queued==='rotor'&&need+.2>available&&zone===CLASSIC&&beforeBeam===Infinity){
    bonusTraps.push({type:scheduledEvent(),earliest:section+1,deferred:true})
   }
   nextEvent=course+.27
  }else{
   const type=scheduledEvent(),duration=type?event(type):0;
   if(type)creditTrap(type);
   const delay=(type==='gate'?3.45:3.18)*EVENT_INTERVAL;
   nextEvent=course+(type==='wall'?duration:type==='flare'?FLARE_SLOT:delay)
  }
 }
 if(!hold&&roomTime>3&&extraRock&&meteorsReady()&&course>=extraRock.at&&specialRoom()>0){
  event(extraRock.type);creditTrap(extraRock.type);extraRock=null
 }
 if(!hold&&roomTime>4.4&&course>=nextRaid&&specialRoom()>0){
  const duringGap=obs.some(o=>o.type==='gate'&&o.elapsed<1.12||o.type==='wall')||
   (zone===CLASSIC&&coursePlan[eventIndex%coursePlan.length]==='wall'&&nextEvent-course<3.6&&beforeBeam>10);
  if(duringGap)nextRaid=course+.47;
  else{event('alien');nextRaid=course+(7.15+rnd(-.28,.28))*EVENT_INTERVAL/DANGER_RATE}
 }
 if(!visiting&&bonusTraps.length)dispatchBonus(beforeBeam,local);
 if(meteorsReady()&&meteorTime>=nextRock&&course>=clearUntil){
  const first=obs.length;
  if(crosswind)sideWave();else meteorWave();
  // On a restart the first wave is born at the rim, with zero elapsed movement.
  if(meteorResumeAt)for(let i=first;i<obs.length;i++)obs[i].atRim=meteorTime;
  meteorResumeAt=0
 }
 if(fishClock>=nextFish){
  const x=age<1?W/2:rnd(35*k,W-35*k);
  spawn('fish',x,-28,20*k*OBJECT_SCALE,0,H*.27*BASE);
  nextFish=fishClock+rnd(2.1,3.2)
 }
}
// Integrate velocity over each time step to give 60 Hz and 144 Hz the same handling.
function steer(value,target,dt,ice,lateral=false){
 // Coast distance at a given velocity equals velocity divided by response rate.
 const rate=ice?4.8/WEATHER_FORCE:lateral?(target===0?23:value*target<0?18:12.5):(target===0?29:value*target<0?31:18);
 const blend=-Math.expm1(-rate*dt);
 const speed=value+(target-value)*blend;
 return [!target&&Math.abs(speed)<.1?0:speed, target*dt+(value-target)*blend/rate]
}
function followPointer(error,speed,dt,frequency){
 // Critically damped spring with an exact time step. Never sail past a stationary target.
 if(Math.abs(error)<.04*k&&Math.abs(speed)<3*k)return [0,error];
 const decay=Math.exp(-frequency*dt);
 const u=speed*CONTROL_PACE-frequency*error;
 const remaining=(error-u*dt)*decay;
 if(error*remaining<=0)return [0,error];
 return [(speed-u*frequency*dt/CONTROL_PACE)*decay,error-remaining]
}
function flyPilot(dt,rate=worldRate(),weatherTime=dt){
 let [dx,dy]=direction();
 const d=hypot(dx,dy);
 const move=PILOT_SPEED*ZOOM*k;
 const lateral=move*SIDE_SPEED,travel=weatherTime*CONTROL_PACE;
 if(dt>1e-8){
  const ice=obs.some(o=>o.type==='ice'&&inField(o,px,py));
  if(aim&&!ice){
   // Use a single direction for long drags, then brake smoothly at the pointer.
   const ex=aim.x-px,ey=aim.y-py,dist=hypot(ex/SIDE_SPEED,ey/(ey<0?FORWARD_SPEED:1)),frequency=29;
   if(dist>2*move*CONTROL_PACE/frequency){
    const [sx,mx]=steer(vx,move*ex/dist,dt,false,true);
    const [sy,my]=steer(vy,move*ey/dist,dt,false,true);
    vx=sx;vy=sy;px+=mx*CONTROL_PACE;py+=my*CONTROL_PACE
   }else{
    const [sx,mx]=followPointer(ex,vx,dt,frequency);
    const [sy,my]=followPointer(ey,vy,dt,frequency);
    vx=sx;vy=sy;px+=mx;py+=my
   }
  }else{
   const m=move/max(1,d);
   const [sx,mx]=steer(vx,dx*m*SIDE_SPEED,dt,ice,true),[sy,my]=steer(vy,dy*m*(dy<0?FORWARD_SPEED:1),dt,ice);
   vx=sx;vy=sy;px+=mx*CONTROL_PACE;py+=my*CONTROL_PACE
  }
  if(!inv()){
   const slow=rate;
   for(const o of obs){
    if(o.type==='wind'&&inField(o,px,py)){
     px+=o.dir*(move*BASE_MOVE/PILOT_SPEED)*travel*.53*WEATHER_FORCE*slow
    }
   }
  }
 }
 const side=31*k*PILOT_SCALE;
 px=clamp(px,side,W-side);py=clamp(py,topY(),bottom());
 if((px<=side&&vx<0)||(px>=W-side&&vx>0))vx=0;
 if((py<=topY()&&vy<0)||(py>=bottom()&&vy>0))vy=0;
 const bank=reduce?0:clamp(vx/lateral,-1,1)*.20;
 tilt+=(bank-tilt)*(-Math.expm1(-11*dt))
}
function tick(dt){
 // Run inputs, score and ability timers in real play time.
 const slowed=min(slowLeft,dt);
 const shiftRate=dt>0?1-(1-SLOW_RATE)*slowed/dt:1;
 if(slowLeft>0){
  slowLeft-=slowed;
  if(slowLeft<1e-8){slowLeft=0;stopVoice(slowVoice);mixMusic()}
 }
 const oldSpeed=speed,oldSection=section;
 age+=dt;
 updateFlightClock();
 // Score, biome changes and ability timers use real play time.
 // Integrate the exact fraction of this step on each side of a biome boundary.
 const after=clamp(age-section*BIOME_SECONDS,0,dt);
 const scaled=(dt-after)*oldSpeed+after*speed;
 const controlTime=oldSection===section?dt*handlingRate(section):
  (dt-after)*handlingRate(oldSection)+after*handlingRate(section);
 const redTime=zone===RED?clamp(age-section*BIOME_SECONDS-BIOME_SECONDS/2,0,dt):0;
 const slowedPart=section!==oldSection&&oldSection%regions.length===RED?dt-after:redTime;
 const drift=dt>0?1-.5*slowedPart/dt:driftRate();
 const rate=shiftRate*drift,clock=dt*rate,h=clock*PACE;
 const meteorDelta=scaled*rate,meteorStep=meteorDelta*PACE*ASTEROID_PACE;
 meteorTime+=meteorDelta;
 const fishStep=controlTime*rate;
 fishClock+=fishStep;
 rockClock+=dt*rate;
 world+=clock;
 course+=clock;
 storm=age>=20&&age%20<EFFECT;
 schedule();scroll+=h*H*.085*BASE;shake=max(0,shake-dt);
 flyPilot(controlTime*drift,rate,dt*drift);
 const guest=obs.find(o=>o.type==='visitor');
 if(guest)pullShip(guest,dt,rate);
 if(blast){stepBlast();if(!lives)return}
 findCorridors();
 for(let j=obs.length-1;j>=0;j--){
  let o=obs[j],q=o.type;
  if(q==='visitor'){
   if(age+1e-8>=o.until+DEPARTURE)obs.splice(j,1);
   continue
  }
  if(routeTypes.has(q)){
   if(stepRoute(o,clock))obs.splice(j,1);
   if(!lives)return;
   continue
  }
  if(o.endAt!=null&&age+1e-8>=o.endAt){obs.splice(j,1);continue}
  if(world<o.wait||meteorTime<o.meteorAt||meteorTime===o.atRim)continue;
  if(q==='flare'){
   if(age+1e-8<o.activeAt)continue;
   const inside=inFlare(o,px,py,19*k*HIT_SCALE);
   if(o.solar&&!inside)o.hit=false;
   if(!o.hit&&!inv()&&inside){
    o.hit=true;hit(o);if(!lives)return
   }
   continue
  }
  if(q==='alien'){
   if(rockClock<o.born)continue;
   // The hunter follows the first biome clock, still affected by Shift.
   chase(o,dt*rate);
   if(o.stage===2&&(o.x<-o.r||o.x>W+o.r||o.y<-o.r||o.y>H+o.r)){
    obs.splice(j,1);award(2,px,py,'ÚNIK','#97fbea');continue
   }
  }
  if(q!=='alien'){
   const step=q==='fish'?fishStep*PACE:asteroid(q)?meteorStep:h;
   o.x+=step*o.u;o.y+=step*o.v;o.a+=o.spin*step;
   if(q==='weaver')advanceWeaver(o,step)
  }
  if(q==='rock'&&o.i&&o.y>=o.i){
   obs.splice(j,1);
   for(let b of [-1,1])spawn('rock',o.x+b*o.r*.38,o.y,o.r*.58,o.u+116*ZOOM*b*k,o.v*1.04);
   burst(o.x,o.y,'#f19579',6);continue
  }
  if(!o.stream&&(q==='rock'||q==='weaver'))clearOpening(o,meteorStep);
  // Ignore distant rows until close enough to collect a near miss.
  if(q==='wall'&&Math.abs(py-o.y)>o.r+75*k){
   if(o.y>H+o.r+35)obs.splice(j,1);
   continue
  }
  // Keep fish as easy to collect as before. Hazards use the smaller contact shape.
  const reach=k*(q==='fish'?PILOT_SCALE:HIT_SCALE);
  const gap=flightGap(o,reach);
  if(gap<=0){
   if(cloaked()&&q!=='fish'){o.used=true;continue}
   if(q==='wall'){
    if(!o.used){o.used=true;hit(o);if(!lives)return}
    continue
   }
   obs.splice(j,1);
   if(q==='fish')pickup(o);else hit(o);
   if(!lives)return;
   continue
  }
  if(!o.used&&asteroid(q)){
   if(gap<15*k&&inv())o.used=true;
   o.closest=min(o.closest,gap);
   if(!o.used&&o.closest<15*k&&gap>25*k&&((o.x-px)*o.u+(o.y-py)*o.v)>0){
    o.used=true;if(!inv())graze(o)
   }
  }
  const extent=o.r+(o.span||0);
  if(o.y>H+extent+35||o.x<-extent-45||o.x>W+extent+45)obs.splice(j,1)
 }
 fx=fx.filter(q=>age-q.b<.72)
}
function gateArt(x,y,half,width,scale,clock){
 const length=half/scale;
 for(const side of [-1,1]){
  g.save();g.translate(x,y);g.scale(side*scale,scale);
  const len=max(0,(side>0?width-x:x)/scale-length);

  rect(length,-12,len,24,5,'#311339','#ff407c',2);
  rect(length,-7,len,14,4,grad(-7,7,'#ff315b','#ffb691','#ff315b'));
  rect(length,-1.7,len,3.4,1.5,'#fff6db');
  for(let u=length+24;u<length+len-8;u+=48){
   path('M'+u+' -8l-7 8 7 8',null,'#66165399',4)
  }
  at(length,0,1,0,()=>{
   glow(0,0,49,'#ff427da0');
   path('M0 -26H12L23 -14V14L12 26H0L-8 15V-15Z',grad(-26,26,'#d7eaff','#7068aa','#342859'),ink,3.5);
   rect(-6,-18,8,36,4,'#70ffdf',ink,2);
   for(let j of [-1,0,1])rect(7,9*j-2,9,4,2,'#321340');
   for(let j=0;j<2;j++){
    if(j&&length<49)break;
    const z=-min(length-15,19+j*14+(reduce?0:3*sin(clock*5)));
    sketch('M'+z+' -9l-9 9 9 9',null,ink,7);
    sketch('M'+z+' -9l-9 9 9 9',null,'#6affda',3.6)
   }
  });g.restore()
 }
}
function rotorArt(x,y,r,angle,scale){
 at(x,y,scale,angle,()=>{
  const len=r/scale;

  for(let j=0;j<2;j++){
   g.rotate(PI);
   rect(0,-10,len,20,10,'#4e204b',ink,3);
   rect(0,-7,len,14,7,grad(-7,7,'#fffdb3','#ffad31','#ff4b37'));
   for(let u=32;u<len-12;u+=19)path('M'+u+' -7l6 14',null,'#5b1d49',5);
   glow(len,0,35,'#ff9042cc');oval(len,0,11,11,'#ff753f',ink,3);
   oval(len,0,6,6,'#fff8a0')
  }
  oval(0,0,25,25,grad(-25,25,'#d6eeff','#806295','#3c2659'),ink,4);
  for(let j=0;j<6;j++){g.rotate(PI/3);oval(19,0,2.4,2.4,ink)}
  oval(0,0,14,14,'#ff7444',ink,3);oval(0,0,7,7,'#fff89f')
 })
}
// Only circular traps telegraph their footprint, without a timer or icon.
function circlePreview(x,y,r,unit,orange=false){
 const tint=orange?'#ff8b38':'#ff4875';
 g.save();
 const fill=g.createRadialGradient(x,y,0,x,y,r);
 fill.addColorStop(0,tint+'10');fill.addColorStop(.79,tint+'2e');fill.addColorStop(1,tint+'64');
 oval(x,y,r,r,fill,'#200f34cc',6.5*unit);
 oval(x,y,r,r,null,orange?'#ffc068':'#ff83a0',3.6*unit);
 oval(x,y,r,r,null,'#fff7dd',1.3*unit);
 g.restore()
}
function pulseArt(x,y,r,hot,s){
 if(!hot){circlePreview(x,y,r,s);return}
 glow(x,y,r*1.3,'#ff4669bb');
 oval(x,y,r,r,'#ff245b79','#ff3e73',3*s);
 oval(x,y,r*.76,r*.76,null,'#fffacd9a',3*s);
 oval(x,y,r*.43,r*.43,null,'#ffbbcfaa',5*s);
 star(x,y,27*s,'#fffae7')
}
function windArt(x,y,w,r,d,s,elapsed){
 const left=x-w/2;
 g.save();g.beginPath();g.rect(left,y-r,w,2*r);g.clip();
 rect(left,y-r,w,2*r,0,grad(y-r,y+r,'#4499ff44','#5ec8ff22','#71dfff44'));
 rect(left,y-r,w,2*r,0,null,'#83deffc0',4*s);
 for(let row=-1;row<=1;row++){
  const stride=114*s,offset=((reduce?0:elapsed*143*s)+Math.abs(row)*58*s)%stride;
  for(let u=offset-stride;u<w+stride;u+=stride){
   at(d>0?left+u:left+w-u,y+row*r*.52,s,d>0?0:PI,()=>{
    path('M-29 0H19M11 -9L21 0L11 9M24 -9L34 0L24 9',null,row?'#97efff79':'#affaffaf',3.5)
   })
  }
 }
 g.restore()
}
function iceArt(o){
 const w=2*o.halfWidth,h=2*o.r,x=o.x-o.halfWidth,y=o.y-o.r;
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
  rect(x,y,w,h,0,grad(y,y+h,'#79eeff24','#c1efff5e','#72eeff24'),'#bdeeffbb',4*obstacleUnit()*WEATHER_SIZE);
 for(let j=0;j<28;j++){
  const drift=reduce?0:o.elapsed;
  at(x+((drift*28+j*63)*OBSTACLE_SCALE*WEATHER_SIZE)%w,o.y+h*.41*sin(j*77+drift*.7),obstacleUnit()*WEATHER_SIZE,drift+j,()=>{
   for(let f=0;f<3;f++){g.rotate(PI/3);path('M-6 0H6',null,'#defaffaa',1.8)}
  })
 }
 g.restore()
}

function drawRoute(o){
 if((o.type==='wind'||o.type==='ice')&&age+1e-8<o.activeAt)return;
 if(o.type==='gate'&&o.elapsed<.65)return;
 const unit=obstacleUnit();
 g.save();
 if(o.type==='gate')gateArt(o.x,o.y,o.r,W,unit,o.elapsed);
 if(o.type==='rotor')rotorArt(o.x,o.y,o.r,o.a,unit);
 if(o.type==='pulse')pulseArt(o.x,o.y,o.r,age+1e-8>=o.activeAt,unit);
 if(o.type==='wind'||o.type==='ice'){

  if(o.type==='wind')windArt(o.x,o.y,2*o.halfWidth,o.r,o.dir,unit*WEATHER_SIZE,o.elapsed);
  else iceArt(o)
 }
 g.restore()
}
function alienHead(x,y,s,tilt,scale=PORTRAIT_SCALE){
 at(x,y,s*scale,reduce?0:tilt,()=>{
  const edge='#ff699f';
  glow(0,0,56,'#f3408975');
  oval(0,0,31,34,'#38153eeb',edge,2.4);
  const face=sprite(alienPhoto,384);
  if(face){
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
   g.drawImage(face,-36,-36,72,72)
  }

 })
}
function visitorArt(x,y,size,power=0){
 at(x,y,size/160,0,()=>{
  glow(0,-51,126,power?'#29ffe254':'#6d78ff50');
  oval(0,0,63,14,'#110e3f','#74f5ff',2.4);
  oval(0,-5,71,16,grad(-21,9,'#94fbff','#677bfa','#2a2388'),'#0c163b',2.7);
  const guest=sprite(visitorPhoto,512);
  if(guest){
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
   g.drawImage(guest,-80,-158,160,160)
  }
  path('M-71 -6Q0 21 71 -6Q65 15 0 16Q-65 15 -71 -6Z','#25255c','#7fb3ff',2);
  for(let i=-3;i<=3;i++){
   const u=19*i,v=11-i*i*.92;
   const on=power&&(reduce||sin(i*1.65+t*7)>.1);
   if(on)glow(u,v,10,'#70fff8b0');
   oval(u,v,4.4,2.1,on?'#fffbd1':'#66ffeb')
  }
  oval(0,17,17,4,power?'#c3fff4':'#81c4ff','#073656',1.8)
 })
}
function drawVisitor(o){
 const lit=o.pulling&&!cloaked(),size=o.size;
 const sx=o.x,sy=o.y+size*.10,dx=px-sx,dy=py-sy,length=hypot(dx,dy);

 if(lit&&length>12*k)at(sx,sy,1,Math.atan2(dy,dx),()=>{
  const base=size*.068,tip=34*k*OBJECT_SCALE;
  const ray=g.createLinearGradient(0,0,length,0);
  ray.addColorStop(0,'#83fff4a8');ray.addColorStop(.48,'#45eaff42');ray.addColorStop(1,'#58ffa522');
  g.beginPath();g.moveTo(0,-base);g.lineTo(length,-tip);g.lineTo(length,tip);g.lineTo(0,base);g.closePath();
  g.fillStyle=ray;g.fill();g.lineWidth=1.5*k;g.strokeStyle='#98fff780';g.stroke();
  const total=clamp(Math.round(length/(78*k)),3,12);
  for(let j=0;j<total;j++){
   const f=(j+1-(reduce?.5:((age-o.begin)*2.1%1)))/total;
   const r=base+(tip-base)*f;
   oval(f*length,0,r*.26,r,null,'#8effec8c',1.7*k);
   at(f*length,0,k*.73,0,()=>path('M6 -8L-3 0L6 8',null,'#d3fff2',3.3))
  }
 });
 visitorArt(o.x,o.y,size,lit);

}
function drawHunter(o){
 if(rockClock<o.born)return;
 if(o.stage===2){
  at(o.x,o.y,k*hunterScale(),Math.atan2(o.dy,o.dx),()=>{
   path('M0 -20L-127 0L0 20Z','#ff255d9a');
   path('M0 -9L-87 0L0 9Z','#ffce7e')
  })
 }
 alienHead(o.x,o.y,k,o.stage===2?.2*o.dx:.15*sin(t*5),hunterScale())
}
// The same normalized, stationary target drives the mark, impact and artwork.
const blastRadius=()=>OBJECT_SCALE*min(128*k,.185*W,.24*(bottom()-topY()));
function blastArea(){
 const top=topY(),height=bottom()-top;
 return {x:blast.lane*W,y:top+blast.row*height,r:blastRadius()}
}
// Spread each extra blast over a different visit to each dimension.
function planBlasts(base,level){
 const budget=blastCredits[level%3]+DANGER_RATE;
 const count=Math.floor(budget+1e-8);
 blastCredits[level%3]=budget-count;
 blast=null;
 nextBlast=base+rnd(2.1,count>1?7.2:16.75);
 extraBlast=count>1?base+rnd(11,16.75):Infinity
}
function armBlast(){
 const top=topY(),height=bottom()-top;
 // Place the mark beside the pilot, leaving the ship visible even when stationary.
 const angle=rnd(0,T),offset=.62*blastRadius();
 const x=targetX(),y=targetY()-top;
 const within=(a,b,range,margin)=>clamp(a+(a+b<margin||a+b>range-margin?-b:b),margin,range-margin);
 blast={at:age+CIRCLE_NOTICE,fired:false,
  lane:within(x,cos(angle)*offset,W,30*k)/W,
  row:within(y,sin(angle)*offset,height,44*k)/height};
 nextBlast=extraBlast;extraBlast=Infinity
}
function stepBlast(){
 if(!blast.fired&&age+1e-8>=blast.at){
  blast.fired=true;
  const {x,y,r}=blastArea();
  if(!inv()&&hypot(px-x,py-y)<=r)hit({type:'blast'});
 }
 if(age>=blast.at+.43)blast=null
}
function drawBlast(){
 const {x,y,r}=blastArea();
 if(!blast.fired){circlePreview(x,y,r,k,true);return}
 const p=clamp((age-blast.at)/.43,0,1);
 at(x,y,r,0,()=>{
  g.globalAlpha*=1-p;
  const fire=g.createRadialGradient(0,0,0,0,0,1);
  fire.addColorStop(0,'#fff9b8');fire.addColorStop(.4,'#ffb229');fire.addColorStop(1,'#ff392399');
  oval(0,0,1,1,fire,'#fff8ae',.035);
  if(!reduce){
   for(let j=0;j<24;j++){
    const a=j*T/24,dist=(.62+.48*p)*(.85+.15*sin(j*77));
    at(cos(a)*dist,sin(a)*dist,1,a,()=>{
     const d=(1-p)*(.23+.09*sin(j*31));
     sketch('M'+(-d)+' 0L0 -.035L'+d+' 0L0 .035Z',j%3?'#fff9b1':'#ff6119');
     oval(.21+.08*cos(j*71),0,.035,.025,'#fff5b2')
    })
   }
   oval(0,0,.09+.9*p,.09+.9*p,null,'#fffadd',.05)
  }
 })
}
function showFlareWarning(o){
 const unit=k,r=o.r,len=hypot(W,H);
 at(o.x,o.y,1,o.a,()=>{
  g.save();g.beginPath();g.rect(-r,-len,2*r,2*len);g.clip();
  g.fillStyle='#ffae291d';g.fillRect(-r,-len,2*r,2*len);
  g.beginPath();
  for(let v=-len-2*r;v<len;v+=36*unit){g.moveTo(-r,v);g.lineTo(r,v+2*r)}
  g.lineWidth=5*unit;g.strokeStyle='#ffcb5640';g.stroke();g.restore();
  g.setLineDash([12*unit,8*unit]);g.lineWidth=3*unit;g.strokeStyle='#ffdb75';
  for(let x of [-r,r]){g.beginPath();g.moveTo(x,-len);g.lineTo(x,len);g.stroke()}
 });
 const scale=min(max(k*1.08,UI*view*.94),W/247);
 const x=clamp(o.x,109*scale,W-109*scale),y=clamp(o.y,topY()+9*scale,bottom()-12*scale);
 at(x,y,scale,0,()=>{
  rect(-100,-17,200,34,17,'#36172bfa','#ffd366',1.8);
  at(-80,0,1,0,()=>{
   for(let j=0;j<8;j++){g.rotate(PI/4);rect(-1,-11,2,4,1,'#ffce60')}
   oval(0,0,5,5,'#ffce60')
  });
  text('SLUNEČNÍ ERUPCE',12,0,16,'#ffedb9',154)
 })
}
function drawSolarBand(o){
 if(age+1e-8<o.activeAt)return;
 const r=o.r,len=hypot(W,H),unit=obstacleUnit(),tint='#ffeb99';
 const clock=reduce?0:t;
 at(o.x,o.y,1,o.a,()=>{
  g.save();g.beginPath();g.rect(-r,-len,2*r,2*len);g.clip();
  const heat=g.createLinearGradient(-r,0,r,0);
  heat.addColorStop(0,'#ffbc3fbf');
  heat.addColorStop(.24,'#ff5b2180');
  heat.addColorStop(.5,'#eb2e2f5c');
  heat.addColorStop(.76,'#ff5b2180');
  heat.addColorStop(1,'#ffbc3fbf');
  g.fillStyle=heat;g.fillRect(-r,-len,2*r,2*len);

   for(let j=0;j<12;j++){
    const u=r*.86*sin(j*11+clock*1.3),v=len*(((j*.618+clock*.28)%1)-.5)*1.6;
    glow(u,v,min(140*unit,r*1.8),'#ffb627c0')
   }
   for(let j=0;j<42;j++){
    const u=r*.93*sin(7*j+.45*clock),v=len*(((j*.413+clock*.41)%1)-.5)*1.6;
    rect(u,v,2.4*unit,(8+j%6*4)*unit,unit,'#ffe178a3')
   }

  g.restore();
  for(let d of [-1,1]){
   const edge=d*r;

   g.beginPath();g.moveTo(edge,-len);g.lineTo(edge,len);
   g.lineWidth=7*unit;g.strokeStyle='#55172cba';g.stroke();
   g.lineWidth=4*unit;g.strokeStyle=tint;g.stroke()
  }
 });

}
function hazard(o){
 let {x,y,r,i,type:q}=o;
 if(routeTypes.has(q)){drawRoute(o);return}
 if(q==='fish'){fish(x,y,k*OBJECT_SCALE,sin(t*4)*.21);return}
 if(q==='weaver'){specialRock(o);return}
 if(q==='flare'){drawSolarBand(o);return}
 if(q==='alien'){drawHunter(o);return}
 if(world<o.wait||meteorTime<o.meteorAt)return;
 if(o.stream&&!reduce){
  const end=x-Math.sign(o.u)*3*r;
  const tail=g.createLinearGradient(end,y,x,y);
  tail.addColorStop(0,'#ff466700');tail.addColorStop(1,'#ffb15e90');
  sketch('M'+end+' '+y+'L'+x+' '+(y-.55*r)+'V'+(y+.55*r)+'Z',tail)
 }
 meteor(x,y,r,o.a,q==='rock'&&i)
}
function drawHiddenPilot(body){
  at(px,py+5*body,body,0,()=>{
   const remaining=clamp((cloakEnd-age)/CLOAK_TIME,0,1);
   const covered=catSprite(true,true);
   glow(0,0,55,'#25e3ffad');
   oval(0,0,35,35,'#0e1848c0','#61ebff90',1.8);
   if(covered)at(0,0,1,tilt,()=>{
    const size=66,h=size*covered.height/covered.width;
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    g.drawImage(covered,-size/2,-h/2,size,h)
   });
   g.beginPath();g.arc(0,0,36,-PI/2,-PI/2+T*remaining);
   g.strokeStyle='#9bfff1';g.lineWidth=2.8;g.stroke()
  })
}
function pilot(){
 const body=k*PILOT_SCALE,hidden=cloaked();
 if(!hidden)drawVisiblePilot(body);
 for(let q of fx){
  let dt=age-q.b+(mode==='dying'?death*.6:0),d=dt/.72;g.globalAlpha=max(0,1-d*d);
  if(q.msg)text(q.msg,clamp(q.x,77,W-77),max(100,q.y-44-54*d),23,q.col,150,5);
  else if(d<.78)at(q.x+q.dx*dt,q.y+q.dy*dt+42*dt*dt,q.r*(1-d),d*8,()=>path('M-1 -1L1 -.6L.5 1L-.8 .7Z',q.col));
  g.globalAlpha=1
 }
 if(hidden)drawHiddenPilot(body);
}
function drawVisiblePilot(body){
 if(!reduce){
  at(px,py,body,tilt,()=>{
   for(let j of [-1,1]){
    let len=28+13*min(3,BASE*speed)+min(32,hypot(vx,vy)*.032);
    sketch('M'+(j*15-4)+' 32L'+(j*15-vx*.023)+' '+(34+len)+'L'+(j*15+4)+' 32Z',grad(31,35+len,'#74f9ffc9','#3655ff00'))
   }
  })
 }
 if(age<safe&&lives)g.globalAlpha=.73+.18*sin(age*15);
 captain(px,py,.358*body,tilt,!lives,true);
 g.globalAlpha=1;
}
const buttons={};
let drawn=0;
function button(id,x,y,w,h,label,fn,touch=false){
 let b=buttons[id];
 if(!b){b=document.createElement('button');buttons[id]=b;$('#actions').appendChild(b);b.hidden=true}
 b.drawn=drawn;
 let key=[x,y,w,h,W,H,label,mode,page].join();
 if(b.hidden||b.dataset.x!==key){
  b.dataset.x=key;b.hidden=false;b.title=label;b.setAttribute('aria-label',label);
  b.style.cssText='left:'+(x-w/2)*100/W+'%;top:'+(y-h/2)*100/H+'%;width:'+100*w/W+'%;height:'+100*h/H+'%';
  b.onclick=fn;
  // Abilities react on touch-down, without waiting for the click.
  b.onpointerdown=touch?e=>{if(e.pointerType==='touch')fn()}:null
 }
}
// A button that the current screen did not draw is hidden. The others keep keyboard focus.
function sweepButtons(){
 for(const id in buttons){
  const b=buttons[id];
  if(b.drawn!==drawn&&!b.hidden)b.hidden=true
 }
}
function chip(id,x,y,w,label,fn,on=false,enabled=true){
 rect(x-w/2,y-22,w,44,22,on?'#6946cd':'#130f3dde',on?'#c3abff':'#8d8ade',2);
 text(label,x,y,17,white,w-17);if(enabled)button(id,x,y,w,45,label,fn)
}
function action(x,y,label,fn=start,enabled=true){
 rect(x-146,y-32,292,78,39,ink,ink,7);
 rect(x-146,y-36,292,77,39,'#e17a27',ink,4);
 rect(x-146,y-39,292,73,37,grad(y-39,y+33,'#fff688','#ffbc24'),ink,4);
 path('M'+(x-108)+' '+(y-28)+'h216',null,'#ffffff82',3);
 at(x-100,y-2,1,0,()=>path('M-9 -14L13 0L-9 14Z',ink,ink,4));
 text(label,x+16,y-2,29,ink,186);
 if(enabled)button('go',x,y,292,79,label,fn)
}
function closePage(){change(back||'menu')}
function hud(){
 let inFlight=mode==='play',small=W<565;
 if(mode!=='menu'&&!freeMode&&!inFlight&&mode!=='dying'&&mode!=='pause'){
  let w=small?113:161;
  rect(13,17,w,46,23,'#0e0b32e8','#8480d2',2);
  at(38,40,.92,0,()=>{
   path('M-8 -8H-15Q-14 3 -5 3M8 -8H15Q14 3 5 3M0 1V11M-7 12H7',null,gold,3);
   path('M-10 -12H10Q11 4 0 6Q-11 4 -10 -12',gold);star(0,-5,5,white)
  });
  text((small?'':'Rekord ')+best,32+w/2,41,18,white,w-53)
 }
 if(mode==='dying')return;
 let menu=mode==='menu',p=mode==='pause',full=fullScreen();
 const slot=i=>W-(small?30+47*i:38+56*i),side=small?42:47;
 for(let i=0;i<3;i++){
  let x=slot(i);
  oval(x,40,side/2-.5,side/2-.5,'#100d39de','#8f8ed6',2);
  at(x,40,small?.9:1,0,()=>{
   if(!i){
    path('M-13 -5H-7L0 -11V11L-7 5H-13Z',white);
    path(muted?'M6 -5L15 5M6 5L15 -5':'M5 -5Q10 0 5 5M10 -10Q20 0 10 10',null,white,3)
   }else if(i===2){
    for(let n=0;n<4;n++){
     path(full?'M-12 -4H-4V-12':'M-11 -3V-11H-3',null,white,3);
     g.rotate(PI/2)
    }
   }else if(inFlight){for(let d of [-1,1])rect(5*d-3,-10,6,20,2,white)}
   else if(menu)text('?',0,1,28);
   else path('M-8 -8L8 8M8 -8L-8 8',null,white,3)
  })
 }
 button('fullscreen',slot(2),40,side,side,full?'Zpět do okna (F)':'Celá obrazovka (F)',()=>switchScreen());
 button('snd',slot(0),40,side,side,muted?'Zapnout zvuk':'Vypnout zvuk',()=>{muted=!muted;sound();save();tone(680)});
 button('alt',slot(1),40,side,side,inFlight?'Pauza':menu?'Pravidla':p?'Zpět do hry':'Zavřít',()=>{
  if(inFlight||p)pause();else if(menu){page=0;back=mode;change('help')}
  else if(mode==='over')change('menu');else closePage()
 })
}
function flightModes(x,y,width){
 const gap=16,w=min(215,(width-gap)/2);
 for(const free of [false,true]){
  const cx=x+(free?1:-1)*(w+gap)/2,left=cx-w/2;
  const top=free?'#9bfff2':'#fff688',bottom=free?'#29dacd':'#ffbc24';
  const label=free?'FREE MODE':'HRÁT';
  rect(left,y-32,w,78,32,ink,ink,6);
  rect(left,y-36,w,77,32,free?'#178997':'#e17a27',ink,4);
  rect(left,y-39,w,73,32,grad(y-39,y+33,top,bottom),ink,4);
  const iconX=cx-(free?min(73,w*.358):49);
  at(iconX,y-2,1,0,()=>{
   if(free)path('M0 0C-16 -23 -16 23 0 0C16 -23 16 23 0 0Z',null,ink,3.8);
   else path('M-6 -9L8 0L-6 9Z',ink,ink,3)
  });
  text(label,cx+15,y-2,free?23:26,ink,free?w-62:min(w-58,76));
  button(free?'free':'go',cx,y,w,79,label,()=>start(free?'free':false))
 }
}
// The controls are drawn in the same logical coordinates as the menu and buttons.
const touchControls=mediaQuery('(pointer: coarse)');
function keycap(x,y,w,h,key,kind=0){
 const palette=[['#ffffff','#dcdcff','#7776b5'],['#b9fff4','#54efd9','#1a9c9b'],['#e3ebff','#a9c4ff','#6873ba']][kind];
 const left=x-w/2,top=y-h/2,round=min(9,h*.22);
 rect(left,top+4,w,h,round,palette[2],'#0c092a',2.4);
 rect(left,top,w,h,round,grad(top,top+h,palette[0],palette[1]),'#ffffff9c',1.2);
 if(typeof key==='number'){
  at(x,y,h/27,key*PI/2,()=>path('M0 7V-7M-6 -1L0 -7L6 -1',null,ink,2.7))
 }else{
  const f=h<30?16:key.length===1?22:18;
  text(key,x,y+(key==='Mezerník'?-2:0),f,ink,w-8);
  if(key==='Mezerník')rect(x-w*.27,y+h*.29,w*.54,2.2,1.1,'#117b82')
 }
}
function keyCluster(x,y,arrows,scale){
 at(x,y,scale,0,()=>{
  const keys=arrows?[0,3,2,1]:['W','A','S','D'];
  keys.forEach((v,i)=>keycap(i?(i-2)*32:0,i?15:-17,27,25,v))
 })
}
function drawControlIcon(type,x,y,scale,color){
 at(x,y,scale,0,()=>{
  if(type==='mouse'){
   rect(-12,-19,24,38,12,null,color,3);
   rect(-2,-13,4,10,2,color);
   path('M-20 0H-32L-27 -5M-32 0L-27 5M20 0H32L27 -5M32 0L27 5',null,color,2.8)
  }else if(type==='touch'){
   path('M-9 -5H-24M-19 -10L-24 -5L-19 0 M9 -5H24M19 -10L24 -5L19 0',null,color,2.8);
   path('M-5 19L-14 8Q-15 3 -10 4L-4 9V-10C-4 -15 3 -15 3 -10V1Q15 1 16 7L13 19Z',color,ink,1.4)
  }else if(type==='hide'){
   path('M-15 0Q0 -18 15 0Q0 18 -15 0Z',null,color,2.6);
   oval(0,0,4,4,color);
   path('M-12 -12L12 12',null,'#181940',6);
   path('M-12 -12L12 12',null,color,2.6)
  }else if(type==='stop'){
   for(let i=0;i<6;i++){
    path('M0 0V-15 M-5 -11L0 -6L5 -11',null,color,2.5);
    g.rotate(PI/3)
   }
  }else if(type==='pause'){
   for(const d of [-1,1])rect(6*d-3.5,-11,7,22,2.5,color)
  }else if(type==='full'){
   for(let i=0;i<4;i++){path('M-12 -5V-12H-5',null,color,3);g.rotate(PI/2)}
  }
 })
}
function menuControls(wide){
 const touch=touchControls.matches,compact=!wide&&!touch;
 const w=min(W-(wide?72:24),touch?870:1160),x=(W-w)/2;
 const h=compact?140:touch&&!wide?110:142;
 const y=wide?H-97:H-15-h/2;
 const top=y-h/2;
 rect(x,top+5,w,h,25,'#07061dbf');
 rect(x,top,w,h,25,grad(top,top+h,'#26215bf5','#131136fa'),'#726bb9',2);
 function separator(u){
  rect(u-.6,top+22,1.2,h-44,.6,grad(top+22,top+h-22,'#948ddb20','#bab1ff96','#948ddb20'))
 }
 if(touch){
  const cells=[['touch','Táhnout',white],['stop','Zpomalit','#b9ccff'],['hide','Zmizet','#64f7e0'],['pause','Pauza',white]];
  const cell=w/4;
  cells.forEach(([icon,label,col],i)=>{
   const u=x+cell*(i+.5);
   if(i)separator(x+cell*i);
   drawControlIcon(icon,u,y-15,wide?1.52:1.16,col);
   text(label,u,y+25,wide?21:17,col,cell-10)
  });
  return
 }
 if(compact){
  const split=x+w*.39,u=x+w*.195,other=x+w*.695;
  separator(split);
  keyCluster(u-32,y-23,false,.59);keyCluster(u+32,y-23,true,.59);
  text('Pohyb',u,y+15,17,white,w*.36);
  text('nebo tažení myší',u,y+37,14,'#bfc1ed',w*.35);
  const a=other-w*.14;
  keycap(a,y-40,94,28,'Mezerník',1);text('Zmizet',other+w*.115,y-39,16,white,w*.28);
  keycap(a,y+1,94,28,'Shift',2);text('Zpomalit',other+w*.115,y+2,16,white,w*.29);
  keycap(a-32,y+42,25,24,'P');text('Pauza',a+8,y+42,14,white,47);
  keycap(other+3,y+42,25,24,'F');text('Celá obrazovka',other+64,y+42,14,white,min(w*.219,96));
  return
 }
 const stops=[0,.251,.394,.578,.742,.850,1];
 const col=['#f0efff','#f0efff','#69f4df','#b9d1ff','#f0efff','#f0efff'];
 const names=['Pohyb','Tažení myší','Zmizet','Zpomalit','Pauza','Celá obrazovka'];
 const scale=min(1,w/1050);
 for(let i=0;i<6;i++){
  const cw=w*(stops[i+1]-stops[i]),u=x+w*stops[i]+cw/2;
  if(i)separator(x+w*stops[i]);
  if(i===0){
   keyCluster(u-61*scale,y-17,false,scale);keyCluster(u+61*scale,y-17,true,scale);
   text('/',u,y-16,20,'#a49fd6')
  }else if(i===1)drawControlIcon('mouse',u,y-14,scale*1.14,white);
  else{
   const key=['','','Mezerník','Shift','P','F'][i],kw=[0,0,144,100,47,47][i];
   keycap(u,y-17,min(cw-19,kw),41,key,i===2?1:i===3?2:0)
  }
  const ic=['','','hide','stop','pause','full'][i];
  const fs=min(19,15+4*scale),labelW=ic?cw-44:cw-13;
  let shift=0;
  if(ic&&cw>117){
   g.font=fontOf(fs);
   const measure=min(g.measureText(names[i]).width,labelW);
   drawControlIcon(ic,u-measure/2-5,y+36,.72,col[i]);
   shift=15
  }
  text(names[i],u+shift,y+36,fs,col[i],shift?labelW:cw-14)
 }
}
function menu(){
 let wide=W>=780,x=wide?W*.32:W/2,y=wide?298:H*.49,s=wide?min(1.85,W/560):min(1.37,H/755);
 let cx=wide?W*.755:x;
 if(wide){
  const sx=W*.59,sy=151+12*sin(t*1.7);
  alienHead(sx,sy,.78+.13*s,.19+.09*cos(t*2));
 }else alienHead(.113*W,H*.575,.62,-.13+.14*cos(t*2));
 const hero=wide?min(W*.355,421):min(H*.268,W*.65),cy=wide?y+4:H*.495;
 const bob=reduce?0:6*sin(t*1.7);
 glow(cx,cy,hero*.7,'#6457ffc2');
 if(menuPhoto.complete&&menuPhoto.naturalWidth){
  const mw=hero*menuPhoto.naturalWidth/menuPhoto.naturalHeight;
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(menuPhoto,cx-mw/2,cy-hero/2+bob,mw,hero)
 }
 fish(cx+hero*.36,cy-hero*.31+6*sin(t*2+.6),s*.82,-.32);
 fish(cx-hero*(wide?.353:.39),cy+hero*.022+6*cos(t*2),s*.64,.28);
 meteor(wide?W*.952:W*.89,wide?462:H*.530,(wide?38.7:20.7)*WALL_SIZE,t*.26,0);
 meteor(wide?W*.075:W*.11,wide?136:H*.42,(wide?23.4:18)*WALL_SIZE,-t*.36,0);
 at(x,wide?118:H*.134,wide?1:.84,-.045,()=>{
  rect(-187,-24,374,48,23,'#ff4979',ink,4);
  text('SMETANOVÁ DRÁHA aneb',0,1,23,white,290);
  for(let d of [-1,1])star(162*d,0,11,gold)
 });
 function title(v,y,f,w,bottom){
 let col=bottom?'#d86f29':'#8771ec';
 text(v,x,y+7,f,col,w,13);text(v,x,y+6,f,col,w,4);
 text(v,x,y,f,bottom?grad(y-f*.33,y+f*.42,'#fff585','#ffb920'):white,w,3)
 }
 title('MICINA',wide?229:H*.227,wide?110:min(78,H*.083),wide?W*.46:W*.74,false);
 title('MÁ TRABLE',wide?338:H*.308,wide?76:min(51,H*.054),wide?W*.54:W*.9,true);
 const width=wide?W*.52:min(W-42,462);
 const trayHeight=touchControls.matches?110:140;
 const rowY=wide?458:(H*.630+H-15-trayHeight)/2;
 flightModes(x,rowY,width);
 menuControls(wide);
 musicChip(W<565?77:99,40,W<565?126:166,true);
 if(W<565)chip('board',202,40,108,'Žebříček',openBoard);
 else chip('board',260,40,140,'Žebříček',openBoard)
}
function panel(w,h=616){
 let x=W/2,y=H/2-h/2+27;
 rect(x-w/2,y,w,h,34,'#16133af5','#8e8eea',2);
 return y
}
function musicChip(x,y,w,short=false){
 // A muted game shows the chip as off, and one press brings the music back.
 const on=music&&!muted;
 const label=on?'Vypnout hudbu':'Zapnout hudbu';
 chip('music',x,y,w,short?(on?'Hudba':'Bez hudby'):label,()=>{
  if(music&&!muted)music=false;
  else{music=true;muted=false}
  sound();save();tone(620)
 },on);
 const b=buttons.music,tip=label+' · hkmori – Glitch Cat Remix';
 if(b.getAttribute('aria-label')!==label)b.setAttribute('aria-label',label);
 if(b.getAttribute('aria-pressed')!==String(on))b.setAttribute('aria-pressed',String(on));
 if(b.title!==tip)b.title=tip
}
function help(){
 let x=W/2,w=min(W-28,740),y=panel(w);
 text('PRAVIDLA LETU',x,y+40,30,gold,w-36);
 for(let i=0;i<5;i++)chip('tab'+i,x+(i-2)*(w-20)/5,y+99,(w-40)/5,['Ovládání','Rybičky','Biomy','Překážky','Asteroidy'][i],()=>{page=i;change('help')},page===i);
 function line(v,i,col=white){text(v,x,y+(page===0?151+i*35:165+i*40),18,col,w-34)}
 if(page===0){
  ['Pohyb šipkami, WASD nebo tažením.',
   'Mezerník / ZMIZET • skrytí na '+CLOAK_TIME+' s. Prodleva '+CLOAK_COOLDOWN+' s.',
   'Shift • na '+SLOW_TIME+' s zpomalí okolí o 50 %. Prodleva '+SLOW_COOLDOWN+' s.',
   'P • pauza a volba Ukončit let. F • celá obrazovka.',
   'Free mode • neztrácíte životy a nesbíráte body.',
   freeMode?'Rybičky můžete sbírat i při skrytí.':'Po zásahu máte '+num(GRACE)+' s ochrany.',
   freeMode?'Při skrytí se kočka schová do látky.':'Těsný průlet přidá bod. Zásah ukončí sérii.',
   freeMode?'Při zpomalení můžete dál řídit kočku.':'Za zlatou rybku získáte '+GOLD_POINTS+' bodů před započtením série.',
   freeMode?'Nový biom každých '+BIOME_SECONDS+' s. Meteory zrychlí o 20 %.':'Každých 10 s získáte 5 bodů navíc.'
  ].forEach((v,i)=>line(v,i,[2,4,8].includes(i)?gold:white));
  musicChip(x,y+482,220)
 }else if(page===1){
  const cx=x,cy=y+205;
  glow(cx,cy,95,'#ffb33444');
  fish(cx,cy,2.25,reduce?0:.10*sin(t*3));
  star(cx-69,cy-25,7,'#fff8b6');star(cx+52,cy+35,5,gold);
  text('Zlatá rybka',x,y+273,27,gold,w-50);
  if(!freeMode){
   const gap=10,cw=min((w-54-2*gap)/3,156);
   for(let j=0;j<3;j++){
    const u=x+(j-1)*(cw+gap),v=y+350;
    rect(u-cw/2,v-44,cw,88,17,j?'#292653':'#392c47',j?'#8278d4':'#ffd765',1.8);
    text(['Základ','3 průlety','5 průletů'][j],u,v-21,16,white,cw-12);
    star(u-cw*.235,v+13,11,gold);
    text('+'+(GOLD_POINTS*(j+1)),u+cw*.083,v+13,25,gold,cw*.56)
   }
   line('Těsné průlety zvyšují odměnu za rybku.',6.68,'#94ecff');
   line('Zásah sérii ukončí.',7.72);
  }else{
   line('Free mode',4.5,'#94ecff');
   line('Rybky můžete sbírat i tady.',5.66);
   line('Životy neubývají a body se nepočítají.',6.56)
  }
 }else if(page===2){
  const notes=['První let začíná bez kočičího UFO.','Paprsek se každých 5 s přesune do vyznačeného pásu.','Dvakrát víc hlav. Od 10. s letí kameny 5 s doprava a 5 s doleva.'];
  regions.forEach((v,i)=>{
   const yy=y+177+i*78;
   rect(x-w/2+15,yy-34,w-30,70,15,'#292551');
   oval(x-w*.40,yy-11,7,7,tones[i],'#efeaff',1.2);
   text(i*BIOME_SECONDS+' s',x-w*.315,yy-11,17,gold,w*.139);
   text(v,x-w*.04,yy-11,19,white,w*.388);
   if(!freeMode)text((i+1)+' b/s',x+w*.204,yy-11,16,gold,w*.105);
   text(num(meteorRate(i),2)+'×',x+w*.351,yy-11,17,'#90f5ff',w*.14);
   text(notes[i],x,yy+15,16,'#e1e6ff',w-49)
  });
  line('Biomy se střídají po 20 s a po minutě se opakují.',5.96,gold);
  line('Meteory v každém dalším biomu létají o 20 % rychleji a častěji.',6.95);
  line(freeMode?'Ve Free mode se životy ani skóre nemění.':'S každým biomem +1 bod za sekundu. Životy se nedoplňují.',7.95)
 }else if(page===4){
  const guide=[
   ['Běžný asteroid','#dac7ff','Padá shora. Mezi kameny hledejte volný průlet.'],
   ['Kličkař','#5ef8ff','Letí ve vlnách. Sledujte jeho modrou stopu.'],
   ['Prasklý asteroid','#ffb374','Rozpadne se na dva menší kusy, které letí od sebe.']
  ];
  guide.forEach(([label,tint,description],index)=>{
   const cy=y+192+index*108,cx=x-w*.325,tx=x+w*.108;
   const r=min(28,w*.047),phase=reduce?.7:t*2.7;
   rect(x-w/2+15,cy-48,w-30,96,18,'#28244f');
   if(index===1)specialRock({x:cx+sin(phase)*r*.58,y:cy,phase,a:phase*.42,v:0,r,span:r*.66});
   else meteor(cx,cy,r,phase*.24,index===2);
   text(label,tx,cy-15,21,tint,w*.63);
   text(description,tx,cy+16,16,white,w*.635)
  });
  line('Slalom má 6 až 10 řad. Průlet je široký jako 3 asteroidy.',8.16,gold)
 }else{
  const notes=[
   ['Pohyblivá brána',freeMode?'Proleťte mezi šipkami.':'Proleťte mezi šipkami a získejte 3 body.','#74ffdf'],
   ['Rotor','Oblétněte střed a otáčející se ramena.','#ffbd5b'],
   ['Energetický pulz','Opusťte růžový kruh. Aktivuje se za 2 s.','#ff8bad'],
   ['Vítr a led','Vítr Vás unáší, na ledu kloužete. Oba působí ihned.','#91ebff'],
   ['Útočící hlava','Při startu míří přímo na Vás. Uhněte stranou!','#ff9186'],
   ['Sluneční erupce','Za 2 s se pás rozžhaví. Žár trvá 5 s.','#ffb04e'],
   ['Kočičí UFO','Od druhého biomu Vás 3 s přitahuje. Zmizte!','#63ffde'],
   ['Výbuch','Oranžový kruh vybuchne za 2 s.','#ffb56a']
  ];
  notes.forEach(([label,desc,col],i)=>{
   let v=y+151+i*47.6,cx=x-w*.325,tx=x+w*.125,sc=min(.74,w/565);
   rect(x-w/2+15,v-22.5,w-30,45,13,'#28244f');
   if(i===0)at(cx-54*sc,v,sc,0,()=>gateArt(54,0,21,108,.36,t));
   if(i===1)rotorArt(cx,v,29*sc,reduce?.45:t*1.9*ROTOR_PACE,.37*sc);
   if(i===2)circlePreview(cx,v,25*sc,sc);
   if(i===3)windArt(cx,v,104*sc,28*sc,1,.48*sc,t);
   if(i===4)alienHead(cx,v,sc*.65,.12);
   if(i===5)at(cx,v,sc,-.46,()=>{
    rect(-38,-12,76,24,5,'#ff693b79','#ff9145',2);
    glow(0,0,29,'#ffc844a0');star(0,0,17,'#fff0ae')
   });
   if(i===6)visitorArt(cx,v+23*sc,53*sc,1);
   if(i===7)circlePreview(cx,v,25*sc,sc,true);
   text(label,tx,v-10,18,col,w*.61);
   text(desc,tx,v+11,15,white,w*.61)
  })
 }
 action(x,y+551,'ZPĚT',closePage)
}
function leaderboard(){
 const x=W/2,w=min(W-28,620),y=panel(w);
 text('ŽEBŘÍČEK',x,y+40,30,gold,w-36);
 const rows=board?board.top:[];
 if(!board)text(boardState==='loading'?'Načítám…':'Žebříček je dostupný jen v online verzi.',x,y+250,19,'#c4c0ef',w-40);
 else if(!rows.length)text('Zatím tu nikdo není. Buďte první!',x,y+250,19,'#c4c0ef',w-40);
 rows.forEach((row,i)=>{
  const v=y+88+i*36;
  if(row.me)rect(x-w/2+15,v-16,w-30,32,12,'#3a2f7a','#ffd765',1.5);
  else if(i%2===0)rect(x-w/2+15,v-16,w-30,32,12,'#28244f');
  text((i+1)+'.',x-w*.41,v,18,i<3?gold:'#bdb9ec',w*.1);
  text(row.name,x-w*.13,v,18,white,w*.42);
  text(row.score,x+w*.21,v,19,gold,w*.2);
  text(num(row.age)+' s',x+w*.385,v,15,'#a4f6ff',w*.15)
 });
 // A player outside the top rows still sees where they stand.
 if(board&&board.me&&!rows.some(row=>row.me))text('Vaše místo: '+board.me.rank+'.   •   '+board.me.score,x,y+446,17,gold,w-40);
 else if(board&&!board.me)text(nick?'Odehrajte let a objevíte se tu.':'Po prvním letu se můžete zapsat.',x,y+446,16,'#bdb9ec',w-40);
 chip('rename',x,y+484,230,nick?'Změnit přezdívku':'Zadat přezdívku',askName,false,online);
 action(x,y+551,'ZPĚT',closePage)
}
// Play time is slowing throughout the fade.
function fade(start,end){
 const p=clamp((death-start)/(end-start),0,1);
 return p*p*(3-2*p)
}
function finalCat(x,y,width){
 if(!endPhoto.complete||!endPhoto.naturalWidth)return;
 const height=width*endPhoto.naturalHeight/endPhoto.naturalWidth;
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 glow(x,y,width*.56,'#9b69ff7d');
 g.drawImage(endPhoto,x-width/2,y-height/2,width,height)
}
function endScene(){
 const wide=W>=H*1.04,ready=mode==='over';
 const x=wide?W*.748:W/2,span=wide?min(W*.442,685):min(W-34,574);
 const fontSize=min(span*.169,111);
 const titleY=wide?H*.302:min(H*.48,H-366-fontSize*.80);
 const headRoom=titleY-fontSize*.66;
 const artW=wide?min(.516*W,H*1.38):min(W*.98,(headRoom-20)*1.77);
 const artX=wide?.268*W:W/2,artY=wide?.503*H:headRoom*.54;
 g.save();
 g.globalAlpha=fade(.06,.68);
 g.fillStyle=grad(0,H,'#0a0824','#211340','#10091f');g.fillRect(0,0,W,H);
 glow(artX,artY,artW*.79,'#50389bba');
 glow(x,titleY,span*.72,'#93156055');
 for(let i=0;i<135;i++){
  const u=W*((i*.618034+.07)%1),v=H*((i*.37913+i*i*.0663)%1);
  if(i%11===0)star(u,v,3+i%6,i%2?'#ffe9b8cb':'#b199ffbb');
  else oval(u,v,1.1,1.1,i%3?'#ffe2ff61':'#95b8ff88')
 }
 g.globalAlpha=fade(.40,2.78);
 const lift=reduce?0:artW*.038*(1-fade(.40,2.78));
 at(artX,artY+lift,artW/540,-.30,()=>{
  glow(15,3,226,'#fb479eaa');
  oval(0,0,254,116,null,'#ffb4e14d',1.8);
  oval(0,0,284,138,null,'#a898ff4d',1);
  for(const [u,v,r,col] of [[-183,-100,9,'#ffb655'],[205,96,7,'#ff96df'],[103,-129,12,'#8efaff'],[-145,128,6,'#ffeebc']]){
   glow(u,v,r*3,col+'83');star(u,v,r,col)
  }
 });
 finalCat(artX,artY+lift,artW);
 if(ready){
  const u=W-37;
  oval(u,38,23,23,'#100d39de','#8f8ed6',2);
  at(u,38,1,0,()=>{
   path('M-13 -5H-7L0 -11V11L-7 5H-13Z',white);
   path(muted?'M6 -5L15 5M6 5L15 -5':'M5 -5Q10 0 5 5M10 -10Q20 0 10 10',null,white,3)
  });
  button('snd',u,38,47,47,muted?'Zapnout zvuk':'Vypnout zvuk',()=>{muted=!muted;sound();save()})
 }
 g.globalAlpha=fade(1.05,2.84);
 const color=grad(titleY-fontSize*.36,titleY+fontSize*.44,'#fffaff','#ffd2f2','#ff71b8');
 text('GAME OVER',x,titleY+6,fontSize,'#8a265c',span,8);
 text('GAME OVER',x,titleY,fontSize,color,span,3);
 const lineY=titleY+fontSize*.80,ruleW=min(span*.33,188);
 for(const d of [-1,1]){
  const rule=g.createLinearGradient(x+d*16,0,x+d*ruleW,0);
  rule.addColorStop(0,'#ff91c4');rule.addColorStop(1,'#ff91c400');
  rect(d<0?x-ruleW:x+16,lineY,ruleW-16,1.8,0,rule)
 }
 star(x,lineY,11,'#ffd9ee');
 g.globalAlpha=fade(2.12,END_FADE);
 const msgY=lineY+(wide?43:36);
 const spacing=wide?1:clamp((H-msgY-40)/256,.87,1.32);
 const statsY=msgY+69*spacing, playY=msgY+168*spacing, linksY=msgY+248*spacing;
 const sw=min(484,span*.96);
 text(reason,x,msgY,wide?21:18,'#f2e7ff',span*.97);
  const high=max(score,best),fresh=record;
  for(let [i,[lab,value]] of [['SKÓRE',score],['DOBA LETU',num(age)+' s'],[fresh?'NOVÝ REKORD':'REKORD',high]].entries()){
   const u=x+(i-1)*sw/3;
   text(lab,u,statsY-15,wide?14:12,'#ff9ace',sw*.31);
   text(value,u,statsY+12,wide?30:24,i===0?gold:white,sw*.303)
  }
 if(g.globalAlpha>0){
  action(x,playY,'ZNOVU',()=>start(),ready);
  const bw=min(span-12,468),cw=bw/3-6;
  chip('home',x-bw/3,linksY,cw,'Nabídka',()=>change('menu'),false,ready);
  chip('details',x,linksY,cw,'Podrobnosti',()=>{breakdown=true;change('over')},false,ready);
  chip('board',x+bw/3,linksY,cw,myRank?myRank+'. místo':'Žebříček',openBoard,false,ready)
 }
 g.restore()
}
function results(){
 if(freeMode){
  const x=W/2,w=min(W-26,530),y=panel(w,566);
  text('FREE MODE',x,y+46,34,'#75ffea',w-50);
  glow(x,y+163,125,'#6457ff9f');
  finalCat(x,y+168,min(306,w-40));
  text('Doba letu',x,y+289,18,'#c4c0ef',w-48);
  text(num(age)+' s',x,y+331,46,white,w-48);
  text(regions[zone]+'   •   '+num(speed,2)+'×',x,y+375,20,'#a4f6ff',w-45);
  chip('home',x,y+420,min(240,w-34),'Hlavní nabídka',()=>change('menu'));
  action(x,y+507,'ZNOVU',()=>start('free'));
  return
 }
 let x=W/2,w=min(W-26,650),y=panel(w);
 const introW=min(w-36,533),art=introW*.415,tx=x+art/2+4;
 finalCat(x-introW/2+art/2,y+80,art);
 text(record?'NOVÝ REKORD':'KONEC LETU',tx,y+49,23,record?gold:'#ff99bb',introW-art-18);
 text(score+' '+(score===1?'BOD':score>1&&score<5?'BODY':'BODŮ'),tx,y+97,47,gold,introW-art-18,5);
 text(reason,x,y+158,19,white,w-38);
 for(let [i,[lab,value]] of [['Doba letu',num(age)+' s'],['Rychlost meteorů',num(speed,2)+'×'],['Těsné průlety',near],['Nejdelší série',peak+'  •  ×'+peakMult],['Osobní rekord',best],['Biom',regions[zone]]].entries()){
  let u=x+(i%2-.5)*(w-40)/2,v=y+215+60*Math.floor(i/2);
  text(lab,u,v-11,14,'#bdb9ec',w*.42);
  text(value,u,v+11,21,white,w*.42)
 }
 text('Za čas +'+timePoints(flightSeconds)+'   •   Dokončené biomy '+cleared+'   •   Celkem bodů',x,y+395,16,'#bdb9ec',w-40);
 text(total,x,y+429,30,gold,w-40);
 chip('home',x,y+488,min(240,w-34),'Hlavní nabídka',()=>change('menu'));
 action(x,y+561,'ZNOVU')
}
function paused(){
 let x=W/2,w=min(W-30,540),y=panel(w,498);
 text(freeMode?'PAUZA  •  FREE MODE':'PAUZA',x,y+55,43,gold,w-30);
 text(regions[zone]+'   •   '+num(age)+' s',x,y+110,21,white,w-40);
 text(cloakReady()?'Neviditelnost připravena':cloaked()?'Neviditelnost ještě '+timeLeft(cloakEnd)+' s':'Další zmizení za '+timeLeft(cloakAvailable)+' s',x,y+151,19,'#52efde',w-42);
 musicChip(x,y+216,240);
 chip('info',x,y+275,240,'Pravidla letu',()=>{back='pause';page=0;change('help')});
 action(x,y+367,'POKRAČOVAT',pause);
 chip('end',x,y+450,230,'Ukončit let',()=>finish('Let jste ukončili.'))
}
function play(){
 g.save();
 if(shake>0&&!reduce)g.translate(15*shake*sin(117*t),12*shake*cos(141*t));
 for(let o of obs)if(o.type==='ice'||o.type==='flare'||o.type==='wind'||o.type==='pulse')hazard(o);
 for(let o of obs)if(o.type==='visitor')drawVisitor(o);
 for(let o of obs)if(!routeTypes.has(o.type)&&o.type!=='visitor'&&o.type!=='flare'&&o.type!=='alien'&&(o.type!=='wall'||o.y>-o.r*1.2))hazard(o);
 // Identical marks on each wall show the narrow passage, even on a phone.
 for(const b of corridors)if(b.group&&b.y>-40&&b.y<H+40){
  for(const d of [-1,1])at(b.x+d*(b.half-20*k),b.y,k*.70,d<0?0:PI,()=>{
   path('M-6 -11L4 0L-6 11',null,ink,8);
   path('M-6 -11L4 0L-6 11',null,'#6affda',4)
  })
 }
 for(let o of obs)if(o.type==='gate'||o.type==='rotor')hazard(o);
 for(let o of obs)if(o.type==='alien')hazard(o);
 if(solarPreview)showFlareWarning(solarPreview);
 for(const o of obs)if(o.type==='flare'&&age+1e-8<o.activeAt)showFlareWarning(o);
 if(blast)drawBlast();
 pilot();g.restore();
}
function readout(){
 const small=W<960,top=small?96:76;
 const time=flightSeconds+' s';
 const rateLabel=freeMode?'':'   •   '+(section+1)+' b/s';
 const title=regions[zone],progress=clamp((age-section*BIOME_SECONDS)/BIOME_SECONDS,0,1);
 rect(0,0,W,top,0,grad(0,top,'#0c0935fa','#101038ce'));
 if(freeMode){
  at(39,36,1.22,0,()=>path('M0 0C-18 -24 -18 24 0 0C18 -24 18 24 0 0Z',null,'#74fff0',4));
  text('FREE MODE',123,26,19,'#74fff0',112);
  text('Bez bodování',123,49,15,'#c9ceff',112)
 }else{
  star(29,31,17,gold);text(score,80,31,29,gold,76);
  const bonusVisible=flightSeconds>=BONUS_INTERVAL&&flightSeconds%BONUS_INTERVAL===0;
  if(bonusVisible)text('BONUS  +'+BONUS_POINTS,66,58,16,'#70fff1',112);
  else text('Série '+combo+'  ×'+multi(),66,58,14,multi()>1?gold:'#c9ceff',112);
  const heartsX=small?(W-54)/2:W*.246;
   for(let i=0;i<MAX_LIVES;i++)heart(heartsX+35*(i-1),small?36:37,1,i<lives)
 }
 if(small){
  text(title+'   •   '+time+'   •   '+num(speed*worldRate(),2)+'×'+rateLabel,W/2,80,16,white,W-28);
 }else{
  text(title,W*.468,26,21,white,W*.29);
  text(time+'   •   '+num(speed*worldRate(),2)+'×'+rateLabel,W*.468,54,16,'#a4f6ff',W*.26);
  const mid=(W*.63+W-186)/2,bw=W*.37-194;
   text('ZMĚNA BIOMU',mid,24,12,'#b3b0eb',bw);
   text('za '+(BIOME_SECONDS-flightSeconds%BIOME_SECONDS)+' s',mid,49,17,'#70fff1',bw)
 }
 rect(0,top-3,W,3,0,'#4e4b7f');
 rect(0,top-3,W*progress,3,0,'#70fff1');
 const slowing=slowLeft>0;
 if(slowing){
  rect(0,top,W,H-top,0,'#5eacff1c');
  rect(2,top+2,W-4,H-top-4,9,null,'#a1f4ff99',4)
 }
 let msg=slowing?'ZPOMALENÍ   •   '+num(Math.ceil(slowLeft*10-1e-8)/10)+' s':age<biomeBannerUntil?title+'   •   '+'meteory '+num(speed,2)+'×':age<alertEnd?alert:'';
 if(msg){
  const hudScale=UI*view,gateNearTop=obs.some(o=>o.type==='gate'&&o.y/hudScale<160);
  const near=py/hudScale<top+116;
  let y=near||gateNearTop&&py/hudScale<H-180?H-96:top+27;
  const cx=W/2,bw=min(W-28,320);
  rect(cx-bw/2,y-18,bw,36,18,slowing?'#245eaaf5':age<biomeBannerUntil?'#14677cf0':'#503698e0');
  text(msg,cx,y,17,white,bw-18)
 }
 const y=H-36,compact=W<600,dw=compact?144:174,cx=W-12-dw/2;
 const ready=cloakReady(),hidden=cloaked(),col='#52efde';
 const label=ready?'ZMIZET':hidden?'Skryto '+timeLeft(cloakEnd)+' s':'Za '+timeLeft(cloakAvailable)+' s';
 rect(cx-dw/2,y-25,dw,50,24,ready?col:hidden?'#104f64':'#25234e',ready?'#f7f5ff':col,2);
 at(cx-dw*.32,y-(ready?0:4),compact?.84:1,0,()=>{
  const c=ready?ink:col;
  path('M-13 0Q0 -17 13 0Q0 17 -13 0Z',null,c,2.4);
  oval(0,0,3.8,3.8,c);
  path('M-11 -11L11 11',null,ready?col:'#25234e',5);
  path('M-11 -11L11 11',null,c,2.4)
 });
 text(label,cx+15,y-(ready?0:4),compact?16:18,ready?ink:white,dw-52);
 if(!ready){
  const bar=dw-38;
  const progress=hidden?(cloakEnd-age)/CLOAK_TIME:1-(cloakAvailable-age)/CLOAK_COOLDOWN;
  rect(cx-bar/2,y+13,bar,4,2,'#12132a');
  rect(cx-bar/2,y+13,bar*clamp(progress,0,1),4,2,col)
 }
 if(mode==='play'){
  // The countdown is painted on the canvas. The accessible name stays constant.
  button('cloak',cx,y,dw,54,'Zmizet na '+CLOAK_TIME+' s (mezerník)',cloak,true)
 }
 const fxCenter=cx-dw-12,available=canSlow(),tint='#b9ccff';
 const slowLabel=available?'ZPOMALIT':slowing?'Zbývá '+num(Math.ceil(slowLeft*10-1e-8)/10)+' s':'Za '+timeLeft(slowReadyAt)+' s';
 rect(fxCenter-dw/2,y-25,dw,50,24,available?tint:slowing?'#245eaa':'#25234e',available?white:tint,2);
 at(fxCenter-dw*.34,y-(available?0:4),compact?.87:1,0,()=>{
  for(let i=0;i<6;i++){
   path('M0 0V-13 M-4 -9L0 -5L4 -9',null,available?ink:tint,2.1);
   g.rotate(PI/3)
  }
 });
 text(slowLabel,fxCenter+14,y-(available?0:4),compact?15:17,available?ink:white,dw-46);
 if(!available){
  const bar=dw-38,fill=slowing?slowLeft/SLOW_TIME:1-(slowReadyAt-age)/SLOW_COOLDOWN;
  rect(fxCenter-bar/2,y+13,bar,4,2,'#12132a');
  rect(fxCenter-bar/2,y+13,bar*clamp(fill,0,1),4,2,tint)
 }
 if(mode==='play'){
  button('slow',fxCenter,y,dw,54,'Zpomalit okolí o 50 % na '+SLOW_TIME+' s (Shift)',slowTime,true)
 }
 if(age<safe){
  const u=36,v=fxCenter-dw/2<60?y-64:y;
  rect(u-21,v-29,42,58,14,'#12123ee6','#ff96b5',1.7);
  heart(u,v-9,.73,true);
  text(timeLeft(safe),u,v+14,14,white,38)
 }
}
function size(){
 if(innerWidth<1||innerHeight<1)return;
 resizedAt=performance.now();
 clearTimeout(skyTimer);skyTimer=setTimeout(refresh,320);
 refresh();
 let r=innerWidth/innerHeight,old=W,h=H;
 screenW=ZOOM*max(720*r,420);H=ZOOM*max(420/max(.001,r),720);
 // Preserve the sprite scale when fitting the playing field to the viewport.
 const original=min(screenW*.925,H*1.04);
 view=Math.sqrt(max(1,original*AREA/(screenW*.955)));
 screenW*=view;H*=view;W=screenW;
 let s=min(innerWidth/screenW,innerHeight/H),z=min(2.5,s*(devicePixelRatio||1));
 box.style.width=innerWidth+'px';box.style.height=innerHeight+'px';
 c.width=Math.round(screenW*z);c.height=Math.round(H*z);g.setTransform(c.width/screenW,0,0,c.height/H,0,0);
 g.lineCap=g.lineJoin='round';
 let newK=clamp(original/837,.85,1.23);
 if(old){
  if(solarPreview)layoutFlare(solarPreview);
  for(let o of obs){
   if(routeTypes.has(o.type)||o.type==='wall'||o.type==='visitor')continue;
   if(o.type==='flare'){layoutFlare(o);continue}
   o.x*=W/old;o.y*=H/h;o.v*=H/h;o.u*=W/old;
   o.r*=o.type==='giant'?W/old:newK/k;
   if(o.type==='rock')o.i*=H/h;
   if(o.type==='weaver')o.span*=newK/k;
   if(o.type==='alien'&&o.stage===2){
    o.markX*=W/old;o.markY*=H/h;
    const a=Math.atan2(o.dy*H/h,o.dx*W/old);o.dx=cos(a);o.dy=sin(a)
   }
  }
  px*=W/old;py*=H/h;lastSeenX*=W/old;lastSeenY*=H/h;
  if(aim){aim.x*=W/old;aim.y*=H/h}
  for(let q of fx){q.x*=W/old;q.y*=H/h}
  // A browser bar that slides in or out is not a reason to stop the flight.
  const turned=(old>h)!==(W>H),reshaped=Math.abs(Math.log(W/H*h/old))>.14;
  if(mode==='play'&&!changingScreen&&Date.now()>screenUntil&&(turned||reshaped))change('pause')
 }
 k=newK;
 if(obs){
  if(old&&(Math.abs(old-W)>.01||Math.abs(h-H)>.01))resizeWalls(old,h);
  for(const o of obs){
   if(routeTypes.has(o.type))layoutRoute(o);
   else if(o.type==='visitor')layoutVisitor(o)
  }
  findCorridors()
 }
}
window.onresize=size;
window.onkeydown=e=>{
 let b=e.code;
 // Typing a nickname is not a game command.
 if(e.target&&e.target.tagName==='INPUT')return;
 if((b==='ShiftLeft'||b==='ShiftRight'||e.key==='Shift')&&mode==='play'){
  if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)slowTime();
  return
 }
 if(b==='KeyF'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
  e.preventDefault();if(!e.repeat)switchScreen();return
 }
 if(b==='Escape'&&fullScreen())return;
 if(['Space','Enter','Escape','KeyP'].includes(b)){
  if((b==='Enter'||b==='Space')&&document.activeElement.tagName==='BUTTON')return;
  e.preventDefault();if(e.repeat)return;
  if(b==='Space'&&mode==='play')cloak();
  else if(b==='Escape'&&(mode==='help'||mode==='board'))closePage();
  else if(b==='Escape'&&mode==='over')change('menu');
  else if(mode==='pause'&&['Enter','Space','KeyP','Escape'].includes(b))pause();
  else if(mode==='play'&&(b==='KeyP'||b==='Escape'))pause();
  else if((mode==='menu'||mode==='over')&&(b==='Space'||b==='Enter'))start(mode==='over'&&freeMode?'free':false);
  else if((mode==='help'||mode==='board')&&b==='Enter'&&buttons.go&&!buttons.go.hidden)buttons.go.click();
  return
 }
 if(/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(b)){
  e.preventDefault();
  if(mode==='play'){keys[b]=1;aim=null}
 }
};
window.onkeyup=e=>{delete keys[e.code]};
// A mouse or touch press must not leave focus on a button: Space would then press it
// again instead of hiding the cat.
document.addEventListener('click',e=>{
 if(e.detail>0&&e.target.tagName==='BUTTON')e.target.blur()
},true);
for(const type of ['click','keydown','keyup','pointerdown','pointerup'])document.addEventListener(type,refresh,true);
document.addEventListener('visibilitychange',refresh);
function point(e){
 const bounds=c.getBoundingClientRect();
 aim={x:clamp((e.clientX-bounds.left)*screenW/bounds.width,0,W),y:(e.clientY-bounds.top)*H/bounds.height};
}
c.onpointerdown=e=>{
 if(mode!=='play'||dragID!=null||e.button!==0)return;
 e.preventDefault();dragID=e.pointerId;c.setPointerCapture(dragID);point(e)
};
c.onpointermove=e=>{if(e.pointerId===dragID)point(e)};
c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{
 if(e.pointerId===dragID){aim=null;dragID=null}
};
function suspend(){
 keys={};dragID=null;aim=null;
 if(mode==='play')pause()
}
window.addEventListener('blur',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopCatSound();stopCues();stopPickups();suspend()}});
function render(){
 const ending=mode==='dying'||(mode==='over'&&!lives&&!breakdown);
 const flying=mode==='play'||mode==='pause'||mode==='dying';
 const mw=W,mh=H;
 if(ending&&death>=.68){
  const z=ZOOM*view;
  g.save();g.scale(z,z);W=mw/z;H=mh/z;
  try{endScene()}finally{W=mw;H=mh;g.restore()}
  return
 }
 const scale=(flying?UI:ZOOM)*view;
 sky(flying);
 if(flying)play();
 g.save();g.scale(scale,scale);W=screenW/scale;H=mh/scale;
 try{
  if(flying)readout();
  if(mode==='pause')rect(0,0,W,H,0,'#0904229c');
  if(mode==='menu')menu();
  else if(mode==='help')help();
  else if(mode==='board')leaderboard();
  else if(mode==='over')results();
  else if(mode==='pause')paused();
  if(ending){
   const ratio=ZOOM/UI;
   g.scale(ratio,ratio);W/=ratio;H/=ratio;
   endScene()
  }else hud()
 }finally{W=mw;H=mh;g.restore()}
}
function draw(){
 drawn++;stale=false;
 render();sweepButtons()
}
// Nothing moves on the pause panel or on the finished end screen.
const still=()=>mode==='pause'||mode==='over'&&!lives&&!breakdown&&death>=END_FADE;
let previous;
let faults=0;
function frame(now){
 // Schedule first: an error in one frame must not stop the game for good.
 requestAnimationFrame(frame);
 try{
  let dt=previous===undefined?0:clamp((now-previous)/1000,0,.1);
  previous=now;
  if(mode!=='pause')t+=mode==='play'?(dt-(1-SLOW_RATE)*min(dt,slowLeft))*driftRate():dt;
  if(mode==='play'){
   // Late biomes ask for many sub-steps. A slow frame runs fewer of them, at the
   // usual step length, so the flight briefly slows down instead of losing precision.
   const wanted=Math.max(1,Math.ceil(dt*120*min(speed,12)-1e-8)),steps=min(wanted,MAX_STEPS);
   for(let i=0;i<steps&&mode==='play';i++)tick(dt/wanted)
  }else if(mode==='dying'){
   death=min(END_FADE,death+dt);shake=max(0,shake-dt);
   if(death>=END_FADE)finish(reason)
  }else if(mode!=='pause'&&!reduce)scroll+=dt*16;
  if(stale||!still())draw()
 }catch(err){
  if(faults++<5)console.error(err);
  // Drop any half-finished drawing state before the next frame.
  for(let i=0;i<64;i++)g.restore();
  g.setTransform(c.width/screenW,0,0,c.height/H,0,0);g.globalAlpha=1;
  stale=true
 }
}
function begin(){
 if(innerWidth<1||innerHeight<1){requestAnimationFrame(begin);return}
 size();reset();draw();
 const panel=$('#launchPanel');
 if(panel)panel.hidden=true;
 requestAnimationFrame(frame)
}
begin()
})();
