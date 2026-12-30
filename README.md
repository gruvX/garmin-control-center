![WristQuay with Ion, a digital Garmin watch face with two progress rings and a heart rate graph](docs/banner.png)

# WristQuay · Garmin Watch Face Editor & USB Settings

**Design a Garmin Connect IQ watch face from scratch on Windows.** Import a font or photo, add live progress rings and a heart rate graph, and build a program locally. Connect a compatible watch to review FIT settings, create encrypted backups and check USB transfers.

[**Download for Windows x64**](https://github.com/gruvX/garmin-control-center/releases/latest) · [Build your first watch face](docs/garmin-watch-face-editor.md) · [Русский](README.ru.md) · [Latviski](README.lv.md)

[![Windows build](https://github.com/gruvX/garmin-control-center/actions/workflows/build.yml/badge.svg)](https://github.com/gruvX/garmin-control-center/actions/workflows/build.yml) [![Release](https://img.shields.io/github/v/release/gruvX/garmin-control-center?color=60cfae&label=Windows)](https://github.com/gruvX/garmin-control-center/releases/latest)

**Version 3.3 runs as a single Rust executable on Windows x64.** No .NET installation or companion process is required for watch access. Connect one watch via **MTP or a removable USB drive** to see which settings it exposes. Work locally in English, Russian or Latvian without a Garmin account. The app starts in your Windows display language.

> [!TIP]
> **Try it without a watch.** Extract the whole release ZIP, open PowerShell in that folder and run `.\wristquay.exe --demo`. Select **Edit settings → Units → Imperial → Review changes** to see each original value and the proposed replacement. Watch transfers are disabled in demo mode.

> [!IMPORTANT]
> Device writes are experimental. Tests include simulated devices and a read-only hardware check on a fēnix 9 Pro inReach 51 mm running 8.26. A successful USB transfer does not guarantee that the firmware will import a setting. Check the result on the watch.

## Face Studio

![WristQuay Face Studio with time selected, a font importer and lighting controls](docs/studio.png)

Open **Face Studio → Blank** for an empty canvas. Choose **Ion** to explore the layered example above. **Gallery** opens the classic templates with photo, digital, stacked and analog layouts. The preview uses local time and sample readings.

| Create | What you control |
| --- | --- |
| Time and date | HH:MM or HH:MM:SS, 12/24 hour time, date order, typeface, size, color, glow and depth |
| Heart rate chart | Line or bar graph of up to 24 recent samples, with a dash if history is unavailable |
| Progress rings | Step goal, battery, seconds, minutes or hours with 270° or 360° arcs |
| Metrics | Heart rate, steps, battery, calories, distance, floors, notification count or step goal |
| Personal artwork | Photo crop, rotation, monochrome, gradient, icons, captions, panels and dial markings |
| Always On | Simplified time or a black screen for free compositions. Classic templates also support a data preview |

Drag a layer, resize it by the corners and use the arrow keys to fine-tune its position. Lock, hide, copy or reorder layers within the live and artwork groups. **Ctrl+Z** and **Ctrl+Y** undo and redo. **Ctrl+S** saves outside text fields. Use the project picker to reopen a design.

Free compositions support up to **32 layers**, including **12 live layers** and **6 numeric layers**. Import one local TTF, OTF, WOFF or WOFF2 per project up to 3 MB. Icons accept SVG, PNG, JPG or WebP up to 8 MB and are rasterized on import. Photos accept JPG, PNG or WebP up to 25 MB. Only use assets licensed for your intended use.

[**Guide with exact dimensions and settings**](docs/garmin-watch-face-editor.md) · [**Как создать циферблат Garmin с нуля**](docs/garmin-watch-face-editor.ru.md)

<details>
<summary>Photo background and classic templates</summary>

![Photo background, crop and gradient controls](docs/photo.png)

</details>

### Save and build

1. **Keep photo projects private.** Local project files contain a resized, re-encoded copy of the full photo, including areas outside the crop. Free compositions also store imported icons and font data locally. Generated artwork and program files contain the rendered dial background. Removing a photo from the editor does not delete older copies or builds.
2. **Save** creates a local project and regenerates its Monkey C source in `%LOCALAPPDATA%\GarminControlCenter\Studio\Projects`. Copy the **Generated** directory elsewhere before editing source by hand. Demo mode can save and compile real local projects.
3. To **Build .prg**, install Java and the [Garmin Connect IQ SDK](https://developer.garmin.com/connect-iq/sdk/) with a compatible device profile. Select the target on the Build tab. If automatic detection fails, select `java.exe` and the SDK's `bin/monkeybrains.jar`. The app itself needs neither Java nor the SDK for editing. A build also saves the project.
4. Open **Project folder** for the program and local compiler log. The picker offers installed AMOLED watch-face profiles with equal width and height between 360 and 600 pixels. Compile and test for the exact target. Direct Studio transfer is limited to the fēnix 9 Pro inReach 51 mm and requires a matching, unchanged build and confirmation. Other targets require manual deployment.

The first build creates a separate local signing key protected by Windows DPAPI. The compiler receives a temporary unencrypted key file during compilation. Keep the Studio folder private. No store upload or developer credentials are required by WristQuay. Compiling a file does not prove that it runs on a watch.

The Ion example and a custom-font composition compiled with the Connect IQ SDK for the 51 mm target. Runtime, battery usage and visual fidelity on a physical device remain unverified. Glow and depth on graphs and rings are approximated on the watch.

## First connection

![USB and device dashboard with synthetic watch data](docs/overview.png)

1. Use Windows x64 with the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/). If the runtime is already present, skip installation.
2. Download **WristQuay-3.3.0-win-x64.zip** from [Releases](https://github.com/gruvX/garmin-control-center/releases/latest), check its SHA-256 against **SHA256SUMS.txt** and extract it to a new folder. Close older versions. The app is unsigned.
3. Finish any Garmin Express updates. Close other software using the watch. Connect a data-capable USB cable and select file transfer / MTP or USB mass storage if offered. Connect only one Garmin at a time. A mounted Garmin removable volume takes priority over MTP.
4. Launch `.\wristquay.exe`. Select **Refresh**, then **Back up**. Keep the original values and the backup until you have checked the result.
5. Under **Settings**, try one reversible change, such as the date format. Choose **Review changes**. This builds and validates the draft in memory.
6. To apply, choose **Send to watch** and review the confirmation. Wait for the transfer to finish before unplugging. Wait for the watch face, reconnect, choose **Refresh** and confirm the result on the watch.

The editor displays supported fields found on the connected watch. Each watch has separate history and drafts. Device-specific schedules can override the basic sleep and wake times.

![Settings editor with synthetic values and controls for previewing a draft](docs/settings.png)

## Inside the app

**One executable** · The Rust process communicates directly with Windows Portable Devices for MTP and uses native file operations for removable USB drives. The editor, profiles, device tools and calibration share the same window. WebView2 renders the embedded HTML, CSS and JavaScript. No server, .NET runtime, Rust installation or separate adapter folder is needed to run it.

**Before transfer** · Rust checks the device identity, settings source and import queue. It validates each edited field, recalculates the FIT checksum and parses the result again. The app saves the original and verifies the uploaded bytes before staging the import.

**Upgrading from 2.x** · The same Windows account can read existing DPAPI-protected ZIP snapshots and saved drafts. Leave your application data folder in place. The history view shows the latest eight snapshots and can expand to 100. A restored selection is a draft until you review and confirm it.

## What you can do

| Area | Capability | Evidence and limits |
| --- | --- | --- |
| Overview | Read firmware, battery and storage where available. If Windows cannot report a live charge, the latest available log reading is labeled with its UTC timestamp. Check the import queue and selected error logs. | Reads the reported model and checks the device ID against the FIT file when available. |
| Settings | Inspect up to 32 known fields. Edit up to 26 fields or 27 on the original fēnix model, preview a draft and validate its checksum. | A depth-unit change was verified on hardware during development. Treat writes as experimental. The public build was tested with simulated transfers. |
| Backups | Save local encrypted copies of settings, sport profiles and selected app settings. Prepare changes offline. | Tied to the Windows user. No full-device restore or cloud sync. |
| Display and notifications | Inspect compatible format 44 profiles. Brightness and timeout drafts are available on the original model with firmware 8.26. | Direct profile writes are **off by default**. Only fēnix 9 Pro inReach 51 mm, firmware 8.26, format 44. See below. |
| Power | Inspect usage statistics when available. Prepare a low-brightness draft or calibrate battery saver on supported watches. | Where supported, the battery-saver switch requires a successful off → on → off calibration. |
| Connect IQ | List visible PRG filenames and count settings files separately and transfer a local watch face. | Only use trusted files built for this model. Byte verification cannot establish compatibility or authenticity. |

## Compatibility

| What the watch exposes | Available tools |
| --- | --- |
| A readable `GARMIN/GarminDevice.xml` with a model description | Basic device details. Missing, invalid or mismatched settings leave transfers disabled. |
| A valid settings FIT with a matching ID | Recognized settings, diagnostics, encrypted backups and offline drafts. Unknown model families stay read-only on the watch. |
| Recognized watch family, firmware version, declared FIT type 2 input and accessible NewFiles folder | Experimental import of up to 26 recognized settings listed below. The queue and actual values must pass validation. |
| Recognized watch, valid settings, accessible Apps folder and existing PRG files | Local PRG transfer when the queue is clear. The original fēnix model can also use an empty Apps folder. |
| fēnix 9 Pro inReach 51 mm | Adds the depth display unit. Advanced profile writes require firmware 8.26 and format 44. |

The family matcher includes fēnix, Forerunner, Venu, vívoactive, epix, Instinct, Enduro, MARQ, tactix, quatix, Approach S, D2 and Descent, among others. This is **experimental recognition**, not hardware certification. Tests use synthetic names and files, including the example below. Only the original fēnix model has hardware evidence. File counts do not represent all installed apps. No Bluetooth-only connection, iOS permissions, maps, firmware installation or dive-algorithm changes.

![Calibration in the built-in device tools, shown in demo mode](docs/tools.png)

## Language

At startup the app checks the Windows display language. If it is unsupported, the interface uses English. Choose the language menu at the bottom of the sidebar to switch immediately or select **Windows default**. Only the preference is stored in the local language file. The watch language, backups and calibration values stay unchanged. Native Windows dialogs can follow the system language.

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

## How changes are applied

The app checks the saved source against the connected watch, validates FIT checksums and checks for pending transfers. When the firmware advertises FIT type 2 input, it stages a checked copy under `GARMIN/NewFiles`. The watch decides whether to import it after disconnect. A successful transfer alone does not establish that the watch accepted a setting. Verify the watch display and behavior before relying on a change.

**Experimental profiles.** The app interprets an undocumented file, `Settings/FocusSettings.bin`. It can check a draft in memory by default. Launching `.\wristquay.exe --experimental-profiles` also enables a confirmation step for direct replacement on supported firmware. This can reset a profile or interrupt notifications. Only use it if you accept that risk. To verify after a direct profile transfer, unplug USB, select **Refresh** while disconnected, reconnect the watch, then refresh again. Hardware behavior remains unverified. AOD, gesture and notification controls require a matching local calibration. Change just one setting on the watch between readings. Ambiguous changes stay locked. Calibration is specific to the watch, profile and firmware.

**Watch faces.** Under **Device tools → Watch faces**, select a local `.prg` (1,024–10,000,000 bytes). Use a short ASCII name starting with a letter or digit, with optional hyphens or underscores. The app saves the previous file locally before replacing a same-name program. No watch faces or signing keys are bundled.

## Privacy and troubleshooting

- Watch data stays on this PC. Backups and drafts under `%LOCALAPPDATA%\GarminControlCenter\Devices` use Windows DPAPI for the current user. They may contain identifiers and personal settings. Treat them as private. The app has no telemetry.
- **No USB** — check that File Explorer sees the device, switch out of charging-only mode, close Garmin Express after updates, then refresh. If the watch appears only in charging mode, see [Garmin’s USB troubleshooting guide](https://support.garmin.com/en-US/?faq=Wkf9e0fPST0gP0KoM63DK9) and [MTP model list](https://support.garmin.com/en-US/?faq=CZqibgTHMb0dAYEaj2UiU7).
- **Send disabled** — check the model, firmware, import support, pending operations and calibration. Allow the device to process its queue. Leave unknown files intact.
- **Interrupted profile write** — reconnect the same watch and use the recovery control if offered. Keep the local backup. If verification fails, stop writing and record the error without sharing private files.
- **Undo a setting** — use the recorded previous value to prepare a new draft and verify it after reconnecting. Never experiment during an activity or rely on unverified depth units.

## Build and test

Use Windows x64, stable Rust with the MSVC toolchain, Visual Studio C++ Build Tools and the Windows SDK. Close other copies before running tests.

```powershell
.\build.ps1 -CheckUI
.\target\release\wristquay.exe --demo
```

The build script tests the FIT parser, device identification, local encryption, import queue, profile recovery and calibration using synthetic fixtures. It builds the Rust application from locked dependencies and checks that the executable has no CLR header. The self-test covers all three languages. `-CheckUI` exercises the review dialog and Face Studio in a hidden WebView2 window. Omit it on a runner without a desktop. No watch is required.

[Contributing](CONTRIBUTING.md) · [Component notices](THIRD-PARTY-NOTICES.md) · [Rust dependency licenses](RUST-NOTICES.txt)

WristQuay is an independent utility. Garmin does not sponsor or endorse this project. Product names identify compatible devices and belong to their respective owners. The package includes no Garmin SDK, firmware, maps, signing materials or precompiled watch faces. Third-party licenses cover the named components only.
