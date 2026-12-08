/* ==========================================================================
   Convite · Formatura Colégio CPPEM
   ========================================================================== */

/**
 * CONFIGURAÇÃO — todos os textos da página ficam aqui.
 * ------------------------------------------------------------------------
 * Troque o texto entre aspas e publique. Campos de local vazios ("") somem da
 * página. Em SUCESSO_TITULO, {nome} vira o primeiro nome de quem confirmou,
 * em dourado.
 *
 * DATA_ISO é a fonte única de data e hora: dela saem a linha "Quarta, 9/12 · 19h"
 * do topo e, depois de confirmar, os botões de calendário (Google Agenda e .ics
 * gerado no navegador). Vazio = "Data a confirmar" e sem botões de calendário.
 *
 * A prévia do link no WhatsApp (título/descrição/imagem) não sai daqui:
 * fica nas tags og:* do index.html. Ver README.md.
 */
const CONFIG = {
  TITULO: "Formatura",
  TITULO_DESTAQUE: "Colégio CPPEM", // parte do título em dourado
  SUBTITULO: "Confirme sua presença deixando seu nome e WhatsApp.",

  // Quando. Formato: "AAAA-MM-DDTHH:MM:SS-03:00" (horário de Recife).
  DATA_ISO: "2026-12-09T19:00:00-03:00",
  DURACAO_HORAS: 3, // término no calendário = início + isto
  DATA_A_CONFIRMAR: "Data a confirmar",
  MOSTRAR_CONTADOR: true, // "· É amanhã!" / "· Faltam 3 dias" / "· É hoje!" no fim da linha da data

  // Calendário
  ROTULO_AGENDA: "Adicionar ao calendário",
  BOTAO_GOOGLE: "Google Agenda",
  BOTAO_ICS: "iPhone / Outlook",
  NOTA_AGENDA: "Lembretes 1 h e 30 min antes (iPhone / Outlook).",
  AGENDA_TITULO: "Formatura Colégio CPPEM",
  AGENDA_DESCRICAO: "Formatura do Colégio CPPEM. Início da programação às 19h.\nComo chegar: https://maps.app.goo.gl/oQS1XiiBH7br9eM4A\nConvite: https://formatura.cppem.com.br",
  AGENDA_LOCAL: "Nova sede do Colégio CPPEM, Rodovia PE-095, 562 - Luiz Gonzaga, Caruaru - PE, 55015-020",
  AGENDA_ARQUIVO: "formatura-colegio-cppem.ics",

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
    titulo: CONFIG.TITULO,
    tituloDestaque: CONFIG.TITULO_DESTAQUE,
    subtitulo: CONFIG.SUBTITULO,
    rotuloAgenda: CONFIG.ROTULO_AGENDA,
    botaoGoogle: CONFIG.BOTAO_GOOGLE,
    botaoIcs: CONFIG.BOTAO_ICS,
    notaAgenda: CONFIG.NOTA_AGENDA,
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
    if (el.closest(".local") && !tem(el.textContent)) el.hidden = true;
  });
  document.getElementById("local").hidden = !(tem(CONFIG.LOCAL_NOME) || tem(CONFIG.LOCAL_ENDERECO));
  const btnMapa = document.getElementById("btn-mapa");
  if (tem(CONFIG.MAPA_URL)) btnMapa.href = CONFIG.MAPA_URL;
  else btnMapa.hidden = true;
  document.querySelectorAll(".form__nota").forEach((el) => (el.hidden = !tem(CONFIG.NOTA)));
})();

/* ------------------------------------------------------------------------ */
/* Quando: data, horário, contador e calendário                              */
/* ------------------------------------------------------------------------ */
const FUSO = "America/Recife";

/** Início do evento (Date) a partir de CONFIG.DATA_ISO, ou null se vazio/inválido. */
function inicioEvento() {
  const v = String(CONFIG.DATA_ISO || "").trim();
  if (!v) return null;
  const d = new Date(v);
  if (isNaN(d.getTime())) {
    console.warn("CONFIG.DATA_ISO inválida:", v);
    return null;
  }
  return d;
}

function partesRecife(d) {
  const f = new Intl.DateTimeFormat("pt-BR", {
    timeZone: FUSO, weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  const p = {};
  f.formatToParts(d).forEach((x) => (p[x.type] = x.value));
  return p;
}

/** "19h" ou "19h30" */
function horaCurta(d) {
  const p = partesRecife(d);
  return `${Number(p.hour)}h${p.minute !== "00" ? p.minute : ""}`;
}

/** "Quarta, 9/12" */
function dataCurta(d) {
  const p = partesRecife(d);
  const dia = p.weekday.split("-")[0];
  const mes = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, month: "numeric" }).format(d);
  return `${dia.charAt(0).toUpperCase() + dia.slice(1)}, ${p.day}/${mes}`;
}

/** "Quarta-feira, 9 de dezembro" */
function dataLonga(d) {
  const p = partesRecife(d);
  const dia = p.weekday.charAt(0).toUpperCase() + p.weekday.slice(1);
  return `${dia}, ${p.day} de ${p.month}`;
}

