$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
function Check { if ($LASTEXITCODE -ne 0) { throw 'Command failed; inspect output.' } }
$p='backend/requirements.txt'
$lines=@(Get-Content $p)
foreach ($line in @('langgraph-checkpoint-postgres>=2,<4','psycopg-pool>=3.2,<4')) { if ($lines -notcontains $line) { $lines += $line } }
[IO.File]::WriteAllLines((Join-Path $PSScriptRoot $p),[string[]]$lines,[Text.UTF8Encoding]::new($false))
docker compose up -d --wait
Check
Push-Location backend
try {
 & .\.venv\Scripts\python.exe -m pip install -r requirements.txt
 Check
 & .\.venv\Scripts\python.exe -m alembic upgrade head
 Check
 & .\.venv\Scripts\python.exe setup_checkpoints.py
 Check
 & .\.venv\Scripts\python.exe -m alembic current
 Check
} finally { Pop-Location }
$p='backend/app/main.py'
$s=Get-Content $p -Raw
if ($s -notmatch 'from app.routers.conversations import') { $s="from app.routers.conversations import router as conversations_router`n"+$s }
if ($s -notmatch 'app.include_router\(conversations_router\)') { $s+="`napp.include_router(conversations_router)`n" }
[IO.File]::WriteAllText((Join-Path $PSScriptRoot $p),$s,[Text.UTF8Encoding]::new($false))
if ((Get-Content README.md -Raw) -notmatch 'Fragment 11: Persistent Conversations') { Add-Content README.md (Get-Content fragment-11-notes.md -Raw) }
