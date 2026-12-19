import type { ListeningDiagnosticSet } from '../../../shared/listening-diagnostic-contracts.ts'

export const LISTENING_DIAGNOSTIC_SETS: readonly ListeningDiagnosticSet[] = [
  {
    id: 'daily-work-core',
    titlePt: 'Bateria 1 — Cotidiano & Trabalho',
    titleEn: 'Battery 1 — Daily Life & Work',
    descriptionPt:
      'Avalia reconhecimento de palavras frequentes, reduções como "gonna" e compreensão de recados curtos no dia a dia.',
    descriptionEn:
      'Evaluates recognition of high-frequency words, reductions like "gonna", and comprehension of short everyday updates.',
    level: 'A2-B1',
    recognition: {
      audioText: "We're grabbing dinner near the station right after work tonight.",
      translationPt:
        'Vamos sair para jantar perto da estação logo depois do trabalho hoje à noite.',
      targetWords: ['dinner', 'station', 'work', 'tonight'],
      distractorWords: ['lunch', 'hungry', 'morning', 'meeting', 'airport', 'thirsty'],
      tipPt:
        'Em fala natural, "We\'re grabbing" reduz rápido e "right after" liga o /t/ (flap /ɾ/) antes de "after". Focar nas palavras tônicas ("dinner", "station", "work", "tonight") ancora a frase inteira.'
    },
    segmentation: {
      audioText: 'I was gonna call you, but I got caught up at work.',
      translationPt:
        'Eu ia te ligar, mas acabei ficando enrolado no trabalho.',
      orderedChunks: [
        'I was gonna',
        'call you,',
        'but I got caught up',
        'at work.'
      ],
      distractorChunk: 'for dinner later.',
      connectedSpeechTipPt:
        '"going to" vira "gonna" (/ˈɡʌnə/) e "got caught up at" emenda tudo sem pausa — treine ouvir cada bloco como uma unidade única em vez de palavras isoladas.'
    },
    comprehension: {
      audioText:
        "Hey, sorry I missed your call! My train got delayed by twenty minutes, so I'll join the standup from my phone and share my screen once I get to the office.",
      translationPt:
        'Oi, desculpa não ter atendido sua ligação! Meu trem atrasou vinte minutos, então vou entrar na daily pelo celular e compartilhar minha tela assim que chegar ao escritório.',
      questions: [
        {
          promptEn: 'Why is the speaker going to be late to the office?',
          promptPt: 'Por que a pessoa vai atrasar para chegar ao escritório?',
          options: [
            'Their train was delayed by twenty minutes.',
            'Their phone battery died on the way.',
            'They forgot the standup had been moved earlier.',
            'They had to stop by a client meeting first.'
          ],
          correctIndex: 0,
          explanationPt:
            'A pessoa diz logo no início: "My train got delayed by twenty minutes."'
        },
        {
          promptEn: 'How will the speaker participate in the standup?',
          promptPt: 'Como a pessoa vai participar da reunião (standup)?',
          options: [
            'They will skip it and send notes later.',
            'They will join from their phone first and share screen at the office.',
            'They asked the team to postpone the standup by an hour.'
          ],
          correctIndex: 1,
          explanationPt:
            'Ela explica: "I\'ll join the standup from my phone and share my screen once I get to the office."'
        }
      ]
    },
    speed: {
      audioText:
        "Would you mind sending it over before five so we don't have to push the release back?",
      translationPt:
        'Você se importaria de enviar antes das cinco para não precisarmos adiar o lançamento?',
      promptEn: 'What is the speaker asking for?',
      promptPt: 'O que a pessoa está pedindo?',
      options: [
        'To send it before 5 PM so the release is not delayed.',
        'To cancel the release and schedule a call at 5 PM.',
        'To push the release back until next Friday.',
        'To wait until after 5 PM to test the release.'
      ],
      correctIndex: 0,
      reductionTipPt:
        '"Would you" funde em /wʊdʒə/, "sending it over" liga tudo com flap /ɾ/, e "don\'t have to" reduz para /doʊnt hæftə/. Quando você acerta em 0.75x mas erra em 1.0x, o gargalo é velocidade de processamento!'
    }
  },
  {
    id: 'meetings-connected-speech',
    titlePt: 'Bateria 2 — Reuniões & Fala Conectada',
    titleEn: 'Battery 2 — Meetings & Connected Speech',
    descriptionPt:
      'Testa escuta em ritmo de reunião técnica/produto com phrasal verbs ("hold off", "walk through", "roll out").',
    descriptionEn:
      'Tests meeting-pace comprehension featuring natural US phrasal verbs ("hold off", "walk through", "roll out").',
    level: 'B1-B2',
    recognition: {
      audioText:
        "Let's hold off on the redesign until we gather feedback from the pilot users.",
      translationPt:
        'Vamos segurar o redesign até coletarmos o feedback dos usuários do piloto.',
      targetWords: ['hold off', 'redesign', 'feedback', 'pilot'],
      distractorWords: ['deadline', 'budget', 'contract', 'marketing', 'refund', 'schedule'],
      tipPt:
        '"hold off on" conecta /d/ + /ɔːf/ + /ɑːn/ quase sem quebra, e "until we" fica bem átono antes de "gather feedback".'
    },
    segmentation: {
      audioText:
        'Could you walk us through what went wrong during the checkout test?',
      translationPt:
        'Você poderia nos explicar passo a passo o que deu errado durante o teste de checkout?',
      orderedChunks: [
        'Could you walk us through',
        'what went wrong',
        'during the checkout test?'
      ],
      distractorChunk: 'before the sprint review?',
      connectedSpeechTipPt:
        '"Could you" frequentemente vira /kʊdʒə/ e "walk us" emenda /k/ + /əs/. Reconhecer o bloco "walk us through" de uma vez economiza muita energia mental.'
    },
    comprehension: {
      audioText:
        "The search upgrade is ready to go live on Friday, though adding custom filters this week would cut it way too close. Let's ship the core update first and roll out the filters next Tuesday.",
      translationPt:
        'A melhoria da busca está pronta para ir ao ar na sexta, mas adicionar filtros personalizados nesta semana deixaria muito apertado. Vamos publicar o núcleo primeiro e liberar os filtros na terça que vem.',
      questions: [
        {
          promptEn: 'What will be released on Friday?',
          promptPt: 'O que será publicado na sexta-feira?',
          options: [
            'Only the custom filters without search changes.',
            'The core search upgrade, leaving custom filters for Tuesday.',
            'Nothing — the entire release was moved to next Tuesday.',
            'A brand-new billing dashboard.'
          ],
          correctIndex: 1,
          explanationPt:
            'A decisão é: "ship the core update first" (na sexta) e "roll out the filters next Tuesday".'
        },
        {
          promptEn: 'Why are custom filters not included this week?',
          promptPt: 'Por que os filtros personalizados não entram nesta semana?',
          options: [
            'Because users did not ask for filters.',
            'Because adding them this week would make the deadline too tight.',
            'Because the search upgrade is still broken.'
          ],
          correctIndex: 1,
          explanationPt:
            'A expressão "cut it way too close" significa ficar perigosamente em cima da hora / apertado.'
        }
      ]
    },
    speed: {
      audioText:
        "If it holds up in staging this afternoon, we might as well roll it out right after tomorrow's standup.",
      translationPt:
        'Se aguentar firme em staging hoje à tarde, podemos muito bem liberar logo depois da daily de amanhã.',
      promptEn: 'When does the team plan to roll out the change?',
      promptPt: 'Quando o time planeja liberar a mudança?',
      options: [
        "Right after tomorrow's standup, assuming staging holds up.",
        'This afternoon before testing in staging.',
        'Only next month after a full redesign.',
        'Tonight right after midnight.'
      ],
      correctIndex: 0,
      reductionTipPt:
        '"might as well" (/maɪɾəz wɛl/) e "roll it out" (/roʊlɪɾaʊt/) comprimem várias sílabas em segundos — ótimo alvo para alternar 0.75x e 1.0x até fixar o ritmo.'
    }
  },
  {
    id: 'travel-phone-changes',
    titlePt: 'Bateria 3 — Viagens, Telefone & Imprevistos',
    titleEn: 'Battery 3 — Travel, Calls & Schedule Changes',
    descriptionPt:
      'Avalia compreensão de recados de aeroporto, hotel e remarcações por telefone em ritmo americano natural.',
    descriptionEn:
      'Tests comprehension of airport announcements, hotel bookings, and phone rescheduling at natural US pace.',
    level: 'A2-B1',
    recognition: {
      audioText:
        'Our boarding gate changed twice, so we barely caught the flight to Chicago.',
      translationPt:
        'Nosso portão de embarque mudou duas vezes, então quase perdemos o voo para Chicago.',
      targetWords: ['boarding gate', 'twice', 'barely', 'flight'],
      distractorWords: ['luggage', 'passport', 'window', 'receipt', 'taxi', 'hotel'],
      tipPt:
        '"barely caught the" reduz "the" para /ðə/ e encurta o /t/ de "caught" antes de "the". Treine capturar palavras-âncora como "boarding gate", "twice" e "flight".'
    },
    segmentation: {
      audioText:
        "Something came up this morning, so I'll have to push my appointment back.",
      translationPt:
        'Surgiu um imprevisto hoje de manhã, então vou ter que adiar minha consulta.',
      orderedChunks: [
        'Something came up',
        'this morning,',
        "so I'll have to",
        'push my appointment back.'
      ],
      distractorChunk: 'at the front desk.',
      connectedSpeechTipPt:
        '"came up" liga /m/ + /ʌp/ e "I\'ll have to" soa bem rápido como /aɪl hæftə/ em inglês americano falado.'
    },
    comprehension: {
      audioText:
        "Hi, this is the front desk calling about your room reservation. Your check-in is all set for three o'clock, and we upgraded you to a quieter floor away from the elevator at no extra charge.",
      translationPt:
        'Oi, aqui é da recepção ligando sobre a sua reserva de quarto. Seu check-in está confirmado para as três horas, e fizemos upgrade para um andar mais silencioso longe do elevador sem custo adicional.',
      questions: [
        {
          promptEn: 'What change did the hotel make to the guest’s reservation?',
          promptPt: 'Qual mudança o hotel fez na reserva do hóspede?',
          options: [
            'They moved the guest to a quieter floor for free.',
            'They canceled the reservation because the hotel was full.',
            'They delayed check-in until six o’clock.',
            'They charged an extra fee for a room near the elevator.'
          ],
          correctIndex: 0,
          explanationPt:
            'A recepção diz: "we upgraded you to a quieter floor away from the elevator at no extra charge."'
        },
        {
          promptEn: 'What time is check-in ready?',
          promptPt: 'A que horas o check-in está confirmado?',
          options: [
            'At one o’clock',
            'At three o’clock',
            'At five o’clock'
          ],
          correctIndex: 1,
          explanationPt: 'No áudio: "Your check-in is all set for three o\'clock."'
        }
      ]
    },
    speed: {
      audioText:
        "If you want to switch to an earlier flight, you'll have to check in at the counter before noon.",
      translationPt:
        'Se você quiser trocar para um voo mais cedo, vai precisar fazer o check-in no balcão antes do meio-dia.',
      promptEn: 'What must the passenger do to take an earlier flight?',
      promptPt: 'O que o passageiro precisa fazer para pegar um voo mais cedo?',
      options: [
        'Check in at the counter before noon.',
        'Wait at the boarding gate until midnight.',
        'Pay for an extra bag online after noon.',
        'Call the hotel front desk before leaving.'
      ],
      correctIndex: 0,
      reductionTipPt:
        '"want to" reduz para "wanna" (/ˈwɑnə/), "an earlier" liga /n/ + /ɜr/, e "you\'ll have to" comprime em /jʊl hæftə/.'
    }
  },
  {
    id: 'interviews-tech-decisions',
    titlePt: 'Bateria 4 — Entrevistas & Decisões Técnicas',
    titleEn: 'Battery 4 — Interviews & Technical Trade-Offs',
    descriptionPt:
      'Desafia a escuta em ritmo de entrevista internacional e discussões de arquitetura/prioridade.',
    descriptionEn:
      'Challenges comprehension at international interview pace with architecture and priority trade-offs.',
    level: 'B1-B2',
    recognition: {
      audioText:
        'We ran into a bottleneck during peak traffic, so we refactored the caching layer.',
      translationPt:
        'Encontramos um gargalo durante o pico de tráfego, então refatoramos a camada de cache.',
      targetWords: ['bottleneck', 'peak traffic', 'refactored', 'caching'],
      distractorWords: ['payroll', 'invoice', 'onboarding', 'warehouse', 'shipment', 'keyboard'],
      tipPt:
        '"ran into a" emenda tudo (/ræn ɪntu ə/) e "peak traffic" reduz o /k/ antes de "traffic".'
    },
    segmentation: {
      audioText:
        "Looking back, I should've written integration tests before touching the auth flow.",
      translationPt:
        'Olhando para trás, eu deveria ter escrito testes de integração antes de mexer no fluxo de autenticação.',
      orderedChunks: [
        'Looking back,',
        "I should've written integration tests",
        'before touching the auth flow.'
      ],
      distractorChunk: 'after hiring a new designer.',
      connectedSpeechTipPt:
        '"should\'ve" soa como /ˈʃʊdəv/ ou /ˈʃʊdə/ — muito comum em entrevistas comportamentais quando falamos de lições aprendidas.'
    },
    comprehension: {
      audioText:
        "For this role, we're less concerned about whether you already know every tool in our stack. What really matters to us is how you debug unfamiliar issues and communicate trade-offs clearly with product and design.",
      translationPt:
        'Para esta vaga, estamos menos preocupados se você já conhece todas as ferramentas da nossa stack. O que realmente importa para nós é como você depura problemas desconhecidos e comunica trade-offs com clareza para produto e design.',
      questions: [
        {
          promptEn: 'What does the interviewer value MOST for this role?',
          promptPt: 'O que o entrevistador valoriza MAIS para esta vaga?',
          options: [
            'Having memorized every single framework in the company stack.',
            'Debugging unfamiliar problems and clearly communicating trade-offs.',
            'Working completely independently without talking to product or design.',
            'Having ten years of experience managing hardware teams.'
          ],
          correctIndex: 1,
          explanationPt:
            'No áudio: "What really matters to us is how you debug unfamiliar issues and communicate trade-offs clearly with product and design."'
        },
        {
          promptEn: 'Is knowing every tool in their stack a strict requirement?',
          promptPt: 'Conhecer todas as ferramentas da stack deles é um requisito rígido?',
          options: [
            'Yes, candidates are rejected immediately if one tool is missing.',
            'No, they are less concerned about knowing every tool upfront.',
            'They did not mention their tech stack at all.'
          ],
          correctIndex: 1,
          explanationPt:
            'Logo no começo: "we\'re less concerned about whether you already know every tool in our stack."'
        }
      ]
    },
    speed: {
      audioText:
        "I'd rather take an extra day to get the migration right than rush it out and break production.",
      translationPt:
        'Eu prefiro tirar um dia extra para acertar a migração do que apressar e quebrar produção.',
      promptEn: 'What is the speaker’s preference regarding the migration?',
      promptPt: 'Qual é a preferência da pessoa em relação à migração?',
      options: [
        'Take an extra day to do it safely instead of rushing and breaking production.',
        'Ship the migration immediately and fix production bugs later.',
        'Cancel the database migration permanently.',
        'Delegate the migration to another team next month.'
      ],
      correctIndex: 0,
      reductionTipPt:
        '"I\'d rather" contrai "would" para /aɪd/, "take an extra" liga /k/ + /ən/, e "rush it out" conecta como /rʌʃɪɾaʊt/.'
    }
  }
]
