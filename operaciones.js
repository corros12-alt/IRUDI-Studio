let sel=null,clip=null;
function lienzo(w=W,h=H){let p=document.createElement('canvas');p.width=w;p.height=h;return p}
function parte(p,fuera=false){
 let r=lienzo(),g=r.getContext('2d');g.drawImage(p,0,0);
 if(sel){g.globalCompositeOperation=fuera?'destination-out':'destination-in';g.drawImage(sel.p,0,0)}
 else if(fuera)g.clearRect(0,0,W,H);
 return r
}
function marcar(s){
 sel=s;quitar.hidden=!s;velo.width=W;velo.height=H;
 if(!s){estado.textContent='';return;}
 let g=velo.getContext('2d');g.fillStyle='#15203380';g.fillRect(0,0,W,H);g.globalCompositeOperation='destination-out';g.drawImage(s.p,0,0);
 g.globalCompositeOperation='source-over';g.strokeStyle='#60efc5';g.lineWidth=2/z;g.setLineDash([6/z,4/z]);g.strokeRect(s.x,s.y,s.w,s.h);
 estado.textContent=s.w+' × '+s.h+' px'
}
function mascara(p){
 let g=p.getContext('2d'),img=g.getImageData(0,0,W,H),d=img.data,x=W,y=H,r=-1,b=-1;
 for(let j=0;j<W*H;j++){
 let a=4*j+3;d[a]=d[a]>=128?255:0;if(!d[a])continue;
 let u=j%W,v=Math.floor(j/W);x=Math.min(x,u);y=Math.min(y,v);r=Math.max(r,u);b=v
 }
 g.putImageData(img,0,0);marcar(r<0?null:{p,x,y,w:r-x+1,h:b-y+1})
}
function todo(){let p=lienzo();p.getContext('2d').fillRect(0,0,W,H);marcar({p,x:0,y:0,w:W,h:H})}
function invertir(){let s=sel;todo();let p=sel.p;if(s){let g=p.getContext('2d');g.globalCompositeOperation='destination-out';g.drawImage(s.p,0,0);mascara(p)}}
function empezar(e,x,y){
 if(tool==='w'){
 let n=W*H*4,ptr=R.reservar(n),p=lienzo();
 new Uint8Array(R.memory.buffer,ptr,n).set(actual().p.getContext('2d').getImageData(0,0,W,H).data);
 R.varita(W,Math.floor(y)*W+Math.floor(x),Math.min(255,Math.max(0,+tol.value)));
 p.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(R.memory.buffer,ptr+n,n).slice(),W,H),0,0);mascara(p);return
 }
 marcar(null);out.setPointerCapture(e.pointerId);accion={x,y,k:tool,trazo:new Path2D()};accion.trazo.moveTo(x,y)
}
function trazar(a,x,y){
 x=Math.max(0,Math.min(W,x));y=Math.max(0,Math.min(H,y));
 if(a.k==='l')a.trazo.lineTo(x,y);
 else{
 let p=a.trazo=new Path2D();
 if(a.k==='o')p.ellipse((a.x+x)/2,(a.y+y)/2,Math.abs(a.x-x)/2,Math.abs(a.y-y)/2,0,0,Math.PI*2);
 else p.rect(a.x,a.y,x-a.x,y-a.y)
 }
 let g=velo.getContext('2d');g.clearRect(0,0,W,H);g.fillStyle='#39dcb833';g.fill(a.trazo);g.lineWidth=2/z;g.strokeStyle='#16866a';g.stroke(a.trazo)
}
function terminar(a){let p=lienzo();p.getContext('2d').fill(a.trazo);mascara(p)}
function borrar(){cambiar({p:parte(actual().p,true)})}
function copiar(cortar){if(actual().foto)return avisoFoto();
 let {x,y,w,h}=sel||{x:0,y:0,w:W,h:H},p=lienzo(w,h);p.getContext('2d').drawImage(parte(actual().p),-x,-y);
 clip={p,x,y};if(cortar)borrar();estado.textContent=cortar?'Cortado':'Copiado'
}
function pegar(){
 if(!clip)return alert('Copia primero una selección en IRUDI.');
 let a=plano('Pegado');a.p.getContext('2d').drawImage(clip.p,clip.x<W?clip.x:0,clip.y<H?clip.y:0);add(a);marcar(null);botones.v.click()
}
function recortar(){if(!sel)return alert('Arrastra sobre el lienzo para seleccionar el área.');globalOp('corte',sel.w,sel.h)}
function globalOp(tipo,w=W,h=H){
 if(['der','izq'].includes(tipo)){w=H;h=W}
 if(!valido(w,h)||w*h*L.length>32000000)return alert('Tamaño fuera de los límites del documento.');
 function adaptar(a){
 let p=lienzo(w,h),g=p.getContext('2d');g.imageSmoothingQuality='high';
 if(tipo==='corte')g.drawImage(a.p,-sel.x,-sel.y);
 else if(tipo==='imagen')g.drawImage(a.p,0,0,w,h);
 else if(tipo==='lienzo')g.drawImage(a.p,Math.floor((w-W)/2),Math.floor((h-H)/2));
 else{g.translate(w/2,h/2);g.rotate(tipo==='der'?Math.PI/2:tipo==='izq'?-Math.PI/2:0);g.scale(tipo==='h'?-1:1,tipo==='v'?-1:1);g.drawImage(a.p,-W/2,-H/2)}
 return p}
 let mt=new DOMMatrix();
 if(tipo==='corte')mt.translateSelf(-sel.x,-sel.y);
 else if(tipo==='imagen')mt.scaleSelf(w/W,h/H);
 else if(tipo==='lienzo')mt.translateSelf(Math.floor((w-W)/2),Math.floor((h-H)/2));
 else mt.translateSelf(w/2,h/2).rotateSelf(tipo==='der'?90:tipo==='izq'?-90:0).scaleSelf(tipo==='h'?-1:1,tipo==='v'?-1:1).translateSelf(-W/2,-H/2);
 let capas=L.map(a=>{let obj=a.obj?objTransformado(a.obj,mt):undefined;return {...a,obj,p:obj?dibujarObjeto(obj,w,h):adaptar(a),mask:a.mask?adaptar({p:a.mask}):undefined}});
 recordar(({der:'Girar derecha',izq:'Girar izquierda',imagen:'Escalar imagen',lienzo:'Cambiar lienzo',corte:'Recortar',v:'Voltear vertical',h:'Voltear horizontal'})[tipo]);origen=null;L=capas;out.width=W=w;out.height=H=h;marcar(null);fit();ui()
}
function transformar(grados,sx=1,sy=1,dx=0,dy=0,prev=false){
 if(actual().obj){
 let o=actual().obj,mt=new DOMMatrix().translate(o.x+dx,o.y+dy).rotate(grados).scale(sx,sy).translate(-o.x,-o.y);
 let obj=objTransformado(o,mt),p=dibujarObjeto(obj);
 if(prev)return p;cambiar({p,obj},true,'Transformar objeto');return
 }
 let p=parte(actual().p,true),g=p.getContext('2d');g.globalCompositeOperation='source-over';
 let cx=sel?sel.x+sel.w/2:W/2,cy=sel?sel.y+sel.h/2:H/2;
 g.translate(cx+dx,cy+dy);g.rotate(grados*Math.PI/180);g.scale(sx,sy);g.drawImage(parte(actual().p),-cx,-cy);
 if(prev)return p;
 cambiar({p},true,'Transformación');marcar(null)
}
document.body.insertAdjacentHTML('beforeend',`<dialog id="ajustar"><form id="medidas">
<h2 id="rotulo"></h2><canvas id="previa"></canvas>
<div class=row><label id=etiX>Ancho<input type=number id=nx required min=1 max=10000></label><label>Alto<input type=number id=ny required min=1 max=10000></label></div>
<label id="bloqueo"><input type=checkbox id=proporcion checked> Mantener proporción</label>
<div id=extras><div class=row><label>Ángulo (°)<input type=number id=angulo value=0 step=any></label><label>X (px)<input type=number id=mx value=0></label><label>Y (px)<input type=number id=my value=0></label></div></div>
<p id=consejo></p><div class=row><button type=button onclick="ajustar.close()">Cancelar</button><button class="on push">Aplicar</button></div></form></dialog>`);
function dialogo(tipo){if(tipo==='libre'&&actual().foto)return avisoFoto();
 let libre=tipo==='libre',w=libre&&sel?sel.w:W,h=libre&&sel?sel.h:H;
 rotulo.textContent=libre?'Transformación libre':tipo==='imagen'?'Tamaño de imagen':'Tamaño de lienzo';
 consejo.textContent=libre?'Arrastra la vista previa para mover. Lo que salga del lienzo se recortará.':tipo==='imagen'?'Se escalarán todas las capas. Medidas en píxeles.':'El contenido se centra sin escalar. Se recortará lo que quede fuera.';
 nx.value=w;ny.value=h;angulo.value=mx.value=my.value=0;proporcion.checked=tipo!=='lienzo';
 previa.hidden=extras.hidden=!libre;
 let f=Math.min(390/W,210/H);previa.width=Math.max(1,Math.round(W*f));previa.height=Math.max(1,Math.round(H*f));
 function args(){return [+angulo.value,+nx.value/w,+ny.value/h,+mx.value,+my.value]}
 function ver(){
 if(!libre)return;
 let g=previa.getContext('2d');g.clearRect(0,0,previa.width,previa.height);g.drawImage(transformar(...args(),true),0,0,previa.width,previa.height)
 }
 previa.onpointerdown=e=>{
 previa.setPointerCapture(e.pointerId);let x=+mx.value,y=+my.value;
 previa.onpointermove=t=>{if(!previa.hasPointerCapture(e.pointerId))return;mx.value=Math.round(x+(t.clientX-e.clientX)/f);my.value=Math.round(y+(t.clientY-e.clientY)/f);ver()}
 };
 medidas.oninput=e=>{
 if(proporcion.checked){
 if(e.target===nx)ny.value=Math.max(1,Math.round(nx.value*h/w));
 if(e.target===ny)nx.value=Math.max(1,Math.round(ny.value*w/h))
 }ver()};
 medidas.onsubmit=e=>{e.preventDefault();ajustar.close();if(libre)transformar(...args());else globalOp(tipo,+nx.value,+ny.value)};
 ajustar.showModal();ver()
}
