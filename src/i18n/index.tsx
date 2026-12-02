import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { staticLocaleTranslations } from './static-pages';

declare global {
  var __sonoraTranslateStatic: ((value: string) => string) | undefined;
  var __sonoraTranslateTemplate: ((parts: readonly string[], values: readonly unknown[]) => string) | undefined;
}


export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', locale: 'en-US' },
  { code: 'fr', name: 'Français', locale: 'fr-FR' },
  { code: 'es', name: 'Español', locale: 'es-ES' },
  { code: 'de', name: 'Deutsch', locale: 'de-DE' },
  { code: 'it', name: 'Italiano', locale: 'it-IT' },
  { code: 'nl', name: 'Nederlands', locale: 'nl-NL' },
  { code: 'pt-BR', name: 'Português (Brasil)', locale: 'pt-BR' },
  { code: 'ja', name: '日本語', locale: 'ja-JP' },
  { code: 'zh-CN', name: '简体中文', locale: 'zh-CN' },
  { code: 'ko', name: '한국어', locale: 'ko-KR' },
] as const;

export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number]['code'];

const en = {
  'Sonora home': 'Sonora home',
  'Primary navigation': 'Primary navigation',
  'Workspace menu': 'Workspace menu',
  'Workspace navigation': 'Workspace navigation',
  'Workspace': 'Workspace',
  'Studio': 'Studio',
  'Mastering': 'Mastering',
  'Reference': 'Reference',
  'AI Assistant': 'AI Assistant',
  'Dashboard': 'Dashboard',
  'Projects': 'Projects',
  'Plans & Add-ons': 'Plans & Add-ons',
  'Account': 'Account',
  'Preset Library': 'Preset Library',
  'Audio Analysis': 'Audio Analysis',
  'Export Center': 'Export Center',
  'Learn & Help': 'Learn & Help',
  'Settings': 'Settings',
  'Interface mode': 'Interface mode',
  'Beginner': 'Beginner',
  'Engineer': 'Engineer',
  'About Sonora': 'About Sonora',
  'Start guided tour': 'Start guided tour',
  'Tour': 'Tour',
  'Open a project first': 'Open a project first',
  'Search Sonora': 'Search Sonora',
  'Find a workspace or tool…': 'Find a workspace or tool…',
  'No matching tools': 'No matching tools',
  'Navigate anywhere in Sonora': 'Navigate anywhere in Sonora',
  'Configuration': 'Configuration',
  'Configure your workspace, audio engine and connected services.': 'Configure your workspace, audio engine and connected services.',
  'Local-first workspace': 'Local-first workspace',
  'Language': 'Language',
  'Choose the language used across Sonora.': 'Choose the language used across Sonora.',
  'AI assistant': 'AI assistant',
  'Interface': 'Interface',
  'Audio': 'Audio',
  'Project': 'Project',
  'Storage & privacy': 'Storage & privacy',
  'About': 'About',
  'Approval and privacy': 'Approval and privacy',
  'Preview before applying': 'Preview before applying',
  'Processor changes require your explicit approval.': 'Processor changes require your explicit approval.',
  'No raw audio sent to the model': 'No raw audio sent to the model',
  'The connected assistant receives metadata and measured summaries, not PCM samples.': 'The connected assistant receives metadata and measured summaries, not PCM samples.',
  'Appearance': 'Appearance',
  'Local data': 'Local data',
  'Accounts and privacy': 'Accounts and privacy',
  'Feature availability': 'Feature availability',
  'Delete all local data': 'Delete all local data',
  'Cancel': 'Cancel',
  'Save now': 'Save now',
  'Save project': 'Save project',
  'No project open': 'No project open',
  'Open a project to edit its settings.': 'Open a project to edit its settings.',
  'Refresh connection': 'Refresh connection',
  'Connected': 'Connected',
  'Offline fallback': 'Offline fallback',
  'Active': 'Active',
  'Unavailable': 'Unavailable',
  'Your Sonora identity': 'Your Sonora identity',
  'Account & membership': 'Account & membership',
  'Email address': 'Email address',
  'Password': 'Password',
  'Forgot password?': 'Forgot password?',
  'Sign in': 'Sign in',
  'Create account': 'Create account',
  'Send recovery link': 'Send recovery link',
  'Update password': 'Update password',
  'Please wait…': 'Please wait…',
  'Welcome back': 'Welcome back',
  'Why create an account?': 'Why create an account?',
  'Manage subscription': 'Manage subscription',
  'Your studio': 'Your studio',
  'Import your song': 'Import your song',
  'Create blank project': 'Create blank project',
  'Continue session': 'Continue session',
  'Active project': 'Active project',
  'From first upload to final export': 'From first upload to final export',
  'Follow the steps in order, or open a workspace whenever you’re ready.': 'Follow the steps in order, or open a workspace whenever you’re ready.',
  'Choose what you want to work on': 'Choose what you want to work on',
  'Open export center': 'Open export center',
  'New to mixing and mastering?': 'New to mixing and mastering?',
  'Start guided matching': 'Start guided matching',
  'Search projects…': 'Search projects…',
  'Stored locally in this browser, including the original audio files.': 'Stored locally in this browser, including the original audio files.',
  'Sonora membership': 'Sonora membership',
  'Make room for your next record.': 'Make room for your next record.',
  'Plans & pricing': 'Plans & pricing',
  'AI credits': 'AI credits',
  'Marketplace': 'Marketplace',
  'Studios & partners': 'Studios & partners',
  'Straightforward plans': 'Straightforward plans',
  'Monthly': 'Monthly',
  'Yearly · 2 months free': 'Yearly · 2 months free',
  'Included monthly AI allowance': 'Included monthly AI allowance',
  'Plan comparison': 'Plan comparison',
  'Included': 'Included',
  'Free': 'Free',
  'Creator': 'Creator',
  'Pro': 'Pro',
  'Keep expensive AI work predictable.': 'Keep expensive AI work predictable.',
  'One credit is charged for each authenticated connected-AI assistant request.': 'One credit is charged for each authenticated connected-AI assistant request.',
  'What consumes credits today?': 'What consumes credits today?',
  'What stays credit-free?': 'What stays credit-free?',
  'Local audio import and playback': 'Local audio import and playback',
  'Local analysis and Reference Match measurements': 'Local analysis and Reference Match measurements',
  'Built-in DSP and processor editing': 'Built-in DSP and processor editing',
  'Project editing and offline export': 'Project editing and offline export',
  'Reference Match Studio': 'Reference Match Studio',
  'Reference Match': 'Reference Match',
  'Analyse': 'Analyse',
  'Upload your mix': 'Upload your mix',
  'Upload target track': 'Upload target track',
  'Add a reference track': 'Add a reference track',
  'Upload reference': 'Upload reference',
  'Additional references': 'Additional references',
  'Global intensity': 'Global intensity',
  'Render & measure master': 'Render & measure master',
  'Open mastering': 'Open mastering',
  'Before / after audition': 'Before / after audition',
  'Listen to A': 'Listen to A',
  'Listen to B': 'Listen to B',
  'Exit audition': 'Exit audition',
  'Give your track the final polish, then verify the actual render.': 'Give your track the final polish, then verify the actual render.',
  'Open a project to use the mastering workspace.': 'Open a project to use the mastering workspace.',
  'Replace track': 'Replace track',
  'Drag & drop your track': 'Drag & drop your track',
  'No mastering styles available': 'No mastering styles available',
  'Delivery': 'Delivery',
  'Export': 'Export',
  'Render settings': 'Render settings',
  'Advanced export options': 'Advanced export options',
  'Metadata': 'Metadata',
  'Title': 'Title',
  'Artist': 'Artist',
  'Comment': 'Comment',
  'No exports yet.': 'No exports yet.',
  'Download': 'Download',
  'Add audio': 'Add audio',
  'No tracks yet. Add audio to begin.': 'No tracks yet. Add audio to begin.',
  'Master': 'Master',
  'Output': 'Output',
  'Track tools': 'Track tools',
  'Create and organise the channels in this session.': 'Create and organise the channels in this session.',
  'Master output': 'Master output',
  'Track type': 'Track type',
  'Create track': 'Create track',
  'Add bus': 'Add bus',
  'Buses': 'Buses',
  'Import stems': 'Import stems',
  'Edit existing tracks': 'Edit existing tracks',
  'What would you like to improve?': 'What would you like to improve?',
  'Start with a task': 'Start with a task',
  'Choose one to begin': 'Choose one to begin',
  'Preview · proposed changes': 'Preview · proposed changes',
  'Nothing changes until accepted.': 'Nothing changes until accepted.',
  'Offline mode': 'Offline mode',
  'Full mix': 'Full mix',
  'Selected track': 'Selected track',
  'Loop playback': 'Loop playback',
  'Monitor level': 'Monitor level',
  'Arrangement': 'Arrangement',
  'Snap to grid': 'Snap to grid',
  'Align edits to the grid': 'Align edits to the grid',
  'Fit timeline': 'Fit timeline',
  'Duplicate': 'Duplicate',
  'Split': 'Split',
  'Processing chain': 'Processing chain',
  'No processors on this chain.': 'No processors on this chain.',
  'Browse processors': 'Browse processors',
  'Search processors…': 'Search processors…',
  'Search': 'Search',
  "Dismiss": "Dismiss",
  "Audio engine": "Audio engine",
  "Processing in background": "Processing in background",
  "Dismiss notification": "Dismiss notification",
  "Project progress": "Project progress",
  "Close search": "Close search",
  "Sonora destinations": "Sonora destinations",
  "Search Sonora navigation": "Search Sonora navigation",
  'Progress': 'Progress',
  'Toggle setting': 'Toggle setting',
  'Explain this': 'Explain this',
  'Close explanation': 'Close explanation',
  'Close': 'Close',

  "AI stem separation": "AI stem separation",
  "Separate one mix into six editable audio tracks — included in Sonora.": "Separate one mix into six editable audio tracks — included in Sonora.",
  "No external account or API key is needed. Sonora manages the processing service for you.": "No external account or API key is needed. Sonora manages the processing service for you.",
  "Import a main mix first. Sonora keeps the original in your local project and sends a temporary processing copy only after you confirm.": "Import a main mix first. Sonora keeps the original in your local project and sends a temporary processing copy only after you confirm.",
  "Confirm that you have the right to process this audio and agree to send it for separation.": "Confirm that you have the right to process this audio and agree to send it for separation.",
  "Sending audio to Sonora’s secure separation service…": "Sending audio to Sonora’s secure separation service…",
  "Your separation is queued. Sonora is processing your mix…": "Your separation is queued. Sonora is processing your mix…",
  "Your mix is waiting in the processing queue. Position: {position}.": "Your mix is waiting in the processing queue. Position: {position}.",
  "Sonora is securely transferring the audio…": "Sonora is securely transferring the audio…",
  "Sonora is separating vocals and instruments…": "Sonora is separating vocals and instruments…",
  "The separation is complete, but no non-silent stems were returned.": "The separation is complete, but no non-silent stems were returned.",
  "Importing your separated tracks into the project…": "Importing your separated tracks into the project…",
  "Added {count} of {total} stems…": "Added {count} of {total} stems…",
  "Finished. Your separated stems are now editable tracks in Sonora.": "Finished. Your separated stems are now editable tracks in Sonora.",
  "Source mix": "Source mix",
  "Sonora separates vocals, drums, bass, guitar, piano and other instruments.": "Sonora separates vocals, drums, bass, guitar, piano and other instruments.",
  "This mix exceeds the current limit of 100 MB or 10 minutes. Use a shorter or smaller source mix.": "This mix exceeds the current limit of 100 MB or 10 minutes. Use a shorter or smaller source mix.",
  "I have the rights to process this recording. I agree to send a temporary copy to Sonora’s processing provider and understand that its retention policy applies.": "I have the rights to process this recording. I agree to send a temporary copy to Sonora’s processing provider and understand that its retention policy applies.",
  "The processing provider deletes the uploaded source after reading it and removes result files one hour after the separation ends. Audio is not used to train its models according to its terms.": "The processing provider deletes the uploaded source after reading it and removes result files one hour after the separation ends. Audio is not used to train its models according to its terms.",
  "Separating stems…": "Separating stems…",
  "Separate six stems": "Separate six stems",
  "Not present in source": "Not present in source",
  "Added to project": "Added to project",
  "Importing…": "Importing…",
  "Import track": "Import track",

  "Cloud project sync": "Cloud project sync",
  "Back up your projects, audio, analyses and exports to your private Sonora account.": "Back up your projects, audio, analyses and exports to your private Sonora account.",
  "This is a private backup. Other users cannot view or download it.": "This is a private backup. Other users cannot view or download it.",
  "Cloud storage is not configured for this deployment.": "Cloud storage is not configured for this deployment.",
  "Sign in to Sonora to enable cloud backup.": "Sign in to Sonora to enable cloud backup.",
  "Current project": "Current project",
  "Back up current project": "Back up current project",
  "Backing up…": "Backing up…",
  "No project is open. Open a project to back it up.": "No project is open. Open a project to back it up.",
  "Downloading cloud files…": "Downloading cloud files…",
  "Saving cloud project version…": "Saving cloud project version…",
  "Uploading project files…": "Uploading project files…",
  "Backup complete.": "Backup complete.",
  "Cloud backups": "Cloud backups",
  "A local copy already exists on this device.": "A local copy already exists on this device.",
  "Restoring…": "Restoring…",
  "Restore cloud version": "Restore cloud version",
  "Download to this device": "Download to this device",
  "Restore this version? The local copy will be replaced.": "Restore this version? The local copy will be replaced.",
  "Confirm restore": "Confirm restore",
  "No cloud projects yet. Back up your first project.": "No cloud projects yet. Back up your first project.",
  "Restore complete.": "Restore complete.",
  "Projects, original audio blobs, analyses, presets and rendered files are stored in this browser's IndexedDB. Cloud backups are separate copies in your private Sonora account. Clearing site data removes the local copy, not a cloud backup.": "Projects, original audio blobs, analyses, presets and rendered files are stored in this browser's IndexedDB. Cloud backups are separate copies in your private Sonora account. Clearing site data removes the local copy, not a cloud backup.",
  "Sign-in and billing use the connected account services. Cloud backups are private to your Sonora account and include the project, audio, analyses and exports. Shared workspaces and real-time collaboration are not included.": "Sign-in and billing use the connected account services. Cloud backups are private to your Sonora account and include the project, audio, analyses and exports. Shared workspaces and real-time collaboration are not included.",

  "Original audio remains local unless you explicitly back it up or send it to a connected processing service.": "Original audio remains local unless you explicitly back it up or send it to a connected processing service.",
} as const;

export type TranslationKey = keyof typeof en;

