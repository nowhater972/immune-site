using System;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using System.Collections.Generic;
using System.Security.Cryptography;

// Logique Premium, sans interface : activation, sauvegardes, restauration, comparaison de lignes,
// conflits de mods et recherche du fichier coupable.

static class Data {
    public static string Home = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "RewindPC");
    public static string Prefix(string dir) { return Path.GetFullPath(dir).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar; }
    public static string B64(string s) { return Convert.ToBase64String(Encoding.UTF8.GetBytes(s)); }
    public static string UnB64(string s) { return Encoding.UTF8.GetString(Convert.FromBase64String(s)); }
    public static string Hex(byte[] bytes) { return BitConverter.ToString(bytes).Replace("-", ""); }
    public static string Hash(string file) {
        using (var h = SHA256.Create())
        using (var s = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.Read, 65536, FileOptions.SequentialScan))
            return Hex(h.ComputeHash(s));
    }
    public static string FolderKey(string prefix) {
        using (var h = SHA256.Create()) return Hex(h.ComputeHash(Encoding.UTF8.GetBytes(prefix.ToUpperInvariant())));
    }
    public static bool Expected(Exception e) { return e is IOException || e is UnauthorizedAccessException; }

    // Chemin à l'intérieur du dossier choisi, sans passer par un lien qui en sortirait.
    public static string Resolve(string prefix, string rel) {
        string full = Path.GetFullPath(Path.Combine(prefix, rel));
        if (!full.StartsWith(prefix, StringComparison.OrdinalIgnoreCase)) throw new IOException("Chemin hors du dossier : " + rel);
        for (string p = full; p != null && p.Length >= prefix.Length; p = Path.GetDirectoryName(p))
            if ((File.Exists(p) || Directory.Exists(p)) && (File.GetAttributes(p) & FileAttributes.ReparsePoint) != 0)
                throw new IOException("Ce chemin passe par un lien : " + rel);
        return full;
    }

    public static void Remove(string file) {
        if (!File.Exists(file)) return;
        File.SetAttributes(file, FileAttributes.Normal); File.Delete(file);
    }
    public static void RemoveFolder(string dir) {
        foreach (string f in Directory.GetFiles(dir)) Remove(f);
        Directory.Delete(dir, true);
    }

    // Écrit d'abord à côté, puis remplace : un arrêt brutal ne laisse pas de fichier à moitié écrit.
    public static void CopyOver(string source, string target, Change expected = null) {
        string parent = Path.GetDirectoryName(target);
        Directory.CreateDirectory(parent);
        string temp = Path.Combine(parent, Guid.NewGuid().ToString("N") + ".rewind");
        try {
            File.Copy(source, temp);
            File.SetAttributes(temp, FileAttributes.Normal);
            if (expected != null) expected.CheckCurrent(target);
            if ((expected != null && expected.Kind == Kind.Missing) || !File.Exists(target)) {
                File.Move(temp, target);
                return;
            }
            // Ne jamais effacer la cible avant que le remplacement ait réussi.
            var attr = File.GetAttributes(target);
            bool readOnly = (attr & FileAttributes.ReadOnly) != 0;
            if (readOnly) File.SetAttributes(target, attr & ~FileAttributes.ReadOnly);
            try { File.Replace(temp, target, null); }
            finally {
                if (readOnly && File.Exists(target))
                    File.SetAttributes(target, File.GetAttributes(target) | FileAttributes.ReadOnly);
            }
        } finally { Remove(temp); }
    }

    public static List<string> Walk(string prefix, ref int unreadable, Action<string> progress) {
        var files = new List<string>();
        var stack = new Stack<string>(); stack.Push(prefix);
        while (stack.Count > 0) {
            string[] entries;
            try { entries = Directory.GetFileSystemEntries(stack.Pop()); }
            catch (Exception e) { if (!Expected(e)) throw; unreadable++; continue; }
            foreach (string path in entries) {
                try {
                    var attrs = File.GetAttributes(path);
                    if ((attrs & FileAttributes.ReparsePoint) != 0) continue;
                    if ((attrs & FileAttributes.Directory) != 0) { stack.Push(path); continue; }
                    files.Add(path);
                    if (files.Count % 500 == 0 && progress != null) progress("Liste : " + files.Count + " fichiers…");
                } catch (Exception e) { if (!Expected(e)) throw; unreadable++; }
            }
        }
        return files;
    }
}

sealed class Entry { public string Rel, Hash; public long Size; public bool Stored; }

sealed class Save {
    public string File, Name; public DateTime Date; public int NotCopied;
    public Dictionary<string, Entry> Files = new Dictionary<string, Entry>(StringComparer.OrdinalIgnoreCase);
    public override string ToString() { return Name + "  (" + Date.ToString("dd/MM/yyyy HH:mm") + ")"; }
}

