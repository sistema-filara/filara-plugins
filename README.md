# Plugins da Filara

Marketplace privado de plugins do Claude Code da Filara.

## filara-conteudo
O fluxo de conteúdo do Tiesco (Reels com clone, voz clonada, cortes, Painel de Vídeo, carrossel, story do blog) para o time de mídia. Tudo roda e renderiza no computador de quem usa.

### Instalar (uma vez por computador)
1. Ter acesso a este repositório no GitHub (o Tiesco libera).
2. No Claude Code dentro do app do Claude, digitar:
   ```
   /plugin marketplace add sistema-filara/filara-plugins
   /plugin install filara-conteudo@filara
   ```
3. Pedir pro Claude: "confere se meu computador está pronto pro conteúdo". Ele roda a verificação e diz o que falta (programas, chaves, conector do HeyGen).

Programas: `plugins/filara-conteudo/instalar/instalar.ps1` instala Node, Python, ffmpeg, Git, GitHub CLI, yt-dlp e Playwright, cria a pasta de trabalho `~/Filara Conteudo` e o arquivo de chaves `~/.filara/conteudo.env` (vazio).

### Atualizar
`/plugin marketplace update filara` e `/reload-plugins`. A cada mudança, subir o `version` em `plugins/filara-conteudo/.claude-plugin/plugin.json`.

### Regras
- Nenhuma chave neste repositório. Chave só em `~/.filara/conteudo.env` de cada máquina (ou variável de ambiente).
- Projetos e vídeos ficam na pasta de trabalho de cada um, nunca dentro do plugin.
