using System;
using System.IO;
using System.Drawing;
using System.Diagnostics;
using System.ComponentModel;
using System.Collections.Generic;
using System.Windows.Forms;

// Fenêtres Premium. Toute la logique est dans Premium.cs.

static class Ui {
    public const string Site = "https://rewind-pc.vercel.app/#offres";
    public static Button Button(Control parent, string text, EventHandler click) {
        var b = new Button { Text = text, AutoSize = true, Padding = new Padding(5) };
        b.Click += click; parent.Controls.Add(b); return b;
    }
    public static FlowLayoutPanel Row(Control parent) {
        var p = new FlowLayoutPanel { AutoSize = true, Dock = DockStyle.Fill, Margin = new Padding(0, 4, 0, 4) };
        parent.Controls.Add(p); return p;
    }
    public static TableLayoutPanel Panel(Form form, params float[] rows) {
        var p = new TableLayoutPanel { Dock = DockStyle.Fill, Padding = new Padding(14), ColumnCount = 1, RowCount = rows.Length };
        p.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        foreach (float r in rows) p.RowStyles.Add(r > 0 ? new RowStyle(SizeType.Percent, r) : new RowStyle(SizeType.AutoSize));
        form.Controls.Add(p); return p;
    }
    public static void Setup(Form f, string title, int width, int height) {
        WindowTheme.Attach(f);
        f.Text = title; f.Font = new Font("Segoe UI", 10); f.Size = new Size(width, height);
        f.MinimumSize = new Size(width * 3 / 4, height * 3 / 4); f.StartPosition = FormStartPosition.CenterParent;
    }
    public static ListView List(Control parent) {
        var list = new ListView { Dock = DockStyle.Fill, View = View.Details, FullRowSelect = true, GridLines = true };
        parent.Controls.Add(list); return list;
    }
    public static void Error(IWin32Window owner, Exception e) {
        MessageBox.Show(owner, e.Message, "Rewind PC", MessageBoxButtons.OK, MessageBoxIcon.Warning);
    }
    public static bool Ask(IWin32Window owner, string text) {
        return MessageBox.Show(owner, text, "Rewind PC", MessageBoxButtons.YesNo, MessageBoxIcon.Question) == DialogResult.Yes;
    }
    public static string Prompt(IWin32Window owner, string title, string value) {
        using (var f = new Form()) {
            Setup(f, title, 440, 160);
            var p = Panel(f, 0, 0);
            var box = new TextBox { Dock = DockStyle.Fill, Text = value, MaxLength = 80 }; p.Controls.Add(box);
            var row = Row(p);
            var ok = new Button { Text = "Valider", AutoSize = true, DialogResult = DialogResult.OK }; row.Controls.Add(ok);
            f.AcceptButton = ok;
            return f.ShowDialog(owner) == DialogResult.OK && box.Text.Trim().Length > 0 ? box.Text.Trim() : null;
        }
    }
}

sealed class ActivationForm : Form {
    public ActivationForm() {
        Ui.Setup(this, "Activer Premium", 560, 300);
        var p = Ui.Panel(this, 0, 0, 0, 100);
        p.Controls.Add(new Label { AutoSize = true, MaximumSize = new Size(500, 0), Text = "Premium inclut les sauvegardes illimitées, la restauration au choix, la comparaison des réglages, les conflits de mods et la recherche du coupable.\n\nColle la clé reçue sur Discord." });
        // Plusieurs lignes acceptées : une case simple ne garderait que la première ligne du message collé.
        var box = new TextBox { Dock = DockStyle.Fill, Multiline = true, Height = 27, MaxLength = 4000, CharacterCasing = CharacterCasing.Upper }; p.Controls.Add(box);
        box.TextChanged += delegate {
            string found = Licensing.FindKey(box.Text);
            if (found != null && box.Text != found) { box.Text = found; box.SelectionStart = found.Length; }
        };
        var row = Ui.Row(p);
        var status = new Label { AutoSize = true, MaximumSize = new Size(500, 0) };
        var worker = new BackgroundWorker();
        Button activate = null;
        activate = Ui.Button(row, "Activer", delegate {
            if (worker.IsBusy) return;
            activate.Enabled = false; status.Text = "Vérification… Le serveur peut mettre une minute à se réveiller.";
            worker.RunWorkerAsync(box.Text);
        });
        Ui.Button(row, "Voir les offres", delegate { Process.Start(Ui.Site); });
        p.Controls.Add(status);
        worker.DoWork += (s, e) => { e.Result = Licensing.Activate(Licensing.Api, (string)e.Argument); };
        worker.RunWorkerCompleted += (s, e) => {
            if (IsDisposed) return;
            activate.Enabled = true;
            if (e.Error != null) { status.Text = e.Error.Message; return; }
            var reply = (Licensing.Reply)e.Result; status.Text = reply.Message;
            if (reply.Ok) { DialogResult = DialogResult.OK; MessageBox.Show(this, reply.Message, "Rewind PC"); Close(); }
        };
        AcceptButton = activate;
    }
}

