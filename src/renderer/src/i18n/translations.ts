import type {
  ActivityType,
  AppLanguage,
  WritingContext
} from '../../../shared/ipc-contracts'

export interface Translations {
  nav: {
    pronunciationLab: string
    listening: string
    tracks: string
    roleplay: string
    writingCheck: string
    reviewDeck: string
    phrasebook: string
    progressStats: string
    quickCheck: string
    studioTag: string
  }
  titleBar: {
    days: string
    focus: string
    breakLabel: string
    longBreakLabel: string
    cycleTooltip: string
    openPomodoroAria: string
    guideLabel: string
    guideTitle: string
    settingsTitle: string
    pomodoroTooltip: string
    pomodoroStart: string
    pomodoroPause: string
    pomodoroReset: string
    minimize: string
    maximize: string
    restore: string
    close: string
  }
  settings: {
    title: string
    subtitle: string
    languageTitle: string
    languageHelp: string
    ptBrLabel: string
    enLabel: string
    geminiEngine: string
    statusSafeStorage: string
    statusEnv: string
    statusNone: string
    replaceKey: string
    enterKey: string
    activeModel: string
    removeStoredKey: string
    neverLeavesMain: string
    close: string
    closeDialog: string
    showApiKey: string
    hideApiKey: string
    saveKey: string
    saving: string
    keySavedSuccess: string
    keyClearedSuccess: string
    languageSavedSuccess: string
    backupTitle: string
    backupHelp: string
    exportDbBtn: string
    exportJsonBtn: string
    restoreBackupBtn: string
    confirmRestorePrompt: string
    confirmRestoreBtn: string
    cancelRestoreBtn: string
    backupRunning: string
    backupExportSuccess: string
    backupRestoreSuccess: string
    primaryModelLabel: string
    fallbackModelLabel: string
    fallbackDisabledOption: string
    customModelOption: string
    customModelPlaceholder: string
    applyCustomModelBtn: string
    modelFallbackHint: string
    modelSavedSuccess: string
    detectModelsBtn: string
    detectingModelsBtn: string
    updatesTitle: string
    updatesHelp: string
    currentVersionLabel: string
    checkUpdatesBtn: string
    checkingUpdatesBtn: string
    downloadUpdateBtn: string
    installUpdateBtn: string
    updateIdleHint: string
    updateUpToDate: string
    updateAvailablePrefix: string
    updateDownloadingPrefix: string
    updateDownloadedPrefix: string
    updateUnsupportedDev: string
    updateErrorPrefix: string
    updateLastCheckedPrefix: string
    updatePreloadOutdated: string
    ttsCacheTitle: string
    ttsCacheHelp: string
    ttsCacheClipsUnit: string
    clearTtsCacheBtn: string
    ttsCacheClearing: string
    ttsCacheCleared: string
  }
  pomodoroModal: {
    title: string
    subtitle: string
    closeDialog: string
    dailyProgressLabel: string
    presetsTitle: string
    presetNames: {
      classic: string
      sprint: string
      short: string
    }
    customPresetName: string
    focusMinutesLabel: string
    shortBreakMinutesLabel: string
    longBreakMinutesLabel: string
    cyclesUntilLongBreakLabel: string
    dailyGoalMinutesLabel: string
    minutesUnit: string
    cyclesUnit: string
    decreaseLabel: string
    increaseLabel: string
    applyHint: string
    restoreDefaultsBtn: string
    close: string
    saveBtn: string
    saving: string
    savedSuccess: string
  }
  lab: {
    defaultMic: string
    refreshDevices: string
    allCategories: string
    shuffleTitle: string
    next: string
    attempts: string
    last: string
    loadingDrills: string
    listenNative: string
    stopNative: string
    loadingAudio: string
    recordingLive: string
    captured: string
    micReady: string
    standbyHint: string
    playRecording: string
    stopPlayback: string
    retry: string
    press: string
    spacebar: string
    toRecord: string
    toStop: string
    recordAria: string
    stopAria: string
    retryAria: string
    nextAria: string
    analyze: string
    analyzing: string
    scoreTitle: string
    analyzed: string
    standby: string
    ready: string
    target: string
    wordBreakdown: string
    speakWordHint: string
    speakWordLabel: string
    geminiEval: string
    previewTokens: string
    accurate: string
    stress: string
    mispronounced: string
    guideTitle: string
    guideSubtitle: string
    defaultTipPrefix: string
    defaultTipSuffix: string
    nextSentence: string
    drillsLoaded: string
    shortcutRecord: string
    shortcutRetry: string
    shortcutShuffle: string
    hideText: string
    revealText: string
    shadowingHiddenHint: string
    recallTitle: string
    recallPlaceholder: string
    evaluateRecall: string
    evaluatingRecall: string
    recallBetterLabel: string
    recallAccurate: string
    recallNeedsWork: string
    modeDrill: string
    modePhrase: string
    modeWord: string
    modeDictation: string
    dictationBadge: string
    dictationPlaySingular: string
    dictationPlayPlural: string
    dictationListenUs: string
    dictationBlindHint: string
    dictationInputLabel: string
    dictationPlaceholder: string
    dictationCheckBtn: string
    dictationWordsMatched: string
    dictationExactMatch: string
    dictationExplainAi: string
    dictationExplainingAi: string
    dictationAiTitle: string
    dictationLegendMissing: string
    dictationLegendExtra: string
    dictationCausePrompt: string
    dictationCauses: {
      unknown_word: { label: string; tip: string }
      auditory_recognition: { label: string; tip: string }
      segmentation: { label: string; tip: string }
      meaning_comprehension: { label: string; tip: string }
    }
    dictationSaveWordsLabel: string
    dictationContextPrefix: string
    dictationSaveSentencePhrasebook: string
    dictationSavedToPhrasebook: string
    dictationAlreadyInPhrasebook: string
    wordInputPlaceholder: string
    wordContextPlaceholder: string
    wordReadyHint: string
    prepareWord: string
    preparingWord: string
    listenWordOnly: string
    wordExampleLabel: string
    listenExample: string
    practiceTargetLabel: string
    practiceTargetWord: string
    practiceTargetExample: string
    freePhraseBadge: string
    phraseInputPlaceholder: string
    contextInputPlaceholder: string
    prepareWithAi: string
    preparingPhrase: string
    saveToDeck: string
    savingToDeck: string
    savedToDeckSuccess: string
    alreadyInDeckNotice: string
    phraseReadyHint: string
    newPhraseBtn: string
    loopShadowing: string
    compareSequence: string
    stopCompare: string
    comparingNative: string
    comparingUser: string
  }
  writing: {
    contextLabel: string
    contexts: Record<WritingContext, string>
    shortcut: string
    originalDraft: string
    words: string
    chars: string
    placeholder: string
    clear: string
    checkBtn: string
    checking: string
    aiEval: string
    aiEvalSubtitle: string
    emptyHint: string
    correctedVersion: string
    replaceDraft: string
    copy: string
    copied: string
    alternatives: string
    notes: string
  }
  review: {
    title: string
    hotspotsSuffix: string
    drillsSuffix: string
    refresh: string
    recurringHotspots: string
    sqliteTracked: string
    noErrorsTitle: string
    noErrorsHint: string
    issueSingular: string
    issuesPlural: string
    listenWordUs: string
    practiceWord: string
    resolveHotspot: string
    resolveHotspotHint: string
    practiceQueue: string
    orderedByDue: string
    newReady: string
    dueNow: string
    inPrefix: string
    attempts: string
    last: string
    practiceInLab: string
    generateDrills: string
    generatingDrills: string
    drillsGeneratedMsg: string
    newAiBadge: string
    aiCustomBadge: string
    onlyAiFilter: string
    noAiDrillsHint: string
    fsrsStability: string
    fsrsDaysSuffix: string
    fsrsStates: {
      new: string
      learning: string
      review: string
      relearning: string
    }
  }
  phrasebook: {
    title: string
    countSuffix: string
    addPhraseBtn: string
    cancelAdd: string
    exportAnki: string
    exportingAnki: string
    exportedAnkiMsg: string
    refresh: string
    newPhrasePlaceholder: string
    newMeaningPlaceholder: string
    tagLabel: string
    saveBtn: string
    savedMsg: string
    alreadySavedMsg: string
    searchPlaceholder: string
    allTags: string
    emptyTitle: string
    emptyHint: string
    noMatchesTitle: string
    noMatchesHint: string
    listenUs: string
    practiceInLab: string
    deleteTitle: string
    saveShortcut: string
    saveShort: string
    savedShort: string
    sources: {
      manual: string
      writing_check: string
      cheat_sheet: string
      phrase_mode: string
      word_mode: string
      dictation: string
    }
    modeList: string
    modeAudioFlashcards: string
    flashcards: {
      emptyPhrasebookTitle: string
      emptyPhrasebookHint: string
      allCaughtUpTitle: string
      allCaughtUpHint: string
      practiceAllBtn: string
      backToListBtn: string
      sessionDoneTitle: string
      recognizedSummarySuffix: string
      reviewAgainBtn: string
      cardHistorySuffix: string
      autoPlayLabel: string
      frontPrompt: string
      playAudioBtn: string
      stopAudio: string
      loadingAudio: string
      shortcutsHint: string
      revealAnswerBtn: string
      ratePrompt: string
      ratings: {
        1: { label: string; hint: string }
        2: { label: string; hint: string }
        3: { label: string; hint: string }
        4: { label: string; hint: string }
      }
    }
  }
  roleplay: {
    title: string
    autoSpeakUs: string
    activeListeningToggle: string
    activeListeningBadge: string
    activeListeningCardTitle: string
    activeListeningCardDesc: string
    activeListeningHiddenHint: string
    revealCaption: string
    hideCaption: string
    checkpointTitle: string
    checkpointCorrect: string
    checkpointWrong: string
    backToScenarios: string
    startScenario: string
    customTitle: string
    customPersonaPlaceholder: string
    customScenarioPlaceholder: string
    customObjectivesPlaceholder: string
    startCustom: string
    generatingReport: string
    needOneTurn: string
    turnError: string
    summaryError: string
    reportTitle: string
    pedagogicalEstimateNote: string
    skillsSectionTitle: string
    priorityFocusBadge: string
    activeListeningSummaryTitle: string
    audioIndependenceLabel: string
    checkpointsAccuracyLabel: string
    skillLabels: {
      listening: string
      speaking: string
      grammar: string
      vocabulary: string
      fluency: string
    }
    repeatScenario: string
    newScenario: string
    naturalExpressionsTitle: string
    grammarHighlightsTitle: string
    noGrammarIssues: string
    flaggedPhonemesTitle: string
    flaggedPhonemesHint: string
    listenUs: string
  }
  listening: {
    title: string
    backToCatalog: string
    generatorTitle: string
    generatorPlaceholder: string
    levelLabel: string
    generateBtn: string
    generating: string
    generateError: string
    startSessionBtn: string
    listenColumnTitle: string
    turnsSuffix: string
    wordsSuffix: string
    showTranscript: string
    hideTranscript: string
    playTurn: string
    playAll: string
    playingAll: string
    prevTurn: string
    nextTurn: string
    turnBadgePrefix: string
    containsSnippetBadge: string
    steps: {
      context: string
      main_idea: string
      details: string
      chunks: string
      transcript: string
    }
    contextLabel: string
    contextInstruction: string
    keyExpressionsLabel: string
    goToMainIdea: string
    mainIdeaBadge: string
    goToDetails: string
    detailBadge: string
    goToChunks: string
    chunksHint: string
    chunksPrefetching: string
    chunksPrefetchReady: string
    goToTranscript: string
    comprehensionSummary: string
    questionsCorrect: string
    completeSessionBtn: string
    sessionSaved: string
    chooseAnother: string
    modeGuided: string
    modeDiagnostic: string
    importAudio: {
      title: string
      formatsBadge: string
      step1: string
      step2: string
      step3: string
      hintPlaceholder: string
      levelAria: string
      chooseFileBtn: string
      importingBtn: string
      importError: string
      realAudioTag: string
      playerBadge: string
      playerHint: string
      playRealBtn: string
      pauseRealBtn: string
    }
    diagnostic: {
      introTitle: string
      introSubtitle: string
      startBatteryBtn: string
      backToBatteries: string
      aiGeneratorTitle: string
      aiGeneratorPlaceholder: string
      aiGenerateBtn: string
      aiGeneratingBtn: string
      aiGenerateError: string
      aiBadge: string
      historyTitle: string
      historyEmpty: string
      previousDeltaLabel: string
      stepLabels: {
        recognition: string
        segmentation: string
        comprehension: string
        speed: string
        report: string
      }
      listenAt1x: string
      listenAtSlow: string
      stopAudio: string
      loadingAudio: string
      replaysLabel: string
      recognitionPrompt: string
      recognitionHint: string
      segmentationPrompt: string
      segmentationHint: string
      selectedOrderLabel: string
      clearSelection: string
      comprehensionPrompt: string
      speedPromptNormal: string
      speedPromptSlowBanner: string
      checkStepBtn: string
      checkNormalBtn: string
      checkSlowBtn: string
      nextStepBtn: string
      seeReportBtn: string
      correctBadge: string
      wrongBadge: string
      missedBadge: string
      expectedSentenceLabel: string
      reportTitle: string
      overallLabel: string
      bottleneckTitle: string
      savedNotice: string
      runAnotherBtn: string
      dimensionNames: {
        recognition: string
        segmentation: string
        comprehension: string
        speed: string
      }
      bottlenecks: {
        recognition: { title: string; summary: string; actionLabel: string }
        segmentation: { title: string; summary: string; actionLabel: string }
        comprehension: { title: string; summary: string; actionLabel: string }
        speed: { title: string; summary: string; actionLabel: string }
        balanced: { title: string; summary: string; actionLabel: string }
      }
      speedOutcomes: {
        natural_ok: string
        speed_bottleneck: string
        missed_both: string
      }
    }
  }
  stats: {
    title: string
    subtitle: string
    refresh: string
    streak: string
    days: string
    totalTime: string
    min: string
    averageScore: string
    totalSessions: string
    dailyGoalTitle: string
    dailyGoalCompleted: string
    todayPomodorosLabel: string
    tabEvolution: string
    tabListening: string
    tabCategories: string
    tabSessions: string
    listeningAnalytics: {
      guideTitle: string
      guideBody: string
      openListeningBtn: string
      openAudioFlashcardsBtn: string
      diagnosticAvgLabel: string
      diagnosticsCountSuffix: string
      naturalSpeedLabel: string
      speedOkShort: string
      speedSlowShort: string
      fsrsAudioAccuracyLabel: string
      recognizedShort: string
      dueCardsShort: string
      dominantBottleneckLabel: string
      noBottleneckYet: string
      runFirstDiagnosticHint: string
      emptyTitle: string
      emptyBody: string
      startDiagnosticCta: string
      dimensionsTitle: string
      avgPrefix: string
      latestPrefix: string
      historyTitle: string
      colBattery: string
      colOverall: string
      colSpeed: string
      colDate: string
      speedTagNatural: string
      speedTagSlow: string
      speedTagBoth: string
    }
    practicedOnlyFilter: string
    allCategoriesFilter: string
    noPracticedCategories: string
    longitudinalTitle: string
    window14d: string
    window30d: string
    minutesLabel: string
    scoreTrendLabel: string
    sessionsShort: string
    periodMinutesLabel: string
    activeDaysLabel: string
    periodAvgLabel: string
    noLongitudinalData: string
    categoryProgressTitle: string
    categorySubtitle: string
    masteredLabel: string
    dueShort: string
    stabilityShort: string
    lapsesShort: string
    recentSessions: string
    last10: string
    emptyHint: string
    colType: string
    colDuration: string
    colScore: string
    colTimestamp: string
    sessionTypes: {
      pronunciation: string
      writing: string
      pomodoro: string
    }
  }
  quickCheck: {
    quickPronunciation: string
    quickGrammar: string
    toggleAccent: string
    closeEsc: string
    placeholderPron: string
    placeholderGrammar: string
    listenNative: string
    listening: string
    audioReady: string
    clickMic: string
    analyze: string
    analyzing: string
    pressEnter: string
    enterKey: string
    toEvaluate: string
    checkGrammar: string
    checking: string
    natural: string
    copyFix: string
    copied: string
    emptyPron: string
    emptyGrammar: string
    recordAria: string
    stopAria: string
  }
  hooks: {
    voiceUnavailable: string
    noEnglishVoice: string
    micListError: string
    micUnavailable: string
    micDenied: string
    micAccessError: string
    recordError: string
    audioTooLargeError: string
    maxDurationReached: string
    playbackError: string
    testMic: string
    stopMicTest: string
    audioTooShortWarning: string
    audioSilentWarning: string
    audioTooQuietWarning: string
  }
  tracks: {
    title: string
    subtitle: string
    progressLabel: string
    completedOf: string
    continueTrack: string
    reviewTrack: string
    practiceNow: string
    allTracks: string
    contextPtLabel: string
    contrastLabel: string
    mastered: string
    activityTypes: Record<ActivityType, string>
    guidedLessonsTab: string
    quickDrillsTab: string
    cheatSheetTitle: string
    cheatSheetSubtitle: string
    startLessonBtn: string
    openLessonBtn: string
    reviewLessonBtn: string
    backToTracks: string
    stepLabels: {
      cheatSheet: string
      shadowing: string
      listening_repeat: string
      listening_comprehension: string
      open_qa: string
      micro_writing: string
      roleplay: string
    }
    starterChipsLabel: string
    objectivesLabel: string
    sendTurn: string
    sendVoiceTurn: string
    finishRoleplay: string
    nextStep: string
    lessonCompletedBanner: string
    listenNative: string
    analyzeAudio: string
    analyzing: string
    checkListeningBtn: string
    checkWriting: string
    showSampleAnswer: string
    hideSampleAnswer: string
    noLessonsHint: string
    createCustomBtn: string
    customBadge: string
    customModalTitle: string
    customModalSubtitle: string
    customTitleLabel: string
    customTitlePlaceholder: string
    customLevelLabel: string
    customSourceLabel: string
    customSourcePlaceholder: string
    customSourceMinError: string
    customCancel: string
    customGenerateBtn: string
    customGeneratingBtn: string
    closeCustomModal: string
    savedHistoryLabel: string
    attemptLabel: string
    restartRoleplayBtn: string
  }
}

