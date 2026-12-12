# Contrato: ferramentas de conteúdo no MCP do sistema Filara

Para: quem mantém o MCP do sistema Filara (Léo). Desenho completo: `2026-12-12-conteudo-filara-design.md`.

O plugin `filara-conteudo` (0.2.0) deixa de ter chaves no computador de quem usa. Tudo que precisa de chave passa a ser ferramenta do MCP do sistema, que hoje já tem `criar_tarefa`, `preparar_mensagem`, `enviar_mensagem` etc. São 10 ferramentas novas (as 9 de conteúdo mais `avisar_gestao_midia`). O plugin chama pelos nomes abaixo.

## Regras gerais

1. **Nenhuma resposta contém chave ou token**, nem dentro de URL de API de terceiro. Pode haver URL assinada de download/upload com validade curta.
2. **Arquivo grande nunca vai no corpo da chamada.** Download e upload são por URL temporária (sugestão: 1 hora de validade). Se a URL vencer, o servidor responde 403 ou 410 e o plugin pede outra.
3. **Registro de uso:** cada chamada grava usuário, ferramenta, data/hora (`-03:00`), parâmetros principais (sem texto longo) e créditos estimados (ElevenLabs: caracteres; HeyGen: segundos). Não tem limite nem bloqueio, só visibilidade.
4. **Quem pode:** qualquer usuário da equipe logado no conector pode usar todas, inclusive postar nas duas contas.
5. **Erro padrão:** `{ "erro": "link_vencido" | "sem_permissao" | "limite_externo" | "nao_encontrado" | "invalido", "mensagem": "texto em português simples" }`.

## Ferramentas

### `buscar_no_drive(consulta, pasta?)`
Procura no Drive da Filara. `pasta` aceita id ou nome conhecido: `"conteudo-instagram"` (7. Conteúdo Instagram - Tiesco), `"banco-imagens"` (1wBMR3mVtgEgY_5UlF8C_8u5cUoWRt3E4).
```json
{ "consulta": "correios", "pasta": "banco-imagens" }
→ { "arquivos": [ { "id": "1Ab…", "nome": "correios-agencia.jpg", "mime": "image/jpeg", "link": "https://drive.google.com/…", "miniatura_url": "https://…" } ] }
```

### `baixar_arquivo(id)`
Serve para um arquivo do Drive ou para algo gerado (voz, clone).
```json
{ "id": "1Ab…" } → { "url": "https://…assinada", "expira_em": "2026-12-12T16:00:00-03:00", "tamanho": 3481233 }
```

### `pedir_envio(nome, mime, tamanho)`
Abre um envio. O plugin faz `PUT` do arquivo na URL, com `Content-Type` = mime.
```json
{ "nome": "reels-correios-v3.mp4", "mime": "video/mp4", "tamanho": 48211000 }
→ { "id": "env_91x", "url": "https://…assinada", "metodo": "PUT", "expira_em": "…" }
```

### `salvar_no_drive(id, pasta)`
Move um arquivo enviado (`pedir_envio`) pra uma pasta dentro de "7. Conteúdo Instagram - Tiesco". A pasta é criada se não existir.
```json
{ "id": "env_91x", "pasta": "2026-12-12 Reels Correios" } → { "link": "https://drive.google.com/…" }
```

### `gerar_voz(texto, antes?, depois?, gancho?, estabilidade?, estilo?)`
Gera a voz clonada do Tiesco com a configuração aprovada, que fica fixa no servidor: voz clone v2, `eleven_multilingual_v2`, `language_code: "pt"`, stability 0.40, similarity 0.85, style 0.30, speaker boost ligado, speed 1.0, `mp3_44100_128`.
- O plugin chama **uma vez por parágrafo** e monta a narração no PC (pausas medidas, tempo exato). `antes` e `depois` vão como `previous_text` e `next_text`, pra entonação continuar igual.
- `estabilidade` e `estilo` são opcionais (0 a 1). Só são usados quando a pessoa pede voz "menos monótona". `gancho: true` marca o 1º parágrafo (o plugin pode mandar valores diferentes nele).
```json
{ "texto": "…", "antes": "…", "depois": "…", "gancho": true } → { "id": "voz_2k1", "url": "https://…", "expira_em": "…", "duracao_s": 7.4 }
```

