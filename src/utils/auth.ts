// Acesso às áreas de demonstração (/dashboard e /interno).
// Usuário e senha são conferidos no servidor (api/login.ts), a partir de
// variáveis de ambiente — não ficam no código nem no navegador.
// O que fica na sessão é só a marcação de que o login passou: serve para
// reservar uma demonstração com dados fictícios, não para proteger dado real.

const SESSION_KEY = "dtf_auth";
const ROLE_KEY = "dtf_role";

export type UserRole = "cliente" | "interno";
export type LoginResult = UserRole | "invalido" | "indisponivel";

export async function login(user: string, pass: string): Promise<LoginResult> {
  try {
    const resp = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usuario: user, senha: pass }),
    });
    if (resp.status === 401) return "invalido";
    if (!resp.ok) return "indisponivel";

    const { role } = await resp.json();
    if (role !== "cliente" && role !== "interno") return "indisponivel";

    sessionStorage.setItem(SESSION_KEY, "1");
    sessionStorage.setItem(ROLE_KEY, role);
    return role;
  } catch {
    return "indisponivel";
  }
}

export function logout(): void {
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(ROLE_KEY);
}

export function isAuthenticated(): boolean {
  return sessionStorage.getItem(SESSION_KEY) === "1";
}

export function getRole(): UserRole | null {
  const r = sessionStorage.getItem(ROLE_KEY);
  if (r === "cliente" || r === "interno") return r;
  return null;
}

export function isInterno(): boolean {
  return getRole() === "interno";
}
