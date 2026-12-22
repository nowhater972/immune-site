using System;
using System.IO;
using System.Linq;
class ScanTest {
    static void Main() {
        string p=Path.Combine(Path.GetTempPath(),Guid.NewGuid().ToString());Directory.CreateDirectory(p);
        try {
            File.WriteAllText(Path.Combine(p,"SkyrimSE.exe"),"repere");
            File.WriteAllText(Path.Combine(p,"old.mod"),"a");
            var first=Rewind.Inspect(p,true,s=>{});if(!first.Summary.Contains("Référence enregistrée")||!first.Summary.Contains("Skyrim Special Edition"))throw new Exception(first.Summary);
            File.WriteAllText(Path.Combine(p,"SkyrimSE.exe"),"change");File.Delete(Path.Combine(p,"old.mod"));File.WriteAllText(Path.Combine(p,"new.mod"),"b");
            var result=Rewind.Inspect(p,false,s=>{});
            foreach(var kind in new[]{"Modifié","Manquant","Ajouté","À vérifier"})if(!result.Rows.Any(row=>row[0]==kind))throw new Exception(kind);
        }finally{Directory.Delete(p,true);}
    }
}
