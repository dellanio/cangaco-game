"""WebP lossless para a página autônoma; requer Pillow já instalado no ambiente de arte."""
import io
import sys
from PIL import Image

source = Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA")
output = io.BytesIO()
source.save(output, format="WEBP", lossless=True, exact=True, method=6)
encoded = output.getvalue()
restored = Image.open(io.BytesIO(encoded)).convert("RGBA")
if restored.size != source.size or restored.tobytes() != source.tobytes():
    raise ValueError("Compressão alterou dimensões ou pixels RGBA")
sys.stdout.buffer.write(encoded)
