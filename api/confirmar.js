/* POST /api/confirmar — grava a confirmação de presença da Formatura no Notion.
 *
 * Corpo (JSON): { nome, telefone, origem?, comparecera?: "Sim", site }
 *   `telefone` chega como a pessoa digitou ("(81) 99707-6388"); aqui vira só dígitos
 *   com 55 na frente ("5581997076388"). Aceita 10 ou 11 dígitos nacionais (DDD + número).
 *   `origem` é opcional: os utm_* do link (ex.: "utm_source=whatsapp · utm_campaign=pais").
 *   `comparecera` é opcional e, se vier, só aceita "Sim": a página só confirma presença.
 *   `site` é um campo-isca invisível: gente não preenche, robô preenche.
 *
 * Destino: HUB - EQUIPES → HUB - COLÉGIO CPPEM → banco "Confirmações Formatura Colégio"
 *   (Nome = título, Telefone = phone_number, Comparecerá = select Sim/Não,
 *    Origem = texto, Data da resposta = created time).
 *
 * Os ids do banco não são segredo e ficam como padrão aqui. O segredo é o NOTION_TOKEN,
 * que só existe nas variáveis de ambiente da Vercel. A integração dona do token precisa
 * estar conectada ao banco (••• → Conexões).
 */

const API = "https://api.notion.com/v1";
const VERSAO = "2025-09-03";

// Banco "Confirmações Formatura Colégio" e a sua única fonte de dados.
const DB_ID = process.env.NOTION_FORMATURA_DB_ID || "430bbae8074c81a89f28cc6d76fe6332";
const DS_ID = process.env.NOTION_FORMATURA_DS_ID || "430bbae8-074c-8187-8a3a-000bd73fa1ba";

const LIMITE_CORPO = 2 * 1024; // bytes; a resposta legítima tem poucas dezenas
const LIMITE_ORIGEM = 300;

const recusa = (res, status, erro) => res.status(status).json({ erro });

/** Lê o corpo cru e recusa o que for grande demais (proteção simples contra abuso). */
async function lerCorpo(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    if (JSON.stringify(req.body).length > LIMITE_CORPO) throw Object.assign(new Error("grande"), { status: 413 });
    return req.body;
  }
  let texto = typeof req.body === "string" ? req.body : Buffer.isBuffer(req.body) ? req.body.toString("utf8") : "";
  if (!texto && typeof req.on === "function") {
    texto = await new Promise((ok, falha) => {
      let acc = "";
      req.on("data", (c) => {
        acc += c;
        if (acc.length > LIMITE_CORPO) falha(Object.assign(new Error("grande"), { status: 413 }));
      });
      req.on("end", () => ok(acc));
      req.on("error", falha);
    });
  }
  if (texto.length > LIMITE_CORPO) throw Object.assign(new Error("grande"), { status: 413 });
  try {
    return JSON.parse(texto || "{}");
  } catch {
    throw Object.assign(new Error("json"), { status: 400 });
  }
}

/**
 * Telefone brasileiro → "55" + DDD + número, ou null se não for válido.
 * Aceita com ou sem +55, com ou sem 0 antes do DDD, com qualquer pontuação.
 */
export function normalizarTelefone(valor) {
  let d = String(valor ?? "").replace(/\D/g, "");
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) d = d.slice(2);
  if ((d.length === 11 || d.length === 12) && d.startsWith("0")) d = d.slice(1); // 0 + DDD
  if (d.length !== 10 && d.length !== 11) return null;
  if (!/^[1-9][1-9]/.test(d)) return null; // DDD vai de 11 a 99, sem zero
  if (d.length === 11 && d[2] !== "9") return null; // celular com 11 dígitos começa com 9
  return "55" + d;
}

export function validar(b) {
  const nome = String(b?.nome ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
  if (nome.length < 2 || nome.length > 120) return { erro: "Digite seu nome (de 2 a 120 caracteres)." };

  const telefone = normalizarTelefone(b?.telefone);
  if (!telefone) return { erro: "Digite um WhatsApp válido com DDD, ex.: (81) 99999-9999." };

  // Só existe confirmação de presença. Ausente/vazio = "Sim"; qualquer outro valor é recusado.
  const comparecera = String(b?.comparecera ?? "").normalize("NFC").trim() || "Sim";
  if (comparecera !== "Sim") return { erro: "Este formulário só confirma presença. Recarregue a página e tente de novo." };

  const origem = String(b?.origem ?? "")
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, LIMITE_ORIGEM);

  return { nome, telefone, comparecera, origem };
}

export function corpoDaPagina({ nome, telefone, comparecera, origem }) {
  const properties = {
    Nome: { title: [{ type: "text", text: { content: nome } }] },
    Telefone: { phone_number: telefone },
    "Comparecerá": { select: { name: comparecera } },
  };
  if (origem) properties.Origem = { rich_text: [{ type: "text", text: { content: origem } }] };
  return { parent: { type: "data_source_id", data_source_id: DS_ID }, properties };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return recusa(res, 405, "Método não permitido.");
  }

  let b;
  try {
    b = await lerCorpo(req);
  } catch (e) {
    return recusa(res, e.status || 400, e.status === 413 ? "Envio grande demais." : "Envio inválido.");
  }

  if (b && b.site) return res.status(200).json({ ok: true }); // robô: finge sucesso e não grava

  const dados = validar(b);
  if (dados.erro) return recusa(res, 400, dados.erro);

  if (!process.env.NOTION_TOKEN) {
    console.error("[confirmar] NOTION_TOKEN não configurado");
    return recusa(res, 503, "A confirmação ainda não está ativa. Fale com a secretaria do Colégio.");
  }

  try {
    const r = await fetch(`${API}/pages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.NOTION_TOKEN}`,
        "Notion-Version": VERSAO,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(corpoDaPagina(dados)),
      signal: AbortSignal.timeout(8000), // não deixa a função pendurada se o Notion travar
    });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      console.error(`[confirmar] Notion ${r.status} (db ${DB_ID}): ${j.code || ""} ${j.message || r.statusText}`);
      return recusa(res, 502, "Não conseguimos registrar agora. Tente de novo em alguns minutos.");
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error("[confirmar] falha de rede", e);
    return recusa(res, 502, "Não conseguimos registrar agora. Tente de novo em alguns minutos.");
  }
}
