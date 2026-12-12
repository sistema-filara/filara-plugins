# Conteúdo Filara: uma skill + o MCP do sistema (desenho)

Data: 12/12/2026 · Decidido com o Tiesco · Fluxo visual: https://claude.ai/artifact/H64KFvyFHEFBYsPUS6D3Za

## Por quê

O Tiesco cria conteúdo pedindo "gera um conteúdo sobre X". O Claude procura no Drive, monta um artefato, manda o link, ele olha e decide, e o conteúdo sai. O time de mídia (sócios e funcionários, com acesso a tudo) precisa trabalhar **do mesmo jeito**, no próprio Claude de cada um (app do Claude + Claude Code dentro do app, nunca Antigravity), **sem nenhuma chave no computador**. "Usar direito" significa seguir o mesmo fluxo do Tiesco, não passar por aprovação.

## Objetivos

- Uma porta de entrada só: a pessoa pede o conteúdo, e a skill decide o caminho.
- Qualquer tipo de conteúdo de Instagram: post de imagem, carrossel (estático ou vivo), story, corte de vídeo gravado, Reels com o clone do Tiesco.
- Fluxo igual ao do Tiesco: Drive → artefato com link → a pessoa escolhe → produz → posta ou programa → link do artefato no grupo **Gestão de Mídia** + tarefa registrada.
- Todas as chaves (ElevenLabs, HeyGen, Google, Evolution, Directus, Instagram Graph) ficam no servidor, atrás do MCP do sistema Filara, com o login de cada pessoa.

## Fora do escopo

- Aprovação do Tiesco antes de postar. O time aprova sozinho.
- Artefato compartilhado entre pessoas. Cada uma trabalha com artefatos na própria conta e compartilha o link no grupo.
- Renderizar no servidor. Edição e render continuam no PC da pessoa (painel de vídeo, ffmpeg, Python), como no plugin 0.1.0.
- Um segundo MCP só de conteúdo.

## O que seria fracasso mesmo funcionando

