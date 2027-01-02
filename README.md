# RAGLO Tops
Camera page that reads clothing tags on the phone and shows what the piece usually resells for. Live: https://ridiezel.github.io/RAGLO/

- `prices.json`: the price database. `scripts/refresh.mjs` rebuilds it from Mustgo's open data plus `scripts/extras.json`.
- `estimates.json`: rough used ranges for tops with no sold price, built from prices.json by `node scripts/estimates.mjs` (rerun after any price or brand change). Hidden-brand check: 86% land between half and double. Rough ranges never set off a gem alert.
- `matcher.js`: turns words into a brand and a price. `reader.js`: reads words, in the background. `app.js`: the page. It keeps the sharpest recent pictures and runs two word readers when the phone has the cores for it. Tags that read clearly but match no known brand show "Probably common". `sw.js`: offline use.
- `scripts/brands.txt`: the brand list, most valuable groups first. The groups are judgement calls, not prices. Run `node scripts/brands.mjs` after editing it to rebuild `brands.json`.
- `style.css`, `fonts/`, `icon.png`: the look (white, black, red stitching, price tags; full-screen camera while scanning). Tag colors follow the verdict. Lettering is Sofia Sans (SIL OFL), kept in the repository so it works offline.
- `models/`: PaddleOCR PP-OCRv4 (Apache 2.0), and `logo-3.onnx`, a small picture-logo spotter trained for RAGLO on computer-made practice images (56 brands, listed in `logos-3.txt`). `top-3.onnx` looks at the whole top: type, color, pattern and a 512-number fingerprint. It is TinyCLIP (MIT) trained further on the Clothing dataset (CC0), Open Images (CC BY) and the Clothing Dataset for Second-Hand Fashion (Zenodo 13788681, CC BY 4.0). `vendor/`: ONNX Runtime Web (MIT).
- `eye.js`: puts several looks at a top together, finds the priced piece it resembles most (`looks.json`, made from the descriptions in `scripts/looks.txt`), knows some pieces by sight from real photos (`known.json`: a fingerprint, the photographer and a link for each; the photos are CC BY 2.0 from Flickr through Open Images) and recognizes tops you saved on the phone.

Prices: [Mustgo](https://getmustgo.com/index) and [Closo Research](https://closo.co/tools/closo/research/downloads), CC BY 4.0, trimmed to tops and jackets. A few figures from EasyFlip, Underpriced and FlipTip are linked on the page.
