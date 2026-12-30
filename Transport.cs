using System.IO;
using MediaDevices;

namespace Control;

// Only a GARMIN directory on removable media is eligible. Never follow links outside it.
sealed class DiskStore : IStore
{
    readonly string root;
    public DiskStore(string folder)
    {
        root = Path.GetFullPath(folder);
        Check(root);
    }

    static void Check(string path)
    {
        if (File.GetAttributes(path).HasFlag(FileAttributes.ReparsePoint))
            throw new DeviceError(L.Get("Ссылки на другие папки не поддерживаются."));
    }

    string Resolve(string path)
    {
        Check(root);
        var current = root;
        foreach (var part in path.Split('\\', '/'))
        {
            if (part is "" or "." or ".." || part.TrimEnd(' ', '.') != part ||
                part.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0)
                throw new InvalidDataException(L.Get("Недопустимый путь на устройстве."));
            current = Path.Combine(current, part);
            try { Check(current); }
            catch (FileNotFoundException) { }
            catch (DirectoryNotFoundException) { }
        }
        return current;
    }
    public bool Exists(string path) => File.Exists(Resolve(path));
    public bool HasDirectory(string path) => Directory.Exists(Resolve(path));
    public byte[] Read(string path) => File.ReadAllBytes(Resolve(path));
    public string[] Files(string dir) => Directory.GetFiles(Resolve(dir)).Select(x => Path.GetFileName(x)!).ToArray();
    public void Upload(string path, byte[] bytes)
    {
        using var stream = new FileStream(Resolve(path), FileMode.CreateNew, FileAccess.Write, FileShare.None);
        stream.Write(bytes);
        stream.Flush(true);
    }
    public void Rename(string path, string name)
    {
        if (Path.GetFileName(name) != name) throw new InvalidDataException();
        File.Move(Resolve(path), Resolve(Path.Combine(Path.GetDirectoryName(path)!, name)));
    }
    public void Remove(string path) => File.Delete(Resolve(path));
    public void Dispose() { }
}

sealed class MtpStore(MediaDevice device, string root) : IStore
{
    public bool Exists(string path) => device.FileExists(root + path);
    public bool HasDirectory(string dir) => device.DirectoryExists(root + dir);
    public byte[] Read(string path)
    {
        using var m = new MemoryStream();
        device.DownloadFile(root + path, m);
        return m.ToArray();
    }
    public void Upload(string path, byte[] bytes)
    {
        if (Exists(path)) throw new IOException(L.Get("Файл уже существует."));
        using var m = new MemoryStream(bytes);
        device.UploadFile(m, root + path);
    }
    public void Rename(string path, string name) => device.Rename(root + path, name);
    public void Remove(string path) => device.DeleteFile(root + path);
    public string[] Files(string dir) => device.GetFiles(root + dir).Select(f => Path.GetFileName(f)!).ToArray();
    public void Dispose()
    {
        try { if (device.IsConnected) device.Disconnect(); }
        finally { device.Dispose(); }
    }
}

record Connection(IStore Store, string Kind, double Free, double Size, int? Battery);
record IdentityOnly(Descriptor Device, string Kind, double Free, double Size, int? Battery, string Reason);
sealed class LimitedDevice(IdentityOnly info) : Exception
{
    public IdentityOnly Info => info;
}

static class Discovery
{
    public static Connection Open()
    {
        var found = new List<Connection>();
        bool busy = false;
        foreach (var disk in DriveInfo.GetDrives())
        {
            try
            {
                if (disk.DriveType != DriveType.Removable || !disk.IsReady) continue;
                var dir = Path.Combine(disk.RootDirectory.FullName, "GARMIN");
                if (!Directory.Exists(dir)) continue;
                var store = new DiskStore(dir);
                if (store.Exists("GarminDevice.xml"))
                    found.Add(new(store, "USB Drive", disk.AvailableFreeSpace / 1e9, disk.TotalSize / 1e9, null));
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException or DeviceError) { }
        }

        // Mounted volumes can also appear in WPD. Only consider WPD when no Garmin volume was found.
        if (found.Count == 0)
        {
            foreach (var device in MediaDeviceManager.Instance.GetDevices() ?? [])
            {
                bool keep = false;
                try
                {
                    if (!Descriptor.IsCandidate(device.FriendlyName) && !Descriptor.IsCandidate(device.Manufacturer)) continue;
                    device.Connect();
                    var roots = new List<string> { @"\Internal Storage\GARMIN\", @"\GARMIN\" };
                    double free = 0, size = 0;
                    try
                    {
                        foreach (var drive in device.GetDrives())
                        {
                            if (drive.RootDirectory?.FullName is string folder) roots.Add(folder.TrimEnd('\\') + @"\GARMIN\");
                            if (size == 0) { free = drive.AvailableFreeSpace / 1e9; size = drive.TotalSize / 1e9; }
                        }
                    }
                    catch { }
                    int? battery = null;
                    try { int n = (int)(device.PowerLevel ?? 0); if (n is >= 1 and <= 100) battery = n; } catch { }
                    foreach (var root in roots.Distinct(StringComparer.OrdinalIgnoreCase))
                    {
                        var store = new MtpStore(device, root);
                        try { if (!store.Exists("GarminDevice.xml")) continue; }
                        catch { continue; }
                        found.Add(new(store, "USB / MTP", free, size, battery));
                        keep = true;
                        break;
                    }
                    if (!keep) busy = true;
                }
                catch { busy = true; }
                finally
                {
                    if (!keep) { try { if (device.IsConnected) device.Disconnect(); } finally { device.Dispose(); } }
                }
            }
        }
        if (found.Count == 1) return found[0];
        foreach (var entry in found) entry.Store.Dispose();
        throw new DeviceError(found.Count > 1 ? L.Get("Подключи только одни часы Garmin") : busy ? L.Get("USB занят или нет доступа к GARMIN") : L.Get("Нет USB"));
    }
}
