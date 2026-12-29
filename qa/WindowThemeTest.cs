// Exécuter séparément pour chaque EXE dans un profil de test. N'installe rien.
// Le test des valeurs envoyées à DWM fonctionne aussi sans bureau Windows.
using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

static class WindowThemeTest {
    static int checks;
    static void Check(bool ok,string message) {
        if(!ok)throw new Exception(message);
        checks++;
    }
    static void Colors(Assembly app) {
        var apply=app.GetType("WindowTheme").GetMethod("Apply",BindingFlags.NonPublic|BindingFlags.Static);
        var values=new Dictionary<int,int>();
        bool supported=true;
        Func<int,int,int> set=(k,v)=>{values.Add(k,v);return supported?0:-1;};
        foreach(bool active in new[]{true,false}) {
            values.Clear();
            apply.Invoke(null,new object[]{active,false,set});
            Check(values.Count==4 && values[20]==1,"Mode sombre");
            Check(values[35]==0x141414,"Fond noir");
            Check(values[36]==(active?0x5389ff:0xb0b5b9),"Titre");
            Check(values[34]==(active?0x2c69ff:0x233356),"Bordure");
            values.Clear();
            apply.Invoke(null,new object[]{active,true,set});
            Check(values[20]==0 && values[35]==-1 && values[36]==-1 && values[34]==-1,"Contraste du système");
        }
        values.Clear();supported=false;
        apply.Invoke(null,new object[]{true,false,set});
        Check(values.Count==2 && values.ContainsKey(35),"Ancien système");
    }
    static void Forms(Assembly app) {
        bool beta=app.GetType("SetupWindow")!=null;
        using(var form=(Form)Activator.CreateInstance(app.GetType("Rewind"))) {
            form.Show();Application.DoEvents();
            Check(form.ControlBox && form.MinimizeBox && form.MaximizeBox,"Commandes du système");
            Check(form.FormBorderStyle==FormBorderStyle.Sizable,"Bordure native");
            var before=form.ClientSize;
            form.ClientSize=new Size(before.Width+15,before.Height+15);
            Check(form.ClientSize.Width==before.Width+15,"Redimensionnement");
            form.Refresh();Application.DoEvents();
            form.Close();
        }
        string second=beta?"SetupWindow":"ActivationForm";
        using(var popup=(Form)Activator.CreateInstance(app.GetType(second))) {
            popup.Show();Application.DoEvents();
            Check(popup.ControlBox && popup.FormBorderStyle!=FormBorderStyle.None,second);
            if(beta)Check(!popup.MaximizeBox && !popup.MinimizeBox && popup.FormBorderStyle==FormBorderStyle.FixedDialog,"Installation fixe");
            popup.Close();
        }
    }
    [STAThread] static void Main(string[] args) {
        var app=Assembly.LoadFrom(Path.GetFullPath(args[0]));
        var home=Path.Combine(Path.GetTempPath(),Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(home);
        try {
            app.GetType("Data").GetField("Home").SetValue(null,home);
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Colors(app); Forms(app);
            Console.WriteLine(Path.GetFileName(args[0])+" : "+checks+" contrôles OK");
        }finally{Directory.Delete(home,true);}
    }
}
