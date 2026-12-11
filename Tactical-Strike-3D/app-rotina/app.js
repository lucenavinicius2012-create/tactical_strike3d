(() => {
  "use strict";

  const STORAGE_KEY = "rotinafoco_pro_v2";
  const TIMER_RING_CIRCUMFERENCE = 2 * Math.PI * 114; // r = 114

  const VIEW_TITLES = {
    routine: "Painel de Produtividade",
    studies: "O que Estudar — Trilhas & Assuntos",
    finance: "Finanças Pessoais & Estudos",
    english: "Inglês Diário & Vocabulário",
    focus: "Modo Foco — Pomodoro",
    settings: "Ajustes & Backup",
  };

  const CATEGORY_META = {
    ingles: { label: "🇬🇧 Inglês", pill: "violet", emoji: "🇬🇧" },
    financas: { label: "💰 Finanças", pill: "amber", emoji: "💰" },
    estudos: { label: "📚 Estudos", pill: "sky", emoji: "📚" },
    produtividade: { label: "⚡ Produtividade", pill: "emerald", emoji: "⚡" },
    saude: { label: "🏃 Saúde", pill: "rose", emoji: "🏃" },
  };

  const PERIOD_LABELS = {
    manha: "☀️ Manhã",
    tarde: "🌤️ Tarde",
    noite: "🌙 Noite",
  };

  const MODE_LABELS = {
    focus: "MODO FOCO",
    short: "PAUSA CURTA",
    long: "PAUSA LONGA",
  };

  const ENGLISH_SKILLS = [
    { id: "listening", title: "🎧 Listening", desc: "15 min de áudio/vídeo em inglês" },
    { id: "reading", title: "📖 Reading", desc: "Ler 1 artigo curto ou diálogo" },
    { id: "writing", title: "✍️ Writing", desc: "Escrever 5 frases ou resumo do dia" },
    { id: "speaking", title: "🗣️ Speaking", desc: "5 min de shadowing em voz alta" },
  ];

  // Rotina diária produtiva pronta para usar
  const DEFAULT_TASKS = [
    {
      id: "r1",
      title: "Acordar, hidratar e definir 3 prioridades (MIT)",
      time: "06:30",
      period: "manha",
      category: "produtividade",
      priority: "alta",
      duration: 15,
      subject: "Planejamento de Alta Performance (Método MIT)",
      plan: "Beber 500 ml de água, ficar 10 min sem redes sociais e escolher as 3 tarefas mais importantes do dia.",
    },
    {
      id: "r2",
      title: "Inglês — Listening Ativo + Vocabulário",
      time: "07:00",
      period: "manha",
      category: "ingles",
      priority: "alta",
      duration: 30,
      subject: "Present Perfect vs Past Simple + Expressões do Dia a Dia",
      plan: "Assistir 15 min de vídeo com legenda em inglês, anotar 5 frases úteis no Caderno de Inglês e repetir em voz alta (Shadowing).",
    },
    {
      id: "r3",
      title: "Bloco Deep Work — Foco Profundo sem Distrações",
      time: "08:00",
      period: "manha",
      category: "estudos",
      priority: "alta",
      duration: 50,
      subject: "Projeto Principal / Estudo Técnico Prioritário",
      plan: "Celular no modo avião. Fazer 2 blocos de 25 min focando na entrega mais difícil do dia (regra 80% prática / 20% teoria).",
    },
    {
      id: "r4",
      title: "Finanças — Check-in Diário & Estudo Prático",
      time: "10:30",
      period: "manha",
      category: "financas",
      priority: "media",
      duration: 20,
      subject: "Regra 50/30/20, Reserva de Emergência e Juros Compostos",
      plan: "Registrar gastos das últimas 24h na aba Finanças, conferir limite semanal e estudar 1 tópico da trilha de Finanças.",
    },
    {
      id: "r5",
      title: "Estudo Ativo — Revisão Espaçada + Exercícios",
      time: "14:00",
      period: "tarde",
      category: "estudos",
      priority: "media",
      duration: 40,
      subject: "Técnica Feynman & Resolução de Problemas",
      plan: "Revisar o que estudou ontem sem consultar o resumo, resolver exercícios práticos e explicar o tema em voz alta em 2 minutos.",
    },
    {
      id: "r6",
      title: "Inglês — Prática de Escrita e Fala (Output)",
      time: "16:30",
      period: "tarde",
      category: "ingles",
      priority: "media",
      duration: 20,
      subject: "Conversação Cotidiana & Phrasal Verbs Essenciais",
      plan: "Escrever 5 frases contando como foi seu dia em inglês usando pelo menos 2 phrasal verbs (ex: figure out, give up, look forward to).",
    },
    {
      id: "r7",
      title: "Treino Físico / Caminhada Energizante",
      time: "18:00",
      period: "tarde",
      category: "saude",
      priority: "normal",
      duration: 40,
      subject: "Energia Mental & Consistência Física",
      plan: "30 a 45 min de treino, musculação ou caminhada acelerada. Opcional: ouvir podcast leve em inglês durante o exercício.",
    },
    {
      id: "r8",
      title: "Finanças — Fechamento do Dia & Revisão de Metas",
      time: "20:00",
      period: "noite",
      category: "financas",
      priority: "normal",
      duration: 10,
      subject: "Controle de Impulsos & Acompanhamento de Saldo",
      plan: "Conferir se todas as despesas de hoje foram registradas e revisar quanto falta para a meta mensal de economia.",
    },
    {
      id: "r9",
      title: "Leitura + Preparar o Dia Seguinte",
      time: "21:15",
      period: "noite",
      category: "produtividade",
      priority: "normal",
      duration: 20,
      subject: "Revisão Noturna & Qualidade do Sono",
      plan: "Ler 10 a 15 páginas de um livro, organizar a mesa e já deixar definida a tarefa #1 de amanhã cedo.",
    },
  ];

  // Trilhas estruturadas: Assunto + O que estudar
  const DEFAULT_STUDIES = [
    {
      id: "st_en_1",
      category: "ingles",
      title: "Base Sólida: Tempos Verbais Mais Usados",
      duration: 30,
      items: [
        { text: "Simple Present (rotina e fatos) vs Present Continuous (agora)", done: false },
        { text: "Simple Past (ações finalizadas) + 20 verbos irregulares principais", done: false },
        { text: "Present Perfect (experiências e ações ligadas ao presente)", done: false },
        { text: "Futuro com Will vs Going to em frases da sua própria rotina", done: false },
      ],
    },
    {
      id: "st_en_2",
      category: "ingles",
      title: "Listening, Pronúncia & Shadowing",
      duration: 25,
      items: [
        { text: "Escolher vídeo curto (3–5 min) com áudio nativo e legenda em inglês", done: false },
        { text: "Ouvir 1ª vez sem pausa para entender o contexto geral", done: false },
        { text: "Ouvir 2ª vez pausando e repetindo a entonação em voz alta (Shadowing)", done: false },
        { text: "Anotar 5 expressões novas no Caderno de Vocabulário", done: false },
      ],
    },
    {
      id: "st_en_3",
      category: "ingles",
      title: "Phrasal Verbs & Conectivos para Falar Naturalmente",
      duration: 25,
      items: [
        { text: "Conectivos essenciais: however, although, actually, instead, therefore", done: false },
        { text: "Phrasal verbs práticos: figure out, set up, carry on, run out of, catch up", done: false },
        { text: "Criar 1 mini-diálogo de trabalho/estudo usando 5 expressões novas", done: false },
      ],
    },
    {
      id: "st_fin_1",
      category: "financas",
      title: "Organização & Método 50 / 30 / 20",
      duration: 20,
      items: [
        { text: "Mapear toda a renda líquida mensal e listar custos fixos obrigatórios", done: false },
        { text: "Separar gastos em: 50% Essenciais, 30% Desejos e 20% Investimentos", done: false },
        { text: "Cortar assinaturas inúteis e definir teto semanal para gastos variáveis", done: false },
      ],
    },
    {
      id: "st_fin_2",
      category: "financas",
      title: "Reserva de Emergência & Renda Fixa Básica",
      duration: 25,
      items: [
        { text: "Calcular custo de vida mensal × 6 meses para definir meta da reserva", done: false },
        { text: "Entender o que é Taxa Selic, CDI e liquidez diária", done: false },
        { text: "Comparar Tesouro Selic vs CDB 100% CDI com liquidez diária", done: false },
        { text: "Entender proteção do FGC e imposto regressivo da Renda Fixa", done: false },
      ],
    },
    {
      id: "st_fin_3",
      category: "financas",
      title: "Juros Compostos, Inflação (IPCA) & Longo Prazo",
      duration: 30,
      items: [
        { text: "Simular aportes mensais constantes por 5, 10 e 20 anos (poder do tempo)", done: false },
        { text: "Diferenciar rendimento nominal vs ganho real acima da inflação (IPCA)", done: false },
        { text: "Conhecer conceitos iniciais de diversificação (Renda Fixa, FIIs, ETFs)", done: false },
      ],
    },
    {
      id: "st_est_1",
      category: "estudos",
      title: "Aprender Mais Rápido: Estudo Ativo & Revisão Espaçada",
      duration: 25,
      items: [
        { text: "Aplicar Técnica Feynman: explicar o assunto de forma simples sem ler", done: false },
        { text: "Usar Active Recall (fazer perguntas a si mesmo em vez de só reler)", done: false },
        { text: "Revisar em ciclos de 1 dia, 7 dias e 30 dias para fixar na memória longa", done: false },
      ],
    },
  ];

  const DEFAULT_VOCAB = [
    { id: "v1", en: "Figure out", pt: "Descobrir / resolver", note: "I need to figure out how to organize my routine." },
    { id: "v2", en: "Keep track of", pt: "Acompanhar / controlar", note: "I keep track of my daily expenses." },
    { id: "v3", en: "Pay off", pt: "Valer a pena / quitar", note: "Studying every day will pay off soon." },
  ];

  const DEFAULT_TRANSACTIONS = [
    { id: "tx1", desc: "Exemplo: Salário / Renda", amount: 3000, type: "income", bucket: "renda", date: getTodayKey() },
    { id: "tx2", desc: "Exemplo: Mercado (Essencial)", amount: 350, type: "expense", bucket: "essencial", date: getTodayKey() },
    { id: "tx3", desc: "Exemplo: Aporte Reserva Selic", amount: 600, type: "expense", bucket: "investimento", date: getTodayKey() },
  ];

  // Utilitários
  function getTodayKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function formatDisplayDate() {
    return new Intl.DateTimeFormat("pt-BR", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(new Date());
  }

  function formatBRL(value) {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(Number(value) || 0);
  }

  function createDefaultState() {
    return {
      tasks: DEFAULT_TASKS.map((t) => ({ ...t })),
      studies: DEFAULT_STUDIES.map((s) => ({
        ...s,
        items: s.items.map((it) => ({ ...it })),
      })),
      transactions: DEFAULT_TRANSACTIONS.map((tx) => ({ ...tx })),
      vocab: DEFAULT_VOCAB.map((v) => ({ ...v })),
      history: {},
      settings: {
        focusMin: 25,
        shortMin: 5,
        longMin: 15,
        sound: true,
        autoComplete: true,
      },
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const base = createDefaultState();
      return {
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : base.tasks,
        studies: Array.isArray(parsed.studies) ? parsed.studies : base.studies,
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : base.transactions,
        vocab: Array.isArray(parsed.vocab) ? parsed.vocab : base.vocab,
        history: parsed.history && typeof parsed.history === "object" ? parsed.history : {},
        settings: { ...base.settings, ...(parsed.settings || {}) },
      };
    } catch {
      return createDefaultState();
    }
  }

  let state = loadState();
  let activeView = "routine";
  let activePeriod = "all";
  let activeCategory = "all";
  let activeStudyCat = "all";

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function getTodayRecord() {
    const key = getTodayKey();
    if (!state.history[key]) {
      state.history[key] = {
        completedIds: [],
        pomodoros: 0,
        focusMinutes: 0,
        englishSkills: [],
      };
    }
    if (!Array.isArray(state.history[key].englishSkills)) {
      state.history[key].englishSkills = [];
    }
    return state.history[key];
  }

  function calculateStreak() {
    let streak = 0;
    const cursor = new Date();
    const todayRec = state.history[getTodayKey(cursor)];
    const hasToday = todayRec && (todayRec.completedIds.length > 0 || todayRec.pomodoros > 0);
    if (!hasToday) cursor.setDate(cursor.getDate() - 1);

    while (true) {
      const rec = state.history[getTodayKey(cursor)];
      if (rec && (rec.completedIds.length > 0 || rec.pomodoros > 0)) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  }

  // DOM Elements
  const todayDateEl = document.getElementById("today-date");
  const viewHeadingEl = document.getElementById("view-heading");
  const liveClockEl = document.getElementById("live-clock");
  const offlinePill = document.getElementById("offline-pill");
  const installBtn = document.getElementById("install-btn");
  const topbarAddBtn = document.getElementById("topbar-add-btn");

  const sidebarPercentEl = document.getElementById("sidebar-percent");
  const sidebarBarFill = document.getElementById("sidebar-bar-fill");
  const sidebarStreakEl = document.getElementById("sidebar-streak");

  // KPIs
  const kpiTasks = document.getElementById("kpi-tasks");
  const kpiPercentBadge = document.getElementById("kpi-percent-badge");
  const kpiProgressBar = document.getElementById("kpi-progress-bar");
  const kpiFocus = document.getElementById("kpi-focus");
  const kpiPomoCount = document.getElementById("kpi-pomo-count");
  const kpiStreakSub = document.getElementById("kpi-streak-sub");
  const kpiBalance = document.getElementById("kpi-balance");
  const kpiSavingsBadge = document.getElementById("kpi-savings-badge");
  const kpiFinanceSub = document.getElementById("kpi-finance-sub");
  const kpiEnglishSkills = document.getElementById("kpi-english-skills");
  const kpiVocabCount = document.getElementById("kpi-vocab-count");

  // Spotlight & Routine
  const spotlightTitle = document.getElementById("spotlight-title");
  const spotlightSubject = document.getElementById("spotlight-subject");
  const spotlightPlan = document.getElementById("spotlight-plan");
  const spotlightStartBtn = document.getElementById("spotlight-start-btn");
  const categoryFilter = document.getElementById("category-filter");
  const routineListEl = document.getElementById("routine-list");
  const emptyStateEl = document.getElementById("empty-state");
  const mitListEl = document.getElementById("mit-list");

  // Studies
  const studyGridEl = document.getElementById("study-grid");
  const addStudyBtn = document.getElementById("add-study-btn");
  const financeStudyListEl = document.getElementById("finance-study-list");
  const englishStudyListEl = document.getElementById("english-study-list");

  // Finance
  const finIncomeEl = document.getElementById("fin-income");
  const finExpenseEl = document.getElementById("fin-expense");
  const finBalanceEl = document.getElementById("fin-balance");
  const finRateEl = document.getElementById("fin-rate");
  const bEssencialEl = document.getElementById("b-essencial");
  const bDesejoEl = document.getElementById("b-desejo");
  const bInvestimentoEl = document.getElementById("b-investimento");
  const financeForm = document.getElementById("finance-form");
  const finDescInput = document.getElementById("fin-desc");
  const finAmountInput = document.getElementById("fin-amount");
  const finTypeInput = document.getElementById("fin-type");
  const finBucketInput = document.getElementById("fin-bucket");
  const financeListEl = document.getElementById("finance-list");

  // English
  const englishSkillsGrid = document.getElementById("english-skills-grid");
  const vocabForm = document.getElementById("vocab-form");
  const vocabEnInput = document.getElementById("vocab-en");
  const vocabPtInput = document.getElementById("vocab-pt");
  const vocabNoteInput = document.getElementById("vocab-note");
  const vocabListEl = document.getElementById("vocab-list");
  const vocabBadgeEl = document.getElementById("vocab-badge");

  // Pomodoro
  const modeButtons = document.querySelectorAll(".mode-btn");
  const focusTaskSelect = document.getElementById("focus-task-select");
  const focusStudyPreview = document.getElementById("focus-study-preview");
  const timerRingFill = document.getElementById("timer-ring-fill");
  const timerModeLabel = document.getElementById("timer-mode-label");
  const timerClock = document.getElementById("timer-clock");
  const timerCycleInfo = document.getElementById("timer-cycle-info");
  const timerToggleBtn = document.getElementById("timer-toggle-btn");
  const timerResetBtn = document.getElementById("timer-reset-btn");
  const timerSkipBtn = document.getElementById("timer-skip-btn");
  const autoCompleteCheck = document.getElementById("auto-complete-check");
  const pomodorosTodayEl = document.getElementById("pomodoros-today");
  const focusMinutesTodayEl = document.getElementById("focus-minutes-today");

  const miniPomoTask = document.getElementById("mini-pomo-task");
  const miniTimerClock = document.getElementById("mini-timer-clock");
  const miniPomoToggle = document.getElementById("mini-pomo-toggle");
  const miniPomoReset = document.getElementById("mini-pomo-reset");

  // Settings
  const cfgFocus = document.getElementById("cfg-focus");
  const cfgShort = document.getElementById("cfg-short");
  const cfgLong = document.getElementById("cfg-long");
  const cfgSound = document.getElementById("cfg-sound");
  const saveSettingsBtn = document.getElementById("save-settings-btn");
  const resetTodayBtn = document.getElementById("reset-today-btn");
  const restoreSampleBtn = document.getElementById("restore-sample-btn");
  const exportBtn = document.getElementById("export-btn");
  const importInput = document.getElementById("import-input");

  // Task Modal
  const taskModal = document.getElementById("task-modal");
  const modalTitle = document.getElementById("modal-title");
  const modalCloseBtn = document.getElementById("modal-close-btn");
  const taskForm = document.getElementById("task-form");
  const taskIdInput = document.getElementById("task-id");
  const taskTitleInput = document.getElementById("task-title");
  const taskTimeInput = document.getElementById("task-time");
  const taskPeriodInput = document.getElementById("task-period");
  const taskDurationInput = document.getElementById("task-duration");
  const taskCategoryInput = document.getElementById("task-category");
  const taskPriorityInput = document.getElementById("task-priority");
  const taskSubjectInput = document.getElementById("task-subject");
  const taskPlanInput = document.getElementById("task-plan");
  const deleteTaskBtn = document.getElementById("delete-task-btn");

  // Study Modal
  const studyModal = document.getElementById("study-modal");
  const studyModalClose = document.getElementById("study-modal-close");
  const studyForm = document.getElementById("study-form");
  const studyTitleInput = document.getElementById("study-title");
  const studyCatInput = document.getElementById("study-cat");
  const studyTimeInput = document.getElementById("study-time");
  const studyItemsInput = document.getElementById("study-items");

  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2500);
  }

  function playChime() {
    if (!state.settings.sound) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = new AudioCtx();
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = ctx.currentTime + idx * 0.14;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.14, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.36);
      });
    } catch {
      // ignore audio restrictions
    }
  }

  function notifyUser(title, body) {
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(title, { body, icon: "./icons/icon.svg" });
      } catch {
        // ignore
      }
    }
  }

  // ==========================================
  // RENDER: KPIs + ROTINA + SPOTLIGHT + MIT
  // ==========================================
  let currentSpotlightTaskId = null;

  function computeFinanceStats() {
    let income = 0;
    let expense = 0;
    let essencial = 0;
    let desejo = 0;
    let investimento = 0;

    for (const tx of state.transactions) {
      const val = Number(tx.amount) || 0;
      if (tx.type === "income") {
        income += val;
      } else {
        expense += val;
        if (tx.bucket === "essencial") essencial += val;
        if (tx.bucket === "desejo") desejo += val;
        if (tx.bucket === "investimento") investimento += val;
      }
    }

    const balance = income - expense;
    const saved = Math.max(0, investimento + Math.max(0, balance));
    const savingsRate = income > 0 ? Math.min(100, Math.round((investimento / income) * 100)) : 0;
    return { income, expense, balance, essencial, desejo, investimento, savingsRate, saved };
  }

  function renderRoutineAndDashboard() {
    const today = getTodayRecord();
    const total = state.tasks.length;
    const doneCount = state.tasks.filter((t) => today.completedIds.includes(t.id)).length;
    const percent = total > 0 ? Math.round((doneCount / total) * 100) : 0;
    const streak = calculateStreak();
    const fin = computeFinanceStats();

    // Sidebar progress
    sidebarPercentEl.textContent = `${percent}%`;
    sidebarBarFill.style.width = `${percent}%`;
    sidebarStreakEl.textContent = `🔥 ${streak} ${streak === 1 ? "dia seguido" : "dias seguidos"}`;

    // KPIs
    kpiTasks.textContent = `${doneCount} / ${total}`;
    kpiPercentBadge.textContent = `${percent}%`;
    kpiProgressBar.style.width = `${percent}%`;

    kpiFocus.textContent = `${today.focusMinutes}m`;
    kpiPomoCount.textContent = `${today.pomodoros} ${today.pomodoros === 1 ? "bloco" : "blocos"}`;
    kpiStreakSub.textContent = `🔥 ${streak} ${streak === 1 ? "dia seguido" : "dias seguidos"}`;

    kpiBalance.textContent = formatBRL(fin.balance);
    kpiSavingsBadge.textContent = `${fin.savingsRate}% investido`;
    kpiFinanceSub.textContent = `Entradas ${formatBRL(fin.income)} • Saídas ${formatBRL(fin.expense)}`;

    kpiEnglishSkills.textContent = `${today.englishSkills.length} / 4`;
    kpiVocabCount.textContent = `${state.vocab.length} frases`;

    // Spotlight: próxima tarefa não concluída por horário
    const sortedAll = [...state.tasks].sort((a, b) => a.time.localeCompare(b.time));
    const nextTask = sortedAll.find((t) => !today.completedIds.includes(t.id));

    if (nextTask) {
      currentSpotlightTaskId = nextTask.id;
      const cat = CATEGORY_META[nextTask.category] || CATEGORY_META.produtividade;
      spotlightTitle.textContent = `${nextTask.time} • ${cat.emoji} ${nextTask.title}`;
      spotlightSubject.textContent = nextTask.subject
        ? `Assunto: ${nextTask.subject}`
        : `Duração recomendada: ${nextTask.duration || 25} min`;
      spotlightPlan.textContent = nextTask.plan
        ? `O que fazer: ${nextTask.plan}`
        : "";
      spotlightStartBtn.disabled = false;
      spotlightStartBtn.textContent = "Iniciar Foco ▶";
    } else {
      currentSpotlightTaskId = null;
      spotlightTitle.textContent = "🎉 Todas as tarefas de hoje concluídas!";
      spotlightSubject.textContent = "Excelente consistência em Estudos, Inglês e Finanças.";
      spotlightPlan.textContent = "Aproveite para descansar ou fazer uma sessão livre de Pomodoro.";
      spotlightStartBtn.textContent = "Abrir Pomodoro ▶";
    }

    // Lista MIT (Prioridade Alta)
    const mits = sortedAll.filter((t) => t.priority === "alta").slice(0, 4);
    mitListEl.innerHTML = "";
    if (mits.length === 0) {
      mitListEl.innerHTML = `<p class="muted-text">Marque tarefas com prioridade Alta (MIT) para fixá-las aqui.</p>`;
    } else {
      for (const task of mits) {
        const isDone = today.completedIds.includes(task.id);
        const item = document.createElement("div");
        item.className = `mit-item${isDone ? " done" : ""}`;
        item.innerHTML = `<span>${isDone ? "✅" : "🔥"} ${task.time} — ${escapeHtml(task.title)}</span>`;
        mitListEl.appendChild(item);
      }
    }

    // Lista filtrada
    const filtered = sortedAll.filter((t) => {
      const okPeriod = activePeriod === "all" || t.period === activePeriod;
      const okCat = activeCategory === "all" || t.category === activeCategory;
      return okPeriod && okCat;
    });

    routineListEl.innerHTML = "";
    emptyStateEl.classList.toggle("hidden", filtered.length > 0);

    for (const task of filtered) {
      const isDone = today.completedIds.includes(task.id);
      const cat = CATEGORY_META[task.category] || CATEGORY_META.produtividade;

      const card = document.createElement("article");
      card.className = `task-card${isDone ? " done" : ""}`;

      const checkBtn = document.createElement("button");
      checkBtn.type = "button";
      checkBtn.className = "task-check";
      checkBtn.textContent = isDone ? "✓" : "";
      checkBtn.setAttribute("aria-label", isDone ? "Desmarcar atividade" : "Concluir atividade");
      checkBtn.addEventListener("click", () => toggleTaskDone(task.id));

      const body = document.createElement("div");
      body.className = "task-body";
      body.addEventListener("click", () => openTaskModal(task));

      const priorityBadge =
        task.priority === "alta"
          ? `<span class="pill rose">🔥 Prioridade MIT</span>`
          : "";

      body.innerHTML = `
        <div class="task-head-row">
          <span class="task-time-badge">${escapeHtml(task.time)}</span>
          <span class="pill ${cat.pill}">${cat.label}</span>
          ${priorityBadge}
          <span class="pill sky">⏱ ${task.duration || 25} min</span>
        </div>
        <div class="task-title">${escapeHtml(task.title)}</div>
        ${
          task.subject || task.plan
            ? `<div class="task-study-box cat-${escapeHtml(task.category || "estudos")}">
                ${task.subject ? `<div class="task-subject-line"><strong>Assunto:</strong> ${escapeHtml(task.subject)}</div>` : ""}
                ${task.plan ? `<div class="task-plan-line"><strong>O que estudar / fazer:</strong> ${escapeHtml(task.plan)}</div>` : ""}
              </div>`
            : ""
        }
      `;

      const actions = document.createElement("div");
      actions.className = "task-actions";

      const focusBtn = document.createElement("button");
      focusBtn.type = "button";
      focusBtn.className = "task-focus-btn";
      focusBtn.textContent = "Focar ▶";
      focusBtn.addEventListener("click", () => startFocusWithTask(task.id));

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "task-edit-btn";
      editBtn.textContent = "Editar";
      editBtn.addEventListener("click", () => openTaskModal(task));

      actions.appendChild(focusBtn);
      actions.appendChild(editBtn);

      card.appendChild(checkBtn);
      card.appendChild(body);
      card.appendChild(actions);
      routineListEl.appendChild(card);
    }

    renderFocusTaskSelect();
    renderFocusStats();
    renderFocusStudyPreview();
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toggleTaskDone(taskId) {
    const today = getTodayRecord();
    const idx = today.completedIds.indexOf(taskId);
    if (idx >= 0) {
      today.completedIds.splice(idx, 1);
    } else {
      today.completedIds.push(taskId);
      showToast("✅ Atividade concluída!");
    }
    saveState();
    renderRoutineAndDashboard();
  }

  spotlightStartBtn.addEventListener("click", () => {
    if (currentSpotlightTaskId) {
      startFocusWithTask(currentSpotlightTaskId);
    } else {
      switchView("focus");
    }
  });

  // ==========================================
  // RENDER: TRILHAS DE ESTUDO (O QUE ESTUDAR)
  // ==========================================
  function createStudyCard(study, compact = false) {
    const cat = CATEGORY_META[study.category] || CATEGORY_META.estudos;
    const total = study.items.length;
    const done = study.items.filter((i) => i.done).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    const card = document.createElement("article");
    card.className = "study-card";

    const top = document.createElement("div");
    top.className = "study-card-top";
    top.innerHTML = `
      <div>
        <span class="pill ${cat.pill}">${cat.label}</span>
        <h4>${escapeHtml(study.title)}</h4>
      </div>
      <span class="pill emerald">${done}/${total} (${pct}%)</span>
    `;

    const ul = document.createElement("ul");
    ul.className = "study-checklist";

    study.items.forEach((item, idx) => {
      const li = document.createElement("li");
      const label = document.createElement("label");
      label.className = `study-item-row${item.done ? " checked" : ""}`;

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = Boolean(item.done);
      cb.addEventListener("change", () => {
        item.done = cb.checked;
        saveState();
        renderAllStudies();
      });

      const span = document.createElement("span");
      span.textContent = item.text;

      label.appendChild(cb);
      label.appendChild(span);
      li.appendChild(label);
      ul.appendChild(li);
    });

    const footer = document.createElement("div");
    footer.className = "study-card-footer";

    const timeSpan = document.createElement("span");
    timeSpan.className = "muted-text";
    timeSpan.textContent = `⏱ ${study.duration || 25} min sugeridos`;

    const btnWrap = document.createElement("div");
    btnWrap.style.display = "flex";
    btnWrap.style.gap = "8px";

    const addRoutineBtn = document.createElement("button");
    addRoutineBtn.type = "button";
    addRoutineBtn.className = "task-edit-btn";
    addRoutineBtn.textContent = "+ Rotina";
    addRoutineBtn.addEventListener("click", () => {
      const pendingItems = study.items.filter((i) => !i.done).map((i) => i.text);
      const planText = (pendingItems.length ? pendingItems : study.items.map((i) => i.text))
        .slice(0, 3)
        .join(" • ");
      state.tasks.push({
        id: `t_${Date.now()}`,
        title: `Estudar: ${study.title}`,
        time: "15:00",
        period: "tarde",
        category: study.category,
        priority: "media",
        duration: study.duration || 25,
        subject: study.title,
        plan: planText,
      });
      saveState();
      renderRoutineAndDashboard();
      showToast("Assunto adicionado à sua rotina!");
    });

    const focusNowBtn = document.createElement("button");
    focusNowBtn.type = "button";
    focusNowBtn.className = "task-focus-btn";
    focusNowBtn.textContent = "Estudar Agora ▶";
    focusNowBtn.addEventListener("click", () => {
      pomodoro.linkedTaskId = "";
      pomodoro.customStudyPreview = study;
      switchView("focus");
      stopTimerInterval();
      pomodoro.mode = "focus";
      pomodoro.totalSeconds = (study.duration || 25) * 60;
      pomodoro.remainingSeconds = pomodoro.totalSeconds;
      renderTimer();
      renderFocusStudyPreview();
      showToast(`Assunto carregado: ${study.title}`);
    });

    btnWrap.appendChild(addRoutineBtn);
    btnWrap.appendChild(focusNowBtn);
    footer.appendChild(timeSpan);
    footer.appendChild(btnWrap);

    card.appendChild(top);
    card.appendChild(ul);
    if (!compact) {
      card.appendChild(footer);
    } else {
      card.appendChild(footer);
    }
    return card;
  }

  function renderAllStudies() {
    // Aba "O que Estudar"
    studyGridEl.innerHTML = "";
    const filtered = state.studies.filter(
      (s) => activeStudyCat === "all" || s.category === activeStudyCat
    );
    for (const study of filtered) {
      studyGridEl.appendChild(createStudyCard(study));
    }

    // Embedded na aba Finanças
    financeStudyListEl.innerHTML = "";
    state.studies
      .filter((s) => s.category === "financas")
      .forEach((s) => financeStudyListEl.appendChild(createStudyCard(s, true)));

    // Embedded na aba Inglês
    englishStudyListEl.innerHTML = "";
    state.studies
      .filter((s) => s.category === "ingles")
      .forEach((s) => englishStudyListEl.appendChild(createStudyCard(s, true)));
  }

  // ==========================================
  // RENDER: FINANÇAS
  // ==========================================
  function renderFinance() {
    const fin = computeFinanceStats();
    finIncomeEl.textContent = formatBRL(fin.income);
    finExpenseEl.textContent = formatBRL(fin.expense);
    finBalanceEl.textContent = formatBRL(fin.balance);
    finBalanceEl.className = `fin-big ${fin.balance >= 0 ? "positive" : "negative"}`;
    finRateEl.textContent = `${fin.savingsRate}%`;

    bEssencialEl.textContent = formatBRL(fin.essencial);
    bDesejoEl.textContent = formatBRL(fin.desejo);
    bInvestimentoEl.textContent = formatBRL(fin.investimento);

    financeListEl.innerHTML = "";
    if (state.transactions.length === 0) {
      financeListEl.innerHTML = `<p class="muted-text">Nenhum lançamento ainda. Adicione suas receitas ou gastos acima.</p>`;
      return;
    }

    const bucketLabels = {
      essencial: "50% Essencial",
      desejo: "30% Lazer/Desejo",
      investimento: "20% Investimento",
      renda: "Renda / Extra",
    };

    for (const tx of [...state.transactions].reverse()) {
      const row = document.createElement("div");
      row.className = "tx-item";

      const left = document.createElement("div");
      left.innerHTML = `
        <strong>${escapeHtml(tx.desc)}</strong>
        <div class="tx-meta">${escapeHtml(bucketLabels[tx.bucket] || tx.bucket)} • ${escapeHtml(tx.date || "")}</div>
      `;

      const right = document.createElement("div");
      right.className = "tx-right";
      const sign = tx.type === "income" ? "+" : "-";
      const amt = document.createElement("span");
      amt.className = `tx-amount ${tx.type}`;
      amt.textContent = `${sign} ${formatBRL(tx.amount)}`;

      const del = document.createElement("button");
      del.type = "button";
      del.className = "del-mini";
      del.textContent = "✕";
      del.title = "Remover";
      del.addEventListener("click", () => {
        state.transactions = state.transactions.filter((item) => item.id !== tx.id);
        saveState();
        renderFinance();
        renderRoutineAndDashboard();
      });

      right.appendChild(amt);
      right.appendChild(del);
      row.appendChild(left);
      row.appendChild(right);
      financeListEl.appendChild(row);
    }
  }

  financeForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const desc = finDescInput.value.trim();
    const amount = Number(finAmountInput.value);
    if (!desc || !(amount > 0)) return;

    state.transactions.push({
      id: `tx_${Date.now()}`,
      desc,
      amount,
      type: finTypeInput.value,
      bucket: finBucketInput.value,
      date: getTodayKey(),
    });

    finDescInput.value = "";
    finAmountInput.value = "";
    saveState();
    renderFinance();
    renderRoutineAndDashboard();
    showToast("Lançamento financeiro salvo!");
  });

  // ==========================================
  // RENDER: INGLÊS
  // ==========================================
  function renderEnglish() {
    const today = getTodayRecord();

    englishSkillsGrid.innerHTML = "";
    for (const skill of ENGLISH_SKILLS) {
      const done = today.englishSkills.includes(skill.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `skill-btn${done ? " done" : ""}`;
      btn.innerHTML = `
        <div>
          <strong>${skill.title}</strong>
          <small>${skill.desc}</small>
        </div>
        <span>${done ? "✅" : "○"}</span>
      `;
      btn.addEventListener("click", () => {
        const idx = today.englishSkills.indexOf(skill.id);
        if (idx >= 0) today.englishSkills.splice(idx, 1);
        else today.englishSkills.push(skill.id);
        saveState();
        renderEnglish();
        renderRoutineAndDashboard();
      });
      englishSkillsGrid.appendChild(btn);
    }

    vocabBadgeEl.textContent = `${state.vocab.length} salvas`;
    vocabListEl.innerHTML = "";
    if (state.vocab.length === 0) {
      vocabListEl.innerHTML = `<p class="muted-text">Adicione novas palavras e frases em inglês para revisar todos os dias.</p>`;
      return;
    }

    for (const v of [...state.vocab].reverse()) {
      const row = document.createElement("div");
      row.className = "vocab-item";

      const info = document.createElement("div");
      info.innerHTML = `
        <strong>${escapeHtml(v.en)}</strong> — <span>${escapeHtml(v.pt)}</span>
        ${v.note ? `<div class="vocab-sub">Ex.: ${escapeHtml(v.note)}</div>` : ""}
      `;

      const del = document.createElement("button");
      del.type = "button";
      del.className = "del-mini";
      del.textContent = "✕";
      del.addEventListener("click", () => {
        state.vocab = state.vocab.filter((item) => item.id !== v.id);
        saveState();
        renderEnglish();
        renderRoutineAndDashboard();
      });

      row.appendChild(info);
      row.appendChild(del);
      vocabListEl.appendChild(row);
    }
  }

  vocabForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const en = vocabEnInput.value.trim();
    const pt = vocabPtInput.value.trim();
    const note = vocabNoteInput.value.trim();
    if (!en || !pt) return;

    state.vocab.push({ id: `v_${Date.now()}`, en, pt, note });
    vocabEnInput.value = "";
    vocabPtInput.value = "";
    vocabNoteInput.value = "";
    saveState();
    renderEnglish();
    renderRoutineAndDashboard();
    showToast("Frase salva no caderno de inglês!");
  });

  // ==========================================
  // MODAIS (TAREFA & ASSUNTO DE ESTUDO)
  // ==========================================
  function inferPeriodFromTime(timeStr) {
    const hour = Number((timeStr || "08:00").split(":")[0]);
    if (hour < 12) return "manha";
    if (hour < 18) return "tarde";
    return "noite";
  }

  function openTaskModal(task = null) {
    if (task) {
      modalTitle.textContent = "Editar Atividade";
      taskIdInput.value = task.id;
      taskTitleInput.value = task.title;
      taskTimeInput.value = task.time;
      taskPeriodInput.value = task.period;
      taskDurationInput.value = task.duration || 25;
      taskCategoryInput.value = task.category || "estudos";
      taskPriorityInput.value = task.priority || "media";
      taskSubjectInput.value = task.subject || "";
      taskPlanInput.value = task.plan || "";
      deleteTaskBtn.classList.remove("hidden");
    } else {
      modalTitle.textContent = "Nova Atividade Produtiva";
      taskIdInput.value = "";
      taskTitleInput.value = "";
      taskTimeInput.value = "09:00";
      taskPeriodInput.value = activePeriod === "all" ? "manha" : activePeriod;
      taskDurationInput.value = state.settings.focusMin;
      taskCategoryInput.value = activeCategory === "all" ? "estudos" : activeCategory;
      taskPriorityInput.value = "media";
      taskSubjectInput.value = "";
      taskPlanInput.value = "";
      deleteTaskBtn.classList.add("hidden");
    }
    taskModal.classList.remove("hidden");
    setTimeout(() => taskTitleInput.focus(), 50);
  }

  function closeTaskModal() {
    taskModal.classList.add("hidden");
  }

  taskTimeInput.addEventListener("change", () => {
    taskPeriodInput.value = inferPeriodFromTime(taskTimeInput.value);
  });

  taskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = taskTitleInput.value.trim();
    if (!title) return;

    const payload = {
      id: taskIdInput.value || `t_${Date.now()}`,
      title,
      time: taskTimeInput.value || "08:00",
      period: taskPeriodInput.value,
      duration: Math.max(5, Math.min(180, Number(taskDurationInput.value) || 25)),
      category: taskCategoryInput.value,
      priority: taskPriorityInput.value,
      subject: taskSubjectInput.value.trim(),
      plan: taskPlanInput.value.trim(),
    };

    const idx = state.tasks.findIndex((t) => t.id === payload.id);
    if (idx >= 0) {
      state.tasks[idx] = payload;
      showToast("Atividade atualizada!");
    } else {
      state.tasks.push(payload);
      showToast("Nova atividade adicionada!");
    }

    saveState();
    renderRoutineAndDashboard();
    closeTaskModal();
  });

  deleteTaskBtn.addEventListener("click", () => {
    const id = taskIdInput.value;
    if (!id) return;
    state.tasks = state.tasks.filter((t) => t.id !== id);
    const today = getTodayRecord();
    today.completedIds = today.completedIds.filter((c) => c !== id);
    if (pomodoro.linkedTaskId === id) pomodoro.linkedTaskId = "";
    saveState();
    renderRoutineAndDashboard();
    closeTaskModal();
    showToast("Atividade excluída.");
  });

  topbarAddBtn.addEventListener("click", () => openTaskModal(null));
  modalCloseBtn.addEventListener("click", closeTaskModal);
  taskModal.addEventListener("click", (e) => {
    if (e.target === taskModal) closeTaskModal();
  });

  // Modal de Estudo
  addStudyBtn.addEventListener("click", () => {
    studyTitleInput.value = "";
    studyItemsInput.value = "";
    studyTimeInput.value = 30;
    studyModal.classList.remove("hidden");
    setTimeout(() => studyTitleInput.focus(), 50);
  });

  studyModalClose.addEventListener("click", () => studyModal.classList.add("hidden"));
  studyModal.addEventListener("click", (e) => {
    if (e.target === studyModal) studyModal.classList.add("hidden");
  });

  studyForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = studyTitleInput.value.trim();
    const lines = studyItemsInput.value
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!title || lines.length === 0) return;

    state.studies.unshift({
      id: `st_${Date.now()}`,
      category: studyCatInput.value,
      title,
      duration: Math.max(10, Math.min(120, Number(studyTimeInput.value) || 30)),
      items: lines.map((text) => ({ text, done: false })),
    });

    saveState();
    renderAllStudies();
    studyModal.classList.add("hidden");
    showToast("Nova trilha de estudo criada!");
  });

  // ==========================================
  // POMODORO SINCRONIZADO (MINI + TELA CHEIA)
  // ==========================================
  const pomodoro = {
    mode: "focus",
    running: false,
    totalSeconds: state.settings.focusMin * 60,
    remainingSeconds: state.settings.focusMin * 60,
    endTimestamp: null,
    intervalId: null,
    cycle: 1,
    linkedTaskId: "",
    customStudyPreview: null,
  };

  function getModeDurationSeconds(mode) {
    if (mode === "short") return state.settings.shortMin * 60;
    if (mode === "long") return state.settings.longMin * 60;
    if (pomodoro.linkedTaskId) {
      const task = state.tasks.find((t) => t.id === pomodoro.linkedTaskId);
      if (task && task.duration) return task.duration * 60;
    }
    return state.settings.focusMin * 60;
  }

  function formatMMSS(totalSec) {
    const clamped = Math.max(0, Math.ceil(totalSec));
    const min = String(Math.floor(clamped / 60)).padStart(2, "0");
    const sec = String(clamped % 60).padStart(2, "0");
    return `${min}:${sec}`;
  }

  function renderFocusTaskSelect() {
    const current = pomodoro.linkedTaskId;
    focusTaskSelect.innerHTML = `<option value="">Sessão livre (${state.settings.focusMin} min)</option>`;
    const sorted = [...state.tasks].sort((a, b) => a.time.localeCompare(b.time));
    for (const t of sorted) {
      const cat = CATEGORY_META[t.category] || CATEGORY_META.estudos;
      const opt = document.createElement("option");
      opt.value = t.id;
      opt.textContent = `${t.time} • ${cat.emoji} ${t.title} (${t.duration || 25} min)`;
      focusTaskSelect.appendChild(opt);
    }
    focusTaskSelect.value = sorted.some((t) => t.id === current) ? current : "";
  }

  function renderFocusStudyPreview() {
    const task = state.tasks.find((t) => t.id === pomodoro.linkedTaskId);
    if (task) {
      miniPomoTask.textContent = `${task.title} (${task.duration || 25} min)`;
      focusStudyPreview.innerHTML = `
        <h4>${escapeHtml(task.title)}</h4>
        ${task.subject ? `<p class="task-subject-line"><strong>Assunto:</strong> ${escapeHtml(task.subject)}</p>` : ""}
        ${task.plan ? `<p class="task-plan-line" style="margin-top:6px;"><strong>O que estudar / fazer:</strong> ${escapeHtml(task.plan)}</p>` : `<p class="muted-text">Sem roteiro detalhado nesta tarefa.</p>`}
      `;
    } else if (pomodoro.customStudyPreview) {
      const st = pomodoro.customStudyPreview;
      miniPomoTask.textContent = `Estudo: ${st.title}`;
      const listHtml = st.items
        .map((it) => `<li>${it.done ? "✅" : "•"} ${escapeHtml(it.text)}</li>`)
        .join("");
      focusStudyPreview.innerHTML = `
        <h4>📚 ${escapeHtml(st.title)}</h4>
        <ul style="padding-left:18px; color:#cbd5e1; font-size:0.86rem; display:flex; flex-direction:column; gap:5px; margin-top:8px;">${listHtml}</ul>
      `;
    } else {
      miniPomoTask.textContent = `Sessão livre (${state.settings.focusMin} min)`;
      focusStudyPreview.innerHTML = `<p class="muted-text">Selecione uma tarefa da rotina acima para acompanhar aqui o <strong>assunto</strong> e <strong>o que estudar</strong> durante o bloco de foco.</p>`;
    }
  }

  function renderFocusStats() {
    const today = getTodayRecord();
    pomodorosTodayEl.textContent = String(today.pomodoros);
    focusMinutesTodayEl.textContent = `${today.focusMinutes}m`;
  }

  function renderTimer() {
    const clockStr = formatMMSS(pomodoro.remainingSeconds);
    timerClock.textContent = clockStr;
    miniTimerClock.textContent = clockStr;
    timerModeLabel.textContent = MODE_LABELS[pomodoro.mode];
    timerCycleInfo.textContent = `Ciclo ${pomodoro.cycle} de 4`;

    const progress =
      pomodoro.totalSeconds > 0
        ? 1 - pomodoro.remainingSeconds / pomodoro.totalSeconds
        : 0;
    timerRingFill.style.strokeDasharray = `${TIMER_RING_CIRCUMFERENCE}`;
    timerRingFill.style.strokeDashoffset = `${TIMER_RING_CIRCUMFERENCE * progress}`;
    timerRingFill.classList.toggle("break-mode", pomodoro.mode !== "focus");

    const label = pomodoro.running ? "Pausar" : "Iniciar";
    timerToggleBtn.textContent = label;
    miniPomoToggle.textContent = label;
    timerToggleBtn.classList.toggle("running", pomodoro.running);

    modeButtons.forEach((b) => b.classList.toggle("active", b.dataset.mode === pomodoro.mode));

    document.title = pomodoro.running
      ? `${clockStr} • RotinaFoco`
      : "RotinaFoco Pro — Rotina, Estudos, Finanças & Inglês";
  }

  function stopTimerInterval() {
    if (pomodoro.intervalId) {
      clearInterval(pomodoro.intervalId);
      pomodoro.intervalId = null;
    }
    pomodoro.running = false;
    pomodoro.endTimestamp = null;
  }

  function switchPomodoroMode(mode, resetClock = true) {
    stopTimerInterval();
    pomodoro.mode = mode;
    if (resetClock) {
      pomodoro.totalSeconds = getModeDurationSeconds(mode);
      pomodoro.remainingSeconds = pomodoro.totalSeconds;
    }
    renderTimer();
  }

  function completeCurrentStage(skipped = false) {
    stopTimerInterval();
    if (pomodoro.mode === "focus") {
      if (!skipped) {
        const today = getTodayRecord();
        today.pomodoros += 1;
        today.focusMinutes += Math.round(pomodoro.totalSeconds / 60);

        if (state.settings.autoComplete && pomodoro.linkedTaskId) {
          if (!today.completedIds.includes(pomodoro.linkedTaskId)) {
            today.completedIds.push(pomodoro.linkedTaskId);
          }
        }
        saveState();
        renderRoutineAndDashboard();
        playChime();
        notifyUser("Foco concluído!", "Excelente trabalho! Faça uma pausa rápida.");
        showToast("🍅 Bloco de foco concluído!");
      }
      switchPomodoroMode(pomodoro.cycle >= 4 ? "long" : "short", true);
    } else {
      if (!skipped) {
        playChime();
        notifyUser("Pausa encerrada!", "Pronto para o próximo ciclo produtivo?");
        showToast("Pausa concluída! De volta ao foco.");
      }
      pomodoro.cycle = pomodoro.mode === "long" ? 1 : pomodoro.cycle + 1;
      switchPomodoroMode("focus", true);
    }
  }

  function toggleTimer() {
    if (pomodoro.running) {
      pomodoro.remainingSeconds = Math.max(0, (pomodoro.endTimestamp - Date.now()) / 1000);
      stopTimerInterval();
      renderTimer();
      return;
    }

    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }

    pomodoro.running = true;
    pomodoro.endTimestamp = Date.now() + pomodoro.remainingSeconds * 1000;
    renderTimer();

    pomodoro.intervalId = setInterval(() => {
      const diff = (pomodoro.endTimestamp - Date.now()) / 1000;
      if (diff <= 0) {
        pomodoro.remainingSeconds = 0;
        renderTimer();
        completeCurrentStage(false);
      } else {
        pomodoro.remainingSeconds = diff;
        renderTimer();
      }
    }, 250);
  }

  function startFocusWithTask(taskId) {
    pomodoro.linkedTaskId = taskId;
    pomodoro.customStudyPreview = null;
    switchView("focus");
    switchPomodoroMode("focus", true);
    focusTaskSelect.value = taskId;
    renderFocusStudyPreview();
    showToast("Tarefa carregada no Modo Foco!");
  }

  modeButtons.forEach((btn) =>
    btn.addEventListener("click", () => switchPomodoroMode(btn.dataset.mode, true))
  );

  focusTaskSelect.addEventListener("change", () => {
    pomodoro.linkedTaskId = focusTaskSelect.value;
    pomodoro.customStudyPreview = null;
    if (pomodoro.mode === "focus" && !pomodoro.running) {
      pomodoro.totalSeconds = getModeDurationSeconds("focus");
      pomodoro.remainingSeconds = pomodoro.totalSeconds;
      renderTimer();
    }
    renderFocusStudyPreview();
  });

  timerToggleBtn.addEventListener("click", toggleTimer);
  miniPomoToggle.addEventListener("click", toggleTimer);
  timerResetBtn.addEventListener("click", () => switchPomodoroMode(pomodoro.mode, true));
  miniPomoReset.addEventListener("click", () => switchPomodoroMode(pomodoro.mode, true));
  timerSkipBtn.addEventListener("click", () => completeCurrentStage(true));

  autoCompleteCheck.addEventListener("change", () => {
    state.settings.autoComplete = autoCompleteCheck.checked;
    saveState();
  });

  // ==========================================
  // NAVEGAÇÃO & FILTROS
  // ==========================================
  function switchView(viewName) {
    activeView = viewName;
    viewHeadingEl.textContent = VIEW_TITLES[viewName] || "RotinaFoco";
    document.querySelectorAll(".view").forEach((el) => {
      el.classList.toggle("active", el.id === `view-${viewName}`);
    });
    document.querySelectorAll(".side-btn, .mnav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewName);
    });
  }

  document.querySelectorAll(".side-btn, .mnav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.jump));
  });

  document.querySelectorAll(".chip[data-period]").forEach((chip) => {
    chip.addEventListener("click", () => {
      activePeriod = chip.dataset.period;
      document.querySelectorAll(".chip[data-period]").forEach((c) => c.classList.toggle("active", c === chip));
      renderRoutineAndDashboard();
    });
  });

  categoryFilter.addEventListener("change", () => {
    activeCategory = categoryFilter.value;
    renderRoutineAndDashboard();
  });

  document.querySelectorAll(".study-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      activeStudyCat = chip.dataset.studyCat;
      document.querySelectorAll(".study-chip").forEach((c) => c.classList.toggle("active", c === chip));
      renderAllStudies();
    });
  });

  // ==========================================
  // AJUSTES & BACKUP
  // ==========================================
  function loadSettingsForm() {
    cfgFocus.value = state.settings.focusMin;
    cfgShort.value = state.settings.shortMin;
    cfgLong.value = state.settings.longMin;
    cfgSound.checked = state.settings.sound;
    autoCompleteCheck.checked = state.settings.autoComplete;
  }

  saveSettingsBtn.addEventListener("click", () => {
    state.settings.focusMin = Math.max(1, Math.min(120, Number(cfgFocus.value) || 25));
    state.settings.shortMin = Math.max(1, Math.min(60, Number(cfgShort.value) || 5));
    state.settings.longMin = Math.max(1, Math.min(60, Number(cfgLong.value) || 15));
    state.settings.sound = cfgSound.checked;
    saveState();

    if (!pomodoro.running) {
      pomodoro.totalSeconds = getModeDurationSeconds(pomodoro.mode);
      pomodoro.remainingSeconds = pomodoro.totalSeconds;
      renderTimer();
    }
    renderFocusTaskSelect();
    showToast("Configurações salvas!");
  });

  resetTodayBtn.addEventListener("click", () => {
    const today = getTodayRecord();
    today.completedIds = [];
    today.englishSkills = [];
    saveState();
    renderRoutineAndDashboard();
    renderEnglish();
    showToast("Checklist de hoje reiniciado.");
  });

  restoreSampleBtn.addEventListener("click", () => {
    const fresh = createDefaultState();
    state.tasks = fresh.tasks;
    state.studies = fresh.studies;
    saveState();
    renderRoutineAndDashboard();
    renderAllStudies();
    showToast("Rotina produtiva padrão restaurada!");
  });

  exportBtn.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rotinafoco-backup-${getTodayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Backup exportado!");
  });

  importInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed.tasks)) throw new Error("inválido");
        const base = createDefaultState();
        state = {
          tasks: parsed.tasks,
          studies: Array.isArray(parsed.studies) ? parsed.studies : base.studies,
          transactions: Array.isArray(parsed.transactions) ? parsed.transactions : base.transactions,
          vocab: Array.isArray(parsed.vocab) ? parsed.vocab : base.vocab,
          history: parsed.history || {},
          settings: { ...base.settings, ...(parsed.settings || {}) },
        };
        saveState();
        loadSettingsForm();
        renderRoutineAndDashboard();
        renderAllStudies();
        renderFinance();
        renderEnglish();
        switchPomodoroMode("focus", true);
        showToast("Backup importado!");
      } catch {
        showToast("Arquivo de backup inválido.");
      }
      importInput.value = "";
    };
    reader.readAsText(file);
  });

  // ==========================================
  // RELÓGIO AO VIVO & PWA
  // ==========================================
  function updateLiveClock() {
    const now = new Date();
    liveClockEl.textContent = now.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  let deferredInstallPrompt = null;

  function updateOnlineStatus() {
    offlinePill.classList.toggle("hidden", navigator.onLine);
  }

  window.addEventListener("online", updateOnlineStatus);
  window.addEventListener("offline", updateOnlineStatus);

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    installBtn.classList.remove("hidden");
  });

  installBtn.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const res = await deferredInstallPrompt.userChoice;
    if (res.outcome === "accepted") showToast("Aplicativo instalado!");
    deferredInstallPrompt = null;
    installBtn.classList.add("hidden");
  });

  window.addEventListener("appinstalled", () => installBtn.classList.add("hidden"));

  if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("./sw.js")
        .then((reg) => reg.update())
        .catch(() => {});
    });
  }

  // Inicialização
  todayDateEl.textContent = formatDisplayDate();
  updateLiveClock();
  setInterval(updateLiveClock, 15000);
  updateOnlineStatus();
  loadSettingsForm();
  renderRoutineAndDashboard();
  renderAllStudies();
  renderFinance();
  renderEnglish();
  renderTimer();
})();
