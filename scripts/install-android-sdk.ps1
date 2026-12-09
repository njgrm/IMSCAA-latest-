param(
  [string]$SdkRoot = 'C:\Android\Sdk',
  [string]$JdkHome = 'C:\Program Files\Eclipse Adoptium\jdk-17.0.21.10002-hotspot'
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$env:ANDROID_HOME = $SdkRoot
$env:ANDROID_SDK_ROOT = $SdkRoot
$env:JAVA_HOME = $JdkHome
$env:Path = "$JdkHome\bin;$env:Path"

New-Item -ItemType Directory -Force -Path $SdkRoot | Out-Null
$sdkManager = Join-Path $SdkRoot 'cmdline-tools\latest\bin\sdkmanager.bat'

if (!(Test-Path $sdkManager)) {
  Write-Output 'Downloading Android command-line tools (Java-based 16.0)...'
  $zip = Join-Path $env:TEMP 'commandlinetools-win.zip'
  Invoke-WebRequest -Uri 'https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip' -OutFile $zip
  $tmp = Join-Path $env:TEMP ('android-cmdline-' + [guid]::NewGuid().ToString('N'))
  Expand-Archive -Path $zip -DestinationPath $tmp -Force
  New-Item -ItemType Directory -Force -Path (Join-Path $SdkRoot 'cmdline-tools') | Out-Null
  $source = Join-Path $tmp 'cmdline-tools'
  if (!(Test-Path $source)) { $source = $tmp }
  Move-Item -Path $source -Destination (Join-Path $SdkRoot 'cmdline-tools\latest')
  Remove-Item $zip, $tmp -Recurse -Force -ErrorAction SilentlyContinue
}

$sdkManager = Join-Path $SdkRoot 'cmdline-tools\latest\bin\sdkmanager.bat'
if (!(Test-Path $sdkManager)) { throw 'sdkmanager.bat was not found after extraction.' }

$yes = Join-Path $env:TEMP 'android-yes.txt'
Set-Content -Path $yes -Value (1..80 | ForEach-Object { 'y' })

Write-Output 'Accepting Android SDK licenses...'
# The Java-based sdkmanager is used because newer Android CLI builds can be
# blocked by Windows Application Control policies on managed machines.
& cmd.exe /c "$sdkManager --sdk_root=$SdkRoot --licenses < $yes" | Out-Null

Write-Output 'Installing platform-tools, Android 36, build-tools, NDK, CMake...'
& $sdkManager --sdk_root="$SdkRoot" 'platform-tools' 'platforms;android-36' 'build-tools;36.0.0' 'build-tools;37.0.0' 'ndk;27.1.12297006' 'cmake;3.22.1'
if ($LASTEXITCODE -ne 0) { throw "sdkmanager failed with exit code $LASTEXITCODE." }

Write-Output ''
Write-Output 'Android SDK ready.'
Write-Output "  ANDROID_HOME=$SdkRoot"
& (Join-Path $SdkRoot 'platform-tools\adb.exe') version | Select-Object -First 1
