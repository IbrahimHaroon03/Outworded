import {PACKS} from '/home/claude/letter-rattle/src/js/audio/packs.js';import {makeNote,RATE} from '/home/claude/letter-rattle/src/js/audio/instruments.js';import fs from 'node:fs';import {execSync} from 'node:child_process';
fs.mkdirSync('/home/claude/designs/music',{recursive:true});
// parts(bar) says which parts play, tempo(bar) how fast
function render(name,pack,moment,bars,parts,tempo=()=>1){const t=PACKS[pack][moment];const per=t.perBeat*4;const n=bars*per;let at=0;const out=[];const buf=new Float32Array(RATE*60);let end=0;
 for(let s=0;s<n;s++){const bar=Math.floor(s/per);const len=60/t.bpm/t.perBeat;const ok=parts(bar);for(const [ins,key,lasts,vol,part] of t.steps[s%t.steps.length]){if(!ok(part))continue;const a=makeNote(ins,key,lasts*len);const o=Math.round(at*RATE);for(let i=0;i<a.length;i++)buf[o+i]+=a[i]*vol*t.volume;end=Math.max(end,o+a.length)}at+=len/tempo(bar)}
 const b=buf.slice(0,Math.min(end,Math.round((at+1)*RATE)));let m=0;for(const x of b)m=Math.max(m,Math.abs(x));let q=0;for(const x of b)q+=x*x;const g=Math.min(.85/m,.12/Math.sqrt(q/b.length));const fade=RATE*.8;const pcm=new Int16Array(b.length);for(let i=0;i<b.length;i++)pcm[i]=32767*b[i]*g*Math.min(1,(b.length-i)/fade);
 fs.writeFileSync('/tmp/lay/x.raw',Buffer.from(pcm.buffer));execSync(`ffmpeg -loglevel error -y -f s16le -ar ${RATE} -ac 1 -i /tmp/lay/x.raw -b:a 56k /home/claude/designs/music/${name}.mp3`);
 let r=0;for(const x of b)r+=(x*g)**2;console.log(name,(b.length/RATE).toFixed(1)+'s','rms',Math.sqrt(r/b.length).toFixed(3),fs.statSync(`/home/claude/designs/music/${name}.mp3`).size)}
for(const p in PACKS)for(const m of ['home','play'])console.log(p,m,[...new Set(PACKS[p][m].steps.flat().map(x=>x[4]+':'+x[0]))].join(' '),PACKS[p][m].bpm);
const only=(...l)=>()=>p=>l.includes(p);const all=()=>()=>true;
render('lute','medieval','play',4,only('melody'));render('harmonica','west','home',2,only('melody'));
render('islandduo','island','play',4,only('melody','bass'));render('synthduo','synth','play',4,only('melody','bass'));
render('arcade','arcade','play',4,all);render('west','west','play',4,all);
const build=b=>p=>p==='melody'?true:p==='bass'?b>=1:['chord','arp','pad','bell'].includes(p)?b>=2:b>=3;
render('medievalbuild','medieval','play',10,build,b=>b>=6?1.25:1);render('islandbuild','island','play',8,build,b=>b>=5?1.25:1);
