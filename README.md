# Garmin Control Center

**Inspect, back up and edit watch settings over USB on Windows.** This independent desktop utility currently targets the **fēnix 9 Pro inReach, 51 mm**. The interface is in Russian. No Garmin login is required.

[Download for Windows x64](https://github.com/gruvX/garmin-control-center/releases/latest) · [Инструкция на русском](README.ru.md) · [Report an issue](https://github.com/gruvX/garmin-control-center/issues) · [Build status](https://github.com/gruvX/garmin-control-center/actions/workflows/build.yml)

![Garmin Control Center overview showing synthetic watch settings, storage and quick actions](docs/overview.png)

*The screenshots use generated test data. The dial is an illustration.*

## What you can do

| Area | Capability | Evidence and limits |
| --- | --- | --- |
| Overview | Read firmware, battery and storage where available. Check the import queue and selected error logs. | Matches the exact USB model name and checks the device ID against the FIT file. |
| Settings | Inspect up to 20 known fields. Edit up to 13, preview a draft and validate its checksum. | A depth-unit change was verified on hardware during development. Treat writes as experimental. The public build was tested with simulated transfers. |
| Backups | Save local encrypted copies of settings, sport profiles and selected app settings. Prepare changes offline. | Tied to the Windows user. No full-device restore or cloud sync. |
| Display and notifications | Inspect everyday, activity and sleep profiles. Preview brightness and timeout edits. | Direct profile writes are **off by default**. Firmware 8.26, profile format 44 only. See below. |
| Power | Inspect usage statistics when available. Prepare an economical display preset. | The separate battery-saver switch requires a successful off → on → off calibration. |
| Connect IQ | List installed PRG filenames and transfer a local watch face. | Only use trusted files built for this model. Byte verification cannot establish compatibility or authenticity. |

**Compatibility is intentionally narrow.** Windows must expose exactly one matching device named `fenix 9 Pro - inReach, 51mm` with MTP storage. Other watches are unsupported. Firmware updates may change files and field meanings. The app does not configure iOS permissions, edit dive algorithms or replace Garmin Express for maps and firmware.

## First connection

1. Install the [Microsoft .NET 10 Desktop Runtime for Windows x64](https://dotnet.microsoft.com/en-us/download/dotnet/10.0). Choose **Desktop Runtime**, which includes WPF.
2. Get the ZIP from [Releases](https://github.com/gruvX/garmin-control-center/releases/latest), compare its SHA-256 with the published checksum, then extract the whole archive. The executable is unsigned.
3. Finish any Garmin Express updates. Close other software using the watch. Connect a data-capable USB cable and select file transfer / MTP.
4. Launch `GarminControlCenter.exe`. Select **Обновить** (Refresh), then **Создать копию** (Back up). Keep the original values and the backup until you have checked the result.
5. Under **Настройки** (Settings), try one reversible change, such as the date format. Choose **Проверить файл** (Preview). This builds and validates the draft in memory.
6. To apply, choose **Передать на часы** (Send) and review the confirmation. Wait for the transfer to finish before unplugging. Leave the app running, wait for the watch face and **Нет USB**, reconnect, then check the result on the watch.

The editor covers time and date formats, wrist, move alerts, distance, speed, elevation, temperature, depth units, weight, height and basic sleep/wake times. Device-specific sleep schedules may override the last two.

![Settings editor with synthetic values and controls for previewing a draft](docs/settings.png)

## How changes are applied

The app checks the saved source against the connected watch, validates FIT checksums and checks for pending transfers. When the firmware advertises FIT type 2 input, it stages a checked copy under `GARMIN/NewFiles`. The watch decides whether to import it after disconnect. A successful transfer alone does not establish that the watch accepted a setting. Verify the watch display and behavior before relying on a change.

**Experimental profiles.** The app interprets an undocumented file, `Settings/FocusSettings.bin`. It can check a draft in memory by default. Launching `GarminControlCenter.exe --experimental-profiles` also enables a confirmation step for direct replacement on supported firmware. This can reset a profile or interrupt notifications. Only use it if you accept that risk. Hardware behavior remains unverified. AOD, gesture and notification controls require a matching local calibration. Change just one setting on the watch between readings. Ambiguous changes stay locked. Calibration is specific to the watch, profile and firmware.

**Watch faces.** Under **Циферблаты**, select a local `.prg` (1,024–10,000,000 bytes). Use a short ASCII name starting with a letter or digit, with optional hyphens or underscores. The app saves the previous file locally before replacing a same-name program. No watch faces or signing keys are bundled.

## Privacy and troubleshooting

- Watch data stays on this PC. Backups and drafts under `%LOCALAPPDATA%\GarminControlCenter\f9pro` use Windows DPAPI for the current user. They may contain identifiers and personal settings. Treat them as private. The app has no telemetry. Opening the manual or Garmin Express launches external software.
- **No USB** — check that File Explorer sees the device, switch out of charging-only mode, close Garmin Express after updates, then refresh. A different watch ID is blocked if a saved snapshot belongs to another device.
- **Send disabled** — check the model, firmware, import support, pending operations and calibration. Allow the device to process its queue. Leave unknown files intact.
- **Interrupted profile write** — reconnect the same watch and use the recovery control if offered. Keep the local backup. If verification fails, stop writing and record the error without sharing private files.
- **Undo a setting** — use the recorded previous value to prepare a new draft and verify it after reconnecting. Never experiment during an activity or rely on unverified depth units.

## Build and test

On Windows x64 with the .NET 10 SDK, run the following in the repository root.

```powershell
dotnet restore --locked-mode
dotnet publish -c Release --no-restore --no-self-contained -o out
dotnet .\out\GarminControlCenter.dll --selftest
```

The test uses synthetic FIT, XML and profile data plus an in-memory USB store. It checks round trips, rejected changes, corrupt uploads, rollback, calibration and reconnect verification. It requires no watch. Add `--preview` to the self-test command to regenerate the two documentation images.

See [Contributing](CONTRIBUTING.md) and [third-party notices](THIRD-PARTY-NOTICES.md). This is an independent project with no affiliation with or endorsement by Garmin. Product names belong to their respective owners.
