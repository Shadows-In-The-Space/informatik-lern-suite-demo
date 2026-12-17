/**
 * Shared Incident-Response Gamification Engine for Linux Terminal Trainer & Linux Rechte-Trainer.
 * Pure ES module (Zero-DOM, 100 % offline, Node.js testable) with localStorage persistence.
 */

export const GAMIFICATION_STORAGE_KEY = 'informatik_lern_suite_gamification_v1';

export const TRAINER_CAMPAIGNS = {
  linux: {
    id: 'linux',
    title: 'Tag 1: Alex’ Webapp-Arbeitsplatz klarmachen',
    subtitle: '10 Incident-Tickets rund um Navigation, Dateien, Logs, Rechte & Archive',
    totalQuests: 10,
    maxStars: 30,
    certificateTitle: 'Linux Terminal Incident-Admin',
    cleanCriterionLabel: 'Eigenständig getippt (ohne Testen-Vorlage)',
    bonusLabel: null,
    defaultBaseXp: {
      'q1-orientierung': 80,
      'q2-navigation': 85,
      'q3-struktur': 90,
      'q4-kopieren': 95,
      'q5-verschieben': 100,
      'q6-schreiben': 105,
      'q7-grep-pipe': 115,
      'q8-rechte': 125,
      'q9-tar-backup': 120,
      'q10-archiv-entpacken': 135,
    },
    ranks: [
      { minXp: 0, title: 'Terminal-Azubi', icon: '🌱' },
      { minXp: 180, title: 'Pfad-Navigator', icon: '🧭' },
      { minXp: 450, title: 'Junior-Sysadmin', icon: '🛠️' },
      { minXp: 800, title: 'Bash-Operator', icon: '⚡' },
      { minXp: 1120, title: 'Senior Linux-Admin', icon: '🏆' },
    ],
    serverStages: [
      { minSolved: 0, maxSolved: 2, label: 'Chaos', color: 'crit', icon: '🔴' },
      { minSolved: 3, maxSolved: 6, label: 'Aufräumen', color: 'warn', icon: '🟠' },
      { minSolved: 7, maxSolved: 9, label: 'Fast startklar', color: 'mid', icon: '🟡' },
      { minSolved: 10, maxSolved: 99, label: 'Startklar', color: 'ok', icon: '🟢' },
    ],
    badges: [
      {
        id: 'first_ticket',
        icon: '🚀',
        title: 'Erster Einsatz',
        desc: 'Erstes Incident-Ticket erfolgreich gelöst.',
        check: (s) => s.solvedCount >= 1,
      },
      {
        id: 'freehand_coder',
        icon: '⌨️',
        title: 'Freihand-Tipper',
        desc: 'Mind. 4 Tickets eigenständig ohne Testen-/Inspektor-Vorlage gelöst.',
        check: (s) => s.cleanCount >= 4,
      },
      {
        id: 'pathfinder',
        icon: '🧭',
        title: 'Pfadfinder',
        desc: 'Tickets #CLI-01 & #CLI-02 (Orientierung & Navigation) gelöst.',
        check: (s) => Boolean(s.quests['q1-orientierung'] && s.quests['q2-navigation']),
      },
      {
        id: 'pipe_pro',
        icon: '🧪',
        title: 'Pipe-Profi',
        desc: 'Ticket #CLI-07 (grep | wc -l) ohne Lösungstipp gelöst.',
        check: (s) => Boolean(s.quests['q7-grep-pipe']?.noHint),
      },
      {
        id: 'archive_pro',
        icon: '📦',
        title: 'Archiv-Meister:in',
        desc: 'Tickets #CLI-09 & #CLI-10 (tar-Backup & Entpacken) gelöst.',
        check: (s) => Boolean(s.quests['q9-tar-backup'] && s.quests['q10-archiv-entpacken']),
      },
      {
        id: 'clean_streak',
        icon: '🔥',
        title: 'Heißer Lauf',
        desc: '3 Tickets in Folge eigenständig (ohne Vorlage) gelöst.',
        check: (s) => s.bestStreak >= 3,
      },
      {
        id: 'webapp_hero',
        icon: '🟢',
        title: 'Webapp-Retter',
        desc: 'Alle 10 Incident-Tickets erfolgreich gemeistert.',
        check: (s) => s.solvedCount >= 10,
      },
      {
        id: 'perfectionist',
        icon: '🌟',
        title: 'Perfektionist:in',
        desc: 'Alle 30 von 30 möglichen Sternen erreicht.',
        check: (s) => s.totalStars >= 30,
      },
    ],
  },
  permissions: {
    id: 'permissions',
    title: 'Operation Go-Live: Kurszeitungs-Server härten',
    subtitle: '10 Incident-Tickets rund um POSIX-Rechte, SGID, Sticky Bit & Least Privilege',
    totalQuests: 10,
    maxStars: 30,
    certificateTitle: 'Linux Rechte- & Security-Admin',
    cleanCriterionLabel: 'Ohne Sicherheits-Warnung (Least Privilege)',
    bonusLabel: '+20 XP Terminal-Bonus',
    defaultBaseXp: {
      p1: 80,
      p2: 85,
      p3: 90,
      p4: 95,
      p5: 100,
      p6: 105,
      p7: 115,
      p8: 115,
      p9: 120,
      p10: 150,
    },
    ranks: [
      { minXp: 0, title: 'Sicherheits-Praktikant:in', icon: '🌱' },
      { minXp: 220, title: 'Junior-Admin', icon: '🔑' },
      { minXp: 520, title: 'System-Operator', icon: '🛡️' },
      { minXp: 900, title: 'Security-Spezialist:in', icon: '🔐' },
      { minXp: 1220, title: 'Chief Security Architect', icon: '🏆' },
    ],
    serverStages: [
      { minSolved: 0, maxSolved: 2, label: 'Kritisch', color: 'crit', icon: '🔴' },
      { minSolved: 3, maxSolved: 5, label: 'Angreifbar', color: 'warn', icon: '🟠' },
      { minSolved: 6, maxSolved: 9, label: 'Härtung läuft', color: 'mid', icon: '🟡' },
      { minSolved: 10, maxSolved: 99, label: 'Go-Live bereit', color: 'ok', icon: '🟢' },
    ],
    badges: [
      {
        id: 'first_ticket',
        icon: '🚀',
        title: 'Erster Einsatz',
        desc: 'Erstes Incident-Ticket erfolgreich gelöst.',
        check: (s) => s.solvedCount >= 1,
      },
      {
        id: 'least_privilege',
        icon: '🛡️',
        title: 'Least-Privilege-Wächter',
        desc: 'Mind. 5 Tickets komplett ohne Sicherheits-Warnung gelöst.',
        check: (s) => s.cleanCount >= 5,
      },
      {
        id: 'terminal_ninja',
        icon: '🥷',
        title: 'Terminal-Ninja',
        desc: 'Mind. 3 Tickets mithilfe des Mini-Terminals gelöst.',
        check: (s) => s.terminalCount >= 3,
      },
      {
        id: 'special_bits',
        icon: '✨',
        title: 'Sonderbit-Profi',
        desc: 'SGID (#INC-07) und Sticky Bit (#INC-08) gemeistert.',
        check: (s) => Boolean(s.quests.p7 && s.quests.p8),
      },
      {
        id: 'owner_trap',
        icon: '🎯',
        title: 'Owner-Falle durchschaut',
        desc: '#INC-06 (First-Match-Wins) ohne Lösungstipp gelöst.',
        check: (s) => Boolean(s.quests.p6?.noHint),
      },
      {
        id: 'clean_streak',
        icon: '🔥',
        title: 'Heißer Lauf',
        desc: '3 Tickets in Folge ohne Sicherheits-Warnung gelöst.',
        check: (s) => s.bestStreak >= 3,
      },
      {
        id: 'golive_hero',
        icon: '🟢',
        title: 'Go-Live-Retter',
        desc: 'Alle 10 Incident-Tickets inkl. Go-Live-Audit gelöst.',
        check: (s) => s.solvedCount >= 10,
      },
      {
        id: 'perfectionist',
        icon: '🌟',
        title: 'Perfektionist:in',
        desc: 'Alle 30 von 30 möglichen Sternen erreicht.',
        check: (s) => s.totalStars >= 30,
      },
    ],
  },
};