sealed class SavesForm : Form {
    readonly string root;
    readonly ComboBox saves = new ComboBox { DropDownStyle = ComboBoxStyle.DropDownList, Width = 340 };
    readonly CheckBox large = new CheckBox { Text = "Copier aussi les fichiers de plus de 25 Mo", AutoSize = true };
    readonly ListView list;
    readonly Label status = new Label { AutoSize = true };
    readonly Label allowance = new Label { AutoSize = true, Margin = new Padding(3, 5, 3, 0) };
    readonly FlowLayoutPanel premiumTools;
    readonly Timer accessTimer = new Timer { Interval = 1000 };
    bool showingPremium;
    readonly BackgroundWorker worker = new BackgroundWorker { WorkerReportsProgress = true };
    readonly List<Control> actions = new List<Control>();
    Func<object> job; Action<object> then;
    Save compared;
    List<Change> changes = new List<Change>();

    public SavesForm(string folder) {
        root = folder;
        Ui.Setup(this, "Rewind PC · Sauvegardes", 940, 640);
        var p = Ui.Panel(this, 0, 0, 0, 100, 0, 0, 0);
        p.Controls.Add(new Label { Text = root, AutoSize = false, AutoEllipsis = true, Dock = DockStyle.Fill, Height = 24 });
        var top = Ui.Row(p); top.Controls.Add(saves);
        actions.Add(Ui.Button(top, "Comparer", delegate { Compare(); }));
        actions.Add(Ui.Button(top, "Nouvelle sauvegarde", delegate { NewSave(); }));
        actions.Add(Ui.Button(top, "Supprimer", delegate { DeleteSave(); }));
        var options = Ui.Row(p); options.Controls.Add(large); options.Controls.Add(allowance);
        list = Ui.List(p);
        list.Columns.Add("État", 110); list.Columns.Add("Fichier", 370); list.Columns.Add("Restauration", 380);
        var bottom = Ui.Row(p);
        actions.Add(Ui.Button(bottom, "Tout restaurer", delegate { RestoreFiles(false); }));
        actions.Add(Ui.Button(bottom, "Annuler la restauration", delegate { UndoRestore(); }));
        premiumTools = Ui.Row(p);
        actions.Add(Ui.Button(premiumTools, "Restaurer les fichiers cochés", delegate { RestoreFiles(true); }));
        actions.Add(Ui.Button(premiumTools, "Voir les lignes modifiées", delegate { ShowDiff(); }));
        actions.Add(Ui.Button(premiumTools, "Trouver le coupable", delegate { StartHunt(); }));
        p.Controls.Add(status);
        actions.Add(saves); actions.Add(large);
        worker.DoWork += (s, e) => { e.Result = job(); };
        worker.ProgressChanged += (s, e) => { status.Text = (string)e.UserState; };
        worker.RunWorkerCompleted += (s, e) => {
            foreach (var c in actions) c.Enabled = true;
            if (e.Error != null) { status.Text = e.Error.Message; Ui.Error(this, e.Error); return; }
            try { then(e.Result); } catch (Exception ex) { status.Text = ex.Message; Ui.Error(this, ex); }
        };
        FormClosing += (s, e) => { if (worker.IsBusy) { e.Cancel = true; status.Text = "Attends la fin de l’opération en cours."; } };
        saves.SelectedIndexChanged += delegate { ClearComparison(); };
        LoadSaves();
        accessTimer.Tick += delegate {
            if (showingPremium == Licensing.Active) return;
            RefreshAccess();
            if (!worker.IsBusy) status.Text = showingPremium ? "Accès Premium confirmé."
                : "Mode Standard. Tes sauvegardes restent accessibles. Tu peux tout restaurer et annuler.";
        };
        Shown += delegate { accessTimer.Start(); };
        FormClosed += delegate { accessTimer.Dispose(); };
        status.Text = saves.Items.Count == 0 ? "Fais une « Nouvelle sauvegarde » quand ton jeu marche." : "Choisis une sauvegarde puis « Comparer ».";
    }

