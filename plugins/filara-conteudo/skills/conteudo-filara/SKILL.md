---
name: conteudo-filara
description: Porta de entrada única do conteúdo de Instagram da Filara e do Tiesco (@tiescoscherer e @filaraoficial). Pesquisa no Drive, monta o artefato com as opções, produz, posta ou programa e avisa no grupo Gestão de Mídia, tudo pelo conector do sistema Filara, sem chave no computador. Use SEMPRE que alguém pedir conteúdo, post, Reels, carrossel, story, corte de vídeo gravado, legenda, gancho, hashtag, capa, "com o clone", "com a voz do Tiesco", "posta no Instagram", "programa o post" ou análise do Instagram, mesmo sem dizer "skill".
---

# Conteúdo Filara

Quem usa é o Tiesco ou alguém do time de mídia, cada um no próprio Claude. Todo mundo segue o mesmo caminho do Tiesco: pede, olha o artefato, escolhe, e o conteúdo sai. O time aprova sozinho, sem passar pelo Tiesco. Fale com a pessoa pelo nome, em português simples. Quem responde por voz recebe as opções em texto corrido, com letra ou número e uma recomendação.

## Antes de tudo: o conector
Tudo que precisa de chave passa pelo **conector do sistema Filara** (MCP). As ferramentas usadas aqui são `buscar_no_drive`, `baixar_arquivo`, `pedir_envio`, `salvar_no_drive`, `gerar_voz`, `gerar_clone`, `status_clone`, `postar_instagram`, `insights_instagram`, `avisar_gestao_midia` e `criar_tarefa`.
- Se `buscar_no_drive` não estiver entre as suas ferramentas, **pare aqui**. Diga à pessoa que falta conectar o conector do sistema Filara e mande seguir o passo a passo de instalação (skill `conteudo-comecar`). Nunca use script antigo com chave, nunca peça chave.
- Nenhuma chave entra no computador nem no chat. Arquivo grande só por link temporário: `node "${CLAUDE_PLUGIN_ROOT}/ferramentas/transferir.mjs" baixar <url> <destino>` ou `enviar <arquivo> <url> <mime>`. Se sair com código 3, o link venceu: peça outro à mesma ferramenta e repita.
- Pasta de trabalho: `~/Filara Conteudo` (variável `FILARA_CONTEUDO`). Rode os comandos de dentro dela.

## O roteiro (sempre nesta ordem, sem pular etapa)

1. **Tipo e conta.** Entenda o pedido e proponha o tipo e a conta, com uma recomendação:
   - Tipo: post de imagem, carrossel, story, corte de vídeo gravado ou Reels com o clone do Tiesco.
   - Conta: **@tiescoscherer** é autoridade (opinião dele com caso real, react de podcast, bastidor). Criativo de dor + solução, com cara de anúncio, vai pra **@filaraoficial**.
   Pedido vago ("faz um post sobre X") não produz nada ainda: as opções vão pro artefato na etapa 3.
2. **Drive.** `buscar_no_drive` no banco de imagens (`pasta: "banco-imagens"`) e na pasta de conteúdo (`"conteudo-instagram"`): vídeos gravados, fotos reais, peças parecidas que já saíram.
3. **Artefato e link.** Publique uma página de **Criação** na conta de quem está usando, com tipo e conta propostos, 2 ou 3 opções de gancho (pelo menos 2 execuções por ideia visual), o roteiro ou o texto dos slides e o que achou no Drive. Mande o link. Toda etapa seguinte atualiza essa mesma página e manda o link de novo. Se quem usa é o Tiesco, use a aba Criação do artefato de planejamento dele (https://claude.ai/artifact/8Sh6XUAZn3GaBPaSeGr7EC#criacao).
4. **Escolha.** A pessoa escolhe. Só então se gasta crédito (voz, clone) ou tempo de render.
5. **Produzir**, pelo capítulo do tipo (tabela abaixo).
6. **Peça no artefato.** Imagem ou vídeo de prévia (540p, nome de arquivo novo a cada versão, pra o celular não mostrar a antiga) na página de Criação, pra conferir. Confira antes você mesmo: texto nunca em cima do rosto, nada cortado, identidade certa.
7. **Drive e Instagram.** `pedir_envio` + `transferir.mjs enviar` pra cada arquivo final, `salvar_no_drive` (pasta `AAAA-MM-DD <tipo> <assunto>`) e `postar_instagram` com a legenda do capítulo `legenda-e-gancho`. Use `quando` pra programar. O melhor horário sai de `insights_instagram(...).online_por_hora`.
8. **Avisar e registrar.** Escreva o aviso pro grupo **Gestão de Mídia**: o link do artefato, o link do post (ou "programado pra dia/hora") e uma linha do que é. Mostre o texto e, com o "pode mandar", envie com `avisar_gestao_midia` (o grupo é fixo, só passa o texto). Depois `criar_tarefa` (tipo `gestao`, autonomia `auto`, já concluída) com os links. Por último, tire a peça da Criação e deixe o registro no Planejamento, se houver.

## Capítulos

| Tipo | Leia |
|---|---|
| Reels com o clone do Tiesco | `capitulos/reels-clone-tiesco/CAPITULO.md` |
| Corte de vídeo gravado (podcast, rádio, live) | `capitulos/cortes-video/CAPITULO.md` |
| Editar vídeo vendo ao vivo (legenda, texto, motion, B-roll) | `capitulos/painel-video/CAPITULO.md` |
| Carrossel estático ou vivo | `capitulos/carrossel-vivo/CAPITULO.md` |
| Post de imagem e capa (foto real, banco de imagens) | `capitulos/imagem-e-capa/CAPITULO.md` |
| Story avisando post novo do blog | `capitulos/story-post-blog/CAPITULO.md` |
| Legenda, gancho, hashtag, planejar a semana, reaproveitar | `capitulos/legenda-e-gancho/CAPITULO.md` |
| Análise do Instagram (semana, o que mudar) | `capitulos/analise-instagram/CAPITULO.md` |

Todo capítulo segue também `capitulos/identidade.md` (cores, fonte, logo) e `${CLAUDE_PLUGIN_ROOT}/ferramentas/regras-filara.md`.

## Regras que valem pra tudo
- Não invente número, cliente, resultado nem data. Sem dado real, pergunte ou tire a frase.
- Notícia: confirme na fonte oficial antes de escrever.
- Mensagem no grupo só com o "pode mandar" de quem está usando. Uma por vez.
- Erro de ferramenta do conector: diga em uma linha o que falhou e o que vai fazer. `sem_permissao` é login. `limite_externo` é crédito do ElevenLabs ou do HeyGen acabando: avise o Tiesco no grupo, não tente de novo em loop.
- Melhoria no fluxo vira pedido pro Tiesco atualizar o plugin. Os arquivos do plugin são trocados a cada versão, então não edite lá.
