$ErrorActionPreference = "Stop"

$root = "C:\Users\97798\Developer\RxCart"
$output = Join-Path $root "rxcart-manual-testing-inspection.txt"

if (-not (Test-Path $root)) {
    throw "RxCart project not found at $root"
}

Set-Location $root

$lines = [System.Collections.Generic.List[string]]::new()

function Add-Section {
    param([string]$Title)

    $lines.Add("")
    $lines.Add("=" * 80)
    $lines.Add($Title)
    $lines.Add("=" * 80)
}

function Add-FileContent {
    param(
        [string]$Path,
        [int]$MaximumLines = 250
    )

    if (Test-Path $Path) {
        $relative = Resolve-Path -Relative $Path
        $lines.Add("")
        $lines.Add("--- FILE: $relative ---")

        $content = Get-Content $Path -ErrorAction SilentlyContinue |
            Select-Object -First $MaximumLines

        foreach ($line in $content) {
            # Remove likely secrets before writing the inspection output.
            $sanitised = $line `
                -replace '(?i)(password\s*[:=]\s*)["''][^"'']+["'']', '$1"[REDACTED]"' `
                -replace '(?i)(secret\s*[:=]\s*)["''][^"'']+["'']', '$1"[REDACTED]"' `
                -replace '(?i)(token\s*[:=]\s*)["''][^"'']+["'']', '$1"[REDACTED]"' `
                -replace '(?i)(api[_-]?key\s*[:=]\s*)["''][^"'']+["'']', '$1"[REDACTED]"'

            $lines.Add($sanitised)
        }
    }
}

Add-Section "RXCART MANUAL TESTING INSPECTION"
$lines.Add("Generated: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')")
$lines.Add("Project root: $root")

Add-Section "TOP-LEVEL STRUCTURE"

Get-ChildItem $root -Force |
    Sort-Object PSIsContainer -Descending, Name |
    ForEach-Object {
        $type = if ($_.PSIsContainer) { "DIR " } else { "FILE" }
        $lines.Add("$type`t$($_.Name)")
    }

Add-Section "PACKAGE FILES"

$packageFiles = @(
    Join-Path $root "package.json"
    Join-Path $root "backend\package.json"
    Join-Path $root "frontend\package.json"
)

foreach ($file in $packageFiles) {
    Add-FileContent -Path $file -MaximumLines 300
}

Add-Section "AUTHENTICATION, USER, ROLE AND SESSION FILES"

$interestingPatterns = @(
    "*auth*",
    "*user*",
    "*role*",
    "*session*",
    "*mfa*",
    "*totp*",
    "*captcha*",
    "*login*",
    "*password*",
    "*seed*",
    "*bootstrap*",
    "*test*account*"
)

$interestingFiles = foreach ($pattern in $interestingPatterns) {
    Get-ChildItem $root -Recurse -File -Filter $pattern -ErrorAction SilentlyContinue |
        Where-Object {
            $_.FullName -notmatch "\\node_modules\\" -and
            $_.FullName -notmatch "\\.next\\" -and
            $_.FullName -notmatch "\\dist\\" -and
            $_.FullName -notmatch "\\coverage\\" -and
            $_.FullName -notmatch "\\.git\\"
        }
}

$interestingFiles |
    Sort-Object FullName -Unique |
    ForEach-Object {
        $lines.Add((Resolve-Path -Relative $_.FullName))
    }

Add-Section "ROUTES AND ENDPOINT REFERENCES"

$routeFiles = Get-ChildItem $root -Recurse -File -ErrorAction SilentlyContinue |
    Where-Object {
        $_.FullName -notmatch "\\node_modules\\" -and
        $_.FullName -notmatch "\\.next\\" -and
        $_.FullName -notmatch "\\dist\\" -and
        $_.FullName -notmatch "\\coverage\\" -and
        $_.Extension -in ".ts", ".tsx", ".js", ".jsx"
    }

$routeMatches = $routeFiles |
    Select-String -Pattern `
        'router\.(get|post|put|patch|delete)', `
        'app\.(get|post|put|patch|delete)', `
        '/api/', `
        'login', `
        'captcha', `
        'mfa', `
        'forgot-password', `
        'reset-password' `
        -CaseSensitive:$false `
        -ErrorAction SilentlyContinue