/** 20261209T220000Z */
function utcCompacto(d) {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function fimEvento(ini) {
  const h = Number(CONFIG.DURACAO_HORAS) > 0 ? Number(CONFIG.DURACAO_HORAS) : 3;
  return new Date(ini.getTime() + h * 3600 * 1000);
}

function linkGoogleAgenda(ini) {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: CONFIG.AGENDA_TITULO,
    dates: `${utcCompacto(ini)}/${utcCompacto(fimEvento(ini))}`,
    ctz: FUSO,
    details: CONFIG.AGENDA_DESCRICAO.replace(/\\n/g, "\n"),
    location: CONFIG.AGENDA_LOCAL,
  });
  return "https://calendar.google.com/calendar/render?" + p.toString();
}

/** Escapa texto para .ics (RFC 5545). */
function icsTexto(v) {
  return String(v || "")
    .replace(/\\n/g, "\n")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** Dobra linhas em até 75 bytes (UTF-8), continuação começa com espaço. */
function icsDobrar(linha) {
  const enc = new TextEncoder();
  const out = [];
  let atual = "";
  for (const ch of linha) {
    const limite = out.length ? 74 : 75;
    if (enc.encode(atual + ch).length > limite) {
      out.push(atual);
      atual = ch;
    } else atual += ch;
  }
  out.push(atual);
  return out.join("\r\n ");
}

function gerarIcs(ini) {
  const agora = utcCompacto(new Date());
  const linhas = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Colegio CPPEM//Convite Formatura//PT-BR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:formatura-${utcCompacto(ini)}@formatura.cppem.com.br`,
    `DTSTAMP:${agora}`,
    `DTSTART:${utcCompacto(ini)}`,
    `DTEND:${utcCompacto(fimEvento(ini))}`,
    `SUMMARY:${icsTexto(CONFIG.AGENDA_TITULO)}`,
    `DESCRIPTION:${icsTexto(CONFIG.AGENDA_DESCRICAO)}`,
    `LOCATION:${icsTexto(CONFIG.AGENDA_LOCAL)}`,
    "URL:https://formatura.cppem.com.br",
    "STATUS:CONFIRMED",
    "TRANSP:OPAQUE",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsTexto(CONFIG.AGENDA_TITULO)} começa em 1 hora`,
    "TRIGGER:-PT1H",
    "END:VALARM",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsTexto(CONFIG.AGENDA_TITULO)} começa em 30 minutos`,
    "TRIGGER:-PT30M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return linhas.map(icsDobrar).join("\r\n") + "\r\n";
}

function baixarIcs(ini) {
  const conteudo = gerarIcs(ini);
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios) {
    // O Safari do iPhone abre o "Adicionar à agenda" com data: URI; download de Blob ele ignora.
    location.href = "data:text/calendar;charset=utf-8," + encodeURIComponent(conteudo);
    return;
  }
  const url = URL.createObjectURL(new Blob([conteudo], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = CONFIG.AGENDA_ARQUIVO || "evento.ics";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function textoContador(ini) {
  const falta = ini.getTime() - Date.now();
  if (Date.now() > fimEvento(ini).getTime()) return ""; // já terminou
  if (falta <= 0) return "Acontecendo agora";
  const mesmoDia = (a, b) => a.day === b.day && a.month === b.month;
  const dia = partesRecife(ini);
  if (falta < 86400000 && mesmoDia(partesRecife(new Date()), dia)) return "É hoje!";
  if (falta < 2 * 86400000 && mesmoDia(partesRecife(new Date(Date.now() + 86400000)), dia)) return "É amanhã!";
  const horas = Math.ceil(falta / 3600000);
  if (horas < 48) return `Faltam ${horas} h`;
  return `Faltam ${Math.ceil(falta / 86400000)} dias`;
}

(function quando() {
  const ini = inicioEvento();
  const texto = document.getElementById("quando-texto");
  const blocosAgenda = document.querySelectorAll("[data-agenda]");
  if (!ini) {
    texto.textContent = CONFIG.DATA_A_CONFIRMAR;
    blocosAgenda.forEach((b) => (b.hidden = true));
    return;
  }
  texto.textContent = `${dataCurta(ini)} · ${horaCurta(ini)}`;
  if (CONFIG.MOSTRAR_CONTADOR) {
    const t = textoContador(ini);
    if (t) {
      const c = document.createElement("span");
      c.className = "quando-linha__contador";
      c.textContent = t;
      texto.after(c);
    }
  }
  const agendaQuando = document.getElementById("agenda-quando");
  if (agendaQuando) agendaQuando.textContent = `${dataLonga(ini)} · ${horaCurta(ini)}`;

  const google = linkGoogleAgenda(ini);
  blocosAgenda.forEach((b) => {
    b.hidden = false;
    b.querySelector("[data-agenda-google]").href = google;
    b.querySelector("[data-agenda-ics]").addEventListener("click", () => baixarIcs(ini));
  });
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
    // o cartão mantém a altura do formulário: a tela de sucesso troca o conteúdo sem pular o layout
    const cartao = blocoForm.closest(".cartao");
    if (!blocoForm.hidden && cartao) cartao.style.minHeight = cartao.offsetHeight + "px";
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
