export interface RoleplayScenarioPreset {
  id: string
  tag: string
  level: 'B1' | 'B2' | 'C1'
  titlePt: string
  titleEn: string
  persona: string
  scenario: string
  openingLine: string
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