enum Kind { Added, Modified, Missing }

sealed class Change {
    public string Rel, CurrentHash; public Kind Kind; public Entry Old; public long Size;
    // Le jeu peut avoir réécrit un réglage entre la comparaison et la confirmation.
    public void CheckCurrent(string path) {
        bool stale = Kind == Kind.Missing
            ? File.Exists(path) || Directory.Exists(path)
            : !File.Exists(path) || Data.Hash(path) != CurrentHash;
        if (stale) throw new IOException("Le dossier a changé depuis la comparaison. Ferme le jeu, puis compare à nouveau.");
    }
}

static class Saves {
    public const long DefaultLimit = 25L * 1024 * 1024;
    public const int StandardLimit = 5;
    public const string LimitMessage = "Tu as déjà au moins 5 sauvegardes pour ce jeu. Supprime une ancienne sauvegarde pour libérer une place. Tes fichiers sont conservés.";
    static readonly object storeLock = new object();

    static string Folder(string prefix) { return Path.Combine(Data.Home, "Saves", Data.FolderKey(prefix)); }
    public static string Blob(string hash) { return Path.Combine(Data.Home, "Store", hash.Substring(0, 2), hash); }
    public static bool HasCopy(Entry e) { return e != null && e.Stored && File.Exists(Blob(e.Hash)); }

    static void CheckFolder(string prefix) {
        if (Data.Prefix(Data.Home).StartsWith(prefix, StringComparison.OrdinalIgnoreCase))
            throw new IOException("Choisis le dossier du jeu plutôt que son dossier parent.");
    }

    // Place que prendrait une nouvelle sauvegarde, pour prévenir avant de remplir le disque.
    public static long Estimate(string dir, bool includeLarge) {
        string prefix = Data.Prefix(dir); CheckFolder(prefix);
        int unreadable = 0; long total = 0;
        foreach (string path in Data.Walk(prefix, ref unreadable, null)) {
            long size = new FileInfo(path).Length;
            if (includeLarge || size <= DefaultLimit) total += size;
        }
        return total;
    }

    static string StoreBlob(string source) {
        string store = Path.Combine(Data.Home, "Store"); Directory.CreateDirectory(store);
        string temp = Path.Combine(store, Guid.NewGuid().ToString("N") + ".tmp");
        try {
            File.Copy(source, temp);
            File.SetAttributes(temp, FileAttributes.Normal);
            string hash = Data.Hash(temp), blob = Blob(hash);
            if (!File.Exists(blob) || Data.Hash(blob) != hash) Data.CopyOver(temp, blob);
            return hash;
        } finally { if (File.Exists(temp)) File.Delete(temp); }
    }

    static void CheckLimit(string prefix) {
        if (Licensing.Active) return;
        string folder = Folder(prefix);
        // Comme dans la liste affichée, seuls les fichiers de sauvegarde lisibles comptent.
        if (Directory.Exists(folder) && Directory.GetFiles(folder, "*.rws").Length >= StandardLimit
            && List(prefix).Count >= StandardLimit) throw new IOException(LimitMessage);
    }

    public static Save Create(string dir, string name, bool includeLarge, Action<string> progress) {
        // Évite deux créations simultanées au dernier emplacement et le nettoyage des copies en cours.
        lock (storeLock) return CreateLocked(dir, name, includeLarge, progress);
    }

    static Save CreateLocked(string dir, string name, bool includeLarge, Action<string> progress) {
        string prefix = Data.Prefix(dir); CheckFolder(prefix);
        CheckLimit(prefix);
        int unreadable = 0;
        var files = Data.Walk(prefix, ref unreadable, progress);
        var save = new Save { Name = name, Date = DateTime.Now };
        int n = 0;
        foreach (string path in files) {
            if (n++ % 50 == 0 && progress != null) progress("Sauvegarde : " + n + " / " + files.Count);
            try {
                var e = new Entry { Rel = path.Substring(prefix.Length), Size = new FileInfo(path).Length };
                e.Stored = includeLarge || e.Size <= DefaultLimit;
                e.Hash = e.Stored ? StoreBlob(path) : Data.Hash(path);
                if (!e.Stored) save.NotCopied++;
                save.Files.Add(e.Rel, e);
            } catch (Exception ex) { if (!Data.Expected(ex)) throw; unreadable++; }
        }
        // Une sauvegarde incomplète ferait passer des fichiers d'origine pour des ajouts.
        if (unreadable > 0) throw new IOException(unreadable + " élément(s) illisible(s) ou disque plein. Ferme le jeu, vérifie la place libre, puis recommence.");
        if (save.Files.Count == 0) throw new IOException("Ce dossier est vide.");
        Directory.CreateDirectory(Folder(prefix));
        save.File = Path.Combine(Folder(prefix), save.Date.ToString("yyyyMMdd-HHmmss") + "-" + Guid.NewGuid().ToString("N").Substring(0, 6) + ".rws");
        using (var w = new StreamWriter(save.File + ".tmp", false, new UTF8Encoding(false))) {
            w.WriteLine("REWINDSAVE1"); w.WriteLine(Data.B64(name)); w.WriteLine(save.Date.ToString("o"));
            foreach (var e in save.Files.Values)
                w.WriteLine(Data.B64(e.Rel) + "\t" + e.Hash + "\t" + e.Size + "\t" + (e.Stored ? "1" : "0"));
        }
        try {
            // Le droit Premium peut expirer pendant une longue copie.
            CheckLimit(prefix);
            System.IO.File.Move(save.File + ".tmp", save.File);
        } finally { Data.Remove(save.File + ".tmp"); }
        return save;
    }