const fr: Record<TranslationKey, string> = {
  'Sonora home':'Accueil Sonora','Primary navigation':'Navigation principale','Workspace menu':'Menu des espaces','Workspace navigation':'Navigation des espaces','Workspace':'Espace de travail','Studio':'Studio','Mastering':'Mastering','Reference':'Référence','AI Assistant':'Assistant IA','Dashboard':'Tableau de bord','Projects':'Projets','Plans & Add-ons':'Offres et options','Account':'Compte','Preset Library':'Bibliothèque de presets','Audio Analysis':'Analyse audio','Export Center':'Centre d’export','Learn & Help':'Apprendre et aide','Settings':'Paramètres','Interface mode':'Mode d’interface','Beginner':'Débutant','Engineer':'Ingénieur','About Sonora':'À propos de Sonora','Start guided tour':'Démarrer la visite guidée','Tour':'Visite','Open a project first':'Ouvrez d’abord un projet','Search Sonora':'Rechercher dans Sonora','Find a workspace or tool…':'Rechercher un espace ou un outil…','No matching tools':'Aucun outil correspondant','Navigate anywhere in Sonora':'Accédez à toutes les sections de Sonora','Configuration':'Configuration','Configure your workspace, audio engine and connected services.':'Configurez votre espace, le moteur audio et les services connectés.','Local-first workspace':'Espace de travail local','Language':'Langue','Choose the language used across Sonora.':'Choisissez la langue utilisée dans Sonora.','AI assistant':'Assistant IA','Interface':'Interface','Audio':'Audio','Project':'Projet','Storage & privacy':'Stockage et confidentialité','About':'À propos','Approval and privacy':'Validation et confidentialité','Preview before applying':'Prévisualiser avant application','Processor changes require your explicit approval.':'Les changements de processeur nécessitent votre validation.','No raw audio sent to the model':'Aucun audio brut envoyé au modèle','The connected assistant receives metadata and measured summaries, not PCM samples.':'L’assistant reçoit des métadonnées et des mesures, pas les échantillons PCM.','Appearance':'Apparence','Local data':'Données locales','Accounts and privacy':'Comptes et confidentialité','Feature availability':'Disponibilité des fonctions','Delete all local data':'Supprimer toutes les données locales','Cancel':'Annuler','Save now':'Enregistrer','Save project':'Enregistrer le projet','No project open':'Aucun projet ouvert','Open a project to edit its settings.':'Ouvrez un projet pour modifier ses paramètres.','Refresh connection':'Actualiser la connexion','Connected':'Connecté','Offline fallback':'Mode hors ligne','Active':'Actif','Unavailable':'Indisponible','Your Sonora identity':'Votre identité Sonora','Account & membership':'Compte et abonnement','Email address':'Adresse e-mail','Password':'Mot de passe','Forgot password?':'Mot de passe oublié ?','Sign in':'Se connecter','Create account':'Créer un compte','Send recovery link':'Envoyer le lien de récupération','Update password':'Mettre à jour le mot de passe','Please wait…':'Veuillez patienter…','Welcome back':'Bon retour','Why create an account?':'Pourquoi créer un compte ?','Manage subscription':'Gérer l’abonnement','Your studio':'Votre studio','Import your song':'Importer votre morceau','Create blank project':'Créer un projet vierge','Continue session':'Continuer la session','Active project':'Projet actif','From first upload to final export':'Du premier import à l’export final','Follow the steps in order, or open a workspace whenever you’re ready.':'Suivez les étapes dans l’ordre ou ouvrez un espace quand vous le souhaitez.','Choose what you want to work on':'Choisissez votre activité','Open export center':'Ouvrir le centre d’export','New to mixing and mastering?':'Débuter en mixage et mastering ?','Start guided matching':'Démarrer le matching guidé','Search projects…':'Rechercher des projets…','Stored locally in this browser, including the original audio files.':'Stockés dans ce navigateur, avec les fichiers audio originaux.','Sonora membership':'Abonnement Sonora','Make room for your next record.':'Faites de la place pour votre prochain titre.','Plans & pricing':'Offres et tarifs','AI credits':'Crédits IA','Marketplace':'Catalogue','Studios & partners':'Studios et partenaires','Straightforward plans':'Des offres simples','Monthly':'Mensuel','Yearly · 2 months free':'Annuel · 2 mois offerts','Included monthly AI allowance':'Crédits IA mensuels inclus','Plan comparison':'Comparer les offres','Included':'Inclus','Free':'Gratuit','Creator':'Creator','Pro':'Pro','Keep expensive AI work predictable.':'Maîtrisez le coût des fonctions IA.','One credit is charged for each authenticated connected-AI assistant request.':'Une requête de l’assistant IA connecté consomme un crédit.','What consumes credits today?':'Qu’est-ce qui consomme des crédits ?','What stays credit-free?':'Qu’est-ce qui reste gratuit ?','Local audio import and playback':'Import et lecture audio locaux','Local analysis and Reference Match measurements':'Analyse locale et mesures Reference Match','Built-in DSP and processor editing':'DSP intégré et édition des processeurs','Project editing and offline export':'Édition des projets et export hors ligne','Reference Match Studio':'Studio Reference Match','Reference Match':'Reference Match','Analyse':'Analyser','Upload your mix':'Importer votre mix','Upload target track':'Importer la piste cible','Add a reference track':'Ajouter une piste de référence','Upload reference':'Importer la référence','Additional references':'Références supplémentaires','Global intensity':'Intensité globale','Render & measure master':'Rendre et mesurer le master','Open mastering':'Ouvrir le mastering','Before / after audition':'Écoute avant / après','Listen to A':'Écouter A','Listen to B':'Écouter B','Exit audition':'Quitter l’écoute','Give your track the final polish, then verify the actual render.':'Apportez la touche finale à votre morceau, puis vérifiez le rendu réel.','Open a project to use the mastering workspace.':'Ouvrez un projet pour utiliser l’espace de mastering.','Replace track':'Remplacer la piste','Drag & drop your track':'Déposez votre piste ici','No mastering styles available':'Aucun style de mastering disponible','Delivery':'Livraison','Export':'Exporter','Render settings':'Paramètres de rendu','Advanced export options':'Options d’export avancées','Metadata':'Métadonnées','Title':'Titre','Artist':'Artiste','Comment':'Commentaire','No exports yet.':'Aucun export pour le moment.','Download':'Télécharger','Add audio':'Ajouter de l’audio','No tracks yet. Add audio to begin.':'Aucune piste. Ajoutez de l’audio pour commencer.','Master':'Master','Output':'Sortie','Track tools':'Outils de piste','Create and organise the channels in this session.':'Créez et organisez les canaux de cette session.','Master output':'Sortie master','Track type':'Type de piste','Create track':'Créer une piste','Add bus':'Ajouter un bus','Buses':'Bus','Import stems':'Importer des stems','Edit existing tracks':'Modifier les pistes existantes','What would you like to improve?':'Que souhaitez-vous améliorer ?','Start with a task':'Commencer par une tâche','Choose one to begin':'Choisissez une action','Preview · proposed changes':'Aperçu · modifications proposées','Nothing changes until accepted.':'Aucun changement avant validation.','Offline mode':'Mode hors ligne','Full mix':'Mix complet','Selected track':'Piste sélectionnée','Loop playback':'Lecture en boucle','Monitor level':'Niveau d’écoute','Arrangement':'Arrangement','Snap to grid':'Magnétisme sur la grille','Align edits to the grid':'Aligner les modifications sur la grille','Fit timeline':'Ajuster la timeline','Duplicate':'Dupliquer','Split':'Scinder','Processing chain':'Chaîne de traitement','No processors on this chain.':'Aucun processeur sur cette chaîne.','Browse processors':'Parcourir les processeurs','Search processors…':'Rechercher des processeurs…',
  'Search': "Rechercher",
  "Dismiss": "Fermer",
  "Audio engine": "Moteur audio",
  "Processing in background": "Traitement en arrière-plan",
  "Dismiss notification": "Fermer la notification",
  "Project progress": "Progression du projet",
  "Close search": "Fermer la recherche",
  "Sonora destinations": "Destinations Sonora",
  "Search Sonora navigation": "Rechercher dans la navigation Sonora",
  'Progress': 'Progression',
  'Toggle setting': 'Activer ou désactiver le paramètre',
  'Explain this': 'Expliquer ceci',
  'Close explanation': 'Fermer l’explication',
  'Close': 'Fermer',

  "AI stem separation": "Séparation des stems par IA",
  "Separate one mix into six editable audio tracks — included in Sonora.": "Séparez un mix en six pistes audio modifiables — inclus dans Sonora.",
  "No external account or API key is needed. Sonora manages the processing service for you.": "Aucun compte externe ni aucune clé API ne sont nécessaires. Sonora gère le service de traitement pour vous.",
  "Import a main mix first. Sonora keeps the original in your local project and sends a temporary processing copy only after you confirm.": "Importez d’abord votre mix principal. Sonora conserve l’original dans votre projet local et n’envoie une copie temporaire pour traitement qu’après votre confirmation.",
  "Confirm that you have the right to process this audio and agree to send it for separation.": "Confirmez que vous avez les droits nécessaires pour traiter cet audio et acceptez son envoi pour séparation.",
  "Sending audio to Sonora’s secure separation service…": "Envoi de l’audio vers le service sécurisé de séparation de Sonora…",
  "Your separation is queued. Sonora is processing your mix…": "Votre séparation est en attente. Sonora traite votre mix…",
  "Your mix is waiting in the processing queue. Position: {position}.": "Votre mix attend dans la file de traitement. Position : {position}.",
  "Sonora is securely transferring the audio…": "Sonora transfère l’audio de manière sécurisée…",
  "Sonora is separating vocals and instruments…": "Sonora sépare les voix et les instruments…",
  "The separation is complete, but no non-silent stems were returned.": "La séparation est terminée, mais aucun stem contenant de l’audio n’a été renvoyé.",
  "Importing your separated tracks into the project…": "Import des pistes séparées dans le projet…",
  "Added {count} of {total} stems…": "{count} stem(s) sur {total} ajouté(s)…",
  "Finished. Your separated stems are now editable tracks in Sonora.": "Terminé. Vos stems séparés sont désormais des pistes modifiables dans Sonora.",
  "Source mix": "Mix source",
  "Sonora separates vocals, drums, bass, guitar, piano and other instruments.": "Sonora sépare les voix, la batterie, la basse, la guitare, le piano et les autres instruments.",
  "This mix exceeds the current limit of 100 MB or 10 minutes. Use a shorter or smaller source mix.": "Ce mix dépasse la limite actuelle de 100 Mo ou 10 minutes. Utilisez un fichier source plus court ou plus léger.",
  "I have the rights to process this recording. I agree to send a temporary copy to Sonora’s processing provider and understand that its retention policy applies.": "Je dispose des droits nécessaires pour traiter cet enregistrement. J’accepte d’envoyer une copie temporaire au fournisseur de traitement de Sonora et comprends que sa politique de conservation s’applique.",
  "The processing provider deletes the uploaded source after reading it and removes result files one hour after the separation ends. Audio is not used to train its models according to its terms.": "Le fournisseur supprime le fichier source après l’avoir lu et efface les pistes générées une heure après la fin de la séparation. Selon ses conditions, l’audio n’est pas utilisé pour entraîner ses modèles.",
  "Separating stems…": "Séparation des stems…",
  "Separate six stems": "Séparer en six stems",
  "Not present in source": "Absent du fichier source",
  "Added to project": "Ajouté au projet",
  "Importing…": "Import…",
  "Import track": "Importer la piste",

  "Cloud project sync": "Synchronisation des projets dans le cloud",
  "Back up your projects, audio, analyses and exports to your private Sonora account.": "Sauvegardez vos projets, fichiers audio, analyses et exports dans votre compte Sonora privé.",
  "This is a private backup. Other users cannot view or download it.": "Cette sauvegarde est privée. Les autres utilisateurs ne peuvent ni la consulter ni la télécharger.",
  "Cloud storage is not configured for this deployment.": "Le stockage cloud n’est pas configuré pour ce déploiement.",
  "Sign in to Sonora to enable cloud backup.": "Connectez-vous à Sonora pour activer les sauvegardes cloud.",
  "Current project": "Projet actuel",
  "Back up current project": "Sauvegarder le projet actuel",
  "Backing up…": "Sauvegarde en cours…",
  "No project is open. Open a project to back it up.": "Aucun projet n’est ouvert. Ouvrez un projet pour le sauvegarder.",
  "Downloading cloud files…": "Téléchargement des fichiers cloud…",
  "Saving cloud project version…": "Enregistrement de la version cloud…",
  "Uploading project files…": "Envoi des fichiers du projet…",
  "Backup complete.": "Sauvegarde terminée.",
  "Cloud backups": "Sauvegardes cloud",
  "A local copy already exists on this device.": "Une copie locale existe déjà sur cet appareil.",
  "Restoring…": "Restauration…",
  "Restore cloud version": "Restaurer la version cloud",
  "Download to this device": "Télécharger sur cet appareil",
  "Restore this version? The local copy will be replaced.": "Restaurer cette version ? La copie locale sera remplacée.",
  "Confirm restore": "Confirmer la restauration",
  "No cloud projects yet. Back up your first project.": "Aucun projet dans le cloud. Sauvegardez votre premier projet.",
  "Restore complete.": "Restauration terminée.",
  "Projects, original audio blobs, analyses, presets and rendered files are stored in this browser's IndexedDB. Cloud backups are separate copies in your private Sonora account. Clearing site data removes the local copy, not a cloud backup.": "Les projets, fichiers audio d’origine, analyses, presets et exports sont stockés dans l’IndexedDB de ce navigateur. Les sauvegardes cloud sont des copies distinctes dans votre compte Sonora privé. Effacer les données du site supprime la copie locale, pas la sauvegarde cloud.",
  "Sign-in and billing use the connected account services. Cloud backups are private to your Sonora account and include the project, audio, analyses and exports. Shared workspaces and real-time collaboration are not included.": "La connexion et la facturation utilisent les services de compte connectés. Les sauvegardes cloud sont privées à votre compte Sonora et incluent le projet, l’audio, les analyses et les exports. Les espaces partagés et la collaboration en temps réel ne sont pas inclus.",

  "Original audio remains local unless you explicitly back it up or send it to a connected processing service.": "L’audio d’origine reste local, sauf si vous le sauvegardez explicitement ou l’envoyez à un service de traitement connecté.",
};

const es: Record<TranslationKey, string> = {
  'Sonora home':'Inicio de Sonora','Primary navigation':'Navegación principal','Workspace menu':'Menú del espacio de trabajo','Workspace navigation':'Navegación del espacio de trabajo','Workspace':'Espacio de trabajo','Studio':'Estudio','Mastering':'Mastering','Reference':'Referencia','AI Assistant':'Asistente IA','Dashboard':'Panel','Projects':'Proyectos','Plans & Add-ons':'Planes y complementos','Account':'Cuenta','Preset Library':'Biblioteca de presets','Audio Analysis':'Análisis de audio','Export Center':'Centro de exportación','Learn & Help':'Aprender y ayuda','Settings':'Ajustes','Interface mode':'Modo de interfaz','Beginner':'Principiante','Engineer':'Ingeniero','About Sonora':'Acerca de Sonora','Start guided tour':'Iniciar visita guiada','Tour':'Visita','Open a project first':'Abre primero un proyecto','Search Sonora':'Buscar en Sonora','Find a workspace or tool…':'Buscar un espacio o una herramienta…','No matching tools':'No hay herramientas coincidentes','Navigate anywhere in Sonora':'Navega por Sonora','Configuration':'Configuración','Configure your workspace, audio engine and connected services.':'Configura tu espacio, el motor de audio y los servicios conectados.','Local-first workspace':'Espacio de trabajo local','Language':'Idioma','Choose the language used across Sonora.':'Elige el idioma de Sonora.','AI assistant':'Asistente IA','Interface':'Interfaz','Audio':'Audio','Project':'Proyecto','Storage & privacy':'Almacenamiento y privacidad','About':'Acerca de','Approval and privacy':'Aprobación y privacidad','Preview before applying':'Vista previa antes de aplicar','Processor changes require your explicit approval.':'Los cambios de procesador requieren tu aprobación.','No raw audio sent to the model':'No se envía audio sin procesar al modelo','The connected assistant receives metadata and measured summaries, not PCM samples.':'El asistente recibe metadatos y mediciones, no muestras PCM.','Appearance':'Apariencia','Local data':'Datos locales','Accounts and privacy':'Cuentas y privacidad','Feature availability':'Disponibilidad de funciones','Delete all local data':'Eliminar todos los datos locales','Cancel':'Cancelar','Save now':'Guardar ahora','Save project':'Guardar proyecto','No project open':'No hay ningún proyecto abierto','Open a project to edit its settings.':'Abre un proyecto para editar sus ajustes.','Refresh connection':'Actualizar conexión','Connected':'Conectado','Offline fallback':'Modo sin conexión','Active':'Activo','Unavailable':'No disponible','Your Sonora identity':'Tu identidad de Sonora','Account & membership':'Cuenta y membresía','Email address':'Correo electrónico','Password':'Contraseña','Forgot password?':'¿Olvidaste tu contraseña?','Sign in':'Iniciar sesión','Create account':'Crear cuenta','Send recovery link':'Enviar enlace de recuperación','Update password':'Actualizar contraseña','Please wait…':'Espera…','Welcome back':'Te damos la bienvenida','Why create an account?':'¿Por qué crear una cuenta?','Manage subscription':'Gestionar suscripción','Your studio':'Tu estudio','Import your song':'Importar tu canción','Create blank project':'Crear proyecto vacío','Continue session':'Continuar sesión','Active project':'Proyecto activo','From first upload to final export':'De la primera importación a la exportación final','Follow the steps in order, or open a workspace whenever you’re ready.':'Sigue los pasos en orden o abre un espacio cuando quieras.','Choose what you want to work on':'Elige en qué quieres trabajar','Open export center':'Abrir centro de exportación','New to mixing and mastering?':'¿Nuevo en mezcla y mastering?','Start guided matching':'Iniciar matching guiado','Search projects…':'Buscar proyectos…','Stored locally in this browser, including the original audio files.':'Guardados localmente en este navegador, incluidos los archivos de audio originales.','Sonora membership':'Membresía de Sonora','Make room for your next record.':'Haz espacio para tu próximo lanzamiento.','Plans & pricing':'Planes y precios','AI credits':'Créditos de IA','Marketplace':'Mercado','Studios & partners':'Estudios y socios','Straightforward plans':'Planes sencillos','Monthly':'Mensual','Yearly · 2 months free':'Anual · 2 meses gratis','Included monthly AI allowance':'Créditos de IA mensuales incluidos','Plan comparison':'Comparar planes','Included':'Incluido','Free':'Gratis','Creator':'Creator','Pro':'Pro','Keep expensive AI work predictable.':'Controla el coste de la IA.','One credit is charged for each authenticated connected-AI assistant request.':'Cada solicitud autenticada al asistente de IA conectado consume un crédito.','What consumes credits today?':'¿Qué consume créditos?','What stays credit-free?':'¿Qué sigue siendo gratis?','Local audio import and playback':'Importación y reproducción de audio local','Local analysis and Reference Match measurements':'Análisis local y mediciones de Reference Match','Built-in DSP and processor editing':'DSP integrado y edición de procesadores','Project editing and offline export':'Edición de proyectos y exportación sin conexión','Reference Match Studio':'Estudio Reference Match','Reference Match':'Reference Match','Analyse':'Analizar','Upload your mix':'Subir tu mezcla','Upload target track':'Subir pista objetivo','Add a reference track':'Añadir pista de referencia','Upload reference':'Subir referencia','Additional references':'Referencias adicionales','Global intensity':'Intensidad global','Render & measure master':'Renderizar y medir el master','Open mastering':'Abrir mastering','Before / after audition':'Escucha antes / después','Listen to A':'Escuchar A','Listen to B':'Escuchar B','Exit audition':'Salir de la escucha','Give your track the final polish, then verify the actual render.':'Dale el acabado final a tu pista y verifica el render real.','Open a project to use the mastering workspace.':'Abre un proyecto para usar el espacio de mastering.','Replace track':'Reemplazar pista','Drag & drop your track':'Arrastra y suelta tu pista','No mastering styles available':'No hay estilos de mastering disponibles','Delivery':'Entrega','Export':'Exportar','Render settings':'Ajustes de renderizado','Advanced export options':'Opciones avanzadas de exportación','Metadata':'Metadatos','Title':'Título','Artist':'Artista','Comment':'Comentario','No exports yet.':'Todavía no hay exportaciones.','Download':'Descargar','Add audio':'Añadir audio','No tracks yet. Add audio to begin.':'Aún no hay pistas. Añade audio para empezar.','Master':'Master','Output':'Salida','Track tools':'Herramientas de pista','Create and organise the channels in this session.':'Crea y organiza los canales de esta sesión.','Master output':'Salida master','Track type':'Tipo de pista','Create track':'Crear pista','Add bus':'Añadir bus','Buses':'Buses','Import stems':'Importar stems','Edit existing tracks':'Editar pistas existentes','What would you like to improve?':'¿Qué quieres mejorar?','Start with a task':'Empezar con una tarea','Choose one to begin':'Elige una para empezar','Preview · proposed changes':'Vista previa · cambios propuestos','Nothing changes until accepted.':'Nada cambia hasta que lo aceptes.','Offline mode':'Modo sin conexión','Full mix':'Mezcla completa','Selected track':'Pista seleccionada','Loop playback':'Reproducción en bucle','Monitor level':'Nivel de escucha','Arrangement':'Arreglo','Snap to grid':'Ajustar a la cuadrícula','Align edits to the grid':'Alinear ediciones con la cuadrícula','Fit timeline':'Ajustar timeline','Duplicate':'Duplicar','Split':'Dividir','Processing chain':'Cadena de procesamiento','No processors on this chain.':'No hay procesadores en esta cadena.','Browse processors':'Explorar procesadores','Search processors…':'Buscar procesadores…',
  'Search': "Buscar",
  "Dismiss": "Cerrar",
  "Audio engine": "Motor de audio",
  "Processing in background": "Procesando en segundo plano",
  "Dismiss notification": "Cerrar notificación",
  "Project progress": "Progreso del proyecto",
  "Close search": "Cerrar búsqueda",
  "Sonora destinations": "Destinos de Sonora",
  "Search Sonora navigation": "Buscar en la navegación de Sonora",
  'Progress': 'Progreso',
  'Toggle setting': 'Alternar ajuste',
  'Explain this': 'Explicar esto',
  'Close explanation': 'Cerrar explicación',
  'Close': 'Cerrar',

  "AI stem separation": "Separación de stems con IA",
  "Separate one mix into six editable audio tracks — included in Sonora.": "Separa una mezcla en seis pistas de audio editables — incluido en Sonora.",
  "No external account or API key is needed. Sonora manages the processing service for you.": "No necesitas una cuenta externa ni una clave API. Sonora gestiona el servicio de procesamiento por ti.",
  "Import a main mix first. Sonora keeps the original in your local project and sends a temporary processing copy only after you confirm.": "Importa primero tu mezcla principal. Sonora conserva el original en tu proyecto local y solo envía una copia temporal para procesarla después de que lo confirmes.",
  "Confirm that you have the right to process this audio and agree to send it for separation.": "Confirma que tienes derecho a procesar este audio y acepta enviarlo para su separación.",
  "Sending audio to Sonora’s secure separation service…": "Enviando el audio al servicio seguro de separación de Sonora…",
  "Your separation is queued. Sonora is processing your mix…": "La separación está en cola. Sonora está procesando tu mezcla…",
  "Your mix is waiting in the processing queue. Position: {position}.": "Tu mezcla está esperando en la cola de procesamiento. Posición: {position}.",
  "Sonora is securely transferring the audio…": "Sonora está transfiriendo el audio de forma segura…",
  "Sonora is separating vocals and instruments…": "Sonora está separando las voces y los instrumentos…",
  "The separation is complete, but no non-silent stems were returned.": "La separación ha terminado, pero no se han devuelto stems con contenido de audio.",
  "Importing your separated tracks into the project…": "Importando las pistas separadas al proyecto…",
  "Added {count} of {total} stems…": "Se han añadido {count} de {total} stems…",
  "Finished. Your separated stems are now editable tracks in Sonora.": "Listo. Tus stems separados ya son pistas editables en Sonora.",
  "Source mix": "Mezcla de origen",
  "Sonora separates vocals, drums, bass, guitar, piano and other instruments.": "Sonora separa voces, batería, bajo, guitarra, piano y otros instrumentos.",
  "This mix exceeds the current limit of 100 MB or 10 minutes. Use a shorter or smaller source mix.": "Esta mezcla supera el límite actual de 100 MB o 10 minutos. Usa un archivo de origen más corto o más pequeño.",
  "I have the rights to process this recording. I agree to send a temporary copy to Sonora’s processing provider and understand that its retention policy applies.": "Tengo los derechos para procesar esta grabación. Acepto enviar una copia temporal al proveedor de procesamiento de Sonora y entiendo que se aplica su política de conservación.",
  "The processing provider deletes the uploaded source after reading it and removes result files one hour after the separation ends. Audio is not used to train its models according to its terms.": "El proveedor elimina el archivo original después de leerlo y borra los resultados una hora después de finalizar la separación. Según sus condiciones, el audio no se utiliza para entrenar sus modelos.",
  "Separating stems…": "Separando stems…",
  "Separate six stems": "Separar en seis stems",
  "Not present in source": "No está presente en el origen",
  "Added to project": "Añadido al proyecto",
  "Importing…": "Importando…",
  "Import track": "Importar pista",

  "Cloud project sync": "Sincronización de proyectos en la nube",
  "Back up your projects, audio, analyses and exports to your private Sonora account.": "Guarda copias de seguridad de tus proyectos, audio, análisis y exportaciones en tu cuenta privada de Sonora.",
  "This is a private backup. Other users cannot view or download it.": "Esta copia de seguridad es privada. Otros usuarios no pueden verla ni descargarla.",
  "Cloud storage is not configured for this deployment.": "El almacenamiento en la nube no está configurado para este despliegue.",
  "Sign in to Sonora to enable cloud backup.": "Inicia sesión en Sonora para activar las copias de seguridad en la nube.",
  "Current project": "Proyecto actual",
  "Back up current project": "Guardar el proyecto actual en la nube",
  "Backing up…": "Guardando…",
  "No project is open. Open a project to back it up.": "No hay ningún proyecto abierto. Abre un proyecto para guardarlo.",
  "Downloading cloud files…": "Descargando archivos de la nube…",
  "Saving cloud project version…": "Guardando la versión del proyecto en la nube…",
  "Uploading project files…": "Subiendo los archivos del proyecto…",
  "Backup complete.": "Copia de seguridad completada.",
  "Cloud backups": "Copias de seguridad en la nube",
  "A local copy already exists on this device.": "Ya existe una copia local en este dispositivo.",
  "Restoring…": "Restaurando…",
  "Restore cloud version": "Restaurar versión de la nube",
  "Download to this device": "Descargar en este dispositivo",
  "Restore this version? The local copy will be replaced.": "¿Restaurar esta versión? Se reemplazará la copia local.",
  "Confirm restore": "Confirmar restauración",
  "No cloud projects yet. Back up your first project.": "Aún no hay proyectos en la nube. Guarda tu primer proyecto.",
  "Restore complete.": "Restauración completada.",
  "Projects, original audio blobs, analyses, presets and rendered files are stored in this browser's IndexedDB. Cloud backups are separate copies in your private Sonora account. Clearing site data removes the local copy, not a cloud backup.": "Los proyectos, archivos de audio originales, análisis, presets y archivos exportados se guardan en IndexedDB de este navegador. Las copias en la nube son copias independientes en tu cuenta privada de Sonora. Borrar los datos del sitio elimina la copia local, no la copia en la nube.",
  "Sign-in and billing use the connected account services. Cloud backups are private to your Sonora account and include the project, audio, analyses and exports. Shared workspaces and real-time collaboration are not included.": "El inicio de sesión y la facturación utilizan los servicios de cuenta conectados. Las copias en la nube son privadas de tu cuenta de Sonora e incluyen el proyecto, el audio, los análisis y las exportaciones. No se incluyen espacios compartidos ni colaboración en tiempo real.",

  "Original audio remains local unless you explicitly back it up or send it to a connected processing service.": "El audio original permanece en tu dispositivo, salvo que lo guardes expresamente en la nube o lo envíes a un servicio de procesamiento conectado.",
};

