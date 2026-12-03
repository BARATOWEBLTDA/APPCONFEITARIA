import { TOPOS_PRONTOS_NO_AR } from "@/lib/toposBolo";
import { VisitasDoApp } from "@/components/PixelsDoApp";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import { supabase, emModoSuporte } from "@/lib/supabase";
import type { Session } from "@supabase/supabase-js";
import { erroDeConexao } from "@/lib/erros";
import { momentoSeguro } from "@/lib/autoAtualizar";
import { Botao, confirmar } from "@/components/base";
import { Mascote, NomeDoonly } from "@/components/marca/Mascote";
import { ArrowClockwise } from "@phosphor-icons/react";
import { NotificationProvider } from "@/context/NotificationContext";
import { depoisDoVoltar } from "@/lib/depoisDoVoltar";
import { anteciparCardapio } from "@/lib/cardapioAntecipado";
import { TERMOS_VERSAO } from "@/lib/termos";
import { useParams } from "react-router-dom";
function PedidoVerRedirect() { const { id } = useParams(); return <Navigate to={`/pedidos/${id}/editar`} replace />; }
/** (17/10) "Entrega e pagamento" agora fica dentro de Dados da loja: o link antigo abre lá, já nessa parte */
/** (04/11 · 6.20) o antigo Marketing: ?aba=pixel vai pro Pixel, o resto pros Cupons */
function IrDoMarketing() {
  const pixel = new URLSearchParams(useLocation().search).get("aba") === "pixel";
  return <Navigate to={pixel ? "/pixel" : "/cupons"} replace />;
}
function IrParaEntrega() {
  const de = (useLocation().state as { de?: string } | null)?.de;
  return <Navigate to="/cardapio-config" replace state={{ secao: "entrega", ...(de ? { de } : {}) }} />;
}
import FaixaComoCliente from "@/components/cardapio/FaixaComoCliente";
import SemInternet from "@/components/sistema/SemInternet";
import { guardarDestinoDoLogin } from "@/lib/destinoLogin";

/* (26/10) cada tela vira um pedaço separado do app: abre só o necessário (antes eram 3,6 MB de uma vez, o que segurava a abertura).
   Depois que a primeira tela aparece, as outras são baixadas em segundo plano (preCarregarTelas), então trocar de tela continua rápido. */
/* (01/11 · 5.99) o login, o menu e o Início também viraram pedaços: quem abre o cardápio da loja (o cliente) não baixa mais
   o app inteiro da confeiteira. Para a confeiteira não esperar em fila, o pedaço da tela que ela abriu começa a baixar já aqui. */
