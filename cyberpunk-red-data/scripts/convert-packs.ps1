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
    [string]$RawRoot,
    [string]$OutDir,
    [switch]$IncludeDescriptions
)

$ErrorActionPreference = 'Stop'

Import-Module powershell-yaml -ErrorAction Stop

if (-not $RawRoot) { $RawRoot = Join-Path $PSScriptRoot '..\data\raw' }
if (-not $OutDir) { $OutDir = Join-Path $PSScriptRoot '..\data\cpr' }

$RawRoot = [IO.Path]::GetFullPath($RawRoot)
$OutDir = [IO.Path]::GetFullPath($OutDir)

# Always write UTF-8 without a BOM. Windows PowerShell 5.1 otherwise emits a
# BOM (or, worse, reads with the ANSI code page), which corrupts names like
# "Kevlar(R)" and book titles containing dashes.
$script:Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Write-JsonFile {
    param([string]$Path, $Value, [int]$Depth = 40, [switch]$Compress)
    $json = if ($Compress) {
        $Value | ConvertTo-Json -Depth $Depth -Compress
    }
    else {
        $Value | ConvertTo-Json -Depth $Depth
    }
    [IO.File]::WriteAllText($Path, $json, $script:Utf8NoBom)
}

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

# Canonical display names. ASCII dashes on purpose: Windows PowerShell 5.1
# reads BOM-less scripts as ANSI, so non-ASCII literals here are unsafe.
$BookTitles = @{
    COR = 'Cyberpunk RED'
    BLC = 'Black Chrome'
    BCP = 'Black Chrome+'
    IR1 = 'Interface RED v1'
    IR2 = 'Interface RED v2'
    IR3 = 'Interface RED v3'
    IR4 = 'Interface RED v4'
    IR5 = 'Interface RED v5'
    DGD = 'Danger Gal Dossier'
    DGX = 'Danger Gal Dossier+'
    TGT = "Toggle's Temple"
    VEM = '12 Days of Vehiclemas'
    GUN = '12 Days of Gunmas'
    CYM = '12 Days of Cybermas'
    GER = '12 Days of Gearmas'
    RDM = '12 Days of Redmas'
    CUT = '12 Days of Cutimas'
    MDC = 'Mixing Drinks - Changing Lives'
    AGT = 'All About Agents'
    DRN = 'All About Drones'
    ELT = 'Elflines Online - TCG'
    ELO = 'Elflines Online'
    MWU = 'Midnight with the Upload'
    TSS = 'TotR - Street Stories'
    THR = 'TotR - Hope Reborn'
    THX = 'Hope Reborn+'
    CTR = 'Collecting the Random'
    HRP = "Hornet's Pharmacy"
    WCG = "Woodchipper's Garage"
    GQT = 'Going Quiet'
    GMT = 'Going Metal'
    NCW = 'Night City Weather'
    MHC = 'Must Have Cyberware Deals'
    PNK = 'Dreaded Punknaught'
    ACL = 'Achievments & Lootboxes'
    EXO = 'Exotics of 2045'
    CCH = 'Cargo Containers & Cube Hotels'
    SGP = 'Segotari Power'
    CCA = 'Corporate Conapts & Studio Apartments'
    YNB = 'Your New Best Friend'
    MIC = 'Micro Chrome'
    CHR = 'Chasing the Rabbit'
    CYC = 'Cyberchairs'
    SYW = 'Spinning Your Wheels'
}

$script:AutoCodes = @{}
$script:CodeBooks = @{}

# Register canonical titles as aliases and pre-seed the code -> book legend.
foreach ($code in $BookTitles.Keys) {
    $BookCodes[$BookTitles[$code]] = $code
    $script:CodeBooks[$code] = $BookTitles[$code]
}

function Get-CanonicalBook {
    param([string]$Book)

    if ([string]::IsNullOrWhiteSpace($Book)) { return $null }

    # YAML uses typographic dashes / non-breaking spaces in places.
    $lookup = ($Book -replace [char]0x2013, '-' -replace [char]0x2014, '-' -replace [char]0x00A0, ' ')
    $lookup = ($lookup -replace '\s+', ' ').Trim()

    if ($BookCodes.ContainsKey($lookup)) {
        return $BookTitles[$BookCodes[$lookup]]
    }
    return $lookup
}

