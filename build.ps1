# Windows x64, MSVC toolchain, Windows SDK, Rust stable and .NET 10 SDK.
param([switch]$CheckUI)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
$priorFlags = $env:CARGO_ENCODED_RUSTFLAGS
try {
    $target = if ($env:CARGO_TARGET_DIR) { $env:CARGO_TARGET_DIR } else { 'target' }
    $out = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath((Join-Path $target 'release'))
    $adapter = Join-Path $out 'adapter'
    $flags = @("--remap-path-prefix=$PWD=/workspace", "--remap-path-prefix=$env:USERPROFILE=/home/build")
    if ($priorFlags) { $flags += $priorFlags }
    $env:CARGO_ENCODED_RUSTFLAGS = $flags -join [char]31

    dotnet restore --locked-mode
    if ($LASTEXITCODE) { throw 'Adapter restore failed' }
    dotnet publish --no-restore -c Release --no-self-contained -o $adapter
    if ($LASTEXITCODE) { throw 'Adapter build failed' }
    dotnet (Join-Path $adapter 'GarminControlCenter.dll') --selftest
    if ($LASTEXITCODE) { throw 'Adapter tests failed' }
    cargo test --release --locked
    if ($LASTEXITCODE) { throw 'Rust tests failed' }
    cargo build --release --locked
    if ($LASTEXITCODE) { throw 'Rust build failed' }

    $tests = @('--selftest')
    if ($CheckUI) { $tests += '--ui-test' }
    foreach ($test in $tests) {
        $p = Start-Process -FilePath (Join-Path $out 'wristquay.exe') -ArgumentList $test -WindowStyle Hidden -PassThru
        if (!$p.WaitForExit(240000) -or $p.ExitCode -ne 0) { throw "WristQuay $test failed" }
        Write-Host "WristQuay $test passed"
    }
} finally {
    $env:CARGO_ENCODED_RUSTFLAGS = $priorFlags
    Pop-Location
}
