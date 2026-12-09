$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$p = 'backend/app/main.py'
$s = Get-Content $p -Raw
if ($s -notmatch 'from app.routers.copilot import') {
    $s = "from app.routers.copilot import router as copilot_router`n" + $s
}
if ($s -notmatch 'app.include_router\(copilot_router\)') {
    $s += "`napp.include_router(copilot_router)`n"
}
[IO.File]::WriteAllText((Join-Path $PSScriptRoot $p), $s, [Text.UTF8Encoding]::new($false))
$r = 'README.md'
if ((Get-Content $r -Raw) -notmatch 'Fragment 07: AI Business Copilot') {
    Add-Content $r (Get-Content 'fragment-07-notes.md' -Raw)
}
Write-Host 'Fragment 07 registered. Restart backend. No migration required.'
