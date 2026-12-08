$ErrorActionPreference = "Stop"
Set-Location "$PSScriptRoot/backend"
& .venv/Scripts/python.exe -m pytest -v
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Set-Location "$PSScriptRoot/frontend"
npm run build
exit $LASTEXITCODE
