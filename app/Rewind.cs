using System;
using System.IO;
using System.Text;
using System.Drawing;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Windows.Forms;
using System.Reflection;
using System.Threading;
using System.Runtime.Versioning;

[assembly: TargetFramework(".NETFramework,Version=v4.5")]
[assembly: AssemblyTitle("Rewind PC")]
[assembly: AssemblyProduct("Rewind PC")]
[assembly: AssemblyVersion("2.0.0.0")]

// Rewind scans only the selected directory. Snapshots contain hashes, never file contents.
class Rewind : Form {
    static string Home { get { return Data.Home; } }
    static string Installed { get { return Path.Combine(Home, "Rewind.exe"); } }
    static readonly string Programs = Environment.GetFolderPath(Environment.SpecialFolder.Programs);
    readonly Label folder = new Label(), status = new Label();
    readonly Button choose = new Button(), scan = new Button(), save = new Button();
    readonly ListView report = new ListView();
    readonly BackgroundWorker worker = new BackgroundWorker();
    string root;
    static readonly string[][] Profiles = {
        new[]{"Skyrim Special Edition","SkyrimSE.exe","Data/Skyrim.esm","Data/Update.esm"},
        new[]{"Skyrim (2011)","TESV.exe","Data/Skyrim.esm","Data/Update.esm"},
        new[]{"GTA V Enhanced","GTA5_Enhanced.exe","PlayGTAV.exe","update/update.rpf"},
        new[]{"GTA V Legacy","GTA5.exe","PlayGTAV.exe","update/update.rpf"}
    };
    public Rewind() {
        WindowTheme.Attach(this);
        Text="Rewind PC"; Font=new Font("Segoe UI",10); Size=new Size(880,620); MinimumSize=new Size(690,460); StartPosition=FormStartPosition.CenterScreen;
        var panel=new TableLayoutPanel {Dock=DockStyle.Fill, Padding=new Padding(20),ColumnCount=1,RowCount=7};
        Controls.Add(panel);
        for(int i=0;i<6;i++) panel.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        panel.RowStyles.Add(new RowStyle(SizeType.Percent,100));
        panel.Controls.Add(new Label {Text="Rewind  /  Diagnostic", AutoSize=true,Font=new Font("Segoe UI",21,FontStyle.Bold)});
        panel.Controls.Add(new Label {Text="Sélectionne le dossier du jeu. Rewind lit les fichiers sur ce PC.",AutoSize=true});
        folder.Text="Aucun dossier sélectionné"; folder.AutoEllipsis=true; folder.Dock=DockStyle.Top; folder.Height=32; panel.Controls.Add(folder);
        var buttons=new FlowLayoutPanel {AutoSize=true,Dock=DockStyle.Top}; panel.Controls.Add(buttons);
        choose.Text="Choisir le dossier"; scan.Text="Analyser"; save.Text="Créer une référence";
        foreach(var b in new[]{choose,scan,save}) {b.AutoSize=true;b.Padding=new Padding(6);buttons.Controls.Add(b);}
        scan.Enabled=save.Enabled=false;
        var premium=Ui.Row(panel);
        Ui.Button(premium,"Sauvegardes",delegate {
            if(root==null){status.Text="Choisis d’abord le dossier du jeu.";return;}
            using(var f=new SavesForm(root))f.ShowDialog(this);});
        Ui.Button(premium,"Conflits de mods",delegate {if(Unlocked()) using(var f=new ConflictsForm())f.ShowDialog(this);});
        activate=Ui.Button(premium,"Activer Premium",delegate {using(var f=new ActivationForm())f.ShowDialog(this);RefreshPremium();});
        RefreshPremium();
        refresh.Tick+=delegate {RefreshPremium();CheckPremium();};
        Shown+=delegate {refresh.Start();CheckPremium();};
        FormClosed+=delegate {refresh.Stop();refresh.Dispose();};
        status.AutoSize=true;panel.Controls.Add(status);
        var rows=new List<string[]>();
        report.VirtualMode=true;
        report.RetrieveVirtualItem+=(s,e)=>{e.Item=new ListViewItem(rows[e.ItemIndex]);};
        report.Dock=DockStyle.Fill;report.View=View.Details;report.FullRowSelect=true;report.GridLines=true;
        report.Columns.Add("État",110);report.Columns.Add("Fichier",240);report.Columns.Add("Explication",430); panel.Controls.Add(report);
        choose.Click+=delegate {using(var d=new FolderBrowserDialog {Description="Dossier d’installation du jeu",ShowNewFolderButton=false}) if(d.ShowDialog()==DialogResult.OK) {
            root=Path.GetFullPath(d.SelectedPath);folder.Text=root;report.VirtualListSize=0;status.Text="Dossier sélectionné.";scan.Enabled=save.Enabled=true;}};
        scan.Click+=delegate {Start(false);};save.Click+=delegate {
            if(MessageBox.Show("Le jeu fonctionne avec cette installation ? Rewind enregistrera son état comme référence pour ce dossier, en remplaçant le relevé précédent.","Créer une référence",MessageBoxButtons.YesNo)==DialogResult.Yes) Start(true);};
        worker.WorkerReportsProgress=true;
        worker.DoWork+=(s,e)=>{e.Result=Inspect(root,(bool)e.Argument,delegate(string p){worker.ReportProgress(0,p);});};
        worker.ProgressChanged+=(s,e)=>{status.Text=(string)e.UserState;};
        worker.RunWorkerCompleted+=(s,e)=>{choose.Enabled=scan.Enabled=save.Enabled=true;
            if(e.Error!=null) {status.Text="Scan interrompu : "+e.Error.Message;return;}
            var r=(Result)e.Result; rows=r.Rows;report.VirtualListSize=rows.Count;report.Invalidate(); status.Text=r.Summary;
        };
    }
    // L'interface suit l'expiration sans envoyer de requête à chaque seconde.
    readonly System.Windows.Forms.Timer refresh=new System.Windows.Forms.Timer {Interval=1000};
    bool checking;
    readonly Stopwatch lastCheck = new Stopwatch();
    void CheckPremium() {
        if(checking || !Licensing.NeedsRefresh || (lastCheck.IsRunning && lastCheck.ElapsedMilliseconds < 45000))return;
        if(!Licensing.HasKeyFile && !Licensing.Active) { lastCheck.Restart(); return; }
        checking=true;
        RefreshPremium();
        var worker=new BackgroundWorker();
        worker.DoWork+=delegate {Licensing.Recheck();};
        worker.RunWorkerCompleted+=(s,e)=> {
            worker.Dispose();
            if(IsDisposed||Disposing)return;
            lastCheck.Restart();
            checking=false;
            if(e.Error!=null && !Licensing.Active && !this.worker.IsBusy)
                status.Text="Vérification Premium indisponible. Standard reste accessible.";
            RefreshPremium();
        };
        worker.RunWorkerAsync();
    }
    Button activate;
    void RefreshPremium() {
        bool ok=Licensing.Active;
        activate.Text=ok?"Premium activé ✓":checking?"Vérification…":"Activer Premium";
        activate.Enabled=!ok&&!checking;
    }
    bool Unlocked() {
        if(checking&&!Licensing.Active){status.Text="Vérification de ta clé en cours…";return false;}
        if(!Licensing.Active) using(var f=new ActivationForm())f.ShowDialog(this);
        RefreshPremium();return Licensing.Active;
    }
    void Start(bool snapshot) {report.VirtualListSize=0;choose.Enabled=save.Enabled=scan.Enabled=false; status.Text="Lecture en cours…"; worker.RunWorkerAsync(snapshot);}
    internal sealed class Result {public List<string[]> Rows=new List<string[]>(); public string Summary;public int Total;public void Add(string kind,string file,string why){Total++;Rows.Add(new[]{kind,file,why});}}
    static string Digest(Stream input) {using(var h=SHA256.Create())return BitConverter.ToString(h.ComputeHash(input)).Replace("-","");}
    static string Key(string p) {using(var s=new MemoryStream(Encoding.UTF8.GetBytes(p.ToUpperInvariant())))return Digest(s);}
    static Dictionary<string,string> ReadReference(string file) {
        var map=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
        foreach(string line in File.ReadLines(file)) {var a=line.Split('\t'); if(a.Length!=2||a[1].Length!=64)throw new IOException("Référence illisible.");map.Add(Encoding.UTF8.GetString(Convert.FromBase64String(a[0])),a[1]);}return map;
    }
    internal static Result Inspect(string dir,bool snapshot,Action<string> progress) {
        var r=new Result();string prefix=Path.GetFullPath(dir).TrimEnd(Path.DirectorySeparatorChar)+Path.DirectorySeparatorChar;
        if(Data.Prefix(Home).StartsWith(prefix,StringComparison.OrdinalIgnoreCase))throw new IOException("Choisis le dossier du jeu plutôt que son dossier parent.");
        var file=Path.Combine(Home,"References",Key(prefix)+".txt");
        bool compare=!snapshot&&File.Exists(file);
        var old=compare?ReadReference(file):new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
        var seen=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase); var stack=new Stack<string>();stack.Push(prefix);
        string title="Dossier « "+Path.GetFileName(prefix.TrimEnd(Path.DirectorySeparatorChar))+" »";int identified=0;
        foreach(var p in Profiles) if(File.Exists(Path.Combine(dir,p[1]))) {title=p[0];identified++;
            for(int i=2;i<p.Length;i++) if(!File.Exists(Path.Combine(dir,p[i]))) r.Add("À vérifier",p[i],"Ce fichier repère est habituel pour cette édition. Vérifie la version dans le lanceur.");}
        if(identified>1)throw new IOException("Plusieurs éditions détectées. Sélectionne une seule installation.");
        int count=0;bool incomplete=false;
        while(stack.Count>0) {
            string sub=stack.Pop();string[] entries;
            try {entries=Directory.GetFileSystemEntries(sub);} catch(Exception e){if(!(e is IOException||e is UnauthorizedAccessException))throw;incomplete=true;r.Add("Illisible",sub,e.Message);continue;}
            foreach(var path in entries) {
                string rel=path.Substring(prefix.Length);try {
                    var attrs=File.GetAttributes(path);
                    if((attrs&FileAttributes.ReparsePoint)!=0){incomplete=true;r.Add("Lien ignoré",rel,"Ce lien peut sortir du dossier choisi.");continue;}
                    if((attrs&FileAttributes.Directory)!=0){stack.Push(path);continue;}
                    if(count++%100==0)progress("Lecture : "+count+" fichiers…");
                    if(!compare&&!snapshot)continue;
                    string hash;using(var stream=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.Read,65536,FileOptions.SequentialScan))hash=Digest(stream);
                    seen.Add(rel,hash);
                    if(compare){string previous;if(!old.TryGetValue(rel,out previous))r.Add("Ajouté",rel,"Absent du relevé précédent. Un mod ou une mise à jour peut l’avoir ajouté.");
                        else if(hash!=previous)r.Add("Modifié",rel,"Le contenu diffère de la référence. Vérifie les mods et les mises à jour.");}
                }catch(Exception e){if(!(e is IOException||e is UnauthorizedAccessException))throw;incomplete=true;r.Add("Illisible",rel,e.Message);}
            }
        }
        if(compare&&!incomplete)foreach(var p in old.Keys)if(!seen.ContainsKey(p))r.Add("Manquant",p,"Présent dans ta référence, absent du dossier actuel.");
        string note=compare?"Comparaison terminée.":"Crée une référence quand le jeu fonctionne pour repérer les changements.";
        if(snapshot) {
            if(incomplete||count==0)note="Référence non enregistrée : lecture incomplète ou dossier vide.";
            else {Directory.CreateDirectory(Path.GetDirectoryName(file));string temp=file+"."+Guid.NewGuid()+".tmp";
                try {using(var w=new StreamWriter(temp,false,new UTF8Encoding(false)))foreach(var p in seen)w.WriteLine(Convert.ToBase64String(Encoding.UTF8.GetBytes(p.Key))+"\t"+p.Value);
                    if(File.Exists(file))File.Replace(temp,file,null);else File.Move(temp,file);}finally{if(File.Exists(temp))File.Delete(temp);}note="Référence enregistrée sur ce PC.";}
        }
        r.Summary=title+" • "+count+" fichiers • "+r.Total+" observations. "+note+(compare&&incomplete?" Lecture partielle : recherche des fichiers manquants suspendue.":"");return r;
    }
    static void Install() {
        if(MessageBox.Show("Installer Rewind pour ton compte Windows et créer un raccourci dans Démarrer ?","Installer Rewind PC",MessageBoxButtons.YesNo,MessageBoxIcon.Question)!=DialogResult.Yes)return;
        Directory.CreateDirectory(Home);
        try {File.Copy(Application.ExecutablePath,Installed,true);}
        catch(IOException){throw new IOException("Ferme Rewind PC, puis relance cet installateur.");}
        Type type=Type.GetTypeFromProgID("WScript.Shell");object shell=Activator.CreateInstance(type);
        object shortcut=type.InvokeMember("CreateShortcut",BindingFlags.InvokeMethod,null,shell,new object[]{Path.Combine(Programs,"Rewind PC.lnk")});
        Type link=shortcut.GetType();link.InvokeMember("TargetPath",BindingFlags.SetProperty,null,shortcut,new object[]{Installed});
        link.InvokeMember("Save",BindingFlags.InvokeMethod,null,shortcut,null);
        Process.Start(Installed);
    }
    // Si une recherche du coupable a été coupée, les fichiers sont remis avant tout le reste.
    static void Recover() {
        if(!Hunt.Pending)return;
        var failures=new List<string>();
        if(MessageBox.Show("Une recherche du coupable a été interrompue. Remettre tes fichiers maintenant ? Ferme d’abord le jeu.","Rewind PC",MessageBoxButtons.YesNo,MessageBoxIcon.Warning)!=DialogResult.Yes)return;
        if(!Hunt.RestoreAll(failures))MessageBox.Show("Certains fichiers n’ont pas pu être remis :\n"+String.Join("\n",failures.ToArray()),"Rewind PC");
    }
    [STAThread] static void Main() {
        Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
        try {
            if(!String.Equals(Application.ExecutablePath,Installed,StringComparison.OrdinalIgnoreCase)){Install();return;}
            bool first;using(var mutex=new Mutex(true,"RewindPC",out first)) {
                if(!first){MessageBox.Show("Rewind est déjà ouvert.","Rewind PC");return;}
                Recover();
                Application.Run(new Rewind());
            }
        }
        catch(Exception e){MessageBox.Show(e.Message,"Rewind PC",MessageBoxButtons.OK,MessageBoxIcon.Error);}
    }
}