const de: Record<TranslationKey, string> = {
  'Sonora home':'Sonora-Startseite','Primary navigation':'Hauptnavigation','Workspace menu':'Arbeitsbereich-Menü','Workspace navigation':'Arbeitsbereich-Navigation','Workspace':'Arbeitsbereich','Studio':'Studio','Mastering':'Mastering','Reference':'Referenz','AI Assistant':'KI-Assistent','Dashboard':'Übersicht','Projects':'Projekte','Plans & Add-ons':'Tarife und Extras','Account':'Konto','Preset Library':'Preset-Bibliothek','Audio Analysis':'Audioanalyse','Export Center':'Export-Center','Learn & Help':'Lernen und Hilfe','Settings':'Einstellungen','Interface mode':'Oberflächenmodus','Beginner':'Einsteiger','Engineer':'Engineer','About Sonora':'Über Sonora','Start guided tour':'Geführte Tour starten','Tour':'Tour','Open a project first':'Öffne zuerst ein Projekt','Search Sonora':'Sonora durchsuchen','Find a workspace or tool…':'Arbeitsbereich oder Werkzeug suchen…','No matching tools':'Keine passenden Werkzeuge','Navigate anywhere in Sonora':'In Sonora navigieren','Configuration':'Konfiguration','Configure your workspace, audio engine and connected services.':'Arbeitsbereich, Audio-Engine und verbundene Dienste konfigurieren.','Local-first workspace':'Lokaler Arbeitsbereich','Language':'Sprache','Choose the language used across Sonora.':'Sprache für Sonora auswählen.','AI assistant':'KI-Assistent','Interface':'Oberfläche','Audio':'Audio','Project':'Projekt','Storage & privacy':'Speicher und Datenschutz','About':'Info','Approval and privacy':'Freigabe und Datenschutz','Preview before applying':'Vor dem Anwenden ansehen','Processor changes require your explicit approval.':'Prozessoränderungen benötigen deine ausdrückliche Freigabe.','No raw audio sent to the model':'Keine Audiodaten an das Modell gesendet','The connected assistant receives metadata and measured summaries, not PCM samples.':'Der Assistent erhält Metadaten und Messwerte, keine PCM-Samples.','Appearance':'Darstellung','Local data':'Lokale Daten','Accounts and privacy':'Konten und Datenschutz','Feature availability':'Funktionsverfügbarkeit','Delete all local data':'Alle lokalen Daten löschen','Cancel':'Abbrechen','Save now':'Jetzt speichern','Save project':'Projekt speichern','No project open':'Kein Projekt geöffnet','Open a project to edit its settings.':'Öffne ein Projekt, um seine Einstellungen zu bearbeiten.','Refresh connection':'Verbindung aktualisieren','Connected':'Verbunden','Offline fallback':'Offline-Modus','Active':'Aktiv','Unavailable':'Nicht verfügbar','Your Sonora identity':'Deine Sonora-Identität','Account & membership':'Konto und Mitgliedschaft','Email address':'E-Mail-Adresse','Password':'Passwort','Forgot password?':'Passwort vergessen?','Sign in':'Anmelden','Create account':'Konto erstellen','Send recovery link':'Wiederherstellungslink senden','Update password':'Passwort aktualisieren','Please wait…':'Bitte warten…','Welcome back':'Willkommen zurück','Why create an account?':'Warum ein Konto erstellen?','Manage subscription':'Abonnement verwalten','Your studio':'Dein Studio','Import your song':'Song importieren','Create blank project':'Leeres Projekt erstellen','Continue session':'Session fortsetzen','Active project':'Aktives Projekt','From first upload to final export':'Vom ersten Import bis zum finalen Export','Follow the steps in order, or open a workspace whenever you’re ready.':'Folge den Schritten oder öffne jederzeit einen Arbeitsbereich.','Choose what you want to work on':'Wähle deinen Arbeitsbereich','Open export center':'Export-Center öffnen','New to mixing and mastering?':'Neu beim Mixing und Mastering?','Start guided matching':'Geführten Abgleich starten','Search projects…':'Projekte suchen…','Stored locally in this browser, including the original audio files.':'In diesem Browser gespeichert, einschließlich der Original-Audiodateien.','Sonora membership':'Sonora-Mitgliedschaft','Make room for your next record.':'Schaffe Platz für deinen nächsten Track.','Plans & pricing':'Tarife und Preise','AI credits':'KI-Credits','Marketplace':'Marktplatz','Studios & partners':'Studios und Partner','Straightforward plans':'Klare Tarife','Monthly':'Monatlich','Yearly · 2 months free':'Jährlich · 2 Monate gratis','Included monthly AI allowance':'Monatliches KI-Guthaben','Plan comparison':'Tarife vergleichen','Included':'Enthalten','Free':'Kostenlos','Creator':'Creator','Pro':'Pro','Keep expensive AI work predictable.':'KI-Kosten planbar halten.','One credit is charged for each authenticated connected-AI assistant request.':'Jede authentifizierte Anfrage an den verbundenen KI-Assistenten kostet ein Credit.','What consumes credits today?':'Was verbraucht Credits?','What stays credit-free?':'Was bleibt kostenlos?','Local audio import and playback':'Lokaler Audioimport und Wiedergabe','Local analysis and Reference Match measurements':'Lokale Analyse und Reference-Match-Messungen','Built-in DSP and processor editing':'Integriertes DSP und Prozessorbearbeitung','Project editing and offline export':'Projektbearbeitung und Offline-Export','Reference Match Studio':'Reference-Match-Studio','Reference Match':'Reference Match','Analyse':'Analysieren','Upload your mix':'Mix hochladen','Upload target track':'Zieltrack hochladen','Add a reference track':'Referenztrack hinzufügen','Upload reference':'Referenz hochladen','Additional references':'Weitere Referenzen','Global intensity':'Globale Intensität','Render & measure master':'Master rendern und messen','Open mastering':'Mastering öffnen','Before / after audition':'Vorher-Nachher anhören','Listen to A':'A anhören','Listen to B':'B anhören','Exit audition':'Wiedergabe beenden','Give your track the final polish, then verify the actual render.':'Gib deinem Track den letzten Feinschliff und prüfe den tatsächlichen Render.','Open a project to use the mastering workspace.':'Öffne ein Projekt für den Mastering-Arbeitsbereich.','Replace track':'Track ersetzen','Drag & drop your track':'Track hier ablegen','No mastering styles available':'Keine Mastering-Stile verfügbar','Delivery':'Ausgabe','Export':'Export','Render settings':'Render-Einstellungen','Advanced export options':'Erweiterte Exportoptionen','Metadata':'Metadaten','Title':'Titel','Artist':'Künstler','Comment':'Kommentar','No exports yet.':'Noch keine Exporte.','Download':'Herunterladen','Add audio':'Audio hinzufügen','No tracks yet. Add audio to begin.':'Noch keine Tracks. Füge Audio hinzu.','Master':'Master','Output':'Ausgabe','Track tools':'Track-Werkzeuge','Create and organise the channels in this session.':'Kanäle in dieser Session erstellen und organisieren.','Master output':'Master-Ausgabe','Track type':'Track-Typ','Create track':'Track erstellen','Add bus':'Bus hinzufügen','Buses':'Busse','Import stems':'Stems importieren','Edit existing tracks':'Vorhandene Tracks bearbeiten','What would you like to improve?':'Was möchtest du verbessern?','Start with a task':'Mit einer Aufgabe starten','Choose one to begin':'Wähle einen Startpunkt','Preview · proposed changes':'Vorschau · vorgeschlagene Änderungen','Nothing changes until accepted.':'Bis zur Freigabe wird nichts geändert.','Offline mode':'Offline-Modus','Full mix':'Gesamter Mix','Selected track':'Ausgewählter Track','Loop playback':'Wiedergabe wiederholen','Monitor level':'Abhörpegel','Arrangement':'Arrangement','Snap to grid':'Am Raster einrasten','Align edits to the grid':'Bearbeitungen am Raster ausrichten','Fit timeline':'Timeline anpassen','Duplicate':'Duplizieren','Split':'Teilen','Processing chain':'Effektkette','No processors on this chain.':'Keine Prozessoren in dieser Kette.','Browse processors':'Prozessoren durchsuchen','Search processors…':'Prozessoren suchen…',
  'Search': "Suchen",
  "Dismiss": "Schließen",
  "Audio engine": "Audio-Engine",
  "Processing in background": "Wird im Hintergrund verarbeitet",
  "Dismiss notification": "Benachrichtigung schließen",
  "Project progress": "Projektfortschritt",
  "Close search": "Suche schließen",
  "Sonora destinations": "Sonora-Ziele",
  "Search Sonora navigation": "Sonora-Navigation durchsuchen",
  'Progress': 'Fortschritt',
  'Toggle setting': 'Einstellung umschalten',
  'Explain this': 'Dies erklären',
  'Close explanation': 'Erklärung schließen',
  'Close': 'Schließen',

  "AI stem separation": "KI-Stem-Separation",
  "Separate one mix into six editable audio tracks — included in Sonora.": "Teile einen Mix in sechs bearbeitbare Audiospuren auf — in Sonora enthalten.",
  "No external account or API key is needed. Sonora manages the processing service for you.": "Du brauchst weder ein externes Konto noch einen API-Schlüssel. Sonora stellt den Verarbeitungsdienst bereit.",
  "Import a main mix first. Sonora keeps the original in your local project and sends a temporary processing copy only after you confirm.": "Importiere zuerst deinen Hauptmix. Sonora behält das Original in deinem lokalen Projekt und sendet erst nach deiner Bestätigung eine temporäre Kopie zur Verarbeitung.",
  "Confirm that you have the right to process this audio and agree to send it for separation.": "Bestätige, dass du berechtigt bist, dieses Audio zu verarbeiten, und dass du der Übermittlung zur Trennung zustimmst.",
  "Sending audio to Sonora’s secure separation service…": "Audio wird an Sonoras sicheren Stem-Separationsdienst gesendet…",
  "Your separation is queued. Sonora is processing your mix…": "Deine Trennung wurde eingereiht. Sonora verarbeitet deinen Mix…",
  "Your mix is waiting in the processing queue. Position: {position}.": "Dein Mix wartet in der Verarbeitungswarteschlange. Position: {position}.",
  "Sonora is securely transferring the audio…": "Sonora überträgt das Audio sicher…",
  "Sonora is separating vocals and instruments…": "Sonora trennt Gesang und Instrumente…",
  "The separation is complete, but no non-silent stems were returned.": "Die Trennung ist abgeschlossen, aber es wurden keine hörbaren Stems zurückgegeben.",
  "Importing your separated tracks into the project…": "Getrennte Spuren werden ins Projekt importiert…",
  "Added {count} of {total} stems…": "{count} von {total} Stems hinzugefügt…",
  "Finished. Your separated stems are now editable tracks in Sonora.": "Fertig. Deine getrennten Stems sind jetzt bearbeitbare Spuren in Sonora.",
  "Source mix": "Quellmix",
  "Sonora separates vocals, drums, bass, guitar, piano and other instruments.": "Sonora trennt Gesang, Schlagzeug, Bass, Gitarre, Klavier und weitere Instrumente.",
  "This mix exceeds the current limit of 100 MB or 10 minutes. Use a shorter or smaller source mix.": "Dieser Mix überschreitet das aktuelle Limit von 100 MB oder 10 Minuten. Verwende eine kürzere oder kleinere Quelldatei.",
  "I have the rights to process this recording. I agree to send a temporary copy to Sonora’s processing provider and understand that its retention policy applies.": "Ich bin berechtigt, diese Aufnahme zu verarbeiten. Ich stimme zu, eine temporäre Kopie an Sonoras Verarbeitungsanbieter zu senden, und akzeptiere dessen Aufbewahrungsrichtlinie.",
  "The processing provider deletes the uploaded source after reading it and removes result files one hour after the separation ends. Audio is not used to train its models according to its terms.": "Der Verarbeitungsanbieter löscht die Quelldatei nach dem Einlesen und entfernt die Ergebnisse eine Stunde nach Abschluss der Trennung. Laut seinen Bedingungen wird Audio nicht zum Trainieren der Modelle verwendet.",
  "Separating stems…": "Stems werden getrennt…",
  "Separate six stems": "Sechs Stems trennen",
  "Not present in source": "In der Quelle nicht vorhanden",
  "Added to project": "Zum Projekt hinzugefügt",
  "Importing…": "Importiere…",
  "Import track": "Spur importieren",

  "Cloud project sync": "Cloud-Synchronisierung von Projekten",
  "Back up your projects, audio, analyses and exports to your private Sonora account.": "Sichere deine Projekte, Audiodateien, Analysen und Exporte in deinem privaten Sonora-Konto.",
  "This is a private backup. Other users cannot view or download it.": "Dieses Backup ist privat. Andere Nutzer können es weder ansehen noch herunterladen.",
  "Cloud storage is not configured for this deployment.": "Cloud-Speicher ist für diese Bereitstellung nicht eingerichtet.",
  "Sign in to Sonora to enable cloud backup.": "Melde dich bei Sonora an, um Cloud-Backups zu aktivieren.",
  "Current project": "Aktuelles Projekt",
  "Back up current project": "Aktuelles Projekt sichern",
  "Backing up…": "Backup wird erstellt…",
  "No project is open. Open a project to back it up.": "Kein Projekt geöffnet. Öffne ein Projekt, um es zu sichern.",
  "Downloading cloud files…": "Cloud-Dateien werden heruntergeladen…",
  "Saving cloud project version…": "Cloud-Projektversion wird gespeichert…",
  "Uploading project files…": "Projektdateien werden hochgeladen…",
  "Backup complete.": "Backup abgeschlossen.",
  "Cloud backups": "Cloud-Backups",
  "A local copy already exists on this device.": "Auf diesem Gerät ist bereits eine lokale Kopie vorhanden.",
  "Restoring…": "Wiederherstellung…",
  "Restore cloud version": "Cloud-Version wiederherstellen",
  "Download to this device": "Auf dieses Gerät herunterladen",
  "Restore this version? The local copy will be replaced.": "Diese Version wiederherstellen? Die lokale Kopie wird ersetzt.",
  "Confirm restore": "Wiederherstellung bestätigen",
  "No cloud projects yet. Back up your first project.": "Noch keine Cloud-Projekte. Sichere dein erstes Projekt.",
  "Restore complete.": "Wiederherstellung abgeschlossen.",
  "Projects, original audio blobs, analyses, presets and rendered files are stored in this browser's IndexedDB. Cloud backups are separate copies in your private Sonora account. Clearing site data removes the local copy, not a cloud backup.": "Projekte, Original-Audiodateien, Analysen, Presets und gerenderte Dateien werden in der IndexedDB dieses Browsers gespeichert. Cloud-Backups sind separate Kopien in deinem privaten Sonora-Konto. Beim Löschen der Websitedaten wird nur die lokale Kopie gelöscht, nicht das Cloud-Backup.",
  "Sign-in and billing use the connected account services. Cloud backups are private to your Sonora account and include the project, audio, analyses and exports. Shared workspaces and real-time collaboration are not included.": "Anmeldung und Abrechnung verwenden die verbundenen Kontodienste. Cloud-Backups sind privat in deinem Sonora-Konto und enthalten das Projekt, Audio, Analysen und Exporte. Gemeinsame Arbeitsbereiche und Zusammenarbeit in Echtzeit sind nicht enthalten.",

  "Original audio remains local unless you explicitly back it up or send it to a connected processing service.": "Das Originalaudio bleibt lokal, sofern du es nicht ausdrücklich sicherst oder an einen verbundenen Verarbeitungsdienst sendest.",
};

