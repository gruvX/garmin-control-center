using System.IO;
using System.IO.Compression;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using MediaDevices;
namespace Control;

record Snapshot(DateTime Time, string Path, Settings Data, int Count, int Profiles, int Good);
record Pending(uint Unit, Dictionary<string, int> Changes, string Hash, string Backup);
record Draft(uint Unit, Dictionary<string, int> Changes);
static class Vault
{
    public static string Home = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "GarminControlCenter", "f9pro");
    public static string Work => Path.Combine(Home, "ControlCenter");
    public static string Hash(byte[] b) => Convert.ToHexString(SHA256.HashData(b));
    internal static byte[] Open(string f) => ProtectedData.Unprotect(File.ReadAllBytes(f), null, DataProtectionScope.CurrentUser);
    public static void Save(string f, byte[] b, bool replace = false)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(f)!);
        string tmp = f + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try
        {
            File.WriteAllBytes(tmp, ProtectedData.Protect(b, null, DataProtectionScope.CurrentUser));
            if (!Open(tmp).SequenceEqual(b)) throw new IOException("Не удалось проверить локальную копию.");
            File.Move(tmp, f, replace);
        }
        finally { if (File.Exists(tmp)) File.Delete(tmp); }
    }
    public static T? Get<T>(string key) where T : class
    {
        string p = Path.Combine(Work, key + ".dpapi"); return File.Exists(p) ? JsonSerializer.Deserialize<T>(Open(p)) : null;
    }
    public static void Set(string key, object? o)
    {
        string p = Path.Combine(Work, key + ".dpapi");
        if (o == null) { if (File.Exists(p)) File.Delete(p); return; }
        Save(p, JsonSerializer.SerializeToUtf8Bytes(o), true);
    }
    public static string Stamp => DateTime.Now.ToString("yyyyMMdd-HHmmss-fff");
    public static IEnumerable<string> Paths() => Directory.Exists(Home) ? Directory.GetDirectories(Home)
        .Select(p => Path.Combine(p, "Settings.zip.dpapi")).Where(File.Exists).OrderByDescending(File.GetLastWriteTimeUtc) : [];
    public static Snapshot Read(string path)
    {
        using var zip = new ZipArchive(new MemoryStream(Open(path)), ZipArchiveMode.Read);
        int n = 0, ok = 0; Settings? s = null;
        foreach (var e in zip.Entries)
        {
            bool settings = e.FullName.Equals("Settings/Settings.fit", StringComparison.OrdinalIgnoreCase);
            bool sport = e.FullName.StartsWith("Sports/", StringComparison.OrdinalIgnoreCase) && e.FullName.EndsWith(".fit", StringComparison.OrdinalIgnoreCase);
            if (!settings && !sport) continue;
            using var input = e.Open(); using var content = new MemoryStream(); input.CopyTo(content);
            if (settings) s = new(content.ToArray());
            if (sport) { n++; if (Settings.Valid(content.ToArray())) ok++; }
        }
        return new(File.GetLastWriteTime(path), path, s ?? throw new InvalidDataException(), zip.Entries.Count, n, ok);
    }
    public static Snapshot Write(Dictionary<string, byte[]> files)
    {
        using var ms = new MemoryStream();
        using (var z = new ZipArchive(ms, ZipArchiveMode.Create, true))
        {
            foreach (var (name, bytes) in files) { using var entry = z.CreateEntry(name.Replace('\\', '/')).Open(); entry.Write(bytes); }
        }
        string p = Path.Combine(Home, Stamp, "Settings.zip.dpapi"); Save(p, ms.ToArray());
        var r = Read(p); if (!r.Data.Raw.SequenceEqual(files[Usb.FileName]) || r.Count != files.Count) throw new IOException("Копия не прошла проверку.");
        return r;
    }

}
record Live(Descriptor Device, Settings Data, double Free, double Total, int? Battery, string[] Apps, string[] Queue, string[] Logs, DateTime At,
    ProfileState? Profile = null, UsageSample? Usage = null, bool Clean = false, bool Interrupted = false);
