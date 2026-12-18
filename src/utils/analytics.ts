// Medição do site (Google Analytics 4).
// Só funciona quando há um ID de medição (G-XXXXXXX) em src/config/seo.json
// ("ga4Id") ou na variável VITE_GA4_ID. Sem ID, nada é carregado.
// O script do Google só é baixado depois que o visitante aceita os cookies
// de medição no aviso do rodapé; a escolha fica guardada no navegador.

import seo from "@/config/seo.json";

const ID: string = (import.meta.env.VITE_GA4_ID as string | undefined) || seo.ga4Id || "";
const CHAVE = "dtf_cookies";

type Escolha = "aceito" | "recusado" | null;
let carregado = false;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export const medicaoConfigurada = (): boolean => ID !== "";

export function lerEscolha(): Escolha {
  try {
    const v = localStorage.getItem(CHAVE);
    return v === "aceito" || v === "recusado" ? v : null;
  } catch {
    return null;
  }
}

function carregar(): void {
  if (carregado || !ID) return;
  carregado = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("js", new Date());
  // Sem sinais de publicidade; a página vista é enviada pelo próprio site a cada rota.
  window.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  window.gtag("config", ID, { send_page_view: false });

  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ID)}`;
  document.head.appendChild(s);

  paginaVista();
}

export function registrarEscolha(escolha: "aceito" | "recusado"): void {
  try {
    localStorage.setItem(CHAVE, escolha);
  } catch {
    /* segue sem guardar */
  }
  if (escolha === "aceito") carregar();
}

export function evento(nome: string, dados: Record<string, string | number> = {}): void {
  if (carregado && window.gtag) window.gtag("event", nome, dados);
}

export function paginaVista(): void {
  evento("page_view", {
    page_path: window.location.pathname,
    page_location: window.location.href,
    page_title: document.title,
  });
}

// Chamado uma vez na abertura do site.
export function iniciarMedicao(): void {
  if (!ID) return;
  if (lerEscolha() === "aceito") carregar();

  // Todo clique em link do WhatsApp vira evento, em qualquer página.
  document.addEventListener(
    "click",
    (e) => {
      const link = (e.target as Element | null)?.closest?.('a[href*="wa.me"]');
      if (link) evento("clique_whatsapp", { pagina: window.location.pathname });
    },
    { capture: true },
  );
}
