# Run once on your Windows PC, not inside the repository CI.
$ErrorActionPreference = 'Stop'
$repo = 'Frica01/road-fury-xi'
Get-Command gh,keytool -ErrorAction Stop | Out-Null
gh auth status
if ($LASTEXITCODE -ne 0) { throw 'Run gh auth login first.' }
$names = gh secret list --repo $repo --json name --jq '.[].name'
if ($LASTEXITCODE -ne 0) { throw 'Unable to read secret names.' }
if ($names | Where-Object { $_ -in @('RF_ANDROID_KEYSTORE','RF_ANDROID_KEY_PASSWORD','RF_ANDROID_CERT_SHA256') }) {
    throw 'Signing secret(s) already exist. Do not overwrite; use the same existing owner key.'
}
$dir = Join-Path $env:LOCALAPPDATA 'RoadFuryXI\android-signing'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$key = Join-Path $dir 'roadfury.p12'
$pass = Read-Host 'Choose or enter the EXISTING signing-key password (at least 12 characters); keep it backed up' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($pass)
try {
    $env:RF_KEY_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
    if ($env:RF_KEY_PASSWORD.Length -lt 12) { throw 'Password too short.' }
    if (!(Test-Path $key)) {
        & keytool -genkeypair -storetype PKCS12 -keystore $key -alias roadfury -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=ROAD FURY XI Android' -storepass:env RF_KEY_PASSWORD -keypass:env RF_KEY_PASSWORD
        if ($LASTEXITCODE -ne 0) { throw 'Key generation failed.' }
    }
    $cert = Join-Path $dir 'roadfury-public.der'
    & keytool -exportcert -keystore $key -alias roadfury -storepass:env RF_KEY_PASSWORD -file $cert
    if ($LASTEXITCODE -ne 0) { throw 'Key or password invalid.' }
    $fingerprint = (Get-FileHash -Algorithm SHA256 -Path $cert).Hash.ToLowerInvariant()
    [Convert]::ToBase64String([IO.File]::ReadAllBytes($key)) | gh secret set RF_ANDROID_KEYSTORE --repo $repo
    if ($LASTEXITCODE -ne 0) { throw 'Keystore secret failed. Keep local key.' }
    $env:RF_KEY_PASSWORD | gh secret set RF_ANDROID_KEY_PASSWORD --repo $repo
    if ($LASTEXITCODE -ne 0) { throw 'Password secret failed. Keep local key.' }
    $fingerprint | gh secret set RF_ANDROID_CERT_SHA256 --repo $repo
    if ($LASTEXITCODE -ne 0) { throw 'Certificate secret failed. Keep local key.' }
    Write-Host "Signing setup done. BACK UP $key and its password separately. Public SHA256: $fingerprint"
} finally {
    Remove-Item Env:RF_KEY_PASSWORD -ErrorAction SilentlyContinue
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
}
