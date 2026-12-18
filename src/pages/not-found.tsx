import { Link } from "wouter";

export default function NotFound() {
  return (
    <div
      className="min-h-screen w-full flex items-center justify-center px-6"
      style={{ background: "#0a1220", color: "#fff", fontFamily: "'Inter', system-ui, sans-serif" }}
    >
      <div className="text-center" style={{ maxWidth: 460 }}>
        <p style={{ fontSize: 12, letterSpacing: ".18em", textTransform: "uppercase", color: "#dcbd82" }}>
          Erro 404
        </p>
        <h1 style={{ fontFamily: "'Newsreader', Georgia, serif", fontSize: 38, fontWeight: 500, margin: "14px 0 12px" }}>
          Página não encontrada
        </h1>
        <p style={{ fontSize: 15, lineHeight: 1.7, color: "rgba(255,255,255,.65)" }}>
          O endereço pode ter mudado ou não existe mais.
        </p>
        <Link
          href="/"
          style={{
            display: "inline-block", marginTop: 28, padding: "13px 26px", borderRadius: 2,
            background: "#c2a15c", color: "#1a1305", fontSize: 13.5, fontWeight: 600,
          }}
        >
          Voltar para a página inicial
        </Link>
      </div>
    </div>
  );
}
