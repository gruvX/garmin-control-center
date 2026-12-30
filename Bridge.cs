using System.IO;
using System.Text;
using System.Text.Json;
using System.Windows;

namespace Control;

// Local, single-request adapter. No listener, network access or caller-supplied paths.
static class Bridge
{
    internal sealed record Request(string Action, string? Language = null, string? Source = null,
        string? Expected = null, Dictionary<string, int>? Delta = null, string? Version = null, string? Model = null);

    internal static int Run(bool single)
    {
        Console.InputEncoding = new UTF8Encoding(false);
        Console.OutputEncoding = new UTF8Encoding(false);
        object result;
        try
        {
            var input = Console.ReadLine();
            if (input is null || input.Length > 8192) throw new InvalidDataException();
            var request = JsonSerializer.Deserialize<Request>(input) ?? throw new InvalidDataException();
            if (!single && request.Action != "demo") throw new DeviceError(L.Get("Garmin Control Center уже запущен. Открой окно на панели задач."));
            result = Execute(request);
        }
        catch (LimitedDevice ex)
        {
            var x = ex.Info;
            result = new
            {
                mode = "limited",
                name = x.Device.Name,
                version = x.Device.Version,
                transport = x.Kind,
                battery = x.Battery,
                free = x.Free,
                total = x.Size,
                message = x.Reason
            };
        }
        catch (Exception ex)
        {
            result = new { mode = "error", message = ex is DeviceError ? ex.Message : L.Get("Обнови данные и проверь доступ к устройству.") };
        }
        Console.WriteLine(JsonSerializer.Serialize(new { language = L.Active, choice = L.Choice, result }));
        return 0;
    }

    static bool Matches(byte[] source, byte[] proposed, string? expected)
    {
        if (source.Length != proposed.Length) return false;
        var changes = Enumerable.Range(0, proposed.Length).Where(i => proposed[i] != source[i]).Select(i => $"{i}={proposed[i]}");
        return string.Equals(string.Join(",", changes), expected, StringComparison.Ordinal);
    }

    static object Execute(Request r)
    {
        if (r.Action == "language" && r.Language != null && L.Codes.Contains(r.Language))
        {
            L.Save(r.Language);
            return new { mode = "saved" };
        }
        if (r.Action == "compare" && r.Delta != null)
        {
            var fixture = new Settings(Test.Fixture());
            var patch = fixture.Patch(r.Delta);
            return new { mode = Matches(fixture.Raw, patch, r.Expected) ? "match" : "mismatch" };
        }
        if (r.Action == "demo")
        {
            if (r.Language is "en" or "ru" or "lv") L.Use(r.Language);
            var d = new Descriptor(12345, "8.26", true, Descriptor.Model);
            var s = new Settings(Test.Fixture());
            var sample = new Live(d, s, 19.5, 32, 84, ["Sample.prg"], [], [], DateTime.Now, Clean: true);
            return Describe("demo", d, s, sample, null);
        }
        Vault.Resume();
        if (r.Action == "draft")
        {
            var here = Vault.Get<Descriptor>("device");
            if (here == null || here.Name != r.Model || here.Version != r.Version || r.Delta == null) throw new InvalidDataException();
            var saved = Vault.Read(Vault.Paths().First());
            if (here.Unit != saved.Data.Unit || Vault.Hash(saved.Data.Raw) != r.Source || r.Delta.Keys.Any(k => !here.Allows(k) || k == "power"))
                throw new DeviceError(L.Get("Источник изменился. Обнови данные перед записью."));
            if (r.Delta.Count > 0) saved.Data.Patch(r.Delta);
            Vault.Set("draft", r.Delta.Count == 0 ? null : new Draft(here.Unit, r.Delta));
            return new { mode = "saved" };
        }
        if (r.Action is not ("scan" or "backup" or "apply")) throw new InvalidDataException();
        try
        {
            using var usb = new Usb();
            var live = usb.Scan();
            var d = live.Device;
            var fit = live.Data;
            if (r.Action != "scan" && (r.Source != Vault.Hash(fit.Raw) || r.Model != d.Name || r.Version != d.Version))
                throw new DeviceError(L.Get("Источник изменился. Обнови данные перед записью."));
            if (Vault.Home != Vault.Folder(d) || Vault.Get<Descriptor>("device") != d) Vault.Select(d);
            if (r.Action == "backup")
            {
                usb.Backup(fit, true);
                return Describe("live", d, fit, live, null);
            }
            if (r.Action == "apply")
            {
                if (r.Delta == null || r.Delta.Count == 0 || r.Delta.Keys.Any(k => !d.Allows(k) || k == "power") ||
                    !d.Import || !live.Clean || live.Interrupted || !d.Writable) throw new InvalidDataException();
                var proposed = fit.Patch(r.Delta);
                if (!Matches(fit.Raw, proposed, r.Expected))
                    throw new DeviceError(L.Get("Проверка настройки не прошла."));
                var summary = string.Join("\n", r.Delta.Select(kv => Settings.For(kv.Key).Name + "    " + fit.Show(kv.Key) + " → " + Settings.For(kv.Key).Show(kv.Value)));
                if (MessageBox.Show(d.Name + "\n\n" + summary + L.Get("\n\nЧасы получат полную копию текущего Settings.fit с этими правками через Garmin/NewFiles. Импорт изменённых файлов экспериментальный. Прошивка может проигнорировать или переопределить значения. Исходная копия сохраняется на ПК. Передать файл?"),
                    "WristQuay", MessageBoxButton.YesNo, MessageBoxImage.Warning, MessageBoxResult.No) != MessageBoxResult.Yes)
                    return new { mode = "cancelled" };
                Usb.Apply(usb, live, r.Delta);
                Vault.Set("draft", null);
                return new { mode = "sent", message = L.Get("Передача проверена. Когда Garmin Express завершит все операции, отсоедини часы и дождись циферблата. Подключи ещё раз для сверки настроек.") };
            }
            string? report = null;
            if (Vault.Get<Pending>("pending") is { } pending && pending.Unit == d.Unit)
            {
                report = Usb.Verify(live, pending);
                if (!live.Queue.Contains("Settings.fit", StringComparer.OrdinalIgnoreCase))
                {
                    Vault.Set("last", new { Message = report });
                    Vault.Set("pending", null);
                }
            }
            var newest = Vault.Paths().FirstOrDefault();
            if (newest == null || !Vault.Read(newest).Data.Raw.SequenceEqual(fit.Raw))
            {
                var files = new Dictionary<string, byte[]> { { Usb.FileName, fit.Raw } };
                if (live.Profile != null) files[FocusData.FileName] = live.Profile.Bytes;
                Vault.Write(files);
            }
            return Describe("live", d, fit, live, report);
        }
        catch (DeviceError e) when (r.Action == "scan" && e.Message == L.Get("Нет USB"))
        {
            if (Vault.Get<Descriptor>("device") is { } d && Vault.Paths().FirstOrDefault() is { } file)
            {
                var s = Vault.Read(file);
                if (s.Data.Unit == d.Unit) return Describe("offline", d, s.Data, null, null);
            }
            return new { mode = "empty" };
        }
    }

