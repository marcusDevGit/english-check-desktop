import type { RoleplayListeningCheck } from '../../../shared/roleplay-utils'

export interface RoleplayScenarioPreset {
  id: string
  tag: string
  level: 'B1' | 'B2' | 'C1'
  titlePt: string
  titleEn: string
  persona: string
  scenario: string
  openingLine: string
  openingListeningCheckPt: RoleplayListeningCheck
  openingListeningCheckEn: RoleplayListeningCheck
  objectives: string[]
  starterChips: string[]
}

export const ROLEPLAY_SCENARIO_PRESETS: readonly RoleplayScenarioPreset[] = [
  {
    id: 'daily-standup',
    tag: 'meetings',
    level: 'B1',
    titlePt: 'Daily Standup (Tech)',
    titleEn: 'Daily Standup (Tech)',
    persona: 'Engineering Manager (General US)',
    scenario:
      'Morning standup with your engineering team. Share what you finished yesterday, what you are working on today, and one blocker that needs review.',
    openingLine:
      "Morning! Thanks for hopping on. What's your quick update from yesterday, and is anything blocking you today?",
    openingListeningCheckPt: {
      questionPt: 'O que o gerente acabou de pedir nesta abertura?',
      options: [
        'Um resumo de ontem e se há algum impedimento hoje',
        'Que você reagende a reunião para amanhã',
        'Uma estimativa de custos do projeto'
      ],
      correctIndex: 0
    },
    openingListeningCheckEn: {
      questionPt: 'What did the manager just ask for?',
      options: [
        'A quick update from yesterday and any blockers today',
        'To reschedule the standup to tomorrow',
        'A budget estimate for the quarter'
      ],
      correctIndex: 0
    },
    objectives: [
      'Share one completed task from yesterday',
      'Explain your main focus for today',
      'Mention a blocker or ask for a quick review'
    ],
    starterChips: [
      'Yesterday I wrapped up',
      'Today I am focusing on',
      'I am currently blocked on'
    ]
  },
  {
    id: 'pr-review',
    tag: 'work_tech',
    level: 'B2',
    titlePt: 'Revisão de Pull Request',
    titleEn: 'Pull Request Review',
    persona: 'Senior Staff Engineer (General US)',
    scenario:
      'A senior engineer left comments questioning your database query and component structure on a Pull Request. Walk them through your trade-offs calmly and agree on a clean next step.',
    openingLine:
      "Hey, I took a look at your PR. Overall it's solid, but I'm wondering if we should refactor that repository query before merging. What do you think?",
    openingListeningCheckPt: {
      questionPt: 'Qual foi o ponto levantado pelo engenheiro sobre o PR?',
      options: [
        'O PR foi rejeitado por falhar nos testes de interface',
        'Ele cogitou refatorar a query do repository antes do merge',
        'Ele pediu para remover toda a camada de banco de dados'
      ],
      correctIndex: 1
    },
    openingListeningCheckEn: {
      questionPt: 'What concern did the senior engineer raise about the PR?',
      options: [
        'The PR failed UI snapshot tests',
        'Whether to refactor the repository query before merging',
        'Removing the database layer completely'
      ],
      correctIndex: 1
    },
    objectives: [
      'Explain the reasoning behind your implementation',
      'Acknowledge a valid concern or trade-off',
      'Propose a concrete next step before merging'
    ],
    starterChips: [
      'That is a fair point, the reason I went with',
      'I kept it simple for now because',
      'How about I update that part and push a follow-up commit?'
    ]
  },
  {
    id: 'tech-interview-star',
    tag: 'work_tech',
    level: 'B2',
    titlePt: 'Entrevista Técnica (Método STAR)',
    titleEn: 'Technical Interview (STAR Method)',
    persona: 'Hiring Manager at a US Tech Company',
    scenario:
      'Behavioral & technical interview. Answer a question about a tough bug or tight deadline using the STAR structure (Situation, Task, Action, Result).',
    openingLine:
      'Tell me about a time you ran into an unexpected technical issue close to a release. How did you handle it, and what was the outcome?',
    openingListeningCheckPt: {
      questionPt: 'Sobre qual experiência o entrevistador pediu para você falar?',
      options: [
        'Um conflito salarial em uma promoção anterior',
        'Sua formação acadêmica e certificações',
        'Um problema técnico inesperado perto de um lançamento e o resultado'
      ],
      correctIndex: 2
    },
    openingListeningCheckEn: {
      questionPt: 'What experience did the interviewer ask you to describe?',
      options: [
        'A salary negotiation during a promotion',
        'Your university degrees and certifications',
        'An unexpected technical issue near a release and its outcome'
      ],
      correctIndex: 2
    },
    objectives: [
      'Describe the situation and technical problem clearly',
      'Explain the concrete actions you took',
      'Highlight the measurable result or lesson learned'
    ],
    starterChips: [
      'In my last project, we ran into an issue where',
      'I decided to isolate the root cause by',
      'As a result, we shipped on time and'
    ]
  },
  {
    id: 'deadline-negotiation',
    tag: 'meetings',
    level: 'C1',
    titlePt: 'Negociação de Prazo & Escopo',
    titleEn: 'Deadline & Scope Negotiation',
    persona: 'Product Manager (General US)',
    scenario:
      'Your PM wants to add a new feature to Friday’s release. Push back politely, explain the delivery risk, and propose a phased alternative.',
    openingLine:
      "Hey, sales just asked if we can squeeze the CSV export into Friday's release too. Do you think we can make that happen?",
    openingListeningCheckPt: {
      questionPt: 'O que o Product Manager está perguntando?',
      options: [
        'Se dá para encaixar a exportação CSV na entrega de sexta-feira',
        'Se podemos cancelar a entrega de sexta-feira por completo',
        'Se o time de vendas já concluiu a importação de CSV'
      ],
      correctIndex: 0
    },
    openingListeningCheckEn: {
      questionPt: 'What is the Product Manager asking?',
      options: [
        'Whether we can squeeze CSV export into Friday’s release',
        'Whether to cancel Friday’s release completely',
        'Whether the sales team already finished building CSV import'
      ],
      correctIndex: 0
    },
    objectives: [
      'Acknowledge the business value of the request',
      'Explain the technical risk to the Friday deadline',
      'Offer a phased scope or realistic timeline'
    ],
    starterChips: [
      'I totally see why that would help the team, however',
      'If we include it this week, the main risk is',
      'What if we ship the core fix on Friday and'
    ]
  },
  {
    id: 'travel-checkin',
    tag: 'travel',
    level: 'B1',
    titlePt: 'Check-in de Viagem & Hotel',
    titleEn: 'Travel & Hotel Check-in',
    persona: 'Hotel Front Desk Agent in New York',
    scenario:
      'You arrived late after a delayed flight and there is a small mix-up with your room preference. Resolve it politely and ask about breakfast and late checkout.',
    openingLine:
      'Welcome in! I see your reservation under your name, though it looks like we currently have you in a double room instead of a queen. How can I help make your stay comfortable?',
    openingListeningCheckPt: {
      questionPt: 'Qual foi o imprevisto mencionado na recepção do hotel?',
      options: [
        'A reserva foi cancelada por causa do atraso do voo',
        'A reserva está num quarto double em vez de queen',
        'O restaurante do hotel está fechado para reforma'
      ],
      correctIndex: 1
    },
    openingListeningCheckEn: {
      questionPt: 'What mix-up did the front desk agent mention?',
      options: [
        'The reservation was cancelled due to the delayed flight',
        'The reservation is set for a double room instead of a queen',
        'The hotel restaurant is closed for renovation'
      ],
      correctIndex: 1
    },
    objectives: [
      'Clarify your room preference politely',
      'Ask about breakfast hours or Wi-Fi',
      'Request a late checkout option'
    ],
    starterChips: [
      'Thanks for checking—if possible, I would prefer',
      'Could you let me know what time breakfast starts?',
      'Would it be possible to arrange a late checkout?'
    ]
  }
]