    // Supprime la sauvegarde, puis les copies qu'aucune autre sauvegarde n'utilise.
    public static void Delete(Save save) {
        lock (storeLock) DeleteLocked(save);
    }

    static void DeleteLocked(Save save) {
        System.IO.File.Delete(save.File);
        var used = new HashSet<string>();
        string all = Path.Combine(Data.Home, "Saves"), store = Path.Combine(Data.Home, "Store");
        foreach (string f in Directory.GetFiles(all, "*.rws", SearchOption.AllDirectories)) {
            try { foreach (var e in Read(f).Files.Values) used.Add(e.Hash); }
            // Une sauvegarde illisible : on ne supprime aucune copie.
            catch (Exception e) { if (!(Data.Expected(e) || e is FormatException || e is ArgumentException)) throw; return; }
        }
        if (!Directory.Exists(store)) return;
        foreach (string blob in Directory.GetFiles(store, "*", SearchOption.AllDirectories))
            if (!used.Contains(Path.GetFileName(blob))) System.IO.File.Delete(blob);
    }

    static Save Read(string file) {
        using (var r = new StreamReader(file)) {
            if (r.ReadLine() != "REWINDSAVE1") throw new IOException("Sauvegarde illisible.");
            var save = new Save { File = file, Name = Data.UnB64(r.ReadLine()), Date = DateTime.Parse(r.ReadLine(), null, System.Globalization.DateTimeStyles.RoundtripKind) };
            string line;
            while ((line = r.ReadLine()) != null) {
                var a = line.Split('\t');
                long size;
                if (a.Length != 4 || a[1].Length != 64 || !Regex.IsMatch(a[1], @"\A[0-9A-F]{64}\z")
                    || !long.TryParse(a[2], out size) || size < 0 || (a[3] != "0" && a[3] != "1"))
                    throw new IOException("Sauvegarde illisible.");
                var e = new Entry { Rel = Data.UnB64(a[0]), Hash = a[1], Size = size, Stored = a[3] == "1" };
                if (!e.Stored) save.NotCopied++;
                save.Files.Add(e.Rel, e);
            }
            if (save.Files.Count == 0) throw new IOException("Sauvegarde illisible.");
            return save;
        }
    }

    public static List<Save> List(string dir) {
        var list = new List<Save>(); string folder = Folder(Data.Prefix(dir));
        if (!Directory.Exists(folder)) return list;
        foreach (string f in Directory.GetFiles(folder, "*.rws")) {
            try { list.Add(Read(f)); }
            catch (Exception e) { if (!(Data.Expected(e) || e is FormatException || e is ArgumentException)) throw; }
        }
        list.Sort((a, b) => b.Date.CompareTo(a.Date));
        return list;
    }

    public static List<Change> Compare(Save save, string dir, out int unreadable, Action<string> progress) {
        string prefix = Data.Prefix(dir);
        int bad = 0;
        var files = Data.Walk(prefix, ref bad, progress);
        var changes = new List<Change>();
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        int n = 0;
        foreach (string path in files) {
            if (n++ % 50 == 0 && progress != null) progress("Comparaison : " + n + " / " + files.Count);
            string rel = path.Substring(prefix.Length); seen.Add(rel);
            try {
                Entry old; long size = new FileInfo(path).Length;
                string hash = Data.Hash(path);
                if (!save.Files.TryGetValue(rel, out old)) changes.Add(new Change { Rel = rel, Kind = Kind.Added, Size = size, CurrentHash = hash });
                else if (size != old.Size || hash != old.Hash) changes.Add(new Change { Rel = rel, Kind = Kind.Modified, Old = old, Size = size, CurrentHash = hash });
            } catch (Exception e) { if (!Data.Expected(e)) throw; bad++; }
        }
        if (bad == 0)
            foreach (var e in save.Files.Values)
                if (!seen.Contains(e.Rel)) changes.Add(new Change { Rel = e.Rel, Kind = Kind.Missing, Old = e });
        changes.Sort((a, b) => string.Compare(a.Rel, b.Rel, StringComparison.OrdinalIgnoreCase));
        unreadable = bad;
        return changes;
    }
}

