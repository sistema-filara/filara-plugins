# Pastas, IDs e onde achar cada coisa

## Referências de criativo (o "modelo" que ele segue)
- **Drive: "Referências - Criativos HeyGen"** (ID `13Zi3MIre1om7cv7BDGyU-5SqxEhVmYrL`). Tem análises em .md (01 a 07) e a subpasta `frames` com prints. Os reels 01 ("prompt mais poderoso") e 02 ("Claude de profissional") do @fabianocarvalhojr são o molde "apresentador + cards": título de capítulo em 2 linhas no topo, cartão com tela no meio, legenda palavra a palavra, apresentador fixo embaixo e fechamento pedindo pra comentar uma palavra.
- Drive "Referência – Viver de IA (carrosséis)": referência de carrossel, não de vídeo.
- Referência é estudo. Nunca reaproveite trecho, imagem ou texto dela no vídeo.

## Os dois modelos visuais
Em 30/11/2026 o Tiesco viu 6 opções lado a lado (página https://claude.ai/artifact/9fa8Notu7GNqaP3kFSFM3i, arquivo `opcoes/2026-11-30-modelo-video-reels.html`): 1A apresentador + cartões, 1B rosto em tela cheia, 2A/2B só voz e imagens, 3A/3B meio a meio. Ele gostou do **1B** e quer também o **1A**, cada um com assunto diferente. 2 e 3 ainda não existem no painel (falta trecho em sequência e modo sem vídeo base).

### Modelo 1B: rosto em tela cheia (aprovado 30/11/2026)
Projeto de referência: `projetos/2026-11-30-claude-instalar-app/`. Script: `scripts/montar-modelo-1b.mjs`.
| Elemento | Como é |
|---|---|
| Vídeo | clone em tela cheia (moldura `cheio`), clone "TIESCO CASA 1" (mais perto, gesticula, logo Filara na camiseta) |
| Título linha 1 | texto `#141414` em caixa branca `#ffffff`, Inter 800, y 0.05, 58 px (gancho 66 px) |
| Título linha 2 | texto branco em faixa lilás `#8b5cf6`, y 0.105, 64 px (gancho 76 px, y 0.12) |
| Troca de título | no começo de cada frase falada (8 trechos em 45 s); nada de título no meio da frase |
| Tela do app | "adesivo" no peito: B-roll pip x 0.5, y 0.62, w 0.66, sem zoom; entra uns segundos depois da frase começar; gancho e fechamento sem tela (a logo da Filara aparece limpa) |
| Telas (PNG) | `assets/telas-1b-modelo.html`: fundo `#FAF9F5`, barra de janela `#EDEAE2` com 3 bolinhas, número/título grande (150 px), botão lilás, "ilustração" no canto |
| Legenda | branca, contorno preto, Inter 800, 78 px, y 0.84 (em cima do braço) |
| Final | fala termina → rosto parado 0,42 s com o último título → cartão preto (`assets/cartao-final.html`: "Comenta" `#a78bfa` 120 px, "aqui embaixo" Instrument Serif itálico branco numa faixa `#8b5cf6`, seta `↓` lilás) entra com fade 0,8 s → fica ~4 s → preto por cima com fade 1,3 s. Vídeo base esticado 6 s com o último quadro |
| Música | `assets/som/musica-fundo-tech-leve.mp3` (catálogo HeyGen, "Modern upbeat tech instrumental, minimal"), 1,5% do volume, fadeOut 4 s. Sem efeito no fim |
| Efeitos (30/11/2026, pedido dele: "transições com pouco efeito sonoro") | `assets/som/sfx-whoosh-curto.mp3` em cada troca de título (começa 0,3 s antes, volume 0.18, inclusive na entrada do cartão final) e `assets/som/sfx-pop-ui.mp3` em cada tela que entra (volume 0.25). `node "<PAINEL>/painel.mjs" audio <ini> <fim> <arq> --volume X --tipo sfx`. Primeira vez usado no Reels do Edits (`projetos/2026-11-30-claude-edits-instagram/`), ainda sem retorno dele sobre o volume |

### Modelo 3B: meio a meio (aprovado 30/11/2026)
Projeto de referência: `projetos/2026-11-30-claude-sheets/` (Reels Claude Sheets). Clone "Comercial" com mãos fora do quadro.
- Gancho (1º parágrafo) e fechamento (último): rosto em tela cheia, títulos e final iguais ao 1B (rodei o `montar-modelo-1b.mjs` só com esses 2 títulos e `telas: []`).
- Meio (do fim do gancho ao começo do fechamento, cortando no meio das pausas): **fundo escuro e bolinha queimados no vídeo base com ffmpeg**, porque o render do painel não mostra vídeo pip por cima do vídeo base (no preview aparece, no export some). Fundo: `#fundo` de `projetos/2026-11-30-claude-sheets/telas/telas.html` (gradiente roxo `#2a1a52`→`#0b0814` com grade lilás). Bolinha: recorte `crop=840:840:120:300` do clone Comercial, 360 px, círculo com aro `#8b5cf6` de 12 px, em x 666 y 1170 (canto inferior direito). Comando completo no histórico de 30/11 (filtro `geq` com `hypot`).
- Animações por parágrafo (motions do painel, todos x 0.5): `titulo` branco com `anim=palavras` em y 0.2; `botoes` lilás, `lista` com check `#a78bfa` (72 px), `selo` (lilás; "BETA" em âmbar `#f59e0b`) em y 0.42; telas da planilha (pip w 0.88, y 0.42) com dados fictícios.
- Legenda em y 0.86, 72 px (sobra espaço pra bolinha).

### Modelo D2: pôster de episódio do Filaracast (01/12/2026)
Escolhido pelo Tiesco na página https://claude.ai/artifact/PMZ1yERbeKtYnQwWNQPJoN (convite do Michelangelo/Pet Star). Projeto: `projetos/2026-12-01-convite-michelangelo/`. Clone **"Podcast"** `6c45796a3e644f1e9d477c641e640b8e` (estúdio, microfone na frente), com a regra das mãos.
- Gancho e fechamento: clone em tela cheia, títulos e final do 1B (`montar-modelo-1b.mjs` com `telas: []`).
- Meio: pôster queimado no vídeo base com ffmpeg, filtro em `media/filtro-d2.txt` do projeto: fundo `telas/fundo.png` (gradiente `#2a1a52`→`#0b0814` com grade lilás, "FILARACAST · PRÓXIMO EPISÓDIO", nome em Instrument Serif 170 px, data em pílula lilás), **barras de áudio que reagem à voz** (showfreqs → 14 colunas lilás `#a78bfa`, 560×300 em x 70 y 1230) e bolinha do rosto (crop 680×680 em 200,190 do clone Podcast, 360 px, aro `#8b5cf6`, em x 666 y 1170). Rodar com `ffmpeg -/filter_complex filtro-d2.txt` (ffmpeg 7).
- Uma frase-chave por parágrafo em faixa lilás (y 0.5, 64 px) com "pop"; whoosh na entrada e saída do pôster. Legenda 72 px em y 0.87.

### Modelo A: apresentador em cartão (24/11/2026)
- Decisão registrada em `DECISOES-VISUAIS.md`. Página das 4 opções: `assets/frame-modelo-A-opcoes.html`. Script: `scripts/montar-modelo-a.mjs`.
- Fundo creme `#F3EEE6`, apresentador em cartão arredondado embaixo (moldura `cartao`), título de capítulo lilás `#8b5cf6` (não o laranja da referência), alternando pílula e sublinhado, legenda preta `#141414` em y 0.535 e cartão de tela em pip (x .5, y .355, w .88).
- Clone sugerido (ainda não testado neste molde): "Comercial" (dia, parede clara, enquadramento mais aberto, espaço acima da cabeça). O Casa 1 é fechado demais pro cartão.
- Aplicar também o final com respiro e a música do 1B (ainda feito à mão no A).
- Projetos prontos nesse molde: `projetos/2026-11-24-claude-meetings/` e `projetos/2026-11-24-lembrete-aula-claude/`.

## Clone (HeyGen)
- **Em 30/11/2026 o Tiesco apagou os clones 5 e 4 e as fotos animadas (podcaster/selfie) e gravou 2 novos.** Sempre liste com `list_avatar_looks` (ownership private, grupo `d390e63101454a48962e9bbd9b0ea826`) antes de gerar, porque a lista muda.
- Clones dele em 30/11: "Comercial" `9197008729e94e10a94a228b4f4122da` (novo, de dia, parede clara, camiseta Filara, de óculos), "TIESCO CASA 1" `7b54077603c8443fa2a08da68911eb2e` (novo, mais fechado, gesticulando) e "Comercial Filara -- 1" `34f6766f0fef46d9b86019c42b057f33` (o antigo). **1B usa o "TIESCO CASA 1"** (aprovado 30/11). O "-- 5" (`93374c88...`) não existe mais.
- Trocar só um trecho (ex. a última frase): gere o áudio do trecho com `voz-frases.mjs --antes`, junte 0,3 s de silêncio antes e 0,6 s depois, gere esse pedaço no HeyGen (~2 créditos) e emende o vídeo na pausa entre parágrafos (onde o título troca, a emenda some), usando o **nosso** áudio e não o do HeyGen.
- **Mãos fora do quadro (30/11/2026, pedido dele: "só quero que o frame fique no meu rosto"):** o clone gesticula e a mão "buga", sobretudo no fim. Sempre gerar com `motionExpressiveness: "less"` e `motionPrompt: "Hands stay down and out of frame the whole time, no hand gestures in front of the body or face. Only natural head movement, facial expressions and small shoulder movement."`. Testado em 8 s nos clones Comercial e Casa 1: nenhuma mão em nenhum quadro. Só recortar a imagem não resolve (a mão passa na frente do rosto).
- A voz própria de cada look no HeyGen **não é usada**. O vídeo sempre leva o mp3 do ElevenLabs.
- Fluxo: `create_asset_upload` com o tamanho **exato** do arquivo (`stat -c %s`, porque ele entra na assinatura) → `curl -X PUT --data-binary` com os headers devolvidos → `complete_asset_upload` → `create_video_from_avatar` (avatarId do look, audioAssetId, aspectRatio 9:16, resolution 1080p, sem engine) → espere uns 2 min com `sleep` em background e chame `get_video`.
- Custo: ~10 créditos a cada 25 s. Saldo em 24/11 era ~430 e renova em 22/12.
- O vídeo base sai **limpo**, sem legenda nem texto queimado. Tudo entra como camada no painel.

## Painel de Vídeo
- Ferramenta em `<PAINEL>/`. Um projeto por vídeo em `projetos/AAAA-MM-DD-tema/` (dentro da pasta de trabalho). Skill `painel-video` para os comandos.
- Pauta, briefing e roteiro ficam na pasta do projeto.
- Telas do meio: copie `assets/telas-modelo.html` para `projetos/<slug>/telas/telas.html`, troque o conteúdo de cada `.tela` (972x560, zoom 2 = PNG 1944x1120) e tire print de cada `#tN` com o Playwright. O Playwright bloqueia `file://`, então sirva a pasta com `python -m http.server 4190 --bind 127.0.0.1` em background.
- Telas são **ilustração** com nomes fictícios, e é preciso dizer isso ao Tiesco. Nunca invente comentários ou depoimentos "de gente real" num cartão.

## Entrega
- Arquivos pra ele ouvir ou ver: copie pra pasta Downloads de quem está usando **e** mande pelo `SendUserFile` quando existir nesta sessão (limite 30 MB: reencode com `-crf 23 -maxrate 6M` se passar).
- Drive final: pasta "7. Conteúdo Instagram - Tiesco (@tiescoscherer)", **só com o ok dele**.
- **Postar no Instagram (autorizado em 30/11/2026):** com o vídeo final aprovado, escreva a legenda (`legenda-instagram.txt` no projeto) e poste direto, sem pedir ok: `node "<SKILL>/scripts/postar-reels.mjs" <video.mp4> <legenda.txt> tiescoscherer`. Usa a Graph API do Hub de Marketing (conta em `sf_instagram_contas`, upload na pasta pública `ig-publish-publico` do Directus), publica como Reels no feed e devolve o permalink. Não usar navegador nem HeyGen pra postar.
- **Agendar pra outro dia ("programa pra amanhã no melhor horário"):** a API do Instagram não agenda Reels de verdade (o container expira), então use o Agendador do Windows: um `postar-agendado.ps1` no projeto (salvo em UTF-8 **com BOM**, senão o PowerShell 5.1 quebra o acento do caminho) e `Register-ScheduledTask` com `-WakeToRun -StartWhenAvailable`. Modelo: `projetos/2026-11-30-claude-sheets/postar-agendado.ps1`. Resultado vai pra `postar-agendado.log`.
- **Melhor horário do @tiescoscherer** (posts de dez/2025 a nov/2026, curtidas + 3× comentários): **17h** é o mais forte, depois 10h. A métrica de seguidores online da Meta volta vazia pra conta dele. Recalcule com `node "<SKILL>/scripts/melhor-horario.mjs" tiescoscherer` se a conta crescer.
