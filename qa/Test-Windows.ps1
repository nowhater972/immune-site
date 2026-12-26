param([string]$Candidate)

# Run inside a clean Windows test account. The installer uses the current user's profile.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, WindowsBase, System.Drawing, System.Windows.Forms
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class RewindWindow {
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr parent, IntPtr after, string cls, string name);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window, out int process);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr window);
    public static IntPtr Dialog(int process, string caption) {
        string cls = String.IsNullOrEmpty(caption) ? "#32770" : null;
        IntPtr at = IntPtr.Zero;
        while ((at = FindWindowEx(IntPtr.Zero, at, cls, String.IsNullOrEmpty(caption) ? null : caption)) != IntPtr.Zero) {
            int owner;
            GetWindowThreadProcessId(at, out owner);
            if (owner == process && IsWindowVisible(at)) return at;
        }
        return IntPtr.Zero;
    }
    delegate bool ChildCallback(IntPtr child, IntPtr context);
    [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr parent, ChildCallback callback, IntPtr context);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr child, System.Text.StringBuilder buffer, int capacity);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern IntPtr SendMessage(IntPtr control, uint message, IntPtr length, System.Text.StringBuilder text);
    public static IntPtr VisibleChild(IntPtr dialog, string family) {
        IntPtr entry = IntPtr.Zero;
        EnumChildWindows(dialog, delegate(IntPtr child, IntPtr context) {
            var name = new System.Text.StringBuilder(150);
            GetClassName(child, name, name.Capacity);
            var cls = name.ToString().ToUpperInvariant();
            if ((cls == family || cls.StartsWith("WINDOWSFORMS10." + family + ".")) && IsWindowVisible(child)) {
                entry = child;
                return false;
            }
            return true;
        }, IntPtr.Zero);
        return entry;
    }
    [DllImport("user32.dll", EntryPoint="SendMessageW")] static extern IntPtr ControlMessage(IntPtr control, uint message, IntPtr wp, IntPtr lp);
    [DllImport("user32.dll", EntryPoint="SendMessageW", CharSet=CharSet.Unicode)] static extern IntPtr SetControlText(IntPtr control, uint message, IntPtr wp, string text);
    public static int RowCount(IntPtr window) {
        IntPtr list = VisibleChild(window, "SYSLISTVIEW32");
        return list == IntPtr.Zero ? -1 : ControlMessage(list, 0x1004, IntPtr.Zero, IntPtr.Zero).ToInt32();
    }
    public static void ChooseDesktopFolder(IntPtr tree, string name) {
        // Expand Desktop, select it, then use the tree's built-in type-ahead search.
        IntPtr root = ControlMessage(tree, 0x110A, IntPtr.Zero, IntPtr.Zero);
        ControlMessage(tree, 0x1102, (IntPtr)2, root);
        ControlMessage(tree, 0x110B, (IntPtr)9, root);
        foreach (char ch in name) ControlMessage(tree, 0x0102, (IntPtr)(int)ch, (IntPtr)1);
    }
    public static void SetFolderPath(IntPtr edit, string path) {
        SetControlText(edit, 0x000C, IntPtr.Zero, path);
    }
    public static bool ContainsSample(IntPtr edit, string expected) {
        var value = new System.Text.StringBuilder(256);
        SendMessage(edit, 0x000D, (IntPtr)value.Capacity, value);
        return value.ToString() == expected;
    }
    [DllImport("user32.dll")] public static extern IntPtr GetDlgItem(IntPtr window, int id);
    [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr control, uint message, IntPtr wp, IntPtr lp);
    [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr window, IntPtr hdc, uint flags);
}
'@

function Wait-For([string]$label, [scriptblock]$read) {
    $timer = [Diagnostics.Stopwatch]::StartNew()
    do {
        try {
            $result = & $read
            if ($result) { return $result }
        } catch [System.Windows.Automation.ElementNotAvailableException] { }
        Start-Sleep -Milliseconds 250
    } while ($timer.Elapsed.TotalSeconds -lt 30)
    throw "Délai dépassé : $label"
}

