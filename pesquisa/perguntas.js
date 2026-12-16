// Pesquisa "como quem trabalha na rua recebe e cuida do dinheiro" (decisão do dono, 16/12/2026).
// Regras (The Mom Test + estudos de pesquisa on-line):
//  - fala da vida da pessoa, não do BRLS; pergunta fatos recentes ("a última vez"), não opinião sobre o futuro;
//  - começa com múltipla escolha, poucas palavras por pergunta, texto livre só no fim e sempre opcional;
//  - nada fica salvo: as respostas só saem se a pessoa tocar em "Mandar no WhatsApp".
// Este arquivo não mexe na página: só os dados e as contas, para poder ser testado sem navegador.

export const VERSAO = "v1";
export const NUMERO = "5531982313684"; // WhatsApp do dono, público por decisão dele (16/12/2026)
export const INICIO = "inicio";
export const FIM = "fim";
export const MAX_TEXTO = 280;

const ENTREGA = ["moto", "bike", "carro"];

// Cada pergunta: fala (balões do Robert), tipo "escolha" ou "texto", campo (nome no resumo) e o próximo passo.
// Em "escolha", cada opção pode ter o seu próprio "prox"; senão vale o "prox" da pergunta.
export const PERGUNTAS = {
  inicio: {
    fala: [
      "Oi! Aqui é o Robert. 👋",
      "Tô fazendo uma pesquisa rápida sobre como quem trabalha na rua recebe e cuida do dinheiro.",
      "Leva uns 3 minutos. Não peço seu nome e não vou te vender nada.",
    ],
    tipo: "escolha",
    opcoes: [{ id: "bora", t: "Bora!", e: "👍" }],
    prox: "oficio",
  },
  oficio: {
    fala: ["O que você faz?"],
    tipo: "escolha", campo: "Trabalho",
    opcoes: [
      { id: "moto", t: "Entrego de moto", e: "🛵" },
      { id: "bike", t: "Entrego de bike", e: "🚲" },
      { id: "carro", t: "Entrego de carro", e: "🚗" },
      { id: "comercio", t: "Tenho comércio", e: "🏪" },
      { id: "servico", t: "Presto serviço", e: "🔧" },
      { id: "outro", t: "Outra coisa", e: "💼" },
    ],
    prox: (r) => (ENTREGA.includes(r) ? "canal" : "pagam"),
  },
  canal: {
    fala: ["Você entrega por onde?"],
    tipo: "escolha", campo: "Entrega por",
    opcoes: [
      { id: "app", t: "Por app (iFood, 99…)", e: "📱" },
      { id: "particular", t: "Particular", e: "🤝" },
      { id: "os-dois", t: "Os dois", e: "🔀" },
    ],
    prox: "calote",
  },
  pagam: {
    fala: ["Seus clientes pagam mais como?"],
    tipo: "escolha", campo: "Clientes pagam",
    opcoes: [
      { id: "pix", t: "Pix", e: "⚡" },
      { id: "dinheiro", t: "Dinheiro vivo", e: "💵" },
      { id: "cartao", t: "Cartão", e: "💳" },
      { id: "fiado", t: "Fiado", e: "📒" },
    ],
    prox: "calote",
  },
  calote: {
    fala: ["No último mês, alguém te pagou menos ou não te pagou?"],
    tipo: "escolha", campo: "Calote no último mês",
    opcoes: [
      { id: "sim", t: "Sim", e: "😤", prox: "calote_valor" },
      { id: "nao", t: "Não", e: "🙂", prox: "perda" },
    ],
  },
  calote_valor: {
    fala: ["Poxa. Quanto foi, mais ou menos?"],
    tipo: "escolha", campo: "Valor do calote",
    opcoes: [
      { id: "ate20", t: "Até R$ 20", e: "🪙" },
      { id: "20a100", t: "De R$ 20 a R$ 100", e: "💸" },
      { id: "100a500", t: "De R$ 100 a R$ 500", e: "💰" },
      { id: "mais500", t: "Mais de R$ 500", e: "🏦" },
    ],
    prox: "calote_acao",
  },
  calote_acao: {
    fala: ["E o que você fez?"],
    tipo: "escolha", campo: "O que fez",
    opcoes: [
      { id: "recebi", t: "Cobrei e recebi", e: "✅" },
      { id: "nao-recebi", t: "Cobrei e não recebi", e: "❌" },
      { id: "deixei", t: "Deixei pra lá", e: "🤷" },
      { id: "adiantado", t: "Agora peço adiantado", e: "🔒" },
    ],
    prox: "perda",
  },
  perda: {
    fala: ["Qual foi a última vez que você perdeu dinheiro sem querer?"],
    tipo: "escolha", campo: "Última perda",
    opcoes: [
      { id: "golpe", t: "Golpe ou Pix errado", e: "🕳️" },
      { id: "taxa", t: "Taxa de app ou maquininha", e: "🧾" },
      { id: "bloqueio", t: "Conta bloqueada ou dinheiro preso", e: "🔒" },
      { id: "multa", t: "Multa", e: "🚨" },
      { id: "outra", t: "Outra coisa", e: "❓" },
      { id: "nenhuma", t: "Não lembro de nenhuma", e: "🙌", prox: "demora" },
    ],
    prox: "perda_quando",
  },
  perda_quando: {
    fala: ["Quando foi?"],
    tipo: "escolha", campo: "Quando",
    opcoes: [
      { id: "semana", t: "Essa semana", e: "📅" },
      { id: "mes", t: "Esse mês", e: "🗓️" },
      { id: "antes", t: "Faz mais tempo", e: "⏳" },
    ],
    prox: "perda_conta",
  },
  perda_conta: {
    fala: ["Se quiser, conta em uma frase como foi."],
    tipo: "texto", campo: "Como foi",
    dica: "Ex.: caí no golpe do falso cliente",
    prox: "demora",
  },
  demora: {
    fala: ["Quando você faz um trabalho, o dinheiro cai em quanto tempo?"],
    tipo: "escolha", campo: "Dinheiro cai em",
    opcoes: [
      { id: "na-hora", t: "Na hora", e: "⚡" },
      { id: "mesmo-dia", t: "No mesmo dia", e: "🌙" },
      { id: "dias", t: "Em alguns dias", e: "📆" },
      { id: "semanas", t: "Em semanas", e: "🐢" },
    ],
    prox: "sobra",
  },
  sobra: {
    fala: ["E o último dinheiro que sobrou, foi pra onde?"],
    tipo: "escolha", campo: "O que sobrou foi",
    opcoes: [
      { id: "banco", t: "Banco ou caixinha", e: "🏦" },
      { id: "vivo", t: "Guardei em dinheiro vivo", e: "💵" },
      { id: "dolar", t: "Comprei dólar ou cripto", e: "💲" },
      { id: "conta", t: "Paguei conta", e: "🧾" },
      { id: "nao-sobrou", t: "Não sobrou", e: "🫥" },
    ],
    prox: "cripto",
  },
  cripto: {
    fala: ["Já usou Binance ou alguma cripto?"],
    tipo: "escolha", campo: "Cripto",
    opcoes: [
      { id: "uso", t: "Uso hoje", e: "📲", prox: "cripto_pra" },
      { id: "parei", t: "Já usei e parei", e: "⏸️", prox: "cripto_parou" },
      { id: "nunca", t: "Nunca usei", e: "🚫", prox: "cripto_nunca" },
    ],
  },
  cripto_pra: {
    fala: ["Usa pra quê?"],
    tipo: "escolha", campo: "Usa cripto para",
    opcoes: [
      { id: "guardar", t: "Guardar valor", e: "🧱" },
      { id: "mandar", t: "Mandar ou receber dinheiro", e: "🔁" },
      { id: "trade", t: "Ganhar com trade", e: "📈" },
      { id: "outra", t: "Outra coisa", e: "❓" },
    ],
    prox: "problema",
  },
  cripto_parou: {
    fala: ["Por que parou?"],
    tipo: "escolha", campo: "Parou porque",
    opcoes: [
      { id: "dificil", t: "Era difícil", e: "🧩" },
      { id: "golpe", t: "Medo de golpe", e: "😟" },
      { id: "perdi", t: "Perdi dinheiro", e: "📉" },
      { id: "motivo", t: "Não vi motivo", e: "🤔" },
    ],
    prox: "problema",
  },
  cripto_nunca: {
    fala: ["O que mais te segura?"],
    tipo: "escolha", campo: "Nunca usou porque",
    opcoes: [
      { id: "como", t: "Não sei como", e: "🧩" },
      { id: "golpe", t: "Medo de golpe", e: "😟" },
      { id: "motivo", t: "Não vejo motivo", e: "🤔" },
      { id: "nunca-pensei", t: "Nunca pensei nisso", e: "💭" },
    ],
    prox: "problema",
  },
  problema: {
    fala: ["Quase lá! Qual problema com dinheiro mais te atrapalhou esse ano?"],
    tipo: "texto", campo: "Maior problema do ano",
    dica: "Uma frase já ajuda muito",
    prox: "faltou",
  },
  faltou: {
    fala: ["Tem alguma coisa que eu devia ter perguntado e não perguntei?"],
    tipo: "texto", campo: "Faltou perguntar",
    dica: "Pode pular se não tiver",
    prox: FIM,
  },
  fim: {
    fala: [
      "Valeu demais! 🙏",
      "Suas respostas ainda estão só no seu celular. Toque abaixo pra mandar pra mim no WhatsApp.",
      "Se preferir, depois manda um áudio contando mais. Ajuda muito.",
    ],
    tipo: "fim",
  },
};

