import { copyFileSync, mkdirSync } from "node:fs";
const output = "public/ocr";
mkdirSync(output, { recursive: true });
const copy = (path, name = path.split("/").pop()) =>
  copyFileSync("node_modules/" + path, output + "/" + name);
copy("tesseract.js/dist/worker.min.js");
copy("tesseract.js-core/tesseract-core-lstm.wasm.js");
copy("@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz");