const carregarAuth = () => import("@/pages/Auth");
const carregarLayout = () => import("@/components/Layout");
const carregarInicio = () => import("@/pages/Inicio");
const Auth = lazy(carregarAuth);
const Layout = lazy(carregarLayout);
const AcessosSuporte = lazy(() => import("@/pages/AcessosSuporte"));
const SuporteEntrar = lazy(() => import("@/pages/SuporteEntrar"));
const SuporteAvisoLazy = lazy(() => import("@/pages/SuporteEntrar").then(m => ({ default: m.SuporteAviso })));
const Inicio = lazy(carregarInicio);
const BoasVindas = lazy(() => import("@/components/boasVindas/BoasVindas"));
const AceiteTermos = lazy(() => import("@/components/termos/AceiteTermos").then(m => ({ default: m.AceiteTermos })));
const CompletarCadastro = lazy(() => import("@/components/CompletarCadastro"));
if (typeof window !== "undefined") {
  const rota = window.location.pathname;
  const loja = rota.match(/^\/c\/([^/]+)/);
  if (loja) { void import("@/pages/CardapioPublico").catch(() => {}); anteciparCardapio(decodeURIComponent(loja[1]).toLowerCase()); }
  if (/^\/(login|cadastro)\/?$/.test(rota) || (rota === "/" && !temSessaoGuardada())) void carregarAuth().catch(() => {});
  else if (!/^\/(c|o|orcamento|cardapio|admin|termos|privacidade|excluir-conta|esqueci-senha|reset-password|redefinir-senha|nova-senha|alterar-senha)(\/|$)/.test(rota)) {
    if (temSessaoGuardada()) { void carregarLayout().catch(() => {}); if (/^\/(inicio)?\/?$/.test(rota)) void carregarInicio().catch(() => {}); }
    else void carregarAuth().catch(() => {});
  }
}
const EsqueciSenha = lazy(() => import("@/pages/EsqueciSenha"));
const Vip = lazy(() => import("@/pages/Vip"));
const Aparelhos = lazy(() => import("@/pages/Aparelhos")); // (20/11) conferência interna: o app em vários tamanhos de tela
const ResetPassword = lazy(() => import("@/pages/ResetPassword"));
const Termos = lazy(() => import("@/pages/Termos"));
const ExcluirConta = lazy(() => import("@/pages/ExcluirConta"));
const Privacidade = lazy(() => import("@/pages/Privacidade"));
const Pedidos = lazy(() => import("@/pages/Pedidos"));
const EditarPedido = lazy(() => import("@/pages/EditarPedido"));
const NovaVenda = lazy(() => import("@/pages/NovaVenda"));
const Noticias = lazy(() => import("@/pages/Noticias"));
const Notificacoes = lazy(() => import("@/pages/Notificacoes"));
const NoticiaDetalhe = lazy(() => import("@/pages/NoticiaDetalhe"));
const Agenda = lazy(() => import("@/pages/Agenda"));
const Insumos = lazy(() => import("@/pages/Insumos"));
const Assinar = lazy(() => import("@/pages/Assinar"));
const SolicitarRecurso = lazy(() => import("@/pages/SolicitarRecurso"));
const RelatarProblema = lazy(() => import("@/pages/RelatarProblema"));
const AssistenteVirtual = lazy(() => import("@/pages/AssistenteVirtual"));
const MinhaAssinatura = lazy(() => import("@/pages/MinhaAssinatura"));
const AdminLayout = lazy(() => import("@/pages/admin/AdminLayout"));
const AdminDashboard = lazy(() => import("@/pages/admin/AdminDashboard"));
const AdminUsuarios = lazy(() => import("@/pages/admin/AdminUsuarios"));
const AdminRegistro = lazy(() => import("@/pages/admin/AdminRegistro"));
const AdminPixels = lazy(() => import("@/pages/admin/AdminPixels")); // (04/11 · 6.21)
const AdminNotifTemplates = lazy(() => import("@/pages/admin/AdminNotifTemplates"));
const AdminBanner = lazy(() => import("@/pages/admin/AdminBanner"));
const AdminBannersProntos = lazy(() => import("@/pages/admin/AdminBannersProntos"));
const AdminNoticias = lazy(() => import("@/pages/admin/AdminNoticias"));
const AdminIdeias = lazy(() => import("@/pages/admin/AdminIdeias"));
const AdminAutores = lazy(() => import("@/pages/admin/AdminAutores"));
const AdminEquipe = lazy(() => import("@/pages/admin/AdminEquipe"));
const Configuracoes = lazy(() => import("@/pages/Configuracoes"));
const NotificacoesSons = lazy(() => import("@/pages/NotificacoesSons"));
const MensagensWhatsApp = lazy(() => import("@/pages/MensagensWhatsApp"));
const CardapioPrevia = lazy(() => import("@/pages/CardapioPrevia"));
const Produtos = lazy(() => import("@/pages/Produtos"));
const Categorias = lazy(() => import("@/pages/Categorias"));
const Clientes = lazy(() => import("@/pages/Clientes"));
const Complementos = lazy(() => import("@/pages/Complementos"));
const Orcamentos = lazy(() => import("@/pages/Orcamentos"));
const OrcamentoEditar = lazy(() => import("@/pages/OrcamentoEditar"));
const OrcamentoPedir = lazy(() => import("@/pages/OrcamentoPedir"));
const OrcamentoVer = lazy(() => import("@/pages/OrcamentoVer"));
const Cupons = lazy(() => import("@/pages/Cupons"));
const Stories = lazy(() => import("@/pages/Stories")); // (19/11) stories do cardápio
const Pixel = lazy(() => import("@/pages/Pixel"));
const ClientePerfil = lazy(() => import("@/pages/ClientePerfil"));
const CardapioDesign = lazy(() => import("@/pages/CardapioDesign"));
const DadosLoja = lazy(() => import("@/pages/DadosLoja"));
const CardapioPublico = lazy(() => import("@/pages/CardapioPublico"));
const Cardapio = lazy(() => import("@/pages/Cardapio"));
const CardapioMetricas = lazy(() => import("@/pages/CardapioMetricas"));
const Financeiro = lazy(() => import("@/pages/Financeiro"));
const FinanceiroTransacoes = lazy(() => import("@/pages/FinanceiroTransacoes"));
const FinanceiroAReceber = lazy(() => import("@/pages/FinanceiroAReceber"));
const FinanceiroAPagar = lazy(() => import("@/pages/FinanceiroAPagar"));
const Custos = lazy(() => import("@/pages/Custos"));
const Lucratividade = lazy(() => import("@/pages/Lucratividade"));
const FichaTecnica = lazy(() => import("@/pages/FichaTecnica"));
const ConversorMedidas = lazy(() => import("@/pages/ferramentas/ConversorMedidas"));
const SimuladorPreco = lazy(() => import("@/pages/ferramentas/SimuladorPreco"));
const ToposBolo = lazy(() => import("@/pages/ferramentas/ToposBolo"));
const Divulgar = lazy(() => import("@/pages/Divulgar"));
const TopoPublico = lazy(() => import("@/pages/TopoPublico"));
const AdminTopos = lazy(() => import("@/pages/admin/AdminTopos"));
const NaoEncontrada = lazy(() => import("@/pages/NaoEncontrada"));
const PRE_CARREGAR: (() => Promise<unknown>)[] = [
  carregarLayout,
  carregarInicio,
  carregarAuth,
  () => import("@/pages/EsqueciSenha"),
  () => import("@/pages/ResetPassword"),
  () => import("@/pages/Termos"),
  () => import("@/pages/Privacidade"),
  () => import("@/pages/Pedidos"),
  () => import("@/pages/EditarPedido"),
  () => import("@/pages/NovaVenda"),
  () => import("@/pages/Noticias"),
  () => import("@/pages/NoticiaDetalhe"),
  () => import("@/pages/Agenda"),
  () => import("@/pages/Insumos"),
  () => import("@/pages/Assinar"),
  () => import("@/pages/SolicitarRecurso"),
  () => import("@/pages/RelatarProblema"),
  () => import("@/pages/AssistenteVirtual"),
  () => import("@/pages/MinhaAssinatura"),
  () => import("@/pages/Configuracoes"),
  () => import("@/pages/NotificacoesSons"),
  () => import("@/pages/MensagensWhatsApp"),
  () => import("@/pages/CardapioPrevia"),
  () => import("@/pages/Produtos"),
  () => import("@/pages/Categorias"),
  () => import("@/pages/Clientes"),
  () => import("@/pages/Complementos"),
  () => import("@/pages/Orcamentos"),
  () => import("@/pages/OrcamentoEditar"),
  () => import("@/pages/OrcamentoPedir"),
  () => import("@/pages/OrcamentoVer"),
  () => import("@/pages/Cupons"),
  () => import("@/pages/Pixel"),
  () => import("@/pages/ClientePerfil"),
  () => import("@/pages/CardapioDesign"),
  () => import("@/pages/DadosLoja"),
  () => import("@/pages/CardapioPublico"),
  () => import("@/pages/Cardapio"),
  () => import("@/pages/Financeiro"),
  () => import("@/pages/FinanceiroTransacoes"),
  () => import("@/pages/FinanceiroAReceber"),
  () => import("@/pages/FinanceiroAPagar"),
  () => import("@/pages/Custos"),
  () => import("@/pages/Lucratividade"),
  () => import("@/pages/FichaTecnica"),
  () => import("@/pages/NaoEncontrada"),
];
let preCarregou = false;
function preCarregarTelas() {
  if (preCarregou) return; preCarregou = true;
  let i = 0;
  const proximo = () => { if (i >= PRE_CARREGAR.length) return; PRE_CARREGAR[i++]().catch(() => {}).finally(() => window.setTimeout(proximo, 40)); };
  const ocioso = window.requestIdleCallback || ((f: () => void) => window.setTimeout(f, 1500));
  // (01/11 · 5.99) espera a primeira tela carregar os dados (antes começava em 1,5 s e disputava a internet com o Início)
  window.setTimeout(() => ocioso(proximo), 6000);
}