// Restauration des fichiers choisis, avec une copie de la version remplacée pour pouvoir revenir.
static class Restore {
    static string Folder(string prefix) { return Path.Combine(Data.Home, "Undo", Data.FolderKey(prefix)); }

    public static bool Possible(Change c) { return c.Kind != Kind.Added && Saves.HasCopy(c.Old); }

    public static int Apply(string dir, IEnumerable<Change> changes, List<string> failures) {
        string prefix = Data.Prefix(dir);
        string undo = Path.Combine(Folder(prefix), DateTime.Now.ToString("yyyyMMdd-HHmmss-fffffff",System.Globalization.CultureInfo.InvariantCulture) + "-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(undo);
        int done = 0, n = 0;
        using (var journal = new StreamWriter(Path.Combine(undo, "journal.txt"))) {
            journal.AutoFlush = true;
            foreach (var c in changes) {
                if (!Possible(c)) continue;
                try {
                    string target = Data.Resolve(prefix, c.Rel), blob = Saves.Blob(c.Old.Hash), backup = "-";
                    if (Data.Hash(blob) != c.Old.Hash) throw new IOException("La copie sauvegardée est abîmée.");
                    c.CheckCurrent(target);
                    if (c.Kind != Kind.Missing) {
                        backup = (n++).ToString();
                        string prior = Path.Combine(undo, backup);
                        Data.CopyOver(target, prior);
                        c.CheckCurrent(prior);
                    }
                    journal.WriteLine(Data.B64(c.Rel) + "\t" + backup + "\t" + c.Old.Hash);
                    Data.CopyOver(blob, target, c);
                    done++;
                } catch (Exception e) { if (!Data.Expected(e)) throw; failures.Add(c.Rel + " : " + e.Message); }
            }
        }
        if (done == 0) Data.RemoveFolder(undo);
        var old = History(prefix);
        for (int i = 0; i < old.Count - 5; i++) Data.RemoveFolder(old[i]);
        return done;
    }

    static List<string> History(string prefix) {
        var list = new List<string>();
        if (!Directory.Exists(Folder(prefix))) return list;
        foreach (string d in Directory.GetDirectories(Folder(prefix))) if (File.Exists(Path.Combine(d, "journal.txt"))) list.Add(d);
        list.Sort(StringComparer.Ordinal);
        return list;
    }

    static string Last(string prefix) { var all = History(prefix); return all.Count == 0 ? null : all[all.Count - 1]; }

    public static bool CanUndo(string dir) { return Last(Data.Prefix(dir)) != null; }

    public static int Undo(string dir, List<string> failures) {
        string prefix = Data.Prefix(dir), undo = Last(prefix);
        if (undo == null) return 0;
        int done = 0, before = failures.Count;
        foreach (string line in File.ReadAllLines(Path.Combine(undo, "journal.txt"))) {
            var a = line.Split('\t'); if (a.Length != 3) continue;
            string rel = Data.UnB64(a[0]);
            try {
                string target = Data.Resolve(prefix, rel);
                if (a[1] != "-") {
                    string prior = Path.Combine(undo, a[1]);
                    if (File.Exists(target)) {
                        string current = Data.Hash(target);
                        // Une annulation partielle peut déjà avoir remis ce fichier.
                        if (current == Data.Hash(prior)) { done++; continue; }
                        if (current != a[2]) throw new IOException("Modifié depuis la restauration. Le fichier est conservé.");
                    }
                    Data.CopyOver(prior, target);
                } else if (File.Exists(target)) {
                    if (Data.Hash(target) != a[2]) throw new IOException("Modifié depuis la restauration : gardé tel quel.");
                    Data.Remove(target);
                }
                done++;
            } catch (Exception e) { if (!Data.Expected(e)) throw; failures.Add(rel + " : " + e.Message); }
        }
        if (failures.Count == before) Data.RemoveFolder(undo);
        return done;
    }
}

struct DiffLine { public char Op; public int Line; public string Text; }

static class Diff {
    public const long MaxBytes = 2 * 1024 * 1024;

    // null si le fichier est trop gros ou n'est pas du texte.
    public static string[] ReadLines(string file) {
        if (new FileInfo(file).Length > MaxBytes) return null;
        string text;
        using (var r = new StreamReader(file, new UTF8Encoding(false), true)) text = r.ReadToEnd();
        if (text.IndexOf('\uFFFD') >= 0) text = Encoding.GetEncoding(28591).GetString(File.ReadAllBytes(file));
        if (text.IndexOf('\0') >= 0) return null;
        return text.Replace("\r\n", "\n").Split('\n');
    }

