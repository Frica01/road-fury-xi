[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [ValidatePattern('\A[A-Za-z0-9][A-Za-z0-9-]*/[A-Za-z0-9_.-]+\z')]
    [string]$Repository,
    [switch]$Initialize
)

$ErrorActionPreference = 'Stop'
$root = Join-Path $env:LOCALAPPDATA 'Frica\AndroidSigning'
$gh = Get-Command gh.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
$ghPath = if ($gh) { $gh.Source } else { Join-Path $env:LOCALAPPDATA 'Frica\bin\gh.exe' }
if (!(Test-Path -LiteralPath $ghPath -PathType Leaf)) { throw 'Install GitHub CLI and run gh auth login.' }
$keytool = (Get-Command keytool.exe -CommandType Application | Select-Object -First 1).Source
$alias = 'frica-android'
$certName = 'FRICA_ANDROID_CERT_SHA256'
$keyName = 'FRICA_ANDROID_KEYSTORE'
$passwordName = 'FRICA_ANDROID_KEY_PASSWORD'
$key = Join-Path $root 'frica-android.p12'
$passwordFile = Join-Path $root 'password.dpapi'
$backupDir = Join-Path $root 'backup'
$backupKey = Join-Path $backupDir 'frica-android.p12'
$backupPassword = Join-Path $backupDir 'password.dpapi'

$admin = & $ghPath api "repos/$Repository" --hostname github.com --jq '.permissions.admin'
if ($LASTEXITCODE -ne 0 -or $admin -ne 'true') { throw 'Repository admin access is required on github.com.' }
$target = "github.com/$Repository"
$secretNames = & $ghPath secret list -R $target --json name --jq '.[].name'
if ($LASTEXITCODE -ne 0) { throw 'Unable to list repository Secrets.' }
$variableJson = & $ghPath variable list -R $target --json name,value
if ($LASTEXITCODE -ne 0) { throw 'Unable to read the repository signing fingerprint.' }
$variables = ConvertFrom-Json -InputObject ($variableJson -join "`n")
$vars = ($variables | Where-Object name -EQ $certName).value
if (!$vars -and ($keyName -in $secretNames -or $passwordName -in $secretNames -or $certName -in $secretNames)) {
    throw 'Existing signing Secrets have no repository fingerprint. Verify their signing identity before migration.'
}

if (!(Test-Path -LiteralPath $key) -and (!$Initialize -or $vars -or (Test-Path -LiteralPath $backupKey) -or (Test-Path -LiteralPath $backupPassword))) {
    throw 'Restore the existing Frica keystore and password. Use -Initialize only for the first key.'
}

New-Item -ItemType Directory -Path $root -Force | Out-Null
$lock = [IO.File]::Open((Join-Path $root 'signing.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
$tempKey = $null
$passwordPointer = [IntPtr]::Zero
$passwordEnv = 'FRICA_LOCAL_SIGNING_PASSWORD'
$savedPassword = [Environment]::GetEnvironmentVariable($passwordEnv, 'Process')
try {
    if (!(Test-Path -LiteralPath $passwordFile)) {
        if ((Test-Path -LiteralPath $key) -or (Test-Path -LiteralPath $backupKey) -or (Test-Path -LiteralPath $backupPassword)) {
            throw 'Existing keystore found. Restore its DPAPI password file first.'
        }
        $bytes = New-Object byte[] 32
        $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
        try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
        $secure = ConvertTo-SecureString ([Convert]::ToBase64String($bytes)) -AsPlainText -Force
        [Array]::Clear($bytes, 0, $bytes.Length)
        $tempPassword = Join-Path $root ('password-' + [guid]::NewGuid() + '.tmp')
        try {
            $secure | ConvertFrom-SecureString | Set-Content -LiteralPath $tempPassword -Encoding Ascii
            [IO.File]::Move($tempPassword, $passwordFile)
        } finally {
            if (Test-Path -LiteralPath $tempPassword) { Remove-Item -LiteralPath $tempPassword }
        }
    }

    $secure = (Get-Content -LiteralPath $passwordFile -Raw).Trim() | ConvertTo-SecureString
    $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    [Environment]::SetEnvironmentVariable($passwordEnv, $password, 'Process')
    if (!(Test-Path -LiteralPath $key)) {
        $tempKey = Join-Path $root ('key-' + [guid]::NewGuid() + '.tmp')
        & $keytool -genkeypair -storetype PKCS12 -keystore $tempKey -alias $alias -keyalg RSA -keysize 3072 -validity 14600 -dname 'CN=Frica Android Signing' -storepass:env $passwordEnv
        if ($LASTEXITCODE -ne 0) { throw 'JDK keytool could not initialize the keystore.' }
        [IO.File]::Move($tempKey, $key)
    }

    $entry = & $keytool -list -v '-J-Duser.language=en' '-J-Duser.country=US' -storetype PKCS12 -keystore $key -alias $alias -storepass:env $passwordEnv
    if ($LASTEXITCODE -ne 0 -or $entry -notcontains 'Entry type: PrivateKeyEntry') { throw 'Cannot open the Frica private-key entry.' }
    $match = [regex]::Match(($entry -join "`n"), '(?m)^\s*SHA256:\s*((?:[A-Fa-f0-9]{2}:){31}[A-Fa-f0-9]{2})\s*$')
    if (!$match.Success) { throw 'Cannot read the public certificate fingerprint.' }
    $fingerprint = $match.Groups[1].Value.Replace(':','').ToLowerInvariant()
    if ($vars -and $vars -cne $fingerprint) { throw 'The repository is pinned to a different signing certificate.' }

    New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
    foreach ($file in @($key,$passwordFile)) {
        $copy = Join-Path $backupDir (Split-Path -Leaf $file)
        if (!(Test-Path -LiteralPath $copy)) { [IO.File]::Copy($file, $copy, $false) }
        if ((Get-FileHash -LiteralPath $file).Hash -ne (Get-FileHash -LiteralPath $copy).Hash) {
            throw 'The local backup differs from the active signing files. Inspect both copies before proceeding.'
        }
    }

    if (!$vars) {
        & $ghPath variable set $certName -R $target --body $fingerprint
        if ($LASTEXITCODE -ne 0) { throw 'Could not pin the repository signing certificate.' }
    }
    if ($keyName -notin $secretNames) {
        [Convert]::ToBase64String([IO.File]::ReadAllBytes($key)) | & $ghPath secret set $keyName -R $target
        if ($LASTEXITCODE -ne 0) { throw 'Keystore upload failed. Run the same command to resume.' }
    }
    if ($passwordName -notin $secretNames) {
        $password | & $ghPath secret set $passwordName -R $target
        if ($LASTEXITCODE -ne 0) { throw 'Password upload failed. Run the same command to resume.' }
    }
    Write-Host "Repository: $Repository"
    Write-Host "Certificate SHA-256: $fingerprint"
    Write-Host "Local backup: $backupDir"
} finally {
    [Environment]::SetEnvironmentVariable($passwordEnv, $savedPassword, 'Process')
    if ($passwordPointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer) }
    $password = $null
    if ($tempKey -and (Test-Path -LiteralPath $tempKey)) { Remove-Item -LiteralPath $tempKey }
    $lock.Dispose()
}
