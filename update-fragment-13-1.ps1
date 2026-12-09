$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
 Push-Location frontend
 try {
 npm install axios lucide-react recharts framer-motion react-markdown sonner react-router-dom
 if ($LASTEXITCODE -ne 0) { throw 'Dependency install failed' }
 npm run build
 if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
 } finally { Pop-Location }
 if (-not (Select-String -Path README.md -Pattern 'Fragment 13.1: UI upgrade' -Quiet)) { Get-Content fragment-13-1-notes.md | Add-Content README.md }
} finally { Pop-Location }