$routeMatches |
    Select-Object -First 500 |
    ForEach-Object {
        $relative = Resolve-Path -Relative $_.Path
        $lines.Add("$relative`:$($_.LineNumber): $($_.Line.Trim())")
    }

Add-Section "MODELS AND SCHEMAS"

$modelFiles = Get-ChildItem $root -Recurse -File -ErrorAction SilentlyContinue |
    Where-Object {
        $_.FullName -notmatch "\\node_modules\\" -and
        $_.FullName -notmatch "\\.next\\" -and
        $_.FullName -notmatch "\\dist\\" -and
        (
            $_.FullName -match "\\models?\\" -or
            $_.Name -match "\.model\." -or
            $_.Name -match "\.schema\."
        )
    }

$modelFiles |
    Sort-Object FullName |
    ForEach-Object {
        $lines.Add((Resolve-Path -Relative $_.FullName))
    }

Add-Section "DATABASE AND SEED REFERENCES"

$dbMatches = $routeFiles |
    Select-String -Pattern `
        'mongoose.connect', `
        'mongodb', `
        'seed', `
        'deleteMany', `
        'insertMany', `
        'create\(', `
        'role', `
        'pharmacist', `
        'customer', `
        'admin' `
        -CaseSensitive:$false `
        -ErrorAction SilentlyContinue

$dbMatches |
    Select-Object -First 500 |
    ForEach-Object {
        $relative = Resolve-Path -Relative $_.Path
        $lines.Add("$relative`:$($_.LineNumber): $($_.Line.Trim())")
    }

Add-Section "ENVIRONMENT VARIABLE NAMES"

$envFiles = Get-ChildItem $root -Recurse -File -ErrorAction SilentlyContinue |
    Where-Object {
        $_.Name -match '^\.env(\..+)?$' -and
        $_.FullName -notmatch "\\node_modules\\"
    }

foreach ($envFile in $envFiles) {
    $lines.Add("")
    $lines.Add("--- ENV FILE: $(Resolve-Path -Relative $envFile.FullName) ---")

    Get-Content $envFile.FullName -ErrorAction SilentlyContinue |
        ForEach-Object {
            if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=') {
                $lines.Add("$($matches[1])=[REDACTED]")
            }
        }
}

Add-Section "TEST AND DEVELOPMENT COMMAND REFERENCES"

$commandMatches = Get-ChildItem $root -Recurse -File -ErrorAction SilentlyContinue |
    Where-Object {
        $_.FullName -notmatch "\\node_modules\\" -and
        $_.FullName -notmatch "\\.next\\" -and
        $_.FullName -notmatch "\\dist\\" -and
        $_.Extension -in ".json", ".ps1", ".ts", ".js", ".md"
    } |
    Select-String -Pattern `
        'npm run dev', `
        'manual-test', `
        'seed', `
        'reset', `
        'test account', `
        'bootstrap' `
        -CaseSensitive:$false `
        -ErrorAction SilentlyContinue

$commandMatches |
    Select-Object -First 300 |
    ForEach-Object {
        $relative = Resolve-Path -Relative $_.Path
        $lines.Add("$relative`:$($_.LineNumber): $($_.Line.Trim())")
    }

Add-Section "SELECTED SOURCE FILE CONTENT"

$selectedFiles = $interestingFiles |
    Sort-Object FullName -Unique |
    Where-Object {
        $_.Extension -in ".ts", ".tsx", ".js", ".jsx", ".json" -and
        (
            $_.Name -match 'auth|user|role|session|captcha|mfa|seed|bootstrap' -or
            $_.FullName -match '\\models?\\'
        )
    } |
    Select-Object -First 30

foreach ($file in $selectedFiles) {
    Add-FileContent -Path $file.FullName -MaximumLines 220
}

$lines | Set-Content -Path $output -Encoding UTF8

Write-Host ""
Write-Host "Inspection completed." -ForegroundColor Green
Write-Host "Output file:" -ForegroundColor Cyan
Write-Host $output