    void Report(string text) { worker.ReportProgress(0, text); }

    void ClearComparison() {
        list.Items.Clear(); compared = null; changes.Clear();
    }

    void RefreshAccess() {
        bool paid = Licensing.Active;
        showingPremium = paid;
        list.CheckBoxes = premiumTools.Visible = paid;
        allowance.Text = paid ? "Premium · Sauvegardes illimitées"
            : "Standard · " + saves.Items.Count + " sauvegarde(s) pour ce jeu · Limite de " + Saves.StandardLimit;
    }

    bool RequirePremium() {
        if (Licensing.Active) return true;
        RefreshAccess();
        status.Text = "Cette fonction nécessite Premium. Tu peux toujours tout restaurer et annuler gratuitement.";
        return false;
    }

    void Run(Func<object> work, Action<object> done) {
        if (worker.IsBusy) return;
        foreach (var c in actions) c.Enabled = false;
        job = work; then = done; status.Text = "Travail en cours…";
        worker.RunWorkerAsync();
    }

    void LoadSaves() {
        ClearComparison();
        saves.Items.Clear();
        foreach (var s in Saves.List(root)) saves.Items.Add(s);
        if (saves.Items.Count > 0) saves.SelectedIndex = 0;
        RefreshAccess();
    }

    void NewSave() {
        if (!Licensing.Active && saves.Items.Count >= Saves.StandardLimit) {
            RefreshAccess(); status.Text = Saves.LimitMessage; return;
        }
        string name = Ui.Prompt(this, "Nom de la sauvegarde", "Avant mon nouveau mod");
        if (name == null) return;
        bool all = large.Checked;
        Run(() => (object)Saves.Estimate(root, all), o => {
            double gb = (long)o / 1073741824.0;
            if (gb >= 1 && !Ui.Ask(this, "Cette sauvegarde peut copier jusqu’à " + gb.ToString("0.0") + " Go sur le disque de ton profil Windows. Continuer ?")) { status.Text = "Annulé."; return; }
            Run(() => Saves.Create(root, name, all, Report), result => {
                var save = (Save)result; LoadSaves();
                status.Text = "Sauvegarde créée : " + save.Files.Count + " fichiers."
                    + (save.NotCopied > 0 ? " " + save.NotCopied + " gros fichiers sont suivis mais non copiés (non restaurables)." : "");
            });
        });
    }

    void DeleteSave() {
        var save = saves.SelectedItem as Save;
        if (save == null || !Ui.Ask(this, "Supprimer la sauvegarde « " + save.Name + " » ? Les fichiers du jeu ne sont pas touchés.")) return;
        Run(() => { Saves.Delete(save); return null; }, o => { LoadSaves(); status.Text = "Sauvegarde supprimée."; });
    }

