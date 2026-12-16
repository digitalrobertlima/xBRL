// Tela da pesquisa: balões de conversa, uma pergunta por vez, respostas em botões grandes.
// Nada é salvo (nem no aparelho) e nada vai para a internet: o único envio é o link do WhatsApp,
// e só quando a pessoa toca no botão.
import { PERGUNTAS, INICIO, FIM, proxima, textoDaResposta, limparTexto, linkWhatsApp, MAX_TEXTO } from "./perguntas.js";

const $ = (id) => document.getElementById(id);
const chat = $("chat");
const opcoes = $("opcoes");
const barra = $("progresso-barra");
const calmo = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const ESPERA = calmo ? 0 : 420; // "digitando…" entre um balão e outro
const PASSOS_TIPICOS = 11;

let historico = []; // [{ id, resposta }]
let atual = INICIO;
let ocupado = false;

function balao(texto, quem) {
  const p = document.createElement("p");
  p.className = `balao ${quem}`;
  p.textContent = texto;
  chat.appendChild(p);
  return p;
}

function rolar() {
  const fim = document.scrollingElement || document.documentElement;
  fim.scrollTo({ top: fim.scrollHeight, behavior: calmo ? "auto" : "smooth" });
}

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

async function falar(linhas, animar) {
  for (const linha of linhas) {
    if (animar && ESPERA) {
      const d = balao("", "robert digitando");
      d.setAttribute("aria-hidden", "true");
      d.append(...[0, 1, 2].map(() => document.createElement("span")));
      rolar();
      await pausa(ESPERA);
      d.remove();
    }
    balao(linha, "robert");
    rolar();
  }
}

function progresso() {
  const feito = atual === FIM ? 1 : Math.min(0.95, historico.length / PASSOS_TIPICOS);
  barra.style.width = `${Math.round(feito * 100)}%`;
  $("progresso").setAttribute("aria-valuenow", String(Math.round(feito * 100)));
}

function botaoVoltar() {
  if (!historico.length) return null;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "voltar";
  b.textContent = "↩ Voltar uma pergunta";
  b.addEventListener("click", voltar);
  return b;
}

function mostrarOpcoes() {
  opcoes.replaceChildren();
  const p = PERGUNTAS[atual];
  if (p.tipo === "escolha") {
    for (const op of p.opcoes) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opcao";
      const e = document.createElement("span");
      e.className = "emoji";
      e.setAttribute("aria-hidden", "true");
      e.textContent = op.e || "";
      const t = document.createElement("span");
      t.textContent = op.t;
      b.append(e, t);
      b.addEventListener("click", () => responder(op.id));
      opcoes.appendChild(b);
    }
  } else if (p.tipo === "texto") {
    const f = document.createElement("form");
    f.className = "campo";
    f.addEventListener("submit", (ev) => { ev.preventDefault(); responder(limparTexto(entrada.value)); });
    const entrada = document.createElement("textarea");
    entrada.rows = 2;
    entrada.maxLength = MAX_TEXTO;
    entrada.placeholder = p.dica || "Escreva aqui";
    entrada.setAttribute("aria-label", p.fala[p.fala.length - 1]);
    entrada.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); f.requestSubmit(); }
    });
    const enviar = document.createElement("button");
    enviar.type = "submit";
    enviar.className = "btn prim";
    enviar.textContent = "Responder";
    const pular = document.createElement("button");
    pular.type = "button";
    pular.className = "btn sec";
    pular.textContent = "Pular";
    pular.addEventListener("click", () => responder(""));
    f.append(entrada, enviar, pular);
    opcoes.appendChild(f);
    entrada.focus({ preventScroll: true });
  } else {
    mostrarFim();
  }
  const v = atual === FIM ? null : botaoVoltar();
  if (v) opcoes.appendChild(v);
  rolar();
}

function mostrarFim() {
  const a = document.createElement("a");
  a.className = "btn prim";
  a.id = "mandar";
  a.href = linkWhatsApp(historico);
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.textContent = "Mandar pro Robert no WhatsApp";
  a.addEventListener("click", () => {
    $("depois").hidden = false;
    rolar();
  });

  const resumo = document.createElement("details");
  resumo.className = "resumo";
  const s = document.createElement("summary");
  s.textContent = "Ver o que vai ser enviado";
  const lista = document.createElement("ul");
  for (const { id, resposta } of historico) {
    const p = PERGUNTAS[id];
    const t = textoDaResposta(id, resposta);
    if (!p.campo || !t) continue;
    const li = document.createElement("li");
    const b = document.createElement("b");
    b.textContent = `${p.campo}: `;
    li.append(b, document.createTextNode(t));
    lista.appendChild(li);
  }
  resumo.append(s, lista);

  const refazer = document.createElement("button");
  refazer.type = "button";
  refazer.className = "voltar";
  refazer.textContent = "↺ Começar de novo";
  refazer.addEventListener("click", () => { historico = []; reconstruir(); });

  opcoes.append(a, resumo, refazer);
}

async function responder(resposta) {
  if (ocupado) return;
  ocupado = true;
  try {
    const id = atual;
    const p = PERGUNTAS[id];
    historico.push({ id, resposta });
    const t = textoDaResposta(id, resposta);
    if (p.tipo === "escolha") balao(t, "voce");
    else balao(t || "(pulei)", t ? "voce" : "voce pulou");
    opcoes.replaceChildren();
    atual = proxima(id, resposta);
    progresso();
    await falar(PERGUNTAS[atual].fala, true);
    mostrarOpcoes();
  } finally {
    ocupado = false;
  }
}

// Volta uma pergunta: refaz a conversa a partir do histórico, sem animação.
function voltar() {
  if (ocupado || !historico.length) return;
  historico.pop();
  reconstruir();
}

function reconstruir() {
  chat.replaceChildren();
  $("depois").hidden = true;
  atual = INICIO;
  const feitas = historico;
  historico = [];
  for (const { id, resposta } of feitas) {
    for (const linha of PERGUNTAS[id].fala) balao(linha, "robert");
    const t = textoDaResposta(id, resposta);
    balao(t || "(pulei)", t ? "voce" : "voce pulou");
    historico.push({ id, resposta });
    atual = proxima(id, resposta);
  }
  for (const linha of PERGUNTAS[atual].fala) balao(linha, "robert");
  progresso();
  mostrarOpcoes();
}

async function comecar() {
  progresso();
  await falar(PERGUNTAS[INICIO].fala, true);
  mostrarOpcoes();
}

comecar();
