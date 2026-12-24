const escalas={
 luz:[['ev','Exposición (EV)',-4,4,0,.05],['gamma','Gamma',.2,3,1,.01],['sombras','Sombras',-100,100,0],['altas','Altas luces',-100,100,0]],
 niveles:[['negro','Negro de entrada',0,254,0],['blanco','Blanco de entrada',1,255,255],['min','Negro de salida',0,255,0],['max','Blanco de salida',0,255,255]],
 balance:[['temp','Frío / cálido',-100,100,0],['rojo','Cian / rojo',-100,100,0],['verde','Magenta / verde',-100,100,0],['azul','Amarillo / azul',-100,100,0]],
 especial:[['poster','Posterización · niveles',2,256,256],['umbral','Umbral · 0 desactiva',0,255,0]]
};
function validarFoto(f={}){
 let a={};
 for(let [k,,lo,hi,d] of Object.values(escalas).flat())a[k]=Number.isFinite(f[k])?Math.min(hi,Math.max(lo,f[k])):d;
 a.blanco=Math.max(a.blanco,a.negro+1);
 a.hs=Array.from({length:14},(_,j)=>{let v=f.hs?.[j],lim=j%2?100:180;return Number.isFinite(v)?Math.min(lim,Math.max(-lim,v)):0});
 a.curvas=Array.from({length:4},(_,j)=>{
 let c=f.curvas?.[j];
 return Array.isArray(c)&&c.length>=2&&c.length<=256&&c[0]?.[0]===0&&c.at(-1)?.[0]===255&&c.every((p,i)=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isInteger(v)&&v>=0&&v<=255)&&(!i||p[0]>c[i-1][0]))?c.map(p=>p.slice()):[[0,0],[255,255]]
 });return a
}
function interpolar(c,x){
 for(let j=1;j<c.length;j++){let [u,v]=c[j-1],[r,s]=c[j];if(x<=r)return v+(s-v)*(x-u)/(r-u)}
 return 255
}
function procesarFoto(a,mem,n){
 let f=a.foto,ptr=R.tabla(),lut=new Float32Array(R.memory.buffer,ptr,782);
 let ajustes=[f.rojo+f.temp*.65,f.verde,f.azul-f.temp*.65],clamp=x=>Math.max(0,Math.min(1,x));
 for(let j=0;j<256;j++){
 let t=clamp((j-f.negro)/(f.blanco-f.negro));
 t=clamp(t*2**f.ev)**(1/f.gamma);
 t=clamp(t+4*t*(1-t)*((1-t)*f.sombras+t*f.altas)/180);
 let valor=interpolar(f.curvas[0],f.min+(f.max-f.min)*t);
 for(let k=0;k<3;k++){
 let v=interpolar(f.curvas[k+1],clamp((valor+ajustes[k])/255)*255);
 lut[k*256+j]=f.poster===256?v:Math.round(v*(f.poster-1)/255)*255/(f.poster-1)
 }}
 lut.set(f.hs,768);
 if(a.mask)mem.set(pix(a.mask),n);
 R.revelar(a.a/100,!!a.mask,f.umbral||-1)
}
function histograma(c,d){
 let h=new Uint32Array(768);
 for(let j=0;j<d.length;j+=4)if(d[j+3]){h[d[j]]++;h[256+d[j+1]]++;h[512+d[j+2]]++}
 let g=c.getContext('2d'),alto=c.height,esc=(alto-3)/Math.log1p(Math.max(1,...h));
 g.clearRect(0,0,c.width,alto);g.save();g.globalCompositeOperation='screen';
 for(let j=0;j<3;j++){g.fillStyle=['#fa4555','#29d68c','#487cff'][j];for(let x=0;x<256;x++)g.fillRect(x,alto,1,-Math.log1p(h[j*256+x])*esc)}
 g.restore()
}
panelHist.ontoggle=()=>{if(panelHist.open)histograma(grafHist,ctx.getImageData(0,0,W,H).data)};
function avisoFoto(){estado.textContent='Selecciona una capa de píxeles o edita la máscara del ajuste.'}
document.body.insertAdjacentHTML('beforeend',`<dialog id="fotoDialog">
<div class="fotoHead"><h2>Ajuste fotográfico</h2><button class=push id=reiniciarFoto>Restablecer todo</button><button onclick="fotoDialog.close()">Cancelar</button><button class=on id=aceptarFoto>Aplicar</button></div>
<div class="fotoGrid"><div class="fotoIzq"><div class="fotoLienzo"><canvas id=fotoVista></canvas></div>
<div class="comparar"><span>Antes</span><input aria-label="Comparar antes y después" type=range id=division min=0 max=100 value=0><span>Después</span><button id=compararFoto>Dividir</button></div>
<small>Desliza para ver la imagen sin este ajuste a la izquierda. El histograma muestra el resultado.</small></div>
<div class=fotoDer><b>HISTOGRAMA RGB</b><canvas id=histFoto width=256 height=76></canvas>
<select id=seccionFoto><option value=luz>Luz y gamma</option><option value=niveles>Niveles</option><option value=curvas>Curvas RGB</option><option value=balance>Equilibrio y temperatura</option><option value=hs>Tono y saturación</option><option value=especial>Posterización y umbral</option></select>
<div id=controlesFoto></div><div id=zonaCurva><select id=canalFoto><option>RGB</option><option>Rojo</option><option>Verde</option><option>Azul</option></select>
<canvas id=curvaFoto width=256 height=180></canvas><small>Arrastra los puntos o pulsa para añadir. Clic derecho para eliminar un punto interior.</small><button id=resetCurva>Restablecer canal</button></div>
</div></div></dialog>`);
let borradorFoto,editandoFoto,antesFoto,despuesFoto,frameFoto=0,mascaraFoto,tonoIndice=0;
function capasFoto(f){
 let c=L.slice();
 if(editandoFoto)c[i]={...c[i],foto:f,v:true,oculta:false};
 else c.push({foto:f,v:true,a:100,mask:mascaraFoto});
 return c
}
function compararVista(){
 let g=fotoVista.getContext('2d'),w=fotoVista.width,h=fotoVista.height,x=Math.round(w*division.value/100);
 g.clearRect(0,0,w,h);g.drawImage(despuesFoto,0,0,w,h);
 if(x){g.save();g.beginPath();g.rect(0,0,x,h);g.clip();g.clearRect(0,0,w,h);g.drawImage(antesFoto,0,0,w,h);g.restore()}
 if(x&&x<w){g.fillStyle='white';g.fillRect(x,0,2,h)}
}
function refrescarFoto(){
 cancelAnimationFrame(frameFoto);frameFoto=requestAnimationFrame(()=>{
 if(!fotoDialog.open)return;
 render(capasFoto(borradorFoto),despuesFoto.getContext('2d'));histograma(histFoto,pix(despuesFoto));compararVista()
 })
}
division.oninput=compararVista;
compararFoto.onclick=()=>{division.value=+division.value===50?0:50;compararVista()};
function abrirFoto(editar){
 if(editar&&(!actual().foto||actual().lock||!actual().v||actual().oculta))return alert('Selecciona una capa de ajuste visible y desbloqueada.');
 if(!editar&&(L.length+1)*W*H>32000000)return alert('Límite de memoria. Reduce las dimensiones o combina capas.');
 editandoFoto=editar;borradorFoto=validarFoto(editar?actual().foto:{});mascaraFoto=editar?actual().mask:sel?.p;
 antesFoto=lienzo();despuesFoto=lienzo();render(editar?L.filter((_,j)=>j!==i):L,antesFoto.getContext('2d'));
 let escala=Math.min(1,1100/W,850/H);fotoVista.width=Math.max(1,Math.round(W*escala));fotoVista.height=Math.max(1,Math.round(H*escala));
 division.value=0;seccionFoto.value='luz';canalFoto.selectedIndex=tonoIndice=0;
 aceptarFoto.textContent=editar?'Guardar cambios':'Crear capa';fotoDialog.showModal();crearControles();refrescarFoto()
}
fotoDialog.onclose=()=>{cancelAnimationFrame(frameFoto);antesFoto=despuesFoto=mascaraFoto=null};
aceptarFoto.onclick=()=>{
 if(editandoFoto)cambiar({foto:borradorFoto},true,'Editar ajuste fotográfico');
 else{add({...plano('Ajuste fotográfico'),foto:borradorFoto,mask:mascaraFoto});marcar(null)}
 fotoDialog.close()
};
reiniciarFoto.onclick=()=>{borradorFoto=validarFoto();crearControles();refrescarFoto()};
function crearControles(){
 let tipo=seccionFoto.value;controlesFoto.replaceChildren();zonaCurva.hidden=tipo!=='curvas';
 if(tipo==='curvas'){dibujarCurva();return}
 let filas=escalas[tipo],datos=borradorFoto;
 if(tipo==='hs'){
 let s=document.createElement('select');for(let n of ['Todos','Rojos','Amarillos','Verdes','Cianes','Azules','Magentas'])s.add(new Option(n));s.selectedIndex=tonoIndice;s.onchange=()=>{tonoIndice=s.selectedIndex;crearControles()};controlesFoto.append(s);
 filas=[[2*tonoIndice,'Tono (°)',-180,180,0],[2*tonoIndice+1,'Saturación (%)',-100,100,0]];datos=borradorFoto.hs
 }
 for(let [k,n,min,max,d,step=1] of filas){
 let lab=document.createElement('label'),r=document.createElement('input'),o=document.createElement('output');
 Object.assign(r,{type:'range',min,max,step,value:datos[k]});r.dataset.campo=k;
 lab.append(n,o,r);controlesFoto.append(lab);
 function mostrar(){o.textContent=k==='poster'&&+r.value===256?'Desactivada':r.value}
 mostrar();r.oninput=()=>{
 if(k==='negro')r.value=Math.min(+r.value,datos.blanco-1);
 if(k==='blanco')r.value=Math.max(+r.value,datos.negro+1);
 datos[k]=+r.value;mostrar();refrescarFoto()
 };r.ondblclick=()=>{r.value=d;r.oninput()}
 }
}
seccionFoto.onchange=crearControles;
const puntosFoto=()=>borradorFoto.curvas[canalFoto.selectedIndex];
function dibujarCurva(){
 let g=curvaFoto.getContext('2d');g.clearRect(0,0,256,180);g.strokeStyle='#41454d';g.lineWidth=1;
 g.beginPath();for(let j=1;j<4;j++){g.moveTo(j*64,0);g.lineTo(j*64,180);g.moveTo(0,j*45);g.lineTo(256,j*45)}
 g.moveTo(0,179);g.lineTo(255,0);g.stroke();
 g.strokeStyle=['#a5e5cd','#ff6671','#5ce18b','#5797ff'][canalFoto.selectedIndex];g.lineWidth=2;g.beginPath();
 for(let [x,y] of puntosFoto())g.lineTo(x,179-y*179/255);g.stroke();
 for(let [x,y] of puntosFoto()){g.beginPath();g.arc(x,179-y*179/255,4,0,2*Math.PI);g.fillStyle='white';g.fill()}
}
canalFoto.onchange=dibujarCurva;
resetCurva.onclick=()=>{borradorFoto.curvas[canalFoto.selectedIndex]=[[0,0],[255,255]];dibujarCurva();refrescarFoto()};
function coordenadasFoto(e){
 let r=curvaFoto.getBoundingClientRect(),lim=x=>Math.max(0,Math.min(255,Math.round(x)));
 return [lim(255*(e.clientX-r.left)/r.width),lim(255*(r.bottom-e.clientY)/r.height)]
}
curvaFoto.oncontextmenu=e=>e.preventDefault();
curvaFoto.onpointerdown=e=>{
 let c=puntosFoto(),[x,y]=coordenadasFoto(e),j=c.findIndex(p=>Math.abs(p[0]-x)<6);
 if(e.button===2){if(j>0&&j<c.length-1)c.splice(j,1);dibujarCurva();refrescarFoto();return}
 if(j<0){j=c.findIndex(p=>p[0]>x);c.splice(j,0,[x,y])}
 curvaFoto.setPointerCapture(e.pointerId);
 curvaFoto.onpointermove=t=>{
 if(!curvaFoto.hasPointerCapture(e.pointerId))return;
 let [u,v]=coordenadasFoto(t);c[j]=[j===0||j===c.length-1?c[j][0]:Math.max(c[j-1][0]+1,Math.min(c[j+1][0]-1,u)),v];dibujarCurva();refrescarFoto()
 };curvaFoto.onpointermove(e)
}
