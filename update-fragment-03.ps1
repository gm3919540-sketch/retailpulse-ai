$ErrorActionPreference = 'Stop'
Push-Location "$PSScriptRoot/backend"
try {
    & .venv/Scripts/python.exe -m pip install -r requirements.txt
    if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed' }
    & .venv/Scripts/python.exe -m alembic upgrade head
    if ($LASTEXITCODE -ne 0) { throw 'Migration failed' }
    & .venv/Scripts/python.exe -m alembic current
    if ($LASTEXITCODE -ne 0) { throw 'Migration verification failed' }
} finally { Pop-Location }
