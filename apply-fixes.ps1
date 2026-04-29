# PowerShell script to apply dropdown nuclear JS to all index.html files
# Run this from the project root directory

$projectRoot = "d:\pmi project\test"
$jsScript = '  <script src="/assets/dropdown-nuclear.js" defer></script>'

# Find all index.html files (excluding preview/ and components/)
$files = Get-ChildItem -Path $projectRoot -Recurse -Filter "index.html" | 
    Where-Object { 
        $_.FullName -notmatch "\\preview\\" -and 
        $_.FullName -notmatch "\\components\\" -and
        $_.FullName -notmatch "\\node_modules\\"  # Also exclude node_modules
    }

Write-Host "Found $($files.Count) index.html files to update" -ForegroundColor Green

$updatedCount = 0
$skippedCount = 0

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    
    # Check if already has dropdown-nuclear.js
    if ($content -match "dropdown-nuclear\.js") {
        Write-Host "Skipping $($file.FullName) - already has dropdown-nuclear.js" -ForegroundColor Yellow
        $skippedCount++
        continue
    }
    
    # Try to insert after dropdown-fix.css
    if ($content -match "(<link rel=`"stylesheet`" href=`"/assets/dropdown-fix\.css`">)") {
        $newContent = $content -replace "(<link rel=`"stylesheet`" href=`"/assets/dropdown-fix\.css`">)", "`$1`n$jsScript"
        
        # Write back
        Set-Content -Path $file.FullName -Value $newContent -Encoding UTF8
        Write-Host "Updated $($file.FullName) (added after dropdown-fix.css)" -ForegroundColor Green
        $updatedCount++
    } 
    # Try to insert after pmi-overrides.css
    elseif ($content -match "(<link rel=`"stylesheet`" href=`"/assets/pmi-overrides\.css`">)") {
        $newContent = $content -replace "(<link rel=`"stylesheet`" href=`"/assets/pmi-overrides\.css`">)", "`$1`n$jsScript"
        
        # Write back
        Set-Content -Path $file.FullName -Value $newContent -Encoding UTF8
        Write-Host "Updated $($file.FullName) (added after pmi-overrides.css)" -ForegroundColor Green
        $updatedCount++
    }
    # Try to insert before </head>
    elseif ($content -match "(</head>)") {
        $newContent = $content -replace "(</head>)", "$jsScript`n`$1"
        
        # Write back
        Set-Content -Path $file.FullName -Value $newContent -Encoding UTF8
        Write-Host "Updated $($file.FullName) (inserted before </head>)" -ForegroundColor Green
        $updatedCount++
    } else {
        Write-Host "Could not find insertion point in $($file.FullName)" -ForegroundColor Red
    }
}

Write-Host "`nSummary:" -ForegroundColor Cyan
Write-Host "  Updated: $updatedCount files" -ForegroundColor Green
Write-Host "  Skipped: $skippedCount files (already had dropdown-nuclear.js)" -ForegroundColor Yellow
Write-Host "  Total: $($files.Count) files processed" -ForegroundColor White