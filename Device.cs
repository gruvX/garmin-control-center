using System.IO;
using System.IO.Compression;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
namespace Control;

record Snapshot(DateTime Time, string Path, Settings Data, int Count, int Profiles, int Good);
record Pending(uint Unit, Dictionary<string, int> Changes, string Hash, string Backup);
record Draft(uint Unit, Dictionary<string, int> Changes);
static class Vault
{
    internal static string Base = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "GarminControlCenter");
    public static string Home = Path.Combine(Base, "f9pro"); // Retain access to snapshots from 1.1.1.
    public static void PreserveLegacy(Descriptor device)
    {
        if (Home != Path.Combine(Base, "f9pro") || Directory.Exists(Folder(device))) return;
        var latest = Paths().FirstOrDefault();
        if (latest == null) return;
        var owner = Read(latest).Data.Unit;
        var target = Folder(device with { Unit = owner });
        if (Directory.Exists(target)) return;
        // Leave the original files in place. Encrypted transfer receipts reference their absolute paths.
        foreach (var file in Directory.EnumerateFiles(Home, "*.dpapi", new EnumerationOptions { RecurseSubdirectories = true, AttributesToSkip = FileAttributes.ReparsePoint }))
        {
            var copy = Path.Combine(target, Path.GetRelativePath(Home, file));
            Directory.CreateDirectory(Path.GetDirectoryName(copy)!);
            File.Copy(file, copy, false);
        }
    }
    public static string Folder(Descriptor device) => Path.Combine(Base, "Devices", Hash(BitConverter.GetBytes(device.Unit))[..24]);
    public static void Resume()
    {
        var marker = Path.Combine(Base, "last-device.dpapi");
        if (!File.Exists(marker)) return;
        try
        {
            if (JsonSerializer.Deserialize<Descriptor>(Open(marker)) is { } previous) Home = Folder(previous);
        }
        catch { }
    }
    public static void Select(Descriptor device)
    {
        PreserveLegacy(device);
        Home = Folder(device);
        Set("device", device);
        Save(Path.Combine(Base, "last-device.dpapi"), JsonSerializer.SerializeToUtf8Bytes(device), true);
    }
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
            if (!Open(tmp).SequenceEqual(b)) throw new IOException(L.Get("Не удалось проверить локальную копию."));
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
        var r = Read(p); if (!r.Data.Raw.SequenceEqual(files[Usb.FileName]) || r.Count != files.Count) throw new IOException(L.Get("Копия не прошла проверку."));
        return r;
    }

}
record Live(Descriptor Device, Settings Data, double Free, double Total, int? Battery, string[] Apps, string[] Queue, string[] Logs, DateTime At,
    ProfileState? Profile = null, UsageSample? Usage = null, bool Clean = false, bool Interrupted = false, string Transport = "USB / MTP", bool AppsAvailable = false);
