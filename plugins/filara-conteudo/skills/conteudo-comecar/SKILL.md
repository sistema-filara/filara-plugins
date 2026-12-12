---
name: conteudo-comecar
description: Prepara e confere o computador pro fluxo de conteúdo da Filara (Reels com o clone do Tiesco, cortes de vídeo, carrossel, imagem, story). Use na primeira vez que alguém usar o plugin Filara Conteúdo, quando pedirem "confere se meu computador está pronto", "instala o que falta", "o que eu preciso pra fazer conteúdo", quando um script do fluxo reclamar de ffmpeg, Python ou pasta faltando, ou quando o conector do sistema Filara não aparecer.
---

# Começar no fluxo de conteúdo da Filara

Este plugin traz o fluxo de conteúdo do Tiesco pro time de mídia. Tudo começa pela skill **`conteudo-filara`**: a pessoa só pede ("preciso de um conteúdo sobre X") e ela cuida do resto.

A edição e a renderização rodam no computador de quem usa. Drive, voz do Tiesco, clone, Instagram e grupo do WhatsApp passam pelo **conector do sistema Filara**, com o login de cada pessoa. **Nenhuma chave fica no computador.**

## 1. Conferir a máquina
Rode `node "${CLAUDE_PLUGIN_ROOT}/ferramentas/verificar.mjs"` e mostre o resultado em texto simples. Ele cria a pasta de trabalho se faltar.

## 2. Se faltar programa
Peça pra pessoa rodar o instalador no PowerShell (ele usa o winget e pode pedir permissão de administrador):

```
powershell -ExecutionPolicy Bypass -File "${CLAUDE_PLUGIN_ROOT}/instalar/instalar.ps1"
```

Depois ela fecha e abre o Claude de novo, e você roda o passo 1 outra vez. Não instale programa por conta própria sem ela pedir.

## 3. Conector do sistema Filara
Confira se a ferramenta `buscar_no_drive` aparece entre as suas ferramentas.
- **Se aparece:** chame `buscar_no_drive("teste", "banco-imagens")`. Se voltar lista (mesmo vazia), está pronto.
- **Se não aparece:** a pessoa precisa ligar o conector. No app do Claude: **Configurações → Conectores → "Filara MCP" → Conectar**, e entrar com o login dela do sistema Filara. Depois ela fecha e abre a conversa. Se o conector não estiver na lista, quem adiciona é o Tiesco. **Pare aqui até isso estar feito.**
- **Se aparece `buscar_no_drive`, mas falta `gerar_voz` ou `postar_instagram`:** o servidor ainda não tem as ferramentas de conteúdo. Diga isso e avise o Tiesco. Nada de contornar.

Nunca peça chave nem token pra ninguém, nem crie arquivo de chaves. Se a pessoa tiver um `~/.filara/conteudo.env` antigo, diga que pode apagar.

## 4. Pasta de trabalho
Projetos, vídeos e exports ficam em `~/Filara Conteudo/projetos/` (fora do OneDrive, porque passam de vários GB). Pra usar outra pasta, defina a variável FILARA_CONTEUDO. Rode os comandos do fluxo de dentro de `~/Filara Conteudo`.

## Atualizar o plugin
`/plugin marketplace update filara` e depois `/reload-plugins`. Não edite arquivos dentro do plugin: eles são trocados na atualização. Melhoria no fluxo vai pro Tiesco, que publica a nova versão.
