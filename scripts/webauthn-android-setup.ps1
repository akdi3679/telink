# scripts/webauthn-android-setup.ps1
# Extracts the android:apk-key-hash origin from the debug signing cert.
# Run AFTER the first `flutter build apk` / `flutter run -d <android>`.

$ks = "$env:USERPROFILE\.android\debug.keystore"
if (-not (Test-Path $ks)) {
    Write-Host "Debug keystore not found at $ks" -ForegroundColor Yellow
    Write-Host "Run: flutter run -d android  (or flutter build apk), then re-run." -ForegroundColor Yellow
    exit 1
}

try { $out = & keytool -list -v -keystore $ks -alias androiddebugkey -storepass android -keypass android 2>&1 }
catch { Write-Host "keytool failed: $_" -ForegroundColor Red; exit 1 }

$shaLine = $out | Select-String -Pattern 'SHA256:' | Select-Object -First 1
if (-not $shaLine) { Write-Host "No SHA256 line found" -ForegroundColor Red; exit 1 }

$hex = ($shaLine.ToString() -replace '.*SHA256:\s*', '').Trim() -replace ':', ''
$bytes = [byte[]]::new($hex.Length / 2)
for ($i = 0; $i -lt $bytes.Length; $i++) { $bytes[$i] = [Convert]::ToByte($hex.Substring($i * 2, 2), 16) }
$b64 = [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+','-').Replace('/','_')
$origin = "android:apk-key-hash:$b64"

Write-Host ""
Write-Host "Add to telink_api\.env (replace any existing WEBAUTHN_ORIGIN_EXTRA):" -ForegroundColor Cyan
Write-Host ""
Write-Host "WEBAUTHN_ORIGIN_EXTRA=$origin" -ForegroundColor Green
Write-Host ""
Write-Host "Then restart the API." -ForegroundColor Cyan