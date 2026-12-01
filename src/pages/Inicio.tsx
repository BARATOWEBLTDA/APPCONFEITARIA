// Build marker: 2026-09-05T11:00 — mobile hero: fonte menor, PRO achatado, texto centralizado
import { resumoItens, type Pedido } from "@/components/pedidos/pedidoTexto";
import { CLASSE_SELO, CTA_PRO, ETIQUETA_BLACK, ETIQUETA_SEM_TOQUE, SELO_OFERTA, SELO_TESTE } from "@/lib/beneficiosPro";
import SeloOferta from "@/components/billing/SeloOferta";
import { nomeCurtoLoja } from "@/lib/nomeCurtoLoja";
import PrimeirosPassos from "@/components/PrimeirosPassos";
import { LinkDeVendas } from "@/components/loja/LinkDeVendas";
import PraFazer from "@/components/PraFazer";
import AppPageHeader from "@/components/AppPageHeader";
import { COMO_INICIO, COMO_INICIO_CEL, TOUR_INICIO_CEL, TOUR_INICIO_PC } from "@/lib/comoTelas";
import { BotaoAjuda } from "@/components/como/ComoFunciona";
import { fazerTour, contarPassos } from "@/components/como/tour";
import { abrirBuscaRapida } from "@/components/BuscaRapida";
import { STATUS_AINDA_NAO_PRONTO, dataISO } from "@/lib/pedidoStatus";
import { entradasNoPeriodo } from "@/lib/painelFinanceiro";
import { verificarAvisosPro } from "@/lib/notificacoesUsuario";
import SeuDia, { type EntregaResumo } from "@/components/inicio/SeuDia";
import PedidosNovosTopo, { type PedidoNovo } from "@/components/inicio/PedidosNovosTopo";
import CustosDoMes from "@/components/inicio/CustosDoMes";
import Destaque, { jaViuDestaque, marcarDestaque } from "@/components/Destaque";
import { minutosDoDia, separarEntregasDeHoje } from "@/components/inicio/entregasDeHoje";
import { useAoVoltar, useDiaAtual } from "@/hooks/useAoVoltar";
import { Botao, TelaVazia, informar } from "@/components/base";
import MenuConta from "@/components/MenuConta";
import { abrirDooIA } from "@/components/MenuContaItens";
import { abrirConvitePro } from "@/components/billing/RecursoPro";
import { LIMITE_PRODUTOS_GRATIS } from "@/lib/limitesPlano";
import { situacaoDaLoja } from "@/lib/agendaCardapio";
import { horarioComFechados } from "@/lib/diasFechados";
import { Plus as MaisIc, ArrowCircleDown, ArrowCircleUp, Crown } from "@phosphor-icons/react";
import { useNotifications } from "@/context/NotificationContext";
import { useState, useEffect, useLayoutEffect, useRef, lazy, Suspense } from "react";
import { useNavigate } from "react-router-dom";
// (15/10) o gráfico (recharts) só é baixado quando aparece
const GraficoRecebido = lazy(() => import("@/components/inicio/GraficoRecebido"));
import {
  FileText, MagnifyingGlass, Bell, CalendarDots, CurrencyDollar, Camera, Users, ChartLineUp,
  CaretRight, Cake, Receipt, ClipboardText, ArrowUp, ArrowDown, Minus,
  WarningCircle, Clock, Package, TrendUp, Confetti, RocketLaunch, Sparkle,
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import { supabase } from "@/lib/supabase";
import { useProfile, perfilAtual, avatarDaConta } from "@/hooks/useProfile";
import { useIsMobile } from "@/hooks/use-mobile";
import UpdatesFeed from "@/components/UpdatesFeed";
import "./inicioClaro.css";
import "./inicioAtalhos.css";
import AdminBannerMobile from "@/components/AdminBannerMobile";
import { ImageCropper } from "@/components/ui/ImageCropper";
import { garantirContasFixas } from "@/lib/contasFixas";

interface ChartPoint { iso: string; dia: string; valor: number; }
/** Cliente com a data de nascimento (aniversariantes) */
type ClienteAniv = { nome: string; data_nascimento?: string | null };
/** Foto do produto do item (o Supabase pode devolver o produto como lista) */
type FotoProduto = { imagem_url?: string | null };
/** Linha de pedido lida no Início (só os campos de cada busca) */
type LinhaPedido = {
  id?: string; numero?: number | null; cliente_nome?: string | null; data_entrega?: string | null; valor_total?: number | string | null;
  horario_entrega?: string | null; tipo_entrega?: string | null; status?: string | null; origem?: string | null; created_at?: string | null;
  pedido_itens?: { nome_produto?: string; quantidade?: number; valor_unitario?: number; personalizacoes?: unknown; produtos?: FotoProduto | FotoProduto[] | null }[];
};

// Status atuais do app (+ os antigos, pra pedidos velhos). Antes faltavam "agendado", "aguardando_aceite",
// "finalizado"… e os pedidos sumiam de "Entregas hoje", "Próximas entregas" e "Atrasados" (30/09)
const STATUS_PENDENTES = ["aguardando_aceite", "aguardando_pagamento", "novo", "pendente"];
// (16/10) pedido que ela ainda não aceitou: novo do cardápio (ou do cardápio esperando o Pix). Não entra nas entregas.
const naoAceito = (p: { status?: string | null; origem?: string | null }) =>
  ["aguardando_aceite", "novo", "pendente"].includes(p.status || "") || (p.status === "aguardando_pagamento" && p.origem === "cardapio");
const STATUS_ATIVOS = ["aguardando_pagamento", "aguardando_aceite", "novo", "pendente", "agendado", "confirmado", "em_producao", "em_preparo", "finalizado", "pronto", "aguardando_retirada", "aguardando_entrega", "em_entrega", "a_caminho"];

/**
 * Página Início — Central de comando do dia (Entrega 3 da Proposta D).
 *
 * Substitui a antiga dashboard com gráfico mock + calendário, por uma tela
 * focada em "o que eu preciso fazer agora?":
 *  - Hero com degradê (preservado) + indicadores principais flutuando
 *  - Ações rápidas (compartilhar cardápio, novo pedido)
 *  - Atenção hoje (4 alertas acionáveis)
 *  - Resumo da semana (vendas, pedidos, variação %)
 *  - Gráfico do que entrou no caixa nos últimos 30 dias
 */
/** (15/10) o que o Início mostrou por último (mesma sessão): volta na hora, sem "Carregando…" */
type DadosInicio = {
  counts: { pedidosPendentes: number; entregasHoje: number; valorEntregasHoje: number; aniversariantes: number; recebidoMes: number; pedidosAtrasados: number };
  pedidosNovos: PedidoNovo[]; semana: EntregaResumo[]; totalFixos: number; entregasDeHoje: EntregaResumo[];
  aniversariantesDetalhe: { nome: string; dias: number } | null;
  resumoSemana: { vendas: number; pedidos: number }; resumoAnterior: { vendas: number; pedidos: number };
  chartData: ChartPoint[]; proximasEntregas: EntregaResumo[]; compara: { recebidoMesAnt: number; entregasSemanaPassada: number };
};
let cacheInicio: { uid: string; dia: string; dados: DadosInicio } | null = null;

/** (30/10 · 5.60) Indicador de variação: compara com o período anterior equivalente.
 *  Subiu: verde com seta para cima. Caiu: vermelho com seta para baixo. Igual: cinza. Sem base: "Sem dados para comparar". */
function Variacao({ atual, anterior, quando }: { atual: number; anterior: number; quando: string }) {
  // (6.154) sem base para comparar: nada (antes os quatro cartões repetiam "Sem dados para comparar")
  if (!(anterior > 0)) return null;
  const pct = Math.round(((atual - anterior) / anterior) * 1000) / 10;
  const tipo = pct > 0 ? "sobe" : pct < 0 ? "desce" : "igual";
  const Ic = tipo === "sobe" ? ArrowUp : tipo === "desce" ? ArrowDown : Minus;
  const txt = `${pct > 0 ? "+" : ""}${pct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
  return (
    <span className={`ini-var ini-var--${tipo}`} title={`${txt} ${quando}`}>
      <i><Ic size={12} weight="bold" aria-hidden="true" />{txt}</i>{tipo === "igual" ? "sem variação" : quando}
    </span>
  );
}

/** (6.116) exemplos curtos (cabem no campo do celular) do que a Doo faz de verdade */

export default function Inicio() {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  // de 901px pra cima é o layout de computador (o mesmo corte do menu lateral)
  const [computador, setComputador] = useState(() => window.matchMedia("(min-width: 901px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 901px)");
    const ouvir = () => setComputador(mq.matches);
    ouvir();
    mq.addEventListener("change", ouvir);
    return () => mq.removeEventListener("change", ouvir);
  }, []);
  const { profile, loading: carregandoPerfil, refetch: refetchProfile } = useProfile();
  // (15/10) aviso do PRO vencendo / mensalidade atrasada (vira notificação). Antes vinha junto do ConquistasCard, que
  // buscava as conquistas toda vez pra uma janela que não abria mais: as medalhas ficam em Minhas conquistas.
  useEffect(() => { if (profile) void verificarAvisosPro(profile); }, [profile?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // (15/10) velocidade: ao voltar pro Início (ou trocar de tela e voltar), mostra na hora o que já tinha carregado hoje
  // e atualiza por trás, sem "Carregando…". Vale só pra mesma conta e o mesmo dia.
  const [c0] = useState(() => { const c = cacheInicio; const uid = perfilAtual()?.id; return c && uid && c.uid === uid && c.dia === dataISO(new Date()) ? c : null; });
  const [loading, setLoading] = useState(!c0);
  // (04/11 · 6.20) o tour do Início não abre mais sozinho (abria logo depois dos Primeiros passos): fica só no "?" do Olá
  const [erroCarga, setErroCarga] = useState(false); // a busca do dia falhou (sem internet, por exemplo)
  const [counts, setCounts] = useState(c0?.dados.counts ?? {
    pedidosPendentes: 0,
    entregasHoje: 0,
    valorEntregasHoje: 0,
    aniversariantes: 0,
    recebidoMes: 0,
    pedidosAtrasados: 0,
  });
  // 11/10: todas as entregas de hoje (a "próxima" é escolhida na hora de mostrar: a primeira com hora de agora em diante)
  const [entregasDeHoje, setEntregasDeHoje] = useState<EntregaResumo[]>(c0?.dados.entregasDeHoje ?? []);
  const [pedidosNovos, setPedidosNovos] = useState<PedidoNovo[]>(c0?.dados.pedidosNovos ?? []);
  // (16/10) faixa da semana (pedidos aceitos de hoje a 6 dias) e o total dos custos fixos (cartão "quanto o mês já pagou")
  const [semana, setSemana] = useState<EntregaResumo[]>(c0?.dados.semana ?? []);
  const [totalFixos, setTotalFixos] = useState<number>(c0?.dados.totalFixos ?? 0);
  const [destaquePedidos, setDestaquePedidos] = useState(false); // (16/10) 1º pedido aceito: mostra onde os pedidos ficam
  // o dia a que os dados da tela se referem (AAAA-MM-DD): o "hoje" da tela anda junto com os dados
  const [diaDosDados, setDiaDosDados] = useState<string | null>(c0?.dia ?? null);
  const [aniversariantesDetalhe, setAniversariantesDetalhe] = useState<{ nome: string; dias: number } | null>(c0?.dados.aniversariantesDetalhe ?? null);
  const [resumoSemana, setResumoSemana] = useState(c0?.dados.resumoSemana ?? { vendas: 0, pedidos: 0 });
  const [resumoAnterior, setResumoAnterior] = useState(c0?.dados.resumoAnterior ?? { vendas: 0, pedidos: 0 });
  // (30/10 · 5.60) bases de comparação dos cartões: o mês passado até o mesmo dia e o mesmo dia da semana passada
  const [compara, setCompara] = useState<{ recebidoMesAnt: number; entregasSemanaPassada: number }>(c0?.dados.compara ?? { recebidoMesAnt: 0, entregasSemanaPassada: 0 });
  const [chartData, setChartData] = useState<ChartPoint[]>(c0?.dados.chartData ?? []);
  const [proximasEntregas, setProximasEntregas] = useState<Array<{ id: string; cliente: string; data: string; valor: number; hora?: string | null; produto?: string | null; tipo?: string | null }>>(c0?.dados.proximasEntregas ?? []);
  // Onboarding: se cliente novo, o card destaque muda pra empty state contextual
  const [, setOnboarding] = useState({
    produtosCount: 0,
    clientesCount: 0,
    cardapioPublicado: false,
    loading: true,
  });
  // (20/11) quantos produtos a conta tem (a linha do limite, só no grátis)
  const [qtdProdutos, setQtdProdutos] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const fotoRef = useRef<HTMLButtonElement>(null); // o menu da conta abre embaixo da foto
  // (16/10) sino com as não lidas no topo do celular (antes só pela foto › Notificações, sem aviso nenhum)
  const { notifCount, toque } = useNotifications();

  // Upload rápido de foto de perfil pelo ícone de câmera no header.
  // Fluxo: escolhe arquivo → abre cropper (círculo, com zoom) → confirma → upload.
  // Reaproveita o mesmo bucket/path usado pela página Configurações.
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingFoto, setUploadingFoto] = useState(false);
  const [cropSrc, setCropSrc] = useState<string | null>(null);

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // reseta pra permitir escolher o MESMO arquivo depois
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      informar({ titulo: "Esse arquivo não é uma foto", texto: "Escolha uma imagem em JPG ou PNG.", icone: "alerta" });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      informar({ titulo: "Foto grande demais", texto: "Escolha uma foto de até 10 MB.", icone: "alerta" });
      return;
    }
    // Converte pra data URL e abre o cropper
    const reader = new FileReader();
    reader.onload = () => setCropSrc(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleCropDone = async (blob: Blob) => {
    if (!profile?.id) return;
    setCropSrc(null);
    setUploadingFoto(true);
    try {
      const path = `avatars/${profile.id}.jpg`; // cropper devolve JPEG
      const { error: upErr } = await supabase.storage
        .from("profiles")
        .upload(path, blob, { upsert: true, contentType: "image/jpeg" });
      if (upErr) throw upErr;

      const { data: pub } = supabase.storage.from("profiles").getPublicUrl(path);
      // cache-bust pra forçar reload da imagem se já existia no mesmo path
      const publicUrl = `${pub.publicUrl}?t=${Date.now()}`;

      const { error: dbErr } = await supabase
        .from("profiles")
        .update({ foto_url: publicUrl })
        .eq("id", profile.id);
      if (dbErr) throw dbErr;

      await refetchProfile();
    } catch (err) {
      console.error("[foto] erro no upload:", err);
      informar({ titulo: "Não deu para trocar a foto", texto: "Confira a internet e tente de novo.", icone: "erro" });
    } finally {
      setUploadingFoto(false);
    }
  };



  const nome = profile?.nome || "";
  // (13/10) computador: a saudação vai no título do topo (saiu do menu da esquerda). Sem nome, fica "Seu dia hoje".
  const saudacao = (() => {
    const primeiro = nome.trim().split(/\s+/)[0] || "";
    if (!primeiro) return "Seu dia hoje";
    const h = new Date().getHours();
    const oi = h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
    return `${oi}, ${primeiro.charAt(0).toUpperCase()}${primeiro.slice(1).toLowerCase()}`;
  })();

  // Frases rotativas — uma por dia, determinística (mesmo dia sempre mostra a mesma)
  const DAILY_MESSAGES = [
    "Vamos gerenciar sua confeitaria?",
    "Por onde quer começar hoje?",
    "Bora deixar tudo redondo hoje?",
    "Como está sua confeitaria hoje?",
    "Bora fazer um dia produtivo?", // (15/10) sem gênero (era "Pronta pra…")
    "Algum pedido especial para hoje?",
    "Um dia doce começa aqui",
    "Vamos doçar esse dia?",
    "Que tal organizar a semana?",
    "__date__", // marcador: substituído pela data formatada
  ];
  const getDailyMessage = () => {
    const today = new Date();
    const key = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
    let h = 0;
    for (let i = 0; i < key.length; i++) {
      h = ((h << 5) - h) + key.charCodeAt(i);
      h |= 0;
    }
    const idx = Math.abs(h) % DAILY_MESSAGES.length;
    const msg = DAILY_MESSAGES[idx];
    return msg === "__date__" ? hojeFormatado() : msg;
  };

  /**
   * Mensagem inteligente contextual — retorna a mais relevante do momento.
   * Ordem de prioridade:
   *  1. Pedidos atrasados (urgente)
   *  2. Próxima entrega hoje (com horário)
   *  3. Entregas de hoje (contagem)
   *  4. Aniversariante próximo
   *  5. Comparativo semanal (vendas subiram)
   *  6. Meta bateu (faturamento alto)
   *  7. Início de semana (segunda)
   *  8. Sexta-feira
   *  9. Fallback motivacional
   * Retorna { icon, prefix, highlight, suffix, tone } — tone define cor.
   */
  const getSmartMessage = (): { Icone: Icon; prefix: string; highlight?: string; suffix?: string; tone: "danger" | "info" | "success" | "warning" | "neutral" } => {
    // 1. Pedidos atrasados
    if (counts.pedidosAtrasados > 0) {
      return {
        Icone: WarningCircle,
        prefix: "",
        highlight: `${counts.pedidosAtrasados} ${counts.pedidosAtrasados === 1 ? "pedido atrasado" : "pedidos atrasados"}`,
        suffix: " — precisa de atenção",
        tone: "danger",
      };
    }
    // 2. Próxima entrega hoje com horário
    if (proximaEntregaHoje?.hora) {
      const agora = new Date();
      const diffMin = minutosDoDia(proximaEntregaHoje.hora) - (agora.getHours() * 60 + agora.getMinutes());
      if (diffMin > 0 && diffMin < 6 * 60) {
        const tempo = diffMin < 60 ? `${diffMin}min` : `${Math.floor(diffMin / 60)}h${diffMin % 60 > 0 ? ` ${diffMin % 60}min` : ""}`;
        return {
          Icone: Clock,
          prefix: "Próxima entrega em ",
          highlight: tempo,
          suffix: ` — ${proximaEntregaHoje.cliente}`,
          tone: "info",
        };
      }
    }
    // 3. Entregas de hoje
    if (counts.entregasHoje > 0) {
      return {
        Icone: Package,
        prefix: "Você tem ",
        highlight: `${counts.entregasHoje} ${counts.entregasHoje === 1 ? "entrega" : "entregas"}`,
        suffix: " hoje",
        tone: "info",
      };
    }
    // 4. Aniversariante próximo
    if (aniversariantesDetalhe) {
      const primeiroNome = aniversariantesDetalhe.nome.split(" ")[0];
      const quando = aniversariantesDetalhe.dias === 0 ? "hoje" : aniversariantesDetalhe.dias === 1 ? "amanhã" : `em ${aniversariantesDetalhe.dias} dias`;
      return {
        Icone: Cake,
        prefix: "",
        highlight: `${primeiroNome} faz aniversário`,
        suffix: ` ${quando}`,
        tone: "warning",
      };
    }
    // 5. Comparativo semanal (subiu)
    if (resumoAnterior.vendas > 0 && resumoSemana.vendas > resumoAnterior.vendas) {
      const pct = Math.round(((resumoSemana.vendas - resumoAnterior.vendas) / resumoAnterior.vendas) * 100);
      if (pct >= 5) {
        return {
          Icone: TrendUp,
          prefix: "",
          highlight: `+${pct}%`,
          suffix: " em vendas vs semana passada",
          tone: "success",
        };
      }
    }
    // 6. Meta bateu (faturamento alto)
    if (resumoSemana.vendas >= 1000) {
      return {
        Icone: Confetti,
        prefix: "Você faturou ",
        highlight: formatCurrency(resumoSemana.vendas),
        suffix: " nesta semana!",
        tone: "success",
      };
    }
    // 7. Segunda-feira
    const diaSemana = new Date().getDay();
    if (diaSemana === 1 && counts.entregasHoje === 0 && proximasEntregas.length > 0) {
      return {
        Icone: RocketLaunch,
        prefix: "Nova semana, ",
        highlight: `${proximasEntregas.length} ${proximasEntregas.length === 1 ? "pedido agendado" : "pedidos agendados"}`,
        tone: "info",
      };
    }
    // 8. Sexta-feira
    if (diaSemana === 5) {
      return {
        Icone: Confetti,
        prefix: "Sextou! ",
        highlight: "Bora fechar a semana",
        tone: "warning",
      };
    }
    // 9. Fallback — mensagem motivacional (rotativa por dia)
    return {
      Icone: Sparkle,
      prefix: getDailyMessage(),
      tone: "neutral",
    };
  };

  // 4.01: a etiqueta do plano fica ao lado do nome quando cabe; se não cabe, desce pra linha da data (o topo não cresce)
  const saudacaoRef = useRef<HTMLDivElement>(null);
  const [tagEmbaixo, setTagEmbaixo] = useState(false);
  useLayoutEffect(() => {
    const el = saudacaoRef.current;
    if (!el) return;
    const medir = () => {
      const nomeEl = el.querySelector("h1 > span:first-child") as HTMLElement | null;
      const tagEl = el.querySelector(".ini-plan-tag--pc, .ini-plan-tag--mob") as HTMLElement | null;
      const tags = Array.from(el.querySelectorAll(".ini-plan-tag")) as HTMLElement[];
      const larguraTag = Math.max(0, ...tags.map(t => t.offsetWidth));
      if (!nomeEl || !tagEl || !larguraTag) return;
      // largura do nome inteiro, sem a reticência (mede um instante sem encolher)
      const antes = nomeEl.style.flex;
      nomeEl.style.flex = "none";
      const larguraNome = nomeEl.getBoundingClientRect().width;
      nomeEl.style.flex = antes;
      setTagEmbaixo(larguraNome + 8 + larguraTag > el.clientWidth);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    document.fonts?.ready.then(medir);
    return () => ro.disconnect();
  }, [profile]);

  // Detecta plano PRO ativo (mostra a coroinha)
  const isPro = (() => {

    if (profile?.plano !== "pro") return false;
    if (!profile.pro_expira_em) return true;
    return new Date(profile.pro_expira_em) > new Date();
  })();

  const limiteProdutos = typeof profile?.limite_produtos_gratis === "number" && profile.limite_produtos_gratis > 0 ? profile.limite_produtos_gratis : LIMITE_PRODUTOS_GRATIS;
  // (20/11) a situação da loja no quadro do celular: a mesma do menu do computador, em versão curta
  const lojaAgora = (() => {
    const pl = profile as (typeof profile & { loja_pausada?: boolean | null; horario?: unknown; dias_fechados?: unknown }) | null;
    if (pl?.loja_pausada === true) return { tom: "pausada", txt: "Pausada" };
    const st = pl ? situacaoDaLoja(horarioComFechados(pl.horario, pl.dias_fechados)) : null;
    if (!st) return { tom: "aberta", txt: "No ar" };
    const h = (min: number) => { const m = min % 60; return `${Math.floor(min / 60) % 24}h${m ? String(m).padStart(2, "0") : ""}`; };
    if (st.aberto) return { tom: "aberta", txt: `Aberta · até ${h(st.fecha)}` };
    return { tom: "fechada", txt: st.abre && st.abre.dias === 0 ? `Fechada · abre ${h(st.abre.minutos)}` : "Fechada agora" };
  })();

  const hojeFormatado = () => {
    const d = new Date();
    // (09/11) celular: dia da semana curto ("Seg, 9 de novembro") pra caber numa linha ao lado do "7 dias grátis"
    const sem = d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
    const s = `${sem}, ${d.toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}`;
    return s.charAt(0).toUpperCase() + s.slice(1);
  };

  // ─── Carregar dados ───
  // 11/10: o app instalado fica aberto dias. Antes só carregava ao trocar de conta: de manhã o "Seu dia" era o de ontem.
  // Agora recarrega quando vira o dia e quando a pessoa volta pro app (por trás, sem trocar a tela por "Carregando…").
  const hoje = useDiaAtual();
  const numCarga = useRef(0);          // só vale a resposta da última busca
  const contaNaTela = useRef<string | null>(c0?.uid ?? null); // a conta que já tem dados na tela
  const telaBoa = useRef<string | null>(c0 ? `${c0.uid}|${c0.dia}` : null);     // "conta|dia" da última busca que deu certo (null: a tela está em erro ou carregando)
  useEffect(() => {
    if (!profile?.id) return;
    carregarTudo(contaNaTela.current === profile.id);
  }, [profile?.id, hoje]);
  // (6.157) gera as contas fixas que ficaram pra trás (uma vez por sessão, por trás): os totais do A pagar
  // ficam certos sem precisar abrir a tela A pagar
  useEffect(() => { if (profile?.id) void garantirContasFixas(profile.id); }, [profile?.id, hoje]);
  useAoVoltar(() => { if (profile?.id) carregarTudo(true); });
  // (6.71) pedido novo chegou com o Início aberto: recarrega sem piscar e ele aparece no topo (antes só saindo e voltando)
  useEffect(() => {
    const chegou = () => { if (profile?.id) { cacheInicio = null; void carregarTudo(true); } };
    window.addEventListener("doonly:pedido-chegou", chegou);
    return () => window.removeEventListener("doonly:pedido-chegou", chegou);
  }, [profile?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // 11/10: a leitura do perfil falhou (1º acesso sem internet, por exemplo): avisa com "Tentar de novo".
  // Antes ficava em "Olá," com "Seu dia: Carregando…" sem fim, porque a busca do dia nem chegava a começar.
  useEffect(() => {
    if (profile?.id) return;
    const falhou = () => { if (!perfilAtual()?.id) { setErroCarga(true); setLoading(false); } };
    if (!carregandoPerfil) { falhou(); return; }
    const t = window.setTimeout(falhou, 15000); // rede que não responde nem com erro
    return () => window.clearTimeout(t);
  }, [profile?.id, carregandoPerfil]);
  const tentarDeNovo = async () => {
    if (profile?.id) { carregarTudo(); return; }
    setLoading(true); setErroCarga(false);
    try { await refetchProfile(); } catch { /* cai no aviso de novo */ }
    if (!perfilAtual()?.id) { setErroCarga(true); setLoading(false); } // com o perfil na mão, a busca do dia começa sozinha
  };

  // Onboarding: verifica se cliente é novo (sem produtos/clientes/cardápio publicado)
  // pra mostrar empty state contextual em vez do "Novo pedido" como destaque
  useEffect(() => {
    if (!profile?.id) return;
    (async () => {
      const [prodRes, cliRes] = await Promise.all([
        supabase.from("produtos").select("id", { count: "exact", head: true }).eq("user_id", profile.id),
        supabase.from("clientes").select("id", { count: "exact", head: true }).eq("user_id", profile.id),
      ]);
      setQtdProdutos(typeof prodRes.count === "number" ? prodRes.count : null);
      setOnboarding({
        produtosCount: prodRes.count || 0,
        clientesCount: cliRes.count || 0,
        // Cardápio "publicado" = tem código público (gerado no cadastro) + nome_loja preenchido
        cardapioPublicado: !!(profile.codigo_publico && profile.nome_loja),
        loading: false,
      });
    })();
  }, [profile?.id, profile?.codigo_publico, profile?.nome_loja]);

  /** `semPiscar === true`: atualiza por trás (voltou pro app, virou o dia), sem mostrar "Carregando…". */
  const carregarTudo = async (semPiscar?: unknown) => {
    if (!profile?.id) return;
    const n = ++numCarga.current;
    const porTras = semPiscar === true;
    if (!porTras) { setLoading(true); setErroCarga(false); telaBoa.current = null; }
    const userId = profile.id;
    const chaveDaBusca = `${userId}|${dataISO(new Date())}`;
    // busca por trás que falha (voltou pro app ainda sem sinal): se a tela já mostra os dados certos de hoje, ficam como estão
    const manterTela = () => porTras && telaBoa.current === chaveDaBusca;
    try {
      const hoje = new Date();
      // (07/10 · 3.02) "hoje" no horário do Brasil: antes vinha no horário de Londres e, depois das 21h, já era amanhã
      const hojeISO = dataISO(hoje);

      const inicio7d = new Date(hoje); inicio7d.setDate(hoje.getDate() - 7);
      const inicio14d = new Date(hoje); inicio14d.setDate(hoje.getDate() - 14);
      const inicio30d = new Date(hoje); inicio30d.setDate(hoje.getDate() - 30);
      // (23/10) o gráfico compara com o período anterior: busca 62 dias (os 30 do gráfico e os 30 de antes;
      // no "Este mês", o mês passado inteiro desde o dia 1)
      const inicio60d = new Date(hoje); inicio60d.setDate(hoje.getDate() - 61);
      const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);

      const [
        pedidosPendentesRes,
        entregasHojeRes,
        clientesRes,
        pedidosSemanaRes,
        pedidosSemanaAntRes,
        entradasRes,
        proximasEntregasRes,
        pedidosAtrasadosRes,
        proximaEntregaHojeRes,
        semanaRes,
        fixosRes,
      ] = await Promise.all([
        // Pedidos pendentes (aguardando confirmação). (16/10) Vem a lista: o cartão do topo mostra o pedido e aceita ali mesmo
        supabase
          .from("pedidos")
          .select("id, numero, cliente_nome, data_entrega, valor_total, created_at, status, origem, pedido_itens(nome_produto, quantidade, valor_unitario, personalizacoes, produtos(forma_venda, imagem_url))")
          .eq("user_id", userId)
          .in("status", STATUS_PENDENTES)
          .order("created_at", { ascending: true })
          .limit(50),
        // Entregas de hoje (qualquer status ativo). (10/10) Traz também o valor de cada uma, pro "R$ X em entregas hoje"
        // do computador: antes ele somava só as 5 primeiras da lista "Próximas entregas".
        supabase
          .from("pedidos")
          .select("valor_total, status, origem")
          .eq("user_id", userId)
          .eq("data_entrega", hojeISO)
          .in("status", STATUS_ATIVOS),
        // Clientes com data de nascimento — pra calcular aniversariantes
        supabase
          .from("clientes")
          .select("nome, data_nascimento")
          .eq("user_id", userId)
          .not("data_nascimento", "is", null),
        // Vendas dos últimos 7 dias
        supabase
          .from("pedidos")
          .select("id, valor_total")
          .eq("user_id", userId)
          .gte("created_at", inicio7d.toISOString())
          .not("status", "in", "(cancelado,recusado,aguardando_aceite,novo,pendente)"), // (27/10) pedido ainda não aceito não é venda
        // Vendas dos 7 dias anteriores (pra variação)
        supabase
          .from("pedidos")
          .select("id, valor_total")
          .eq("user_id", userId)
          .gte("created_at", inicio14d.toISOString())
          .lt("created_at", inicio7d.toISOString())
          .not("status", "in", "(cancelado,recusado,aguardando_aceite,novo,pendente)"), // (27/10) pedido ainda não aceito não é venda
        // O que entrou no caixa (07/10 · 3.08): a mesma regra do "Recebido no mês" do Financeiro. Uma busca só serve
        // o número do mês e o gráfico (60 dias: o período e o anterior); por isso começa no dia mais antigo dos dois.
        entradasNoPeriodo(userId, dataISO(inicio60d < inicioMes ? inicio60d : inicioMes), hojeISO),
        // Próximas entregas DEPOIS de hoje (15/10): as de hoje já vêm na última busca; antes vinham duas vezes
        supabase
          .from("pedidos")
          .select("id, numero, cliente_nome, data_entrega, valor_total, horario_entrega, tipo_entrega, status, origem, pedido_itens(nome_produto, quantidade, valor_unitario, personalizacoes, produtos(forma_venda, imagem_url))")
          .eq("user_id", userId)
          .gt("data_entrega", hojeISO)
          .in("status", STATUS_ATIVOS)
          .order("data_entrega", { ascending: true })
          .order("horario_entrega", { ascending: true, nullsFirst: false })
          .limit(15),
        // Pedidos atrasados: data passou e ainda não ficou pronto (regra única em lib/pedidoStatus)
        supabase
          .from("pedidos")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
          .lt("data_entrega", hojeISO)
          .in("status", STATUS_AINDA_NAO_PRONTO),
        // TODAS as entregas de hoje ainda não entregues (11/10). Antes vinha só a mais cedo do dia (limit 1), e ela
        // continuava como "próxima" depois da hora. Com todas, a tela escolhe a primeira de agora em diante.
        supabase
          .from("pedidos")
          .select("id, numero, cliente_nome, data_entrega, valor_total, horario_entrega, tipo_entrega, status, origem, pedido_itens(nome_produto, quantidade, valor_unitario, personalizacoes, produtos(forma_venda, imagem_url))")
          .eq("user_id", userId)
          .eq("data_entrega", hojeISO)
          .in("status", STATUS_ATIVOS)
          .order("horario_entrega", { ascending: true, nullsFirst: false })
          .order("id"),
        // (16/10) a faixa de dias (22/10: de 7 dias atrás até daqui a 13)
        supabase
          .from("pedidos")
          .select("id, numero, cliente_nome, data_entrega, valor_total, horario_entrega, tipo_entrega, status, origem, pedido_itens(nome_produto, quantidade, valor_unitario, personalizacoes, produtos(forma_venda, imagem_url))")
          .eq("user_id", userId)
          .gte("data_entrega", dataISO(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 7)))
          .lte("data_entrega", dataISO(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 13)))
          // (22/10) a faixa volta 7 dias: os já entregues também aparecem nos dias que passaram
          .in("status", [...STATUS_ATIVOS, "entregue", "concluido"])
          .limit(500),
        supabase.from("custos_fixos").select("valor, ativo").eq("user_id", userId),
      ]);
      if (n !== numCarga.current) return; // chegou uma busca mais nova
      // o Supabase não lança erro: ele devolve. Sem isso a tela ficava zerada, como se não houvesse pedido nenhum
      const falhou = !!(entregasHojeRes.error || proximasEntregasRes.error || pedidosAtrasadosRes.error || entradasRes.erro || proximaEntregaHojeRes.error);
      if (falhou && manterTela()) return;
      const entregaDoPedido = (p: LinhaPedido): EntregaResumo => ({
        id: p.id,
        cliente: p.cliente_nome || "Cliente",
        data: p.data_entrega,
        valor: Number(p.valor_total) || 0,
        hora: p.horario_entrega || null,
        // 4.06: o que vai e se é retirada, pro destaque e pra lista do "Seu dia"
        produto: p.pedido_itens?.length ? resumoItens(p as Pedido) : null,
        tipo: p.tipo_entrega || null,
        // 4.29: número do pedido e a foto do primeiro produto que tem foto (lista de Próximas entregas)
        numero: p.numero ?? null,
        status: p.status ?? null,
        foto: String((p.pedido_itens || []).map((it: LinhaPedido['pedido_itens'][number]) => (Array.isArray(it.produtos) ? it.produtos[0] : it.produtos)?.imagem_url).find((u: string | null | undefined) => !!u) || "").split(",")[0].trim() || null,
      });

      // Aniversariantes nos próximos 7 dias
      const aniversariantes = calcularAniversariantes(clientesRes.data || []);
      const proxAniv = aniversariantes[0] || null;

      // Resumo semana
      const vendasSemana = (pedidosSemanaRes.data || [])
        .reduce((s: number, p: { valor_total?: number | string | null }) => s + (Number(p.valor_total) || 0), 0);
      const vendasAnt = (pedidosSemanaAntRes.data || [])
        .reduce((s: number, p: { valor_total?: number | string | null }) => s + (Number(p.valor_total) || 0), 0);

      // Gráfico — o que entrou em cada dia nos últimos 60 dias (o gráfico mostra 7 ou 30 e compara com o período anterior)
      const chart = construirChart60d(entradasRes.itens);

      // Recebido no mês: do dia 1 até hoje (igual ao Financeiro)
      const inicioMesISO = dataISO(inicioMes);
      const recebidoMes = Math.round(entradasRes.itens.filter(e => e.data >= inicioMesISO).reduce((s, e) => s + e.valor, 0) * 100) / 100;
      // (30/10 · 5.60) o mês passado do dia 1 até o mesmo dia (ou o último dia, se o mês passado for mais curto)
      const diasMesAnt = new Date(hoje.getFullYear(), hoje.getMonth(), 0).getDate();
      const iniMesAntISO = dataISO(new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1));
      const fimMesAntISO = dataISO(new Date(hoje.getFullYear(), hoje.getMonth() - 1, Math.min(hoje.getDate(), diasMesAnt)));
      const recebidoMesAnt = Math.round(entradasRes.itens.filter(e => e.data >= iniMesAntISO && e.data <= fimMesAntISO).reduce((s, e) => s + e.valor, 0) * 100) / 100;

      // (16/10) as entregas (hoje e próximas) só com pedido aceito: o novo fica no cartão do topo, não aparece duas vezes
      const aceitos = (l: LinhaPedido[] | null) => (l || []).filter(p => !naoAceito(p));
      const hojeAceitos = aceitos(proximaEntregaHojeRes.data);
      const entregasHojeAceitas = aceitos(entregasHojeRes.data);
      const novosLista: PedidoNovo[] = (pedidosPendentesRes.data || []).filter(naoAceito).map((p: LinhaPedido) => {
        const e = entregaDoPedido(p);
        return { id: p.id, numero: p.numero ?? null, cliente: e.cliente, status: p.status, produto: e.produto ?? null, data: p.data_entrega || null, valor: e.valor, criado: p.created_at, foto: e.foto ?? null };
      });
      const novosCounts = {
        pedidosPendentes: novosLista.length,
        entregasHoje: entregasHojeAceitas.length,
        valorEntregasHoje: entregasHojeAceitas.reduce((s: number, p: LinhaPedido) => s + (Number(p.valor_total) || 0), 0),
        aniversariantes: aniversariantes.length,
        recebidoMes,
        pedidosAtrasados: pedidosAtrasadosRes.count || 0,
      };
      const entregasHojeLista = hojeAceitos.map(entregaDoPedido);
      const proximasLista = [...hojeAceitos, ...aceitos(proximasEntregasRes.data)].slice(0, 5).map(entregaDoPedido);
      setCounts(novosCounts);
      const semanaLista = aceitos(semanaRes.data).map(entregaDoPedido);
      const semanaPassadaISO = dataISO(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 7));
      const comparaNovo = { recebidoMesAnt, entregasSemanaPassada: semanaLista.filter(e => e.data === semanaPassadaISO).length };
      setCompara(comparaNovo);
      const fixosMes = ((fixosRes.data as { valor: number | string; ativo?: boolean | null }[]) || []).filter(x => x.ativo !== false).reduce((s2, x) => s2 + (Number(x.valor) || 0), 0);
      setSemana(semanaLista); setTotalFixos(fixosMes);
      setPedidosNovos(novosLista);
      setEntregasDeHoje(entregasHojeLista);
      setDiaDosDados(hojeISO);
      setAniversariantesDetalhe(proxAniv);
      setResumoSemana({ vendas: vendasSemana, pedidos: pedidosSemanaRes.data?.length || 0 });
      setResumoAnterior({ vendas: vendasAnt, pedidos: pedidosSemanaAntRes.data?.length || 0 });
      setChartData(chart);
      setProximasEntregas(proximasLista);
      setErroCarga(falhou);
      telaBoa.current = falhou ? null : chaveDaBusca;
      if (!falhou) {
        cacheInicio = { uid: userId, dia: hojeISO, dados: {
          counts: novosCounts, pedidosNovos: novosLista, semana: semanaLista, totalFixos: fixosMes,
          entregasDeHoje: entregasHojeLista, aniversariantesDetalhe: proxAniv,
          resumoSemana: { vendas: vendasSemana, pedidos: pedidosSemanaRes.data?.length || 0 },
          resumoAnterior: { vendas: vendasAnt, pedidos: pedidosSemanaAntRes.data?.length || 0 },
          chartData: chart, proximasEntregas: proximasLista, compara: comparaNovo } };
      }
    } catch (err) {
      console.error("Erro ao carregar dados do início:", err);
      if (n !== numCarga.current || manterTela()) return;
      setErroCarga(true);
      telaBoa.current = null;
    }
    contaNaTela.current = userId;
    setLoading(false);
  };

  /** Calcula aniversariantes nos próximos 7 dias: hoje até hoje + 6 (ignora ano). */
  const calcularAniversariantes = (clientes: ClienteAniv[]): Array<{ nome: string; dias: number }> => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    return clientes
      .map((c: ClienteAniv) => {
        if (!c.data_nascimento) return null;
        const [, mes, dia] = c.data_nascimento.split("-").map(Number);
        const proximoAniv = new Date(hoje.getFullYear(), mes - 1, dia);
        if (proximoAniv < hoje) proximoAniv.setFullYear(hoje.getFullYear() + 1);
        const dias = Math.round((proximoAniv.getTime() - hoje.getTime()) / 86400000);
        return { nome: c.nome, dias };
      })
      // 11/10: "próximos 7 dias" = hoje até hoje + 6, igual no app inteiro (antes 0 a 7 eram 8 dias)
      .filter((c): c is { nome: string; dias: number } => c !== null && c.dias >= 0 && c.dias <= 6)
      .sort((a, b) => a.dias - b.dias);
  };

  /** Série diária dos últimos 62 dias (do mais antigo para hoje): quanto entrou no caixa em cada dia. */
  const construirChart60d = (entradas: { valor: number; data: string }[]): ChartPoint[] => {
    const hoje = new Date();
    const mapa: Record<string, number> = {};
    entradas.forEach(e => { mapa[e.data] = (mapa[e.data] || 0) + e.valor; });
    const result: ChartPoint[] = [];
    for (let i = 61; i >= 0; i--) {
      const d = new Date(hoje);
      d.setDate(hoje.getDate() - i);
      const iso = dataISO(d);
      result.push({
        iso,
        dia: d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
        valor: mapa[iso] || 0,
      });
    }
    return result;
  };

  // ─── Helpers de render ───
  const formatCurrency = (v: number) =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

  // 11/10: o "hoje" da tela é o dia dos dados que estão nela (os dois mudam juntos quando vira o dia)
  const diaDaTela = diaDosDados || hoje;
  // a próxima entrega de hoje: a primeira com hora de agora em diante (antes era a mais cedo do dia, mesmo já passada)
  const proximaEntregaHoje = diaDaTela === hoje ? (separarEntregasDeHoje(entregasDeHoje, diaDaTela, new Date()).destaque || null) : null;
  // o "Seu dia" recebe TODAS as de hoje + as dos próximos dias (a lista de 5 podia cortar as de hoje pela metade)
  const entregasDoSeuDia = [...entregasDeHoje, ...proximasEntregas.filter(e => e.data !== diaDaTela)];


  // (29/10 · 4.92) computador: a saudação e o resumo do dia vão pro topo, no lugar de "Início"
  const resumoTopo = (() => {
    const hojeTxt = (() => { const t = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }).replace("-feira", ""); return t.charAt(0).toUpperCase() + t.slice(1); })();
    const atr = counts.pedidosAtrasados > 0 ? `${counts.pedidosAtrasados} ${counts.pedidosAtrasados === 1 ? "pedido atrasado" : "pedidos atrasados"}` : "";
    const n = counts.entregasHoje, v = counts.valorEntregasHoje;
    return (<>
      <span className="cab-resumo-dia">{hojeTxt}</span>
      <span aria-hidden="true">·</span>
      {loading ? <span>Carregando…</span> : erroCarga ? <span>Não deu para carregar o seu dia. <button type="button" className="cab-resumo-lk" onClick={tentarDeNovo}>Tentar de novo</button></span>
        : n > 0 ? <span><button type="button" className="cab-resumo-lk" onClick={() => navigate("/agenda")}>{n} {n === 1 ? "entrega hoje" : "entregas hoje"}</button>{v > 0 ? `, somando ${formatCurrency(v)}` : ""}</span>
        : <span>Nenhuma entrega hoje{atr ? "" : " · aproveite para divulgar seu cardápio"}</span>}
      {!loading && !erroCarga && atr && <button type="button" className="ini-dk-selo cab-resumo-selo" onClick={() => navigate("/pedidos?filtro=atrasados")}><i aria-hidden="true" />{atr} · <u>Ver</u></button>}
    </>);
  })();

  // (6.59) Acesso rápido: o mesmo no celular (grade) e no computador (faixa embaixo dos Primeiros passos)
  // (19/11) o tour de balões depois do tutorial saiu (pedido do Bruno)
  // (6.144) computador: enquanto os Primeiros passos não acabam, o Início mostra só eles, no centro (foco total)
  // (6.160) guardado por conta; sem nada guardado (1º acesso ou outra conta) a tela espera os Primeiros passos dizerem
  // se faltam passos, em vez de mostrar o Início inteiro e sumir logo depois
  const chaveFoco = `doonly_ini_foco_${profile?.id || ""}`;
  const lerFoco = (k: string): boolean | null => { try { const v = localStorage.getItem(k); return v === "1" ? true : v === "0" ? false : null; } catch { return null; } };
  const [focoPassos, setFocoPassos] = useState<boolean | null>(() => lerFoco(chaveFoco));
  useEffect(() => { setFocoPassos(lerFoco(chaveFoco)); }, [chaveFoco]);
  // segurança: se os Primeiros passos não responderem (sem internet), mostra o Início normal depois de 4 s
  useEffect(() => { if (focoPassos !== null) return; const t = window.setTimeout(() => setFocoPassos(f => f ?? false), 4000); return () => window.clearTimeout(t); }, [focoPassos]);
  // (09/11) enquanto faltam passos: topo sem busca e sem o (i) do Início (o texto e o tour falam de partes que nem aparecem)
  const focoPC = computador && focoPassos !== false;
  const marcarFoco = (completo: boolean) => { setFocoPassos(!completo); try { if (profile?.id) localStorage.setItem(chaveFoco, completo ? "0" : "1"); } catch { /* sem armazenamento */ } };
  const ATALHOS = [
    /* (6.59) o que ela usa todo dia: Lucratividade e A receber continuam dentro do Financeiro */
    { Icone: CalendarDots,   label: "Agenda",        sub: "Entregas por dia",      path: "/agenda",        key: "agenda" },
    { Icone: Cake,           label: "Produtos",      sub: "Preço, foto, esgotado", path: "/produtos",      key: "produtos" },
    { Icone: Users,          label: "Clientes",      sub: "Quem compra",           path: "/clientes",      key: "clientes" },
    { Icone: FileText,       label: "Orçamentos",    sub: "Propostas para festas", path: "/orcamentos",    key: "orcamentos" },
    { Icone: CurrencyDollar, label: "Financeiro",    sub: "Entradas e saídas",     path: "/financeiro",    key: "financeiro" },
    { Icone: ClipboardText,  label: "Ficha técnica", sub: "Custo e lucro",         path: "/ficha-tecnica", key: "ficha" },
  ];
  // (6.120) computador: o menu da esquerda já leva às telas; aqui ficam as ações que ela faz toda hora (um clique a menos)
  const ACOES_PC: Array<{ Icone: Icon; label: string; ir: () => void }> = [
    { Icone: MaisIc,          label: "Nova venda",      ir: () => navigate("/vendas/novo") },
    { Icone: FileText,        label: "Novo orçamento",  ir: () => navigate(isPro ? "/orcamentos/novo" : "/orcamentos") },
    { Icone: Cake,            label: "Novo produto",    ir: () => navigate("/produtos", { state: { abrirCadastro: true } }) },
    { Icone: ArrowCircleDown, label: "Lançar saída",    ir: () => navigate("/financeiro", { state: { abrir: "saida" } }) },
    { Icone: ArrowCircleUp,   label: "Lançar entrada",  ir: () => navigate("/financeiro", { state: { abrir: "entrada" } }) },
    { Icone: ClipboardText,   label: "Ficha técnica",   ir: () => navigate("/ficha-tecnica") },
  ];

  return (
    <>
    {/* (19/10) computador: a mesma barra de cima das outras telas (no celular fica o hero rosa) */}
    <div className={`ini-dk-cab${focoPC ? " ini-dk-cab--foco" : ""}`}><AppPageHeader title={saudacao} resumo={focoPC ? "Vamos deixar sua loja pronta para vender" : resumoTopo} subtitle="O resumo do seu dia" infoIcon="📈" infoComo={focoPC ? undefined : COMO_INICIO} infoTour={focoPC ? undefined : TOUR_INICIO_PC} infoContent={focoPC ? undefined : <>
      <p><strong>Recebido no mês:</strong> o dinheiro que entrou de verdade neste mês (sinais e pagamentos).</p>
      <p><strong>Pedidos na semana</strong> e <strong>ticket médio:</strong> os pedidos dos últimos 7 dias e quanto cada um vale, em média.</p>
      <p><strong>Entregas hoje:</strong> quantos pedidos saem hoje. A lista completa fica em Próximas entregas e na Agenda.</p>
    </>} /></div>
    <div className={`ini-root${computador && focoPassos !== false ? " ini-root--foco" : ""}${computador && focoPassos === null ? " ini-root--decidindo" : ""}${!computador && focoPassos === true ? " ini-root--foco-cel" : ""}`}>
      {/* ── Hero wine com foto da confeiteira, coroinha (PRO) e sparkles ── */}
      <div className="ini-hero">
        {/* Fundo mobile: ondas vinho (fica recortado pelo border-radius do hero) */}
        <div className="ini-hero-bg" aria-hidden="true">
          <svg className="ini-hero-waves" viewBox="0 0 390 125" preserveAspectRatio="none">
            <path d="M84 125 C 140 116, 196 101, 232 84 S 300 64, 390 58 L 390 125 Z" fill="#4F1E2C" />
            <path d="M232 125 C 250 112, 268 90, 292 76 S 350 58, 390 54 L 390 125 Z" fill="#5B2533" />
          </svg>
        </div>
        {/* Decoração: sparkles brancos sutis sobre o hero rosa */}
        <svg className="ini-hero-sparkles" viewBox="0 0 100 50" preserveAspectRatio="none" aria-hidden="true">
          <g fill="#FFFFFF" opacity="0.5">
            <path d="M18 12 L18.4 13.3 L19.7 13.7 L18.4 14.1 L18 15.4 L17.6 14.1 L16.3 13.7 L17.6 13.3 Z"/>
            <path d="M88 8 L88.5 9.6 L90.1 10.1 L88.5 10.6 L88 12.2 L87.5 10.6 L85.9 10.1 L87.5 9.6 Z"/>
            <path d="M62 22 L62.3 22.9 L63.2 23.2 L62.3 23.5 L62 24.4 L61.7 23.5 L60.8 23.2 L61.7 22.9 Z"/>
            <path d="M40 6 L40.3 6.9 L41.2 7.2 L40.3 7.5 L40 8.4 L39.7 7.5 L38.8 7.2 L39.7 6.9 Z"/>
            <path d="M75 30 L75.3 30.9 L76.2 31.2 L75.3 31.5 L75 32.4 L74.7 31.5 L73.8 31.2 L74.7 30.9 Z"/>
            <path d="M95 38 L95.3 38.9 L96.2 39.2 L95.3 39.5 L95 40.4 L94.7 39.5 L93.8 39.2 L94.7 38.9 Z"/>
          </g>
        </svg>

        {/* Foto da confeiteira — abre o menu da conta (celular e tablet). A câmera, quando não tem foto, abre a escolha da foto. */}
        <div className="ini-profile-wrapper" data-has-photo={avatarDaConta(profile) ? "true" : "false"}>
          <button
            ref={fotoRef}
            className="ini-profile-btn"
            onClick={() => setMenuOpen(o => !o)}
            aria-label="Abrir o menu da conta" aria-haspopup="dialog" aria-expanded={menuOpen}
            title="Menu da conta"
            disabled={uploadingFoto}
          >
            {avatarDaConta(profile)
              ? <img src={avatarDaConta(profile)} alt="" className="ini-profile-img" />
              : <div className="ini-profile-placeholder"><span className="ini-profile-inicial">{(nome || "?").trim().charAt(0).toUpperCase()}</span></div>
            }
          </button>

          {/* Badge de câmera — só quando NÃO tem foto (ou durante upload) */}
          {(!avatarDaConta(profile) || uploadingFoto) && (
          <button
            type="button"
            className="ini-profile-cam"
            onClick={(e) => {
              e.stopPropagation();
              if (!uploadingFoto) fileInputRef.current?.click();
            }}
            aria-label="Colocar uma foto"
            title="Colocar uma foto"
            disabled={uploadingFoto}
            tabIndex={-1}
          >
            {uploadingFoto
              ? <span className="ini-profile-cam-spinner" />
              : <Camera size={16} weight="bold" />}
          </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelected}
            style={{ display: "none" }}
          />
        </div>

        {/* (16/10) celular: o sino com as não lidas (antes só pela foto › Notificações, sem aviso nenhum) */}
        <div className="ini-hero-acoes">
          {/* (22/10) a coroa do PRO do lado do sino (como o Clube do iFood): leva pra assinatura */}
          {/* (09/11) quem não é PRO vê a etiqueta "7 dias grátis" (a coroa sozinha ninguém entendia); PRO fica com a coroa, como selo */}
          {profile && (isPro ? (
            <button type="button" className="selo-teste-cel selo-teste-cel--pro" onClick={() => navigate("/minha-assinatura")} aria-label="Minha assinatura PRO">
              <Crown size={13} weight="fill" aria-hidden="true" />PRO
            </button>
          ) : (
            <SeloOferta aoTocar={() => navigate("/assinar")} />
          ))}
          <button type="button" className={`ini-hero-ac${notifCount > 0 ? " ini-hero-ac--tem sino-tem" : ""}`} onClick={() => navigate("/notificacoes")} aria-label={notifCount > 0 ? `Novidades, ${notifCount} não lida${notifCount > 1 ? "s" : ""}` : "Novidades"} title="Novidades">
            <span key={toque} className={`sino-ic${toque ? " sino-toca" : ""}`}><Bell size={24} weight={notifCount > 0 ? "fill" : "regular"} /></span>
            {notifCount > 0 && <i key={`n${toque}`} className={`ini-hero-bolinha${toque ? " sino-pop" : ""}`}>{notifCount > 9 ? "9+" : notifCount}</i>}
          </button>
        </div>

        {/* Texto da saudação */}
        <div ref={saudacaoRef} className={`ini-hero-greeting${tagEmbaixo ? " ini-hero-greeting--apertado" : ""}`}>
          <h1>
            <span>
              {/* 11/10: sem o perfil e com erro, "Olá!" (antes ficava "Olá," com o nome carregando pra sempre) */}
              {/* (24/10) igual ao computador: "Boa tarde, Bruno". Sem o nome da pessoa, "Olá, <loja>" */}
              {!profile && erroCarga ? "Olá" : profile && nome.trim() ? saudacao : <>Olá,{" "}</>}
              {!profile && erroCarga ? null : profile && nome.trim() ? null : profile ? (
                // 02/10: o nome da confeitaria (o pessoal só se a loja ainda não tiver nome)
                // 09/10 · 4.01: só o nome da loja, sem "Confeitaria", "Doceria" etc., pra caber com a etiqueta do plano
                (nomeCurtoLoja(profile.nome_loja) || "!")
              ) : (
                <span className="ini-hero-name-skel" aria-hidden="true" />
              )}
            </span>
            {/* (22/10) celular: o (?) do Início, como na Dora (o que tem na tela e o tour) */}
            {!computador && focoPassos !== true && <BotaoAjuda c={COMO_INICIO_CEL} rotulo="Início" tipo="pergunta" tour={TOUR_INICIO_CEL} className="ini-ajuda" />}
            {profile && (
              isPro ? (
                <span className="ini-plan-tag ini-plan-tag--pc ini-plan-tag--pro" aria-label="Plano PRO">
                  <img src="/coroa.webp" alt="" className="ini-plan-coroa" aria-hidden="true" />
                  <span>PRO</span>
                </span>
              ) : (
                ETIQUETA_BLACK ? (
                  /* (19/11) Oferta do R$ 1: a mesma etiqueta que vira, também no computador */
                  <span className="ini-plan-tag--pc ini-selo-vira"><SeloOferta pc aoTocar={() => navigate("/assinar")} /></span>
                ) : (
                <button
                  type="button"
                  className={`ini-plan-tag ini-plan-tag--pc ini-plan-tag--upgrade${CLASSE_SELO}`}
                  onClick={() => navigate("/assinar")}
                  aria-label={CTA_PRO}
                >
                  <img src="/coroa.webp" alt="" className="ini-plan-coroa" aria-hidden="true" />
                  <span>{SELO_OFERTA}</span>
                </button>
                )
              )
            )}
          </h1>
          {/* Data — só mobile (embaixo do nome) */}
          {/* 4.01: no celular a etiqueta do plano fica ao lado da data, e o nome da loja ganha a linha inteira */}
          <div className="ini-hero-sub">
            <p className="ini-hero-data-mobile">{hojeFormatado()}</p>
              {profile && (
                isPro ? (
                  <span className="ini-plan-tag ini-plan-tag--mob ini-plan-tag--pro" aria-label="Plano PRO">
                    <img src="/coroa.webp" alt="" className="ini-plan-coroa" aria-hidden="true" />
                    <span>PRO</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    className={`ini-plan-tag ini-plan-tag--mob ini-plan-tag--upgrade${CLASSE_SELO}`}
                    onClick={ETIQUETA_SEM_TOQUE ? undefined : () => navigate("/assinar")}
                    tabIndex={ETIQUETA_SEM_TOQUE ? -1 : undefined} style={ETIQUETA_SEM_TOQUE ? { cursor: "default" } : undefined}
                    aria-label={ETIQUETA_SEM_TOQUE ? SELO_TESTE : CTA_PRO}
                  >
                    <img src="/coroa.webp" alt="" className="ini-plan-coroa" aria-hidden="true" />
                    <span>{SELO_TESTE}</span>
                  </button>
                )
              )}
          </div>
          {(() => {
            const msg = getSmartMessage();
            return (
              <p className={`ini-hero-msg ini-hero-msg--${msg.tone}`}>
                <span className="ini-hero-msg-icon" aria-hidden="true"><msg.Icone size={20} weight="bold" /></span>
                {msg.prefix && <span>{msg.prefix}</span>}
                {msg.highlight && <span className="ini-hero-msg-hl">{msg.highlight}</span>}
                {msg.suffix && <span>{msg.suffix}</span>}
              </p>
            );
          })()}
        </div>

        {/* Menu da foto: o mesmo de todas as telas (07/10 · 2.98) */}
        <MenuConta aberto={menuOpen} aoFechar={() => setMenuOpen(false)} ancora={fotoRef} />
      </div>

      {/* (29/10 · 4.93) computador: os Primeiros passos vêm antes dos números (pra loja nova os números estão zerados) */}
      {computador && <section className="ini-section ini-pp ini-pp--topo"><PrimeirosPassos onEstado={marcarFoco} /></section>}
      {/* (6.71) computador: pedido novo para aceitar (e atrasados) no topo, como no celular: antes só tocava e não aparecia no Início */}
      {computador && !loading && !erroCarga && (pedidosNovos.length > 0 || counts.pedidosAtrasados > 0) && (
        <section className="ini-novos-pc">
          <PedidosNovosTopo novos={pedidosNovos} atrasados={counts.pedidosAtrasados}
            aoAceitar={(id) => { cacheInicio = null; setPedidosNovos(l => l.filter(p => p.id !== id)); void carregarTudo(true); return false; }} />
        </section>
      )}
      {/* (6.66) computador: Acesso rápido à esquerda (3 × 2) e o link do cardápio à direita, lado a lado */}
      {computador && (
        <div className="ini-topo-pc">
          <section className="ini-at-pc" aria-label="Ações rápidas">
            {ACOES_PC.map(item => (
              <button key={item.label} type="button" className="ini-at-pc-it" onClick={item.ir}>
                <span className="ini-at-pc-ic" aria-hidden="true"><item.Icone size={22} weight="bold" /></span>
                <span className="ini-at-pc-tx"><b>{item.label}</b></span>
              </button>
            ))}
          </section>
          <div className="ini-link-topo"><LinkDeVendas /></div>
        </div>
      )}
      {/* ══ Computador (≥1100px): topo rosa com o resumo do dia + números (30/09) ══ */}
      {(() => {
        const aReceberHoje = counts.valorEntregasHoje; // todas as entregas de hoje (não só as 5 da lista)
                const partes: string[] = [];
        if (counts.entregasHoje > 0) partes.push(`${counts.entregasHoje} ${counts.entregasHoje === 1 ? "entrega" : "entregas"} hoje`);
        const txtAtrasados = counts.pedidosAtrasados > 0 ? `${counts.pedidosAtrasados} ${counts.pedidosAtrasados === 1 ? "pedido atrasado" : "pedidos atrasados"}` : "";
        // (21/10) o atraso saiu da frase: virou um selo vermelho ao lado do "Bom dia"
        // (24/10) "2 entregas hoje · R$ 765,80 em entregas hoje" repetia; agora "2 entregas hoje, somando R$ 765,80"
        if (aReceberHoje > 0) { if (partes.length) partes[partes.length - 1] += `, somando ${formatCurrency(aReceberHoje)}`; else partes.push(`${formatCurrency(aReceberHoje)} em entregas hoje`); }
        return (
          <div className="ini-dk">
            <div className="ini-dk-top">
              <div className="ini-dk-txt">
                <div className="ini-dk-ola">
                  <h1>{saudacao}</h1>
                  {!loading && !erroCarga && txtAtrasados && (
                    <button type="button" className="ini-dk-selo" onClick={() => navigate("/pedidos?filtro=atrasados")}>
                      <i aria-hidden="true" />{txtAtrasados} · <u>Ver</u>
                    </button>
                  )}
                </div>
                <p>
                  {loading ? "Carregando…" : erroCarga ? <>Não deu para carregar o seu dia. Confira a internet. <button type="button" className="ini-dk-atr" onClick={tentarDeNovo}>Tentar de novo</button></> : !partes.length ? (txtAtrasados ? "Nenhuma entrega hoje" : "Nenhuma entrega hoje · aproveite para divulgar seu cardápio")
                    : partes.join(" · ")}
                </p>
              </div>
              <div className="ini-dk-bts">
                {/* (22/10) o "Nova venda" saiu daqui: já é o 2º item do menu da esquerda */}
              </div>
            </div>
          </div>
        );
      })()}

      {/* (01/11 · 5.99) celular, primeira abertura do dia: um esqueleto enquanto carrega. Antes as partes apareciam e o
          "pedido novo" entrava por cima de tudo, empurrando a tela uns 140 px para baixo bem na hora do toque. */}
      {!computador && loading && (
        <div className="ini-esq" aria-busy="true" aria-label="Carregando o seu dia">
          <i className="ini-esq-b ini-esq-b--busca" /><i className="ini-esq-b ini-esq-b--dia" />
          <div className="ini-esq-grade"><i className="ini-esq-b" /><i className="ini-esq-b" /><i className="ini-esq-b" /><i className="ini-esq-b" /></div>
        </div>
      )}
      {!computador && !loading && (
      <div className="ini-content">
        {/* ── Coluna principal ── */}
        <div className="ini-main">

      {/* (22/10) busca rápida, como na Dora: acha qualquer tela ou ação ("pix", "cupom", "horário"…) */}
      <section className="ini-section ini-section--busca">
        <button type="button" className="ini-busca" onClick={abrirBuscaRapida}>
          <MagnifyingGlass size={20} aria-hidden="true" /><span>Buscar no app</span>
        </button>
        {/* (20/11) a Doo entrou na barra da busca: uma barra só no topo (antes eram duas, uma embaixo da outra) */}
        <button type="button" className="ini-busca-doo" onClick={() => abrirDooIA("")} aria-label="Perguntar à Doo">
          <img src="/Sistema/doo.webp" alt="" aria-hidden="true" />Doo
        </button>
      </section>

      {/* (20/11) celular: o que entrou no mês e a situação da loja (antes só o computador mostrava) */}
      {!erroCarga && (
        <section className="ini-section ini-faixa">
          <button type="button" onClick={() => navigate("/financeiro")}>
            <small>Recebido no mês</small><b>{formatCurrency(counts.recebidoMes)}</b>
          </button>
          <button type="button" onClick={() => navigate("/cardapio")}>
            <small>Sua loja</small><b><i className={`ini-faixa-luz ${lojaAgora.tom}`} aria-hidden="true" />{lojaAgora.txt}</b>
          </button>
        </section>
      )}

      {/* (16/10) celular: pedido novo pra aceitar e atrasados no topo, logo embaixo do "Olá" (antes uma faixa embaixo do Acesso rápido) */}
      {!loading && !erroCarga && (pedidosNovos.length > 0 || counts.pedidosAtrasados > 0) && (
        <section className="ini-section ini-section--novos">
          <PedidosNovosTopo novos={pedidosNovos} atrasados={counts.pedidosAtrasados}
            aoAceitar={(id) => {
              cacheInicio = null; setPedidosNovos(l => l.filter(p => p.id !== id)); void carregarTudo(true);
              // celular, primeira vez: destaque no "Pedidos" do menu de baixo
              const chave = `pedido_aceito_${profile?.id}`;
              const menu = document.querySelector('.bottom-nav .bn-item[href="/pedidos"]');
              if (!profile?.id || jaViuDestaque(chave) || !menu || !(menu as HTMLElement).offsetParent) return false;
              marcarDestaque(chave); setDestaquePedidos(true); return true;
            }} />
        </section>
      )}

      {destaquePedidos && (
        <Destaque alvo='.bottom-nav .bn-item[href="/pedidos"]' raio={14} titulo="Pedido aceito" texto="Todos os seus pedidos ficam aqui, em Pedidos."
          acao="Ver pedidos" aoAcao={() => { setDestaquePedidos(false); navigate("/pedidos"); }} aoFechar={() => setDestaquePedidos(false)} />
      )}

      {/* ── Seu dia (07/10 · 3.04): o resumo do dia no celular e no tablet. No computador ele já está no topo rosa. ── */}
      <section className="ini-section ini-section--dia">
        <SeuDia
          carregando={loading} erro={erroCarga} aoTentar={tentarDeNovo}
          entregasHoje={counts.entregasHoje} atrasados={counts.pedidosAtrasados} novos={counts.pedidosPendentes}
          proximas={entregasDoSeuDia} hoje={diaDaTela} semana={semana}
        />
      </section>

      {/* (16/10) quanto dos custos fixos o mês já pagou (só com custos fixos cadastrados) */}
      {!computador && !loading && !erroCarga && totalFixos > 0 && (
        <section className="ini-section ini-section--fixos">
          <CustosDoMes recebido={counts.recebidoMes} fixos={totalFixos} />
        </section>
      )}

      {/* (4.27) Abrir e pausar os pedidos do cardápio na hora (no computador fica no cartão do link, na lateral) */}
      {/* (22/10) abrir e pausar a loja saiu do Início no celular: fica no Cardápio digital */}

      {/* ── Primeiros passos (02/10) — some quando ela termina.
             (07/10 · 2.94) Passou a aparecer em todos os aparelhos: é o único guia depois das boas-vindas (o tour saiu). ── */}
      {!computador && (
        <section className="ini-section ini-section--checklist-top ini-pp">
          {/* (09/11) celular: enquanto faltam passos, o Início mostra só eles, com os 8 passos abertos */}
          <PrimeirosPassos onEstado={marcarFoco} todosAbertos={focoPassos === true} />
        </section>
      )}


      {/* (13/10) no computador o menu da esquerda já tem tudo isso: a grade só repetia os mesmos atalhos */}
      <style>{"@media (min-width: 901px) { .ini-main .ini-section--nav { display: none !important; } } .ini-falta:empty { display: none !important; }"}</style>
      <section className="ini-section ini-section--nav">
        {/* Título da grade — muda de "Acesso rápido" pra "Explorar" durante onboarding */}
        {/* (20/11) grátis: quantos produtos já usou do limite */}
        {!isPro && qtdProdutos !== null && (
          <button type="button" className="ini-limite" disabled={ETIQUETA_SEM_TOQUE} onClick={() => abrirConvitePro("produtos")}>
            <span><b>{Math.min(qtdProdutos, limiteProdutos)} de {limiteProdutos} produtos</b><i aria-hidden="true"><u style={{ width: `${Math.min(100, Math.round((qtdProdutos / limiteProdutos) * 100))}%` }} /></i></span>
            <em><Crown size={15} weight="fill" aria-hidden="true" />Sem limite no PRO{!ETIQUETA_SEM_TOQUE && <CaretRight size={13} weight="bold" aria-hidden="true" />}</em>
          </button>
        )}
        <h2 className="ini-section-title">
          Acesso rápido{/* (27/10) um nome só (antes virava "Explorar" na conta nova) */}
        </h2>

        <div className="ini-nav-grid">
          {ATALHOS.map((item) => (
            <button key={item.path} className="ini-nav-card" data-nav={item.key} onClick={() => navigate(item.path)}>
              <div className="ini-nav-icon"><item.Icone size={isMobile ? 24 : 20} weight="bold" /></div>
              <div className="ini-nav-meta">
                <span className="ini-nav-label">{item.label}</span>
                <span className="ini-nav-sub">{item.sub}</span>
              </div>
              <CaretRight size={16} weight="bold" className="ini-nav-arrow" />
            </button>
          ))}
        </div>
      </section>

      {/* (13/10) "Pra fazer": o que falta cadastrar pro lucro e o caixa ficarem certos (junta "Complete seu app" e "Suas atualizações").
             (22/10) desceu pra depois do Acesso rápido: os atalhos ficam mais perto do topo */}
      {!computador && (
        <section className="ini-section ini-falta">
          <PraFazer />
        </section>
      )}

      {/* ── Banner promocional (admin configura). (16/10) no celular, logo depois do Acesso rápido: quebra a parte só de texto ── */}
      {!computador && <div className="ini-mobile-banner"><AdminBannerMobile /></div>}
      {/* (6.125) celular: as Novidades logo depois do banner (a fixada e mais 3, passando de lado) */}
      {!computador && <section className="ini-section ini-news-cel"><UpdatesFeed carrossel /></section>}

      {/* ── Recebido nos últimos 30 dias (o que entrou no caixa, igual ao Financeiro) ── */}
      {!computador && (
        <section className="ini-section ini-section--chart">
          {!chartData.some(d => (d.valor || 0) > 0) && (
            <div className="ini-chart-header">
              <h2 className="ini-section-title">Recebido (30 dias)</h2>
            </div>
          )}
          <div className="ini-chart-card">
            {(() => {
              const temDados = chartData.some(d => (d.valor || 0) > 0);
              // (15/10) sem internet não mostra "Nada recebido ainda": avisa o erro; carregando também não
              if (erroCarga) return <p className="ini-dk-vazio">Não deu para carregar o gráfico. <button type="button" className="ini-dk-tentar" onClick={tentarDeNovo}>Tentar de novo</button></p>;
              if (loading && !temDados) return <p className="ini-dk-vazio">Carregando…</p>;
              return temDados ? (
                <div className="ini-chart-inner" style={{ width: "100%", minWidth: 0 }}>
                  {/* initialDimension: evita o aviso "width(-1) and height(-1)" no primeiro desenho, antes de medir o espaço */}
                  <Suspense fallback={null}><GraficoRecebido dados={chartData} /></Suspense>
                </div>
              ) : (
                <TelaVazia compacta icone={<ChartLineUp size={30} />} titulo="Nada recebido ainda" texto="O gráfico aparece aqui quando entrar o primeiro pagamento." />
              );
            })()}
          </div>
        </section>
      )}
        </div>

        {/* (22/10) Novidades saíram do Início no celular: ficam no Menu, com a bolinha de não lida */}

      </div>
      )}

      {/* ══ (21/10) Computador: uma grade só. Passos (conta nova) ou o link de vendas em destaque; gráfico com os custos
             fixos do lado; próximas entregas com o Pra fazer do lado; notícias numa linha na largura toda. ══ */}
      {computador && (
        <div className="ini-dkg">
          {/* Recebido nos últimos 30 dias (o que entrou no caixa, igual ao Financeiro) */}
          <section className="ini-section ini-section--chart dkg-graf">
            {/* (23/10) com recebimentos, o próprio gráfico mostra o título, o total e a comparação */}
            {!chartData.some(d => (d.valor || 0) > 0) && (
              <div className="ini-chart-header">
                <h2 className="ini-section-title">Recebido (30 dias)</h2>
              </div>
            )}
            <div className="ini-chart-card">
              {(() => {
                const temDados = chartData.some(d => (d.valor || 0) > 0);
                // (15/10) sem internet não mostra "Nada recebido ainda": avisa o erro; carregando também não
                if (erroCarga) return <p className="ini-dk-vazio">Não deu para carregar o gráfico. <button type="button" className="ini-dk-tentar" onClick={tentarDeNovo}>Tentar de novo</button></p>;
                if (loading && !temDados) return <p className="ini-dk-vazio">Carregando…</p>;
                return temDados ? (
                  <div className="ini-chart-inner" style={{ width: "100%", minWidth: 0 }}>
                    {/* initialDimension: evita o aviso "width(-1) and height(-1)" no primeiro desenho, antes de medir o espaço */}
                    <Suspense fallback={null}><GraficoRecebido dados={chartData} /></Suspense>
                  </div>
                ) : (
                  <TelaVazia compacta icone={<ChartLineUp size={30} />} titulo="Nada recebido ainda" texto="O gráfico aparece aqui quando entrar o primeiro pagamento." />
                );
              })()}
            </div>
          </section>
          {!erroCarga && (
            <section className="dkg-custos">
              {loading ? <div className="cdm dkg-carregando" /> : <CustosDoMes recebido={counts.recebidoMes} fixos={totalFixos} mostrarVazio comContas />}
            </section>
          )}
          <div className="ini-dk-card dkg-entregas">
            <div className="ini-dk-ct"><span>Próximas entregas</span><button type="button" onClick={() => navigate("/agenda")}>Ver agenda <CaretRight size={16} weight="bold" aria-hidden="true" /></button></div>
            {/* (15/10) carregando e erro não aparecem como "Nenhuma entrega" */}
            {erroCarga ? (
              <p className="ini-dk-vazio">Não deu para carregar as entregas. <button type="button" className="ini-dk-tentar" onClick={tentarDeNovo}>Tentar de novo</button></p>
            ) : loading && proximasEntregas.length === 0 ? (
              <p className="ini-dk-vazio">Carregando…</p>
            ) : proximasEntregas.length === 0 ? (
              /* (20/11) vazio com ícone, frase e botão (antes era uma frase e o resto do cartão em branco) */
              <TelaVazia compacta className="dkg-entregas-vz" icone={<CalendarDots size={30} />} titulo="Nenhuma entrega marcada" texto="Os pedidos aceitos aparecem aqui."
                acao={counts.pedidosPendentes > 0
                  ? <Botao onClick={() => navigate("/pedidos?filtro=aguardando")}>{counts.pedidosPendentes === 1 ? "Ver o pedido para aceitar" : `Ver os ${counts.pedidosPendentes} pedidos para aceitar`}</Botao>
                  : <Botao variante="secundario" onClick={() => navigate("/vendas/novo")}>Nova venda</Botao>} />
            ) : proximasEntregas.map(e => {
              const d = new Date(e.data + "T12:00:00");
              const mes = d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
              // mesmo formato do celular: "Hoje às 23:30", "Amanhã às 10:00", "Terça às 10:00" (o dia já está no quadradinho)
              const dias = Math.round((d.getTime() - new Date(dataISO(new Date()) + "T12:00:00").getTime()) / 86400000);
              const semana = d.toLocaleDateString("pt-BR", { weekday: "long" }).replace("-feira", "");
              const quando = dias === 0 ? "Hoje" : dias === 1 ? "Amanhã" : semana.charAt(0).toUpperCase() + semana.slice(1);
              return (
                <button type="button" key={e.id} className="ini-dk-en" onClick={() => navigate(`/pedidos/${e.id}`)}>
                  <span className="ini-dk-dt"><b>{String(d.getDate()).padStart(2, "0")}</b><small>{mes}</small></span>
                  <span className="ini-dk-ei"><b>{e.cliente}</b>{e.produto && <small>{e.produto}</small>}<small className="ini-dk-qd"><Clock size={14} weight="bold" aria-hidden="true" />{quando}{e.hora ? ` às ${String(e.hora).slice(0, 5)}` : ""}</small></span>
                  <span className="ini-dk-ev">{formatCurrency(e.valor)}</span>
                </button>
              );
            })}
          </div>
          <section className="ini-section ini-falta dkg-fazer">
            <PraFazer />
          </section>
          {/* (6.120) os 4 números logo depois das entregas e do Pra fazer: o resumo antes do gráfico */}
          <div className="dkg-cheio dkg-kpis">
          <div className="ini-dk-kpis">
            <div className="ini-dk-kpi">
              <div className="ini-dk-kh"><span><CurrencyDollar size={20} weight="bold" /></span>Recebido no mês</div>
              {/* sem centavos, igual ao Financeiro mostra: os dois lugares têm que exibir o mesmo número */}
              <b>{loading ? "—" : counts.recebidoMes.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</b><small>dinheiro que entrou</small>
              {!loading && <Variacao atual={counts.recebidoMes} anterior={compara.recebidoMesAnt} quando="vs. mês passado" />}
            </div>
            <div className="ini-dk-kpi">
              <div className="ini-dk-kh"><span><Receipt size={20} weight="bold" /></span>Pedidos na semana</div>
              <b>{loading ? "—" : resumoSemana.pedidos}</b><small>últimos 7 dias</small>
              {!loading && <Variacao atual={resumoSemana.pedidos} anterior={resumoAnterior.pedidos} quando="vs. 7 dias antes" />}
            </div>
            <div className="ini-dk-kpi">
              <div className="ini-dk-kh"><span><CalendarDots size={20} weight="bold" /></span>Entregas hoje</div>
              <b>{loading ? "—" : counts.entregasHoje}</b><small>{proximaEntregaHoje?.hora ? `próxima às ${String(proximaEntregaHoje.hora).slice(0, 5)}` : "para entregar"}</small>
              {!loading && <Variacao atual={counts.entregasHoje} anterior={compara.entregasSemanaPassada} quando="vs. semana passada" />}
            </div>
            <div className="ini-dk-kpi">
              <div className="ini-dk-kh"><span><ChartLineUp size={20} weight="bold" /></span>Ticket médio</div>
              <b>{loading ? "—" : formatCurrency(resumoSemana.pedidos ? resumoSemana.vendas / resumoSemana.pedidos : 0)}</b><small>por pedido na semana</small>
              {!loading && <Variacao atual={resumoSemana.pedidos ? resumoSemana.vendas / resumoSemana.pedidos : 0} anterior={resumoAnterior.pedidos ? resumoAnterior.vendas / resumoAnterior.pedidos : 0} quando="vs. 7 dias antes" />}
            </div>
          </div>
          </div>
        </div>
      )}
      {/* (6.66) computador: as Novidades vão por último, depois dos números */}
      {computador && (
        <div className="ini-news-pc">
          <div className="ini-news-col"><UpdatesFeed linha /></div>
          {/* (6.122) do lado das Novidades, o mesmo banner do Início do celular (some sozinho quando não há banner) */}
          <div className="ini-news-banner"><AdminBannerMobile computador /></div>
        </div>
      )}


      <style>{`
        .ini-root {
          font-family: var(--font-base);
          /* (16/11) a folga de baixo soma a barra de gestos do sistema: no app da loja (APK) o último
             bloco (o banner) encostava no menu; env vale 0 na web, então não muda nada lá */
          padding: 0 var(--space-3) calc(6rem + env(safe-area-inset-bottom, 0px));
          display: flex; flex-direction: column;
          max-width: 980px; margin: 0 auto;
          position: relative;
        }

        /* ── Layout 2 colunas ── */
        .ini-content {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
          margin-top: var(--space-4);
        }
        .ini-main {
          display: flex;
          flex-direction: column;
          flex: 1;
          min-width: 0;
        }
        .ini-aside {
          width: 100%;
        }

        /* ── Hero rosa chapado com foto da confeiteira e sparkles ── */
        .ini-hero {
          background: var(--primary);
          border-radius: 0 0 24px 24px;
          padding: 1.25rem 1.25rem 1.25rem 1.75rem;
          /* Full-bleed: estende até a borda da viewport ignorando padding dos pais */
          width: 100vw;
          margin-left: calc(50% - 50vw);
          margin-right: calc(50% - 50vw);
          margin-top: calc(-1 * (var(--pad-page-top) + env(safe-area-inset-top, 0px)));
          padding-top: calc(1.3rem + env(safe-area-inset-top, 0px));
          display: flex;
          flex-direction: row-reverse;
          align-items: center;
          gap: 0.85rem;
          position: relative;
          z-index: 10;
}

        /* Sparkles dourados estáticos */
        .ini-hero-sparkles {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 1;
        }

        /* Texto da saudação */
        .ini-hero-greeting {
          flex: 1;
          min-width: 0;
          position: relative;
          z-index: 2;
        }
        .ini-hero-greeting h1 {
          display: flex; align-items: center; gap: 8px;
          font-size: 1.25rem; font-weight: var(--fw-black);
          color: var(--ui-branco);
          margin: 0; line-height: 1.2;
          letter-spacing: -0.02em;
          min-height: 1.5rem; /* reserva espaço antes do nome carregar */
          min-width: 0;}
        .ini-hero-greeting h1 > span:first-child {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          min-width: 0;
          flex: 0 1 auto;
        }

        .ini-hero-data-mobile {
          font-size: 0.78rem;
          color: rgba(255, 255, 255, 0.85);
          margin: 4px 0 0;
          font-weight: 500;
          line-height: 1.3;
          letter-spacing: 0.01em;
        }
        @media (min-width: 768px) {
          .ini-hero-data-mobile { display: none; }
          .ini-plan-tag--mob { display: none !important; }
        }

        /* ── Mensagem contextual embaixo do nome (hero mobile) ── */
        .ini-hero-msg {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.85rem;
          line-height: 1.35;
          color: rgba(255, 255, 255, 0.9);
          flex-wrap: wrap;
        }
        /* Esconder mensagem no mobile (desktop mantém) */
        @media (max-width: 767.98px) {
          .ini-hero-msg { display: none !important; }
        }
        .ini-hero-msg-icon { display: inline-flex; flex: none; }
        .ini-hero-msg-hl {
          font-weight: 600;
          color: var(--ui-branco);
        }
        /* sobre o rosa, só o branco dá leitura (o rosa claro, o verde e o amarelo sumiam): o destaque vem do peso da letra */
        .ini-hero-msg .ini-hero-msg-hl { color: var(--ui-branco); font-weight: 600; }
        .ini-hero-msg--neutral { color: rgba(255, 255, 255, 0.92); }

        .ini-esq { display: flex; flex-direction: column; gap: 14px; padding: 0 var(--space-4, 16px); margin-top: var(--space-3, 12px); }
        .ini-esq-grade { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .ini-esq-b { display: block; height: 88px; border-radius: 14px; background: linear-gradient(90deg, #F4EFF1 0, #FAF6F8 50%, #F4EFF1 100%) 0 0 / 200% 100%; animation: ini-esq 1.2s linear infinite; }
        .ini-esq-b--busca { height: 48px; } .ini-esq-b--dia { height: 260px; }
        @keyframes ini-esq { to { background-position: -200% 0; } }
        @media (prefers-reduced-motion: reduce) { .ini-esq-b { animation: none; } }
        /* Skeleton do nome enquanto carrega — evita flash de "bem-vinda" grande */
        .ini-hero-name-skel {
          display: inline-block;
          width: 100px;
          height: 0.9em;
          background: rgba(255, 255, 255, 0.3);
          border-radius: 6px;
          animation: iniHeroSkelPulse 1.4s ease-in-out infinite;
          vertical-align: -0.05em;
        }
        @keyframes iniHeroSkelPulse {
          0%, 100% { opacity: 0.35; }
          50%      { opacity: 0.65; }
        }

        /* ── Sino de notificações no hero ── */
        /* ── Wrap da métrica sobreposta ao hero ── */

        .ini-hero-greeting p {
          font-size: var(--font-helper);
          color: rgba(255,255,255,0.78);
          margin: 4px 0 0;
          line-height: 1.35;
        }

        /* ── Foto de perfil grande à esquerda + dropdown ── */
        .ini-profile-wrapper { position: relative; flex-shrink: 0; z-index: 2; }
          .ini-root .ini-hero-acoes { position: relative; z-index: 2; display: flex; gap: 6px; flex: none; }
          .ini-root .ini-hero-ac { position: relative; display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 50%; background: rgba(255, 255, 255, .12); color: var(--ui-branco); cursor: pointer; -webkit-tap-highlight-color: transparent; }
          .ini-root .ini-hero-ac:active { background: rgba(255, 255, 255, .22); }
          .ini-root .ini-hero-bolinha { position: absolute; top: -2px; right: -2px; min-width: 18px; height: 18px; padding: 0 4px; border-radius: 9px; background: var(--ui-rosa-botao, #CC2E66); border: 2px solid var(--vinho-escuro); font-style: normal; font-size: 10.5px; font-weight: 600; line-height: 14px; text-align: center; color: var(--ui-branco); }
          @media (min-width: 901px) { .ini-root .ini-hero-acoes { display: none; } }

        .ini-profile-btn {
          width: 56px; height: 56px; border-radius: var(--radius-full);
          border: 3px solid var(--ui-branco);
          background: var(--ui-branco);
          cursor: pointer; padding: 0; overflow: hidden;
          display: flex; align-items: center; justify-content: center;
          transition: border-color var(--dur-fast), transform var(--dur-fast), box-shadow var(--dur-fast);
          box-shadow: 0 6px 20px rgba(0,0,0,0.35), 0 0 0 1px rgba(0,0,0,0.15);
        }
        /* Quando NÃO tem foto, o botão inteiro vira rosa vinho */
        .ini-profile-wrapper[data-has-photo="false"] .ini-profile-btn {
          background: #993556;
        }
        .ini-profile-btn:hover { transform: scale(1.04); box-shadow: 0 8px 24px rgba(0,0,0,0.45), 0 0 0 1px rgba(0,0,0,0.2); }
        .ini-profile-img { width: 100%; height: 100%; object-fit: cover; border-radius: var(--radius-full); }
        .ini-profile-placeholder { display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; }
        .ini-profile-inicial {
          font-family: var(--font-base);
          font-size: 26px;
          font-weight: 600;
          color: var(--primary-light);
          letter-spacing: -0.02em;
          line-height: 1;
        }

        /* Badge de câmera — atalho para trocar/adicionar foto */
        .ini-profile-cam {
          position: absolute;
          bottom: -2px; right: -2px;
          width: 24px; height: 24px;
          border-radius: var(--radius-full);
          background: var(--primary);
          border: 2px solid var(--ui-branco);
          color: var(--ui-branco);
          display: flex; align-items: center; justify-content: center;
          cursor: pointer;
          padding: 0;
          box-shadow: 0 2px 6px rgba(45,31,38,0.35);
          transition: transform var(--dur-fast), background var(--dur-fast);
          z-index: 2;
        }
        /* Câmera some COMPLETAMENTE quando já tem foto (mobile + desktop) */
        .ini-profile-wrapper[data-has-photo="true"] .ini-profile-cam {
          display: none !important;
          visibility: hidden !important;
        }
        /* A câmera aparece onde este topo aparece (até 900px); no computador a foto fica no menu lateral */
        @media (min-width: 901px) {
          .ini-profile-cam {
            display: none !important;
            visibility: hidden !important;
          }
        }

        /* Tags PRO / Upgrade — ao lado do nome (mobile + desktop) */
        .ini-plan-tag {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 3px 10px;
          border-radius: 6px;
          font-family: var(--font-base);
          font-size: 12.5px;
          font-weight: 600;
          margin-left: 4px;
          vertical-align: middle;
          white-space: nowrap;
          border: none;
          line-height: 1;
          flex-shrink: 0;
          box-shadow: 0 2px 6px rgba(0,0,0,0.28);
        }
        .ini-plan-tag svg { display: block; flex-shrink: 0; color: #FF9DC4; }
        /* (22/10) a coroa oficial do Doonly (a mesma do "Parabéns, você é PRO") */
        .ini-plan-tag .ini-plan-coroa { display: block; flex-shrink: 0; width: 17px; height: 13px; object-fit: contain; }
        /* Variante PRO (não clicável) — preta/accent, coroa colorida original */
        .ini-plan-tag--pro {
          background: var(--accent);
          color: var(--ui-branco);
          cursor: default;
        }
        /* Variante Upgrade (clicável) — grafite com coroa dourada (premium) */
        .ini-plan-tag--upgrade {
          background: var(--ui-vinho-escuro);
          color: var(--ui-branco);
          cursor: pointer;
          transition: transform 0.12s ease, box-shadow 0.12s ease, background 0.15s ease;
          font-family: var(--font-base);
          font-size: 12.5px;
          position: relative;
          padding: 3px 9px;
          gap: 3px;
          box-shadow: 0 2px 6px rgba(0,0,0,0.35);
        }
        .ini-plan-tag--upgrade::after { content: ""; position: absolute; inset: -13px -6px; } /* área de toque de 44px */
        .ini-plan-tag--upgrade:hover {
          transform: translateY(-1px);
          background: #3D1A24;
          box-shadow: 0 4px 10px rgba(0,0,0,0.4);
        }
        .ini-plan-tag--upgrade:active {
          transform: translateY(0);
        }
        /* Desktop: mais respiro entre nome e tag */
        @media (min-width: 768px) {
          .ini-plan-tag {
            margin-left: 12px;
            font-size: 12.5px;
            padding: 4px 11px;
          }
          .ini-plan-tag--upgrade {
            font-size: 12.5px;
            padding: 3px 10px;
          }
        }

        .ini-profile-cam:hover:not(:disabled) { transform: scale(1.12); background: var(--primary-dark); }
        .ini-profile-cam:disabled { cursor: default; opacity: 0.7; }
        .ini-profile-cam-spinner {
          width: 12px; height: 12px;
          border: 2px solid rgba(255,255,255,0.35);
          border-top-color: var(--ui-branco);
          border-radius: 50%;
          animation: iniSpin 0.7s linear infinite;
        }
        @keyframes iniSpin { to { transform: rotate(360deg); } }

        /* Variante à direita — quando o menu abre a partir do sino.
           Usa position:fixed para escapar do stacking context do hero,
           garantindo que fica acima de qualquer card sobreposto. */

        /* Toggle "Ativar notificações" — barra estilo iOS */

        /* ── Sections ── */
        .ini-section {
          margin-top: var(--gap-section);
          display: flex; flex-direction: column; gap: var(--gap-stack);
        }

        /* ── Empty state hero: aparece só no mobile quando produtosCount = 0 ── */

        /* ── Greeting (desktop only) ── */

        /* ── Agenda today (desktop) / full (mobile) ── */

        /* ── Próximas entregas (mobile) ── */

        /* ── Engajamento (mobile, rodapé) ── */

        .ini-section-title {
          font-size: 16px; font-weight: 600;
          color: var(--text-title);
          margin: 0;
        }

        /* ── Ações rápidas ── */

        /* ── Section subtitle ── */

        /* ── Navegação rápida ── */
        .ini-nav-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }
        .ini-nav-card {
          position: relative;
          display: flex;
          align-items: flex-start;
          gap: 0;
          padding: 14px 26px 12px 12px;
          background: var(--ui-branco);
          border: 1px solid #F0EBED;
          border-radius: 8px;
          cursor: pointer;
          font-family: inherit;
          text-align: left;
          min-height: 84px;
          box-shadow: 0 1px 2px rgba(0,0,0,0.03);
          transition: transform var(--dur-fast) var(--ease-out), background var(--dur-fast) var(--ease-out);
          overflow: hidden;
        }
        .ini-nav-card:active { transform: scale(0.98); background: #FAF7F8; }
        .ini-nav-icon {
          position: absolute;
          left: 0; top: 0;
          width: 26px; height: 26px;
          border-radius: 0 0 8px 0;
          background: var(--ui-linha) !important;
          color: var(--ui-texto) !important;
          display: flex !important;
          align-items: center;
          justify-content: center;
          filter: none;
          margin-top: 0;
        }
        .ini-nav-icon svg { width: 13px; height: 13px; }
        .ini-nav-meta {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 3px;
        }
        .ini-nav-label {
          display: block;
          font-size: 13px;
          font-weight: 600;
          color: var(--ui-texto);
          line-height: 1.2;
          margin-top: 20px;
        }
        .ini-nav-sub {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          text-overflow: ellipsis;
          font-size: 12.5px;
          color: #9CA3AF;
          line-height: 1.4;
        }
        .ini-nav-arrow {
          position: absolute;
          top: 8px;
          right: 10px;
          color: #C0B3B8;
          font-weight: 600;
          font-size: 12px;
          margin: 0;
        }
        /* Remove destaque Nova Venda — todos iguais */

        /* ── Agenda de Entregas ── */

        /* ── Métricas (desktop only) ── */

        /* ── Métricas: trend, skeleton, hero (desktop) ── */

        /* ── Alertas ── */

        /* ── Resumo da semana ── */

        /* ── Gráfico ── */
        .ini-chart-header { display: flex; justify-content: space-between; align-items: center; }
        .ini-chart-card {
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          padding: var(--space-3) var(--space-2) var(--space-2);
        }

        /* ── Mobile: ordem e visibilidade ── */
        /* Esconde wrappers vazios (quando componente retorna null) — evita gap fantasma */
        .ini-mobile-banner:empty,
        .ini-mobile-updates:empty { display: none; }
        /* Nível 1: filhos diretos de .ini-content */
        .ini-aside          { order: 99; }
        .ini-main           { order: 2; display: flex; flex-direction: column; }
        .ini-mobile-updates { order: 4; }

        /* Nível 2: seções dentro de .ini-main */
        /* (4.29) ordem do celular: topo · Acesso rápido · Próximas entregas · abrir/pausar a loja · banner */
        /* (6.59) celular: pedidos novos · primeiros passos · Próximas entregas · Acesso rápido · busca · o resto */
        .ini-section--dia { order: 1; }
        .ini-root .ini-section.ini-section--dia { margin-top: var(--space-3) !important; }
        @media (min-width: 901px) { .ini-section--dia { display: none; } }
        .ini-section--pausa { order: 4; margin-top: var(--space-3); }
        .ini-section--fixos { order: 5; margin-top: var(--space-3); } /* (16/10) depois do "Recebendo pedidos": é do mês, não do dia */
        .ini-section--checklist-top { order: 0; margin-top: var(--space-3); }
        .ini-pp:empty { display: none; }

        .ini-section--nav     { order: 2; }
        /* (22/10) celular: o Para fazer vem logo depois do Acesso rápido (antes ficava em cima dele) */
        @media (max-width: 900px) { .ini-main > .ini-section.ini-falta { order: 4; } } /* (22/10) e depois das Próximas entregas (o dia vem antes das tarefas) */
        .ini-main > .ini-mobile-banner { order: 9; margin-top: var(--space-3); } /* (6.83) o banner é a última coisa do Início no celular */ /* (18/10) depois das Próximas entregas (o calendário vem logo após o Acesso rápido) */
        .ini-section--novos { order: -1; }
        .ini-root .ini-section.ini-section--busca { order: -3; position: relative; }
        .ini-root .ini-section--busca .ini-busca { padding-right: 96px; }
        .ini-busca-doo { position: absolute; right: 6px; top: 50%; transform: translateY(-50%); display: flex; align-items: center; gap: 6px; height: 36px; margin: 0; padding: 0 12px 0 4px; border: 0; border-radius: 18px; background: #F7F4F5; font: 500 13.5px var(--font-base); color: var(--ui-texto); white-space: nowrap; cursor: pointer; -webkit-tap-highlight-color: transparent; }
        .ini-busca-doo img { width: 28px; height: 28px; border-radius: 50%; object-fit: cover; object-position: top center; background: #FCE7F3; }
        .ini-busca-doo:active { background: #EFEAEC; }
        .ini-root .ini-section.ini-faixa { order: -1; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: var(--space-3) !important; }
        @media (min-width: 901px) { .ini-root .ini-section.ini-faixa { display: none; } }
        .ini-faixa button { display: block; min-width: 0; margin: 0; padding: 12px 14px; border: 1px solid var(--ui-borda); border-radius: var(--ui-raio-cartao); background: var(--ui-branco); font-family: var(--font-base); text-align: left; cursor: pointer; -webkit-tap-highlight-color: transparent; }
        .ini-faixa small { display: block; font-size: 12.5px; color: var(--ui-texto-2); white-space: nowrap; }
        .ini-faixa b { display: flex; align-items: center; gap: 6px; margin-top: 2px; font-size: 16px; font-weight: 500; color: var(--ui-texto); white-space: nowrap; }
        .ini-faixa-luz { flex: none; width: 8px; height: 8px; border-radius: 50%; background: #15803D; }
        .ini-faixa-luz.fechada { background: #9A8F94; } .ini-faixa-luz.pausada { background: #C2410C; }
        @media (max-width: 379px) { .ini-faixa button { padding: 12px 10px; } .ini-faixa b { gap: 5px; font-size: 14.5px; } }
        @media (max-width: 339px) { .ini-root .ini-section.ini-faixa { gap: 8px; } .ini-faixa button { padding: 10px 8px; } .ini-faixa b { font-size: 13.5px; } }
        .ini-limite { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: 12px; width: 100%; margin: 0 0 22px; padding: 12px 14px; border: 1px solid var(--ui-borda); border-radius: var(--ui-raio-cartao); background: var(--ui-branco); font-family: var(--font-base); text-align: left; cursor: pointer; -webkit-tap-highlight-color: transparent; }
        .ini-limite:disabled { cursor: default; opacity: 1; }
        .ini-limite b { display: block; font-size: 14.5px; font-weight: 500; color: var(--ui-texto); white-space: nowrap; }
        .ini-limite i { display: block; height: 5px; margin-top: 8px; border-radius: 3px; background: #EFEAEC; overflow: hidden; }
        .ini-limite u { display: block; height: 100%; border-radius: 3px; background: #4B3A42; }
        .ini-limite em { display: flex; align-items: center; gap: 6px; font-style: normal; font-size: 13.5px; font-weight: 500; color: var(--ui-texto); white-space: nowrap; }
        .ini-limite em svg:first-child { color: #C99A2E; }
        @media (max-width: 359px) { .ini-limite { padding: 10px 8px; column-gap: 6px; } .ini-limite b, .ini-limite em { font-size: 12.5px; } .ini-limite em { gap: 4px; } }
        .ini-root .ini-section.ini-section--novos { margin-top: var(--space-3) !important; }
        @media (min-width: 901px) { .ini-section--novos { display: none; } }

        /* ═════ Hero Nova Venda (CTA de destaque) ═════ */
        .ini-hero-cta {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px;
          background: linear-gradient(135deg, var(--ui-rosa) 0%, var(--ui-rosa-escuro) 100%);
          border-radius: var(--ui-raio-botao);
          color: var(--ui-branco);
          margin-bottom: 10px;
          box-shadow: 0 8px 20px rgba(232,90,140,0.32);
          position: relative;
          overflow: hidden;
          border: none;
          cursor: pointer;
          font-family: inherit;
          text-align: left;
          width: 100%;
          transition: transform 0.15s ease;
        }
        .ini-hero-cta:active { transform: scale(0.98); }
        .ini-hero-cta::before {
          content: '🛍️';
          position: absolute;
          right: -14px;
          bottom: -22px;
          font-size: 100px;
          opacity: 0.14;
          line-height: 1;
          pointer-events: none;
        }
        .ini-hero-cta-ic {
          width: 44px; height: 44px;
          border-radius: var(--ui-raio);
          background: rgba(255,255,255,0.22);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 4px 10px rgba(0,0,0,0.1);
          z-index: 1;
          color: var(--ui-branco);
        }
        .ini-hero-cta-txt { flex: 1; z-index: 1; }
        .ini-hero-cta-t { font-size: 16px; font-weight: 600; line-height: 1.15; }
        .ini-hero-cta-d { font-size: 12.5px; opacity: 0.9; margin-top: 2px; }
        .ini-hero-cta-arr { color: var(--ui-branco); opacity: 0.9; z-index: 1; flex-shrink: 0; }

        .ini-section--chart   { display: none; }
        /* Menos espaço vazio entre MetricaDestaque e Acesso rápido no mobile */
        .ini-content { margin-top: var(--space-2); gap: var(--space-6); }
        .ini-main > .ini-section:first-child { margin-top: var(--space-3); }

        /* ── Desktop ajustes ── */
        @media (min-width: 768px) {
          .ini-root { padding: 0 1.5rem 2rem; }
          .ini-hero {
            width: auto;
            margin-left: -1.5rem;
            margin-right: -1.5rem;
            margin-top: -2rem;
            padding: 2rem 2rem;
            border-radius: 0;
          }
          .ini-hero-greeting h1 { font-size: var(--text-2xl); }
          .ini-hero-greeting p { font-size: var(--font-input); }
          .ini-hero-sparkles { display: none; }

           .ini-chart-card { max-width: 720px; margin-left: auto; margin-right: auto; }
          .ini-section { width: 100%; }
          .ini-profile-btn { width: 48px; height: 48px; }
        }

        /* ── 2 colunas: checklist + dashboard ── */
        @media (min-width: 901px) {
          .ini-root {
            max-width: none;
            padding-left: 36px;
            padding-right: 80px;
            padding-top: var(--space-6);
          }

          /* Hero rosa escondido no desktop — layout limpo sem faixa colorida */
          .ini-hero { display: none; }

          /* ── Card de métrica em destaque: escondido no desktop
             (os 4 cards de métrica abaixo já mostram Faturamento — evita redundância) ── */

          /* ── Hover consistente nos cards de "Acesso rápido" ── */
          .ini-nav-card:hover {
            background: var(--primary-light);
            transform: translateY(-3px);
            box-shadow: 0 6px 20px rgba(232, 90, 140, 0.18);
            border: 1.5px solid var(--primary);
          }
          .ini-nav-card {
            border: 1.5px solid transparent;
            transition: background var(--dur-fast) var(--ease-out),
                        transform var(--dur-fast) var(--ease-out),
                        box-shadow var(--dur-fast) var(--ease-out),
                        border-color var(--dur-fast) var(--ease-out) !important;
          }
          .ini-nav-card:hover .ini-nav-icon {
            transform: scale(1.05);
            transition: transform var(--dur-fast) var(--ease-out);
          }
          .ini-nav-card:hover .ini-nav-arrow {
            color: var(--primary) !important;
            transform: translateX(3px);
          }
          .ini-nav-card:active { transform: translateY(0); }

          /* ═══ Overlay do gráfico (sem dados ainda) ═══ */
          .ini-chart-card {
            position: relative;
            overflow: hidden;
          }

          /* Desktop: sem empty state hero (confeiteira que sabe usar PC não precisa) */

          /* Card "Novo pedido" (rosa escuro) — mesmo movimento + escurecido */

          /* ── Remove outline preto ao clicar no gráfico ── */
          .ini-chart-card,
          .ini-chart-card *,
          .ini-chart-inner,
          .ini-chart-inner *,
          .recharts-wrapper,
          .recharts-surface {
            outline: none !important;
          }

          /* ── Grid principal: SÓ main no desktop (aside removido) ── */
          .ini-content {
            display: grid;
            grid-template-columns: minmax(0, 1fr);
            grid-template-areas: "main";
            gap: var(--space-6);
            align-items: start;
            margin-top: 0;
            width: 100%;
          }
          .ini-main  { grid-area: main; min-width: 0; width: 100%; }
          .ini-aside { display: none; }

          /* Empurra o conteúdo para baixo */

          /* Updates e engajamento são exclusivos do mobile */
          .ini-mobile-updates { display: none; }
          .ini-mobile-banner { display: none; }

          /* Seções: o que mostra/esconde no desktop */
          .ini-main .ini-section--chart, .ini-dkg .ini-section--chart { display: block; }

          /* Respiro vertical entre seções */
          .ini-main .ini-section { margin-top: var(--space-6); order: 0; }
          .ini-main .ini-section:first-child { margin-top: 0; }

          /* ────────────────────────────────────────────
             MÉTRICAS — grid 4 colunas, card hero destacado
             ──────────────────────────────────────────── */

          /* Card hero — faturamento em destaque, fundo vinho */

          /* Cards secundários — ícone sóbrio rosa-claro */

          /* ────────────────────────────────────────────
             ACESSO RÁPIDO — cards sem borda, fundo sutil (abordagem A)
             ──────────────────────────────────────────── */
          .ini-main .ini-section--nav {
            background: var(--bg-card);
            border: 1px solid var(--border);
            border-radius: var(--ui-raio-cartao);
            padding: var(--space-5);
          }
          .ini-main .ini-section--nav .ini-nav-grid {
            grid-template-columns: 1fr 1fr 1fr 1fr;
            gap: var(--space-3);
          }
          .ini-main .ini-section--nav .ini-nav-card {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: var(--space-3) var(--space-4);
            background: var(--ui-linha);
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-family: inherit;
            text-align: left;
            transition: background var(--dur-fast) var(--ease-out),
                        transform var(--dur-fast) var(--ease-out);
          }
          .ini-main .ini-section--nav .ini-nav-card:hover {
            background: #EDE6E8;
            transform: none;
            box-shadow: none;
          }
          .ini-main .ini-section--nav .ini-nav-icon {
            width: 24px; height: 24px;
            border-radius: 4px;
            display: flex; align-items: center; justify-content: center;
            flex-shrink: 0;
            background: transparent !important;
            color: var(--ui-texto) !important;
          }
          /* Desktop também sem subtítulo/seta (igual mobile, mais simples) */
          .ini-main .ini-section--nav .ini-nav-sub { display: none; }
          .ini-main .ini-section--nav .ini-nav-arrow { display: none; }
          /* Nova Venda: card cinza escurinho (mesmo padrão do mobile) */

          /* ────────────────────────────────────────────
             GRÁFICO — faturamento 30 dias, largura total
             ──────────────────────────────────────────── */
          .ini-main .ini-section--chart, .ini-dkg .ini-section--chart {
            background: var(--bg-card);
            border: 1px solid var(--border);
            border-radius: var(--ui-raio-cartao);
            padding: var(--space-5);
            box-sizing: border-box;
          }
          .ini-main .ini-chart-card, .ini-dkg .ini-chart-card { max-width: none; margin: 0; border: none; padding: 0; }
          .ini-main .ini-chart-card > div, .ini-dkg .ini-chart-card > div { width: 100% !important; min-width: 0; }
          .ini-main .ini-chart-inner, .ini-dkg .ini-chart-inner { height: auto !important; }

}

        /* Telas largas: main continua ocupando tudo */
        @media (min-width: 1500px) {
          .ini-content { grid-template-columns: minmax(0, 1fr); }

        }

        /* Desktop (qualquer largura ≥ 768px): atalhos com fundo rosa clarinho uniforme */
        @media (min-width: 768px) {
          .ini-nav-icon {
            background: #FFF5F9 !important;
            color: var(--ui-texto) !important;
          }
}

        /* ═══════════════════════════════════════════════════════════
           INÍCIO MOBILE — layout novo (mockup aprovado 28/09)
           Só < 768px. Desktop não é afetado.
           ═══════════════════════════════════════════════════════════ */
        .ini-hero-bg, .ini-hero-cta-bag, .ini-hero-cta-plus { display: none; }
        /* (07/10 · 3.00) de 768 a 900px a página ainda tem a margem do celular: a faixa vai de ponta a ponta e não corta em cima */
        @media (min-width: 768px) and (max-width: 900px) {
          .ini-root .ini-hero {
            width: 100vw;
            margin: calc(-1 * (var(--pad-page-top) + env(safe-area-inset-top, 0px))) calc(50% - 50vw) 0;
            padding: calc(1.5rem + env(safe-area-inset-top, 0px)) max(24px, env(safe-area-inset-right, 0px)) 1.5rem max(24px, env(safe-area-inset-left, 0px));
          }
        }
        @media (max-width: 767.98px) {
          /* Topo (07/10 · 3.00, guia A1/A2/A14): vinho pelo nome do themes.css, nome da loja inteiro (até 2 linhas),
             etiqueta e câmera com área de toque de 44px, título 22px peso 900 */
          .ini-root .ini-hero {
            background: var(--chocolate) !important; /* (17/10) topo marrom em todas as telas */
            border-radius: 0 0 24px 24px;
            padding: calc(max(env(safe-area-inset-top, 0px), 12px) + 4px) max(16px, env(safe-area-inset-right, 0px)) 12px max(16px, env(safe-area-inset-left, 0px));
            gap: 8px;
            min-height: calc(88px + max(env(safe-area-inset-top, 0px), 12px) - 12px);
            box-sizing: border-box;
          }
          .ini-root .ini-profile-wrapper { margin-left: 0; }
          .ini-root .ini-hero-bg {
            display: block;
            position: absolute; inset: 0;
            border-radius: inherit;
            overflow: hidden;
            pointer-events: none;
            z-index: 0;
          }
          .ini-root .ini-hero-waves { display: block; width: 100%; height: 100%; }
          .ini-root .ini-hero-waves path { fill: #4A2C21; }
          .ini-root .ini-hero-waves path:first-child { opacity: .55; }
          .ini-root .ini-hero-sparkles { display: none; }
          .ini-root .ini-hero-greeting h1 {
            flex-wrap: nowrap; /* 4.01: nome e etiqueta sempre na mesma linha; nome muito longo ganha reticências */
            gap: 4px 8px;
            font-size: 22px; font-weight: 600;
            letter-spacing: -.02em; line-height: 1.2;
            min-height: 26px;
          }
          /* 09/10: o nome não ocupa mais a linha toda — se o nome e o "Seja PRO" cabem, ficam na mesma linha; se não, a etiqueta desce */
          .ini-root .ini-hero-greeting h1 > span:first-child {
            display: block; flex: 0 1 auto; min-width: 0;
            white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
          }
          .ini-root .ini-hero-greeting .ini-plan-tag { flex-shrink: 0; }
          /* (18/10) a etiqueta do plano fica SEMPRE na linha do nome (o nome diminui e, se precisar, ganha reticências) */
          .ini-root .ini-hero-greeting .ini-plan-tag--pc { display: inline-flex !important; }
          .ini-root .ini-hero-greeting .ini-plan-tag--mob { display: none !important; }
          .ini-root .ini-hero-greeting h1 { font-size: 16px !important; gap: 4px 6px !important; }
          .ini-root .ini-hero { gap: 8px !important; padding-left: max(16px, env(safe-area-inset-left, 0px)) !important; padding-right: max(16px, env(safe-area-inset-right, 0px)) !important; }
          .ini-root .ini-profile-btn { width: 50px !important; height: 50px !important; }
          .ini-root .ini-hero-sub { display: flex; align-items: center; gap: 8px; margin-top: 6px; flex-wrap: wrap; }
          .ini-root .ini-hero-sub .ini-hero-data-mobile { margin-top: 0; }
          .ini-root .ini-hero-data-mobile {
            font-size: 12.5px; font-weight: 500;
            color: rgba(255, 255, 255, .85);
            margin-top: 4px;
            letter-spacing: 0;
          }
          .ini-root .ini-plan-tag {
            position: relative;
            height: 24px;
            padding: 0 8px 0 6px;
            margin-left: 0;
            border-radius: var(--ui-raio);
            box-shadow: none;
            font-size: 12.5px; font-weight: 600;
            letter-spacing: 0;
            gap: 4px;
            color: var(--ui-branco);
          }
          .ini-root .ini-plan-tag--pro { background: rgba(var(--primary-rgb), .16); border: 1px solid rgba(var(--primary-rgb), .7); }
          .ini-root .ini-plan-tag--upgrade { background: rgba(255, 255, 255, .12); border: 1px solid rgba(255, 255, 255, .3); -webkit-tap-highlight-color: transparent; touch-action: manipulation; transition: background-color var(--dur-fast) linear, transform var(--dur-fast) var(--ease-out); }
          .ini-root .ini-plan-tag--upgrade::after { content: ""; position: absolute; inset: -10px -6px; } /* área de toque de 44px */
          /* (14/10) etiqueta "Seja PRO" / "PRO" menor */
          .ini-root .ini-plan-tag { height: 20px; padding: 0 6px 0 5px; gap: 3px; font-size: 11px; border-radius: 6px; }
          .ini-root .ini-plan-tag svg { width: 11px; height: 11px; }
          .ini-root .ini-plan-tag--upgrade::after { inset: -12px -6px; }
          .ini-root .ini-plan-tag--upgrade:hover { transform: none; background: rgba(255, 255, 255, .18); box-shadow: none; }
          .ini-root .ini-plan-tag--upgrade:active { transform: scale(.96); background: rgba(255, 255, 255, .2); }
          .ini-root .ini-plan-tag--upgrade:focus-visible, .ini-root .ini-profile-btn:focus-visible, .ini-root .ini-profile-cam:focus-visible { outline: 3px solid rgba(255, 255, 255, .75); outline-offset: 2px; }
          .ini-root .ini-profile-btn {
            width: 64px; height: 64px;
            border: 2px solid rgba(255, 255, 255, .9);
            box-shadow: 0 2px 8px rgba(0,0,0,0.25);
            -webkit-tap-highlight-color: transparent; touch-action: manipulation;
          }
          .ini-root .ini-profile-wrapper[data-has-photo="false"] .ini-profile-btn { background: var(--vinho-claro); }
          .ini-root .ini-profile-inicial { font-size: 24px; color: var(--ui-rosa-claro); }
          .ini-root .ini-profile-btn:hover { transform: none; box-shadow: 0 2px 8px rgba(0,0,0,0.25); }
          .ini-root .ini-profile-btn:active { transform: scale(.96); }
          .ini-root .ini-profile-cam { width: 24px; height: 24px; border: 0; background: var(--ui-branco); color: var(--ui-rosa-escuro); box-shadow: 0 1px 3px rgba(44, 18, 25, .35); -webkit-tap-highlight-color: transparent; }
          .ini-root .ini-profile-cam::after { content: ""; position: absolute; inset: -10px; } /* área de toque de 44px */
          .ini-root .ini-profile-cam:hover:not(:disabled) { transform: none; background: var(--ui-branco); }
          @media (max-width: 389px) { .ini-root .ini-profile-btn { width: 56px; height: 56px; } .ini-root .ini-profile-inicial { font-size: 22px; } }

          /* Espaçamentos gerais */
          .ini-root { padding-left: 5px; padding-right: 5px; }
          .ini-root .ini-content { gap: 10px; }
          .ini-root .ini-main > .ini-section--nav { margin-top: 6px; gap: 0; }
          .ini-root .ini-section--nav .ini-section-title {
            font-size: 16px; font-weight: 600;
            letter-spacing: -0.2px;
            color: var(--ui-texto);
            margin: 0 5px 10px;
          }

          /* Nova Venda */
          .ini-root .ini-hero-cta {
            height: 71px;
            padding: 0 16px;
            gap: 13px;
            border-radius: var(--ui-raio-botao);
            margin-bottom: 0;
            background: linear-gradient(100deg, #E95B8D 0%, #DD5082 45%, #C94271 75%, #B23560 100%);
            box-shadow: 0 6px 16px rgba(200,60,110,0.22);
          }
          .ini-root .ini-hero-cta::before { content: none; }
          .ini-root .ini-hero-cta-ic {
            width: 44px; height: 44px;
            border-radius: 11px;
            background: rgba(255,255,255,0.22);
            box-shadow: none;
            z-index: 2;
          }
          .ini-root .ini-hero-cta-plus {
            display: flex; align-items: center; justify-content: center;
            width: 23px; height: 23px;
            border-radius: 6px;
            background: var(--ui-branco);
            color: var(--ui-rosa);
          }
          .ini-root .ini-hero-cta-txt { position: relative; z-index: 2; }
          .ini-root .ini-hero-cta-t { font-size: 17px; font-weight: 600; letter-spacing: -0.2px; line-height: 1.2; }
          .ini-root .ini-hero-cta-d { font-size: 12.5px; opacity: 0.95; margin-top: 2px; }
          .ini-root .ini-hero-cta-bag {
            display: block;
            position: absolute;
            right: 4px; top: -4px;
            width: 104px; height: calc(100% + 4px);
            object-fit: cover;
            pointer-events: none;
            z-index: 1;
          }
          .ini-root .ini-hero-cta-arr { display: none; }

          /* Grade do Acesso rápido */
          .ini-root .ini-nav-grid { gap: 8px; margin-top: 12px; }
          .ini-root .ini-nav-card,
          .ini-root .ini-nav-card[data-nav] {
            align-items: center;
            min-height: 64px;
            padding: 8px 17px 8px 7px;
            border: none;
            border-radius: var(--ui-raio-botao);
            background: var(--ui-branco);
            box-shadow: 0 1px 2px rgba(60,20,35,0.04), 0 4px 14px rgba(60,20,35,0.05);
          }
          .ini-root .ini-nav-card:active { background: var(--ui-branco); transform: scale(0.98); }
          .ini-root .ini-nav-card .ini-nav-icon,
          .ini-root .ini-nav-card[data-nav] .ini-nav-icon {
            position: static;
            flex-shrink: 0;
            width: 41px; height: 41px;
            border-radius: 11px;
            background: var(--ui-rosa) !important;
            color: var(--ui-branco) !important;
          }
          .ini-root .ini-nav-icon svg { width: 24px; height: 24px; }
          /* celular pequeno: sem a setinha, para "Configurações" caber inteiro */
          @media (max-width: 439px) { .ini-root .ini-nav-card, .ini-root .ini-nav-card[data-nav] { padding-right: 8px; } .ini-root .ini-nav-arrow { display: none; } }
          .ini-root .ini-nav-meta { margin-left: 10px; gap: 0; }
          .ini-root .ini-nav-card .ini-nav-label {
            margin-top: 0;
            font-size: 13.5px; font-weight: 600;
            letter-spacing: -0.25px;
            color: var(--ui-texto);
          }
          .ini-root .ini-nav-card .ini-nav-sub {
            margin-top: 2px;
            font-size: 12.5px;
            line-height: 1.35;
            color: #7C7A8E;
          }
          .ini-root .ini-nav-card .ini-nav-arrow {
            top: 13px; right: 12px;
            width: 12px; height: 12px;
            color: #5A3A46;
          }
        }

        /* ══════ Início no computador (de 901px para cima) — redesenho 30/09 ══════ */
        .ini-dk, .ini-dk-side, .ini-dk-cab { display: none; }
        @media (min-width: 901px) {
          .ini-dk { display: block; margin: 0 0 4px; }
          .ini-dk-cab { display: contents; }
          /* (09/11) conta com Primeiros passos por fazer: sem a busca no topo (ainda não tem o que buscar) */
          .ini-dk-cab--foco .cab-busca { display: none !important; }
          /* (11/11) com os Primeiros passos na tela, a saudação some (o cartão já diz o que fazer); fica só para leitor de tela */
          .ini-dk-cab--foco .cab-txt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
          .ini-dk-cab--foco .cab-foto-area { margin-left: auto; }
          /* rosa encostado no topo e nas laterais da área do app (sem mexer nos cartões) */
          /* (19/10) sem a faixa rosa: a saudação no fundo da página, como o título das outras telas */
          .ini-dk-top { display: none; } /* (4.92) a saudação e o resumo foram pro topo */
          .ini-dk-txt { min-width: 0; }
          .ini-dk-txt h1 { font-size: 22px; font-weight: 600; letter-spacing: -.02em; margin: 0; color: var(--ui-texto); white-space: nowrap; }
          .ini-dk-txt p { font-size: 14.5px; margin: 4px 0 0; color: var(--ui-texto-2); }
          .ini-dk-ola { display: flex; align-items: center; gap: 12px; min-width: 0; }
          .ini-dk-selo { display: inline-flex; align-items: center; gap: 6px; flex: none; padding: 5px 12px; border-radius: 999px; border: 1px solid #F6C4C0; background: #FDE8E7; color: #B42318; font: inherit; font-size: 14px; font-weight: 600; white-space: nowrap; cursor: pointer; }
          .ini-dk-selo i { width: 8px; height: 8px; border-radius: 50%; background: #D92D20; }
          .ini-dk-selo u { text-underline-offset: 3px; }
          .ini-dk-selo:hover { background: #FBD5D2; }
          .ini-dk-selo:focus-visible { outline: 3px solid rgba(217, 45, 32, .35); outline-offset: 2px; }
          .ini-dk-atr { position: relative; z-index: 1; margin: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
          .ini-dk-atr::after { content: ""; position: absolute; inset: -12px -4px; } /* área de toque de 44px */
          .ini-dk-atr { color: var(--ui-rosa-escuro); }
          .ini-dk-atr:focus-visible { outline: 3px solid rgba(236, 72, 153, .4); outline-offset: 2px; border-radius: 4px; }
          .ini-dk-bts { display: flex; align-items: center; gap: 10px; position: relative; z-index: 1; }
          .ini-dk-sep { width: 1px; height: 28px; margin: 0 6px; background: rgba(255,255,255,.35); }
          .ini-dk-bt { display: inline-flex; align-items: center; gap: 8px; height: 44px; padding: 0 18px; border-radius: var(--ui-raio); font-family: inherit; font-size: 14.5px; font-weight: 600; cursor: pointer; white-space: nowrap; }
          .ini-dk-bt--1 { border: none; background: var(--ui-rosa-botao, #CC2E66); color: var(--ui-branco); box-shadow: none; }
          .ini-dk-bt--2 { border: 1.5px solid rgba(255,255,255,.7); background: transparent; color: var(--ui-branco); }
          .ini-dk-bt:hover { transform: translateY(-1px); }
          .ini-dk-kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin: 0; }
          .ini-dk-kpi { background: var(--ui-branco); border-radius: var(--ui-raio-cartao); padding: 16px; box-shadow: 0 8px 22px rgba(60,20,35,.08); border: 1px solid #F3ECEF; }
          .ini-dk-kpi--dest { background: linear-gradient(150deg, #22130E, #5A3626); border-color: transparent; }
          .ini-dk-kh { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 500; color: var(--ui-texto-2); }
          .ini-dk-kh span { width: 30px; height: 30px; border-radius: 9px; background: var(--ui-branco); border: 1px solid var(--ui-borda); color: var(--ui-texto-2); display: flex; align-items: center; justify-content: center; }
          .ini-dk-kpi--dest .ini-dk-kh { color: rgba(255,255,255,.8); } .ini-dk-kpi--dest .ini-dk-kh span { background: rgba(255,255,255,.15); color: var(--ui-branco); }
          .ini-dk-kpi b { display: block; font-size: 26px; font-weight: 600; margin-top: 10px; color: var(--ui-texto); }
          .ini-dk-kpi--dest b { color: var(--ui-branco); }
          .ini-dk-kpi small { font-size: 12.5px; color: var(--ui-texto-3); } .ini-dk-kpi--dest small { color: rgba(255,255,255,.7); }
          /* (30/10 · 5.60) indicador de variação embaixo do valor */
          .ini-var { display: flex; align-items: center; gap: 6px; margin-top: 10px; font-size: 12.5px; color: var(--ui-texto-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .ini-var i { flex: none; display: inline-flex; align-items: center; gap: 3px; padding: 2px 7px; border-radius: 999px; font-style: normal; font-weight: 600; }
          .ini-var--sobe i { background: #E3F5E9; color: #157A3C; }
          .ini-var--desce i { background: #FDE8E8; color: #C62828; }
          .ini-var--igual i { background: #F1EEEF; color: var(--ui-texto-2); }
          .ini-var--sem { color: var(--ui-texto-3); }
          /* o bloco antigo de números sai (agora fica no topo) */

          /* duas colunas: conteúdo + lateral */
          .ini-content { grid-template-columns: minmax(0, 1fr) 340px !important; grid-template-areas: "main aside" !important; margin-top: 18px !important; }
          .ini-aside { display: block !important; grid-area: aside; }

          .ini-dk-side { display: flex; flex-direction: column; gap: 16px; }
          .ini-dk-side .cqc { margin-top: 0; }
          .ini-dk-card { background: var(--ui-branco); border: 1px solid #F0EBED; border-radius: var(--ui-raio-cartao); padding: 16px; }
          .ini-dk-ct { display: flex; justify-content: space-between; align-items: center; font-size: 15px; font-weight: 600; color: var(--ui-texto); margin-bottom: 10px; }
          .ini-dk-ct button { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; margin: -12px -8px -12px 0; padding: 0 8px; border: none; border-radius: var(--ui-raio); background: none; font-family: inherit; font-size: 13.5px; font-weight: 600; color: var(--ui-rosa-escuro); cursor: pointer; }
          .ini-dk-vazio { font-size: 13.5px; color: var(--ui-texto-3); margin: 0; line-height: 1.45; }
          .ini-dk-tentar { margin: 0 0 0 4px; padding: 0; border: 0; background: none; font: inherit; font-weight: 600; color: var(--ui-rosa-escuro); text-decoration: underline; cursor: pointer; }
          .ini-dk-en { display: flex; align-items: center; gap: 12px; width: 100%; padding: 9px 0; border: none; border-top: 1px solid var(--ui-linha); background: none; font-family: inherit; text-align: left; cursor: pointer; }
          .ini-dk-ct + .ini-dk-en { border-top: none; padding-top: 0; }
          .ini-dk-dt { width: 48px; height: 48px; border-radius: var(--ui-raio-p); background: #FAF7F8; display: flex; flex-direction: column; align-items: center; justify-content: center; flex-shrink: 0; }
          .ini-dk-dt b { font-size: 16px; line-height: 1; color: var(--ui-texto); } .ini-dk-dt small { font-size: 12.5px; font-weight: 600; color: var(--ui-rosa-escuro); }
          .ini-dk-ei { flex: 1; min-width: 0; display: flex; flex-direction: column; }
          .ini-dk-ei b { font-size: 15px; font-weight: 500; color: var(--ui-texto); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .ini-dk-ei small { font-size: 12.5px; color: var(--ui-texto-3); }
          .ini-dk-ev { font-weight: 600; font-size: 13.5px; color: var(--ui-texto); white-space: nowrap; } /* (22/10) sem verde: é dinheiro que ainda não entrou */
          .ini-dk-side .mu-root { margin: 0; }
          /* acesso rápido no estilo do celular: cartão branco, ícone rosa, nome + descrição, 4 por linha */
          .ini-section--nav { background: var(--ui-branco); border: 1px solid #F0EBED; border-radius: var(--ui-raio-cartao); padding: 18px; }
          .ini-nav-grid { grid-template-columns: repeat(4, minmax(0, 1fr)) !important; gap: 10px !important; }
          .ini-root .ini-section--nav .ini-nav-card { display: flex !important; flex-direction: row !important; align-items: center !important; gap: 10px !important; background: var(--ui-branco) !important; border: 1px solid #F0EBED !important; border-radius: var(--ui-raio) !important; padding: 12px !important; min-height: 0 !important; box-shadow: none !important; opacity: 1 !important; text-align: left !important; }
          .ini-root .ini-section--nav .ini-nav-card:hover { border-color: #F3D6E2 !important; background: #FFFAFC !important; }
          .ini-root .ini-section--nav .ini-nav-icon { width: 38px !important; position: static !important; height: 38px !important; border-radius: var(--ui-raio-p) !important; background: #FCE7F3 !important; color: var(--ui-rosa-escuro) !important; display: flex !important; align-items: center !important; justify-content: center !important; flex-shrink: 0 !important; margin: 0 !important; }
          .ini-root .ini-section--nav .ini-nav-meta { display: flex !important; padding: 0 !important; margin: 0 !important; justify-content: center !important; align-self: center !important; gap: 1px; flex-direction: column !important; min-width: 0; flex: 1; }
          .ini-root .ini-section--nav .ini-nav-label { font-size: 13.5px !important; margin: 0 !important; padding: 0 !important; font-weight: 600 !important; color: var(--ui-texto) !important; }
          .ini-root .ini-section--nav .ini-nav-sub { display: block !important; font-size: 12.5px !important; color: var(--ui-texto-3) !important; line-height: 1.3 !important; }
          .ini-root .ini-section--nav .ini-nav-arrow { display: block !important; position: static !important; color: #C4B8BE !important; margin-left: auto; flex-shrink: 0; }

          /* textos em uma linha (o cartão não cresce); seta só em telas bem largas */
          .ini-root .ini-section--nav .ini-nav-label, .ini-root .ini-section--nav .ini-nav-sub { white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; }
          .ini-root .ini-section--nav .ini-nav-card { min-height: 64px !important; height: auto !important; }
          .ini-root .ini-section--nav .ini-nav-icon svg { width: 20px !important; height: 20px !important; }
        }
        /* (07/10 · 3.06) O layout de computador do Início começava em 1100px, mas o menu lateral aparece em 901px:
           nesse meio ficava uma faixa rosa solta e a saudação repetida. Agora o computador começa em 901px;
           de 901 a 1279px ele vai em uma coluna só, com os quatro números em duas linhas. As duas colunas ficam para 1280px em diante
           (em 1100px a coluna do meio tinha 300px e os cartões quebravam uma palavra por linha). */
        @media (min-width: 901px) and (max-width: 1279px) {
          .ini-root { padding-left: 0; padding-right: 0; }
          .ini-dk-top { margin: -72px -32px 0; padding: 40px 32px 74px; }
          .ini-dk-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); margin: -50px 0 0; }
          .ini-content { grid-template-columns: minmax(0, 1fr) !important; grid-template-areas: "main" "aside" !important; }
        }
        /* (21/10) grade do Início no computador */
        .ini-pp--topo { margin: 0 0 18px; }
        .ini-pp--topo:empty { display: none; }
        .ini-link-topo { margin: 0 0 18px; }
        .ini-link-topo:empty { display: none; }
        .ini-dkg { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 24px; margin-top: 24px; align-items: stretch; }
        .ini-dkg > * { min-width: 0; margin: 0 !important; }
        .ini-dkg > .dkg-cheio { grid-column: 1 / -1; }
        .ini-dkg > .dkg-graf { grid-column: span 4; }
        .ini-dkg > .dkg-custos { grid-column: span 2; display: flex; flex-direction: column; }
        .ini-dkg > .dkg-custos > .cdm { flex: 1; }
        .ini-dkg .dkg-carregando { min-height: 200px; }
        .ini-dkg > .dkg-entregas { grid-column: span 3; }
        .ini-dkg > .dkg-fazer { grid-column: span 3; }
        .ini-dkg > :empty { display: none; }
        /* sem custos (erro) o gráfico ocupa a linha; sem nada para fazer, as entregas ocupam a linha */
        .ini-dkg:not(:has(> .dkg-custos)) > .dkg-graf, .ini-dkg:has(> .dkg-fazer:empty) > .dkg-entregas { grid-column: 1 / -1; }
        .ini-dkg .dkg-graf .ini-chart-card { max-width: none; margin: 0; }
        /* próximas entregas maior */
        .ini-dkg .dkg-entregas { padding: 18px 20px; display: flex; flex-direction: column; }
        .ini-dkg .dkg-entregas-vz { flex: 1; justify-content: center; }
        .ini-dkg .dkg-entregas .ini-dk-ct { font-size: 17px; }
        .ini-dkg .dkg-entregas .ini-dk-en { padding: 12px 0; gap: 14px; }
        .ini-dkg .dkg-entregas .ini-dk-dt { width: 56px; height: 56px; }
        .ini-dkg .dkg-entregas .ini-dk-dt b { font-size: 19px; font-weight: 600; }
        .ini-dkg .dkg-entregas .ini-dk-ei b { font-size: 16px; font-weight: 500; } /* (6.67) nome do cliente mais leve que o título do cartão */
        .ini-dkg .dkg-entregas .ini-dk-ei small { font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .ini-dkg .dkg-entregas .ini-dk-ev { font-size: 15px; font-weight: 500; }
        /* (6.121) o produto numa linha e o dia com a hora em outra */
        .ini-dkg .dkg-entregas .ini-dk-qd { display: flex; align-items: center; gap: 5px; margin-top: 2px; }
        .ini-dkg .dkg-entregas .ini-dk-qd svg { flex: none; color: var(--ui-rosa-escuro); }
        @media (min-width: 1280px) { .ini-root { padding-left: 0; padding-right: 0; } }
        /* de 901 a 1279px: uma coluna só */
        @media (max-width: 1279px) { .ini-dkg { grid-template-columns: minmax(0, 1fr); } .ini-dkg > * { grid-column: 1 / -1 !important; } }
        /* (18/10) Minhas receitas: igual aos outros, só não reage ao toque */
        .ini-nav-card--off { cursor: default; pointer-events: none; }
        /* (10/10) Acesso rápido no computador: todos os cartões iguais em qualquer largura — ícone em cima, nome embaixo,
           centralizados na altura, mesma altura, nome em uma linha só e sem reticências (a descrição e a seta não cabiam e cortavam) */
        @media (min-width: 901px) {
          .ini-root .ini-section--nav .ini-nav-grid { grid-auto-rows: 1fr; }
          .ini-root .ini-section--nav .ini-nav-arrow { display: none !important; }
          .ini-root .ini-section--nav .ini-nav-sub { display: none !important; }
          .ini-root .ini-section--nav .ini-nav-label { white-space: nowrap !important; overflow: visible !important; text-overflow: clip !important; line-height: 1.2 !important; }
          .ini-root .ini-section--nav .ini-nav-card { flex-direction: column !important; align-items: flex-start !important; justify-content: center !important; gap: 8px !important; min-height: 88px !important; height: 100% !important; padding: 12px 10px 12px 12px !important; }
          .ini-root .ini-section--nav .ini-nav-meta { align-self: stretch !important; flex: none !important; }
        }
        /* (10/10) Acesso rápido no celular e tablet: mesma altura em todos, texto e seta centralizados na altura */
        @media (max-width: 900px) {
          .ini-root .ini-nav-grid { grid-auto-rows: 1fr; }
          .ini-root .ini-nav-card, .ini-root .ini-nav-card[data-nav] { align-items: center; min-height: 64px; height: 100%; padding: 8px 10px 8px 8px; }
          .ini-root .ini-nav-card .ini-nav-icon { position: static; flex-shrink: 0; width: 41px; height: 41px; border-radius: 11px; }
          .ini-root .ini-nav-card .ini-nav-icon svg { width: 24px; height: 24px; }
          .ini-root .ini-nav-meta { margin-left: 10px; justify-content: center; }
          .ini-root .ini-nav-card .ini-nav-label { margin-top: 0; }
          .ini-root .ini-nav-card .ini-nav-arrow { position: static; align-self: center; flex-shrink: 0; margin-left: 6px; width: 16px; height: 16px; }
        }
      
        /* ── Espaço entre os cartões do Início no celular (02/10): eram 6–10px, agora 20px ── */
        @media (max-width: 767px) {
          .ini-content { gap: 24px !important; }
          .ini-main { gap: 20px; }
          .ini-main > .ini-section { margin-top: 0 !important; margin-bottom: 0 !important; }
          /* (16/10) espaço do topo no próprio bloco: o primeiro cartão (seja qual for) não gruda no cabeçalho */
          .ini-root .ini-main { padding-top: var(--space-3); }
          .ini-root .ini-main > .ini-section.ini-section--novos { margin-top: 0 !important; }
          .ini-mobile-conquistas { order: 5; }
        }
        /* (15/10) atalhos: ícone rosa forte (diferente dos primeiros passos) e textos em uma linha */
        .ini-root .ini-nav-label, .ini-root .ini-nav-sub { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        @media (max-width: 439px) {
          .ini-root .ini-nav-card .ini-nav-icon, .ini-root .ini-nav-card[data-nav] .ini-nav-icon { width: 36px; height: 36px; }
          .ini-root .ini-nav-icon svg { width: 21px; height: 21px; }
          .ini-root .ini-nav-meta { margin-left: 8px; }
          .ini-root .ini-nav-sub { font-size: 12px; }
        }
`}</style>

      {/* Modal de crop da foto de perfil (aberto pelo ícone de câmera) */}
      {cropSrc && (
        <ImageCropper
          imageSrc={cropSrc}
          aspect={1}
          cropShape="round"
          onCancel={() => setCropSrc(null)}
          onCropDone={handleCropDone}
        />
      )}

    </div>
    </>
  );
}
