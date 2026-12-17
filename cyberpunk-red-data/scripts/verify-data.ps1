<#
.SYNOPSIS
    Structural integrity gate for the converted catalog.

.DESCRIPTION
    Checks invariants the app relies on. Exits 1 if any check fails.

      * items.json, book-codes.json and manifest.json agree on counts
      * item IDs are unique
      * every installedItems.list reference resolves
      * every roll-table result has a range and a description/name
      * every roll-table documentId resolves
      * sourceCode is included in sourceCodes
      * any sourceUrl is an official rtalsoriangames.com URL
      * roll tables actually contain results (no folder stubs)
      * the output contains no U+FFFD replacement characters

.PARAMETER DataDir
    Folder containing items.json, book-codes.json and manifest.json.
    Defaults to ../data/cpr.

.EXAMPLE
    ./verify-data.ps1
#>
[CmdletBinding()]
param(
    [string]$DataDir
)

$ErrorActionPreference = 'Stop'

if (-not $DataDir) { $DataDir = Join-Path $PSScriptRoot '..\data\cpr' }

$itemsPath = Join-Path $DataDir 'items.json'
$codesPath = Join-Path $DataDir 'book-codes.json'
$manifestPath = Join-Path $DataDir 'manifest.json'

foreach ($path in @($itemsPath, $codesPath, $manifestPath)) {
    if (-not (Test-Path $path)) { throw "Missing $path. Run convert-packs.ps1 first." }
}

$items = Get-Content -LiteralPath $itemsPath -Raw -Encoding UTF8 | ConvertFrom-Json
$items = @($items)
$legend = Get-Content -LiteralPath $codesPath -Raw -Encoding UTF8 | ConvertFrom-Json
$legend = @($legend)
$manifest = Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json

$failures = [System.Collections.Generic.List[string]]::new()
$warnings = [System.Collections.Generic.List[string]]::new()

function Fail([string]$Message) { $failures.Add($Message) }
function Warn([string]$Message) { $warnings.Add($Message) }

# Unique IDs.
$idGroups = $items | Group-Object id | Where-Object { $_.Count -gt 1 }
foreach ($group in $idGroups) { Fail "Duplicate id: $($group.Name) ($($group.Count) items)" }

$ids = [System.Collections.Generic.HashSet[string]]::new()
foreach ($item in $items) {
    if (-not $item.id) { Fail "Item with no id: $($item.name)"; continue }
    [void]$ids.Add([string]$item.id)
}

# installedItems.list must resolve.
$installRefs = 0
$installMissing = 0
foreach ($item in $items) {
    $installed = $item.system.installedItems
    if ($null -eq $installed) { continue }
    foreach ($ref in @($installed.list)) {
        if (-not $ref) { continue }
        $installRefs++
        if (-not $ids.Contains([string]$ref)) {
            $installMissing++
            Fail "installedItems.list on '$($item.name)' references missing id $ref"
        }
    }
}

# Roll tables must contain results and resolve document links.
$tables = @($items | Where-Object { $_.type -eq 'rollTable' })
foreach ($table in $tables) {
    $results = @($table.results)
    if ($results.Count -eq 0) { Fail "Roll table '$($table.name)' has no results (folder stub?)"; continue }
    foreach ($result in $results) {
        $range = @($result.range)
        if ($range.Count -ne 2) { Fail "Roll table '$($table.name)' has a result without a two-value range" }
        if (-not $result.description -and -not $result.name -and -not $result.documentId) {
            Fail "Roll table '$($table.name)' has an empty result"
        }
        if ($result.documentId -and -not $ids.Contains([string]$result.documentId)) {
            Fail "Roll table '$($table.name)' references missing document $($result.documentId)"
        }
    }
}

