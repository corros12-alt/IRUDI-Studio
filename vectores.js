const formas=['Rectángulo','Cuadrado','Elipse','Círculo','Polígono','Estrella','Línea','Flecha'];
for(let n of formas)formaTipo.add(new Option(n,n));
let nodos=[],vectorActual,modificando=false,frameObj=0;
const svgCache=new Map();
function nuevoObjeto(tipo,x,y){
 return {tipo,x,y,w:160,h:100,angulo:0,mat:[1,0,0,1,0,0],relleno:color.value,borde:'#16171a',grosor:0,pintar:true,lados:5,radio:45,texto:'Texto',fuente:'Arial',tam:+tam.value,negrita:false,cursiva:false,alinear:'center',interlinea:120,espacio:0,cerrado:false}
}
function validarObjeto(o){
 if(![...formas,'Texto','Pluma','SVG'].includes(o.tipo)||!Array.isArray(o.mat)||o.mat.length!==6||!o.mat.every(Number.isFinite))throw Error();
 for(let k of ['x','y','w','h','angulo','tam','grosor','espacio','interlinea','lados','radio'])if(!Number.isFinite(o[k])||Math.abs(o[k])>1e7)throw Error();
 if(o.w<=0||o.h<=0||o.tam<=0||o.lados<3||o.lados>64||!Number.isInteger(o.lados)||typeof o.texto!=='string'||typeof o.fuente!=='string')throw Error();
 if(o.tipo==='SVG'&&!(Number.isFinite(o.proporcion)&&o.proporcion>0))throw Error();
 if(o.tipo==='Pluma'&&(!(o.inicialW>0&&o.inicialH>0)||!Array.isArray(o.nodos)||o.nodos.length<2||!o.nodos.every(n=>Array.isArray(n)&&n.length===4&&n.every(Number.isFinite))))throw Error()
}
function objTransformado(o,m){
 let pos=m.transformPoint(new DOMPoint(o.x,o.y)),t=m.multiply(new DOMMatrix(o.mat));
 return {...o,x:pos.x,y:pos.y,mat:[t.a,t.b,t.c,t.d,0,0]}
}
function trazoPluma(ns,cerrar){
 let p=new Path2D();if(!ns.length)return p;
 p.moveTo(ns[0][0],ns[0][1]);
 for(let j=1;j<ns.length+(cerrar?1:0);j++){
 let [x,y,a,b]=ns[j-1],[u,v,c,d]=ns[j%ns.length];
 p.bezierCurveTo(x+a,y+b,u-c,v-d,u,v)
 }
 if(cerrar)p.closePath();return p
}
function dibujarObjeto(o,w=W,h=H){
 let p=lienzo(w,h),g=p.getContext('2d'),t=o.tipo,x=o.w/2,y=o.h/2;
 g.translate(o.x,o.y);g.transform(...o.mat);g.rotate(o.angulo*Math.PI/180);
 g.fillStyle=o.relleno;g.strokeStyle=o.borde;g.lineWidth=o.grosor||1;g.lineJoin=g.lineCap='round';
 if(t==='SVG'){g.drawImage(svgCache.get(o.svg),-x,-y,o.w,o.h);return p}
 if(t==='Texto'){
 g.font=(o.cursiva?'italic ':'')+(o.negrita?'bold ':'')+o.tam+'px "'+o.fuente.replace(/["\\]/g,'')+'", sans-serif';
 g.textAlign=o.alinear;g.textBaseline='middle';g.letterSpacing=o.espacio+'px';
 let ls=o.texto.split('\n');ls.forEach((s,j)=>{let dy=(j-(ls.length-1)/2)*o.tam*o.interlinea/100;
 if(o.grosor)g.strokeText(s,0,dy);if(o.pintar)g.fillText(s,0,dy)});return p
 }
 let path=new Path2D();
 if(t==='Pluma'){g.scale(o.w/o.inicialW,o.h/o.inicialH);path=trazoPluma(o.nodos,o.cerrado)}
 else if(t==='Rectángulo'||t==='Cuadrado')path.rect(-x,-y,2*x,2*y);
 else if(t==='Elipse'||t==='Círculo')path.ellipse(0,0,x,y,0,0,2*Math.PI);
 else if(t==='Línea'){path.moveTo(-x,0);path.lineTo(x,0)}
 else if(t==='Flecha'){
 let punta=Math.max(-x*.3,x-Math.min(2*y,x));
 path.moveTo(-x,-y*.32);for(let [u,v] of [[punta,-y*.32],[punta,-y],[x,0],[punta,y],[punta,y*.32],[-x,y*.32]])path.lineTo(u,v);path.closePath()
 }else{
 let star=t==='Estrella',ptr=R.vertices(o.lados,star?o.radio/100:0),vs=new Float32Array(R.memory.buffer,ptr,o.lados*(star?4:2));
 for(let j=0;j<vs.length;j+=2)path.lineTo(vs[j]*x,vs[j+1]*y);path.closePath()
 }
 if(o.pintar&&t!=='Línea')g.fill(path);if(o.grosor)g.stroke(path);return p
}
function avisoObjeto(){alert('Esta capa es editable. Para pintar o aplicar filtros, duplica la capa y usa Objeto → Rasterizar objeto.')}
function rasterizarObjeto(){if(actual().obj)cambiar({obj:null},true,'Rasterizar objeto')}
function editarObjeto(){
 if(!actual().obj)return alert('Selecciona una capa de texto, forma, pluma o SVG.');
 if(actual().lock)return aviso();
 editorObjeto(actual().obj,true)
}
function comenzarVector(e,x,y){
 out.setPointerCapture(e.pointerId);
 accion={vector:true,k:tool,x,y,u:x,v:y};
 if(tool==='p'){nodos.push([x,y,0,0]);guiaPluma()}
}
function formaArrastre(a){
 let dx=a.u-a.x,dy=a.v-a.y,t=formaTipo.value;
 if(['Cuadrado','Círculo'].includes(t)){let l=Math.max(Math.abs(dx),Math.abs(dy));dx=Math.sign(dx||1)*l;dy=Math.sign(dy||1)*l}
 let o=nuevoObjeto(t,a.x+dx/2,a.y+dy/2);
 o.w=Math.max(1,Math.abs(dx));o.h=Math.max(1,Math.abs(dy));
 if(t==='Línea'||t==='Flecha'){
 o.w=Math.max(1,Math.hypot(dx,dy));o.h=Math.max(5,o.w*.23);o.angulo=Math.atan2(dy,dx)*180/Math.PI;
 if(t==='Línea'){o.grosor=3;o.borde=color.value;o.pintar=false}
 }
 return o
}
function moverVector(a,x,y){
 a.u=x;a.v=y;
 if(a.k==='p'){let n=nodos.at(-1);n[2]=x-a.x;n[3]=y-a.y;guiaPluma();return}
 let g=velo.getContext('2d');g.clearRect(0,0,W,H);g.drawImage(dibujarObjeto(formaArrastre(a)),0,0)
}
function soltarVector(a){
 if(a.k==='p')return;
 marcar(sel);if(Math.hypot(a.u-a.x,a.v-a.y)>1)editorObjeto(formaArrastre(a))
}
function guiaPluma(){
 let g=velo.getContext('2d');g.clearRect(0,0,W,H);g.save();g.strokeStyle='#15896d';g.lineWidth=2/z;g.stroke(trazoPluma(nodos,false));
 for(let [x,y,a,b] of nodos){
 g.beginPath();g.moveTo(x-a,y-b);g.lineTo(x+a,y+b);g.stroke();
 for(let [u,v] of [[x-a,y-b],[x+a,y+b],[x,y]]){g.beginPath();g.arc(u,v,4/z,0,Math.PI*2);g.fillStyle='white';g.fill();g.stroke()}
 }g.restore()
}
function cancelarPluma(){nodos=[];marcar(sel)}
function finPluma(){
 if(nodos.length<2){estado.textContent='Marca al menos dos puntos';return}
 let xs=nodos.map(p=>p[0]),ys=nodos.map(p=>p[1]),x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2;
 let o=nuevoObjeto('Pluma',x,y);o.w=o.inicialW=Math.max(1,Math.max(...xs)-Math.min(...xs));o.h=o.inicialH=Math.max(1,Math.max(...ys)-Math.min(...ys));
 o.nodos=nodos.map(([u,v,a,b])=>[u-x,v-y,a,b]);o.grosor=4;o.pintar=false;o.borde=color.value;cancelarPluma();editorObjeto(o)
}
document.body.insertAdjacentHTML('beforeend',`<input type=file hidden accept=".svg,image/svg+xml" id=archivoSVG>
<dialog id=objDialog><form id=objForm><div class=fotoHead><h2 id=objTitulo></h2><button class=push type=button onclick="objDialog.close()">Cancelar</button><button class=on id=objAplicar>Aplicar</button></div>
<div class=objGrid><div class=objPanel><canvas id=objVista></canvas></div><div id=objCampos></div></div></form></dialog>`);
function campo(k,n,t='number',min=-100000,max=100000){
 let lab=document.createElement('label'),r=document.createElement(Array.isArray(t)?'select':t==='textarea'?'textarea':'input');
 lab.textContent=n;
 if(Array.isArray(t))for(let v of t)r.add(new Option(...(Array.isArray(v)?v:[v,v])));
 else if(t!=='textarea')r.type=t;
 if(t==='number')Object.assign(r,{step:k==='lados'?1:'any',min,max,required:true});
 if(t==='checkbox')r.checked=vectorActual[k];else r.value=t==="number"?+vectorActual[k].toFixed(2):vectorActual[k];
 r.dataset.prop=k;r.oninput=()=>{
 if(!r.validity.valid)return;
 vectorActual[k]=t==='checkbox'?r.checked:t==='number'?+r.value:r.value;
 if(k==='w'&&['Cuadrado','Círculo'].includes(vectorActual.tipo))vectorActual.h=vectorActual.w;
 if(vectorActual.tipo==='SVG'&&k==='w')vectorActual.h=vectorActual.w*vectorActual.proporcion;
 refrescarObjeto()
 };
 if(t==='textarea'||Array.isArray(t))lab.className='anchoObj';
 lab.append(r);objCampos.append(lab);return r
}
function editorObjeto(o,editar=false){
 vectorActual=structuredClone(o);modificando=editar;objCampos.replaceChildren();let t=o.tipo;
 objTitulo.textContent=(editar?'Editar · ':'Crear · ')+t;
 if(t==='Texto'){
 let area=campo('texto','Texto','textarea');area.required=true;area.rows=3;
 let fonts=['Arial','Arial Black','Calibri','Cambria','Comic Sans MS','Courier New','Georgia','Impact','Segoe UI','Tahoma','Times New Roman','Trebuchet MS','Verdana','Liberation Sans','Liberation Serif','DejaVu Sans'];
 let f=campo('fuente','Tipografía instalada','text');f.setAttribute('list','fuentesObj');f.required=true;
 let lista=document.createElement('datalist');lista.id='fuentesObj';for(let n of fonts)lista.append(new Option(n,n));objCampos.append(lista);
 campo('tam','Tamaño (px)','number',1,5000);campo('espacio','Espaciado (px)');campo('negrita','Negrita','checkbox');campo('cursiva','Cursiva','checkbox');campo('interlinea','Interlineado (%)','number',1,1000);
 campo('alinear','Alineación',[['Izquierda','left'],['Centro','center'],['Derecha','right']])
 }else{
 campo('w','Ancho (px)','number',.01);
 if(!['Línea','Cuadrado','Círculo','SVG'].includes(t))campo('h','Alto (px)','number',.01);
 if(['Polígono','Estrella'].includes(t))campo('lados',t==='Estrella'?'Puntas':'Lados','number',3,64);
 if(t==='Estrella')campo('radio','Radio interior (%)','number',1,99);
 if(t==='Pluma'){campo('cerrado','Cerrar trazado','checkbox');editarNodos()}
 }
 campo('x','Posición X');campo('y','Posición Y');campo('angulo','Giro (°)');
 if(t!=='SVG'){
 if(t!=='Línea'){campo('pintar','Rellenar','checkbox');campo('relleno','Relleno','color')}
 campo('grosor','Trazo (px)','number',t==='Línea'?.1:0,1000);campo('borde','Contorno','color')
 }
 objVista.width=W;objVista.height=H;objDialog.showModal();objCampos.scrollTop=0;refrescarObjeto();
 if(t==='Texto'){let a=objCampos.querySelector('textarea');a.focus();a.select()}
}
function editarNodos(){
 let s=document.createElement('select');s.className='anchoObj';
 vectorActual.nodos.forEach((_,j)=>s.add(new Option('Nodo '+(j+1),j)));objCampos.append(s);
 let campos=['X local','Y local','Tirador X','Tirador Y'].map((n,j)=>{
 let lab=document.createElement('label'),r=document.createElement('input');lab.textContent=n;r.type='number';r.step='any';r.required=true;
 r.oninput=()=>{vectorActual.nodos[+s.value][j]=+r.value;refrescarObjeto()};lab.append(r);objCampos.append(lab);return r});
 s.onchange=()=>campos.forEach((r,j)=>r.value=+vectorActual.nodos[+s.value][j].toFixed(2));s.onchange()
}
function refrescarObjeto(){
 cancelAnimationFrame(frameObj);frameObj=requestAnimationFrame(()=>{
 if(!objDialog.open)return;
 let p=dibujarObjeto(vectorActual),ls=L.slice();
 if(modificando)ls[i]={...actual(),p,v:true,oculta:false};else ls.push({p,v:true,a:100,l:0,c:0,s:0,m:0});
 render(ls,objVista.getContext('2d'))
 })
}
objForm.onsubmit=e=>{
 e.preventDefault();let obj=vectorActual;
 if(obj.tipo!=='SVG'&&!obj.pintar&&!obj.grosor)return alert('Activa el relleno o aumenta el grosor del contorno.');
 let p=dibujarObjeto(obj);
 if(modificando){let n=actual().n;if(obj.tipo==='Texto'&&n===actual().obj.texto.slice(0,36))n=obj.texto.slice(0,36);cambiar({obj,p,n},true,'Editar objeto')}
 else{if((L.length+1)*W*H>32000000)return alert('No hay espacio para otra capa.');add({...plano(obj.tipo==='Texto'?obj.texto.slice(0,36):obj.tipo),obj,p})}
 objDialog.close();botones.v.click()
};
async function cargarSVG(svg){
 if(typeof svg!=='string'||svg.length>6000000||/<!DOCTYPE/i.test(svg))throw Error();
 if(svgCache.has(svg))return svgCache.get(svg);
 let xml=new DOMParser().parseFromString(svg,'image/svg+xml'),root=xml.documentElement;
 if(root.localName!=='svg'||xml.querySelector('parsererror,script,foreignObject,animate,animateMotion,animateTransform,set'))throw Error();
 for(let el of xml.querySelectorAll('*'))for(let a of el.attributes){
 if(/^on/i.test(a.name)||(a.localName==='href'&&!a.value.startsWith('#')))throw Error()
 }
 if(!root.hasAttribute('xmlns'))root.setAttribute('xmlns','http://www.w3.org/2000/svg');
 let vb=root.getAttribute('viewBox')?.trim().split(/[ ,]+/).map(Number);
 if(vb?.length===4&&vb[2]>0&&vb[3]>0){root.setAttribute('width',vb[2]);root.setAttribute('height',vb[3])}
 let im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(root));await im.decode();
 if(!im.naturalWidth||!im.naturalHeight)throw Error();
 svgCache.set(svg,im);return im
}
archivoSVG.onchange=async()=>{
 let file=archivoSVG.files[0];archivoSVG.value='';if(!file)return;
 try{
 let svg=await file.text(),im=await cargarSVG(svg),o=nuevoObjeto('SVG',W/2,H/2);
 o.svg=svg;o.proporcion=im.naturalHeight/im.naturalWidth;o.w=.75*Math.min(W,H/o.proporcion);o.h=o.w*o.proporcion;editorObjeto(o)
 }catch{alert('Usa un SVG estático y autónomo sin scripts, imágenes incrustadas ni enlaces externos (máximo 6 millones de caracteres).')}
}