const PT_BR: Translations = {
  nav: {
    pronunciationLab: 'Pronúncia',
    listening: 'Listening',
    tracks: 'Trilhas',
    roleplay: 'Roleplay',
    writingCheck: 'Escrita',
    reviewDeck: 'Revisão',
    phrasebook: 'Phrasebook',
    progressStats: 'Progresso',
    quickCheck: 'Quick Check',
    studioTag: 'Estúdio PT-BR → EN'
  },
  titleBar: {
    days: 'dias',
    focus: 'Foco',
    breakLabel: 'Pausa',
    longBreakLabel: 'Pausa longa',
    cycleTooltip: 'Ciclos de foco até a pausa longa',
    openPomodoroAria: 'Abrir configurações do Pomodoro',
    guideLabel: 'Guia',
    guideTitle: 'Abrir Guia Interativo de Uso e Rotina de Estudo',
    settingsTitle: 'Configurações do Estúdio',
    pomodoroTooltip: 'Pomodoro sincronizado com a bandeja do Windows e histórico',
    pomodoroStart: 'Iniciar Pomodoro',
    pomodoroPause: 'Pausar Pomodoro',
    pomodoroReset: 'Resetar Pomodoro',
    minimize: 'Minimizar janela',
    maximize: 'Maximizar janela',
    restore: 'Restaurar janela',
    close: 'Ocultar para bandeja do sistema'
  },
  settings: {
    title: 'Configurações do Estúdio',
    subtitle: 'Defina o idioma do aplicativo, das respostas da IA e sua chave Gemini.',
    languageTitle: 'Idioma da Interface e Explicações da IA',
    languageHelp: 'As frases e textos de treino continuam em inglês; menus e dicas da IA seguem este idioma.',
    ptBrLabel: 'Português (PT-BR)',
    enLabel: 'English',
    geminiEngine: 'Motor Gemini AI',
    statusSafeStorage: 'Criptografada via Windows DPAPI safeStorage',
    statusEnv: 'Carregada via .env (Dev)',
    statusNone: 'Não configurada',
    replaceKey: 'Substituir Gemini API Key',
    enterKey: 'Informe sua Gemini API Key',
    activeModel: 'Modelo ativo',
    removeStoredKey: 'Remover chave salva',
    neverLeavesMain: 'A chave nunca sai do Main Process',
    close: 'Fechar',
    closeDialog: 'Fechar janela de configurações',
    showApiKey: 'Mostrar chave API',
    hideApiKey: 'Ocultar chave API',
    saveKey: 'Salvar chave',
    saving: 'Salvando...',
    keySavedSuccess: 'Gemini API Key criptografada e salva com sucesso via Windows DPAPI.',
    keyClearedSuccess: 'Chave armazenada localmente removida.',
    languageSavedSuccess: 'Idioma atualizado com sucesso.',
    backupTitle: 'Backup e Restauração Local',
    backupHelp: 'Exporte ou restaure sessões, trilhas, histórico de lições e erros fonéticos (.db ou .json). Sua chave Gemini nunca é exportada.',
    exportDbBtn: 'Exportar .db',
    exportJsonBtn: 'Exportar .json',
    restoreBackupBtn: 'Restaurar Backup',
    confirmRestorePrompt: 'Isso substituirá os dados de estudo atuais pelo arquivo escolhido. Deseja continuar?',
    confirmRestoreBtn: 'Escolher arquivo e restaurar',
    cancelRestoreBtn: 'Cancelar',
    backupRunning: 'Processando backup...',
    backupExportSuccess: 'Backup exportado com sucesso',
    backupRestoreSuccess: 'Banco restaurado com sucesso',
    primaryModelLabel: 'Modelo principal',
    fallbackModelLabel: 'Fallback automático em cota (429)',
    fallbackDisabledOption: 'Desativado',
    customModelOption: 'Outro modelo (ID personalizado)...',
    customModelPlaceholder: 'Ex.: gemini-2.5-flash',
    applyCustomModelBtn: 'Aplicar',
    modelFallbackHint: 'Se o modelo principal atingir limite de cota (429) ou 404, o app tenta automaticamente o modelo de fallback.',
    modelSavedSuccess: 'Configuração de modelo Gemini atualizada.',
    detectModelsBtn: 'Detectar modelos',
    detectingModelsBtn: 'Detectando...',
    updatesTitle: 'Atualizações via GitHub Releases',
    updatesHelp: 'Verifica novas versões publicadas no repositório oficial usando electron-updater.',
    currentVersionLabel: 'Versão instalada',
    checkUpdatesBtn: 'Verificar atualizações',
    checkingUpdatesBtn: 'Verificando...',
    downloadUpdateBtn: 'Baixar atualização',
    installUpdateBtn: 'Reiniciar e instalar',
    updateIdleHint: 'Pronto para verificar atualizações no GitHub Releases.',
    updateUpToDate: 'Você já está na versão mais recente.',
    updateAvailablePrefix: 'Nova versão disponível:',
    updateDownloadingPrefix: 'Baixando atualização...',
    updateDownloadedPrefix: 'Atualização pronta para instalar:',
    updateUnsupportedDev: 'Download automático indisponível em modo dev (requer instalador empacotado).',
    updateErrorPrefix: 'Falha ao verificar atualização:',
    updateLastCheckedPrefix: 'Última verificação:',
    updatePreloadOutdated: 'Bridge de atualização indisponível na sessão atual. Reinicie o aplicativo.',
    ttsCacheTitle: 'Cache de Áudio Neural Dinâmico',
    ttsCacheHelp: 'Clipes sintetizados sob demanda para drills da IA e frases livres ficam salvos offline em userData/tts-cache.',
    ttsCacheClipsUnit: 'clipes em cache',
    clearTtsCacheBtn: 'Limpar cache TTS',
    ttsCacheClearing: 'Limpando...',
    ttsCacheCleared: 'Cache de áudio dinâmico limpo.'
  },
  pomodoroModal: {
    title: 'Estúdio Pomodoro',
    subtitle: 'Controle o ciclo atual, ajuste durações e acompanhe sua meta diária.',
    closeDialog: 'Fechar painel do Pomodoro',
    dailyProgressLabel: 'Meta de hoje',
    presetsTitle: 'Perfis rápidos',
    presetNames: {
      classic: 'Clássico',
      sprint: 'Sprint Dev',
      short: 'Blocos Curtos'
    },
    customPresetName: 'Personalizado',
    focusMinutesLabel: 'Duração do foco',
    shortBreakMinutesLabel: 'Pausa curta',
    longBreakMinutesLabel: 'Pausa longa',
    cyclesUntilLongBreakLabel: 'Ciclos até pausa longa',
    dailyGoalMinutesLabel: 'Meta diária de foco',
    minutesUnit: 'min',
    cyclesUnit: 'ciclos',
    decreaseLabel: 'Diminuir',
    increaseLabel: 'Aumentar',
    applyHint: 'Se um ciclo estiver em andamento, as novas durações passam a valer na próxima fase (a meta diária atualiza na hora).',
    restoreDefaultsBtn: 'Restaurar padrão',
    close: 'Fechar',
    saveBtn: 'Salvar Pomodoro',
    saving: 'Salvando...',
    savedSuccess: 'Configurações do Pomodoro atualizadas.'
  },
  lab: {
    defaultMic: 'Microfone padrão',
    refreshDevices: 'Atualizar dispositivos de áudio',
    allCategories: 'Todas',
    shuffleTitle: 'Aleatório [Ctrl+R]',
    next: 'Próxima',
    attempts: 'Tentativas',
    last: 'Última',
    loadingDrills: 'Carregando frases do banco local...',
    listenNative: 'Ouvir Nativo',
    stopNative: 'Parar Áudio',
    loadingAudio: 'Gerando voz...',
    recordingLive: 'Gravando entrada ao vivo...',
    captured: 'Capturado',
    micReady: 'Microfone pronto',
    standbyHint: 'Pronto • Pressione Espaço ou clique em Gravar',
    playRecording: 'Ouvir Minha Voz',
    stopPlayback: 'Parar Reprodução',
    retry: 'Refazer',
    press: 'Pressione',
    spacebar: 'Espaço',
    toRecord: 'para gravar',
    toStop: 'para parar',
    recordAria: 'Gravar pronúncia (Espaço)',
    stopAria: 'Parar gravação (Espaço)',
    retryAria: 'Refazer gravação (atalho R)',
    nextAria: 'Próxima frase (atalho Enter)',
    analyze: 'Analisar Pronúncia',
    analyzing: 'Analisando...',
    scoreTitle: 'Nota Acústica IA',
    analyzed: 'AVALIADO',
    standby: 'AGUARDANDO',
    ready: 'Pronto',
    target: 'Sotaque',
    wordBreakdown: 'Análise Palavra por Palavra',
    speakWordHint: 'Ouvir pronúncia (US)',
    speakWordLabel: 'Ouvir palavra',
    geminiEval: 'Avaliação Gemini',
    previewTokens: 'Prévia das palavras',
    accurate: 'Correto',
    stress: 'Ênfase / Ritmo',
    mispronounced: 'Com erro',
    guideTitle: 'Guia Acústico e Articulatório',
    guideSubtitle: 'Coach de fonética PT-BR → EN',
    defaultTipPrefix: 'Foco em',
    defaultTipSuffix: 'ouça a referência nativa primeiro, depois grave com Espaço e compare as duas vozes.',
    nextSentence: 'Próxima Frase de Treino',
    drillsLoaded: 'SQLite local pronto',
    shortcutRecord: 'Espaço: Gravar',
    shortcutRetry: 'R: Refazer',
    shortcutShuffle: 'Ctrl+R: Aleatório',
    hideText: 'Ocultar frase',
    revealText: 'Revelar frase',
    shadowingHiddenHint: 'Modo Shadowing — ouça o áudio nativo primeiro e tente repetir antes de revelar.',
    recallTitle: 'Active Recall (PT-BR → EN)',
    recallPlaceholder: 'Escreva esta frase em inglês de memória e pressione Enter...',
    evaluateRecall: 'Avaliar Resposta',
    evaluatingRecall: 'Avaliando...',
    recallBetterLabel: 'Forma mais natural:',
    recallAccurate: 'Sentido Correto',
    recallNeedsWork: 'Precisa Ajuste',
    modeDrill: 'Drills',
    modePhrase: 'Modo Frase',
    modeWord: 'Modo Palavra',
    modeDictation: 'Ditado',
    dictationBadge: 'Listening Blind Drill (US)',
    dictationPlaySingular: 'reprodução',
    dictationPlayPlural: 'reproduções',
    dictationListenUs: 'Ouvir Áudio (US)',
    dictationBlindHint: 'Ouça sem ler o texto e transcreva exatamente o que escutar.',
    dictationInputLabel: 'Sua transcrição em inglês',
    dictationPlaceholder: 'Digite exatamente o que você ouviu e pressione Enter...',
    dictationCheckBtn: 'Verificar Ditado',
    dictationWordsMatched: 'palavras corretas',
    dictationExactMatch: 'Transcrição perfeita!',
    dictationExplainAi: 'Explicar erros com IA',
    dictationExplainingAi: 'Explicando...',
    dictationAiTitle: 'Análise de Connected Speech (IA)',
    dictationLegendMissing: 'Faltou / Esperada',
    dictationLegendExtra: 'Extra / Troca',
    dictationCausePrompt: 'Qual foi o principal motivo da dificuldade?',
    dictationCauses: {
      unknown_word: {
        label: 'Palavra desconhecida',
        tip: 'Vocabulário ainda não consolidado: salve a palavra no Phrasebook abaixo e ouça o som US algumas vezes em contexto.'
      },
      auditory_recognition: {
        label: 'Conhecia, mas não reconheci no áudio',
        tip: 'Gargalo de reconhecimento auditivo: alterne 0.85x → 1.0x ouvindo a palavra destacada e salve no Phrasebook para treinar áudio antes do texto.'
      },
      segmentation: {
        label: 'Reconheci, mas juntei errado',
        tip: 'Gargalo de segmentação (connected speech): clique em "Explicar erros com IA" para ver as ligações/reduções e pratique blocos na aba Escuta Guiada.'
      },
      meaning_comprehension: {
        label: 'Transcrevi certo, mas não entendi o sentido',
        tip: 'Gargalo de interpretação em tempo real: compare com a tradução PT-BR acima e salve a expressão completa no Phrasebook.'
      }
    },
    dictationSaveWordsLabel: 'Salvar no Phrasebook:',
    dictationContextPrefix: 'Do ditado',
    dictationSaveSentencePhrasebook: 'Salvar frase no Phrasebook',
    dictationSavedToPhrasebook: 'Salva no Phrasebook',
    dictationAlreadyInPhrasebook: 'Já está no Phrasebook',
    wordInputPlaceholder: 'Digite uma palavra em inglês (ex.: schedule, throughout, subtle)...',
    wordContextPlaceholder: 'Contexto/sentido em PT-BR (opcional, ex.: "como verbo")...',
    wordReadyHint: 'Prepare a palavra para ver IPA (US), sílaba tônica, exemplo em frase e áudio sob demanda.',
    prepareWord: 'Preparar Palavra',
    preparingWord: 'Preparando...',
    listenWordOnly: 'Ouvir Palavra',
    wordExampleLabel: 'Exemplo em contexto (General US)',
    listenExample: 'Ouvir Exemplo',
    practiceTargetLabel: 'Alvo da gravação',
    practiceTargetWord: 'Palavra',
    practiceTargetExample: 'Frase de Exemplo',
    freePhraseBadge: 'Frase Livre',
    phraseInputPlaceholder: 'Digite qualquer frase em inglês para praticar pronúncia (General US)...',
    contextInputPlaceholder: 'Tradução ou contexto em PT-BR (opcional — a IA preenche se ficar vazio)',
    prepareWithAi: 'Preparar com IA (IPA + Dica)',
    preparingPhrase: 'Preparando IPA e dicas...',
    saveToDeck: 'Enviar ao Deck FSRS',
    savingToDeck: 'Salvando no Deck...',
    savedToDeckSuccess: 'Frase salva no seu Deck FSRS para revisão espaçada!',
    alreadyInDeckNotice: 'Esta frase já existe no seu Deck FSRS.',
    phraseReadyHint: 'Escreva uma frase em inglês acima e clique em "Preparar com IA" para gerar IPA, áudio US e dicas fonéticas.',
    newPhraseBtn: 'Limpar',
    loopShadowing: 'Loop de Shadowing contínuo',
    compareSequence: 'Comparar',
    stopCompare: 'Parar Comparação',
    comparingNative: '1/2 Nativo...',
    comparingUser: '2/2 Sua Voz...'
  },
  writing: {
    contextLabel: 'Contexto:',
    contexts: {
      work_tech: 'Trabalho / Tech',
      email: 'E-mail',
      conversation: 'Conversa',
      academic: 'Acadêmico'
    },
    shortcut: 'Atalho:',
    originalDraft: 'Rascunho em Inglês',
    words: 'palavras',
    chars: 'caracteres',
    placeholder: 'Escreva ou cole seu texto em inglês aqui para corrigir gramática, naturalidade e interferências do português...',
    clear: 'Limpar',
    checkBtn: 'Verificar Gramática e Naturalidade',
    checking: 'Verificando...',
    aiEval: 'Avaliação da IA',
    aiEvalSubtitle: 'Correções, reescritas naturais e explicações em PT-BR',
    emptyHint: 'Clique em Verificar Gramática e Naturalidade (ou pressione Ctrl+Enter) para avaliar seu texto com o Gemini.',
    correctedVersion: 'Versão Corrigida',
    replaceDraft: 'Usar no Rascunho',
    copy: 'Copiar',
    copied: 'Copiado',
    alternatives: 'Alternativas Mais Naturais',
    notes: 'Notas de Gramática e Interferência do Português'
  },
  review: {
    title: 'Deck de Revisão e Pontos Críticos',
    hotspotsSuffix: 'pontos críticos',
    drillsSuffix: 'frases',
    refresh: 'Atualizar',
    recurringHotspots: 'Erros Recorrentes de Pronúncia',
    sqliteTracked: 'Salvos no SQLite',
    noErrorsTitle: 'Nenhum erro de fonema registrado ainda',
    noErrorsHint: 'Analise uma gravação na aba Pronúncia e os fonemas com erro aparecerão aqui automaticamente.',
    issueSingular: 'desvio',
    issuesPlural: 'desvios',
    listenWordUs: 'Ouvir US',
    practiceWord: 'Praticar',
    resolveHotspot: 'Resolver',
    resolveHotspotHint: 'Marcar erro como dominado e remover do painel',
    practiceQueue: 'Fila de Prática',
    orderedByDue: 'Ordenada pela próxima revisão',
    newReady: 'Nova • Pronta',
    dueNow: 'Revisar agora',
    inPrefix: 'Em',
    attempts: 'Tentativas',
    last: 'Última',
    practiceInLab: 'Treinar agora',
    generateDrills: 'Gerar 3 Treinos com IA',
    generatingDrills: 'Gerando...',
    drillsGeneratedMsg: 'novos treinos gerados com base nos seus erros!',
    newAiBadge: 'Novo • IA',
    aiCustomBadge: 'IA Personalizado',
    onlyAiFilter: 'Somente IA',
    noAiDrillsHint: 'Nenhum treino gerado por IA ainda. Clique em "Gerar 3 Treinos com IA" acima.',
    fsrsStability: 'Estabilidade',
    fsrsDaysSuffix: 'd',
    fsrsStates: {
      new: 'Novo',
      learning: 'Aprendendo',
      review: 'Memória',
      relearning: 'Reaprendendo'
    }
  },
  phrasebook: {
    title: 'Phrasebook Pessoal',
    countSuffix: 'expressões',
    addPhraseBtn: 'Nova Expressão',
    cancelAdd: 'Cancelar',
    exportAnki: 'Exportar Anki (.csv)',
    exportingAnki: 'Exportando...',
    exportedAnkiMsg: 'expressões exportadas para CSV compatível com Anki!',
    refresh: 'Atualizar',
    newPhrasePlaceholder: 'Expressão ou frase em inglês (ex.: touch base, wrap up)...',
    newMeaningPlaceholder: 'Significado ou contexto em PT-BR (opcional)...',
    tagLabel: 'Tag da expressão',
    saveBtn: 'Salvar',
    savedMsg: 'Expressão salva no Phrasebook!',
    alreadySavedMsg: 'Esta expressão já está salva no seu Phrasebook.',
    searchPlaceholder: 'Buscar por expressão, tradução, IPA ou tag...',
    allTags: 'Todas',
    emptyTitle: 'Seu Phrasebook ainda está vazio',
    emptyHint:
      'Adicione expressões manualmente acima ou clique em "Salvar" no Writing Check e nos Cheat Sheets das trilhas.',
    noMatchesTitle: 'Nenhuma expressão encontrada',
    noMatchesHint: 'Tente limpar a busca ou selecionar outra tag.',
    listenUs: 'Ouvir US',
    practiceInLab: 'Praticar',
    deleteTitle: 'Remover do Phrasebook',
    saveShortcut: 'Salvar no Phrasebook',
    saveShort: 'Salvar',
    savedShort: 'Salvo',
    sources: {
      manual: 'Manual',
      writing_check: 'Escrita',
      cheat_sheet: 'Trilha',
      phrase_mode: 'Modo Frase',
      word_mode: 'Modo Palavra',
      dictation: 'Ditado'
    },
    modeList: 'Lista',
    modeAudioFlashcards: 'Revisar por Áudio',
    flashcards: {
      emptyPhrasebookTitle: 'Nenhuma expressão no Phrasebook ainda',
      emptyPhrasebookHint:
        'Salve expressões na Escuta Guiada, Ditado, Escrita ou manualmente para treinar reconhecimento auditivo com FSRS.',
      allCaughtUpTitle: 'Revisão auditiva em dia!',
      allCaughtUpHint:
        'Nenhum cartão vencido ou novo no momento. Você pode voltar à lista ou praticar todos os cartões antecipadamente.',
      practiceAllBtn: 'Praticar Todos Agora',
      backToListBtn: 'Voltar à Lista',
      sessionDoneTitle: 'Rodada de Áudio Concluída!',
      recognizedSummarySuffix: 'reconhecidos de primeira',
      reviewAgainBtn: 'Revisar Novamente',
      cardHistorySuffix: 'acertos',
      autoPlayLabel: 'Auto-tocar',
      frontPrompt: 'Ouça sem ler: o que você escutou e qual é o significado?',
      playAudioBtn: 'Ouvir Expressão (US)',
      stopAudio: 'Parar Áudio',
      loadingAudio: 'Gerando voz...',
      shortcutsHint: 'Atalhos: Espaço (Ouvir) • Enter (Revelar) • 1–4 (Avaliar)',
      revealAnswerBtn: 'Revelar Resposta',
      ratePrompt: 'Como foi o reconhecimento auditivo?',
      ratings: {
        1: { label: 'Não reconheci', hint: '~4h' },
        2: { label: 'Difícil', hint: '~12h' },
        3: { label: 'Bom', hint: 'FSRS' },
        4: { label: 'Fácil', hint: 'FSRS+' }
      }
    }
  },
  roleplay: {
    title: 'Simulador de Conversação (General US)',
    autoSpeakUs: 'Auto-falar US',
    activeListeningToggle: 'Escuta Ativa',
    activeListeningBadge: 'Escuta Ativa (sem legenda)',
    activeListeningCardTitle: 'Modo Escuta Ativa (recomendado para Listening)',
    activeListeningCardDesc:
      'Oculta a fala do interlocutor até você responder ou clicar em "Revelar legenda", com checkpoint rápido de compreensão antes da sua resposta.',
    activeListeningHiddenHint:
      'Ouça a fala em General US primeiro. Tente entender o sentido antes de abrir a legenda.',
    revealCaption: 'Revelar legenda',
    hideCaption: 'Ocultar legenda',
    checkpointTitle: 'Checkpoint rápido de compreensão',
    checkpointCorrect: 'Boa! Você captou a mensagem principal.',
    checkpointWrong: 'Quase — ouça novamente em 0.85x ou revele a legenda para conferir.',
    backToScenarios: 'Cenários',
    startScenario: 'Iniciar Simulação',
    customTitle: 'Criar Cenário Personalizado',
    customPersonaPlaceholder: 'Interlocutor (ex.: Tech Recruiter nos EUA)...',
    customScenarioPlaceholder: 'Situação (ex.: Explicar arquitetura do meu projeto)...',
    customObjectivesPlaceholder: 'Objetivos separados por ; (opcional)...',
    startCustom: 'Iniciar',
    generatingReport: 'Gerando relatório final da conversa...',
    needOneTurn: 'Envie pelo menos uma resposta antes de encerrar e gerar o relatório.',
    turnError: 'Erro ao processar turno da conversa.',
    summaryError: 'Erro ao gerar relatório final.',
    reportTitle: 'Relatório Final da Simulação',
    pedagogicalEstimateNote:
      'Estimativa pedagógica independente por habilidade — compreensão auditiva avaliada separadamente de fala e gramática.',
    skillsSectionTitle: 'Indicadores Independentes (5 Pilares)',
    priorityFocusBadge: 'Foco prioritário',
    activeListeningSummaryTitle: 'Métricas da Escuta Ativa',
    audioIndependenceLabel: 'Sem legenda antes de responder',
    checkpointsAccuracyLabel: 'Checkpoints de compreensão',
    skillLabels: {
      listening: 'Listening (Escuta)',
      speaking: 'Speaking (Fala)',
      grammar: 'Grammar (Gramática)',
      vocabulary: 'Vocabulary (Vocabulário)',
      fluency: 'Fluency (Fluência)'
    },
    repeatScenario: 'Repetir Cenário',
    newScenario: 'Outros Cenários',
    naturalExpressionsTitle: 'Expressões Naturais Recomendadas',
    grammarHighlightsTitle: 'Destaques de Gramática & Fluência',
    noGrammarIssues: 'Excelente! Nenhum erro gramatical relevante encontrado.',
    flaggedPhonemesTitle: 'Pontos Fonéticos Registrados',
    flaggedPhonemesHint: 'Adicionados automaticamente ao painel Erros Recorrentes de Pronúncia.',
    listenUs: 'Ouvir US'
  },
  listening: {
    title: 'Escuta Guiada (General US)',
    backToCatalog: 'Sessões',
    generatorTitle: 'Gerar Sessão de Escuta com IA',
    generatorPlaceholder: 'Tema da conversa (ex.: Pedindo almoço, Reunião de sprint, Imigração no aeroporto)...',
    levelLabel: 'Nível CEFR',
    generateBtn: 'Gerar',
    generating: 'Gerando...',
    generateError: 'Erro ao gerar sessão de escuta guiada.',
    startSessionBtn: 'Iniciar Escuta Guiada',
    listenColumnTitle: 'Ouvir Diálogo',
    turnsSuffix: 'falas',
    wordsSuffix: 'palavras',
    showTranscript: 'Revelar texto',
    hideTranscript: 'Ocultar texto',
    playTurn: 'Ouvir fala',
    playAll: 'Ouvir Tudo',
    playingAll: 'Tocando',
    prevTurn: 'Fala anterior',
    nextTurn: 'Próxima fala',
    turnBadgePrefix: 'Fala',
    containsSnippetBadge: 'Contém o trecho',
    steps: {
      context: 'Contexto',
      main_idea: 'Ideia Principal',
      details: 'Detalhes',
      chunks: 'Chunks',
      transcript: 'Transcrição'
    },
    contextLabel: 'Situação da conversa',
    contextInstruction:
      'Ouça as expressões abaixo e depois dê Play no diálogo à esquerda sem olhar o texto.',
    keyExpressionsLabel: 'Expressões-chave deste diálogo',
    goToMainIdea: 'Ir para Ideia Principal',
    mainIdeaBadge: 'Ideia Principal',
    goToDetails: 'Ir para Detalhes',
    detailBadge: 'Detalhe',
    goToChunks: 'Ir para Segmentação (Chunks)',
    chunksHint:
      'Clique em cada bloco de palavras para ouvir como os sons se conectam na fala natural e salvar no Phrasebook.',
    chunksPrefetching: 'Preparando áudios',
    chunksPrefetchReady: 'Áudios prontos',
    goToTranscript: 'Revelar Transcrição & Concluir',
    comprehensionSummary: 'Compreensão Auditiva',
    questionsCorrect: 'questões corretas',
    completeSessionBtn: 'Concluir & Salvar Sessão',
    sessionSaved: 'Sessão salva no histórico!',
    chooseAnother: 'Escolher Outra Sessão',
    modeGuided: 'Escuta Guiada',
    modeDiagnostic: 'Diagnóstico',
    importAudio: {
      title: 'Importar Áudio Real (Podcast, Vídeo ou Conversa)',
      formatsBadge: 'MP3 / WAV / M4A / OGG • máx. 10 MB',
      step1: 'Escolha um clipe curto em inglês (ideal: 15s a 90s) salvo no seu computador.',
      step2: 'A IA transcreve o áudio humano, divide em chunks e cria perguntas de compreensão.',
      step3: 'Ouça a gravação real sem legenda primeiro (1.0x / 0.85x / 0.75x) e pratique os blocos.',
      hintPlaceholder: 'Contexto opcional (ex.: Trecho de podcast sobre React, Cena de entrevista)...',
      levelAria: 'Nível CEFR do áudio importado',
      chooseFileBtn: 'Escolher Áudio (.mp3/.wav)',
      importingBtn: 'Analisando áudio...',
      importError: 'Não foi possível importar e analisar o áudio selecionado.',
      realAudioTag: 'Áudio Real',
      playerBadge: 'Áudio Humano Original',
      playerHint:
        'Ouça o áudio real aqui (use -5s/+5s e velocidade abaixo). Na etapa Chunks, clique em qualquer bloco para treinar a pronúncia isolada.',
      playRealBtn: 'Ouvir Original',
      pauseRealBtn: 'Pausar'
    },
    diagnostic: {
      introTitle: 'Diagnóstico de Escuta (4 Dimensões — General US)',
      introSubtitle:
        'Descubra em 3 minutos por que uma frase em inglês falha na escuta: reconhecimento auditivo, segmentação de blocos, compreensão ou velocidade natural.',
      startBatteryBtn: 'Iniciar Diagnóstico',
      backToBatteries: 'Baterias',
      aiGeneratorTitle: 'Gerar Nova Bateria Inédita com IA',
      aiGeneratorPlaceholder: 'Tema opcional (ex.: entrevista técnica, viagem, consulta médica)...',
      aiGenerateBtn: 'Gerar Bateria',
      aiGeneratingBtn: 'Gerando...',
      aiGenerateError: 'Erro ao gerar bateria de diagnóstico com IA.',
      aiBadge: 'IA',
      historyTitle: 'Histórico & Evolução de Diagnósticos',
      historyEmpty:
        'Nenhum diagnóstico salvo ainda. Conclua uma bateria acima para registrar sua linha de base no SQLite.',
      previousDeltaLabel: 'vs. anterior',
      stepLabels: {
        recognition: '1. Reconhecimento',
        segmentation: '2. Segmentação',
        comprehension: '3. Compreensão',
        speed: '4. Velocidade',
        report: 'Relatório'
      },
      listenAt1x: 'Ouvir em 1.0x (US)',
      listenAtSlow: 'Ouvir em 0.75x (US)',
      stopAudio: 'Parar Áudio',
      loadingAudio: 'Gerando voz...',
      replaysLabel: 'reproduções',
      recognitionPrompt: 'Ouça o áudio e toque nas palavras que você reconheceu:',
      recognitionHint:
        'Sem digitar — selecione apenas o que você realmente escutou (há palavras distratoras).',
      segmentationPrompt: 'Ouça e monte os blocos na ordem exata da fala:',
      segmentationHint:
        'Toque nos chunks abaixo para montar a frase conectada (1 bloco é distrator). Clique em um bloco montado para removê-lo.',
      selectedOrderLabel: 'Ordem montada',
      clearSelection: 'Limpar',
      comprehensionPrompt: 'Ouça o recado sem texto e responda sobre o sentido real:',
      speedPromptNormal: 'Fase 1/2 — Ouça na velocidade natural (1.0x) e responda:',
      speedPromptSlowBanner:
        'Em 1.0x houve dificuldade. Agora ouça o mesmo trecho em 0.75x e tente de novo para verificarmos se o gargalo é a velocidade!',
      checkStepBtn: 'Conferir Etapa',
      checkNormalBtn: 'Verificar em 1.0x',
      checkSlowBtn: 'Verificar em 0.75x',
      nextStepBtn: 'Próxima Etapa',
      seeReportBtn: 'Ver Relatório Diagnóstico',
      correctBadge: 'Correto',
      wrongBadge: 'Distrator / Incorreto',
      missedBadge: 'Faltou reconhecer',
      expectedSentenceLabel: 'Áudio completo:',
      reportTitle: 'Relatório Diagnóstico de Escuta',
      overallLabel: 'Índice Geral',
      bottleneckTitle: 'Principal Gargalo Identificado',
      savedNotice: 'Diagnóstico salvo no histórico local (SQLite).',
      runAnotherBtn: 'Fazer Outra Bateria',
      dimensionNames: {
        recognition: 'Reconhecimento Auditivo',
        segmentation: 'Segmentação (Chunks)',
        comprehension: 'Compreensão',
        speed: 'Velocidade Natural (1.0x)'
      },
      bottlenecks: {
        recognition: {
          title: 'Reconhecimento Auditivo de Palavras',
          summary:
            'Você pode conhecer o vocabulário na leitura, mas o som real em General US ainda não dispara reconhecimento automático. Treine áudio-antes-do-texto e ditado curto.',
          actionLabel: 'Treinar no Modo Ditado'
        },
        segmentation: {
          title: 'Segmentação da Fala (Connected Speech)',
          summary:
            'As palavras estão se fundindo em bloco contínuo na sua percepção. O maior ganho agora vem de praticar blocos (chunks) e ligações na Escuta Guiada.',
          actionLabel: 'Praticar Chunks na Escuta Guiada'
        },
        comprehension: {
          title: 'Construção de Significado em Tempo Real',
          summary:
            'Mesmo captando palavras isoladas, parte do sentido geral se perdeu durante a frase. Foque nas etapas de Ideia Principal e Detalhes sem legenda.',
          actionLabel: 'Abrir Sessão de Escuta Guiada'
        },
        speed: {
          title: 'Velocidade de Processamento (1.0x vs 0.75x)',
          summary:
            'Você compreende o conteúdo quando desacelera para 0.75x, mas a velocidade natural ainda passa rápido demais. Alterne 0.85x → 1.0x com Shadowing e Chunks.',
          actionLabel: 'Treinar Ritmo na Escuta Guiada'
        },
        balanced: {
          title: 'Escuta Equilibrada neste Nível',
          summary:
            'Bom equilíbrio nas 4 dimensões! Você já processa o áudio natural deste nível com segurança. Experimente a bateria seguinte ou gere um diálogo mais desafiador.',
          actionLabel: 'Ir para Escuta Guiada'
        }
      },
      speedOutcomes: {
        natural_ok: 'Compreendeu direto na velocidade natural (1.0x).',
        speed_bottleneck: 'Errou em 1.0x, mas acertou em 0.75x — gargalo claro de velocidade.',
        missed_both: 'Dificuldade tanto em 1.0x quanto em 0.75x — indica gargalo de reconhecimento/vocabulário.'
      }
    }
  },
  stats: {
    title: 'Progresso e Estatísticas de Estudo',
    subtitle: 'Métricas locais persistidas no SQLite (study_sessions e FSRS)',
    refresh: 'Atualizar',
    streak: 'Sequência de Estudos',
    days: 'dias',
    totalTime: 'Tempo Total',
    min: 'min',
    averageScore: 'Média Geral',
    totalSessions: 'Total de Sessões',
    dailyGoalTitle: 'Meta Diária de Foco',
    dailyGoalCompleted: 'Meta atingida hoje!',
    todayPomodorosLabel: 'Pomodoros hoje',
    tabEvolution: 'Evolução Longitudinal',
    tabListening: 'Listening',
    tabCategories: 'Categorias Fonéticas',
    tabSessions: 'Sessões Recentes',
    listeningAnalytics: {
      guideTitle: 'Como ler seu painel de Listening',
      guideBody:
        'Cruza seus Diagnósticos de Escuta (4 dimensões e velocidade 1.0x vs 0.75x) com o reconhecimento auditivo nos Audio Flashcards FSRS para mostrar onde focar nesta semana.',
      openListeningBtn: 'Abrir Listening',
      openAudioFlashcardsBtn: 'Audio Flashcards',
      diagnosticAvgLabel: 'Média dos Diagnósticos',
      diagnosticsCountSuffix: 'diagnósticos salvos',
      naturalSpeedLabel: 'Compreensão em 1.0x',
      speedOkShort: 'direto em 1.0x',
      speedSlowShort: 'precisou 0.75x',
      fsrsAudioAccuracyLabel: 'Audio Flashcards (FSRS)',
      recognizedShort: 'acertos',
      dueCardsShort: 'p/ revisar',
      dominantBottleneckLabel: 'Gargalo Dominante',
      noBottleneckYet: 'Aguardando 1º diagnóstico',
      runFirstDiagnosticHint: 'Faça uma bateria de 3 min na aba Listening → Diagnóstico.',
      emptyTitle: 'Nenhum diagnóstico de escuta registrado ainda',
      emptyBody:
        'Conclua uma bateria rápida na aba Listening → Diagnóstico para descobrir se sua trava principal está no reconhecimento, na segmentação, na compreensão ou na velocidade 1.0x.',
      startDiagnosticCta: 'Fazer Meu 1º Diagnóstico',
      dimensionsTitle: 'Desempenho por Dimensão (Média vs. Último)',
      avgPrefix: 'Média',
      latestPrefix: 'Último',
      historyTitle: 'Histórico de Diagnósticos (1.0x vs 0.75x)',
      colBattery: 'Bateria',
      colOverall: 'Geral',
      colSpeed: 'Velocidade',
      colDate: 'Data',
      speedTagNatural: '1.0x OK',
      speedTagSlow: 'Gargalo 1.0x → 0.75x',
      speedTagBoth: 'Reforçar base'
    },
    practicedOnlyFilter: 'Somente praticadas',
    allCategoriesFilter: 'Todas',
    noPracticedCategories: 'Nenhuma categoria praticada ainda. Veja "Todas" ou pratique no Laboratório de Pronúncia.',
    longitudinalTitle: 'Evolução Longitudinal',
    window14d: '14 dias',
    window30d: '30 dias',
    minutesLabel: 'Minutos de estudo',
    scoreTrendLabel: 'Média diária (%)',
    sessionsShort: 'sessões',
    periodMinutesLabel: 'No período',
    activeDaysLabel: 'Dias ativos',
    periodAvgLabel: 'Média do período',
    noLongitudinalData: 'Complete algumas sessões para visualizar sua curva de evolução.',
    categoryProgressTitle: 'Evolução por Categoria Fonética',
    categorySubtitle: 'Estabilidade FSRS e domínio',
    masteredLabel: 'dominados',
    dueShort: 'devidos',
    stabilityShort: 'estab.',
    lapsesShort: 'lapsos',
    recentSessions: 'Sessões Recentes',
    last10: 'Últimas 10 sessões',
    emptyHint: 'Nenhuma sessão registrada ainda. Faça uma análise de pronúncia ou escrita para ver seu histórico aqui.',
    colType: 'Tipo',
    colDuration: 'Duração',
    colScore: 'Nota',
    colTimestamp: 'Data / Hora',
    sessionTypes: {
      pronunciation: 'Pronúncia',
      writing: 'Escrita',
      pomodoro: 'Pomodoro'
    }
  },
  quickCheck: {
    quickPronunciation: 'Pronúncia Rápida',
    quickGrammar: 'Gramática Rápida',
    toggleAccent: 'Alternar US / UK',
    closeEsc: 'Fechar (Esc)',
    placeholderPron: 'Cole ou digite uma frase em inglês para treinar...',
    placeholderGrammar: 'Cole ou digite uma frase em inglês para corrigir...',
    listenNative: 'Ouvir Nativo',
    listening: 'Ouvindo...',
    audioReady: 'Áudio pronto',
    clickMic: 'Clique no Mic',
    analyze: 'Analisar',
    analyzing: 'Analisando...',
    pressEnter: 'Pressione',
    enterKey: 'Enter',
    toEvaluate: 'para avaliar',
    checkGrammar: 'Corrigir Gramática',
    checking: 'Verificando...',
    natural: 'Naturalidade',
    copyFix: 'Copiar Correção',
    copied: 'Copiado',
    emptyPron: 'Resultado instantâneo — grave a frase acima para ver a nota por palavra e a dica em português.',
    emptyGrammar: 'Digite ou cole uma frase em inglês e pressione Enter para corrigir na hora.',
    recordAria: 'Gravar pronúncia',
    stopAria: 'Parar gravação'
  },
  hooks: {
    voiceUnavailable: 'SpeechSynthesis indisponível neste ambiente.',
    noEnglishVoice: 'Nenhuma voz en-US ou en-GB detectada no Windows SAPI. Instale um pacote de voz em inglês nas Configurações do Windows.',
    micListError: 'Não foi possível listar dispositivos de áudio.',
    micUnavailable: 'Captura de áudio indisponível neste ambiente.',
    micDenied: 'Permissão de microfone negada. Habilite o microfone nas configurações do Windows.',
    micAccessError: 'Não foi possível acessar o dispositivo de áudio selecionado.',
    recordError: 'Erro durante a gravação do microfone.',
    audioTooLargeError: 'O áudio gravado excedeu o limite máximo de 10 MB. Grave um trecho mais curto.',
    maxDurationReached: 'Limite máximo de 60 segundos atingido. A gravação foi encerrada automaticamente.',
    playbackError: 'Falha ao reproduzir a gravação.',
    testMic: 'Testar Mic',
    stopMicTest: 'Parar Teste',
    audioTooShortWarning: 'Gravação muito curta (< 0,5 s). Segure ou fale a frase inteira antes de avaliar.',
    audioSilentWarning: 'Nenhum som detectado no microfone. Verifique se o mic não está no mudo ou se o dispositivo correto foi selecionado.',
    audioTooQuietWarning: 'Volume de entrada muito baixo. Fale mais perto do microfone ou aumente o ganho do Windows antes de enviar à IA.'
  },
  tracks: {
    title: 'Trilhas de Aprendizado',
    subtitle: 'Sequência guiada por nível e foco fonético/comunicativo',
    progressLabel: 'Progresso',
    completedOf: 'dominadas',
    continueTrack: 'Continuar trilha',
    reviewTrack: 'Revisar trilha',
    practiceNow: 'Treinar',
    allTracks: 'Todas as trilhas',
    contextPtLabel: 'PT-BR:',
    contrastLabel: 'Foco:',
    mastered: 'Dominada (≥75%)',
    activityTypes: {
      pronunciation: 'Pronúncia',
      minimal_pair: 'Par Mínimo',
      active_recall: 'Active Recall',
      shadowing: 'Shadowing'
    },
    guidedLessonsTab: 'Lições Guiadas (5 Etapas)',
    quickDrillsTab: 'Drills Rápidos',
    cheatSheetTitle: 'Pre-Lesson Cheat Sheet • Chunking & Phrasal Verbs',
    cheatSheetSubtitle: 'Revise as expressões-chave e a pronúncia antes de começar os 5 exercícios.',
    startLessonBtn: 'Começar Lição (5 Etapas)',
    openLessonBtn: 'Iniciar Lição',
    reviewLessonBtn: 'Revisar Lição',
    backToTracks: 'Voltar às Trilhas',
    stepLabels: {
      cheatSheet: 'Cheat Sheet',
      shadowing: '1. Shadowing',
      listening_repeat: '2. Listening',
      listening_comprehension: '2. Compreensão',
      open_qa: '3. Open Q&A',
      micro_writing: '4. Escrita',
      roleplay: '5. Roleplay'
    },
    starterChipsLabel: 'Starter Chips (clique para destravar):',
    objectivesLabel: 'Objetivos verificáveis do diálogo',
    sendTurn: 'Enviar Turno',
    sendVoiceTurn: 'Enviar Áudio no Roleplay',
    finishRoleplay: 'Concluir Roleplay',
    nextStep: 'Próxima Etapa',
    lessonCompletedBanner: 'Lição concluída!',
    listenNative: 'Ouvir Nativo',
    analyzeAudio: 'Avaliar com IA',
    analyzing: 'Avaliando...',
    checkListeningBtn: 'Verificar Compreensão',
    checkWriting: 'Avaliar Resposta Escrita',
    showSampleAnswer: 'Ver resposta modelo',
    hideSampleAnswer: 'Ocultar resposta modelo',
    noLessonsHint: 'Nenhuma lição guiada cadastrada nesta trilha ainda.',
    createCustomBtn: '+ Criar Trilha de um Conteúdo Meu',
    customBadge: 'Personalizada',
    customModalTitle: 'Criar Trilha de um Conteúdo Meu',
    customModalSubtitle: 'Cole a transcrição de um podcast, artigo técnico ou anotação em inglês (mín. 80 caracteres). A IA gera Cheat Sheet + 5 etapas offline no seu SQLite.',
    customTitleLabel: 'Título opcional',
    customTitlePlaceholder: 'Ex.: Podcast sobre Arquitetura Event-Driven',
    customLevelLabel: 'Nível CEFR alvo',
    customSourceLabel: 'Texto ou transcrição em inglês',
    customSourcePlaceholder: 'Cole aqui o trecho do artigo, documentação ou episódio de podcast...',
    customSourceMinError: 'Cole pelo menos 80 caracteres para gerar uma trilha relevante.',
    customCancel: 'Cancelar',
    customGenerateBtn: 'Gerar Trilha Completa',
    customGeneratingBtn: 'Gerando trilha com IA...',
    closeCustomModal: 'Fechar modal de trilha personalizada',
    savedHistoryLabel: 'Histórico salvo',
    attemptLabel: 'Tentativa',
    restartRoleplayBtn: 'Reiniciar diálogo'
  }
}

