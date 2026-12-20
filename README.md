# English Checks Desktop (`v2.1.0`)

Estúdio pessoal desktop (Windows) para aquisição ativa de inglês em **General US** — unindo **Listening Comprehension Studio** (incluindo importação de áudios humanos reais), **pronúncia IPA por áudio**, **escrita**, **revisão auditiva com FSRS-4.5**, **trilhas estruturadas CEFR (`A1`–`C1`)**, **conversação por voz com escuta ativa** e **guia interativo de estudo no app**, pensado para falantes de **Português Brasileiro (`pt-BR`)**, com banco **100% local (SQLite + Drizzle ORM)**, Pomodoro na bandeja do Windows e instalador Windows NSIS (`.exe`) com auto-update via GitHub Releases.

---

## Principais Recursos (`v2.1.0`)

- **Escuta Guiada, Importação de Áudio Real & Diagnóstico (`Listening` — General US):**
  - **Guided Listening (Escuta Guiada):** tela dividida (*Ouvir Diálogo* à esquerda + *Aplicar* à direita) com diálogos multi-voz US (`Kore` / `Puck`), 5 etapas progressivas (**Contexto**, **Ideia Principal**, **Detalhes**, **Segmentação em Chunks** com prefetch controlado e **Transcrição** com *connected speech*), sincronização visual expressão ↔ fala e gerador sob demanda por tema (`A1`–`C1`) via Gemini.
  - **Importação de Áudio Real (`.mp3` / `.wav` / `.m4a` / `.ogg` / `.webm`, máx. 10 MB):** importe trechos reais de podcasts, séries ou conversas (15s–90s) via seletor seguro no Main Process, transcreva e segmente em chunks + perguntas com Gemini e ouça a **gravação humana original** no player dedicado (`-5s` / `+5s`, barra de progresso e velocidade `1.0x / 0.85x / 0.75x`).
  - **Listening Diagnostic (Diagnóstico de 4 Dimensões):** avalia separadamente **Reconhecimento Auditivo** (*tap-the-words* sem digitar), **Segmentação (Chunks)**, **Compreensão** e **Velocidade Natural (`1.0x → 0.75x`)**, com **4 baterias curadas offline** (`A2–B1` e `B1–B2`), gerador de baterias inéditas com IA, prefetch sequencial dos 4 áudios e histórico comparativo no SQLite (`listening_diagnostics`) com deltas de evolução e identificação do principal gargalo.
- **Laboratório de Pronúncia & Ditado (4 Modos — General US):**
  - **Toolbar em 2 linhas (`LabToolbar`):** modos e controles de áudio na linha superior; seletor de trilha, filtro adaptativo de categorias (dropdown compacto quando há >6 categorias; chips com quebra de linha nas trilhas específicas) e navegação na linha inferior.
  - **Drills:** prática guiada por trilha e categoria nos formatos **Pronúncia**, **Pares Mínimos**, **Shadowing** (texto oculto) e **Active Recall (`PT-BR → EN`)**.
  - **Modo Frase:** entrada livre de qualquer frase em inglês com geração de IPA General US, tradução `pt-BR`, dica articulatória e envio ao Deck FSRS.
  - **Modo Palavra:** vocabulário isolado com IPA General US, divisão silábica com sílaba tônica (`SCHED-ule`), classe gramatical, significado, exemplo em contexto e áudio independente.
  - **Modo Ditado (`Listening Blind Drill`):** ouça às cegas em **`1.0x / 0.85x / 0.75x`**, transcreva com diff LCS local instantâneo, classifique o motivo da dificuldade em **4 causas** (*Palavra desconhecida*, *Reconhecimento auditivo*, *Segmentação* ou *Interpretação*), receba explicação contextual de *connected speech* com IA, prefetch automático das palavras erradas e atalho de 1 clique para salvar no Phrasebook.
  - **Experiência de Áudio & Microfone:**
    - Pipeline de TTS em 4 camadas: **áudio neural offline (`seed-audio`) → cache LRU local (`userData/tts-cache`, limite `300` clipes) → Gemini TTS sob demanda → fallback Windows SAPI**.
    - Comparação sequencial (**Nativo → Minha Voz**), **Loop de Shadowing**, seletor de velocidade (`1.0x / 0.85x / 0.75x`) e **áudio por clique** em cada palavra da Análise Palavra por Palavra.
    - Captura via Web Audio API / `MediaRecorder` (sem `Web Speech API`) com waveform em tempo real, **VU Meter sob demanda (`Testar Mic`)**, alerta de áudio mudo/baixo/curto e proteção de teto (`60s` / `10 MiB`).
    - Atalhos: `Espaço` (gravar/parar), `R` (refazer), `Ctrl+R` (aleatório), `Enter` (próxima frase).
