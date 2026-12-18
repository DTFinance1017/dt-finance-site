import { Resend } from "resend";
import { createClient } from "@supabase/supabase-js";

// Vercel Serverless Function — POST /api/contato
// Recebe o lead do formulário, salva no Supabase (se configurado) e envia
// e-mail via Resend. O contato é aceito quando pelo menos um dos dois
// registros funciona; se nenhum funcionar, responde erro e deixa no log.
//
// Variáveis de ambiente (Vercel → Settings → Environment Variables):
//   RESEND_API_KEY              chave da API do Resend (necessária para o e-mail)
//   RESEND_FROM                 (opcional) remetente verificado. Ex.: "DT Finance <contato@dtfinance.com.br>"
//   CONTATO_TO                  (opcional) destino dos leads. Default: contato@dtfinance.com.br
//   SUPABASE_URL                (opcional) URL do projeto Supabase
//   SUPABASE_SERVICE_ROLE_KEY   (opcional) service role key (server-side)
//   SUPABASE_TABLE              (opcional) tabela de leads. Default: leads
//
// Colunas gravadas na tabela: nome, email, whatsapp, empresa, faturamento,
// dor, source e, quando existirem, as de origem: utm_source, utm_medium,
// utm_campaign, utm_term, utm_content, clique, referrer, pagina_entrada,
// pagina_envio. Se a tabela ainda não tiver as colunas de origem, o lead é
// gravado só com os campos básicos.

const LIMITE = { nome: 120, email: 160, whatsapp: 30, empresa: 160, faturamento: 60, dor: 120 };

const ORIGEM_CAMPOS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "clique",
  "referrer",
  "pagina_entrada",
  "pagina_envio",
] as const;

const EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/;

// Só texto, sem quebras de linha nem caracteres de controle, com tamanho máximo.
function texto(valor: unknown, max: number): string {
  if (typeof valor !== "string") return "";
  return valor.replace(/[\u0000-\u001F\u007F]+/g, " ").trim().slice(0, max);
}

export function escaparHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface Lead {
  nome: string;
  email: string;
  whatsapp: string;
  empresa: string;
  faturamento: string;
  dor: string;
  source: "diagnostico" | "checklist";
  origem: Record<string, string>;
}

// Valida e limpa o que chegou do formulário. Devolve o erro em texto ou o lead pronto.
export function normalizar(body: any): { erro: string } | { lead: Lead } {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { erro: "Requisição inválida." };

  const nome = texto(body.nome, LIMITE.nome);
  const email = texto(body.email, LIMITE.email).toLowerCase();
  if (!nome || !email) return { erro: "Nome e e-mail são obrigatórios." };
  if (!EMAIL_RE.test(email)) return { erro: "E-mail inválido." };

  const origem: Record<string, string> = {};
  if (body.origem && typeof body.origem === "object" && !Array.isArray(body.origem)) {
    for (const campo of ORIGEM_CAMPOS) {
      const v = texto(body.origem[campo], 300);
      if (v) origem[campo] = v;
    }
  }

  return {
    lead: {
      nome,
      email,
      whatsapp: texto(body.whatsapp, LIMITE.whatsapp),
      empresa: texto(body.empresa, LIMITE.empresa),
      faturamento: texto(body.faturamento, LIMITE.faturamento),
      dor: texto(body.dor, LIMITE.dor),
      source: body.source === "checklist" ? "checklist" : "diagnostico",
      origem,
    },
  };
}

