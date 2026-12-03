// ── Vip.tsx ──────────────────────────────────────────────────────────────────
// (02/12) Rota do "link de acesso" entregue em checkouts externos (Wiapy, etc.):
// quem acessa /vip/<codigo> ganha o PRO vitalício ao se cadastrar/logar.
// Sem conta: salva o código no localStorage e manda pro cadastro.
// Com conta: chama a RPC ativar_cupom_vitalicio e vai pro app.
// A RPC já lida com "já era PRO" e com código inválido/esgotado.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { Crown, Spinner } from "@phosphor-icons/react";

const CHAVE = "doonly_cupom_vitalicio";

export function salvarCupomVitalicio(codigo: string) {
  try { localStorage.setItem(CHAVE, codigo.trim().toLowerCase()); } catch { /* sem localStorage: segue */ }
}

/** Aplica o cupom salvo (se houver) depois de login/cadastro. Silencioso. Retorna true se ativou PRO agora. */
export async function aplicarCupomSalvo(): Promise<boolean> {
  let codigo: string | null = null;
  try { codigo = localStorage.getItem(CHAVE); } catch { return false; }
  if (!codigo) return false;
  try {
    const { data } = await supabase.rpc("ativar_cupom_vitalicio", { p_codigo: codigo, p_origem: "web" });
    // Limpa sempre que a chamada retorna — sucesso ou código inválido não devem repetir.
    try { localStorage.removeItem(CHAVE); } catch { /* sem localStorage */ }
    const r = data as { ok?: boolean; ja_era_pro?: boolean } | null;
    return !!(r && r.ok && !r.ja_era_pro);
  } catch { return false; }
}

export default function Vip() {
  const { codigo = "" } = useParams<{ codigo: string }>();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"carregando" | "ok" | "ja-era" | "sem-conta" | "invalido" | "esgotado" | "erro">("carregando");

  useEffect(() => {
    if (!codigo) { setStatus("invalido"); return; }
    salvarCupomVitalicio(codigo);
    let cancelado = false;
    (async () => {
      const { data: sessao } = await supabase.auth.getSession();
      if (cancelado) return;
      // Sem sessão: manda pro cadastro, o link fica salvo e o Auth aplica no final
      if (!sessao?.session) { setStatus("sem-conta"); setTimeout(() => navigate("/cadastro"), 1600); return; }
      try {
        const { data, error } = await supabase.rpc("ativar_cupom_vitalicio", { p_codigo: codigo, p_origem: "web" });
        if (cancelado) return;
        if (error) { setStatus("erro"); return; }
        const r = data as { ok?: boolean; erro?: string; ja_era_pro?: boolean } | null;
        if (r?.ok && r.ja_era_pro) { setStatus("ja-era"); try { localStorage.removeItem(CHAVE); } catch { /* sem localStorage */ } setTimeout(() => navigate("/inicio"), 1600); return; }
        if (r?.ok) { setStatus("ok"); try { localStorage.removeItem(CHAVE); } catch { /* sem localStorage */ } setTimeout(() => navigate("/inicio"), 2000); return; }
        if (r?.erro === "cupom_esgotado") { setStatus("esgotado"); return; }
        setStatus("invalido");
      } catch { if (!cancelado) setStatus("erro"); }
    })();
    return () => { cancelado = true; };
  }, [codigo, navigate]);

  const textos: Record<typeof status, { titulo: string; sub: string }> = {
    "carregando": { titulo: "Ativando seu acesso…", sub: "Só um instante." },
    "ok":         { titulo: "PRO vitalício ativado!", sub: "Tudo liberado, pra sempre. Levando você pro app…" },
    "ja-era":     { titulo: "Você já é PRO 👑", sub: "Não precisava do cupom. Levando você pro app…" },
    "sem-conta":  { titulo: "Crie sua conta pra ativar", sub: "Levando você pro cadastro. O acesso é liberado na hora." },
    "invalido":   { titulo: "Link inválido", sub: "Esse código não existe ou foi desativado. Se comprou agora, fale com o suporte." },
    "esgotado":   { titulo: "Link esgotado", sub: "Esse código atingiu o limite de usos. Fale com o suporte pra receber um novo." },
    "erro":       { titulo: "Não conseguimos ativar agora", sub: "Confira sua conexão e tente de novo." },
  };
  const { titulo, sub } = textos[status];

  return (
    <div style={{ minHeight: "100dvh", display: "grid", placeItems: "center", background: "linear-gradient(180deg, #22130E 0%, #3A1F15 100%)", color: "#fff", padding: 24, fontFamily: "Poppins, system-ui, sans-serif" }}>
      <div style={{ textAlign: "center", maxWidth: 420 }}>
        <div style={{ width: 72, height: 72, margin: "0 auto 20px", borderRadius: 36, background: "linear-gradient(135deg, #FFD36E, #F2A50C)", display: "grid", placeItems: "center", boxShadow: "0 12px 36px -10px rgba(242, 165, 12, .55)" }}>
          {status === "carregando" ? <Spinner size={34} weight="bold" color="#22130E" style={{ animation: "spin 1s linear infinite" }} /> : <Crown size={34} weight="fill" color="#22130E" />}
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: "0 0 10px", lineHeight: 1.2 }}>{titulo}</h1>
        <p style={{ fontSize: 15, opacity: .8, margin: 0, lineHeight: 1.5 }}>{sub}</p>
        {(status === "invalido" || status === "esgotado" || status === "erro") && (
          <a href="/inicio" style={{ display: "inline-block", marginTop: 20, padding: "10px 18px", borderRadius: 999, background: "#fff", color: "#22130E", textDecoration: "none", fontWeight: 600, fontSize: 14 }}>Abrir o app</a>
        )}
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
