$ErrorActionPreference='Stop'
Push-Location $PSScriptRoot
try {
 & .\backend\.venv\Scripts\python.exe .\patch-backend-13-2.py
 if ($LASTEXITCODE -ne 0) {throw 'Backend patch failed'}
 Push-Location frontend
 try {
 npm install @radix-ui/react-dialog clsx tailwind-merge
 if ($LASTEXITCODE -ne 0) {throw "UI dependency install failed"}
 npm install -D @playwright/test
 if ($LASTEXITCODE -ne 0) {throw 'Install failed'}
 npm run build
 if ($LASTEXITCODE -ne 0) {throw 'Build failed'}
 npx playwright install chromium
 if ($LASTEXITCODE -ne 0) {throw 'Browser install failed'}
 } finally {Pop-Location}
 if (-not (Select-String -Path README.md -Pattern 'Fragment 13.2: QA' -Quiet)) {Get-Content fragment-13-2-notes.md | Add-Content README.md}
} finally {Pop-Location}