interface IStore : IDisposable
{
    byte[] Read(string path);
    bool Exists(string path);
    bool HasDirectory(string path);
    void Upload(string path, byte[] bytes);
    void Rename(string path, string newName);
    void Remove(string path);
    string[] Files(string dir);
}
sealed class DeviceError(string msg) : Exception(msg);
sealed class Usb : IStore
{
    internal const string FileName = @"Settings\Settings.fit", New = @"NewFiles\Settings.fit";
    readonly Connection link;
    IStore Store => link.Store;
    public Usb() : this(Discovery.Open()) { }
    internal Usb(Connection link) { this.link = link; }
    public void Dispose() => Store.Dispose();
    public bool Exists(string path) => Store.Exists(path);
    public bool HasDirectory(string path) => Store.HasDirectory(path);
    public byte[] Read(string path) => Store.Read(path);
    public void Upload(string path, byte[] bytes) => Store.Upload(path, bytes);
    public void Rename(string path, string name) => Store.Rename(path, name);
    public void Remove(string path) => Store.Remove(path);
    public string[] Files(string dir) => Store.Files(dir);
    public static (Descriptor dev, Settings fit) Identity(IStore s)
    {
        var dev = Descriptor.Parse(s.Read("GarminDevice.xml"));
        var fit = new Settings(s.Read(FileName));
        if (dev.Unit != fit.Unit || !dev.Writable) throw new DeviceError(L.Get("Не совпадает идентификатор часов"));
        return (dev, fit);
    }
    public Live Scan()
    {
        var dev = Descriptor.Parse(Read("GarminDevice.xml"));
        LimitedDevice Limited(string reason) => new(new(dev, link.Kind, link.Free, link.Size, link.Battery, reason));
        if (dev.Unit is 0 or uint.MaxValue) throw Limited(L.Get("Нет идентификатора для сверки настроек."));
        Settings fit;
        try
        {
            if (!Exists(FileName)) throw Limited(L.Get("Эта модель не открывает Settings.fit по USB."));
            fit = new Settings(Read(FileName));
        }
        catch (LimitedDevice) { throw; }
        catch { throw Limited(L.Get("Не удалось прочитать или проверить формат Settings.fit.")); }
        if (dev.Unit != fit.Unit) throw Limited(L.Get("Идентификаторы устройства и настроек различаются."));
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
                    logs.Add(Path.GetFileName(path) + "   ·   " + (last?.Trim() ?? L.Get("есть записи")));
                }
            }
            catch { }
        }
        ProfileState? state = null; UsageSample? usage = null;
        bool clean = false, interrupted = false, appsAvailable = false;
        string[] apps = [], queue = [];
        try
        {
            if (HasDirectory("NewFiles"))
            {
                queue = Files("NewFiles");
                clean = FocusTransfer.SafeQueue(this);
            }
        }
        catch { clean = false; }
        try
        {
            if (HasDirectory("Apps"))
            {
                apps = Files("Apps").Where(x => x.EndsWith(".prg", StringComparison.OrdinalIgnoreCase)).ToArray();
                appsAvailable = dev.Original || apps.Length > 0;
            }
        }
        catch { }
        if (dev.Writable)
        {
            try
            {
                interrupted = dev.Original && (Exists(FocusTransfer.Old) || Exists(FocusTransfer.Tmp));
                if (Exists(FocusData.FileName))
                {
                    var raw = Read(FocusData.FileName);
                    _ = new FocusData(raw);
                    state = new(dev.Unit, dev.Version, raw, DateTime.Now);
                }
                else if (dev.Advanced) interrupted = true;
            }
            catch { if (dev.Advanced) clean = false; }
        }
        try { usage = UsageSample.Read(Encoding.UTF8.GetString(Read(@"Debug\usage.log"))); } catch { }
        return new(dev, fit, link.Free, link.Size, link.Battery, apps, queue, logs.ToArray(), DateTime.Now,
            state, usage, clean, interrupted, link.Kind, appsAvailable);
    }
    public Snapshot Backup(Settings expected, bool full)
    {
        var files = new Dictionary<string, byte[]>(StringComparer.OrdinalIgnoreCase) { { FileName, expected.Raw } };
        if (full)
        {
            foreach (var dir in new[] { "Settings", "Sports", @"Apps\Settings", @"Backup\Backups" })
            {
                if (!HasDirectory(dir)) continue;
                foreach (var name in Files(dir))
                {
                    var key = Path.Combine(dir, name);
                    if (files.ContainsKey(key)) continue;
                    if (dir == @"Backup\Backups" || new[] { ".set", ".bin", ".fit" }.Contains(Path.GetExtension(name).ToLowerInvariant())) files[key] = Read(key);
                }
            }
        }
        if (!Read(FileName).SequenceEqual(expected.Raw)) throw new DeviceError(L.Get("Настройки изменились. Повтори чтение."));
        return Vault.Write(files);
    }
    static void CheckSource(IStore s, Live live, bool settings)
    {
        var (dev, raw) = Identity(s);
        if (dev != live.Device || !raw.Raw.SequenceEqual(live.Data.Raw)) throw new DeviceError(L.Get("Источник изменился. Обнови данные перед записью."));
        if (!s.HasDirectory("NewFiles") || live.Interrupted || !live.Clean) throw new DeviceError(L.Get("Нет доступа к очереди импорта."));
        if (!settings && (!live.AppsAvailable || !s.HasDirectory("Apps") || (!dev.Original && !s.Files("Apps").Any(f => f.EndsWith(".prg", StringComparison.OrdinalIgnoreCase)))))
            throw new DeviceError(L.Get("Установка приложений недоступна на этом устройстве."));
        if (settings && !dev.Import) throw new DeviceError(L.Get("Часы не объявили приём настроек."));
        if (!FocusTransfer.SafeQueue(s) || Vault.Get<FocusReceipt>("focus-sent") != null) throw new DeviceError(L.Get("Дождись завершения импорта Garmin."));
        if (Vault.Get<Pending>("pending") != null) throw new DeviceError(L.Get("Прошлая запись ещё не проверена."));
    }
    public static void Apply(IStore s, Live live, Dictionary<string, int> delta)
    {
        if (delta.Keys.Any(k => !live.Device.Allows(k) || (k == "power" && delta.Count != 1)))
            throw new DeviceError(L.Get("Параметр не поддерживается для этой модели."));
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
            if (!s.Read(tmp).SequenceEqual(b)) throw new IOException(L.Get("Проверка передачи не прошла."));
            if (s.Exists(New) || s.Files("NewFiles").Length != 1 + existing.Count || !s.Read(FileName).SequenceEqual(live.Data.Raw)
               || existing.Any(kv => Vault.Hash(s.Read(Path.Combine("NewFiles", kv.Key))) != kv.Value)) throw new DeviceError(L.Get("Во время отправки данные изменились."));
            s.Rename(tmp, "Settings.fit");
            if (!s.Read(New).SequenceEqual(b)) throw new DeviceError(L.Get("Не удалось подтвердить передачу. Проверь очередь."));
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
        if (p.Unit != live.Data.Unit) return L.Get("Ожидаются исходные часы");
        if (live.Queue.Contains("Settings.fit", StringComparer.OrdinalIgnoreCase)) return L.Get("Передано. Часы ещё не обработали файл");
        if (p.Changes.TryGetValue("power", out var v))
        {
            try { return live.Data.EnergyValue(PowerProof.Find(live)) == v ? L.Get("Значение энергосбережения подтверждено в FIT") : L.Get("Значение энергосбережения в FIT не совпало"); }
            catch { return L.Get("Невозможно проверить настройку питания на этой прошивке."); }
        }
        var failed = p.Changes.Where(kv => !live.Data.Values.TryGetValue(kv.Key, out var actual) || kv.Value != actual).Select(kv => Settings.For(kv.Key).Name).ToArray();
        return failed.Length == 0 ? L.Get("Подтверждено чтением с часов") : L.Get("Не подтверждено: ") + string.Join(", ", failed);
    }
    public static void Install(IStore s, Live live, string file, byte[] b)
    {
        CheckSource(s, live, false);
        if (!Regex.IsMatch(file, @"\A[A-Za-z0-9][A-Za-z0-9_-]{0,62}\.[Pp][Rr][Gg]\z")
           || Regex.IsMatch(file, @"\A(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])\.", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant))
            throw new InvalidDataException(L.Get("Используй имя из 1–63 латинских букв, цифр, дефисов или подчёркиваний и расширение .prg."));
        var path = @"Apps\" + file;
        if (b.Length < 1024 || b.Length > 10_000_000) throw new InvalidDataException(L.Get("Неверный размер программы."));
        byte[]? old = s.Exists(path) ? s.Read(path) : null;
        if (old != null)
        {
            if (old.Length < 1) throw new DeviceError(L.Get("Не удалось прочитать предыдущую версию."));
            if (old.SequenceEqual(b)) throw new DeviceError(L.Get("Эта версия уже установлена."));
            Vault.Save(Path.Combine(Vault.Work, "Faces", Vault.Stamp + "-" + file + ".dpapi"), old);
        }
        var tmp = @"Apps\GCC" + Guid.NewGuid().ToString("N")[..5] + ".tmp";
        var bak = "GCC" + Guid.NewGuid().ToString("N")[..5] + ".bak";
        var prior = @"Apps\" + bak;
        s.Upload(tmp, b);
        try
        {
            if (!s.Read(tmp).SequenceEqual(b)) throw new IOException(L.Get("Передача прервана."));
            if (old != null)
            {
                if (s.Exists(prior) || !s.Read(path).SequenceEqual(old)) throw new DeviceError(L.Get("Файл на часах изменился."));
                s.Rename(path, bak);
            }
            s.Rename(tmp, file);
            if (!s.Read(path).SequenceEqual(b)) throw new IOException(L.Get("Ошибка контрольного чтения."));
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
