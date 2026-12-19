"use strict";
const $=id=>document.getElementById(id), clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const canvas=$("portrait"), ctx=canvas.getContext("2d",{willReadFrequently:true});
const portrait=new Image(), alternate=new Image();
let handSprite=null;
let patches=[], chosen="mona", readyArt=false, layers=null, shownSad=-2, shownGesture=-1;
const easing=x=>{const u=clamp(x);return u*u*(3-2*u);};
const quietArt={
 mona:{file:"mona-lisa.jpg",w:500,h:756,title:"Mona Lisa",artist:"Leonardo da Vinci",source:"https://commons.wikimedia.org/wiki/File:Mona_Lisa.jpg"},
 adam:{file:"creation-of-adam.webp",w:1000,h:459,title:"The Creation of Adam",artist:"Michelangelo",source:"https://commons.wikimedia.org/wiki/File:The_Creation_of_Adam.jpg"}
};
function imageLayer(im, trace, feather=0){
 const out=document.createElement("canvas"),mask=document.createElement("canvas");
 out.width=mask.width=canvas.width;out.height=mask.height=canvas.height;
 const d=out.getContext("2d"),m=mask.getContext("2d");
 if(feather)m.filter="blur("+feather+"px)";
 m.beginPath();trace(m);m.fill();
 d.drawImage(im,0,0,out.width,out.height);d.globalCompositeOperation="destination-in";d.drawImage(mask,0,0);
 return out;
}
function makeMona(){
 const moving=imageLayer(alternate,g=>{
  g.moveTo(218,228);g.bezierCurveTo(226,223,227,234,228,243);g.bezierCurveTo(232,258,233,272,237,281);
  g.bezierCurveTo(251,295,250,312,252,333);g.bezierCurveTo(262,364,288,374,306,414);
  g.bezierCurveTo(336,446,364,476,383,508);g.bezierCurveTo(420,549,395,591,364,586);
  g.bezierCurveTo(332,581,311,548,291,521);g.bezierCurveTo(263,490,236,448,232,414);
  g.bezierCurveTo(228,385,220,364,211,344);g.bezierCurveTo(197,346,180,329,189,304);
  g.bezierCurveTo(191,288,207,281,220,280);g.bezierCurveTo(219,265,215,249,214,238);g.closePath();
 },1.3);
 const plate=imageLayer(alternate,g=>{g.ellipse(227,645,163,65,0,0,Math.PI*2);},13);
 const fixed=imageLayer(portrait,g=>{
  g.moveTo(74,552);g.bezierCurveTo(116,546,132,549,157,558);g.bezierCurveTo(192,559,218,575,239,588);
  g.bezierCurveTo(264,601,292,618,294,637);g.bezierCurveTo(293,653,281,675,258,676);
  g.bezierCurveTo(225,667,191,644,162,634);g.bezierCurveTo(138,631,112,615,85,597);g.closePath();
 },1.2);
 return {moving,plate,fixed};
}
function loadArt(key,writeURL=true){
 chosen=key==="adam"?"adam":"mona";
 if(writeURL){const url=new URL(location.href);if(chosen==="adam")url.searchParams.set("painting","adam");else url.searchParams.delete("painting");history.replaceState(null,"",url);}
 $("artwork").value=chosen;document.body.dataset.art=chosen;
 const art=quietArt[chosen];canvas.width=art.w;canvas.height=art.h;
 canvas.setAttribute("aria-label",art.title+", by "+art.artist);
 $("art-title").textContent=art.title;$("art-artist").textContent=art.artist.toUpperCase();$("art-source").href=art.source;
 document.title=art.title+" · The Listening Gallery";
 $("heading").textContent=chosen==="adam"?"Can you keep the fresco quiet?":"Can you keep her smiling?";
 $("art-intro").textContent=chosen==="adam"?"Watch the two outstretched fingers. They stay still while Adam and God raise their free hands to ask for quiet. The gallery never plays a sound.":"As the room gets louder, her smile fades. Once it’s too loud, she raises her free hand to ask for quiet. The gallery never plays a sound.";
 readyArt=false;patches=[];layers=null;shownSad=-2;shownGesture=-1;
 portrait.src=art.file;
}
alternate.onload=()=>{handSprite=makeFrescoHand();if(chosen==="mona"&&readyArt)layers=makeMona();shownGesture=-1;render();};
alternate.src="mona-lisa-other-hand.webp";

