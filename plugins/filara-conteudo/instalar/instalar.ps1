# Prepara um computador Windows pro plugin Filara Conteúdo.
# Rodar no PowerShell:  powershell -ExecutionPolicy Bypass -File instalar.ps1
# Instala o que faltar (Node, Python, ffmpeg, Git, GitHub CLI, yt-dlp, Playwright),
# cria a pasta de trabalho e o arquivo de chaves vazio. Não instala de novo o que já existe.

$ErrorActionPreference = 'Continue'

function Tem($cmd) { return [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }
function Instalar($id, $cmd) {
  if (Tem $cmd) { Write-Host "OK    $cmd já instalado"; return }
  Write-Host "Instalando $id ..."
  winget install --id $id -e --accept-source-agreements --accept-package-agreements --silent
}

if (-not (Tem 'winget')) { Write-Host 'FALTA o winget (App Installer da Microsoft Store). Instale e rode de novo.'; exit 1 }

Instalar 'OpenJS.NodeJS.LTS' 'node'
Instalar 'Python.Python.3.12' 'python'
Instalar 'Gyan.FFmpeg' 'ffmpeg'
Instalar 'Git.Git' 'git'
Instalar 'GitHub.cli' 'gh'

# Atualiza o PATH desta janela com o que acabou de ser instalado.
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')

if (Tem 'python') {
  python -m pip install -U --quiet yt-dlp playwright
  python -m playwright install chromium
}

$trabalho = Join-Path $HOME 'Filara Conteudo\projetos'
New-Item -ItemType Directory -Force $trabalho | Out-Null
Write-Host "OK    pasta de trabalho: $(Split-Path $trabalho)"

$pastaChaves = Join-Path $HOME '.filara'
$arquivoChaves = Join-Path $pastaChaves 'conteudo.env'
New-Item -ItemType Directory -Force $pastaChaves | Out-Null
if (-not (Test-Path $arquivoChaves)) {
  $modelo = @'
# Chaves do fluxo de conteúdo da Filara. Uma por linha, NOME=valor. Não mande este arquivo por WhatsApp nem e-mail.
ELEVENLABS_API_KEY=
ELEVENLABS_VOICE_ID=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REFRESH_TOKEN=
EVOLUTION_API_URL=
EVOLUTION_API_KEY=
DIRECTUS_URL=
DIRECTUS_TOKEN=
'@
  [IO.File]::WriteAllText($arquivoChaves, $modelo, (New-Object Text.UTF8Encoding $false))
  Write-Host "OK    arquivo de chaves criado (vazio): $arquivoChaves"
} else { Write-Host "OK    arquivo de chaves já existe: $arquivoChaves" }

if (Tem 'gh') {
  gh auth status 2>$null | Out-Null
  if ($LASTEXITCODE -ne 0) { Write-Host 'Agora entre no GitHub (abre o navegador):'; gh auth login --web --git-protocol https }
  gh auth setup-git
}

Write-Host ''
Write-Host 'Pronto. Feche e abra o Claude de novo e peça: "confere se meu computador está pronto pro conteúdo".'