/**
 * NavigateWithSearch — Wrapper de Navigate que PRESERVA a query string.
 *
 * Sem isso, `<Navigate to="/login" />` descarta `?ref=CODIGO` da URL
 * quando alguém abre um link de indicação (doonly.com.br/?ref=DOCE347).
 */
function NavigateWithSearch({ to, replace }: { to: string; replace?: boolean }) {
  const location = useLocation();
  if (to === "/login") guardarDestinoDoLogin(location.pathname + location.hash); // (27/10) volta pra cá depois de entrar
  return <Navigate to={{ pathname: to, search: location.search }} replace={replace} />;
}

/** Tem sessão guardada neste aparelho? (a chave que o Supabase grava no localStorage) */
function temSessaoGuardada(): boolean {
  try { return Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k) && !!localStorage.getItem(k)); } catch { return false; }
}
/** A leitura da sessão falhou por falta de conexão? (o Supabase chama esse erro de AuthRetryableFetchError) */
function falhaDeRede(erro: unknown): boolean {
  return !!erro && ((erro as { name?: string }).name === "AuthRetryableFetchError" || erroDeConexao(erro));
}

/**
 * (11/10) Sessão vencida + sem internet: a renovação falha e o Supabase devolve "sem sessão", mas a conta continua
 * guardada no aparelho. Em vez de mandar pro login, fica esta tela até a internet voltar (mesmo desenho da tela de erro).
 */
function SemInternetNaEntrada({ tentando, aoTentar }: { tentando: boolean; aoTentar: () => void }) {
  return (
    <div className="ne-root">
      <div className="ne-fundo" />
      <main className="ne-cartao" role="alert">
        <Mascote pose="senha" className="ne-masc" />
        <NomeDoonly className="ne-nome" />
        {/* (11/10) o aparelho diz que tem conexão: o problema pode ser do servidor, não da internet dela */}
        <h1 className="ne-h">{navigator.onLine !== false ? "Não deu para conectar agora" : "Você está sem internet"}</h1>
        <p className="ne-p">Sua conta continua aberta neste aparelho. Confira a conexão para continuar.</p>
        <Botao cheio carregando={tentando} icone={<ArrowClockwise size={20} weight="bold" />} onClick={aoTentar}>Tentar de novo</Botao>
      </main>
    </div>
  );
}

/**
 * (11/10) Toque numa notificação com o app aberto: o sw.js manda { tipo: "abrir", url } e a tela troca por aqui,
 * SEM recarregar a página (antes recarregava tudo e o que estava sendo preenchido se perdia).
 * Se ela está no meio de um cadastro, pergunta antes de sair da tela.
 */