export function montarEmail(lead: Lead): { subject: string; html: string } {
  const tipo = lead.source === "checklist" ? "Lista de documentos" : "Diagnóstico";
  const o = lead.origem;

  const linha = (rotulo: string, valor: string) =>
    `<tr><td style="padding:6px 12px;color:#5B6470;font-size:13px">${rotulo}</td>` +
    `<td style="padding:6px 12px;color:#0D1F3C;font-size:14px;font-weight:600">${escaparHtml(valor) || "—"}</td></tr>`;

  const campanha = [o.utm_source, o.utm_medium, o.utm_campaign].filter(Boolean).join(" / ");
  const anuncio = o.clique === "google_ads" ? "Google Ads" : o.clique === "meta_ads" ? "Meta Ads" : "";

  const linhasOrigem = [
    campanha && linha("Campanha", campanha),
    (o.utm_term || o.utm_content) && linha("Termo / anúncio", [o.utm_term, o.utm_content].filter(Boolean).join(" / ")),
    anuncio && linha("Clique pago", anuncio),
    o.referrer && linha("Veio de", o.referrer),
    o.pagina_entrada && linha("Página de entrada", o.pagina_entrada),
    o.pagina_envio && linha("Página do envio", o.pagina_envio),
  ]
    .filter(Boolean)
    .join("\n          ");

  const html = `
      <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto">
        <h2 style="color:#0D1F3C">Novo lead — ${tipo}</h2>
        <table style="width:100%;border-collapse:collapse;background:#F7F4EE;border-radius:8px;overflow:hidden">
          ${linha("Nome", lead.nome)}
          ${linha("E-mail", lead.email)}
          ${linha("WhatsApp", lead.whatsapp)}
          ${linha("Empresa", lead.empresa)}
          ${linha("Faturamento", lead.faturamento)}
          ${linha("Principal dor", lead.dor)}
          ${linha("Formulário", tipo)}
          ${linhasOrigem}
        </table>
        <p style="color:#9aa3ad;font-size:12px;margin-top:16px">Enviado automaticamente pelo site dtfinance.com.br</p>
      </div>`;

  return { subject: `Novo lead (${tipo}) — ${lead.empresa || lead.nome}`, html };
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    let body: any;
    try {
      body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    } catch {
      return res.status(400).json({ error: "Requisição inválida." });
    }
    if (JSON.stringify(body).length > 8000) {
      return res.status(413).json({ error: "Requisição grande demais." });
    }

    const resultado = normalizar(body);
    if ("erro" in resultado) return res.status(400).json({ error: resultado.erro });
    const { lead } = resultado;

    // 1) Salva no Supabase (se configurado)
    let salvo = false;
    const supaUrl = process.env.SUPABASE_URL;
    const supaKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (supaUrl && supaKey) {
      try {
        const supabase = createClient(supaUrl, supaKey);
        const table = process.env.SUPABASE_TABLE || "leads";
        const { origem, ...basico } = lead;

        let { error } = await supabase.from(table).insert([{ ...basico, ...origem }]);
        if (error && Object.keys(origem).length > 0) {
          // Tabela sem as colunas de origem: não perde o lead por isso.
          console.error("Supabase insert com origem falhou, tentando só os campos básicos:", error.message);
          ({ error } = await supabase.from(table).insert([basico]));
        }
        if (error) console.error("Supabase insert error:", error.message);
        else salvo = true;
      } catch (e) {
        console.error("Supabase exception:", e);
      }
    }

    // 2) Envia o e-mail via Resend
    let enviado = false;
    const resendKey = process.env.RESEND_API_KEY;
    if (!resendKey) {
      console.error("RESEND_API_KEY não configurada: o lead não foi enviado por e-mail.");
    } else {
      try {
        const resend = new Resend(resendKey);
        const { subject, html } = montarEmail(lead);
        const { error: mailError } = await resend.emails.send({
          from: process.env.RESEND_FROM || "DT Finance <contato@dtfinance.com.br>",
          to: [process.env.CONTATO_TO || "contato@dtfinance.com.br"],
          replyTo: lead.email,
          subject,
          html,
        });
        if (mailError) console.error("Resend error:", mailError);
        else enviado = true;
      } catch (e) {
        console.error("Resend exception:", e);
      }
    }

    if (!salvo && !enviado) {
      console.error("Lead NÃO registrado em nenhum canal (Supabase e e-mail falharam ou não estão configurados).");
      return res.status(502).json({ error: "Não foi possível registrar o contato." });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("Erro /api/contato:", err);
    return res.status(500).json({ error: "Erro interno." });
  }
}
