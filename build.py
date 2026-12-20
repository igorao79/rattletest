"""Create the offline browser build using the Rust-compatible Rattle source."""
from pathlib import Path
import re, base64, tempfile, subprocess
root = Path(__file__).resolve().parent
source = (root / 'src/lib.rt').read_text()
assert source.startswith('#![dialect(Rust)]')
rs = source.split('\n',1)[1].replace('pub fn ', '#[no_mangle]\npub extern "C" fn ')
with tempfile.TemporaryDirectory() as folder:
    wasm = Path(folder) / 'life.wasm'
    subprocess.run(['rustc','--edition=2021','--crate-type=cdylib','--target=wasm32-unknown-unknown','-C','opt-level=3','-C','strip=symbols','-o',str(wasm),'-'],input=rs.encode(),check=True)
    data = base64.b64encode(wasm.read_bytes()).decode()
html = (root / 'src/layout.html').read_text()
for item in ['style.css', 'world.js', 'lens.js', 'lab.js']:
    html = html.replace('@@'+item+'@@', (root / 'src' / item).read_text())
(root/'GENESIS.html').write_text(html.replace('@@wasm@@', data))
