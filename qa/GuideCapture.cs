// À compiler à part et exécuter sur un bureau de test sans autres fenêtres.
// Charge la version compilée sans lancer l'installation. Données fictives uniquement.
using System;
using System.IO;
using System.Drawing;
using System.Drawing.Imaging;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;
using System.Diagnostics;

static class GuideCapture {
    const BindingFlags Fields=BindingFlags.Instance|BindingFlags.NonPublic;
    static T Field<T>(Form form,string name) {
        return (T)form.GetType().GetField(name,Fields).GetValue(form);
    }
    static void Picture(Form form,string output,string name) {
        form.Refresh();Application.DoEvents();
        using(var b=new Bitmap(form.ClientSize.Width,form.ClientSize.Height))
        using(var g=Graphics.FromImage(b)) {
            g.CopyFromScreen(form.PointToScreen(Point.Empty),Point.Empty,b.Size);
            b.Save(Path.Combine(output,name+".png"),ImageFormat.Png);
        }
    }
    static void Scan(Form main,bool record,string expected) {
        main.GetType().GetMethod("Start",Fields).Invoke(main,new object[]{record});
        var timer=Stopwatch.StartNew();
        while(!Field<Button>(main,"scan").Enabled) {
            Application.DoEvents();Thread.Sleep(10);
            if(timer.ElapsedMilliseconds>10000)throw new TimeoutException();
        }
        if(!Field<Label>(main,"status").Text.Contains(expected))throw new Exception(expected);
    }
    [STAThread] static void Main(string[] args) {
        var binary=Assembly.LoadFrom(Path.GetFullPath(args[0]));
        var output=Path.GetFullPath(args[1]);
        var tmp=Path.Combine(Path.GetTempPath(),Guid.NewGuid().ToString("N"));
        var folder=Path.Combine(tmp,"Mon RPG");
        var ini=Path.Combine(folder,"graphismes.ini");
        var old=Path.Combine(folder,"ancien-mod.txt");
        Directory.CreateDirectory(output);Directory.CreateDirectory(folder);
        try {
            File.WriteAllText(ini,"Ombres=moyen");File.WriteAllText(old,"Exemple");
            binary.GetType("Data").GetField("Home").SetValue(null,Path.Combine(tmp,"profil"));
            Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
            using(var main=(Form)Activator.CreateInstance(binary.GetType("Rewind"))) {
                main.ClientSize=new Size(960,620);main.Show();
                Picture(main,output,"officiel");
                // Le dossier de travail reste jetable. Le libellé affiche un chemin fictif.
                main.GetType().GetField("root",Fields).SetValue(main,folder);
                Field<Label>(main,"folder").Text=@"D:\Jeux\Mon RPG";
                Field<Label>(main,"status").Text="Dossier sélectionné.";
                Field<Button>(main,"scan").Enabled=Field<Button>(main,"save").Enabled=true;
                Picture(main,output,"selection");
                Scan(main,true,"Référence enregistrée sur ce PC.");
                Picture(main,output,"releve");
                File.WriteAllText(ini,"Ombres=ultra");File.Delete(old);
                File.WriteAllText(Path.Combine(folder,"nouvelle-texture.txt"),"Exemple");
                Scan(main,false,"Comparaison terminée.");
                if(Field<ListView>(main,"report").VirtualListSize!=3)throw new Exception("Écarts attendus");
                Picture(main,output,"rapport");main.Close();
            }
        }finally{Directory.Delete(tmp,true);}
    }
}
