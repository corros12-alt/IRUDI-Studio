const invocar=window.__TAURI__?.core?.invoke;
const escritorio=typeof invocar==='function';
const textoHex=s=>Array.from(new TextEncoder().encode(s),x=>x.toString(16).padStart(2,'0')).join('');
const pendientes10=new Set();
async function almacenar10(datos){
 const {b,...info}=datos;
 if(!escritorio)return db09(s=>s.put(datos));
 const envio=new Blob([JSON.stringify(info),'\n',b]);
 const tarea=envio.arrayBuffer().then(d=>invocar('respaldar',new Uint8Array(d)));
 pendientes10.add(tarea);try{await tarea}finally{pendientes10.delete(tarea)}
}
async function grabar10(blob,ext,nombre){
 try{
 const raw=new Uint8Array(await blob.arrayBuffer());
 return await invocar('guardar_archivo',raw,{headers:{'x-formato':ext.slice(1),'x-nombre':textoHex(nombre)}})
 }catch(e){alert('No se pudo guardar. '+e);return null}
}
async function proyecto10(){
 const f=activa,rev=revision,b=proyectoBlob();
 if(!escritorio){descarga(b,'.irudi');registrar(true,b);return}
 const nombre=await grabar10(b,'.irudi',titulo);
 if(!nombre)return;
 if(f===activa&&rev===revision){
 titulo=nombre;dirty=false;f.inicial=false;f.mensaje='Guardado en disco';pintar();await registrar(true,b)
 }else if(f!==activa&&rev===f.revision){f.titulo=nombre;f.dirty=false;listaFichas()}
}
async function iniciar10(){
 if(escritorio){
 inicio09.querySelector('p').textContent='Las copias de recuperación se guardan en este equipo. Usa Guardar para elegir dónde guardar tu proyecto .irudi.';
 try{
 await invocar('listo');
 const nombre=await invocar('inicial');
 if(nombre){const raw=await invocar('abrir_inicial');await leerLocal(new File([raw],nombre),abrir);return}
 }catch(e){alert('No se pudo abrir el proyecto asociado. '+e)}
 }
 if(pref.inicio)inicioEstudio()
}
window.cerrarIrudi=async()=>{
 if(!escritorio)return;
 if(accion)return;
 if((dirty||fichas.some(f=>f!==activa&&f.dirty))&&!confirm('Hay cambios sin guardar. ¿Cerrar IRUDI Studio de todas formas?'))return;
 if(pref.auto)await registrar();await Promise.allSettled([...pendientes10]);
 window.onbeforeunload=null;await invocar('salir')
};
function archivosExternos(e){return Array.from(e.dataTransfer?.types||[]).includes('Files')}
window.addEventListener('dragover',e=>{
 if(!archivosExternos(e))return;
 e.preventDefault();e.dataTransfer.dropEffect='copy';document.body.classList.add('soltar10')
});
window.addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('soltar10')});
window.addEventListener('drop',async e=>{
 document.body.classList.remove('soltar10');if(!archivosExternos(e))return;
 e.preventDefault();e.stopPropagation();
 if(inicio09.open)inicio09.close();
 if(accion||document.querySelector('dialog[open]'))return alert('Termina la operación actual antes de abrir archivos.');
 const archivos=Array.from(e.dataTransfer.files);
 for(let file of archivos)await leerLocal(file,abrir)
},true);
