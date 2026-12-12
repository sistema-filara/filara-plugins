# Conteúdo Filara (skill única + MCP sem chaves) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O time de mídia cria qualquer conteúdo de Instagram pelo plugin `filara-conteudo` com uma skill de entrada só, sem nenhuma chave no computador. Tudo que precisa de chave passa pelo MCP do sistema Filara.

**Architecture:** O plugin vira uma skill `conteudo-filara` com capítulos em `references/` e scripts locais sem chave (render, painel, baixar/enviar por URL temporária). As chamadas com chave (Drive, ElevenLabs, HeyGen, Instagram Graph, WhatsApp) viram ferramentas do MCP do sistema, descritas num contrato que este plano escreve na Task 1. A implementação do lado do MCP fica num plano separado, no repositório do MCP, porque o código dele não está neste computador.

**Tech Stack:** Claude Code plugin (SKILL.md + references), Node 20+ (`node:test`, `fetch`, streams), Python/ffmpeg (já usados no render).

**Spec:** `docs/specs/2026-12-12-conteudo-filara-design.md`

## Global Constraints

- Nenhum arquivo do plugin lê, pede, grava ou imprime chave/token. `~/.filara/conteudo.env` deixa de existir.
- Arquivo grande só trafega por URL temporária (download/upload), nunca no corpo de uma chamada do MCP.
- Roteiro fixo da skill, sem pular etapa: tipo e conta → Drive → artefato com link → escolha → produzir → peça no artefato → Drive + postar/programar → link no grupo Gestão de Mídia + tarefa.
- Artefatos na conta de quem usa. Vídeo de prévia em 540p, nome de arquivo novo a cada versão.
- Identidade: Montserrat, roxo #A834E0, apoio #7A2BD6, noite #1A1030, um amarelo #F8CB34 por peça. Capa de notícia com foto real do assunto e crédito no índice do banco de imagens.
- Conta: @tiescoscherer = autoridade (opinião, react, bastidor). Criativo de dor + solução vai pra @filaraoficial.
- Mensagem no grupo só depois do "pode mandar" da pessoa (`preparar_mensagem` → `enviar_mensagem`).
- Texto pra pessoa em português simples, sem travessão em peça comercial.
- Plugin sobe `version` a cada entrega (0.1.0 → 0.2.0 nesta).
- Material de `instagram-skills` mantém o aviso MIT (Copyright (c) 2026 Sergey Bulaev).

## Review Focus

1. **Link temporário vencido no meio do upload ou download:** a pessoa deve ver "o link venceu, pedindo outro" e o script deve sair com código 3, sem arquivo pela metade no destino. O teste fica na Task 2.
2. **MCP do sistema não conectado ou sem as ferramentas novas:** a skill deve parar na etapa 1 e dizer como conectar, nunca cair num script antigo com chave. O teste está na Task 5 (checagem do `conteudo-comecar`).
3. **Caminho `${CLAUDE_PLUGIN_ROOT}/...` quebrado depois de mover skill pra capítulo:** a skill aponta pra um script que não existe mais. O teste fica na Task 3 (`checar-caminhos.mjs`).
4. **Vídeo de vários GB:** o upload deve ir por stream, sem carregar o arquivo inteiro na memória. O teste fica na Task 2, com um arquivo de 300 MB e checagem do pico de memória.
5. **Pedido ambíguo de tipo** ("faz um post sobre X"): a skill deve propor o tipo e a conta no artefato e esperar a escolha, nunca já produzir. Esse caso é coberto pelo roteiro da Task 4 e conferido no teste manual da Task 7.

---

### Task 1: Contrato das ferramentas de conteúdo do MCP

**Files:**
- Create: `docs/specs/contrato-mcp-conteudo.md`
- Modify: `docs/specs/2026-12-12-conteudo-filara-design.md` (acrescentar `insights_instagram`, que a análise semanal e o melhor horário precisam e o desenho não listava)