$desktop = [Windows.Automation.AutomationElement]::RootElement
$children = [Windows.Automation.TreeScope]::Children
$descendants = [Windows.Automation.TreeScope]::Descendants
function By-Property($root, $scope, $property, $value) {
    $filter = [Windows.Automation.PropertyCondition]::new($property, $value)
    return $root.FindFirst($scope, $filter)
}
function By-Name($root, [string]$name) {
    return By-Property $root $descendants ([Windows.Automation.AutomationElement]::NameProperty) $name
}
function Dialog-Of([int]$processId, [string]$caption = '') {
    $handle = [RewindWindow]::Dialog($processId, $caption)
    if ($handle -ne [IntPtr]::Zero) { return [Windows.Automation.AutomationElement]::FromHandle($handle) }
}
function Click-Control([IntPtr]$handle) {
    if ($handle -eq [IntPtr]::Zero -or ![RewindWindow]::PostMessage($handle, 0x00F5, [IntPtr]::Zero, [IntPtr]::Zero)) {
        throw 'Bouton Windows introuvable.'
    }
}
function Click-Button($root, [string]$text) {
    $button = Wait-For $text { By-Name $root $text }
    Click-Control $button.Current.NativeWindowHandle
}
function Save-Picture($window, [string]$name) {
    $rect = $window.Current.BoundingRectangle
    $bitmap = [Drawing.Bitmap]::new([int]$rect.Width, [int]$rect.Height)
    $graphics = [Drawing.Graphics]::FromImage($bitmap)
    try {
        $dc = $graphics.GetHdc()
        try {
            if (![RewindWindow]::PrintWindow($window.Current.NativeWindowHandle, $dc, 2)) {
                throw 'Capture de la fenêtre impossible.'
            }
        } finally { $graphics.ReleaseHdc($dc) }
        $bitmap.Save((Join-Path $pictures $name), [Drawing.Imaging.ImageFormat]::Png)
    } finally { $graphics.Dispose(); $bitmap.Dispose() }
}

$appHome = Join-Path $env:LOCALAPPDATA 'RewindPC'
$installed = Join-Path $appHome 'Rewind.exe'
$shortcut = Join-Path ([Environment]::GetFolderPath('Programs')) 'Rewind PC.lnk'
$demoName = 'Rewind Demo'
$deskPath = [Environment]::GetFolderPath('DesktopDirectory')
$demo = Join-Path $deskPath $demoName
if ((Test-Path $installed) -or (Test-Path $shortcut) -or (Test-Path $demo) -or (Test-Path (Join-Path $appHome 'license.txt'))) {
    throw 'Ce test nécessite un profil Windows sans installation Rewind ni dossier de démonstration existant.'
}
$work = Join-Path $env:RUNNER_TEMP 'rewind-release-test'
$pictures = Join-Path $env:RUNNER_TEMP 'rewind-captures'
New-Item $work,$pictures,$demo -ItemType Directory | Out-Null
$setup = Join-Path $work 'Rewind-Setup.exe'
$site = 'https://rewind-pc.vercel.app'
if ($Candidate) {
    Copy-Item -LiteralPath $Candidate -Destination $setup
    $hash = (Get-FileHash $setup -Algorithm SHA256).Hash
    Write-Host "Installateur candidat : $((Get-Item $setup).Length) octets. SHA-256 $hash"
} else {
    Invoke-WebRequest "$site/Rewind-Setup.exe" -OutFile $setup -UseBasicParsing
    $hash = (Get-FileHash $setup -Algorithm SHA256).Hash
    $page = (Invoke-WebRequest "$site/telecharger.html" -UseBasicParsing).Content
    if ($hash -ne (Get-FileHash 'web/Rewind-Setup.exe' -Algorithm SHA256).Hash -or $page -notmatch $hash) {
        throw 'Le fichier en ligne, le dépôt et la page doivent correspondre.'
    }
    Write-Host "Installateur public vérifié : $((Get-Item $setup).Length) octets."
}
$installer = Start-Process $setup -PassThru
$dialog = Wait-For 'confirmation installation' { Dialog-Of $installer.Id }
if ($dialog.Current.Name -ne 'Installer Rewind PC') { throw 'Confirmation inattendue.' }
Click-Control ([RewindWindow]::GetDlgItem($dialog.Current.NativeWindowHandle, 6))
$main = Wait-For 'fenêtre Rewind PC' {
    $el = By-Property $desktop $children ([Windows.Automation.AutomationElement]::NameProperty) 'Rewind PC'
    if ($el -and (By-Name $el 'Choisir le dossier')) { $el }
}
if ((Get-FileHash $installed).Hash -ne $hash -or !(Test-Path $shortcut)) { throw 'Installation incomplète.' }
$link = (New-Object -ComObject WScript.Shell).CreateShortcut($shortcut)
if ($link.TargetPath -ne $installed) { throw 'Cible du raccourci incorrecte.' }
Write-Host 'Installation, application ouverte et raccourci Démarrer vérifiés.'
Save-Picture $main 'rewind-accueil.png'