### `gerar_clone(audio_id, look)` e `status_clone(job_id)`
Gera o vídeo do clone no HeyGen com a conta da Filara. `audio_id` vem de `gerar_voz` ou de `pedir_envio`. `look` é o nome do look/avatar (ex.: `"casa-1"`, `"podcast"`).
```json
{ "audio_id": "voz_2k1", "look": "casa-1" } → { "job_id": "hg_77" }
{ "job_id": "hg_77" } → { "estado": "processando" }
                    → { "estado": "pronto", "id": "clone_77", "url": "https://…", "expira_em": "…" }
                    → { "estado": "erro", "erro": "texto" }
```

### `postar_instagram(conta, tipo, arquivos, legenda?, capa_id?, quando?, colaboradores?, teste?, hub_id?)`
Posta ou programa pela Graph API, com os tokens de `sf_instagram_contas`. `conta`: `"tiescoscherer"` ou `"filaraoficial"`. `tipo`: `"reels" | "carrossel" | "imagem" | "story"`. `arquivos`: ids de `pedir_envio` (carrossel: 2 a 10, na ordem). `quando` no futuro = programar. Quem segura e publica na hora é o servidor, porque o container da Graph API expira e o PC de quem programou pode estar desligado.
Opcionais que o `postar-reels.mjs` de hoje já usa e não podem se perder: `colaboradores` (até 3 @), `teste: true` (Reels de teste, `trial_params` MANUAL), `hub_id` (marca `sf_posts_planejamento.status_producao = "publicado"`). Antes de publicar, recuse legenda igual à de um dos 10 posts recentes (`{ "erro": "invalido", "mensagem": "parece repetido" }`).
```json
{ "conta": "filaraoficial", "tipo": "reels", "arquivos": ["env_91x"], "legenda": "…", "quando": "2026-12-15T12:00:00-03:00" }
→ { "estado": "programado", "agendamento_id": "ag_5" }
→ { "estado": "publicado", "permalink": "https://www.instagram.com/reel/…" }
```

### `insights_instagram(conta, desde, ate)`
Usada pela análise semanal e pelo "melhor horário".
```json
{ "conta": "tiescoscherer", "desde": "2026-12-05", "ate": "2026-12-11" }
→ { "posts": [ { "id": "…", "tipo": "reels", "data": "…", "legenda": "…", "alcance": 0, "visualizacoes": 0, "curtidas": 0, "comentarios": 0, "salvamentos": 0 } ],
    "seguidores": { "inicio": 0, "fim": 0 },
    "online_por_hora": [ 24 números, hora de Brasília 0–23 ] }
```

## Já existentes que o plugin usa

`criar_tarefa`, `atualizar_tarefa`, `tarefas` (registrar a peça), `avisar_gestao_midia` (ver abaixo).


## Acréscimos da implementação (12/12/2026)

- **`avisar_gestao_midia(texto)`**: manda o texto pela Amélia no grupo Gestão de Mídia (`120363420375165506@g.us`, fixo no servidor). Existe porque `enviar_mensagem` só libera Léo e Hugo. Limite de 20 avisos por pessoa por dia. O plugin mostra o texto e só chama depois do "pode mandar".
- **Erro `externo`**: além de `limite_externo` e `invalido`, qualquer falha de ElevenLabs, HeyGen ou Graph que não seja limite nem dado errado volta como `externo` com a mensagem do serviço.
- **`insights_instagram`**: `seguidores.inicio` volta `null` (a Graph não dá o número do começo do período, só o atual em `fim`). `online_por_hora` vem já em horário de Brasília e pode ser `null` quando a conta não tem o dado. Novo `engajamento_por_hora`: média de interações dos posts do período pela hora em que saíram.
- **Quem tem acesso**: as ferramentas de conteúdo aparecem só pra quem está em `CONTEUDO_PESSOAS` no servidor.
- **Post programado**: `postar_instagram` com `quando` mais de 5 minutos à frente grava em `sf_posts_agendados` e o servidor publica (confere a cada minuto). Se passar 2 horas do horário sem conseguir, não publica e avisa no Gestão de Mídia.
