$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$p='backend/app/main.py'
$s=Get-Content $p -Raw
if ($s -notmatch 'from app.routers.grounded import') { $s="from app.routers.grounded import router as grounded_router`n"+$s }
if ($s -notmatch 'app.include_router\(grounded_router\)') { $s+="`napp.include_router(grounded_router)`n" }
[IO.File]::WriteAllText((Join-Path $PSScriptRoot $p),$s,[Text.UTF8Encoding]::new($false))
if ((Get-Content README.md -Raw) -notmatch 'Fragment 10: Grounded Marketing') { Add-Content README.md (Get-Content fragment-10-notes.md -Raw) }
Write-Host 'Fragment 10 registered. Restart backend. No migration required.'
