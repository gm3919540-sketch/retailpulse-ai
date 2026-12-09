$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
function Check { if ($LASTEXITCODE -ne 0) { throw 'Command failed; inspect output.' } }
$p='backend/requirements.txt'
$lines=@(Get-Content $p)
if ($lines -notcontains 'celery[redis]>=5.5,<6') { $lines += 'celery[redis]>=5.5,<6' }
[IO.File]::WriteAllLines((Join-Path $PSScriptRoot $p),[string[]]$lines,[Text.UTF8Encoding]::new($false))
docker compose up -d --wait
Check
Push-Location backend
try {
 & .\.venv\Scripts\python.exe -m pip install -r requirements.txt
 Check
 & .\.venv\Scripts\python.exe -m alembic upgrade head
 Check
 & .\.venv\Scripts\python.exe -m alembic current
 Check
} finally { Pop-Location }
$p='backend/app/main.py'
$s=Get-Content $p -Raw
if ($s -notmatch 'from app.routers.jobs import') { $s="from app.routers.jobs import router as jobs_router`n"+$s }
if ($s -notmatch 'app.include_router\(jobs_router\)') { $s+="`napp.include_router(jobs_router)`n" }
[IO.File]::WriteAllText((Join-Path $PSScriptRoot $p),$s,[Text.UTF8Encoding]::new($false))
if ((Get-Content README.md -Raw) -notmatch 'Fragment 12: Background Jobs') { Add-Content README.md (Get-Content fragment-12-notes.md -Raw) }
docker compose -f docker-compose.yml -f compose.worker.yml up -d --build worker
Check
