import { InterfaceLanguage } from '../types/user.ts';

export interface Translations {
  nav: {
    home: string;
    conversation: string;
    conversationShort: string;
    discover: string;
    community: string;
    reading: string;
    vocabulary: string;
    vocabularyShort: string;
    profile: string;
    settings: string;
    signOut: string;
    toggleTheme: string;
    lightMode: string;
    darkMode: string;
    menuOpen: string;
    menuClose: string;
    menuTitle: string;
    drawerHome: string;
    drawerLibrary: string;
    drawerMyBooks: string;
    drawerVocabulary: string;
    drawerConversations: string;
    drawerDiscover: string;
    drawerProfile: string;
    drawerSettings: string;
    drawerSectionRead: string;
    drawerSectionConnect: string;
    drawerSectionAccount: string;
  };
  auth: {
    tagline: string;
    headline: string;
    subtitle: string;
    pillarOneTitle: string;
    pillarOneDesc: string;
    pillarTwoTitle: string;
    pillarTwoDesc: string;
    pillarThreeTitle: string;
    pillarThreeDesc: string;
    heroOverlayEyebrow: string;
    heroOverlayTitle: string;
    continueWithGoogle: string;
    signingIn: string;
    privacyNote: string;
    errorPopupBlocked: string;
    errorUnauthorizedDomain: string;
    errorOperationNotAllowed: string;
    errorInvalidApiKey: string;
    errorNetwork: string;
    errorGeneric: string;
    loadingSession: string;
  };
  onboarding: {
    eyebrow: string;
    title: string;
    subtitle: string;
    stepOf: string;
    displayNameLabel: string;
    displayNamePlaceholder: string;
    countryLabel: string;
    nativeLanguageLabel: string;
    selectOption: string;
    englishLevelLabel: string;
    interestsLabel: string;
    interestsHint: string;
    bioLabel: string;
    bioPlaceholder: string;
    goalsLabel: string;
    goalsPlaceholder: string;
    patientLabel: string;
    patientDesc: string;
    completeButton: string;
    saving: string;
    errorDisplayName: string;
  };
  home: {
    title: string;
    overviewLabel: string;
    recentConversationsTitle: string;
    recentConversationsEmpty: string;
    recentConversationsHint: string;
    suggestionsTitle: string;
    suggestionsEmpty: string;
    suggestionsHint: string;
    readingActivityTitle: string;
    readingActivityEmpty: string;
    articlesLabel: string;
    minutesLabel: string;
    savedWordsLabel: string;
    yourProfileLabel: string;
    noCountry: string;
    patientActive: string;
    availabilityOpen: string;
    availabilityBusy: string;
    availabilityAway: string;
    audioPreview: string;
    deletedPreview: string;
    onlineLabel: string;
    youPrefix: string;
    tagline: string;
    heroTitle: string;
    heroSubtitle: string;
    exploreLibrary: string;
    continueReadingTitle: string;
    resumeBook: string;
    startReadingCta: string;
    progressTitle: string;
    booksInProgress: string;
    booksCompleted: string;
    favoritesLabel: string;
    catalogSizeLabel: string;
    recommendedTitle: string;
    popularTitle: string;
    newPicksTitle: string;
    vocabularyTitle: string;
    vocabularyEmpty: string;
    viewVocabulary: string;
    openLibrary: string;
    openCommunity: string;
    openConversations: string;
    communityTitle: string;
    helperNote: string;
    exploreAll: string;
  };
  conversation: {
    title: string;
    searchPlaceholder: string;
    chatsEmpty: string;
    chatsEmptyHint: string;
    selectPromptTitle: string;
    selectPromptDesc: string;
    online: string;
    offline: string;
    inputPlaceholder: string;
    sendLabel: string;
    audioPreview: string;
    deletedPreview: string;
    legacyImageRemoved: string;
    backLabel: string;
    viewProfile: string;
    youPrefix: string;
    noMessagesYet: string;
    startHelloHint: string;
    quickReplies: string[];
    blockedNotice: string;
    blockUser: string;
    unblockUser: string;
    loadOlder: string;
    loadingOlder: string;
    newMessagesPill: string;
    friendsOnlyError: string;
    expandChat: string;
    collapseChat: string;
    messageOptions: string;
    deleteForMe: string;
    deleteForEveryone: string;
    messageDeletedNotice: string;
    confirmDeleteTitle: string;
    confirmDeleteMeDesc: string;
    confirmDeleteEveryoneDesc: string;
    confirmDeleteButton: string;
    cancelButton: string;
    deletedToast: string;
    recordAudioLabel: string;
    recordingLabel: string;
    cancelRecording: string;
    stopRecording: string;
    sendAudioLabel: string;
    previewAudioLabel: string;
    playAudioLabel: string;
    pauseAudioLabel: string;
    audioLoading: string;
    audioUnavailable: string;
    micDeniedError: string;
    micUnsupportedError: string;
    audioTooLargeError: string;
    audioSendError: string;
    retrySend: string;
    maxDurationNote: string;
    voiceMessageLabel: string;
  };
  discover: {
    title: string;
    subtitle: string;
    recommendedTitle: string;
    allPeopleTitle: string;
    incomingTitle: string;
    friendsTitle: string;
    filterCountry: string;
    filterNative: string;
    filterLevel: string;
    filterInterest: string;
    filterAvailability: string;
    allCountries: string;
    allLanguages: string;
    allLevels: string;
    allInterests: string;
    allAvailability: string;
    clearFilters: string;
    emptyDirectoryTitle: string;
    emptyDirectoryDesc: string;
    emptyFilteredTitle: string;
    emptyFilteredDesc: string;
    speaksLabel: string;
    levelLabel: string;
    patientBadge: string;
    noInterestsYet: string;
    noCountry: string;
    noBio: string;
    viewProfile: string;
    addFriend: string;
    requestSent: string;
    accept: string;
    decline: string;
    friendsBadge: string;
    startChat: string;
    removeFriend: string;
    cancelRequest: string;
    blockUser: string;
    online: string;
    sharedLabel: string;
    close: string;
    requestSentToast: string;
    requestAcceptedToast: string;
    blockedToast: string;
    tabExplore: string;
    tabFriends: string;
    tabRequests: string;
    searchPlaceholder: string;
    outgoingTitle: string;
    noIncoming: string;
    noOutgoing: string;
    friendsEmptyTitle: string;
    friendsEmptyDesc: string;
    friendsOnlyHint: string;
    requestCancelledToast: string;
    friendRemovedToast: string;
    alreadyPendingError: string;
    alreadyFriendsError: string;
    cannotAddSelfError: string;
    actionPermissionError: string;
  };
  reading: {
    title: string;
    subtitle: string;
    levelsHeading: string;
    libraryHeading: string;
    libraryEmptyTitle: string;
    libraryEmptyDesc: string;
    smartReaderTitle: string;
    smartReaderDesc: string;
    vocabTitle: string;
    vocabDesc: string;
    copyrightNote: string;
    phase4Tag: string;
    levelDescs: Record<'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2', { name: string; desc: string }>;
  };
  profile: {
    title: string;
    subtitle: string;
    personalSection: string;
    changePhoto: string;
    removePhoto: string;
    photoHint: string;
    cropTitle: string;
    cropHint: string;
    cropCancel: string;
    cropSave: string;
    cropSaving: string;
    photoSavedToast: string;
    photoRemovedToast: string;
    photoErrorType: string;
    photoErrorSize: string;
    photoErrorSave: string;
    displayName: string;
    country: string;
    nativeLanguage: string;
    englishLevel: string;
    availability: string;
    availabilityOptions: {
      open: string;
      busy: string;
      away: string;
    };
    interests: string;
    interestsCount: string;
    addCustomInterest: string;
    addButton: string;
    bio: string;
    bioPlaceholder: string;
    learningGoals: string;
    learningGoalsPlaceholder: string;
    patientConversations: string;
    patientConversationsDesc: string;
    saveChanges: string;
    saving: string;
    savedSuccess: string;
    saveError: string;
    editButton: string;
    cancelEdit: string;
    progressSection: string;
    conversationsStarted: string;
    articlesRead: string;
    readingMinutes: string;
    savedWords: string;
    historyEmpty: string;
    memberSince: string;
    friendsCount: string;
    usernameLabel: string;
    usernamePlaceholder: string;
    usernameHint: string;
    usernameAvailable: string;
    usernameTaken: string;
    usernameChecking: string;
    usernameInvalidLength: string;
    usernameInvalidChars: string;
    usernameInvalidUnderscores: string;
    usernameNotSet: string;
    usernameSavedToast: string;
    copyLink: string;
    linkCopiedToast: string;
    publicProfileNotFound: string;
    publicProfileNotFoundDesc: string;
    signInToViewProfile: string;
    backToApp: string;
    friendsSingular: string;
    friendsPlural: string;
    friendsListTitle: string;
    friendsListSearch: string;
    friendsListEmpty: string;
    friendsListEmptyOther: string;
    friendsListNoResults: string;
    friendsListLoadMore: string;
    friendsListLoadingMore: string;
    friendsListError: string;
    friendsListRetry: string;
    friendsListViewProfile: string;
  };
  settings: {
    title: string;
    subtitle: string;
    preferencesSection: string;
    interfaceLanguage: string;
    interfaceLanguageDesc: string;
    appearance: string;
    appearanceDesc: string;
    darkLabel: string;
    lightLabel: string;
    accountSection: string;
    accountEmail: string;
    privacyNote: string;
    messagePrivacyLabel: string;
    messagePrivacyDesc: string;
    messagePrivacyEveryone: string;
    messagePrivacyFriends: string;
    showOnlineLabel: string;
    showOnlineDesc: string;
    communityGuidelines: string;
    guidelinesTitle: string;
    guidelinesClose: string;
    guidelinesItems: string[];
    savedToast: string;
    sessionSection: string;
    signOutDesc: string;
  };
  levels: Record<'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2', string>;
  helper: {
    buttonLabel: string;
    title: string;
    subtitle: string;
    enabledLabel: string;
    disabledTitle: string;
    disabledDesc: string;
    enableButton: string;
    closeLabel: string;
    levelLabel: string;
    levels: {
      basic: string;
      intermediate: string;
      advanced: string;
    };
    learningModeLabel: string;
    learningModeHint: string;
    analyzeInHelper: string;
    tools: {
      translate: string;
      explain: string;
      suggest: string;
      pt_to_en: string;
      correct: string;
      alternatives: string;
    };
    placeholders: {
      translate: string;
      explain: string;
      suggest: string;
      pt_to_en: string;
      correct: string;
      alternatives: string;
    };
    actionHints: {
      translate: string;
      explain: string;
      suggest: string;
      pt_to_en: string;
      correct: string;
      alternatives: string;
    };
    inputLabel: string;
    useComposerText: string;
    runButton: string;
    loading: string;
    copy: string;
    copied: string;
    insert: string;
    insertedToast: string;
    retry: string;
    clear: string;
    contextBadge: string;
    encouragement: string;
    labels: {
      translation: string;
      contextMeaning: string;
      notes: string;
      meaning: string;
      usageContext: string;
      register: string;
      example: string;
      suggestionsTitle: string;
      englishVersion: string;
      alternativeVersion: string;
      original: string;
      corrected: string;
      alreadyCorrect: string;
      explanation: string;
      moreNatural: string;
      alternativesTitle: string;
      learningTitle: string;
      intent: string;
      tip: string;
      structure: string;
      vocabulary: string;
      optionalExample: string;
    };
    errors: {
      emptyInput: string;
      missingKey: string;
      unauthorized: string;
      rateLimited: string;
      quotaExceeded: string;
      generic: string;
    };
  };
}