Click-Button $main 'Activer Premium'
$activation = Wait-For 'formulaire Premium' {
    Dialog-Of $main.Current.ProcessId 'Activer Premium'
}
Save-Picture $activation 'rewind-activation.png'
$edit = Wait-For 'champ pour la clé' {
    $field = [RewindWindow]::VisibleChild($activation.Current.NativeWindowHandle, 'EDIT')
    if ($field -ne [IntPtr]::Zero) { $field }
}
# Public example from PremiumTest.cs; paste only. No submission to the licensing server.
$keySample = 'REWIND-ABCD-EFGH-JKLM-NPQR'
[Windows.Forms.Clipboard]::SetText([string]::Join([Environment]::NewLine, @('Message de démonstration', $keySample, 'Fin du message')))
if (![RewindWindow]::PostMessage($edit, 0x0302, [IntPtr]::Zero, [IntPtr]::Zero)) { throw 'Collage impossible.' }
Wait-For 'collage du message complet' { [RewindWindow]::ContainsSample($edit, $keySample) } | Out-Null
[RewindWindow]::PostMessage($activation.Current.NativeWindowHandle, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero) | Out-Null
Write-Host 'Fenêtre Premium et collage de plusieurs lignes vérifiés. Aucune activation envoyée.'

$config = Join-Path $demo 'graphismes.ini'
$oldMod = Join-Path $demo 'ancien-mod.txt'
Set-Content $config 'ombres=hautes'
Set-Content $oldMod 'ancienne version'
Click-Button $main 'Choisir le dossier'
$picker = Wait-For 'sélecteur de dossier' { Dialog-Of $main.Current.ProcessId }
$pickerHandle = $picker.Current.NativeWindowHandle
$node = By-Name $picker $demoName
$selected = $false
if ($node) {
    $select = $null
    if ($node.TryGetCurrentPattern([Windows.Automation.SelectionItemPattern]::Pattern, [ref]$select)) {
        $select.Select()
        $selected = $true
    }
}
if (!$selected) {
    $tree = [RewindWindow]::VisibleChild($pickerHandle, 'SYSTREEVIEW32')
    if ($tree -ne [IntPtr]::Zero) {
        [RewindWindow]::ChooseDesktopFolder($tree, $demoName)
    } else {
        $inputHandle = [RewindWindow]::VisibleChild($pickerHandle, 'EDIT')
        if ($inputHandle -eq [IntPtr]::Zero) { throw 'Champ et arborescence du sélecteur absents.' }
        [RewindWindow]::SetFolderPath($inputHandle, $demo)
    }
}
Click-Control ([RewindWindow]::GetDlgItem($pickerHandle, 1))
Wait-For 'dossier sélectionné' { By-Name $main $demo } | Out-Null
$references = Join-Path $appHome 'References'
$before = @(Get-ChildItem $references -Filter '*.txt' -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
Click-Button $main 'Créer une référence' 
$confirm = Wait-For 'confirmation de la référence' { Dialog-Of $main.Current.ProcessId 'Créer une référence' }
Click-Control ([RewindWindow]::GetDlgItem($confirm.Current.NativeWindowHandle, 6))
try {
    Wait-For 'référence enregistrée' {
        foreach ($candidate in (Get-ChildItem $references -Filter '*.txt' -ErrorAction SilentlyContinue)) {
            if ($before -contains $candidate.FullName) { continue }
            $names = @(Get-Content $candidate.FullName | ForEach-Object {
                $encoded = $_.Split([char]9)[0]
                [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($encoded))
            })
            if (($names -contains 'graphismes.ini') -and ($names -contains 'ancien-mod.txt') -and (By-Name $main 'Analyser').Current.IsEnabled) { return $true }
        }
    } | Out-Null
} catch {
    Save-Picture $main 'controle-reference.png'
    throw
}
Write-Host 'Référence du bon dossier et des deux fichiers vérifiée.'
Set-Content $config 'ombres=basses'
Remove-Item -LiteralPath $oldMod
Set-Content (Join-Path $demo 'nouvelle-texture.txt') 'nouveau mod'
Click-Button $main 'Analyser'
try {
    Wait-For 'rapport de trois changements' {
        ([RewindWindow]::RowCount($main.Current.NativeWindowHandle) -eq 3) -and (By-Name $main 'Analyser').Current.IsEnabled
    } | Out-Null
} catch {
    Save-Picture $main 'controle-rapport.png'
    throw
}
Save-Picture $main 'rewind-rapport.png'
Write-Host 'Parcours Standard vérifié : sélection, référence et trois changements détectés.'
$main.GetCurrentPattern([Windows.Automation.WindowPattern]::Pattern).Close()
