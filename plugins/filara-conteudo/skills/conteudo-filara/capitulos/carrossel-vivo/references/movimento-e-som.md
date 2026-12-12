# Movimento e som

## Efeitos de entrada (`data-fx`)

| fx | uso |
|---|---|
| `up` | texto corrido, cards (entrada suave, padrão) |
| `left`/`right` | kickers, rótulos, comparações A vs B |
| `zoom` | números grandes, títulos de impacto |
| `pop` | ícones, CTAs, itens de lista (leve "quique") |
| `wipe` | títulos revelados da esquerda p/ direita |
| `fade` | elementos secundários |
| `type` | máquina de escrever (comandos, citações) |

Para efeitos mais ricos (objeto quebrando, parallax, contagem de número), adicione CSS `@keyframes` ou JS dentro do slide, **sempre disparado por `.in`**, para continuar ligado ao relógio único.

## SFX (`data-sfx`)

`whoosh` (transição/revelação), `pop` (item pequeno), `tick` (kicker/detalhe), `hit` (impacto: título, número), `riser` (tensão antes do CTA/virada), `none`.
Regra: o SFX usa o mesmo `data-at` do elemento — assim visual e som nascem no mesmo instante. Evite mais de um `hit` por slide.

## Moods de música (editar `MOOD`)

| mood | bpm | escala (semitons) | notas |
|---|---|---|---|
| cinematográfico | 76–84 | [0,3,7,10] | pad forte, kick leve |
| intimista | 64–72 | [0,2,4,7] | `kick:false`, `hat:false` |
| urbano | 92–100 | [0,3,5,7,10] | kick+hat marcados |
| frio/tech | 108–118 | [0,2,7,9] | hat denso, baixo seco |

`root` é a nota base em Hz (220 = Lá). Música é gerada por osciladores, sem arquivos: custo zero e sem direitos autorais.

## Ritmo

- Intervalo entre entradas ≈ 1 batida (`60/bpm` s) ou meia batida. Ex.: bpm 100 → 0,6 s.
- Duração do slide = tempo de entrada do último elemento + ~1,5 s de leitura.
- Slide de capa: primeiro elemento em ≤ 0,3 s (o feed não espera).
- Último slide pode sustentar mais (5–6 s) antes do loop.

## Exportação

- PNG: `?static=1&slide=N` mostra o slide completo, sem áudio nem HUD; capture 1080×1350 (o palco escala para caber na janela, então use viewport ≥ 1080×1350 ou ajuste o device scale factor).
- Vídeo: não há ffmpeg garantido. Antes de prometer MP4, verifique `ffmpeg -version` e Playwright; caso contrário, entregue o HTML e oriente gravação de tela.
