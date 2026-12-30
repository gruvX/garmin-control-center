# How to make a Garmin watch face from scratch on Windows

A digital watch face has to answer one question in a glance. Start with the time. Then give each extra element a job. In this walkthrough you will build a dark dial with two progress rings, a heart rate graph and a custom typeface using WristQuay Face Studio. You can design it without connecting your watch.

![Ion watch face with editable layers, font import and lighting controls](studio.png)

## Start with an empty dial

Download [WristQuay for Windows x64](https://github.com/gruvX/garmin-control-center/releases/latest), extract the ZIP and open **wristquay.exe**. Select **Face Studio → Blank**. To explore the finished composition first, select **Ion**. Use **Gallery** for the six older templates. Save edits before switching designs.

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

Switch to **Always On**. Free compositions use simplified time or a black screen. Check the time at the smaller preview size too. The graph, rings, photos and glow are left out in this mode. The PC preview cannot predict actual battery life.

## Build a Connect IQ program locally

**Save** stores an editable project and generates Monkey C source. The build step also needs Java, the [Garmin Connect IQ SDK](https://developer.garmin.com/connect-iq/sdk/) and the device profile matching your exact watch. In **Build**, select the profile, then choose **Build .prg**. Open **Project folder** to find the program and compiler log. A visible time layer is required for a free composition to compile.

A successful compilation confirms that the SDK accepted the project. Display, performance and battery use still need verification on your target. The ring and graph use simpler lighting on the device. Transfer is optional and separate. Studio's direct transfer is limited to the fēnix 9 Pro inReach 51 mm.

## Garmin settings, backup and USB access

Changing the face does not change system preferences. To inspect the settings a watch exposes over USB, finish Garmin Express updates, connect one watch in file-transfer mode and select **Refresh** in WristQuay. Use **Back up** before preparing changes. In **Settings**, inspect units, time format and available display options. **Review changes** compares the current and proposed values before any transfer.

The available fields depend on the watch, firmware and FIT files. Some watches provide only a device overview. System brightness, gestures and always-on display controls are separate from the watch face preview. See the [compatibility table](https://github.com/gruvX/garmin-control-center#compatibility) before using experimental writes.

## Before sharing a project

Use fonts, images and icons you have permission to distribute. An editable project contains the imported font and a resized copy of the full photo, including pixels outside the crop. A compiled watch face contains rendered artwork and glyphs. Keep personal projects, signing keys, logs and device backups private.

[Get WristQuay on GitHub](https://github.com/gruvX/garmin-control-center) · [Русская версия](garmin-watch-face-editor.ru.md)
