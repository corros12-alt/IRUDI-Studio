const trazos={
 q:'M3 3h13v13H3z M9 15a6 6 0 1 0 6-6',
 p:'M3 21l4-13 9-5 5 5-5 9z M3 21l8-8 M14 11a2 2 0 1 1-4 0 2 2 0 1 1 4 0',

 s:'M4 20h16M3 17v-4h6c2-3-3-9 3-10 6 1 1 7 3 10h6v4z',
 j:'M4 13L13 4a5 5 0 0 1 7 7l-9 9a5 5 0 0 1-7-7zM7 10l7 7M10 7l7 7',
 g:'M2 12l8-8 9 9-8 8zM3 12h15M6 2l6 9M20 15q-4 6 0 6t0-6',
 d:'M2 5h20v14H2zM5 5v14M8 5v14M12 5v14M17 5v14',
 u:'M12 2C8 8 5 11 5 15a7 7 0 0 0 14 0c0-4-3-7-7-13zM8 15q0 3 3 3',
 r:'M14 13l7 8M16 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0M6 9h6M9 6v6',
 f:'M14 13l7 8M16 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0M6 9h6',

 m:'M3 4H21V20H3Z',o:'M2 12a10 8 0 1 0 20 0a10 8 0 1 0-20 0',
 l:'M7 17C-6 7 11 0 18 5S21 19 9 17Q4 14 6 20Q9 23 12 20',
 w:'M3 21L15 9M12 12l2 2M5 4v6M2 7h6M18 2v5M16 4h5M19 14v6M16 17h6',
 c:'M6 2v16h16M2 6h16v16',
 v:'M3 3l7 18 2-8 8-3z M12 13l8 8',
 b:'M9 14L19 3q3-1 2 2L11 16z M9 14q-5-1-5 4l-2 3q10 1 9-5',
 e:'M3 14L14 3l7 7-11 11H9z M8 9l7 7 M10 21h11',
 t:'M4 8V4h16v4 M12 4v16 M8 20h8',
 i:'M14 6l4-4 4 4-4 4 M11 5l8 8 M13 7L4 16l-2 6 6-2 9-9',
 h:'M6 13V6a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v9q0 6-6 6H9l-7-9q0-3 4 0z'
};
for(let k in botones)botones[k].innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+trazos[k]+'"/></svg>';
function seleccion(k){
 if(nodos.length&&k!=='p')cancelarPluma();
 formaTipo.hidden=k!=='q';cerrarPluma.hidden=k!=='p';
 toler.hidden=!'wg'.includes(k);config.hidden=!'besjurf'.includes(k);tipoGrad.hidden=fondoGrad.hidden=k!=='d';cortarVista.hidden=k!=="c";medida.hidden=!'betsjurf'.includes(k);
 ayuda.textContent={q:'Arrastra para dibujar',p:'Clic o arrastre · Intro termina · Esc cancela',s:'Alt + clic para tomar muestra',j:'Alt + clic para tomar muestra',d:'Arrastra para definir el degradado',v:'Arrastra para mover la capa activa',i:'Pulsa para tomar una muestra',h:'Arrastra para desplazar el lienzo',t:'Pulsa en el lienzo para escribir'}[k]||'';
}
for(let c of '15171b ffffff 8895a4 f95753 ff9239 ffce5e 97d77a 63dabe 4eaeff 8973fa db71de f481aa'.split(' ')){
 let b=document.createElement('button');b.style.background=b.title='#'+c;b.onclick=()=>color.value=b.title;muestras.append(b)
}
plantilla.onchange=()=>{[ancho.value,alto.value]=plantilla.value.split(' × ')};
formulario.onsubmit=e=>{e.preventDefault();nuevo(+ancho.value,+alto.value,trans.checked)};
function exportar(){salidaNombre.value=titulo;salida.showModal()}
function duplicar(){
 let a=actual(),p=plano('').p;p.getContext('2d').drawImage(a.p,0,0);add({...a,p,n:a.n+' copia'})
}
function paneles(){document.body.classList.toggle('limpio');fit()}
function cerrar(){menus.querySelectorAll('details').forEach(d=>d.open=false)}
const comandos={
 Archivo:[['Nuevo…',()=>crear.showModal(),'Alt+N'],['Abrir…',()=>abrir.click(),'Ctrl+O'],['Importar como capa…',()=>agregar.click()],['Guardar proyecto',guardar,'Ctrl+S'],['Exportar…',exportar],['Inicio y recientes',inicioEstudio],['Preferencias',preferencias]],
 Edición:[['Deshacer',()=>undo.click(),'Ctrl+Z'],['Rehacer',()=>redo.click(),'Ctrl+Y']],
 Imagen:[['Blanco y negro',()=>cambiar({s:-100})],['Restablecer ajustes de capa',()=>cambiar({l:0,c:0,s:0})]],
 Capa:[['Nueva capa',()=>add()],['Duplicar capa',duplicar,'Ctrl+J'],['Renombrar…',renombrar],['Mostrar u ocultar',()=>cambiar({v:!actual().v})],['Subir',()=>orden(1)],['Bajar',()=>orden(-1)],['Eliminar',eliminar]],
 Vista:[['Encajar en pantalla',fit,'Alt+0'],['Tamaño real',()=>zoom(1/z),'Alt+1'],['Acercar',()=>zoom(1.25)],['Alejar',()=>zoom(.8)],['Mostrar u ocultar paneles',paneles,'F4']],
 Ayuda:[['Atajos de herramientas',()=>alert(Object.values(botones).map(b=>b.title).join('\n')+'\nRueda del ratón para cambiar el zoom')],['Acerca de IRUDI Studio',()=>alert('IRUDI Studio 1.0 · Rust + WebAssembly\nEdición local · Proyectos .irudi')]]
};
comandos.Edición.push(['Cortar',()=>copiar(true),'Ctrl+X'],['Copiar',()=>copiar(false),'Ctrl+C'],['Pegar como capa',pegar,'Ctrl+V'],['Borrar píxeles',borrar,'Supr'],['Transformación libre…',()=>dialogo('libre'),'Alt+T']);
comandos.Imagen.unshift(['Nuevo ajuste fotográfico…',()=>abrirFoto(false)],['Editar ajuste…',()=>abrirFoto(true)]);
comandos.Imagen.push(['Recortar selección',recortar],['Tamaño de imagen…',()=>dialogo('imagen')],['Tamaño de lienzo…',()=>dialogo('lienzo')],['Girar 90° a la derecha',()=>globalOp('der')],['Girar 90° a la izquierda',()=>globalOp('izq')],['Voltear horizontal',()=>globalOp('h')],['Voltear vertical',()=>globalOp('v')]);
comandos.Capa.push(['Transformación libre…',()=>dialogo('libre')],['Girar capa 90°',()=>transformar(90)],['Voltear capa horizontal',()=>transformar(0,-1)],['Voltear capa vertical',()=>transformar(0,1,-1)]);
comandos.Selección=[['Seleccionar todo',todo,'Ctrl+A'],['Deseleccionar',()=>marcar(null),'Ctrl+D'],['Invertir selección',invertir],['Recortar selección',recortar]];
comandos.Capa.push(['Bloquear o desbloquear',bloquear],['Nueva carpeta…',nuevaCarpeta],['Estilos de capa…',estilos],['Combinar hacia abajo',()=>combinar(false)],['Acoplar imagen',()=>combinar(true)]);
comandos.Máscara=[['Crear o editar',mascaraCapa],['Invertir máscara',invertirMask],['Aplicar a los píxeles',aplicarMask],['Eliminar máscara',()=>cambiar({mask:null},true,'Eliminar máscara')]];
comandos.Vista.push(['Reglas',()=>alternarVista('reglas')],['Cuadrícula',()=>alternarVista('cuadricula')],['Ajuste magnético',()=>alternarVista('iman')],['Gestionar guías…',gestionarGuias],['Paneles y preferencias…',preferencias]);
comandos.Objeto=[['Texto nuevo…',()=>editorObjeto(nuevoObjeto('Texto',W/2,H/2)),'T'],['Dibujar forma',()=>botones.q.click(),'Q'],['Pluma Bézier',()=>botones.p.click(),'P'],['Importar SVG…',()=>archivoSVG.click()],['Editar objeto…',editarObjeto],['Rasterizar objeto',rasterizarObjeto]];
comandos.Filtros=[["Galería de filtros…",()=>galeria(0)],...familias.map((n,j)=>[n+"…",()=>galeria(catalogo.findIndex(c=>c[0]===j))])];
for(let [n,items] of Object.entries(comandos)){
 let d=document.createElement('details');d.innerHTML='<summary>'+n+'</summary><div></div>';menus.append(d);
 d.firstChild.onclick=()=>{for(let o of menus.children)if(o!==d)o.open=false};
 for(let [label,fn,key] of items){
 let b=document.createElement('button');b.innerHTML=label+'<small>'+(key||'')+'</small>';b.onclick=()=>{cerrar();fn()};d.lastChild.append(b)
 }
}
document.addEventListener('pointerdown',e=>{if(!menus.contains(e.target))cerrar()});
function atajo(e){
 if(document.querySelector('dialog[open]')||e.target===tol||accion)return true;
 if(nodos.length&&tool==='p'&&['Enter','Backspace','Escape'].includes(e.key)){e.preventDefault();if(e.key==='Enter')finPluma();else if(e.key==='Escape')cancelarPluma();else{nodos.pop();guiaPluma()}return true}
 if(e.key==='Escape'){cerrar();marcar(null);return true}
 const tecla=e.key.toLowerCase();
 const especial=e.ctrlKey?({a:todo,d:()=>marcar(null),c:()=>copiar(false),x:()=>copiar(true),v:pegar,t:()=>dialogo('libre')})[tecla]:e.altKey&&tecla==='t'?()=>dialogo('libre'):e.key==='Delete'?borrar:e.key==='Enter'&&tool==='c'?recortar:null;
 if(especial){cerrar();e.preventDefault();especial();return true}
 cerrar();let k=e.key.toLowerCase();
 let fn=e.ctrlKey?({j:duplicar,o:()=>abrir.click()})[k]:e.altKey?({n:()=>crear.showModal(),0:fit,1:()=>zoom(1/z)})[k]:k==='f4'?paneles:null;
 if(fn){e.preventDefault();fn();return true}
}
