<#
.SYNOPSIS
    Converts Cyberpunk RED pack YAML (core + DLC/expansions) into clean JSON.

.DESCRIPTION
    Reads every *.yaml under <RawRoot>/*/packs, strips Foundry bookkeeping,
    tags each entry with a short source code (e.g. BLC, IR2, DGD), dedupes,
    and writes:

        data/cpr/items.json            all entries (flat array)
        data/cpr/by-type/<type>.json   one file per item type
        data/cpr/roles.json            flattened role + role-ability view
        data/cpr/book-codes.json       code -> book legend (for UI badges)
        data/cpr/manifest.json         counts, provenance, unknown books

    Book text is removed by default (RTG's Homebrew Content Policy allows
    summaries, not reproduced prose). Use -IncludeDescriptions only for a
    private local build.

    Requires: Install-Module powershell-yaml -Scope CurrentUser

.PARAMETER RawRoot
    Folder containing <source>/packs subfolders. Defaults to ../data/raw.

.PARAMETER OutDir
    Output folder. Defaults to ../data/cpr.

.EXAMPLE
    ./convert-packs.ps1
    ./convert-packs.ps1 -IncludeDescriptions
#>
[CmdletBinding()]
param(
    [string]$RawRoot = (Join-Path $PSScriptRoot '..\data\raw'),
    [string]$OutDir = (Join-Path $PSScriptRoot '..\data\cpr'),
    [switch]$IncludeDescriptions
)

$ErrorActionPreference = 'Stop'

Import-Module powershell-yaml -ErrorAction Stop

$RawRoot = [IO.Path]::GetFullPath($RawRoot)
$OutDir = [IO.Path]::GetFullPath($OutDir)

if (-not (Test-Path $RawRoot)) { throw "Raw data folder not found: $RawRoot. Run fetch-packs.ps1 first." }

# ---------------------------------------------------------------------------
# Book -> 3-letter code. Curated so codes stay stable and readable.
# Anything not listed gets an auto code and is reported in manifest.json.
# ---------------------------------------------------------------------------
$BookCodes = @{
    'Cyberpunk RED'                         = 'COR'
    'Core'                                  = 'COR'
    'Black Chrome'                          = 'BLC'
    'Black Chrome+'                         = 'BCP'
    'BC'                                    = 'BLC'
    'Interface RED v1'                      = 'IR1'
    'Interface RED v2'                      = 'IR2'
    'Interface RED v3'                      = 'IR3'
    'Interface RED v4'                      = 'IR4'
    'Interface RED v5'                      = 'IR5'
    'IRv3'                                  = 'IR3'
    'Danger Gal Dossier'                    = 'DGD'
    'Danger Gal Dossier+'                   = 'DGX'
    "Toggle's Temple"                       = 'TGT'
    '12 Days of Vehiclemas'                 = 'VEM'
    '12 Days of Gunmas'                     = 'GUN'
    '12 Days of Cybermas'                   = 'CYM'
    '12 Days of Gearmas'                    = 'GER'
    '12 Days of Redmas'                     = 'RDM'
    '12 Days of Cutimas'                    = 'CUT'
    '12DoG'                                 = 'GUN'
    '12DoC'                                 = 'CYM'
    '12DoGear'                              = 'GER'
    'Mixing Drinks - Changing Lives'        = 'MDC'
    'All About Agents'                      = 'AGT'
    'All About Drones'                      = 'DRN'
    'Elflines Online - TCG'                 = 'ELT'
    'Elflines Online'                       = 'ELO'
    'Midnight with the Upload'              = 'MWU'
    'TotR - Street Stories'                 = 'TSS'
    'TotR - Hope Reborn'                    = 'THR'
    'Hope Reborn+'                          = 'THX'
    'Collecting the Random'                 = 'CTR'
    "Hornet's Pharmacy"                     = 'HRP'
    "Woodchipper's Garage"                  = 'WCG'
    'WG'                                    = 'WCG'
    'Going Quiet'                           = 'GQT'
    'Going Metal'                           = 'GMT'
    'Night City Weather'                    = 'NCW'
    'NCW'                                   = 'NCW'
    'Must Have Cyberware Deals'             = 'MHC'
    'Dreaded Punknaught'                    = 'PNK'
    'Achievments & Lootboxes'               = 'ACL'
    'Exotics of 2045'                       = 'EXO'
    'Cargo Containers & Cube Hotels'        = 'CCH'
    'Segotari Power'                        = 'SGP'
    'Corporate Conapts & Studio Apartments' = 'CCA'
    'Your New Best Friend'                  = 'YNB'
    'Micro Chrome'                          = 'MIC'
    'Chasing the Rabbit'                    = 'CHR'
    'Cyberchairs'                           = 'CYC'
    'Spinning Your Wheels'                  = 'SYW'
}

$script:AutoCodes = @{}
$script:CodeBooks = @{}

function Get-SourceCode {
    param([string]$Book)

    if ([string]::IsNullOrWhiteSpace($Book)) { return $null }

    # YAML uses typographic dashes / non-breaking spaces in places.
    $lookup = ($Book -replace [char]0x2013, '-' -replace [char]0x2014, '-' -replace [char]0x00A0, ' ')
    $lookup = ($lookup -replace '\s+', ' ').Trim()

    if ($BookCodes.ContainsKey($lookup)) {
        $code = $BookCodes[$lookup]
        $script:CodeBooks[$code] = $Book
        return $code
    }

    # Deterministic fallback: initials, then compact letters, padded to 3.
    $words = ($lookup -replace '[^A-Za-z0-9 ]', ' ') -split '\s+' | Where-Object { $_ }
    $initials = -join ($words | ForEach-Object { $_.Substring(0, 1).ToUpper() })
    if ($initials.Length -ge 3) { $code = $initials.Substring(0, 3) }
    else {
        $compact = ($lookup -replace '[^A-Za-z0-9]', '').ToUpper()
        if ($compact.Length -lt 3) { $compact = $compact.PadRight(3, 'X') }
        $code = $compact.Substring(0, 3)
    }
    $script:AutoCodes[$Book] = $code
    $script:CodeBooks[$code] = $Book
    return $code
}

# Foundry bookkeeping that has no meaning outside Foundry VTT.
$dropRoot = @(
    '_key', '_stats', 'ownership', 'permission', 'flags', 'folder',
    'sort', 'effects', 'prototypeToken', 'items', 'systemVersion'
)

function Test-Dict($v) {
    return ($v -is [hashtable]) -or ($v -is [System.Collections.Specialized.OrderedDictionary])
}

function ConvertTo-CleanItem {
    param($Raw, [string]$FallbackType, [string]$SetName)

    $out = [ordered]@{}
    foreach ($k in $Raw.Keys) {
        if ($dropRoot -contains $k) { continue }
        if ($k -eq '_id') { $out['id'] = $Raw[$k]; continue }
        $out[$k] = $Raw[$k]
    }

    if (-not $out.Contains('type')) { $out['type'] = $FallbackType }
    if (-not $out.Contains('id') -and $Raw['_id']) { $out['id'] = $Raw['_id'] }
    $out['_set'] = $SetName

    $sys = $out['system']
    if (Test-Dict $sys) {
        if ($sys.Contains('description')) {
            if (-not $IncludeDescriptions) { $sys.Remove('description') }
            $sys['hasDescription'] = $true
        }
    }
    if ($out.Contains('description') -and -not $IncludeDescriptions) {
        $out.Remove('description')
    }

    # Source tag: first source ref is the primary/original printing.
    # sourceCodes keeps every printing (e.g. Black Chrome + Interface RED v3).
    $book = $null
    $codes = [System.Collections.Generic.List[string]]::new()
    if (Test-Dict $sys) {
        $refs = @($sys['sources'] | Where-Object { $_ })
        foreach ($ref in $refs) {
            if (-not (Test-Dict $ref) -or -not $ref['book']) { continue }
            $c = Get-SourceCode -Book ([string]$ref['book'])
            if ($c -and -not $codes.Contains($c)) { $codes.Add($c) }
        }
        if ($refs.Count -gt 0 -and (Test-Dict $refs[0]) -and $refs[0]['book']) {
            $book = [string]$refs[0]['book']
        }
    }
    $out['sourceBook'] = $book
    $out['sourceCode'] = if ($codes.Count -gt 0) { $codes[0] } else { $null }
    $out['sourceCodes'] = @($codes)

    return $out
}

function Get-ItemType {
    param($Raw, [string]$FolderName)

    if ($Raw['type']) { return [string]$Raw['type'] }
    if ($Raw.Contains('results')) { return 'rollTable' }
    switch -Regex ($FolderName) {
        'dv-tables'               { return 'rollTable' }
        'critical-injury-tables'  { return 'rollTable' }
        'net-rolltables'          { return 'rollTable' }
        'rolltables'              { return 'rollTable' }
        'skills$'                 { return 'skill' }
        'cyberware-core'          { return 'cyberware' }
        'macros'                  { return 'macro' }
        'scenes'                  { return 'scene' }
        default                   { return 'unknown' }
    }
}

# Core first so it wins dedupe ties against DLC copies.
$setDirs = Get-ChildItem $RawRoot -Directory |
    Where-Object { Test-Path (Join-Path $_.FullName 'packs') } |
    Sort-Object { switch ($_.Name) { 'core' { 0 } 'dlc' { 1 } default { 2 } } }

if (-not $setDirs) { throw "No <source>/packs folders under $RawRoot." }

$items = [System.Collections.Generic.List[object]]::new()
$errors = [System.Collections.Generic.List[object]]::new()
$seenIds = [System.Collections.Generic.HashSet[string]]::new()
$seenKeys = [System.Collections.Generic.HashSet[string]]::new()

foreach ($setDir in $setDirs) {
    $packRoot = Join-Path $setDir.FullName 'packs'
    $files = Get-ChildItem $packRoot -Recurse -File -Filter *.yaml
    Write-Host "[$($setDir.Name)] $($files.Count) YAML files" -ForegroundColor Cyan

    foreach ($f in $files) {
        try {
            $raw = ConvertFrom-Yaml -Yaml (Get-Content -Raw -LiteralPath $f.FullName) -Ordered
            if (-not (Test-Dict $raw)) { continue }

            $type = Get-ItemType -Raw $raw -FolderName $f.Directory.Name
            $clean = ConvertTo-CleanItem -Raw $raw -FallbackType $type -SetName $setDir.Name

            # Drop Foundry-only / non-character content.
            if (@('macro', 'script', 'scene', 'Item') -contains $clean['type']) { continue }

            $id = [string]$clean['id']
            $key = "$($clean['type'])|$($clean['name'])|$($clean['sourceCode'])"

            if ($id -and -not $seenIds.Add($id)) { continue }
            if (-not $seenKeys.Add($key)) { continue }

            $items.Add([pscustomobject]$clean)
        }
        catch {
            $errors.Add([pscustomobject]@{ file = $f.FullName; error = $_.Exception.Message })
        }
    }
}

if (Test-Path $OutDir) { Remove-Item $OutDir -Recurse -Force }
New-Item -ItemType Directory -Force -Path (Join-Path $OutDir 'by-type') | Out-Null

$items | ConvertTo-Json -Depth 40 | Set-Content -LiteralPath (Join-Path $OutDir 'items.json') -Encoding utf8

$byType = $items | Group-Object { $_.type }
foreach ($g in $byType) {
    $g.Group | ConvertTo-Json -Depth 40 |
        Set-Content -LiteralPath (Join-Path $OutDir ('by-type\' + $g.Name + '.json')) -Encoding utf8
}

# Flattened role view.
$roles = foreach ($r in ($items | Where-Object { $_.type -eq 'role' })) {
    [pscustomobject]@{
        id           = $r.id
        name         = $r.name
        sourceCode   = $r.sourceCode
        sourceBook   = $r.sourceBook
        mainAbility  = $r.system.mainRoleAbility
        addRank      = $r.system.addRoleAbilityRank
        sources      = @($r.system.sources)
        abilities    = @($r.system.abilities | Where-Object { $_ } | ForEach-Object {
            $skill = $_.skill
            if ((Test-Dict $skill) -and $skill['name']) { $skill = $skill['name'] }
            $bonuses = @($_.bonuses | Where-Object { $_ } | ForEach-Object {
                if ((Test-Dict $_) -and $_['name']) { $_['name'] } else { $_ }
            })
            [pscustomobject]@{
                name             = $_.name
                rank             = $_.rank
                multiplier       = $_.multiplier
                bonusRatio       = $_.bonusRatio
                stat             = $_.stat
                skill            = $skill
                hasRoll          = $_.hasRoll
                isSituational    = $_.isSituational
                universalBonuses = @($_.universalBonuses | Where-Object { $_ })
                bonuses          = $bonuses
            }
        })
    }
}
$roles | ConvertTo-Json -Depth 15 | Set-Content -LiteralPath (Join-Path $OutDir 'roles.json') -Encoding utf8

# Code legend for UI badges. `count` = items whose original printing is this
# book; `appearsIn` = items that reference it at all (reprints included).
$byCode = $items | Where-Object { $_.sourceCode } | Group-Object sourceCode
$appearCounts = @{}
foreach ($it in $items) {
    foreach ($c in @($it.sourceCodes)) {
        if (-not $c) { continue }
        if (-not $appearCounts.ContainsKey($c)) { $appearCounts[$c] = 0 }
        $appearCounts[$c]++
    }
}
$legend = foreach ($code in ($appearCounts.Keys | Sort-Object)) {
    $primary = $byCode | Where-Object { $_.Name -eq $code } | Select-Object -First 1
    [pscustomobject]@{
        code      = $code
        book      = $script:CodeBooks[$code]
        count     = if ($primary) { $primary.Count } else { 0 }
        appearsIn = $appearCounts[$code]
        auto      = $script:AutoCodes.Values -contains $code
    }
}
$legend | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $OutDir 'book-codes.json') -Encoding utf8

$manifest = [pscustomobject]@{
    generatedAt   = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
    sources       = @(
        'https://gitlab.com/cyberpunk-red-team/fvtt-cyberpunk-red-core'
        'https://gitlab.com/cyberpunk-red-team/fvtt-cyberpunk-red-dlc'
    )
    sourceLicense = 'GPL-3.0 (code); game content (c) R. Talsorian Games, used under the Homebrew Content Policy'
    includesProse = [bool]$IncludeDescriptions
    totalItems    = $items.Count
    countsByType  = ($byType | Sort-Object Count -Descending | ForEach-Object { [pscustomobject]@{ type = $_.Name; count = $_.Count } })
    countsByBook  = ($byCode | Sort-Object Count -Descending | ForEach-Object { [pscustomobject]@{ code = $_.Name; book = ($_.Group | Group-Object sourceBook | Sort-Object Count -Descending | Select-Object -First 1).Name; count = $_.Count } })
    autoCodedBooks = @($script:AutoCodes.Keys)
    parseErrors   = $errors.Count
}
$manifest | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath (Join-Path $OutDir 'manifest.json') -Encoding utf8

Write-Host "`nWrote $($items.Count) items to $OutDir" -ForegroundColor Green
foreach ($g in ($byType | Sort-Object Count -Descending)) {
    Write-Host ("  {0,5}  {1}" -f $g.Count, $g.Name)
}
Write-Host ("Books: {0} | codes: {1} | auto-coded: {2}" -f $byCode.Count, $legend.Count, $script:AutoCodes.Count)

if ($errors.Count -gt 0) {
    $errors | ConvertTo-Json -Depth 5 |
        Set-Content -LiteralPath (Join-Path $OutDir 'parse-errors.json') -Encoding utf8
    Write-Warning "$($errors.Count) file(s) failed to parse. Details: $(Join-Path $OutDir 'parse-errors.json')"
    Write-Host "First errors:" -ForegroundColor Yellow
    $errors | Select-Object -First 5 | ForEach-Object {
        Write-Host ("  {0}`n    {1}" -f (Split-Path $_.file -Leaf), $_.error)
    }
}