function Get-SourceCode {
    param([string]$Book)

    $lookup = Get-CanonicalBook -Book $Book
    if ([string]::IsNullOrWhiteSpace($lookup)) { return $null }

    if ($BookCodes.ContainsKey($lookup)) {
        $code = $BookCodes[$lookup]
        $script:CodeBooks[$code] = $lookup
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
    $script:AutoCodes[$lookup] = $code
    $script:CodeBooks[$code] = $lookup
    return $code
}

function Get-StableHash {
    param([string]$Text)
    $sha = [Security.Cryptography.SHA1]::Create()
    try {
        $bytes = $sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($Text))
        return ([BitConverter]::ToString($bytes)).Replace('-', '').Substring(0, 8).ToLowerInvariant()
    }
    finally {
        $sha.Dispose()
    }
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
            $book = Get-CanonicalBook -Book ([string]$refs[0]['book'])
        }
    }
    $out['sourceBook'] = $book
    $out['sourceCode'] = if ($codes.Count -gt 0) { $codes[0] } else { $null }
    $out['sourceCodes'] = @($codes)

    $type = [string]$out['type']

    # Cyberware: static is the average Humanity cost. A few entries only carry
    # a dice formula (Extreme Biosculpt), which left static at 0. Fill in the
    # average so every consumer sees the real cost.
    if ($type -eq 'cyberware' -and (Test-Dict $sys)) {
        $hl = $sys['humanityLoss']
        if (Test-Dict $hl) {
            $static = 0
            if ($hl['static']) { $static = [double]$hl['static'] }
            if ($static -le 0) {
                $match = [regex]::Match([string]$hl['roll'], '^\s*(\d+)d(\d+)\s*$')
                if ($match.Success) {
                    $count = [Math]::Max(1, [Math]::Min(20, [int]$match.Groups[1].Value))
                    $sides = [Math]::Max(2, [Math]::Min(100, [int]$match.Groups[2].Value))
                    $hl['static'] = [int][Math]::Floor($count * ($sides + 1) / 2)
                }
            }
        }
    }

    # Excellent-quality weapons get +1 to attack. A handful of entries shipped
    # with attackmod 0 while the rest of the catalog uses 1.
    if ($type -eq 'weapon' -and (Test-Dict $sys)) {
        $attackmod = 0
        if ($sys['attackmod']) { $attackmod = [double]$sys['attackmod'] }
        if ([string]$sys['quality'] -eq 'excellent' -and $attackmod -eq 0) {
            $sys['attackmod'] = 1
        }
    }

    # Ammo: the app and most UIs expect a flat damage/type pair, but Foundry
    # stores them under overrides.damage.value / variety.
    if ($type -eq 'ammo' -and (Test-Dict $sys)) {
        $overrides = $sys['overrides']
        if (-not $sys['damage'] -and (Test-Dict $overrides) -and (Test-Dict $overrides['damage'])) {
            $damage = $overrides['damage']['value']
            if ($damage) { $sys['damage'] = [string]$damage }
        }
        if (-not $sys['ammoType']) {
            if ($sys['variety']) { $sys['ammoType'] = [string]$sys['variety'] }
            elseif ($sys['type']) { $sys['ammoType'] = [string]$sys['type'] }
        }
    }

    # Role abilities: Foundry embeds full Item documents for `skill` and
    # `bonuses`. Flatten them to names so items.json matches roles.json and
    # DATA-MODEL.md.
    if ($type -eq 'role' -and (Test-Dict $sys)) {
        $abilities = [System.Collections.Generic.List[object]]::new()
        foreach ($ability in @($sys['abilities'])) {
            if (-not (Test-Dict $ability)) { continue }

            $skill = $ability['skill']
            if ((Test-Dict $skill) -and $skill['name']) { $skill = [string]$skill['name'] }
            $ability['skill'] = $skill

            $bonuses = [System.Collections.Generic.List[object]]::new()
            foreach ($bonus in @($ability['bonuses'])) {
                if ((Test-Dict $bonus) -and $bonus['name']) { $bonuses.Add([string]$bonus['name']) }
                elseif ($null -ne $bonus -and $bonus -ne '') { $bonuses.Add($bonus) }
            }
            $ability['bonuses'] = @($bonuses)

            $universal = [System.Collections.Generic.List[object]]::new()
            foreach ($bonus in @($ability['universalBonuses'])) {
                if ((Test-Dict $bonus) -and $bonus['name']) { $universal.Add([string]$bonus['name']) }
                elseif ($null -ne $bonus -and $bonus -ne '') { $universal.Add($bonus) }
            }
            $ability['universalBonuses'] = @($universal)

            $abilities.Add($ability)
        }
        $sys['abilities'] = @($abilities)
    }

    # Roll tables: drop Foundry result bookkeeping and keep only the shape the
    # app needs. documentUuid is converted to a plain catalog id where present.
    if ($type -eq 'rollTable') {
        $cleanResults = [System.Collections.Generic.List[object]]::new()
        foreach ($result in @($out['results'])) {
            if (-not (Test-Dict $result)) { continue }

            $description = $result['description']
            if (Test-Dict $description) { $description = $description['value'] }

            $clean = [ordered]@{
                range = @($result['range'])
                weight = $result['weight']
                type = $result['type']
            }
            if (-not [string]::IsNullOrWhiteSpace([string]$description)) {
                $clean['description'] = [string]$description
            }
            if ($result['name']) { $clean['name'] = [string]$result['name'] }

            $uuid = [string]$result['documentUuid']
            if ($uuid) {
                $target = ($uuid -split '\.')[-1]
                if ($target) { $clean['documentId'] = $target }
            }
            $cleanResults.Add($clean)
        }
        $out['results'] = @($cleanResults)
        if ($out.Contains('img')) { $out.Remove('img') }
        if ($out.Contains('displayRoll')) { $out.Remove('displayRoll') }
        if ($out.Contains('replacement')) { $out.Remove('replacement') }
    }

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
$idMap = @{}
$script:InstallMap = @{}
$script:InstallChildren = @{}
$script:InstallChildSets = @{}

