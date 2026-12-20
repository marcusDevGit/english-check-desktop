import type { AppLanguage } from '../../../shared/ipc-contracts'
import type { StudioView } from '../components/layout/SidebarRail'

export interface StudyRoutineStep {
  id: string
  duration: string
  title: string
  description: string
  targetView: StudioView
}

export interface ModuleGuideEntry {
  view: StudioView
  title: string
  subtitle: string
  trains: string
  whenToUse: string
  steps: string[]
  proTip: string
}

export interface ShortcutEntry {
  keys: string
  scope: string
  action: string
}

export interface StudyGuideCopy {
  modalTitle: string
  modalSubtitle: string
  tabCurrent: string
  tabRoutine: string
  tabShortcuts: string
  currentBadge: string
  trainsLabel: string
  whenToUseLabel: string
  howToUseLabel: string
  proTipLabel: string
  openViewBtn: string
  routineIntro: string
  shortcutsIntro: string
  closeBtn: string
  dailyRoutine: StudyRoutineStep[]
  modules: ModuleGuideEntry[]
  shortcuts: ShortcutEntry[]
}

const PT_GUIDE: StudyGuideCopy = {
  modalTitle: 'Guia Interativo de Uso — English Checks Desktop',
  modalSubtitle:
    'Passo a passo claro de cada ferramenta e rotina prática de 15–20 min/dia para destravar Listening e Speaking em General US.',
  tabCurrent: 'Como Usar Cada Tela',
  tabRoutine: 'Rotina Diária (15–20 min)',
  tabShortcuts: 'Atalhos de Teclado',
  currentBadge: 'Tela atual',
  trainsLabel: 'O que treina',
  whenToUseLabel: 'Quando usar',
  howToUseLabel: 'Passo a passo',
  proTipLabel: 'Dica prática',
  openViewBtn: 'Abrir esta tela',
  routineIntro:
    'Não precisa usar todas as abas todos os dias. Siga este ciclo curto e consistente para evoluir sua compreensão auditiva real e pronúncia:',
  shortcutsIntro:
    'Use estes atalhos para estudar sem tirar as mãos do teclado — inclusive fora do aplicativo com o Quick Check global.',
  closeBtn: 'Fechar Guia',
  dailyRoutine: [
    {
      id: 'diag',
      duration: '1x/semana • 3 min',
      title: '1. Meça seu gargalo no Diagnóstico de Escuta',
      description:
        'Na aba Listening → Diagnóstico, descubra se sua maior trava hoje é Reconhecimento, Segmentação (chunks), Compreensão ou Velocidade (1.0x vs 0.75x).',
      targetView: 'guided-listening'
    },
    {
      id: 'guided',
      duration: '5 min/dia',
      title: '2. Faça 1 sessão de Escuta Guiada (ou importe um áudio real)',
      description:
        'Ouça o diálogo sem revelar o texto, responda Ideia Principal e Detalhes, clique nos Chunks difíceis e salve expressões novas no Phrasebook.',
      targetView: 'guided-listening'
    },
    {
      id: 'dictation',
      duration: '5 min/dia',
      title: '3. Treine Ditado ou Pronúncia no Laboratório',
      description:
        'No Modo Ditado, ouça às cegas (1.0x / 0.85x / 0.75x), digite o que ouviu e marque o motivo do erro. Nos Drills/Frase/Palavra, grave sua voz e corrija os fonemas sinalizados.',
      targetView: 'pronunciation-lab'
    },
    {
      id: 'flashcards',
      duration: '3 min/dia',
      title: '4. Revise expressões de ouvido (Audio Flashcards)',
      description:
        'No Phrasebook → Revisar por Áudio, reconheça o som das expressões antes de ver o texto. O FSRS-4.5 reagenda automaticamente o que você errar.',
      targetView: 'phrasebook'
    },
    {
      id: 'roleplay',
      duration: '5 min • 3x/semana',
      title: '5. Converse no Roleplay com Escuta Ativa',
      description:
        'Ative o Modo Escuta Ativa (legenda oculta + checkpoint rápido) e conclua o diálogo para acompanhar separadamente Listening, Speaking, Grammar, Vocabulary e Fluency.',
      targetView: 'roleplay-simulator'
    }
  ],
  modules: [
    {
      view: 'guided-listening',
      title: 'Listening (Escuta Guiada, Áudio Real & Diagnóstico)',
      subtitle: 'Seu centro principal para entender inglês falado em velocidade natural',
      trains: 'Segmentação da fala (connected speech), reconhecimento auditivo e compreensão real.',
      whenToUse: 'Diariamente para destravar compreensão sem depender de legendas.',
      steps: [
        'Escolha uma sessão pronta, gere uma por tema com IA ou clique em "Escolher Áudio (.mp3/.wav)" para importar um trecho real curto (15s–90s) de podcast/vídeo.',
        'Mantenha a transcrição oculta à esquerda, ouça o diálogo em 1.0x (ou 0.85x) e responda Ideia Principal e Detalhes à direita.',
        'Na etapa Chunks, clique em cada bloco de palavras para ouvir as ligações da fala e clique em Salvar para enviar expressões ao Phrasebook.',
        'Use a aba Diagnóstico (1x por semana) para mapear seu principal gargalo e acompanhar sua evolução em Progresso → Listening.'
      ],
      proTip:
        'Ao importar um áudio humano real, prefira clipes de 20s a 60s — fica rápido para a IA transcrever e perfeito para repetir os chunks sem cansar.'
    },
    {
      view: 'pronunciation-lab',
      title: 'Pronúncia & Ditado (4 Modos)',
      subtitle: 'Drills, Modo Frase, Modo Palavra e Ditado às cegas em General US',
      trains: 'Articulação de fonemas (/θ/, /ð/, -ed, vogais), ritmo e percepção palavra por palavra.',
      whenToUse: 'Para corrigir pronúncia de frases/palavras específicas ou treinar ditado curto.',
      steps: [
        'Escolha o modo na linha superior (Drills, Modo Frase, Modo Palavra ou Ditado) e teste seu microfone clicando em "Testar Mic".',
        'Em Drills ou Ditado, selecione uma trilha na segunda linha (ex.: Listening Foundations A1) e filtre pela categoria desejada.',
        'Nos modos de pronúncia: clique em "Ouvir Nativo", pressione Espaço para gravar, compare sua voz e clique em "Analisar Pronúncia" para ver o feedback por palavra.',
        'No Modo Ditado: ouça sem texto (1.0x / 0.85x / 0.75x), digite, confira o diff e selecione a causa da dificuldade para receber explicação de connected speech.'
      ],
      proTip:
        'Na Análise Palavra por Palavra, clique diretamente em qualquer palavra destacada para ouvir a pronúncia correta em General US.'
    },
    {
      view: 'tracks',
      title: 'Trilhas Estruturadas (CEFR A1–C1)',
      subtitle: 'Lições completas em 5 etapas + criador de trilha a partir do seu conteúdo',
      trains: 'Progressão guiada de compreensão auditiva, shadowing, fala aberta, escrita e roleplay.',
      whenToUse: 'Quando quiser um caminho fechado e progressivo (começando por Listening Foundations A1 se precisar reforçar a base).',
      steps: [
        'Escolha uma trilha do seu nível (A1 a C1) e abra a primeira lição no Cheat Sheet para revisar as expressões-chave.',
        'Avance pelas 5 etapas na ordem: Shadowing → Compreensão/Listening → Open Q&A → Micro-Writing → Roleplay.',
        'Use o botão "+ Criar Trilha de um Conteúdo Meu" para colar um artigo ou transcrição de podcast e gerar uma lição offline personalizada.'
      ],
      proTip:
        'Todas as suas tentativas ficam salvas no histórico de cada etapa para você comparar sua evolução na revisão.'
    },
    {
      view: 'roleplay-simulator',
      title: 'Roleplay Livre (Simulador com 5 Indicadores)',
      subtitle: 'Conversas reais de trabalho, entrevista e viagem com Modo Escuta Ativa',
      trains: 'Compreensão em diálogo ao vivo + resposta falada/escrita sob contexto real.',
      whenToUse: 'Para simular standups, PR reviews, entrevistas STAR ou viagens sem pressão.',
      steps: [
        'Mantenha o "Modo Escuta Ativa: ON" se quiser treinar listening sem ver a fala do interlocutor antes de responder.',
        'Ouça a fala em 1.0x (ou 0.85x), responda o Checkpoint rápido de compreensão e só clique em "Revelar legenda" se travar.',
        'Grave sua resposta no microfone (ou digite) tentando cumprir os objetivos listados no canto superior direito.',
        'Clique em "Concluir Roleplay" após 2–5 turnos para receber o relatório com notas separadas para Listening, Speaking, Grammar, Vocabulary e Fluency.'
      ],
      proTip:
        'Se o pilar "Foco prioritário" do relatório for Listening, tente fazer a próxima rodada abrindo menos legendas e usando 0.85x antes de revelar o texto.'
    },
    {
      view: 'phrasebook',
      title: 'Phrasebook Pessoal & Audio Flashcards (FSRS)',
      subtitle: 'Sua coleção de expressões com revisão auditiva espaçada',
      trains: 'Reconhecimento instantâneo de expressões pelo ouvido (antes de ler o texto).',
      whenToUse: 'Todo dia em 3 minutos para fixar expressões salvas na Escuta Guiada, Ditado, Escrita ou Roleplay.',
      steps: [
        'Na aba Lista, adicione expressões manualmente ou consulte tudo que você salvou nas outras telas do app (com busca, filtro por tag e exportação Anki CSV).',
        'Clique em "Revisar por Áudio" para entrar nos Audio Flashcards: ouça o áudio em General US sem olhar o texto.',
        'Tente lembrar a expressão e o significado, clique em "Revelar Resposta" (ou Enter) e avalie de 1 a 4 para o FSRS agendar a próxima revisão.'
      ],
      proTip:
        'Use os atalhos Espaço (ouvir), Enter (revelar) e teclas 1–4 (avaliar) para revisar 15 cartões em menos de 3 minutos.'
    },
    {
      view: 'writing-check',
      title: 'Escrita (Writing Check)',
      subtitle: 'Correção de gramática, naturalidade e calques do português',
      trains: 'Escrita profissional/cotidiana natural em inglês sem traduções literais do PT-BR.',
      whenToUse: 'Antes de enviar e-mails, mensagens no Slack, comentários de PR ou treinar redação curta.',
      steps: [
        'Selecione o contexto adequado (Trabalho/Tech, E-mail, Conversa ou Acadêmico).',
        'Escreva ou cole seu rascunho em inglês e pressione Ctrl+Enter para avaliar.',
        'Compare a versão corrigida, salve alternativas idiomáticas no Phrasebook com 1 clique e leia as notas de interferência do português.'
      ],
      proTip:
        'Salve as "Alternativas Mais Naturais" no Phrasebook para revisá-las depois como Audio Flashcards.'
    },
    {
      view: 'review-deck',
      title: 'Revisão (Deck FSRS & Erros Recorrentes)',
      subtitle: 'Fila espaçada de frases críticas e fonemas que você mais erra',
      trains: 'Eliminação definitiva dos seus vícios de pronúncia e manutenção de longo prazo.',
      whenToUse: 'Quando acumular itens vencidos ("Revisar agora") ou quiser atacar seus fonemas críticos.',
      steps: [
        'No painel esquerdo (Erros Recorrentes), clique em "Ouvir US" ou "Praticar" nos fonemas mais frequentes; marque "Resolver" quando dominar.',
        'Clique em "Gerar 3 Treinos com IA" para criar frases sob medida mirando exatamente seus erros atuais.',
        'Na Fila de Prática à direita, clique em "Treinar agora" nos itens vencidos para atualizar sua estabilidade FSRS.'
      ],
      proTip:
        'Itens com estabilidade acima de 7 dias já estão consolidados na memória de longo prazo.'
    },
    {
      view: 'progress-stats',
      title: 'Progresso & Listening Analytics',
      subtitle: 'Acompanhamento de constância, diagnósticos de escuta e estabilidade FSRS',
      trains: 'Visibilidade real do que está evoluindo e onde concentrar a semana.',
      whenToUse: 'No fim da semana ou após cada Diagnóstico de Escuta para ajustar seu foco.',
      steps: [
        'Acompanhe no topo sua sequência de dias, tempo total, média geral e progresso da meta diária do Pomodoro.',
        'Abra a aba "Listening" para ver sua evolução nas 4 dimensões, taxa de sucesso em 1.0x vs 0.75x, acurácia dos Audio Flashcards e seu gargalo dominante.',
        'Use as abas "Evolução Longitudinal", "Categorias Fonéticas" e "Sessões Recentes" para acompanhar consistência nos últimos 14 ou 30 dias.'
      ],
      proTip:
        'Clique no timer Pomodoro na barra superior para ajustar sua meta diária (ex.: 20 ou 30 min) e manter o ritmo sustentável.'
    }
  ],
  shortcuts: [
    { keys: 'Ctrl + Shift + E', scope: 'Global (Windows)', action: 'Abre/oculta o Quick Check flutuante sobre qualquer janela' },
    { keys: 'Espaço', scope: 'Pronúncia / Audio Flashcards', action: 'Gravar/parar microfone (Pronúncia) ou reproduzir áudio (Flashcards)' },
    { keys: 'Enter', scope: 'Drills / Ditado / Flashcards', action: 'Próxima frase, conferir ditado ou revelar resposta do cartão' },
    { keys: '1 • 2 • 3 • 4', scope: 'Audio Flashcards', action: 'Avaliar reconhecimento auditivo no FSRS após revelar' },
    { keys: 'R', scope: 'Laboratório de Pronúncia', action: 'Refazer a gravação atual rapidamente' },
    { keys: 'Ctrl + R', scope: 'Laboratório de Pronúncia', action: 'Sortear uma frase aleatória da trilha/categoria' },
    { keys: 'Ctrl + Enter', scope: 'Escrita (Writing Check)', action: 'Enviar texto para correção de gramática e naturalidade' },
    { keys: 'Esc', scope: 'Modais / Quick Check', action: 'Fechar janela flutuante, guia ou modal de configurações' }
  ]
}

