using System;
using System.IO;
using System.Diagnostics;
using System.Collections.Generic;
using System.Linq;

static class ReliabilityTest {
    static int checks, failed;
    static string root;
    static void Check(bool ok,string s) {
        checks++;if(!ok){failed++;Console.WriteLine("FAIL "+s);}
    }
    static string FileIn(string folder,string name) {
        string dir=Path.Combine(root,folder);
        Directory.CreateDirectory(dir);return Path.Combine(dir,name);
    }
    static void Stale() {
        var path=FileIn("Essai été","options.ini");var dir=Path.GetDirectoryName(path);
        File.WriteAllText(path,"initial");
        var save=Saves.Create(dir,"Sauvegarde",false,null);
        File.Delete(path);int bad;
        var list=Saves.Compare(save,dir,out bad,null);
        File.WriteAllText(path,"réapparu");
        bool refused=false;
        try{new Hunt(dir,Hunt.Testable(list)).Start();}catch(IOException){refused=true;}
        Hunt.RestoreAll(new List<string>());
        Check(refused && File.Exists(path) && File.ReadAllText(path)=="réapparu","hunt must keep a file recreated after comparison");
        Check(!Hunt.Pending,"no stale journal");
        File.WriteAllText(path,"first");list=Saves.Compare(save,dir,out bad,null);
        File.WriteAllText(path,"later"); // mêmes octets en longueur
        var issues=new List<string>();
        int restored=Restore.Apply(dir,list,issues);
        Check(restored==0 && issues.Count==1 && File.ReadAllText(path)=="later","restore ignores a more recent edit, even at same size");
        Check(!Restore.CanUndo(dir),"failed restore creates no undo step");
        File.WriteAllText(path,"before");
        var now=Saves.Compare(save,dir,out bad,null);
        var hunt=new Hunt(dir,Hunt.Testable(now));hunt.Start();
        Check(File.ReadAllText(path)=="initial","temporarily restored original");
        File.WriteAllText(path,"écriture du jeu");issues.Clear();
        Hunt.RestoreAll(issues);
        Check(File.ReadAllText(path)=="before","hunt restores previous state");
        Check(Directory.GetFiles(Data.Home,"garde-*",SearchOption.AllDirectories).Any(f=>File.ReadAllText(f)=="écriture du jeu"),"save edits made by game during hunt");
        File.WriteAllText(path,"last");now=Saves.Compare(save,dir,out bad,null);issues.Clear();
        Check(Restore.Apply(dir,now,issues)==1 && File.ReadAllText(path)=="initial","current comparison restores");
        Check(Restore.Undo(dir,issues)==1 && File.ReadAllText(path)=="last","current restore undone");
    }
    static void BadFiles(){
        var path=FileIn("configs","exemple.ini");var dir=Path.GetDirectoryName(path);
        File.WriteAllText(path,"aa");
        var good=Saves.Create(dir,"A",false,null);
        var meta=File.ReadAllLines(good.File);
        meta[3]=meta[3].Replace("\t2\t","\t9999999999999999999999999\t");
        File.WriteAllLines(good.File+".bad.rws",meta);
        bool works=false;try{works=Saves.List(dir).Count==1;}catch(OverflowException){}
        Check(works,"corrupt metadata does not hide intact backups");
        var copied=File.ReadAllLines(good.File);
        copied[3]=copied[3].Replace(good.Files.Values.First().Hash,new string('X',64));
        File.WriteAllLines(good.File+".invalid.rws",copied);
        File.Delete(good.File+".bad.rws");
        Check(Saves.List(dir).Count==1,"invalid copy ID rejected");
        File.WriteAllText(path,"bb");int unread;var list=Saves.Compare(good,dir,out unread,null);
        File.WriteAllText(Saves.Blob(list[0].Old.Hash),"corrompu");
        var problems=new List<string>();
        Check(Restore.Apply(dir,list,problems)==0 && problems.Count==1 && File.ReadAllText(path)=="bb","damaged backup never copied");
    }
    static void Big(){
        var first=FileIn("Jeu été","base.ini");var dir=Path.GetDirectoryName(first);
        File.WriteAllText(first,"aa");Check(Rewind.Inspect(dir,true,s=>{}).Summary.Contains("Référence enregistrée"),"baseline");
        File.WriteAllText(first,"bb");
        var watch=Stopwatch.StartNew();
        for(int i=0;i<2700;i++)File.WriteAllText(Path.Combine(dir,"mod-"+i+".txt"),"v2");
        var result=Rewind.Inspect(dir,false,s=>{});
        Check(result.Total==2701,"2701 changes detected");
        Check(result.Rows.Count==result.Total && result.Rows.Any(row=>row[1]=="base.ini"),"all 2701 changes searchable");
        Console.WriteLine("2701 files (incl. creation) "+watch.ElapsedMilliseconds+" ms");
#if BETA
        bool cancelled=false;
        try{Rewind.Inspect(dir,true,s=>{},()=>true);}catch(OperationCanceledException){cancelled=true;}
        Check(cancelled && Rewind.Inspect(dir,false,s=>{}).Changes==2701,"cancellation keeps original baseline");
#endif
    }
    public static int Main(){
        root=Path.Combine(Path.GetTempPath(),"rw-qa-"+Guid.NewGuid().ToString("N"));
        Data.Home=Path.Combine(root,"home");
        try{
            Stale();BadFiles();Big();
            Console.WriteLine((checks-failed)+"/"+checks+" reliability");return failed>0?1:0;
        }finally{if(Directory.Exists(root))Directory.Delete(root,true);}
    }
}
