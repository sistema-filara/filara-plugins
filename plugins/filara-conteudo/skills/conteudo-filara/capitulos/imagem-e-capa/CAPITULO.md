<!-- Capítulo da skill conteudo-filara. Quem chega aqui já passou pelas etapas 1 a 4 do SKILL.md. -->
# Post de imagem e capa

Serve pra post de uma imagem, capa de carrossel e capa de Reels.

## Capa de notícia = foto real do assunto
Notícia dos Correios abre com foto dos Correios. O Tiesco rejeitou frame de vídeo dele na capa e não quer foto genérica de banco. A receita é **foto real do assunto + logo das marcas envolvidas + título curto** com gancho forte.

## Onde procurar, nesta ordem
1. **Banco de imagens da Filara:** `buscar_no_drive(consulta, pasta: "banco-imagens")`. A pasta "Banco de Imagens - Notícias e Marcas" tem o id `1wBMR3mVtgEgY_5UlF8C_8u5cUoWRt3E4`.
2. **Acervo de conteúdo:** `buscar_no_drive(consulta, pasta: "conteudo-instagram")`.
3. **Fora:** Wikimedia Commons, sala de imprensa ou agência oficial da marca. Use só imagem com licença que permita uso.

Toda imagem nova de fora entra no banco (`pedir_envio` → `transferir.mjs enviar` → `salvar_no_drive(id, "Banco de Imagens - Notícias e Marcas")`). O crédito e a licença vão no índice: planilha `1Y4ib9eNXng0pJjPHFYMtQYTEbC5YLyFwUHtip-kIRDs`. Se não conseguir escrever na planilha, deixe o crédito na mensagem do grupo da etapa 8 pra alguém anotar.

## Cuidado
- Muitas fotos "de estúdio" do Tiesco e do Léo no acervo têm o selo de IA (✦). **Não são foto real.** Não use como se fossem.
- Nunca print falso nem logo de terceiro montado como se fosse tela real.

## Montar a peça
- HTML no tamanho do formato (1080×1350 pro feed, 1080×1920 pro story), seguindo `../identidade.md`, e PNG pelo Playwright (`page.locator('#peca').screenshot`).
- Duas execuções por ideia no artefato pra a pessoa escolher (etapa 3).
- A legenda sai pelo capítulo `../legenda-e-gancho/CAPITULO.md`. Post: `postar_instagram(conta, "imagem", [id], legenda)`.
