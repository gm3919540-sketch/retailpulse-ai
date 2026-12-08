$ErrorActionPreference = 'Stop'
Push-Location "$PSScriptRoot/backend"
try {
    & .venv/Scripts/python.exe -m pytest -v
    if ($LASTEXITCODE -ne 0) { throw 'Backend tests failed' }
    Set-Location "$PSScriptRoot/frontend"
    npm run build
    if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed' }
} finally { Pop-Location }