const it: Record<TranslationKey, string> = {
  'Sonora home':'Home Sonora','Primary navigation':'Navigazione principale','Workspace menu':'Menu area di lavoro','Workspace navigation':'Navigazione area di lavoro','Workspace':'Area di lavoro','Studio':'Studio','Mastering':'Mastering','Reference':'Riferimento','AI Assistant':'Assistente IA','Dashboard':'Dashboard','Projects':'Progetti','Plans & Add-ons':'Piani e componenti aggiuntivi','Account':'Account','Preset Library':'Libreria preset','Audio Analysis':'Analisi audio','Export Center':'Centro esportazione','Learn & Help':'Guide e assistenza','Settings':'Impostazioni','Interface mode':'Modalità interfaccia','Beginner':'Principiante','Engineer':'Tecnico','About Sonora':'Informazioni su Sonora','Start guided tour':'Avvia il tour guidato','Tour':'Tour','Open a project first':'Apri prima un progetto','Search Sonora':'Cerca in Sonora','Find a workspace or tool…':'Cerca un’area o uno strumento…','No matching tools':'Nessuno strumento corrispondente','Navigate anywhere in Sonora':'Naviga in Sonora','Configuration':'Configurazione','Configure your workspace, audio engine and connected services.':'Configura l’area di lavoro, il motore audio e i servizi connessi.','Local-first workspace':'Area di lavoro locale','Language':'Lingua','Choose the language used across Sonora.':'Scegli la lingua di Sonora.','AI assistant':'Assistente IA','Interface':'Interfaccia','Audio':'Audio','Project':'Progetto','Storage & privacy':'Archiviazione e privacy','About':'Informazioni','Approval and privacy':'Approvazione e privacy','Preview before applying':'Anteprima prima di applicare','Processor changes require your explicit approval.':'Le modifiche ai processori richiedono la tua approvazione.','No raw audio sent to the model':'Nessun audio grezzo inviato al modello','The connected assistant receives metadata and measured summaries, not PCM samples.':'L’assistente riceve metadati e riepiloghi delle misure, non campioni PCM.','Appearance':'Aspetto','Local data':'Dati locali','Accounts and privacy':'Account e privacy','Feature availability':'Disponibilità funzioni','Delete all local data':'Elimina tutti i dati locali','Cancel':'Annulla','Save now':'Salva ora','Save project':'Salva progetto','No project open':'Nessun progetto aperto','Open a project to edit its settings.':'Apri un progetto per modificarne le impostazioni.','Refresh connection':'Aggiorna connessione','Connected':'Connesso','Offline fallback':'Modalità offline','Active':'Attivo','Unavailable':'Non disponibile','Your Sonora identity':'La tua identità Sonora','Account & membership':'Account e abbonamento','Email address':'Indirizzo e-mail','Password':'Password','Forgot password?':'Password dimenticata?','Sign in':'Accedi','Create account':'Crea account','Send recovery link':'Invia link di recupero','Update password':'Aggiorna password','Please wait…':'Attendi…','Welcome back':'Bentornato','Why create an account?':'Perché creare un account?','Manage subscription':'Gestisci abbonamento','Your studio':'Il tuo studio','Import your song':'Importa il tuo brano','Create blank project':'Crea progetto vuoto','Continue session':'Continua sessione','Active project':'Progetto attivo','From first upload to final export':'Dal primo import all’export finale','Follow the steps in order, or open a workspace whenever you’re ready.':'Segui i passaggi in ordine o apri un’area quando vuoi.','Choose what you want to work on':'Scegli su cosa lavorare','Open export center':'Apri centro esportazione','New to mixing and mastering?':'Nuovo nel mixing e mastering?','Start guided matching':'Avvia il matching guidato','Search projects…':'Cerca progetti…','Stored locally in this browser, including the original audio files.':'Salvati localmente in questo browser, inclusi i file audio originali.','Sonora membership':'Abbonamento Sonora','Make room for your next record.':'Fai spazio al tuo prossimo brano.','Plans & pricing':'Piani e prezzi','AI credits':'Crediti IA','Marketplace':'Marketplace','Studios & partners':'Studi e partner','Straightforward plans':'Piani semplici','Monthly':'Mensile','Yearly · 2 months free':'Annuale · 2 mesi gratis','Included monthly AI allowance':'Crediti IA mensili inclusi','Plan comparison':'Confronto piani','Included':'Incluso','Free':'Gratis','Creator':'Creator','Pro':'Pro','Keep expensive AI work predictable.':'Mantieni prevedibili i costi dell’IA.','One credit is charged for each authenticated connected-AI assistant request.':'Ogni richiesta autenticata all’assistente IA connesso consuma un credito.','What consumes credits today?':'Cosa consuma crediti?','What stays credit-free?':'Cosa resta gratuito?','Local audio import and playback':'Import e riproduzione audio locali','Local analysis and Reference Match measurements':'Analisi locale e misure Reference Match','Built-in DSP and processor editing':'DSP integrato e modifica dei processori','Project editing and offline export':'Modifica dei progetti ed export offline','Reference Match Studio':'Studio Reference Match','Reference Match':'Reference Match','Analyse':'Analizza','Upload your mix':'Carica il tuo mix','Upload target track':'Carica la traccia obiettivo','Add a reference track':'Aggiungi una traccia di riferimento','Upload reference':'Carica riferimento','Additional references':'Riferimenti aggiuntivi','Global intensity':'Intensità globale','Render & measure master':'Renderizza e misura il master','Open mastering':'Apri mastering','Before / after audition':'Ascolto prima / dopo','Listen to A':'Ascolta A','Listen to B':'Ascolta B','Exit audition':'Esci dall’ascolto','Give your track the final polish, then verify the actual render.':'Dai alla traccia la rifinitura finale e verifica il render effettivo.','Open a project to use the mastering workspace.':'Apri un progetto per usare l’area mastering.','Replace track':'Sostituisci traccia','Drag & drop your track':'Trascina qui la tua traccia','No mastering styles available':'Nessuno stile di mastering disponibile','Delivery':'Consegna','Export':'Esporta','Render settings':'Impostazioni render','Advanced export options':'Opzioni export avanzate','Metadata':'Metadati','Title':'Titolo','Artist':'Artista','Comment':'Commento','No exports yet.':'Nessun export disponibile.','Download':'Scarica','Add audio':'Aggiungi audio','No tracks yet. Add audio to begin.':'Nessuna traccia. Aggiungi audio per iniziare.','Master':'Master','Output':'Uscita','Track tools':'Strumenti traccia','Create and organise the channels in this session.':'Crea e organizza i canali di questa sessione.','Master output':'Uscita master','Track type':'Tipo di traccia','Create track':'Crea traccia','Add bus':'Aggiungi bus','Buses':'Bus','Import stems':'Importa stem','Edit existing tracks':'Modifica tracce esistenti','What would you like to improve?':'Cosa vorresti migliorare?','Start with a task':'Inizia con un’attività','Choose one to begin':'Scegline una per iniziare','Preview · proposed changes':'Anteprima · modifiche proposte','Nothing changes until accepted.':'Nulla cambia finché non approvi.','Offline mode':'Modalità offline','Full mix':'Mix completo','Selected track':'Traccia selezionata','Loop playback':'Riproduzione in loop','Monitor level':'Livello monitor','Arrangement':'Arrangiamento','Snap to grid':'Aggancia alla griglia','Align edits to the grid':'Allinea le modifiche alla griglia','Fit timeline':'Adatta timeline','Duplicate':'Duplica','Split':'Dividi','Processing chain':'Catena di processamento','No processors on this chain.':'Nessun processore in questa catena.','Browse processors':'Sfoglia processori','Search processors…':'Cerca processori…',
  'Search': "Cerca",
  "Dismiss": "Chiudi",
  "Audio engine": "Motore audio",
  "Processing in background": "Elaborazione in background",
  "Dismiss notification": "Chiudi notifica",
  "Project progress": "Avanzamento del progetto",
  "Close search": "Chiudi ricerca",
  "Sonora destinations": "Destinazioni Sonora",
  "Search Sonora navigation": "Cerca nella navigazione di Sonora",
  'Progress': 'Avanzamento',
  'Toggle setting': 'Attiva o disattiva l’impostazione',
  'Explain this': 'Spiega questo',
  'Close explanation': 'Chiudi spiegazione',
  'Close': 'Chiudi',

  "AI stem separation": "Separazione degli stem con IA",
  "Separate one mix into six editable audio tracks — included in Sonora.": "Dividi un mix in sei tracce audio modificabili — incluso in Sonora.",
  "No external account or API key is needed. Sonora manages the processing service for you.": "Non serve un account esterno né una chiave API. Sonora gestisce il servizio di elaborazione.",
  "Import a main mix first. Sonora keeps the original in your local project and sends a temporary processing copy only after you confirm.": "Importa prima il mix principale. Sonora conserva l’originale nel progetto locale e invia una copia temporanea per l’elaborazione solo dopo la tua conferma.",
  "Confirm that you have the right to process this audio and agree to send it for separation.": "Conferma di avere i diritti per elaborare questo audio e acconsenti al suo invio per la separazione.",
  "Sending audio to Sonora’s secure separation service…": "Invio dell’audio al servizio sicuro di separazione di Sonora…",
  "Your separation is queued. Sonora is processing your mix…": "La separazione è in coda. Sonora sta elaborando il mix…",
  "Your mix is waiting in the processing queue. Position: {position}.": "Il mix è in attesa nella coda di elaborazione. Posizione: {position}.",
  "Sonora is securely transferring the audio…": "Sonora sta trasferendo l’audio in modo sicuro…",
  "Sonora is separating vocals and instruments…": "Sonora sta separando voci e strumenti…",
  "The separation is complete, but no non-silent stems were returned.": "La separazione è terminata, ma non sono stati restituiti stem con contenuto audio.",
  "Importing your separated tracks into the project…": "Importazione delle tracce separate nel progetto…",
  "Added {count} of {total} stems…": "Aggiunti {count} stem su {total}…",
  "Finished. Your separated stems are now editable tracks in Sonora.": "Fatto. Gli stem separati sono ora tracce modificabili in Sonora.",
  "Source mix": "Mix sorgente",
  "Sonora separates vocals, drums, bass, guitar, piano and other instruments.": "Sonora separa voci, batteria, basso, chitarra, pianoforte e altri strumenti.",
  "This mix exceeds the current limit of 100 MB or 10 minutes. Use a shorter or smaller source mix.": "Questo mix supera il limite attuale di 100 MB o 10 minuti. Usa un file sorgente più breve o più piccolo.",
  "I have the rights to process this recording. I agree to send a temporary copy to Sonora’s processing provider and understand that its retention policy applies.": "Ho i diritti per elaborare questa registrazione. Acconsento all’invio di una copia temporanea al fornitore di elaborazione di Sonora e comprendo che si applica la sua politica di conservazione.",
  "The processing provider deletes the uploaded source after reading it and removes result files one hour after the separation ends. Audio is not used to train its models according to its terms.": "Il fornitore elimina il file sorgente dopo averlo letto e rimuove i risultati un’ora dopo la fine della separazione. Secondo i suoi termini, l’audio non viene usato per addestrare i modelli.",
  "Separating stems…": "Separazione degli stem…",
  "Separate six stems": "Separa sei stem",
  "Not present in source": "Assente nella sorgente",
  "Added to project": "Aggiunto al progetto",
  "Importing…": "Importazione…",
  "Import track": "Importa traccia",

  "Cloud project sync": "Sincronizzazione dei progetti nel cloud",
  "Back up your projects, audio, analyses and exports to your private Sonora account.": "Esegui il backup di progetti, audio, analisi ed esportazioni nel tuo account Sonora privato.",
  "This is a private backup. Other users cannot view or download it.": "Questo backup è privato. Gli altri utenti non possono visualizzarlo né scaricarlo.",
  "Cloud storage is not configured for this deployment.": "Lo spazio cloud non è configurato per questa distribuzione.",
  "Sign in to Sonora to enable cloud backup.": "Accedi a Sonora per attivare i backup nel cloud.",
  "Current project": "Progetto attuale",
  "Back up current project": "Esegui il backup del progetto attuale",
  "Backing up…": "Backup in corso…",
  "No project is open. Open a project to back it up.": "Nessun progetto aperto. Apri un progetto per eseguirne il backup.",
  "Downloading cloud files…": "Download dei file dal cloud…",
  "Saving cloud project version…": "Salvataggio della versione del progetto nel cloud…",
  "Uploading project files…": "Caricamento dei file del progetto…",
  "Backup complete.": "Backup completato.",
  "Cloud backups": "Backup nel cloud",
  "A local copy already exists on this device.": "Su questo dispositivo esiste già una copia locale.",
  "Restoring…": "Ripristino…",
  "Restore cloud version": "Ripristina la versione cloud",
  "Download to this device": "Scarica su questo dispositivo",
  "Restore this version? The local copy will be replaced.": "Ripristinare questa versione? La copia locale verrà sostituita.",
  "Confirm restore": "Conferma ripristino",
  "No cloud projects yet. Back up your first project.": "Non ci sono ancora progetti nel cloud. Esegui il backup del primo progetto.",
  "Restore complete.": "Ripristino completato.",
  "Projects, original audio blobs, analyses, presets and rendered files are stored in this browser's IndexedDB. Cloud backups are separate copies in your private Sonora account. Clearing site data removes the local copy, not a cloud backup.": "Progetti, file audio originali, analisi, preset ed esportazioni vengono conservati nell’IndexedDB di questo browser. I backup cloud sono copie separate nel tuo account Sonora privato. La cancellazione dei dati del sito elimina la copia locale, non il backup cloud.",
  "Sign-in and billing use the connected account services. Cloud backups are private to your Sonora account and include the project, audio, analyses and exports. Shared workspaces and real-time collaboration are not included.": "Accesso e fatturazione usano i servizi account collegati. I backup cloud sono privati del tuo account Sonora e includono progetto, audio, analisi ed esportazioni. Gli spazi condivisi e la collaborazione in tempo reale non sono inclusi.",

  "Original audio remains local unless you explicitly back it up or send it to a connected processing service.": "L’audio originale rimane locale, a meno che tu non scelga esplicitamente di eseguirne il backup o inviarlo a un servizio di elaborazione collegato.",
};