const EN: Translations = {
  nav: {
    pronunciationLab: 'Pronunciation Lab',
    listening: 'Listening',
    tracks: 'Tracks',
    roleplay: 'Roleplay',
    writingCheck: 'Writing Check',
    reviewDeck: 'Review Deck',
    phrasebook: 'Phrasebook',
    progressStats: 'Progress & Stats',
    quickCheck: 'Quick Check',
    studioTag: 'PT-BR → EN Studio'
  },
  titleBar: {
    days: 'days',
    focus: 'Focus',
    breakLabel: 'Break',
    longBreakLabel: 'Long break',
    cycleTooltip: 'Focus cycles before long break',
    openPomodoroAria: 'Open Pomodoro settings',
    guideLabel: 'Guide',
    guideTitle: 'Open Interactive Study Guide & Daily Routine',
    settingsTitle: 'Studio Settings',
    pomodoroTooltip: 'Pomodoro timer synced with Windows System Tray & history',
    pomodoroStart: 'Start Pomodoro',
    pomodoroPause: 'Pause Pomodoro',
    pomodoroReset: 'Reset Pomodoro',
    minimize: 'Minimize window',
    maximize: 'Maximize window',
    restore: 'Restore window',
    close: 'Hide to System Tray'
  },
  settings: {
    title: 'Studio Settings',
    subtitle: 'Configure app language, AI feedback language, and local Gemini credentials.',
    languageTitle: 'Interface & AI Feedback Language',
    languageHelp: 'Practice sentences stay in English; UI controls and AI explanations follow this language.',
    ptBrLabel: 'Português (PT-BR)',
    enLabel: 'English',
    geminiEngine: 'Gemini AI Engine',
    statusSafeStorage: 'Encrypted via Windows DPAPI safeStorage',
    statusEnv: 'Loaded from .env (Dev mode)',
    statusNone: 'Not configured yet',
    replaceKey: 'Replace Gemini API Key',
    enterKey: 'Enter your Gemini API Key',
    activeModel: 'Active Model',
    removeStoredKey: 'Remove Stored Key',
    neverLeavesMain: 'Key never leaves Main Process',
    close: 'Close',
    closeDialog: 'Close settings dialog',
    showApiKey: 'Show API key',
    hideApiKey: 'Hide API key',
    saveKey: 'Save Key',
    saving: 'Saving...',
    keySavedSuccess: 'Gemini API Key encrypted and saved via Windows DPAPI.',
    keyClearedSuccess: 'Stored API key removed.',
    languageSavedSuccess: 'Language updated successfully.',
    backupTitle: 'Local Backup & Restore',
    backupHelp: 'Export or restore sessions, tracks, lesson history, and phoneme errors (.db or .json). Your Gemini API key is never exported.',
    exportDbBtn: 'Export .db',
    exportJsonBtn: 'Export .json',
    restoreBackupBtn: 'Restore Backup',
    confirmRestorePrompt: 'This replaces current study data with the selected backup file. Continue?',
    confirmRestoreBtn: 'Choose file & restore',
    cancelRestoreBtn: 'Cancel',
    backupRunning: 'Processing backup...',
    backupExportSuccess: 'Backup exported successfully',
    backupRestoreSuccess: 'Database restored successfully',
    primaryModelLabel: 'Primary model',
    fallbackModelLabel: 'Automatic quota fallback (429)',
    fallbackDisabledOption: 'Disabled',
    customModelOption: 'Custom model ID...',
    customModelPlaceholder: 'e.g., gemini-2.5-flash',
    applyCustomModelBtn: 'Apply',
    modelFallbackHint: 'If the primary model hits quota (429) or 404, the app automatically retries with the fallback model.',
    modelSavedSuccess: 'Gemini model configuration updated.',
    detectModelsBtn: 'Detect models',
    detectingModelsBtn: 'Detecting...',
    updatesTitle: 'Updates via GitHub Releases',
    updatesHelp: 'Checks the official repository for newer installer releases using electron-updater.',
    currentVersionLabel: 'Installed version',
    checkUpdatesBtn: 'Check for updates',
    checkingUpdatesBtn: 'Checking...',
    downloadUpdateBtn: 'Download update',
    installUpdateBtn: 'Restart and install',
    updateIdleHint: 'Ready to check GitHub Releases for updates.',
    updateUpToDate: 'You are already running the latest version.',
    updateAvailablePrefix: 'New version available:',
    updateDownloadingPrefix: 'Downloading update...',
    updateDownloadedPrefix: 'Update ready to install:',
    updateUnsupportedDev: 'Automatic downloads are disabled in dev mode (requires packaged installer).',
    updateErrorPrefix: 'Update check failed:',
    updateLastCheckedPrefix: 'Last checked:',
    updatePreloadOutdated: 'Update bridge unavailable in the current session. Restart the app.',
    ttsCacheTitle: 'Dynamic Neural Audio Cache',
    ttsCacheHelp: 'On-demand synthesized clips for AI drills and free phrases are stored offline in userData/tts-cache.',
    ttsCacheClipsUnit: 'cached clips',
    clearTtsCacheBtn: 'Clear TTS cache',
    ttsCacheClearing: 'Clearing...',
    ttsCacheCleared: 'Dynamic audio cache cleared.'
  },
  pomodoroModal: {
    title: 'Pomodoro Studio',
    subtitle: 'Control the live timer, customize intervals, and track your daily focus goal.',
    closeDialog: 'Close Pomodoro panel',
    dailyProgressLabel: 'Today goal',
    presetsTitle: 'Quick presets',
    presetNames: {
      classic: 'Classic',
      sprint: 'Dev Sprint',
      short: 'Short Blocks'
    },
    customPresetName: 'Custom',
    focusMinutesLabel: 'Focus duration',
    shortBreakMinutesLabel: 'Short break',
    longBreakMinutesLabel: 'Long break',
    cyclesUntilLongBreakLabel: 'Cycles before long break',
    dailyGoalMinutesLabel: 'Daily focus goal',
    minutesUnit: 'min',
    cyclesUnit: 'cycles',
    decreaseLabel: 'Decrease',
    increaseLabel: 'Increase',
    applyHint: 'If a timer is currently running, new durations take effect on the next phase (daily goal updates immediately).',
    restoreDefaultsBtn: 'Restore defaults',
    close: 'Close',
    saveBtn: 'Save Pomodoro',
    saving: 'Saving...',
    savedSuccess: 'Pomodoro settings updated.'
  },
  lab: {
    defaultMic: 'Default Microphone',
    refreshDevices: 'Refresh audio devices',
    allCategories: 'All',
    shuffleTitle: 'Shuffle [Ctrl+R]',
    next: 'Next',
    attempts: 'Attempts',
    last: 'Last',
    loadingDrills: 'Loading drills from local database...',
    listenNative: 'Listen Native',
    stopNative: 'Stop Native',
    loadingAudio: 'Synthesizing...',
    recordingLive: 'Recording Live Input...',
    captured: 'Captured',
    micReady: 'Microphone Ready',
    standbyHint: 'Standby • Press Spacebar or click Record',
    playRecording: 'Play My Recording',
    stopPlayback: 'Stop Playback',
    retry: 'Retry',
    press: 'Press',
    spacebar: 'Spacebar',
    toRecord: 'to Record',
    toStop: 'to Stop',
    recordAria: 'Record pronunciation (Spacebar)',
    stopAria: 'Stop recording (Spacebar)',
    retryAria: 'Retry recording (shortcut R)',
    nextAria: 'Next sentence (shortcut Enter)',
    analyze: 'Analyze Pronunciation',
    analyzing: 'Analyzing...',
    scoreTitle: 'AI Acoustic Score',
    analyzed: 'ANALYZED',
    standby: 'STANDBY',
    ready: 'Ready',
    target: 'Target',
    wordBreakdown: 'Word-by-Word Breakdown',
    speakWordHint: 'Listen pronunciation (US)',
    speakWordLabel: 'Listen word',
    geminiEval: 'Gemini Evaluation',
    previewTokens: 'Preview tokens',
    accurate: 'Accurate',
    stress: 'Stress',
    mispronounced: 'Mispronounced',
    guideTitle: 'Acoustic & Articulatory Guide',
    guideSubtitle: 'PT-BR → EN Phonetics Coach',
    defaultTipPrefix: 'Focus on',
    defaultTipSuffix: 'listen to the native reference first, then record using Spacebar and compare both playbacks.',
    nextSentence: 'Next Practice Sentence',
    drillsLoaded: 'SQLite Local Ready',
    shortcutRecord: 'Spacebar: Record',
    shortcutRetry: 'R: Retry',
    shortcutShuffle: 'Ctrl+R: Shuffle',
    hideText: 'Hide text',
    revealText: 'Reveal text',
    shadowingHiddenHint: 'Shadowing Mode — listen to native audio first and repeat before revealing.',
    recallTitle: 'Active Recall (PT-BR → EN)',
    recallPlaceholder: 'Type this sentence in English from memory and press Enter...',
    evaluateRecall: 'Check Recall',
    evaluatingRecall: 'Checking...',
    recallBetterLabel: 'More natural phrasing:',
    recallAccurate: 'Meaning Accurate',
    recallNeedsWork: 'Needs Adjustment',
    modeDrill: 'Drills',
    modePhrase: 'Phrase Mode',
    modeWord: 'Word Mode',
    modeDictation: 'Dictation',
    dictationBadge: 'Listening Blind Drill (US)',
    dictationPlaySingular: 'play',
    dictationPlayPlural: 'plays',
    dictationListenUs: 'Listen Audio (US)',
    dictationBlindHint: 'Listen without reading and transcribe exactly what you hear.',
    dictationInputLabel: 'Your English transcript',
    dictationPlaceholder: 'Type exactly what you heard and press Enter...',
    dictationCheckBtn: 'Check Dictation',
    dictationWordsMatched: 'words matched',
    dictationExactMatch: 'Exact match!',
    dictationExplainAi: 'Explain mistakes with AI',
    dictationExplainingAi: 'Explaining...',
    dictationAiTitle: 'Connected Speech Analysis (AI)',
    dictationLegendMissing: 'Missing / Expected',
    dictationLegendExtra: 'Extra / Substituted',
    dictationCausePrompt: 'What caused the difficulty here?',
    dictationCauses: {
      unknown_word: {
        label: 'Unknown word',
        tip: 'Vocabulary gap: save the word to your Phrasebook below and replay its General US audio in context.'
      },
      auditory_recognition: {
        label: 'Knew the word, missed it in audio',
        tip: 'Auditory recognition gap: step 0.85x → 1.0x on the missed word and save it to your Phrasebook for audio-first review.'
      },
      segmentation: {
        label: 'Recognized words, mis-segmented',
        tip: 'Speech segmentation gap: click "Explain mistakes with AI" to inspect linking/reductions and train chunks in Guided Listening.'
      },
      meaning_comprehension: {
        label: 'Transcribed right, missed meaning',
        tip: 'Real-time comprehension gap: review the translation above and save the full expression to your Phrasebook.'
      }
    },
    dictationSaveWordsLabel: 'Save to Phrasebook:',
    dictationContextPrefix: 'From dictation',
    dictationSaveSentencePhrasebook: 'Save sentence to Phrasebook',
    dictationSavedToPhrasebook: 'Saved to Phrasebook',
    dictationAlreadyInPhrasebook: 'Already in Phrasebook',
    wordInputPlaceholder: 'Type an English word (e.g., schedule, throughout, subtle)...',
    wordContextPlaceholder: 'Meaning/context note in PT-BR (optional, e.g., "as a verb")...',
    wordReadyHint: 'Prepare a word to get General US IPA, stressed syllable, example sentence, and audio.',
    prepareWord: 'Prepare Word',
    preparingWord: 'Preparing...',
    listenWordOnly: 'Listen Word',
    wordExampleLabel: 'Example in context (General US)',
    listenExample: 'Listen Example',
    practiceTargetLabel: 'Recording target',
    practiceTargetWord: 'Word',
    practiceTargetExample: 'Example Sentence',
    freePhraseBadge: 'Free Phrase',
    phraseInputPlaceholder: 'Type any English phrase to practice pronunciation (General US)...',
    contextInputPlaceholder: 'PT-BR meaning or context (optional — AI fills it in if empty)',
    prepareWithAi: 'Prepare with AI (IPA + Tip)',
    preparingPhrase: 'Preparing IPA & tips...',
    saveToDeck: 'Add to FSRS Deck',
    savingToDeck: 'Saving to Deck...',
    savedToDeckSuccess: 'Phrase added to your FSRS Deck for spaced repetition!',
    alreadyInDeckNotice: 'This phrase is already in your FSRS Deck.',
    phraseReadyHint: 'Type any English phrase above and click "Prepare with AI" to generate US IPA, neural audio, and phonetics notes.',
    newPhraseBtn: 'Clear',
    loopShadowing: 'Continuous Shadowing Loop',
    compareSequence: 'Compare',
    stopCompare: 'Stop Compare',
    comparingNative: '1/2 Native...',
    comparingUser: '2/2 Your Voice...'
  },
  writing: {
    contextLabel: 'Context:',
    contexts: {
      work_tech: 'Work / Tech',
      email: 'Email',
      conversation: 'Conversation',
      academic: 'Academic'
    },
    shortcut: 'Shortcut:',
    originalDraft: 'Original Draft',
    words: 'words',
    chars: 'chars',
    placeholder: 'Write or paste your English text here to check grammar, naturalness, and PT-BR interference...',
    clear: 'Clear',
    checkBtn: 'Check Grammar & Naturalness',
    checking: 'Checking...',
    aiEval: 'AI Evaluation',
    aiEvalSubtitle: 'Grammar fixes, idiomatic rewrites & L1 notes',
    emptyHint: 'Click Check Grammar & Naturalness (or press Ctrl+Enter) to evaluate your draft with Gemini.',
    correctedVersion: 'Corrected Version',
    replaceDraft: 'Replace Draft',
    copy: 'Copy',
    copied: 'Copied',
    alternatives: 'More Natural Alternatives',
    notes: 'Grammar & L1 Notes'
  },
  review: {
    title: 'Review Deck & Phoneme Hotspots',
    hotspotsSuffix: 'hotspots',
    drillsSuffix: 'drills',
    refresh: 'Refresh',
    recurringHotspots: 'Recurring Phoneme Hotspots',
    sqliteTracked: 'SQLite Tracked',
    noErrorsTitle: 'No phoneme errors recorded yet',
    noErrorsHint: 'Analyze a recording in Pronunciation Lab and flagged phonemes will appear here automatically.',
    issueSingular: 'issue',
    issuesPlural: 'issues',
    listenWordUs: 'Listen US',
    practiceWord: 'Practice',
    resolveHotspot: 'Resolve',
    resolveHotspotHint: 'Mark phoneme issue as mastered and clear from panel',
    practiceQueue: 'Practice Queue',
    orderedByDue: 'Ordered by next due review',
    newReady: 'New • Ready',
    dueNow: 'Due now',
    inPrefix: 'In',
    attempts: 'Attempts',
    last: 'Last',
    practiceInLab: 'Practice in Lab',
    generateDrills: 'Generate 3 AI Drills',
    generatingDrills: 'Generating...',
    drillsGeneratedMsg: 'new drills generated from your phoneme hotspots!',
    newAiBadge: 'New • AI',
    aiCustomBadge: 'AI Custom',
    onlyAiFilter: 'AI Only',
    noAiDrillsHint: 'No AI-generated drills yet. Click "Generate 3 AI Drills" above.',
    fsrsStability: 'Stability',
    fsrsDaysSuffix: 'd',
    fsrsStates: {
      new: 'New',
      learning: 'Learning',
      review: 'Review',
      relearning: 'Relearning'
    }
  },
  phrasebook: {
    title: 'Personal Phrasebook',
    countSuffix: 'expressions',
    addPhraseBtn: 'Add Expression',
    cancelAdd: 'Cancel',
    exportAnki: 'Export Anki (.csv)',
    exportingAnki: 'Exporting...',
    exportedAnkiMsg: 'expressions exported to Anki-compatible CSV!',
    refresh: 'Refresh',
    newPhrasePlaceholder: 'English expression or phrase (e.g., touch base, wrap up)...',
    newMeaningPlaceholder: 'Portuguese meaning or context note (optional)...',
    tagLabel: 'Expression tag',
    saveBtn: 'Save',
    savedMsg: 'Expression saved to your Phrasebook!',
    alreadySavedMsg: 'This expression is already in your Phrasebook.',
    searchPlaceholder: 'Search by phrase, meaning, IPA, or tag...',
    allTags: 'All',
    emptyTitle: 'Your Phrasebook is empty',
    emptyHint:
      'Add expressions manually above or click "Save" in Writing Check and lesson Cheat Sheets.',
    noMatchesTitle: 'No matching expressions',
    noMatchesHint: 'Try clearing the search query or selecting another tag.',
    listenUs: 'Listen US',
    practiceInLab: 'Practice',
    deleteTitle: 'Remove from Phrasebook',
    saveShortcut: 'Save to Phrasebook',
    saveShort: 'Save',
    savedShort: 'Saved',
    sources: {
      manual: 'Manual',
      writing_check: 'Writing',
      cheat_sheet: 'Track',
      phrase_mode: 'Phrase Mode',
      word_mode: 'Word Mode',
      dictation: 'Dictation'
    },
    modeList: 'List',
    modeAudioFlashcards: 'Audio Review',
    flashcards: {
      emptyPhrasebookTitle: 'Your Phrasebook is empty',
      emptyPhrasebookHint:
        'Save expressions from Guided Listening, Dictation, Writing Check, or manually to practice audio-first FSRS recall.',
      allCaughtUpTitle: 'All audio flashcards caught up!',
      allCaughtUpHint:
        'No due or new cards right now. Return to the list or practice all saved cards ahead of schedule.',
      practiceAllBtn: 'Practice All Now',
      backToListBtn: 'Back to List',
      sessionDoneTitle: 'Audio Review Complete!',
      recognizedSummarySuffix: 'recognized smoothly',
      reviewAgainBtn: 'Review Again',
      cardHistorySuffix: 'recognized',
      autoPlayLabel: 'Auto-play',
      frontPrompt: 'Listen without text: what did you hear and what does it mean?',
      playAudioBtn: 'Listen Expression (US)',
      stopAudio: 'Stop Audio',
      loadingAudio: 'Synthesizing...',
      shortcutsHint: 'Shortcuts: Space (Listen) • Enter (Reveal) • 1–4 (Rate)',
      revealAnswerBtn: 'Reveal Answer',
      ratePrompt: 'How well did you recognize the audio?',
      ratings: {
        1: { label: 'Missed it', hint: '~4h' },
        2: { label: 'Hard', hint: '~12h' },
        3: { label: 'Good', hint: 'FSRS' },
        4: { label: 'Easy', hint: 'FSRS+' }
      }
    }
  },
  roleplay: {
    title: 'Conversation & Interview Simulator (General US)',
    autoSpeakUs: 'Auto-speak US',
    activeListeningToggle: 'Active Listening',
    activeListeningBadge: 'Active Listening (captions hidden)',
    activeListeningCardTitle: 'Active Listening Mode (recommended for Listening)',
    activeListeningCardDesc:
      'Hides the interlocutor’s text until you reply or click "Reveal caption", with a quick comprehension checkpoint before you respond.',
    activeListeningHiddenHint:
      'Listen to the General US audio first. Grasp the message before revealing captions.',
    revealCaption: 'Reveal caption',
    hideCaption: 'Hide caption',
    checkpointTitle: 'Quick comprehension checkpoint',
    checkpointCorrect: 'Nice! You caught the core message.',
    checkpointWrong: 'Almost — replay at 0.85x or reveal the caption to verify.',
    backToScenarios: 'Scenarios',
    startScenario: 'Start Simulation',
    customTitle: 'Build Custom Scenario',
    customPersonaPlaceholder: 'Interlocutor (e.g., US Tech Recruiter)...',
    customScenarioPlaceholder: 'Situation (e.g., Walk through my system architecture)...',
    customObjectivesPlaceholder: 'Objectives separated by ; (optional)...',
    startCustom: 'Start',
    generatingReport: 'Generating final coaching report...',
    needOneTurn: 'Send at least one response before finishing and generating the report.',
    turnError: 'Failed to process conversation turn.',
    summaryError: 'Failed to generate final report.',
    reportTitle: 'Final Simulation Report',
    pedagogicalEstimateNote:
      'Independent pedagogical estimates per skill — listening comprehension is scored separately from speaking and grammar.',
    skillsSectionTitle: 'Independent Skill Indicators (5 Pillars)',
    priorityFocusBadge: 'Priority focus',
    activeListeningSummaryTitle: 'Active Listening Telemetry',
    audioIndependenceLabel: 'Answered without captions',
    checkpointsAccuracyLabel: 'Comprehension checkpoints',
    skillLabels: {
      listening: 'Listening',
      speaking: 'Speaking',
      grammar: 'Grammar',
      vocabulary: 'Vocabulary',
      fluency: 'Fluency'
    },
    repeatScenario: 'Repeat Scenario',
    newScenario: 'Other Scenarios',
    naturalExpressionsTitle: 'Recommended Natural Expressions',
    grammarHighlightsTitle: 'Grammar & Fluency Highlights',
    noGrammarIssues: 'Great job! No significant grammar issues detected.',
    flaggedPhonemesTitle: 'Flagged Phoneme Hotspots',
    flaggedPhonemesHint: 'Automatically added to your Recurring Phoneme Hotspots panel.',
    listenUs: 'Listen US'
  },
  listening: {
    title: 'Guided Listening (General US)',
    backToCatalog: 'Sessions',
    generatorTitle: 'Generate Listening Session with AI',
    generatorPlaceholder: 'Conversation topic (e.g., Ordering lunch, Sprint planning, Airport check-in)...',
    levelLabel: 'CEFR Level',
    generateBtn: 'Generate',
    generating: 'Generating...',
    generateError: 'Failed to generate guided listening session.',
    startSessionBtn: 'Start Guided Listening',
    listenColumnTitle: 'Listen',
    turnsSuffix: 'turns',
    wordsSuffix: 'words',
    showTranscript: 'Show transcript',
    hideTranscript: 'Hide transcript',
    playTurn: 'Play turn',
    playAll: 'Play All',
    playingAll: 'Playing',
    prevTurn: 'Previous turn',
    nextTurn: 'Next turn',
    turnBadgePrefix: 'Turn',
    containsSnippetBadge: 'Contains phrase',
    steps: {
      context: 'Context',
      main_idea: 'Main Idea',
      details: 'Details',
      chunks: 'Chunks',
      transcript: 'Transcript'
    },
    contextLabel: 'Conversation Context',
    contextInstruction:
      'Preview the expressions below, then play the dialogue on the left without revealing the text.',
    keyExpressionsLabel: 'Key Expressions in this Dialogue',
    goToMainIdea: 'Continue to Main Idea',
    mainIdeaBadge: 'Main Idea',
    goToDetails: 'Continue to Details',
    detailBadge: 'Detail',
    goToChunks: 'Continue to Chunking',
    chunksHint:
      'Tap each spoken chunk to hear connected speech in isolation and save useful chunks to your Phrasebook.',
    chunksPrefetching: 'Warming audio',
    chunksPrefetchReady: 'Audio ready',
    goToTranscript: 'Reveal Transcript & Finish',
    comprehensionSummary: 'Listening Comprehension',
    questionsCorrect: 'questions correct',
    completeSessionBtn: 'Complete & Save Session',
    sessionSaved: 'Session saved to history!',
    chooseAnother: 'Choose Another Session',
    modeGuided: 'Guided Listening',
    modeDiagnostic: 'Diagnostic',
    importAudio: {
      title: 'Import Real Human Audio (Podcast, Video, or Dialogue)',
      formatsBadge: 'MP3 / WAV / M4A / OGG • max 10 MB',
      step1: 'Pick a short English audio clip (best: 15s–90s) stored on your computer.',
      step2: 'AI transcribes the real recording, splits it into chunks, and builds comprehension questions.',
      step3: 'Listen to the original human voice without captions (1.0x / 0.85x / 0.75x), then study the chunks.',
      hintPlaceholder: 'Optional context hint (e.g., React podcast snippet, Interview clip)...',
      levelAria: 'Imported audio CEFR level',
      chooseFileBtn: 'Choose Audio (.mp3/.wav)',
      importingBtn: 'Analyzing audio...',
      importError: 'Could not import and analyze the selected audio file.',
      realAudioTag: 'Real Audio',
      playerBadge: 'Original Human Audio',
      playerHint:
        'Play the real clip here (use -5s/+5s and speed below). In the Chunks step, click any word group to isolate its sound.',
      playRealBtn: 'Play Original',
      pauseRealBtn: 'Pause'
    },
    diagnostic: {
      introTitle: 'Listening Diagnostic (4 Dimensions — General US)',
      introSubtitle:
        'Find out in 3 minutes why spoken English breaks down: auditory word recognition, speech segmentation, comprehension, or natural speed.',
      startBatteryBtn: 'Start Diagnostic',
      backToBatteries: 'Batteries',
      aiGeneratorTitle: 'Generate Custom Diagnostic Battery with AI',
      aiGeneratorPlaceholder: 'Optional theme (e.g., tech interview, airport, medical visit)...',
      aiGenerateBtn: 'Generate Battery',
      aiGeneratingBtn: 'Generating...',
      aiGenerateError: 'Failed to generate AI diagnostic battery.',
      aiBadge: 'AI',
      historyTitle: 'Diagnostic History & Progress',
      historyEmpty:
        'No diagnostics saved yet. Complete a battery above to record your baseline in SQLite.',
      previousDeltaLabel: 'vs. previous',
      stepLabels: {
        recognition: '1. Recognition',
        segmentation: '2. Segmentation',
        comprehension: '3. Comprehension',
        speed: '4. Speed',
        report: 'Report'
      },
      listenAt1x: 'Listen at 1.0x (US)',
      listenAtSlow: 'Listen at 0.75x (US)',
      stopAudio: 'Stop Audio',
      loadingAudio: 'Synthesizing...',
      replaysLabel: 'plays',
      recognitionPrompt: 'Listen, then tap the words you recognize:',
      recognitionHint:
        'No typing needed — tap only words you actually heard (distractors are included).',
      segmentationPrompt: 'Listen and tap the chunks in the exact spoken order:',
      segmentationHint:
        'Tap chunks below to rebuild the connected sentence (1 chunk is a distractor). Click a placed chunk to remove it.',
      selectedOrderLabel: 'Your sequence',
      clearSelection: 'Clear',
      comprehensionPrompt: 'Listen without text and answer about the real meaning:',
      speedPromptNormal: 'Phase 1/2 — Listen at natural speed (1.0x) and answer:',
      speedPromptSlowBanner:
        'Natural speed (1.0x) was tricky. Listen again at 0.75x and retry so we can check if speed is the main bottleneck!',
      checkStepBtn: 'Check Step',
      checkNormalBtn: 'Check at 1.0x',
      checkSlowBtn: 'Check at 0.75x',
      nextStepBtn: 'Next Step',
      seeReportBtn: 'View Diagnostic Report',
      correctBadge: 'Correct',
      wrongBadge: 'Distractor / Incorrect',
      missedBadge: 'Missed',
      expectedSentenceLabel: 'Full audio:',
      reportTitle: 'Listening Diagnostic Report',
      overallLabel: 'Overall Index',
      bottleneckTitle: 'Primary Bottleneck Detected',
      savedNotice: 'Diagnostic saved to local SQLite history.',
      runAnotherBtn: 'Run Another Battery',
      dimensionNames: {
        recognition: 'Auditory Recognition',
        segmentation: 'Speech Segmentation',
        comprehension: 'Comprehension',
        speed: 'Natural Speed (1.0x)'
      },
      bottlenecks: {
        recognition: {
          title: 'Auditory Word Recognition',
          summary:
            'You may recognize words when reading, yet spoken US forms still fail to trigger instant recognition. Focus on audio-first drills and short dictation.',
          actionLabel: 'Train in Dictation Mode'
        },
        segmentation: {
          title: 'Speech Segmentation (Connected Speech)',
          summary:
            'Spoken words blend together in real time. Your biggest gain comes from practicing spoken chunks and linking inside Guided Listening.',
          actionLabel: 'Practice Chunks in Guided Listening'
        },
        comprehension: {
          title: 'Real-Time Meaning Comprehension',
          summary:
            'Even when catching individual words, parts of the overall message slipped away. Focus on Main Idea and Detail rounds before revealing text.',
          actionLabel: 'Open Guided Listening'
        },
        speed: {
          title: 'Processing Speed (1.0x vs 0.75x)',
          summary:
            'You understand the message at 0.75x, but natural 1.0x pace moves too fast. Alternate 0.85x → 1.0x shadowing and chunking drills.',
          actionLabel: 'Train Rhythm in Guided Listening'
        },
        balanced: {
          title: 'Balanced Listening at This Level',
          summary:
            'Strong balance across all 4 dimensions! Try the next battery or generate a more challenging AI dialogue.',
          actionLabel: 'Go to Guided Listening'
        }
      },
      speedOutcomes: {
        natural_ok: 'Understood directly at natural speed (1.0x).',
        speed_bottleneck: 'Missed at 1.0x, succeeded at 0.75x — clear speed bottleneck.',
        missed_both: 'Missed at both 1.0x and 0.75x — points to recognition/vocabulary rather than speed alone.'
      }
    }
  },
  stats: {
    title: 'Progress & Study Statistics',
    subtitle: 'Local metrics persisted in SQLite (study_sessions & FSRS)',
    refresh: 'Refresh',
    streak: 'Study Streak',
    days: 'days',
    totalTime: 'Total Study Time',
    min: 'min',
    averageScore: 'Average Score',
    totalSessions: 'Total Sessions',
    dailyGoalTitle: 'Daily Focus Goal',
    dailyGoalCompleted: 'Daily goal achieved!',
    todayPomodorosLabel: 'Pomodoros today',
    tabEvolution: 'Longitudinal',
    tabListening: 'Listening',
    tabCategories: 'Phonetic Categories',
    tabSessions: 'Recent Sessions',
    listeningAnalytics: {
      guideTitle: 'How to read your Listening Dashboard',
      guideBody:
        'Combines your Listening Diagnostics (4 dimensions and 1.0x vs 0.75x speed) with Phrasebook Audio Flashcards FSRS accuracy so you know exactly what to train next.',
      openListeningBtn: 'Open Listening',
      openAudioFlashcardsBtn: 'Audio Flashcards',
      diagnosticAvgLabel: 'Diagnostic Average',
      diagnosticsCountSuffix: 'saved diagnostics',
      naturalSpeedLabel: 'Natural 1.0x Success',
      speedOkShort: 'passed at 1.0x',
      speedSlowShort: 'needed 0.75x',
      fsrsAudioAccuracyLabel: 'Audio Flashcards (FSRS)',
      recognizedShort: 'recognized',
      dueCardsShort: 'due now',
      dominantBottleneckLabel: 'Dominant Bottleneck',
      noBottleneckYet: 'Waiting for 1st diagnostic',
      runFirstDiagnosticHint: 'Complete a 3-min battery under Listening → Diagnostic.',
      emptyTitle: 'No listening diagnostics recorded yet',
      emptyBody:
        'Run a quick battery under Listening → Diagnostic to pinpoint whether your bottleneck is auditory recognition, speech segmentation, comprehension, or natural 1.0x speed.',
      startDiagnosticCta: 'Run My 1st Diagnostic',
      dimensionsTitle: 'Dimension Breakdown (Average vs. Latest)',
      avgPrefix: 'Avg',
      latestPrefix: 'Latest',
      historyTitle: 'Diagnostic History (1.0x vs 0.75x)',
      colBattery: 'Battery',
      colOverall: 'Overall',
      colSpeed: 'Speed',
      colDate: 'Date',
      speedTagNatural: '1.0x OK',
      speedTagSlow: 'Speed gap 1.0x → 0.75x',
      speedTagBoth: 'Build recognition'
    },
    practicedOnlyFilter: 'Practiced only',
    allCategoriesFilter: 'All',
    noPracticedCategories: 'No practiced categories yet. Switch to "All" or practice in Pronunciation Lab.',
    longitudinalTitle: 'Longitudinal Evolution',
    window14d: '14 days',
    window30d: '30 days',
    minutesLabel: 'Study minutes',
    scoreTrendLabel: 'Daily average (%)',
    sessionsShort: 'sessions',
    periodMinutesLabel: 'In window',
    activeDaysLabel: 'Active days',
    periodAvgLabel: 'Window avg',
    noLongitudinalData: 'Complete a few study sessions to unlock your progress curve.',
    categoryProgressTitle: 'Phonetic Category Progress',
    categorySubtitle: 'FSRS stability & mastery',
    masteredLabel: 'mastered',
    dueShort: 'due',
    stabilityShort: 'stab.',
    lapsesShort: 'lapses',
    recentSessions: 'Recent Study Sessions',
    last10: 'Last 10 sessions',
    emptyHint: 'No study sessions logged yet. Complete a pronunciation check or writing evaluation to see your history here.',
    colType: 'Type',
    colDuration: 'Duration',
    colScore: 'Score',
    colTimestamp: 'Timestamp',
    sessionTypes: {
      pronunciation: 'Pronunciation',
      writing: 'Writing',
      pomodoro: 'Pomodoro'
    }
  },
  quickCheck: {
    quickPronunciation: 'Quick Pronunciation',
    quickGrammar: 'Quick Grammar Check',
    toggleAccent: 'Toggle US / UK',
    closeEsc: 'Close (Esc)',
    placeholderPron: 'Paste or type phrase to practice...',
    placeholderGrammar: 'Paste or type sentence to check grammar...',
    listenNative: 'Listen Native',
    listening: 'Listening...',
    audioReady: 'Audio Ready',
    clickMic: 'Click Mic',
    analyze: 'Analyze',
    analyzing: 'Analyzing...',
    pressEnter: 'Press',
    enterKey: 'Enter',
    toEvaluate: 'to evaluate',
    checkGrammar: 'Check Grammar',
    checking: 'Checking...',
    natural: 'Natural',
    copyFix: 'Copy Fix',
    copied: 'Copied',
    emptyPron: 'Instant feedback drawer — record the phrase above to inspect word accuracy and articulatory guidance.',
    emptyGrammar: 'Type or paste a sentence and press Enter for an instant naturalness and grammar check.',
    recordAria: 'Record pronunciation',
    stopAria: 'Stop recording'
  },
  hooks: {
    voiceUnavailable: 'SpeechSynthesis is unavailable in this environment.',
    noEnglishVoice: 'No en-US or en-GB voice detected in Windows SAPI. Install an English voice pack in Windows Settings.',
    micListError: 'Unable to list audio input devices.',
    micUnavailable: 'Audio capture is unavailable in this environment.',
    micDenied: 'Microphone permission denied. Enable microphone access in Windows Settings.',
    micAccessError: 'Unable to access the selected audio device.',
    recordError: 'Error while recording from microphone.',
    audioTooLargeError: 'Recorded audio exceeded the 10 MB safety limit. Please record a shorter clip.',
    maxDurationReached: 'Maximum 60-second recording limit reached. Recording stopped automatically.',
    playbackError: 'Failed to play recorded audio.',
    testMic: 'Test Mic',
    stopMicTest: 'Stop Test',
    audioTooShortWarning: 'Recording is too short (< 0.5s). Speak the full phrase before evaluating.',
    audioSilentWarning: 'No audio signal detected from your microphone. Check mute state or selected input device.',
    audioTooQuietWarning: 'Input volume is very low. Speak closer to your mic or raise Windows input gain before analyzing.'
  },
  tracks: {
    title: 'Learning Tracks',
    subtitle: 'Guided curriculum by level, phonetics, and real-life scenarios',
    progressLabel: 'Progress',
    completedOf: 'mastered',
    continueTrack: 'Continue track',
    reviewTrack: 'Review track',
    practiceNow: 'Practice',
    allTracks: 'All tracks',
    contextPtLabel: 'PT-BR:',
    contrastLabel: 'Focus:',
    mastered: 'Mastered (≥75%)',
    activityTypes: {
      pronunciation: 'Pronunciation',
      minimal_pair: 'Minimal Pair',
      active_recall: 'Active Recall',
      shadowing: 'Shadowing'
    },
    guidedLessonsTab: 'Guided Lessons (5 Steps)',
    quickDrillsTab: 'Quick Drills',
    cheatSheetTitle: 'Pre-Lesson Cheat Sheet • Chunking & Phrasal Verbs',
    cheatSheetSubtitle: 'Review key expressions and IPA before starting the 5-step lesson.',
    startLessonBtn: 'Start Lesson (5 Steps)',
    openLessonBtn: 'Start Lesson',
    reviewLessonBtn: 'Review Lesson',
    backToTracks: 'Back to Tracks',
    stepLabels: {
      cheatSheet: 'Cheat Sheet',
      shadowing: '1. Shadowing',
      listening_repeat: '2. Listening',
      listening_comprehension: '2. Comprehension',
      open_qa: '3. Open Q&A',
      micro_writing: '4. Writing',
      roleplay: '5. Roleplay'
    },
    starterChipsLabel: 'Starter Chips (click to unlock phrasing):',
    objectivesLabel: 'Verifiable dialogue objectives',
    sendTurn: 'Send Turn',
    sendVoiceTurn: 'Send Voice Turn',
    finishRoleplay: 'Finish Roleplay',
    nextStep: 'Next Step',
    lessonCompletedBanner: 'Lesson completed!',
    listenNative: 'Listen Native',
    analyzeAudio: 'Evaluate with AI',
    analyzing: 'Evaluating...',
    checkListeningBtn: 'Check Comprehension',
    checkWriting: 'Evaluate Writing',
    showSampleAnswer: 'Show sample answer',
    hideSampleAnswer: 'Hide sample answer',
    noLessonsHint: 'No guided lessons seeded for this track yet.',
    createCustomBtn: '+ Create Track from My Content',
    customBadge: 'Custom',
    customModalTitle: 'Create Track from Your Content',
    customModalSubtitle: 'Paste an English podcast transcript, tech article, or notes (min 80 chars). Gemini builds a Cheat Sheet + 5-step lesson stored offline in SQLite.',
    customTitleLabel: 'Optional title',
    customTitlePlaceholder: 'e.g., Podcast on Event-Driven Systems',
    customLevelLabel: 'Target CEFR level',
    customSourceLabel: 'English text or transcript',
    customSourcePlaceholder: 'Paste your article excerpt, docs, or podcast transcript here...',
    customSourceMinError: 'Paste at least 80 characters to generate a rich track.',
    customCancel: 'Cancel',
    customGenerateBtn: 'Generate Full Track',
    customGeneratingBtn: 'Generating track with AI...',
    closeCustomModal: 'Close custom track modal',
    savedHistoryLabel: 'Saved history',
    attemptLabel: 'Attempt',
    restartRoleplayBtn: 'Restart dialogue'
  }
}

export function getTranslations(language: AppLanguage): Translations {
  return language === 'en' ? EN : PT_BR
}
