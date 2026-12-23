# Membuat AAB bertanda tangan untuk Google Play.
# Kata sandi diketik sendiri dan tidak disimpan atau ditampilkan di mana pun.
param([string]$Kunci = (Join-Path $HOME 'kopsisku-unggah.jks'))
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

function Read-Sandi([string]$Pesan) {
    $aman = Read-Host $Pesan -AsSecureString
    (New-Object System.Net.NetworkCredential('', $aman)).Password
}

if (-not $env:JAVA_HOME) { $env:JAVA_HOME = Split-Path (Split-Path (Get-Command java).Source) }
$keytool = Join-Path $env:JAVA_HOME 'bin\keytool.exe'
$jarsigner = Join-Path $env:JAVA_HOME 'bin\jarsigner.exe'
$sandiDariLuar = [bool]$env:KOPSISKU_SANDI

try {
    if (-not (Test-Path $Kunci)) {
        Write-Host "Membuat kunci baru: $Kunci"
        if (-not $sandiDariLuar) {
            $satu = Read-Sandi 'Buat kata sandi kunci (minimal 6 huruf atau angka)'
            if ($satu.Length -lt 6) { throw 'Kata sandi minimal 6 huruf atau angka. Jalankan lagi.' }
            if ($satu -cne (Read-Sandi 'Ketik sekali lagi')) { throw 'Kedua kata sandi tidak sama. Jalankan lagi.' }
            $env:KOPSISKU_SANDI = $satu
        }
        & $keytool -genkeypair -keystore $Kunci -storetype PKCS12 -alias unggah -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=Koperasi Juara' -storepass:env KOPSISKU_SANDI
        if ($LASTEXITCODE -ne 0) { throw 'Kunci gagal dibuat.' }
    } elseif (-not $sandiDariLuar) {
        $env:KOPSISKU_SANDI = Read-Sandi "Kata sandi untuk $Kunci"
    }

    $sertifikat = & $keytool -list -v -keystore $Kunci -alias unggah -storepass:env KOPSISKU_SANDI
    if ($LASTEXITCODE -ne 0) { throw 'Kata sandi salah, atau berkas kunci rusak.' }
    $sidik = ($sertifikat | Select-String 'SHA256:\s*([0-9A-F:]+)').Matches[0].Groups[1].Value

    $env:KOPSISKU_KUNCI = $Kunci
    $gradle = '.\gradlew.bat'
    if (Test-Path 'local.properties') {
        $sdk = ((Get-Content 'local.properties' | Select-String '^sdk.dir=(.*)$').Matches[0].Groups[1].Value) -replace '\\:', ':'
        $ada = Get-ChildItem (Join-Path $sdk 'gradle\gradle-*\bin\gradle.bat') -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($ada) { $gradle = $ada.FullName }
    }
    Write-Host 'Membuat AAB, tunggu beberapa menit...'
    & $gradle --no-daemon --console=plain -q bundleRelease
    if ($LASTEXITCODE -ne 0) { throw 'AAB gagal dibuat.' }

    $versi = (Get-Content 'app\build.gradle' | Select-String "versionName = '([^']+)'").Matches[0].Groups[1].Value
    New-Item -ItemType Directory -Force 'keluaran' | Out-Null
    $hasil = Join-Path $PSScriptRoot "keluaran\KoperasiJuara-$versi.aab"
    Copy-Item 'app\build\outputs\bundle\release\app-release.aab' $hasil -Force
    $cek = & $jarsigner -verify $hasil
    if ("$cek" -notmatch 'jar verified') { throw 'AAB belum bertanda tangan.' }
    Set-Content 'keluaran\sidik-jari.txt' $sidik -Encoding ascii

    Write-Host ''
    Write-Host "SELESAI. File untuk Google Play: $hasil"
    Write-Host "Simpan salinan $Kunci dan kata sandinya di tempat aman."
} finally {
    if (-not $sandiDariLuar) { Remove-Item Env:KOPSISKU_SANDI -ErrorAction SilentlyContinue }
    Remove-Item Env:KOPSISKU_KUNCI -ErrorAction SilentlyContinue
}
