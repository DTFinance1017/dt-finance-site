// Roda depois do "vite build".
// 1) Gera um HTML por página pública (dist/<rota>/index.html) já com título,
//    descrição e endereço canônico próprios, para buscadores e redes sociais
//    que não executam JavaScript.
// 2) Gera o sitemap.xml a partir da mesma lista (src/config/seo.json).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const seo = JSON.parse(readFileSync(join(raiz, "src/config/seo.json"), "utf8"));
const base = readFileSync(join(raiz, "dist/index.html"), "utf8");

const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function trocar(html, regex, valor) {
  if (!regex.test(html)) throw new Error(`pos-build: trecho não encontrado em index.html: ${regex}`);
  return html.replace(regex, (_m, antes, depois) => antes + valor + depois);
}

for (const p of seo.paginas) {
  if (p.rota === "/") continue;
  const url = seo.siteUrl + p.rota;
  const t = esc(p.titulo);
  const d = esc(p.descricao);
  let html = base;
  html = trocar(html, /(<title>)[^<]*(<\/title>)/, t);
  html = trocar(html, /(<meta name="description" content=")[^"]*(")/, d);
  html = trocar(html, /(<link rel="canonical" href=")[^"]*(")/, url);
  html = trocar(html, /(<meta property="og:title" content=")[^"]*(")/, t);
  html = trocar(html, /(<meta property="og:description" content=")[^"]*(")/, d);
  html = trocar(html, /(<meta property="og:url" content=")[^"]*(")/, url);
  html = trocar(html, /(<meta name="twitter:title" content=")[^"]*(")/, t);
  html = trocar(html, /(<meta name="twitter:description" content=")[^"]*(")/, d);
  const pasta = join(raiz, "dist", p.rota);
  mkdirSync(pasta, { recursive: true });
  writeFileSync(join(pasta, "index.html"), html);
}

const hoje = new Date().toISOString().slice(0, 10);
const urls = seo.paginas
  .map(
    (p) =>
      `  <url>\n    <loc>${seo.siteUrl}${p.rota === "/" ? "/" : p.rota}</loc>\n    <lastmod>${hoje}</lastmod>\n    <priority>${p.prioridade}</priority>\n  </url>`,
  )
  .join("\n");
writeFileSync(
  join(raiz, "dist/sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
);
console.log(`pos-build: ${seo.paginas.length - 1} páginas com HTML próprio e sitemap com ${seo.paginas.length} endereços.`);
