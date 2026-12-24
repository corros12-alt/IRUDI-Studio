let editMask=false,plegados=new Set();
for(let n of ['Oscurecer','Aclarar','Diferencia','Superponer','Añadir','Exclusión','Luz fuerte'])modo.add(new Option(n,modo.length));
function aviso(){estado.textContent='Capa bloqueada · Desbloquéala para editar'}
function bloquear(){cambiar({lock:!actual().lock},true,actual().lock?'Desbloquear':'Bloquear')}
function renombrar(){let n=prompt('Nombre de capa',actual().n);if(n)cambiar({n})}
function nuevaCarpeta(){let n=prompt('Nombre del grupo para la capa activa');if(n?.trim())agrupar(n.trim())}
function agrupar(grupo,guardar=true){
 if(guardar)recordar('Cambiar grupo');
 let a=L.splice(i,1)[0],j=grupo?L.findLastIndex(b=>b.grupo===grupo):-1;
 i=j<0?L.length:j+1;L.splice(i,0,{...a,grupo,oculta:j<0?false:L[j].oculta});plegados.delete(grupo);ui()
}
function moverFila(j,k){
 if(j===k||!L[j]||!L[k])return;
 recordar('Reordenar capas');let dest=L[k],a=L.splice(j,1)[0];
 L.splice(k,0,{...a,grupo:dest.grupo,oculta:dest.oculta});i=k;editMask=false;ui()
}
function alternarGrupo(n){
 recordar('Visibilidad del grupo');let ocultar=L.some(a=>a.grupo===n&&!a.oculta);
 L=L.map(a=>a.grupo===n?{...a,oculta:ocultar}:a);ui()
}
function btn(n,fn,t=n){let b=document.createElement('button');b.textContent=n;b.title=t;b.onclick=fn;return b}
function miniatura(p){
 let c=lienzo(38,28),s=Math.min(38/W,28/H);
 c.getContext('2d').drawImage(p,(38-W*s)/2,(28-H*s)/2,W*s,H*s);return c
}
function panelCapas(){propObjeto.hidden=!actual().obj;
 let a=actual();if(!a.mask)editMask=false;
 estadoMask.hidden=!editMask;candado.textContent=a.lock?'Desbloquear':'Bloquear';candado.className=a.lock?'on':'';
 for(let c of [modo,...Object.values(inputs)])c.disabled=!!a.lock;
 editarFoto.disabled=!a.foto||a.lock;
 if(a.foto)for(let c of [modo,inputs.l,inputs.c,inputs.s])c.disabled=true;
 carpeta.replaceChildren(new Option('Sin grupo',''));
 for(let n of new Set(L.map(b=>b.grupo).filter(Boolean)))carpeta.add(new Option(n,n));
 carpeta.value=a.grupo||'';lista.replaceChildren();
 for(let j=L.length-1;j>=0;j--){
 let b=L[j],n=b.grupo;
 if(n&&L[j+1]?.grupo!==n){
 let h=document.createElement('div');h.className='grupo';
 h.append(btn(b.oculta?'○':'◉',()=>alternarGrupo(n),'Mostrar u ocultar grupo'),btn((plegados.has(n)?'▸ ':'▾ ')+n,()=>{plegados.has(n)?plegados.delete(n):plegados.add(n);panelCapas()}));lista.append(h)
 }
 if(n&&plegados.has(n))continue;
 let fila=document.createElement('div');fila.className='layer'+(n?' hijo':'');fila.draggable=true;
 fila.ondragstart=e=>e.dataTransfer.setData('application/x-irudi',String(j));
 fila.ondragover=e=>{e.preventDefault();fila.classList.add('sobre')};fila.ondragleave=()=>fila.classList.remove('sobre');
 fila.ondrop=e=>{e.preventDefault();fila.classList.remove('sobre');let v=e.dataTransfer.getData('application/x-irudi');if(v!=='')moverFila(+v,j)};
 let ver=btn(b.v?'◉':'○',()=>{i=j;editMask=false;cambiar({v:!b.v})},'Visibilidad');
 let item=btn((b.lock?'🔒 ':'')+(b.fx?'ƒx ':'')+b.n,()=>{if(i!==j||editMask){i=j;editMask=false;ui()}},b.n);
 item.className='nombreCapa'+(i===j&&!editMask?' on':'');if(b.foto){item.prepend('◐ ');item.ondblclick=()=>abrirFoto(true)}else{item.prepend(miniatura(b.p));item.ondblclick=b.obj?editarObjeto:renombrar;}fila.append(ver,item);
 if(b.mask){let m=btn('',()=>{i=j;mascaraCapa()},'Editar máscara');m.append(miniatura(b.mask));m.className='maskBtn'+(i===j&&editMask?' on':'');fila.append(m)}
 lista.append(fila)
 }
}
function mascaraCapa(){
 if(actual().lock)return aviso();
 editMask=true;
 if(!actual().mask){let mask=lienzo(),g=mask.getContext('2d');g.fillStyle='white';g.fillRect(0,0,W,H);
 if(sel){g.globalCompositeOperation='destination-in';g.drawImage(sel.p,0,0)}
 cambiar({mask},true,'Crear máscara');marcar(null)
 }else ui();
 botones.e.click()
}
function invertirMask(){
 if(!actual().mask)return;
 let mask=lienzo(),g=mask.getContext('2d');g.fillStyle='white';g.fillRect(0,0,W,H);g.globalCompositeOperation='destination-out';g.drawImage(actual().mask,0,0);cambiar({mask},true,'Invertir máscara')
}
function enmascarar(a){
 if(!a.mask)return a.p;let p=lienzo(),g=p.getContext('2d');g.drawImage(a.p,0,0);g.globalCompositeOperation='destination-in';g.drawImage(a.mask,0,0);return p
}
function aplicarMask(){if(actual().foto)return avisoFoto();if(actual().mask)cambiar({p:enmascarar(actual()),mask:null},true,'Aplicar máscara')}
function inicioMask(e,x,y){
 let orig=actual().mask,mask=lienzo();recordar('Pintar máscara');L[i]={...actual(),mask};
 out.setPointerCapture(e.pointerId);accion={maskEdit:true,x,y,orig,mask,trazos:lienzo(),k:tool};pintaMask(accion,x,y)
}
function pintaMask(a,x,y){
 let t=a.trazos.getContext('2d'),g=a.mask.getContext('2d');
 t.strokeStyle='white';t.lineWidth=+tam.value;t.lineCap='round';t.globalAlpha=flujo.value/100;t.beginPath();t.moveTo(a.x,a.y);t.lineTo(x+.001,y);t.stroke();a.x=x;a.y=y;
 g.save();g.clearRect(0,0,W,H);g.drawImage(a.orig,0,0);g.globalAlpha=intensidad.value/100;
 g.globalCompositeOperation=a.k==='e'?'destination-out':'source-over';g.drawImage(sel?parte(a.trazos):a.trazos,0,0);g.restore();pintar()
}
function combinar(todo){
 let capas=todo?L:L.slice(i-1,i+1);
 if(!todo&&capas[0]?.foto)return alert('Combina primero la capa de ajuste inferior con su imagen.');
 if(!todo&&i===0)return alert('Selecciona una capa con otra debajo.');
 if(capas.some(a=>a.lock))return aviso();
 if(!todo&&capas.some(a=>!a.v||a.oculta))return alert('Muestra ambas capas antes de combinarlas.');
 if(todo&&!confirm('¿Acoplar las capas visibles y descartar las ocultas?'))return;
 let a=plano(todo?'Acoplada':actual().n+' combinada');render(capas,a.p.getContext('2d'));
 recordar(todo?'Acoplar imagen':'Combinar capas');
 if(todo){L=[a];i=0}else{a.grupo=actual().grupo;L.splice(i-1,2,a);i--}ui()
}
const efectos={sombra:'Sombra paralela',externo:'Resplandor exterior',interno:'Resplandor interior',bisel:'Bisel y relieve',colorPlano:'Superposición de color',gradiente:'Superposición de degradado',borde:'Contorno'};
const valoresFx={tono:'#67dfbf',fin:'#7851ed',luz:'#ffdf9a',linea:'#ffffff',radio:9,distancia:8,grosor:3,fuerza:75};
function normalizar(f){
 let o={};for(let k in efectos)o[k]=f[k]===true;
 for(let [k,d] of Object.entries(valoresFx))o[k]=typeof d==='string'?(/^#[a-f0-9]{6}$/i.test(f[k])?f[k]:d):Math.max(0,Math.min(k==='fuerza'?100:k==='grosor'?20:60,Number.isFinite(f[k])?f[k]:d));
 return o
}
function estilizar(a){
 let base=enmascarar(a),f=a.fx;if(!f)return base;
 let p=lienzo(),g=p.getContext('2d'),t=lienzo(),b=t.getContext('2d'),alpha=f.fuerza/100;
 function tinta(color,blur=0,x=0,y=0,interior=false){
 b.clearRect(0,0,W,H);b.save();
 if(interior){b.fillStyle=color;b.fillRect(0,0,W,H);b.globalCompositeOperation='destination-in';b.drawImage(base,0,0);b.globalCompositeOperation='destination-out'}
 b.filter='blur('+blur+'px)';b.drawImage(base,x,y);b.filter='none';
 if(!interior){b.globalCompositeOperation='source-in';b.fillStyle=color;b.fillRect(0,0,W,H)}
 b.restore();g.drawImage(t,0,0)
 }
 g.globalAlpha=alpha;
 if(f.sombra)tinta('#000000',f.radio,f.distancia,f.distancia);
 if(f.externo)tinta(f.luz,f.radio);
 if(f.borde&&f.grosor){
 b.clearRect(0,0,W,H);b.save();
 for(let j=0;j<32;j++)b.drawImage(base,Math.round(f.grosor*Math.cos(j*Math.PI/16)),Math.round(f.grosor*Math.sin(j*Math.PI/16)));
 b.globalCompositeOperation='source-in';b.fillStyle=f.linea;b.fillRect(0,0,W,H);b.restore();g.drawImage(t,0,0)
 }
 g.globalAlpha=1;g.drawImage(base,0,0);g.globalAlpha=alpha;
 if(f.colorPlano)tinta(f.tono);
 if(f.gradiente){let grad=g.createLinearGradient(0,0,0,H);grad.addColorStop(0,f.tono);grad.addColorStop(1,f.fin);tinta(grad)}
 if(f.interno)tinta(f.luz,f.radio,0,0,true);
 if(f.bisel){let d=Math.max(1,f.grosor);tinta('#ffffff',d/2,d,d,true);tinta('#000000',d/2,-d,-d,true)}
 return p
}
document.body.insertAdjacentHTML('beforeend',`<dialog id="fxDialog"><form id="fxForm"><h2>Estilos de capa</h2><div class="fxGrid"><div id=checks></div><div id=atributos></div></div><div class=row><button type=button id=sinFx>Quitar estilos</button><button type=button class=push onclick="fxDialog.close()">Cancelar</button><button class=on>Aplicar</button></div></form></dialog>`);
const camposFx={};
for(let [k,n] of Object.entries({...efectos,tono:'Color inicial',fin:'Color final',luz:'Resplandor',linea:'Contorno',radio:'Difuminado',distancia:'Distancia',grosor:'Grosor',fuerza:'Intensidad'})){
 let l=document.createElement('label'),c=camposFx[k]=document.createElement('input');c.type=k in efectos?'checkbox':typeof valoresFx[k]==='string'?'color':'range';
 c.max=k==='fuerza'?100:k==='grosor'?20:60;
 if(k in efectos){l.append(c,n);checks.append(l)}else{l.append(n,c);atributos.append(l)}
}
function estilos(){if(actual().foto)return avisoFoto();
 if(actual().lock)return aviso();
 let f=normalizar(actual().fx||{});
 for(let [k,c] of Object.entries(camposFx))if(k in efectos)c.checked=f[k];else c.value=f[k];
 fxDialog.showModal()
}
function leerEstilo(){
 let f={};for(let [k,c] of Object.entries(camposFx))f[k]=c.type==='checkbox'?c.checked:c.type==='range'?+c.value:c.value;
 return Object.keys(efectos).some(k=>f[k])?f:null
}
fxForm.oninput=()=>render(L.map((a,j)=>j===i?{...a,fx:leerEstilo()}:a),ctx);
fxDialog.onclose=pintar;
fxForm.onsubmit=e=>{e.preventDefault();cambiar({fx:leerEstilo()},true,'Estilos de capa');fxDialog.close()};
sinFx.onclick=()=>{cambiar({fx:null},true,'Quitar estilos');fxDialog.close()};
