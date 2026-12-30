using System.Windows;
using System.Windows.Controls;
using System.IO;
using System.Globalization;
namespace Control;

sealed partial class Center
{
    ProfileState? state;
    UsageSample? sample;
    Dictionary<string, int> delta = new();
    int scope = 1, topic = 2, from = 1, to = 0;
    bool focusWaiting => File.Exists(Path.Combine(Vault.Work, "focus-sent.dpapi"));
    static Snapshot SaveSnapshot(Live found)
    {
        var files = new Dictionary<string, byte[]> { { Usb.FileName, found.Data.Raw } };
        if (found.Profile != null) files[FocusData.FileName] = found.Profile.Bytes;
        return Vault.Write(files);
    }
    void InitProfiles()
    {
        state = Vault.Get<ProfileState>("current-profile");
        if (state == null && snap != null)
        {
            foreach (var path in Vault.Paths())
            {
                try
                {
                    var old = Vault.Read(path); if (old.Data.Unit != snap.Data.Unit) continue;
                    state = FocusTransfer.SnapshotOf(old, ""); if (state != null) break;
                }
                catch { }
            }
        }
        if (state != null && state.Unit != snap?.Data.Unit) state = null;
        if (state != null) { sample = Vault.Get<UsageSample>("usage"); LoadProfileDraft(); }
    }
    void LoadProfileDraft()
    {
        delta.Clear();
        if (state == null) return;
        var draft = Vault.Get<ProfileDraft>("profile-draft");
        if (draft == null || draft.Unit != state.Unit || draft.Version != state.Version || draft.Source != ProfileSignature(state)) return;
        try { new FocusData(state.Bytes).Patch(draft.Delta, FocusTransfer.Rules(state)); delta = new(draft.Delta); } catch { }
    }
    static string ProfileSignature(ProfileState p) => Vault.Hash(System.Text.Encoding.UTF8.GetBytes(string.Join(",", new FocusData(p.Bytes).Fields.OrderBy(k => k.Key).Select(x => x.Key + "=" + x.Value.Value))));
    void Remember()
    {
        if (state != null) Vault.Set("profile-draft", delta.Count == 0 ? null : new ProfileDraft(state.Unit, state.Version, ProfileSignature(state), delta));
    }
    void ObserveUnplug()
    {
        if (Vault.Get<FocusReceipt>("focus-sent") is { Removed: false } receipt) Vault.Set("focus-sent", receipt with { Removed = true });
        if (Vault.Get<PowerStep>("power-step") is { Gone: false } step) Vault.Set("power-step", step with { Gone = true });
    }
    bool ProcessProfile(Live l)
    {
        if (l.Profile is not { } p) return false;
        bool changed = state == null || state.Version != p.Version || !state.Bytes.SequenceEqual(p.Bytes);
        if (changed)
        {
            if (state != null && state.Version == p.Version && state.Unit == p.Unit && ProfileSignature(state) != ProfileSignature(p))
                Vault.Set("previous-profile", state);
            state = p; Vault.Set("current-profile", p); LoadProfileDraft();
        }
        else state = p;
        if (l.Usage != null && (sample == null || sample.Time != l.Usage.Time))
        {
            sample = l.Usage; Vault.Set("usage", sample); changed = true;
        }
        if (Vault.Get<FocusReceipt>("focus-sent") is { Removed: true } receipt && receipt.Unit == p.Unit && receipt.Version == p.Version && !l.Interrupted)
        {
            Vault.Set("focus-result", FocusTransfer.Verify(receipt, p));
            Vault.Set("focus-sent", null); changed = true;
        }
        return changed;
    }
    bool Confirm(string msg, string title) => MessageBox.Show(this, msg, title, MessageBoxButton.YesNo, MessageBoxImage.Question, MessageBoxResult.No) == MessageBoxResult.Yes;
    void DisplayScope()
    {
        var x = Row(); for (int i = 1; i <= 3; i++)
        {
            int m = i; x.Children.Add(Btn(FocusData.Modes[m - 1], () => { scope = m; Draw(); }, m == scope)); x.Children.Add(Gap(6));
        }
        var online = live?.Profile != null;
        Add(Split(x, Badge(online ? L.Get("ИЗ ФАЙЛА ЧАСОВ") : L.F("КОПИЯ  ·  {0}", state?.Time.ToString("dd.MM HH:mm")), online ? Mint : Accent)));
    }
    void ProfilesPage()
    {
        var receipt = Vault.Get<FocusReceipt>("focus-sent");
        if (receipt != null)
        {
            var interrupted = live?.Interrupted == true;
            Add(Card(Stack(T(interrupted ? L.Get("Передача прервана") : L.Get("Нужна проверка после отключения USB"), 16, Accent, true), Gap(6),
                T(interrupted ? L.Get("Проверь исходный профиль и верни его из проверенной копии.") : L.Get("Дождись завершения Express, отключи USB, подожди появления статуса «Нет USB» и циферблата, затем подключи снова."), 14, Dim),
                interrupted ? Btn(L.Get("Восстановить исходный профиль"), async () =>
                {
                    if (Confirm(L.Get("Восстановить исходный файл этой операции из проверенной копии?"), L.Get("Возврат профиля")))
                        await Act(L.Get("Проверяю копию…"), () => { using var usb = new Usb(); FocusTransfer.Recover(usb, receipt); return L.Get("Проверка восстановления окончена."); });
                }) : Gap(1))));
        }
        if (Vault.Get<FocusResult>("focus-result") is { } result && receipt == null)
            Add(Card(Split(T(result.Message, 13, result.Accepted ? Mint : Accent), Btn(L.Get("Закрыть"), () => { Vault.Set("focus-result", null); Draw(); })), 13));
        if (page == 7) { Power(); return; }
        if (live != null && live.Profile == null) Add(T(L.Get("Текущая структура не распознана. Ниже показана только сохранённая копия. Запись отключена."), 14, Accent));
        if (state == null) { Add(T(L.Get("Для чтения профилей подключи совместимые часы по USB."), 14, Dim)); return; }
        DisplayScope();
        if (page == 8) { Calibrate(); return; }
        var p = new FocusData(state.Bytes);
        if (page == 5)
        {
            Add(Tiles(Metric(L.Get("Яркость"), FocusData.Bright[p.Get($"{scope}.5.3")], L.Get("профиль дисплея")),
                Metric(L.Get("Тайм-аут"), p.Get($"{scope}.5.10") + L.Get(" с"), L.Get("активный экран")),
                Metric(L.Get("Жест"), sample?.Value(2 + scope) ?? "—", L.Get("по журналу Garmin"))));
        }
        else
        {
            Add(Tiles(Metric(L.Get("В профиле"), p.Apps.ToString(), L.Get("записей приложений")),
                Metric(L.Get("Уведомления"), sample?.Value(10) ?? "—", L.Get("за последний интервал")),
                Metric(L.Get("Не беспокоить"), sample?.Value(11) ?? "—", L.Get("время в режиме"))));
        }
        ProfileEditor(p);
        if (page == 6)
        {
            Add(Card(Split(Stack(T(L.Get("Уведомления с iPhone"), 16, FG, true), Gap(6), T(L.Get("Меняются только фильтры на часах. Разрешения iOS и уведомления отдельных чатов остаются на телефоне. Проверь важные сообщения после изменения профиля."), 13, Dim)), Btn(L.Get("Инструкция"), () => Open("https://www8.garmin.com/manuals/webhelp/GUID-708A8F4D-9A78-49CF-9528-DE109BBCC472/RU-RU/GUID-043F879B-FC35-4B22-A025-DF91C157B13F.html")))));
        }
        if (sample != null) Add(T(L.Get("Последний интервал в журнале Garmin   ·   ") + sample.Time, 12, Dim));
    }
    void ProfileEditor(FocusData doc)
    {
        var p = state!; var rules = FocusTransfer.Rules(p);
        var label = T("", 14, FG, true);
        var send = Btn(L.Get("Передать"), async () => await WriteProfile(), true);
        var preview = Btn(L.Get("Проверить"), () => { var b = doc.Patch(delta, rules); MessageBox.Show(this, Summary() + L.Get("\n\nПроверено в памяти. Изменено байт: ") + delta.Count + L.Get(". Размер файла: ") + b.Length + L.Get(". На часы ничего не отправлено."), L.Get("Проверка профилей")); });
        var clear = Btn(L.Get("Сбросить черновик"), () => { delta.Clear(); Remember(); Draw(); });
        void Update()
        {
            label.Text = delta.Count == 0 ? L.Get("Нет правок") : L.F("Правок во всех профилях: {0}", delta.Count);
            clear.IsEnabled = preview.IsEnabled = delta.Count > 0;
            send.IsEnabled = Start.ExperimentalProfiles && delta.Count > 0 && canWrite && live?.Profile != null && p.Version == "8.26";
        }
        string Summary() => string.Join("\n", delta.Select(c =>
        {
            var r = rules.Single(x => x.Path == c.Key);
            return L.Get(FocusData.Modes[c.Key[0] - '1']) + " · " + L.Get(r.Label) + "   " + r.Text(doc.Get(c.Key)) + " → " + r.Text(c.Value);
        }));
        async Task WriteProfile()
        {
            if (!Start.ExperimentalProfiles || !canWrite || live is not { Profile: not null } l) return;
            var copy = new Dictionary<string, int>(delta); var before = p;
            if (!Confirm(Summary() + L.Get("\n\nЭкспериментальная замена FocusSettings.bin через USB. Garmin не документирует запись этого файла. Часы могут отклонить или сбросить профиль. Сохраняется зашифрованная копия. Не отсоединяй кабель до завершения. Продолжить?"), L.Get("Передать изменения профилей"))) return;
            await Act(L.Get("Сохраняю копию и проверяю запись…"), () =>
            {
                using var usb = new Usb(); FocusTransfer.Send(usb, l, before, copy);
                Vault.Set("profile-draft", null);
                return L.Get("Файл повторно прочитан и совпал. После завершения синхронизации отключи USB до появления циферблата и статуса «Нет USB», затем подключи снова.");
            });
        }
        Update();
        Add(Card(Stack(Split(label, Row(clear, Gap(7), preview, Gap(7), send)), Gap(8), T(
            live?.Profile == null ? L.Get("Автономный режим. Передача недоступна.") : p.Version != "8.26" ? L.Get("Эта версия прошивки доступна только для чтения.") : !Start.ExperimentalProfiles ? L.Get("Для экспериментальной записи запусти программу с параметром --experimental-profiles.") : !canWrite ? L.Get("Запись заблокирована до завершения текущего импорта.") : L.Get("Экспериментальная запись профиля. Реакция часов требует проверки после переподключения."), 13, Dim)), 15));
        var box = Stack(T(page == 5 ? L.Get("Дисплей AMOLED") : L.Get("Фильтры на часах"), 17, Accent, true));
        var list = page == 5 ? new[] { 0, 1, 2, 3, 4 } : new[] { 5, 6, 7, 8, 9 };
        foreach (var n in list)
        {
            box.Children.Add(Rule());
            var name = FocusData.Topics[n]; var r = rules.Find(x => x.Path.StartsWith(scope + ".") && x.Label == name);
            if (r == null)
            {
                box.Children.Add(Split(Stack(T(name, 14, FG, true), T(L.Get("Нет однозначной привязки"), 12, Dim)), Btn(L.Get("Определить"), () => { topic = n; ResetChoices(); Go(8); }))); continue;
            }
            int value = doc.Get(r.Path);
            var menu = Select(r.Names, Array.IndexOf(r.Codes, delta.GetValueOrDefault(r.Path, value)), i =>
            {
                if (r.Codes[i] == value) delta.Remove(r.Path); else delta[r.Path] = r.Codes[i];
                Remember(); Update();
            });
            box.Children.Add(Split(Stack(T(r.Label, 14, FG, true), T($"{r.Text(value)}   ·   " + (r.Experimental ? L.Get("по структуре файла") : L.Get("по калибровке")), 12, Dim)), menu));
        }
        Add(Card(box));
        if (Vault.Get<ProfileState>("previous-profile") is { } previous && previous.Unit == p.Unit && previous.Version == p.Version)
        {
            var other = new FocusData(previous.Bytes);
            var old = rules.Where(r => r.Path.StartsWith(scope + ".") && r.Codes.Contains(other.Get(r.Path)) && other.Get(r.Path) != doc.Get(r.Path) && list.Any(n => FocusData.Topics[n] == r.Label)).ToList();
            if (old.Count > 0) Add(Btn(L.Get("Взять прежние значения раздела в черновик"), () => { foreach (var r in old) delta[r.Path] = other.Get(r.Path); Remember(); Draw(); }));
        }
    }
    void ResetChoices() { from = topic is 0 or 1 ? 1 : 0; to = topic is 0 or 1 ? 2 : 1; }
    void Calibrate()
    {
        var now = state!; bool enable = live?.Profile != null && now.Version == "8.26" && !focusWaiting;
        var learn = Vault.Get<LearnStart>("learn");
        if (learn == null)
        {
            var choices = FocusData.Choices(topic);
            var steps = Stack(T(L.Get("Привязать одну настройку"), 17, Accent, true), Gap(9),
                T(L.Get("Выбери режим и значения до и после. Сохрани снимок, отсоедини часы и измени на них только этот параметр. После переподключения программа сравнит файлы."), 14, Dim), Gap(16),
                Split(T(L.Get("Параметр")), Select(FocusData.Topics, topic, i => { topic = i; ResetChoices(); Draw(); }, 300)), Rule(),
                Split(T(L.Get("Сейчас на часах")), Select(choices, from, i => from = i)), Rule(),
                Split(T(L.Get("Установишь вручную")), Select(choices, to, i => to = i)), Gap(18),
                Btn(L.Get("Запомнить исходное состояние"), () =>
                {
                    if (from == to) { MessageBox.Show(L.Get("Выбери разные значения.")); return; }
                    if (live?.Profile is not { } p) return;
                    Vault.Set("learn", new LearnStart(p, FocusData.Topics[topic], FocusData.Section(topic, scope), choices[from], choices[to])); Draw();
                }, true, enable));
            Add(Card(steps));
        }
        else
        {
            int m = learn.Section[0] - '1';
            var list = Stack(T(L.Get("Сравнение с исходным состоянием"), 17, Accent, true), Gap(10), T(L.Get(FocusData.Modes[m]) + "   /   " + L.Get(learn.Label) + "   ·   " + L.Get(learn.Before) + " → " + L.Get(learn.After), 15, FG, true), Gap(8));
            FocusLink? link = null;
            try { link = FocusData.Learn(learn, now); } catch (Exception e) { list.Children.Add(T(e.Message, 14, Dim)); }
            if (link != null)
            {
                var l = link;
                list.Children.Add(T(L.Get("Нашлось одно подходящее поле. Подтверди, что менялся именно этот параметр."), 14, Mint)); list.Children.Add(Gap());
                list.Children.Add(Btn(L.Get("Подтвердить привязку"), () =>
                {
                    var links = FocusTransfer.Links(now);
                    if (links.Any(x => x.Path == l.Path && x.Name != l.Name)) { MessageBox.Show(L.Get("Поле уже используется другой настройкой.")); return; }
                    links.RemoveAll(x => x.Path == l.Path || x.Path[0] == l.Path[0] && x.Name == l.Name);
                    links.Add(l); Vault.Set(FocusTransfer.Key(now.Unit, now.Version), links); Vault.Set("learn", null);
                    scope = m + 1; LoadProfileDraft(); Go(l.Path[2] == '1' ? 6 : 5);
                }, true, enable));
            }
            list.Children.Add(Gap()); list.Children.Add(Row(Btn(L.Get("Перечитать часы"), async () => await Refresh()), Gap(), Btn(L.Get("Отменить привязку"), () => { Vault.Set("learn", null); Draw(); }))); Add(Card(list));
        }
        var entries = FocusTransfer.Links(now).Where(x => x.Path.StartsWith(scope + ".")).ToArray();
        if (entries.Length > 0)
        {
            var links = Stack(T(L.Get("Привязки выбранного режима"), 16, FG, true));
            foreach (var l in entries)
            {
                links.Children.Add(Rule()); links.Children.Add(Split(T(l.Name), Btn(L.Get("Забыть"), () =>
                {
                    var current = FocusTransfer.Links(now); current.RemoveAll(x => x.Path == l.Path); Vault.Set(FocusTransfer.Key(now.Unit, now.Version), current);
                    LoadProfileDraft(); Draw();
                })));
            }
            Add(Card(links));
        }
        Add(Card(Stack(T(L.Get("Как читать результат"), 16, FG, true), Gap(7), T(L.Get("Привязка действует только для этих часов, режима и версии ПО. При нескольких изменениях или отсутствии отдельного поля редактор оставит переключатель заблокированным. Доступ приложений на iPhone не меняется."), 14, Dim),
            Gap(7), T(L.Get("Если меняешь уведомления, после проверки верни нужные оповещения. Для режима сна и тренировок выбери соответствующий профиль в «Режимах фокусировки»."), 13, Dim))));
    }
    void Power()
    {
        if (sample != null)
        {
            Add(Tiles(Metric(L.Get("Время работы"), sample.Value(9), L.Get("последний интервал")), Metric("AOD", sample.Value(8), L.Get("время в режиме")), Metric(L.Get("Экономия"), sample.Value(12), L.Get("время в режиме"))));
            Add(T(L.Get("Данные из журнала часов   ·   ") + sample.Time, 13, Dim));
        }
        var p = state; var l = live;
        if (p != null)
        {
            var rules = FocusTransfer.Rules(p);
            void Eco(bool normal)
            {
                var f = new FocusData(p.Bytes);
                foreach (var r in rules.Where(r => r.Path.StartsWith("1.")))
                {
                    int v = r.Label == FocusData.Topics[0] ? (normal ? 2 : 1) : r.Label == FocusData.Topics[1] ? (normal ? 8 : 4) : !normal && r.Label == FocusData.Topics[2] ? 0 : -1;
                    if (v < 0 || !r.Codes.Contains(v)) continue;
                    if (v == f.Get(r.Path)) delta.Remove(r.Path); else delta[r.Path] = v;
                }
                Remember(); scope = 1; Go(5);
            }
            bool aod = rules.Any(r => r.Path.StartsWith("1.") && r.Label == FocusData.Topics[2]);
            Add(Card(Stack(T(L.Get("Экономный экран"), 17, Accent, true), Gap(7),
                T(L.Get("Добавляет в черновик обычного режима низкую яркость и 4 секунды до затемнения. ") + (aod ? L.Get("Отключает AOD в профиле.") : L.Get("AOD останется без изменений до калибровки.")) + L.Get(" Радиосвязь и датчики остаются без изменений."), 14, Dim),
                Gap(), Row(Btn(L.Get("Подготовить экономный"), () => Eco(false), true), Gap(8), Btn(L.Get("Средняя яркость · 8 с"), () => Eco(true))))));
        }
        BatterySaver(l);
    }
    void BatterySaver(Live? l)
    {
        var block = Stack(T(L.Get("Системное энергосбережение Garmin"), 17, FG, true), Gap(8));
        bool can = CanImport && l?.Device.Allows("power") == true;
        var proof = Vault.Get<PowerProof>("power-proof");
        var step = Vault.Get<PowerStep>("power-step");
        if (proof != null && l != null && proof.Version == l.Device.Version && proof.Unit == l.Device.Unit)
        {
            int n;
            try { n = l.Data.EnergyValue(proof); }
            catch (DeviceError e)
            {
                block.Children.Add(T(e.Message, 14, Accent));
                block.Children.Add(Btn(L.Get("Удалить привязку"), () => { Vault.Set("power-proof", null); Draw(); }));
                Add(Card(block)); return;
            }
            block.Children.Add(T(L.Get("В FIT   ·   ") + L.Get(FocusData.Toggle[n]), 15, Mint, true)); block.Children.Add(Gap());
            block.Children.Add(Btn(n == 0 ? L.Get("Включить экономию") : L.Get("Отключить экономию"), async () =>
            {
                if (!Confirm(L.Get("Передать только изученный переключатель энергосбережения? Связь со смартфоном, уведомления и датчики могут отключиться по настройкам профиля."), L.Get("Энергосбережение Garmin"))) return;
                await Act(L.Get("Сохраняю копию и передаю FIT…"), () => { using var u = new Usb(); Usb.Apply(u, l, new() { { "power", 1 - n } }); return L.Get("Передача проверена. Отключи и подключи часы для проверки применения."); });
            }, true, can));
            block.Children.Add(Gap()); block.Children.Add(Btn(L.Get("Удалить привязку"), () => { Vault.Set("power-proof", null); Draw(); }));
        }
        else
        {
            block.Children.Add(T(L.Get("Это отдельный режим в «Диспетчере питания». Для привязки нужен цикл выключено → включено → выключено с повторным чтением после каждой смены. Продолжай, только если можешь временно обойтись без уведомлений и датчиков."), 14, Dim)); block.Children.Add(Gap());
            if (step == null)
            {
                block.Children.Add(Btn(L.Get("Сохранить снимок при выключенной экономии"), () =>
                {
                    if (l == null || !Confirm(L.Get("Экономия сейчас выключена? Следующим шагом нужно будет включить её на часах и снова подключить USB."), L.Get("Исходное состояние"))) return;
                    Vault.Set("power-step", new PowerStep(l.Device.Unit, l.Device.Version, l.Data.Raw, null)); Draw();
                }, false, can));
            }
            else
            {
                bool second = step.During == null;
                block.Children.Add(T(L.Get("Отключи часы до статуса «Нет USB», ") + (second ? L.Get("включи") : L.Get("выключи")) + L.Get(" энергосбережение, затем подключи их обратно."), 14, Accent));
                block.Children.Add(Gap()); block.Children.Add(Row(Btn(L.Get("Проверить изменение"), () =>
                {
                    if (l == null || step.Unit != l.Device.Unit || step.Version != l.Device.Version) return;
                    if (second)
                    {
                        new Settings(step.Before).IsolateSwitch(l.Data); Vault.Set("power-step", step with { During = l.Data.Raw, Gone = false });
                    }
                    else
                    {
                        var learned = new PowerProof(step.Unit, step.Version, step.Before, step.During!, l.Data.Raw); learned.Key();
                        Vault.Set("power-proof", learned); Vault.Set("power-step", null);
                    }
                    Draw();
                }, true, can && step.Gone), Gap(), Btn(L.Get("Отменить"), () => { Vault.Set("power-step", null); Draw(); })));
            }
            block.Children.Add(Gap()); block.Children.Add(T(L.Get("Если изменилось несколько полей или прошивка не сохраняет этот режим в Settings.fit, прямой переключатель останется недоступным."), 13, Dim));
        }
        Add(Card(block));
    }
}
