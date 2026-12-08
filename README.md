# English Checks Desktop (`v1.7.0`)

Estúdio pessoal desktop (Windows) para treino de **pronúncia**, **listening**, **escrita**, **vocabulário** e **conversação por voz em inglês (General US)**, com avaliação por IA focada em falantes de **Português Brasileiro (`pt-BR`)**, repetição espaçada **FSRS-4.5**, Pomodoro integrado à bandeja do Windows, currículo estruturado offline CEFR (`A2`–`C1`), suíte de testes automatizados e instalador Windows NSIS (`.exe`) com auto-update via GitHub Releases.

---

## Principais Recursos (`v1.7.0`)

- **Laboratório de Pronúncia & Listening (4 Modos — General US):**
  - **Drills:** prática guiada por trilha e categoria nos formatos **Pronúncia**, **Pares Mínimos**, **Shadowing** (texto oculto) e **Active Recall (`PT-BR → EN`)**.
  - **Modo Frase:** entrada livre de qualquer frase em inglês com geração de IPA General US, tradução `pt-BR`, dica articulatória e envio ao Deck FSRS.
  - **Modo Palavra:** estudo de vocabulário isolado com IPA General US, divisão silábica com sílaba tônica (`SCHED-ule`), classe gramatical, significado, frase de exemplo em contexto, áudio independente (palavra e exemplo) e seletor de alvo de gravação.
  - **Modo Ditado (`Listening Blind Drill`):** ouça às cegas em `1.0x` ou `0.8x`, transcreva e receba diff visual palavra por palavra (alinhamento LCS local, instantâneo e offline), atualização automática no FSRS e explicação opcional de *connected speech* com IA.
  - **Experiência de Áudio & Microfone:**
    - Pipeline de TTS em camadas: **áudio neural offline pré-gerado (`seed-audio`) → cache LRU local (`userData/tts-cache`, limite 150 clipes) → Gemini TTS sob demanda → fallback Windows SAPI**.
    - Comparação sequencial (**Nativo → Minha Voz**), **Loop de Shadowing**, seletor de velocidade (`1.0x`/`0.8x`) e **áudio por clique** em cada palavra da Análise Palavra por Palavra.
    - Captura via Web Audio API / `MediaRecorder` (sem `Web Speech API`) com waveform em tempo real, **VU Meter sob demanda (`Testar Mic`)**, alerta de áudio mudo/baixo/curto e proteção de teto (`60s` / `10 MiB`).
    - Atalhos: `Espaço` (gravar/parar), `R` (refazer), `Ctrl+R` (aleatório), `Enter` (próxima frase).
- **Simulador de Conversação & Entrevistas por Voz (`Roleplay Livre`):**
  - Catálogo com **5 cenários prontos** (*Daily Standup*, *Pull Request Review*, *Entrevista Técnica STAR*, *Negociação de Prazo & Escopo*, *Check-in de Viagem & Hotel*) + **criador de cenário personalizado**.
  - Conversa multi-turno por voz ou texto com toggle **Auto-falar US** e objetivos verificáveis.
  - Relatório final com score geral, resumo em `pt-BR`, expressões naturais salváveis no Phrasebook com 1 clique, destaques de gramática e registro automático de fonemas críticos em `phoneme_errors`.
- **Phrasebook Pessoal:**
  - Coleção pesquisável de expressões úteis em SQLite (`saved_phrases`, deduplicação *case-insensitive*) com filtros por tags legíveis (*Trabalho & Tech*, *Reuniões*, *Phrasal Verbs*, *Viagens*, *Vocabulário*, *Geral*).
  - Atalhos **"Salvar"** direto no **Writing Check**, nos **Cheat Sheets** das trilhas e no relatório do **Roleplay**.
  - Playback **Ouvir US**, atalho **Praticar no Lab** (abrindo no Modo Palavra ou Modo Frase) e **exportação CSV compatível com Anki** (UTF-8 com BOM).
- **Rich Curriculum Engine (Trilhas `A2`–`C1`):**
  - Pipeline *build-time* (`npm run generate:tracks`) validado por Zod gerando `curriculum-seed.json` 100% offline.
  - Modelo SQLite em 3 níveis (`learning_tracks` → `lessons` → `lesson_activities`) + histórico de tentativas (`lesson_activity_attempts`), **Pre-Lesson Cheat Sheet**, **Starter Chips** e player em 5 etapas (**Shadowing**, **Listening Repeat**, **Open Q&A**, **Micro-Writing** e **Roleplay**).
  - **"+ Criar Trilha de um Conteúdo Meu":** transforma artigos técnicos, anotações ou transcrições em trilhas offline via Gemini.
- **Revisão de Escrita (`Writing Check`):**
  - Avaliação por contexto (*Trabalho / Tech*, *E-mail*, *Conversa*, *Acadêmico*) com nota de naturalidade, versão corrigida, alternativas naturais, explicações de calques do português (`Ctrl+Enter`) e salvamento no Phrasebook.
- **Deck FSRS-4.5, Erros Recorrentes & Progresso Longitudinal:**
  - Algoritmo **FSRS-4.5** (`new | learning | review | relearning`, estabilidade, dificuldade, retenção-alvo `90%`) com ordenação automática por prioridade de revisão e gerador de treinos personalizados com IA.
  - Painel **Erros Recorrentes de Pronúncia** deduplicado por palavra com ações **Ouvir US**, **Praticar** e **Resolver**.
  - Gráficos longitudinais de evolução (`14`/`30` dias), progresso por categoria fonética e histórico de sessões.
- **Pomodoro Avançado & Windows System Tray:**
  - Timer centralizado no Main Process baseado em **`deadline` absoluto (`Date.now()`)** (preciso mesmo após suspensão do Windows), com foco, pausa curta, pausa longa, ciclos e meta diária configuráveis.
  - Ícone na bandeja do Windows com tooltip ao vivo e menu de contexto; fechar a janela oculta para a bandeja mantendo `Ctrl+Shift+E` ativo.
- **Quick Check Overlay (`Ctrl+Shift+E`):**
  - Janela flutuante compacta (`560x340`, `alwaysOnTop`) para checagem rápida de pronúncia ou gramática de qualquer tela do Windows, com seleção livre e botão **Copiar** nos resultados (`Esc` limpa a gravação e oculta).
- **Configurações, Backup & Auto-Update:**
  - Bilíngue (`PT-BR` / `EN`), seletor de modelo Gemini + fallback automático de cota, gestão do cache TTS e verificação de atualizações via GitHub Releases (`electron-updater`).
  - **Backup & Restauração SQLite:** exportação e restauração em `.db` (via SQLite Online Backup API com staging WAL, `quick_check`, `foreign_key_check` e rollback automático) e `.json` versionado.

---

## Arquitetura e Segurança

```text
src/
├── main/        # Main Process (Electron, SQLite/Drizzle + migrations, @google/genai, safeStorage, TTS cache, Pomodoro, Tray, Updater)
├── preload/     # Ponte segura (contextBridge -> window.englishChecks) com sandbox: true
├── renderer/    # Interface React 19 + TypeScript + Tailwind CSS v4 + Lucide Icons
└── shared/      # Canais IPC e contratos Zod (Single Source of Truth)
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
- `npm test` — executa os testes unitários e de contrato (`node --test tests/*.test.ts` — `59` testes em `14` suítes).
- `npm run test:integration` — executa os testes de integração SQLite/Drizzle (`tsx --test tests/integration/*.test.ts` — `10` testes em `1` suíte).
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