- **Simulador de Conversação & Entrevistas (`Roleplay Livre` — General US):**
  - Catálogo com **5 cenários prontos** (*Daily Standup*, *Pull Request Review*, *Entrevista Técnica STAR*, *Negociação de Prazo & Escopo*, *Check-in de Viagem & Hotel*) + **criador de cenário personalizado**.
  - **Modo Escuta Ativa (opcional):** oculta a fala do interlocutor até você responder ou clicar em **Revelar legenda**, oferece controle de velocidade (`1.0x / 0.85x / 0.75x`) e **checkpoint rápido de compreensão** (offline no Turno 0 dos presets e gerado na mesma chamada de turno do Gemini com embaralhamento determinístico das alternativas).
  - **Relatório Final com 5 Indicadores Independentes (`0–100`):** avalia separadamente **Listening**, **Speaking**, **Grammar**, **Vocabulary** e **Fluency** (com telemetria real de independência de legenda e acertos nos checkpoints), destacando automaticamente o **Foco prioritário**, expressões salváveis no Phrasebook, correções gramaticais e fonemas críticos em `phoneme_errors`.
- **Phrasebook Pessoal & Audio Flashcards (FSRS-4.5):**
  - Coleção pesquisável de expressões em SQLite (`saved_phrases`, deduplicação *case-insensitive*) com tags legíveis (*Trabalho & Tech*, *Reuniões*, *Phrasal Verbs*, *Viagens*, *Vocabulário*, *Listening*, *Geral*), salvamento direto no **Writing Check**, **Cheat Sheets**, **Ditado**, **Escuta Guiada** e **Roleplay**, e **exportação CSV compatível com Anki** (UTF-8 com BOM).
  - **Audio Flashcards (`Revisar por Áudio`):** frente somente com áudio em General US (`1.0x / 0.85x / 0.75x`, auto-play, prefetch dos próximos 3 cartões e atalhos `Espaço` / `Enter` / `1–4`), verso com texto/IPA/tradução e agendamento FSRS-4.5 dedicado por reconhecimento auditivo.
- **Rich Curriculum Engine (Trilhas `A1`–`C1`):**
  - Inclui a trilha offline **Listening Foundations (`A1`)** com 3 lições completas + 8 Quick Drills `A1` e o tipo de atividade independente **`listening_comprehension`** (compreensão auditiva determinística separada de pronúncia).
  - Modelo SQLite em 3 níveis (`learning_tracks` → `lessons` → `lesson_activities`) + histórico de tentativas (`lesson_activity_attempts`), **Pre-Lesson Cheat Sheet**, **Starter Chips** e player em 5 etapas.
  - **"+ Criar Trilha de um Conteúdo Meu":** transforma artigos técnicos, anotações ou transcrições em trilhas offline (`A1`–`C1`) via Gemini.
- **Revisão de Escrita (`Writing Check`):**
  - Avaliação por contexto (*Trabalho / Tech*, *E-mail*, *Conversa*, *Acadêmico*) com nota de naturalidade, versão corrigida, alternativas naturais, explicações de interferências do português (`Ctrl+Enter`) e salvamento no Phrasebook.
- **Deck FSRS-4.5, Erros Recorrentes, Progresso & Listening Analytics:**
  - Algoritmo **FSRS-4.5** (`new | learning | review | relearning`, retenção-alvo `90%`) com ordenação automática por prioridade e gerador de treinos com IA.
  - Painel **Erros Recorrentes de Pronúncia** deduplicado por palavra com **Ouvir US**, **Praticar** e **Resolver**, além de gráficos longitudinais (`14`/`30` dias).
  - **Listening Analytics (`Progresso → Listening`):** consolida a evolução das 4 dimensões de escuta (média vs. último diagnóstico + delta), taxa de sucesso direto em `1.0x` vs. `0.75x`, acurácia dos Audio Flashcards FSRS e gargalo dominante com atalhos diretos para agir.
- **Guia Interativo de Uso (`? Guia`), Pomodoro, Quick Check (`Ctrl+Shift+E`) & Backup:**
  - **Guia Interativo no App (`? Guia` na barra superior):** abre automaticamente na explicação da tela ativa, com passo a passo detalhado de todas as 8 telas, **Rotina Diária de 15–20 min** com navegação rápida e tabela completa de atalhos (`PT-BR` e `EN`).
  - Timer centralizado no Main Process baseado em **`deadline` absoluto (`Date.now()`)**, sincronizado com o Windows System Tray.
  - Janela flutuante `Quick Check Overlay` (`560x340`, `alwaysOnTop`) para checagem rápida de pronúncia ou gramática com botão **Copiar**.
  - Bilíngue (`PT-BR` / `EN`), seletor de modelo Gemini + fallback automático de cota (`429`), backup/restauração SQLite (`.db` online com validação WAL/`quick_check`/`foreign_key_check` e `.json` versionado) e auto-update via GitHub Releases (`electron-updater`).

