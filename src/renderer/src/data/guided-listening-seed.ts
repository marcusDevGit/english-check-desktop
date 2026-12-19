import type { GuidedListeningSession } from '../../../shared/guided-listening-contracts.ts'

export const GUIDED_LISTENING_SEED_SESSIONS: readonly GuidedListeningSession[] = [
  {
    id: 'caught-up-at-work',
    titlePt: 'Correria no Trabalho & Ligação Perdida',
    titleEn: 'Caught Up at Work',
    level: 'A2',
    tag: 'general',
    contextPt:
      'Dois amigos conversam no fim da tarde depois que um deles não conseguiu ligar mais cedo.',
    keyExpressions: [
      { expression: 'I was gonna', meaningPt: 'Eu ia (redução natural de "going to")' },
      { expression: 'got caught up', meaningPt: 'acabei ficando enrolado / ocupado' },
      { expression: 'grab dinner', meaningPt: 'sair para jantar / comer algo rápido' }
    ],
    turns: [
      {
        speaker: 'Speaker 1',
        voiceVariant: 'default',
        text: 'Hey, I was gonna call you earlier, but I got caught up at work.',
        translationPt: 'Oi, eu ia te ligar mais cedo, mas acabei ficando enrolado no trabalho.',
        connectedSpeechNotePt:
          '"going to" reduz para "gonna" (/ˈɡʌnə/), e "caught up at" liga os sons de /t/ com flap /ɾ/.',
        chunks: [
          {
            chunk: 'Hey, I was gonna',
            meaningPt: 'Oi, eu ia',
            reductionNote: '"was gonna" soa bem rápido, quase /wəz ˈɡʌnə/.'
          },
          { chunk: 'call you earlier,', meaningPt: 'te ligar mais cedo,' },
          {
            chunk: 'but I got caught up',
            meaningPt: 'mas acabei ficando ocupado',
            reductionNote: '"got caught up" junta tudo com ritmo contínuo.'
          },
          { chunk: 'at work.', meaningPt: 'no trabalho.' }
        ]
      },
      {
        speaker: 'Speaker 2',
        voiceVariant: 'alt',
        text: "No worries at all! Did everything turn out okay with the release?",
        translationPt: 'Sem problema nenhum! Deu tudo certo com a entrega?',
        connectedSpeechNotePt:
          '"worries at all" conecta /z/ + /æ/ + /ɾɔːl/, soando quase como uma única palavra.',
        chunks: [
          { chunk: 'No worries at all!', meaningPt: 'Sem problema nenhum!' },
          {
            chunk: 'Did everything turn out okay',
            meaningPt: 'Deu tudo certo',
            reductionNote: '"turn out" liga o /n/ ao /aʊ/.'
          },
          { chunk: 'with the release?', meaningPt: 'com a entrega?' }
        ]
      },
      {
        speaker: 'Speaker 1',
        voiceVariant: 'default',
        text: 'Yeah, we finally wrapped it up around five. Are you free to grab dinner?',
        translationPt: 'Sim, finalmente encerramos por volta das cinco. Você está livre para jantar?',
        connectedSpeechNotePt:
          '"wrapped it up" conecta como /ræptɪɾʌp/ e "free to" reduz "to" para /tə/.',
        chunks: [
          { chunk: 'Yeah, we finally', meaningPt: 'Sim, finalmente' },
          {
            chunk: 'wrapped it up around five.',
            meaningPt: 'encerramos por volta das cinco.',
            reductionNote: '"wrapped it up" emenda os três termos sem pausa.'
          },
          { chunk: 'Are you free to grab dinner?', meaningPt: 'Você está livre para jantar?' }
        ]
      },
      {
        speaker: 'Speaker 2',
        voiceVariant: 'alt',
        text: "Sounds great! Let's meet at that burger place near the station at seven.",
        translationPt: 'Ótima ideia! Vamos nos encontrar naquela hamburgueria perto da estação às sete.',
        connectedSpeechNotePt:
          '"meet at that" encurta os /t/ finais (stop T) antes das consoantes seguintes.',
        chunks: [
          { chunk: 'Sounds great!', meaningPt: 'Ótima ideia!' },
          { chunk: "Let's meet at that burger place", meaningPt: 'Vamos nos encontrar naquela hamburgueria' },
          { chunk: 'near the station at seven.', meaningPt: 'perto da estação às sete.' }
        ]
      }
    ],
    mainIdeaQuestion: {
      promptEn: "What is the main reason Speaker 1 didn't call earlier?",
      promptPt: 'Qual é o motivo principal pelo qual o Speaker 1 não ligou mais cedo?',
      options: [
        'Their phone battery died during the commute.',
        'They got busy finishing work until late afternoon.',
        'They forgot they had made dinner plans.',
        'They were already eating near the station.'
      ],
      correctIndex: 1,
      explanationPt:
        'Speaker 1 explica logo na primeira fala: "I got caught up at work" e diz que só encerrou por volta das cinco.'
    },
    detailQuestions: [
      {
        promptEn: 'Around what time did Speaker 1 finish work?',
        promptPt: 'Por volta de que horas o Speaker 1 terminou o trabalho?',
        options: ['Around three', 'Around five', 'Around seven'],
        correctIndex: 1,
        explanationPt: 'Na terceira fala: "we finally wrapped it up around five."'
      },
      {
        promptEn: 'Where do they decide to meet for dinner?',
        promptPt: 'Onde eles decidem se encontrar para jantar?',
        options: [
          'At the office cafeteria',
          'At a burger place near the station',
          'At Speaker 2’s apartment'
        ],
        correctIndex: 1,
        explanationPt:
          'Na última fala: "Let\'s meet at that burger place near the station at seven."'
      }
    ]
  },
  {
    id: 'morning-coffee-shop',
    titlePt: 'Pedido na Cafeteria pela Manhã',
    titleEn: 'Morning Coffee Shop Order',
    level: 'A2',
    tag: 'travel',
    contextPt:
      'Um cliente faz um pedido rápido de café da manhã antes de ir para o trabalho em uma cafeteria movimentada.',
    keyExpressions: [
      { expression: 'Can I get', meaningPt: 'Pode me ver / Eu queria (muito comum nos EUA)' },
      { expression: 'for here or to go', meaningPt: 'para consumir aqui ou para viagem' },
      { expression: 'running a bit late', meaningPt: 'estar um pouco atrasado' }
    ],
    turns: [
      {
        speaker: 'Speaker 1',
        voiceVariant: 'default',
        text: 'Good morning! What can I get started for you today?',
        translationPt: 'Bom dia! O que posso preparar para você hoje?',
        connectedSpeechNotePt:
          '"What can I" costuma soar bem rápido como /wʌt kənaɪ/, com "can" reduzido para /kən/.',
        chunks: [
          { chunk: 'Good morning!', meaningPt: 'Bom dia!' },
          {
            chunk: 'What can I get started',
            meaningPt: 'O que posso começar a preparar',
            reductionNote: '"can" fica bem átono (/kən/).'
          },
          { chunk: 'for you today?', meaningPt: 'para você hoje?' }
        ]
      },
      {
        speaker: 'Speaker 2',
        voiceVariant: 'alt',
        text: 'Hi! Can I get a medium iced latte with oat milk, and a blueberry muffin?',
        translationPt: 'Oi! Pode me ver um latte gelado médio com leite de aveia e um muffin de mirtilo?',
        connectedSpeechNotePt:
          '"get a" liga com flap /ɾ/ ("gedda"), e "and a" reduz para /ənə/.',
        chunks: [
          { chunk: 'Hi! Can I get', meaningPt: 'Oi! Pode me ver', reductionNote: '"Can I get a" emenda tudo.' },
          { chunk: 'a medium iced latte', meaningPt: 'um latte gelado médio' },
          { chunk: 'with oat milk,', meaningPt: 'com leite de aveia,' },
          { chunk: 'and a blueberry muffin?', meaningPt: 'e um muffin de mirtilo?' }
        ]
      },
      {
        speaker: 'Speaker 1',
        voiceVariant: 'default',
        text: 'Sure thing! Would you like that muffin warmed up? And is this for here or to go?',
        translationPt: 'Claro! Você gostaria do muffin aquecido? E é para comer aqui ou para viagem?',
        connectedSpeechNotePt:
          '"Would you" frequentemente gera /wʊdʒə/ e "warmed up" liga /d/ + /ʌp/.',
        chunks: [
          { chunk: 'Sure thing!', meaningPt: 'Claro / Com certeza!' },
          {
            chunk: 'Would you like that muffin warmed up?',
            meaningPt: 'Você gostaria desse muffin aquecido?',
            reductionNote: '"Would you" soa como "wudja".'
          },
          { chunk: 'And is this for here or to go?', meaningPt: 'E é para comer aqui ou para viagem?' }
        ]
      },
      {
        speaker: 'Speaker 2',
        voiceVariant: 'alt',
        text: 'Warmed up would be awesome, and to go please. I am running a bit late.',
        translationPt: 'Aquecido seria ótimo, e para viagem por favor. Estou um pouco atrasado.',
        connectedSpeechNotePt:
          '"a bit late" reduz o "t" de "bit" e "running a" conecta /ŋ/ + /ə/.',
        chunks: [
          { chunk: 'Warmed up would be awesome,', meaningPt: 'Aquecido seria ótimo,' },
          { chunk: 'and to go please.', meaningPt: 'e para viagem, por favor.' },
          { chunk: 'I am running a bit late.', meaningPt: 'Estou um pouco atrasado.' }
        ]
      }
    ],
    mainIdeaQuestion: {
      promptEn: 'What is happening in this conversation?',
      promptPt: 'O que está acontecendo nessa conversa?',
      options: [
        'A customer is complaining about a cold drink.',
        'A customer is ordering coffee and a muffin to go.',
        'Two coworkers are planning a lunch meeting.',
        'A barista is asking for a refund.'
      ],
      correctIndex: 1,
      explanationPt:
        'O cliente pede um latte gelado com leite de aveia e um muffin de mirtilo aquecido para viagem.'
    },
    detailQuestions: [
      {
        promptEn: 'What kind of milk did the customer ask for?',
        promptPt: 'Que tipo de leite o cliente pediu?',
        options: ['Almond milk', 'Oat milk', 'Regular whole milk'],
        correctIndex: 1,
        explanationPt: 'Na segunda fala: "a medium iced latte with oat milk".'
      },
      {
        promptEn: 'Why does the customer want the order to go?',
        promptPt: 'Por que o cliente quer o pedido para viagem?',
        options: [
          'Because the shop has no empty tables',
          'Because they are running a bit late',
          'Because they are meeting a friend outside'
        ],
        correctIndex: 1,
        explanationPt: 'Na última fala: "to go please. I am running a bit late."'
      }
    ]
  },
  {
    id: 'quick-sprint-sync',
    titlePt: 'Alinhamento Rápido de Sprint (Dev)',
    titleEn: 'Quick Sprint Sync',
    level: 'B1',
    tag: 'work_tech',
    contextPt:
      'Dois desenvolvedores fazem um alinhamento rápido antes do deploy de uma correção no backend.',
    keyExpressions: [
      { expression: 'take a quick look', meaningPt: 'dar uma olhada rápida' },
      { expression: 'holds up', meaningPt: 'aguenta firme / se sustenta (em testes)' },
      { expression: 'ship it', meaningPt: 'colocar em produção / publicar' }
    ],
    turns: [
      {
        speaker: 'Speaker 1',
        voiceVariant: 'default',
        text: 'Hey, got a minute? I wanted you to take a quick look at the caching fix.',
        translationPt: 'Oi, tem um minuto? Queria que você desse uma olhada rápida na correção do cache.',
        connectedSpeechNotePt:
          '"wanted you" liga /t/ + /j/ e "take a" conecta /k/ + /ə/.',
        chunks: [
          { chunk: 'Hey, got a minute?', meaningPt: 'Oi, tem um minuto?', reductionNote: '"got a" soa como "godda".' },
          { chunk: 'I wanted you to', meaningPt: 'Eu queria que você' },
          { chunk: 'take a quick look', meaningPt: 'desse uma olhada rápida' },
          { chunk: 'at the caching fix.', meaningPt: 'na correção do cache.' }
        ]
      },
      {
        speaker: 'Speaker 2',
        voiceVariant: 'alt',
        text: 'Sure, send me the link. Did you already run the integration suite against staging?',
        translationPt: 'Claro, manda o link. Você já rodou a suíte de integração contra staging?',
        connectedSpeechNotePt:
          '"Did you" costuma fundir para /dɪdʒə/ em fala natural americana.',
        chunks: [
          { chunk: 'Sure, send me the link.', meaningPt: 'Claro, manda o link.' },
          {
            chunk: 'Did you already run',
            meaningPt: 'Você já rodou',
            reductionNote: '"Did you" soa próximo de "didja".'
          },
          { chunk: 'the integration suite against staging?', meaningPt: 'a suíte de integração em staging?' }
        ]
      },
      {
        speaker: 'Speaker 1',
        voiceVariant: 'default',
        text: 'Yeah, everything passed in under two minutes, and memory usage dropped by half.',
        translationPt: 'Sim, tudo passou em menos de dois minutos e o uso de memória caiu pela metade.',
        connectedSpeechNotePt:
          '"passed in" liga o /t/ de "passed" ao /ɪ/ de "in" ("pastin").',
        chunks: [
          { chunk: 'Yeah, everything passed', meaningPt: 'Sim, tudo passou' },
          { chunk: 'in under two minutes,', meaningPt: 'em menos de dois minutos,' },
          { chunk: 'and memory usage dropped by half.', meaningPt: 'e o uso de memória caiu pela metade.' }
        ]
      },
      {
        speaker: 'Speaker 2',
        voiceVariant: 'alt',
        text: 'Nice! If it holds up during QA this afternoon, we can ship it right after standup tomorrow.',
        translationPt: 'Show! Se se sustentar no QA hoje à tarde, podemos publicar logo depois da daily amanhã.',
        connectedSpeechNotePt:
          '"holds up" liga /z/ + /ʌp/ e "right after" reduz o /t/ antes de "after".',
        chunks: [
          { chunk: 'Nice! If it holds up', meaningPt: 'Show! Se aguentar firme' },
          { chunk: 'during QA this afternoon,', meaningPt: 'durante o QA hoje à tarde,' },
          { chunk: 'we can ship it', meaningPt: 'podemos colocar em produção' },
          { chunk: 'right after standup tomorrow.', meaningPt: 'logo após a daily amanhã.' }
        ]
      }
    ],
    mainIdeaQuestion: {
      promptEn: 'What are the two developers discussing?',
      promptPt: 'Sobre o que os dois desenvolvedores estão conversando?',
      options: [
        'Hiring a new QA engineer for the team',
        'Reviewing and deploying a caching fix',
        'Canceling tomorrow’s standup meeting',
        'Migrating the database to a new cloud provider'
      ],
      correctIndex: 1,
      explanationPt:
        'Eles revisam uma correção de cache que reduziu o uso de memória e planejam o deploy após o QA.'
    },
    detailQuestions: [
      {
        promptEn: 'What happened to memory usage after the fix?',
        promptPt: 'O que aconteceu com o uso de memória após a correção?',
        options: [
          'It stayed the same',
          'It dropped by half',
          'It increased slightly'
        ],
        correctIndex: 1,
        explanationPt: 'Na terceira fala: "memory usage dropped by half."'
      },
      {
        promptEn: 'When do they plan to ship the fix if QA goes well?',
        promptPt: 'Quando eles planejam publicar a correção se o QA for bem?',
        options: [
          'Right after standup tomorrow',
          'Tonight at midnight',
          'Next Monday morning'
        ],
        correctIndex: 0,
        explanationPt: 'Na última fala: "we can ship it right after standup tomorrow."'
      }
    ]
  },
  {
    id: 'rescheduling-appointment',
    titlePt: 'Remarcando uma Consulta por Telefone',
    titleEn: 'Rescheduling an Appointment',
    level: 'B1',
    tag: 'general',
    contextPt:
      'Um paciente liga para uma clínica para remarcar uma consulta que conflitou com uma viagem de trabalho.',
    keyExpressions: [
      { expression: 'something came up', meaningPt: 'surgiu um imprevisto' },
      { expression: 'push it back', meaningPt: 'adiar / jogar mais para frente' },
      { expression: 'first thing in the morning', meaningPt: 'logo cedo / primeira coisa da manhã' }
    ],
    turns: [
      {
        speaker: 'Speaker 1',
        voiceVariant: 'default',
        text: 'Hi, I have a dental cleaning booked for Thursday afternoon, but something came up at work.',
        translationPt: 'Oi, tenho uma limpeza dental marcada para quinta à tarde, mas surgiu um imprevisto no trabalho.',
        connectedSpeechNotePt:
          '"came up at" conecta os sons em fluxo único (/keɪmʌpæt/).',
        chunks: [
          { chunk: 'Hi, I have a dental cleaning', meaningPt: 'Oi, tenho uma limpeza dental' },
          { chunk: 'booked for Thursday afternoon,', meaningPt: 'marcada para quinta à tarde,' },
          {
            chunk: 'but something came up at work.',
            meaningPt: 'mas surgiu um imprevisto no trabalho.',
            reductionNote: '"came up" liga /m/ + /ʌ/.'
          }
        ]
      },
      {
        speaker: 'Speaker 2',
        voiceVariant: 'alt',
        text: 'No problem at all. Would you like to push it back to next week instead?',
        translationPt: 'Sem problema nenhum. Você gostaria de adiar para a semana que vem?',
        connectedSpeechNotePt:
          '"push it back" conecta /ʃ/ + /ɪt/ e encurta o /t/ antes de "back".',
        chunks: [
          { chunk: 'No problem at all.', meaningPt: 'Sem problema nenhum.' },
          { chunk: 'Would you like to push it back', meaningPt: 'Você gostaria de adiar' },
          { chunk: 'to next week instead?', meaningPt: 'para a semana que vem?' }
        ]
      },
      {
        speaker: 'Speaker 1',
        voiceVariant: 'default',
        text: 'Yes, please. Do you have anything open on Tuesday, ideally first thing in the morning?',
        translationPt: 'Sim, por favor. Vocês têm algum horário livre na terça, idealmente bem cedo?',
        connectedSpeechNotePt:
          '"Do you" frequentemente se contrai para /djə/ ou /dəjə/ em perguntas rápidas.',
        chunks: [
          { chunk: 'Yes, please.', meaningPt: 'Sim, por favor.' },
          { chunk: 'Do you have anything open on Tuesday,', meaningPt: 'Vocês têm algo livre na terça,' },
          { chunk: 'ideally first thing in the morning?', meaningPt: 'idealmente logo cedo de manhã?' }
        ]
      },
      {
        speaker: 'Speaker 2',
        voiceVariant: 'alt',
        text: "We just had an eight thirty slot open up! I'll move you there and text you a confirmation.",
        translationPt: 'Acabou de abrir uma vaga às 8h30! Vou te mover para lá e enviar uma confirmação por mensagem.',
        connectedSpeechNotePt:
          '"an eight thirty" liga /n/ + /eɪt/ e "open up" liga /n/ + /ʌp/.',
        chunks: [
          { chunk: 'We just had an eight thirty slot', meaningPt: 'Acabamos de ter uma vaga às 8h30' },
          { chunk: 'open up!', meaningPt: 'abrir / ficar disponível!' },
          { chunk: "I'll move you there", meaningPt: 'Vou te mover para lá' },
          { chunk: 'and text you a confirmation.', meaningPt: 'e te mandar uma confirmação por SMS.' }
        ]
      }
    ],
    mainIdeaQuestion: {
      promptEn: 'Why is Speaker 1 calling the clinic?',
      promptPt: 'Por que o Speaker 1 está ligando para a clínica?',
      options: [
        'To ask how much a cleaning costs',
        'To reschedule a Thursday appointment to next week',
        'To cancel their clinic membership permanently',
        'To confirm the clinic’s street address'
      ],
      correctIndex: 1,
      explanationPt:
        'Speaker 1 tinha consulta quinta à tarde, surgiu um imprevisto no trabalho e precisou remarcar.'
    },
    detailQuestions: [
      {
        promptEn: 'What new time did the receptionist offer?',
        promptPt: 'Qual novo horário a recepcionista ofereceu?',
        options: ['Tuesday at 8:30 AM', 'Thursday at 2:30 PM', 'Monday at 9:00 AM'],
        correctIndex: 0,
        explanationPt:
          'Na última fala: "We just had an eight thirty slot open up!" para a terça-feira pedida.'
      },
      {
        promptEn: 'How will the clinic send the confirmation?',
        promptPt: 'Como a clínica vai enviar a confirmação?',
        options: ['By physical mail', 'By text message', 'By calling back later'],
        correctIndex: 1,
        explanationPt: 'Na última fala: "text you a confirmation."'
      }
    ]
  },
  {
    id: 'product-tradeoff-meeting',
    titlePt: 'Trade-off de Escopo em Reunião de Produto',
    titleEn: 'Product Scope Trade-Off',
    level: 'B2',
    tag: 'meetings',
    contextPt:
      'Um gerente de produto e uma engenheira avaliam se vale incluir um filtro avançado na entrega desta sexta.',
    keyExpressions: [
      { expression: 'on track for', meaningPt: 'no prazo / no caminho certo para' },
      { expression: 'cut it close', meaningPt: 'ficar muito em cima da hora / apertado' },
      { expression: 'roll out', meaningPt: 'lançar gradualmente / liberar' }
    ],
    turns: [
      {
        speaker: 'Speaker 1',
        voiceVariant: 'default',
        text: "Before we wrap up, are we still on track for Friday's beta, or should we trim the scope?",
        translationPt: 'Antes de encerrarmos, ainda estamos no prazo para o beta de sexta ou devemos enxugar o escopo?',
        connectedSpeechNotePt:
          '"Before we wrap up" liga /p/ + /ʌp/ e "trim the" reduz "the" para /ðə/.',
        chunks: [
          { chunk: 'Before we wrap up,', meaningPt: 'Antes de encerrarmos,' },
          { chunk: 'are we still on track', meaningPt: 'ainda estamos no prazo' },
          { chunk: "for Friday's beta,", meaningPt: 'para o beta de sexta,' },
          { chunk: 'or should we trim the scope?', meaningPt: 'ou devemos reduzir o escopo?' }
        ]
      },
      {
        speaker: 'Speaker 2',
        voiceVariant: 'alt',
        text: 'The core search is solid, though adding custom filters this week would really cut it close.',
        translationPt: 'A busca principal está sólida, mas adicionar filtros personalizados nesta semana deixaria muito apertado.',
        connectedSpeechNotePt:
          '"cut it close" usa flap /ɾ/ em "cut it" (/kʌɾɪt/) antes de "close".',
        chunks: [
          { chunk: 'The core search is solid,', meaningPt: 'A busca principal está sólida,' },
          { chunk: 'though adding custom filters this week', meaningPt: 'mas adicionar filtros customizados esta semana' },
          {
            chunk: 'would really cut it close.',
            meaningPt: 'deixaria muito apertado / em cima da hora.',
            reductionNote: '"cut it" liga com som de /ɾ/ suave.'
          }
        ]
      },
      {
        speaker: 'Speaker 1',
        voiceVariant: 'default',
        text: "Got it. Let's roll out the core search on Friday and follow up with filters next Tuesday.",
        translationPt: 'Entendido. Vamos lançar a busca principal na sexta e liberar os filtros na terça que vem.',
        connectedSpeechNotePt:
          '"Got it" soa como /ɡɑːɾɪt/ e "roll out" conecta o dark /ɫ/ ao /aʊ/.',
        chunks: [
          { chunk: 'Got it.', meaningPt: 'Entendido.' },
          { chunk: "Let's roll out the core search on Friday", meaningPt: 'Vamos lançar a busca principal na sexta' },
          { chunk: 'and follow up with filters next Tuesday.', meaningPt: 'e seguir com os filtros na próxima terça.' }
        ]
      },
      {
        speaker: 'Speaker 2',
        voiceVariant: 'alt',
        text: "That gives us plenty of breathing room to test edge cases properly. I'll update the ticket.",
        translationPt: 'Isso nos dá bastante folga para testar os casos extremos direito. Vou atualizar o card.',
        connectedSpeechNotePt:
          '"plenty of" reduz para /ˈplɛni əv/ (muitos americanos suavizam o /t/ depois de /n/).',
        chunks: [
          {
            chunk: 'That gives us plenty of breathing room',
            meaningPt: 'Isso nos dá bastante folga / margem',
            reductionNote: '"plenty of" soa quase "plenny-uv".'
          },
          { chunk: 'to test edge cases properly.', meaningPt: 'para testar casos extremos direito.' },
          { chunk: "I'll update the ticket.", meaningPt: 'Vou atualizar a tarefa.' }
        ]
      }
    ],
    mainIdeaQuestion: {
      promptEn: 'What decision did the team make about Friday’s beta?',
      promptPt: 'Qual decisão o time tomou sobre o beta de sexta-feira?',
      options: [
        'Delay the entire beta until next month',
        'Ship core search on Friday and release custom filters next Tuesday',
        'Skip testing edge cases to include custom filters on Friday',
        'Remove search completely from the beta release'
      ],
      correctIndex: 1,
      explanationPt:
        'Eles decidiram lançar a busca principal na sexta e entregar os filtros personalizados na terça seguinte.'
    },
    detailQuestions: [
      {
        promptEn: 'Which part of the feature is already solid?',
        promptPt: 'Qual parte da funcionalidade já está sólida?',
        options: ['Custom filters', 'The core search', 'The billing dashboard'],
        correctIndex: 1,
        explanationPt: 'Na segunda fala: "The core search is solid".'
      },
      {
        promptEn: 'What will Speaker 2 do right after the meeting?',
        promptPt: 'O que o Speaker 2 vai fazer logo depois da reunião?',
        options: [
          'Update the ticket',
          'Email all beta customers',
          'Cancel the Tuesday release'
        ],
        correctIndex: 0,
        explanationPt: 'Na última fala: "I\'ll update the ticket."'
      }
    ]
  }
]