const nl: Record<TranslationKey, string> = {
  'Sonora home':'Sonora-startpagina','Primary navigation':'Hoofdnavigatie','Workspace menu':'Werkruimte-menu','Workspace navigation':'Werkruimtenavigatie','Workspace':'Werkruimte','Studio':'Studio','Mastering':'Mastering','Reference':'Referentie','AI Assistant':'AI-assistent','Dashboard':'Dashboard','Projects':'Projecten','Plans & Add-ons':'Abonnementen en extra’s','Account':'Account','Preset Library':'Presetbibliotheek','Audio Analysis':'Audioanalyse','Export Center':'Exportcentrum','Learn & Help':'Leren en hulp','Settings':'Instellingen','Interface mode':'Interfacemodus','Beginner':'Beginner','Engineer':'Engineer','About Sonora':'Over Sonora','Start guided tour':'Rondleiding starten','Tour':'Rondleiding','Open a project first':'Open eerst een project','Search Sonora':'Sonora doorzoeken','Find a workspace or tool…':'Zoek een werkruimte of tool…','No matching tools':'Geen overeenkomende tools','Navigate anywhere in Sonora':'Navigeer door Sonora','Configuration':'Configuratie','Configure your workspace, audio engine and connected services.':'Configureer je werkruimte, audio-engine en gekoppelde diensten.','Local-first workspace':'Lokale werkruimte','Language':'Taal','Choose the language used across Sonora.':'Kies de taal voor Sonora.','AI assistant':'AI-assistent','Interface':'Interface','Audio':'Audio','Project':'Project','Storage & privacy':'Opslag en privacy','About':'Over','Approval and privacy':'Goedkeuring en privacy','Preview before applying':'Voorbeeld bekijken vóór toepassen','Processor changes require your explicit approval.':'Wijzigingen aan processors vereisen jouw goedkeuring.','No raw audio sent to the model':'Geen ruwe audio naar het model verzonden','The connected assistant receives metadata and measured summaries, not PCM samples.':'De assistent ontvangt metadata en meetoverzichten, geen PCM-samples.','Appearance':'Weergave','Local data':'Lokale gegevens','Accounts and privacy':'Accounts en privacy','Feature availability':'Beschikbaarheid van functies','Delete all local data':'Alle lokale gegevens verwijderen','Cancel':'Annuleren','Save now':'Nu opslaan','Save project':'Project opslaan','No project open':'Geen project geopend','Open a project to edit its settings.':'Open een project om de instellingen te wijzigen.','Refresh connection':'Verbinding vernieuwen','Connected':'Verbonden','Offline fallback':'Offline-modus','Active':'Actief','Unavailable':'Niet beschikbaar','Your Sonora identity':'Je Sonora-identiteit','Account & membership':'Account en lidmaatschap','Email address':'E-mailadres','Password':'Wachtwoord','Forgot password?':'Wachtwoord vergeten?','Sign in':'Inloggen','Create account':'Account aanmaken','Send recovery link':'Herstellink verzenden','Update password':'Wachtwoord bijwerken','Please wait…':'Even wachten…','Welcome back':'Welkom terug','Why create an account?':'Waarom een account aanmaken?','Manage subscription':'Abonnement beheren','Your studio':'Jouw studio','Import your song':'Importeer je nummer','Create blank project':'Leeg project maken','Continue session':'Sessie voortzetten','Active project':'Actief project','From first upload to final export':'Van eerste import tot definitieve export','Follow the steps in order, or open a workspace whenever you’re ready.':'Volg de stappen op volgorde of open een werkruimte wanneer je wilt.','Choose what you want to work on':'Kies waaraan je wilt werken','Open export center':'Exportcentrum openen','New to mixing and mastering?':'Nieuw met mixen en masteren?','Start guided matching':'Begeleide matching starten','Search projects…':'Projecten zoeken…','Stored locally in this browser, including the original audio files.':'Lokaal opgeslagen in deze browser, inclusief de originele audiobestanden.','Sonora membership':'Sonora-lidmaatschap','Make room for your next record.':'Maak ruimte voor je volgende track.','Plans & pricing':'Abonnementen en prijzen','AI credits':'AI-credits','Marketplace':'Marktplaats','Studios & partners':'Studio’s en partners','Straightforward plans':'Duidelijke abonnementen','Monthly':'Maandelijks','Yearly · 2 months free':'Jaarlijks · 2 maanden gratis','Included monthly AI allowance':'Inbegrepen maandelijkse AI-credits','Plan comparison':'Abonnementen vergelijken','Included':'Inbegrepen','Free':'Gratis','Creator':'Creator','Pro':'Pro','Keep expensive AI work predictable.':'Houd AI-kosten voorspelbaar.','One credit is charged for each authenticated connected-AI assistant request.':'Elke geauthenticeerde aanvraag aan de gekoppelde AI-assistent kost één credit.','What consumes credits today?':'Wat kost credits?','What stays credit-free?':'Wat blijft gratis?','Local audio import and playback':'Lokale audio-import en afspelen','Local analysis and Reference Match measurements':'Lokale analyse en Reference Match-metingen','Built-in DSP and processor editing':'Ingebouwde DSP en processorbewerking','Project editing and offline export':'Projectbewerking en offline export','Reference Match Studio':'Reference Match Studio','Reference Match':'Reference Match','Analyse':'Analyseren','Upload your mix':'Upload je mix','Upload target track':'Doeltrack uploaden','Add a reference track':'Referentietrack toevoegen','Upload reference':'Referentie uploaden','Additional references':'Extra referenties','Global intensity':'Globale intensiteit','Render & measure master':'Master renderen en meten','Open mastering':'Mastering openen','Before / after audition':'Voor/na beluisteren','Listen to A':'A beluisteren','Listen to B':'B beluisteren','Exit audition':'Luisteren afsluiten','Give your track the final polish, then verify the actual render.':'Geef je track de laatste afwerking en controleer de daadwerkelijke render.','Open a project to use the mastering workspace.':'Open een project om de masteringwerkruimte te gebruiken.','Replace track':'Track vervangen','Drag & drop your track':'Sleep je track hierheen','No mastering styles available':'Geen masteringstijlen beschikbaar','Delivery':'Oplevering','Export':'Exporteren','Render settings':'Renderinstellingen','Advanced export options':'Geavanceerde exportopties','Metadata':'Metadata','Title':'Titel','Artist':'Artiest','Comment':'Opmerking','No exports yet.':'Nog geen exports.','Download':'Downloaden','Add audio':'Audio toevoegen','No tracks yet. Add audio to begin.':'Nog geen tracks. Voeg audio toe om te beginnen.','Master':'Master','Output':'Uitvoer','Track tools':'Tracktools','Create and organise the channels in this session.':'Maak en organiseer de kanalen in deze sessie.','Master output':'Masteruitvoer','Track type':'Tracktype','Create track':'Track maken','Add bus':'Bus toevoegen','Buses':'Bussen','Import stems':'Stems importeren','Edit existing tracks':'Bestaande tracks bewerken','What would you like to improve?':'Wat wil je verbeteren?','Start with a task':'Begin met een taak','Choose one to begin':'Kies waarmee je begint','Preview · proposed changes':'Voorbeeld · voorgestelde wijzigingen','Nothing changes until accepted.':'Er verandert niets voordat je akkoord geeft.','Offline mode':'Offline-modus','Full mix':'Volledige mix','Selected track':'Geselecteerde track','Loop playback':'Afspelen herhalen','Monitor level':'Monitorvolume','Arrangement':'Arrangement','Snap to grid':'Vastklikken op raster','Align edits to the grid':'Bewerkingen op raster uitlijnen','Fit timeline':'Tijdlijn passend maken','Duplicate':'Dupliceren','Split':'Splitsen','Processing chain':'Verwerkingsketen','No processors on this chain.':'Geen processors in deze keten.','Browse processors':'Processors bekijken','Search processors…':'Processors zoeken…',
  'Search': "Zoeken",
  "Dismiss": "Sluiten",
  "Audio engine": "Audio-engine",
  "Processing in background": "Verwerken op de achtergrond",
  "Dismiss notification": "Melding sluiten",
  "Project progress": "Projectvoortgang",
  "Close search": "Zoeken sluiten",
  "Sonora destinations": "Sonora-bestemmingen",
  "Search Sonora navigation": "Zoek in Sonora-navigatie",
  'Progress': 'Voortgang',
  'Toggle setting': 'Instelling in- of uitschakelen',
  'Explain this': 'Dit uitleggen',
  'Close explanation': 'Uitleg sluiten',
  'Close': 'Sluiten',

  "AI stem separation": "AI-stemscheiding",
  "Separate one mix into six editable audio tracks — included in Sonora.": "Splits één mix in zes bewerkbare audiotracks — inbegrepen bij Sonora.",
  "No external account or API key is needed. Sonora manages the processing service for you.": "Je hebt geen extern account of API-sleutel nodig. Sonora beheert de verwerkingsdienst voor je.",
  "Import a main mix first. Sonora keeps the original in your local project and sends a temporary processing copy only after you confirm.": "Importeer eerst je hoofdmix. Sonora bewaart het origineel in je lokale project en stuurt pas na je bevestiging een tijdelijke kopie voor verwerking.",
  "Confirm that you have the right to process this audio and agree to send it for separation.": "Bevestig dat je het recht hebt om deze audio te verwerken en ermee instemt dat deze voor scheiding wordt verzonden.",
  "Sending audio to Sonora’s secure separation service…": "Audio wordt veilig naar Sonora’s stemscheidingsdienst verzonden…",
  "Your separation is queued. Sonora is processing your mix…": "Je scheiding staat in de wachtrij. Sonora verwerkt je mix…",
  "Your mix is waiting in the processing queue. Position: {position}.": "Je mix wacht in de verwerkingswachtrij. Positie: {position}.",
  "Sonora is securely transferring the audio…": "Sonora verstuurt de audio veilig…",
  "Sonora is separating vocals and instruments…": "Sonora scheidt zang en instrumenten…",
  "The separation is complete, but no non-silent stems were returned.": "De scheiding is voltooid, maar er zijn geen hoorbare stems teruggegeven.",
  "Importing your separated tracks into the project…": "Gescheiden tracks worden aan het project toegevoegd…",
  "Added {count} of {total} stems…": "{count} van {total} stems toegevoegd…",
  "Finished. Your separated stems are now editable tracks in Sonora.": "Klaar. Je gescheiden stems zijn nu bewerkbare tracks in Sonora.",
  "Source mix": "Bronmix",
  "Sonora separates vocals, drums, bass, guitar, piano and other instruments.": "Sonora scheidt zang, drums, bas, gitaar, piano en overige instrumenten.",
  "This mix exceeds the current limit of 100 MB or 10 minutes. Use a shorter or smaller source mix.": "Deze mix overschrijdt de huidige limiet van 100 MB of 10 minuten. Gebruik een korter of kleiner bronbestand.",
  "I have the rights to process this recording. I agree to send a temporary copy to Sonora’s processing provider and understand that its retention policy applies.": "Ik heb het recht om deze opname te verwerken. Ik stem ermee in een tijdelijke kopie naar Sonora’s verwerkingsprovider te sturen en begrijp dat diens bewaarbeleid van toepassing is.",
  "The processing provider deletes the uploaded source after reading it and removes result files one hour after the separation ends. Audio is not used to train its models according to its terms.": "De verwerkingsprovider verwijdert het bronbestand nadat het is gelezen en verwijdert de resultaten één uur na afloop van de scheiding. Volgens de voorwaarden wordt audio niet gebruikt om modellen te trainen.",
  "Separating stems…": "Stems scheiden…",
  "Separate six stems": "Zes stems scheiden",
  "Not present in source": "Niet aanwezig in bron",
  "Added to project": "Toegevoegd aan project",
  "Importing…": "Importeren…",
  "Import track": "Track importeren",

  "Cloud project sync": "Cloudsynchronisatie van projecten",
  "Back up your projects, audio, analyses and exports to your private Sonora account.": "Maak back-ups van je projecten, audio, analyses en exports in je privé-Sonora-account.",
  "This is a private backup. Other users cannot view or download it.": "Deze back-up is privé. Andere gebruikers kunnen deze niet bekijken of downloaden.",
  "Cloud storage is not configured for this deployment.": "Cloudopslag is niet ingesteld voor deze implementatie.",
  "Sign in to Sonora to enable cloud backup.": "Log in bij Sonora om cloudback-ups in te schakelen.",
  "Current project": "Huidig project",
  "Back up current project": "Huidig project back-uppen",
  "Backing up…": "Back-up maken…",
  "No project is open. Open a project to back it up.": "Er is geen project geopend. Open een project om er een back-up van te maken.",
  "Downloading cloud files…": "Cloudbestanden downloaden…",
  "Saving cloud project version…": "Cloudprojectversie opslaan…",
  "Uploading project files…": "Projectbestanden uploaden…",
  "Backup complete.": "Back-up voltooid.",
  "Cloud backups": "Cloudback-ups",
  "A local copy already exists on this device.": "Er bestaat al een lokale kopie op dit apparaat.",
  "Restoring…": "Herstellen…",
  "Restore cloud version": "Cloudversie herstellen",
  "Download to this device": "Naar dit apparaat downloaden",
  "Restore this version? The local copy will be replaced.": "Deze versie herstellen? De lokale kopie wordt vervangen.",
  "Confirm restore": "Herstel bevestigen",
  "No cloud projects yet. Back up your first project.": "Er zijn nog geen cloudprojecten. Maak een back-up van je eerste project.",
  "Restore complete.": "Herstellen voltooid.",
  "Projects, original audio blobs, analyses, presets and rendered files are stored in this browser's IndexedDB. Cloud backups are separate copies in your private Sonora account. Clearing site data removes the local copy, not a cloud backup.": "Projecten, originele audiobestanden, analyses, presets en gerenderde bestanden worden opgeslagen in de IndexedDB van deze browser. Cloudback-ups zijn afzonderlijke kopieën in je privé-Sonora-account. Als je sitegegevens wist, wordt de lokale kopie verwijderd, niet de cloudback-up.",
  "Sign-in and billing use the connected account services. Cloud backups are private to your Sonora account and include the project, audio, analyses and exports. Shared workspaces and real-time collaboration are not included.": "Aanmelden en facturering gebruiken de gekoppelde accountdiensten. Cloudback-ups zijn privé voor je Sonora-account en bevatten het project, audio, analyses en exports. Gedeelde werkruimten en realtime samenwerking zijn niet inbegrepen.",

  "Original audio remains local unless you explicitly back it up or send it to a connected processing service.": "De originele audio blijft lokaal, tenzij je er expliciet een back-up van maakt of deze naar een verbonden verwerkingsdienst stuurt.",
};

