# Windows x64, MSVC toolchain, Windows SDK, Rust stable.
param([switch]$CheckUI)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
$priorFlags = $env:CARGO_ENCODED_RUSTFLAGS
try {
    $target = if ($env:CARGO_TARGET_DIR) { $env:CARGO_TARGET_DIR } else { 'target' }
    $out = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath((Join-Path $target 'release'))
    $flags = @("-Ctarget-feature=+crt-static", "--remap-path-prefix=$PWD=/workspace", "--remap-path-prefix=$env:USERPROFILE=/home/build")
    if ($priorFlags) { $flags += $priorFlags }
    $env:CARGO_ENCODED_RUSTFLAGS = $flags -join [char]31

    cargo test --release --locked
    if ($LASTEXITCODE) { throw 'Rust tests failed' }
    cargo build --release --locked
    if ($LASTEXITCODE) { throw 'Rust build failed' }

    $program = Join-Path $out 'wristquay.exe'
    # A native x64 PE has no CLR header. No managed host or adapter is packaged.
    $bytes = [IO.File]::ReadAllBytes($program)
    $pe = [BitConverter]::ToInt32($bytes, 60)
    if ([BitConverter]::ToUInt16($bytes, $pe + 4) -ne 0x8664 -or
        [BitConverter]::ToUInt64($bytes, $pe + 24 + 112 + 14 * 8) -ne 0) {
        throw 'Expected a native Windows x64 executable'
    }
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
