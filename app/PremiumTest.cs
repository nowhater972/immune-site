using System;
using System.IO;
using System.IO.Compression;
using System.Collections.Generic;

static class PremiumTest {
    static int checks, failed;
    static void Check(bool ok, string label) { checks++; if (!ok) { failed++; Console.WriteLine("ECHEC : " + label); } }
    static string P(string root, string rel) { return Path.Combine(root, rel.Replace('/', Path.DirectorySeparatorChar)); }
    static void Put(string root, string rel, string text) { Directory.CreateDirectory(Path.GetDirectoryName(P(root, rel))); File.WriteAllText(P(root, rel), text); }
    static string Snapshot(string root) {
        var list = new List<string>(); int bad = 0; string prefix = Data.Prefix(root);
        foreach (string f in Data.Walk(prefix, ref bad, null)) list.Add(f.Substring(prefix.Length) + "=" + Data.Hash(f));
        list.Sort(StringComparer.Ordinal); return string.Join(";", list.ToArray());
    }
    static List<Change> Diffs(Save s, string game) { int bad; var c = Saves.Compare(s, game, out bad, null); Check(bad == 0, "lecture complète"); return c; }

    static void Standard(string tmp) {
        string game = P(tmp, "Essai/Jeu"), other = P(tmp, "Autre jeu");
        Put(game, "graphismes.ini", "original"); Put(game, "mods/base.txt", "base");
        Put(other, "graphismes.ini", "autre");
        Check(!Licensing.Active, "profil Standard isolé");
        for (int i = 1; i <= 5; i++) Saves.Create(game, "Copie " + i, false, null);
        var saved = Saves.List(game);
        Check(saved.Count == 5, "cinq sauvegardes gratuites");
        bool refused = false;
        try { Saves.Create(Data.Prefix(game), "En trop", false, null); }
        catch (IOException e) { refused = e.Message == Saves.LimitMessage; }
        Check(refused && Saves.List(game).Count == 5 && saved.TrueForAll(s => File.Exists(s.File)), "sixième refusée sans effacer les précédentes");
        Saves.Create(other, "Autre copie", false, null);
        Check(Saves.List(other).Count == 1, "limite indépendante par dossier");
        Saves.Delete(saved[4]);
        var good = Saves.Create(game, "Avant mod", false, null);
        Check(Saves.List(game).Count == 5, "emplacement libéré après suppression volontaire");
        Put(game, "graphismes.ini", "mod"); File.Delete(P(game, "mods/base.txt")); Put(game, "nouveau.txt", "ajout");
        string before = Snapshot(game);
        var errors = new List<string>();
        var all = Diffs(good, game).FindAll(Restore.Possible);
        Check(all.Count == 2 && Restore.Apply(game, all, errors) == 2 && errors.Count == 0, "restauration groupée Standard");
        Check(File.ReadAllText(P(game, "graphismes.ini")) == "original" && File.ReadAllText(P(game, "mods/base.txt")) == "base"
            && File.ReadAllText(P(game, "nouveau.txt")) == "ajout", "les ajouts sont préservés");
        Check(!Restore.CanUndo(other) && File.ReadAllText(P(other, "graphismes.ini")) == "autre", "deuxième dossier intact");
        Check(Restore.Undo(game, errors) == 2 && errors.Count == 0 && Snapshot(game) == before, "annulation gratuite et exacte");
        Restore.Apply(game, Diffs(good, game), errors);
        Put(game, "graphismes.ini", "édition récente");
        Restore.Undo(game, errors);
        Check(errors.Count == 1 && File.ReadAllText(P(game, "graphismes.ini")) == "édition récente", "annulation sans écraser un changement plus récent");
    }