interface IStore : IDisposable
{
    byte[] Read(string path);
    bool Exists(string path);
    void Upload(string path, byte[] bytes);
    void Rename(string path, string newName);
    void Remove(string path);
    string[] Files(string dir);
}
sealed class DeviceError(string msg) : Exception(msg);
sealed class Usb : IStore
{
    internal const string FileName = @"Settings\Settings.fit", New = @"NewFiles\Settings.fit";
    readonly MediaDevice d;
    const string Root = @"\Internal Storage\GARMIN\";
    public Usb()
    {
        var devices = MediaDeviceManager.Instance.GetDevices()?.ToList() ?? [];
        var matches = devices.Where(x => x.FriendlyName == Descriptor.Model).ToArray();
        foreach (var device in devices) if (matches.Length != 1 || device != matches[0]) device.Dispose();
        if (matches.Length != 1) throw new DeviceError(matches.Length == 0 ? "Нет USB" : "Подключено несколько fēnix");
        d = matches[0];
        try { d.Connect(); if (!d.DirectoryExists(Root.TrimEnd('\\'))) throw new DeviceError("USB занят"); }
        catch { Dispose(); throw; }
    }
    public void Dispose() { try { if (d.IsConnected) d.Disconnect(); } finally { d.Dispose(); } }
    public bool Exists(string path) => d.FileExists(Root + path);
    public byte[] Read(string path)
    {
        using var m = new MemoryStream(); d.DownloadFile(Root + path, m); return m.ToArray();
    }
    public void Upload(string path, byte[] b) { if (Exists(path)) throw new IOException("Файл уже существует."); using var m = new MemoryStream(b); d.UploadFile(m, Root + path); }
    public void Rename(string path, string newName) => d.Rename(Root + path, newName);
    public void Remove(string path) => d.DeleteFile(Root + path);
    public string[] Files(string dir) => d.GetFiles(Root + dir).Select(f => Path.GetFileName(f)!).ToArray();
    public static (Descriptor dev, Settings fit) Identity(IStore s)
    {
        var dev = Descriptor.Parse(s.Read("GarminDevice.xml"));
        var fit = new Settings(s.Read(FileName));
        if (dev.Unit != fit.Unit) throw new DeviceError("Не совпадает идентификатор часов");
        return (dev, fit);
    }
    public Live Scan()
    {
        var (dev, fit) = Identity(this); double free = 0, total = 0; int? battery = null;
        try { var disk = d.GetDrives().First(); free = disk.AvailableFreeSpace / 1e9; total = disk.TotalSize / 1e9; } catch { }
        try { int n = (int)(d.PowerLevel ?? 0); if (n is >= 1 and <= 100) battery = n; } catch { }
        var logs = new List<string>();
        foreach (var path in new[] { @"Apps\Logs\CIQ_LOG.YML", @"Apps\Logs\CIQ_LOG.TXT", @"EVNTLOGS\ERR_LOG.TXT", @"Debug\ERR_LOG.TXT" })
        {
            try
            {
                if (!Exists(path)) continue;
                var text = Encoding.UTF8.GetString(Read(path));
                if (text.Trim('\0', ' ', '\r', '\n').Length > 0)
                {
                    var last = text.Split('\n').LastOrDefault(l => l.Trim().StartsWith("Error:") && l.Length < 120);
                    logs.Add(Path.GetFileName(path) + "   ·   " + (last?.Trim() ?? "есть записи"));
                }
            }
            catch { }
        }
        ProfileState? state = null; UsageSample? usage = null; bool clean = false; bool interrupted = false;
        try
        {
            interrupted = Exists(FocusTransfer.Old) || Exists(FocusTransfer.Tmp) || !Exists(FocusData.FileName);
            var raw = Read(FocusData.FileName);
            _ = new FocusData(raw);
            state = new(dev.Unit, dev.Version, raw, DateTime.Now);
            clean = FocusTransfer.SafeQueue(this);
        }
        catch { }
        try { usage = UsageSample.Read(Encoding.UTF8.GetString(Read(@"Debug\usage.log"))); } catch { }
        return new(dev, fit, free, total, battery, Files("Apps").Where(x => x.EndsWith(".prg", StringComparison.OrdinalIgnoreCase)).ToArray(), Files("NewFiles"), logs.ToArray(), DateTime.Now, state, usage, clean, interrupted);
    }
    public Snapshot Backup(Settings expected, bool full)
    {
        var files = new Dictionary<string, byte[]>(StringComparer.OrdinalIgnoreCase) { { FileName, expected.Raw } };
        if (full)
        {
            foreach (var dir in new[] { "Settings", "Sports", @"Apps\Settings", @"Backup\Backups" })
            {
                if (!d.DirectoryExists(Root + dir)) continue;
                foreach (var name in Files(dir))
                {
                    var key = Path.Combine(dir, name);
                    if (files.ContainsKey(key)) continue;
                    if (dir == @"Backup\Backups" || new[] { ".set", ".bin", ".fit" }.Contains(Path.GetExtension(name).ToLowerInvariant())) files[key] = Read(key);
                }
            }
        }
        if (!Read(FileName).SequenceEqual(expected.Raw)) throw new DeviceError("Настройки изменились. Повтори чтение.");
        return Vault.Write(files);
    }
    static void CheckSource(IStore s, Live live, bool settings)
    {
        var (dev, raw) = Identity(s);
        if (dev != live.Device || !raw.Raw.SequenceEqual(live.Data.Raw)) throw new DeviceError("Источник изменился. Обнови данные перед записью.");
        if (settings && !dev.Import) throw new DeviceError("Часы не объявили приём настроек.");
        if (!FocusTransfer.SafeQueue(s) || Vault.Get<FocusReceipt>("focus-sent") != null) throw new DeviceError("Дождись завершения импорта Garmin.");
        if (Vault.Get<Pending>("pending") != null) throw new DeviceError("Прошлая запись ещё не проверена.");
    }
    public static void Apply(IStore s, Live live, Dictionary<string, int> delta)
    {
        CheckSource(s, live, true);
        var existing = s.Files("NewFiles").ToDictionary(n => n, n => Vault.Hash(s.Read(Path.Combine("NewFiles", n))));
        var b = delta.Count == 1 && delta.TryGetValue("power", out var power) ? live.Data.PatchEnergy(PowerProof.Find(live), power) : live.Data.Patch(delta);
        var before = Vault.Write(new() { { FileName, live.Data.Raw } });
        var pending = new Pending(live.Data.Unit, delta, Vault.Hash(b), before.Path);
        string tmp = @"NewFiles\GCC" + Guid.NewGuid().ToString("N")[..5] + ".tmp";
        CheckSource(s, live, true);
        Vault.Set("pending", pending);
        try
        {
            s.Upload(tmp, b);
            if (!s.Read(tmp).SequenceEqual(b)) throw new IOException("Проверка передачи не прошла.");
            if (s.Exists(New) || s.Files("NewFiles").Length != 1 + existing.Count || !s.Read(FileName).SequenceEqual(live.Data.Raw)
               || existing.Any(kv => Vault.Hash(s.Read(Path.Combine("NewFiles", kv.Key))) != kv.Value)) throw new DeviceError("Во время отправки данные изменились.");
            s.Rename(tmp, "Settings.fit");
            if (!s.Read(New).SequenceEqual(b)) throw new DeviceError("Не удалось подтвердить передачу. Проверь очередь.");
        }
        catch
        {
            if (s.Exists(tmp) && s.Read(tmp).SequenceEqual(b)) s.Remove(tmp);
            if (!s.Exists(New)) Vault.Set("pending", null);
            throw;
        }
    }
    public static string Verify(Live live, Pending p)
    {
        if (p.Unit != live.Data.Unit) return "Ожидаются исходные часы";
        if (live.Queue.Contains("Settings.fit", StringComparer.OrdinalIgnoreCase)) return "Передано. Часы ещё не обработали файл";
        if (p.Changes.TryGetValue("power", out var v))
        {
            try { return live.Data.EnergyValue(PowerProof.Find(live)) == v ? "Значение энергосбережения подтверждено в FIT" : "Значение энергосбережения в FIT не совпало"; }
            catch { return "Невозможно проверить настройку питания на этой прошивке."; }
        }
        var failed = p.Changes.Where(kv => !live.Data.Values.TryGetValue(kv.Key, out var actual) || kv.Value != actual).Select(kv => Settings.For(kv.Key).Name).ToArray();
        return failed.Length == 0 ? "Подтверждено чтением с часов" : "Не подтверждено: " + string.Join(", ", failed);
    }
    public static void Install(IStore s, Live live, string file, byte[] b)
    {
        CheckSource(s, live, false);
        if (!Regex.IsMatch(file, @"\A[A-Za-z0-9][A-Za-z0-9_-]{0,62}\.[Pp][Rr][Gg]\z")
           || Regex.IsMatch(file, @"\A(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])\.", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant))
            throw new InvalidDataException("Используй имя из 1–63 латинских букв, цифр, дефисов или подчёркиваний и расширение .prg.");
        var path = @"Apps\" + file;
        if (b.Length < 1024 || b.Length > 10_000_000) throw new InvalidDataException("Неверный размер программы.");
        byte[]? old = s.Exists(path) ? s.Read(path) : null;
        if (old != null)
        {
            if (old.Length < 1) throw new DeviceError("Не удалось прочитать предыдущую версию.");
            if (old.SequenceEqual(b)) throw new DeviceError("Эта версия уже установлена.");
            Vault.Save(Path.Combine(Vault.Work, "Faces", Vault.Stamp + "-" + file + ".dpapi"), old);
        }
        var tmp = @"Apps\GCC" + Guid.NewGuid().ToString("N")[..5] + ".tmp";
        var bak = "GCC" + Guid.NewGuid().ToString("N")[..5] + ".bak";
        var prior = @"Apps\" + bak;
        s.Upload(tmp, b);
        try
        {
            if (!s.Read(tmp).SequenceEqual(b)) throw new IOException("Передача прервана.");
            if (old != null)
            {
                if (s.Exists(prior) || !s.Read(path).SequenceEqual(old)) throw new DeviceError("Файл на часах изменился.");
                s.Rename(path, bak);
            }
            s.Rename(tmp, file);
            if (!s.Read(path).SequenceEqual(b)) throw new IOException("Ошибка контрольного чтения.");
        }
        catch
        {
            if (old != null && s.Exists(prior) && !s.Exists(path)) s.Rename(prior, file);
            if (s.Exists(tmp) && s.Read(tmp).SequenceEqual(b)) s.Remove(tmp);
            throw;
        }
        if (old != null && s.Exists(prior) && s.Read(prior).SequenceEqual(old)) s.Remove(prior);
    }
}
