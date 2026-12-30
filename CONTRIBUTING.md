# Reporting problems

Please use [Issues](https://github.com/gruvX/garmin-control-center/issues) in English, Russian or Latvian. Give the app version, watch model, firmware, Windows version, steps, expected result and actual result. Say whether the problem occurred during inspection, preview, transfer or reconnect.

**Keep personal data private.** Never attach GarminDevice.xml, FIT or BIN files, DPAPI backups, original logs, signing material, serial numbers or unredacted screenshots. For model requests, send only the commercial name and firmware version. Avoid testing writes on unsupported watches.

## Interface translations

The desktop strings live in `ui/app.js` in English, Russian and Latvian order. The embedded Languages.json catalog maps Russian source strings to English and Latvian translations, in that order. Keep placeholders, spaces and newlines intact. Use L.Get for labels and L.F for formatted values. Calibration and stored device data must stay independent of the UI language. The self-test checks formatting, language preferences, calibration and WPF pages without a connected watch.

## Code layout

- `src/main.rs` hosts the embedded `ui/` interface and dispatches commands off the UI thread.
- `src/engine.rs` manages session state and the local adapter protocol.
- `src/fit.rs` parses FIT and computes an independent byte-level diff.
- `Bridge.cs` verifies the editor output and connects it to the Windows subsystem.

- `Fit.cs` parses the device descriptor and FIT records, validates checksums and edits known fields.
- `Transport.cs` discovers MTP devices and removable drives.
- `Device.cs` handles identity checks, staging, snapshots and reconnect checks.
- `Profiles.cs` handles profile parsing, calibration, transfer and recovery.
- `Center.cs` and `ProfilePages.cs` contain the WPF interface.
- `Start.cs` includes the application entry point and synthetic self-tests.

Reproduce problems using generated fixtures and the fake store where possible. Run the [build and self-test](README.md#build-and-test) locally before proposing changes. Never commit device exports or remove model checks to force compatibility.

## По-русски

В сообщении об ошибке укажи версию программы, модель часов, версию прошивки и Windows. Опиши шаги, ожидаемый результат и что произошло. Не загружай файлы с часов, журналы, резервные копии, ключи подписи, серийные номера и скриншоты с личными данными.
