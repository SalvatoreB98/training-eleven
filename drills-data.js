// Complete data for all 32 Eleven Table Tennis Ball Machine drills (Lev 1 & Lev 2),
// 4-day scientific protocol, 12-week phases, and sports science references.

export const SHOT_SPECS = {
  // Block / Counter
  BLK_BH:      { label: "Block BH",      type: "block", x0: -0.42, x1: -0.45, z0: 0.20, l1: { tb: 24, tbSp: 4,  spd: 8.75, rate: 0.80 }, l2: { tb: 45, tbSp: 10, spd: 10.1, rate: 0.75 } },
  BLK_MID_BH:  { label: "Block Mid-BH",  type: "block", x0: -0.35, x1: -0.18, z0: 0.20, l1: { tb: 24, tbSp: 4,  spd: 8.95, rate: 0.80 }, l2: { tb: 45, tbSp: 10, spd: 10.1, rate: 0.75 } },
  BLK_MID:     { label: "Block MID",     type: "block", x0:  0.00, x1:  0.00, z0: 0.20, l1: { tb: 24, tbSp: 4,  spd: 8.90, rate: 0.80 }, l2: { tb: 45, tbSp: 10, spd: 10.1, rate: 0.75 } },
  BLK_MID_FH:  { label: "Block Mid-FH",  type: "block", x0:  0.00, x1:  0.22, z0: 0.20, l1: { tb: 24, tbSp: 4,  spd: 8.95, rate: 0.80 }, l2: { tb: 45, tbSp: 10, spd: 10.1, rate: 0.75 } },
  BLK_FH:      { label: "Block FH",      type: "block", x0: -0.30, x1:  0.42, z0: 0.20, l1: { tb: 24, tbSp: 4,  spd: 9.00, rate: 0.80 }, l2: { tb: 45, tbSp: 10, spd: 10.2, rate: 0.75 } },
  BLK_WFH:     { label: "Wide FH",       type: "block", x0: -0.42, x1:  0.52, z0: 0.20, l1: { tb: 24, tbSp: 4,  spd: 9.06, rate: 0.82 }, l2: { tb: 45, tbSp: 10, spd: 10.3, rate: 0.76 } },
  BLK_BH_DIAG: { label: "Diag BH",       type: "block", x0:  0.38, x1: -0.45, z0: 0.20, l1: { tb: 24, tbSp: 4,  spd: 9.06, rate: 0.82 }, l2: { tb: 45, tbSp: 10, spd: 10.2, rate: 0.76 } },
  BLK_FH_LINE: { label: "Line FH",       type: "block", x0:  0.42, x1:  0.42, z0: 0.20, l1: { tb: 24, tbSp: 4,  spd: 8.75, rate: 0.82 }, l2: { tb: 45, tbSp: 10, spd: 10.1, rate: 0.76 } },
  BLK_FAST_WFH:{ label: "Fast Wide FH",  type: "block", x0: -0.42, x1:  0.54, z0: 0.12, l1: { tb: 26, tbSp: 4,  spd: 9.65, rate: 0.78 }, l2: { tb: 52, tbSp: 10, spd: 10.9, rate: 0.74 } },

  // Flat
  FLAT_FH:     { label: "Flat FH",       type: "flat",  x0:  0.00, x1:  0.42, z0: 0.00, l1: { tb: 6,  tbSp: 6,  spd: 8.05, rate: 0.78 }, l2: { tb: 6,  tbSp: 6,  spd: 8.05, rate: 0.78 } },
  FLAT_MID:    { label: "Flat Rnd",      type: "flat",  x0:  0.06, x1:  0.00, z0: 0.00, spreadX: 0.42, l1: { tb: 6, tbSp: 8, spd: 8.00, rate: 0.78 }, l2: { tb: 6, tbSp: 8, spd: 8.00, rate: 0.78 } },

  // Medium Topspin
  TOP_MED_BH:  { label: "Top Med BH",    type: "top",   x0: -0.35, x1: -0.42, z0: 0.10, l1: { tb: 44, tbSp: 6,  spd: 9.40, rate: 0.78 }, l2: { tb: 65, tbSp: 10, spd: 11.7, rate: 0.74 } },
  TOP_MED_MID: { label: "Top Med MID",   type: "top",   x0: -0.15, x1:  0.00, z0: 0.10, l1: { tb: 44, tbSp: 6,  spd: 9.40, rate: 0.78 }, l2: { tb: 65, tbSp: 10, spd: 11.7, rate: 0.74 } },
  TOP_MED_FH:  { label: "Top Med FH",    type: "top",   x0: -0.05, x1:  0.40, z0: 0.10, l1: { tb: 44, tbSp: 6,  spd: 9.40, rate: 0.78 }, l2: { tb: 65, tbSp: 10, spd: 11.7, rate: 0.74 } },
  TOP_MED_RND: { label: "Top Med Rnd",   type: "top",   x0: -0.15, x1:  0.00, z0: 0.10, spreadX: 0.46, l1: { tb: 45, tbSp: 7, spd: 9.50, rate: 0.78 }, l2: { tb: 65, tbSp: 10, spd: 11.7, rate: 0.74 } },

  // Heavy & Fast Topspin
  TOP_HVY_BH:  { label: "Heavy Top BH",  type: "top",   x0: -0.30, x1: -0.42, z0: 0.12, l1: { tb: 65, tbSp: 7,  spd: 12.0, rate: 0.80 }, l2: { tb: 85, tbSp: 10, spd: 12.6, rate: 0.75 } },
  TOP_HVY_FH:  { label: "Heavy Top FH",  type: "top",   x0: -0.23, x1:  0.40, z0: 0.12, l1: { tb: 66, tbSp: 7,  spd: 12.1, rate: 0.80 }, l2: { tb: 85, tbSp: 10, spd: 12.6, rate: 0.75 } },
  TOP_HVY_RND: { label: "Heavy Top Rnd", type: "top",   x0: -0.23, x1:  0.00, z0: 0.12, spreadX: 0.44, l1: { tb: 66, tbSp: 8, spd: 12.1, rate: 0.80 }, l2: { tb: 85, tbSp: 10, spd: 12.6, rate: 0.75 } },
  TOP_FAST_RND:{ label: "Fast Top Rnd",  type: "top",   x0: -0.34, x1:  0.00, z0: 0.45, spreadX: 0.40, l1: { tb: 63, tbSp: 8, spd: 16.0, rate: 0.90 }, l2: { tb: 80, tbSp: 10, spd: 15.8, rate: 0.84 } },

  // Backspin (Short, Long, Deep Chop)
  BS_SHORT_MID:{ label: "Short BS MID",  type: "bs",    x0: -0.12, x1:  0.00, z0: -0.60, short: true, l1: { tb: -28, tbSp: 7, spd: 4.60, rate: 0.90 }, l2: { tb: -28, tbSp: 7, spd: 4.60, rate: 0.90 } },
  BS_SHORT_FH: { label: "Short BS FH",   type: "bs",    x0: -0.10, x1:  0.28, z0: -0.60, short: true, l1: { tb: -28, tbSp: 6, spd: 4.65, rate: 0.90 }, l2: { tb: -28, tbSp: 6, spd: 4.65, rate: 0.90 } },
  BS_SHORT_BH: { label: "Short BS BH",   type: "bs",    x0:  0.10, x1: -0.28, z0: -0.60, short: true, l1: { tb: -28, tbSp: 6, spd: 4.65, rate: 0.90 }, l2: { tb: -28, tbSp: 6, spd: 4.65, rate: 0.90 } },
  BS_LONG_BH:  { label: "Long BS BH",    type: "bs",    x0: -0.22, x1: -0.42, z0: -0.40, l1: { tb: -29, tbSp: 6, spd: 6.83, rate: 0.90 }, l2: { tb: -29, tbSp: 6, spd: 6.83, rate: 0.90 } },
  BS_LONG_FH:  { label: "Long BS FH",    type: "bs",    x0: -0.22, x1:  0.40, z0: -0.40, l1: { tb: -29, tbSp: 6, spd: 6.95, rate: 0.90 }, l2: { tb: -29, tbSp: 6, spd: 6.95, rate: 0.90 } },
  BS_LONG_MID: { label: "Long BS Rnd",   type: "bs",    x0: -0.22, x1:  0.00, z0: -0.40, spreadX: 0.42, l1: { tb: -29, tbSp: 7, spd: 6.83, rate: 0.90 }, l2: { tb: -29, tbSp: 7, spd: 6.83, rate: 0.90 } },
  CHOP_DEEP_FH:{ label: "Deep Chop FH",  type: "bs",    x0:  0.03, x1:  0.38, z0:  0.35, l1: { tb: -34, tbSp: 6, spd: 7.69, rate: 0.95 }, l2: { tb: -34, tbSp: 6, spd: 7.69, rate: 0.95 } },
};