    // Lignes retirées (-) et ajoutées (+), avec quelques lignes autour. null si trop de différences.
    public static List<DiffLine> Compare(string[] a, string[] b, int context) {
        int start = 0; while (start < a.Length && start < b.Length && a[start] == b[start]) start++;
        int endA = a.Length, endB = b.Length;
        while (endA > start && endB > start && a[endA - 1] == b[endB - 1]) { endA--; endB--; }
        int n = endA - start, m = endB - start;
        if ((long)n * m > 9000000L) return null;
        var lcs = new int[n + 1, m + 1];
        for (int i = n - 1; i >= 0; i--)
            for (int j = m - 1; j >= 0; j--)
                lcs[i, j] = a[start + i] == b[start + j] ? lcs[i + 1, j + 1] + 1 : Math.Max(lcs[i + 1, j], lcs[i, j + 1]);
        var all = new List<DiffLine>();
        for (int k = 0; k < start; k++) all.Add(new DiffLine { Op = ' ', Line = k + 1, Text = a[k] });
        int x = 0, y = 0;
        while (x < n || y < m) {
            if (x < n && y < m && a[start + x] == b[start + y]) { all.Add(new DiffLine { Op = ' ', Line = start + y + 1, Text = b[start + y] }); x++; y++; }
            else if (x < n && (y >= m || lcs[x + 1, y] >= lcs[x, y + 1])) { all.Add(new DiffLine { Op = '-', Line = start + x + 1, Text = a[start + x] }); x++; }
            else { all.Add(new DiffLine { Op = '+', Line = start + y + 1, Text = b[start + y] }); y++; }
        }
        for (int k = endB; k < b.Length; k++) all.Add(new DiffLine { Op = ' ', Line = k + 1, Text = b[k] });
        var keep = new bool[all.Count];
        for (int i = 0; i < all.Count; i++)
            if (all[i].Op != ' ')
                for (int k = Math.Max(0, i - context); k <= Math.Min(all.Count - 1, i + context); k++) keep[k] = true;
        var result = new List<DiffLine>();
        for (int i = 0; i < all.Count; i++) {
            if (!keep[i]) continue;
            if (i > 0 && !keep[i - 1] && result.Count > 0) result.Add(new DiffLine { Op = '…', Line = 0, Text = "" });
            result.Add(all[i]);
        }
        return result;
    }
}

sealed class Conflict { public string Rel; public List<string> Mods = new List<string>(); }

static class Conflicts {
    static readonly HashSet<string> GameDirs = new HashSet<string>(StringComparer.OrdinalIgnoreCase) {
        "data", "bin", "mods", "content", "paks", "scripts", "plugins", "textures", "meshes", "sound", "sounds",
        "interface", "update", "x64", "config", "assets", "archive", "resources", "bepinex", "skse", "natives",
        "r6", "red4ext", "engine", "nativepc", "reframework", "packages", "strings", "music", "video", "maps", "models", "common" };

    // Chemins qu'un mod (dossier ou .zip) veut déposer, sans son dossier d'emballage ni ses notices.
    public static List<string> Files(string mod) {
        var raw = new List<string>();
        if (Directory.Exists(mod)) {
            string prefix = Data.Prefix(mod); int bad = 0;
            foreach (string f in Data.Walk(prefix, ref bad, null)) raw.Add(f.Substring(prefix.Length));
            if (bad > 0) throw new IOException("Mod illisible en partie : " + Path.GetFileName(mod));
        } else if (mod.EndsWith(".zip", StringComparison.OrdinalIgnoreCase)) {
            using (var zip = ZipFile.OpenRead(mod))
                foreach (var e in zip.Entries)
                    if (!e.FullName.EndsWith("/") && !e.FullName.EndsWith("\\")) raw.Add(e.FullName);
        } else throw new IOException("Format non pris en charge (dossier ou .zip) : " + Path.GetFileName(mod));
        for (int i = 0; i < raw.Count; i++) raw[i] = raw[i].Replace('\\', '/').TrimStart('/');
        raw.RemoveAll(Notice);
        while (raw.Count > 0) {
            int slash = raw[0].IndexOf('/'); if (slash < 0) break;
            string top = raw[0].Substring(0, slash + 1);
            if (GameDirs.Contains(top.TrimEnd('/')) || !raw.TrueForAll(p => p.StartsWith(top, StringComparison.OrdinalIgnoreCase))) break;
            for (int i = 0; i < raw.Count; i++) raw[i] = raw[i].Substring(top.Length);
        }
        raw.RemoveAll(Notice);
        return raw;
    }

    static bool Notice(string p) {
        if (p.StartsWith("fomod/", StringComparison.OrdinalIgnoreCase)) return true;
        string name = p.Substring(p.LastIndexOf('/') + 1).ToLowerInvariant();
        if (name.StartsWith("readme") || name.StartsWith("license") || name.StartsWith("licence") || name.StartsWith("changelog") || name.StartsWith("credits") || name.EndsWith(".md")) return true;
        if (p.IndexOf('/') >= 0) return false;
        return name == "meta.ini" || name.EndsWith(".png") || name.EndsWith(".jpg") || name.EndsWith(".jpeg") || name.EndsWith(".gif") || name.EndsWith(".webp");
    }

