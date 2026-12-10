---
name: conteudo-comecar
description: Prepara e confere o computador pro fluxo de conteúdo da Filara (Reels com o clone do Tiesco, cortes de vídeo, voz clonada, carrossel, story do blog). Use na primeira vez que alguém usar o plugin Filara Conteúdo, quando pedirem "confere se meu computador está pronto", "instala o que falta", "o que eu preciso pra fazer conteúdo", ou quando um script do fluxo reclamar de ffmpeg, Python, chave ou pasta faltando.
---

# Começar no fluxo de conteúdo da Filara

Este plugin traz o fluxo de conteúdo do Tiesco pro time de mídia. O que ele faz:

| Pedido | Skill |
|---|---|
| Reels com o clone do Tiesco (pauta, roteiro, voz, HeyGen, painel, post) | `reels-clone-tiesco` |
| Corte vertical de vídeo gravado (podcast, rádio, live, YouTube) | `cortes-video` |
| Editar vídeo vendo ao vivo (legenda, texto, motion, B-roll) | `painel-video` |
| Carrossel animado ou estático | `carrossel-vivo` |
| Story avisando post novo no blog | `story-post-blog` |

Tudo roda no computador de quem está usando, inclusive a renderização.

## 1. Conferir a máquina
Rode `node "${CLAUDE_PLUGIN_ROOT}/ferramentas/verificar.mjs"` e mostre o resultado em texto simples. Ele cria a pasta de trabalho se faltar e nunca mostra valor de chave.

## 2. Se faltar programa
Peça pra pessoa rodar o instalador no PowerShell (ele usa o winget e pode pedir permissão de administrador):

```
powershell -ExecutionPolicy Bypass -File "${CLAUDE_PLUGIN_ROOT}/instalar/instalar.ps1"
```

Depois ela fecha e abre o Claude de novo, e você roda o passo 1 outra vez. Não tente instalar programa por conta própria sem ela pedir.

## 3. Se faltar chave
As chaves ficam em `~/.filara/conteudo.env` (o instalador cria o arquivo vazio). Quem passa as chaves é o Tiesco. Diga quais faltam e para que servem:
- ElevenLabs (voz clonada do Tiesco): `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`.
- Entrega no Drive, no grupo Gestão de Mídia e no Hub: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `DIRECTUS_URL`, `DIRECTUS_TOKEN`.
- Postar no Instagram: `DIRECTUS_URL`, `DIRECTUS_TOKEN`.

Nunca peça pra pessoa colar chave no chat, nunca imprima, nunca grave chave em arquivo dentro de projeto. Ela abre o arquivo no Bloco de Notas (`notepad "$HOME\.filara\conteudo.env"`) e cola lá.

## 4. HeyGen
O clone do Tiesco é gerado pelo conector do HeyGen. Confira se as ferramentas do HeyGen (por exemplo `list_avatar_looks`) estão disponíveis nesta conversa. Se não estiverem, a pessoa liga o conector do HeyGen no Claude (Configurações > Conectores) entrando com a conta da Filara.

## 5. Pasta de trabalho
Projetos, vídeos e exports ficam em `~/Filara Conteudo/projetos/` (fora do OneDrive, porque passam de vários GB). Para usar outra pasta, defina a variável FILARA_CONTEUDO. Rode os comandos do fluxo de dentro de `~/Filara Conteudo`.

## Atualizar o plugin
`/plugin marketplace update filara` e depois `/reload-plugins`. Não edite arquivos dentro do plugin: eles são trocados na atualização. Melhoria no fluxo vai pro Tiesco, que publica a nova versão.
