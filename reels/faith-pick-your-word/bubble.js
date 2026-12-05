function bubble(el, word, cls, seed){
  let s=seed||7; const r=()=>{s=(s*9301+49297)%233280;return s/233280};
  const tf=[...word].map(()=>`rotate(${((r()-.5)*12).toFixed(1)}deg) translateY(${((r()-.5)*.1).toFixed(3)}em)`);
  const drips=[...word].map(()=>r()<.6?{l:.1+r()*.35,h:.14+r()*.18}:null);
  el.classList.add('bw',cls); el.innerHTML='';
  for(const layer of ["sh","ol","rim","gold","drips",'fill','gl','shines']){
    const row=document.createElement('div'); row.className='row '+layer+(layer==='fill'?' flow':'');
    [...word].forEach((ch,i)=>{
      const L=document.createElement('span'); L.className='L'; L.style.transform=tf[i];
      if(layer==='drips'||layer==='shines'){L.style.color='transparent';L.textContent=ch;
        if(layer==='shines') L.innerHTML+=`<b class=shine></b><b class=shine2></b>`;
        else if(drips[i]) L.innerHTML+=`<b class=drip style="left:${drips[i].l}em;top:.74em;height:${drips[i].h}em"></b>`;
      } else L.textContent=ch;
      row.appendChild(L);
    });
    el.appendChild(row);
  }
  for(let k=0;k<5;k++){const d=document.createElement('b');d.className='dot';const z=.05+r()*.07;
    Object.assign(d.style,{width:z+'em',height:z+'em',left:(r()*95)+'%',top:(r()<.5?-2+r()*12:80+r()*15)+'%'});el.appendChild(d);}
}