    public static List<Conflict> Find(IList<string> mods) {
        var map = new SortedDictionary<string, Conflict>(StringComparer.OrdinalIgnoreCase);
        foreach (string mod in mods) {
            string name = Path.GetFileName(mod.TrimEnd(Path.DirectorySeparatorChar));
            foreach (string rel in new HashSet<string>(Files(mod), StringComparer.OrdinalIgnoreCase)) {
                Conflict c; if (!map.TryGetValue(rel, out c)) map[rel] = c = new Conflict { Rel = rel };
                c.Mods.Add(name);
            }
        }
        var result = new List<Conflict>();
        foreach (var c in map.Values) if (c.Mods.Count > 1) result.Add(c);
        return result;
    }
}

// Recherche du coupable : on revient à l'ancienne version d'une moitié des changements, le joueur
// teste, et on recommence. Chaque déplacement est noté dans un journal avant d'être fait, pour
// pouvoir tout remettre même après une coupure.
sealed class Hunt {
    public enum Phase { All, Split, Confirm, Done }

    static string Folder { get { return Path.Combine(Data.Home, "Hunt"); } }
    static string Journal { get { return Path.Combine(Folder, "journal.txt"); } }
    public static bool Pending { get { return File.Exists(Journal); } }

    readonly string prefix;
    List<Change> candidates;
    List<Change> reverted = new List<Change>();
    public Phase State = Phase.All;
    public int Step = 1;
    public string Verdict;
    public int Remaining { get { return candidates.Count; } }
    public int Reverted { get { return reverted.Count; } }

    public static List<Change> Testable(IEnumerable<Change> changes) {
        var list = new List<Change>();
        foreach (var c in changes) {
            string ext = Path.GetExtension(c.Rel).ToLowerInvariant();
            if (ext == ".log" || ext == ".dmp" || ext == ".tmp" || ext == ".rewind") continue;
            if (c.Kind == Kind.Added || Saves.HasCopy(c.Old)) list.Add(c);
        }
        return list;
    }

    public Hunt(string dir, List<Change> testable) {
        if (Pending) throw new IOException("Une recherche précédente doit d’abord être annulée.");
        if (testable.Count == 0) throw new IOException("Aucun changement testable depuis cette sauvegarde.");
        prefix = Data.Prefix(dir); candidates = new List<Change>(testable);
    }

    public void Start() { Apply(candidates); }

    public void Answer(bool works) {
        if (State == Phase.Done) return;
        Step++;
        if (State == Phase.All) {
            if (!works) { Finish("Le jeu plante même sans ces changements. La cause est ailleurs : pilote, mise à jour du jeu, gros fichier non copié…"); return; }
            if (candidates.Count == 1) { Finish("Fichier coupable : " + candidates[0].Rel); return; }
            State = Phase.Split;
        } else if (State == Phase.Split) {
            var half = reverted;
            candidates = works ? new List<Change>(half) : candidates.FindAll(c => !half.Contains(c));
            if (candidates.Count == 1) { State = Phase.Confirm; Apply(candidates); return; }
        } else {
            Finish(works ? "Fichier coupable : " + candidates[0].Rel
                : "Dernier suspect : " + candidates[0].Rel + ". Le jeu plante encore sans lui : plusieurs fichiers sont sans doute en cause.");
            return;
        }
        Apply(candidates.GetRange(0, candidates.Count / 2));
    }

    void Finish(string verdict) {
        var failures = new List<string>();
        RestoreAll(failures);
        reverted = new List<Change>();
        State = Phase.Done;
        Verdict = verdict + (failures.Count == 0 ? "\n\nTous tes fichiers ont été remis comme avant la recherche."
            : "\n\nAttention, à remettre (relance Rewind, jeu fermé) :\n" + string.Join("\n", failures.ToArray()));
    }

