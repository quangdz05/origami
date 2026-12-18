'use strict';
let music=sound,musicBus,beatTimer,nextBeat=0,beat=0;
try{music=localStorage.origamiMusic?localStorage.origamiMusic==='on':sound}catch{}
function musicIcon(){
 $('#music').innerHTML=icon('M9 17V5l11-2v12M9 17a3 3 0 1 1-3-3h3M20 15a3 3 0 1 1-3-3h3M9 9l11-2'+(music?'':'M2 2l20 20'));
 $('#music').setAttribute('aria-pressed',music);
}
// A quiet, original eight-bar loop. Schedule a little ahead of playback.
const harmony=[[48,55,62,64],[43,55,59,62],[45,52,60,64],[41,53,57,60],
 [48,55,60,67],[40,52,59,64],[41,53,60,64],[43,55,57,62]];
const tune=[[76,0,79,74],[71,0,69,0],[72,76,0,79],[77,0,76,72],
 [79,0,84,81],[76,74,71,0],[69,72,76,0],[74,0,67,71]];
function pluck(midi,t,volume,duration){
 const o=audio.createOscillator(),g=audio.createGain();
 o.frequency.value=440*2**((midi-69)/12);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.027);
 g.gain.exponentialRampToValueAtTime(.0001,t+duration);
 o.connect(g).connect(musicBus);o.start(t);o.stop(t+duration+.04);
}
function schedule(){
 if(!music||document.hidden)return;
 nextBeat=Math.max(nextBeat,audio.currentTime+.015);
 while(nextBeat<audio.currentTime+.35){
  const bar=Math.floor(beat/8)%8,k=beat%8;
  pluck(harmony[bar][[0,1,2,3,1,2,3,2][k]],nextBeat,k===0?.052:.026,1.85);
  if(!(k%2)&&tune[bar][k/2])pluck(tune[bar][k/2],nextBeat,.041,1.55);
  beat++;nextBeat+=60/152;
 }
}
function startMusic(){
 if(!music||document.hidden||!window.AudioContext)return;
 audio??=new AudioContext();
 if(audio.state==='suspended')audio.resume();
 if(beatTimer)return;
 musicBus=audio.createGain();musicBus.connect(audio.destination);
 schedule();beatTimer=setInterval(schedule,120);
}
function stopMusic(){
 clearInterval(beatTimer);beatTimer=null;
 if(!musicBus)return;
 const bus=musicBus;
 bus.gain.setTargetAtTime(0,audio.currentTime,.025);
 setTimeout(()=>bus.disconnect(),200);musicBus=null;
}
$('#music').onclick=()=>{
 music=!music;musicIcon();if(music)startMusic();else stopMusic();
 try{localStorage.origamiMusic=music?'on':'off'}catch{}
};
musicIcon();
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#music'))startMusic()});
document.addEventListener('keydown',startMusic);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMusic();else if(audio)startMusic()});

// Filtered friction noise with short, irregular transients for the crease.
function paperSound(flip=false){
 if(!sound||!window.AudioContext)return;
 audio??=new AudioContext();audio.resume();
 const dur=flip?.37:.29,rate=audio.sampleRate;
 const buf=audio.createBuffer(1,Math.ceil(rate*dur),rate),data=buf.getChannelData(0);
 let crackle=0;
 for(let i=0;i<data.length;i++){
  const t=i/data.length;
  if(Math.random()<75/rate)crackle=Math.random()*.65;
  crackle*=Math.exp(-260/rate);
  const env=Math.sin(Math.PI*t)**1.6;
  const press=flip?0:.65*Math.exp(-Math.abs(t-.71)*42);
  data[i]=(Math.random()*2-1)*(env*(.23+crackle)+press);
 }
 const source=audio.createBufferSource(),f=audio.createBiquadFilter(),gain=audio.createGain();
 source.buffer=buf;f.type='bandpass';f.Q.value=.68;
 f.frequency.setValueAtTime(flip?650:1300,audio.currentTime);
 f.frequency.exponentialRampToValueAtTime(flip?2300:4200,audio.currentTime+dur*.72);
 gain.gain.value=.55;
 source.connect(f).connect(gain).connect(audio.destination);source.start();
}