- Qualquer chave voltar a parar no PC (arquivo, variável, colada no chat, devolvida por ferramenta).
- A pessoa ter que escolher qual skill usar.
- Peça fora da identidade da Filara (Montserrat, roxo #A834E0, um amarelo por peça; capa de notícia com foto real do assunto).
- Conteúdo publicado sem o link no Gestão de Mídia, o que faz o Tiesco perder a visão do que saiu.

## Abordagens consideradas

| | Como | Troca | Decisão |
|---|---|---|---|
| **A** | Acrescentar ferramentas de conteúdo ao **MCP do sistema Filara que já existe** | Um conector e um login só. Tarefas e WhatsApp já estão lá. Exige mexer no MCP do sistema. | **Escolhida** (Tiesco, 12/12) |
| B | MCP separado "Filara Conteúdo" | Isolado, mas são dois conectores e dois logins, e tarefa e grupo continuam no outro | Descartada |
| C | MCP entrega a chave pro PC na hora | A chave volta pro PC, o que contraria o objetivo | Descartada |

Skill: **uma skill de entrada** ("conteudo-filara", ideia do Léo). As skills atuais viram capítulos (`references/`) dela.

## Peça 1: skill `conteudo-filara` (no plugin `filara-conteudo`)

Roteiro fixo, sem pular etapa:

1. Entender o pedido e o **tipo**: imagem, carrossel, story, corte ou Reels com clone. Também a **conta**: @tiescoscherer (autoridade: opinião, react, bastidor) ou @filaraoficial (criativo de dor + solução).
2. Procurar no Drive pelo MCP: banco de imagens, vídeos gravados, pasta Conteúdo Instagram.
3. Montar o artefato **na conta da pessoa**, com uma aba Criação (opções de gancho, roteiro, takes, prévias), e mandar o link. Toda etapa atualiza o artefato e manda o link de novo.
4. A pessoa escolhe.
5. Produzir pelo capítulo do tipo. Só o Reels com clone usa voz e clone pelo MCP.
6. Mostrar a peça pronta no artefato (vídeo leve em 540p, nome de arquivo novo a cada versão).
7. Salvar no Drive e postar ou programar pelo MCP. A legenda sai pelo capítulo de legenda.
8. Mandar o link do artefato no grupo Gestão de Mídia (MCP `preparar_mensagem` → a pessoa diz "pode mandar" → `enviar_mensagem`) e criar ou atualizar a tarefa (`criar_tarefa`).

Capítulos (`references/`), vindos de:

| Capítulo | Origem |
|---|---|
| Reels com clone | `reels-clone-tiesco` (plugin) |
| Corte de vídeo gravado | `cortes-video` (plugin) |
| Painel de vídeo | `painel-video` (plugin) |
| Carrossel (estático/vivo) | `carrossel-vivo` (plugin) |
| Story do post do blog | `story-post-blog` (plugin) |
| Análise semanal do Instagram | `analise-instagram-semanal` (hoje só local do Tiesco) |
| Imagem e capa (banco de imagens, foto real, crédito no índice) | regra hoje só em memória do Tiesco, vira capítulo |
| Legenda, gancho, hashtag, planejamento de carrossel, humanizar, reaproveitar | plugin `instagram-skills` (MIT, Serge Bulaev), adaptado pra PT-BR e com a parte de postagem (Publora) trocada pelo MCP. Manter o aviso de licença. |
| Identidade visual | Guia de Identidade Filara 2.0 (cores, Montserrat, logo) |

`conteudo-comecar` continua existindo: confere ffmpeg, Python e o conector. Deixa de pedir arquivo de chaves.

## Peça 2: ferramentas novas no MCP do sistema Filara

Já existem e serão usadas: `criar_tarefa`, `atualizar_tarefa`, `tarefas`, `preparar_mensagem`, `enviar_mensagem`, `abrir_arquivo`.

Novas (os nomes são sugestão):

| Ferramenta | Faz | Devolve |
|---|---|---|
| `buscar_no_drive` | procura por texto/pasta no Drive da Filara | id, nome, tipo, link, miniatura |
| `baixar_arquivo` | link temporário de download de um arquivo do Drive ou gerado | URL temporária |
| `pedir_envio` | abre um envio de arquivo grande (vídeo final, imagens) | URL temporária de upload + id |
| `salvar_no_drive` | move um arquivo enviado pra pasta certa | link no Drive |
| `gerar_voz` | texto → voz clonada do Tiesco no ElevenLabs, com a config já aprovada (clone v2, multilingual_v2, stability 0.40, speed 1.0) | URL temporária do áudio + duração |
| `gerar_clone` / `status_clone` | áudio → vídeo do clone no HeyGen (conta da Filara) | id do job → URL temporária do vídeo |
| `postar_instagram` | Reels, carrossel ou imagem, legenda, conta, agora ou data/hora (Graph API, tokens de `sf_instagram_contas`) | id do post ou do agendamento |
| `insights_instagram` | números dos posts, seguidores e horário em que o público está online (análise semanal e melhor horário) | posts com métricas, seguidores, online por hora |

Interfaces exatas: `contrato-mcp-conteudo.md`.

Regras do servidor:
- Nenhuma ferramenta devolve chave ou token. Arquivo grande nunca trafega na chamada do MCP, só por URL temporária.
- Todo uso fica registrado (quem, ferramenta, quando, custo estimado em créditos), pra visibilidade, sem bloqueio.
- Login: o mesmo do conector hoje. Qualquer pessoa da equipe pode postar nas duas contas.

## Decisões tomadas por mim (dá pra mudar)

- HeyGen pela conta da Filara via servidor, pra ninguém do time precisar de conta própria.
- `instagram-skills` entra adaptado, não instalado como plugin separado: fica um plugin só e a postagem passa pelo MCP.
- Registro de uso sem limite nem cota (o Tiesco quer autonomia do time, e o registro dá visibilidade).
- Desenho em `filara-plugins/docs/specs/`.

## Para quem for construir

- Onde está o código do MCP do sistema Filara (não está em `sistema_filara/`). Confirmar com o Léo.
- Tabela do registro de uso no Directus, formato das URLs temporárias (Drive resumable / storage do servidor), polling do HeyGen.
- Ordem sugerida: MCP primeiro (sem ele o time não roda nada), depois a skill, e por último tirar o `conteudo.env` do `conteudo-comecar`.
- Subir `version` do plugin e manter as skills locais do Tiesco em sincronia (ver pergunta em aberto abaixo).

## Decidido na aprovação (12/12)

- O Tiesco também passa a usar o plugin. Depois da migração, as cópias de conteúdo em `sistema_filara/.claude/skills/` saem e o plugin vira a única versão.
