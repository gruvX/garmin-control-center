# Reporting problems

Please use [Issues](https://github.com/gruvX/garmin-control-center/issues) in English, Russian or Latvian. Give the app version, watch model, firmware, Windows version, steps, expected result and actual result. Say whether the problem occurred during inspection, preview, transfer or reconnect.

**Keep personal data private.** Never attach GarminDevice.xml, FIT or BIN files, DPAPI backups, original logs, signing material, serial numbers or unredacted screenshots. For model requests, send only the commercial name and firmware version. Avoid testing writes on unsupported watches.

## Interface translations

The desktop strings in `ui/app.js` use English, Russian and Latvian in that order. The `Languages.json` catalog maps Russian settings labels to their English and Latvian translations. Keep stored keys language independent.

## Code layout

- `src/main.rs` hosts the embedded interface and dispatches messages to the Rust worker.
- `src/engine.rs` manages sessions, editor state, review and confirmation.
- `src/fit.rs` and `src/schema.json` parse, edit and recheck FIT settings.
- `src/store.rs` and `src/wpd.rs` support removable volumes and MTP.
- `src/device.rs` checks identity and handles transfers.
- `src/vault.rs` handles Windows DPAPI, ZIP archives and saved drafts.
- `src/profile.rs` validates profiles, calibration and recovery.
- `src/desktop.rs` handles Windows dialogs and language selection.
- The free editor is in `ui/designer.js`, `ui/designer.css`, `src/composer.rs` and `face/Composer.mc`. Use only synthetic fixtures for screenshots and SDK tests.
- `src/studio.rs`, `ui/studio.js`, `ui/studio.css` `face/digits.json` and `face/Studio.mc` implement local design, preview, source generation and optional compilation.
- `src/tests.rs` exercises simulated devices in isolated temporary folders.

Reproduce problems using generated fixtures and the fake store where possible. Run the [build and self-test](README.md#build-and-test) locally before proposing changes. Never commit device exports or remove model checks to force compatibility.

## По-русски

В сообщении об ошибке укажи версию программы, модель часов, версию прошивки и Windows. Опиши шаги, ожидаемый результат и что произошло. Не загружай файлы с часов, журналы, резервные копии, ключи подписи, серийные номера и скриншоты с личными данными.