**Interfaces:**
- Produces (nomes que as Tasks 2, 4 e 6 usam):
  - `buscar_no_drive(consulta: string, pasta?: string) -> {arquivos: [{id, nome, mime, link, miniatura_url?}]}`
  - `baixar_arquivo(id: string) -> {url: string, expira_em: ISO, tamanho: number}`
  - `pedir_envio(nome: string, mime: string, tamanho: number) -> {id: string, url: string, metodo: "PUT", expira_em: ISO}`
  - `salvar_no_drive(id: string, pasta: string) -> {link: string}` (a pasta é criada dentro de "7. Conteúdo Instagram - Tiesco" se não existir)
  - `gerar_voz(texto: string) -> {id, url, expira_em, duracao_s}` (config fixa no servidor: clone v2, eleven_multilingual_v2, stability 0.40, similarity 0.85, style 0.30, speed 1.0, mp3_44100_128)
  - `gerar_clone(audio_id: string, look: string) -> {job_id}` e `status_clone(job_id) -> {estado: "processando"|"pronto"|"erro", id?, url?, expira_em?, erro?}`
  - `postar_instagram(conta: "tiescoscherer"|"filaraoficial", tipo: "reels"|"carrossel"|"imagem"|"story", arquivos: string[], legenda?: string, capa_id?: string, quando?: ISO) -> {estado: "publicado"|"programado", permalink?, agendamento_id?}`
  - `insights_instagram(conta, desde: date, ate: date) -> {posts: [{id, tipo, data, legenda, alcance, visualizacoes, curtidas, comentarios, salvamentos}], seguidores: {inicio, fim}, online_por_hora: number[24]}`
  - Erros: `{erro: "link_vencido"|"sem_permissao"|"limite_externo"|"nao_encontrado", mensagem}`. Nenhuma resposta contém chave.
  - Toda chamada é registrada no servidor com: usuário, ferramenta, data/hora (-03:00) e créditos estimados.

- [ ] **Step 1:** Escrever o contrato com as assinaturas acima, um exemplo de chamada e resposta por ferramenta e a regra de registro.
- [ ] **Step 2:** Acrescentar `insights_instagram` na tabela da Peça 2 do desenho.
- [ ] **Step 3:** Commit `docs: contrato das ferramentas de conteudo do MCP`.
- [ ] **Step 4:** Mandar o contrato pro Léo no grupo DEV | FILARA (via amelia_v3, depois do "pode mandar" do Tiesco), perguntando onde vive o código do MCP. Lá se abre o plano do lado do servidor.

### Task 2: Transferência por URL temporária (sem chave)

**Files:**
- Create: `plugins/filara-conteudo/ferramentas/transferir.mjs`
- Test: `plugins/filara-conteudo/ferramentas/transferir.test.mjs`

**Interfaces:**
- Produces:
  - `baixar(url: string, destino: string) -> Promise<{bytes: number}>`
  - `enviar(arquivo: string, url: string, mime: string) -> Promise<{bytes: number}>`
  - CLI: `node transferir.mjs baixar <url> <destino>` / `node transferir.mjs enviar <arquivo> <url> <mime>`. Códigos de saída: 0 ok, 3 link vencido (HTTP 403/410), 1 outro erro.

- [ ] **Step 1: Testes que falham** (servidor `node:http` local no próprio teste):
  - `baixar grava o arquivo inteiro`: o servidor devolve 1 MB, e o arquivo tem 1 048 576 bytes.
  - `baixar com 410 não deixa arquivo`: rejeita com `err.codigo === 'link_vencido'`, e `existsSync(destino) === false` (grava em `destino + '.parcial'` e renomeia só no fim).
  - `enviar faz PUT com Content-Type e Content-Length`: o servidor recebe o método `PUT`, o header `content-type === mime` e o tamanho correto.
  - `enviar 300 MB sem carregar na memória`: `process.memoryUsage().rss` sobe menos de 100 MB durante o envio (arquivo esparso criado com `fs.truncate`).
  - `CLI sai com 3 em link vencido`.
- [ ] **Step 2:** `node --test plugins/filara-conteudo/ferramentas/transferir.test.mjs`. Esperado: FAIL (módulo não existe).
- [ ] **Step 3:** Implementar com `fetch` + `Readable.fromWeb` / `fs.createReadStream` e `duplex: 'half'`.
- [ ] **Step 4:** Rodar de novo. Esperado: 5 testes passando.
- [ ] **Step 5:** Commit `feat(conteudo): baixar e enviar por URL temporaria`.

### Task 3: Skills viram capítulos de `conteudo-filara` + checagem de caminhos

**Files:**
- Move: `skills/{reels-clone-tiesco,cortes-video,painel-video,carrossel-vivo,story-post-blog}/` → `skills/conteudo-filara/capitulos/<nome>/` (o `SKILL.md` de cada uma vira `capitulos/<nome>/CAPITULO.md`, sem frontmatter de skill, pra não disparar sozinho)
- Create: `plugins/filara-conteudo/ferramentas/checar-caminhos.mjs`
- Test: `plugins/filara-conteudo/ferramentas/checar-caminhos.test.mjs`
- Modify: todo `${CLAUDE_PLUGIN_ROOT}/skills/<nome>/...` → `${CLAUDE_PLUGIN_ROOT}/skills/conteudo-filara/capitulos/<nome>/...` (hoje são 19 ocorrências nos SKILL.md, mais os scripts)

