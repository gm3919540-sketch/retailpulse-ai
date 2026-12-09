$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$p='backend/app/main.py'
if (!(Select-String -Path $p -SimpleMatch 'app.include_router(bulk_router)' -Quiet)) { Add-Content $p "`nfrom app.routers.bulk import router as bulk_router`napp.include_router(bulk_router)" }
Push-Location backend
try { & .\.venv\Scripts\python.exe -m alembic upgrade head; if ($LASTEXITCODE -ne 0) {throw 'Migration failed'} } finally {Pop-Location}
Push-Location frontend
try { npm run build; if ($LASTEXITCODE -ne 0) {throw 'Build failed'} } finally {Pop-Location}
