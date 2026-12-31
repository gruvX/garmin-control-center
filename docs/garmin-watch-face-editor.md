# How to make a Garmin watch face from scratch on Windows

Build a digital watch face in WristQuay 4.0 with two progress rings, a heart rate graph and a custom typeface. Then check the active and Always On screens side by side. You can start without connecting a watch.

![Ion watch face with editable layers, font import and lighting controls](studio.png)

## Start with an empty dial

Download [WristQuay for Windows x64](https://github.com/gruvX/garmin-control-center/releases/download/v4.0.0/WristQuay-4.0.0-win-x64.zip), extract the ZIP and open **wristquay.exe**. Select **Face Studio → Blank**. To explore the finished composition first, select **Ion**. The **Dial gallery** in the sidebar has nine templates. Try **Aurum** for analog hands or **Vector Steel** for a hybrid face. Choose **Edit in Studio** to customize either one. Save edits before switching designs.

Choose **Time** from the bottom toolbar. Set X to **233**, Y to **216** and size to **105**. The design grid is 466 units across, so X = 233 centers the time regardless of target resolution. Choose HH:MM and Bahnschrift. A time with seconds needs more width. Reduce the size before turning them on.

## Add a typeface and a personal mark

With Time selected, choose **Import font**. The editor accepts TTF, OTF, WOFF or WOFF2 up to 3 MB. A project has one imported typeface slot. Replacing it changes every layer using that slot. Check that the font contains digits, punctuation and any letters you plan to use.

Choose **Icon**, then select a built-in symbol or import an SVG, PNG, JPG or WebP up to 8 MB. A transparent PNG is useful over a photograph. For an icon next to a live reading, add **Metric** separately, choose its data source and align the two elements using the same Y coordinate.

## Build the rings and heart rate graph

1. Add **Ring**. Choose **Step goal · %**, a 360° arc, size **438** and stroke **9**. Center it at **233, 233** and choose mint.
2. Duplicate the ring, change its source to **Battery**, choose violet and reduce the diameter to **417** and the stroke to **5**. Each ring now follows a different reading. The preview uses example values.
3. Add **Graph** at **233, 312**. Try width **219**, height **41** and stroke **3**. Choose a line for a continuous shape or bars to distinguish the individual samples. The generated program requests up to 24 recent heart rate records and skips missing readings. With fewer than two usable readings it shows a dash.
4. Add a **Panel** behind the time. Set its width to **342**, height to **121** and depth to **6**. Live fields sit above the artwork. Use the up and down buttons to change order within either group.

## Keep the design legible

Drag a layer to move it. Use corner handles or the wheel to resize. Arrow keys move the selected layer by one unit and Shift increases the step to ten. Lock finished layers and use the eye button to compare alternatives. Ctrl+Z undoes an edit and Ctrl+Y restores it.

Try **Glow** at 8 and **Depth** at 3. If two digits start to blend, reduce glow before increasing brightness. For a photo background, hold Alt while dragging over another layer to frame the picture. The gradient can hold detail in the sky while darkening the area behind data fields.

![Photo watch face with a mountain background and adjustable gradient](photo.png)

Use the expand button above the preview to see both modes at once. Choose **PNG** under either preview for a 466 × 466 image. The example below shows which Vector Steel hands stay visible in Always On.

![Vector Steel in active and Always On modes](compare.png)

Switch to **Always On**. Free compositions use simplified time or a black screen. Check the time at the smaller preview size too. The graph, rings, photos and glow are left out in this mode. The PC preview cannot predict actual battery life.

## Build a Connect IQ program locally

**Save** stores an editable project and generates Monkey C source. The build step also needs Java, the [Garmin Connect IQ SDK](https://developer.garmin.com/connect-iq/sdk/) and the device profile matching your exact watch. In **Build**, select the profile, then choose **Build .prg**. Open **Project folder** to find the program and compiler log. A custom composition needs a visible time layer or both an hour and a minute hand to compile.

A successful compilation confirms that the SDK accepted the project. Display, performance and battery use still need verification on your target. The ring and graph use simpler lighting on the device. Transfer is optional and separate. Studio's direct transfer is limited to the fēnix 9 Pro inReach 51 mm.

## Garmin settings, backup and USB access

Changing the face does not change system preferences. To inspect the settings a watch exposes over USB, finish Garmin Express updates, connect one watch in file-transfer mode and select **Refresh** in WristQuay. Use **Back up** before preparing changes. In **Settings**, inspect units, time format and available display options. Press **Ctrl + K** to find a setting. **Review changes** compares current and proposed values before any transfer. After sending, let copying and updates finish. Disconnect USB, wait for the watch face and reconnect to read back the values. If the screen stays unchanged, choose **Verify with watch**.

The available fields depend on the watch, firmware and FIT files. Some watches provide only a device overview. System brightness, gestures and always-on display controls are separate from the watch face preview. See the [compatibility table](https://github.com/gruvX/garmin-control-center#compatibility) before using experimental writes.

## Before sharing a project

Use fonts, images and icons you have permission to distribute. An editable project contains the imported font and a resized copy of the full photo, including pixels outside the crop. A compiled watch face contains rendered artwork and glyphs. Keep personal projects, signing keys, logs and device backups private.

[Get WristQuay on GitHub](https://github.com/gruvX/garmin-control-center) · [Русская версия](garmin-watch-face-editor.ru.md)
