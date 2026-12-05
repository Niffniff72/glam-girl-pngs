// bubble letters along a circle arc. cx,cy,R in px; mid = center angle in deg (screen coords, 270 = top)
function bubbleArc(host, word, cls, fs, cx, cy, R, mid, seed){
  let s=seed||7; const r=()=>{s=(s*9301+49297)%233280;return s/233280};
  const m=document.createElement('span');m.style.cssText=`font:${fs}px Chewy;position:absolute;visibility:hidden;white-space:pre`;document.body.appendChild(m);
  const ws=[...word].map(ch=>{m.textContent=ch;return m.getBoundingClientRect().width*0.86});m.remove();
  const tot=ws.reduce((a,b)=>a+b,0), span=tot/R; // radians
  let a=mid*Math.PI/180-span/2; const pos=[];
  ws.forEach(w=>{const th=a+w/2/R;pos.push(th);a+=w/R});
  const wob=[...word].map(()=>(r()-.5)*6);
  const drips=[...word].map(()=>r()<.55?{l:.12+r()*.3,h:.14+r()*.16}:null);
  const el=document.createElement('div');el.className='bw arc '+cls;el.style.fontSize=fs+'px';host.appendChild(el);
  for(const layer of ['sh','ol','rim','gold','drips','fill','gl','shines']){
    const row=document.createElement('div');row.className='row '+layer;
    [...word].forEach((ch,i)=>{const th=pos[i];const L=document.createElement('span');L.className='L';
      L.style.left=(cx+R*Math.cos(th))+'px';L.style.top=(cy+R*Math.sin(th))+'px';
      L.style.transform=`translate(-50%,-50%) rotate(${th*180/Math.PI+90+wob[i]}deg)`;
      L.textContent=ch;
      if(layer==='drips'||layer==='shines'){L.style.color='transparent';
        if(layer==='shines')L.innerHTML+='<b class=shine></b><b class=shine2></b>';
        else if(drips[i])L.innerHTML+=`<b class=drip style="left:${drips[i].l}em;top:.74em;height:${drips[i].h}em"></b>`;}
      row.appendChild(L)});
    el.appendChild(row);
  }
}
