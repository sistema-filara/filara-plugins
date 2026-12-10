---
name: cortes-video
description: Use quando o Tiesco pedir corte, Reels ou trecho a partir de um vídeo gravado de verdade (Filara Cast, podcast, programa de rádio como o DNA Empreendedor, live, entrevista, vídeo do YouTube ou do Drive), pedir "acha uma participação minha", "o que dá pra virar conteúdo", momentos engraçados ou de engajamento, modelos de corte, ou mandar o corte pro Drive e pro grupo Gestão de Mídia. Não é para vídeo com clone (reels-clone-tiesco).
---

# Cortes de vídeo gravado

Leia antes: `${CLAUDE_PLUGIN_ROOT}/ferramentas/regras-filara.md`.

Quem usa pode ser o Tiesco ou alguém do time de mídia: onde está "o Tiesco" ou "ele" escolhendo e aprovando, é quem está usando. Trabalhe dentro de `~/Filara Conteudo/projetos/<data-tema>/` (pasta de trabalho). Primeira vez nesta máquina: skill `conteudo-comecar`.

O Tiesco escolhe olhando. Ordem: achar o vídeo, marcar momentos, mostrar modelos, cortar o que ele escolher, entregar. Nada é publicado sem aprovação.

## 1. Achar e transcrever
- YouTube: `python -m yt_dlp` (o comando `yt-dlp` não existe aqui).
- Legenda automática pra varrer o vídeo inteiro: `python -m yt_dlp --skip-download --write-auto-subs --sub-langs pt-orig --sub-format json3 --write-info-json -o "<pasta>/c.%(ext)s" "<url>"`.
- Baixar só o trecho, com folga de ~5 s de cada lado: `python -m yt_dlp -f "137+140" --download-sections "*INI-FIM" --force-keyframes-at-cuts --merge-output-format mp4 -o "video.%(ext)s" "<url>"`.
- Tempos de cada palavra do trecho: `npx -y hyperframes@latest transcribe video.mp4 -d . -e parakeet -l pt` gera `transcript.json`.
- Trocas de câmera: `ffmpeg -i video.mp4 -vf scdet=threshold=3 -an -f null -`.

## 2. Momentos
Para cada um: tempo com link (`&t=segundos`), o que acontece, capa sugerida, e uma recomendação.
- Quem fala se confirma nos quadros do vídeo. Sem confirmar, dizer que não conferiu.
- Tirar do corte: nome ou pista de cliente e parceiro, afirmação difícil de sustentar, convite com data vencida.
- Se a estrela é outra pessoa (apresentador, convidado, sócio), avisar que ela precisa ver antes de publicar.

## 3. Modelos
Página com os quadros reais, pelo menos 2 execuções por ideia, publicada como artefato. Opções com letra, resposta em texto (ele dita por voz).

| Modelo | Como é | No `cortar.py` |
|---|---|---|
| Fechado em quem fala (A1) | rosto grande, título em caixa branca e lilás | `tela`, planos `full` |
| Programa inteiro, branco (B2) | foto, @, frase, vídeo no meio | `programa`, `fundo: branco` |
| Programa inteiro, violeta (B1) | título em caixas, vídeo no meio | `programa`, `fundo: violeta` |
| Duas faixas / câmeras empilhadas (C1) | uma imagem em cima da outra, legenda na linha do meio | `tela`, planos `split` |
| Seguindo a câmera | alterna `full` e `split` nas trocas do programa | `tela`, vários planos |

## 4. Cortar
`python "${CLAUDE_SKILL_DIR}/scripts/cortar.py" config.json`

```json
{
  "video": "video.mp4",
  "saida": "nome-do-corte.mp4",
  "modelo": "tela",
  "titulo": ["ELE DESCOBRIU AO VIVO", "QUE USAVA IA ERRADO"],
  "trechos": [[18.0, 53.95]],
  "planos": [
    [18.0, 22.7, "full", [1090, 12, 528, 778]],
    [22.7, 43.5, "full", [700, 12, 528, 778]],
    [43.5, 53.95, "split", [39, 288, 900, 504], [981, 288, 900, 504]]
  ],
  "legendas": [[29.8, 31.3, "*EU TÔ BURRO MESMO*"]]
}
```

- Tempos sempre do `video.mp4` de entrada. `trechos` com mais de um intervalo tira o meio.
- `full` e `split`: recorte `[x, y, largura, altura]` no vídeo de origem. `full` usa proporção 528x778.
- `*texto*` na legenda vira a cor de destaque.
- `programa` aceita `fundo`, `perfil`, `rodape`, `avatar`; não usa `planos`.
- Conferir `*-quadros.png`: rosto enquadrado, barra do programa fora do corte fechado, legenda sem cobrir a boca.
- Legenda é conferida contra o áudio palavra por palavra. Trecho que não dá pra entender não vira frase inventada.
- Ajuste fino (respiro, B-roll, texto animado): abrir no `painel-video`.

## 5. Entregar
Com o ok dele (ou quando o pedido já inclui entregar): `node "${CLAUDE_PLUGIN_ROOT}/ferramentas/entregar.mjs" entrega.json` simula; com `--executar` sobe no Drive, manda no Gestão de Mídia e registra no Hub. Formato no topo do script.
- Conferir a chegada em `sf_mensagens_grupo`. Se faltar, avisar antes de reenviar.
- Mandar o arquivo no chat pra download.
- Publicar no Instagram é outro passo e precisa de aprovação do vídeo pronto.

## Ligações
- Episódio novo do Filara Cast (roteiro pela `filara-cast-roteiro`) termina aqui: momentos e cortes.
- A frase forte de um corte vira capa de carrossel (`carrossel-vivo`).
- A `analise-instagram-semanal` compara o desempenho por origem: corte, corte engraçado, clone, carrossel.

## Erros que já aconteceram
- Rosto cortado pelo título no fechado: o vídeo começa em y 328, abaixo do título.
- Corte fechado em plano aberto amplia mais de 2x: avisar que perde nitidez.
- Programa em tela dividida: usar `split`, não `full`.
