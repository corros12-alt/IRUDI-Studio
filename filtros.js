const familias=['Desenfoque','Enfoque','Ruido','Distorsión','Pixelización','Estilización','Artísticos','Fotográficos'];
const catalogo=[
 [0,'Gaussiano',['Radio',1,40,6]],
 [0,'Movimiento',['Distancia',2,100,26],['Ángulo',-180,180,25]],
 [0,'Radial',['Zoom',3,90,30]],
 [0,'De caja',['Radio',1,40,7]],
 [1,'Enfocar',['Cantidad',1,400,130]],
 [1,'Máscara de enfoque',['Radio',1,30,4],['Cantidad',1,400,120]],
 [2,'Añadir ruido',['Amplitud',1,120,38]],
 [2,'Reducir ruido',['Tolerancia',1,255,42]],
 [2,'Mediana',['Radio',1,3,2]],
 [3,'Ondas',['Amplitud',1,90,15],['Longitud de onda',5,400,90]],
 [3,'Remolino',['Giro',-720,720,180]],
 [3,'Esferizar',['Curvatura',-100,100,80]],
 [4,'Mosaico',['Tamaño',2,100,14]],
 [4,'Cristalización',['Tamaño',2,100,18]],
 [5,'Relieve',['Profundidad',1,400,150]],
 [5,'Detectar bordes',['Ganancia',1,500,200]],
 [5,'Solarización',['Umbral',1,254,128]],
 [6,'Boceto',['Radio',1,30,5]],
 [6,'Pintura',['Radio',1,3,2],['Niveles',2,32,7]],
 [6,'Semitono',['Trama',2,50,8]],
 [7,'Viñeteado',['Oscurecimiento',1,200,90],['Centro protegido',0,95,34]],
 [7,'Grano cinematográfico',['Tamaño',1,8,2],['Amplitud',1,100,32]],
 [7,'Aberración cromática',['Desplazamiento',1,50,5]]
];
document.body.insertAdjacentHTML('beforeend',`<dialog id="galFiltros">
<div class="fotoHead"><h2>Galería de filtros</h2><span class=push id=infoFiltro></span><button onclick="galFiltros.close()">Cancelar</button><button class=on id=aplicarFiltro>Aplicar</button></div>
<div class="fLayout"><div class="fCol"><select aria-label="Categoría de filtros" id=grupoFiltro></select><div id=miniFiltros></div></div>
<div class="fCentro"><div class="fImagen"><canvas id=vistaFiltro></canvas></div>
<div class=comparar>Antes<input type=range aria-label="Comparar filtro" min=0 max=100 value=0 id=divisionFiltro>Después<button id=partirFiltro>Dividir</button></div>
<small id=capaFiltro></small></div>
<div class="fDerecha"><b id=familiaFiltro></b><h2 id=tituloFiltro></h2><div id=ajustesFiltro></div><button id=resetFiltro>Restablecer</button>
<p>Se modifican los píxeles de la capa activa. La vista previa muestra esa capa sin máscaras, estilos ni ajustes.</p>
<label><input type=checkbox id=copiaFiltro> Trabajar en una copia</label><small>La copia se coloca encima de la original, que queda oculta.</small></div></div></dialog>`);
grupoFiltro.add(new Option('Todos · 23 filtros',-1));
familias.forEach((f,j)=>grupoFiltro.add(new Option(f,j)));
let ocupadoFiltro=false,pendienteFiltro=null;
function enviarFiltro(datos){if(ocupadoFiltro){pendienteFiltro=datos;return}ocupadoFiltro=true;procesoFiltro.postMessage(datos)}
let efectoActivo=0,procesoFiltro,imagenFiltro,procesada,solicitud=0,temporizador,mascaraLocal,miniBase;
function trabajoFiltro(){
 let motor,base,mask,w,h;
 self.onmessage=({data:d})=>{
 try{
 if(d.mod){motor=new WebAssembly.Instance(d.mod).exports;base=d.base;mask=d.mask;w=d.w;h=d.h;return}
 const {id,p,q,mezcla,seq}=d,n=base.length;
 const ptr=motor.reservar(n);
 new Uint8Array(motor.memory.buffer,ptr,n).set(base);
 motor.filtrar(w,h,id,p,q);
 const dest=new Uint8ClampedArray(motor.memory.buffer,ptr+n,n).slice();
 for(let i=0;i<n;i+=4){
 let k=mezcla*(mask?mask[i/4]/255:1);
 if(k===1)continue;
 let a=base[i+3]*(1-k),b=dest[i+3]*k;
 if(a+b>0)for(let j=0;j<3;j++)dest[i+j]=(a*base[i+j]+b*dest[i+j])/(a+b);
 dest[i+3]=a+b
 }
 self.postMessage({seq,dest},[dest.buffer])
 }catch(e){self.postMessage({error:String(e)})}
 }
}
function galeria(id){if(actual().obj)return avisoObjeto();
 if(actual().foto)return alert('Selecciona una capa de imagen para aplicar un filtro.');
 if(actual().lock||!actual().v||actual().oculta)return alert('Elige una capa visible y desbloqueada.');
 let base=pix(actual().p);
 if(!base.some((v,i)=>i%4===3&&v))return alert('La capa está vacía. Selecciona la capa que contiene la imagen.');
 imagenFiltro=actual().p;procesada=null;mascaraLocal=null;
 if(sel){let d=pix(sel.p);mascaraLocal=new Uint8Array(W*H);for(let i=0;i<W*H;i++)mascaraLocal[i]=d[4*i+3]}
 let url=URL.createObjectURL(new Blob(['('+trabajoFiltro.toString()+')()'],{type:'text/javascript'}));
 procesoFiltro=new Worker(url);URL.revokeObjectURL(url);
 procesoFiltro.onerror=()=>{infoFiltro.textContent='Error de cálculo. Cierra y vuelve a abrir la galería.'};
 procesoFiltro.onmessage=({data:d})=>{
 ocupadoFiltro=false;if(pendienteFiltro){let d2=pendienteFiltro;pendienteFiltro=null;enviarFiltro(d2)}
 if(d.error){infoFiltro.textContent='No se pudo procesar la imagen';return}
 if(d.seq!==solicitud||!galFiltros.open)return;
 procesada=lienzo();procesada.getContext('2d').putImageData(new ImageData(d.dest,W,H),0,0);
 infoFiltro.textContent='Vista previa lista';aplicarFiltro.disabled=false;verResultado()
 };
 procesoFiltro.postMessage({mod:moduloIrudi,base,mask:mascaraLocal,w:W,h:H},[base.buffer]);
 copiaFiltro.checked=false;copiaFiltro.disabled=(L.length+1)*W*H>32000000;
 divisionFiltro.value=0;capaFiltro.textContent=actual().n+' · '+W+' × '+H+' px'+(sel?' · Solo la selección':' · Capa completa');
 let s=Math.min(1,1400/W,1000/H);vistaFiltro.width=Math.max(1,Math.round(W*s));vistaFiltro.height=Math.max(1,Math.round(H*s));
 let mini=lienzo(108,72),g=mini.getContext('2d'),f=Math.max(108/W,72/H);
 g.drawImage(imagenFiltro,(108-W*f)/2,(72-H*f)/2,W*f,H*f);miniBase=g.getImageData(0,0,108,72);
 grupoFiltro.value=id===0?-1:catalogo[id][0];galFiltros.showModal();crearMiniaturas();elegirFiltro(id);verResultado()
}
function crearMiniaturas(){
 miniFiltros.replaceChildren();
 let n=miniBase.data.length,ptr=R.reservar(n);
 catalogo.forEach(([grupo,nombre,p,q],id)=>{
 if(+grupoFiltro.value!==-1&&+grupoFiltro.value!==grupo)return;
 let b=btn('',()=>elegirFiltro(id),nombre);b.dataset.filtro=id;
 let c=lienzo(108,72);new Uint8Array(R.memory.buffer,ptr,n).set(miniBase.data);
 R.filtrar(108,72,id,p[3],q?.[3]||0);
 c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(R.memory.buffer,ptr+n,n).slice(),108,72),0,0);
 b.append(c,nombre);miniFiltros.append(b)
 })
}
grupoFiltro.onchange=()=>{crearMiniaturas();elegirFiltro(+miniFiltros.firstChild.dataset.filtro)};
function elegirFiltro(id){
 efectoActivo=id;let [grupo,nombre,...params]=catalogo[id];
 familiaFiltro.textContent=familias[grupo].toUpperCase();tituloFiltro.textContent=nombre;
 for(let b of miniFiltros.children)b.classList.toggle('on',+b.dataset.filtro===id);
 miniFiltros.querySelector('.on')?.scrollIntoView({block:'nearest'});
 ajustesFiltro.replaceChildren();
 for(let [n,min,max,value] of [...params,['Intensidad (%)',0,100,100]]){
 let label=document.createElement('label'),r=document.createElement('input'),o=document.createElement('output');
 Object.assign(r,{type:'range',min,max,value});o.textContent=value;
 r.oninput=()=>{o.textContent=r.value;pedirFiltro()};label.append(n,o,r);ajustesFiltro.append(label)
 }
 pedirFiltro()
}
function pedirFiltro(){
 let seq=++solicitud;aplicarFiltro.disabled=true;infoFiltro.textContent='Calculando…';
 clearTimeout(temporizador);
 temporizador=setTimeout(()=>{
 let params=[...ajustesFiltro.querySelectorAll('input')].map(e=>+e.value),mezcla=params.pop()/100;
 enviarFiltro({id:efectoActivo,p:params[0],q:params[1]||0,mezcla,seq})
 },75)
}
function verResultado(){
 let g=vistaFiltro.getContext('2d'),w=vistaFiltro.width,h=vistaFiltro.height,x=Math.round(w*divisionFiltro.value/100);
 g.clearRect(0,0,w,h);g.drawImage(procesada||imagenFiltro,0,0,w,h);
 if(x){g.save();g.beginPath();g.rect(0,0,x,h);g.clip();g.clearRect(0,0,w,h);g.drawImage(imagenFiltro,0,0,w,h);g.restore()}
 if(x>0&&x<w){g.fillStyle='white';g.fillRect(x,0,2,h)}
}
divisionFiltro.oninput=verResultado;partirFiltro.onclick=()=>{divisionFiltro.value=+divisionFiltro.value===50?0:50;verResultado()};
resetFiltro.onclick=()=>elegirFiltro(efectoActivo);
aplicarFiltro.onclick=()=>{
 if(!procesada||aplicarFiltro.disabled)return;
 let n=catalogo[efectoActivo][1];editMask=false;
 if(copiaFiltro.checked){
 recordar('Copia · '+n);let a=actual();L[i]={...a,v:false};L.splice(++i,0,{...a,p:procesada,n:a.n+' · '+n});ui()
 }else cambiar({p:procesada},true,'Filtro · '+n);
 galFiltros.close()
};
galFiltros.onclose=()=>{clearTimeout(temporizador);procesoFiltro?.terminate();ocupadoFiltro=false;pendienteFiltro=null;imagenFiltro=procesada=miniBase=mascaraLocal=null;miniFiltros.replaceChildren()};
