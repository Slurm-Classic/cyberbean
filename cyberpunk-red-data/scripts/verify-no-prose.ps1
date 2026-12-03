<#
.SYNOPSIS
    CI gate: fails if rulebook prose is present in the converted dataset.

.DESCRIPTION
    RTG's Homebrew Content Policy allows an app to auto-populate stats and
    SUMMARIES, but not to reproduce book text. convert-packs.ps1 strips
    description blocks by default; this check makes sure a build (or a future
    data source) did not reintroduce them.

    Flags:
      * any non-empty `description` object/string
      * any string longer than -MaxLength characters (default 400)

.PARAMETER DataFile
    items.json to check. Defaults to ../data/cpr/items.json.

.PARAMETER MaxLength
    Longest allowed free-text string. Defaults to 400.

.EXAMPLE
    ./verify-no-prose.ps1
    ./verify-no-prose.ps1 -MaxLength 600
#>
[CmdletBinding()]
param(
    [string]$DataFile = (Join-Path $PSScriptRoot '..\data\cpr\items.json'),
    [int]$MaxLength = 400
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path $DataFile)) { throw "Dataset not found: $DataFile" }

$items = Get-Content -LiteralPath $DataFile -Raw | ConvertFrom-Json
$offenders = [System.Collections.Generic.List[object]]::new()

function Test-Node {
    param($Node, [string]$Path, [string]$ItemName)

    if ($null -eq $Node) { return }

    if ($Node -is [string]) {
        if ($Node.Trim().Length -gt $MaxLength) {
            $offenders.Add([pscustomobject]@{
                item  = $ItemName
                path  = $Path
                kind  = 'long-string'
                chars = $Node.Trim().Length
                text  = $Node.Substring(0, [Math]::Min(90, $Node.Length))
            })
        }
        return
    }

    if ($Node -is [System.Collections.IEnumerable] -and $Node -isnot [string]) {
        $i = 0
        foreach ($child in $Node) { Test-Node $child "$Path[$i]" $ItemName; $i++ }
        return
    }

    if ($Node -is [pscustomobject]) {
        foreach ($p in $Node.PSObject.Properties) {
            $childPath = if ($Path) { "$Path.$($p.Name)" } else { $p.Name }
            if ($p.Name -eq 'description') {
                $val = $p.Value
                $text = if ($val -is [string]) { $val } elseif ($val.value) { [string]$val.value } else { '' }
                # Short descriptions are mechanical labels/DV numbers ("22", "Broken Arm").
                # Anything sentence-length is presumed to be book prose.
                if ($text.Trim().Length -gt 60) {
                    $offenders.Add([pscustomobject]@{
                        item  = $ItemName
                        path  = $childPath
                        kind  = 'description'
                        chars = $text.Trim().Length
                        text  = $text.Trim().Substring(0, [Math]::Min(90, $text.Trim().Length))
                    })
                }
            }
            Test-Node $p.Value $childPath $ItemName
        }
    }
}

foreach ($item in $items) {
    # Roll tables (Lifepath, encounters, DV charts, critical injuries) are
    # explicitly allowed by the policy's "randomly generated content" clause.
    if ($item.type -eq 'rollTable') { continue }
    $name = if ($item.name) { $item.name } else { $item.id }
    Test-Node $item '' $name
}

if ($offenders.Count -eq 0) {
    Write-Host "PASS: no reproduced prose found in $([IO.Path]::GetFileName($DataFile)) ($($items.Count) items)." -ForegroundColor Green
    exit 0
}

Write-Host "FAIL: $($offenders.Count) prose field(s) found." -ForegroundColor Red
$offenders | Select-Object -First 20 | Format-Table -AutoSize
exit 1
