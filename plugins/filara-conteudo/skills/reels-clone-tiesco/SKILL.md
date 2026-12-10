---
name: reels-clone-tiesco
description: Receita pronta do Reels com o clone do Tiesco, de ponta a ponta até postar no Instagram. Pauta (novidade do Claude/IA) → roteiro na voz dele (conferido por script) → áudio com a voz clonada no ElevenLabs no tempo exato → clone do HeyGen → montagem no Painel de Vídeo no modelo 1B (rosto em tela cheia) ou A (apresentador em cartão) → final com respiro, música baixinha → exportar → legenda e post no @tiescoscherer pela Graph API. Já traz pastas, IDs, cores, regras de voz, scripts e armadilhas. Use SEMPRE que o Tiesco pedir um vídeo/Reels "com o clone", "com o meu clone", "preciso fazer um reels meu", "no mesmo modelo do último", "notícia de IA em vídeo", "gera o áudio no Eleven e o vídeo no HeyGen", "posta no meu Instagram", mesmo que não diga "skill".
---

# Reels com o clone do Tiesco

## Antes de tudo (plugin Filara Conteúdo)
- **Quem usa:** o Tiesco ou alguém do time de mídia da Filara. O conteúdo é sempre do @tiescoscherer, com a voz e o clone dele. Onde está escrito "ele aprova", quem aprova é a pessoa que está usando. Fale com ela pelo nome.
- **Caminhos:** `<PAINEL>` = `${CLAUDE_PLUGIN_ROOT}/ferramentas/painel-video`; `<SKILL>` = `${CLAUDE_SKILL_DIR}`; `<FERRAMENTAS>` = `${CLAUDE_PLUGIN_ROOT}/ferramentas`. Os arquivos em `references/` usam esses nomes.
- **Pasta de trabalho:** `~/Filara Conteudo` (ou a variável FILARA_CONTEUDO). Rode todos os comandos de dentro dela: `projetos/<slug>/...` é relativo a ela. Se for a primeira vez nesta máquina, rode a skill `conteudo-comecar`.
- Os projetos de referência citados abaixo (`projetos/2026-11-30-...`) só existem no computador do Tiesco. Em outra máquina, use os modelos em `assets/`.

Este é o caminho que funcionou. Referências:
- **Modelo 1B (o atual):** Reels "O Claude virou fábrica de aplicativo", 30/11/2026, `projetos/2026-11-30-claude-instalar-app/`, publicado em https://www.instagram.com/reel/DgYTEkcB4qG/
- **Modelo A:** Reels "Claude Meetings", 24/11/2026, `projetos/2026-11-24-claude-meetings/`

