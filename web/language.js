'use strict';

(() => {
  const key = 'rewind.language';
  const supported = value => value === 'fr' || value === 'en';
  const url = new URL(location.href);
  let saved;
  try { saved = localStorage.getItem(key); } catch { /* Private browsing. */ }
  const override = url.searchParams.get('lang');
  const choice = supported(override) ? override : supported(saved) ? saved : 'auto';
  const preferences = Array.from(navigator.languages || []).concat(navigator.language || '');
  const auto = preferences.map(tag => tag.toLowerCase().split(/[-_]/)[0]).find(supported) || 'en';
  const language = choice === 'auto' ? auto : choice;
  document.documentElement.lang = language;

  // Original markup is the French fallback. Only translate authored text and labels.
  // Never rewrite hrefs to downloads, input values, order codes, or executable paths.
  const english = {
    "Valide le test du dossier Essai dans les 24 h et donne ton avis pour recevoir 30 jours de Premium.": "Complete the Essai folder test within 24 hours and give feedback for 30 days of Premium.",
    "Vérifie que Rewind affiche": "Make sure Rewind shows",
    "« Test validé »": "“Test verified!”",
    "avant la fin des 24 h. Tu peux aussi vérifier ta progression sur Discord avec": "before the trial ends. You can also check your progress on Discord with",
    "Si le test ne se valide pas": "If the test isn’t verified",
    "Garde ta connexion Internet pendant les deux scans. Si tu as remplacé le fichier trop tôt, extrais le ZIP dans un nouveau dossier et refais les quatre étapes.": "Stay online for both scans. If you replaced the file too soon, extract the ZIP into a new folder and repeat all four steps.",
    "Si ton essai est terminé sans validation, explique le problème dans #suggestions-bugs sur Discord. Garde ton code privé.": "If your trial ended without verification, describe the issue in #suggestions-bugs on Discord. Keep your code private.",
    "Le serveur vérifie la référence et la modification du fichier fourni dans Essai grâce à leurs empreintes. Il enregistre les dates des deux étapes. Aucun fichier ni chemin de ton PC n’est envoyé.": "The server uses fingerprints of the included sample file to check the baseline and the change. It records when both steps were completed. No files or paths from your PC are sent.",
    "Attendre 24 h ne suffit pas. Le serveur doit confirmer la référence puis le changement de graphismes.ini pendant ton essai. Les versions antérieures à la 7.8 ne transmettent pas ces confirmations.": "Waiting 24 hours is not enough. The server must confirm the baseline and then the change to graphismes.ini during your trial. Versions before 7.8 do not send these confirmations.",
    "Après 24 h, envoie": "After 24 hours, send",
    "sur le même compte Discord. Ouvre le lien privé du bot et réponds aux trois questions sur le dossier Essai. Le nom d’un vrai jeu est facultatif.": "using the same Discord account. Open the bot’s private link and answer three questions about the Essai folder. Naming a real game is optional.",
    "Le lien est valable une heure et ne sert qu’une fois. Après l’envoi, tu reçois le rôle Bêta testeurs, ta clé Premium et le lien de la version stable. Si le lien expire ou si tes messages privés sont fermés, retape": "The link is valid for one hour and can only be used once. After submitting, you’ll get the beta tester role, your Premium key and the stable download link. If the link expires or your direct messages are off, send",
    "Valide l’étape 02 pendant les 24 h. À la fin, envoie": "Complete step 02 during your 24 hours. When the trial ends, send",
    "sur Discord pour ouvrir le formulaire.": "on Discord to open the form.",
    "Ton avis · Rewind PC": "Your feedback · Rewind PC",
    "Bêta / Retour": "Beta / Feedback",
    "Ton test": "Your test",
    "en bref.": "in short.",
    "Trois questions sur le dossier Essai. Pas besoin d’avoir installé un vrai jeu.": "Three questions about the Essai folder. No need to install a real game.",
    "Après l’envoi": "After you submit",
    "Le bot t’enverra ta clé et le lien de téléchargement par message privé sur Discord. Tu recevras aussi le rôle Bêta testeurs.": "The bot will send you a direct message on Discord with your key and the download link. You’ll also get the beta tester role.",
    "Valide l’étape 02 dans la bêta 7.8 avant la fin des 24 h. Ensuite, envoie /avis sur Discord pour ouvrir ton formulaire privé.": "Complete step 02 in beta 7.8 during your 24 hours. Then send /avis on Discord to open your private form.",
    "Réessayer": "Try again",
    "Ton retour sur la bêta": "Your beta feedback",
    "Rewind a-t-il détecté la modification de": "Did Rewind detect the change to",
    "Oui": "Yes",
    "Non": "No",
    "Je n’ai pas réussi à faire le test": "I couldn’t complete the test",
    "As-tu rencontré des bugs ou des difficultés ?": "Did you run into any bugs or difficulties?",
    "Explique ce qui s’est passé, ou écris « Aucun ».": "Tell us what happened or write “None”.",
    "Que voudrais-tu améliorer ou ajouter dans Rewind ?": "What would you improve or add to Rewind?",
    "Une idée, une étape à simplifier…": "An idea, a step we could simplify…",
    "As-tu aussi testé un vrai jeu ? Si oui, lequel ?": "Did you also test a real game? If so, which one?",
    "Facultatif": "Optional",
    "Nom du jeu": "Game title",
    "Seule l’équipe Rewind reçoit tes réponses. N’ajoute ni code, ni clé, ni information personnelle.": "Only the Rewind team receives your answers. Leave out codes, keys and personal information.",
    "Envoyer mon avis": "Send my feedback",
    "Sur Discord, envoie": "On Discord, send",
    ", envoie": ", send",
    "sans ajouter de code": "on its own",
    ". Copie le code": ". Copy the",
    "que le bot te donne en privé et colle-le dans Rewind.": "code the bot sends you privately and paste it into Rewind.",
    ". Dans Rewind, clique sur « Entrer mon code » et colle le code": ". In Rewind, click “Enter my code” and paste the",
    "reçu en privé. Les 24 h commencent à la validation.": "code you received privately. Your 24 hours start when you confirm.",
    "que le bot te donne en privé et colle-le dans Rewind. Les 24 h commencent à la validation.": "code the bot sends you privately and paste it into Rewind. Your 24 hours start when you confirm.",
    "Ta bêta est prête · Rewind PC": "Your beta is ready · Rewind PC",
    "Télécharge la bêta officielle de Rewind PC et retrouve les consignes du test de 24 h.": "Download the official Rewind PC beta and review the 24-hour trial instructions.",
    "Ta bêta": "Your beta",
    "est prête.": "is ready.",
    "Merci de soutenir Rewind. Télécharge le ZIP sur ton PC, extrais-le puis lance": "Thanks for supporting Rewind. Download the ZIP on your PC, extract it, then run",
    "pour recevoir ton code de départ. Les 24 h commencent quand tu le valides dans Rewind.": "to get your activation code. Your 24 hours start when you enter it in Rewind.",
    "Revoir les étapes du test": "Review the test steps",
    "La bêta est gratuite. Après la publicité, tu reviendras sur Rewind pour télécharger le ZIP.": "The beta is free. After the ad, you’ll come back to Rewind to download the ZIP.",
    "Rewind Standard est gratuit. Après la publicité, tu reviendras sur Rewind pour télécharger l’installateur.": "Rewind Standard is free. After the ad, you’ll come back to Rewind to download the installer.",
    "Le fichier officiel est un ZIP. N’installe aucun programme proposé par une publicité.": "The official download is a ZIP. Don’t install any software offered by an ad.",
    "Continuer avec Linkvertise": "Continue with Linkvertise",
    "Déjà sur la bêta ?": "Already using the beta?",
    "Installe la 7.8 et refais l’étape 02 avec le nouveau ZIP. La date de fin de ton essai reste la même.": "Install version 7.8 and repeat step 02 with the new ZIP. Your trial end time stays the same.",
    "Rewind PC — Diagnostic de jeux pour Windows": "Rewind PC — Game diagnostics for Windows",
    "Télécharge Rewind et repère les fichiers ajoutés, modifiés ou manquants dans tes jeux PC. Les scans restent sur ton ordinateur.": "Download Rewind to find added, modified or missing files in your PC games. Scans stay on your computer.",
    "Rewind PC — Quel fichier a changé ?": "Rewind PC — Which file changed?",
    "Ton jeu plante après un mod ? Rewind compare son dossier à un état qui fonctionnait.": "Game crashing after a mod? Compare its folder with a version that worked.",
    "Aller au contenu": "Skip to content",
    "Rewind, accueil": "Rewind home",
    "Navigation principale": "Main navigation",
    "L’application": "The app",
    "Offres": "Plans",
    "Bêta": "Beta",
    "Guide": "Guide",
    "Aide": "Help",
    "Télécharger": "Download",
    "Menu de navigation": "Navigation menu",
    "Navigation mobile": "Mobile navigation",
    "Téléchargement": "Download",
    "Diagnostic de jeux PC": "PC game diagnostics",
    "Quel fichier": "Which file",
    "changé ?": "changed?",
    "Ton jeu plante après un mod ou une mise à jour ? Rewind compare son dossier à un état qui fonctionnait et te montre où chercher.": "Game crashing after a mod or update? Rewind compares your game folder with a working version and shows you where to look.",
    "Télécharger pour Windows": "Download for Windows",
    "Voir l’exemple": "See an example",
    "Windows 10 et 11": "Windows 10 and 11",
    "Gratuit": "Free",
    "Rejoindre la bêta": "Join the beta",
    "Cassette orange de Rewind avec le double triangle de retour arrière": "Orange Rewind cassette with two rewind triangles",
    "Sommaire de l’accueil": "Home sections",
    "Fonctionnement": "How it works",
    "Exemple de rapport": "Sample report",
    "Standard et Premium": "Standard and Premium",
    "Du dossier": "From folder",
    "au diagnostic": "to diagnosis",
    "Garde une trace de ton installation avant d’ajouter un mod. Tu pourras la comparer à son nouvel état quand tu veux.": "Record your game’s files before adding a mod. You can compare them with your current setup at any time.",
    "Consulter le guide": "Read the guide",
    "Étape 01 / 03": "Step 01 / 03",
    "Choisis ton dossier.": "Choose your folder.",
    "Dans l’application Windows, sélectionne le dossier d’installation de ton jeu. Rewind y cherche les fichiers qui permettent de l’identifier.": "In the Windows app, select your game’s installation folder. Rewind looks for files that help identify the game.",
    "Jeux": "Games",
    "Mon jeu": "My game",
    "Étape 02 / 03": "Step 02 / 03",
    "Enregistre une référence.": "Save a baseline.",
    "Quand le jeu fonctionne, clique sur « Créer une référence ». Rewind garde les chemins et les empreintes des fichiers sur ton PC.": "When your game works, click “Créer une référence” (Create baseline). Rewind saves file paths and fingerprints on your PC.",
    "État de référence enregistré": "Baseline saved",
    "Étape 03 / 03": "Step 03 / 03",
    "Compare après un changement.": "Check what changed.",
    "Rouvre le même dossier et clique sur « Analyser ». Le rapport indique les fichiers ajoutés, modifiés ou manquants depuis ta référence.": "Reopen the same folder and click “Analyser” (Scan). The report lists files added, modified or missing since your baseline.",
    "Explorer un exemple": "Explore an example",
    "Lis la piste,": "Follow the clues,",
    "fichier par fichier.": "one file at a time.",
    "Passe de la référence à l’état après le mod. Dans les écarts, ouvre un fichier pour découvrir son chemin et une piste à vérifier.": "Switch between the baseline and the modded folder. Under Changes, open a file to see its path and what to check.",
    "Voir le rapport dans l’application Windows": "View a report from the Windows app",
    "Comparaison du dossier": "Folder comparison",
    "État du dossier d’exemple": "Sample folder state",
    "Référence": "Baseline",
    "Après le mod": "After the mod",
    "Écarts": "Changes",
    "État de référence": "Baseline",
    "3 fichiers": "3 files",
    "Lanceur du jeu": "Game launcher",
    "Ombres hautes": "High shadows",
    "Audio du menu": "Menu audio",
    "Ombres basses": "Low shadows",
    "Mod météo": "Weather mod",
    "Mon jeu /": "My game /",
    "3 écarts": "3 changes",
    "Modifié": "Modified",
    "Le fichier existe dans les deux états, mais son contenu a changé. Regarde si le jeu ou un mod a réécrit les réglages graphiques.": "The file exists in both versions, but its contents changed. Check whether the game or a mod rewrote the graphics settings.",
    "Manquant": "Missing",
    "Ce fichier audio était présent dans la référence. Vérifie s’il a été déplacé ou retiré avec un mod.": "This audio file was in your baseline. Check whether it was moved or removed along with a mod.",
    "Ajouté": "Added",
    "Ce fichier est apparu depuis la référence. Si les soucis ont commencé avec un mod météo, vérifie sa version et ses dépendances.": "This file appeared after your baseline. If the issues started with a weather mod, check its version and dependencies.",
    "Disponible sur Windows": "Available on Windows",
    "Ton jeu plante après un mod ? Compare son dossier avec la dernière version qui marchait chez toi.": "Game crashing after a mod? Compare its folder with the last version that worked for you.",
    "Une référence locale par dossier de jeu": "One local baseline per game folder",
    "Scan à lancer après tes changements": "Run a scan after making changes",
    "Liste des fichiers ajoutés, modifiés ou manquants, avec leur chemin": "See added, modified and missing files with their paths",
    "Télécharger Standard": "Download Standard",
    "Abonnement mensuel": "Monthly subscription",
    "10 € par mois": "€10 per month",
    "Pour ceux qui installent et testent souvent des mods.": "For players who often install and test mods.",
    "Plusieurs sauvegardes nommées de ton dossier de jeu": "Multiple named backups of your game folder",
    "Restauration des seuls fichiers que tu choisis, avec annulation": "Restore selected files and undo a restore",
    "Lignes modifiées dans un fichier de configuration": "See which lines changed in a configuration file",
    "Fichiers que plusieurs mods veulent remplacer": "Find files that multiple mods try to replace",
    "Rewind met des changements de côté, tu testes, il réduit la liste jusqu’au suspect": "Rewind sets changes aside while you test the game to narrow down the cause",
    "Trouver le coupable :": "Find the culprit —",
    "Prendre Premium": "Get Premium",
    "Abonnement renouvelé chaque mois, résiliable à tout moment.": "Renews monthly. Cancel anytime.",
    "Rewind pour Windows": "Rewind for Windows",
    "Prêt pour ton premier scan ?": "Ready for your first scan?",
    "Détails du téléchargement": "Download details",
    "Rejoindre le Discord": "Join Discord",
    "Pied de page": "Footer",
    "Confidentialité": "Privacy",
    "Retour en haut": "Back to top",
    "Rewind PC — Bêta ouverte 7.8": "Rewind PC — Open beta 7.8",
    "Teste la bêta de Rewind sur Windows pendant 24 h. Remplis le formulaire et reçois 30 jours de Premium.": "Try the Rewind beta on Windows for 24 hours. Complete the feedback form to get 30 days of Premium.",
    "Teste Rewind pendant 24 h puis remplis le formulaire pour obtenir 30 jours de Premium.": "Try Rewind for 24 hours and complete the feedback form for 30 days of Premium.",
    "Version stable": "Stable version",
    "Bêta ouverte / 7.8": "Open beta / 7.8",
    "Teste Rewind": "Try Rewind",
    "pendant 24 h.": "for 24 hours.",
    "Valide le test de l’étape 02 pendant les 24 h. Ensuite, envoie /avis sur Discord et remplis le formulaire pour recevoir": "Complete step 02 during the 24-hour trial. Then send /avis on Discord and fill in the form to get",
    "et le rôle Bêta testeurs.": "and the beta tester role.",
    "30 jours de Premium": "30 days of Premium",
    "Lire l’étape 02 et télécharger": "Read step 02 and download",
    "Ouvrir Discord": "Open Discord",
    "ZIP · 685 Kio": "ZIP · 685 KiB",
    "Sur Discord, tape": "On Discord, type",
    "pour recevoir ton code de départ.": "to get your start code.",
    "Agrandir la capture de Rewind": "Enlarge the Rewind screenshot",
    "Bêta Rewind sur Windows avec choix de la langue, consignes et bouton pour entrer ton code.": "Rewind beta on Windows with language options, instructions and the button to enter your code.",
    "Windows / 7.8": "Windows / 7.8",
    "Mode d’emploi": "How to test",
    "Du premier scan": "From first scan",
    "à ton avis.": "to feedback.",
    "Prévois un compte Discord et une connexion à chaque ouverture. Utilise le même PC pendant le test. Aucune carte bancaire demandée.": "You need a Discord account and an internet connection each time you open the app. Use the same PC throughout the trial. No card required.",
    "Accéder à la version stable": "Get the stable version",
    "01 / Installation": "01 / Install",
    "Active ton essai": "Activate your trial",
    "Extrais le ZIP et lance": "Extract the ZIP and run",
    ". Sur le": ". On the",
    ", tape": ", type",
    ". Dans l’appli, clique sur « Entrer mon code » et colle le code": ". In the app, click “Enter my code” and paste the code starting with",
    ". Les 24 h commencent à la validation.": ". Your 24 hours start when you confirm.",
    "Discord Rewind": "Rewind Discord server",
    "02 / Test": "02 / Test",
    "Obligatoire pour le cadeau": "Required for the reward",
    "Teste Rewind sans toucher à ton jeu": "Test Rewind without changing your game",
    "Le dossier": "The",
    "contient un faux jeu. Tu vas y changer un fichier pour voir si Rewind le repère.": "folder contains a sample game. Change one file to see if Rewind spots it.",
    "Dans Rewind, clique sur": "In Rewind, click",
    ". Ouvre le dossier": ". Open the",
    "extrait du ZIP et sélectionne": "folder from the ZIP and select",
    "Choisir un dossier": "Choose a folder",
    "Clique sur": "Click",
    ", puis sur": ", then",
    ". Attends le message « Étape 1/2 validée » avant de continuer.": ". Wait for “Step 1/2 done” before continuing.",
    "Créer une référence": "Create baseline",
    "Enregistrer": "Save",
    "Dans l’Explorateur Windows, ouvre": "In File Explorer, open",
    ". Copie le fichier": ". Copy",
    "et colle-le dans": "and paste it into",
    ". Accepte de remplacer le fichier.": ". Confirm that you want to replace the file.",
    "Reviens dans Rewind et clique sur": "Go back to Rewind and click",
    "Relancer l’analyse": "Scan again",
    "Tu devrais voir": "You should see",
    "et la mention": "and the label",
    "à côté de graphismes.ini.": "next to graphismes.ini.",
    "« 1 fichier a changé »": "“1 file changed”",
    "« Modifié »": "“Modified”",
    "En option, teste aussi la restauration": "Optional — try restoring the file",
    "Avant de remplacer le fichier, va dans": "Before replacing the file, go to",
    "et clique sur": "and click",
    ". Donne-lui un nom et confirme.": ". Give the backup a name and confirm.",
    "Sauvegardes": "Backups",
    "Créer une sauvegarde": "Create backup",
    "Après le test, sélectionne ta sauvegarde. Clique sur": "After the test, select your backup. Click",
    "pour retrouver le fichier de départ. Tu peux aussi": "to bring the original file back. You can also",
    ", même après les 24 h.": ", even after the 24 hours.",
    "Comparer": "Compare",
    "Tout restaurer": "Restore all",
    "Annuler la restauration": "Undo restore",
    "J’ai compris que je dois valider ce test pendant les 24 h pour recevoir Premium.": "I understand that I must complete this test during the 24-hour trial to receive Premium.",
    "Télécharger la bêta": "Download beta",
    "Une fois le ZIP téléchargé,": "Once you’ve downloaded the ZIP,",
    "suis les instructions d’installation de l’étape 01": "follow the installation instructions in step 01",
    "03 / Retour": "03 / Feedback",
    "Récupère tes 30 jours": "Claim your 30 days",
    "Avant de commencer": "Before you start",
    "Installation et compatibilité": "Installation and compatibility",
    "La bêta remplace la bêta précédente. Elle dispose de son propre raccourci et de ses propres sauvegardes, séparés de la version stable. L’installateur est non signé. Windows peut indiquer « Éditeur inconnu ». Si Windows le bloque, garde tes protections actives et signale le message sur Discord.": "This update replaces the previous beta. It has its own shortcut and backups, separate from the stable version. The installer is unsigned. Windows may show “Unknown publisher”. If Windows blocks it, keep your protections on and report the message on Discord.",
    "Empreinte SHA-256 du ZIP": "ZIP SHA-256 checksum",
    "Comment fonctionne la récompense ?": "How does the reward work?",
    "Un test par compte Discord et par installation. Les 30 jours de Premium commencent à la validation de ton avis, sans renouvellement automatique. Dans la version stable, choisis « Activer Premium ». Le cadeau ne modifie aucun abonnement existant.": "One trial per Discord account and installation. Your 30 days of Premium start when your feedback is accepted, with no automatic renewal. In the stable version, choose “Activer Premium” (Activate Premium). The reward leaves existing subscriptions unchanged.",
    "Quelles données quittent mon PC ?": "What data leaves my PC?",
    "Tes scans et sauvegardes restent sur ton PC. Pour vérifier le test et remettre le cadeau, Rewind conserve ton identifiant Discord, un identifiant aléatoire d’installation, les dates, les informations d’activation et de livraison. Le lien du formulaire est privé et à usage unique. Les réponses vont au salon privé de l’équipe, puis leur texte est supprimé de la base Rewind. Ne mets aucune clé ni information personnelle dans tes réponses.": "Scans and backups stay on your PC. To verify the trial and deliver your reward, Rewind stores your Discord ID, a random installation ID, dates, and activation and delivery details. The form link is private and can only be used once. Feedback goes to the team’s private channel, then the text is deleted from the Rewind database. Leave out keys and personal information.",
    "Guide de démarrage · Rewind PC": "Getting started · Rewind PC",
    "Installe Rewind, choisis ton dossier de jeu et crée ta première référence. Un guide pour comparer les fichiers de ton jeu sous Windows.": "Install Rewind, choose your game folder and create your first baseline. Learn to compare game files on Windows.",
    "Guide de démarrage": "Getting started",
    "Ton premier": "Your first",
    "diagnostic.": "scan.",
    "Suis les étapes sur ton PC et coche-les au fur et à mesure.": "Follow the steps on your PC and check them off as you go.",
    "Dans ce guide": "In this guide",
    "Installer Rewind": "Install Rewind",
    "Choisir le dossier": "Choose the folder",
    "Créer la référence": "Create the baseline",
    "Lire le résultat": "Read the report",
    "Ta progression": "Your progress",
    "Recommencer": "Start over",
    "Étape 01 / 04": "Step 01 / 04",
    "Installe Rewind.": "Install Rewind.",
    "Télécharge": "Download",
    "sur ton PC Windows et ouvre-le. Confirme l’installation pour ton compte. Tu trouveras ensuite « Rewind PC » dans le menu Démarrer.": "on your Windows PC and open it. Confirm installation for your account. Look for “Rewind PC” in the Start menu.",
    "Accéder au téléchargement": "Go to download",
    "Rewind est installé": "I installed Rewind",
    "Étape 02 / 04": "Step 02 / 04",
    "Choisis le dossier du jeu.": "Choose your game folder.",
    ". Sélectionne celui qui contient le fichier de lancement du jeu. Si tu as plusieurs jeux dans la même bibliothèque, ouvre le sous-dossier du jeu à analyser.": ". Choose the folder that contains the game’s executable. If you have several games in one library, open the subfolder for the game you want to scan.",
    "Agrandir la capture de Rewind au premier lancement": "Enlarge the first launch screenshot",
    "Fenêtre de Rewind sur Windows avec le bouton « Choisir le dossier ».": "Rewind on Windows with the Choose folder button.",
    "Mon dossier est sélectionné": "I selected my folder",
    "Étape 03 / 04": "Step 03 / 04",
    "Garde un état qui fonctionne.": "Save a working baseline.",
    "Teste ton jeu avec les mods que tu veux conserver. Ferme-le, puis clique sur": "Test your game with the mods you want to keep. Close it, then click",
    ". Attends le message « Référence enregistrée sur ce PC » avant de modifier ton installation.": ". Wait for “Référence enregistrée sur ce PC” (Baseline saved on this PC) before changing any files.",
    "Créer une nouvelle référence pour le même dossier remplace la précédente.": "Creating another baseline for the same folder replaces the previous one.",
    "Ma référence est enregistrée": "I saved my baseline",
    "Étape 04 / 04": "Step 04 / 04",
    "Lance une comparaison.": "Compare your files.",
    "Après une mise à jour ou un souci avec un mod, sélectionne le même dossier et clique sur": "After an update or a mod issue, select the same folder and click",
    ". Lis le chemin et l’explication de chaque écart. Vérifie d’abord les changements qui correspondent au moment où le problème a commencé.": ". Read the path and explanation for each change. Start with changes made around the time the problem appeared.",
    "Analyser": "Scan",
    "Voir un exemple de rapport": "View a sample report",
    "Agrandir la capture du rapport Windows": "Enlarge the Windows report screenshot",
    "Rapport de Rewind montrant les fichiers ajoutés, modifiés et manquants après un scan.": "A Rewind scan report showing added, modified and missing files.",
    "Dans ce dossier de démonstration, graphismes.ini a été modifié, nouvelle-texture.txt a été ajouté et ancien-mod.txt manque.": "In this sample folder, graphismes.ini was modified, nouvelle-texture.txt was added and ancien-mod.txt is missing.",
    "J’ai lu mon rapport": "I read my report",
    "Besoin d’aide ?": "Need help?",
    "Un doute sur ton scan ?": "Questions about your scan?",
    "Ouvrir l’aide": "Get help",
    "Télécharger Rewind pour Windows": "Download Rewind for Windows",
    "Télécharge l’installateur officiel de Rewind pour Windows 10 et 11. Retrouve les informations de version et le guide de prise en main.": "Download the official Rewind installer for Windows 10 and 11. Find version details and the getting started guide.",
    "Téléchargement officiel": "Official download",
    "pour Windows.": "for Windows.",
    "Installe l’application sur le PC où se trouvent tes jeux. Tes fichiers sont analysés directement sur cet ordinateur.": "Install the app on the PC where you keep your games. It scans your files locally.",
    "63,0 Kio": "63.0 KiB",
    "Tester la bêta pendant 24 h": "Try the beta for 24 hours",
    "Copier le lien pour mon PC": "Copy link for my PC",
    "Informations sur l’installateur": "Installer details",
    "Système": "System",
    "Installation": "Installation",
    "Pour ton compte Windows": "For your Windows account",
    "Prix": "Price",
    "Après le téléchargement": "After downloading",
    "Lance l’application": "Launch the app",
    "Ouvre": "Open",
    "et confirme l’installation. Depuis le menu Démarrer, ouvre ensuite": "and confirm installation. From the Start menu, open",
    "et choisis le répertoire de ton jeu.": "and select your game folder.",
    "Cette version est distribuée sans signature numérique. Windows peut indiquer que l’éditeur est inconnu.": "This version has no digital signature. Windows may show “Unknown publisher”.",
    "Suivre le guide pas à pas": "Follow the step-by-step guide",
    "Empreinte SHA-256 de l’installateur": "Installer SHA-256 checksum",
    "Centre d’aide · Rewind PC": "Help center · Rewind PC",
    "Trouve une réponse sur la détection, les références, les résultats du scan et l’installation de Rewind sur ton PC.": "Get help with game detection, baselines, scan results and installing Rewind on your PC.",
    "Centre d’aide": "Help center",
    "Une": "Got a",
    "question ?": "question?",
    "Retrouve les réponses sur l’installation, les références et les résultats de Rewind.": "Find answers about installation, baselines and scan results.",
    "Rechercher dans l’aide": "Search help",
    "Ex. dossier, référence, Windows…": "Try folder, baseline, Windows…",
    "Rubriques": "Topics",
    "Rubriques de l’aide": "Help topics",
    "Dossiers et jeux": "Folders and games",
    "Résultats et données": "Results and data",
    "Sur quels appareils fonctionne Rewind ?": "Which devices can run Rewind?",
    "Tu peux consulter ce site sur téléphone ou sur ordinateur. Pour analyser un jeu, installe Rewind sur le PC Windows 10 ou 11 qui contient ses fichiers.": "You can browse this site on a phone or computer. To scan a game, install Rewind on the Windows 10 or 11 PC where the game files are stored.",
    "Où retrouver l’application après l’installation ?": "Where do I find the app after installation?",
    "Ouvre le menu Démarrer et cherche « Rewind PC ». Le programme est installé pour ton compte Windows.": "Open the Start menu and search for “Rewind PC”. The app is installed for your Windows account.",
    "Voir le guide d’installation ↗": "View the installation guide ↗",
    "Pourquoi Windows indique-t-il « éditeur inconnu » ?": "Why does Windows show “Unknown publisher”?",
    "Cette première version de l’installateur n’a pas de signature numérique. La page de téléchargement indique le nom du fichier et son empreinte SHA-256.": "This first installer has no digital signature. Check the download page for the file name and its SHA-256 checksum.",
    "Informations sur le téléchargement ↗": "Download details ↗",
    "Quel répertoire dois-je choisir ?": "Which folder should I select?",
    "Choisis le dossier d’installation d’un seul jeu, celui qui contient son exécutable. Pour comparer avec une référence enregistrée, reprends exactement le même chemin.": "Choose one game’s installation folder, the one that contains its executable. To compare it with a saved baseline, use exactly the same path.",
    "Mon jeu est inconnu. Puis-je le comparer ?": "Can I compare a game Rewind doesn’t recognize?",
    "Oui. L’application reconnaît automatiquement Skyrim (2011 et Special Edition) et GTA V (Legacy et Enhanced) à partir de leurs exécutables. Pour un autre jeu, tu peux enregistrer une référence et comparer les fichiers de son dossier, il est alors désigné par le nom de son dossier.": "Yes. The app identifies Skyrim (2011 and Special Edition) and GTA V (Legacy and Enhanced) by their executables. For any other game, you can save a baseline and compare files. Rewind uses the folder name as the game’s name.",
    "Je viens de déplacer mon jeu. Où est ma référence ?": "I moved my game. Where is my baseline?",
    "Rewind associe une référence au chemin du dossier. Si tu déplaces ou renommes le dossier, crée une référence à ce nouvel emplacement une fois que tu as vérifié que le jeu fonctionne.": "Rewind matches each baseline to a folder path. If you move or rename the folder, first check that your game works, then create a baseline at the new location.",
    "Puis-je analyser un jeu sans référence ?": "Can I scan without a baseline?",
    "Oui. Rewind compte les fichiers et cherche les repères des éditions connues. Pour détecter précisément ce qui a été ajouté, modifié ou retiré, enregistre d’abord une référence quand ton installation fonctionne.": "Yes. Rewind counts files and looks for signs of known editions. To see exactly what was added, changed or removed, first save a baseline when your game works.",
    "Un fichier modifié explique-t-il le crash ?": "Does a modified file explain a crash?",
    "Un écart indique une différence avec ton relevé. Un mod, une mise à jour ou un simple réglage peut en être la cause. Utilise le chemin du fichier et la date de tes changements pour orienter tes vérifications.": "A change means a file differs from your baseline. It could be due to a mod, an update or a setting. Use the file path and the timing of the change to decide what to check.",
    "Explorer l’exemple de rapport ↗": "Explore the sample report ↗",
    "Où sont conservés mes fichiers et mes références ?": "Where are files and baselines stored?",
    "Les scans se déroulent sur ton PC. Rewind lit les fichiers du jeu et conserve les chemins et leurs empreintes dans": "Rewind scans on your PC. It reads game files and stores their paths and fingerprints in",
    ". Une référence te permet de comparer deux états ; elle ne contient pas de copie. Avec Premium, tes sauvegardes (copies de fichiers) restent aussi sur ton PC, dans": ". A baseline lets you compare file states without making copies. Premium backups contain copies and also stay on your PC, in",
    ". L’activation de Premium envoie au serveur Rewind ta clé et un identifiant aléatoire de l’installation, puis la vérifie à chaque démarrage. Tes fichiers de jeu ne sont pas envoyés.": ". Activating Premium sends your key and a random installation ID to Rewind’s server. The app checks your key at startup. Your game files stay on your PC.",
    "Comment fonctionne l’abonnement ?": "How does the subscription work?",
    "Premium est un abonnement renouvelé chaque mois. Le prix est affiché sur la page d’accueil et sur la page de paiement sécurisée Stripe. La clé fonctionne tant que l’abonnement est actif.": "Premium renews monthly. You can see the price on the home page and at secure Stripe checkout. Your key works while your subscription is active.",
    "Comment résilier ?": "How do I cancel?",
    "Sur le": "On the",
    ", ouvre": ", open",
    ", clique sur « Recevoir ma clé », laisse la case vide, puis ouvre « Gérer ou résilier mon abonnement ». La résiliation prend effet à la fin du mois déjà payé.": ", click “Recevoir ma clé” (Get my key), leave the field blank, then open “Gérer ou résilier mon abonnement” (Manage or cancel my subscription). Cancellation takes effect at the end of the paid month.",
    "serveur Discord": "Discord server",
    "Comment activer ma clé Premium ?": "How do I activate my Premium key?",
    "Dans Rewind, clique sur « Activer Premium », colle la clé ou le message entier reçu sur Discord, puis clique sur": "In Rewind, click “Activer Premium” (Activate Premium). Paste your key or the full message from Discord and click",
    ". Il faut une connexion internet, et le serveur peut mettre une minute à répondre. Une clé fonctionne sur 3 PC au maximum.": ". You need an internet connection. The server may take a minute to respond. Each key works on up to 3 PCs.",
    "Activer": "Activate",
    "Agrandir la capture du formulaire d’activation": "Enlarge the activation form screenshot",
    "Fenêtre Activer Premium avec la case pour coller la clé et le bouton Activer.": "The Activate Premium window with a key field and an Activate button.",
    "J’ai payé, comment recevoir ma clé ?": "I paid. How do I get my key?",
    "Rejoins le": "Join the",
    ", clique sur « Recevoir ma clé » et colle le code de commande affiché après le paiement. La réponse n’est visible que par toi. Pour revoir ta clé plus tard, laisse la case vide.": ", click “Recevoir ma clé” (Get my key) and paste the order code shown after checkout. Only you can see the response. To retrieve your key later, leave the field blank.",
    "Comment fonctionne « Trouver le coupable » ?": "How does “Find the culprit” work?",
    "Choisis une sauvegarde faite quand le jeu marchait, clique sur « Comparer », puis sur « Trouver le coupable ». Rewind met des changements de côté et te demande si le jeu marche. Il recommence jusqu’au suspect, puis remet tes fichiers comme avant la recherche. Il désigne un seul fichier : si plusieurs fichiers sont en cause ensemble, il peut ne pas tous les trouver.": "Choose a backup from when your game worked. Click “Comparer” (Compare), then “Trouver le coupable” (Find the culprit). Rewind temporarily sets changes aside and asks whether the game works. It repeats this to isolate a suspect, then puts everything back. It identifies one file, so it may miss issues caused by several files together.",
    "Une sauvegarde copie-t-elle tout mon jeu ?": "Does a backup copy my entire game?",
    "Elle copie les fichiers jusqu’à 25 Mo. Les plus gros sont suivis mais ne peuvent pas être restaurés, sauf si tu coches « Copier aussi les fichiers de plus de 25 Mo » avant de créer la sauvegarde. Prévois la place sur ton disque. Une sauvegarde faite par Rewind ne remplace pas celles de tes parties.": "It copies files up to 25 MB. Larger files are tracked but cannot be restored unless you select “Copier aussi les fichiers de plus de 25 Mo” (Also copy files over 25 MB) before creating the backup. Check your free disk space. Keep your own saved games too.",
    "Aucune réponse trouvée.": "No answers found.",
    "Essaie « dossier », « référence » ou « installation ».": "Try “folder”, “baseline” or “installation”.",
    "Effacer la recherche": "Clear search",
    "Ton installateur est prêt · Rewind PC": "Your installer is ready · Rewind PC",
    "Dernière étape": "Last step",
    "C’est": "You’re",
    "prêt.": "all set.",
    "Merci d’avoir soutenu Rewind. Télécharge ton installateur, puis ouvre-le sur le PC où se trouvent tes jeux.": "Thanks for supporting Rewind. Download the installer and open it on the PC where you keep your games.",
    "Télécharger Rewind-Setup.exe": "Download Rewind-Setup.exe",
    "Ta commande · Rewind PC": "Your order · Rewind PC",
    "Ta commande": "Your order",
    "Vérification de ton paiement… Cela peut prendre une minute.": "Checking your payment… This can take a minute.",
    "Va sur notre Discord pour recevoir ta clé d’activation.": "Join our Discord server to get your activation key.",
    "Copie ton code. Sur le Discord, ouvre": "Copy your code. On Discord, open",
    ", clique sur « Recevoir ma clé » et colle-le. Toi seul verras la clé.": ", click “Recevoir ma clé” (Get my key) and paste it. Only you can see your key.",
    "Copier le code": "Copy code",
    "Un problème ? Ouvre un ticket sur le Discord ·": "Need help? Open a ticket on Discord ·",
    "Fermer": "Close",
    "Choisis ton lien.": "Choose a link.",
    "Avant de télécharger.": "Before you download.",
    "Rewind Standard est gratuit. Une publicité sur le service de ton choix aide à financer le projet, puis tu arrives à l’installateur.": "Rewind Standard is free. An ad on the service you choose helps fund the project. You’ll then reach the installer.",
    "Rewind Standard est gratuit. Une publicité aide à financer le projet, puis tu arrives à l’installateur.": "Rewind Standard is free. An ad helps fund the project. You’ll then reach the installer.",
    "L’installateur s’appelle Rewind-Setup.exe. N’installe aucun autre programme proposé par une publicité.": "Only install Rewind-Setup.exe. Ignore other downloads offered in ads.",
    "Page blanche ? Ton bloqueur de publicités en est peut-être la cause (sur Brave, les Shields). Désactive-le sur la page ouverte, puis recharge.": "Blank page? An ad blocker, including Brave Shields, may be blocking the page. Check its settings for that site and reload.",
    "Changer la langue": "Change language",
    "Le site suit la langue du navigateur et la bêta celle de Windows. Pour changer, choisis FR ou EN en haut du site ou à gauche dans la bêta. Auto rétablit la détection.": "The site uses your browser language and the beta uses your Windows display language. Choose FR or EN at the top of the site or in the beta sidebar. Auto restores automatic detection.",
    "La version stable de l’application est en français. La bêta est disponible en français et en anglais.": "The stable app is in French. The beta is available in French and English."
  };
  function lookup(value) {
    const source = value.trim().replace(/\s+/g, ' ');
    if (!Object.prototype.hasOwnProperty.call(english, source)) return value;
    return value.replace(value.trim(), () => english[source]);
  }
  function translate(root) {
    if (language !== 'en') return;
    const nodes = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (nodes.nextNode()) {
      const t = nodes.currentNode;
      if (!t.data.trim() || t.parentElement.closest('script,style,code,svg,textarea')) continue;
      const translated = lookup(t.data);
      if (translated !== t.data) t.data = translated;
    }
    for (const el of root.querySelectorAll('[title],[alt],[aria-label],[placeholder],meta[name="description"],meta[property="og:title"],meta[property="og:description"]')) {
      for (const attr of ['title','alt','aria-label','placeholder','content']) {
        if (el.hasAttribute(attr)) el.setAttribute(attr, lookup(el.getAttribute(attr)));
      }
    }
  }
  window.rewindTranslate = translate;
  translate(document.documentElement);
  if (language === 'en') {
    const preview = document.querySelector('.beta-picture img');
    if (preview) {
      preview.src = '/assets/rewind-beta-78-en.png';
      preview.parentElement.href = preview.src;
    }
    // The stable Windows version still uses French button names.
    const stableLabels = {'Choose the folder':'Choisir le dossier','Create baseline':'Créer une référence','Scan':'Analyser','Activate':'Activer'};
    for (const label of document.querySelectorAll('article[id] strong, .faq-group strong')) {
      const original = stableLabels[label.textContent];
      if (original) label.textContent += ' (' + original + ')';
    }
  }

  const picker = document.createElement('label');
  picker.className = 'rw-language';
  const select = document.createElement('select');
  const name = language === 'fr' ? 'Langue' : 'Language';
  select.setAttribute('aria-label', name);
  select.title = name;
  select.add(new Option('Auto · ' + auto.toUpperCase(), 'auto'));
  for (const [id, label] of [['fr','Français'], ['en','English']]) {
    const option = new Option(label, id);
    option.lang = id;
    select.add(option);
  }
  select.value = choice;
  const badge = document.createElement('span');
  badge.setAttribute('aria-hidden', 'true');
  badge.textContent = language.toUpperCase();
  picker.append(badge, select);
  const menu = document.querySelector('.mobile-menu');
  if (menu) menu.before(picker);
  else document.querySelector('.card .logo')?.after(picker);

  // With storage disabled the query string carries the choice across site pages.
  if (supported(override)) {
    for (const a of document.querySelectorAll('a[href^="/"]')) {
      const next = new URL(a.href);
      if (next.origin !== location.origin || !(next.pathname === '/' || next.pathname.endsWith('.html'))) continue;
      next.searchParams.set('lang', language);
      a.href = next.href;
    }
  }
  select.addEventListener('change', () => {
    const value = select.value;
    const next = new URL(location.href);
    next.searchParams.delete('lang');
    try {
      if (value === 'auto') localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      if (supported(value)) next.searchParams.set('lang', value);
    }
    if (next.href === location.href) location.reload();
    else location.replace(next.href);
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted && !supported(override)) {
      try { if (localStorage.getItem(key) !== saved) location.reload(); } catch {}
    }
  });
})();