export const DRILLS = [
  { id: "01", name: "01 Small Falkenberg",     cat: "Footwork",        min: 4, random: false, desc: "Spostamento pulito BH → FH con passi laterali e ritorno rapido.", shots: ["BLK_BH", "BLK_FH"] },
  { id: "02", name: "02 Classic Falkenberg",   cat: "Footwork",        min: 4, random: false, desc: "BH → BH (pivot FH) → Wide FH. Salti laterali sugli spostamenti lunghi.", shots: ["BLK_BH", "BLK_BH", "BLK_WFH"] },
  { id: "03", name: "03 FH Middle Wider",      cat: "Footwork",        min: 4, random: false, desc: "Tutto di dritto dal centro aprendo progressivamente sempre più largo.", shots: ["BLK_MID", "BLK_MID_FH", "BLK_MID_BH", "BLK_FH", "BLK_BH", "BLK_WFH"] },
  { id: "04", name: "04 Initiative Push",      cat: "Opening",         min: 9, random: false, desc: "Due tagli su rovescio, poi apertura di dritto su palla lunga + follow-up.", shots: ["BS_LONG_BH", "BS_LONG_BH", "BS_LONG_FH", "BLK_FH", "BLK_MID"] },
  { id: "05", name: "05 Open After Short FH",  cat: "Opening",         min: 9, random: false, desc: "Affondo sul corto, passo indietro e apertura carica di dritto + chiusura.", shots: ["BS_SHORT_FH", "BS_LONG_FH", "BLK_FH", "BLK_WFH"] },
  { id: "06", name: "06 Open with Pivot",      cat: "Opening",         min: 9, random: false, desc: "Apertura di dritto girando attorno al rovescio su taglio lungo + build-up.", shots: ["BS_LONG_BH", "BLK_BH", "BLK_MID", "BLK_WFH"] },
  { id: "07", name: "07 Big Eight",            cat: "Consistency",     min: 5, random: false, desc: "Coordinazione diagonale e lungolinea: un lato sempre cross, l'altro sempre dritto.", shots: ["BLK_BH_DIAG", "BLK_FH_LINE"] },
  { id: "08", name: "08 Small Eight Pivot",    cat: "Consistency",     min: 9, random: false, desc: "Piccoli passi rapidi attorno al rovescio per girare di dritto ad alto ritmo.", shots: ["BLK_BH", "BLK_MID_BH"] },
  { id: "09", name: "09 Middle - Forehand",    cat: "Consistency",     min: 5, random: false, desc: "Sidestep veloci tra centro e dritto mantenendo sempre il baricentro basso.", shots: ["BLK_MID", "BLK_FH"] },
  { id: "10", name: "10 Defense & Attack",     cat: "Defense",         min: 4, random: false, desc: "Alternanza difesa su topspin pesante, rientro al tavolo per aprire il taglio e nuova difesa.", shots: ["TOP_HVY_FH", "BS_LONG_MID", "FLAT_MID", "TOP_MED_BH"] },
  { id: "11", name: "11 Baiting (Locken)",     cat: "Match Play",      min: 9, random: false, desc: "3 scambi su rovescio per invitare al pivot, poi palla veloce improvvisa sul dritto largo.", shots: ["BLK_BH", "BLK_BH", "BLK_BH", "BLK_FAST_WFH"] },
  { id: "12", name: "12 Short Push Rally",     cat: "Match Play",      min: 9, random: false, desc: "Transizione reale da gioco corto → taglio lungo → scambio aperto con topspin casuali.", shots: ["BS_SHORT_MID", "BS_LONG_MID", "TOP_MED_RND", "TOP_HVY_RND"] },
  { id: "13", name: "13 Build-up Play FH",     cat: "Build-up",        min: 9, random: false, desc: "Costruzione in 3 tempi: 1° carico su chop, 2° topspin medio, 3° chiusura piatta.", shots: ["CHOP_DEEP_FH", "BLK_FH", "FLAT_FH"] },
  { id: "14", name: "14 Finish on Move",       cat: "Build-up",        min: 4, random: false, desc: "Due rovesci sicuri a basso rischio, poi accelerazione decisiva di dritto in movimento.", shots: ["BLK_BH", "BLK_BH", "BLK_FAST_WFH"] },
  { id: "15", name: "15 Counter-Top Block",    cat: "Counter-Topspin", min: 9, random: false, desc: "Due block controllati su topspin medio, poi controtopspin attivo su topspin pesante.", shots: ["TOP_MED_BH", "TOP_MED_BH", "TOP_HVY_FH"] },
  { id: "16", name: "16 Counter-Top Rally",    cat: "Counter-Topspin", min: 9, random: true,  desc: "Rally casuale ad alta intensità: mix di topspin medi, pesanti e fast top su tutto il tavolo.", shots: ["TOP_MED_BH", "TOP_MED_FH", "TOP_HVY_BH", "TOP_HVY_FH", "TOP_FAST_RND"] },
  { id: "17", name: "17 Flick Your Way BH",    cat: "Flick",           min: 9, random: false, desc: "Ingresso al tavolo per Banana/Strawberry flick di rovescio, poi passo indietro e follow-up.", shots: ["BS_SHORT_BH", "BLK_BH", "BLK_MID"] },
  { id: "18", name: "18 1-3x FH then BH",      cat: "Consistency",     min: 5, random: false, desc: "Serie di 3 topspin di dritto a ritmo costante seguiti da cambio rapido sul rovescio.", shots: ["BLK_FH", "BLK_FH", "BLK_FH", "BLK_BH"] },
  { id: "19", name: "19 Back and Forth",       cat: "Consistency",     min: 5, random: false, desc: "Alternanza stretta BH → Centro → BH → uscita sul dritto con passi laterali perfetti.", shots: ["BLK_BH", "BLK_MID", "BLK_BH", "BLK_FH"] },
  { id: "20", name: "20 Block to Elbow",       cat: "Match Play",      min: 5, random: true,  desc: "Irregolare sul punto di incrocio (gomito): leggi la traiettoria e scegli subito BH o pivot FH.", shots: ["BLK_BH", "BLK_MID", "BLK_MID_BH"] },
  { id: "21", name: "21 Build-up Play BH",     cat: "Build-up",        min: 5, random: false, desc: "Costruzione sul rovescio (o pivot sulla 3ª palla): apertura carica → medio → chiusura.", shots: ["BS_LONG_BH", "BLK_BH", "BLK_BH"] },
  { id: "22", name: "22 BH Def BH & Mid",      cat: "Defense",         min: 5, random: false, desc: "Difesa di rovescio alternata tra angolo e punto di incrocio (crossover).", shots: ["TOP_MED_BH", "TOP_MED_MID"] },
  { id: "23", name: "23 BH Def + FH CT",       cat: "Defense",         min: 5, random: false, desc: "Passaggio da difesa passiva di rovescio a controtopspin attivo di dritto.", shots: ["TOP_MED_BH", "TOP_MED_BH", "TOP_HVY_FH", "BLK_FH"] },
  { id: "24", name: "24 Def & Push BH",        cat: "Defense",         min: 5, random: false, desc: "Alternanza difesa su topspin e push profondo sul rovescio (liscia o puntini).", shots: ["TOP_MED_BH", "BS_LONG_BH"] },
  { id: "25", name: "25 Def & Push FH",        cat: "Defense",         min: 5, random: false, desc: "Alternanza difesa su topspin e push profondo sul dritto.", shots: ["TOP_MED_FH", "BS_LONG_FH"] },
  { id: "26", name: "26 Def & Push Rnd",       cat: "Defense",         min: 5, random: true,  desc: "Irregolare: reagisci in millisecondi difendendo il topspin e spingendo il backspin.", shots: ["TOP_MED_BH", "BS_LONG_BH"] },
  { id: "27", name: "27 Def FH/BH Rnd",        cat: "Defense",         min: 5, random: true,  desc: "Difesa casuale su entrambi i lati del tavolo (ottima anche per girare la racchetta).", shots: ["TOP_MED_BH", "TOP_MED_FH"] },
  { id: "28", name: "28 Flick Your Way FH",    cat: "Flick",           min: 5, random: false, desc: "Ingresso rapido per flick di dritto sul corto + uscita e controllo sullo scambio.", shots: ["BS_SHORT_FH", "BLK_FH", "BLK_MID"] },
  { id: "29", name: "29 Two - One",            cat: "Consistency",     min: 5, random: false, desc: "Classico 2 rovesci + 1 dritto: ritmo e continuità meccanica.", shots: ["BLK_BH", "BLK_BH", "BLK_FH"] },
  { id: "30", name: "30 Two - Two",            cat: "Consistency",     min: 5, random: false, desc: "Classico 2 rovesci + 2 dritti: simmetria e recupero della posizione.", shots: ["BLK_BH", "BLK_BH", "BLK_FH", "BLK_FH"] },
  { id: "31", name: "31 Two - Two Def",        cat: "Defense",         min: 5, random: false, desc: "Due difese sul rovescio e due sul dritto contro topspin continuo.", shots: ["TOP_MED_BH", "TOP_MED_BH", "TOP_MED_FH", "TOP_MED_FH"] },
  { id: "32", name: "32 Up and Down",          cat: "Footwork",        min: 5, random: false, desc: "Movimento avanti-indietro: affondo sul corto, recupero al centro, controtopspin profondo.", shots: ["BS_SHORT_MID", "BLK_MID", "TOP_HVY_FH"] },
];

