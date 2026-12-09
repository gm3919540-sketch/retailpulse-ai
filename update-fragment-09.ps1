$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
function Check { if ($LASTEXITCODE -ne 0) { throw 'Command failed; stop and inspect output.' } }
$p='docker-compose.yml'
$s=Get-Content $p -Raw
if ($s -match 'postgres:16-alpine') { $s=$s.Replace('postgres:16-alpine','pgvector/pgvector:pg16'); [IO.File]::WriteAllText((Join-Path $PSScriptRoot $p),$s,[Text.UTF8Encoding]::new($false)) }
if ($s -notmatch 'pgvector/pgvector:pg16') { throw 'Unexpected PostgreSQL image; inspect compose before proceeding.' }
docker compose up -d --wait
Check
$p='backend/requirements.txt'
$s=Get-Content $p -Raw
$lines = @(Get-Content $p | Where-Object { $_ -notmatch '^\s*sentence-transformers(?:[<>=!~ ]|$)' })
foreach ($line in (Get-Content requirements-fragment-09.txt)) {
    if ($line -and $lines -notcontains $line) { $lines += $line }
}
[IO.File]::WriteAllLines((Join-Path $PSScriptRoot $p), [string[]]$lines, [Text.UTF8Encoding]::new($false))
$p='backend/alembic/env.py'
$s=Get-Content $p -Raw
if ($s -notmatch 'import app.models.knowledge') { $s=$s.Replace('import app.models.campaign',"import app.models.campaign`nimport app.models.knowledge"); [IO.File]::WriteAllText((Join-Path $PSScriptRoot $p),$s,[Text.UTF8Encoding]::new($false)) }
Push-Location backend
try {
    & .\.venv\Scripts\python.exe -m pip install -r requirements.txt
    Check
    & .\.venv\Scripts\python.exe check_knowledge_schema.py
    Check
    & .\.venv\Scripts\python.exe -m alembic upgrade head
    Check
    & .\.venv\Scripts\python.exe -m alembic current
    Check
} finally { Pop-Location }
$p='backend/app/main.py'
$s=Get-Content $p -Raw
if ($s -notmatch 'from app.routers.knowledge import') { $s="from app.routers.knowledge import router as knowledge_router`n"+$s }
if ($s -notmatch 'app.include_router\(knowledge_router\)') { $s+="`napp.include_router(knowledge_router)`n" }
$s=$s.Replace('"GET", "POST", "PATCH"','"GET", "POST", "PATCH", "DELETE"')
[IO.File]::WriteAllText((Join-Path $PSScriptRoot $p),$s,[Text.UTF8Encoding]::new($false))
if ((Get-Content README.md -Raw) -notmatch 'Fragment 09: Knowledge RAG') { Add-Content README.md (Get-Content fragment-09-notes.md -Raw) }
