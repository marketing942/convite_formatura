# Convite · Formatura Colégio CPPEM

Página única de confirmação de presença na **Formatura do Colégio CPPEM**: a pessoa digita
**nome** e **WhatsApp**, toca em "Confirmar presença" e a resposta vira uma linha no Notion.
Feita para abrir no celular (a maioria chega pelo link no WhatsApp).

Site estático (HTML, CSS e JS puros, sem build) + uma função de servidor da Vercel que grava
no Notion. Mesma arquitetura do convite da Confra 2026.

```
public/index.html   → estrutura da página (a Vercel serve public/ como raiz)
public/styles.css   → visual (identidade do site novo do Colégio: navy + dourado, Anton/Montserrat/Inter)
public/script.js    → CONFIG com TODOS os textos, máscara do telefone, envio e tela de sucesso
public/assets/      → brasão do Colégio, ícone, imagem de prévia (og.jpg) e fontes
api/confirmar.js    → POST /api/confirmar: valida, normaliza o telefone e cria a linha no Notion
vercel.json         → cabeçalhos (no-store na API, cache dos assets)
```

> Por que `public/`: sem framework, quando a pasta `public/` existe a Vercel a serve como
> raiz. Assim `api/` não fica baixável e `/` abre o convite.

Para ver localmente só a página: `npx serve public`. Com a função: `npx vercel dev`
(precisa de `NOTION_TOKEN` num `.env` local, que o `.gitignore` já ignora).

---

## Como trocar os textos

Todos os textos ficam no objeto `CONFIG`, no topo de `public/script.js`:

| Chave             | Hoje                                                   |
| ----------------- | ------------------------------------------------------ |
| `TITULO`          | Formatura                                              |
| `TITULO_DESTAQUE` | Colégio CPPEM (linha em dourado)                       |
| `SUBTITULO`       | Confirme sua presença deixando seu nome e WhatsApp.    |
| `DATA_ISO`        | `2026-12-09T19:00:00-03:00` (fonte única de data e hora; vazio = "Data a confirmar" e sem botões de calendário) |
| `DURACAO_HORAS`   | 3 (término do evento no calendário)                    |
| `DATA_A_CONFIRMAR`| Data a confirmar (aparece na linha do topo enquanto `DATA_ISO` estiver vazio) |
| `MOSTRAR_CONTADOR`| true (acrescenta "É amanhã!", "É hoje!", "Faltam 3 dias" à linha "Quarta, 9/12 · 19h") |
| `NOTA_AGENDA`     | Lembretes 1 h e 30 min antes (iPhone / Outlook).        |
| `ROTULO_AGENDA` / `BOTAO_GOOGLE` / `BOTAO_ICS` | Adicionar ao calendário / Google Agenda / iPhone / Outlook |
| `AGENDA_TITULO` / `AGENDA_DESCRICAO` / `AGENDA_LOCAL` | título, descrição e endereço do evento no calendário |
| `LOCAL_ROTULO`    | Onde vai ser                                           |
| `LOCAL_NOME`      | Nova sede do Colégio CPPEM                             |
| `LOCAL_ENDERECO`  | Rodovia PE-095, 562 · Luiz Gonzaga, Caruaru-PE         |
| `LOCAL_REFERENCIA`| Ao lado do Buffet Renato Machado, próximo ao Fórum     |
| `MAPA_URL`        | rota no Google Maps até a nova sede (coordenadas -8.2534008, -35.9697789, as mesmas do site da nova sede) |
| `BOTAO_MAPA`      | Como chegar                                            |
| `FORM_TITULO`     | Confirmação de presença                                |
| `ROTULO_NOME` / `ROTULO_TELEFONE` | Nome completo / WhatsApp               |
| `BOTAO`           | Confirmar presença                                     |
| `NOTA`            | Usamos seus dados só para falar com você sobre a formatura. |
| `SUCESSO_TITULO`  | Presença confirmada, {nome}! (`{nome}` = primeiro nome, em dourado) |
| `SUCESSO_TEXTO`   | Nos vemos na formatura.                                |
| `BOTAO_OUTRA`     | Confirmar outra pessoa                                 |
| `RODAPE`          | Colégio CPPEM · Caruaru-PE                             |