export const WEEKLY_PLAN = [
  {
    day: 1,
    short: "G1",
    title: "Footwork & Rally Endurance",
    duration: "~42 min",
    focus: "Spostamenti laterali, reazione sul gomito a mente fresca, pivot e chiusura in movimento.",
    blocks: [
      { drillId: "09", phase: "1 · Attivazione (L1)",    recLevel: 1 },
      { drillId: "20", phase: "2 · Choice Reaction",     recLevel: 2 },
      { drillId: "02", phase: "3 · Core Footwork",       recLevel: 2 },
      { drillId: "03", phase: "3 · Core Footwork",       recLevel: 2 },
      { drillId: "19", phase: "3 · Transizione",         recLevel: 2 },
      { drillId: "14", phase: "4 · Chiusura",            recLevel: 2 },
      { drillId: "11", phase: "4 · Transfer Match",      recLevel: 2 },
    ]
  },
  {
    day: 2,
    short: "G2",
    title: "Prime 3 Palle: Corto, Flick & Apertura",
    duration: "~44 min",
    focus: "Tocco fine a cervello fresco, lettura spin (Echo / Random), flick BH/FH e apertura su bs.",
    blocks: [
      { drillId: "29", phase: "1 · Attivazione (L1)",    recLevel: 1 },
      { drillId: "26", phase: "2 · Lettura Spin / Echo", recLevel: 2 },
      { drillId: "17", phase: "3 · Flick BH",            recLevel: 2 },
      { drillId: "28", phase: "3 · Flick FH",            recLevel: 2 },
      { drillId: "05", phase: "3 · Apertura dopo Corto", recLevel: 2 },
      { drillId: "04", phase: "4 · Iniziativa da Push",  recLevel: 2 },
    ]
  },
  {
    day: 3,
    short: "G3",
    title: "Ritmo Alto, Controtopspin & Build-up",
    duration: "~42 min",
    focus: "Gestione spin 65–90 rps, reazione visiva ad alta velocità e cambio di marcia in 3 colpi.",
    blocks: [
      { drillId: "07", phase: "1 · Attivazione (L1)",    recLevel: 1 },
      { drillId: "16", phase: "2 · Stimolo Visivo Rnd",  recLevel: 2 },
      { drillId: "13", phase: "3 · Build-up FH",         recLevel: 2 },
      { drillId: "21", phase: "3 · Build-up BH / Pivot", recLevel: 2 },
      { drillId: "15", phase: "4 · Block → Controtop",   recLevel: 2 },
    ]
  },
  {
    day: 4,
    short: "G4",
    title: "Interferenza Contestuale & Match Transfer",
    duration: "~42 min",
    focus: "Massima variabilità casuale (ritenzione a lungo termine), profondità avanti-indietro e difesa attiva.",
    blocks: [
      { drillId: "30", phase: "1 · Attivazione (L1)",    recLevel: 1 },
      { drillId: "27", phase: "2 · Reazione Lati Rnd",   recLevel: 2 },
      { drillId: "32", phase: "3 · Up & Down",           recLevel: 2 },
      { drillId: "12", phase: "3 · Short → Random Rally",recLevel: 2 },
      { drillId: "10", phase: "4 · Difesa & Attacco",    recLevel: 2 },
      { drillId: "06", phase: "4 · Apertura con Pivot",  recLevel: 2 },
    ]
  }
];