const EN_GUIDE: StudyGuideCopy = {
  modalTitle: 'Interactive Study Guide — English Checks Desktop',
  modalSubtitle:
    'Clear step-by-step instructions for every tool plus a practical 15–20 min/day routine for General US Listening & Speaking.',
  tabCurrent: 'How Each Screen Works',
  tabRoutine: 'Daily Routine (15–20 min)',
  tabShortcuts: 'Keyboard Shortcuts',
  currentBadge: 'Current screen',
  trainsLabel: 'What it trains',
  whenToUseLabel: 'When to use',
  howToUseLabel: 'Step by step',
  proTipLabel: 'Practical tip',
  openViewBtn: 'Open this screen',
  routineIntro:
    'You do not need every tab every day. Follow this focused loop to build real-time listening comprehension and clear speaking:',
  shortcutsIntro:
    'Use these shortcuts to study smoothly without lifting your hands off the keyboard — including the system-wide Quick Check overlay.',
  closeBtn: 'Close Guide',
  dailyRoutine: [
    {
      id: 'diag',
      duration: '1x/week • 3 min',
      title: '1. Measure your bottleneck in Listening Diagnostic',
      description:
        'Open Listening → Diagnostic to check whether your main gap is Word Recognition, Segmentation, Comprehension, or Natural Speed (1.0x vs 0.75x).',
      targetView: 'guided-listening'
    },
    {
      id: 'guided',
      duration: '5 min/day',
      title: '2. Complete 1 Guided Listening session (or import real audio)',
      description:
        'Listen without captions first, answer Main Idea and Details, drill difficult Chunks, and save useful expressions to your Phrasebook.',
      targetView: 'guided-listening'
    },
    {
      id: 'dictation',
      duration: '5 min/day',
      title: '3. Practice Dictation or Pronunciation in the Lab',
      description:
        'In Dictation Mode, transcribe blind (1.0x / 0.85x / 0.75x) and tag why an error happened. In Drills/Phrase/Word modes, record and refine flagged sounds.',
      targetView: 'pronunciation-lab'
    },
    {
      id: 'flashcards',
      duration: '3 min/day',
      title: '4. Review expressions by ear (Audio Flashcards)',
      description:
        'In Phrasebook → Audio Review, recognize expressions from General US audio before seeing text. FSRS-4.5 reschedules missed cards automatically.',
      targetView: 'phrasebook'
    },
    {
      id: 'roleplay',
      duration: '5 min • 3x/week',
      title: '5. Practice Roleplay with Active Listening Mode',
      description:
        'Keep Active Listening ON (hidden captions + quick comprehension checkpoint) and finish the session to review 5 independent skill scores.',
      targetView: 'roleplay-simulator'
    }
  ],
  modules: [
    {
      view: 'guided-listening',
      title: 'Listening (Guided Listening, Real Audio Import & Diagnostic)',
      subtitle: 'Your main hub for understanding natural-speed spoken English',
      trains: 'Speech segmentation (connected speech), auditory recognition, and real-time meaning.',
      whenToUse: 'Daily to reduce caption dependency and understand full spoken sentences.',
      steps: [
        'Pick a curated session, generate one by topic with AI, or click "Choose Audio (.mp3/.wav)" to import a short real clip (15s–90s) from a podcast or video.',
        'Keep transcripts hidden on the left, listen at 1.0x (or 0.85x), and answer Main Idea and Detail questions on the right.',
        'In the Chunks step, tap individual word groups to hear reductions and save useful chunks straight to your Phrasebook.',
        'Run a Diagnostic once a week and check your trends under Progress → Listening.'
      ],
      proTip:
        'For real human audio imports, 20–60 second clips are the sweet spot: fast for Gemini to segment and easy to replay repeatedly.'
    },
    {
      view: 'pronunciation-lab',
      title: 'Pronunciation & Dictation Lab (4 Modes)',
      subtitle: 'Drills, Phrase Mode, Word Mode, and Blind Dictation in General US',
      trains: 'Phoneme articulation, word stress, rhythm, and word-by-word auditory decoding.',
      whenToUse: 'To target specific tricky words/sentences or run quick blind dictations.',
      steps: [
        'Choose your mode on Row 1 (Drills, Phrase, Word, or Dictation) and verify mic input with "Test Mic".',
        'In Drills or Dictation, pick a track on Row 2 (e.g. Listening Foundations A1) and filter by category.',
        'For pronunciation: listen to the native model, press Spacebar to record, compare playbacks, and click Analyze.',
        'For Dictation: listen blind (1.0x / 0.85x / 0.75x), transcribe, tag your error cause, and save missed words to Phrasebook.'
      ],
      proTip: 'Click any word inside the Word-by-Word Breakdown to hear its isolated General US audio.'
    },
    {
      view: 'tracks',
      title: 'Structured CEFR Tracks (A1–C1)',
      subtitle: '5-step offline lessons plus custom track generation from your own content',
      trains: 'Structured listening comprehension, shadowing, open speaking, micro-writing, and roleplay.',
      whenToUse: 'When you want an end-to-end guided curriculum (start with Listening Foundations A1 if needed).',
      steps: [
        'Select a track matching your level and review the Pre-Lesson Cheat Sheet first.',
        'Move sequentially through the 5 steps: Shadowing → Listening/Comprehension → Open Q&A → Micro-Writing → Roleplay.',
        'Use "+ Create Track from My Content" to turn any English article or transcript into a local 5-step lesson.'
      ],
      proTip: 'Every attempt is saved per step so you can revisit and compare previous answers.'
    },
    {
      view: 'roleplay-simulator',
      title: 'Roleplay Simulator (5 Independent Indicators)',
      subtitle: 'Work, interview, and travel conversations with Active Listening Mode',
      trains: 'Live dialogue listening comprehension plus natural spoken/written responses.',
      whenToUse: 'To rehearse standups, PR reviews, STAR interviews, or real-life conversations.',
      steps: [
        'Leave "Active Listening: ON" to hide interlocutor text until you reply or reveal captions.',
        'Listen at 1.0x or 0.85x, answer the quick comprehension checkpoint, and reveal captions only if stuck.',
        'Reply by voice or text while covering the scenario objectives.',
        'Click "Finish Roleplay" after 2–5 turns to inspect separate Listening, Speaking, Grammar, Vocabulary, and Fluency scores.'
      ],
      proTip: 'Use the "Priority focus" badge in the final report to pick what to drill next.'
    },
    {
      view: 'phrasebook',
      title: 'Personal Phrasebook & Audio Flashcards (FSRS)',
      subtitle: 'Searchable expression library with audio-first spaced repetition',
      trains: 'Instant ear recognition of chunks and phrases before reading text.',
      whenToUse: '3 minutes daily to lock in expressions saved across Listening, Dictation, Writing, and Roleplay.',
      steps: [
        'Browse, search, tag, or export your saved expressions to Anki CSV from the List view.',
        'Switch to "Audio Review" to train ear-first: listen to the General US clip without text.',
        'Recall the phrase and meaning, press Enter to reveal, and rate 1–4 so FSRS schedules the next review.'
      ],
      proTip: 'Space (play), Enter (reveal), and 1–4 (rate) let you breeze through 15 cards in under 3 minutes.'
    },
    {
      view: 'writing-check',
      title: 'Writing Check',
      subtitle: 'Grammar, idiomatic naturalness, and PT-BR interference feedback',
      trains: 'Natural workplace, email, conversation, and academic English writing.',
      whenToUse: 'Before sending emails, Slack messages, PR comments, or short reflections.',
      steps: [
        'Pick your target context (Work/Tech, Email, Conversation, Academic).',
        'Write or paste your draft and press Ctrl+Enter.',
        'Review corrections, save idiomatic alternatives to your Phrasebook, and study the grammar notes.'
      ],
      proTip: 'Save your favorite rewrites to Phrasebook so you reinforce them by ear too.'
    },
    {
      view: 'review-deck',
      title: 'Review Deck & Phoneme Hotspots',
      subtitle: 'FSRS priority queue and recurring pronunciation error tracker',
      trains: 'Eliminating persistent pronunciation errors and maintaining long-term retention.',
      whenToUse: 'Whenever due items appear or you want targeted AI drills built from your errors.',
      steps: [
        'Review Recurring Phoneme Hotspots on the left (Listen US, Practice, or Resolve when mastered).',
        'Click "Generate 3 AI Drills" to synthesize fresh practice sentences targeting your top errors.',
        'Work through due items in the Practice Queue on the right to boost FSRS stability.'
      ],
      proTip: 'Items above 7 days of FSRS stability are well consolidated in long-term memory.'
    },
    {
      view: 'progress-stats',
      title: 'Progress & Listening Analytics',
      subtitle: 'Streak tracking, Listening Diagnostics analytics, and FSRS mastery',
      trains: 'Clear visibility into what is improving and where to focus next.',
      whenToUse: 'Weekly or right after completing a Listening Diagnostic.',
      steps: [
        'Check your streak, total study time, average score, and daily Pomodoro goal at the top.',
        'Open the "Listening" tab to track 4-dimension scores, 1.0x vs 0.75x speed outcomes, Audio Flashcards accuracy, and your dominant bottleneck.',
        'Switch to Longitudinal, Phonetic Categories, or Recent Sessions for 14/30-day trends.'
      ],
      proTip: 'Click the Pomodoro timer in the top bar to customize your daily goal minutes.'
    }
  ],
  shortcuts: [
    { keys: 'Ctrl + Shift + E', scope: 'Global (Windows)', action: 'Toggle floating Quick Check overlay over any app' },
    { keys: 'Spacebar', scope: 'Pronunciation / Audio Flashcards', action: 'Record/stop mic (Lab) or play clip (Flashcards)' },
    { keys: 'Enter', scope: 'Drills / Dictation / Flashcards', action: 'Next drill, check dictation, or reveal flashcard answer' },
    { keys: '1 • 2 • 3 • 4', scope: 'Audio Flashcards', action: 'Rate auditory recall for FSRS after revealing' },
    { keys: 'R', scope: 'Pronunciation Lab', action: 'Retry current recording' },
    { keys: 'Ctrl + R', scope: 'Pronunciation Lab', action: 'Shuffle drill in current track/category' },
    { keys: 'Ctrl + Enter', scope: 'Writing Check', action: 'Run grammar & naturalness evaluation' },
    { keys: 'Esc', scope: 'Modals / Quick Check', action: 'Close floating overlay, guide, or settings modal' }
  ]
}

export function getStudyGuideCopy(language: AppLanguage): StudyGuideCopy {
  return language === 'pt-BR' ? PT_GUIDE : EN_GUIDE
}
