---
name: carrossel-vivo
description: Cria "carrosséis vivos" para Instagram/LinkedIn — carrosséis com motion graphics, textos e elementos animados, transições e música + efeitos sonoros sincronizados, feitos 100% em código (HTML/CSS/JS + Web Audio), sem ferramenta paga de animação, música ou SFX. Entrega primeiro os slides estáticos em PNG e depois a versão animada. Use SEMPRE que o usuário pedir carrossel (mesmo "estático"), carrossel animado, carrossel com movimento/som/música, "carrossel que pare o feed", carrossel a partir de um tema, de um site/produto de referência ou de um perfil de marca, ou citar "carrossel vivo", mesmo que não mencione animação.
---

# Carrossel Vivo

Um carrossel vivo é um carrossel que se comporta como vídeo: textos e elementos entram em sequência, há transições entre slides e a trilha e os efeitos sonoros batem no segundo certo. Essa skill é uma reconstrução do método do Filipe (canal de IA/design) apresentado no vídeo "Crie Carrosséis VIRAIS com Motion Graphics por R$0".

## Princípio central

Claude não gera vídeo, **escreve código**. Então o carrossel é uma página HTML que controla tudo segundo a segundo. Um único relógio (o `AudioContext`) dirige imagem e som — por isso o texto fica nítido, o loop fecha perfeito e as batidas caem exatamente onde o elemento aparece. O motor é sempre o mesmo; **o que separa um carrossel ruim de um que para o feed é o processo e o briefing**, não a ferramenta.

Use `assets/carrossel-template.html` como ponto de partida (motor pronto: linha do tempo, entradas animadas, música gerada, SFX, modo de exportação). Copie para a pasta de trabalho e edite — não reescreva o motor.

## Fluxo

1. **Briefing curto** (pergunte só o que faltar; assuma padrões razoáveis para o resto): tema/ângulo, público, objetivo (educar, vender, viralizar), nº de slides (padrão 7–9), tom, marca/paleta se houver, referência (site, perfil, print). Se o pedido for muito simples, **melhore o prompt por conta própria** (veja `references/briefing.md`) em vez de devolver um resultado genérico.
2. **Direção visual antes do código.** Sem diretrizes, Claude cai nas cores padrão (roxo/azul neon) e o resultado vira "cara de IA". Defina paleta (2–3 cores + neutros), par tipográfico, formato (1080×1350) e linguagem de movimento. Se o usuário deu referência (site/arquivo), extraia dela cores, tipografia, layout e vocabulário visual — nível de fidelidade baixo/médio/alto conforme pedido. Se existir pasta de inspirações/acervo do usuário, leia-a e siga o que os carrosséis salvos têm em comum.
3. **Copy**: uma ideia por slide; capa com gancho e promessa concreta; fechamento com CTA. Tom conforme pedido (natural, didático, storyteller, especialista, viral). Escreva também a legenda do post.
4. **Roteiro de movimento** por slide: o que entra, em que segundo, com qual efeito e qual SFX. Peso e ritmo importam: coisas grandes entram com `hit`/`zoom`, listas com `pop` espaçado na batida, trocas de slide com `whoosh`. Detalhes em `references/movimento-e-som.md`.
5. **Montar o HTML** a partir do template: tokens de cor/fonte em `:root`, slides em `<section class="slide" data-dur>`, elementos com `data-at`, `data-fx`, `data-sfx`. Ajuste `MOOD` (bpm/escala) ao tema.
6. **Entregar em duas etapas** (nesta ordem):
   - **PNG estáticos** de cada slide: abra `arquivo.html?static=1&slide=N` e capture 1080×1350 (Playwright/navegador embutido). O usuário já pode usar esses se quiser.
   - **Versão animada**: o próprio HTML (clique para iniciar, pois navegadores só liberam áudio após um gesto). Se o usuário quiser MP4/vídeo para postar, grave a tela do HTML (ex.: Playwright `recordVideo` + áudio via captura do sistema, ou o usuário usa gravação de tela) e diga claramente a limitação se não houver ffmpeg; não prometa exportação que não consegue verificar.
7. **Conferir antes de entregar**: abra no navegador, rode do início ao fim, veja console sem erros, texto sem estouro/corte em nenhum slide, contraste legível, e a primeira cena (capa) funcionando sozinha como parada de rolagem.
8. **Aprender com o gosto**: se o usuário gostou do resultado, ofereça salvá-lo numa pasta `inspiracoes/` (HTML + PNGs + nota do que funcionou). Nas próximas criações, leia essa pasta antes de começar — é assim que pedidos simples passam a render resultados bons.

## Carrossel a partir de um episódio (podcast, programa, live)
- Matéria-prima: os momentos marcados pela skill `cortes-video`. A frase forte vira a capa.
- Fotos são quadros reais do episódio (conferir quem fala e se ninguém está de olho fechado) na identidade Filara; fala citada leva nome e função de quem disse.
- O que for acréscimo seu, e não foi dito no episódio, é avisado.
- Entrega pelo `${CLAUDE_PLUGIN_ROOT}/ferramentas/entregar.mjs` (Drive, grupo Gestão de Mídia, Hub). Publicar é outro passo, com aprovação.

## Níveis (para calibrar esforço e o que pedir)

1. Prompt simples → funciona, mas genérico.
2. + instruções persistentes (esta skill / um CLAUDE.md na pasta) + prompt elaborado (suavidade, peso, ritmo) → sincronia e design bem melhores.
3. + referência visual (site de um produto/marca) → fidelidade e identidade.
4. Esta skill: transforma um prompt simples em briefing completo automaticamente.
5. + geração de imagens (ex.: gerador de imagem conectado, se o usuário tiver) para ilustrações/objetos de produto que "quebram", giram, etc. Custa créditos; só use se o usuário topar e já tiver a ferramenta conectada. Sem ela, fique em CSS/SVG.
6. Pipeline próprio com copywriters por tom, kit de marca/design system, nº de páginas, fidelidade à referência, mood de música.
7. Acervo que aprende com o que o usuário aprovou (passo 8).

Comece no nível que o pedido e os recursos permitem; não exija os níveis altos.

## Regras que evitam resultado ruim

- Sem som padrão "genérico": escolha o mood (cinematográfico, intimista, urbano, frio) pelo tema e ajuste bpm/escala.
- Nunca tudo entrando ao mesmo tempo; escalone ~0,4–1,2 s e respeite a batida (`60/bpm`).
- Texto do slide cabe em ~3 s de leitura por linha curta; slide mais denso ganha mais `data-dur`.
- Não use imagens/áudios de terceiros nem personagens/marcas protegidas em arte final sem o usuário assumir; tema de franquia como exemplo editorial é por conta do usuário — avise se for publicar comercialmente.
- Acessibilidade: texto ≥ 40px no canvas 1080, contraste alto, botão de mudo.

## Arquivos

- `assets/carrossel-template.html` — motor + 3 slides de exemplo (capa, ponto, CTA).
- `references/briefing.md` — como transformar pedido simples em briefing completo; modelo de prompt.
- `references/movimento-e-som.md` — catálogo de efeitos, SFX, moods e padrões de ritmo.
