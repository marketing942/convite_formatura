/* ==========================================================================
   Convite · Formatura Colégio CPPEM
   ========================================================================== */

/**
 * CONFIGURAÇÃO — todos os textos da página ficam aqui.
 * ------------------------------------------------------------------------
 * Troque o texto entre aspas e publique. Campos vazios ("") somem da página
 * (vale para DATA e LOCAL). Em SUCESSO_TITULO, {nome} vira o primeiro nome
 * de quem confirmou, em dourado.
 *
 * A prévia do link no WhatsApp (título/descrição/imagem) não sai daqui:
 * fica nas tags og:* do index.html. Ver README.md.
 */
const CONFIG = {
  SELO: "Convite especial",
  TITULO: "Formatura",
  TITULO_DESTAQUE: "Colégio CPPEM", // parte do título em dourado
  SUBTITULO: "Confirme sua presença deixando seu nome e WhatsApp.",
  DATA: "", // ex.: "Sábado, 19 de dezembro" (vazio = não aparece)
  HORARIO: "Início às 19h", // vazio = não aparece

  // Local (cartão "Onde vai ser" com botão do Google Maps). LOCAL_NOME e
  // LOCAL_ENDERECO vazios = o cartão some. MAPA_URL vazio = o botão some.
  LOCAL_ROTULO: "Onde vai ser",
  LOCAL_NOME: "Nova sede do Colégio CPPEM",
  LOCAL_ENDERECO: "Rodovia PE-095, 562 · Luiz Gonzaga, Caruaru-PE",
  LOCAL_REFERENCIA: "Ao lado do Buffet Renato Machado, próximo ao Fórum",
  MAPA_URL: "https://www.google.com/maps/dir/?api=1&destination=-8.2534008%2C-35.9697789",
  BOTAO_MAPA: "Como chegar",

  FORM_TITULO: "Confirmação de presença",
  ROTULO_NOME: "Nome completo",
  ROTULO_TELEFONE: "WhatsApp",
  BOTAO: "Confirmar presença",
  BOTAO_ENVIANDO: "Enviando...",
  NOTA: "Usamos seus dados só para falar com você sobre a formatura.",

  SUCESSO_TITULO: "Presença confirmada, {nome}!",
  SUCESSO_TEXTO: "Nos vemos na formatura.",
  BOTAO_OUTRA: "Confirmar outra pessoa",

  RODAPE: "Colégio CPPEM · Caruaru-PE",

  ENDPOINT: "/api/confirmar", // função da Vercel que grava no Notion (api/confirmar.js)
  CHAVE_LOCAL: "formatura-colegio:resposta", // lembra a confirmação neste aparelho
};

/* ------------------------------------------------------------------------ */
/* Textos                                                                    */
/* ------------------------------------------------------------------------ */
(function aplicarTextos() {
  const mapa = {
    selo: CONFIG.SELO,
    titulo: CONFIG.TITULO,
    tituloDestaque: CONFIG.TITULO_DESTAQUE,
    subtitulo: CONFIG.SUBTITULO,
    data: CONFIG.DATA,
    horario: CONFIG.HORARIO,
    localRotulo: CONFIG.LOCAL_ROTULO,
    localNome: CONFIG.LOCAL_NOME,
    localEndereco: CONFIG.LOCAL_ENDERECO,
    localReferencia: CONFIG.LOCAL_REFERENCIA,
    botaoMapa: CONFIG.BOTAO_MAPA,
    formTitulo: CONFIG.FORM_TITULO,
    rotuloNome: CONFIG.ROTULO_NOME,
    rotuloTelefone: CONFIG.ROTULO_TELEFONE,
    botao: CONFIG.BOTAO,
    nota: CONFIG.NOTA,
    sucessoTexto: CONFIG.SUCESSO_TEXTO,
    botaoOutra: CONFIG.BOTAO_OUTRA,
    rodape: CONFIG.RODAPE,
  };
  document.querySelectorAll("[data-texto]").forEach((el) => {
    const v = mapa[el.dataset.texto];
    if (typeof v === "string") el.textContent = v;
  });
  const tem = (v) => Boolean(v && String(v).trim());
  document.querySelectorAll("[data-texto]").forEach((el) => {
    if (el.closest(".chip, .local") && !tem(el.textContent)) el.hidden = true;
  });
  document.getElementById("chip-data").hidden = !tem(CONFIG.DATA);
  document.getElementById("chip-horario").hidden = !tem(CONFIG.HORARIO);
  document.getElementById("chips").hidden = !(tem(CONFIG.DATA) || tem(CONFIG.HORARIO));
  document.getElementById("local").hidden = !(tem(CONFIG.LOCAL_NOME) || tem(CONFIG.LOCAL_ENDERECO));
  const btnMapa = document.getElementById("btn-mapa");
  if (tem(CONFIG.MAPA_URL)) btnMapa.href = CONFIG.MAPA_URL;
  else btnMapa.hidden = true;
  document.querySelectorAll(".form__nota").forEach((el) => (el.hidden = !tem(CONFIG.NOTA)));
})();