const bell=(n,w)=>Math.abs(n)<w?(1+Math.cos(Math.PI*n/w))/2:0;
portrait.onload=()=>{
 readyArt=true;
 ctx.drawImage(portrait,0,0,canvas.width,canvas.height);
 if(chosen==="adam"){shownGesture=-1;render();return;}
 if(alternate.complete&&alternate.naturalWidth)layers=makeMona();
 // Move the closed lips as one continuous curve. Feather both axes into the
 // surrounding paint, preserving the original nose, lip seam and facial asymmetry.
 for(const [x,y,w,h,warp] of [
  [178,214,95,52,(x,y)=>{
    const dx=x-225, u=dx/21;
    const feather=(Math.abs(dx)<22?1:bell(Math.abs(dx)-22,24))*bell(y-234,19);
    const corner=u*u/(u*u+.42);
    return [-1.25*clamp(u,-1,1)*feather,(5.25*corner-.20)*feather];
  }],
  [182,145,106,38,(x,y)=>[0,-1.45*bell(x-224,16)*bell(y-161,11)-1.50*bell(x-242,17)*bell(y-158,11)]]
 ]){
  const shiftX=new Float32Array(w*h), shiftY=new Float32Array(w*h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const [dx,dy]=warp(i+x,j+y);shiftX[j*w+i]=dx;shiftY[j*w+i]=dy;
  }
  patches.push({w,h,x,y,shiftX,shiftY,src:ctx.getImageData(x,y,w,h),out:ctx.createImageData(w,h)});
 }
 shownGesture=-1;render();
};
portrait.onerror=()=>{$("message").textContent="The portrait could not load. Check that mona-lisa.jpg is next to this page.";};
function face(mood){
 for(const {x,y,w,h,shiftX,shiftY,src,out} of patches){
  const a=src.data,b=out.data;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=j*w+i,p=k*4;
   if(!mood || (!shiftX[k]&&!shiftY[k])){b[p]=a[p];b[p+1]=a[p+1];b[p+2]=a[p+2];b[p+3]=a[p+3];continue;}
   const sx=clamp(i-mood*shiftX[k],0,w-1),sy=clamp(j-mood*shiftY[k],0,h-1);
   const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy;
   const q=(iy*w+ix)*4,r=(iy*w+Math.min(ix+1,w-1))*4;
   const t=(Math.min(iy+1,h-1)*w+ix)*4,z=(Math.min(iy+1,h-1)*w+Math.min(ix+1,w-1))*4;
   for(let c=0;c<3;c++)b[p+c]=(a[q+c]*(1-fx)+a[r+c]*fx)*(1-fy)+(a[t+c]*(1-fx)+a[z+c]*fx)*fy;
   b[p+3]=a[p+3];
  }
  ctx.putImageData(out,x,y);
 }
}
let mode="idle", ac=null, stream=null, source=null, analyser=null, samples=null;
let base=-65, calibration=null, level=0, sad=0, noisy=0, quiet=0, engaged=false, rendered=-1;
let generation=0, busy=false, frameId=0, last=0;
let gesture=0;
function drawArtwork(mood,amount){
 if(!readyArt)return;
 ctx.drawImage(portrait,0,0,canvas.width,canvas.height);
 if(chosen==="mona"){
  face(mood);
  if(amount<=0||!layers)return;
  ctx.drawImage(layers.plate,0,0);
  // One opaque limb on a rotating pivot. No frame or portrait dissolves.
  ctx.save();ctx.translate(380,550);ctx.rotate(-1.48*(1-amount));ctx.scale(.75+.25*amount,.75+.25*amount);ctx.translate(-380,-550);
  ctx.drawImage(layers.moving,0,0);ctx.restore();
  ctx.drawImage(layers.fixed,0,0);
 }else if(amount>0&&handSprite){
  drawAdam(amount);
 }
}
function render(){
 if(!readyArt)return;
 if(Math.abs(sad-shownSad)>.004||Math.abs(gesture-shownGesture)>.002||gesture!==shownGesture&&(gesture===0||gesture===1)){
  drawArtwork(sad,gesture);shownSad=sad;shownGesture=gesture;
 }
}
function rise(value,dt,armed){
 const limit=+$("threshold").value/100;
 const target=armed?easing((value-limit)/(1-limit)):0;
 gesture+=(target-gesture)*(1-Math.exp(-dt/.24));
 if(target===0&&gesture<.003)gesture=0;
 if(target===1&&gesture>.997)gesture=1;
}

