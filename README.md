# IRUDI Studio

Editor de imagen para Windows 11 de 64 bits, construido con Tauri 2, Rust,
WebView2 y WebAssembly. Todo el trabajo se hace en local: no necesita conexión
ni servidor.

**Versión actual: 1.0.0**

## Descarga

- **Instalador:** `IRUDI-Studio-1.0-Windows-x64.exe` en la
  [release v1.0.0](https://github.com/corros12-alt/IRUDI-Studio/releases/tag/v1.0.0).
  Instala para el usuario actual, crea accesos en el escritorio y el menú
  Inicio y registra la extensión `.irudi`.
- **Sin instalador:** `IRUDI-Studio-1.0-Sin-instalador.zip` en la misma release.
  Extrae todos los archivos y conserva `WebView2Loader.dll` junto a
  `IRUDI-Studio.exe`. No registra extensiones ni accesos directos.
- **Código fuente:** `IRUDI-Studio-1.0-Codigo.zip` en la misma release, o este
  repositorio.

Ambas variantes requieren Microsoft Edge WebView2 Runtime x64. Si falta, usa
el instalador oficial de Microsoft:
https://developer.microsoft.com/microsoft-edge/webview2/

> El programa y el instalador no tienen firma digital de editor. Esta
> compilación se generó en Linux para Windows y falta la validación en un PC
> con Windows real: usa copias de tus proyectos para las primeras pruebas y
> comprueba los archivos con `SHA256SUMS-IRUDI-1.0.txt`.

## Funciones

- Documentos en pestañas, con capas, grupos, máscaras y estilos de capa.
- Herramientas de pintura y retoque: pincel, borrador, tampón de clonar,
  pincel corrector, bote de pintura, degradado y desenfoque.
- Selección rectangular, elíptica, lazo, varita y recorte; transformación
  libre, reglas, guías y cuadrícula con imán.
- Ajustes fotográficos editables: luz y gamma, niveles, curvas RGB,
  equilibrio y temperatura, tono y saturación, posterización y umbral, con
  histograma RGB.
- Galería de 23 filtros en ocho familias, con vista previa y comparación.
- Texto y objetos vectoriales (formas, pluma e importación de SVG estáticos),
  cada objeto en su propia capa.
- Proyecto propio `.irudi` que conserva capas y objetos; exportación a PNG,
  JPG y WebP con calidad elegible.
- Copias de recuperación automáticas en disco y recuperación desde Inicio.
- Límites: 10 megapíxeles por lienzo y 32 megapíxeles sumando capas. Sin PSD,
  CMYK ni perfiles ICC.

La guía completa de uso está en [LEEME.txt](LEEME.txt).

## Compilar desde el código

La interfaz lista para abrir en Chrome o Edge es `IRUDI-Studio.html`; el
escritorio de Windows integra ese mismo código en una ventana Tauri 2.

Con Rust estable, Python 3 y las herramientas de compilación de Visual Studio
para escritorio C++ en Windows x64, desde la raíz del repositorio:

```text
rustup target add wasm32-unknown-unknown
cargo test
python generar.py
cd desktop
cargo build --locked --release
```

El ejecutable estará en `desktop/target/release/irudi-studio.exe`. El detalle
de la compilación cruzada desde Linux y del instalador NSIS está en
[COMPILAR.txt](COMPILAR.txt).

## Estructura

```text
src/            Motor de composición, efectos y geometría (Rust/WebAssembly)
desktop/        Ventana Tauri, guardado, recuperación e iconos
web/            Interfaz empaquetada para el escritorio
*.js, estilo.css  Interfaz del editor
generar.py      Construye IRUDI-Studio.html y web/index.html
instalar.nsi    Instalación por usuario, accesos, asociación y desinstalación
release/        LEEME y avisos de licencias de terceros del instalador
```

## Licencia

IRUDI Studio se publica bajo la licencia **GPL-3.0**; el texto completo está
en [LICENSE](LICENSE). Los componentes de terceros conservan sus licencias,
recogidas en [release/AVISOS.txt](release/AVISOS.txt).
