using System.IO;
using System.Text;
using System.Windows;
using System.Buffers.Binary;
namespace Control;

static class Start
{
    public static bool ExperimentalProfiles { get; private set; }
    [STAThread]
    public static int Main(string[] args)
    {
        ExperimentalProfiles = args.Contains("--experimental-profiles");
        if (args.Contains("--selftest"))
        {
            try { Test.Run(args.Contains("--preview")); return 0; }
            catch (Exception e) { Console.Error.WriteLine(e); return 1; }
        }
        L.Init();
        using var guard = new Mutex(true, @"Local\GarminControlCenter.Personal", out bool single);
        if (args.Contains("--bridge")) return Bridge.Run(single);
        if (!single) { MessageBox.Show(L.Get("Garmin Control Center уже запущен. Открой окно на панели задач.")); return 0; }
        var app = new Application();
        app.DispatcherUnhandledException += (s, e) => { e.Handled = true; MessageBox.Show(L.Get("Операция прервана. ") + (e.Exception is DeviceError or InvalidDataException ? e.Exception.Message : L.Get("Обнови данные и проверь доступ к устройству.")), "Garmin Control Center"); };
        Vault.Resume();
        var window = new Center();
        if (args.Length == 2 && args[0] == "--page" && int.TryParse(args[1], out var page) && page >= 0 && page <= 8)
            window.Loaded += async (_, _) => { await Task.Delay(350); window.Go(page); };
        return app.Run(window);
    }
}
sealed class Fake : IStore
{
    public Dictionary<string, byte[]> FilesMap = new(StringComparer.OrdinalIgnoreCase);
    public bool Corrupt, FailRename;
    public void Dispose() { }
    public bool HasDirectory(string path) => true;
    public bool Exists(string path) => FilesMap.ContainsKey(path);
    public byte[] Read(string path) => FilesMap[path];
    public string[] Files(string dir) => FilesMap.Keys.Where(k => k.StartsWith(dir + "\\")).Select(k => Path.GetFileName(k)).ToArray();
    public void Upload(string path, byte[] b) => FilesMap.Add(path, Corrupt ? b[..^1] : b);
    public void Remove(string path) => FilesMap.Remove(path);
    public void Rename(string path, string name)
    {
        if (FailRename && path.EndsWith(".tmp")) throw new IOException();
        FilesMap.Add(Path.Combine(Path.GetDirectoryName(path)!, name), Read(path)); Remove(path);
    }
}
static class Test
{
    // A small synthetic FIT file. No watch, SDK, account or data export required.
    internal static byte[] Fixture(IEnumerable<Option>? fields = null)
    {
        var data = new List<byte> { 64, 0, 0, 0, 0, 2, 0, 1, 0, 3, 4, 140, 0, 2, 57, 48, 0, 0 };
        foreach (var row in (fields ?? Settings.Schema).GroupBy(o => o.M))
        {
            data.AddRange([64, 0, 0, (byte)row.Key, 0, (byte)row.Count()]);
            foreach (var o in row) data.AddRange([(byte)o.F, (byte)(o.Time ? 4 : 1), (byte)(o.Time ? 134 : 0)]);
            data.Add(0);
            foreach (var o in row)
            {
                if (o.Time) data.AddRange(BitConverter.GetBytes(o.Key == "sleep" ? 22 * 3600 : 6 * 3600));
                else data.Add((byte)(o.Key is "time" or "depth" or "move" or "activity" or "wrist" ? 1 : 0));
            }
        }
        byte[] raw = new byte[14 + data.Count + 2]; raw[0] = 14; raw[1] = 16;
        BinaryPrimitives.WriteInt32LittleEndian(raw.AsSpan(4), data.Count);
        ".FIT"u8.CopyTo(raw.AsSpan(8));
        BinaryPrimitives.WriteUInt16LittleEndian(raw.AsSpan(12), Settings.Crc(raw.AsSpan(0, 12)));
        data.CopyTo(raw, 14);
        BinaryPrimitives.WriteUInt16LittleEndian(raw.AsSpan(raw.Length - 2), Settings.Crc(raw.AsSpan(0, raw.Length - 2)));
        return raw;
    }
    static byte[] Profile()
    {
        byte[] group = [10, 2, 8, 1, 42, 9, 24, 2, 40, 1, 80, 8, 128, 1, 1];
        return [8, 44, 18, 51, 10, 15, .. group, 18, 15, .. group, 26, 15, .. group, 34, 2, 10, 0, 50, 32, .. new byte[32]];
    }
    public static void Run(bool preview)
    {
        Vault.Home = Path.Combine(Path.GetTempPath(), "GarminControlCenter", "Tests", Guid.NewGuid().ToString("N"));
        try { RunChecks(preview); }
        finally
        {
            if (Directory.Exists(Vault.Home) && Guid.TryParseExact(Path.GetFileName(Vault.Home), "N", out _))
                Directory.Delete(Vault.Home, true);
        }
    }
    static void RunChecks(bool preview)
    {

        static void Assert(bool b) { if (!b) throw new Exception("Test failed."); }
        static void Reject(Action a) { try { a(); } catch { return; } throw new Exception("Unexpected success."); }
        var backup = Vault.Write(new() { { Usb.FileName, Fixture() }, { FocusData.FileName, Profile() } });
        var original = FocusTransfer.SnapshotOf(backup, "8.26")!;
        var xml = Encoding.UTF8.GetBytes($"""
            <Device><Id>12345</Id><Model><Description>{Descriptor.Model}</Description><SoftwareVersion>826</SoftwareVersion></Model>
            <DataType><Name>FIT_TYPE_2</Name><File><TransferDirection>InputToUnit</TransferDirection>
            <Location><Path>Garmin/NewFiles</Path><FileExtension>FIT</FileExtension></Location></File></DataType></Device>
            """);
        var d = Descriptor.Parse(xml); var s = backup.Data;
        Assert(d.Unit == s.Unit && d.Import);
        var edits = Settings.Schema.Where(s.Editable).ToDictionary(o => o.Key, o => o.Time ? (s.Values[o.Key] + 60) % 86400 : 1 - s.Values[o.Key]);
        Assert(edits.Count == 27);
        L.Test();
        var units = new Dictionary<string, int> { { "depth", 0 }, { "time", 0 } };
        s.SetUnits(units, 1);
        Assert(units.Count == 8 && units["depth"] == 0 && units["time"] == 0);
        s.SetUnits(units, 0);
        Assert(units.Count == 2 && units["depth"] == 0);
        var partial = new Settings(Fixture(Settings.Schema.Where(o => o.Key is "time" or "sleep" or "distance")));
        Assert(!partial.Editable(Settings.For("sleep")) && partial.Editable(Settings.For("time")));
        var partialDraft = new Dictionary<string, int>();
        partial.SetUnits(partialDraft, 1);
        Assert(partialDraft.Count == 1 && partialDraft["distance"] == 1);
        Reject(() => partial.Patch(new Dictionary<string, int> { { "wake", 3600 } }));
        foreach (var field in Settings.Schema.Where(s.Editable).Where(o => !o.Time))
        {
            for (int i = 0; i < field.Values.Length; i++)
                if (i != s.Values[field.Key])
                    Assert(new Settings(s.Patch(new Dictionary<string, int> { { field.Key, i } })).Values[field.Key] == i);
            Reject(() => s.Patch(new Dictionary<string, int> { { field.Key, field.Values.Length } }));
        }
        Console.WriteLine($"Snapshot {backup.Count} entries / {backup.Good} valid of {backup.Profiles} profiles. FIT {s.Messages} messages, {s.Values.Count} fields, {edits.Count} editable.");
        foreach (var x in edits)
        {
            var a = s.Patch(new Dictionary<string, int>() { { x.Key, x.Value } });
            var b = new Settings(a); Assert(s.Raw.SequenceEqual(b.Patch(new Dictionary<string, int>() { { x.Key, s.Values[x.Key] } })));
        }
        var invalid = (byte[])s.Raw.Clone(); invalid[90] ^= 1;
        Reject(() => new Settings(invalid)); Reject(() => new Settings(invalid[..30]));
        Reject(() => s.Patch(new Dictionary<string, int>() { { "bluetooth", 0 } })); Reject(() => s.Patch(new Dictionary<string, int>() { { "move", 3 } }));
        var live = new Live(d, s, 1, 1, null, [], [], [], DateTime.Now, Clean: true, AppsAvailable: true);
        using var sim = new Fake(); sim.FilesMap["GarminDevice.xml"] = xml; sim.FilesMap[Usb.FileName] = s.Raw;
        Reject(() => Usb.Apply(sim, live with { Device = d with { Import = false } }, edits));
        sim.FilesMap[Usb.New] = s.Raw; Reject(() => Usb.Apply(sim, live, edits)); sim.Remove(Usb.New);
        sim.FilesMap[Usb.FileName] = s.Patch(edits); Reject(() => Usb.Apply(sim, live, edits)); sim.FilesMap[Usb.FileName] = s.Raw;
        sim.Corrupt = true; Reject(() => Usb.Apply(sim, live, edits)); Assert(!sim.Exists(Usb.New)); sim.Corrupt = false;
        sim.FilesMap.Keys.Where(k => k.EndsWith(".tmp")).ToList().ForEach(sim.Remove);
        Usb.Apply(sim, live, edits);
        var p = Vault.Get<Pending>("pending")!; var ready = new Settings(sim.Read(Usb.New)); Assert(ready.Raw.SequenceEqual(s.Patch(edits)));
        Assert(Usb.Verify(live, p).StartsWith("Не "));
        Assert(Usb.Verify(live with { Queue = ["Settings.fit"] }, p).StartsWith("Передано"));
        Assert(Usb.Verify(live with { Data = ready }, p).StartsWith("Подтверждено")); sim.Remove(Usb.New); Vault.Set("pending", null);
        const string face = "Demo.prg";
        var old = new byte[4096]; var replacement = (byte[])old.Clone(); replacement[^1] ^= 1;
        Reject(() => Usb.Install(sim, live, @"..\Demo.prg", old));
        Reject(() => Usb.Install(sim, live, "CON.prg", old));
        Usb.Install(sim, live, face, old);
        sim.FailRename = true; Reject(() => Usb.Install(sim, live, face, replacement));
        Assert(sim.Read(@"Apps\" + face).SequenceEqual(old));
        sim.FailRename = false; Usb.Install(sim, live, face, replacement);
        Assert(sim.Read(@"Apps\" + face).SequenceEqual(replacement));
        Console.WriteLine("OK round trips, integrity, bounds, stale state, queue, damaged upload, verification and face rollback. No physical writes.");
        var data = new FocusData(original.Bytes); Assert(data.Version == 44 && data.Apps > 0);
        Reject(() => new FocusData(original.Bytes[..21]));
        var rules = FocusTransfer.Rules(original);
        var chosen = new Dictionary<string, int> { { "1.5.3", data.Get("1.5.3") == 3 ? 2 : 3 } };
        var desired = data.Patch(chosen, rules); var alt = original with { Bytes = desired };
        Assert(desired.Zip(original.Bytes).Count(t => t.First != t.Second) == 1);
        var learn = new LearnStart(original, FocusData.Topics[0], "1.5.", FocusData.Bright[data.Get("1.5.3")], FocusData.Bright[chosen["1.5.3"]]);
        Assert(FocusData.Learn(learn, alt).Path == "1.5.3");
        Reject(() => data.Patch(new() { { "1.5.3", 100 } }, rules)); Reject(() => data.Patch(new() { { "1.1.1", 0 } }, rules));
        var more = new Dictionary<string, int>(chosen) { { "2.5.10", data.Get("2.5.10") == 8 ? 15 : 8 } };
        Reject(() => FocusData.Learn(learn, original with { Bytes = data.Patch(more, rules) }));
        foreach (var (key, topic) in new[] { ("1.5.16", 3), ("1.5.5", 2), ("1.1.1", 5) })
        {
            var change = (byte[])data.Raw.Clone(); change[data.Fields[key].Index] ^= 1; int markValue = data.Get(key);
            var l = FocusData.Learn(new(original, FocusData.Topics[topic], key[..4], FocusData.Toggle[markValue], FocusData.Toggle[1 - markValue]), original with { Bytes = change });
            Assert(data.Patch(new() { { key, 1 - markValue } }, data.Rules(1, [l])).SequenceEqual(change));
        }
        var firmware = System.Xml.Linq.XDocument.Load(new MemoryStream(xml));
        firmware.Descendants().First(el => el.Name.LocalName == "SoftwareVersion").Value = "826";
        sim.FilesMap["GarminDevice.xml"] = Encoding.UTF8.GetBytes(firmware.ToString());
        var fakeLive = live with { Device = Descriptor.Parse(sim.Read("GarminDevice.xml")), Profile = original, Clean = true };
        sim.FilesMap[FocusData.FileName] = original.Bytes;
        sim.Corrupt = true; Reject(() => FocusTransfer.Send(sim, fakeLive, original, chosen));
        Assert(sim.Read(FocusData.FileName).SequenceEqual(original.Bytes) && Vault.Get<FocusReceipt>("focus-sent") == null);
        sim.Corrupt = false;
        sim.FailRename = true; Reject(() => FocusTransfer.Send(sim, fakeLive, original, chosen));
        Assert(sim.Read(FocusData.FileName).SequenceEqual(original.Bytes) && !sim.Exists(FocusTransfer.Old) && !sim.Exists(FocusTransfer.Tmp));
        sim.FailRename = false;
        var receipt = FocusTransfer.Send(sim, fakeLive, original, chosen);
        Assert(sim.Read(FocusData.FileName).SequenceEqual(desired) && sim.Read(Usb.FileName).SequenceEqual(s.Raw));
        Reject(() => FocusTransfer.Verify(receipt, alt));
        Assert(FocusTransfer.Verify(receipt with { Removed = true }, alt).Accepted);
        Assert(!FocusTransfer.Verify(receipt with { Removed = true }, original).Accepted);
        Assert(FocusTransfer.SnapshotOf(Vault.Read(receipt.Backup), "8.26")!.Bytes.SequenceEqual(original.Bytes));
        Reject(() => s.IsolateSwitch(new Settings(s.Patch(edits))));
        Assert(UsageSample.Read("01-01-2024 00:00:00 UTC\nScreen Brightness: Medium\nTime in Always On Mode: 00:01:36 (96 sec)")?.Value(8) == "00:01:36");
        Console.WriteLine("OK focus parser, byte preservation, calibration, failed rename rollback, backup and reconnect checks.");
        Vault.Set("focus-sent", null);
        const string testName = "Forerunner 965";
        byte[] Metadata(string name, bool import = true) => Encoding.UTF8.GetBytes(Encoding.UTF8.GetString(xml)
            .Replace(Descriptor.Model, name).Replace("<Device>", "<Device xmlns=\"http://www.garmin.com/xmlschemas/GarminDevice/v2\">")
            .Replace("InputToUnit", import ? "InputToUnit" : "OutputFromUnit"));
        foreach (var name in new[] { testName, "Garmin Venu 3", "vívoactive 5", "fēnix 7X", "epix Pro", "Instinct 2", "Enduro 3", "tactix 7", "MARQ Athlete", "quatix 7", "Approach S70", "D2 Mach 1", "Descent Mk3" })
        {
            var watch = Descriptor.Parse(Metadata(name));
            Assert(watch.Name == name && watch.Writable && !watch.Advanced && !watch.Original);
            Assert(watch.Import && !Descriptor.Parse(Metadata(name, false)).Import);
            Assert(Settings.Schema.Count(o => watch.Allows(o.Key)) == 26 && !watch.Allows("depth"));
        }
        Assert(!Descriptor.Parse(Metadata("Edge 540")).Writable && !Descriptor.IsCandidate("Phone"));
        var testRoot = Path.Combine(Vault.Home, "simulated", "GARMIN");
        Directory.CreateDirectory(testRoot);
        using var disk = new DiskStore(testRoot);
        using var device = new Usb(new Connection(disk, "USB Drive", 1, 2, null));
        disk.Upload("GarminDevice.xml", Metadata(testName));
        Reject(() => disk.Read(@"..\outside.fit"));
        Reject(() => disk.Upload(@"C:\outside.fit", s.Raw));
        try { device.Scan(); throw new Exception("Missing FIT should yield basic info only."); }
        catch (LimitedDevice info) { Assert(info.Info.Device.Name == testName); }
        Directory.CreateDirectory(Path.Combine(testRoot, "Settings"));
        disk.Upload(Usb.FileName, s.Raw);
        var readOnly = device.Scan();
        Assert(!readOnly.Clean && readOnly.Profile == null && !readOnly.AppsAvailable);
        var basic = edits.Where(kv => readOnly.Device.Allows(kv.Key)).ToDictionary();
        Assert(basic.Count == 26);
        Reject(() => Usb.Apply(device, readOnly, basic));
        Directory.CreateDirectory(Path.Combine(testRoot, "NewFiles"));
        var secondary = device.Scan();
        Assert(secondary.Clean && !secondary.Interrupted && secondary.Transport == "USB Drive");
        Reject(() => Usb.Install(device, secondary, face, old));
        Reject(() => Usb.Apply(device, secondary, new() { { "depth", 0 } }));
        Reject(() => Usb.Apply(device, secondary, new() { { "power", 1 } }));
        disk.Upload(FocusData.FileName, original.Bytes);
        Assert(device.Scan().Profile != null && !device.Scan().Device.Advanced);
        Reject(() => FocusTransfer.Send(device, secondary with { Profile = original }, original, chosen));
        Assert(disk.Read(FocusData.FileName).SequenceEqual(original.Bytes));
        disk.Remove("GarminDevice.xml");
        disk.Upload("GarminDevice.xml", Metadata(testName, false));
        Reject(() => Usb.Apply(device, secondary, basic));
        Reject(() => Usb.Apply(device, device.Scan(), basic));
        disk.Remove("GarminDevice.xml");
        disk.Upload("GarminDevice.xml", Metadata(testName));
        Usb.Apply(device, secondary, basic);
        var roundTrip = new Settings(device.Read(Usb.New));
        Assert(basic.All(pair => roundTrip.Values[pair.Key] == pair.Value));
        Assert(roundTrip.Values["depth"] == s.Values["depth"]);
        Assert(device.Read(Usb.FileName).SequenceEqual(s.Raw));
        Vault.Set("pending", null);
        disk.Remove("GarminDevice.xml");
        disk.Upload("GarminDevice.xml", Encoding.UTF8.GetBytes(Encoding.UTF8.GetString(xml).Replace("12345", "12346")));
        try { device.Scan(); throw new Exception("Mismatched ID accepted."); }
        catch (LimitedDevice) { }
        // A synthetic, previously unknown device flag must survive a full off/on/off cycle.
        var marker = new Option(2, 197, "fixture", "flag", ["0", "1"]);
        var before = Fixture(Settings.Schema.Append(marker));
        var on = Fixture(Settings.Schema.Append(marker with { Key = "activity" }));
        var power = new PowerProof(12345, "12.34", before, on, before);
        Assert(new Settings(before).PatchEnergy(power, 1).SequenceEqual(on));
        Reject(() => (power with { After = on }).Key());
        Reject(() => (power with { Unit = 12346 }).Key());
        Reject(() => (power with { During = before }).Key());
        Vault.Set("power-proof", power);
        Reject(() => PowerProof.Find(secondary));
        Vault.Set("power-proof", null);
        Console.WriteLine("OK battery-saver round trip and rejection of changed firmware and ambiguous state.");
        var originalHome = Vault.Home;
        var originalBase = Vault.Base;
        try
        {
            Vault.Base = Path.Combine(originalHome, "scopes");
            Vault.Select(d); Vault.Set("draft", new Draft(d.Unit, basic));
            Vault.Select(d with { Unit = 12346 });
            Assert(Vault.Get<Draft>("draft") == null);
            Vault.Select(d); Assert(Vault.Get<Draft>("draft")?.Unit == d.Unit);
        }
        finally { Vault.Home = originalHome; Vault.Base = originalBase; }
        Console.WriteLine("OK 13 synthetic model names, missing FIT, removable storage, blocked writes, ID mismatch and separate device drafts.");
        var app = new Application();
        Vault.Base = Path.Combine(originalHome, "language-test");
        foreach (var language in new[] { "ru", "lv", "en" })
        {
            L.Save(language);
            L.Use("auto");
            L.Init();
            Assert(L.Active == language && L.Choice == language);
            var legend = FocusData.Learn(learn, alt);
            Assert(legend.Path == "1.5.3" && data.Rules(1, [legend]).Any(r => r.Label == FocusData.Topics[0]));
            Assert(s.Patch(edits).SequenceEqual(ready.Raw));
            var sample = new Center();
            sample.CheckPages(fakeLive, secondary with { Profile = original });
            if (!preview || language == "ru") continue;
            sample.PreviewPages(fakeLive with { Free = 12.5, Total = 32, Battery = 80 }, secondary);
        }
    }
}
