using System.Globalization;
using System.IO;
using System.Text;
using System.Text.Json;

namespace Control;

static class L
{
    internal static readonly string[] Codes = ["auto", "en", "ru", "lv"];
    internal static readonly string[] Names = ["Windows", "English", "Русский", "Latviešu"];
    static readonly Dictionary<string, string[]> Catalog = LoadCatalog();
    static string Preference => Path.Combine(Vault.Base, "language.txt");
    public static string Choice { get; private set; } = "auto";
    public static string Active { get; private set; } = "ru";
    static Dictionary<string, string[]> LoadCatalog()
    {
        using var stream = typeof(L).Assembly.GetManifestResourceStream("Languages.json")!;
        return JsonSerializer.Deserialize<Dictionary<string, string[]>>(stream)!;
    }
    internal static string Resolve(string? preference, CultureInfo windows)
    {
        var tag = preference is "en" or "ru" or "lv" ? preference : windows.TwoLetterISOLanguageName;
        return tag is "ru" or "lv" ? tag : "en";
    }
    internal static void Use(string choice)
    {
        Choice = Codes.Contains(choice) ? choice : "auto";
        Active = Resolve(Choice, CultureInfo.CurrentUICulture);
    }
    internal static void Init()
    {
        try { Use(File.ReadAllText(Preference).Trim()); }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { Use("auto"); }
    }
    internal static void Save(string choice)
    {
        Directory.CreateDirectory(Vault.Base);
        File.WriteAllText(Preference, choice, Encoding.UTF8);
        Use(choice);
    }
    internal static string Get(string key)
    {
        if (Active == "ru" || !Catalog.TryGetValue(key, out var translations)) return key;
        return translations[Active == "lv" ? 1 : 0];
    }
    internal static string F(string key, params object?[] values) =>
        string.Format(CultureInfo.CurrentCulture, Get(key), values);

    internal static void Test()
    {
        if (Resolve("auto", new CultureInfo("ru-RU")) != "ru" || Resolve("auto", new CultureInfo("lv-LV")) != "lv"
            || Resolve("auto", new CultureInfo("de-DE")) != "en" || Resolve("en", new CultureInfo("ru-RU")) != "en")
            throw new Exception("Language selection failed.");
        foreach (var (key, values) in Catalog)
        {
            if (values.Length != 2 || values.Any(string.IsNullOrWhiteSpace)) throw new Exception("Incomplete translation: " + key);
            var expected = CompositeFormat.Parse(key).MinimumArgumentCount;
            if (values.Any(v => CompositeFormat.Parse(v).MinimumArgumentCount != expected))
                throw new Exception("Translation parameters differ: " + key);
        }
        Console.WriteLine($"OK automatic language, fallback, override and {Catalog.Count} translation entries.");
    }
}