    // Met exactement ces changements de côté, et rien d'autre.
    void Apply(List<Change> wanted) {
        var target = new List<Change>(wanted);
        var failures = new List<string>();
        if (!RestoreAll(failures)) throw new IOException("Impossible de remettre des fichiers. Ferme le jeu.\n" + failures[0]);
        reverted = new List<Change>();
        Directory.CreateDirectory(Folder);
        try {
            using (var journal = new StreamWriter(Journal)) {
                journal.AutoFlush = true;
                journal.WriteLine("REWINDHUNT1"); journal.WriteLine(Data.B64(prefix));
                int n = 0;
                foreach (var c in target) {
                    string file = Data.Resolve(prefix, c.Rel);
                    string backup = c.Kind == Kind.Missing ? "-" : (n++).ToString();
                    c.CheckCurrent(file);
                    if (backup != "-") {
                        string copy = Path.Combine(Folder, backup);
                        Data.CopyOver(file, copy);
                        c.CheckCurrent(copy);
                    }
                    if (c.Old != null && Data.Hash(Saves.Blob(c.Old.Hash)) != c.Old.Hash)
                        throw new IOException("La copie sauvegardée est abîmée : " + c.Rel);
                    c.CheckCurrent(file);
                    journal.WriteLine(Data.B64(c.Rel) + "\t" + backup + "\t" + (c.Old == null ? "-" : c.Old.Hash));
                    if (c.Kind == Kind.Added) Data.Remove(file);
                    else Data.CopyOver(Saves.Blob(c.Old.Hash), file, c);
                    reverted.Add(c);
                }
            }
        } catch (Exception) {
            RestoreAll(new List<string>());
            throw;
        }
    }

    // Peut être relancé autant de fois que nécessaire. Le journal reste tant qu'un fichier manque.
    static void Preserve(string file) {
        // Le jeu a pu régénérer ce fichier pendant un essai.
        Data.CopyOver(file, Path.Combine(Folder, "garde-" + Guid.NewGuid().ToString("N") + Path.GetExtension(file)));
    }

    public static bool RestoreAll(List<string> failures) {
        if (!Pending) return true;
        var lines = File.ReadAllLines(Journal);
        if (lines.Length < 2) { File.Delete(Journal); return true; }
        string prefix = Data.UnB64(lines[1]);
        bool ok = true;
        for (int i = 2; i < lines.Length; i++) {
            var a = lines[i].Split('\t'); if (a.Length != 3) continue;
            string rel = Data.UnB64(a[0]);
            try {
                string file = Data.Resolve(prefix, rel);
                if (a[1] != "-") {
                    string backup = Path.Combine(Folder, a[1]);
                    if (File.Exists(backup)) {
                        // Fichier resté intact (écriture refusée par Windows) : rien à recopier.
                        string current = File.Exists(file) ? Data.Hash(file) : null;
                        if (current != Data.Hash(backup)) {
                            if (current != null && current != a[2]) Preserve(file);
                            Data.CopyOver(backup, file);
                        }
                        Data.Remove(backup);
                    }
                } else if (File.Exists(file)) {
                    if (Data.Hash(file) != a[2]) Preserve(file);
                    Data.Remove(file);
                }
            } catch (Exception e) { if (!Data.Expected(e)) throw; ok = false; failures.Add(rel + " : " + e.Message); }
        }
        if (ok) File.Delete(Journal);
        return ok;
    }
}

static class Licensing {
    public const string Api = "https://immune-backend.onrender.com";
    static readonly Regex Format = new Regex("REWIND(-[A-HJ-NP-Z2-9]{4}){4}(?![A-Z0-9-])");

    // Retrouve la clé dans n'importe quel texte collé : message Discord entier, guillemets, espaces.
    public static string FindKey(string text) {
        var match = Format.Match((text ?? "").ToUpperInvariant());
        return match.Success ? match.Value : null;
    }
    static string KeyFile { get { return Path.Combine(Data.Home, "license.txt"); } }

    // La clé enregistrée sert à demander l’accès. Seule une réponse récente du serveur le donne.
    static readonly object renewal = new object();
    static readonly System.Diagnostics.Stopwatch age = System.Diagnostics.Stopwatch.StartNew();
    // Publier les deux échéances en une seule fois, même pendant une lecture en arrière-plan.
    sealed class Lease {
        readonly long untilMs, untilUtc;
        public Lease(long startMs, long startUtc, int seconds) {
            untilMs = startMs + seconds * 1000L;
            untilUtc = startUtc + seconds * TimeSpan.TicksPerSecond;
        }
        public long RemainingMs {
            get { return Math.Min(untilMs - age.ElapsedMilliseconds,
                (untilUtc - DateTime.UtcNow.Ticks) / TimeSpan.TicksPerMillisecond); }
        }
    }
    static volatile Lease current;
    public static bool Active { get { var grant = current; return grant != null && grant.RemainingMs > 0; } }
    internal static bool NeedsRefresh {
        get { var grant = current; return grant == null || grant.RemainingMs <= 120000; }
    }
    internal static bool HasKeyFile { get { return File.Exists(KeyFile); } }
    public static string SavedKey {
        get {
            if(!File.Exists(KeyFile) || new FileInfo(KeyFile).Length>128)return null;
            var saved=File.ReadAllText(KeyFile).Trim();
            return saved.Length>0 && FindKey(saved)==saved ? saved : null;
        }
    }