const ptBR: Record<TranslationKey, string> = {
  'Sonora home':'Início do Sonora','Primary navigation':'Navegação principal','Workspace menu':'Menu do espaço de trabalho','Workspace navigation':'Navegação do espaço de trabalho','Workspace':'Espaço de trabalho','Studio':'Estúdio','Mastering':'Masterização','Reference':'Referência','AI Assistant':'Assistente de IA','Dashboard':'Painel','Projects':'Projetos','Plans & Add-ons':'Planos e extras','Account':'Conta','Preset Library':'Biblioteca de presets','Audio Analysis':'Análise de áudio','Export Center':'Central de exportação','Learn & Help':'Aprender e ajuda','Settings':'Configurações','Interface mode':'Modo da interface','Beginner':'Iniciante','Engineer':'Engenheiro','About Sonora':'Sobre o Sonora','Start guided tour':'Iniciar tour guiado','Tour':'Tour','Open a project first':'Abra um projeto primeiro','Search Sonora':'Pesquisar no Sonora','Find a workspace or tool…':'Buscar um espaço ou ferramenta…','No matching tools':'Nenhuma ferramenta correspondente','Navigate anywhere in Sonora':'Navegue pelo Sonora','Configuration':'Configuração','Configure your workspace, audio engine and connected services.':'Configure seu espaço de trabalho, mecanismo de áudio e serviços conectados.','Local-first workspace':'Espaço de trabalho local','Language':'Idioma','Choose the language used across Sonora.':'Escolha o idioma usado no Sonora.','AI assistant':'Assistente de IA','Interface':'Interface','Audio':'Áudio','Project':'Projeto','Storage & privacy':'Armazenamento e privacidade','About':'Sobre','Approval and privacy':'Aprovação e privacidade','Preview before applying':'Visualizar antes de aplicar','Processor changes require your explicit approval.':'Alterações nos processadores exigem sua aprovação.','No raw audio sent to the model':'Nenhum áudio bruto é enviado ao modelo','The connected assistant receives metadata and measured summaries, not PCM samples.':'O assistente recebe metadados e resumos de medições, não amostras PCM.','Appearance':'Aparência','Local data':'Dados locais','Accounts and privacy':'Contas e privacidade','Feature availability':'Disponibilidade de recursos','Delete all local data':'Excluir todos os dados locais','Cancel':'Cancelar','Save now':'Salvar agora','Save project':'Salvar projeto','No project open':'Nenhum projeto aberto','Open a project to edit its settings.':'Abra um projeto para editar suas configurações.','Refresh connection':'Atualizar conexão','Connected':'Conectado','Offline fallback':'Modo offline','Active':'Ativo','Unavailable':'Indisponível','Your Sonora identity':'Sua identidade Sonora','Account & membership':'Conta e assinatura','Email address':'Endereço de e-mail','Password':'Senha','Forgot password?':'Esqueceu a senha?','Sign in':'Entrar','Create account':'Criar conta','Send recovery link':'Enviar link de recuperação','Update password':'Atualizar senha','Please wait…':'Aguarde…','Welcome back':'Bem-vindo de volta','Why create an account?':'Por que criar uma conta?','Manage subscription':'Gerenciar assinatura','Your studio':'Seu estúdio','Import your song':'Importar sua música','Create blank project':'Criar projeto vazio','Continue session':'Continuar sessão','Active project':'Projeto ativo','From first upload to final export':'Do primeiro envio à exportação final','Follow the steps in order, or open a workspace whenever you’re ready.':'Siga as etapas em ordem ou abra um espaço quando quiser.','Choose what you want to work on':'Escolha no que deseja trabalhar','Open export center':'Abrir central de exportação','New to mixing and mastering?':'Começando no mix e na masterização?','Start guided matching':'Iniciar correspondência guiada','Search projects…':'Pesquisar projetos…','Stored locally in this browser, including the original audio files.':'Armazenados neste navegador, incluindo os arquivos de áudio originais.','Sonora membership':'Assinatura Sonora','Make room for your next record.':'Abra espaço para sua próxima faixa.','Plans & pricing':'Planos e preços','AI credits':'Créditos de IA','Marketplace':'Marketplace','Studios & partners':'Estúdios e parceiros','Straightforward plans':'Planos simples','Monthly':'Mensal','Yearly · 2 months free':'Anual · 2 meses grátis','Included monthly AI allowance':'Créditos mensais de IA incluídos','Plan comparison':'Comparar planos','Included':'Incluído','Free':'Grátis','Creator':'Creator','Pro':'Pro','Keep expensive AI work predictable.':'Mantenha os custos de IA previsíveis.','One credit is charged for each authenticated connected-AI assistant request.':'Cada solicitação autenticada ao assistente de IA conectado consome um crédito.','What consumes credits today?':'O que consome créditos?','What stays credit-free?':'O que continua gratuito?','Local audio import and playback':'Importação e reprodução de áudio local','Local analysis and Reference Match measurements':'Análise local e medições do Reference Match','Built-in DSP and processor editing':'DSP integrado e edição de processadores','Project editing and offline export':'Edição de projetos e exportação offline','Reference Match Studio':'Estúdio Reference Match','Reference Match':'Reference Match','Analyse':'Analisar','Upload your mix':'Enviar sua mixagem','Upload target track':'Enviar faixa-alvo','Add a reference track':'Adicionar faixa de referência','Upload reference':'Enviar referência','Additional references':'Referências adicionais','Global intensity':'Intensidade global','Render & measure master':'Renderizar e medir a master','Open mastering':'Abrir masterização','Before / after audition':'Ouvir antes / depois','Listen to A':'Ouvir A','Listen to B':'Ouvir B','Exit audition':'Sair da audição','Give your track the final polish, then verify the actual render.':'Dê o acabamento final à faixa e confira o render real.','Open a project to use the mastering workspace.':'Abra um projeto para usar o espaço de masterização.','Replace track':'Substituir faixa','Drag & drop your track':'Arraste sua faixa para cá','No mastering styles available':'Nenhum estilo de masterização disponível','Delivery':'Entrega','Export':'Exportar','Render settings':'Configurações de render','Advanced export options':'Opções avançadas de exportação','Metadata':'Metadados','Title':'Título','Artist':'Artista','Comment':'Comentário','No exports yet.':'Ainda não há exportações.','Download':'Baixar','Add audio':'Adicionar áudio','No tracks yet. Add audio to begin.':'Ainda não há faixas. Adicione áudio para começar.','Master':'Master','Output':'Saída','Track tools':'Ferramentas da faixa','Create and organise the channels in this session.':'Crie e organize os canais desta sessão.','Master output':'Saída master','Track type':'Tipo de faixa','Create track':'Criar faixa','Add bus':'Adicionar bus','Buses':'Buses','Import stems':'Importar stems','Edit existing tracks':'Editar faixas existentes','What would you like to improve?':'O que você gostaria de melhorar?','Start with a task':'Comece com uma tarefa','Choose one to begin':'Escolha uma para começar','Preview · proposed changes':'Prévia · alterações propostas','Nothing changes until accepted.':'Nada muda até você aprovar.','Offline mode':'Modo offline','Full mix':'Mixagem completa','Selected track':'Faixa selecionada','Loop playback':'Reprodução em loop','Monitor level':'Nível de monitoração','Arrangement':'Arranjo','Snap to grid':'Ajustar à grade','Align edits to the grid':'Alinhar edições à grade','Fit timeline':'Ajustar timeline','Duplicate':'Duplicar','Split':'Dividir','Processing chain':'Cadeia de processamento','No processors on this chain.':'Nenhum processador nesta cadeia.','Browse processors':'Explorar processadores','Search processors…':'Pesquisar processadores…',
  'Search': "Pesquisar",
  "Dismiss": "Fechar",
  "Audio engine": "Mecanismo de áudio",
  "Processing in background": "Processando em segundo plano",
  "Dismiss notification": "Fechar notificação",
  "Project progress": "Progresso do projeto",
  "Close search": "Fechar pesquisa",
  "Sonora destinations": "Destinos do Sonora",
  "Search Sonora navigation": "Pesquisar na navegação do Sonora",
  'Progress': 'Progresso',
  'Toggle setting': 'Alternar configuração',
  'Explain this': 'Explicar isto',
  'Close explanation': 'Fechar explicação',
  'Close': 'Fechar',

  "AI stem separation": "Separação de stems com IA",
  "Separate one mix into six editable audio tracks — included in Sonora.": "Separe uma mixagem em seis faixas de áudio editáveis — incluído no Sonora.",
  "No external account or API key is needed. Sonora manages the processing service for you.": "Você não precisa de uma conta externa nem de uma chave de API. O Sonora gerencia o serviço de processamento para você.",
  "Import a main mix first. Sonora keeps the original in your local project and sends a temporary processing copy only after you confirm.": "Importe primeiro sua mixagem principal. O Sonora mantém o original no projeto local e só envia uma cópia temporária para processamento após sua confirmação.",
  "Confirm that you have the right to process this audio and agree to send it for separation.": "Confirme que você tem os direitos para processar este áudio e concorda em enviá-lo para separação.",
  "Sending audio to Sonora’s secure separation service…": "Enviando áudio para o serviço seguro de separação do Sonora…",
  "Your separation is queued. Sonora is processing your mix…": "Sua separação está na fila. O Sonora está processando sua mixagem…",
  "Your mix is waiting in the processing queue. Position: {position}.": "Sua mixagem está aguardando na fila de processamento. Posição: {position}.",
  "Sonora is securely transferring the audio…": "O Sonora está transferindo o áudio com segurança…",
  "Sonora is separating vocals and instruments…": "O Sonora está separando vocais e instrumentos…",
  "The separation is complete, but no non-silent stems were returned.": "A separação terminou, mas nenhum stem com áudio foi retornado.",
  "Importing your separated tracks into the project…": "Importando as faixas separadas para o projeto…",
  "Added {count} of {total} stems…": "{count} de {total} stems adicionados…",
  "Finished. Your separated stems are now editable tracks in Sonora.": "Concluído. Seus stems separados agora são faixas editáveis no Sonora.",
  "Source mix": "Mixagem de origem",
  "Sonora separates vocals, drums, bass, guitar, piano and other instruments.": "O Sonora separa vocais, bateria, baixo, guitarra, piano e outros instrumentos.",
  "This mix exceeds the current limit of 100 MB or 10 minutes. Use a shorter or smaller source mix.": "Esta mixagem excede o limite atual de 100 MB ou 10 minutos. Use um arquivo de origem menor ou mais curto.",
  "I have the rights to process this recording. I agree to send a temporary copy to Sonora’s processing provider and understand that its retention policy applies.": "Tenho os direitos para processar esta gravação. Concordo em enviar uma cópia temporária ao provedor de processamento do Sonora e entendo que a política de retenção dele se aplica.",
  "The processing provider deletes the uploaded source after reading it and removes result files one hour after the separation ends. Audio is not used to train its models according to its terms.": "O provedor de processamento exclui o arquivo de origem após a leitura e remove os resultados uma hora após o fim da separação. De acordo com os termos, o áudio não é usado para treinar os modelos.",
  "Separating stems…": "Separando stems…",
  "Separate six stems": "Separar seis stems",
  "Not present in source": "Não presente na origem",
  "Added to project": "Adicionado ao projeto",
  "Importing…": "Importando…",
  "Import track": "Importar faixa",

  "Cloud project sync": "Sincronização de projetos na nuvem",
  "Back up your projects, audio, analyses and exports to your private Sonora account.": "Faça backup de seus projetos, áudios, análises e exportações na sua conta privada do Sonora.",
  "This is a private backup. Other users cannot view or download it.": "Este backup é privado. Outros usuários não podem visualizá-lo nem baixá-lo.",
  "Cloud storage is not configured for this deployment.": "O armazenamento em nuvem não está configurado para esta implantação.",
  "Sign in to Sonora to enable cloud backup.": "Entre no Sonora para ativar os backups na nuvem.",
  "Current project": "Projeto atual",
  "Back up current project": "Fazer backup do projeto atual",
  "Backing up…": "Fazendo backup…",
  "No project is open. Open a project to back it up.": "Nenhum projeto aberto. Abra um projeto para fazer backup.",
  "Downloading cloud files…": "Baixando arquivos da nuvem…",
  "Saving cloud project version…": "Salvando a versão do projeto na nuvem…",
  "Uploading project files…": "Enviando arquivos do projeto…",
  "Backup complete.": "Backup concluído.",
  "Cloud backups": "Backups na nuvem",
  "A local copy already exists on this device.": "Já existe uma cópia local neste dispositivo.",
  "Restoring…": "Restaurando…",
  "Restore cloud version": "Restaurar versão da nuvem",
  "Download to this device": "Baixar neste dispositivo",
  "Restore this version? The local copy will be replaced.": "Restaurar esta versão? A cópia local será substituída.",
  "Confirm restore": "Confirmar restauração",
  "No cloud projects yet. Back up your first project.": "Ainda não há projetos na nuvem. Faça backup do seu primeiro projeto.",
  "Restore complete.": "Restauração concluída.",
  "Projects, original audio blobs, analyses, presets and rendered files are stored in this browser's IndexedDB. Cloud backups are separate copies in your private Sonora account. Clearing site data removes the local copy, not a cloud backup.": "Projetos, arquivos de áudio originais, análises, presets e arquivos renderizados ficam armazenados no IndexedDB deste navegador. Os backups na nuvem são cópias separadas na sua conta privada do Sonora. Limpar os dados do site remove a cópia local, não o backup na nuvem.",
  "Sign-in and billing use the connected account services. Cloud backups are private to your Sonora account and include the project, audio, analyses and exports. Shared workspaces and real-time collaboration are not included.": "O login e o faturamento usam os serviços de conta conectados. Os backups na nuvem são privados da sua conta Sonora e incluem o projeto, áudio, análises e exportações. Espaços compartilhados e colaboração em tempo real não estão incluídos.",

  "Original audio remains local unless you explicitly back it up or send it to a connected processing service.": "O áudio original permanece local, a menos que você faça explicitamente um backup ou o envie para um serviço de processamento conectado.",
};

const ja: Record<TranslationKey, string> = {
  'Sonora home':'Sonora ホーム','Primary navigation':'メインナビゲーション','Workspace menu':'ワークスペースメニュー','Workspace navigation':'ワークスペースナビゲーション','Workspace':'ワークスペース','Studio':'スタジオ','Mastering':'マスタリング','Reference':'リファレンス','AI Assistant':'AI アシスタント','Dashboard':'ダッシュボード','Projects':'プロジェクト','Plans & Add-ons':'プランと追加機能','Account':'アカウント','Preset Library':'プリセットライブラリ','Audio Analysis':'オーディオ分析','Export Center':'書き出しセンター','Learn & Help':'学習とヘルプ','Settings':'設定','Interface mode':'インターフェースモード','Beginner':'初心者','Engineer':'エンジニア','About Sonora':'Sonora について','Start guided tour':'ガイドツアーを開始','Tour':'ツアー','Open a project first':'先にプロジェクトを開いてください','Search Sonora':'Sonora を検索','Find a workspace or tool…':'ワークスペースまたはツールを検索…','No matching tools':'一致するツールがありません','Navigate anywhere in Sonora':'Sonora 内を移動','Configuration':'設定','Configure your workspace, audio engine and connected services.':'ワークスペース、オーディオエンジン、接続サービスを設定します。','Local-first workspace':'ローカル優先のワークスペース','Language':'言語','Choose the language used across Sonora.':'Sonora で使用する言語を選択します。','AI assistant':'AI アシスタント','Interface':'インターフェース','Audio':'オーディオ','Project':'プロジェクト','Storage & privacy':'ストレージとプライバシー','About':'情報','Approval and privacy':'承認とプライバシー','Preview before applying':'適用前にプレビュー','Processor changes require your explicit approval.':'プロセッサの変更には明示的な承認が必要です。','No raw audio sent to the model':'生の音声はモデルに送信されません','The connected assistant receives metadata and measured summaries, not PCM samples.':'接続アシスタントが受け取るのはメタデータと測定概要で、PCM サンプルではありません。','Appearance':'外観','Local data':'ローカルデータ','Accounts and privacy':'アカウントとプライバシー','Feature availability':'機能の提供状況','Delete all local data':'すべてのローカルデータを削除','Cancel':'キャンセル','Save now':'今すぐ保存','Save project':'プロジェクトを保存','No project open':'プロジェクトが開かれていません','Open a project to edit its settings.':'設定を編集するにはプロジェクトを開いてください。','Refresh connection':'接続を更新','Connected':'接続済み','Offline fallback':'オフラインモード','Active':'有効','Unavailable':'利用できません','Your Sonora identity':'Sonora アカウント','Account & membership':'アカウントとメンバーシップ','Email address':'メールアドレス','Password':'パスワード','Forgot password?':'パスワードをお忘れですか？','Sign in':'ログイン','Create account':'アカウントを作成','Send recovery link':'再設定リンクを送信','Update password':'パスワードを更新','Please wait…':'お待ちください…','Welcome back':'おかえりなさい','Why create an account?':'アカウントを作成する理由','Manage subscription':'サブスクリプションを管理','Your studio':'あなたのスタジオ','Import your song':'曲を読み込む','Create blank project':'空のプロジェクトを作成','Continue session':'セッションを続ける','Active project':'アクティブなプロジェクト','From first upload to final export':'最初の読み込みから最終書き出しまで','Follow the steps in order, or open a workspace whenever you’re ready.':'手順に沿って進めるか、必要なときにワークスペースを開いてください。','Choose what you want to work on':'作業内容を選択','Open export center':'書き出しセンターを開く','New to mixing and mastering?':'ミキシングとマスタリングは初めてですか？','Start guided matching':'ガイド付きマッチングを開始','Search projects…':'プロジェクトを検索…','Stored locally in this browser, including the original audio files.':'元のオーディオファイルを含め、このブラウザー内に保存されます。','Sonora membership':'Sonora メンバーシップ','Make room for your next record.':'次の楽曲のための余裕を。','Plans & pricing':'プランと料金','AI credits':'AI クレジット','Marketplace':'マーケットプレイス','Studios & partners':'スタジオとパートナー','Straightforward plans':'シンプルなプラン','Monthly':'月額','Yearly · 2 months free':'年額 · 2か月分無料','Included monthly AI allowance':'毎月の AI 利用枠','Plan comparison':'プラン比較','Included':'含まれる内容','Free':'無料','Creator':'Creator','Pro':'Pro','Keep expensive AI work predictable.':'AI の利用コストを予測しやすくします。','One credit is charged for each authenticated connected-AI assistant request.':'認証済みの接続 AI アシスタントへのリクエストごとに 1 クレジットを消費します。','What consumes credits today?':'クレジットを消費する操作','What stays credit-free?':'無料で使える操作','Local audio import and playback':'ローカル音声の読み込みと再生','Local analysis and Reference Match measurements':'ローカル分析と Reference Match の測定','Built-in DSP and processor editing':'内蔵 DSP とプロセッサ編集','Project editing and offline export':'プロジェクト編集とオフライン書き出し','Reference Match Studio':'Reference Match スタジオ','Reference Match':'Reference Match','Analyse':'分析','Upload your mix':'ミックスをアップロード','Upload target track':'対象トラックをアップロード','Add a reference track':'リファレンストラックを追加','Upload reference':'リファレンスをアップロード','Additional references':'追加リファレンス','Global intensity':'全体の強度','Render & measure master':'マスターをレンダリングして測定','Open mastering':'マスタリングを開く','Before / after audition':'変更前 / 変更後を試聴','Listen to A':'A を聴く','Listen to B':'B を聴く','Exit audition':'試聴を終了','Give your track the final polish, then verify the actual render.':'最後の仕上げを行い、実際のレンダリング結果を確認します。','Open a project to use the mastering workspace.':'マスタリングワークスペースを使うにはプロジェクトを開いてください。','Replace track':'トラックを置き換え','Drag & drop your track':'トラックをドラッグ＆ドロップ','No mastering styles available':'マスタリングスタイルがありません','Delivery':'納品','Export':'書き出し','Render settings':'レンダリング設定','Advanced export options':'詳細な書き出し設定','Metadata':'メタデータ','Title':'タイトル','Artist':'アーティスト','Comment':'コメント','No exports yet.':'書き出しはまだありません。','Download':'ダウンロード','Add audio':'オーディオを追加','No tracks yet. Add audio to begin.':'トラックがありません。オーディオを追加して開始してください。','Master':'マスター','Output':'出力','Track tools':'トラックツール','Create and organise the channels in this session.':'このセッションのチャンネルを作成・整理します。','Master output':'マスター出力','Track type':'トラックタイプ','Create track':'トラックを作成','Add bus':'バスを追加','Buses':'バス','Import stems':'ステムを読み込む','Edit existing tracks':'既存のトラックを編集','What would you like to improve?':'何を改善しますか？','Start with a task':'タスクから開始','Choose one to begin':'開始する項目を選択','Preview · proposed changes':'プレビュー · 変更案','Nothing changes until accepted.':'承認するまで変更されません。','Offline mode':'オフラインモード','Full mix':'ミックス全体','Selected track':'選択したトラック','Loop playback':'ループ再生','Monitor level':'モニターレベル','Arrangement':'アレンジ','Snap to grid':'グリッドにスナップ','Align edits to the grid':'編集をグリッドに合わせる','Fit timeline':'タイムラインに合わせる','Duplicate':'複製','Split':'分割','Processing chain':'プロセッシングチェーン','No processors on this chain.':'このチェーンにプロセッサはありません。','Browse processors':'プロセッサを閲覧','Search processors…':'プロセッサを検索…',
  'Search': "検索",
  "Dismiss": "閉じる",
  "Audio engine": "オーディオエンジン",
  "Processing in background": "バックグラウンドで処理中",
  "Dismiss notification": "通知を閉じる",
  "Project progress": "プロジェクトの進行状況",
  "Close search": "検索を閉じる",
  "Sonora destinations": "Sonoraの移動先",
  "Search Sonora navigation": "Sonoraのナビゲーションを検索",
  'Progress': '進行状況',
  'Toggle setting': '設定を切り替える',
  'Explain this': 'これを説明',
  'Close explanation': '説明を閉じる',
  'Close': '閉じる',

  "AI stem separation": "AIステム分離",
  "Separate one mix into six editable audio tracks — included in Sonora.": "1つのミックスを編集可能な6つのオーディオトラックに分離 — Sonoraに含まれています。",
  "No external account or API key is needed. Sonora manages the processing service for you.": "外部アカウントやAPIキーは不要です。処理サービスはSonoraが管理します。",
  "Import a main mix first. Sonora keeps the original in your local project and sends a temporary processing copy only after you confirm.": "まずメインミックスをインポートしてください。元の音声はローカルプロジェクトに保持され、確認後にのみ一時コピーが処理のために送信されます。",
  "Confirm that you have the right to process this audio and agree to send it for separation.": "この音声を処理する権利があること、および分離のために送信することに同意してください。",
  "Sending audio to Sonora’s secure separation service…": "音声をSonoraの安全な分離サービスに送信しています…",
  "Your separation is queued. Sonora is processing your mix…": "分離ジョブはキューに入りました。Sonoraがミックスを処理しています…",
  "Your mix is waiting in the processing queue. Position: {position}.": "ミックスは処理キューで待機中です。位置：{position}。",
  "Sonora is securely transferring the audio…": "Sonoraが音声を安全に転送しています…",
  "Sonora is separating vocals and instruments…": "Sonoraがボーカルと楽器を分離しています…",
  "The separation is complete, but no non-silent stems were returned.": "分離は完了しましたが、音声を含むステムは返されませんでした。",
  "Importing your separated tracks into the project…": "分離したトラックをプロジェクトに読み込んでいます…",
  "Added {count} of {total} stems…": "{total}個中{count}個のステムを追加しました…",
  "Finished. Your separated stems are now editable tracks in Sonora.": "完了しました。分離したステムはSonoraで編集可能なトラックになりました。",
  "Source mix": "ソースミックス",
  "Sonora separates vocals, drums, bass, guitar, piano and other instruments.": "Sonoraはボーカル、ドラム、ベース、ギター、ピアノ、その他の楽器を分離します。",
  "This mix exceeds the current limit of 100 MB or 10 minutes. Use a shorter or smaller source mix.": "このミックスは現在の上限（100 MBまたは10分）を超えています。短いファイルまたは小さいファイルを使用してください。",
  "I have the rights to process this recording. I agree to send a temporary copy to Sonora’s processing provider and understand that its retention policy applies.": "この録音を処理する権利があることを確認しています。一時コピーをSonoraの処理プロバイダーに送信することに同意し、その保持ポリシーが適用されることを理解しています。",
  "The processing provider deletes the uploaded source after reading it and removes result files one hour after the separation ends. Audio is not used to train its models according to its terms.": "処理プロバイダーは音声を読み込んだ後に元ファイルを削除し、分離完了から1時間後に結果を削除します。利用規約によると、音声はモデルの学習に使用されません。",
  "Separating stems…": "ステムを分離しています…",
  "Separate six stems": "6つのステムに分離",
  "Not present in source": "ソースに含まれていません",
  "Added to project": "プロジェクトに追加済み",
  "Importing…": "読み込み中…",
  "Import track": "トラックを読み込む",

  "Cloud project sync": "クラウドプロジェクト同期",
  "Back up your projects, audio, analyses and exports to your private Sonora account.": "プロジェクト、オーディオ、解析データ、書き出しファイルをSonoraのプライベートアカウントにバックアップします。",
  "This is a private backup. Other users cannot view or download it.": "このバックアップは非公開です。他のユーザーが閲覧したりダウンロードしたりすることはできません。",
  "Cloud storage is not configured for this deployment.": "このデプロイではクラウドストレージが設定されていません。",
  "Sign in to Sonora to enable cloud backup.": "Sonoraにサインインするとクラウドバックアップを利用できます。",
  "Current project": "現在のプロジェクト",
  "Back up current project": "現在のプロジェクトをバックアップ",
  "Backing up…": "バックアップ中…",
  "No project is open. Open a project to back it up.": "プロジェクトが開かれていません。バックアップするプロジェクトを開いてください。",
  "Downloading cloud files…": "クラウドファイルをダウンロード中…",
  "Saving cloud project version…": "クラウドプロジェクトのバージョンを保存中…",
  "Uploading project files…": "プロジェクトファイルをアップロード中…",
  "Backup complete.": "バックアップが完了しました。",
  "Cloud backups": "クラウドバックアップ",
  "A local copy already exists on this device.": "このデバイスには既にローカルコピーがあります。",
  "Restoring…": "復元中…",
  "Restore cloud version": "クラウド版を復元",
  "Download to this device": "このデバイスにダウンロード",
  "Restore this version? The local copy will be replaced.": "このバージョンを復元しますか？ローカルコピーは置き換えられます。",
  "Confirm restore": "復元を確定",
  "No cloud projects yet. Back up your first project.": "クラウドプロジェクトはまだありません。最初のプロジェクトをバックアップしてください。",
  "Restore complete.": "復元が完了しました。",
  "Projects, original audio blobs, analyses, presets and rendered files are stored in this browser's IndexedDB. Cloud backups are separate copies in your private Sonora account. Clearing site data removes the local copy, not a cloud backup.": "プロジェクト、元のオーディオファイル、解析データ、プリセット、レンダリング済みファイルは、このブラウザーのIndexedDBに保存されます。クラウドバックアップはSonoraのプライベートアカウントに保存される別コピーです。サイトデータを消去してもクラウドバックアップは削除されません。",
  "Sign-in and billing use the connected account services. Cloud backups are private to your Sonora account and include the project, audio, analyses and exports. Shared workspaces and real-time collaboration are not included.": "サインインと請求には接続済みのアカウントサービスを使用します。クラウドバックアップはSonoraアカウント内で非公開となり、プロジェクト、オーディオ、解析データ、書き出しファイルが含まれます。共有ワークスペースやリアルタイム共同編集には対応していません。",

  "Original audio remains local unless you explicitly back it up or send it to a connected processing service.": "元のオーディオは、明示的にバックアップするか、接続された処理サービスに送信しない限り、ローカルに保存されます。",
};