// Conserve le cadre et les boutons natifs (déplacement, redimensionnement et ancrage).
// Ces deux clients sont distribués et compilés séparément avec leurs listes de sources existantes.
internal static class WindowTheme {
    const int DarkMode=20, BorderColor=34, CaptionColor=35, TextColor=36;
    const int DefaultColor=-1; // DWMWA_COLOR_DEFAULT
    [System.Runtime.InteropServices.DllImport("dwmapi.dll",ExactSpelling=true)]
    static extern int DwmSetWindowAttribute(IntPtr hwnd,int attribute,ref int value,int size);

    // DWM attend un COLORREF, dont les composantes sont dans l'ordre BGR.
    static int NativeColor(int rgb) {
        return ColorTranslator.ToWin32(Color.FromArgb(255,(rgb>>16)&255,(rgb>>8)&255,rgb&255));
    }
    internal static void Apply(bool active,bool highContrast,Func<int,int,int> set) {
        set(DarkMode,highContrast ? 0 : 1);
        // Les couleurs personnalisées peuvent être indisponibles sur les anciennes versions.
        if(set(CaptionColor, highContrast ? DefaultColor : NativeColor(0x141414)) < 0)return;
        set(TextColor, highContrast ? DefaultColor : NativeColor(active ? 0xff8953 : 0xb9b5b0));
        set(BorderColor, highContrast ? DefaultColor : NativeColor(active ? 0xff692c : 0x563323));
    }
    internal static void Attach(Form form) {
        if(Environment.OSVersion.Platform!=PlatformID.Win32NT)return;
        bool active=false;
        Action paint=delegate {
            if(!form.IsHandleCreated || form.IsDisposed || form.Disposing)return;
            try {
                IntPtr hwnd=form.Handle;
                Apply(active,SystemInformation.HighContrast,(attribute,value)=>
                    DwmSetWindowAttribute(hwnd,attribute,ref value,sizeof(int)));
            } catch(DllNotFoundException) {
                // Sans DWM, Windows garde son cadre standard.
            } catch(EntryPointNotFoundException) {}
        };
        form.HandleCreated+=delegate { paint(); };
        form.Activated+=delegate { active=true;paint(); };
        form.Deactivate+=delegate { active=false;paint(); };
        form.SystemColorsChanged+=delegate { paint(); };
        if(form.IsHandleCreated)paint();
    }
}