    void Compare() {
        var save = saves.SelectedItem as Save;
        if (save == null) { status.Text = "Crée d’abord une sauvegarde."; return; }
        ClearComparison();
        RefreshAccess();
        int unreadable = 0;
        Run(() => Saves.Compare(save, root, out unreadable, Report), o => {
            compared = save; changes = (List<Change>)o;
            list.BeginUpdate(); list.Items.Clear();
            foreach (var c in changes) {
                if (list.Items.Count >= 3000) break;
                string how = c.Kind == Kind.Added ? "Ajout conservé" : Restore.Possible(c) ? "Possible" : "Copie indisponible";
                list.Items.Add(new ListViewItem(new[] { c.Kind == Kind.Added ? "Ajouté" : c.Kind == Kind.Modified ? "Modifié" : "Manquant", c.Rel, how }) { Tag = c });
            }
            list.EndUpdate();
            status.Text = changes.Count + " changement(s) depuis « " + save.Name + " »."
                + (unreadable > 0 ? " Lecture partielle (" + unreadable + ") : ferme le jeu et recommence." : "")
                + (changes.Count > 3000 ? " Affichage limité à 3 000 lignes." : "");
        });
    }

    void ShowDiff() {
        if (!RequirePremium()) return;
        var item = list.FocusedItem != null && list.FocusedItem.Selected ? list.FocusedItem : null;
        var c = item == null ? null : (Change)item.Tag;
        if (c == null || c.Kind != Kind.Modified) { status.Text = "Clique sur une ligne « Modifié » puis sur ce bouton."; return; }
        if (!Saves.HasCopy(c.Old)) { status.Text = "L’ancienne version de ce fichier n’a pas été copiée."; return; }
        try {
            var before = Diff.ReadLines(Saves.Blob(c.Old.Hash));
            var after = Diff.ReadLines(Data.Resolve(Data.Prefix(root), c.Rel));
            if (before == null || after == null) { status.Text = "Ce fichier n’est pas un fichier texte lisible (ou dépasse 2 Mo)."; return; }
            var lines = Diff.Compare(before, after, 3);
            if (lines == null) { status.Text = "Trop de différences pour les afficher ligne par ligne."; return; }
            using (var f = new DiffForm(c.Rel, lines)) f.ShowDialog(this);
        } catch (Exception e) { Ui.Error(this, e); }
    }

    void RestoreFiles(bool selection) {
        if (selection && !RequirePremium()) return;
        if (compared == null || compared != saves.SelectedItem) {
            status.Text = "Choisis une sauvegarde et clique sur « Comparer » avant de restaurer."; return;
        }
        // La liste affichée est limitée à 3 000 lignes. Le groupe utilise la comparaison complète.
        var chosen = selection ? new List<Change>() : changes.FindAll(Restore.Possible);
        if (selection) foreach (ListViewItem item in list.CheckedItems)
            if (Restore.Possible((Change)item.Tag)) chosen.Add((Change)item.Tag);
        if (chosen.Count == 0) {
            status.Text = selection ? "Coche les fichiers à restaurer." : "Aucun fichier modifié ou manquant ne peut être restauré."; return;
        }
        int skipped = changes.FindAll(c => c.Kind != Kind.Added && !Restore.Possible(c)).Count;
        string note = !selection && skipped > 0 ? "\n" + skipped + " fichier(s) sans copie seront ignorés." : "";
        if (!Ui.Ask(this, "Le jeu est fermé ? Remettre " + chosen.Count + " fichier(s) de « " + compared.Name + " » ?"
            + "\nLes ajouts seront conservés. Tu pourras annuler cette restauration." + note)) return;
        if (selection && !RequirePremium()) return;
        var failures = new List<string>();
        Run(() => {
            if (selection && !Licensing.Active) throw new IOException("Vérifie ton accès Premium avant la restauration au choix.");
            return (object)Restore.Apply(root, chosen, failures);
        }, o => {
            ClearComparison();
            status.Text = (int)o + " fichier(s) restauré(s).";
            if (failures.Count > 0) MessageBox.Show(this, "Non restaurés :\n" + string.Join("\n", failures.ToArray()), "Rewind PC");
        });
    }

    void UndoRestore() {
        if (!Restore.CanUndo(root)) { status.Text = "Aucune restauration à annuler."; return; }
        if (!Ui.Ask(this, "Remettre les fichiers tels qu’ils étaient avant la dernière restauration ? Ferme le jeu avant.")) return;
        var failures = new List<string>();
        Run(() => (object)Restore.Undo(root, failures), o => {
            ClearComparison();
            status.Text = (int)o + " fichier(s) remis.";
            if (failures.Count > 0) MessageBox.Show(this, "Non remis :\n" + string.Join("\n", failures.ToArray()), "Rewind PC");
        });
    }

