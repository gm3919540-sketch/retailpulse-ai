$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$python = Join-Path $PSScriptRoot 'backend/.venv/Scripts/python.exe'
if (!(Test-Path $python)) { throw 'Backend virtual environment missing. Run setup first.' }
if (!(Test-Path 'frontend/node_modules/.bin/prettier.cmd')) { throw 'Prettier missing. Run npm ci in frontend first.' }
& $python -m black --version
if ($LASTEXITCODE -ne 0) {
    & $python -m pip install black
    if ($LASTEXITCODE -ne 0) { throw 'Black installation failed' }
}
& $python -m black backend/app backend/alembic backend/tests --line-length 100
if ($LASTEXITCODE -ne 0) { throw 'Backend formatting failed' }
Push-Location frontend
try {
    & .\node_modules\.bin\prettier.cmd --write src vite.config.js package.json
    if ($LASTEXITCODE -ne 0) { throw 'Frontend formatting failed' }
} finally { Pop-Location }
& .\test.ps1
if ($LASTEXITCODE -ne 0) { throw 'Regression checks failed' }
Write-Host 'Formatting, backend tests and frontend build completed. Run browser smoke tests before committing.'