---

## Arquitetura e Segurança

```text
src/
├── main/        # Main Process (Electron, SQLite/Drizzle + migrations, @google/genai, safeStorage, TTS cache, Pomodoro, Tray, Updater)
├── preload/     # Ponte segura (contextBridge -> window.englishChecks) com sandbox: true
├── renderer/    # Interface React 19 + TypeScript + Tailwind CSS v4 + Lucide Icons
└── shared/      # Canais IPC, helpers puros e contratos Zod (Single Source of Truth)
```

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`.
- **Hardening de fronteiras Electron/IPC:**
  - Todos os handlers IPC passam por validação central de origem do frame (`isAuthorizedIpcSender` em `src/main/ipc/safe-handle.ts`), validação de payload `Zod` e retorno padronizado `{ ok: true, data } | { ok: false, error }`.
  - Links externos são filtrados por protocolo (`https:` e `mailto:`) via `isAllowedExternalUrl` antes de `shell.openExternal`.
  - Payloads de áudio são validados como `Uint8Array` não-vazio com limite de `10 MiB` (`MAX_AUDIO_PAYLOAD_BYTES`) e duração máxima de `60s`.
- O SDK `@google/genai` executa exclusivamente no **Main Process**; a chave da API do usuário é criptografada via Electron `safeStorage` assíncrono (Windows DPAPI) em `userData`.

---

## Pré-requisitos e Execução

- **Sistema:** Windows 11 (ou Windows 10 x64)
- **Node.js:** `>= 22.12.0` (CI validado em Node `24 LTS`)

```powershell
# 1. Instalar dependências (postinstall executa install-electron automaticamente)
npm install

# 2. Rodar em desenvolvimento
npm run dev
```

### Scripts Disponíveis

- `npm run dev` — inicia `electron-vite` em modo desenvolvimento.
- `npm run typecheck` — executa `tsc --noEmit` separado para Node (`tsconfig.node.json`) e Web (`tsconfig.web.json`).
- `npm test` — executa os testes unitários e de contrato (`node --test tests/*.test.ts` — `84` testes em `20` suítes).
- `npm run test:integration` — executa os testes de integração SQLite/Drizzle (`tsx --test tests/integration/*.test.ts` — `13` testes em `1` suíte).
- `npm run test:smoke:e2e` — executa smoke E2E no binário Windows empacotado via `scripts/smoke-e2e.ps1` (`agent-desktop`).
- `npm run generate:tracks` — regenera `curriculum-seed.json` via Gemini (`scripts/generate-tracks.ts`).
- `npm run generate:seed-audio` — sintetiza clipes WAV offline do currículo (`scripts/generate-seed-audio.ts`).
- `npm run build` — gera o build de produção em `out/`.
- `npm run dist:dir` — empacota o diretório unpacked em `dist/win-unpacked/`.
- `npm run dist:win` — gera o instalador Windows NSIS (`.exe`) em `dist/` via `electron-builder.yml`.
- `npm run audit:deps` — executa auditoria de dependências (`npm audit`).

---

## Configuração da Gemini API Key

1. **Recomendado:** abra o app, clique no ícone de **engrenagem (Configurações)** na barra superior e salve sua chave do [Google AI Studio](https://aistudio.google.com/) — ela será criptografada localmente via `safeStorage`.
2. **Alternativa em desenvolvimento:** copie `.env.example` para `.env` na raiz e preencha `GEMINI_API_KEY`. Nunca faça commit do `.env`.

---

## CI/CD e Releases

- O workflow [`.github/workflows/release.yml`](.github/workflows/release.yml) é acionado por tags `v*.*.*` em `windows-latest`:
  1. Verifica correspondência entre a tag Git e a versão em `package.json`.
  2. Executa `npm run typecheck`, `npm test` e `npm run test:integration`.
  3. Reconstrói `better-sqlite3` para o ABI do Electron (`@electron/rebuild`).
  4. Empacota o instalador NSIS (`English-Checks-Setup-<versao>-x64.exe`, `.blockmap` e `latest.yml`) e publica uma única GitHub Release de forma atômica via `gh release`.