**Interfaces:**
- Produces: `checarCaminhos(raizPlugin: string) -> {quebrados: [{arquivo, linha, caminho}]}`. CLI sai com 1 e lista os quebrados se houver algum.

- [ ] **Step 1: Testes que falham:** numa pasta temporária com um `.md` citando `${CLAUDE_PLUGIN_ROOT}/x/existe.mjs` e `${CLAUDE_PLUGIN_ROOT}/x/nao.mjs`, `quebrados` tem só o segundo, com o número da linha certo. Também testar que uma ocorrência dentro de bloco de código conta como caminho.
- [ ] **Step 2:** Rodar e ver falhar.
- [ ] **Step 3:** Implementar (varre `.md`, `.mjs`, `.cjs`, `.py`, `.sh`, `.ps1`).
- [ ] **Step 4:** Rodar e ver passar.
- [ ] **Step 5:** `git mv` das 5 pastas e troca dos caminhos.
- [ ] **Step 6:** `node plugins/filara-conteudo/ferramentas/checar-caminhos.mjs plugins/filara-conteudo`. Esperado: `0 caminhos quebrados`.
- [ ] **Step 7:** Commit `refactor(conteudo): skills de conteudo viram capitulos`.

### Task 4: Skill de entrada `conteudo-filara` e capítulos novos

**Files:**
- Create: `skills/conteudo-filara/SKILL.md`
- Create: `skills/conteudo-filara/capitulos/analise-instagram/CAPITULO.md` (de `sistema_filara/.claude/skills/analise-instagram-semanal/SKILL.md`, usando `insights_instagram` e escrevendo na aba Análise do artefato)
- Create: `skills/conteudo-filara/capitulos/imagem-e-capa/CAPITULO.md` (banco de imagens: pasta Drive `1wBMR3mVtgEgY_5UlF8C_8u5cUoWRt3E4`, índice `1Y4ib9eNXng0pJjPHFYMtQYTEbC5YLyFwUHtip-kIRDs`; ordem banco → acervo → Wikimedia/agências oficiais; crédito registrado; selo ✦ = foto de IA, não é foto real)
- Create: `skills/conteudo-filara/capitulos/legenda-e-gancho/` com `CAPITULO.md` e `LICENSE-instagram-skills.txt`. Adapta pra PT-BR `ig-caption-writer`, `ig-hook-extractor`, `ig-hashtag-strategist`, `ig-humanizer`, `ig-repurposer`, `ig-carousel-planner` e `ig-content-planner`, sem Publora (postagem = `postar_instagram`) e sem Apify (`ig-audience-insights` e `ig-profile-optimizer` ficam de fora: precisam de serviço pago externo e não foram pedidos).
- Create: `skills/conteudo-filara/capitulos/identidade.md` (resumo do Guia de Identidade 2.0)
- Modify: `ferramentas/regras-filara.md` (ajustar referências)

**Interfaces:**
- Consumes: ferramentas do MCP da Task 1 (por nome) e `transferir.mjs` (Task 2).
- Produces: `SKILL.md` com `name: conteudo-filara` e description que dispara em "conteúdo", "post", "Reels", "carrossel", "story", "corte", "legenda", "análise do Instagram", "com o clone", "posta no Instagram".

- [ ] **Step 1:** Escrever `SKILL.md` com as 8 etapas do roteiro (Global Constraints), a tabela tipo → capítulo e a regra de parar na etapa 1 se faltar ferramenta do MCP. Não pode passar de 120 linhas, porque o detalhe fica nos capítulos.
- [ ] **Step 2:** Escrever os 4 capítulos novos.
- [ ] **Step 3:** Nos capítulos movidos, trocar toda chamada com chave por ferramenta do MCP: voz → `gerar_voz` + `transferir baixar`, clone → `gerar_clone`/`status_clone`, entrega → `pedir_envio` + `transferir enviar` + `salvar_no_drive`, post → `postar_instagram`, melhor horário → `insights_instagram.online_por_hora`, grupo → `preparar_mensagem`/`enviar_mensagem`.
- [ ] **Step 4:** `checar-caminhos.mjs`. Esperado: 0 quebrados. `claude plugin validate plugins/filara-conteudo`. Esperado: sem erro.
- [ ] **Step 5:** `grep -rniE "API_KEY|TOKEN|SECRET|conteudo\.env|exigir\(" plugins/filara-conteudo/skills`. Esperado: nenhuma linha.
- [ ] **Step 6:** Commit `feat(conteudo): skill de entrada conteudo-filara e capitulos novos`.