const zhCN: Record<TranslationKey, string> = {
  'Sonora home':'Sonora 首页','Primary navigation':'主导航','Workspace menu':'工作区菜单','Workspace navigation':'工作区导航','Workspace':'工作区','Studio':'工作室','Mastering':'母带处理','Reference':'参考','AI Assistant':'AI 助手','Dashboard':'仪表盘','Projects':'项目','Plans & Add-ons':'套餐与附加服务','Account':'账户','Preset Library':'预设库','Audio Analysis':'音频分析','Export Center':'导出中心','Learn & Help':'学习与帮助','Settings':'设置','Interface mode':'界面模式','Beginner':'初学者','Engineer':'工程师','About Sonora':'关于 Sonora','Start guided tour':'开始引导','Tour':'引导','Open a project first':'请先打开一个项目','Search Sonora':'搜索 Sonora','Find a workspace or tool…':'搜索工作区或工具…','No matching tools':'没有匹配的工具','Navigate anywhere in Sonora':'浏览 Sonora','Configuration':'配置','Configure your workspace, audio engine and connected services.':'配置工作区、音频引擎和已连接的服务。','Local-first workspace':'本地优先工作区','Language':'语言','Choose the language used across Sonora.':'选择 Sonora 使用的语言。','AI assistant':'AI 助手','Interface':'界面','Audio':'音频','Project':'项目','Storage & privacy':'存储与隐私','About':'关于','Approval and privacy':'审批与隐私','Preview before applying':'应用前预览','Processor changes require your explicit approval.':'处理器更改需要你的明确批准。','No raw audio sent to the model':'不会向模型发送原始音频','The connected assistant receives metadata and measured summaries, not PCM samples.':'连接的助手只接收元数据和测量摘要，不接收 PCM 样本。','Appearance':'外观','Local data':'本地数据','Accounts and privacy':'账户与隐私','Feature availability':'功能可用性','Delete all local data':'删除所有本地数据','Cancel':'取消','Save now':'立即保存','Save project':'保存项目','No project open':'未打开项目','Open a project to edit its settings.':'打开项目以编辑其设置。','Refresh connection':'刷新连接','Connected':'已连接','Offline fallback':'离线模式','Active':'启用','Unavailable':'不可用','Your Sonora identity':'你的 Sonora 身份','Account & membership':'账户与会员','Email address':'电子邮箱','Password':'密码','Forgot password?':'忘记密码？','Sign in':'登录','Create account':'创建账户','Send recovery link':'发送找回链接','Update password':'更新密码','Please wait…':'请稍候…','Welcome back':'欢迎回来','Why create an account?':'为什么要创建账户？','Manage subscription':'管理订阅','Your studio':'你的工作室','Import your song':'导入歌曲','Create blank project':'创建空白项目','Continue session':'继续会话','Active project':'当前项目','From first upload to final export':'从首次导入到最终导出','Follow the steps in order, or open a workspace whenever you’re ready.':'按步骤操作，也可以随时打开工作区。','Choose what you want to work on':'选择要进行的工作','Open export center':'打开导出中心','New to mixing and mastering?':'刚开始学习混音和母带处理？','Start guided matching':'开始引导式匹配','Search projects…':'搜索项目…','Stored locally in this browser, including the original audio files.':'项目和原始音频文件均保存在此浏览器中。','Sonora membership':'Sonora 会员','Make room for your next record.':'为你的下一首作品腾出空间。','Plans & pricing':'套餐与价格','AI credits':'AI 点数','Marketplace':'市场','Studios & partners':'工作室与合作伙伴','Straightforward plans':'简单明了的套餐','Monthly':'按月','Yearly · 2 months free':'按年 · 免费 2 个月','Included monthly AI allowance':'每月包含的 AI 额度','Plan comparison':'套餐比较','Included':'包含','Free':'免费','Creator':'Creator','Pro':'Pro','Keep expensive AI work predictable.':'让高成本 AI 使用更可控。','One credit is charged for each authenticated connected-AI assistant request.':'每次经过身份验证的连接 AI 助手请求消耗 1 点。','What consumes credits today?':'哪些操作会消耗点数？','What stays credit-free?':'哪些操作不消耗点数？','Local audio import and playback':'本地音频导入与播放','Local analysis and Reference Match measurements':'本地分析与 Reference Match 测量','Built-in DSP and processor editing':'内置 DSP 与处理器编辑','Project editing and offline export':'项目编辑与离线导出','Reference Match Studio':'Reference Match 工作室','Reference Match':'Reference Match','Analyse':'分析','Upload your mix':'上传你的混音','Upload target track':'上传目标音轨','Add a reference track':'添加参考音轨','Upload reference':'上传参考音轨','Additional references':'其他参考','Global intensity':'整体强度','Render & measure master':'渲染并测量母带','Open mastering':'打开母带处理','Before / after audition':'处理前后试听','Listen to A':'试听 A','Listen to B':'试听 B','Exit audition':'退出试听','Give your track the final polish, then verify the actual render.':'完成最后润色，然后验证实际渲染结果。','Open a project to use the mastering workspace.':'打开项目以使用母带处理工作区。','Replace track':'替换音轨','Drag & drop your track':'将音轨拖放到此处','No mastering styles available':'暂无母带风格','Delivery':'交付','Export':'导出','Render settings':'渲染设置','Advanced export options':'高级导出选项','Metadata':'元数据','Title':'标题','Artist':'艺术家','Comment':'备注','No exports yet.':'还没有导出文件。','Download':'下载','Add audio':'添加音频','No tracks yet. Add audio to begin.':'还没有音轨。添加音频以开始。','Master':'主总线','Output':'输出','Track tools':'音轨工具','Create and organise the channels in this session.':'创建并整理此会话中的通道。','Master output':'主输出','Track type':'音轨类型','Create track':'创建音轨','Add bus':'添加总线','Buses':'总线','Import stems':'导入分轨','Edit existing tracks':'编辑现有音轨','What would you like to improve?':'你想改善什么？','Start with a task':'从任务开始','Choose one to begin':'选择一项开始','Preview · proposed changes':'预览 · 建议的更改','Nothing changes until accepted.':'接受之前不会应用任何更改。','Offline mode':'离线模式','Full mix':'完整混音','Selected track':'所选音轨','Loop playback':'循环播放','Monitor level':'监听音量','Arrangement':'编曲','Snap to grid':'吸附到网格','Align edits to the grid':'将编辑对齐到网格','Fit timeline':'适应时间线','Duplicate':'复制','Split':'拆分','Processing chain':'处理链','No processors on this chain.':'此处理链中没有处理器。','Browse processors':'浏览处理器','Search processors…':'搜索处理器…',
  'Search': "搜索",
  "Dismiss": "关闭",
  "Audio engine": "音频引擎",
  "Processing in background": "正在后台处理",
  "Dismiss notification": "关闭通知",
  "Project progress": "项目进度",
  "Close search": "关闭搜索",
  "Sonora destinations": "Sonora 导航目标",
  "Search Sonora navigation": "搜索 Sonora 导航",
  'Progress': '进度',
  'Toggle setting': '切换设置',
  'Explain this': '说明此项',
  'Close explanation': '关闭说明',
  'Close': '关闭',

  "AI stem separation": "AI音轨分离",
  "Separate one mix into six editable audio tracks — included in Sonora.": "将一个混音拆分为六条可编辑音轨 — Sonora 已包含此功能。",
  "No external account or API key is needed. Sonora manages the processing service for you.": "无需外部账户或 API 密钥。Sonora 会为你管理处理服务。",
  "Import a main mix first. Sonora keeps the original in your local project and sends a temporary processing copy only after you confirm.": "请先导入主混音。原始文件会保留在本地项目中，只有在你确认后才会发送临时副本进行处理。",
  "Confirm that you have the right to process this audio and agree to send it for separation.": "请确认你拥有处理此音频的权利，并同意将其发送进行分离。",
  "Sending audio to Sonora’s secure separation service…": "正在将音频安全发送至 Sonora 分离服务…",
  "Your separation is queued. Sonora is processing your mix…": "分离任务已进入队列。Sonora 正在处理你的混音…",
  "Your mix is waiting in the processing queue. Position: {position}.": "你的混音正在处理队列中等待。位置：{position}。",
  "Sonora is securely transferring the audio…": "Sonora 正在安全传输音频…",
  "Sonora is separating vocals and instruments…": "Sonora 正在分离人声和乐器…",
  "The separation is complete, but no non-silent stems were returned.": "分离已完成，但未返回包含音频内容的音轨。",
  "Importing your separated tracks into the project…": "正在将分离后的音轨导入项目…",
  "Added {count} of {total} stems…": "已添加 {count}/{total} 条音轨…",
  "Finished. Your separated stems are now editable tracks in Sonora.": "完成。分离后的音轨现已成为 Sonora 中可编辑的轨道。",
  "Source mix": "源混音",
  "Sonora separates vocals, drums, bass, guitar, piano and other instruments.": "Sonora 可分离人声、鼓、贝斯、吉他、钢琴和其他乐器。",
  "This mix exceeds the current limit of 100 MB or 10 minutes. Use a shorter or smaller source mix.": "此混音超出当前 100 MB 或 10 分钟的限制。请使用更短或更小的源文件。",
  "I have the rights to process this recording. I agree to send a temporary copy to Sonora’s processing provider and understand that its retention policy applies.": "我拥有处理此录音的权利。我同意将临时副本发送给 Sonora 的处理服务提供方，并理解其数据保留政策适用。",
  "The processing provider deletes the uploaded source after reading it and removes result files one hour after the separation ends. Audio is not used to train its models according to its terms.": "处理服务提供方会在读取源文件后将其删除，并在分离结束一小时后删除结果文件。根据其条款，音频不会用于训练模型。",
  "Separating stems…": "正在分离音轨…",
  "Separate six stems": "分离为六条音轨",
  "Not present in source": "源文件中不存在",
  "Added to project": "已添加到项目",
  "Importing…": "正在导入…",
  "Import track": "导入音轨",

  "Cloud project sync": "云端项目同步",
  "Back up your projects, audio, analyses and exports to your private Sonora account.": "将项目、音频、分析数据和导出文件备份到你的 Sonora 私人账户。",
  "This is a private backup. Other users cannot view or download it.": "此备份为私人数据。其他用户无法查看或下载。",
  "Cloud storage is not configured for this deployment.": "此部署尚未配置云存储。",
  "Sign in to Sonora to enable cloud backup.": "登录 Sonora 以启用云端备份。",
  "Current project": "当前项目",
  "Back up current project": "备份当前项目",
  "Backing up…": "正在备份…",
  "No project is open. Open a project to back it up.": "当前没有打开的项目。请先打开一个项目再进行备份。",
  "Downloading cloud files…": "正在下载云端文件…",
  "Saving cloud project version…": "正在保存云端项目版本…",
  "Uploading project files…": "正在上传项目文件…",
  "Backup complete.": "备份完成。",
  "Cloud backups": "云端备份",
  "A local copy already exists on this device.": "此设备上已存在本地副本。",
  "Restoring…": "正在恢复…",
  "Restore cloud version": "恢复云端版本",
  "Download to this device": "下载到此设备",
  "Restore this version? The local copy will be replaced.": "要恢复此版本吗？本地副本将被替换。",
  "Confirm restore": "确认恢复",
  "No cloud projects yet. Back up your first project.": "云端暂无项目。请备份你的第一个项目。",
  "Restore complete.": "恢复完成。",
  "Projects, original audio blobs, analyses, presets and rendered files are stored in this browser's IndexedDB. Cloud backups are separate copies in your private Sonora account. Clearing site data removes the local copy, not a cloud backup.": "项目、原始音频、分析数据、预设和渲染文件都存储在此浏览器的 IndexedDB 中。云端备份是保存在你的 Sonora 私人账户中的独立副本。清除网站数据只会删除本地副本，不会删除云端备份。",
  "Sign-in and billing use the connected account services. Cloud backups are private to your Sonora account and include the project, audio, analyses and exports. Shared workspaces and real-time collaboration are not included.": "登录和账单使用已连接的账户服务。云端备份仅对你的 Sonora 账户开放，包含项目、音频、分析数据和导出文件。不包括共享工作区和实时协作功能。",

  "Original audio remains local unless you explicitly back it up or send it to a connected processing service.": "原始音频会保留在本地，除非你明确选择备份，或将其发送到已连接的处理服务。",
};