export function computeStars({ usedSolutionHint = false, cleanRun = true } = {}) {
  if (!usedSolutionHint && cleanRun) return 3;
  if (!usedSolutionHint || cleanRun) return 2;
  return 1;
}

export function computeQuestXp({ baseXp = 80, stars = 1, bonusXp = 0 } = {}) {
  const clampedStars = Math.max(1, Math.min(3, Number(stars) || 1));
  const safeBase = Math.max(0, Number(baseXp) || 0);
  const safeBonus = Math.max(0, Number(bonusXp) || 0);
  return safeBase + (clampedStars - 1) * 25 + safeBonus;
}

function getRankForXp(ranks, totalXp) {
  let idx = 0;
  for (let i = 0; i < ranks.length; i += 1) {
    if (totalXp >= ranks[i].minXp) idx = i;
  }
  const current = { ...ranks[idx], index: idx };
  const next = idx + 1 < ranks.length ? { ...ranks[idx + 1], index: idx + 1 } : null;
  let rankPct = 100;
  if (next) {
    const span = Math.max(1, next.minXp - current.minXp);
    rankPct = Math.max(0, Math.min(100, Math.round(((totalXp - current.minXp) / span) * 100)));
  }
  return { current, next, rankPct };
}

function getServerStage(stages, solvedCount) {
  for (const st of stages) {
    if (solvedCount >= st.minSolved && solvedCount <= st.maxSolved) {
      return { ...st };
    }
  }
  return { ...stages[stages.length - 1] };
}