    static int Main(string[] args) {
        if (args.Length == 3 && args[0] == "activate") {
            Data.Home = args[2];
            var r = Licensing.Activate(args[1], Environment.GetEnvironmentVariable("TEST_KEY"));
            Console.WriteLine((r.Ok ? "OK" : r.Refused ? "REFUS" : "ERREUR") + " | " + r.Message);
            return 0;
        }
        string tmp = Path.Combine(Path.GetTempPath(), "rewind-premium-" + Guid.NewGuid().ToString("N"));
        Data.Home = Path.Combine(tmp, "home");
        Standard(tmp);
        string game = Path.Combine(tmp, "Mon Jeu");
        Put(game, "game.exe", "exe"); Put(game, "Data/config.ini", "a=1\nb=2\nc=3\n"); Put(game, "Data/base.dat", "base"); Put(game, "Data/same1.txt", "dup"); Put(game, "Data/same2.txt", "dup");

        // Sauvegardes nommées
        var first = Saves.Create(game, "Ça marche", false, null);
        Check(first.Files.Count == 5 && first.NotCopied == 0, "sauvegarde complète");
        Check(Saves.List(game).Count == 1 && Saves.List(game)[0].Name == "Ça marche", "nom accentué relu");
        Check(Diffs(first, game).Count == 0, "aucun changement juste après");

        Put(game, "Data/config.ini", "a=1\nb=999\nc=3\nd=4\n"); File.Delete(P(game, "Data/base.dat"));
        Put(game, "Data/mods/nouveau.dll", "mod"); Put(game, "crash.log", "boum");
        var changes = Diffs(first, game);
        Check(changes.Count == 4, "4 changements, obtenu " + changes.Count);
        Check(changes.Find(c => c.Rel.EndsWith("config.ini")).Kind == Kind.Modified, "modifié");
        Check(changes.Find(c => c.Rel.EndsWith("base.dat")).Kind == Kind.Missing, "manquant");
        Check(changes.Find(c => c.Rel.EndsWith("nouveau.dll")).Kind == Kind.Added, "ajouté");

        // Lignes modifiées
        var cfg = changes.Find(c => c.Rel.EndsWith("config.ini"));
        var lines = Diff.Compare(Diff.ReadLines(Saves.Blob(cfg.Old.Hash)), Diff.ReadLines(P(game, "Data/config.ini")), 3);
        Check(lines.Exists(l => l.Op == '-' && l.Text == "b=2") && lines.Exists(l => l.Op == '+' && l.Text == "b=999") && lines.Exists(l => l.Op == '+' && l.Text == "d=4"), "lignes retirées et ajoutées");
        Check(!lines.Exists(l => l.Op != ' ' && l.Text == "a=1"), "ligne inchangée non signalée");
        File.WriteAllBytes(P(tmp, "bin.dat"), new byte[] { 1, 0, 2 });
        Check(Diff.ReadLines(P(tmp, "bin.dat")) == null, "binaire refusé");

        // Restauration choisie + annulation
        string modded = Snapshot(game);
        var failures = new List<string>();
        File.SetAttributes(P(game, "Data/config.ini"), FileAttributes.ReadOnly);
        int n = Restore.Apply(game, new[] { cfg, changes.Find(c => c.Rel.EndsWith("base.dat")), changes.Find(c => c.Kind == Kind.Added) }, failures);
        Check(n == 2 && failures.Count == 0, "2 fichiers restaurés : " + n);
        Check(File.ReadAllText(P(game, "Data/config.ini")) == "a=1\nb=2\nc=3\n" && File.ReadAllText(P(game, "Data/base.dat")) == "base", "contenu restauré");
        Check((File.GetAttributes(P(game, "Data/config.ini")) & FileAttributes.ReadOnly) != 0, "lecture seule conservée");
        Check(File.Exists(P(game, "Data/mods/nouveau.dll")), "fichier ajouté jamais supprimé par la restauration");
        Check(Restore.CanUndo(game) && Restore.Undo(game, failures) == 2 && failures.Count == 0, "annulation");
        Check(Snapshot(game) == modded, "état d'avant retrouvé");
        Check(!Restore.CanUndo(game), "plus rien à annuler");
        File.SetAttributes(P(game, "Data/config.ini"), FileAttributes.Normal);
        bool escaped = false; try { Data.Resolve(Data.Prefix(game), "../home/x"); } catch (IOException) { escaped = true; }
        Check(escaped, "chemin hors du dossier refusé");

        // Gros fichier non copié
        var big = new byte[Saves.DefaultLimit + 1]; File.WriteAllBytes(P(game, "Data/gros.rpf"), big);
        var second = Saves.Create(game, "avec gros", false, null);
        Check(second.NotCopied == 1, "gros fichier non copié");
        big[0] = 1; File.WriteAllBytes(P(game, "Data/gros.rpf"), big);
        var bigChange = Diffs(second, game).Find(c => c.Rel.EndsWith("gros.rpf"));
        Check(bigChange != null && !Restore.Possible(bigChange) && Hunt.Testable(new[] { bigChange }).Count == 0, "gros modifié signalé mais non restaurable");
        File.Delete(P(game, "Data/gros.rpf"));

        // Suppression d'une sauvegarde
        Saves.Delete(second);
        Check(Saves.List(game).Count == 1, "sauvegarde supprimée");
        Check(Saves.HasCopy(first.Files["Data" + Path.DirectorySeparatorChar + "base.dat"]), "copies encore utiles gardées");

        // Trouver le coupable : chaque fichier à son tour, avec de 1 à 12 suspects
        for (int count = 1; count <= 12; count++) {
            for (int guilty = 0; guilty < count; guilty++) {
                string g = Path.Combine(tmp, "h-" + count + "-" + guilty);
                Put(g, "Data/base.txt", "ok"); Put(g, "Data/mod0.txt", "ok0"); Put(g, "Data/mod1.txt", "ok1");
                var good = Saves.Create(g, "bon", false, null);
                for (int i = 0; i < count; i++) Put(g, "Data/mod" + i + ".txt", "CHANGE" + i);
                string before = Snapshot(g);
                var suspects = Hunt.Testable(Diffs(good, g));
                var hunt = new Hunt(g, suspects); hunt.Start();
                string bad = P(g, "Data/mod" + guilty + ".txt"), marker = "CHANGE" + guilty;
                int guard = 0;
                while (hunt.State != Hunt.Phase.Done && guard++ < 30)
                    hunt.Answer(!(File.Exists(bad) && File.ReadAllText(bad) == marker));
                Check(hunt.Verdict.StartsWith("Fichier coupable : Data" + Path.DirectorySeparatorChar + "mod" + guilty + ".txt"), count + "/" + guilty + " : " + hunt.Verdict);
                Check(Snapshot(g) == before && !Hunt.Pending, count + "/" + guilty + " : tout remis");
            }
        }

        // Coupure en pleine recherche, avec ajouté, modifié et manquant
        var h = new Hunt(game, Hunt.Testable(Diffs(first, game))); h.Start();
        Check(Hunt.Pending && !File.Exists(P(game, "Data/mods/nouveau.dll")) && File.Exists(P(game, "Data/base.dat")), "changements mis de côté");
        Check(File.Exists(P(game, "crash.log")), "journaux du jeu ignorés");
        bool refused = false; try { new Hunt(game, Hunt.Testable(changes)); } catch (IOException) { refused = true; }
        Check(refused, "pas de 2e recherche tant que la 1re n'est pas annulée");
        Check(Hunt.RestoreAll(failures) && Snapshot(game) == modded && !Hunt.Pending, "reprise après coupure");
        Check(Hunt.RestoreAll(failures), "reprise sans effet la 2e fois");

        // Plantage indépendant des changements
        var h2 = new Hunt(game, Hunt.Testable(Diffs(first, game))); h2.Start(); h2.Answer(false);
        Check(h2.State == Hunt.Phase.Done && h2.Verdict.Contains("ailleurs") && Snapshot(game) == modded, "cause ailleurs");

        // Conflits entre mods
        string m1 = Path.Combine(tmp, "ModA"), m2 = Path.Combine(tmp, "ModB"), z = Path.Combine(tmp, "ModC.zip");
        Put(m1, "Data/textures/sky.dds", "1"); Put(m1, "readme.txt", "x"); Put(m1, "preview.png", "x");
        Put(m2, "Super Mod v2/Data/textures/Sky.dds", "2"); Put(m2, "lisezmoi/readme.md", "x"); Put(m2, "readme.txt", "x");
        using (var zip = ZipFile.Open(z, ZipArchiveMode.Create)) {
            using (var w = new StreamWriter(zip.CreateEntry("wrap/Data/textures/sky.dds").Open())) w.Write("3");
            using (var w = new StreamWriter(zip.CreateEntry("wrap/Data/other.esp").Open())) w.Write("3");
        }
        var found = Conflicts.Find(new[] { m1, m2, z });
        Check(found.Count == 1 && found[0].Mods.Count == 3, "1 conflit entre 3 mods, obtenu " + found.Count + (found.Count > 0 ? " / " + found[0].Mods.Count : ""));
        bool unsupported = false; try { Conflicts.Files(Path.Combine(tmp, "x.7z")); } catch (IOException) { unsupported = true; }
        Check(unsupported, ".7z signalé non pris en charge");

        // Clé collée avec du texte autour
        const string key = "REWIND-ABCD-EFGH-JKLM-NPQR";
        Check(Licensing.FindKey(key) == key, "clé seule");
        Check(Licensing.FindKey("Ta clé Rewind Premium (mode test) :\n`" + key + "`\n\nDans l’application : **Activer Premium**") == key, "message Discord entier");
        Check(Licensing.FindKey("  " + key.ToLowerInvariant() + " ") == key, "minuscules et espaces");
        Check(Licensing.FindKey("RW-ABCDE-FGHJK") == null, "code de commande refusé");
        Check(Licensing.FindKey(key + "-ABCD") == null && Licensing.FindKey(key + "X") == null, "clé trop longue refusée");
        var wrong = Licensing.Activate("http://127.0.0.1:1", "rw-abcde-fghjk");
        Check(wrong.Refused && wrong.Message.Contains("code de commande"), "message pour le code de commande");

        Directory.CreateDirectory(Data.Home);
        string cached=Path.Combine(Data.Home,"license.txt");
        File.WriteAllText(cached,key);
        Check(Licensing.SavedKey==key && !Licensing.Active,"clé en attente de vérification");
        File.WriteAllText(cached,"invalide");
        Licensing.Recheck();
        Check(Licensing.SavedKey==null && !Licensing.Active,"absence de droit local");
        Check(Licensing.LeaseSeconds("VALID 300")==300&&Licensing.LeaseSeconds("VALID 1")==1,"durée vérifiée");
        foreach(var reply in new[]{"","VALID 301","VALID 0","VALID -1","VALID 2\n","inconnu","VALID 2 suite"})
            Check(Licensing.LeaseSeconds(reply)==0,"réponse inattendue");
        Directory.Delete(tmp, true);
        Console.WriteLine((checks - failed) + "/" + checks + " vérifications OK");
        return failed == 0 ? 0 : 1;
    }
}