### Task 5: `conteudo-comecar` e instalador sem chaves

**Files:**
- Modify: `ferramentas/verificar.mjs` (sai a seção de chaves e entram ffmpeg, Python, Node e a pasta de trabalho)
- Modify: `skills/conteudo-comecar/SKILL.md` (o passo 3 vira "conectar o conector do sistema Filara com o seu login" e o passo 4 do HeyGen sai)
- Modify: `instalar/instalar.ps1` (não cria mais `~/.filara/conteudo.env`)
- Test: `ferramentas/verificar.test.mjs`

- [ ] **Step 1: Teste que falha:** rodar `verificar.mjs` com `HOME` temporário. A saída não contém "chave", "ELEVENLABS" nem "conteudo.env", e não cria `~/.filara/`.
- [ ] **Step 2:** Rodar e ver falhar.
- [ ] **Step 3:** Ajustar `verificar.mjs`, `SKILL.md` e `instalar.ps1`. No `SKILL.md`, o Claude confere se `buscar_no_drive` aparece entre as ferramentas disponíveis. Se não aparecer, explica como conectar e para.
- [ ] **Step 4:** Rodar e ver passar.
- [ ] **Step 5:** Commit `feat(conteudo): comecar sem arquivo de chaves`.

### Task 6: Tirar o código que usa chave (depois do MCP no ar)

**Bloqueada até:** o MCP do sistema ter as ferramentas da Task 1 em produção.

**Files:**
- Delete: `ferramentas/entregar.mjs`, `skills/conteudo-filara/capitulos/reels-clone-tiesco/scripts/postar-reels.mjs`, `.../melhor-horario.mjs`, `ferramentas/painel-video/voz.mjs`
- Modify: `ferramentas/config.mjs` (sai `ARQUIVO_ENV`, `lerEnv` e `exigir`); `ferramentas/painel-video/voz-frases.mjs` e quem mais importar `exigir`/`lerEnv`
- Modify: `.claude-plugin/plugin.json` (`version: "0.2.0"` e description citando "sem chaves, via conector do sistema Filara")
- Modify: `README.md` (instalação: plugin + conector)

- [ ] **Step 1:** `grep -rnE "lerEnv|exigir|ARQUIVO_ENV|api\.elevenlabs|graph\.facebook|googleapis|EVOLUTION" plugins/filara-conteudo`. Anotar cada ocorrência.
- [ ] **Step 2:** Apagar e ajustar até o grep do Step 1 voltar vazio.
- [ ] **Step 3:** `node --test plugins/filara-conteudo/ferramentas/`, `checar-caminhos.mjs` e `claude plugin validate`. Esperado: tudo verde.
- [ ] **Step 4:** Commit `feat(conteudo)!: 0.2.0 sem chaves no computador`. Depois o push, seguindo a regra do CLAUDE.md (fetch, comparar com origin/main, revisar o diff, conferir que não vai segredo, push com `-c credential.username=sistema-filara` e confirmar com `git log -1 origin/main`).

### Task 7: Ponta a ponta e migração do Tiesco

- [ ] **Step 1:** Num PC sem `~/.filara/`, com o plugin 0.2.0 e o conector logado, pedir "preciso de um conteúdo sobre <novidade de IA da semana> pro @filaraoficial". Conferir as 8 etapas. A primeira resposta tem que trazer o link do artefato com tipo e conta propostos, sem produzir nada antes da escolha (Review Focus 5).
- [ ] **Step 2:** Repetir com um Reels com clone, programado (`quando` no futuro). Conferir o agendamento no Instagram, o link no Gestão de Mídia, a tarefa no sistema e a linha no registro de uso do servidor.
- [ ] **Step 3:** No Claude do Tiesco, apagar de `sistema_filara/.claude/skills/` as pastas `reels-clone-tiesco`, `cortes-video`, `painel-video`, `carrossel-vivo` e `analise-instagram-semanal`, e desinstalar o plugin `instagram-skills`. `blog-filara` fica, porque é post do blog: só a parte de story aponta pro capítulo `story-post-blog`.
- [ ] **Step 4:** Atualizar `CONTEXTO-RECENTE.md` e as memórias que citam as skills locais (skill-reels-clone-tiesco, skill-cortes-video, plugin-filara-conteudo) com o novo nome e o novo caminho.