export function computeTrainerSummary(campaign, trainerRecord = { quests: {}, currentStreak: 0, bestStreak: 0 }) {
  const quests = trainerRecord?.quests && typeof trainerRecord.quests === 'object' ? trainerRecord.quests : {};
  const entries = Object.values(quests);
  const solvedCount = Math.min(campaign.totalQuests, entries.length);
  const totalStars = entries.reduce((acc, q) => acc + Math.max(1, Math.min(3, Number(q?.stars) || 1)), 0);
  const questXp = entries.reduce((acc, q) => acc + Math.max(0, Number(q?.xp) || 0), 0);
  const cleanCount = entries.filter((q) => Boolean(q?.clean)).length;
  const terminalCount = entries.filter((q) => Boolean(q?.usedBonus)).length;
  const currentStreak = Math.max(0, Number(trainerRecord?.currentStreak) || 0);
  const bestStreak = Math.max(currentStreak, Number(trainerRecord?.bestStreak) || 0);
  const streakBonusXp = bestStreak * 15;
  const totalXp = questXp + streakBonusXp;

  const { current: rank, next: nextRank, rankPct } = getRankForXp(campaign.ranks, totalXp);
  const serverStatus = getServerStage(campaign.serverStages, solvedCount);

  const statsForBadges = {
    solvedCount,
    totalStars,
    cleanCount,
    terminalCount,
    currentStreak,
    bestStreak,
    totalXp,
    quests,
  };

  const allBadges = campaign.badges.map((b) => ({
    id: b.id,
    icon: b.icon,
    title: b.title,
    desc: b.desc,
    unlocked: Boolean(b.check(statsForBadges)),
  }));
  const unlockedBadges = allBadges.filter((b) => b.unlocked);

  return {
    trainerId: campaign.id,
    title: campaign.title,
    subtitle: campaign.subtitle,
    certificateTitle: campaign.certificateTitle,
    cleanCriterionLabel: campaign.cleanCriterionLabel,
    bonusLabel: campaign.bonusLabel,
    solvedCount,
    totalQuests: campaign.totalQuests,
    totalStars,
    maxStars: campaign.maxStars,
    questXp,
    streakBonusXp,
    totalXp,
    rank,
    nextRank,
    rankPct,
    serverStatus,
    currentStreak,
    bestStreak,
    cleanCount,
    terminalCount,
    quests,
    allBadges,
    unlockedBadges,
    isComplete: solvedCount >= campaign.totalQuests,
  };
}

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function getDefaultStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // ignore
  }
  return createMemoryStorage();
}

