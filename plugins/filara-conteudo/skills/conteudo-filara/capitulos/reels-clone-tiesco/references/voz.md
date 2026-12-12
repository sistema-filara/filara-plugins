# Voz do Tiesco: texto e áudio

## Onde estão as referências
- Resumo de como ele fala: `references/voz-tiesco.md`
- Dossiê completo, com transcrições: `<PAINEL>/referencias/voz-tiesco/dossie-voz-v0.md`
- Tons (Direto-Prático, Provocador etc.): `references/tone-of-voice.md`
- Glossário de grafia: `references/glossario.md` (Claude, nunca "cloud"; Anthropic; ElevenLabs; HeyGen; Filara; Amélia; Sonar Pro)
- **Áudios-régua** (o padrão que ele aprovou; os .mp3 ficam fora do git, só nesta máquina):
  - `<PAINEL>/referencias/voz-tiesco/referencia-voz-A-aprovada.mp3`: a "A fluida, velocidade normal", aprovada como "top" em 24/11/2026.
  - `<PAINEL>/referencias/voz-tiesco/referencia-claude-meetings-take1.mp3`: o take 1 do Claude Meetings, aprovado em 24/11/2026.
  Quando ele disser que "não está suave" ou "a referência é melhor", compare com esses áudios.

## Como ele fala (pra escrever o roteiro)
- Trata por **tu/teu/tua**. Abre com "Cara," em conversa direta, mas não em todo vídeo.
- Escreve como **conversa, não como jornal**: "É isso mesmo, a Anthropic lançou uma novidade", "Aí, no meio da reunião…".
- Uma ideia por frase. Fecha com um único pedido.
- **Gancho:** sensacionalista, mas verdadeiro. Ele pediu algo como "o Google Meet morreu". Isso foi recusado porque era falso e porque "morreu" tem R. O escolhido foi "O Claude invadiu o Google Meet." Sempre ofereça 3 ganchos, recomende 1 e pergunte qual.
- Nunca invente fato, número ou cliente. Notícia de IA: confirme na fonte oficial (claude.com, anthropic.com, support.claude.com) e diga as limitações (plano, plataforma, beta).

## Regras do texto que vai pra voz clonada (o clone erra se você não seguir)
1. **Nenhuma palavra com R no fim de sílaba.** Infinitivos (mostrar, chegar, fazer, abrir, comentar), "por", "porque", "verdade", "certo", "parte", "morreu", "conversa", "participante", "guarda", "Enterprise" falado. O clone puxa o R caipira e o Tiesco odeia ("eu não sou caipira"). **Reescreva a frase, nunca a grafia fonética** ("mostrá" ficou grotesco). Imperativo serve: "comenta", "chama".
2. **Nome em inglês só na tela, nunca na fala.** "Claude Meetings" falado travou a voz. Fale "uma novidade" e mostre o nome no título.
3. **Sem fala dentro da fala.** "tu pede, Claude, abre um documento" engasgou. Prefira "tu pede um documento com o plano".
4. **Sem repetir a mesma palavra em sequência.** "Claude" 3x em 2 frases e "chamada" 2x engasgaram.
5. **Vírgula onde ele respiraria.** Tirar vírgula pra "correr" deixou o áudio acelerado e sem fluidez. Pontos finais demais deixam picotado. O equilíbrio é frases médias ligadas por vírgula e "e", com ponto só entre ideias.
6. Duração boa: cerca de 25 s (~75 palavras) pra notícia de curiosidade.