    // Identifiant aléatoire propre à cette installation : aucune information sur le matériel.
    static string Device() {
        string file = Path.Combine(Data.Home, "device.txt");
        if (File.Exists(file)) { string s = File.ReadAllText(file).Trim(); if (Regex.IsMatch(s, @"\A[a-f0-9]{64}\z")) return s; }
        var bytes = new byte[32];
        using (var random = RandomNumberGenerator.Create()) random.GetBytes(bytes);
        string id = Data.Hex(bytes).ToLowerInvariant();
        Directory.CreateDirectory(Data.Home); File.WriteAllText(file, id);
        return id;
    }

    public sealed class Reply { public bool Ok, Refused; public string Message; }

    public static Reply Activate(string api, string key) {
        lock(renewal) { return Verify(api,key,true); }
    }
    internal static int LeaseSeconds(string raw) {
        var match=Regex.Match(raw??"", @"\AVALID ([1-9][0-9]{0,2})\z");
        int n;
        return match.Success && Int32.TryParse(match.Groups[1].Value,out n) && n<=300 ? n : 0;
    }
    static Reply Verify(string api,string key,bool remember) {
        string pasted = (key ?? "").ToUpperInvariant();
        key = FindKey(pasted);
        if (key == null) return new Reply { Refused = true, Message = Regex.IsMatch(pasted, "\\bRW(-[A-Z0-9]{5}){2}\\b")
            ? "Ça, c’est le code de commande. Colle-le sur Discord pour recevoir ta clé, puis colle ici la clé qui commence par REWIND-."
            : "La clé ressemble à REWIND-XXXX-XXXX-XXXX-XXXX." };
        try {
            ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072; // TLS 1.2
            if(api!=Api) return new Reply { Message="Serveur de vérification inconnu." };
            long startMs=age.ElapsedMilliseconds, startUtc=DateTime.UtcNow.Ticks;
            var request = (HttpWebRequest)WebRequest.Create(Api + "/rewind/lease");
            request.Method = "POST"; request.ContentType = "application/json";
            request.Timeout = 75000; request.ReadWriteTimeout = 15000; request.AllowAutoRedirect = false;
            byte[] body = Encoding.UTF8.GetBytes("{\"key\":\"" + key + "\",\"device\":\"" + Device() + "\"}");
            using (var s = request.GetRequestStream()) s.Write(body, 0, body.Length);
            int seconds;
            using (var response = (HttpWebResponse)request.GetResponse())
            using (var reader = new StreamReader(response.GetResponseStream(), Encoding.ASCII, false)) {
                string media = (response.ContentType ?? "").Split(';')[0].Trim();
                // Même si le serveur ne précise pas la longueur, ne lire qu'une réponse courte.
                char[] answer = new char[65];
                if (response.StatusCode != HttpStatusCode.OK || response.ContentLength > 64 ||
                    !String.Equals(media, "text/plain", StringComparison.OrdinalIgnoreCase) ||
                    (seconds = LeaseSeconds(new string(answer, 0, reader.ReadBlock(answer, 0, answer.Length)))) == 0)
                    return new Reply { Message = "Réponse inattendue du serveur." };
            }
            var grant = new Lease(startMs, startUtc, seconds);
            if (grant.RemainingMs <= 0)
                return new Reply { Message="Vérification expirée. Réessaie." };
            if(remember){Directory.CreateDirectory(Data.Home); File.WriteAllText(KeyFile, key);}
            current = grant;
            return new Reply { Ok = true, Message = "Premium activé. Merci !" };
        } catch (WebException e) {
            using (var response = e.Response as HttpWebResponse) {
                if (response == null) return new Reply { Message = "Connexion impossible. Vérifie ton accès Internet." };
                int code = (int)response.StatusCode;
                char[] error = new char[1024];
                string text;
                using (var reader = new StreamReader(response.GetResponseStream()))
                    text = new string(error, 0, reader.ReadBlock(error, 0, error.Length));
                var detail = Regex.Match(text, "\"detail\"\\s*:\\s*\"([^\"\\\\]*)\"");
                // Un refus explicite invalide l'accès. Une panne ne le prolonge pas.
                string why = detail.Success ? detail.Groups[1].Value : "";
                if (code == 403 || (code == 404 && why.StartsWith("Clé inconnue")))
                    return new Reply { Refused = true, Message = why.Length > 0 ? why : "Accès Premium refusé." };
            }
            return new Reply { Message = "Serveur injoignable. Vérifie ta connexion et réessaie dans une minute." };
        } catch (IOException e) {
            return new Reply { Message = "Activation impossible : " + e.Message };
        }
    }

    // Une indisponibilité temporaire ne supprime pas la clé et ne prolonge jamais les droits.
    public static void Recheck() {
        if(!System.Threading.Monitor.TryEnter(renewal))return;
        try {
            string key=SavedKey;
            if(key==null || Verify(Api,key,false).Refused) current = null;
        } finally {System.Threading.Monitor.Exit(renewal);}
    }
}