function emptyTrainerRecord() {
  return { quests: {}, currentStreak: 0, bestStreak: 0 };
}

export class GamificationStore {
  constructor(storage = null) {
    this.storage = storage || getDefaultStorage();
  }

  load() {
    const fallback = { version: 1, prefs: { soundEnabled: false, learnerName: '' }, trainers: {} };
    try {
      const raw = this.storage.getItem(GAMIFICATION_STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return fallback;
      return {
        version: 1,
        prefs: {
          soundEnabled: Boolean(parsed.prefs?.soundEnabled),
          learnerName: typeof parsed.prefs?.learnerName === 'string' ? parsed.prefs.learnerName.slice(0, 80) : '',
        },
        trainers: parsed.trainers && typeof parsed.trainers === 'object' ? parsed.trainers : {},
      };
    } catch {
      return fallback;
    }
  }

  save(data) {
    try {
      this.storage.setItem(GAMIFICATION_STORAGE_KEY, JSON.stringify({
        version: 1,
        prefs: {
          soundEnabled: Boolean(data?.prefs?.soundEnabled),
          learnerName: typeof data?.prefs?.learnerName === 'string' ? data.prefs.learnerName.slice(0, 80) : '',
        },
        trainers: data?.trainers && typeof data.trainers === 'object' ? data.trainers : {},
      }));
      return true;
    } catch {
      return false;
    }
  }

  getPrefs() {
    return this.load().prefs;
  }

  setSoundEnabled(enabled) {
    const data = this.load();
    data.prefs.soundEnabled = Boolean(enabled);
    this.save(data);
    return data.prefs;
  }

  setLearnerName(name) {
    const data = this.load();
    data.prefs.learnerName = String(name ?? '').slice(0, 80);
    this.save(data);
    return data.prefs;
  }

  getTrainerRecord(trainerId) {
    const data = this.load();
    const rec = data.trainers[trainerId];
    if (!rec || typeof rec !== 'object') return emptyTrainerRecord();
    return {
      quests: rec.quests && typeof rec.quests === 'object' ? { ...rec.quests } : {},
      currentStreak: Math.max(0, Number(rec.currentStreak) || 0),
      bestStreak: Math.max(0, Number(rec.bestStreak) || 0),
    };
  }

  getSummary(trainerId) {
    const campaign = TRAINER_CAMPAIGNS[trainerId];
    if (!campaign) throw new Error(`Unknown gamification campaign: ${trainerId}`);
    return computeTrainerSummary(campaign, this.getTrainerRecord(trainerId));
  }

  recordCompletion(
    trainerId,
    questId,
    { baseXp = null, usedSolutionHint = false, cleanRun = true, bonusXp = 0, usedBonus = false } = {},
  ) {
    const campaign = TRAINER_CAMPAIGNS[trainerId];
    if (!campaign) throw new Error(`Unknown gamification campaign: ${trainerId}`);
    const qKey = String(questId);
    const resolvedBase = baseXp ?? campaign.defaultBaseXp[qKey] ?? 80;

    const data = this.load();
    const rec = data.trainers[trainerId] && typeof data.trainers[trainerId] === 'object'
      ? {
          quests: { ...(data.trainers[trainerId].quests || {}) },
          currentStreak: Math.max(0, Number(data.trainers[trainerId].currentStreak) || 0),
          bestStreak: Math.max(0, Number(data.trainers[trainerId].bestStreak) || 0),
        }
      : emptyTrainerRecord();

    const prevSummary = computeTrainerSummary(campaign, rec);
    const prevUnlockedIds = new Set(prevSummary.unlockedBadges.map((b) => b.id));
    const prevRankIdx = prevSummary.rank.index;

    const attemptStars = computeStars({ usedSolutionHint, cleanRun });
    const attemptXp = computeQuestXp({ baseXp: resolvedBase, stars: attemptStars, bonusXp });
    const prevEntry = rec.quests[qKey] || null;

    const isFirstSolve = !prevEntry;
    const starsImproved = Boolean(prevEntry && attemptStars > prevEntry.stars);
    const bestStars = prevEntry ? Math.max(prevEntry.stars, attemptStars) : attemptStars;
    const bestXp = prevEntry ? Math.max(prevEntry.xp, attemptXp) : attemptXp;
    const xpImproved = Boolean(prevEntry && bestXp > prevEntry.xp);
    const gainedXp = prevEntry ? Math.max(0, bestXp - prevEntry.xp) : bestXp;

    const becameClean = Boolean(cleanRun && (!prevEntry || !prevEntry.clean));
    if (isFirstSolve) {
      if (cleanRun) {
        rec.currentStreak += 1;
        rec.bestStreak = Math.max(rec.bestStreak, rec.currentStreak);
      } else {
        rec.currentStreak = 0;
      }
    } else if (becameClean) {
      rec.currentStreak += 1;
      rec.bestStreak = Math.max(rec.bestStreak, rec.currentStreak);
    }

    rec.quests[qKey] = {
      stars: bestStars,
      xp: bestXp,
      clean: Boolean(prevEntry?.clean || cleanRun),
      noHint: Boolean(prevEntry?.noHint || !usedSolutionHint),
      usedBonus: Boolean(prevEntry?.usedBonus || usedBonus),
      solvedAt: prevEntry?.solvedAt || new Date().toISOString(),
    };

    data.trainers[trainerId] = rec;
    this.save(data);

    const summary = computeTrainerSummary(campaign, rec);
    const newBadges = summary.unlockedBadges.filter((b) => !prevUnlockedIds.has(b.id));
    const rankUp = summary.rank.index > prevRankIdx;

    return {
      questId: qKey,
      isFirstSolve,
      starsImproved,
      xpImproved,
      attemptStars,
      bestStars,
      gainedXp,
      prevRank: prevSummary.rank,
      newRank: summary.rank,
      rankUp,
      newBadges,
      summary,
    };
  }

  syncWithCompleted(trainerId, completedIds = []) {
    const campaign = TRAINER_CAMPAIGNS[trainerId];
    if (!campaign) return null;
    const validSet = new Set(Array.from(completedIds || []).map(String));
    const data = this.load();
    const existing = data.trainers[trainerId];
    const rec = existing && typeof existing === 'object'
      ? {
          quests: { ...(existing.quests || {}) },
          currentStreak: Math.max(0, Number(existing.currentStreak) || 0),
          bestStreak: Math.max(0, Number(existing.bestStreak) || 0),
        }
      : emptyTrainerRecord();

    let changed = false;

    for (const k of Object.keys(rec.quests)) {
      if (!validSet.has(k)) {
        delete rec.quests[k];
        changed = true;
      }
    }

    for (const k of validSet) {
      if (!rec.quests[k]) {
        const baseXp = campaign.defaultBaseXp[k] ?? 80;
        rec.quests[k] = {
          stars: 2,
          xp: computeQuestXp({ baseXp, stars: 2, bonusXp: 0 }),
          clean: true,
          noHint: true,
          usedBonus: false,
          solvedAt: new Date().toISOString(),
        };
        changed = true;
      }
    }

    if (validSet.size === 0 && (rec.currentStreak !== 0 || rec.bestStreak !== 0)) {
      rec.currentStreak = 0;
      rec.bestStreak = 0;
      changed = true;
    }

    if (changed) {
      data.trainers[trainerId] = rec;
      this.save(data);
    }

    return computeTrainerSummary(campaign, rec);
  }

  resetTrainer(trainerId) {
    const data = this.load();
    delete data.trainers[trainerId];
    this.save(data);
  }
}

export const defaultGamification = new GamificationStore();
