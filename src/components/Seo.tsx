import { useEffect } from "react";
import { useLocation } from "wouter";
import seo from "@/config/seo.json";
import { paginaVista } from "@/utils/analytics";

const PRIVADAS = ["/login", "/cliente", "/dashboard", "/interno"];

function meta(seletor: string, atributo: string, valor: string) {
  document.head.querySelector(seletor)?.setAttribute(atributo, valor);
}

// Ajusta título, descrição, endereço canônico e indexação a cada troca de
// página (os textos ficam em src/config/seo.json) e registra a página vista.
export function Seo() {
  const [caminho] = useLocation();

  useEffect(() => {
    const rota = caminho.replace(/\/+$/, "") || "/";
    const pagina = seo.paginas.find((p) => p.rota === rota);
    const privada = PRIVADAS.some((p) => rota === p || rota.startsWith(p + "/"));

    const titulo = pagina?.titulo ?? (privada ? "Acesso à plataforma | DT Finance" : "Página não encontrada | DT Finance");
    const descricao = pagina?.descricao ?? seo.paginas[0].descricao;
    const url = seo.siteUrl + (pagina && rota !== "/" ? rota : pagina ? "/" : rota);

    document.title = titulo;
    meta('meta[name="description"]', "content", descricao);
    meta('link[rel="canonical"]', "href", url);
    meta('meta[property="og:title"]', "content", titulo);
    meta('meta[property="og:description"]', "content", descricao);
    meta('meta[property="og:url"]', "content", url);
    meta('meta[name="twitter:title"]', "content", titulo);
    meta('meta[name="twitter:description"]', "content", descricao);
    meta('meta[name="robots"]', "content", pagina ? "index, follow" : "noindex, nofollow");

    paginaVista();
  }, [caminho]);

  return null;
}