export const PHASES_12W = [
  {
    phase: "FASE 01",
    weeks: "Sett. 1 – 4",
    name: "Acquisizione Meccanica",
    ratio: "70% L1 / 30% L2",
    note: "Speed 1.0x. Obiettivo: >80% palle pulite in campo per fissare angoli e timing (+17% precisione multiball)."
  },
  {
    phase: "FASE 02",
    weeks: "Sett. 5 – 8",
    name: "Sovraccarico & Spin",
    ratio: "20% L1 / 80% L2",
    note: "Spin 45–85 ±10 rps, speed 1.05x sui drill consolidati. Integra Echo Machine ai Giorni 2 e 4."
  },
  {
    phase: "FASE 03",
    weeks: "Sett. 9 – 12",
    name: "Ritenzione & Match Transfer",
    ratio: "100% L2 + Random",
    note: "Massima interferenza contestuale (drill 12, 16, 20, 26, 27) + set finali a tema per consolidare in partita."
  }
];

export const SCIENCE_CARDS = [
  { metric: "+17.3%", label: "Precisione Multiball", detail: "6 settimane (3×/sett, 16 sessioni): il volume ripetitivo alza rapidamente la meccanica di base." },
  { metric: "-88.6 ms", label: "Choice Reaction Time", detail: "Stimoli visivi variabili/casuali tagliano i tempi di scelta e aumentano la consistenza di +14.8 colpi." },
  { metric: "+24.6%", label: "Ritenzione Random", detail: "Meta-analisi 2024 (35 studi): la pratica casuale/variabile batte il bloccato nel transfer a lungo termine." },
  { metric: "+23.5%", label: "VR Transfer & Serve", detail: "12 settimane VR (PMC11548689): +8.2 colpi rally endurance, -45.3 ms reazione, +18.7 pt tecnici." }
];