/* ------------------------------------------------------------------------ */
/* Telefone                                                                  */
/* ------------------------------------------------------------------------ */

/** Só os dígitos nacionais (DDD + número), sem 55 nem 0 na frente. */
function digitosNacionais(valor) {
  let d = String(valor || "").replace(/\D/g, "");
  if (d.length > 11 && d.startsWith("55")) d = d.slice(2);
  if (d.length > 10 && d.startsWith("0")) d = d.slice(1);
  return d.slice(0, 11);
}

/** Máscara (DD) 9XXXX-XXXX, ou (DD) XXXX-XXXX para fixo de 10 dígitos. */
function mascararTelefone(valor) {
  const d = digitosNacionais(valor);
  if (d.length === 0) return "";
  if (d.length <= 2) return "(" + d;
  const ddd = d.slice(0, 2);
  const resto = d.slice(2);
  if (resto.length <= 4) return `(${ddd}) ${resto}`;
  const corte = d.length === 11 ? 5 : 4;
  return `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`;
}

function telefoneValido(valor) {
  const d = digitosNacionais(valor);
  if (d.length !== 10 && d.length !== 11) return false;
  if (!/^[1-9][1-9]/.test(d)) return false;
  return d.length === 10 || d[2] === "9";
}

/* ------------------------------------------------------------------------ */
/* Origem: utm_* do link (ex.: ?utm_source=whatsapp&utm_campaign=pais)       */
/* ------------------------------------------------------------------------ */
function lerOrigem() {
  try {
    const p = new URLSearchParams(location.search);
    const partes = [];
    p.forEach((v, k) => {
      if (/^utm_/i.test(k) && v) partes.push(`${k.toLowerCase()}=${v}`);
    });
    if (!partes.length && p.get("src")) partes.push(`src=${p.get("src")}`);
    return partes.join(" · ").slice(0, 300);
  } catch (_) {
    return "";
  }
}

/* ------------------------------------------------------------------------ */
/* Envio                                                                     */
/* ------------------------------------------------------------------------ */

/**
 * POST application/json:
 *   { "nome": "Maria da Silva", "telefone": "(81) 99999-9999", "origem": "", "comparecera": "Sim", "site": "" }
 * Em caso de erro, o servidor responde { erro: "mensagem" }, que é mostrada à pessoa.
 */
async function enviar(dados) {
  const controle = new AbortController();
  const limite = setTimeout(() => controle.abort(), 15000);
  let resposta;
  try {
    resposta = await fetch(CONFIG.ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
      signal: controle.signal,
    });
  } catch (_) {
    throw new Error("Não conseguimos enviar agora. Verifique sua conexão e tente de novo.");
  } finally {
    clearTimeout(limite);
  }
  if (!resposta.ok) {
    const j = await resposta.json().catch(() => ({}));
    throw new Error(j.erro || `Não conseguimos enviar agora (erro ${resposta.status}). Tente de novo em instantes.`);
  }
}

/* ------------------------------------------------------------------------ */
/* Confete do sucesso                                                        */
/* ------------------------------------------------------------------------ */
function soltarConfete() {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const alvo = document.getElementById("confete");
  if (!alvo) return;
  alvo.textContent = "";
  const cores = ["#f2b01e", "#ffd36b", "#d99a0b", "#5aa2ff", "#ffffff"];
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 46; i++) {
    const s = document.createElement("i");
    const ang = (i / 46) * Math.PI * 2 + (i % 3) * 0.2;
    const dist = 110 + ((i * 37) % 120);
    s.style.setProperty("--x", Math.cos(ang) * dist + "px");
    s.style.setProperty("--y", Math.sin(ang) * dist * 0.8 - 40 + "px");
    s.style.setProperty("--r", ((i * 53) % 360) + "deg");
    s.style.setProperty("--d", (i % 7) * 25 + "ms");
    s.style.background = cores[i % cores.length];
    if (i % 4 === 0) s.className = "redondo";
    frag.appendChild(s);
  }
  alvo.appendChild(frag);
  setTimeout(() => (alvo.textContent = ""), 2200);
}