function AbrirPelaNotificacao() {
  const navegar = useNavigate();
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    let perguntando = false;
    const aoReceber = async (e: MessageEvent) => {
      const dado = e.data as { tipo?: string; url?: string } | null;
      if (!dado || dado.tipo !== "abrir") return;
      try { e.ports?.[0]?.postMessage("ok"); } catch { /* o sw.js só usa pra saber que o app ouviu */ }
      let destino: URL;
      try { destino = new URL(String(dado.url || "/"), window.location.origin); } catch { return; }
      // (11/10) só abre link de site (http/https); javascript:, data: e afins são ignorados
      if (destino.protocol !== "http:" && destino.protocol !== "https:") return;
      if (destino.origin !== window.location.origin) { window.open(destino.href, "_blank", "noopener"); return; }
      const caminho = destino.pathname + destino.search + destino.hash;
      if (caminho === window.location.pathname + window.location.search + window.location.hash) return;
      if (!momentoSeguro()) {
        if (perguntando) return;
        perguntando = true;
        const ok = await confirmar({ titulo: "Abrir a notificação?", texto: "O que você está preenchendo nesta tela vai se perder.", rotulo: "Abrir", rotuloVoltar: "Ficar aqui", icone: "alerta" });
        perguntando = false;
        if (!ok) return;
      }
      navegar(caminho);
    };
    navigator.serviceWorker.addEventListener("message", aoReceber);
    return () => navigator.serviceWorker.removeEventListener("message", aoReceber);
  }, [navegar]);
  return null;
}

