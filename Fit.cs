using System.Buffers.Binary;
using System.IO;
using System.Text;
using System.Xml.Linq;
using System.Globalization;
namespace Control;

record Option(int M, int F, string Key, string SourceName, string[] Values, string SourceGroup = "Формат", bool Edit = true, bool Time = false)
{
    internal string Name => L.Get(SourceName);
    internal string Group => L.Get(SourceGroup);
    internal string Show(int v) => Time ? $"{v / 3600:00}:{v / 60 % 60:00}" : v >= 0 && v < Values.Length ? L.Get(Values[v]) : L.F("Код {0}", v);
    internal bool Accept(int v) => Time ? v >= 0 && v < 86400 && v % 60 == 0 : v >= 0 && v < Values.Length;
}
sealed class Settings
{
    // Garmin FIT profile 21.225. Only fields actually present with a known type and value are eligible.
    public static readonly Option[] Schema = [
        new(2,4,"time","Время",["12 часов","24 часа","Военный формат","Время с секундами (12 ч)","Время с секундами (24 ч)","UTC"]),
        new(2,47,"date","Дата",["День / месяц","Месяц / день"]),
        new(2,56,"wrist","Запястье",["Правое","Левое"]),
        new(2,46,"move","Напоминание о движении",["Выкл.","Вкл."]),
        new(3,14,"distance","Расстояние",["Километры","Мили"],"Единицы"),
        new(3,13,"speed","Скорость",["км/ч","миль/ч"],"Единицы"),
        new(3,6,"elev","Высота",["Метры","Футы"],"Единицы"),
        new(3,21,"temperature","Температура",["°C","°F"],"Единицы"),
        new(3,47,"depth","Глубина",["Метры","Футы"],"Единицы"),
        new(3,7,"weight","Вес",["Килограммы","Фунты"],"Единицы"),
        new(3,30,"height","Рост",["Сантиметры","Дюймы"],"Единицы"),
        new(3,29,"sleep","Отход ко сну",[],"Базовый профиль сна",true,true),
        new(3,28,"wake","Пробуждение",[],"Базовый профиль сна",true,true),
        new(3,12,"heartUnits","Пульс",["уд/мин","% от максимума","% от резерва"],"Единицы"),
        new(3,16,"powerUnits","Мощность",["Ватты","% от FTP"],"Единицы"),
        new(2,12,"backlight","Подсветка",["Выкл.","Вручную","Кнопки и сообщения","Автояркость","Смарт-уведомления","Кнопки и сообщения ночью","Кнопки, сообщения и оповещения"],"Экран и касания"),
        new(2,55,"orientation","Ориентация экрана",["Авто","Книжная","Альбомная","Книжная, перевёрнутая","Альбомная, перевёрнутая"],"Экран и касания"),
        new(2,95,"notificationOrientation","Ориентация уведомлений",["Авто","Книжная","Альбомная","Книжная, перевёрнутая","Альбомная, перевёрнутая"],"Экран и касания"),
        new(2,134,"tap","Касания",["Выкл.","Вкл.","Авто"],"Экран и касания"),
        new(2,174,"sensitivity","Чувствительность к касаниям",["Высокая","Средняя","Низкая"],"Экран и касания"),
        new(2,89,"sync","Частота синхронизации",["Никогда","Иногда","Часто","Раз в день","Удалённо"],"Синхронизация"),
        new(127,5,"weather","Погода",["Выкл.","Вкл."],"Синхронизация"),
        new(127,8,"courses","Загрузка маршрутов",["Выкл.","Вкл."],"Синхронизация"),
        new(127,9,"workouts","Загрузка тренировок",["Выкл.","Вкл."],"Синхронизация"),
        new(127,10,"ephemeris","Обновление данных спутников",["Выкл.","Вкл."],"Синхронизация"),
        new(127,6,"weatherAlerts","Предупреждения о погоде",["Выкл.","Вкл."],"Диагностика",false),
        new(2,36,"activity","Отслеживание активности",["Выкл.","Вкл."],"Активность"),
        new(188,0,"hr","Оптический пульсометр",["Выкл.","Вкл.","Авто"],"Диагностика",false),
        new(127,1,"bluetooth","Bluetooth LE",["Выкл.","Вкл."],"Диагностика",false),
        new(4,2,"hrv","Запись HRV в занятиях",["Выкл.","Вкл."],"Активность"),
        new(2,80,"threshold","Автоопределение порога",["Выкл.","Вкл."],"Диагностика",false),
        new(127,12,"group","GroupTrack",["Выкл.","Вкл."],"Диагностика",false)
    ];
    public static Option For(string key) => Schema.Single(x => x.Key == key);
    public readonly byte[] Raw;
    public uint Unit { get; }
    public int Messages { get; }
    public bool Russian { get; }
    public Dictionary<string, int> Values { get; } = new();
    public string Show(string k) => Values.TryGetValue(k, out int n) ? For(k).Show(n) : L.Get("Нет данных");
    public bool Editable(Option o) => o.Edit && Values.TryGetValue(o.Key, out var n) && o.Accept(n)
        && (!o.Time || (Values.TryGetValue("sleep", out var sleep) && Values.TryGetValue("wake", out var wake) && sleep % 60 == 0 && wake % 60 == 0));
    public void SetUnits(Dictionary<string, int> draft, int system)
    {
        if (system is not (0 or 1)) throw new ArgumentOutOfRangeException(nameof(system));
        foreach (var key in new[] { "distance", "speed", "elev", "temperature", "weight", "height" })
        {
            if (!Editable(For(key))) continue;
            if (Values[key] == system) draft.Remove(key);
            else draft[key] = system;
        }
    }
    record Field(int Offset, int Size, byte BaseType, bool Big);
    record Definition(int Id, bool Big, List<(int num, int size, byte type)> Parts, int Extra);
    readonly Dictionary<(int, int), List<Field>> index = new();
    static void Check(bool ok) { if (!ok) throw new InvalidDataException(L.Get("Структура или контрольная сумма FIT не прошла проверку.")); }
    public static ushort Crc(ReadOnlySpan<byte> buf)
    {
        ushort c = 0;
        foreach (byte b in buf) { c ^= b; for (int j = 0; j < 8; j++) c = (ushort)((c >> 1) ^ ((c & 1) == 1 ? 0xA001 : 0)); }
        return c;
    }
    public static bool Valid(byte[] b) => b.Length >= 15 && b[0] is 12 or 14 && b.AsSpan(8, 4).SequenceEqual(".FIT"u8)
        && BinaryPrimitives.ReadUInt32LittleEndian(b.AsSpan(4, 4)) == b.Length - b[0] - 2
        && (b[0] == 12 || Crc(b.AsSpan(0, 14)) == 0 || b[12] == 0 && b[13] == 0) && Crc(b) == 0;
    uint Number(Field f) => f.Big ? BinaryPrimitives.ReadUInt32BigEndian(Raw.AsSpan(f.Offset, 4)) : BinaryPrimitives.ReadUInt32LittleEndian(Raw.AsSpan(f.Offset, 4));
    public Settings(byte[] b)
    {
        Check(Valid(b)); Raw = b;
        var defs = new Dictionary<int, Definition>();
        int p = b[0], end = b.Length - 2;
        while (p < end)
        {
            int h = b[p++], local = h & 15;
            Check((h & 128) == 0);
            if ((h & 64) != 0)
            {
                Check(p + 5 <= end && b[p + 1] <= 1);
                bool big = b[p + 1] == 1;
                int id = big ? b[p + 2] * 256 + b[p + 3] : b[p + 3] * 256 + b[p + 2];
                int n = b[p + 4]; p += 5;
                Check(p + n * 3 <= end);
                var parts = new List<(int, int, byte)>();
                for (int j = 0; j < n; j++, p += 3) parts.Add((b[p], b[p + 1], b[p + 2]));
                int extra = 0;
                if ((h & 32) != 0)
                {
                    Check(p < end); n = b[p++]; Check(p + n * 3 <= end);
                    for (int j = 0; j < n; j++, p += 3) extra += b[p + 1];
                }
                defs[local] = new(id, big, parts, extra);
            }
            else
            {
                Check((h & 48) == 0 && defs.ContainsKey(local));
                var def = defs[local]; Messages++;
                foreach (var (f, size, type) in def.Parts)
                {
                    Check(p + size <= end);
                    var k = (def.Id, f); if (!index.ContainsKey(k)) index[k] = [];
                    index[k].Add(new(p, size, type, def.Big)); p += size;
                }
                p += def.Extra; Check(p <= end);
            }
        }
        Field? One(int m, int f) => index.TryGetValue((m, f), out var list) && list.Count == 1 ? list[0] : null;
        Check(p == end && One(0, 0) is { Size: 1 } kind && b[kind.Offset] == 2);
        var serial = One(0, 3); Check(serial is { Size: 4 }); Unit = Number(serial!); Check(Unit is not (0 or uint.MaxValue));
        Russian = One(3, 5) is { Size: 1 } lang && b[lang.Offset] == 18;
        foreach (var o in Schema)
        {
            var field = One(o.M, o.F); if (field == null) continue;
            if (o.Time && field.Size == 4 && field.BaseType == 134 && Number(field) < 86400) Values[o.Key] = (int)Number(field);
            if (!o.Time && field.Size == 1 && field.BaseType == 0 && b[field.Offset] != 255) Values[o.Key] = b[field.Offset];
        }
    }
    // Learn an undocumented binary preference only from a controlled A/B/A
    // round-trip in the same watch. No access to dive, alarms or user data.
    public (int Message, int Field) IsolateSwitch(Settings next)
    {
        var fail = L.Get("Нет единственного изменения выключателя в настройках устройства. Привязка не создана.");
        if (next.Unit != Unit || Raw.Length != next.Raw.Length) throw new DeviceError(fail);
        var changed = Enumerable.Range(0, Raw.Length - 2).Where(i => Raw[i] != next.Raw[i]).ToArray();
        if (changed.Length != 1 || Raw[changed[0]] != 0 || next.Raw[changed[0]] != 1) throw new DeviceError(fail);
        var found = index.Where(p => p.Key.Item1 is 2 or 415 && !(p.Key.Item1 == 2 && p.Key.Item2 == 86) && p.Value.Count == 1 && p.Value[0] is { Size: 1, BaseType: 0 } x && x.Offset == changed[0]).ToList();
        if (found.Count != 1 || Schema.Any(o => (o.M, o.F) == found[0].Key)) throw new DeviceError(fail);
        return found[0].Key;
    }
    public int EnergyValue(PowerProof link)
    {
        var (m, f) = link.Key();
        if (Unit != link.Unit || !index.TryGetValue((m, f), out var fields) || fields.Count != 1 || fields[0] is not { Size: 1, BaseType: 0 } x || Raw[x.Offset] > 1)
            throw new DeviceError(L.Get("Формат энергосбережения изменился."));
        return Raw[x.Offset];
    }
    public byte[] PatchEnergy(PowerProof proof, int next)
    {
        if (EnergyValue(proof) == next || next is not (0 or 1)) throw new DeviceError(L.Get("Проверь значение энергосбережения."));
        var copy = (byte[])Raw.Clone();
        var key = proof.Key();
        copy[index[key].Single().Offset] = (byte)next;
        BinaryPrimitives.WriteUInt16LittleEndian(copy.AsSpan(copy.Length - 2), Crc(copy.AsSpan(0, copy.Length - 2)));
        if (new Settings(copy).EnergyValue(proof) != next) throw new DeviceError(L.Get("Проверка настройки не прошла."));
        return copy;
    }
    public byte[] Patch(IReadOnlyDictionary<string, int> delta)
    {
        if (delta.Count == 0) throw new InvalidDataException(L.Get("Нет изменений."));
        var copy = (byte[])Raw.Clone();
        foreach (var (key, v) in delta)
        {
            var o = For(key); Check(Editable(o) && o.Accept(v));
            var field = index[(o.M, o.F)].Single();
            if (o.Time)
            {
                if (field.Big) BinaryPrimitives.WriteUInt32BigEndian(copy.AsSpan(field.Offset, 4), (uint)v);
                else BinaryPrimitives.WriteUInt32LittleEndian(copy.AsSpan(field.Offset, 4), (uint)v);
            }
            else copy[field.Offset] = checked((byte)v);
        }
        BinaryPrimitives.WriteUInt16LittleEndian(copy.AsSpan(copy.Length - 2), Crc(copy.AsSpan(0, copy.Length - 2)));
        var after = new Settings(copy);
        Check(after.Messages == Messages && after.Unit == Unit && after.Values.Count == Values.Count);
        foreach (var (k, v) in Values) Check(after.Values[k] == delta.GetValueOrDefault(k, v));
        if ((delta.ContainsKey("sleep") || delta.ContainsKey("wake")) && after.Values["sleep"] == after.Values["wake"]) throw new InvalidDataException(L.Get("Время сна и пробуждения совпадает."));
        Check(!copy.SequenceEqual(Raw));
        return copy;
    }
}
record Descriptor(uint Unit, string Version, bool Import, string Name)
{
    public const string Model = "fenix 9 Pro - inReach, 51mm";
    public bool Original => Name == Model;
    public bool Advanced => Original && Version == "8.26";
    public bool Writable => Watch(Name) && Unit is not (0 or uint.MaxValue) && Version != "—";
    public bool Allows(string key) => key switch
    {
        "power" => Writable && Import,
        "depth" => Original,
        _ => Settings.Schema.Any(o => o.Edit && o.Key == key)
    };
    static readonly string[] Families = ["fenix", "forerunner", "epix", "instinct", "venu", "vivoactive",
        "vivomove", "vivosmart", "vivofit", "enduro", "marq", "tactix", "quatix", "descent",
        "approach s", "approach j", "d2", "lily", "swim", "legacy", "fr ", "fr9", "fr7", "fr6", "fr5", "fr2"];
    static string Normalize(string s) => s.ToLowerInvariant().Replace("ē", "e").Replace("í", "i").Replace("®", "").Replace("™", "").Trim();
    static bool Watch(string name)
    {
        var normalized = Normalize(name);
        if (normalized.StartsWith("garmin ", StringComparison.Ordinal)) normalized = normalized[7..].Trim();
        return Families.Any(prefix => normalized.StartsWith(prefix, StringComparison.Ordinal));
    }
    public static bool IsCandidate(string? value) => value != null && (value.Contains("Garmin", StringComparison.OrdinalIgnoreCase) || Watch(value));
    public static Descriptor Parse(byte[] data)
    {
        if (data.Length > 4_194_304) throw new InvalidDataException(L.Get("Слишком большой файл устройства."));
        using var reader = System.Xml.XmlReader.Create(new MemoryStream(data), new System.Xml.XmlReaderSettings
        { DtdProcessing = System.Xml.DtdProcessing.Prohibit, XmlResolver = null, MaxCharactersInDocument = 4_194_304 });
        var r = XDocument.Load(reader).Root ?? throw new InvalidDataException();
        var ns = r.Name.Namespace;
        if (r.Name.LocalName != "Device") throw new InvalidDataException(L.Get("Нет описания Garmin."));
        var m = r.Element(ns + "Model") ?? throw new InvalidDataException(L.Get("Нет данных модели."));
        var name = m.Element(ns + "Description")?.Value.Trim();
        if (string.IsNullOrEmpty(name) || name.Length > 128 || name.Any(char.IsControl))
            throw new InvalidDataException(L.Get("Неверное имя модели."));
        var allow = r.Descendants(ns + "DataType").Where(t => t.Element(ns + "Name")?.Value == "FIT_TYPE_2")
            .Elements(ns + "File").Any(f => f.Element(ns + "TransferDirection")?.Value == "InputToUnit" &&
            string.Equals(f.Element(ns + "Location")?.Element(ns + "Path")?.Value.Replace('\\', '/').Trim('/'), "Garmin/NewFiles", StringComparison.OrdinalIgnoreCase) &&
            string.Equals(f.Element(ns + "Location")?.Element(ns + "FileExtension")?.Value, "FIT", StringComparison.OrdinalIgnoreCase));
        var version = int.TryParse(m.Element(ns + "SoftwareVersion")?.Value, out var v) && v > 0 ? $"{v / 100}.{v % 100:00}" : "—";
        uint.TryParse(r.Element(ns + "Id")?.Value, out var unit);
        return new(unit, version, allow, name);
    }
}
