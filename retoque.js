let origen=null,ultimo='Documento inicial';
function listar(){
 historial.replaceChildren();
 let actualIdx=atras.length;
 [...atras.map(a=>a[5]),ultimo,...adelante.map(a=>a[5]).reverse()].forEach((n,j)=>{
 let b=document.createElement('button');b.textContent=(j===actualIdx?'●  ':'')+n;
 b.className=j===actualIdx?'on':j>actualIdx?'futuro':'';
 b.onclick=()=>{if(accion)return;for(let t=0;t<Math.abs(j-actualIdx);t++)j<actualIdx?paso(atras,adelante):paso(adelante,atras)};
 historial.prepend(b)
 });historial.scrollTop=0
}
for(let [id,n,v] of [['dureza','Dureza',85],['intensidad','Opacidad',100],['flujo','Flujo',100]]){
 let lab=document.createElement('label');lab.innerHTML=n+'<output>'+v+'%</output><input type=range id="'+id+'" min=0 max=100 value="'+v+'">';
 lab.lastChild.oninput=e=>lab.firstElementChild.textContent=e.target.value+'%';reglas.append(lab)
}
function pix(p){return p.getContext('2d').getImageData(0,0,W,H).data}
function suave(p){
 let r=lienzo(),g=r.getContext('2d');g.filter='blur('+Math.max(1,Math.round(tam.value/8))+'px)';g.drawImage(p,0,0);return r
}
function efecto(k,p,x,y){
 let r=lienzo(),g=r.getContext('2d'),n=W*H*4;
 if(k==='b'){g.fillStyle=color.value;g.fillRect(0,0,W,H)}
 if(k==='u')return suave(p);
 if(k==='s'||k==='j'){
 let dx=Math.round(x-origen.x),dy=Math.round(y-origen.y);
 g.drawImage(p,dx,dy);
 if(k==='j'){
 let ptr=R.reservar(n*1.5),mem=new Uint8ClampedArray(R.memory.buffer,ptr,n*3);
 mem.set(pix(r));mem.set(pix(suave(r)),n);mem.set(pix(suave(p)),2*n);
 R.corregir(n);g.putImageData(new ImageData(mem.slice(0,n),W,H),0,0)
 }
 }
 if(k==='r'||k==='f'){
 let ptr=R.reservar(n),mem=new Uint8ClampedArray(R.memory.buffer,ptr,n);
 mem.set(pix(p));R.exposicion(k==='r');g.putImageData(new ImageData(mem.slice(),W,H),0,0)
 }
 return r
}
function iniciarRetoque(e,x,y){
 if(!actual().v)return alert('Activa la visibilidad de la capa.');
 if('sj'.includes(tool)){
 if(e.altKey){origen={x,y};ayuda.textContent='Muestra en '+Math.floor(x)+', '+Math.floor(y);return}
 if(!origen){ayuda.textContent='Primero Alt + clic en la capa activa';return}
 }
 let orig=actual().p,p=lienzo(),g=p.getContext('2d');
 if(tool==='g'){
 let n=W*H*4,ptr=R.reservar(n);new Uint8Array(R.memory.buffer,ptr,n).set(pix(orig));
 R.varita(W,Math.floor(y)*W+Math.floor(x),Math.min(255,Math.max(0,+tol.value)));
 let m=lienzo(),mg=m.getContext('2d');mg.putImageData(new ImageData(new Uint8ClampedArray(R.memory.buffer,ptr+n,n).slice(),W,H),0,0);
 mg.globalCompositeOperation='source-in';mg.fillStyle=color.value;mg.fillRect(0,0,W,H);
 if(sel){mg.globalCompositeOperation='destination-in';mg.drawImage(sel.p,0,0)}
 g.drawImage(orig,0,0);g.globalAlpha=intensidad.value/100;g.drawImage(m,0,0);cambiar({p},true,'Bote de pintura');return
 }
 let fuente=efecto(tool,orig,x,y);
 recordar(nombre.textContent);L[i]={...actual(),p};
 out.setPointerCapture(e.pointerId);
 let a=accion={retoque:true,k:tool,x,y,orig,g,fuente,mascara:lienzo(),tmp:lienzo(),radio:+tam.value/2};
 if(tool!=='d')continuar(a,x,y);else g.drawImage(orig,0,0)
}
function continuar(a,x,y){
 let {g,k,radio:r,mascara:m,tmp,fuente,orig}=a,mg=m.getContext('2d'),t=tmp.getContext('2d');
 if(k==='d'){
 let dist=Math.hypot(x-a.x,y-a.y);if(!dist)return;
 let grad=tipoGrad.selectedIndex?mg.createRadialGradient(a.x,a.y,0,a.x,a.y,dist):mg.createLinearGradient(a.x,a.y,x,y);
 grad.addColorStop(0,color.value);grad.addColorStop(1,fondoGrad.value);mg.fillStyle=grad;mg.fillRect(0,0,W,H)
 }else{
 let pasos=Math.max(1,Math.ceil(Math.hypot(x-a.x,y-a.y)/Math.max(.5,r*.28)));
 mg.globalAlpha=flujo.value/100;
 for(let j=1;j<=pasos;j++){
 let u=a.x+(x-a.x)*j/pasos,v=a.y+(y-a.y)*j/pasos;
 if(+dureza.value===100)mg.fillStyle='black';
 else{let grad=mg.createRadialGradient(u,v,r*dureza.value/100,u,v,r);grad.addColorStop(0,'black');grad.addColorStop(1,'transparent');mg.fillStyle=grad}
 mg.beginPath();mg.arc(u,v,r,0,2*Math.PI);mg.fill()
 }
 a.x=x;a.y=y
 }
 t.globalCompositeOperation='source-over';t.clearRect(0,0,W,H);t.drawImage(m,0,0);
 if(sel){t.globalCompositeOperation='destination-in';t.drawImage(sel.p,0,0)}
 if(k!=='d'&&k!=='e'){t.globalCompositeOperation='source-in';t.drawImage(fuente,0,0)}
 g.save();g.clearRect(0,0,W,H);g.drawImage(orig,0,0);g.globalAlpha=intensidad.value/100;
 if(k==='e')g.globalCompositeOperation='destination-out';
 g.drawImage(tmp,0,0);g.restore();pintar()
}
document.body.insertAdjacentHTML('beforeend',`<dialog id="paleta"><form id="cromatico"><h2>Color frontal</h2><div id="muestraGrande"></div><div id="rgb" class=row></div><div id="hsv" class=row></div><label>HEX<input id="hexadecimal" required pattern="#?[0-9A-Fa-f]{6}" maxlength=7></label><div class=row><button type=button onclick="paleta.close()">Cancelar</button><button class="push on">Aplicar color</button></div></form></dialog>`);
for(let [grupo,nombres,max] of [[rgb,['Rojo','Verde','Azul'],[255,255,255]],[hsv,['Tono °','Saturación %','Valor %'],[360,100,100]]]){
 nombres.forEach((n,j)=>grupo.insertAdjacentHTML('beforeend','<label>'+n+'<input required type=number min=0 max='+max[j]+'></label>'))
}
function valores(grupo){return [...grupo.querySelectorAll('input')].map(e=>+e.value)}
function actualizarColor(origenColor){
 let c;
 if(origenColor===hsv){
 let [h,s,v]=valores(hsv);s/=100;v/=100;
 c=[5,3,1].map(n=>{let k=(n+h/60)%6;return Math.round(255*v*(1-s*Math.max(0,Math.min(k,4-k,1))))})
 }else if(origenColor===rgb)c=valores(rgb);
 else{
 let h=hexadecimal.value.replace(/^#/,'');if(!/^[a-f0-9]{6}$/i.test(h))return;c=h.match(/../g).map(a=>parseInt(a,16))
 }
 if(c.some(v=>v<0||v>255))return;
 let [r,g,b]=c,v=Math.max(...c),d=v-Math.min(...c);
 let h=d===0?0:((v===r?(g-b)/d:v===g?(b-r)/d+2:(r-g)/d+4)*60+360)%360;
 if(origenColor!==rgb)rgb.querySelectorAll('input').forEach((e,j)=>e.value=c[j]);
 if(origenColor!==hsv)hsv.querySelectorAll('input').forEach((e,j)=>e.value=Math.round([h,v?100*d/v:0,100*v/255][j]));
 let code='#'+c.map(v=>v.toString(16).padStart(2,'0')).join('');
 if(origenColor!==hexadecimal)hexadecimal.value=code;
 muestraGrande.style.background=code
}
for(let el of [rgb,hsv,hexadecimal])el.oninput=()=>actualizarColor(el);
function elegir(){hexadecimal.value=color.value;actualizarColor(hexadecimal);paleta.showModal()}
cromatico.onsubmit=e=>{e.preventDefault();color.value='#'+hexadecimal.value.replace('#','');paleta.close()}
zona.insertAdjacentHTML('beforeend','<div id="guia" hidden></div>');
function mostrarGuia(e){
 guia.hidden=!'besjurf'.includes(tool)||e.target!==out;
 if(guia.hidden)return;
 let rect=zona.getBoundingClientRect(),d=Math.max(2,tam.value*z);
 Object.assign(guia.style,{left:e.clientX-rect.left+'px',top:e.clientY-rect.top+'px',width:d+'px',height:d+'px'})
}
zona.addEventListener('pointermove',mostrarGuia);
zona.addEventListener('pointerleave',()=>guia.hidden=true);
