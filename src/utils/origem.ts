// Origem do visitante: de onde ele chegou ao site.
// Na primeira página da sessão guarda os parâmetros da campanha (UTM), se o
// clique veio de anúncio, o site de referência e a página de entrada. Esses
// dados seguem junto com o formulário de contato, para saber qual canal
// trouxe cada lead. Fica em sessionStorage: some ao fechar a aba.

const KEY = "dtf_origem";
const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;

export type Origem = Partial<
  Record<(typeof UTM)[number] | "clique" | "referrer" | "pagina_entrada" | "pagina_envio", string>
>;

export function registrarOrigem(): void {
  try {
    if (sessionStorage.getItem(KEY)) return;

    const qs = new URLSearchParams(window.location.search);
    const origem: Origem = {};

    for (const nome of UTM) {
      const valor = qs.get(nome);
      if (valor) origem[nome] = valor.slice(0, 150);
    }

    // Guarda só o tipo do anúncio, não o identificador do clique.
    if (qs.has("gclid") || qs.has("gbraid") || qs.has("wbraid")) origem.clique = "google_ads";
    else if (qs.has("fbclid")) origem.clique = "meta_ads";

    if (document.referrer) {
      try {
        const ref = new URL(document.referrer);
        if (ref.host !== window.location.host) origem.referrer = (ref.origin + ref.pathname).slice(0, 300);
      } catch {
        /* referrer malformado: ignora */
      }
    }

    origem.pagina_entrada = window.location.pathname.slice(0, 200);
    sessionStorage.setItem(KEY, JSON.stringify(origem));
  } catch {
    /* armazenamento bloqueado: o formulário segue sem a origem */
  }
}

export function lerOrigem(): Origem {
  let origem: Origem = {};
  try {
    origem = JSON.parse(sessionStorage.getItem(KEY) || "{}") || {};
  } catch {
    /* ignora */
  }
  return { ...origem, pagina_envio: window.location.pathname.slice(0, 200) };
}
