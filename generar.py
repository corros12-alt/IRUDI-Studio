from pathlib import Path
import base64, subprocess
subprocess.run(['cargo','build','--release','--target','wasm32-unknown-unknown'],check=True)
data=Path('target/wasm32-unknown-unknown/release/irudi.wasm').read_bytes()
Path('IRUDI-Studio.html').write_text(Path('editor.html').read_text(encoding='utf8').replace('UI_CSS',Path('estilo.css').read_text(encoding='utf8')).replace('UI_JS',Path('interfaz.js').read_text(encoding='utf8')).replace('OPERACIONES',Path('operaciones.js').read_text(encoding='utf8')).replace('RETOQUE',Path('retoque.js').read_text(encoding='utf8')).replace('CAPAS_JS',Path('capas.js').read_text(encoding='utf8')).replace('FOTO_JS',Path('foto.js').read_text(encoding='utf8')).replace('FILTROS_JS',Path('filtros.js').read_text(encoding='utf8')).replace('VECTOR_JS',Path('vectores.js').read_text(encoding='utf8')).replace('ENTORNO_JS',Path('entorno.js').read_text(encoding='utf8')).replace('NATIVO_JS',Path('nativo.js').read_text(encoding='utf8')).replace('WASM_DATA',base64.b64encode(data).decode()),encoding='utf8')

Path('web').mkdir(exist_ok=True)
Path('web/index.html').write_bytes(Path('IRUDI-Studio.html').read_bytes())