function Merge-SourceRefs {
    param($Existing, $Incoming)

    $sysE = $Existing.system
    $sysI = $Incoming['system']
    if (-not (Test-Dict $sysE)) { return }

    $merged = [System.Collections.Generic.List[object]]::new()
    $seen = @{}
    foreach ($ref in (@($sysE['sources']) + @($sysI['sources']))) {
        if (-not (Test-Dict $ref) -or -not $ref['book']) { continue }
        $book = Get-CanonicalBook -Book ([string]$ref['book'])
        $page = $ref['page']
        $key = "$book|$page"
        if ($seen.ContainsKey($key)) { continue }
        $seen[$key] = $true
        $merged.Add([ordered]@{ book = $book; page = $page })
    }

    if ($merged.Count -eq 0) { return }

    $sysE['sources'] = @($merged)
    $codes = [System.Collections.Generic.List[string]]::new()
    foreach ($ref in $merged) {
        $code = Get-SourceCode -Book ([string]$ref['book'])
        if ($code -and -not $codes.Contains($code)) { $codes.Add($code) }
    }

    $Existing.sourceBook = [string]$merged[0]['book']
    $Existing.sourceCode = if ($codes.Count -gt 0) { $codes[0] } else { $null }
    $Existing.sourceCodes = @($codes)
}