    void StartHunt() {
        if (!RequirePremium()) return;
        var save = saves.SelectedItem as Save;
        if (compared == null || compared != save) { status.Text = "Choisis la dernière sauvegarde où le jeu marchait, clique sur « Comparer », puis relance."; return; }
        var testable = Hunt.Testable(changes);
        if (testable.Count == 0) { status.Text = "Aucun changement testable depuis cette sauvegarde."; return; }
        int skipped = 0; foreach (var c in changes) if (c.Kind != Kind.Added && !Saves.HasCopy(c.Old)) skipped++;
        string note = skipped == 0 ? "" : "\n\n" + skipped + " changement(s) ne pourront pas être testés (gros fichiers non copiés).";
        if (!Ui.Ask(this, "Rewind va mettre de côté des fichiers parmi " + testable.Count + " changements, puis te demander de lancer le jeu. Tout est remis à la fin." + note + "\n\nFerme le jeu, et désactive la mise à jour automatique du lanceur pendant la recherche. Continuer ?")) return;
        if (!RequirePremium()) return;
        try { using (var f = new HuntForm(new Hunt(root, testable))) f.ShowDialog(this); }
        catch (Exception e) { Ui.Error(this, e); }
        ClearComparison(); status.Text = "Recherche terminée.";
    }
}

sealed class DiffForm : Form {
    public DiffForm(string file, List<DiffLine> lines) {
        Ui.Setup(this, "Lignes modifiées · " + file, 900, 600);
        var p = Ui.Panel(this, 0, 100);
        p.Controls.Add(new Label { AutoSize = true, Text = "Rouge (-) : dans la sauvegarde. Vert (+) : maintenant." });
        var list = Ui.List(p); list.Font = new Font("Consolas", 10);
        list.Columns.Add("Ligne", 70); list.Columns.Add("", 30); list.Columns.Add("Contenu", 750);
        foreach (var l in lines) {
            var item = new ListViewItem(new[] { l.Line == 0 ? "" : l.Line.ToString(), l.Op == ' ' ? "" : l.Op.ToString(), l.Text.Replace("\t", "    ") });
            if (l.Op == '-') item.BackColor = Color.FromArgb(255, 220, 215);
            if (l.Op == '+') item.BackColor = Color.FromArgb(218, 242, 210);
            list.Items.Add(item);
            if (list.Items.Count >= 3000) break;
        }
        if (lines.Count == 0) list.Items.Add(new ListViewItem(new[] { "", "", "Seuls les fins de ligne ou l’encodage ont changé." }));
    }
}

sealed class HuntForm : Form {
    readonly Hunt hunt;
    readonly Label text = new Label { AutoSize = true, MaximumSize = new Size(520, 0) };
    readonly Button works, crashes, stop;
    bool started;

    public HuntForm(Hunt session) {
        hunt = session;
        Ui.Setup(this, "Trouver le coupable", 600, 360);
        var p = Ui.Panel(this, 100, 0);
        p.Controls.Add(text);
        var row = Ui.Row(p);
        works = Ui.Button(row, "Le jeu marche", delegate { Answer(true); });
        crashes = Ui.Button(row, "Ça plante encore", delegate { Answer(false); });
        stop = Ui.Button(row, "Arrêter et tout remettre", delegate { Close(); });
        Shown += delegate { Try(delegate { hunt.Start(); started = true; Display(); }); };
        FormClosing += (s, e) => {
            var failures = new List<string>();
            try { Hunt.RestoreAll(failures); }
            catch (Exception ex) { failures.Add(ex.Message); }
            if (failures.Count > 0 && !Ui.Ask(this, "Des fichiers n’ont pas pu être remis (jeu ouvert ?). Fermer quand même ? Rewind réessaiera au prochain démarrage.\n" + failures[0])) e.Cancel = true;
        };
    }