// For the fresco the reaching hands never move. Articulated alternate limbs
// follow arcs from the two spare elbows, using a painted hand cutout.
function makeFrescoHand(){
 const out=document.createElement("canvas");out.width=75;out.height=154;
 const g=out.getContext("2d");g.translate(-183,-224);
 g.filter="blur(.6px)";
 g.beginPath();g.moveTo(218,228);g.bezierCurveTo(226,223,227,234,228,243);
 g.bezierCurveTo(232,258,233,272,237,281);g.bezierCurveTo(251,295,250,312,252,333);
 g.bezierCurveTo(252,345,256,355,257,364);g.lineTo(235,375);g.bezierCurveTo(224,370,221,359,211,344);
 g.bezierCurveTo(197,346,180,329,189,304);g.bezierCurveTo(191,288,207,281,220,280);
 g.bezierCurveTo(219,265,215,249,214,238);g.closePath();g.fill();
 g.globalCompositeOperation="source-in";g.filter="none";g.drawImage(alternate,0,0,500,756);return out;
}
function coverHand(cx,cy,rx,ry,sx,sy){
 ctx.save();ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);ctx.clip();
 ctx.drawImage(portrait,sx-rx,sy-ry,rx*2,ry*2,cx-rx,cy-ry,rx*2,ry*2);ctx.restore();
}
function armSegment(x0,y0,x1,y1,w0,w1,light,shade,edge){
 const dx=x1-x0,dy=y1-y0,n=Math.hypot(dx,dy)||1,nx=dy/n,ny=-dx/n;
 const g=ctx.createLinearGradient(x0+nx*w0,y0+ny*w0,x0-nx*w0,y0-ny*w0);
 g.addColorStop(0,edge);g.addColorStop(.28,light);g.addColorStop(.66,shade);g.addColorStop(1,edge);
 ctx.beginPath();ctx.moveTo(x0+nx*w0,y0+ny*w0);
 ctx.quadraticCurveTo(x0+dx*.53+nx*(w1+3),y0+dy*.53+ny*(w1+3),x1+nx*w1,y1+ny*w1);
 ctx.lineTo(x1-nx*w1,y1-ny*w1);
 ctx.quadraticCurveTo(x0+dx*.55-nx*(w1+1),y0+dy*.55-ny*(w1+1),x0-nx*w0,y0-ny*w0);
 ctx.quadraticCurveTo(x0-dx*.09,y0-dy*.09,x0+nx*w0,y0+ny*w0);ctx.fillStyle=g;ctx.fill();
}
function drawAdam(t){
 // These two small cutouts replace only the old spare hands; the artwork
 // around the original near-touch in the middle stays on top, unchanged.
 coverHand(29,319,25,24,29,359);
 coverHand(815,127,11,19,850,113);
 const arc=Math.sin(t*Math.PI);
 const ax=38+94*t+18*arc,ay=308-119*t-19*arc;
 const gx=821-247*t-33*arc,gy=130-17*t+42*arc;
 ctx.save();ctx.filter="blur(.7px)";
 armSegment(27,273,ax-3,ay+36,11,7,"#d4ad8e","#aa8166","#8b644f");
 armSegment(700+96*(1-t),111,gx+7,gy+43,13,8,"#c0b9ba","#9f999e","#81787d");
 ctx.restore();
 for(const [x,y,scale,flip,angle] of [
  [ax,ay,.28+.075*t,false,1.3*(1-t)],
  [gx,gy,.29+.065*t,true,-1.13*(1-t)]
 ]){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(flip?-scale:scale,scale);
  if("filter" in ctx)ctx.filter=flip?"saturate(.6) brightness(1.13)":"saturate(.53) brightness(1.25)";
  ctx.drawImage(handSprite,-35,-5);ctx.restore();
 }
 // Protect the iconic centre exactly, independently of animated layers.
 ctx.drawImage(portrait,232,174,320,77,232,174,320,77);
}