export const translations: Record<InterfaceLanguage, Translations> = {
  pt: {
    nav: {
      home: 'Início',
      conversation: 'Conversation',
      conversationShort: 'Chat',
      discover: 'Community',
      community: 'Community',
      reading: 'Reading',
      vocabulary: 'My Vocabulary',
      vocabularyShort: 'Vocab',
      profile: 'Profile',
      settings: 'Settings',
      signOut: 'Sair',
      toggleTheme: 'Alternar tema',
      lightMode: 'Light Mode',
      darkMode: 'Dark Mode',
      menuOpen: 'Abrir menu',
      menuClose: 'Fechar menu',
      menuTitle: 'Navegação',
      drawerHome: 'Início',
      drawerLibrary: 'Biblioteca',
      drawerMyBooks: 'Meus livros',
      drawerVocabulary: 'Vocabulário',
      drawerConversations: 'Conversas',
      drawerDiscover: 'Conhecer pessoas',
      drawerProfile: 'Meu perfil',
      drawerSettings: 'Configurações',
      drawerSectionRead: 'Leitura',
      drawerSectionConnect: 'Comunidade',
      drawerSectionAccount: 'Conta',
    },
    auth: {
      tagline: 'Read. Learn. Connect.',
      headline: 'Aprenda inglês uma página de cada vez.',
      subtitle:
        'Uma plataforma onde você aprende inglês lendo livros, descobrindo histórias, expandindo seu vocabulário e conectando-se com pessoas.',
      pillarOneTitle: 'Leitura e Vocabulário',
      pillarOneDesc: 'Livros reais de A1 a C2 com tradução contextual, pronúncia em inglês e lista pessoal de palavras.',
      pillarTwoTitle: 'Comunidade e Chat',
      pillarTwoDesc: 'Conheça pessoas, faça amizades e pratique em conversas reais por texto e áudio.',
      pillarThreeTitle: 'Helper IA',
      pillarThreeDesc: 'Apoio sob demanda dentro das conversas para entender expressões e montar suas respostas.',
      heroOverlayEyebrow: 'Zunora · Biblioteca A1 — C2',
      heroOverlayTitle: 'Descubra novas histórias em inglês e evolua naturalmente.',
      continueWithGoogle: 'Entrar com Google',
      signingIn: 'Conectando...',
      privacyNote: 'Sua conta e seu e-mail permanecem privados e protegidos.',
      errorPopupBlocked: 'O navegador bloqueou a janela de login. Permita pop-ups e tente novamente.',
      errorUnauthorizedDomain: 'Este domínio não está autorizado no Firebase Authentication.',
      errorOperationNotAllowed: 'O login com Google não está habilitado neste projeto Firebase.',
      errorInvalidApiKey: 'A configuração da chave pública do Firebase é inválida para este site.',
      errorNetwork: 'Falha de rede ao conectar com o serviço de autenticação. Verifique sua conexão e tente novamente.',
      errorGeneric: 'Não foi possível concluir o login agora. Tente novamente.',
      loadingSession: 'Carregando sua conta...',
    },
    onboarding: {
      eyebrow: 'Primeiros passos',
      title: 'Configure seu perfil de leitura',
      subtitle: 'Seu nível de inglês ajuda a recomendar livros e histórias ideais para você — e também a encontrar pessoas na Community.',
      stepOf: 'Perfil inicial',
      displayNameLabel: 'Nome ou apelido',
      displayNamePlaceholder: 'Como você gostaria de ser chamado?',
      countryLabel: 'País',
      nativeLanguageLabel: 'Idioma nativo',
      selectOption: 'Selecionar',
      englishLevelLabel: 'Nível de inglês',
      interestsLabel: 'Interesses para conversar',
      interestsHint: 'Escolha até 10 temas.',
      bioLabel: 'Sobre você',
      bioPlaceholder: 'Conte um pouco sobre seus hobbies ou por que está aprendendo inglês...',
      goalsLabel: 'Objetivos de aprendizado',
      goalsPlaceholder: 'Ex.: conversar com confiança sobre viagens e trabalho.',
      patientLabel: 'Estou aprendendo inglês e prefiro conversas pacientes',
      patientDesc: 'Sinaliza aos seus futuros parceiros de chat para escreverem em um ritmo acolhedor.',
      completeButton: 'Salvar e continuar',
      saving: 'Salvando...',
      errorDisplayName: 'Digite um nome ou apelido com pelo menos 2 caracteres.',
    },
    home: {
      title: 'Home',
      overviewLabel: 'Read. Learn. Connect.',
      recentConversationsTitle: 'Conversas recentes',
      recentConversationsEmpty: 'Nenhuma conversa iniciada ainda.',
      recentConversationsHint: 'Conheça outros leitores na Community para iniciar uma conversa.',
      suggestionsTitle: 'Pessoas na Community',
      suggestionsEmpty: 'Nenhum outro perfil público cadastrado ainda.',
      suggestionsHint: 'Assim que novos leitores completarem o perfil, aparecerão aqui.',
      readingActivityTitle: 'Seu progresso de leitura',
      readingActivityEmpty: 'Abra um livro na biblioteca para acompanhar capítulos, progresso e palavras salvas.',
      articlesLabel: 'Textos lidos',
      minutesLabel: 'Minutos',
      savedWordsLabel: 'Palavras salvas',
      yourProfileLabel: 'Seu nível atual',
      noCountry: 'País não definido',
      patientActive: 'Conversas pacientes',
      availabilityOpen: 'Disponível',
      availabilityBusy: 'Ocupado',
      availabilityAway: 'Ausente',
      audioPreview: 'Áudio',
      deletedPreview: 'Mensagem apagada',
      onlineLabel: 'Online',
      youPrefix: 'Você',
      tagline: 'Read. Learn. Connect.',
      heroTitle: 'Descubra novas histórias em inglês.',
      heroSubtitle: 'Leia mais, aprenda mais e amplie seu vocabulário no seu ritmo — e conecte-se com pessoas quando quiser praticar.',
      exploreLibrary: 'Explorar biblioteca',
      continueReadingTitle: 'Continuar leitura',
      resumeBook: 'Continuar lendo',
      startReadingCta: 'Começar a ler',
      progressTitle: 'Sua evolução na leitura',
      booksInProgress: 'Em leitura',
      booksCompleted: 'Concluídos',
      favoritesLabel: 'Favoritos',
      catalogSizeLabel: 'Livros no catálogo',
      recommendedTitle: 'Recomendados para o seu nível',
      popularTitle: 'Clássicos populares',
      newPicksTitle: 'Novidades para descobrir',
      vocabularyTitle: 'Meu Vocabulário',
      vocabularyEmpty: 'Clique em qualquer palavra durante a leitura para traduzir, ouvir a pronúncia e salvar aqui.',
      viewVocabulary: 'Ver vocabulário',
      openLibrary: 'Ver biblioteca',
      openCommunity: 'Ver Community',
      openConversations: 'Abrir conversas',
      communityTitle: 'Community',
      helperNote: 'Precisa de ajuda ao conversar? O Helper IA está disponível dentro de cada chat.',
      exploreAll: 'Ver todos',
    },
    conversation: {
      title: 'Conversation',
      searchPlaceholder: 'Pesquisar conversas...',
      chatsEmpty: 'Nenhuma conversa ainda.',
      chatsEmptyHint: 'Abra o Discover para conhecer pessoas e iniciar uma conversa.',
      selectPromptTitle: 'Selecione uma conversa',
      selectPromptDesc: 'Escolha alguém na lista ao lado para ler e responder mensagens em tempo real.',
      online: 'Online',
      offline: 'Offline',
      inputPlaceholder: 'Escreva uma mensagem...',
      sendLabel: 'Enviar',
      audioPreview: 'Mensagem de voz',
      deletedPreview: 'Mensagem apagada',
      legacyImageRemoved: 'Envio de imagens desativado',
      backLabel: 'Voltar',
      viewProfile: 'Ver perfil',
      youPrefix: 'Você',
      noMessagesYet: 'Conversa aberta',
      startHelloHint: 'Que tal mandar um "Hi", gravar um áudio ou usar uma resposta rápida abaixo?',
      quickReplies: [
        'Hi! Nice to meet you.',
        'How is your day going?',
        'Where are you from?',
        'Could you repeat that more slowly?',
      ],
      blockedNotice: 'Você bloqueou este usuário. Desbloqueie para voltar a enviar mensagens.',
      blockUser: 'Bloquear',
      unblockUser: 'Desbloquear',
      loadOlder: 'Carregar mensagens anteriores',
      loadingOlder: 'Carregando...',
      newMessagesPill: 'Novas mensagens',
      friendsOnlyError: 'Este usuário aceita mensagens apenas de amigos.',
      expandChat: 'Expandir conversa',
      collapseChat: 'Reduzir conversa',
      messageOptions: 'Opções da mensagem',
      deleteForMe: 'Apagar para mim',
      deleteForEveryone: 'Apagar para todos',
      messageDeletedNotice: 'Esta mensagem foi apagada',
      confirmDeleteTitle: 'Apagar mensagem?',
      confirmDeleteMeDesc: 'A mensagem será removida apenas para você.',
      confirmDeleteEveryoneDesc: 'O conteúdo (incluindo o áudio, se houver) será apagado definitivamente para todos os participantes.',
      confirmDeleteButton: 'Apagar',
      cancelButton: 'Cancelar',
      deletedToast: 'Mensagem apagada.',
      recordAudioLabel: 'Gravar mensagem de voz',
      recordingLabel: 'Gravando',
      cancelRecording: 'Cancelar gravação',
      stopRecording: 'Parar e ouvir prévia',
      sendAudioLabel: 'Enviar áudio',
      previewAudioLabel: 'Prévia do áudio',
      playAudioLabel: 'Reproduzir áudio',
      pauseAudioLabel: 'Pausar áudio',
      audioLoading: 'Carregando áudio...',
      audioUnavailable: 'Áudio indisponível',
      micDeniedError: 'Permissão do microfone negada. Libere o microfone nas configurações do navegador para gravar áudios.',
      micUnsupportedError: 'Seu navegador ou dispositivo não suporta gravação de áudio.',
      audioTooLargeError: 'O áudio ultrapassou o limite de tamanho permitido.',
      audioSendError: 'Não foi possível enviar o áudio agora.',
      retrySend: 'Tentar novamente',
      maxDurationNote: 'Máx. 2:00',
      voiceMessageLabel: 'Mensagem de voz',
    },
    discover: {
      title: 'Community',
      subtitle: 'Conheça outros leitores, faça amizades e pratique inglês em conversas reais.',
      recommendedTitle: 'Recomendados para você',
      allPeopleTitle: 'Pessoas na comunidade',
      incomingTitle: 'Solicitações recebidas',
      friendsTitle: 'Seus amigos',
      filterCountry: 'País',
      filterNative: 'Idioma nativo',
      filterLevel: 'Nível',
      filterInterest: 'Interesse',
      filterAvailability: 'Disponibilidade',
      allCountries: 'Todos',
      allLanguages: 'Todos',
      allLevels: 'Todos',
      allInterests: 'Todos',
      allAvailability: 'Todas',
      clearFilters: 'Limpar filtros',
      emptyDirectoryTitle: 'Ainda não há outros usuários cadastrados',
      emptyDirectoryDesc:
        'Quando novas pessoas criarem conta e concluírem o perfil, elas aparecerão aqui automaticamente para você fazer amizades e conversar em inglês.',
      emptyFilteredTitle: 'Ninguém encontrado com esses filtros',
      emptyFilteredDesc: 'Tente remover alguns filtros para ver mais pessoas.',
      speaksLabel: 'Idioma nativo',
      levelLabel: 'Inglês',
      patientBadge: 'Conversas pacientes',
      noInterestsYet: 'Sem interesses adicionados',
      noCountry: 'País não definido',
      noBio: 'Sem biografia adicionada.',
      viewProfile: 'Ver perfil',
      addFriend: 'Adicionar amigo',
      requestSent: 'Solicitação enviada',
      accept: 'Aceitar',
      decline: 'Recusar',
      friendsBadge: 'Amigos',
      startChat: 'Conversar',
      removeFriend: 'Remover amigo',
      cancelRequest: 'Cancelar pedido',
      blockUser: 'Bloquear',
      online: 'Online',
      sharedLabel: 'em comum',
      close: 'Fechar',
      requestSentToast: 'Solicitação de amizade enviada.',
      requestAcceptedToast: 'Vocês agora são amigos.',
      blockedToast: 'Usuário bloqueado.',
      tabExplore: 'Explorar',
      tabFriends: 'Amigos',
      tabRequests: 'Solicitações',
      searchPlaceholder: 'Pesquisar por nome ou @username...',
      outgoingTitle: 'Solicitações enviadas',
      noIncoming: 'Nenhuma solicitação recebida no momento.',
      noOutgoing: 'Você não enviou solicitações pendentes.',
      friendsEmptyTitle: 'Você ainda não adicionou amigos',
      friendsEmptyDesc: 'Envie solicitações em Explorar para montar sua lista de amigos internacionais.',
      friendsOnlyHint: 'Apenas amigos podem iniciar conversa',
      requestCancelledToast: 'Solicitação cancelada.',
      friendRemovedToast: 'Amigo removido.',
      alreadyPendingError: 'Já existe uma solicitação pendente entre vocês.',
      alreadyFriendsError: 'Vocês já são amigos.',
      cannotAddSelfError: 'Você não pode adicionar a si mesmo.',
      actionPermissionError: 'Ação bloqueada pelas regras de privacidade ou permissão.',
    },
    reading: {
      title: 'Reading',
      subtitle: 'Leitura confortável e vocabulário em contexto, do nível A1 ao C2.',
      levelsHeading: 'Níveis CEFR',
      libraryHeading: 'Direitos autorais',
      libraryEmptyTitle: 'Biblioteca pronta para leitura',
      libraryEmptyDesc:
        'Obras reais em domínio público de A1 a C2, com capas verificadas, tradução contextual e progresso salvo na sua conta.',
      smartReaderTitle: 'Consulta contextual',
      smartReaderDesc: 'Clique em uma palavra para ver tradução, significado no contexto, pronúncia em inglês e exemplos.',
      vocabTitle: 'Vocabulário salvo',
      vocabDesc: 'Guarde expressões úteis durante a leitura e retome de onde parou.',
      copyrightNote: 'Obras em domínio público via Project Gutenberg com capas históricas verificadas.',
      phase4Tag: 'Ativo',
      levelDescs: {
        A1: { name: 'Beginner', desc: 'Frases curtas, vocabulário essencial e histórias simples do cotidiano.' },
        A2: { name: 'Elementary', desc: 'Diálogos práticos, viagens e situações comuns com leitura leve.' },
        B1: { name: 'Intermediate', desc: 'Artigos culturais, relatos reais e textos com mais fluidez.' },
        B2: { name: 'Upper Intermediate', desc: 'Ensaios, tecnologia e temas globais com estruturas naturais.' },
        C1: { name: 'Advanced', desc: 'Leituras aprofundadas com expressões idiomáticas e nuances.' },
        C2: { name: 'Proficient', desc: 'Literatura e análises complexas em inglês nativo.' },
      },
    },
    profile: {
      title: 'Profile',
      subtitle: 'Sua apresentação na comunidade e seu progresso na plataforma.',
      personalSection: 'Editar perfil',
      changePhoto: 'Alterar foto de perfil',
      removePhoto: 'Remover foto',
      photoHint: 'JPG, PNG ou WebP até 10 MB. A imagem é comprimida automaticamente.',
      cropTitle: 'Ajustar foto de perfil',
      cropHint: 'Arraste para centralizar e use o controle abaixo para dar zoom.',
      cropCancel: 'Cancelar',
      cropSave: 'Salvar foto',
      cropSaving: 'Salvando...',
      photoSavedToast: 'Foto de perfil atualizada.',
      photoRemovedToast: 'Foto de perfil removida.',
      photoErrorType: 'Escolha uma imagem JPG, PNG ou WebP.',
      photoErrorSize: 'A imagem deve ter no máximo 10 MB.',
      photoErrorSave: 'Não foi possível salvar a foto agora.',
      displayName: 'Nome ou apelido',
      country: 'País',
      nativeLanguage: 'Idioma nativo',
      englishLevel: 'Nível de inglês',
      availability: 'Disponibilidade',
      availabilityOptions: {
        open: 'Disponível para conversar',
        busy: 'Ocupado no momento',
        away: 'Ausente',
      },
      interests: 'Interesses',
      interestsCount: 'selecionados',
      addCustomInterest: 'Adicionar interesse',
      addButton: 'Adicionar',
      bio: 'Biografia curta',
      bioPlaceholder: 'Conte um pouco sobre você...',
      learningGoals: 'Objetivos de aprendizado',
      learningGoalsPlaceholder: 'O que você busca praticando na Zunora?',
      patientConversations: 'Preferir conversas pacientes',
      patientConversationsDesc: 'Mostra que você está aprendendo e valoriza mensagens claras e acolhedoras.',
      saveChanges: 'Salvar alterações',
      saving: 'Salvando...',
      savedSuccess: 'Perfil atualizado.',
      saveError: 'Não foi possível salvar o perfil. Verifique os campos e tente novamente.',
      editButton: 'Editar perfil',
      cancelEdit: 'Cancelar',
      progressSection: 'Progresso',
      conversationsStarted: 'Conversas iniciadas',
      articlesRead: 'Textos lidos',
      readingMinutes: 'Minutos de leitura',
      savedWords: 'Palavras salvas',
      historyEmpty: 'Seu histórico de leitura aparecerá aqui assim que você começar um livro no Reading.',
      memberSince: 'Membro desde',
      friendsCount: 'Amigos',
      usernameLabel: 'Username (@)',
      usernamePlaceholder: 'ex.: williamoliveira',
      usernameHint: '3 a 20 caracteres: letras, números e underscore (_). Sem espaços.',
      usernameAvailable: 'Disponível!',
      usernameTaken: 'Este username já está em uso.',
      usernameChecking: 'Verificando disponibilidade...',
      usernameInvalidLength: 'Use entre 3 e 20 caracteres.',
      usernameInvalidChars: 'Use apenas letras, números e underscore (_), sem espaços.',
      usernameInvalidUnderscores: 'O username não pode conter apenas underscores.',
      usernameNotSet: 'Defina seu @username',
      usernameSavedToast: 'Username atualizado.',
      copyLink: 'Copiar link',
      linkCopiedToast: 'Link do perfil copiado.',
      publicProfileNotFound: 'Perfil não encontrado',
      publicProfileNotFoundDesc: 'Este @username não existe ou ainda não está ativo.',
      signInToViewProfile: 'Entre na sua conta para visualizar este perfil público.',
      backToApp: 'Voltar',
      friendsSingular: 'Amigo',
      friendsPlural: 'Amigos',
      friendsListTitle: 'Amigos',
      friendsListSearch: 'Buscar por nome ou @username...',
      friendsListEmpty: 'Você ainda não tem amigos adicionados.',
      friendsListEmptyOther: 'Este usuário ainda não possui amigos.',
      friendsListNoResults: 'Nenhum amigo encontrado com essa busca.',
      friendsListLoadMore: 'Carregar mais',
      friendsListLoadingMore: 'Carregando...',
      friendsListError: 'Não foi possível carregar a lista de amigos.',
      friendsListRetry: 'Tentar novamente',
      friendsListViewProfile: 'Ver perfil',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Preferências de idioma, aparência, privacidade e sessão.',
      preferencesSection: 'Preferências',
      interfaceLanguage: 'Idioma da interface',
      interfaceLanguageDesc: 'Define o idioma dos menus e controles da plataforma.',
      appearance: 'Aparência',
      appearanceDesc: 'Alterne entre Dark Mode e Light Mode com preferência salva.',
      darkLabel: 'Dark Mode',
      lightLabel: 'Light Mode',
      accountSection: 'Conta e segurança',
      accountEmail: 'E-mail privado',
      privacyNote: 'Seu e-mail fica isolado em um registro privado e nunca aparece no Discover.',
      messagePrivacyLabel: 'Quem pode iniciar conversa',
      messagePrivacyDesc: 'Controle se qualquer usuário ou apenas amigos podem iniciar um novo chat com você.',
      messagePrivacyEveryone: 'Todos',
      messagePrivacyFriends: 'Apenas amigos',
      showOnlineLabel: 'Mostrar status online',
      showOnlineDesc: 'Exibe um ponto verde quando você está ativo na Zunora.',
      communityGuidelines: 'Regras de convivência',
      guidelinesTitle: 'Regras de convivência e privacidade',
      guidelinesClose: 'Fechar',
      guidelinesItems: [
        'Trate pessoas de todas as culturas e níveis de inglês com respeito e paciência.',
        'Não envie spam, conteúdo ofensivo ou mensagens comerciais não solicitadas.',
        'Proteja seus dados pessoais: nunca compartilhe senhas ou documentos no chat.',
        'Use os controles de bloqueio sempre que precisar se proteger de abordagens indesejadas.',
      ],
      savedToast: 'Preferência atualizada.',
      sessionSection: 'Sessão',
      signOutDesc: 'Encerrar sua sessão atual neste dispositivo.',
    },
    levels: {
      A1: 'Beginner',
      A2: 'Elementary',
      B1: 'Intermediate',
      B2: 'Upper Intermediate',
      C1: 'Advanced',
      C2: 'Proficient',
    },
    helper: {
      buttonLabel: 'Helper',
      title: 'Helper',
      subtitle: 'Assistente de inglês na conversa',
      enabledLabel: 'Ativo',
      disabledTitle: 'Helper desativado',
      disabledDesc: 'Quando desativado, o Helper fica fora da experiência de chat.',
      enableButton: 'Ativar Helper',
      closeLabel: 'Fechar Helper',
      levelLabel: 'Nível de ajuda',
      levels: {
        basic: 'Básico',
        intermediate: 'Intermediário',
        advanced: 'Avançado',
      },
      learningModeLabel: 'Modo de aprendizado',
      learningModeHint: 'Ensina a montar sua resposta antes de entregar pronta',
      analyzeInHelper: 'Usar no Helper',
      tools: {
        translate: 'Traduzir',
        explain: 'Expressões',
        suggest: 'Sugerir',
        pt_to_en: 'PT → EN',
        correct: 'Corrigir',
        alternatives: 'Variações',
      },
      placeholders: {
        translate: 'Cole ou selecione uma mensagem recebida em inglês...',
        explain: 'Digite a gíria, expressão ou frase que deseja entender...',
        suggest: 'Cole a mensagem recebida para sugerir respostas...',
        pt_to_en: 'Escreva em português o que você quer dizer...',
        correct: 'Escreva sua frase em inglês para revisar...',
        alternatives: 'Digite a frase em inglês para ver formas mais naturais...',
      },
      actionHints: {
        translate: 'Tradução contextual natural e notas de expressões.',
        explain: 'Significado, contexto de uso, tom formal/informal e exemplo.',
        suggest: 'Até 3 respostas naturais ajustadas ao seu nível CEFR.',
        pt_to_en: 'Transforma sua ideia em português em inglês natural.',
        correct: 'Corrige somente sob demanda, explicando de forma simples.',
        alternatives: 'Outras formas naturais de dizer a mesma frase.',
      },
      inputLabel: 'Texto para analisar',
      useComposerText: 'Usar meu rascunho',
      runButton: 'Analisar',
      loading: 'Pensando na melhor explicação...',
      copy: 'Copiar',
      copied: 'Copiado',
      insert: 'Inserir',
      insertedToast: 'Texto inserido no campo de mensagem. Revise antes de enviar.',
      retry: 'Tentar novamente',
      clear: 'Limpar',
      contextBadge: 'Usa até 6 mensagens recentes de texto como contexto',
      encouragement:
        'Use o Helper quando precisar de ajuda, mas tente escrever suas próprias respostas sempre que possível. Aprender também faz parte de errar e tentar novamente.',
      labels: {
        translation: 'Tradução em contexto',
        contextMeaning: 'Sentido na conversa',
        notes: 'Expressões relevantes',
        meaning: 'Significado',
        usageContext: 'Contexto de uso',
        register: 'Registro',
        example: 'Exemplo simples',
        suggestionsTitle: 'Sugestões de resposta',
        englishVersion: 'Em inglês natural',
        alternativeVersion: 'Outra opção',
        original: 'Sua frase',
        corrected: 'Versão corrigida',
        alreadyCorrect: 'Sua frase já está correta e natural!',
        explanation: 'Explicação simples',
        moreNatural: 'Forma mais natural',
        alternativesTitle: 'Outras formas naturais',
        learningTitle: 'Guia para montar sua resposta',
        intent: 'Intenção da mensagem',
        tip: 'Dica',
        structure: 'Estrutura simples',
        vocabulary: 'Vocabulário útil',
        optionalExample: 'Exemplo de apoio',
      },
      errors: {
        emptyInput: 'Digite ou selecione uma mensagem primeiro.',
        missingKey: 'O Helper ainda não está configurado no servidor.',
        unauthorized: 'Sua sessão expirou. Faça login novamente.',
        rateLimited: 'Muitos pedidos seguidos. Aguarde um momento e tente novamente.',
        quotaExceeded: 'Limite temporário da IA atingido. Tente novamente em instantes.',
        generic: 'Não foi possível consultar o Helper agora. Tente novamente.',
      },
    },
  },
  en: {
    nav: {
      home: 'Home',
      conversation: 'Conversation',
      conversationShort: 'Chat',
      discover: 'Community',
      community: 'Community',
      reading: 'Reading',
      vocabulary: 'My Vocabulary',
      vocabularyShort: 'Vocab',
      profile: 'Profile',
      settings: 'Settings',
      signOut: 'Sign out',
      toggleTheme: 'Toggle theme',
      lightMode: 'Light Mode',
      darkMode: 'Dark Mode',
      menuOpen: 'Open menu',
      menuClose: 'Close menu',
      menuTitle: 'Navigation',
      drawerHome: 'Home',
      drawerLibrary: 'Library',
      drawerMyBooks: 'My Books',
      drawerVocabulary: 'Vocabulary',
      drawerConversations: 'Conversations',
      drawerDiscover: 'Meet People',
      drawerProfile: 'My Profile',
      drawerSettings: 'Settings',
      drawerSectionRead: 'Reading',
      drawerSectionConnect: 'Community',
      drawerSectionAccount: 'Account',
    },
    auth: {
      tagline: 'Read. Learn. Connect.',
      headline: 'Improve your English, one page at a time.',
      subtitle:
        'A platform where you learn English by reading books, discovering stories, building your vocabulary, and connecting with people.',
      pillarOneTitle: 'Reading & Vocabulary',
      pillarOneDesc: 'Real books from A1 to C2 with contextual translation, English pronunciation, and a personal word list.',
      pillarTwoTitle: 'Community & Chat',
      pillarTwoDesc: 'Meet people, make friends, and practice in real text and voice conversations.',
      pillarThreeTitle: 'Helper IA',
      pillarThreeDesc: 'On-demand support inside conversations to understand expressions and draft replies.',
      heroOverlayEyebrow: 'Zunora · A1 — C2 Library',
      heroOverlayTitle: 'Discover new stories in English and grow naturally.',
      continueWithGoogle: 'Continue with Google',
      signingIn: 'Signing in...',
      privacyNote: 'Your account and email remain private and protected.',
      errorPopupBlocked: 'Your browser blocked the sign-in window. Allow pop-ups and try again.',
      errorUnauthorizedDomain: 'This domain is not authorized in Firebase Authentication.',
      errorOperationNotAllowed: 'Google Sign-In is not enabled for this Firebase project.',
      errorInvalidApiKey: 'The Firebase public API key configuration is invalid for this site.',
      errorNetwork: 'Network error while connecting to authentication. Check your connection and try again.',
      errorGeneric: 'Unable to sign in right now. Please try again.',
      loadingSession: 'Loading your account...',
    },
    onboarding: {
      eyebrow: 'Getting started',
      title: 'Set up your reading profile',
      subtitle: 'Your English level helps recommend the right books and stories — and connect with learners in Community.',
      stepOf: 'Initial profile',
      displayNameLabel: 'Name or nickname',
      displayNamePlaceholder: 'How should others call you?',
      countryLabel: 'Country',
      nativeLanguageLabel: 'Native language',
      selectOption: 'Select',
      englishLevelLabel: 'English level',
      interestsLabel: 'Conversation interests',
      interestsHint: 'Choose up to 10 topics.',
      bioLabel: 'About you',
      bioPlaceholder: 'Share a bit about your hobbies or why you are learning English...',
      goalsLabel: 'Learning goals',
      goalsPlaceholder: 'E.g. speak confidently while traveling and working.',
      patientLabel: 'I am learning English and prefer patient conversations',
      patientDesc: 'Signals to future chat partners that you appreciate a welcoming pace.',
      completeButton: 'Save and continue',
      saving: 'Saving...',
      errorDisplayName: 'Enter a name or nickname with at least 2 characters.',
    },
    home: {
      title: 'Home',
      overviewLabel: 'Read. Learn. Connect.',
      recentConversationsTitle: 'Recent conversations',
      recentConversationsEmpty: 'No conversations started yet.',
      recentConversationsHint: 'Meet fellow readers in Community to start a conversation.',
      suggestionsTitle: 'People in Community',
      suggestionsEmpty: 'No other public profiles registered yet.',
      suggestionsHint: 'As new readers complete their profiles, they will appear here.',
      readingActivityTitle: 'Your reading progress',
      readingActivityEmpty: 'Open a book in the library to track chapters, progress, and saved words.',
      articlesLabel: 'Texts read',
      minutesLabel: 'Minutes',
      savedWordsLabel: 'Saved words',
      yourProfileLabel: 'Current level',
      noCountry: 'Country not set',
      patientActive: 'Patient conversations',
      availabilityOpen: 'Open',
      availabilityBusy: 'Busy',
      availabilityAway: 'Away',
      audioPreview: 'Voice message',
      deletedPreview: 'Message deleted',
      onlineLabel: 'Online',
      youPrefix: 'You',
      tagline: 'Read. Learn. Connect.',
      heroTitle: 'Discover new stories in English.',
      heroSubtitle: 'Read more, learn more, and build your vocabulary at your own pace — then connect with people whenever you want to practice.',
      exploreLibrary: 'Explore library',
      continueReadingTitle: 'Continue reading',
      resumeBook: 'Continue reading',
      startReadingCta: 'Start reading',
      progressTitle: 'Reading progress',
      booksInProgress: 'In progress',
      booksCompleted: 'Completed',
      favoritesLabel: 'Favorites',
      catalogSizeLabel: 'Books in catalog',
      recommendedTitle: 'Recommended for your level',
      popularTitle: 'Popular classics',
      newPicksTitle: 'New picks to discover',
      vocabularyTitle: 'My Vocabulary',
      vocabularyEmpty: 'Click any word while reading to translate it, hear pronunciation, and save it here.',
      viewVocabulary: 'View vocabulary',
      openLibrary: 'Open library',
      openCommunity: 'Open Community',
      openConversations: 'Open conversations',
      communityTitle: 'Community',
      helperNote: 'Need help while chatting? Helper IA is built right into every conversation.',
      exploreAll: 'View all',
    },
    conversation: {
      title: 'Conversation',
      searchPlaceholder: 'Search conversations...',
      chatsEmpty: 'No conversations yet.',
      chatsEmptyHint: 'Open Discover to meet learners and start chatting.',
      selectPromptTitle: 'Select a conversation',
      selectPromptDesc: 'Pick someone from the list to read and reply in real time.',
      online: 'Online',
      offline: 'Offline',
      inputPlaceholder: 'Write a message...',
      sendLabel: 'Send',
      audioPreview: 'Voice message',
      deletedPreview: 'Message deleted',
      legacyImageRemoved: 'Image sharing disabled',
      backLabel: 'Back',
      viewProfile: 'View profile',
      youPrefix: 'You',
      noMessagesYet: 'Conversation open',
      startHelloHint: 'Say hi, record a voice message, or tap a quick reply below.',
      quickReplies: [
        'Hi! Nice to meet you.',
        'How is your day going?',
        'Where are you from?',
        'Could you repeat that more slowly?',
      ],
      blockedNotice: 'You blocked this user. Unblock to send messages again.',
      blockUser: 'Block',
      unblockUser: 'Unblock',
      loadOlder: 'Load earlier messages',
      loadingOlder: 'Loading...',
      newMessagesPill: 'New messages',
      friendsOnlyError: 'This user only accepts new chats from friends.',
      expandChat: 'Expand chat',
      collapseChat: 'Restore chat size',
      messageOptions: 'Message options',
      deleteForMe: 'Delete for me',
      deleteForEveryone: 'Delete for everyone',
      messageDeletedNotice: 'This message was deleted',
      confirmDeleteTitle: 'Delete message?',
      confirmDeleteMeDesc: 'This message will only be removed from your view.',
      confirmDeleteEveryoneDesc: 'The message content (including audio if attached) will be permanently removed for all participants.',
      confirmDeleteButton: 'Delete',
      cancelButton: 'Cancel',
      deletedToast: 'Message deleted.',
      recordAudioLabel: 'Record voice message',
      recordingLabel: 'Recording',
      cancelRecording: 'Cancel recording',
      stopRecording: 'Stop and preview',
      sendAudioLabel: 'Send audio',
      previewAudioLabel: 'Audio preview',
      playAudioLabel: 'Play audio',
      pauseAudioLabel: 'Pause audio',
      audioLoading: 'Loading audio...',
      audioUnavailable: 'Audio unavailable',
      micDeniedError: 'Microphone access was denied. Enable it in your browser settings to record voice messages.',
      micUnsupportedError: 'Voice recording is not supported on this device or browser.',
      audioTooLargeError: 'The audio clip exceeds the maximum allowed size.',
      audioSendError: 'Could not send audio right now.',
      retrySend: 'Retry',
      maxDurationNote: 'Max 2:00',
      voiceMessageLabel: 'Voice message',
    },
    discover: {
      title: 'Community',
      subtitle: 'Meet fellow readers, make friends, and practice English through real conversations.',
      recommendedTitle: 'Recommended for you',
      allPeopleTitle: 'People in the community',
      incomingTitle: 'Incoming requests',
      friendsTitle: 'Your friends',
      filterCountry: 'Country',
      filterNative: 'Native language',
      filterLevel: 'Level',
      filterInterest: 'Interest',
      filterAvailability: 'Availability',
      allCountries: 'All',
      allLanguages: 'All',
      allLevels: 'All',
      allInterests: 'All',
      allAvailability: 'All',
      clearFilters: 'Clear filters',
      emptyDirectoryTitle: 'No other users registered yet',
      emptyDirectoryDesc:
        'When new learners sign up and complete their profiles, they will automatically appear here to connect and practice English.',
      emptyFilteredTitle: 'No one matches those filters',
      emptyFilteredDesc: 'Try clearing a filter to see more learners.',
      speaksLabel: 'Native language',
      levelLabel: 'English',
      patientBadge: 'Patient conversations',
      noInterestsYet: 'No interests added yet',
      noCountry: 'Country not set',
      noBio: 'No bio added yet.',
      viewProfile: 'View profile',
      addFriend: 'Add friend',
      requestSent: 'Request sent',
      accept: 'Accept',
      decline: 'Decline',
      friendsBadge: 'Friends',
      startChat: 'Chat',
      removeFriend: 'Remove friend',
      cancelRequest: 'Cancel request',
      blockUser: 'Block',
      online: 'Online',
      sharedLabel: 'in common',
      close: 'Close',
      requestSentToast: 'Friend request sent.',
      requestAcceptedToast: 'You are now friends.',
      blockedToast: 'User blocked.',
      tabExplore: 'Explore',
      tabFriends: 'Friends',
      tabRequests: 'Requests',
      searchPlaceholder: 'Search by name or @username...',
      outgoingTitle: 'Sent requests',
      noIncoming: 'No incoming friend requests right now.',
      noOutgoing: 'No pending sent requests.',
      friendsEmptyTitle: 'No friends yet',
      friendsEmptyDesc: 'Send friend requests in Explore to build your international circle.',
      friendsOnlyHint: 'Only friends can start a chat',
      requestCancelledToast: 'Request cancelled.',
      friendRemovedToast: 'Friend removed.',
      alreadyPendingError: 'A pending friend request already exists between you.',
      alreadyFriendsError: 'You are already friends.',
      cannotAddSelfError: 'You cannot add yourself.',
      actionPermissionError: 'Action blocked by privacy or permission rules.',
    },
    reading: {
      title: 'Reading',
      subtitle: 'Comfortable reading and vocabulary in context from A1 to C2.',
      levelsHeading: 'CEFR levels',
      libraryHeading: 'Copyright policy',
      libraryEmptyTitle: 'Library ready to read',
      libraryEmptyDesc:
        'Real public-domain works from A1 to C2 with verified covers, contextual translation, and synced progress.',
      smartReaderTitle: 'Contextual lookup',
      smartReaderDesc: 'Click any word to view translation, contextual meaning, English pronunciation, and examples.',
      vocabTitle: 'Saved vocabulary',
      vocabDesc: 'Keep useful expressions while reading and continue where you left off.',
      copyrightNote: 'Public-domain works via Project Gutenberg with verified historic covers.',
      phase4Tag: 'Active',
      levelDescs: {
        A1: { name: 'Beginner', desc: 'Short sentences, essential vocabulary, and simple everyday stories.' },
        A2: { name: 'Elementary', desc: 'Practical dialogues, travel notes, and approachable short reads.' },
        B1: { name: 'Intermediate', desc: 'Cultural articles, real stories, and smoother everyday prose.' },
        B2: { name: 'Upper Intermediate', desc: 'Essays, technology, and global topics with natural phrasing.' },
        C1: { name: 'Advanced', desc: 'In-depth reading featuring idioms and nuanced expression.' },
        C2: { name: 'Proficient', desc: 'Complex literature and commentary at near-native depth.' },
      },
    },
    profile: {
      title: 'Profile',
      subtitle: 'Your public card in the community and platform progress.',
      personalSection: 'Edit profile',
      changePhoto: 'Change profile photo',
      removePhoto: 'Remove photo',
      photoHint: 'JPG, PNG, or WebP up to 10 MB. Automatically compressed.',
      cropTitle: 'Adjust profile photo',
      cropHint: 'Drag to center and use the slider below to zoom.',
      cropCancel: 'Cancel',
      cropSave: 'Save photo',
      cropSaving: 'Saving...',
      photoSavedToast: 'Profile photo updated.',
      photoRemovedToast: 'Profile photo removed.',
      photoErrorType: 'Choose a JPG, PNG, or WebP image.',
      photoErrorSize: 'Image must be 10 MB or smaller.',
      photoErrorSave: 'Could not save photo right now.',
      displayName: 'Name or nickname',
      country: 'Country',
      nativeLanguage: 'Native language',
      englishLevel: 'English level',
      availability: 'Availability',
      availabilityOptions: {
        open: 'Open to chat',
        busy: 'Busy right now',
        away: 'Away',
      },
      interests: 'Interests',
      interestsCount: 'selected',
      addCustomInterest: 'Add interest',
      addButton: 'Add',
      bio: 'Short bio',
      bioPlaceholder: 'Tell others a bit about yourself...',
      learningGoals: 'Learning goals',
      learningGoalsPlaceholder: 'What do you hope to achieve on Zunora?',
      patientConversations: 'Prefer patient conversations',
      patientConversationsDesc: 'Shows you are actively learning and appreciate clear, supportive messages.',
      saveChanges: 'Save changes',
      saving: 'Saving...',
      savedSuccess: 'Profile updated.',
      saveError: 'Unable to save profile. Check the fields and try again.',
      editButton: 'Edit profile',
      cancelEdit: 'Cancel',
      progressSection: 'Progress',
      conversationsStarted: 'Conversations started',
      articlesRead: 'Texts read',
      readingMinutes: 'Reading minutes',
      savedWords: 'Saved words',
      historyEmpty: 'Your reading history will appear here once you start a book in Reading.',
      memberSince: 'Member since',
      friendsCount: 'Friends',
      usernameLabel: 'Username (@)',
      usernamePlaceholder: 'e.g. williamoliveira',
      usernameHint: '3 to 20 characters: letters, numbers, and underscore (_). No spaces.',
      usernameAvailable: 'Available!',
      usernameTaken: 'This username is already taken.',
      usernameChecking: 'Checking availability...',
      usernameInvalidLength: 'Use between 3 and 20 characters.',
      usernameInvalidChars: 'Use only letters, numbers, and underscore (_), no spaces.',
      usernameInvalidUnderscores: 'Username cannot contain only underscores.',
      usernameNotSet: 'Set your @username',
      usernameSavedToast: 'Username updated.',
      copyLink: 'Copy link',
      linkCopiedToast: 'Profile link copied.',
      publicProfileNotFound: 'Profile not found',
      publicProfileNotFoundDesc: 'This @username does not exist or is not active yet.',
      signInToViewProfile: 'Sign in to view this public profile.',
      backToApp: 'Back',
      friendsSingular: 'Friend',
      friendsPlural: 'Friends',
      friendsListTitle: 'Friends',
      friendsListSearch: 'Search by name or @username...',
      friendsListEmpty: 'You have not added any friends yet.',
      friendsListEmptyOther: 'This user has no friends yet.',
      friendsListNoResults: 'No friends match your search.',
      friendsListLoadMore: 'Load more',
      friendsListLoadingMore: 'Loading...',
      friendsListError: 'Could not load the friends list.',
      friendsListRetry: 'Try again',
      friendsListViewProfile: 'View profile',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Language, appearance, privacy, and session preferences.',
      preferencesSection: 'Preferences',
      interfaceLanguage: 'Interface language',
      interfaceLanguageDesc: 'Choose the language used across menus and controls.',
      appearance: 'Appearance',
      appearanceDesc: 'Switch between Dark Mode and Light Mode with saved preference.',
      darkLabel: 'Dark Mode',
      lightLabel: 'Light Mode',
      accountSection: 'Account & safety',
      accountEmail: 'Private email',
      privacyNote: 'Your email is stored in a private record and never shown in Discover.',
      messagePrivacyLabel: 'Who can start a chat',
      messagePrivacyDesc: 'Control whether anyone or only accepted friends can start a new chat with you.',
      messagePrivacyEveryone: 'Everyone',
      messagePrivacyFriends: 'Friends only',
      showOnlineLabel: 'Show online status',
      showOnlineDesc: 'Display a green indicator when you are active on Zunora.',
      communityGuidelines: 'Community guidelines',
      guidelinesTitle: 'Community guidelines & privacy',
      guidelinesClose: 'Close',
      guidelinesItems: [
        'Treat learners from every culture and English level with respect and patience.',
        'Do not send spam, abusive language, or unsolicited promotional messages.',
        'Protect personal details: never share passwords or sensitive documents in chat.',
        'Use block controls whenever you need to stop unwanted messages.',
      ],
      savedToast: 'Preference updated.',
      sessionSection: 'Session',
      signOutDesc: 'Sign out of your current session on this device.',
    },
    levels: {
      A1: 'Beginner',
      A2: 'Elementary',
      B1: 'Intermediate',
      B2: 'Upper Intermediate',
      C1: 'Advanced',
      C2: 'Proficient',
    },
    helper: {
      buttonLabel: 'Helper',
      title: 'Helper',
      subtitle: 'In-chat English assistant',
      enabledLabel: 'Active',
      disabledTitle: 'Helper is turned off',
      disabledDesc: 'When disabled, Helper stays completely out of your chat experience.',
      enableButton: 'Enable Helper',
      closeLabel: 'Close Helper',
      levelLabel: 'Help level',
      levels: {
        basic: 'Basic',
        intermediate: 'Intermediate',
        advanced: 'Advanced',
      },
      learningModeLabel: 'Learning mode',
      learningModeHint: 'Coaches you to build your own reply first',
      analyzeInHelper: 'Analyze in Helper',
      tools: {
        translate: 'Translate',
        explain: 'Expressions',
        suggest: 'Suggest',
        pt_to_en: 'PT → EN',
        correct: 'Correct',
        alternatives: 'Alternatives',
      },
      placeholders: {
        translate: 'Paste or select a received English message...',
        explain: 'Type the slang, idiom, or phrase you want explained...',
        suggest: 'Paste the received message to suggest replies...',
        pt_to_en: 'Write in Portuguese what you want to say...',
        correct: 'Write your English sentence to review...',
        alternatives: 'Type an English phrase for more natural options...',
      },
      actionHints: {
        translate: 'Contextual natural translation and expression notes.',
        explain: 'Meaning, usage context, formal vs. informal tone, and example.',
        suggest: 'Up to 3 natural replies adapted to your CEFR level.',
        pt_to_en: 'Turns what you want to say in Portuguese into natural English.',
        correct: 'Reviews on demand only with simple explanations.',
        alternatives: 'Other natural ways to express the same phrase.',
      },
      inputLabel: 'Text to analyze',
      useComposerText: 'Use my draft',
      runButton: 'Analyze',
      loading: 'Preparing the best explanation...',
      copy: 'Copy',
      copied: 'Copied',
      insert: 'Insert',
      insertedToast: 'Inserted into the message box. Review before sending.',
      retry: 'Try again',
      clear: 'Clear',
      contextBadge: 'Uses up to 6 recent text messages as context',
      encouragement:
        'Use Helper when you need support, but try writing your own replies whenever you can. Making mistakes and trying again is part of learning.',
      labels: {
        translation: 'Contextual translation',
        contextMeaning: 'Meaning in context',
        notes: 'Useful expressions',
        meaning: 'Meaning',
        usageContext: 'Usage context',
        register: 'Register',
        example: 'Simple example',
        suggestionsTitle: 'Suggested replies',
        englishVersion: 'Natural English',
        alternativeVersion: 'Another option',
        original: 'Your sentence',
        corrected: 'Corrected version',
        alreadyCorrect: 'Your sentence is already correct and natural!',
        explanation: 'Simple explanation',
        moreNatural: 'More natural way',
        alternativesTitle: 'Natural alternatives',
        learningTitle: 'Build your own reply',
        intent: 'Message intent',
        tip: 'Tip',
        structure: 'Simple structure',
        vocabulary: 'Useful vocabulary',
        optionalExample: 'Support example',
      },
      errors: {
        emptyInput: 'Type or select a message first.',
        missingKey: 'Helper is not configured on the server yet.',
        unauthorized: 'Your session expired. Please sign in again.',
        rateLimited: 'Too many requests in a row. Wait a moment and try again.',
        quotaExceeded: 'Temporary AI usage limit reached. Please retry shortly.',
        generic: 'Could not reach Helper right now. Please try again.',
      },
    },
  },
  es: {
    nav: {
      home: 'Inicio',
      conversation: 'Conversation',
      conversationShort: 'Chat',
      discover: 'Community',
      community: 'Community',
      reading: 'Reading',
      vocabulary: 'My Vocabulary',
      vocabularyShort: 'Vocab',
      profile: 'Profile',
      settings: 'Settings',
      signOut: 'Salir',
      toggleTheme: 'Cambiar tema',
      lightMode: 'Light Mode',
      darkMode: 'Dark Mode',
      menuOpen: 'Abrir menú',
      menuClose: 'Cerrar menú',
      menuTitle: 'Navegación',
      drawerHome: 'Inicio',
      drawerLibrary: 'Biblioteca',
      drawerMyBooks: 'Mis libros',
      drawerVocabulary: 'Vocabulario',
      drawerConversations: 'Conversaciones',
      drawerDiscover: 'Conocer personas',
      drawerProfile: 'Mi perfil',
      drawerSettings: 'Configuración',
      drawerSectionRead: 'Lectura',
      drawerSectionConnect: 'Comunidad',
      drawerSectionAccount: 'Cuenta',
    },
    auth: {
      tagline: 'Read. Learn. Connect.',
      headline: 'Aprende inglés una página a la vez.',
      subtitle:
        'Una plataforma donde aprendes inglés leyendo libros, descubriendo historias, ampliando tu vocabulario y conectando con personas.',
      pillarOneTitle: 'Lectura y Vocabulario',
      pillarOneDesc: 'Libros reales de A1 a C2 con traducción contextual, pronunciación en inglés y lista personal de palabras.',
      pillarTwoTitle: 'Comunidad y Chat',
      pillarTwoDesc: 'Conoce personas, haz amigos y practica en conversaciones reales de texto y voz.',
      pillarThreeTitle: 'Helper IA',
      pillarThreeDesc: 'Apoyo bajo demanda dentro de las conversaciones para entender expresiones y redactar respuestas.',
      heroOverlayEyebrow: 'Zunora · Biblioteca A1 — C2',
      heroOverlayTitle: 'Descubre nuevas historias en inglés y avanza de forma natural.',
      continueWithGoogle: 'Continuar con Google',
      signingIn: 'Conectando...',
      privacyNote: 'Tu cuenta y correo permanecen privados y protegidos.',
      errorPopupBlocked: 'El navegador bloqueó la ventana de inicio de sesión. Permite ventanas emergentes e inténtalo de nuevo.',
      errorUnauthorizedDomain: 'Este dominio no está autorizado en Firebase Authentication.',
      errorOperationNotAllowed: 'El inicio de sesión con Google no está habilitado en este proyecto de Firebase.',
      errorInvalidApiKey: 'La configuración de la clave pública de Firebase no es válida para este sitio.',
      errorNetwork: 'Error de red al conectar con autenticación. Revisa tu conexión e inténtalo de nuevo.',
      errorGeneric: 'No fue posible iniciar sesión ahora. Inténtalo nuevamente.',
      loadingSession: 'Cargando tu cuenta...',
    },
    onboarding: {
      eyebrow: 'Primeros pasos',
      title: 'Configura tu perfil de lectura',
      subtitle: 'Tu nivel de inglés ayuda a recomendar libros e historias ideales — y a conocer personas en Community.',
      stepOf: 'Perfil inicial',
      displayNameLabel: 'Nombre o apodo',
      displayNamePlaceholder: '¿Cómo te gustaría que te llamen?',
      countryLabel: 'País',
      nativeLanguageLabel: 'Idioma nativo',
      selectOption: 'Seleccionar',
      englishLevelLabel: 'Nivel de inglés',
      interestsLabel: 'Intereses para conversar',
      interestsHint: 'Elige hasta 10 temas.',
      bioLabel: 'Sobre ti',
      bioPlaceholder: 'Cuenta un poco sobre tus pasatiempos o por qué aprendes inglés...',
      goalsLabel: 'Objetivos de aprendizaje',
      goalsPlaceholder: 'Ej.: hablar con confianza en viajes y trabajo.',
      patientLabel: 'Estoy aprendiendo inglés y prefiero conversaciones pacientes',
      patientDesc: 'Indica a tus futuros compañeros que valoras un ritmo amable y claro.',
      completeButton: 'Guardar y continuar',
      saving: 'Guardando...',
      errorDisplayName: 'Escribe un nombre o apodo de al menos 2 caracteres.',
    },
    home: {
      title: 'Home',
      overviewLabel: 'Read. Learn. Connect.',
      recentConversationsTitle: 'Conversaciones recientes',
      recentConversationsEmpty: 'Aún no hay conversaciones iniciadas.',
      recentConversationsHint: 'Conoce a otros lectores en Community para iniciar una conversación.',
      suggestionsTitle: 'Personas en Community',
      suggestionsEmpty: 'Todavía no hay otros perfiles públicos registrados.',
      suggestionsHint: 'Cuando nuevos lectores completen su perfil, aparecerán aquí.',
      readingActivityTitle: 'Tu progreso de lectura',
      readingActivityEmpty: 'Abre un libro en la biblioteca para seguir capítulos, progreso y palabras guardadas.',
      articlesLabel: 'Textos leídos',
      minutesLabel: 'Minutos',
      savedWordsLabel: 'Palabras guardadas',
      yourProfileLabel: 'Nivel actual',
      noCountry: 'País no definido',
      patientActive: 'Conversaciones pacientes',
      availabilityOpen: 'Disponible',
      availabilityBusy: 'Ocupado',
      availabilityAway: 'Ausente',
      audioPreview: 'Audio',
      deletedPreview: 'Mensaje eliminado',
      onlineLabel: 'Online',
      youPrefix: 'Tú',
      tagline: 'Read. Learn. Connect.',
      heroTitle: 'Descubre nuevas historias en inglés.',
      heroSubtitle: 'Lee más, aprende más y amplía tu vocabulario a tu ritmo — y conecta con personas cuando quieras practicar.',
      exploreLibrary: 'Explorar biblioteca',
      continueReadingTitle: 'Continuar lectura',
      resumeBook: 'Continuar leyendo',
      startReadingCta: 'Empezar a leer',
      progressTitle: 'Tu evolución en lectura',
      booksInProgress: 'En lectura',
      booksCompleted: 'Completados',
      favoritesLabel: 'Favoritos',
      catalogSizeLabel: 'Libros en catálogo',
      recommendedTitle: 'Recomendados para tu nivel',
      popularTitle: 'Clásicos populares',
      newPicksTitle: 'Novedades para descubrir',
      vocabularyTitle: 'Mi Vocabulario',
      vocabularyEmpty: 'Pulsa cualquier palabra al leer para traducirla, escuchar su pronunciación y guardarla aquí.',
      viewVocabulary: 'Ver vocabulario',
      openLibrary: 'Ver biblioteca',
      openCommunity: 'Ver Community',
      openConversations: 'Abrir conversaciones',
      communityTitle: 'Community',
      helperNote: '¿Necesitas ayuda al chatear? Helper IA está disponible dentro de cada conversación.',
      exploreAll: 'Ver todos',
    },
    conversation: {
      title: 'Conversation',
      searchPlaceholder: 'Buscar conversaciones...',
      chatsEmpty: 'Todavía no hay conversaciones.',
      chatsEmptyHint: 'Abre Discover para conocer personas y empezar a conversar.',
      selectPromptTitle: 'Selecciona una conversación',
      selectPromptDesc: 'Elige a alguien de la lista para leer y responder en tiempo real.',
      online: 'Online',
      offline: 'Offline',
      inputPlaceholder: 'Escribe un mensaje...',
      sendLabel: 'Enviar',
      audioPreview: 'Mensaje de voz',
      deletedPreview: 'Mensaje eliminado',
      legacyImageRemoved: 'Envío de imágenes desactivado',
      backLabel: 'Volver',
      viewProfile: 'Ver perfil',
      youPrefix: 'Tú',
      noMessagesYet: 'Conversación abierta',
      startHelloHint: 'Saluda, graba un audio o usa una respuesta rápida abajo.',
      quickReplies: [
        'Hi! Nice to meet you.',
        'How is your day going?',
        'Where are you from?',
        'Could you repeat that more slowly?',
      ],
      blockedNotice: 'Bloqueaste a este usuario. Desbloquéalo para enviar mensajes.',
      blockUser: 'Bloquear',
      unblockUser: 'Desbloquear',
      loadOlder: 'Cargar mensajes anteriores',
      loadingOlder: 'Cargando...',
      newMessagesPill: 'Nuevos mensajes',
      friendsOnlyError: 'Este usuario solo acepta chats nuevos de amigos.',
      expandChat: 'Expandir conversación',
      collapseChat: 'Reducir conversación',
      messageOptions: 'Opciones del mensaje',
      deleteForMe: 'Eliminar para mí',
      deleteForEveryone: 'Eliminar para todos',
      messageDeletedNotice: 'Este mensaje fue eliminado',
      confirmDeleteTitle: '¿Eliminar mensaje?',
      confirmDeleteMeDesc: 'El mensaje solo desaparecerá de tu vista.',
      confirmDeleteEveryoneDesc: 'El contenido (incluido el audio si lo hay) se eliminará permanentemente para todos los participantes.',
      confirmDeleteButton: 'Eliminar',
      cancelButton: 'Cancelar',
      deletedToast: 'Mensaje eliminado.',
      recordAudioLabel: 'Grabar mensaje de voz',
      recordingLabel: 'Grabando',
      cancelRecording: 'Cancelar grabación',
      stopRecording: 'Detener y escuchar',
      sendAudioLabel: 'Enviar audio',
      previewAudioLabel: 'Vista previa del audio',
      playAudioLabel: 'Reproducir audio',
      pauseAudioLabel: 'Pausar audio',
      audioLoading: 'Cargando audio...',
      audioUnavailable: 'Audio no disponible',
      micDeniedError: 'Permiso del micrófono denegado. Habilítalo en la configuración del navegador para grabar.',
      micUnsupportedError: 'Tu navegador o dispositivo no admite grabación de audio.',
      audioTooLargeError: 'El audio supera el límite de tamaño permitido.',
      audioSendError: 'No se pudo enviar el audio ahora.',
      retrySend: 'Reintentar',
      maxDurationNote: 'Máx. 2:00',
      voiceMessageLabel: 'Mensaje de voz',
    },
    discover: {
      title: 'Community',
      subtitle: 'Conoce a otros lectores, haz amigos y practica inglés en conversaciones reales.',
      recommendedTitle: 'Recomendados para ti',
      allPeopleTitle: 'Personas en la comunidad',
      incomingTitle: 'Solicitudes recibidas',
      friendsTitle: 'Tus amigos',
      filterCountry: 'País',
      filterNative: 'Idioma nativo',
      filterLevel: 'Nivel',
      filterInterest: 'Interés',
      filterAvailability: 'Disponibilidad',
      allCountries: 'Todos',
      allLanguages: 'Todos',
      allLevels: 'Todos',
      allInterests: 'Todos',
      allAvailability: 'Todas',
      clearFilters: 'Limpiar filtros',
      emptyDirectoryTitle: 'Todavía no hay otros usuarios registrados',
      emptyDirectoryDesc:
        'Cuando nuevas personas se registren y completen su perfil, aparecerán aquí automáticamente.',
      emptyFilteredTitle: 'Nadie coincide con esos filtros',
      emptyFilteredDesc: 'Prueba quitar algún filtro para ver más personas.',
      speaksLabel: 'Idioma nativo',
      levelLabel: 'Inglés',
      patientBadge: 'Conversaciones pacientes',
      noInterestsYet: 'Sin intereses agregados',
      noCountry: 'País no definido',
      noBio: 'Sin biografía agregada.',
      viewProfile: 'Ver perfil',
      addFriend: 'Agregar amigo',
      requestSent: 'Solicitud enviada',
      accept: 'Aceptar',
      decline: 'Rechazar',
      friendsBadge: 'Amigos',
      startChat: 'Conversar',
      removeFriend: 'Eliminar amigo',
      cancelRequest: 'Cancelar solicitud',
      blockUser: 'Bloquear',
      online: 'Online',
      sharedLabel: 'en común',
      close: 'Cerrar',
      requestSentToast: 'Solicitud de amistad enviada.',
      requestAcceptedToast: 'Ahora son amigos.',
      blockedToast: 'Usuario bloqueado.',
      tabExplore: 'Explorar',
      tabFriends: 'Amigos',
      tabRequests: 'Solicitudes',
      searchPlaceholder: 'Buscar por nombre o @username...',
      outgoingTitle: 'Solicitudes enviadas',
      noIncoming: 'No tienes solicitudes recibidas ahora.',
      noOutgoing: 'No tienes solicitudes enviadas pendientes.',
      friendsEmptyTitle: 'Aún no tienes amigos',
      friendsEmptyDesc: 'Envía solicitudes en Explorar para crear tu red internacional.',
      friendsOnlyHint: 'Solo amigos pueden iniciar un chat',
      requestCancelledToast: 'Solicitud cancelada.',
      friendRemovedToast: 'Amigo eliminado.',
      alreadyPendingError: 'Ya existe una solicitud pendiente entre ustedes.',
      alreadyFriendsError: 'Ya son amigos.',
      cannotAddSelfError: 'No puedes agregarte a ti mismo.',
      actionPermissionError: 'Acción bloqueada por las reglas de privacidad o permisos.',
    },
    reading: {
      title: 'Reading',
      subtitle: 'Lectura cómoda y vocabulario en contexto de A1 a C2.',
      levelsHeading: 'Niveles MCER',
      libraryHeading: 'Derechos de autor',
      libraryEmptyTitle: 'Biblioteca lista para leer',
      libraryEmptyDesc:
        'Obras reales de dominio público de A1 a C2 con portadas verificadas, traducción contextual y progreso sincronizado.',
      smartReaderTitle: 'Consulta contextual',
      smartReaderDesc: 'Pulsa cualquier palabra para ver traducción, significado en contexto, pronunciación en inglés y ejemplos.',
      vocabTitle: 'Vocabulario guardado',
      vocabDesc: 'Guarda expresiones útiles mientras lees y continúa donde lo dejaste.',
      copyrightNote: 'Obras de dominio público vía Project Gutenberg con portadas históricas verificadas.',
      phase4Tag: 'Activo',
      levelDescs: {
        A1: { name: 'Beginner', desc: 'Frases cortas, vocabulario esencial e historias sencillas.' },
        A2: { name: 'Elementary', desc: 'Diálogos prácticos, viajes y lecturas breves.' },
        B1: { name: 'Intermediate', desc: 'Artículos culturales, relatos reales y prosa más fluida.' },
        B2: { name: 'Upper Intermediate', desc: 'Ensayos, tecnología y temas globales naturales.' },
        C1: { name: 'Advanced', desc: 'Lecturas profundas con modismos y matices.' },
        C2: { name: 'Proficient', desc: 'Literatura compleja y análisis en inglés nativo.' },
      },
    },
    profile: {
      title: 'Profile',
      subtitle: 'Tu tarjeta pública en la comunidad y tu progreso en la plataforma.',
      personalSection: 'Editar perfil',
      changePhoto: 'Cambiar foto de perfil',
      removePhoto: 'Eliminar foto',
      photoHint: 'JPG, PNG o WebP hasta 10 MB. Comprimida automáticamente.',
      cropTitle: 'Ajustar foto de perfil',
      cropHint: 'Arrastra para centrar y usa el control inferior para hacer zoom.',
      cropCancel: 'Cancelar',
      cropSave: 'Guardar foto',
      cropSaving: 'Guardando...',
      photoSavedToast: 'Foto de perfil actualizada.',
      photoRemovedToast: 'Foto de perfil eliminada.',
      photoErrorType: 'Elige una imagen JPG, PNG o WebP.',
      photoErrorSize: 'La imagen debe pesar máximo 10 MB.',
      photoErrorSave: 'No se pudo guardar la foto.',
      displayName: 'Nombre o apodo',
      country: 'País',
      nativeLanguage: 'Idioma nativo',
      englishLevel: 'Nivel de inglés',
      availability: 'Disponibilidad',
      availabilityOptions: {
        open: 'Disponible para conversar',
        busy: 'Ocupado ahora',
        away: 'Ausente',
      },
      interests: 'Intereses',
      interestsCount: 'seleccionados',
      addCustomInterest: 'Agregar interés',
      addButton: 'Agregar',
      bio: 'Biografía corta',
      bioPlaceholder: 'Cuenta un poco sobre ti...',
      learningGoals: 'Objetivos de aprendizaje',
      learningGoalsPlaceholder: '¿Qué esperas lograr practicando en Zunora?',
      patientConversations: 'Preferir conversaciones pacientes',
      patientConversationsDesc: 'Muestra que estás aprendiendo y valoras mensajes claros y amables.',
      saveChanges: 'Guardar cambios',
      saving: 'Guardando...',
      savedSuccess: 'Perfil actualizado.',
      saveError: 'No se pudo guardar el perfil. Revisa los campos e inténtalo de nuevo.',
      editButton: 'Editar perfil',
      cancelEdit: 'Cancelar',
      progressSection: 'Progreso',
      conversationsStarted: 'Conversaciones iniciadas',
      articlesRead: 'Textos leídos',
      readingMinutes: 'Minutos de lectura',
      savedWords: 'Palabras guardadas',
      historyEmpty: 'Tu historial de lectura aparecerá aquí cuando empieces un libro en Reading.',
      memberSince: 'Miembro desde',
      friendsCount: 'Amigos',
      usernameLabel: 'Username (@)',
      usernamePlaceholder: 'ej.: williamoliveira',
      usernameHint: '3 a 20 caracteres: letras, números y guion bajo (_). Sin espacios.',
      usernameAvailable: '¡Disponible!',
      usernameTaken: 'Este username ya está en uso.',
      usernameChecking: 'Verificando disponibilidad...',
      usernameInvalidLength: 'Usa entre 3 y 20 caracteres.',
      usernameInvalidChars: 'Usa solo letras, números y guion bajo (_), sin espacios.',
      usernameInvalidUnderscores: 'El username no puede tener solo guiones bajos.',
      usernameNotSet: 'Define tu @username',
      usernameSavedToast: 'Username actualizado.',
      copyLink: 'Copiar enlace',
      linkCopiedToast: 'Enlace del perfil copiado.',
      publicProfileNotFound: 'Perfil no encontrado',
      publicProfileNotFoundDesc: 'Este @username no existe o aún no está activo.',
      signInToViewProfile: 'Inicia sesión para ver este perfil público.',
      backToApp: 'Volver',
      friendsSingular: 'Amigo',
      friendsPlural: 'Amigos',
      friendsListTitle: 'Amigos',
      friendsListSearch: 'Buscar por nombre o @username...',
      friendsListEmpty: 'Aún no tienes amigos agregados.',
      friendsListEmptyOther: 'Este usuario aún no tiene amigos.',
      friendsListNoResults: 'No se encontraron amigos con esa búsqueda.',
      friendsListLoadMore: 'Cargar más',
      friendsListLoadingMore: 'Cargando...',
      friendsListError: 'No se pudo cargar la lista de amigos.',
      friendsListRetry: 'Reintentar',
      friendsListViewProfile: 'Ver perfil',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Preferencias de idioma, apariencia, privacidad y sesión.',
      preferencesSection: 'Preferencias',
      interfaceLanguage: 'Idioma de la interfaz',
      interfaceLanguageDesc: 'Define el idioma de menús y controles.',
      appearance: 'Apariencia',
      appearanceDesc: 'Alterna entre Dark Mode y Light Mode con preferencia guardada.',
      darkLabel: 'Dark Mode',
      lightLabel: 'Light Mode',
      accountSection: 'Cuenta y seguridad',
      accountEmail: 'Correo privado',
      privacyNote: 'Tu correo se guarda en un registro privado y nunca aparece en Discover.',
      messagePrivacyLabel: 'Quién puede iniciar un chat',
      messagePrivacyDesc: 'Controla si cualquier usuario o solo amigos aceptados pueden abrir un chat contigo.',
      messagePrivacyEveryone: 'Todos',
      messagePrivacyFriends: 'Solo amigos',
      showOnlineLabel: 'Mostrar estado online',
      showOnlineDesc: 'Muestra un punto verde cuando estás activo en Zunora.',
      communityGuidelines: 'Reglas de convivencia',
      guidelinesTitle: 'Reglas de convivencia y privacidad',
      guidelinesClose: 'Cerrar',
      guidelinesItems: [
        'Trata a personas de todas las culturas y niveles con respeto y paciencia.',
        'No envíes spam, lenguaje ofensivo ni promociones no solicitadas.',
        'Protege tus datos personales: nunca compartas contraseñas ni documentos en el chat.',
        'Usa los controles de bloqueo cuando necesites evitar mensajes no deseados.',
      ],
      savedToast: 'Preferencia actualizada.',
      sessionSection: 'Sesión',
      signOutDesc: 'Cerrar tu sesión actual en este dispositivo.',
    },
    levels: {
      A1: 'Beginner',
      A2: 'Elementary',
      B1: 'Intermediate',
      B2: 'Upper Intermediate',
      C1: 'Advanced',
      C2: 'Proficient',
    },
    helper: {
      buttonLabel: 'Helper',
      title: 'Helper',
      subtitle: 'Asistente de inglés en el chat',
      enabledLabel: 'Activo',
      disabledTitle: 'Helper desactivado',
      disabledDesc: 'Cuando está desactivado, Helper queda fuera de la experiencia de chat.',
      enableButton: 'Activar Helper',
      closeLabel: 'Cerrar Helper',
      levelLabel: 'Nivel de ayuda',
      levels: {
        basic: 'Básico',
        intermediate: 'Intermedio',
        advanced: 'Avanzado',
      },
      learningModeLabel: 'Modo de aprendizaje',
      learningModeHint: 'Te guía para armar tu propia respuesta primero',
      analyzeInHelper: 'Usar en Helper',
      tools: {
        translate: 'Traducir',
        explain: 'Expresiones',
        suggest: 'Sugerir',
        pt_to_en: 'PT → EN',
        correct: 'Corregir',
        alternatives: 'Variaciones',
      },
      placeholders: {
        translate: 'Pega o selecciona un mensaje recibido en inglés...',
        explain: 'Escribe la jerga, expresión o frase que quieres entender...',
        suggest: 'Pega el mensaje recibido para sugerir respuestas...',
        pt_to_en: 'Escribe en portugués o español lo que quieres decir...',
        correct: 'Escribe tu frase en inglés para revisar...',
        alternatives: 'Escribe una frase en inglés para ver opciones más naturales...',
      },
      actionHints: {
        translate: 'Traducción natural en contexto y notas de expresiones.',
        explain: 'Significado, contexto de uso, tono formal/informal y ejemplo.',
        suggest: 'Hasta 3 respuestas naturales adaptadas a tu nivel MCER.',
        pt_to_en: 'Convierte tu idea en inglés natural para el chat.',
        correct: 'Corrige solo bajo demanda con explicaciones simples.',
        alternatives: 'Otras formas naturales de decir la misma frase.',
      },
      inputLabel: 'Texto para analizar',
      useComposerText: 'Usar mi borrador',
      runButton: 'Analizar',
      loading: 'Preparando la mejor explicación...',
      copy: 'Copiar',
      copied: 'Copiado',
      insert: 'Insertar',
      insertedToast: 'Texto insertado en el campo de mensaje. Revísalo antes de enviar.',
      retry: 'Reintentar',
      clear: 'Limpiar',
      contextBadge: 'Usa hasta 6 mensajes recientes de texto como contexto',
      encouragement:
        'Usa Helper cuando necesites ayuda, pero intenta escribir tus propias respuestas siempre que puedas. Equivocarse e intentarlo de nuevo es parte de aprender.',
      labels: {
        translation: 'Traducción en contexto',
        contextMeaning: 'Sentido en la conversación',
        notes: 'Expresiones útiles',
        meaning: 'Significado',
        usageContext: 'Contexto de uso',
        register: 'Registro',
        example: 'Ejemplo simple',
        suggestionsTitle: 'Sugerencias de respuesta',
        englishVersion: 'En inglés natural',
        alternativeVersion: 'Otra opción',
        original: 'Tu frase',
        corrected: 'Versión corregida',
        alreadyCorrect: '¡Tu frase ya es correcta y natural!',
        explanation: 'Explicación simple',
        moreNatural: 'Forma más natural',
        alternativesTitle: 'Otras formas naturales',
        learningTitle: 'Guía para armar tu respuesta',
        intent: 'Intención del mensaje',
        tip: 'Consejo',
        structure: 'Estructura simple',
        vocabulary: 'Vocabulario útil',
        optionalExample: 'Ejemplo de apoyo',
      },
      errors: {
        emptyInput: 'Escribe o selecciona un mensaje primero.',
        missingKey: 'Helper aún no está configurado en el servidor.',
        unauthorized: 'Tu sesión expiró. Inicia sesión nuevamente.',
        rateLimited: 'Demasiadas solicitudes seguidas. Espera un momento e intenta de nuevo.',
        quotaExceeded: 'Límite temporal de IA alcanzado. Intenta de nuevo en unos instantes.',
        generic: 'No se pudo consultar Helper ahora. Inténtalo nuevamente.',
      },
    },
  },
};