    void Display() {
        if (hunt.State == Hunt.Phase.Done) {
            text.Text = hunt.Verdict; works.Visible = crashes.Visible = false; stop.Text = "Fermer"; return;
        }
        text.Text = "Étape " + hunt.Step + " · " + hunt.Remaining + " suspect(s)\n\n" + hunt.Reverted + " changement(s) mis de côté.\n\nLance ton jeu, essaie de reproduire le plantage, ferme le jeu, puis réponds.";
    }

    void Answer(bool ok) { if (started) Try(delegate { hunt.Answer(ok); Display(); }); }

    void Try(Action action) {
        // Ne pas toucher aux fichiers pendant que le jeu est ouvert. Fermer reste toujours possible.
        if (!Licensing.Active) {
            text.Text = "Accès Premium à vérifier. Ferme ton jeu, puis clique sur « Arrêter et tout remettre » pour récupérer tes fichiers.";
            return;
        }
        works.Enabled = crashes.Enabled = false; Cursor = Cursors.WaitCursor;
        try { action(); }
        catch (Exception e) { Ui.Error(this, e); Close(); return; }
        finally { Cursor = Cursors.Default; }
        works.Enabled = crashes.Enabled = true;
    }
}

sealed class ConflictsForm : Form {
    public ConflictsForm() {
        Ui.Setup(this, "Premium · Conflits de mods", 900, 620);
        var p = Ui.Panel(this, 0, 30, 0, 70, 0);
        p.Controls.Add(new Label { AutoSize = true, MaximumSize = new Size(840, 0), Text = "Ajoute au moins deux mods (archives .zip ou dossiers). Rien n’est installé ni modifié. Les .7z et .rar doivent d’abord être décompressés ; les mods à options (FOMOD) peuvent fausser le résultat." });
        var mods = new ListBox { Dock = DockStyle.Fill, SelectionMode = SelectionMode.MultiExtended, HorizontalScrollbar = true }; p.Controls.Add(mods);
        var row = Ui.Row(p);
        var status = new Label { AutoSize = true };
        ListView result = null;
        Ui.Button(row, "Ajouter des .zip", delegate {
            using (var d = new OpenFileDialog { Filter = "Archives ZIP|*.zip", Multiselect = true })
                if (d.ShowDialog(this) == DialogResult.OK) foreach (string f in d.FileNames) if (!mods.Items.Contains(f)) mods.Items.Add(f);
        });
        Ui.Button(row, "Ajouter un dossier", delegate {
            using (var d = new FolderBrowserDialog { Description = "Dossier d’un mod", ShowNewFolderButton = false })
                if (d.ShowDialog(this) == DialogResult.OK && !mods.Items.Contains(d.SelectedPath)) mods.Items.Add(d.SelectedPath);
        });
        Ui.Button(row, "Retirer", delegate { while (mods.SelectedIndices.Count > 0) mods.Items.RemoveAt(mods.SelectedIndices[0]); });
        Ui.Button(row, "Chercher les conflits", delegate {
            if (!Licensing.Active) { status.Text = "Vérifie ton accès Premium avant de chercher les conflits."; return; }
            if (mods.Items.Count < 2) { status.Text = "Ajoute au moins deux mods."; return; }
            var paths = new List<string>(); foreach (string m in mods.Items) paths.Add(m);
            try {
                Cursor = Cursors.WaitCursor;
                var found = Conflicts.Find(paths);
                result.Items.Clear();
                foreach (var c in found) { if (result.Items.Count >= 3000) break; result.Items.Add(new ListViewItem(new[] { c.Rel, string.Join("  +  ", c.Mods.ToArray()) })); }
                status.Text = found.Count == 0 ? "Aucun fichier commun entre ces mods." : found.Count + " fichier(s) voulus par plusieurs mods : le dernier installé remplace les autres.";
            } catch (Exception e) { status.Text = e.Message; Ui.Error(this, e); }
            finally { Cursor = Cursors.Default; }
        });
        result = Ui.List(p); result.Columns.Add("Fichier", 420); result.Columns.Add("Mods concernés", 420);
        p.Controls.Add(status);
    }
}
