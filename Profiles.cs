using System.IO;
using System.IO.Compression;
using System.Text;
using System.Text.RegularExpressions;
using System.Globalization;
namespace Control;

record UsageSample(string Time, Dictionary<string, string> Items)
{
    internal static readonly string[] Keys = ["Screen Brightness", "Screen Brightness in Activity", "Screen Brightness During Sleep", "Backlight Gesture", "Activity Backlight Gesture", "Sleep Backlight Gesture", "Current backlight timeout", "Current backlight timeout in activity", "Time in Always On Mode", "Time on since last charge", "Smart notifications count", "Time in Do Not Disturb", "Battery saver mode", "Time with backlight on", "Gesture up count"];
    public static UsageSample? Read(string txt)
    {
        var items = new Dictionary<string, string>(); string date = "";
        foreach (var line in txt.Split('\n'))
        {
            var l = line.Trim();
            if (Regex.IsMatch(l, @"^\d\d-\d\d-\d{4} \d\d:\d\d:\d\d UTC$")) { date = l; items.Clear(); }
            var j = l.IndexOf(':'); if (j <= 0 || !Keys.Contains(l[..j])) continue;
            var val = l[(j + 1)..].Trim();
            if (val.Length > 0 && val.Length < 64 && Regex.IsMatch(val, @"^[A-Za-z0-9 .:()%-]+$")) items[l[..j]] = val;
        }
        if (!items.ContainsKey(Keys[0])) return null;
        return new(date, new(items));
    }
    public string Value(int n)
    {
        string v = Items.GetValueOrDefault(Keys[n], "—");
        return v switch { "Ultra low" => L.Get("Минимальная"), "Low" => L.Get("Низкая"), "Medium" => L.Get("Средняя"), "High" => L.Get("Высокая"), "After Sunset" => L.Get("После заката"), "OFF" => L.Get("Выкл."), "ON" => L.Get("Вкл."), _ => v.Split(" (")[0].Replace("d:", L.Get(" д. ")) };
    }
}
record FieldPoint(int Index, int Value);
record FocusLink(string Name, string Path, int From, int To, string A, string B);
record ProfileState(uint Unit, string Version, byte[] Bytes, DateTime Time);
record ProfileDraft(uint Unit, string Version, string Source, Dictionary<string, int> Delta);
record FocusReceipt(uint Unit, string Version, Dictionary<string, int> Delta, string Backup, string Previous, string Expected, bool Removed = false);
record ProfileRule(string Path, string Label, int[] Codes, string[] Names, bool Experimental = true)
{
    public string Text(int n) => Array.IndexOf(Codes, n) is int i && i >= 0 ? L.Get(Names[i]) : L.Get("Значение ") + n;
}
record LearnStart(ProfileState Baseline, string Label, string Section, string Before, string After);
record FocusResult(string Message, bool Accepted, string Backup);

