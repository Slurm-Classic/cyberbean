<#
.SYNOPSIS
    Downloads Cyberpunk RED Foundry VTT pack sources (YAML) from GitLab.

.DESCRIPTION
    Two upstream repos hold the bulk of the published rules data:

      core : fvtt-cyberpunk-red-core  -> core rulebook
      dlc  : fvtt-cyberpunk-red-dlc   -> Black Chrome, Interface RED v1-v5,
                                         Danger Gal Dossier, Toggle's Temple,
                                         Elflines Online, and the free DLC line

    GitLab can archive just src/packs, so this pulls ~1-2 MB per repo instead
    of the full repos (which include maps, tiles and art).

    Game content remains the property of R. Talsorian Games and is published
    under their Homebrew Content Policy. Code is GPL-3.0.

.PARAMETER Source
    core, dlc, or all (default).

.PARAMETER OutRoot
    Root folder for raw data. Each source lands in <OutRoot>/<source>/packs.
    Defaults to ../data/raw.

.PARAMETER Ref
    Git ref to download. Defaults to 'dev'.

.EXAMPLE
    ./fetch-packs.ps1
    ./fetch-packs.ps1 -Source dlc
    ./fetch-packs.ps1 -OutRoot C:\cpr\raw -Ref v0.92.4
#>
[CmdletBinding()]
param(
    [ValidateSet('core', 'dlc', 'all')]
    [string]$Source = 'all',
    [string]$OutRoot,
    [string]$Ref = 'dev'
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

if (-not $OutRoot) { $OutRoot = Join-Path $PSScriptRoot '..\data\raw' }

$repos = [ordered]@{
    core = @{ Id = 22820629; Label = 'Core rulebook' }
    dlc  = @{ Id = 74606311; Label = 'Black Chrome + DLC + Elflines' }
}

$targets = if ($Source -eq 'all') { @('core', 'dlc') } else { @($Source) }
$OutRoot = [IO.Path]::GetFullPath($OutRoot)

foreach ($name in $targets) {
    $repo = $repos[$name]
    $tmp = Join-Path ([IO.Path]::GetTempPath()) ("cpr-$name-" + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Force -Path $tmp | Out-Null

    try {
        $zip = Join-Path $tmp 'packs.zip'
        $url = "https://gitlab.com/api/v4/projects/$($repo.Id)/repository/archive.zip?path=src/packs&sha=$Ref"

        Write-Host "`n[$name] $($repo.Label)" -ForegroundColor Cyan
        Write-Host "  $url"
        Invoke-WebRequest -Uri $url -OutFile $zip -TimeoutSec 300
        Write-Host ("  archive: {0:N2} MB" -f ((Get-Item $zip).Length / 1MB))

        Expand-Archive -Path $zip -DestinationPath (Join-Path $tmp 'x') -Force

        $srcPacks = Get-ChildItem (Join-Path $tmp 'x') -Recurse -Directory |
            Where-Object { $_.FullName -match '\\src\\packs$' } |
            Select-Object -First 1

        if (-not $srcPacks) { throw "Could not find src/packs inside the $name archive." }

        $dest = Join-Path $OutRoot "$name\packs"
        if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }
        New-Item -ItemType Directory -Force -Path (Split-Path $dest -Parent) | Out-Null
        Copy-Item $srcPacks.FullName $dest -Recurse -Force

        $count = (Get-ChildItem $dest -Recurse -File -Filter *.yaml).Count
        Write-Host "  saved $count YAML files -> $dest" -ForegroundColor Green
    }
    finally {
        Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
    }
}

$total = (Get-ChildItem $OutRoot -Recurse -File -Filter *.yaml).Count
Write-Host "`nTotal YAML files under ${OutRoot}: $total" -ForegroundColor Green
