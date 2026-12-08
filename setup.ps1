$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
function Check { if ($LASTEXITCODE -ne 0) { throw "Command failed: $LASTEXITCODE" } }
if (!(Test-Path .env)) {
    $secret = python -c "import secrets; print(secrets.token_hex(32))"
    Check
    $password = python -c "import secrets; print(secrets.token_hex(16))"
    Check
    (Get-Content .env.example -Raw).Replace('replace_me',$secret).Replace('local_dev_only',$password) | Set-Content .env -Encoding ascii
}
docker compose up -d --wait
Check
if (!(Test-Path backend/.venv/Scripts/python.exe)) { python -m venv backend/.venv; Check }
& backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
Check
Push-Location frontend
try { npm install; Check } finally { Pop-Location }
Write-Host "Setup complete. Run start-backend.ps1 and start-frontend.ps1 in separate terminals."
