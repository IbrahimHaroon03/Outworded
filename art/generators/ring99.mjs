import fs from 'node:fs';import {drakeHead,P,S,O} from './simple99.mjs';
const {cos,sin,PI}=Math;const at=(deg,r)=>{const a=(deg-90)*PI/180;return [100+r*cos(a),100+r*sin(a)]};const f=([x,y])=>x.toFixed(1)+' '+y.toFixed(1);
// 0 is the top. The body trails back (anticlockwise) from the head, which leads clockwise
const HEAD=14,LONG=322,R=121;const ang=t=>HEAD-t*LONG;const half=t=>t<.12?15+t*30:18.6*(1-((t-.12)/.88))**.8+2.2;
const line=(k,n=120)=>Array.from({length:n+1},(_,i)=>{const t=i/n;return at(ang(t),R+half(t)*k)});
const body='M'+line(1).map(f).join('L')+'L'+line(-1).reverse().map(f).join('L')+'Z';
let spikes='',scales='',belly='',legs='';
for(let i=1;i<38;i++){const t=i/39,h=half(t);const a=ang(t);spikes+=P('M'+f(at(a+3.6,R+h-3))+'L'+f(at(a-5.5,R+h+4+h*.72))+'L'+f(at(a-3.4,R+h-3))+'Z','url(#rH)')}
for(let i=0;i<64;i++){const t=i/66,h=half(t),a=ang(t);belly+=S('M'+f(at(a,R-h+1))+'L'+f(at(a-1.4,R-h*.42)),'#7a3c0c',1.8);
 for(const k of (i%2?[.62,.02]:[.32])){const c=at(a,R+h*k),w=h*.3;const rad=(a)*PI/180;const T=[-cos(rad),-sin(rad)],Nn=[sin(rad),-cos(rad)];const p=(u,v)=>f([c[0]+T[0]*u+Nn[0]*v,c[1]+T[1]*u+Nn[1]*v]);scales+='<path d="M'+p(-w*.5,w)+'Q'+p(w*1.5,0)+' '+p(-w*.5,-w)+'" fill="none" stroke="#6a0e1e" stroke-width="'+Math.max(1.2,h*.14).toFixed(1)+'" stroke-linecap="round"/>'}}
const bellyShape='M'+line(-.42).map(f).join('L')+'L'+line(-1).reverse().map(f).join('L')+'Z';
// a wing, folded back along the body
const wing=(t,z)=>{const [x,y]=at(ang(t),R+half(t)*.3);return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(ang(t)).toFixed(1)}) scale(${z})">`+P('M8 6Q2 -30 -18 -58Q-30 -44 -40 -44Q-44 -30 -56 -26Q-52 -14 -62 -4Q-40 -10 -14 8Z','url(#rW)')+S('M4 4Q0 -28 -18 -58M2 2Q-14 -28 -40 -44M0 4Q-24 -16 -56 -26M-2 6Q-30 -8 -62 -4','#2a0812',3.5)+P('M-18 -58L-14 -72L-10 -54Z','url(#rH)')+'</g>'};
const claw=(t)=>{const [x,y]=at(ang(t),R-half(t)*.7);return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang(t).toFixed(1)})">`+P('M-14 -10Q-4 -14 8 -8Q12 4 6 14L-6 14Q-14 4 -14 -10Z','url(#rB)')+[-5,1,7].map(v=>P(`M${v-3} 11L${v+1} 25L${v+4} 10Z`,'#fff0c4')).join('')+'</g>'};
const tail=(()=>{const [x,y]=at(ang(1),R);return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang(1).toFixed(1)})">`+P('M6 -3Q-4 -16 -10 -14Q-10 -6 -28 0Q-10 6 -10 14Q-4 16 6 3Z','url(#rB)')+'</g>'})();
const [hx,hy]=at(HEAD+7,R+4);
const head=`<g transform="translate(${hx.toFixed(1)} ${hy.toFixed(1)}) rotate(${HEAD+14}) scale(.56) translate(-86 -100)">${drakeHead({noNeck:1})}</g>`;
const defs='<defs><radialGradient id="rB" gradientUnits="userSpaceOnUse" cx="100" cy="100" r="142"><stop offset=".72" stop-color="#6a0c1e"/><stop offset=".86" stop-color="#c0222e"/><stop offset="1" stop-color="#f0503c"/></radialGradient><linearGradient id="rH" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#b0681a"/></linearGradient><linearGradient id="rW" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8a2a"/><stop offset="1" stop-color="#7a1022"/></linearGradient><filter id="ro" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="2.6"/><feComponentTransfer result="o"><feFuncR type="linear" slope="0" intercept=".05"/><feFuncG type="linear" slope="0" intercept=".03"/><feFuncB type="linear" slope="0" intercept=".07"/></feComponentTransfer><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
const out=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-118 -124 436 448">${defs}<g filter="url(#ro)">${wing(.17,1.05)}${spikes}${tail}<path d="${body}" fill="url(#rB)"/><path d="${bellyShape}" fill="#e8a83c"/>${belly}${scales}${claw(.13)}${claw(.6)}${wing(.13,.0)}${head}</g></svg>`;
fs.writeFileSync('/home/claude/letter-rattle/art/achievements/border-dragon-a.svg',out);
fs.writeFileSync('/tmp/lay/ringhead.txt',JSON.stringify([hx,hy,HEAD+14]));
