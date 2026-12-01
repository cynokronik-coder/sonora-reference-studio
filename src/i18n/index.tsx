import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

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
  if (!Object.prototype.hasOwnProperty.call(en, value)) return value;
  return dictionaries[language][value as TranslationKey] || en[value as TranslationKey] || value;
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
