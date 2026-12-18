import { useState } from "react";
import { lerEscolha, medicaoConfigurada, registrarEscolha } from "@/utils/analytics";

// Aviso de cookies de medição. Só aparece quando há Google Analytics
// configurado e o visitante ainda não escolheu.
export function AvisoCookies() {
  const [visivel, setVisivel] = useState(() => medicaoConfigurada() && lerEscolha() === null);
  if (!visivel) return null;

  const escolher = (escolha: "aceito" | "recusado") => {
    registrarEscolha(escolha);
    setVisivel(false);
  };

  const botao = {
    fontFamily: "inherit", fontSize: 13, fontWeight: 600, padding: "9px 18px",
    borderRadius: 2, cursor: "pointer",
  } as const;

  return (
    <div
      role="region"
      aria-label="Aviso de cookies"
      style={{
        position: "fixed", left: 16, bottom: 16, zIndex: 950, maxWidth: 420,
        width: "calc(100% - 32px)", background: "#0a1220", color: "#fff",
        border: "1px solid rgba(255,255,255,0.14)", borderRadius: 4,
        padding: "16px 18px", boxShadow: "0 12px 34px rgba(0,0,0,0.35)",
        fontFamily: "'Inter', system-ui, sans-serif",
      }}
    >
      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: "rgba(255,255,255,0.78)" }}>
        Usamos cookies de medição para entender como o site é usado e melhorá-lo. Você pode
        aceitar ou recusar.
      </p>
      <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
        <button type="button" onClick={() => escolher("aceito")} style={{ ...botao, background: "#c2a15c", color: "#1a1305", border: "none" }}>
          Aceitar
        </button>
        <button type="button" onClick={() => escolher("recusado")} style={{ ...botao, background: "transparent", color: "#fff", border: "1px solid rgba(255,255,255,0.3)" }}>
          Recusar
        </button>
      </div>
    </div>
  );
}
