$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$p = 'backend/app/main.py'
$s = Get-Content $p -Raw
if ($s -notmatch 'from app.routers.growth import') {
    $s = "from app.routers.growth import router as growth_router`n" + $s
}
if ($s -notmatch 'app.include_router\(growth_router\)') {
    $s += "`napp.include_router(growth_router)`n"
}
[IO.File]::WriteAllText((Join-Path $PSScriptRoot $p), $s, [Text.UTF8Encoding]::new($false))
$r = 'README.md'
if ((Get-Content $r -Raw) -notmatch 'Fragment 08: AI Growth Workflow') {
    Add-Content $r (Get-Content 'fragment-08-notes.md' -Raw)
}
Write-Host 'Fragment 08 registered. Restart backend. No migration required.'
