$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
  Push-Location frontend
  try { npm install; if ($LASTEXITCODE -ne 0) { throw 'npm install failed' }; npm run build; if ($LASTEXITCODE -ne 0) { throw 'Build failed' } } finally { Pop-Location }
  if (-not (Select-String -Path README.md -Pattern 'Fragment 13: Dashboard' -Quiet)) { Add-Content README.md "`n"; Get-Content fragment-13-notes.md | Add-Content README.md }
} finally { Pop-Location }
