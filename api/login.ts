import { createHash, timingSafeEqual } from "node:crypto";

// Vercel Serverless Function — POST /api/login
// Confere usuário e senha das áreas de demonstração (/dashboard e /interno).
//
// As credenciais ficam somente nas variáveis de ambiente do Vercel
// (Settings → Environment Variables), nunca no código nem no navegador:
//   DEMO_CLIENTE_USUARIO / DEMO_CLIENTE_SENHA   área do cliente (/dashboard)
//   DEMO_INTERNO_USUARIO / DEMO_INTERNO_SENHA   área interna (/interno)
// Um perfil sem as duas variáveis preenchidas fica sem acesso.
//
// Atenção: este login apenas reserva uma demonstração com dados fictícios.
// As telas vão no JavaScript público do site, então não coloque dados reais
// de cliente atrás dele — para isso é preciso autenticação de verdade.

type Role = "cliente" | "interno";

const PERFIS: { role: Role; usuario: string; senha: string }[] = [
  { role: "cliente", usuario: "DEMO_CLIENTE_USUARIO", senha: "DEMO_CLIENTE_SENHA" },
  { role: "interno", usuario: "DEMO_INTERNO_USUARIO", senha: "DEMO_INTERNO_SENHA" },
];

// Compara em tempo constante, sem revelar tamanho nem posição do erro.
function igual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function conferir(
  usuario: string,
  senha: string,
  env: Record<string, string | undefined>,
): Role | "invalido" | "indisponivel" {
  const configurados = PERFIS.filter((p) => env[p.usuario] && env[p.senha]);
  if (configurados.length === 0) return "indisponivel";

  let encontrado: Role | null = null;
  for (const p of configurados) {
    const okUsuario = igual(usuario, env[p.usuario] as string);
    const okSenha = igual(senha, env[p.senha] as string);
    if (okUsuario && okSenha && !encontrado) encontrado = p.role;
  }
  return encontrado ?? "invalido";
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  let body: any = {};
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  } catch {
    return res.status(400).json({ error: "Requisição inválida." });
  }

  const usuario = typeof body.usuario === "string" ? body.usuario.trim().slice(0, 200) : "";
  const senha = typeof body.senha === "string" ? body.senha.slice(0, 200) : "";

  const resultado = conferir(usuario, senha, process.env);

  if (resultado === "indisponivel") {
    console.error("Login de demonstração sem credenciais configuradas (DEMO_*_USUARIO / DEMO_*_SENHA).");
    return res.status(503).json({ error: "Acesso indisponível." });
  }

  if (resultado === "invalido") {
    await esperar(600); // encarece tentativas em sequência
    return res.status(401).json({ error: "Usuário ou senha incorretos." });
  }

  return res.status(200).json({ role: resultado });
}
