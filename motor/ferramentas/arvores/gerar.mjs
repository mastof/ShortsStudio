// Gera as árvores assadas do motor com @casmo/tree.js (MIT, https://github.com/casmo/tree.js).
// A biblioteca só desenha com WebGPURenderer, então abrimos um Chromium headless com WebGPU (Playwright global
// do PC), criamos cada árvore lá e exportamos o "Baked Tree" (.glb com MeshStandardMaterial), que o motor
// carrega no WebGL comum com GLTFLoader. Saída: motor/public/arvores/*.glb + indice.json + LICENSE-tree.js.txt
//   node gerar.mjs            (todas)
//   node gerar.mjs --teste    (só uma, para conferir o caminho)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SAIDA = path.resolve(AQUI, "../../public/arvores");
const teste = process.argv.includes("--teste");

// Playwright instalado globalmente (npm root -g)
const raizGlobal = execSync("npm root -g").toString().trim();
const { chromium } = createRequire(path.join(raizGlobal, "x.js"))("playwright");

// 6 espécies (nome no pacote -> id curto do motor), 3 estilos, 4 estações (Season 0 = início da primavera)
const ESPECIES = { oak: "carvalho", birch: "betula", maple: "bordo", cherry: "cerejeira", pine: "pinheiro", mahogany: "mogno" };
const ESTILOS = { "low-poly": "lowpoly", stylized: "stylized", painterly: "painterly" };
const ESTACOES = { primavera: 0.14, verao: 0.4, outono: 0.68, inverno: 0.9 };

// servidor estático mínimo da pasta da ferramenta (a página usa import map para o node_modules)
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ktx2": "application/octet-stream" };
const servidor = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const arq = path.join(AQUI, u === "/" ? "pagina.html" : u);
  if (!arq.startsWith(AQUI) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TIPOS[path.extname(arq)] || "application/octet-stream" });
  fs.createReadStream(arq).pipe(res);
});
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const porta = servidor.address().port;

const navegador = await chromium.launch({ headless: true, args: ["--enable-unsafe-webgpu", "--enable-features=Vulkan,WebGPU", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const pag = await navegador.newPage();
pag.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log("[página]", m.text().slice(0, 300)); });
pag.on("pageerror", (e) => console.log("[erro na página]", e.message));
await pag.goto(`http://127.0.0.1:${porta}/`);
await pag.waitForFunction(() => window.pronto === true, null, { timeout: 120000 });
console.log("renderer:", await pag.evaluate(() => window.backend));

fs.mkdirSync(SAIDA, { recursive: true });
const indice = { fonte: "@casmo/tree.js 0.9.0 (MIT) — Baked Trees", estacoes: ESTACOES, especies: {}, arquivos: [] };
let total = 0;
for (const [esp, idEsp] of Object.entries(ESPECIES)) {
  indice.especies[idEsp] = { pacote: esp };
  for (const [estilo, idEst] of Object.entries(ESTILOS)) {
    for (const [est, season] of Object.entries(ESTACOES)) {
      const nome = `${idEsp}-${idEst}-${est}.glb`;
      const b64 = await pag.evaluate((o) => window.gerar(o), { estilo, especie: esp, semente: 7, season });
      const buf = Buffer.from(b64, "base64");
      fs.writeFileSync(path.join(SAIDA, nome), buf);
      total += buf.length;
      indice.arquivos.push({ arquivo: nome, especie: idEsp, estilo: idEst, estacao: est, bytes: buf.length });
      console.log(nome, (buf.length / 1024).toFixed(0) + " kB");
      if (teste) break;
    }
  }
  if (teste) break;
}
fs.writeFileSync(path.join(SAIDA, "indice.json"), JSON.stringify(indice, null, 1));
fs.copyFileSync(path.join(AQUI, "node_modules/@casmo/tree.js/LICENSE"), path.join(SAIDA, "LICENSE-tree.js.txt"));
console.log(`${indice.arquivos.length} árvores, ${(total / 1024 / 1024).toFixed(2)} MB em ${SAIDA}`);
await navegador.close();
servidor.close();
