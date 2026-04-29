# PowerShell script to add pmi-overrides.css to all index.html files
# Run from the project root directory

$excludePatterns = @("preview", "components")
$cssLine = '  <link rel="stylesheet" href="/assets/pmi-overrides.css" />'

# Find all index.html files
$files = Get-ChildItem -Path . -Recurse -Filter "index.html" | 
    Where-Object { 
        $fullPath = $_.FullName
        $shouldExclude = $false
        foreach ($pattern in $excludePatterns) {
            if ($fullPath -like "*$pattern*") {
                $shouldExclude = $true
                break
            }
        }
        -not $shouldExclude
    }

Write-Host "Found $($files.Count) index.html files to process" -ForegroundColor Cyan

$updatedCount = 0
$skippedCount = 0

foreach ($file in $files) {
    $content = Get-Content -Path $file.FullName -Raw
    
    # Check if already has pmi-overrides.css
    if ($content -match '/assets/pmi-overrides\.css') {
        Write-Host "Skipping (already has pmi-overrides.css): $($file.FullName)" -ForegroundColor Yellow
        $skippedCount++
        continue
    }
    
    # Find the closing </head> tag
    if ($content -match '</head>') {
        # Insert CSS line before </head>
        $newContent = $content -replace '</head>', "$cssLine`n</head>"
        
        Set-Content -Path $file.FullName -Value $newContent -NoNewline
        Write-Host "Updated: $($file.FullName)" -ForegroundColor Green
        $updatedCount++
    } else {
        Write-Host "Warning: No </head> tag found in: $($file.FullName)" -ForegroundColor Red
    }
}

Write-Host "`nSummary:" -ForegroundColor Cyan
Write-Host "  Updated: $updatedCount files" -ForegroundColor Green
Write-Host "  Skipped: $skippedCount files (already had pmi-overrides.css)" -ForegroundColor Yellow
Write-Host "  Total processed: $($files.Count) files" -ForegroundColor White