**Onde mostrar (10/12/2026):** cada etapa (opções de pauta e gancho, roteiro, takes, prévia do vídeo) vai numa página de **Criação** publicada como artefato, não só em texto no chat. Se quem usa é o Tiesco, é a aba Criação do artefato de planejamento dele (https://claude.ai/artifact/8Sh6XUAZn3GaBPaSeGr7EC#criacao). Se é alguém do time, publique uma página própria de Criação (só o dono edita o artefato do Tiesco) e mande o link. Ele também prefere **Reels em loop**: sem cartão final, a última fala emenda na primeira (isso substitui o "Final" da tabela abaixo).

Siga as etapas na ordem e **não pergunte de novo o que já está decidido aqui**. Pergunte só o que muda a cada vídeo: o tema, o gancho, o modelo (1A ou 1B) e as aprovações. O Tiesco responde muito por voz: traga as opções em texto corrido, com letra ou número, e uma recomendação (não use caixinha de pergunta). Mostre a escolha **antes** de gastar crédito do HeyGen.

Vídeo gravado de verdade (podcast, rádio, live) não é aqui: skill `cortes-video`. Depois do ok dele pro Drive, `${CLAUDE_PLUGIN_ROOT}/ferramentas/entregar.mjs` sobe, manda no Gestão de Mídia e registra no Hub.

Leia antes de começar:
- `references/voz.md`: como ele fala, regras do texto pro clone, como gerar o áudio e o histórico do que deu errado.
- `references/pastas-e-ids.md`: pastas, IDs, clones, os dois modelos visuais com cores e posições, entrega e post.

## Decisões fixas (não pergunte)
| Item | Decisão |
|---|---|
| Voz | ElevenLabs, voz "Tiesco" `ql3lUbxkLBt5glXXUrLV`, `eleven_multilingual_v2`, estabilidade 0.40, estilo 0.30, velocidade 1.0. Gerar com `voz-frases.mjs` (por parágrafo, tempo exato) |
| Duração | Pergunte; padrão ~45 s de fala (~135-140 palavras em 8 parágrafos). O vídeo final fica ~6 s maior por causa do respiro do fim |
| Clone | HeyGen, 9:16, 1080p. Liste com `list_avatar_looks` (a lista muda). Pro 1B: "TIESCO CASA 1". Pro A: "Comercial" |
| HeyGen faz | só o movimento (lip-sync com o nosso mp3). Nunca a voz do HeyGen, nunca o editor do HeyGen |
| Edição | Painel de Vídeo (`painel-video/`) |
| Visual | 1B (rosto em tela cheia) ou A (apresentador em cartão). Lilás Filara `#8b5cf6` nos dois. O 1A e o 1B são pra assuntos diferentes: alternar entre vídeos |
| Final | Rosto parado ~0,4 s → cartão preto "Comenta / aqui embaixo / ↓" entrando com fade → escurece até o preto. Nunca corte seco |
| Música | Faixa leve de fundo a **1,5%** do volume (`assets/som/musica-fundo-tech-leve.mp3`), sumindo nos últimos 4 s. **Sem tchararã/efeito no fim** (ele testou e tirou) |
| Tratamento | tu/teu |
| Legenda | "Claude", nunca "cloud"; "Anthropic"; "pra" e não "para" (glossário) |
| Post | Autorizado: com o vídeo aprovado, escreva a legenda e poste no @tiescoscherer sem pedir ok (`scripts/postar-reels.mjs`) |

## Etapas

**1. Pauta.** Pesquise a novidade (WebSearch extended) e **confirme na página oficial** (claude.com, support.claude.com, anthropic.com; use o agente web-fetch). Traga 3 ou 4 opções ordenadas por interesse pro público dele (empresário), com uma linha de por quê e o ponto de atenção (plano, plataforma, beta). Tire as que já viraram Reels. Recomende uma. → *Ele escolhe.*

**2. Gancho e roteiro.** Ofereça 3 ganchos sensacionalistas **e verdadeiros** e recomende um (ex. aprovado: "O Claude virou fábrica de aplicativo"). Escreva a fala como conversa e mostre a coluna Tela (título de 2 linhas de cada trecho e a tela do app). Grave em `projetos/<slug>/roteiro.md` e o texto falado em `projetos/<slug>/falas.txt`.
   - **Formato do `falas.txt`:** um parágrafo por ideia, separado por linha em branco; **uma frase por parágrafo**, ligada por vírgula e "e", ponto só no fim. Frase curta solta ("É isso mesmo.") dá "mini travada". Sem "!" (o take aprovado foi sem). Gancho sozinho no 1º parágrafo; fechamento "Qual X tu faria pra tua empresa? Comenta aqui embaixo!" no último.
   - **Antes de mostrar o texto pra ele, rode** `node "${CLAUDE_PLUGIN_ROOT}/ferramentas/painel-video/checar-falas.mjs" projetos/<slug>/falas.txt --alvo <s>` (da pasta de trabalho) e corrija até dar `ok`: R no fim de sílaba, frase curta solta, falta de parágrafo, duração fora do alvo; resolva também os avisos. **Ele não quer revisar regra de voz**: só vê texto que já passou. → *Ele aprova o texto.*

**3. Áudio.** Gere **2 takes**: `node "${CLAUDE_PLUGIN_ROOT}/ferramentas/painel-video/voz-frases.mjs" projetos/<slug>/falas.txt projetos/<slug>/media/narracao-takeN.mp3 --alvo <s>`. O script gera um pedido por parágrafo (com o anterior como contexto), mede a pausa entre parágrafos e ajusta pra bater o tempo exato. Se o log disser PASSOU/FALTOU, ajuste o texto e gere de novo antes de mandar. Mande os dois pelo `SendUserFile` dizendo a duração. Salve o aprovado como `media/narracao-final.mp3`. → *Ele aprova o take.*
   - "Tá correndo / não pausa no ponto" ou "mini travada": é o formato do texto; confira o `falas.txt`.
   - "Tá monótono": existem flags `--estabilidade 0.32 --estilo 0.45 --gancho-estabilidade 0.25 --gancho-estilo 0.7`, mas no teste ele preferiu o take padrão. Use só se ele pedir de novo.
   - Pra regravar só um trecho: `voz-frases.mjs trecho.txt saida.mp3 --antes "frase anterior"`.

**4. Clone.** Junte ao mp3 ~0,6 s de silêncio no fim (o HeyGen devolve o vídeo ~0,12 s mais curto e come a última sílaba). Suba no HeyGen e gere com o clone do modelo (passo a passo em `references/pastas-e-ids.md`, ~10 créditos a cada 25 s). Espere com `sleep` em background e chame `get_video`. Baixe para `projetos/<slug>/media/base-clone-<nome>.mp4`; mande uma prévia leve (720p, `-crf 26`) pelo chat e o original em Downloads. → *Ele confere a boca.*

**5. Montar no painel.**
1. `node "${CLAUDE_PLUGIN_ROOT}/ferramentas/painel-video/painel.mjs" init projetos/<slug>/media/base-clone-<nome>.mp4 <slug>` (transcreve em ~1 min; não apaga roteiro nem falas).
2. Corrija as legendas **pelo id** (`listar`, depois `legenda <id> "texto"`): "cloud"→Claude, "Antropic"→Anthropic, "para"→"pra", vírgulas. O transcritor inventa "né?" que não está no áudio: `remover <id>`.
3. Telas do app: copie `assets/telas-1b-modelo.html` (1B) ou `assets/telas-modelo.html` (A) pra `projetos/<slug>/telas/`, troque o conteúdo de cada `.tela` (972×560, zoom 2) e tire o PNG de cada `#tN` com o Playwright (`python -m http.server 4190` na pasta, `page.locator('#tN').screenshot`). Cartão final: copie `assets/cartao-final.html` e tire o PNG do `#card` (1080×1920). As telas são **ilustração**, com "ilustração" escrito no canto e números de exemplo.
4. Meça quando a voz termina: `ffmpeg -ss <fim-5> -i video.mp4 -af silencedetect=noise=-40dB:d=0.15 -f null -`.
5. **1B:** pare o painel, monte o JSON igual a `assets/segmentos-exemplo-1b-claude-app.json` (títulos no começo de cada frase, telas, `fimFala`, cartão) e rode `node "${CLAUDE_SKILL_DIR}/scripts/montar-modelo-1b.mjs" <slug> <segmentos.json>`. Ele faz títulos, telas, legenda, final com respiro, cartão com fade, escurecer e música.
   **A:** `montar-modelo-a.mjs` com o JSON de `assets/segmentos-exemplo-claude-meetings.json`, e faça o final e a música à mão como no 1B.
6. Suba o painel: libere a porta (`Get-NetTCPConnection -LocalPort 4177` e pare o processo), `node "${CLAUDE_PLUGIN_ROOT}/ferramentas/painel-video/server.mjs" projetos/<slug>` em background, http://localhost:4177. Confira 3 ou 4 quadros com o Playwright (`video.currentTime = t`, print recortado do preview) antes de mandar o print pra ele. Título quebrando em 2 linhas ou encavalando: diminua o tamanho.

**6. Revisão e export.** Ele mexe no painel ou pede ajuste; nunca reverta o que aparecer como "Você". Ajuste de volume: mande os primeiros 12 s e os últimos 10 s do áudio mixado pelo chat (ffmpeg amix com os mesmos volumes do painel) em vez de pedir pra ele abrir o painel. Export final: `curl -X POST localhost:4177/api/export -d '{"modo":"motion","qualidade":"final"}'` e espere `state:"done"` (uns 2 min). Confira os quadros do fim no arquivo exportado. Reencode pra < 30 MB (`-crf 23 -maxrate 6M -movflags +faststart`), copie pra Downloads e mande pelo chat. Drive só com o ok dele.

**7. Legenda e post.** Escreva a legenda (modelo em `assets/legenda-exemplo-claude-app.txt`: gancho com 1 emoji, o que é em 2 frases, exemplos, "Como funciona" em 3 passos, limitações honestas, pergunta pra comentar com 👇, 6-7 hashtags) em `projetos/<slug>/legenda-instagram.txt`. Poste: `node "${CLAUDE_SKILL_DIR}/scripts/postar-reels.mjs" <video.mp4> <legenda.txt> tiescoscherer`. Mande o permalink pra ele.

**8. Fechar.** Anote em `projetos/<slug>/notas.md` o link do post e o que ficou pendente. Regra nova pro fluxo: avise o Tiesco pra entrar na próxima versão do plugin (os arquivos do plugin são trocados a cada atualização; não edite lá).

## Armadilhas que já custaram tempo
- "V2 aprovado" = a voz "Tiesco". Não procure outra voz.
- Quem usa pode estar em outro aparelho: se a ferramenta `SendUserFile` existir nesta sessão, mande por ela (limite 30 MB); se não, diga o caminho completo do arquivo.
- Geração do ElevenLabs não se repete igual: 2 takes, ele escolhe.
- O `voz.mjs` antigo encurtava a pausa do ponto (áudio "correndo"). Pra Reels, só `voz-frases.mjs`.
- Áudio cortando a última sílaba = final seco. Silêncio no fim do mp3 do HeyGen e o fim do vídeo com respiro (etapa 5).
- Música: ele achou 12% "muito alta mesmo" e 4% ainda alta. 1,5% é o certo. Efeito sonoro no fim: tirado.
- Postar: **não** é pelo navegador nem pelo HeyGen (que só publica vídeo feito lá). É pela Graph API do Hub de Marketing (`postar-reels.mjs`). Ele se irritou quando pedi login.
- Telas com texto pequeno ficam ilegíveis no celular. Fonte grande. Nunca print real nem logo de terceiro como se fosse print.
- Ao trocar o `video.mp4` do projeto, pare o painel e apague `proxy.webm` e `peaks.json` (ele refaz).
