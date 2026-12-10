---
name: story-post-blog
description: Story de aviso de post novo no blog da Filara para a @filaraoficial (formato A, aprovado em 10/12/2026): tela real do post rolando no celular com 3 frases curtas trocando, 13 s, sem som. Use quando pedirem "story do post do blog", "avisa no story que saiu post novo", ou depois de publicar um post no blog da Filara.
---

# Story de post novo no blog

Quem usa pode ser o Tiesco ou alguém do time de mídia. A escrita e a publicação do post ficam com o Tiesco; esta skill só faz o story de aviso de um post que já está no ar.

## Formato A (aprovado 10/12/2026)
Tela real do post rolando no celular, cabeçalho do site fixo em cima e 3 frases curtas entrando por baixo, uma de cada vez: dado 1, dado 2, "tá no nosso blog, link aqui". 13,5 s, 1080×1920, sem som. A pessoa posta pelo app do Instagram com música e adesivo de link (a API não coloca link).

## Passo a passo
Trabalhe numa pasta `~/Filara Conteudo/projetos/<data>-story-blog/`. Copie pra ela os 3 scripts de `${CLAUDE_SKILL_DIR}/scripts/` (`cap.cjs`, `cards.cjs`, `render.sh`).

1. Na pasta: `npm i playwright-core`. Aponte a variável `CHR` pro Chrome do Playwright (o instalador já baixou: procure `chrome.exe` em `%LOCALAPPDATA%\ms-playwright\chromium-*\chrome-win*\`).
2. Troque a URL do post em `cap.cjs` e rode `node cap.cjs x .`: sai `full.png` (página inteira, 1080 de largura), `top.png` e as posições das imagens.
3. Escreva as 3 frases em `cards.cjs` (destaque com `<b>`, que fica amarelo) e rode `node cards.cjs`: sai `card1.png` a `card3.png`. As frases são dados reais do post, nada inventado.
4. `ffmpeg -i top.png -vf crop=1080:190:0:0 header.png`
5. Calcule `Y1` e `Y2` (onde a rolagem para): px do vídeo = (posição CSS da imagem + metade da altura − 384) × 2,5. Rode `Y1=... Y2=... bash render.sh` (no Git Bash). Sai `story.mp4`.
6. Confira 3 quadros (início, meio e fim) antes de mostrar: texto nunca em cima de rosto, frase legível.
7. Mostre o vídeo pra aprovação. Com o ok, entregue com `node "${CLAUDE_PLUGIN_ROOT}/ferramentas/entregar.mjs" entrega.json` (simula) e depois com `--executar`: Drive, grupo Gestão de Mídia e Hub como story da `filaraoficial` (`"hub": { "titulo": "...", "formato": "story", "conta": "filaraoficial" }`).
