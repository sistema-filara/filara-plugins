---
name: painel-video
description: Painel local de edição de vídeo (timeline, preview, legendas, textos, motion do HyperFrames, B-roll, áudio, cortes de respiro) onde o Tiesco vê ao vivo cada mudança que o Claude faz, destacada, e pode mexer em tudo ou pedir alterações e B-roll pelo próprio painel. Use quando o Tiesco pedir pra editar um vídeo vendo o resultado, abrir o painel de vídeo, cortar respiros, ajustar legenda/texto/motion de um vídeo, gerar B-roll, ou disser "olha o painel", "vê os pedidos do painel".
---

# Painel de Vídeo

Ferramenta: `${CLAUDE_PLUGIN_ROOT}/ferramentas/painel-video/` (só Node + ffmpeg; o render final usa `npx hyperframes`). Chamada abaixo de `painel.mjs` e `server.mjs`: sempre com o caminho completo.
Projetos: na pasta de trabalho, `~/Filara Conteudo/projetos/<nome>/` (ou FILARA_CONTEUDO). Rode os comandos de dentro de `~/Filara Conteudo`. Fonte da verdade de cada vídeo: `projetos/<nome>/project.json`.
Quem usa pode ser o Tiesco ou alguém do time de mídia: onde está "o Tiesco", leia "quem está usando".
Tudo que aparece por cima do vídeo (legendas, textos, motion, B-roll, áudio) é uma camada editável. O preview do painel e o render final montam a cena com o MESMO código (`public/scene.js`), então o que o Tiesco vê é o que sai.

## Abrir o painel
1. `node "${CLAUDE_PLUGIN_ROOT}/ferramentas/painel-video/server.mjs" projetos/<nome>` (em background). Endereço: http://localhost:4177
2. Armar o Monitor com `node "${CLAUDE_PLUGIN_ROOT}/ferramentas/painel-video/painel.mjs" pedidos watch`: uma linha por pedido novo vindo do painel.
(No Windows, `pkill` não existe: parar o servidor via `Get-NetTCPConnection -LocalPort 4177`.)

## Vídeo novo
`node "${CLAUDE_PLUGIN_ROOT}/ferramentas/painel-video/painel.mjs" init <arquivo.mp4> <nome>` copia o vídeo, transcreve (Parakeet, pt) e cria as legendas. Depois subir o servidor.
**O vídeo de origem deve vir LIMPO** (sem título/botões/legenda queimados pelo HeyGen ou Motion). Texto queimado na imagem não é editável; tudo o que o Tiesco quer mexer entra como camada.

## Como o Claude edita (sempre por aqui; o painel mostra na hora como "Claude")
Todos são subcomandos de `node "${CLAUDE_PLUGIN_ROOT}/ferramentas/painel-video/painel.mjs" <comando> --p <nome>`.
- `respiros [--min 0.4]` · `cortar <ini> <fim>` · `devolver <tempo>`
- `legenda <tempo|id> "texto"` · `estilo --tamanho 70 --y 0.7 --caixa 1 --maiusculas 1`
- `texto <ini> <fim> "texto" [--y --tamanho --cor --fundo]`
- `presets` lista os motions e seus campos · `motion <preset> <ini> <fim> campo=valor …` (listas com `|`, ex.: `itens="ROSTO|VOZ|JEITO"`)
- `editar <id> campo=valor …` altera qualquer item (usar `listar` para ver os ids) · `remover <id>`
- `broll <ini> <fim> <arquivo> [--modo full|pip] [--zoom in|out]` · `audio <ini> <fim> <arquivo> [--volume 0.25] [--tipo music|sfx]`
- `listar` mostra tudo · `--p <nome>` escolhe o projeto
Usar os comandos (e não editar o JSON na mão): eles registram o rótulo da mudança no histórico.

## Pedidos feitos pelo painel
Chega uma linha "PEDIDO [id] …" no Monitor. Ler o contexto (tempo e item selecionado), executar e fechar com `node "${CLAUDE_PLUGIN_ROOT}/ferramentas/painel-video/painel.mjs" pedidos feito <id>`. Avisar o Tiesco em uma linha o que foi feito.

### Pedido de B-roll ("B-ROLL (item <itemId>)")
O painel já criou um bloco "gerando" na faixa B-roll. Gerar a mídia e preencher esse bloco:
1. Vídeo: ferramenta `text_to_video` da HeyGen (5 a 30 s; para 16 a 30 s dizer a duração). Imagem: `create_image`. Vertical quando o projeto é 9:16.
2. Baixar o arquivo (curl) para uma pasta temporária e rodar `node "${CLAUDE_PLUGIN_ROOT}/ferramentas/painel-video/painel.mjs" broll-pronto <itemId> <arquivo>`.
3. `pedidos feito <id>`. Se a geração falhar, avisar e deixar o bloco pendente (não apagar).

## Regras
- O Tiesco mexe e desfaz pelo painel (aba Mudanças). Nunca reverter edição dele; ela aparece como "Você".
- Exportar (botão no painel): "Final com motion" e "Prévia com motion" compilam `projetos/<nome>/hf/` (projeto HyperFrames) e renderizam com `hyperframes render`; levam alguns minutos. "Rascunho rápido" usa ffmpeg e ignora motion, B-roll e animações. Saída em `projetos/<nome>/export/`.
- B-roll ainda "gerando" fica de fora do render (o painel avisa).
- Vídeos, proxies, media e exports ficam só na pasta de trabalho, nunca dentro do plugin.

## Limites conhecidos
Uma faixa de vídeo só (sem reordenar trechos), sem transições entre cortes, sem correção de cor, legenda sem destaque da palavra falada, áudio do vídeo base não tem controle de volume no painel.