Edite, faça commit e push: a Vercel publica sozinha. Campo vazio (`""`) some da página
(vale para `NOTA` e cada linha do local; sem `LOCAL_NOME` e sem
`LOCAL_ENDERECO` o cartão do local inteiro some; sem `MAPA_URL` some o botão "Como chegar").

**Data e calendário:** antes de confirmar, só a linha discreta "Quarta, 9/12 · 19h" abaixo
do subtítulo. Depois de confirmar, o mesmo cartão do formulário (mesma altura) vira: confete,
"Adicionar ao calendário" em destaque (Google Agenda / iPhone-Outlook), a mensagem de
confirmação logo abaixo e "Confirmar outra pessoa" no fim. O link do Google e o arquivo `.ics` são montados no navegador a partir
do CONFIG (`DATA_ISO`, `DURACAO_HORAS`, `AGENDA_*`): mudou a data, muda tudo junto, sem
arquivo fixo. O `.ics` vai com horário em UTC e dois lembretes (1 h e 30 min antes). No iPhone
ele abre direto o "Adicionar à agenda"; nos outros aparelhos é baixado.

**Prévia do link no WhatsApp:** o WhatsApp não roda JavaScript, então o título, a descrição e
a imagem da prévia ficam nas tags `og:*` do `public/index.html` (e no `<title>`). Ao mudar o
título no CONFIG, ajuste lá também. A imagem é `public/assets/og.jpg` (1200×630).

O `index.html` também traz os textos padrão (aparecem por um instante antes do JS, ou se o JS
falhar); o que vale é o CONFIG.

---

## Confirmação → Notion

**Banco:** HUB - EQUIPES → **HUB - COLÉGIO CPPEM** → "Confirmações Formatura Colégio"
(https://www.notion.so/430bbae8074c81a89f28cc6d76fe6332)

| Propriedade        | Tipo                                   |
| ------------------ | -------------------------------------- |
| `Nome`             | Título                                 |
| `Telefone`         | Phone number (só dígitos, com 55: `5581999999999`) |
| `Comparecerá`      | Select (`Sim` / `Não`; a página grava só `Sim`) |
| `Origem`           | Texto (utm_* do link, ex.: `utm_source=whatsapp · utm_campaign=pais`; vazio se não houver) |
| `Data da resposta` | Created time (automático)              |

**Fluxo:** o formulário envia `POST /api/confirmar` com
`{ "nome", "telefone", "origem", "comparecera": "Sim", "site": "" }`. A função valida
(nome de 2 a 120 caracteres; telefone com 10 ou 11 dígitos nacionais, DDD de 11 a 99, celular
de 11 dígitos começando com 9; aceita com/sem +55 e com/sem 0 antes do DDD; corpo até 2 KB),
descarta em silêncio quem preencheu o campo-isca `site` e cria a página via
`POST https://api.notion.com/v1/pages` (`Notion-Version: 2025-09-03`, parent = data source).
Erros voltam como `{ "erro": "mensagem" }` e aparecem na página.

Para rastrear de onde vieram as confirmações, divulgue links com utm, ex.:
`https://formatura.cppem.com.br/?utm_source=whatsapp&utm_campaign=grupo-pais`.

**Variáveis de ambiente (Vercel → Settings → Environment Variables):**

| Variável                 | Obrigatória | Valor |
| ------------------------ | ----------- | ----- |
| `NOTION_TOKEN`           | sim         | token de uma integração interna do Notion (a mesma do convite da Confra) |
| `NOTION_FORMATURA_DB_ID` | não         | padrão `430bbae8074c81a89f28cc6d76fe6332` (só para log) |
| `NOTION_FORMATURA_DS_ID` | não         | padrão `430bbae8-074c-8187-8a3a-000bd73fa1ba` (data source onde grava) |

A integração dona do token precisa estar **conectada ao banco**: no Notion, abra
"Confirmações Formatura Colégio" → ••• → Conexões → adicionar a integração. Sem isso a API
responde 404 e a página mostra "Não conseguimos registrar agora".

O token **nunca** vai para o navegador: só existe na Vercel e é lido em `api/confirmar.js`.

A confirmação fica lembrada no aparelho (localStorage): quem volta ao link vê a tela de
sucesso, com o botão "Confirmar outra pessoa" para registrar mais alguém.
