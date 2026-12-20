# Rewind · Diagnostic des mods de GTA V

Application locale en français et anglais pour le mode Histoire sur PC (Legacy et Enhanced). Elle affiche les emplacements trouvés et attendus, la cause possible et les étapes manuelles de correction. La page affiche un **exemple fictif** jusqu'à la première analyse.

## Construire et vérifier

Node.js 22 ou 24, sans installation de paquets.

```sh
node build.mjs
node --test tests/*.test.cjs
python3 -m http.server 8080 --directory dist --bind 127.0.0.1
```

Ouvrir http://localhost:8080 ou ouvrir directement le fichier autonome `dist/Rewind.html` dans Chrome ou Edge. La version portable inclut le CSS, le JavaScript, l’illustration et les polices Inter avec leur licence SIL OFL. Vercel lit `vercel.json` et publie le dossier `dist`. Le serveur Render est facultatif. Aucune clé, variable d’environnement, base de données ou intégration de paiement n'est requise pour cette édition.

## Tester sans installer le jeu

Choisir **Analyser mon jeu → Utiliser une liste de chemins**, puis coller par exemple :

```text
GTA5_Enhanced.exe
ScriptHookV.dll
dinput8.dll
ScriptHookVDotNet.asi
ScriptHookVDotNet2.dll
LemonUI.SHVDN3.dll
```

Résultat attendu : LemonUI à déplacer dans scripts et ScriptHookVDotNet3.dll introuvable. Pour une seconde vérification, remplacer la dernière ligne par scripts/LemonUI.SHVDN3.dll et ajouter ScriptHookVDotNet3.dll.

## Périmètre et confidentialité

- Seuls les noms et chemins relatifs standards reconnus sont pris en compte. Le sélecteur moderne énumère la racine et quelques sous-dossiers. Le repli webkitdirectory peut fournir tous les chemins du dossier au navigateur. Aucun contenu de fichier n'est lu, modifié ou téléversé.
- L'historique est facultatif, local au profil du navigateur et limité à 10 rapports. L'export texte reste utilisable quand le stockage est bloqué.
- Les prérequis facultatifs sont déduits des composants reconnus ou d'un profil choisi. Les chargeurs alternatifs, les chemins personnalisés, les fichiers de même nom, les versions et les archives ne permettent pas de conclure à la cause d'un crash. Vérifier la documentation avant toute modification.
- Aucun support du mode en ligne. L'outil ne fournit aucun mod, exécutable ou correctif automatique. Les liens externes ne s'ouvrent qu'à la demande.

## Références des règles

- [Script Hook V](https://www.dev-c.com/gtav/scripthookv/)
- [ScriptHookVDotNet](https://github.com/scripthookvdotnet/scripthookvdotnet/wiki/User-Guides)
- [ScriptHookVDotNet Enhanced](https://github.com/Chiheb-Bacha/ScriptHookVDotNetEnhanced#installation)
- [LemonUI](https://github.com/LemonUIbyLemon/LemonUI#installation)