const ko: Record<TranslationKey, string> = {
  'Sonora home':'Sonora 홈','Primary navigation':'주요 탐색','Workspace menu':'작업 공간 메뉴','Workspace navigation':'작업 공간 탐색','Workspace':'작업 공간','Studio':'스튜디오','Mastering':'마스터링','Reference':'레퍼런스','AI Assistant':'AI 어시스턴트','Dashboard':'대시보드','Projects':'프로젝트','Plans & Add-ons':'요금제 및 추가 기능','Account':'계정','Preset Library':'프리셋 라이브러리','Audio Analysis':'오디오 분석','Export Center':'내보내기 센터','Learn & Help':'학습 및 도움말','Settings':'설정','Interface mode':'인터페이스 모드','Beginner':'초보자','Engineer':'엔지니어','About Sonora':'Sonora 소개','Start guided tour':'가이드 시작','Tour':'가이드','Open a project first':'먼저 프로젝트를 여세요','Search Sonora':'Sonora 검색','Find a workspace or tool…':'작업 공간 또는 도구 검색…','No matching tools':'일치하는 도구가 없습니다','Navigate anywhere in Sonora':'Sonora 탐색','Configuration':'구성','Configure your workspace, audio engine and connected services.':'작업 공간, 오디오 엔진 및 연결된 서비스를 설정합니다.','Local-first workspace':'로컬 우선 작업 공간','Language':'언어','Choose the language used across Sonora.':'Sonora에서 사용할 언어를 선택하세요.','AI assistant':'AI 어시스턴트','Interface':'인터페이스','Audio':'오디오','Project':'프로젝트','Storage & privacy':'저장소 및 개인정보','About':'정보','Approval and privacy':'승인 및 개인정보','Preview before applying':'적용 전 미리보기','Processor changes require your explicit approval.':'프로세서 변경에는 명시적인 승인이 필요합니다.','No raw audio sent to the model':'원본 오디오는 모델로 전송되지 않습니다','The connected assistant receives metadata and measured summaries, not PCM samples.':'연결된 어시스턴트는 PCM 샘플이 아닌 메타데이터와 측정 요약을 받습니다.','Appearance':'모양','Local data':'로컬 데이터','Accounts and privacy':'계정 및 개인정보','Feature availability':'기능 제공 여부','Delete all local data':'모든 로컬 데이터 삭제','Cancel':'취소','Save now':'지금 저장','Save project':'프로젝트 저장','No project open':'열린 프로젝트가 없습니다','Open a project to edit its settings.':'설정을 편집하려면 프로젝트를 여세요.','Refresh connection':'연결 새로고침','Connected':'연결됨','Offline fallback':'오프라인 모드','Active':'활성','Unavailable':'사용할 수 없음','Your Sonora identity':'Sonora 계정','Account & membership':'계정 및 멤버십','Email address':'이메일 주소','Password':'비밀번호','Forgot password?':'비밀번호를 잊으셨나요?','Sign in':'로그인','Create account':'계정 만들기','Send recovery link':'복구 링크 보내기','Update password':'비밀번호 업데이트','Please wait…':'잠시 기다려 주세요…','Welcome back':'다시 오신 것을 환영합니다','Why create an account?':'계정을 만드는 이유','Manage subscription':'구독 관리','Your studio':'내 스튜디오','Import your song':'곡 가져오기','Create blank project':'빈 프로젝트 만들기','Continue session':'세션 계속하기','Active project':'현재 프로젝트','From first upload to final export':'첫 가져오기부터 최종 내보내기까지','Follow the steps in order, or open a workspace whenever you’re ready.':'단계를 순서대로 진행하거나 원할 때 작업 공간을 여세요.','Choose what you want to work on':'작업할 항목 선택','Open export center':'내보내기 센터 열기','New to mixing and mastering?':'믹싱과 마스터링이 처음인가요?','Start guided matching':'가이드 매칭 시작','Search projects…':'프로젝트 검색…','Stored locally in this browser, including the original audio files.':'원본 오디오 파일과 함께 이 브라우저에 로컬로 저장됩니다.','Sonora membership':'Sonora 멤버십','Make room for your next record.':'다음 트랙을 위한 공간을 만드세요.','Plans & pricing':'요금제 및 가격','AI credits':'AI 크레딧','Marketplace':'마켓플레이스','Studios & partners':'스튜디오 및 파트너','Straightforward plans':'간단한 요금제','Monthly':'월간','Yearly · 2 months free':'연간 · 2개월 무료','Included monthly AI allowance':'월간 포함 AI 사용량','Plan comparison':'요금제 비교','Included':'포함','Free':'무료','Creator':'Creator','Pro':'Pro','Keep expensive AI work predictable.':'비용이 큰 AI 작업을 예측 가능하게 관리하세요.','One credit is charged for each authenticated connected-AI assistant request.':'인증된 연결 AI 어시스턴트 요청마다 크레딧 1개가 차감됩니다.','What consumes credits today?':'크레딧을 사용하는 작업','What stays credit-free?':'크레딧이 들지 않는 작업','Local audio import and playback':'로컬 오디오 가져오기 및 재생','Local analysis and Reference Match measurements':'로컬 분석 및 Reference Match 측정','Built-in DSP and processor editing':'내장 DSP 및 프로세서 편집','Project editing and offline export':'프로젝트 편집 및 오프라인 내보내기','Reference Match Studio':'Reference Match 스튜디오','Reference Match':'Reference Match','Analyse':'분석','Upload your mix':'믹스 업로드','Upload target track':'대상 트랙 업로드','Add a reference track':'레퍼런스 트랙 추가','Upload reference':'레퍼런스 업로드','Additional references':'추가 레퍼런스','Global intensity':'전체 강도','Render & measure master':'마스터 렌더링 및 측정','Open mastering':'마스터링 열기','Before / after audition':'전후 비교 청취','Listen to A':'A 듣기','Listen to B':'B 듣기','Exit audition':'청취 종료','Give your track the final polish, then verify the actual render.':'트랙을 최종 다듬고 실제 렌더링 결과를 확인하세요.','Open a project to use the mastering workspace.':'마스터링 작업 공간을 사용하려면 프로젝트를 여세요.','Replace track':'트랙 교체','Drag & drop your track':'트랙을 끌어다 놓으세요','No mastering styles available':'사용 가능한 마스터링 스타일이 없습니다','Delivery':'전달','Export':'내보내기','Render settings':'렌더링 설정','Advanced export options':'고급 내보내기 옵션','Metadata':'메타데이터','Title':'제목','Artist':'아티스트','Comment':'설명','No exports yet.':'아직 내보낸 파일이 없습니다.','Download':'다운로드','Add audio':'오디오 추가','No tracks yet. Add audio to begin.':'트랙이 없습니다. 오디오를 추가해 시작하세요.','Master':'마스터','Output':'출력','Track tools':'트랙 도구','Create and organise the channels in this session.':'이 세션의 채널을 만들고 정리합니다.','Master output':'마스터 출력','Track type':'트랙 유형','Create track':'트랙 만들기','Add bus':'버스 추가','Buses':'버스','Import stems':'스템 가져오기','Edit existing tracks':'기존 트랙 편집','What would you like to improve?':'무엇을 개선하고 싶으신가요?','Start with a task':'작업부터 시작','Choose one to begin':'시작할 항목 선택','Preview · proposed changes':'미리보기 · 제안된 변경','Nothing changes until accepted.':'승인 전에는 아무것도 변경되지 않습니다.','Offline mode':'오프라인 모드','Full mix':'전체 믹스','Selected track':'선택한 트랙','Loop playback':'반복 재생','Monitor level':'모니터 레벨','Arrangement':'편곡','Snap to grid':'그리드에 맞추기','Align edits to the grid':'편집을 그리드에 맞추기','Fit timeline':'타임라인 맞춤','Duplicate':'복제','Split':'분할','Processing chain':'프로세싱 체인','No processors on this chain.':'이 체인에 프로세서가 없습니다.','Browse processors':'프로세서 찾아보기','Search processors…':'프로세서 검색…',
  'Search': "검색",
  "Dismiss": "닫기",
  "Audio engine": "오디오 엔진",
  "Processing in background": "백그라운드에서 처리 중",
  "Dismiss notification": "알림 닫기",
  "Project progress": "프로젝트 진행 상황",
  "Close search": "검색 닫기",
  "Sonora destinations": "Sonora 이동 대상",
  "Search Sonora navigation": "Sonora 탐색 검색",
  'Progress': '진행 상황',
  'Toggle setting': '설정 전환',
  'Explain this': '설명 보기',
  'Close explanation': '설명 닫기',
  'Close': '닫기',

  "AI stem separation": "AI 스템 분리",
  "Separate one mix into six editable audio tracks — included in Sonora.": "하나의 믹스를 편집 가능한 6개의 오디오 트랙으로 분리합니다 — Sonora에 포함되어 있습니다.",
  "No external account or API key is needed. Sonora manages the processing service for you.": "외부 계정이나 API 키가 필요하지 않습니다. Sonora가 처리 서비스를 관리합니다.",
  "Import a main mix first. Sonora keeps the original in your local project and sends a temporary processing copy only after you confirm.": "먼저 메인 믹스를 가져오세요. 원본은 로컬 프로젝트에 보관되며, 확인한 후에만 임시 사본이 처리용으로 전송됩니다.",
  "Confirm that you have the right to process this audio and agree to send it for separation.": "이 오디오를 처리할 권리가 있으며 분리를 위해 전송하는 데 동의하는지 확인하세요.",
  "Sending audio to Sonora’s secure separation service…": "Sonora의 보안 분리 서비스로 오디오를 전송하는 중…",
  "Your separation is queued. Sonora is processing your mix…": "분리 작업이 대기열에 등록되었습니다. Sonora가 믹스를 처리하고 있습니다…",
  "Your mix is waiting in the processing queue. Position: {position}.": "믹스가 처리 대기열에서 기다리고 있습니다. 순서: {position}.",
  "Sonora is securely transferring the audio…": "Sonora가 오디오를 안전하게 전송하고 있습니다…",
  "Sonora is separating vocals and instruments…": "Sonora가 보컬과 악기를 분리하고 있습니다…",
  "The separation is complete, but no non-silent stems were returned.": "분리가 완료되었지만 오디오가 포함된 스템은 반환되지 않았습니다.",
  "Importing your separated tracks into the project…": "분리된 트랙을 프로젝트로 가져오는 중…",
  "Added {count} of {total} stems…": "스템 {total}개 중 {count}개 추가됨…",
  "Finished. Your separated stems are now editable tracks in Sonora.": "완료되었습니다. 분리된 스템이 Sonora에서 편집 가능한 트랙이 되었습니다.",
  "Source mix": "소스 믹스",
  "Sonora separates vocals, drums, bass, guitar, piano and other instruments.": "Sonora는 보컬, 드럼, 베이스, 기타, 피아노 및 기타 악기를 분리합니다.",
  "This mix exceeds the current limit of 100 MB or 10 minutes. Use a shorter or smaller source mix.": "이 믹스는 현재 제한인 100MB 또는 10분을 초과합니다. 더 짧거나 작은 소스 파일을 사용하세요.",
  "I have the rights to process this recording. I agree to send a temporary copy to Sonora’s processing provider and understand that its retention policy applies.": "이 녹음을 처리할 권리가 있음을 확인합니다. 임시 사본을 Sonora 처리 서비스 제공업체에 보내는 데 동의하며 해당 업체의 보존 정책이 적용됨을 이해합니다.",
  "The processing provider deletes the uploaded source after reading it and removes result files one hour after the separation ends. Audio is not used to train its models according to its terms.": "처리 서비스 제공업체는 오디오를 읽은 후 원본을 삭제하고 분리 작업이 끝난 한 시간 후 결과 파일을 삭제합니다. 약관에 따르면 오디오는 모델 학습에 사용되지 않습니다.",
  "Separating stems…": "스템 분리 중…",
  "Separate six stems": "스템 6개 분리",
  "Not present in source": "소스에 없음",
  "Added to project": "프로젝트에 추가됨",
  "Importing…": "가져오는 중…",
  "Import track": "트랙 가져오기",

  "Cloud project sync": "클라우드 프로젝트 동기화",
  "Back up your projects, audio, analyses and exports to your private Sonora account.": "프로젝트, 오디오, 분석 데이터 및 내보낸 파일을 Sonora 개인 계정에 백업하세요.",
  "This is a private backup. Other users cannot view or download it.": "이 백업은 비공개입니다. 다른 사용자는 볼 수도 다운로드할 수도 없습니다.",
  "Cloud storage is not configured for this deployment.": "이 배포에는 클라우드 저장소가 구성되어 있지 않습니다.",
  "Sign in to Sonora to enable cloud backup.": "클라우드 백업을 사용하려면 Sonora에 로그인하세요.",
  "Current project": "현재 프로젝트",
  "Back up current project": "현재 프로젝트 백업",
  "Backing up…": "백업 중…",
  "No project is open. Open a project to back it up.": "열려 있는 프로젝트가 없습니다. 백업할 프로젝트를 먼저 여세요.",
  "Downloading cloud files…": "클라우드 파일 다운로드 중…",
  "Saving cloud project version…": "클라우드 프로젝트 버전 저장 중…",
  "Uploading project files…": "프로젝트 파일 업로드 중…",
  "Backup complete.": "백업이 완료되었습니다.",
  "Cloud backups": "클라우드 백업",
  "A local copy already exists on this device.": "이 장치에 이미 로컬 사본이 있습니다.",
  "Restoring…": "복원 중…",
  "Restore cloud version": "클라우드 버전 복원",
  "Download to this device": "이 장치로 다운로드",
  "Restore this version? The local copy will be replaced.": "이 버전을 복원할까요? 로컬 사본이 교체됩니다.",
  "Confirm restore": "복원 확인",
  "No cloud projects yet. Back up your first project.": "아직 클라우드 프로젝트가 없습니다. 첫 프로젝트를 백업하세요.",
  "Restore complete.": "복원이 완료되었습니다.",
  "Projects, original audio blobs, analyses, presets and rendered files are stored in this browser's IndexedDB. Cloud backups are separate copies in your private Sonora account. Clearing site data removes the local copy, not a cloud backup.": "프로젝트, 원본 오디오 파일, 분석 데이터, 프리셋 및 렌더링 파일은 이 브라우저의 IndexedDB에 저장됩니다. 클라우드 백업은 Sonora 개인 계정에 별도로 저장되는 사본입니다. 사이트 데이터를 지워도 로컬 사본만 삭제되며 클라우드 백업은 유지됩니다.",
  "Sign-in and billing use the connected account services. Cloud backups are private to your Sonora account and include the project, audio, analyses and exports. Shared workspaces and real-time collaboration are not included.": "로그인 및 결제에는 연결된 계정 서비스가 사용됩니다. 클라우드 백업은 Sonora 계정에서 비공개이며 프로젝트, 오디오, 분석 데이터 및 내보낸 파일을 포함합니다. 공유 작업 공간과 실시간 공동 작업은 포함되지 않습니다.",

  "Original audio remains local unless you explicitly back it up or send it to a connected processing service.": "원본 오디오는 명시적으로 백업하거나 연결된 처리 서비스로 보내지 않는 한 로컬에 유지됩니다.",
};

const dictionaries: Record<LanguageCode, Record<TranslationKey, string>> = {
  en,
  fr,
  es,
  de,
  it,
  nl,
  'pt-BR': ptBR,
  ja,
  'zh-CN': zhCN,
  ko,
};

export function detectLanguage(preferences: readonly string[]): LanguageCode {
  for (const preference of preferences) {
    const normalized = preference.trim().toLowerCase().replace(/_/g, '-');
    if (!normalized) continue;
    if (normalized === 'pt' || normalized.startsWith('pt-')) return 'pt-BR';
    if (normalized === 'zh' || normalized.startsWith('zh-cn') || normalized.startsWith('zh-sg') || normalized.startsWith('zh-hans')) return 'zh-CN';
    if (normalized.startsWith('ja')) return 'ja';
    if (normalized.startsWith('ko')) return 'ko';
    if (normalized.startsWith('fr')) return 'fr';
    if (normalized.startsWith('es')) return 'es';
    if (normalized.startsWith('de')) return 'de';
    if (normalized.startsWith('it')) return 'it';
    if (normalized.startsWith('nl')) return 'nl';
    if (normalized.startsWith('en')) return 'en';
  }
  return 'en';
}

export function translateMessage(language: LanguageCode, key: TranslationKey): string {
  return dictionaries[language][key] || en[key];
}

export function translateText(language: LanguageCode, value: string): string {
  const staticLocale = language === 'pt-BR' ? 'ptBR' : language === 'zh-CN' ? 'zhCN' : language;
  const staticValue = staticLocaleTranslations[staticLocale]?.[value];
  if (staticValue) return staticValue;
  if (!Object.prototype.hasOwnProperty.call(en, value)) return value;
  return dictionaries[language][value as TranslationKey] || en[value as TranslationKey] || value;
}

export function translateTemplate(
  language: LanguageCode,
  parts: readonly string[],
  values: readonly unknown[],
): string {
  const key = parts.reduce((result, part, index) => result + (index > 0 ? `{${index - 1}}` : '') + part, '');
  return values.reduce<string>(
    (result, value, index) => result.replaceAll(`{${index}}`, String(value ?? '')),
    translateText(language, key),
  );
}

export function formatNumberForLocale(value: number, locale: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(locale, options).format(value);
}

export function formatCurrencyForLocale(value: number, locale: string, currency = 'EUR', options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency, ...options }).format(value);
}

export function formatDateForLocale(value: string | number | Date, locale: string, options?: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(locale, options || { dateStyle: 'medium' }).format(new Date(value));
}

export function formatCountForLocale(value: number, singular: string, plural: string, locale: string): string {
  const form = new Intl.PluralRules(locale).select(value);
  return `${formatNumberForLocale(value, locale)} ${form === 'one' ? singular : plural}`;
}

const STORAGE_KEY = 'sonora:language';

function initialLanguage(): LanguageCode {
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && SUPPORTED_LANGUAGES.some((item) => item.code === saved)) return saved as LanguageCode;
    } catch {
      // Storage may be disabled in private or embedded browser contexts.
    }
  }
  const preferences = typeof navigator !== 'undefined'
    ? [...(navigator.languages || []), navigator.language || '']
    : [];
  return detectLanguage(preferences);
}

interface I18nContextValue {
  language: LanguageCode;
  setLanguage: (language: LanguageCode) => void;
  t: (key: TranslationKey) => string;
  translate: (value: string) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatCurrency: (value: number, currency?: string, options?: Intl.NumberFormatOptions) => string;
  formatDate: (value: string | number | Date, options?: Intl.DateTimeFormatOptions) => string;
  formatCount: (value: number, singular: string, plural: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>(initialLanguage);

  // The Vite JSX localization transform calls these lazily from rendered UI.
  // Updating the helpers during render ensures the selected locale is active
  // before the child application renders and avoids per-component hooks.
  globalThis.__sonoraTranslateStatic = (value) => translateText(language, value);
  globalThis.__sonoraTranslateTemplate = (parts, values) => translateTemplate(language, parts, values);

  const setLanguage = useCallback((next: LanguageCode) => {
    setLanguageState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The selected language still applies for this session if storage is unavailable.
    }
  }, []);

  const locale = SUPPORTED_LANGUAGES.find((item) => item.code === language)?.locale || 'en-US';
  const t = useCallback((key: TranslationKey) => translateMessage(language, key), [language]);
  const translate = useCallback((value: string) => translateText(language, value), [language]);
  const formatNumber = useCallback((value: number, options?: Intl.NumberFormatOptions) =>
    formatNumberForLocale(value, locale, options), [locale]);
  const formatCurrency = useCallback((value: number, currency = 'EUR', options?: Intl.NumberFormatOptions) =>
    formatCurrencyForLocale(value, locale, currency, options), [locale]);
  const formatDate = useCallback((value: string | number | Date, options?: Intl.DateTimeFormatOptions) =>
    formatDateForLocale(value, locale, options), [locale]);
  const formatCount = useCallback((value: number, singular: string, plural: string) =>
    formatCountForLocale(value, singular, plural, locale), [locale]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo(() => ({
    language, setLanguage, t, translate, formatNumber, formatCurrency, formatDate, formatCount,
  }), [language, setLanguage, t, translate, formatNumber, formatCurrency, formatDate, formatCount]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used inside I18nProvider.');
  return value;
}

export function T({ message }: { message: TranslationKey }) {
  const { t } = useI18n();
  return <>{t(message)}</>;
}

export function getTranslationCoverage(language: LanguageCode): { translated: number; total: number; percent: number } {
  const total = Object.keys(en).length;
  const translated = Object.keys(en).filter((key) => dictionaries[language][key as TranslationKey] !== en[key as TranslationKey]).length;
  return { translated, total, percent: Math.round((translated / total) * 1000) / 10 };
}

export const I18N_STORAGE_KEY = STORAGE_KEY;
