[CmdletBinding()]
param(
    [string]$DitaPath,
    [string]$OutputDirectory = 'build/local-site',
    [switch]$Pdf
)

$ErrorActionPreference = 'Stop'
$repoDir = Split-Path -Parent $PSScriptRoot
$requestedOutput = if ([System.IO.Path]::IsPathRooted($OutputDirectory)) {
    $OutputDirectory
} else {
    Join-Path $repoDir $OutputDirectory
}
$outputPath = [System.IO.Path]::GetFullPath($requestedOutput)
$buildPrefix = (Join-Path $repoDir 'build') + [System.IO.Path]::DirectorySeparatorChar
if (-not $outputPath.StartsWith($buildPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw 'Choose an output directory inside this repository''s build folder.'
}

if (-not $DitaPath) {
    $available = Get-Command dita, dita.bat -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($available) { $DitaPath = $available.Source }
    if (-not $DitaPath) {
        $installations = Get-ChildItem -LiteralPath $env:ProgramFiles -Directory -Filter 'Oxygen XML Editor*' |
            Sort-Object Name -Descending
        foreach ($installation in $installations) {
            $candidate = Join-Path $installation.FullName 'frameworks/dita/DITA-OT/bin/dita.bat'
            if (Test-Path -LiteralPath $candidate) { $DitaPath = $candidate; break }
        }
    }
}
if (-not $DitaPath -or -not (Test-Path -LiteralPath $DitaPath)) {
    throw 'DITA-OT was not found. Supply -DitaPath with the full path to dita.bat or dita.'
}
$DitaPath = (Resolve-Path -LiteralPath $DitaPath).Path
$python = (Get-Command python -ErrorAction Stop).Source
$previousJava = $env:JAVA_HOME
$previousPath = $env:PATH

function Invoke-Checked {
    param([string]$Executable, [string[]]$Arguments)
    & $Executable @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Command failed with exit code ${LASTEXITCODE}: $Executable" }
}

Push-Location -LiteralPath $repoDir
try {
    $toolkit = Split-Path -Parent (Split-Path -Parent $DitaPath)
    $bundledJava = [System.IO.Path]::GetFullPath((Join-Path $toolkit '../../../jre'))
    if (Test-Path -LiteralPath (Join-Path $bundledJava 'bin/java.exe')) {
        $env:JAVA_HOME = $bundledJava
        $env:PATH = (Join-Path $bundledJava 'bin') + ';' + $env:PATH
    }
    Invoke-Checked $python @('scripts/check_docs.py')
    Invoke-Checked $DitaPath @(
        '-i', 'maps/zhiya-guochuan-agent.ditamap', '-f', 'html5', '-o', $outputPath,
        '--filter=ditaval/customer-release.ditaval', '--outer.control=quiet'
    )
    $exampleOutput = Join-Path $outputPath 'examples/review-assistant'
    Invoke-Checked $DitaPath @(
        '-i', 'examples/review-assistant/agent.ditamap', '-f', 'html5', '-o', $exampleOutput,
        '--outer.control=quiet'
    )
    Invoke-Checked $python @(
        'scripts/prepare_site.py', $exampleOutput, '--no-pdf',
        '--parent', '../../index.html', '--link', 'github'
    )
    $siteLinks = @('--desktop', '--link', 'case', '--link', 'github')
    if ($Pdf) {
        Invoke-Checked $DitaPath @(
            '-i', 'maps/zhiya-guochuan-agent.ditamap', '-f', 'pdf-css-html5',
            '-o', (Join-Path $outputPath 'pdf'), '--args.output.base=zhiya-guochuan-agent',
            "--args.css=$(Join-Path $repoDir 'styles/zh-cn-pdf.css')",
            '--filter=ditaval/customer-release.ditaval', '--outer.control=quiet'
        )
        Invoke-Checked $python (@('scripts/prepare_site.py', $outputPath) + $siteLinks)
    } else {
        Invoke-Checked $python (@('scripts/prepare_site.py', $outputPath, '--no-pdf') + $siteLinks)
    }
    Invoke-Checked $python @('scripts/prepare_site.py', $outputPath, '--check')
    Write-Host "Open: $(Join-Path $outputPath 'index.html')"
} finally {
    Pop-Location
    $env:JAVA_HOME = $previousJava
    $env:PATH = $previousPath
}
