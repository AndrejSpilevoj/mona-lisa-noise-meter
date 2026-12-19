"use strict";
const $=id=>document.getElementById(id), clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const canvas=$("portrait"), ctx=canvas.getContext("2d",{willReadFrequently:true});
const portrait=new Image(); let patches=[];
const bell=(n,w)=>Math.abs(n)<w?(1+Math.cos(Math.PI*n/w))/2:0;
portrait.onload=()=>{
 ctx.drawImage(portrait,0,0,canvas.width,canvas.height);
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
 face(0);
};
portrait.onerror=()=>{$("message").textContent="The portrait could not load. Check that mona-lisa.jpg is next to this page.";};
portrait.src="mona-lisa.jpg";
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
 ++generation; release(); mode="idle"; busy=false; level=sad=noisy=quiet=0; engaged=false;
 $("start").disabled=false;$("start").textContent="Start microphone";
 $("demo").textContent="Try without a mic";$("sim").hidden=$("live").hidden=true;
 $("message").textContent=privacy; paint("Waiting to start");
}
function paint(label){
 const n=Math.round(level*100);
 $("fill").style.width=n+"%";$("meter").setAttribute("aria-valuenow",n);
 $("meter").setAttribute("aria-valuetext",label);$("levelLabel").textContent=label;
 if(Math.abs(sad-rendered)>.004 || sad===0&&rendered!==0){face(sad);rendered=sad;}
}
function calibrate(){
 calibration={until:performance.now()+10000,values:[],second:null};
 level=sad=noisy=quiet=0; engaged=false;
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
  const mood=raw<.2?"Smiling":raw<.42?"Softer smile":raw<.61?"Neutral":raw<.81?"Starting to frown":"Frowning";
  paint(mood+" · "+Math.round(raw*100)+"%");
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
 paint(sad>.55?"Frowning":engaged?"Smile fading":level>=threshold?"Loud":level>.3?"Busy":"Quiet");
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
 reset();mode="demo";$("sim").hidden=false;$("demo").textContent="Exit demo";$("message").textContent="Demo mode: move the slider slowly from 0% to 100% and back to see the expression change. The microphone is off.";tick();
});
$("mic").addEventListener("change",()=>startMic($("mic").value));
$("calibrate").addEventListener("click",calibrate);
$("threshold").addEventListener("input",()=>{$("thresholdValue").textContent=$("threshold").value+"%";});
navigator.mediaDevices?.addEventListener?.("devicechange",updateDevices);
window.addEventListener("pagehide",reset);
paint("Waiting to start");