record PowerProof(uint Unit, string Version, byte[] Before, byte[] During, byte[] After)
{
    public (int, int) Key()
    {
        if (!Before.SequenceEqual(After) || new Settings(Before).Unit != Unit || (Version == "—" || string.IsNullOrWhiteSpace(Version)))
            throw new DeviceError(L.Get("После отключения энергосбережения файл не вернулся в исходное состояние."));
        return new Settings(Before).IsolateSwitch(new Settings(During));
    }
    public static PowerProof Find(Live l)
    {
        var proof = Vault.Get<PowerProof>("power-proof");
        if (!l.Device.Writable || !l.Device.Import || proof == null || l.Device.Unit != proof.Unit || l.Device.Version != proof.Version) throw new DeviceError(L.Get("Нет проверенной привязки энергосбережения для этих часов."));
        return proof;
    }
}
record PowerStep(uint Unit, string Version, byte[] Before, byte[]? During, bool Gone = false);
sealed class FocusData
{
    internal const string FileName = @"Settings\FocusSettings.bin";
    public readonly byte[] Raw;
    public readonly Dictionary<string, FieldPoint> Fields = new();
    public readonly int Version, Apps;
    readonly record struct Token(int Id, int Kind, int Start, int End, ulong Value);
    static void Check(bool ok) { if (!ok) throw new InvalidDataException(L.Get("Профиль имеет другую структуру. Запись отключена.")); }
    ulong Var(ref int i, int end)
    {
        ulong x = 0;
        for (int j = 0; j < 10; j++)
        {
            Check(i < end); var b = Raw[i++]; Check(j < 9 || b < 2); x |= (ulong)(b & 127) << (j * 7); if (b < 128) return x;
        }
        throw new InvalidDataException(L.Get("Некорректный профиль."));
    }
    List<Token> Decode(int start, int end)
    {
        var parts = new List<Token>(); int p = start;
        while (p < end)
        {
            var head = Var(ref p, end); Check(head >= 8 && head < 80000);
            var wire = (int)(head & 7); int id = (int)(head >> 3);
            int i = p; ulong val = 0;
            if (wire == 0) val = Var(ref p, end);
            else if (wire == 1) p += 8;
            else if (wire == 5) p += 4;
            else if (wire == 2) { var len = Var(ref p, end); Check(len <= (ulong)(end - p)); i = p; p += (int)len; }
            else Check(false);
            Check(p <= end); parts.Add(new(id, wire, i, p, val));
        }
        return parts;
    }
    List<Token> Children(Token t) { Check(t.Kind == 2); return Decode(t.Start, t.End); }
    static Token One(List<Token> a, int id) { Check(a.Count(t => t.Id == id) == 1); return a.First(t => t.Id == id); }
    public FocusData(byte[] raw)
    {
        Raw = raw; Check(raw.Length >= 80 && raw.Length <= 1048576);
        var root = Decode(0, raw.Length); var ver = One(root, 1); Check(ver.Kind == 0 && ver.Value == 44);
        Version = (int)ver.Value;
        var profiles = Children(One(root, 2));
        foreach (var mode in new[] { 1, 2, 3 })
        {
            var group = Children(One(profiles, mode));
            foreach (int section in new[] { 1, 5 })
            {
                var g = Children(One(group, section));
                foreach (var field in g)
                {
                    var key = $"{mode}.{section}.{field.Id}";
                    if (section == 1 && field.Id is 2 or 3 or 4 && field.Kind == 2)
                    {
                        foreach (var leaf in Children(field)) Put(key + "." + leaf.Id, leaf);
                    }
                    else Put(key, field);
                }
            }
            Check(Fields.ContainsKey($"{mode}.5.3") && Fields.ContainsKey($"{mode}.5.10"));
        }
        // Only count app records. Do not retain decoded app identifiers, names or notification content.
        Apps = root.Count(t => t.Id == 4) == 1 ? Children(One(root, 4)).Count(t => t.Id == 1) : 0;
        Check(Fields["1.5.3"].Value <= 3 && Fields["2.5.3"].Value <= 3 && Fields["3.5.3"].Value <= 3);
    }
    void Put(string key, Token t)
    {
        if (t.Kind == 0 && t.End == t.Start + 1) Check(Fields.TryAdd(key, new(t.Start, (int)t.Value)));
    }
    public int Get(string path) => Fields.TryGetValue(path, out var v) ? v.Value : -1;
    public static readonly string[] Modes = ["Обычный", "Тренировка", "Сон"];
    public static readonly string[] Bright = ["Минимальная", "Низкая", "Средняя", "Высокая"];
    public static readonly string[] Toggle = ["Выкл.", "Вкл."];
    public static readonly string[] Topics = ["Яркость", "Тайм-аут", "Всегда включённый дисплей", "Жест запястья", "Экран при оповещении", "Уведомления телефона", "Уведомления приложений", "Уведомления о сообщениях", "Уведомления о звонках", "Время показа уведомления"];
    public static string[] Choices(int topic) => topic switch { 0 => Bright, 1 => ["4 с", "8 с", "15 с", "30 с"], 9 => ["10 с", "15 с", "30 с", "60 с"], _ => Toggle };
    public static string Section(int topic, int mode) => $"{mode}.{(topic < 5 ? 5 : 1)}.";
    public static FocusLink Learn(LearnStart learn, ProfileState now)
    {
        var before = learn.Baseline;
        if (before.Unit != now.Unit || before.Version != now.Version || learn.Before == learn.After) throw new DeviceError("Проверь устройство и исходное значение.");
        var a = new FocusData(before.Bytes); var b = new FocusData(now.Bytes);
        var keys = a.Fields.Keys.Union(b.Fields.Keys).Where(k => a.Get(k) != b.Get(k)).ToArray();
        if (keys.Length != 1 || !keys[0].StartsWith(learn.Section) || a.Get(keys[0]) < 0 || b.Get(keys[0]) < 0)
            throw new DeviceError(L.F("В профилях изменено полей: {0}. Для привязки нужно ровно одно изменение в выбранной группе.", keys.Length));
        var key = keys[0]; var x = a.Get(key); var y = b.Get(key);
        if (learn.Section.EndsWith(".1.") && !key.EndsWith(".1") && !key.EndsWith(".6")) throw new DeviceError(L.Get("Это не переключатель уведомлений."));
        if (learn.Label == Topics[0] && (!key.EndsWith(".3") || Bright.ElementAtOrDefault(x) != learn.Before || Bright.ElementAtOrDefault(y) != learn.After))
            throw new DeviceError(L.Get("Значения яркости не совпали с выбранными."));
        if (learn.Label == Topics[1] || learn.Label == Topics[9])
        {
            if (x + " с" != learn.Before || y + " с" != learn.After) throw new DeviceError("Значения тайм-аута не совпали.");
        }
        else if (learn.Label != Topics[0] && (x > 1 || y > 1 || Toggle[x] != learn.Before || Toggle[y] != learn.After))
            throw new DeviceError(L.Get("Значения переключателя не совпали с выбранными."));
        if (key.EndsWith(".5.3") && learn.Label != Topics[0] || key.EndsWith(".5.10") && learn.Label != Topics[1]) throw new DeviceError(L.Get("Поле уже используется."));
        return new(learn.Label, key, x, y, learn.Before, learn.After);
    }
    public List<ProfileRule> Rules(int mode, IEnumerable<FocusLink> learned)
    {
        string prefix = mode + ".";
        var list = new List<ProfileRule>();
        void Add(string sub, string name, int[] nums, string[] labels)
        {
            var k = prefix + sub; if (nums.Contains(Get(k))) list.Add(new(k, name, nums, labels));
        }
        Add("5.3", Topics[0], [0, 1, 2, 3], Bright);
        Add("5.10", Topics[1], [4, 8, 15], ["4 с", "8 с", "15 с"]);
        foreach (var l in learned.Where(l => l.Path.StartsWith(prefix)))
        {
            if (Get(l.Path) != l.From && Get(l.Path) != l.To) continue;
            list.RemoveAll(z => z.Path == l.Path || z.Label == l.Name);
            list.Add(new(l.Path, l.Name, [l.From, l.To], [l.A, l.B], false));
        }
        return list;
    }
    public byte[] Patch(Dictionary<string, int> delta, List<ProfileRule> rules)
    {
        Check(delta.Count > 0);
        var b = (byte[])Raw.Clone();
        foreach (var (path, n) in delta)
        {
            var option = rules.SingleOrDefault(r => r.Path == path);
            Check(option != null && option.Codes.Contains(n) && Fields.ContainsKey(path) && n >= 0 && n < 128 && Get(path) != n);
            b[Fields[path].Index] = (byte)n;
        }
        var result = new FocusData(b);
        Check(result.Fields.Count == Fields.Count && result.Apps == Apps);
        foreach (var (key, point) in Fields) Check(result.Get(key) == delta.GetValueOrDefault(key, point.Value));
        Check(Enumerable.Range(0, b.Length).Count(i => b[i] != Raw[i]) == delta.Count);
        return b;
    }
}
static class FocusTransfer
{
    const string Name = FocusData.FileName;
    public const string Old = @"Settings\GCCPREV.bak", Tmp = @"Settings\GCCNEXT.tmp";
    public static ProfileState? SnapshotOf(Snapshot s, string version)
    {
        using var zip = new ZipArchive(new MemoryStream(Vault.Open(s.Path)), ZipArchiveMode.Read);
        var e = zip.Entries.SingleOrDefault(x => x.FullName.Equals("Settings/FocusSettings.bin", StringComparison.OrdinalIgnoreCase));
        if (e == null || e.Length > 1048576) return null;
        using var buf = new MemoryStream(); using (var f = e.Open()) f.CopyTo(buf);
        return new(s.Data.Unit, version, buf.ToArray(), s.Time);
    }
    public static string Key(uint unit, string fw) => "bindings-" + Vault.Hash(BitConverter.GetBytes(unit))[..12] + "-" + fw.Replace(".", "-");
    public static List<FocusLink> Links(ProfileState state) => Vault.Get<List<FocusLink>>(Key(state.Unit, state.Version)) ?? [];
    public static List<ProfileRule> Rules(ProfileState state)
    {
        var focus = new FocusData(state.Bytes); var links = Links(state);
        return Enumerable.Range(1, 3).SelectMany(m => focus.Rules(m, links)).ToList();
    }
    public static bool SafeQueue(IStore store)
    {
        // Garmin Express routinely stages FIT 29 (records) and 41 (change log) on connection.
        foreach (var f in store.Files("NewFiles"))
        {
            if (!f.EndsWith(".fit", StringComparison.OrdinalIgnoreCase) || !Guid.TryParseExact(Path.GetFileNameWithoutExtension(f), "D", out _)) return false;
            var bytes = store.Read(@"NewFiles\" + f);
            if (!Settings.Valid(bytes) || FileType(bytes) is not (29 or 41)) return false;
        }
        return true;
    }
    public static int FileType(byte[] b)
    {
        int p = b[0], end = b.Length - 2;
        if (p + 6 > end || b[p] is < 64 or > 79 || b[p + 2] > 1 || b[p + 3] != 0 || b[p + 4] != 0) return -1;
        int n = b[p + 5], offset = p + 7 + n * 3; if (offset >= end || b[offset - 1] != (b[p] & 15)) return -1;
        for (int i = p + 6; i < p + 6 + n * 3; i += 3)
        {
            if (b[i] == 0 && b[i + 1] == 1 && b[i + 2] == 0 && offset < end) return b[offset];
            offset += b[i + 1];
        }
        return -1;
    }
    static void Check(IStore store, Live l, ProfileState basis)
    {
        var (meta, fit) = Usb.Identity(store);
        if (!meta.Advanced || meta != l.Device || meta.Unit != basis.Unit || meta.Version != basis.Version || basis.Version != "8.26" || !l.Data.Raw.SequenceEqual(fit.Raw)
            || !store.Read(Name).SequenceEqual(basis.Bytes)) throw new DeviceError(L.Get("Профиль изменился. Обнови данные и сверь черновик."));
        if (!SafeQueue(store) || Vault.Get<Pending>("pending") != null) throw new DeviceError(L.Get("Дождись завершения импорта Garmin."));
    }
    public static FocusReceipt Send(IStore store, Live live, ProfileState basis, Dictionary<string, int> delta)
    {
        if (Vault.Get<FocusReceipt>("focus-sent") != null) throw new DeviceError(L.Get("Нужно проверить предыдущую передачу."));
        Check(store, live, basis);
        if (store.Exists(Old) || store.Exists(Tmp)) throw new DeviceError(L.Get("Найдены файлы незавершённой операции. Открой восстановление."));
        var updated = new FocusData(basis.Bytes).Patch(delta, Rules(basis));
        var backup = Vault.Write(new() { { Usb.FileName, live.Data.Raw }, { Name, basis.Bytes } });
        if (!SnapshotOf(backup, basis.Version)!.Bytes.SequenceEqual(basis.Bytes)) throw new IOException(L.Get("Ошибка проверки копии."));
        var mark = new FocusReceipt(basis.Unit, basis.Version, delta, backup.Path, Vault.Hash(basis.Bytes), Vault.Hash(updated));
        Vault.Set("focus-sent", mark);
        try
        {
            store.Upload(Tmp, updated);
            if (!store.Read(Tmp).SequenceEqual(updated)) throw new DeviceError(L.Get("Передача прервана до замены. Исходный профиль не менялся."));
            Check(store, live, basis);
            store.Rename(Name, Path.GetFileName(Old));
            if (!store.Read(Old).SequenceEqual(basis.Bytes) || store.Exists(Name)) throw new IOException();
            store.Rename(Tmp, Path.GetFileName(Name));
            if (!store.Read(Name).SequenceEqual(updated)) throw new IOException();
            if (store.Read(Old).SequenceEqual(basis.Bytes)) store.Remove(Old);
            return mark;
        }
        catch
        {
            Recover(store, mark); throw;
        }
    }
    public static void Recover(IStore s, FocusReceipt r)
    {
        var (dev, _) = Usb.Identity(s);
        if (!dev.Advanced || dev.Unit != r.Unit || dev.Version != r.Version) throw new DeviceError(L.Get("Другая модель или прошивка. Восстановление остановлено."));
        var saved = SnapshotOf(Vault.Read(r.Backup), r.Version)!;
        if (saved.Unit != dev.Unit || Vault.Hash(saved.Bytes) != r.Previous) throw new DeviceError(L.Get("Не совпала резервная копия."));
        bool Match(string path, string hash) => s.Exists(path) && Vault.Hash(s.Read(path)) == hash;
        if (s.Exists(Old) && !Match(Old, r.Previous)) throw new DeviceError(L.Get("Промежуточный файл изменился. Ничего не удалено."));
        if (Match(Old, r.Previous))
        {
            if (Match(Name, r.Expected) && !s.Exists(Tmp)) s.Rename(Name, Path.GetFileName(Tmp));
            if (!s.Exists(Name)) s.Rename(Old, Path.GetFileName(Name));
        }
        if (!s.Exists(Name)) s.Upload(Name, saved.Bytes);
        if (!Match(Name, r.Previous)) throw new DeviceError(L.Get("Профиль на часах изменился. Автоматический откат остановлен."));
        if (Match(Tmp, r.Expected)) s.Remove(Tmp);
        else if (s.Exists(Tmp))
        {
            // Preserve a partial transfer for inspection, never delete an unrecognized file.
            var aside = "GCC" + Guid.NewGuid().ToString("N")[..5] + ".partial";
            if (!s.Exists(Path.Combine("Settings", aside))) s.Rename(Tmp, aside);
        }
        if (Match(Old, r.Previous)) s.Remove(Old);
        if (!s.Exists(Tmp) && !s.Exists(Old)) Vault.Set("focus-sent", null);
    }
    public static FocusResult Verify(FocusReceipt sent, ProfileState actual)
    {
        if (actual.Unit != sent.Unit || actual.Version != sent.Version || !sent.Removed) throw new DeviceError(L.Get("Нужно переподключение исходных часов."));
        var data = new FocusData(actual.Bytes);
        int matched = sent.Delta.Count(p => data.Get(p.Key) == p.Value);
        bool exact = Vault.Hash(actual.Bytes) == sent.Expected;
        return new(L.F("После переподключения совпало полей: {0} из {1}. ", matched, sent.Delta.Count) + (exact ? L.Get("Файл совпадает целиком.") : L.Get("Содержимое файла изменилось.")) + L.Get(" Проверь поведение экрана и оповещений."), matched == sent.Delta.Count, sent.Backup);
    }
}
