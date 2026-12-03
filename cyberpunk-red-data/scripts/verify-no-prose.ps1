<#
.SYNOPSIS
    CI gate: fails if rulebook prose is present in the converted dataset.

.DESCRIPTION
    RTG's Homebrew Content Policy allows an app to auto-populate stats and
    SUMMARIES, but not to reproduce book text. convert-packs.ps1 strips
    description blocks by default; this check makes sure a build (or a future
    data source) did not reintroduce them.

    Flags:
      * a non-table `description` longer than 60 characters
      * any non-table string longer than -MaxLength characters (default 400)
      * any roll-table string longer than -TableMaxLength (default 600).
        Tables (lifepath, encounters, DV charts, critical injuries) are
        explicitly allowed by the policy, so they get a wider limit instead
        of a blanket skip.

.PARAMETER DataFile
    items.json to check. Defaults to ../data/cpr/items.json.

.PARAMETER MaxLength
    Longest allowed free-text string outside tables. Defaults to 400.

.PARAMETER TableMaxLength
    Longest allowed string inside a roll table. Defaults to 600.

.EXAMPLE
    ./verify-no-prose.ps1
    ./verify-no-prose.ps1 -MaxLength 600
#>
[CmdletBinding()]
param(
    [string]$DataFile,
    [int]$MaxLength = 400,
    [int]$TableMaxLength = 600
)

$ErrorActionPreference = 'Stop'

# Windows PowerShell 5.1 does not populate $PSScriptRoot during parameter
# binding, so resolve the default here.
if (-not $DataFile) {
    $DataFile = Join-Path $PSScriptRoot '..\data\cpr\items.json'
}

if (-not (Test-Path $DataFile)) { throw "Dataset not found: $DataFile" }

$items = Get-Content -LiteralPath $DataFile -Raw -Encoding UTF8 | ConvertFrom-Json
$offenders = [System.Collections.Generic.List[object]]::new()

function Add-Offender {
    param([string]$ItemName, [string]$Path, [string]$Kind, [int]$Chars, [string]$Text)
    $offenders.Add([pscustomobject]@{
        item  = $ItemName
        path  = $Path
        kind  = $Kind
        chars = $Chars
        text  = $Text.Substring(0, [Math]::Min(90, $Text.Length))
    })
}

function Test-Node {
    param(
        $Node,
        [string]$Path,
        [string]$ItemName,
        [bool]$InTable
    )

    if ($null -eq $Node) { return }

    if ($Node -is [string]) {
        $limit = if ($InTable) { $TableMaxLength } else { $MaxLength }
        if ($Node.Trim().Length -gt $limit) {
            Add-Offender -ItemName $ItemName -Path $Path -Kind 'long-string' -Chars $Node.Trim().Length -Text $Node.Trim()
        }
        return
    }

    if ($Node -is [System.Collections.IEnumerable] -and $Node -isnot [string]) {
        $i = 0
        foreach ($child in $Node) {
            Test-Node -Node $child -Path "$Path[$i]" -ItemName $ItemName -InTable $InTable
            $i++
        }
        return
    }

    if ($Node -is [pscustomobject]) {
        foreach ($p in $Node.PSObject.Properties) {
            $childPath = if ($Path) { "$Path.$($p.Name)" } else { $p.Name }

            if ($p.Name -eq 'description') {
                $val = $p.Value
                $text = if ($val -is [string]) { $val } elseif ($val.value) { [string]$val.value } else { '' }
                $trimmed = $text.Trim()

                if ($InTable) {
                    if ($trimmed.Length -gt $TableMaxLength) {
                        Add-Offender -ItemName $ItemName -Path $childPath -Kind 'table-description' -Chars $trimmed.Length -Text $trimmed
                    }
                }
                elseif ($trimmed.Length -gt 60) {
                    # Short descriptions are mechanical labels/DV numbers
                    # ("22", "Broken Arm"). Sentence-length text is prose.
                    Add-Offender -ItemName $ItemName -Path $childPath -Kind 'description' -Chars $trimmed.Length -Text $trimmed
                }
            }

            Test-Node -Node $p.Value -Path $childPath -ItemName $ItemName -InTable $InTable
        }
    }
}

$tableCount = 0
foreach ($item in $items) {
    $isTable = $item.type -eq 'rollTable'
    if ($isTable) { $tableCount++ }
    $name = if ($item.name) { $item.name } else { $item.id }
    Test-Node -Node $item -Path '' -ItemName $name -InTable $isTable
}

if ($offenders.Count -eq 0) {
    Write-Host "PASS: no reproduced prose found in $([IO.Path]::GetFileName($DataFile)) ($($items.Count) items, $tableCount tables)." -ForegroundColor Green
    exit 0
}

Write-Host "FAIL: $($offenders.Count) prose field(s) found." -ForegroundColor Red
$offenders | Select-Object -First 20 | Format-Table -AutoSize
exit 1