## Gerar o áudio (ElevenLabs, nunca a voz do HeyGen)
- Voz: **"Tiesco"**, ID `ql3lUbxkLBt5glXXUrLV`. Antes se chamava "Tiesco v2 (selfie Filara 80s)". Quando ele falar "a v2" ou "a aprovada", é esta. É a única voz dele na conta: a v1 foi apagada. "Leonardo" é de outra pessoa.
- Config fixa no servidor (ferramenta `gerar_voz` do conector): `eleven_multilingual_v2`, estabilidade 0.40, semelhança 0.85, estilo 0.30, velocidade 1.0, speaker boost. Não mexa. 0.85 de velocidade ficou robótica.
- **Comando atual** (da pasta de trabalho): `node "<PAINEL>/checar-falas.mjs" projetos/<slug>/falas.txt --alvo 45` e depois o caminho de 3 passos (`voz-frases.mjs ... --pedidos` → `gerar_voz` + `transferir.mjs baixar` por parágrafo → `voz-frases.mjs ... --alvo 45`), descrito no CAPITULO.md, etapa 3. O `voz.mjs` antigo (bloco único + corte de respiro a 220 ms) não se usa mais em Reels; o histórico abaixo explica por quê.
- **Gere 2 takes do mesmo texto** e mande os dois pelo `SendUserFile` (se não existir nesta sessão, diga o caminho). O ElevenLabs varia a cada geração, então a mesma config não garante o mesmo resultado. Se ele estiver em outro aparelho, a pasta Downloads não aparece pra ele, então mande sempre pelo chat.
- Se ele achar que está engasgado, o problema é o **texto**: mude o texto e não a config.
- **30/11/2026: "não pausa no ponto, tá correndo".** O corte de respiro do `voz.mjs` encurtava também a pausa do ponto final pra 220 ms, então a troca de frase ficava igual a uma vírgula. **Padrão a partir de agora:** `falas.txt` em parágrafos (linha em branco) com frases curtas e ponto; `checar-falas.mjs --alvo <s>` antes de mostrar o texto; `voz-frases.mjs --alvo <s>` pra gerar (frase a frase com contexto, pausa medida no ponto/parágrafo/vírgula, tempo exato). Ele pediu que essas regras rodem dentro do fluxo pra não ter que revisar voz toda vez.
- **30/11, 2ª correção: ponto demais trava.** Frase curta solta ("É isso mesmo.") gerada sozinha termina com entonação de fim e dá "mini travada". Agora o `voz-frases.mjs` gera **um pedido por parágrafo** (a IA faz a pausa do ponto dentro dele) e só mede a pausa entre parágrafos. Texto: **um parágrafo por ideia, uma frase por parágrafo, ligada por vírgula e "e"**; ponto só no fim do parágrafo. O `checar-falas.mjs` dá erro em frase curta solta no meio.
- **30/11, take aprovado = take 7** (`projetos/2026-11-30-claude-instalar-app/media/narracao-final.mp3`, nova régua). Receita: `voz-frases.mjs` por parágrafo, config padrão (estabilidade 0.40, estilo 0.30), sem "!" no texto, pausa entre parágrafos ~0,67 s (ajustada pelo `--alvo 45`), vírgula até 0,45 s. É o padrão.
- Ele chegou a achar o take 7 "monótono, sem tchan no gancho" e eu testei um take 9 mais expressivo (`--estabilidade 0.32 --estilo 0.45`, gancho 0.25/0.7, "!" no texto), mas no fim ele ficou com o 7. As flags continuam no script se ele pedir mais energia num vídeo específico.
- **30/11: "a voz tá cortando no final".** O `voz-frases.mjs` aparava as pontas rente demais e comia o fim da última sílaba ("embaixo"); e o HeyGen devolve o vídeo ~0,12 s mais curto que o áudio. Corrigido no script (pontas medidas a -50 dB com folga e fade de 80 ms). Regra: **sempre deixar ~0,6 s de silêncio no fim do mp3 que vai pro HeyGen**, e no fim do vídeo ter respiro (rosto parado ~0,5 s, cartão final entrando com fade, escurecer e música sumindo em ~4 s). Pra regravar só um trecho: `voz-frases.mjs trecho.txt saida.mp3 --antes "frase anterior"`.
- Ritmo medido da voz "Tiesco": ~3,8 palavras por segundo de fala. Pra 45 s com pausas, uns 135 a 140 palavras em 8 parágrafos.
- Testar áudio custa centavos e o vídeo do HeyGen custa créditos. Só vá pro HeyGen com o áudio aprovado.