    static object Describe(string mode, Descriptor d, Settings fit, Live? live, string? message)
    {
        bool demo = mode == "demo";
        var snapshots = new List<object>();
        if (!demo)
        {
            foreach (var path in Vault.Paths().Take(8))
            {
                try
                {
                    var snap = Vault.Read(path);
                    if (snap.Data.Unit != d.Unit) continue;
                    var diff = Settings.Schema.Where(o => fit.Editable(o) && snap.Data.Editable(o) && d.Allows(o.Key)
                        && snap.Data.Values[o.Key] != fit.Values[o.Key]).ToDictionary(o => o.Key, o => snap.Data.Values[o.Key]);
                    snapshots.Add(new { date = snap.Time.ToString("yyyy-MM-dd · HH:mm"), files = snap.Count, sports = snap.Profiles, diff });
                }
                catch { }
            }
        }
        var draft = demo ? null : Vault.Get<Draft>("draft");
        bool send = mode == "live" && live is { Clean: true, Interrupted: false } && d.Import && d.Writable &&
            Vault.Get<Pending>("pending") == null && Vault.Get<FocusReceipt>("focus-sent") == null;
        var fields = Settings.Schema.Where(o => fit.Values.ContainsKey(o.Key)).Select(o => new
        {
            key = o.Key,
            label = o.Name,
            group = o.Group,
            options = o.Values.Select(L.Get),
            time = o.Time,
            editable = fit.Editable(o) && d.Allows(o.Key),
            value = fit.Values[o.Key],
            messageId = o.M,
            fieldId = o.F
        });
        return new
        {
            mode,
            name = d.Name,
            version = d.Version,
            transport = live?.Transport,
            battery = live?.Battery,
            free = live?.Free,
            total = live?.Total,
            apps = live?.Apps.Length,
            queue = live?.Queue.Length,
            errors = live?.Logs.Length,
            fields,
            send,
            canImport = d.Import,
            raw = Convert.ToHexString(fit.Raw),
            source = Vault.Hash(fit.Raw),
            snapshots,
            message,
            draft = draft?.Unit == d.Unit ? draft.Changes : null,
            profile = live?.Profile != null,
            original = d.Original
        };
    }
}