/* ------------------------------------------------------------------------ */
/* Formulário                                                                */
/* ------------------------------------------------------------------------ */
(function formulario() {
  const form = document.getElementById("form");
  if (!form) return;

  const nome = form.querySelector("#nome");
  const tel = form.querySelector("#telefone");
  const isca = form.querySelector("#site");
  const erroNome = form.querySelector("#erro-nome");
  const erroTel = form.querySelector("#erro-telefone");
  const erroEnvio = form.querySelector("#erro-envio");
  const botao = form.querySelector("#btn-enviar");
  const textoBotao = botao.querySelector(".btn__texto");
  const blocoForm = document.getElementById("bloco-form");
  const sucesso = document.getElementById("sucesso");
  const sucessoTitulo = document.getElementById("sucesso-titulo");
  const btnOutra = document.getElementById("btn-outra");

  const limparNome = (v) => v.replace(/\s+/g, " ").trim();
  const primeiroNome = (v) => limparNome(v).split(" ")[0];

  function marcar(input, saida, msg) {
    saida.textContent = msg || "";
    if (msg) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
    return !msg;
  }

  function validarNome() {
    const v = limparNome(nome.value);
    if (v.length === 0) return marcar(nome, erroNome, "Digite seu nome.");
    if (v.length < 2) return marcar(nome, erroNome, "O nome precisa ter pelo menos 2 letras.");
    if (v.length > 120) return marcar(nome, erroNome, "O nome pode ter no máximo 120 caracteres.");
    return marcar(nome, erroNome, "");
  }

  function validarTel() {
    if (!digitosNacionais(tel.value)) return marcar(tel, erroTel, "Digite seu WhatsApp com DDD.");
    if (!telefoneValido(tel.value)) return marcar(tel, erroTel, "Confira o número: DDD + 9 dígitos, ex.: (81) 99999-9999.");
    return marcar(tel, erroTel, "");
  }

  function mostrarSucesso(r, comFesta) {
    sucessoTitulo.textContent = "";
    const [antes, depois] = CONFIG.SUCESSO_TITULO.split("{nome}");
    sucessoTitulo.append(antes || "");
    if (depois !== undefined) {
      const s = document.createElement("span");
      s.className = "ouro";
      s.textContent = primeiroNome(r.nome);
      sucessoTitulo.append(s, depois);
    }
    blocoForm.hidden = true;
    sucesso.hidden = false;
    sucesso.classList.toggle("animar", Boolean(comFesta));
    sucesso.focus({ preventScroll: true });
    if (comFesta) soltarConfete();
  }

  // Lembra (só neste aparelho) a confirmação já enviada.
  try {
    const salvo = JSON.parse(localStorage.getItem(CONFIG.CHAVE_LOCAL) || "null");
    if (salvo && salvo.nome) mostrarSucesso(salvo, false);
  } catch (_) {}

  tel.addEventListener("input", () => {
    const antes = tel.value;
    const mascarado = mascararTelefone(antes);
    if (mascarado !== antes) {
      tel.value = mascarado;
      tel.setSelectionRange(mascarado.length, mascarado.length);
    }
    if (tel.hasAttribute("aria-invalid")) validarTel();
  });
  nome.addEventListener("input", () => {
    if (nome.hasAttribute("aria-invalid")) validarNome();
  });

  let enviando = false;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (enviando) return;
    erroEnvio.hidden = true;
    const okNome = validarNome();
    const okTel = validarTel();
    if (!okNome || !okTel) {
      (okNome ? tel : nome).focus();
      return;
    }

    const dados = {
      nome: limparNome(nome.value),
      telefone: tel.value,
      origem: lerOrigem(),
      comparecera: "Sim",
      site: isca.value,
    };

    enviando = true;
    botao.disabled = true;
    botao.classList.add("carregando");
    botao.setAttribute("aria-busy", "true");
    textoBotao.textContent = CONFIG.BOTAO_ENVIANDO;

    try {
      await enviar(dados);
      const r = { nome: dados.nome };
      try {
        localStorage.setItem(CONFIG.CHAVE_LOCAL, JSON.stringify(r));
      } catch (_) {}
      mostrarSucesso(r, true);
    } catch (err) {
      console.error(err);
      erroEnvio.textContent = err.message || "Não conseguimos enviar agora. Tente de novo.";
      erroEnvio.hidden = false;
    } finally {
      enviando = false;
      botao.disabled = false;
      botao.classList.remove("carregando");
      botao.removeAttribute("aria-busy");
      textoBotao.textContent = CONFIG.BOTAO;
    }
  });

  btnOutra.addEventListener("click", () => {
    try {
      localStorage.removeItem(CONFIG.CHAVE_LOCAL);
    } catch (_) {}
    form.reset();
    marcar(nome, erroNome, "");
    marcar(tel, erroTel, "");
    sucesso.hidden = true;
    blocoForm.hidden = false;
    nome.focus();
  });
})();
