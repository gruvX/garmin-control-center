using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Input;
using System.Windows.Markup;
using System.Windows.Threading;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Globalization;
using System.Windows.Shell;
namespace Control;

sealed partial class Center : Window
{
    const string Bg = "#101216", PanelBg = "#191D23", FG = "#F3F4F7", Dim = "#ABB3C0", Line = "#303741", Accent = "#FFAA67", Mint = "#73E0BE";
    static SolidColorBrush B(string s) => new((Color)ColorConverter.ConvertFromString(s));
    static TextBlock T(string s, double size = 14, string color = FG, bool bold = false) => new() { Text = s, FontSize = size, Foreground = B(color), FontWeight = bold ? FontWeights.SemiBold : FontWeights.Normal, TextWrapping = TextWrapping.Wrap, VerticalAlignment = VerticalAlignment.Center };
    static StackPanel Stack(params UIElement[] content) { var p = new StackPanel(); foreach (var c in content) p.Children.Add(c); return p; }
    static StackPanel Row(params UIElement[] content) { var p = Stack(content); p.Orientation = Orientation.Horizontal; return p; }
    static Grid Split(UIElement first, UIElement second, double w = 0, bool left = false)
    {
        var g = new Grid(); var star = new GridLength(1, GridUnitType.Star); var other = w == 0 ? GridLength.Auto : new GridLength(w);
        g.ColumnDefinitions.Add(new() { Width = left ? other : star }); g.ColumnDefinitions.Add(new() { Width = left ? star : other });
        g.Children.Add(first); g.Children.Add(second); Grid.SetColumn(second, 1); return g;
    }
    static Border Card(UIElement c, int pad = 20, string bg = PanelBg) => new() { Background = B(bg), Padding = new(pad), Child = c, CornerRadius = new(15), BorderBrush = B(Line), BorderThickness = new(1) };
    static Border Gap(int n = 12) => new() { Height = n, Width = n };
    static Border Rule() => new() { Height = 1, Background = B(Line), Margin = new(0, 12, 0, 12) };
    static Border Badge(string s, string color = Mint) => new() { Child = T(s, 12, color, true), CornerRadius = new(6), Background = B(color == Mint ? "#18332F" : "#3D2D21"), Padding = new(10, 5, 10, 5), VerticalAlignment = VerticalAlignment.Center };
    static readonly ControlTemplate ButtonStyle = (ControlTemplate)XamlReader.Parse("""
    <ControlTemplate xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" TargetType="Button">
       <Border Name="b" CornerRadius="8" Padding="{TemplateBinding Padding}" Background="{TemplateBinding Background}">
         <ContentPresenter VerticalAlignment="Center" HorizontalAlignment="{TemplateBinding HorizontalContentAlignment}"/>
       </Border>
       <ControlTemplate.Triggers>
         <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="b" Property="Opacity" Value=".78"/></Trigger>
         <Trigger Property="IsPressed" Value="True"><Setter TargetName="b" Property="Opacity" Value=".56"/></Trigger>
         <Trigger Property="IsEnabled" Value="False"><Setter TargetName="b" Property="Opacity" Value=".48"/></Trigger>
       </ControlTemplate.Triggers>
    </ControlTemplate>
    """);
    static Button Btn(string s, Action click, bool primary = false, bool enabled = true)
    {
        var b = new Button { Content = T(s, 13, primary ? "#24190F" : FG, true), Padding = new(15, 10, 15, 10), Background = B(primary ? Accent : "#2C333E"), Template = ButtonStyle, Cursor = Cursors.Hand, IsEnabled = enabled, MinHeight = 36 };
        b.Click += (_, _) => click(); return b;
    }
    static FrameworkElement Dial(int size)
    {
        var face = new Canvas { Width = 200, Height = 200 };
        void Circle(double r, Brush fill)
        {
            var circle = new System.Windows.Shapes.Ellipse { Width = r * 2, Height = r * 2, Fill = fill };
            Canvas.SetLeft(circle, 100 - r); Canvas.SetTop(circle, 100 - r); face.Children.Add(circle);
        }
        void Mark(double angle, double start, double end, double width, string color)
        {
            var a = angle * Math.PI / 180;
            face.Children.Add(new System.Windows.Shapes.Line
            {
                X1 = 100 + start * Math.Sin(a),
                Y1 = 100 - start * Math.Cos(a),
                X2 = 100 + end * Math.Sin(a),
                Y2 = 100 - end * Math.Cos(a),
                Stroke = B(color),
                StrokeThickness = width,
                StrokeStartLineCap = PenLineCap.Round,
                StrokeEndLineCap = PenLineCap.Round
            });
        }
        Circle(100, new LinearGradientBrush(B("#E2DFD9").Color, B("#706E71").Color, 65));
        Circle(94, B("#101216")); Circle(87, new LinearGradientBrush(B("#253547").Color, B("#090C11").Color, 80));
        for (int i = 0; i < 60; i++) Mark(i * 6, i % 5 == 0 ? 70 : 78, 81, i % 5 == 0 ? 4 : 1.5, i % 15 == 0 ? Accent : i % 5 == 0 ? FG : "#5C7283");
        Mark(305, -6, 44, 9, FG); Mark(60, -8, 64, 6, FG); Mark(196, -16, 75, 2, Accent);
        Circle(7, B(Accent)); Circle(3, B(Bg));
        return new Viewbox { Width = size, Height = size, Child = face };
    }
    static void Open(string file) { try { Process.Start(new ProcessStartInfo(file) { UseShellExecute = true }); } catch { MessageBox.Show("Не удалось открыть файл или приложение."); } }
    readonly StackPanel menu = new(), body = new();
    readonly ScrollViewer scroll = new() { VerticalScrollBarVisibility = ScrollBarVisibility.Auto, HorizontalScrollBarVisibility = ScrollBarVisibility.Disabled };
    readonly TextBlock status = T("Поиск часов", 14, Dim, true), note = T("", 13, Dim), last = T("", 12, Dim);
    readonly StackPanel actions = Row();
    readonly DispatcherTimer timer = new() { Interval = TimeSpan.FromSeconds(15) };
    readonly string[] pages = ["Обзор", "Настройки", "Циферблаты", "Диагностика", "История", "Экран и жесты", "Уведомления", "Питание", "Калибровка"];
    readonly string[] glyphs = ["\uE80F", "\uE713", "\uE917", "\uE9D9", "\uE81C", "\uE706", "\uEA8F", "\uE83E", "\uE9E9"];
    Snapshot? snap; Live? live;
    IdentityOnly? limited;
    Descriptor? known;
    Descriptor? Current => limited?.Device ?? live?.Device ?? known;
    Settings? Data => limited != null ? null : live?.Data ?? snap?.Data;
    bool Editable(Option option) => Data?.Editable(option) == true && Current?.Allows(option.Key) != false;
    bool CanImport => canWrite && live!.Device.Import;
    bool CanInstall => canWrite && live!.AppsAvailable;
    readonly TextBlock watchName = T("Garmin", 14, FG, true);
    readonly TextBlock connection = T("USB / MTP", 12, Dim);
    void LoadWatch()
    {
        live = null; snap = null; state = null; sample = null; delta.Clear(); edits.Clear();
        page = 0; scope = 1; topic = 2; from = 1; to = 0; pendingInfo = null;
        known = Vault.Get<Descriptor>("device");
        foreach (var f in Vault.Paths())
        {
            try
            {
                var copy = Vault.Read(f);
                if (known != null && known.Unit != copy.Data.Unit) continue;
                snap = copy;
                break;
            }
            catch { }
        }
        InitProfiles(); LoadDraft();
        report = Vault.Get<Report>("last")?.Message ?? "";
    }
    bool busy = false, writing = false; int page = 0;
    Dictionary<string, int> edits = new();
    string report = ""; string? pendingInfo;
    bool pendingFile => File.Exists(Path.Combine(Vault.Work, "pending.dpapi"));
    // Native dialogs pump the dispatcher. Do not change the active watch while confirming an operation.
    [System.Runtime.InteropServices.DllImport("user32.dll")]
    static extern bool IsWindowEnabled(IntPtr handle);
    public Center()
    {
        Title = "Garmin Control Center  •  1.2.0  •  Неофициальная версия"; FontFamily = new("Segoe UI"); Background = B(Bg); Foreground = B(FG);
        Width = Math.Min(1150, SystemParameters.WorkArea.Width); Height = Math.Min(830, SystemParameters.WorkArea.Height);
        MinWidth = 950; MinHeight = 620; WindowStartupLocation = WindowStartupLocation.CenterScreen; UseLayoutRounding = true;
        var brand = Row(Dial(40), Gap(10), Stack(T("GARMIN", 15, FG, true), T("Control Center", 13, Dim)));
        var side = new DockPanel { LastChildFill = true };
        var bottom = Stack(Rule(), watchName, Gap(3), connection, Gap(16), Btn("Garmin Express", () => Open(@"C:\Program Files (x86)\Garmin\Express\express.exe")));
        DockPanel.SetDock(bottom, Dock.Bottom); side.Children.Add(bottom);
        side.Children.Add(new ScrollViewer { Content = Stack(brand, Gap(22), menu), VerticalScrollBarVisibility = ScrollBarVisibility.Auto });
        var shell = new DockPanel();
        var header = Stack(Split(Stack(status, Gap(3), last), actions), Gap(9), note, Rule());
        DockPanel.SetDock(header, Dock.Top); shell.Children.Add(header); scroll.Content = body; shell.Children.Add(scroll);
        Content = Split(new Border { Background = B("#16191E"), Padding = new(16, 25, 16, 24), Child = side, BorderThickness = new(0, 0, 1, 0), BorderBrush = B(Line) }, new Border { Padding = new(26, 20, 20, 12), Child = shell }, 206, true);
        LoadWatch();
        Draw(); Loaded += async (_, _) => { await Refresh(); timer.Start(); };
        timer.Tick += async (_, _) => { if (!busy && IsEnabled && new System.Windows.Interop.WindowInteropHelper(this).Handle != IntPtr.Zero && System.Windows.Input.Mouse.LeftButton != MouseButtonState.Pressed && IsWindowEnabled(new System.Windows.Interop.WindowInteropHelper(this).Handle)) await Refresh(false); };
        Closing += (_, e) => { if (writing) { e.Cancel = true; MessageBox.Show("Дождись завершения операции."); } else timer.Stop(); };
    }
    record Report(string Message);
    void LoadDraft()
    {
        edits.Clear(); var d = Vault.Get<Draft>("draft"); if (d != null && Data?.Unit == d.Unit)
            foreach (var o in Settings.Schema) if (Editable(o) && d.Changes.TryGetValue(o.Key, out var v) && o.Accept(v) && Data.Values[o.Key] != v) edits[o.Key] = v;
    }
    void SaveDraft() { if (Data != null) Vault.Set("draft", edits.Count == 0 ? null : new Draft(Data.Unit, edits)); }
    public void Go(int i) { page = i; Draw(); scroll.ScrollToTop(); }
    void Draw()
    {
        watchName.Text = Current?.Name ?? "Garmin";
        connection.Text = limited?.Kind ?? live?.Transport ?? (snap == null ? "USB / MTP" : "Локальная копия");
        menu.Children.Clear();
        foreach (int i in new[] { 0, 5, 6, 7, 1, 2, 3, 4, 8 })
        {
            if (Current?.Original == false && i is 5 or 6 or 7 or 8) continue;
            if (limited != null && i != 0) continue;
            int n = i; var b = Btn("", () => Go(n)); var c = n == page ? Accent : Dim;
            var ico = T(glyphs[n], 17, c); ico.FontFamily = new("Segoe Fluent Icons"); ico.Width = 29;
            b.Content = Row(ico, T(pages[n], 14, c, n == page)); b.HorizontalContentAlignment = HorizontalAlignment.Left;
            b.Background = B(n == page ? "#382A21" : "#16191E"); b.Padding = new(9, 10, 5, 10);
            menu.Children.Add(b); menu.Children.Add(Gap(6));
        }
        body.Children.Clear(); body.Margin = new(0, 0, 10, 25);
        body.Children.Add(T(pages[page], 29, FG, true)); body.Children.Add(Gap(17));
        if (limited is { } info)
        {
            Add(Card(Stack(T(info.Device.Name, 25, FG, true), Gap(10), T(info.Reason, 15, Accent), Gap(5),
                T("Доступна информация об устройстве. Редактор, установка и резервное копирование отключены.", 14, Dim))));
            Add(Tiles(Metric("Прошивка", info.Device.Version, info.Kind),
                Metric("Батарея", info.Battery is int n ? n + " %" : "—", "заряд"),
                Metric("Память", info.Size > 0 ? $"{info.Free:0.0} ГБ" : "—", "свободно")));
            return;
        }
        if (Data == null)
        {
            Add(Card(Stack(T("Подключи часы Garmin", 20, FG, true), Gap(8),
            T("Используй USB-кабель с передачей данных. Поддерживаются режим MTP и съёмный диск с папкой GARMIN. Закрой Garmin Express после завершения обновлений.", 14, Dim)))); return;
        }
        if (page == 0) Overview(); else if (page == 1) Editor(); else if (page == 2) Faces(); else if (page == 3) Diagnostics(); else if (page == 4) History(); else ProfilesPage();
    }
    // Render documentation from the synthetic test store without opening a USB connection.
    internal void PreviewPages(Live example, Live secondary)
    {
        live = example;
        known = example.Device;
        Header("Демонстрация  ·  fēnix 9 Pro", "Тестовые данные. Часы не подключены.", true);
        last.Text = "Прошивка 8.26   ·   USB / MTP";
        var panel = (FrameworkElement)Content;
        var size = new Size(1140, 850);
        Directory.CreateDirectory("docs");
        foreach (var (index, name) in new[] { (0, "overview"), (1, "settings"), (0, "multimodel") })
        {
            if (name == "multimodel")
            {
                live = secondary; known = secondary.Device;
                Header("Демонстрация  ·  " + known.Name, "Тестовые данные. Часы не подключены.", true);
                last.Text = "Пример подключения   ·   USB Drive";
            }
            Go(index);
            panel.Measure(size); panel.Arrange(new Rect(size)); panel.UpdateLayout();
            var render = new RenderTargetBitmap(1140, 850, 96, 96, PixelFormats.Pbgra32);
            var background = new DrawingVisual();
            using (var ctx = background.RenderOpen()) ctx.DrawRectangle(B(Bg), null, new Rect(size));
            render.Render(background); render.Render(panel);
            var encoder = new PngBitmapEncoder(); encoder.Frames.Add(BitmapFrame.Create(render));
            using var stream = File.Create(Path.Combine("docs", name + ".png")); encoder.Save(stream);
        }
    }
    void Add(UIElement e) { body.Children.Add(e); body.Children.Add(Gap(14)); }
    void Head(string s) => Add(T(s, 18, FG, true));
    void Header(string title, string msg, bool good = false)
    {
        status.Text = "●   " + title; status.Foreground = B(good ? Mint : Accent);
        last.Text = limited != null ? limited.Kind : live != null ? $"Чтение с часов   ·   {live.At:HH:mm:ss}" : snap != null ? $"Локальная копия   ·   {snap.Time:dd.MM.yyyy  HH:mm}" : "Ожидание подключения";
        note.Text = msg; note.Visibility = string.IsNullOrEmpty(msg) ? Visibility.Collapsed : Visibility.Visible;
        actions.Children.Clear(); actions.Children.Add(Btn("Обновить", async () => await Refresh(), false, !busy)); actions.Children.Add(Gap(8));
        actions.Children.Add(Btn("Создать копию", async () => await FullBackup(), false, !busy && live != null));
    }
    async Task Refresh(bool force = true)
    {
        if (busy) return; busy = true; var prev = live; body.IsEnabled = menu.IsEnabled = false;
        if (force) Header("Проверяю USB…", ""); bool redraw = false;
        try
        {
            var found = await Task.Run(() => { using var u = new Usb(); return u.Scan(); });
            limited = null;
            if (known != found.Device || Vault.Home != Vault.Folder(found.Device))
            {
                Vault.Select(found.Device);
                LoadWatch();
                prev = null;
            }
            bool changed = prev == null || !found.Data.Raw.SequenceEqual(prev.Data.Raw) || found.Queue.Length != prev.Queue.Length || prev.Clean != found.Clean || prev.AppsAvailable != found.AppsAvailable || !prev.Apps.SequenceEqual(found.Apps) || prev.Transport != found.Transport;
            var profileChanged = ProcessProfile(found);
            changed |= profileChanged || prev?.Interrupted != found.Interrupted;
            if (changed && (snap == null || !snap.Data.Raw.SequenceEqual(found.Data.Raw) || profileChanged))
            {
                snap = await Task.Run(() => SaveSnapshot(found));
            }
            live = found;
            var pending = Vault.Get<Pending>("pending"); pendingInfo = null;
            if (pending != null)
            {
                pendingInfo = Usb.Verify(found, pending);
                if (pending.Unit == found.Data.Unit && !found.Queue.Contains("Settings.fit", StringComparer.OrdinalIgnoreCase))
                {
                    report = $"{DateTime.Now:dd.MM HH:mm}   ·   " + pendingInfo; Vault.Set("last", new Report(report)); Vault.Set("pending", null);
                    changed = true;
                }
            }
            if (changed) { LoadDraft(); SaveDraft(); }
            redraw = force || changed;
            busy = false; Header("Подключено   ·   " + found.Transport, pendingInfo ??
                (!found.Device.Writable ? "Модель не проверена. Доступны чтение и локальные копии." : !found.Device.Import ? "Прошивка не объявила приём настроек FIT." : ""), true);
        }
        catch (LimitedDevice ex)
        {
            live = null; limited = ex.Info; page = 0; busy = false; redraw = true;
            Header("Garmin   ·   Только сведения", "", true);
        }
        catch (Exception e)
        {
            live = null; busy = false; redraw = force || prev != null || limited != null;
            limited = null;
            if (e is DeviceError && e.Message == "Нет USB") ObserveUnplug();
            var state = e is DeviceError ? e.Message : e is InvalidDataException ? "Ошибка проверки FIT" : "USB недоступен";
            Header(state, state == "Нет USB" ? "Автопоиск включён. Черновики хранятся на компьютере." : state.Contains("USB") ? "Если Express устанавливает карты, дождись окончания. Повторю чтение автоматически." : "Запись заблокирована. Открыта локальная копия.");
        }
        finally { busy = false; body.IsEnabled = menu.IsEnabled = true; if (redraw) Draw(); }
    }
    async Task Act(string title, Func<string> work, bool refresh = true)
    {
        if (busy) { MessageBox.Show("Идёт проверка USB. Дождись её завершения."); return; }
        busy = writing = true; body.IsEnabled = false; menu.IsEnabled = false; Header(title, "Дождись завершения операции.");
        string result;
        try { result = await Task.Run(work); }
        catch (Exception ex) { result = ex is DeviceError or InvalidDataException ? ex.Message : "Операция не подтверждена. Проверь USB и очередь Garmin Express. " + ex.GetType().Name; }
        finally { busy = writing = false; body.IsEnabled = true; menu.IsEnabled = true; }
        if (refresh) await Refresh(); else { Header(live == null ? "Локальный режим" : "Подключено   /   USB", "", live != null); Draw(); }
        MessageBox.Show(this, result, "Garmin Control Center");
    }
    async Task FullBackup()
    {
        if (live is not { } l) return;
        await Act("Копирую настройки и спортивные профили…", () =>
        {
            using var u = new Usb(); var saved = u.Backup(l.Data, true); snap = saved;
            return $"Копия сохранена и проверена. Файлов: {saved.Count}. Профилей с верной CRC: {saved.Good} из {saved.Profiles}.";
        });
    }
    static Border Metric(string label, string val, string sub) => Card(Stack(T(label, 13, Dim), Gap(5), T(val, 23, FG, true), Gap(4), T(sub, 12, Dim)), 16);
    static Grid Tiles(params FrameworkElement[] tiles)
    {
        var g = new Grid(); for (int i = 0; i < tiles.Length; i++)
        {
            g.ColumnDefinitions.Add(new()); var item = tiles[i]; item.Margin = new(i == 0 ? 0 : 5, 0, i == tiles.Length - 1 ? 0 : 5, 0);
            g.Children.Add(item); Grid.SetColumn(item, i);
        }
        return g;
    }
    void Overview()
    {
        var s = Data!; var count = Settings.Schema.Count(Editable);
        var intro = Stack(T((live?.Transport ?? "Локальная копия") + "    /    ПО " + (Current?.Version ?? "—"), 12, Accent, true), Gap(6), T(Current?.Name ?? "Garmin", 26, FG, true), Gap(4),
            T($"{s.Show("time")}   ·   {s.Show("wrist")} запястье".Replace("Левое", "левое").Replace("Правое", "правое"), 14, Dim), Gap(16),
            T(live == null ? "Настройки доступны из сохранённой копии. Черновик можно подготовить без USB." : CanImport ? "Прошивка объявила приём файла настроек через USB. После импорта программа сверит значения." : "Для этой прошивки доступно только чтение.", 14),
            Gap(18), Row(Btn(edits.Count == 0 ? "Настроить часы" : "Открыть черновик", () => Go(1), true), Gap(10), Btn("Циферблаты", () => Go(2))));
        intro.VerticalAlignment = VerticalAlignment.Center;
        var hero = Card(Split(intro, Stack(Dial(204), Gap(6), new TextBlock { Text = "GARMIN   /   USB", FontSize = 10, Foreground = B(Dim), HorizontalAlignment = HorizontalAlignment.Center }), 235), 24);
        hero.Background = new LinearGradientBrush(B("#1A1E24").Color, B("#2D221B").Color, 12); Add(hero);
        Add(Tiles(Metric("Параметры", $"{count} из {s.Values.Count}", "доступно в редакторе"), Metric("Профиль сна", $"{s.Show("sleep")} – {s.Show("wake")}", "базовое расписание"),
            live is { Total: > 0 } ? Metric("Память", $"{live.Free:0.0} ГБ", $"свободно из {live.Total:0.0} ГБ") : Metric("Контроль FIT", "Пройден", $"{s.Messages} записей в файле")));
        if (pendingFile || report != "") Add(Card(T(pendingInfo ?? (pendingFile ? "После импорта подключи часы повторно для проверки." : report), 14, Accent, true)));
        if (Current?.Original == false)
        {
            Head("Возможности устройства");
            Add(Card(Stack(T(CanImport ? "Импорт FIT 2 доступен после подтверждения" : "Передача настроек недоступна", 16, FG, true), Gap(7),
                T("Доступны только распознанные форматы и единицы. Расширенные профили экрана, уведомлений и питания для этой модели не проверены.", 14, Dim),
                Gap(8), T(CanInstall ? "Можно передать свой файл Connect IQ." : "Установка PRG недоступна.", 14, CanInstall ? Mint : Dim))));
            return;
        }
        Head("Что требует внимания");
        if (s.Values.GetValueOrDefault("depth") == 1)
        {
            Add(Card(Split(Stack(T("Глубина указана в футах", 16, FG, true), Gap(4), T("Остальные единицы можно оставить без изменений.", 13, Dim)),
                Btn(edits.GetValueOrDefault("depth", -1) == 0 ? "Открыть черновик" : "Выбрать метры", () => { edits["depth"] = 0; SaveDraft(); Go(1); })), 17));
        }
        else if (s.Values.GetValueOrDefault("depth", -1) == 0) Add(Card(Split(T("Глубина отображается в метрах", 15, FG, true), Badge("МЕТРЫ")), 15));
        Add(Card(Split(Stack(T("Экран, уведомления и питание", 15, FG, true), Gap(5), T("Раздельные профили для обычного режима, тренировки и сна.", 13, Dim)), Btn("Открыть профили", () => Go(5))), 17));
    }
    static ComboBox Select(string[] labels, int current, Action<int> change, double width = 196)
    {
        var box = new ComboBox { ItemsSource = labels, Width = width, SelectedIndex = current, Padding = new(9, 6, 9, 6), FontSize = 13, VerticalAlignment = VerticalAlignment.Center, Foreground = B("#14171B") };
        box.SelectionChanged += (_, _) => { if (box.SelectedIndex >= 0) change(box.SelectedIndex); }; return box;
    }
    bool canWrite => live is { Clean: true, Interrupted: false, Device.Writable: true } && !pendingFile && !focusWaiting;
    void Editor()
    {
        var s = Data!;
        var summary = T("", 14, FG, true); var send = Btn("Передать на часы", async () => await Send(), true);
        var clear = Btn("Отменить правки", () => { edits.Clear(); SaveDraft(); Draw(); });
        var dry = Btn("Проверить файл", () => Preview()); void Update()
        {
            summary.Text = edits.Count == 0 ? "Нет изменений" : $"В черновике: {edits.Count}";
            send.IsEnabled = edits.Count > 0 && CanImport;
            clear.IsEnabled = dry.IsEnabled = edits.Count != 0;
        }
        Update();
        string caption = pendingFile ? "Файл ожидает проверки. Повторно подключи часы после обработки." : live == null ?
            "Сохраняю черновик на ПК. Для передачи нужен доступ по USB." : !canWrite ? "Запись недоступна. Проверь совместимость часов и очередь импорта." : !live.Device.Import ? "Эта прошивка не объявила приём настроек." : "Экспериментальный импорт. Перед записью будет создана копия. Успех проверяется при следующем подключении.";
        Add(Card(Stack(Split(summary, Row(clear, Gap(8), dry, Gap(8), send)), Gap(8), T(caption, 13, Dim)), 16));
        foreach (var group in Settings.Schema.Where(Editable).GroupBy(o => o.Group))
        {
            var list = Stack(T(group.Key, 17, Accent, true));
            foreach (var o in group)
            {
                var current = s.Values[o.Key]; var value = edits.GetValueOrDefault(o.Key, current);
                var state = T("Сейчас   ·   " + o.Show(current), 12, value == current ? Dim : Accent);
                void OnEdit(int v)
                {
                    if (v == current) edits.Remove(o.Key); else edits[o.Key] = v;
                    state.Foreground = B(v == current ? Dim : Accent); SaveDraft(); Update();
                }
                FrameworkElement ctrl;
                if (o.Time)
                {
                    int hour = value / 3600, min = value / 60 % 60;
                    ctrl = Row(Select(Enumerable.Range(0, 24).Select(n => n.ToString("00")).ToArray(), hour, x => { hour = x; OnEdit(hour * 3600 + min * 60); }, 90), T("  :  "), Select(Enumerable.Range(0, 60).Select(n => n.ToString("00")).ToArray(), min, x => { min = x; OnEdit(hour * 3600 + min * 60); }, 90));
                }
                else ctrl = Select(o.Values, value, OnEdit);
                list.Children.Add(Rule()); list.Children.Add(Split(Stack(T(o.Name, 14, FG, true), state), ctrl));
            }
            if (group.First().Time) { list.Children.Add(Gap()); list.Children.Add(T("Расписание по дням в режиме «Сон» может иметь приоритет.", 13, Dim)); }
            Add(Card(list));
        }
        Add(Btn("К началу и передаче", () => scroll.ScrollToTop()));
    }
    void Preview()
    {
        var s = Data!; var copy = s.Patch(edits); var next = new Settings(copy);
        var lines = string.Join("\n", edits.Select(kv => Settings.For(kv.Key).Name + "   " + s.Show(kv.Key) + " → " + next.Show(kv.Key)));
        int n = Enumerable.Range(0, s.Raw.Length - 2).Count(i => s.Raw[i] != copy[i]);
        MessageBox.Show(this, lines + $"\n\nФайл собран в памяти и проверен. Изменено байт данных: {n}. Контрольная сумма верна. Записей FIT: {next.Messages}.\n\nНа часы ничего не отправлено.", "Проверка черновика");
    }
    async Task Send()
    {
        if (!CanImport || live is not { } l || !l.Device.Import || edits.Count == 0) return;
        var delta = new Dictionary<string, int>(edits); l.Data.Patch(delta);
        var lines = string.Join("\n", delta.Select(kv => Settings.For(kv.Key).Name + "   " + l.Data.Show(kv.Key) + " → " + Settings.For(kv.Key).Show(kv.Value)));
        if (MessageBox.Show(this, lines + "\n\nЧасы получат полную копию текущего Settings.fit с этими правками через Garmin/NewFiles. Импорт изменённых файлов экспериментальный. Прошивка может проигнорировать или переопределить значения. Исходная копия сохраняется на ПК. Передать файл?", "Проверка изменений", MessageBoxButton.YesNo, MessageBoxImage.Question, MessageBoxResult.No) != MessageBoxResult.Yes) return;
        await Act("Проверяю и передаю настройки…", () => { using var u = new Usb(); Usb.Apply(u, l, delta); return "Передача проверена. Когда Garmin Express завершит все операции, отсоедини часы и дождись циферблата. Подключи ещё раз для сверки настроек."; });
    }
    void Faces()
    {
        Add(Card(Stack(T("Установка файла Connect IQ", 17, FG, true), Gap(8),
            T($"Выбери доверенный файл .prg для {Current?.Name ?? "своей модели"}. Программа проверяет передачу, но не подлинность, совместимость или запуск циферблата.", 14, Dim), Gap(14),
            Btn("Выбрать файл .prg", async () => await Install(), true, CanInstall))));
        if (live == null) { Add(T("Подключи часы по USB, чтобы увидеть установленные файлы.", 14, Dim)); return; }
        Head("Приложения на часах");
        Add(Card(T(live.Apps.Length == 0 ? "Файлы .prg не найдены." : string.Join("\n", live.Apps.Order()), 14, Dim)));
    }
    async Task Install()
    {
        if (!CanInstall || live is not { } l) return;
        var dialog = new Microsoft.Win32.OpenFileDialog { Filter = "Connect IQ (*.prg)|*.prg", CheckFileExists = true };
        if (dialog.ShowDialog(this) != true) return;
        var path = dialog.FileName;
        var file = Path.GetFileName(path);
        if (MessageBox.Show(this, $"Передать {file} на часы? Файл с таким именем будет заменён после создания локальной копии. Используй только проверенные сборки.", "Установка циферблата", MessageBoxButton.YesNo, MessageBoxImage.Warning, MessageBoxResult.No) != MessageBoxResult.Yes) return;
        await Act("Передаю циферблат…", () =>
        {
            if (new FileInfo(path).Length is < 1024 or > 10_000_000) throw new InvalidDataException("Неверный размер программы.");
            using var u = new Usb(); Usb.Install(u, l, file, File.ReadAllBytes(path));
            return "Программа передана. Копия на часах совпала с исходным файлом.";
        });
    }
    void Diagnostics()
    {
        var s = Data!;
        Add(Tiles(Metric("Прошивка", live?.Device.Version ?? "—", "из GarminDevice.xml"), Metric("Батарея", live?.Battery is int n ? n + " %" : "—", "только по USB"), Metric("Проверка CRC", "Пройдена", "Settings.fit")));
        var d = Stack(T("Считанные параметры", 17, Accent, true));
        void Pair(string k, string v) { d.Children.Add(Rule()); d.Children.Add(Split(T(k), T(v, 14, FG, true))); }
        if (s.Russian) Pair("Язык", "Русский");
        foreach (var o in Settings.Schema.Where(o => !Editable(o) && s.Values.ContainsKey(o.Key))) Pair(o.Name, s.Show(o.Key));
        Pair("Импорт FIT 2", live == null ? "Нужно чтение USB" : live.Device.Import ? "Объявлен устройством" : "Недоступен");
        Pair("Программы PRG", live == null ? "—" : live.Apps.Length.ToString());
        Pair("Файлы в очереди", live == null ? "—" : live.Queue.Length.ToString());
        Add(Card(d));
        Add(Card(Stack(T("Журналы ошибок", 16, FG, true), Gap(8), T(live == null ? "Доступны при следующем подключении." : live.Logs.Length > 0 ? string.Join("\n", live.Logs) : "В доступных проверенных файлах записи не найдены.", 14, Dim))));

    }
    void History()
    {
        var s = Data!;
        Add(Card(Split(Stack(T("Локальные копии", 16, FG, true), Gap(4), T("Зашифрованы для текущего пользователя Windows. При изменении Settings.fit создаётся новый снимок.", 13, Dim)), Btn("Открыть папку", () => Open(Vault.Home)))));
        if (report != "") Add(T(report, 14, Accent));
        foreach (var path in Vault.Paths().Take(50))
        {
            Snapshot prev; try { prev = Vault.Read(path); } catch { Add(T("Не удалось прочитать одну из копий.", 13, Accent)); continue; }
            if (prev.Data.Unit != s.Unit) continue;
            var diff = Settings.Schema.Where(o => prev.Data.Values.ContainsKey(o.Key) && s.Values.ContainsKey(o.Key) && s.Values[o.Key] != prev.Data.Values[o.Key]).ToList();
            var valid = diff.Where(o => Editable(o) && prev.Data.Editable(o)).ToList();
            var box = Stack(Split(T(prev.Time.ToString("dd.MM.yyyy   ·   HH:mm:ss"), 16, FG, true), Badge(prev.Count > 1 ? $"{prev.Count} файлов" : "Settings.fit")), Gap(8),
                T(prev.Profiles > 0 ? $"Профили с верной CRC: {prev.Good} из {prev.Profiles}" : "Снимок системных параметров", 13, Dim));
            if (diff.Count == 0) { box.Children.Add(Gap(6)); box.Children.Add(T("Среди сравнимых полей отличий нет.", 13, Dim)); }
            foreach (var o in diff) { box.Children.Add(Rule()); box.Children.Add(Split(T(o.Name), T(prev.Data.Show(o.Key) + "   →   " + s.Show(o.Key), 14, Accent))); }
            if (valid.Count > 0)
            {
                box.Children.Add(Gap(14)); box.Children.Add(Btn("Взять прежние значения в черновик", () =>
                {
                    foreach (var o in valid) edits[o.Key] = prev.Data.Values[o.Key]; SaveDraft(); Go(1);
                }));
            }
            Add(Card(box));
        }
        Add(T("Показано до 50 последних копий. Восстанавливаются только доступные для правки поля. Экранные профили и остальные данные не перезаписываются из старой копии.", 13, Dim));
    }
}