# Source tags must agree.
$tagged = 0
foreach ($item in $items) {
    $codes = @($item.sourceCodes)
    if ($item.sourceCode) {
        $tagged++
        if ($codes -notcontains $item.sourceCode) {
            Fail "'$($item.name)' sourceCode $($item.sourceCode) is not in sourceCodes"
        }
        if (-not $item.sourceBook) { Fail "'$($item.name)' has a sourceCode but no sourceBook" }
    }
    elseif ($codes.Count -gt 0) {
        Fail "'$($item.name)' has sourceCodes but no sourceCode"
    }
}
$untagged = $items.Count - $tagged

# Official provenance: a sourceUrl, when present, must come from RTG.
$badSource = @()
foreach ($item in $items) {
    $rawUrl = $item.system.sourceUrl
    if (-not $rawUrl) { continue }
    $hostName = ''
    try { $hostName = ([Uri][string]$rawUrl).Host.ToLowerInvariant() } catch { $hostName = '' }
    if ($hostName -ne 'rtalsoriangames.com' -and $hostName -ne 'www.rtalsoriangames.com') {
        $badSource += $item
    }
}
if ($badSource.Count -gt 0) {
    $names = (@($badSource | Select-Object -First 3 | ForEach-Object { $_.name }) -join ', ')
    Fail "$($badSource.Count) item(s) have a non-official sourceUrl (first: $names)"
}

# Manifest and legend must agree.
if ([int]$manifest.totalItems -ne $items.Count) {
    Fail "manifest.totalItems ($($manifest.totalItems)) != items.json count ($($items.Count))"
}
if ([int]$manifest.untaggedItems -ne $untagged) {
    Fail "manifest.untaggedItems ($($manifest.untaggedItems)) != actual untagged ($untagged)"
}
$typeSum = ($manifest.countsByType | Measure-Object -Property count -Sum).Sum
if ([int]$typeSum -ne $items.Count) {
    Fail "manifest.countsByType sums to $typeSum, expected $($items.Count)"
}
$bookSum = ($legend | Measure-Object -Property count -Sum).Sum
if ([int]$bookSum -ne $tagged) {
    Fail "book-codes counts sum to $bookSum, expected tagged items $tagged"
}
if ([int]$manifest.totalSources -ne $legend.Count) {
    Fail "manifest.totalSources ($($manifest.totalSources)) != book-codes count ($($legend.Count))"
}

$allowedTypes = @('core', 'expansion', 'compilation', 'bonus', 'dlc', 'accessory')
$unclassified = @($legend | Where-Object { -not $_.sourceType -or $allowedTypes -notcontains $_.sourceType })
foreach ($entry in $unclassified) {
    Fail "Source code $($entry.code) has no valid sourceType"
}
$missingTagged = @($legend | Where-Object { $_.status -eq 'not-cataloged' -and $_.appearsIn -gt 0 })
foreach ($entry in $missingTagged) {
    Fail "Source code $($entry.code) is marked not-cataloged but has $($entry.appearsIn) tagged items"
}
if ([int]$manifest.danglingInstalls -ne $installMissing) {
    Warn "manifest.danglingInstalls ($($manifest.danglingInstalls)) != actual ($installMissing)"
}

# No replacement characters.
$raw = Get-Content -LiteralPath $itemsPath -Raw -Encoding UTF8
if ($raw.Contains([char]0xFFFD)) { Fail 'items.json contains U+FFFD replacement characters' }

if ($failures.Count -eq 0) {
    Write-Host ("PASS: {0} items, {1} tables, {2} install refs, {3} tagged, {4} untagged." -f `
        $items.Count, $tables.Count, $installRefs, $tagged, $untagged) -ForegroundColor Green
    if ($warnings.Count -gt 0) {
        Write-Host "Warnings:" -ForegroundColor Yellow
        $warnings | Select-Object -First 10 | ForEach-Object { Write-Host "  $_" -ForegroundColor Yellow }
    }
    exit 0
}

Write-Host "FAIL: $($failures.Count) integrity problem(s)." -ForegroundColor Red
$failures | Select-Object -First 30 | ForEach-Object { Write-Host "  $_" -ForegroundColor Red }
exit 1
