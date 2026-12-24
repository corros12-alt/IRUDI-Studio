#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use serde::{Deserialize, Serialize};
use std::{
    fs,
    io::Write,
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri::{
    ipc::{InvokeBody, Request, Response},
    Manager,
};

type Res<T> = Result<T, String>;
fn err(e: impl std::fmt::Display) -> String {
    e.to_string()
}
fn bytes<'a>(r: &'a Request<'_>) -> Res<&'a [u8]> {
    match r.body() {
        InvokeBody::Raw(d) => Ok(d),
        _ => Err("Se esperaban datos binarios".into()),
    }
}
fn cab(r: &Request<'_>, k: &str) -> Res<String> {
    r.headers()
        .get(k)
        .and_then(|v| v.to_str().ok())
        .map(String::from)
        .ok_or_else(|| "Faltan datos".into())
}
fn escribir(dest: &Path, d: &[u8]) -> Res<()> {
    let mut t =
        tempfile::NamedTempFile::new_in(dest.parent().ok_or("Carpeta no válida")?).map_err(err)?;
    t.write_all(d).map_err(err)?;
    t.as_file().sync_all().map_err(err)?;
    t.persist(dest).map_err(err)?;
    Ok(())
}
#[tauri::command]
async fn guardar_archivo(request: Request<'_>) -> Res<Option<String>> {
    let ext = cab(&request, "x-formato")?;
    if !matches!(ext.as_str(), "irudi" | "png" | "webp" | "jpg") {
        return Err("Formato no válido".into());
    }
    let nombre = String::from_utf8(
        cab(&request, "x-nombre")?
            .as_bytes()
            .chunks_exact(2)
            .filter_map(|s| u8::from_str_radix(std::str::from_utf8(s).ok()?, 16).ok())
            .collect(),
    )
    .unwrap_or_default();
    let nombre: String = nombre
        .chars()
        .filter(|c| !c.is_control() && !"<>:/\\|?*\"".contains(*c))
        .take(100)
        .collect();
    let mut dlg = rfd::AsyncFileDialog::new()
        .set_title("Guardar como")
        .set_file_name(format!("{}.{}", nombre, ext))
        .add_filter(ext.to_uppercase(), &[ext.as_str()]);
    if let Ok(home) = std::env::var("USERPROFILE") {
        dlg = dlg.set_directory(PathBuf::from(home).join("Documents"))
    }
    let Some(file) = dlg.save_file().await else {
        return Ok(None);
    };
    let path = file.path();
    if !path
        .extension()
        .is_some_and(|s| s.eq_ignore_ascii_case(&ext))
    {
        return Err(format!("Usa la extensión .{ext}"));
    }
    escribir(path, bytes(&request)?)?;
    Ok(Some(
        path.file_stem()
            .unwrap_or_default()
            .to_string_lossy()
            .to_string(),
    ))
}
#[derive(Deserialize, Serialize)]
struct Info {
    id: String,
    nombre: String,
    fecha: u64,
    w: u32,
    h: u32,
}
fn carpeta(app: &tauri::AppHandle) -> Res<PathBuf> {
    let root = app
        .path()
        .app_local_data_dir()
        .map_err(err)?
        .join("Recuperacion");
    fs::create_dir_all(&root).map_err(err)?;
    Ok(root)
}
fn copia(app: &tauri::AppHandle, id: &str) -> Res<PathBuf> {
    if id.len() != 36 || !id.bytes().all(|c| c.is_ascii_hexdigit() || c == b'-') {
        return Err("Identificador no válido".into());
    }
    Ok(carpeta(app)?.join(format!("{id}.irudi")))
}
#[tauri::command]
async fn respaldar(app: tauri::AppHandle, request: Request<'_>) -> Res<()> {
    let data = bytes(&request)?;
    let pos = data
        .iter()
        .position(|&x| x == 10)
        .ok_or("Ficha incompleta")?;
    let info: Info = serde_json::from_slice(&data[..pos]).map_err(err)?;
    let p = copia(&app, &info.id)?;
    escribir(&p, &data[pos + 1..])?;
    escribir(&p.with_extension("json"), &data[..pos])
}
#[tauri::command]
fn recientes(app: tauri::AppHandle) -> Res<Vec<Info>> {
    let mut filas = Vec::new();
    for ent in fs::read_dir(carpeta(&app)?).map_err(err)?.flatten() {
        let path = ent.path();
        if path.extension().is_some_and(|x| x == "json") && path.with_extension("irudi").is_file() {
            if let Ok(info) = serde_json::from_slice(&fs::read(path).unwrap_or_default()) {
                filas.push(info)
            }
        }
    }
    Ok(filas)
}
#[tauri::command]
async fn recuperar(app: tauri::AppHandle, id: String) -> Res<Response> {
    Ok(Response::new(fs::read(copia(&app, &id)?).map_err(err)?))
}
#[tauri::command]
fn olvidar(app: tauri::AppHandle, id: String) -> Res<()> {
    let path = copia(&app, &id)?;
    fs::remove_file(&path).map_err(err)?;
    fs::remove_file(path.with_extension("json")).map_err(err)
}
#[tauri::command]
fn inicial() -> Option<String> {
    let p = PathBuf::from(std::env::args_os().nth(1)?);
    if p.is_file() && p.extension()?.eq_ignore_ascii_case("irudi") {
        Some(p.file_name()?.to_string_lossy().to_string())
    } else {
        None
    }
}
#[tauri::command]
async fn abrir_inicial() -> Res<Response> {
    inicial().ok_or("Selecciona un proyecto IRUDI")?;
    Ok(Response::new(
        fs::read(PathBuf::from(
            std::env::args_os().nth(1).ok_or("Sin archivo")?,
        ))
        .map_err(err)?,
    ))
}
#[tauri::command]
fn salir(app: tauri::AppHandle) {
    app.exit(0)
}
#[tauri::command]
fn listo(state: tauri::State<'_, Mutex<bool>>) {
    *state.lock().unwrap() = true
}
fn main() {
    tauri::Builder::default()
        .manage(Mutex::new(false))
        .on_window_event(|w, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                if *w.state::<Mutex<bool>>().lock().unwrap() {
                    if let Some(v) = w.get_webview_window("main") {
                        if v.eval("window.cerrarIrudi()").is_ok() {
                            api.prevent_close()
                        }
                    }
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            guardar_archivo,
            respaldar,
            recientes,
            recuperar,
            olvidar,
            inicial,
            abrir_inicial,
            salir,
            listo
        ])
        .run(tauri::generate_context!())
        .expect("No se pudo iniciar IRUDI Studio");
}