// Próximo passo depois de uma resposta (id da opção, texto digitado ou "" para pulado).
export function proxima(id, resposta) {
  const p = PERGUNTAS[id];
  if (!p || p.tipo === "fim") return null;
  if (p.tipo === "escolha") {
    const op = p.opcoes.find((o) => o.id === resposta);
    if (!op) throw new Error(`Resposta desconhecida em "${id}": ${resposta}`);
    const prox = op.prox ?? p.prox;
    return typeof prox === "function" ? prox(resposta) : prox;
  }
  return typeof p.prox === "function" ? p.prox(resposta) : p.prox;
}

// Texto que a pessoa vê no balão dela (e que vai no resumo).
export function textoDaResposta(id, resposta) {
  const p = PERGUNTAS[id];
  if (p.tipo === "escolha") return p.opcoes.find((o) => o.id === resposta)?.t ?? "";
  return limparTexto(resposta);
}

export function limparTexto(s) {
  return String(s ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_TEXTO);
}

// historico = [{ id, resposta }] na ordem em que a pessoa respondeu.
export function montarMensagem(historico) {
  const linhas = [`Pesquisa de rua (${VERSAO})`];
  for (const { id, resposta } of historico) {
    const p = PERGUNTAS[id];
    if (!p?.campo) continue;
    const t = textoDaResposta(id, resposta);
    if (!t) continue;
    linhas.push(`• ${p.campo}: ${t}`);
  }
  return linhas.join("\n");
}

export function linkWhatsApp(historico) {
  return `https://wa.me/${NUMERO}?text=${encodeURIComponent(montarMensagem(historico))}`;
}