/** O que a entrada lê do perfil (tutorial e cadastro completo) */
type PerfilEntrada = { tutorial_visto?: boolean | null; nome?: string | null; nome_loja?: string | null; telefone?: string | null };

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  // (11/10) a sessão não pôde ser renovada por falta de internet (ver SemInternetNaEntrada)
  const [semRede, setSemRede] = useState(false);
  const semRedeRef = useRef(false);
  const [tentandoRede, setTentandoRede] = useState(false);
  const [demorou, setDemorou] = useState(0); // 1 = passou de 2 s · 2 = passou de 8 s
  const navegar = useNavigate();
  const local = useLocation();

  // Decidido SÍNCRONO no primeiro render — evita o "app pisca antes do tutorial".
  // Se o usuário nunca viu as boas-vindas, elas abrem em tela cheia.
  // (07/10) Passou a abrir também no computador e no tablet deitado: a tela nova tem desenho pra tela larga.
  const [showFirstTutorial, setShowFirstTutorial] = useState<boolean>(() => {
    try {
      const visto = localStorage.getItem("doonly_tutorial_visto");
      const autoAberto = localStorage.getItem("doonly_tutorial_auto_aberto");
      return !visto && !autoAberto;
    } catch {
      return false;
    }
  });

  // (4.26) Aceite dos termos: "conferindo" até ler o banco; "pedir" mostra a tela; "ok" segue.
  // Sem a coluna no banco (SQL 4.26 não rodado) ou sem internet, não trava ninguém: segue como "ok".
  const [termos, setTermos] = useState<"conferindo" | "pedir" | "ok">("conferindo");

  // Entrou pelo Google e ainda falta o nome da confeitaria ou o WhatsApp: tela "Complete seu cadastro" (02/10)
  const [completar, setCompletar] = useState<null | { nome: string; loja: string; telefone: string }>(null);
  // (10/10) a leitura do perfil falhou por falta de internet: tenta de novo (muda o número e o efeito roda outra vez)
  const [tentativa, setTentativa] = useState(0);
  // Login pelo Google: só mostra o app depois de conferir se falta completar o cadastro
  // (antes o Início aparecia por um instante e depois era trocado pela tela de cadastro)
  const [perfilConferido, setPerfilConferido] = useState(false);
  // (11/10) o app já estava em uso quando se descobriu que falta dado (nova tentativa, ou resposta que demorou):
  // a tela "Complete seu cadastro" espera a próxima troca de tela, pra não entrar no meio de uma venda
  const appJaAberto = useRef(false);
  const completarDepois = useRef<null | { nome: string; loja: string; telefone: string }>(null);
  // (23/10) o banco diz se esta conta já viu as boas-vindas: conta nova pelo Google vê a apresentação depois de completar o cadastro
  const tutorialVistoBanco = useRef(true);
  useEffect(() => { if (perfilConferido) appJaAberto.current = true; }, [perfilConferido]);
  useEffect(() => {
    if (!completarDepois.current) return;
    setCompletar(completarDepois.current);
    completarDepois.current = null;
  }, [local.pathname]);

  const marcarSemRede = (v: boolean) => { semRedeRef.current = v; setSemRede(v); };
  const lendoSessao = useRef<Promise<void> | null>(null);
  const lerSessao = useCallback((): Promise<void> => {
    if (lendoSessao.current) return lendoSessao.current; // uma leitura por vez (sem internet ela demora)
    const leitura = (async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        // sem internet e com a conta guardada no aparelho: NÃO é "sem sessão" (não vai pro login)
        if (!data.session && falhaDeRede(error) && temSessaoGuardada()) { marcarSemRede(true); return; }
        marcarSemRede(false);
        setSession(data.session);
      } catch {
        if (temSessaoGuardada()) marcarSemRede(true);
        else { marcarSemRede(false); setSession(null); }
      }
    })().finally(() => { lendoSessao.current = null; });
    lendoSessao.current = leitura;
    return leitura;
  }, []);
  // enquanto a tela de "sem internet" estiver no ar, tenta de novo sozinho de 10 em 10 s (se o aparelho disser que tem conexão)
  useEffect(() => {
    if (!semRede) return;
    const t = window.setInterval(() => { if (navigator.onLine !== false) void lerSessao(); }, 10000);
    return () => window.clearInterval(t);
  }, [semRede, lerSessao]);

  useEffect(() => {
    void lerSessao();
    const { data: listener } = supabase.auth.onAuthStateChange((evento, session) => {
      // o "sem sessão" do começo, enquanto a falta de internet durar, não vale (a conta continua guardada)
      if (!session && evento === "INITIAL_SESSION" && (semRedeRef.current || (navigator.onLine === false && temSessaoGuardada()))) return;
      marcarSemRede(false);
      setSession(session);
    });
    // a internet voltou: lê a sessão de novo (agora a renovação passa)
    const voltou = () => { if (semRedeRef.current) void lerSessao(); };
    window.addEventListener("online", voltou);
    // sem internet o Supabase insiste por quase 1 minuto antes de responder (a tela ficava em branco esse tempo todo):
    // com o aparelho dizendo que está sem conexão, a tela de "sem internet" aparece em 2 s; senão, em 8 s
    const t1 = window.setTimeout(() => setDemorou(1), 2000);
    const t2 = window.setTimeout(() => setDemorou(2), 8000);
    return () => { listener.subscription.unsubscribe(); window.removeEventListener("online", voltou); window.clearTimeout(t1); window.clearTimeout(t2); };
  }, [lerSessao]);

  const tentarRede = async () => {
    if (tentandoRede) return;
    setTentandoRede(true);
    // sem conexão nenhuma nem adianta chamar (o Supabase demoraria uns 25 s pra desistir): só mostra que tentou
    if (navigator.onLine === false) await new Promise(r => setTimeout(r, 700));
    else await lerSessao();
    setTentandoRede(false);
  };

  // Ao logar, sincroniza estado do tutorial com Supabase (fonte de verdade cross-device).
  // Se o banco diz "já viu", esconde o tutorial mesmo que o localStorage esteja vazio
  // (ex: usuário que trocou de device, browser anônimo, cache limpo).
  useEffect(() => {
    if (!session?.user?.id) return;
    let cancelado = false;
    // Internet muito lenta: depois de 4s abre o app mesmo assim (nunca fica numa tela vazia)
    const limite = setTimeout(() => { if (!cancelado) setPerfilConferido(true); }, 4000);
    let repetir: ReturnType<typeof setTimeout> | undefined;
    const denovo = () => { if (!cancelado) setTentativa(t => t + 1); };
    (async () => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("tutorial_visto, nome, nome_loja, telefone")
          .eq("id", session.user.id)
          .maybeSingle();
        if (cancelado) return;
        // (10/10) Não deu pra ler o perfil: não conclui nada. Antes, a falha virava "Complete seu cadastro"
        // pra quem já tinha cadastro, e salvar ali gravava por cima. Abre o app e tenta de novo quando a internet voltar.
        if (error) {
          setPerfilConferido(true);
          if (erroDeConexao(error)) {
            // sem internet: espera ela voltar (antes as 5 tentativas acabavam em 75 s e ninguém mais conferia)
            window.addEventListener("online", denovo, { once: true });
            if (tentativa < 5 && navigator.onLine !== false) repetir = setTimeout(denovo, 15000);
          }
          return;
        }
        const viaGoogle = session.user?.app_metadata?.provider === "google"
          || (session.user?.identities || []).some((i) => i?.provider === "google");
        const faltaDado = !String((data as PerfilEntrada | null)?.nome_loja || "").trim() || String((data as PerfilEntrada | null)?.telefone || "").replace(/\D/g, "").length < 10;
        if (viaGoogle && faltaDado) {
          const falta = { nome: String((data as PerfilEntrada | null)?.nome || ""), loja: String((data as PerfilEntrada | null)?.nome_loja || ""), telefone: String((data as PerfilEntrada | null)?.telefone || "") };
          if (tentativa > 0 || appJaAberto.current) completarDepois.current = falta;
          else setCompletar(falta);
        } else completarDepois.current = null;
        tutorialVistoBanco.current = !!data?.tutorial_visto;
        setPerfilConferido(true);
        if (data?.tutorial_visto) {
          // Banco diz que já viu — sincroniza localStorage e esconde
          try {
            localStorage.setItem("doonly_tutorial_visto", "1");
            localStorage.setItem("doonly_tutorial_auto_aberto", "1");
          } catch { /* sem localStorage (aba anônima): o banco já guarda que viu */ }
          setShowFirstTutorial(false);
        }
        // Se banco diz "não viu", respeita o estado local (que já foi calculado sync no init)
      } catch {
        // Coluna pode não existir ainda ou rede caiu — segue com localStorage
        if (!cancelado) setPerfilConferido(true);
      }
    })();
    return () => { cancelado = true; clearTimeout(limite); clearTimeout(repetir); window.removeEventListener("online", denovo); };
  }, [session?.user?.id, tentativa]);

  // (4.26) confere se esta conta já aceitou a versão atual dos termos
  useEffect(() => {
    const uid = session?.user?.id;
    if (!uid) return;
    try { if (localStorage.getItem(`doonly_termos_${uid}`) === TERMOS_VERSAO) { setTermos("ok"); return; } } catch { /* sem storage */ }
    let cancelado = false;
    const limite = setTimeout(() => { if (!cancelado) setTermos(t => (t === "conferindo" ? "ok" : t)); }, 5000);
    (async () => {
      try {
        const { data, error } = await supabase.from("profiles").select("termos_versao").eq("id", uid).maybeSingle();
        if (cancelado) return;
        if (error || !data) { setTermos("ok"); return; }
        if ((data as { termos_versao?: string | null }).termos_versao === TERMOS_VERSAO) {
          try { localStorage.setItem(`doonly_termos_${uid}`, TERMOS_VERSAO); } catch { /* sem storage */ }
          setTermos("ok");
        } else setTermos("pedir");
      } catch { if (!cancelado) setTermos("ok"); }
    })();
    return () => { cancelado = true; clearTimeout(limite); };
  }, [session?.user?.id]);

  const esperandoDemais = session === undefined && (demorou === 2 || (demorou === 1 && navigator.onLine === false)) && temSessaoGuardada();
  if (!session && (semRede || esperandoDemais)) {
    return <SemInternetNaEntrada tentando={tentandoRede} aoTentar={tentarRede} />;
  }
  if (session === undefined) return null;
  // (11/11) modo suporte: sem login nesta aba, o acesso acabou (não manda para a tela de login)
  if (!session && emModoSuporte) return <SuporteAvisoLazy titulo="O acesso de suporte acabou" texto="Para entrar de novo, abra a loja pelo painel Admin." />;
  if (!session) return <NavigateWithSearch to="/login" replace />;
  // (11/11) modo suporte: nada de termos, boas-vindas ou completar cadastro (isso é da confeiteira, não do suporte)
  if (emModoSuporte) return <>{children}</>;

  const entrouPeloGoogle = session.user?.app_metadata?.provider === "google"
    || (session.user?.identities || []).some((i) => i?.provider === "google");
  if (entrouPeloGoogle && !perfilConferido) {
    return <div style={{ position: "fixed", inset: 0, background: "linear-gradient(180deg, #FCE7F3 0, #FAF7F8 240px)" }} aria-busy="true" />;
  }

  if (completar) {
    return <CompletarCadastro user={session.user} nomeInicial={completar.nome} lojaInicial={completar.loja} telefoneInicial={completar.telefone} onPronto={() => {
      setCompletar(null);
      // (23/10) conta criada pelo Google: o cadastro termina aqui (no e-mail, termina na tela de criar conta).
      // As marcas de "já viu" ficam no aparelho e podem ser de outra conta: se o banco diz que esta não viu, abre as boas-vindas
      if (!tutorialVistoBanco.current) {
        try {
          localStorage.removeItem("doonly_tutorial_visto");
          localStorage.removeItem("doonly_tutorial_auto_aberto");
          localStorage.removeItem("doonly_tour_inicio_visto");
        } catch { /* sem armazenamento: abre do mesmo jeito */ }
        setShowFirstTutorial(true);
      }
    }} />;
  }


  // (4.26) aceite dos termos: por cima do app (quem já usava) ou antes das boas-vindas (conta nova)
  if (termos === "pedir") {
    return <>{showFirstTutorial ? null : children}<AceiteTermos userId={session.user.id} aoAceitar={() => setTermos("ok")} /></>;
  }
  // conta nova: espera conferir os termos antes de abrir qualquer coisa (não pisca a apresentação)
  if (showFirstTutorial && termos === "conferindo") {
    return <div style={{ position: "fixed", inset: 0, background: "var(--chocolate-escuro, #22130E)" }} aria-busy="true" />;
  }
  // (29/10 · 4.74) a "Conta ativa" agora é a 1ª tela do tutorial (antes eram duas boas-vindas seguidas)

  if (showFirstTutorial) {
    return (
      <BoasVindas
        isOpen={true}
        nome={String(session.user?.user_metadata?.nome || session.user?.user_metadata?.full_name || session.user?.user_metadata?.name || "").trim().split(/\s+/)[0]}
        onClose={(_tela, configurar) => {
          // "Configurar minha confeitaria": vai pro Início e os Primeiros passos aparecem em destaque (09/10 · 3.67)
          if (configurar) {
            try { sessionStorage.setItem("doonly_pp_destacar", "1"); } catch { /* sem storage: só não destaca */ }
            if (local.pathname !== "/inicio") depoisDoVoltar(() => navegar("/inicio"));
          }
          // (6.146) celular: no Início, os balões mostram por onde começar (nos dois casos: terminou ou pulou)
          try { sessionStorage.setItem("doonly_tour_primeira_vez", "1"); } catch { /* sem storage: sem os balões */ }
          if (!configurar && local.pathname !== "/inicio") depoisDoVoltar(() => navegar("/inicio"));
          // Terminou ou tocou em "Pular": nos dois casos o guia não volta mais
          try {
            localStorage.setItem("doonly_tutorial_auto_aberto", "1");
            localStorage.setItem("doonly_tutorial_visto", "1");
          } catch {
            // localStorage indisponível — segue o baile
          }
          // Persiste no Supabase (cross-device). Silencioso se coluna não existir.
          if (session?.user?.id) {
            supabase
              .from("profiles")
              .update({ tutorial_visto: true })
              .eq("id", session.user.id)
              .then(() => {}, () => {});
          }
          setShowFirstTutorial(false);
        }}
      />
    );
  }

  return <>{children}</>;
}