const privacy="Audio stays on this device. Nothing is recorded, uploaded, or stored.";
function release(){
 cancelAnimationFrame(frameId);
 if(source)source.disconnect();
 if(analyser)analyser.disconnect();
 if(stream)for(const track of stream.getTracks())track.stop();
 if(ac&&ac.state!=="closed")ac.close().catch(()=>{});
 ac=stream=source=analyser=samples=null; calibration=null;
}
function reset(){
 ++generation; release(); mode="idle"; busy=false; level=sad=noisy=quiet=gesture=0; engaged=false;
 $("start").disabled=false;$("start").textContent="Start microphone";
 $("demo").textContent="Try without a mic";$("sim").hidden=$("live").hidden=true;
 $("message").textContent=privacy; paint("Waiting to start");
}
function paint(label){
 const n=Math.round(level*100);
 $("fill").style.width=n+"%";$("meter").setAttribute("aria-valuenow",n);
 $("meter").setAttribute("aria-valuetext",label);$("levelLabel").textContent=label;
 render();
}
function calibrate(){
 calibration={until:performance.now()+10000,values:[],second:null};
 level=sad=noisy=quiet=gesture=0; engaged=false;
}
function step(t){
 if(mode==="idle")return;
 const dt=clamp((t-last)/1000,0,.1);last=t;
 let raw=+$("slider").value/100;
 if(mode==="demo"){
  // Preview every expression directly; the microphone keeps its classroom delay.
  const ease=1-Math.exp(-dt/.16);
  level+=(raw-level)*ease;
  const eased=raw*raw*(3-2*raw);
  sad+=((-.72+1.72*eased)-sad)*ease;
  const mood=chosen==="adam"?(raw>=+$("threshold").value/100?"Too loud":"Quiet"):raw<.2?"Smiling":raw<.42?"Softer smile":raw<.61?"Neutral":raw<.81?"Starting to frown":"Frowning";
  rise(raw,dt,true);
  paint((raw===1&&gesture>.92?"Shhh…":mood)+" · "+Math.round(raw*100)+"%");
  frameId=requestAnimationFrame(step);return;
 }
 if(mode==="live"&&analyser){
  analyser.getFloatTimeDomainData(samples);
  let squares=0;for(const sample of samples)squares+=sample*sample;
  const db=Math.max(-85,20*Math.log10(Math.max(1e-6,Math.sqrt(squares/samples.length))));
  if(calibration){
   const left=Math.max(0,Math.ceil((calibration.until-t)/1000));
   if(calibration.second!==left){$("message").textContent=left?"Keep the room quiet. Calibrating: "+left+" s…":privacy;calibration.second=left;}
   calibration.values.push(db);
   if(!left){const values=calibration.values.sort((a,b)=>a-b);base=clamp(values[Math.floor(values.length*.6)],-78,-28);calibration=null;}
   else {paint("Calibrating…");frameId=requestAnimationFrame(step);return;}
  }
  raw=clamp((db-base-3)/26);
 }
 level+=(raw-level)*(1-Math.exp(-dt/.22));
 const threshold=+$("threshold").value/100;
 if(level>=threshold){noisy+=dt;quiet=0;if(noisy>=3)engaged=true;}
 else {noisy=0;quiet+=dt;if(quiet>=.7)engaged=false;}
 sad=clamp(sad+(engaged&&level>=threshold?dt/2.5:quiet>=.7?-dt/4.5:0));
 rise(raw,dt,engaged&&level>=threshold);
 paint(gesture>.9?"Shhh…":engaged?"Too loud":level>=threshold?"Loud":level>.3?"Busy":"Quiet");
 frameId=requestAnimationFrame(step);
}
function tick(){last=performance.now();frameId=requestAnimationFrame(step);}
async function updateDevices(){
 if(mode!=="live" || !navigator.mediaDevices?.enumerateDevices)return;
 const token=generation;
 let devices;try{devices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==="audioinput"&&d.deviceId&&d.deviceId!=="default"&&d.deviceId!=="communications");}catch{return;}
 if(token!==generation||mode!=="live")return;
 const selected=$("mic").value||stream?.getAudioTracks()[0]?.getSettings().deviceId||"";
 $("mic").replaceChildren(new Option("System default",""),...devices.map((d,i)=>new Option(d.label||"Microphone "+(i+1),d.deviceId)));
 if(devices.some(d=>d.deviceId===selected))$("mic").value=selected;
}
async function startMic(device=""){
 reset();
 if(!navigator.mediaDevices?.getUserMedia||!(window.AudioContext||window.webkitAudioContext)){
  $("message").textContent="Microphone access needs HTTPS (or localhost) and a supported browser. Demo mode still works.";return;
 }
 const token=generation;busy=true;$("start").textContent="Cancel microphone request";$("message").textContent="Allow microphone access in your browser.";
 let pending=null;
 try{
  ac=new (window.AudioContext||window.webkitAudioContext)();
  await ac.resume();
  if(token!==generation)return;
  pending=await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,...(device?{deviceId:{exact:device}}:{})}});
  if(token!==generation){pending.getTracks().forEach(t=>t.stop());return;}
  stream=pending;
  source=ac.createMediaStreamSource(stream);analyser=ac.createAnalyser();
  analyser.fftSize=2048;samples=new Float32Array(analyser.fftSize);source.connect(analyser);
  stream.getAudioTracks()[0].addEventListener("ended",()=>{
   if(token!==generation)return;reset();$("message").textContent="The microphone disconnected. Reconnect it or select another input after restarting.";
  });
  mode="live";busy=false;$("live").hidden=false;$("start").textContent="Stop microphone";$("mic").value="";
  calibrate();tick();void updateDevices();
 }catch(e){
  if(token!==generation){pending?.getTracks().forEach(t=>t.stop());return;}
  reset();$("message").textContent=e.name==="NotAllowedError"?"Microphone permission was blocked. Allow it in your browser or try demo mode.":"Couldn’t open that microphone. Check the cable and sound settings, or try demo mode.";
 }
}
$("start").addEventListener("click",()=>mode==="live"||busy?reset():startMic());
$("demo").addEventListener("click",()=>{
 if(mode==="demo"){reset();return;}
 reset();mode="demo";$("sim").hidden=false;$("demo").textContent="Exit demo";$("message").textContent="Demo mode: raise the slider above the classroom threshold to see the gesture. Silent, with the microphone off.";tick();
});
$("mic").addEventListener("change",()=>startMic($("mic").value));
$("calibrate").addEventListener("click",calibrate);
$("threshold").addEventListener("input",()=>{$("thresholdValue").textContent=$("threshold").value+"%";});
$("artwork").addEventListener("change",()=>loadArt($("artwork").value));
loadArt(new URL(location.href).searchParams.get("painting"),false);
navigator.mediaDevices?.addEventListener?.("devicechange",updateDevices);
window.addEventListener("pagehide",reset);
paint("Waiting to start");