foreach ($setDir in $setDirs) {
    $packRoot = Join-Path $setDir.FullName 'packs'
    $files = Get-ChildItem $packRoot -Recurse -File -Filter *.yaml
    Write-Host "[$($setDir.Name)] $($files.Count) YAML files" -ForegroundColor Cyan

    foreach ($f in $files) {
        try {
            $raw = ConvertFrom-Yaml -Yaml (Get-Content -Raw -LiteralPath $f.FullName -Encoding UTF8) -Ordered
            if (-not (Test-Dict $raw)) { continue }

            # Folder documents are not items, even when Foundry types them as
            # RollTable. They used to inflate the roll-table count by 8.
            if ([string]$raw['_key'] -like '!folders!*') { continue }

            # Embedded install-tree children use instance IDs. Remember the
            # canonical compendium ID so installedItems.list can be rewritten.
            $tree = $null
            $flags = $raw['flags']
            if (Test-Dict $flags) {
                $coreFlags = $flags['cyberpunk-red-core']
                if (Test-Dict $coreFlags) { $tree = $coreFlags['cprInstallTree'] }
            }
            foreach ($child in @($tree)) {
                if (-not (Test-Dict $child)) { continue }
                $childId = [string]$child['_id']
                if (-not $childId) { continue }
                $canonical = $childId
                $stats = $child['_stats']
                if ((Test-Dict $stats) -and $stats['compendiumSource']) {
                    $target = ([string]$stats['compendiumSource'] -split '\.')[-1]
                    if ($target) { $canonical = $target }
                }
                $script:InstallMap[$childId] = $canonical
                $script:InstallChildren[$childId] = $child
                $script:InstallChildSets[$childId] = $setDir.Name
            }

            $type = Get-ItemType -Raw $raw -FolderName $f.Directory.Name
            $clean = ConvertTo-CleanItem -Raw $raw -FallbackType $type -SetName $setDir.Name

            # Drop Foundry-only / non-character content.
            if (@('macro', 'script', 'scene', 'Item') -contains $clean['type']) { continue }

            # A roll table with no descriptions, names, or document links is a
            # template (e.g. "DV Generic"), not usable content.
            if ($clean['type'] -eq 'rollTable') {
                $usable = @($clean['results'] | Where-Object {
                    $_ -and ($_['description'] -or $_['name'] -or $_['documentId'])
                })
                if ($usable.Count -eq 0) { continue }
            }

            $id = [string]$clean['id']
            $key = "$($clean['type'])|$($clean['name'])|$($clean['sourceCode'])"

            if ($id -and $seenIds.Contains($id)) {
                $existing = $idMap[$id]
                if ($existing -and $existing.type -eq $clean['type'] -and $existing.name -eq $clean['name']) {
                    # Same item reprinted in another book: keep every source
                    # instead of silently discarding the reprint.
                    Merge-SourceRefs -Existing $existing -Incoming $clean
                    continue
                }

                # Genuine ID collision with a different item (e.g. Bulletproof
                # Glass vs Bulletproof Enclosure). Keep both under a stable ID.
                $id = "$id-$(Get-StableHash -Text "$($clean['type'])|$($clean['name'])|$id")"
                $clean['id'] = $id
            }

            if (-not $seenKeys.Add($key)) { continue }
            if ($id) { [void]$seenIds.Add($id) }

            $obj = [pscustomobject]$clean
            $items.Add($obj)
            if ($id) { $idMap[$id] = $obj }
        }
        catch {
            $errors.Add([pscustomobject]@{
                file  = $f.FullName
                error = $_.Exception.Message
                stack = $_.ScriptStackTrace
            })
        }
    }
}

# Rewrite installedItems.list from instance IDs to catalog IDs. Some children
# exist only inside a parent's install tree, so promote those to real catalog
# entries first instead of dropping the link.
$knownIds = [System.Collections.Generic.HashSet[string]]::new()
foreach ($it in $items) { if ($it.id) { [void]$knownIds.Add([string]$it.id) } }

$installChildrenAdded = 0
foreach ($entry in $script:InstallMap.GetEnumerator()) {
    $instanceId = [string]$entry.Key
    $targetId = [string]$entry.Value
    if (-not $targetId) { $targetId = $instanceId }
    if ($knownIds.Contains($targetId)) { continue }
    if (-not $script:InstallChildren.ContainsKey($instanceId)) { continue }

    $childRaw = $script:InstallChildren[$instanceId]
    $childType = [string]$childRaw['type']
    if (-not $childType) { $childType = 'cyberware' }
    $cleanChild = ConvertTo-CleanItem -Raw $childRaw -FallbackType $childType -SetName $script:InstallChildSets[$instanceId]
    if (@('macro', 'script', 'scene', 'Item') -contains $cleanChild['type']) { continue }

    $cleanChild['id'] = $targetId
    $items.Add([pscustomobject]$cleanChild)
    [void]$knownIds.Add($targetId)
    $installChildrenAdded++
}