export default function App() {
  // (26/10) quem está logado no app: baixa as outras telas em segundo plano (cardápio do cliente e orçamento público não)
  useEffect(() => { if (temSessaoGuardada() && !/^\/(c|o|orcamento|topo|admin|termos|privacidade|excluir-conta)(\/|$)/.test(window.location.pathname)) preCarregarTelas(); }, []);
  // (07/10) a abertura agora é uma tela só, no index.html; quem tira ela do ar é o src/lib/abertura.ts
  return (
    <NotificationProvider>
    <BrowserRouter>
      <VisitasDoApp />{/* (04/11 · 6.21) pixels do Doonly (painel admin › Pixels do app) */}
      <Suspense fallback={null}>
      <Routes>
        <Route path="/login" element={<Auth />} />
        <Route path="/aparelhos" element={<Aparelhos />} />
        <Route path="/cadastro" element={<Auth />} />
        {/* (02/12) link de "acesso vitalicio" entregue em checkouts externos (Wiapy etc.) */}
        <Route path="/vip/:codigo" element={<Vip />} />
        <Route path="/termos" element={<Termos />} />
        <Route path="/privacidade" element={<Privacidade />} />
        <Route path="/excluir-conta" element={<ExcluirConta />} />
        {/* Rota pública do cardápio — nova estrutura: /c/[codigo]/[slug?] */}
        <Route path="/c/:codigo" element={<><FaixaComoCliente /><CardapioPublico /></>} />
        <Route path="/c/:codigo/:slug" element={<><FaixaComoCliente /><CardapioPublico /></>} />
        {/* (24/10) Orçamentos: a cliente pede pelo link da loja e responde a proposta pelo link dela */}
        <Route path="/o/:codigo" element={<OrcamentoPedir />} />
        {/* (09/11) topo de bolo compartilhado: página aberta (logada, vai direto pro topo no app) */}
        <Route path="/topo/:id" element={TOPOS_PRONTOS_NO_AR ? <TopoPublico /> : <Navigate to="/" replace />} />
        <Route path="/orcamento/:token" element={<OrcamentoVer />} />
        {/* Fallback: rota antiga /cardapio/:slug — mantida por compat, redireciona internamente */}
        <Route path="/cardapio/:slug" element={<CardapioPublico />} />
        {/* (11/11) modo suporte: a aba aberta pela equipe Doonly no Admin */}
        <Route path="/suporte/entrar" element={<SuporteEntrar />} />
        <Route path="/esqueci-senha" element={<EsqueciSenha />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        {/* outros nomes que um link antigo de e-mail pode usar (09/10 · 3.95): todos abrem a tela de criar a senha nova */}
        <Route path="/redefinir-senha" element={<ResetPassword />} />
        <Route path="/nova-senha" element={<ResetPassword />} />
        <Route path="/alterar-senha" element={<ResetPassword />} />
        {/* (21/10) a tela de confirmar e-mail saiu (o Doonly não pede confirmação): link antigo cai no login */}
        <Route path="/verificar-email" element={<Navigate to="/login" replace />} />

        <Route element={<PrivateRoute><Layout /></PrivateRoute>}>
          {/* o "Dashboard" antigo saiu: o painel do Financeiro substitui */}
          <Route path="/dashboard" element={<Navigate to="/financeiro" replace />} />
          <Route path="/inicio" element={<Inicio />} />
          <Route path="/noticias" element={<Noticias />} />
          <Route path="/noticias/:slug" element={<NoticiaDetalhe />} />
          <Route path="/assinar" element={<Assinar />} />
          {/* (31/10 · 5.84) Receitas e Indique e ganhe saíram do código; os links antigos vão para o Início */}
          <Route path="/receitas" element={<Navigate to="/inicio" replace />} />
          <Route path="/notificacoes" element={<Notificacoes />} />
          <Route path="/solicitar-recurso" element={<SolicitarRecurso />} />
          <Route path="/relatar-problema" element={<RelatarProblema />} />
          <Route path="/assistente-virtual" element={<AssistenteVirtual />} />
          <Route path="/conquistas" element={<Navigate to="/inicio" replace />} /> {/* (23/10) Conquistas foi descontinuada */}
          <Route path="/minha-assinatura" element={<MinhaAssinatura />} />
          <Route path="/produtos" element={<Produtos />} />
          <Route path="/produtos/categorias" element={<Navigate to="/categorias" replace />} />
          <Route path="/categorias" element={<Categorias />} />
          <Route path="/pedidos" element={<Pedidos />} />
          <Route path="/pedidos/novo" element={<Navigate to="/vendas/novo" replace />} />
          <Route path="/vendas/novo" element={<NovaVenda />} />
          <Route path="/pedidos/:id/editar" element={<EditarPedido />} />
          {/* O formulário antigo (PedidoForm) usava status antigos: /pedidos/:id agora abre o detalhe na lista */}
          <Route path="/pedidos/:id" element={<PedidoVerRedirect />} />
          <Route path="/agenda" element={<Agenda />} />
          <Route path="/orcamentos" element={<Orcamentos />} />
          {/* (10/11) Central de Ajuda removida: os endereços antigos vão pro Início */}
          <Route path="/ajuda" element={<Navigate to="/inicio" replace />} />
          <Route path="/ajuda/tema/:tema" element={<Navigate to="/inicio" replace />} />
          <Route path="/ajuda/:slug" element={<Navigate to="/inicio" replace />} />
          <Route path="/orcamentos/:id" element={<OrcamentoEditar />} />
          <Route path="/insumos" element={<Insumos />} />
          <Route path="/ficha-tecnica" element={<FichaTecnica />} />
          <Route path="/ferramentas/medidas" element={<ConversorMedidas />} />
          <Route path="/ferramentas/simulador" element={<SimuladorPreco />} />
          <Route path="/ferramentas/topos" element={TOPOS_PRONTOS_NO_AR ? <ToposBolo /> : <Navigate to="/inicio" replace />} />
          <Route path="/clientes" element={<Clientes />} />
          {/* (10/11) a tela Cadastros saiu: link antigo cai na Minha loja */}
          <Route path="/cadastros" element={<Navigate to="/cardapio" replace />} />
          <Route path="/complementos" element={<Complementos />} />
          <Route path="/adicionais" element={<Navigate to="/complementos" replace />} />
          <Route path="/clientes/:id" element={<ClientePerfil />} />
          <Route path="/financeiro" element={<Financeiro />} />
          {/* Passo 7: a Visão Geral virou o painel do Financeiro */}
          <Route path="/financeiro/visao-geral" element={<Navigate to="/financeiro" replace />} />
          <Route path="/financeiro/transacoes" element={<FinanceiroTransacoes />} />
          <Route path="/financeiro/a-receber" element={<FinanceiroAReceber />} />
          <Route path="/financeiro/a-pagar" element={<FinanceiroAPagar />} />
          <Route path="/custos" element={<Custos />} />
          <Route path="/lucratividade" element={<Lucratividade />} />
          <Route path="/promocoes" element={<Navigate to="/cardapio" replace />} />
          <Route path="/cardapio" element={<Cardapio />} />
          <Route path="/cardapio-config" element={<DadosLoja />} />
          <Route path="/cardapio-metricas" element={<CardapioMetricas />} />
          <Route path="/cardapio-resumo" element={<Navigate to="/cardapio" replace />} />{/* (27/10) tela sem uso: vai para Minha loja */}
          <Route path="/cardapio-preview" element={<CardapioPrevia />} />
          <Route path="/cardapio-design" element={<CardapioDesign />} />
          <Route path="/aparencia-nova" element={<CardapioDesign />} />{/* (20/11) endereço usado na conferência; abre a mesma Aparência */}
          <Route path="/checkout-config" element={<IrParaEntrega />} />
          <Route path="/estoque" element={<Navigate to="/inicio" replace />} />{/* (24/10) Estoque saiu dos planos */}
          {/* (04/11 · 6.20) Marketing foi escondido: Cupons e Pixel viraram telas próprias */}
          <Route path="/marketing" element={<IrDoMarketing />} />
          <Route path="/divulgar" element={<Divulgar />} />
          <Route path="/cupons" element={<Cupons />} />
          <Route path="/stories" element={<Stories />} />
          <Route path="/pixel" element={<Pixel />} />
          <Route path="/arquivos" element={<Navigate to="/" replace />} />
          <Route path="/configuracoes" element={<Configuracoes />} />
          <Route path="/acessos-suporte" element={<AcessosSuporte />} />
          <Route path="/minha-conta" element={<Configuracoes secao="conta" />} />
          <Route path="/configuracoes/notificacoes" element={<NotificacoesSons />} />
          <Route path="/configuracoes/mensagens" element={<MensagensWhatsApp />} />
          <Route path="/indicar" element={<Navigate to="/inicio" replace />} />
          <Route path="/personalizacao" element={<Navigate to="/complementos" replace />} />
        </Route>

        <Route path="/admin/login" element={<Navigate to="/login" replace />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="usuarios" element={<AdminUsuarios />} />
          <Route path="registro" element={<AdminRegistro />} />
          <Route path="pixels" element={<AdminPixels />} />
          <Route path="notificacoes" element={<Navigate to="/admin/noticias" replace />} />
          <Route path="notif-templates" element={<AdminNotifTemplates />} />
          <Route path="banner" element={<AdminBanner />} />
          <Route path="banners-prontos" element={<AdminBannersProntos />} />
          <Route path="topos" element={<AdminTopos />} />
          <Route path="noticias" element={<AdminNoticias />} />
          <Route path="ideias" element={<AdminIdeias />} />
          <Route path="autores" element={<AdminAutores />} />
          <Route path="equipe" element={<AdminEquipe />} />
          <Route path="relatorios" element={<Navigate to="/admin" replace />} />
          <Route path="ajuda" element={<Navigate to="/admin" replace />} />
        </Route>

        <Route path="/" element={<NavigateWithSearch to="/inicio" replace />} />
        {/* (10/10) endereço que não existe: página própria (antes ia pro login, até pra quem estava logado).
            A raiz "/" com ?ref= continua na rota de cima. */}
        <Route path="*" element={<NaoEncontrada />} />
      </Routes>
      </Suspense>
      <SemInternet />
      <AbrirPelaNotificacao />
      <Analytics />
    </BrowserRouter>
    </NotificationProvider>
  );
}
