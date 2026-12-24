const fichas=[],basePref={reglas:true,cuadricula:false,iman:true,paso:50,color:'#59decb',ancho:300,auto:true,inicio:true,orden:[]};
let pref={...basePref},activa,revision=0,baseLocal,contadorDoc=0;
try{Object.assign(pref,JSON.parse(localStorage.getItem('irudi09'))||{})}catch{}
function preferenciasGuardar(){try{localStorage.setItem('irudi09',JSON.stringify(pref))}catch{}}
document.body.insertAdjacentHTML('beforeend',`<dialog id=inicio09><div class=marca09>IRUDI <span>STUDIO　/　1.0</span></div>
<h2>¿Qué quieres crear?</h2><div class="row"><button class=on onclick="inicio09.close();crear.showModal()">＋ Nuevo documento</button><button onclick="inicio09.close();abrir.click()">Abrir imagen o proyecto</button><button class=push onclick="inicio09.close()">Ir al editor</button></div>
<h3>Proyectos recientes y recuperación</h3><div id=recientes09></div>
<p>Las copias de recuperación se guardan en este navegador. Usa Guardar para descargar tu archivo .irudi.</p>
<label><input type=checkbox id=verInicio> Mostrar al iniciar</label></dialog>
<dialog id=ajustes09><h2>Preferencias</h2><div id=opciones09></div>
<label>Cuadrícula en píxeles <input id=paso09 type=number min=2 max=5000></label>
<label>Color de las guías <input id=color09 type=color></label>
<label>Panel derecho (px) <input id=ancho09 type=number min=240 max=480></label>
<p>Arrastra los títulos de los paneles para cambiar su orden.</p>
<div class=row><button onclick="restablecer09()">Restablecer</button><button class="on push" onclick="ajustes09.close()">Aceptar</button></div></dialog>
<dialog id=guias09><h2>Guías del documento</h2><form id=nuevaGuia09><div class=row><select id=eje09><option value=x>Vertical</option><option value=y>Horizontal</option></select><input id=coord09 type=number required min=0 value=100><button class=on>Añadir</button></div></form><div id=listaGuias></div><div class=row><button onclick="cambiarGuias([])">Quitar todas</button><button class=push onclick="guias09.close()">Cerrar</button></div></dialog>
<dialog id=salida><form id=formSalida><h2>Exportar imagen</h2><label>Nombre <input required id=salidaNombre></label>
<label>Formato <select id=formato09><option value=png>PNG</option><option value=jpeg>JPG</option><option value=webp>WebP</option></select></label>
<label id=controlCalidad hidden>Calidad <output id=valor09>92 %</output><input type=range id=calidad09 min=1 value=92 max=100></label>
<p id=notaSalida>PNG conserva la transparencia sin pérdida.</p>
<div class=row><button type=button onclick="salida.close()">Cancelar</button><button class="on push">Exportar</button></div></form></dialog>`);
function proyectoBlob(){
 let partes=[JSON.stringify({W:out.width,H:out.height,guias:activa.guias}).slice(0,-1)+',"L":['];
 for(let j=0;j<L.length;j++){
 let a=L[j];if(j)partes.push(',');
 partes.push(new Blob([JSON.stringify({...a,p:a.p.toDataURL(),mask:a.mask?.toDataURL()})]))
 }
 partes.push(']}');return new Blob(partes,{type:'application/json'})
}
function capturarFicha(){
 if(!activa)return;
 Object.assign(activa,{W:out.width,H:out.height,L,i,z,X,Y,titulo,dirty,atras,adelante,sel,ultimo,revision,plegados:new Set(plegados)});
 if(pref.auto&&activa.guardada!==revision)registrar(false)
}
function crearFicha(n,guias,id){
 capturarFicha();
 let nuevas=Array.isArray(guias)?guias.filter(g=>g&&['x','y'].includes(g.e)&&Number.isFinite(g.v)):[];
 activa={id:id||crypto.randomUUID(),guias:nuevas,guardada:id?0:-1,inicial:!fichas.length&&n==='Sin título',mensaje:id?'Copia recuperada':''};
 fichas.push(activa);revision=0;
 if(n==='Sin título')contadorDoc++;
}
function mostrarFicha(f){
 activa=f;({W,H,L,i,z,X,Y,titulo,dirty,atras,adelante,sel,ultimo,revision,plegados}=f);
 out.width=W;out.height=H;nodos=[];origen=null;editMask=false;listar();marcar(sel);vista();ui()
}
function cambiarFicha(f){
 if(accion||activa===f)return;
 capturarFicha();mostrarFicha(f)
}
function cerrarFicha(f){
 if(accion)return;
 if((activa===f?dirty:f.dirty)&&!confirm('¿Cerrar esta pestaña? Comprueba que has descargado tus cambios.'))return;
 if(f===activa&&pref.auto&&revision!==f.guardada)registrar(false);
 let j=fichas.indexOf(f);fichas.splice(j,1);
 if(f===activa){activa=null;if(fichas.length)mostrarFicha(fichas[Math.max(j-1,0)]);else nuevo(1600,1000)}
 else listaFichas()
}
function listaFichas(){
 let pos=pestanas.scrollLeft;pestanas.replaceChildren();
 for(let f of fichas){
 let t=document.createElement('div');t.className='ficha'+(f===activa?' elegida':'');
 let n=f===activa?titulo:f.titulo;
 t.append(btn(((f===activa?dirty:f.dirty)?'● ':'')+n,()=>cambiarFicha(f),n),btn('×',()=>cerrarFicha(f),'Cerrar pestaña'));pestanas.append(t)
 }
 pestanas.scrollLeft=pos;
 let a=pestanas.querySelector('.elegida');if(a&&a.offsetLeft+a.offsetWidth>pos+pestanas.clientWidth)pestanas.scrollLeft=a.offsetLeft+a.offsetWidth-pestanas.clientWidth;
 else if(a&&a.offsetLeft<pos)pestanas.scrollLeft=a.offsetLeft
}
function refrescarEspacio(){
 if(!activa)return;
 if(!accion){listaFichas();estadoLocal.textContent=activa.mensaje||''}
 miniVista()
}
function conectar09(){
 return new Promise((ok,fallo)=>{
 let r=indexedDB.open('IRUDI_09',1);
 r.onupgradeneeded=()=>r.result.createObjectStore('proyectos',{keyPath:'id'});
 r.onsuccess=()=>ok(r.result);r.onerror=()=>fallo(r.error)
 })
}
function db09(accionDB){
 return new Promise((ok,fail)=>{
 let tx=baseLocal.transaction('proyectos','readwrite'),r=accionDB(tx.objectStore('proyectos'));
 tx.oncomplete=()=>ok(r.result);tx.onabort=()=>fail(tx.error)
 })
}
async function registrar(forzar=false,blob){
 const f=activa,rev=revision;
 if(!baseLocal||!f||accion||(!forzar&&(!pref.auto||f.guardada===rev||f.pendiente===rev||f.inicial&&!dirty)))return;
 f.pendiente=rev;
 try{
 let b=blob||proyectoBlob();let nombre=titulo;
 await almacenar10({id:f.id,nombre,fecha:Date.now(),b,w:out.width,h:out.height});
 f.guardada=rev;f.mensaje='Copia local · '+new Date().toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})
 }catch{f.mensaje='Sin copia local · descarga el proyecto'}
 finally{f.pendiente=null;if(f===activa)estadoLocal.textContent=f.mensaje}
}
async function inicioEstudio(){
 if(!inicio09.open)inicio09.showModal();if(activa&&pref.auto)await registrar();verInicio.checked=pref.inicio;
 recientes09.textContent='Cargando…';
 try{
 await disponible09;
 if(!baseLocal)throw Error();
 let datos=(escritorio?await invocar('recientes'):await db09(s=>s.getAll())).sort((a,b)=>b.fecha-a.fecha);
 recientes09.replaceChildren();if(!datos.length)recientes09.textContent='Aquí aparecerán tus proyectos cuando empieces a editar.';
 for(let d of datos){
 let fila=document.createElement('div');fila.className='row';
 let b=btn(d.nombre+'  ·  '+d.w+' × '+d.h,async()=>{
 inicio09.close();let f=fichas.find(o=>o.id===d.id);
 if(f)cambiarFicha(f);else try{let raw=escritorio?await invocar('recuperar',{id:d.id}):d.b;await leerLocal(new File([raw],d.nombre+'.irudi'),abrir,d.id)}catch(e){alert('No se pudo recuperar el archivo. '+e)}
 });
 let fecha=document.createElement('small');fecha.textContent=new Date(d.fecha).toLocaleString('es-ES');
 fila.append(b,fecha,btn('×',async()=>{if(confirm('¿Eliminar esta copia de recuperación?')){if(escritorio)await invocar('olvidar',{id:d.id});else await db09(s=>s.delete(d.id));fila.remove()}},'Eliminar copia local'));recientes09.append(fila)
 }
 }catch{recientes09.textContent='Almacenamiento local no disponible. Usa Guardar para descargar tus proyectos.'}
}
verInicio.onchange=()=>{pref.inicio=verInicio.checked;preferenciasGuardar()};
const disponible09=escritorio?Promise.resolve(baseLocal=true):conectar09().then(db=>baseLocal=db).catch(()=>{baseLocal=null});
setInterval(()=>registrar(),15000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)registrar()});
calidad09.oninput=()=>valor09.textContent=calidad09.value+' %';
formato09.onchange=()=>{
 controlCalidad.hidden=formato09.value==='png';notaSalida.textContent={png:'PNG conserva la transparencia sin pérdida.',jpeg:'JPG sustituye la transparencia por blanco.',webp:'WebP admite transparencia y calidad regulable.'}[formato09.value]
};
formSalida.onsubmit=e=>{
 e.preventDefault();let p=out,fmt=formato09.value,n=salidaNombre.value.trim()||titulo;
 if(fmt==='jpeg'){p=lienzo();let g=p.getContext('2d');g.fillStyle='white';g.fillRect(0,0,W,H);g.drawImage(out,0,0)}
 let tipo='image/'+fmt;
 p.toBlob(b=>{if(!b||b.type!==tipo)return alert('El navegador no admite este formato.');descarga(b,fmt==='jpeg'?'.jpg':'.'+fmt,n);salida.close()},tipo,+calidad09.value/100)
};
function dibujarGuias(){
 if(!activa)return;
 let w=reglasVista.width=zona.clientWidth,h=reglasVista.height=zona.clientHeight,g=reglasVista.getContext('2d');
 function linea(x,y,u,v){g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
 g.save();g.beginPath();g.rect(X,Y,W*z,H*z);g.clip();
 if(pref.cuadricula&&pref.paso*z>=4){
 g.strokeStyle=pref.color;g.globalAlpha=.35;
 let d=pref.paso*z;
 for(let x=X%d;x<w;x+=d)linea(x,0,x,h);
 for(let y=Y%d;y<h;y+=d)linea(0,y,w,y)
 }
 g.restore();g.strokeStyle=pref.color;
 for(let {e,v} of activa.guias)e==='x'?linea(X+v*z,0,X+v*z,h):linea(0,Y+v*z,w,Y+v*z);
 if(!pref.reglas)return;
 g.fillStyle='#24282e';g.fillRect(0,0,w,20);g.fillRect(0,0,20,h);
 g.strokeStyle='#7d8791';g.font='10px system-ui';g.fillStyle='#c2cbd5';
 let unidad=[1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,50000].find(n=>n*z>=56)||100000;
 for(let eje of ['x','y']){
 let o=eje==='x'?X:Y,max=eje==='x'?w:h,d=unidad/5;
 for(let j=Math.ceil((20-o)/(d*z));o+j*d*z<max;j++){
 let a=Math.round(o+j*d*z)+.5,b=j%5?16:12;
 if(eje==='x'){linea(a,b,a,20);if(!(j%5))g.fillText(Math.round(j*d),a+2,10)}
 else{linea(b,a,20,a);if(!(j%5)){g.save();g.translate(11,a-2);g.rotate(-Math.PI/2);g.fillText(Math.round(j*d),0,0);g.restore()}}
 }
 }
}
function atraer(v,e){
 let d=7/z,r=v;
 for(let g of activa.guias)if(g.e===e&&Math.abs(g.v-v)<d){r=g.v;d=Math.abs(g.v-v)}
 if(pref.cuadricula&&pref.paso*z>=4){let p=Math.round(v/pref.paso)*pref.paso;if(Math.abs(p-v)<d)r=p}
 return r
}
function cambiarGuias(gs){activa.guias=gs;revision++;dirty=true;dibujarGuias();pintar();if(guias09.open)lista09()}
function lista09(){
 listaGuias.replaceChildren();activa.guias.forEach(({e,v},j)=>{
 listaGuias.append(btn((e==='x'?'Vertical':'Horizontal')+' · '+v+' px　×',()=>cambiarGuias(activa.guias.filter((_,k)=>k!==j)),'Eliminar guía'))
 })
}
function gestionarGuias(){lista09();guias09.showModal()}
nuevaGuia09.onsubmit=e=>{e.preventDefault();let v=+coord09.value,axis=eje09.value;if(v>(axis==='x'?W:H))return alert('La posición debe estar dentro de la imagen.');cambiarGuias([...activa.guias,{e:axis,v}])};
zona.addEventListener('pointerdown',e=>{
 if(!pref.reglas||e.button!==0||accion||e.target===arrastrePanel)return;
 let r=zona.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 if(x>=20&&y>=20)return;
 e.preventDefault();e.stopPropagation();zona.setPointerCapture(e.pointerId);
 let axis=x<20?'x':'y',gs=activa.guias,v=-1;
 zona.onpointermove=t=>{
 v=Math.round(axis==='x'?(t.clientX-r.left-X)/z:(t.clientY-r.top-Y)/z);
 activa.guias=[...gs,{e:axis,v}];dibujarGuias()
 };
 zona.onpointerup=zona.onpointercancel=t=>{
 zona.onpointermove=zona.onpointerup=zona.onpointercancel=null;
 if(t.type==='pointerup'&&v>=0&&v<=(axis==='x'?W:H))cambiarGuias([...gs,{e:axis,v}]);
 else{activa.guias=gs;dibujarGuias()}
 }
},true);
function miniVista(){
 if(!navegador.open||!W)return;
 let g=mapaVista.getContext('2d'),s=Math.min(240/W,98/H),x=(240-W*s)/2,y=(98-H*s)/2;
 g.clearRect(0,0,240,98);g.drawImage(out,x,y,W*s,H*s);
 g.save();g.beginPath();g.rect(x,y,W*s,H*s);g.clip();g.strokeStyle='#ff8759';g.lineWidth=2;g.strokeRect(x-X*s/z,y-Y*s/z,zona.clientWidth*s/z,zona.clientHeight*s/z);g.restore();
 zoomVista.value=Math.log2(z)
}
navegador.ontoggle=miniVista;
mapaVista.onpointerdown=e=>{
 mapaVista.setPointerCapture(e.pointerId);
 function mover(t){
 if(!mapaVista.hasPointerCapture(e.pointerId))return;
 let r=mapaVista.getBoundingClientRect(),s=Math.min(240/W,98/H);
 X=zona.clientWidth/2-z*(W/2+((t.clientX-r.left)*240/r.width-120)/s);
 Y=zona.clientHeight/2-z*(H/2+((t.clientY-r.top)*98/r.height-49)/s);vista()
 }
 mapaVista.onpointermove=mover;mover(e)
};
zoomVista.oninput=()=>zoom(2**(+zoomVista.value)/z);
function anchoPanel(n){
 let anterior=zona.clientWidth;
 pref.ancho=Math.max(240,Math.min(480,n));document.body.style.setProperty('--panel',pref.ancho+'px');
 X+=(zona.clientWidth-anterior)/2;vista()
}
arrastrePanel.onpointerdown=e=>{
 arrastrePanel.setPointerCapture(e.pointerId);arrastrePanel.onpointermove=t=>{if(arrastrePanel.hasPointerCapture(e.pointerId))anchoPanel(document.documentElement.clientWidth-t.clientX)};
 arrastrePanel.onpointerup=preferenciasGuardar
};
const paneles09=[...lateral.querySelectorAll(':scope > details')];
function ordenarPaneles(){
 for(let n of [...new Set([...pref.orden,...paneles09.keys()])])if(paneles09[n])lateral.append(paneles09[n])
}
function arranque(){
 anchoPanel(pref.ancho);ordenarPaneles();fit();
 for(let [j,d] of paneles09.entries()){
 let s=d.querySelector('summary');s.draggable=true;s.title='Arrastra para reordenar';
 s.ondragstart=e=>e.dataTransfer.setData('application/x-panel',String(j));
 s.ondragover=e=>e.preventDefault();
 s.ondrop=e=>{
 e.preventDefault();let dato=e.dataTransfer.getData('application/x-panel');if(!dato)return;
 let origen=paneles09[+dato];if(!origen||d===origen)return;
 if(origen.compareDocumentPosition(d)&Node.DOCUMENT_POSITION_FOLLOWING)d.after(origen);else d.before(origen);
 pref.orden=[...lateral.querySelectorAll(':scope > details')].map(el=>paneles09.indexOf(el));preferenciasGuardar()
 }
 }
 iniciar10()
}
function alternarVista(k){pref[k]=!pref[k];preferenciasGuardar();dibujarGuias()}
function preferencias(){
 opciones09.replaceChildren();
 for(let [k,n] of Object.entries({reglas:'Mostrar reglas en píxeles',cuadricula:'Mostrar cuadrícula',iman:'Ajustar a guías y cuadrícula',auto:'Guardar copias locales cada 15 segundos',inicio:'Mostrar bienvenida al iniciar'})){
 let l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=pref[k];c.onchange=()=>alternarVista(k);l.append(c,' '+n);opciones09.append(l)
 }
 paso09.value=pref.paso;color09.value=pref.color;ancho09.value=pref.ancho;
 if(!ajustes09.open)ajustes09.showModal()
}
color09.oninput=()=>{pref.color=color09.value;dibujarGuias();preferenciasGuardar()};
paso09.onchange=()=>{paso09.value=pref.paso=Math.max(2,Math.min(5000,Math.round(+paso09.value)));dibujarGuias();preferenciasGuardar()};
ancho09.onchange=()=>{anchoPanel(+ancho09.value);ancho09.value=pref.ancho;preferenciasGuardar()};
function restablecer09(){pref={...basePref};anchoPanel(pref.ancho);ordenarPaneles();preferenciasGuardar();preferencias()}
function anclas09(p){
 if(!pref.iman||(!activa.guias.length&&!pref.cuadricula))return null;
 let d=p.getContext('2d').getImageData(0,0,W,H).data,x=W,y=H,r=-1,b=-1;
 for(let j=0;j<W*H;j++)if(d[4*j+3]){
 let u=j%W,v=Math.floor(j/W);x=Math.min(x,u);y=Math.min(y,v);r=Math.max(r,u);b=v
 }
 return r<0?null:{x:[x,(x+r+1)/2,r+1],y:[y,(y+b+1)/2,b+1]}
}
function desplazar09(anclas,e,delta){
 let distancia=7/z,mover=delta;
 for(let a of anclas[e]){
 let pos=a+delta,guia=atraer(pos,e);
 if(guia===pos){if(activa.guias.some(g=>g.e===e&&g.v===pos)||(pref.cuadricula&&pos%pref.paso===0))return delta;continue;}
 if(Math.abs(guia-pos)<distancia){distancia=Math.abs(guia-pos);mover=guia-a}
 }
 return mover
}
