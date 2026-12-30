# Garmin Control Center

**Inspect, back up and edit watch settings over USB on Windows.** Connect one Garmin watch using **MTP or a removable USB drive**. The app reads the watch descriptor and enables tools according to the files and capabilities it finds. The interface follows the Windows display language and supports **English, Russian and Latvian**. No Garmin login is required.

[Download for Windows x64](https://github.com/gruvX/garmin-control-center/releases/latest) · [Инструкция на русском](README.ru.md) · [Latviešu pamācība](README.lv.md) · [Report an issue](https://github.com/gruvX/garmin-control-center/issues) · [Build status](https://github.com/gruvX/garmin-control-center/actions/workflows/build.yml)

![Garmin Control Center overview showing synthetic watch settings, storage and quick actions](docs/overview.png)

*The screenshots use generated test data. The dial is an illustration.*

## What you can do

| Area | Capability | Evidence and limits |
| --- | --- | --- |
| Overview | Read firmware, battery and storage where available. Check the import queue and selected error logs. | Reads the reported model and checks the device ID against the FIT file when available. |
| Settings | Inspect up to 32 known fields. Edit up to 26 fields or 27 on the original fēnix model, preview a draft and validate its checksum. | A depth-unit change was verified on hardware during development. Treat writes as experimental. The public build was tested with simulated transfers. |
| Backups | Save local encrypted copies of settings, sport profiles and selected app settings. Prepare changes offline. | Tied to the Windows user. No full-device restore or cloud sync. |
| Display and notifications | Inspect compatible format 44 profiles. The original model also supports brightness and timeout drafts. | Direct profile writes are **off by default**. Only fēnix 9 Pro inReach 51 mm, firmware 8.26, format 44. See below. |
| Power | Inspect usage statistics when available. Prepare an economical display preset. | Where supported, the battery-saver switch requires a successful off → on → off calibration. |
| Connect IQ | List installed PRG filenames and transfer a local watch face. | Only use trusted files built for this model. Byte verification cannot establish compatibility or authenticity. |

## Compatibility

| What the watch exposes | Available tools |
| --- | --- |
| A readable `GARMIN/GarminDevice.xml` with a model description | Basic device details. Missing, invalid or mismatched settings leave transfers disabled. |
| A valid settings FIT with a matching ID | Recognized settings, diagnostics, encrypted backups and offline drafts. Unknown model families stay read-only on the watch. |
| Recognized watch family, firmware version, declared FIT type 2 input and accessible NewFiles folder | Experimental import of up to 26 recognized settings listed below. The queue and actual values must pass validation. |
| Recognized watch, valid settings, accessible Apps folder and existing PRG files | Local PRG transfer when the queue is clear. The original fēnix model can also use an empty Apps folder. |
| fēnix 9 Pro inReach 51 mm | Adds the depth display unit. Advanced profile writes require firmware 8.26 and format 44. |

The family matcher includes fēnix, Forerunner, Venu, vívoactive, epix, Instinct, Enduro, MARQ, tactix, quatix, Approach S, D2 and Descent, among others. This is **experimental recognition**, not hardware certification. Tests use synthetic names and files, including the example below. Only the original fēnix model has prior hardware evidence. No Bluetooth-only connection, iOS permissions, maps, firmware installation or dive-algorithm changes.

![Simulated second watch with an eight-field editor and model-specific availability](docs/multimodel.png)

## Language

At startup the app checks the Windows display language. If it is unsupported, the interface uses English. Choose **App language** at the bottom of the sidebar to switch immediately or select **Automatic (Windows)**. Only the preference is stored in the local language file. The watch language, backups and calibration values stay unchanged. Native Windows dialogs can follow the system language.

## Editable fields

The [Garmin FIT profile](https://github.com/garmin/fit-csharp-sdk/blob/main/Dynastream/Fit/Profile.cs) defines field types and values. The editor requires one unambiguous supported field and a recognized current value. The firmware may still ignore changes or only support some options.

| Section | Fields |
| --- | --- |
| Format and sleep | Time, date, wrist, move alert, bedtime and wake time. Both schedule fields must be available. |
| Units | Distance, speed, elevation, temperature, weight, height, heart rate and power. The metric and imperial presets change the first six in a draft only. Depth is excluded. |
| Display and touch | Backlight mode, screen and notification orientation, touch input and tap sensitivity. |
| Activity | Activity tracking and HRV recording during activities. |
| Sync | Sync frequency, weather conditions, course downloads, workout downloads and satellite data downloads. |

**Battery saver** is a separate experimental control. On a watch that allows FIT import, start with the mode disabled. Record the baseline, disconnect and enable it, reconnect and check, then repeat with it disabled. Only an isolated switch with an exact return to the original file unlocks the control on that watch and firmware. Do not change any other setting during the comparison. The mode may interrupt notifications and sensors.

## First connection

1. Install the [Microsoft .NET 10 Desktop Runtime for Windows x64](https://dotnet.microsoft.com/en-us/download/dotnet/10.0). Choose **Desktop Runtime**, which includes WPF.
2. Get the ZIP from [Releases](https://github.com/gruvX/garmin-control-center/releases/latest), compare its SHA-256 with the published checksum, then extract the whole archive. The executable is unsigned.
3. Finish any Garmin Express updates. Close other software using the watch. Connect a data-capable USB cable and select file transfer / MTP or USB mass storage if offered. Connect only one Garmin at a time. A mounted Garmin removable volume takes priority over MTP.
4. Launch `GarminControlCenter.exe`. Select **Refresh**, then **Back up**. Keep the original values and the backup until you have checked the result.
5. Under **Settings**, try one reversible change, such as the date format. Choose **Check file**. This builds and validates the draft in memory.
6. To apply, choose **Send to watch** and review the confirmation. Wait for the transfer to finish before unplugging. Leave the app running, wait for the watch face and **USB disconnected**, reconnect, then check the result on the watch.

The editor displays supported fields found on the connected watch. Each watch has separate history and drafts. Device-specific schedules can override the basic sleep and wake times.

![Settings editor with synthetic values and controls for previewing a draft](docs/settings.png)

## How changes are applied

The app checks the saved source against the connected watch, validates FIT checksums and checks for pending transfers. When the firmware advertises FIT type 2 input, it stages a checked copy under `GARMIN/NewFiles`. The watch decides whether to import it after disconnect. A successful transfer alone does not establish that the watch accepted a setting. Verify the watch display and behavior before relying on a change.

**Experimental profiles.** The app interprets an undocumented file, `Settings/FocusSettings.bin`. It can check a draft in memory by default. Launching `GarminControlCenter.exe --experimental-profiles` also enables a confirmation step for direct replacement on supported firmware. This can reset a profile or interrupt notifications. Only use it if you accept that risk. Hardware behavior remains unverified. AOD, gesture and notification controls require a matching local calibration. Change just one setting on the watch between readings. Ambiguous changes stay locked. Calibration is specific to the watch, profile and firmware.

**Watch faces.** Under **Watch faces**, select a local `.prg` (1,024–10,000,000 bytes). Use a short ASCII name starting with a letter or digit, with optional hyphens or underscores. The app saves the previous file locally before replacing a same-name program. No watch faces or signing keys are bundled.

## Privacy and troubleshooting

- Watch data stays on this PC. Backups and drafts under `%LOCALAPPDATA%\GarminControlCenter\Devices` use Windows DPAPI for the current user. They may contain identifiers and personal settings. Treat them as private. The app has no telemetry. Opening the manual or Garmin Express launches external software.
- **No USB** — check that File Explorer sees the device, switch out of charging-only mode, close Garmin Express after updates, then refresh. If the watch appears only in charging mode, see [Garmin’s USB troubleshooting guide](https://support.garmin.com/en-US/?faq=Wkf9e0fPST0gP0KoM63DK9) and [MTP model list](https://support.garmin.com/en-US/?faq=CZqibgTHMb0dAYEaj2UiU7).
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

The test uses synthetic FIT, XML and profile data plus an in-memory USB store and a temporary directory that simulates a removable drive. It checks round trips, rejected changes, corrupt uploads, rollback, calibration and reconnect verification. It requires no watch. Add `--preview` to the self-test command to regenerate four documentation images in English and Latvian.

See [Contributing](CONTRIBUTING.md) and [third-party notices](THIRD-PARTY-NOTICES.md). This is an independent project with no affiliation with or endorsement by Garmin. Product names belong to their respective owners.