$danglingInstalls = 0
foreach ($it in $items) {
    if (-not (Test-Dict $it.system)) { continue }
    $installed = $it.system['installedItems']
    if (-not (Test-Dict $installed)) { continue }
    $list = @($installed['list'])
    if ($list.Count -eq 0) { continue }

    $resolved = [System.Collections.Generic.List[string]]::new()
    foreach ($ref in $list) {
        if (-not $ref) { continue }
        $target = [string]$ref
        # Only translate instance IDs. A ref that is already a real catalog id
        # wins even if it also appears as an install-tree key.
        if (-not $knownIds.Contains($target) -and $script:InstallMap.ContainsKey($target)) {
            $target = [string]$script:InstallMap[$target]
        }
        if ($knownIds.Contains($target)) {
            if (-not $resolved.Contains($target)) { $resolved.Add($target) }
        }
        else {
            $danglingInstalls++
        }
    }
    $installed['list'] = @($resolved)
}

# Validate roll-table document links after the full catalog is known.
$danglingDocuments = 0
foreach ($it in $items) {
    if ($it.type -ne 'rollTable') { continue }
    foreach ($result in @($it.results)) {
        if (-not (Test-Dict $result) -or -not $result['documentId']) { continue }
        if (-not $knownIds.Contains([string]$result['documentId'])) {
            $result.Remove('documentId')
            $danglingDocuments++
        }
    }
}

if (Test-Path $OutDir) { Remove-Item $OutDir -Recurse -Force }
New-Item -ItemType Directory -Force -Path (Join-Path $OutDir 'by-type') | Out-Null

Write-JsonFile -Path (Join-Path $OutDir 'items.json') -Value $items -Depth 40 -Compress

$byType = $items | Group-Object { $_.type }
foreach ($g in $byType) {
    Write-JsonFile -Path (Join-Path $OutDir ('by-type\' + $g.Name + '.json')) -Value $g.Group -Depth 40 -Compress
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
Write-JsonFile -Path (Join-Path $OutDir 'roles.json') -Value $roles -Depth 15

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
Write-JsonFile -Path (Join-Path $OutDir 'book-codes.json') -Value $legend -Depth 5

$untagged = @($items | Where-Object { -not $_.sourceCode }).Count

$manifest = [pscustomobject]@{
    generatedAt     = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
    sources         = @(
        'https://gitlab.com/cyberpunk-red-team/fvtt-cyberpunk-red-core'
        'https://gitlab.com/cyberpunk-red-team/fvtt-cyberpunk-red-dlc'
    )
    sourceLicense   = 'GPL-3.0 (code); game content (c) R. Talsorian Games, used under the Homebrew Content Policy'
    includesProse   = [bool]$IncludeDescriptions
    totalItems      = $items.Count
    taggedItems     = $items.Count - $untagged
    untaggedItems   = $untagged
    countsByType    = @($byType | Sort-Object Count -Descending | ForEach-Object { [pscustomobject]@{ type = $_.Name; count = $_.Count } })
    countsByBook    = @($legend | Sort-Object { $_.count } -Descending | ForEach-Object { [pscustomobject]@{ code = $_.code; book = $_.book; count = $_.count; appearsIn = $_.appearsIn } })
    danglingInstalls = $danglingInstalls
    danglingDocuments = $danglingDocuments
    installChildrenAdded = $installChildrenAdded
    autoCodedBooks  = @($script:AutoCodes.Keys)
    parseErrors     = $errors.Count
}
Write-JsonFile -Path (Join-Path $OutDir 'manifest.json') -Value $manifest -Depth 10

Write-Host "`nWrote $($items.Count) items to $OutDir" -ForegroundColor Green
foreach ($g in ($byType | Sort-Object Count -Descending)) {
    Write-Host ("  {0,5}  {1}" -f $g.Count, $g.Name)
}
Write-Host ("Books: {0} | codes: {1} | auto-coded: {2}" -f $byCode.Count, $legend.Count, $script:AutoCodes.Count)

if ($errors.Count -gt 0) {
    Write-JsonFile -Path (Join-Path $OutDir 'parse-errors.json') -Value $errors -Depth 5
    Write-Warning "$($errors.Count) file(s) failed to parse. Details: $(Join-Path $OutDir 'parse-errors.json')"
    Write-Host "First errors:" -ForegroundColor Yellow
    $errors | Select-Object -First 5 | ForEach-Object {
        Write-Host ("  {0}`n    {1}" -f (Split-Path $_.file -Leaf), $_.error)
    }
}
