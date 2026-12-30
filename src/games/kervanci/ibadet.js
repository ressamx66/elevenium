"use strict";

(() => {
  const settings = { secondsPerHour: 300, capacityLimit: 1000, startingStrength: 50,
    strengthDailyGain: 1, startingMinute: 360, sectionMs: 2000 };
  const attributes = {
    hunger: ["Açlık", "◈", "#ae784b", "Açlığa dayanma kapasitemi artır."],
    thirst: ["Susuzluk", "◆", "#67b5eb", "Susuzluğa dayanma kapasitemi artır."],
    energy: ["Enerji", "ϟ", "#f5d365", "Enerji kapasitemi artır."],
    health: ["Sağlık", "♥", "#ec777a", "Sağlık kapasitemi artır."],
    strength: ["Güç", "✦", "#c59ae6", "Güç kapasitemi artır."]
  };
  const prayers = [
    { name: "Sabah", hour: 5, color: "#a6d9f2", parts: ["2 rekât sünnet", "2 rekât farz"], stat: "energy", dua: "Allah’ım, enerjimi artır." },
    { name: "Öğle", hour: 12, color: "#f1ce77", parts: ["4 rekât ön sünnet", "4 rekât farz", "2 rekât son sünnet"], stat: "thirst", dua: "Allah’ım, susuzluğa dayanma gücümü artır." },
    { name: "İkindi", hour: 15, color: "#a8d49e", parts: ["4 rekât sünnet", "4 rekât farz"], stat: "health", dua: "Allah’ım, sağlığımı artır." },
    { name: "Akşam", hour: 18, color: "#ffb278", parts: ["3 rekât farz", "2 rekât sünnet"], stat: "strength", dua: "Allah’ım, gücümü artır." },
    { name: "Yatsı", hour: 20, color: "#d6b1ef", parts: ["4 rekât sünnet", "4 rekât farz", "2 rekât son sünnet", "3 rekât vitir (vacip)"], stat: "hunger", dua: "Allah’ım, açlığa dayanma gücümü artır." }
  ];
  const daily = () => ({ progress: prayers.map(() => 0), rewards: prayers.map(() => false), bonus: false });
  const statNumber = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2, useGrouping: false });
  const formatStat = value => statNumber.format(value);
  const roundStat = value => Math.round(value * 100) / 100;
  // One entry per permanent ability, e.g. statLimitBonuses.health.endurance = 50.
  function statLimit(state, key) {
    let limit = settings.capacityLimit;
    const bonuses = state.statLimitBonuses?.[key];
    if (bonuses && typeof bonuses === "object" && !Array.isArray(bonuses)) {
      for (const bonus of Object.values(bonuses)) {
        if (Number.isSafeInteger(bonus) && bonus > 0) limit += Math.min(bonus, Number.MAX_SAFE_INTEGER - limit);
      }
    }
    return limit;
  }
  const clampStrength = (value, limit = settings.capacityLimit) => Number.isFinite(value)
    ? Math.max(settings.startingStrength, Math.min(limit, value))
    : settings.startingStrength;
  const initial = () => ({
    day: 1, minute: settings.startingMinute, dirhem: 25, daily: daily(),
    stats: Object.fromEntries(Object.keys(attributes).map(key => {
      const start = key === "strength" ? settings.startingStrength : 50;
      return [key, { current: start, max: start }];
    }))
  });

  function create(storage) {
    const key = "kervanci.taif.v1";
    let state = initial();
    try {
      const saved = JSON.parse(storage.getItem(key));
      if (saved && saved.stats && saved.daily && Number.isFinite(saved.minute)) state = saved;
    } catch {}
    const strength = state.stats.strength ||= {};
    const limit = statLimit(state, "strength");
    strength.current = clampStrength(strength.current, limit);
    strength.max = Math.max(strength.current, clampStrength(strength.max, limit));
    for (const key of Object.keys(attributes)) {
      if (key === "strength") continue;
      const stat = state.stats[key] ||= { current: 50, max: 50 };
      stat.max = Math.min(statLimit(state, key), Math.max(0, stat.max));
      stat.current = Math.min(stat.max, Math.max(0, stat.current));
    }
    const prayerDay = () => state.day - (state.minute < 300 ? 1 : 0);
    state.daily.day ??= prayerDay();
    const history = state.prayerHistory ||= { first: state.daily.day, days: {} };
    function historyRows(day) {
      if (day < history.first || day > state.daily.day) return [];
      const minute = state.minute < 300 ? state.minute + 1440 : state.minute;
      return prayers.map(({ name }, i) => {
        if (day !== state.daily.day) return history.days[day]?.[i] || { name, kind: "missed" };
        if (!complete(i)) return minute >= [675,900,1080,1200,1740][i] ? { name, kind: "missed" } : null;
        const kind = i === 2 && state.daily.afternoonFarzOnly ? "late" :
          i === 0 && state.daily.morningMakeup ? (state.daily.rewards[0] ? "makeup" : "pending") : "done";
        return { name, kind, time: state.daily.finishedAt?.[i] };
      });
    }
    function syncPrayerDay() {
      if (state.daily.day === prayerDay()) return;
      const rows = historyRows(state.daily.day);
      if (rows.some(r => r && r.kind !== "missed")) history.days[state.daily.day] = rows;
      state.daily = { ...daily(), day: prayerDay() };
    }
    function save() {
      try { storage.beforeSave?.(state); storage.setItem(key, JSON.stringify(state)); } catch {}
      if (typeof window.dispatchEvent === "function") window.dispatchEvent(new Event("kervanci-state-saved"));
    }
    function advance(minutes) {
      state.minute += minutes;
      if (state.minute >= 1440) {
        state.day += Math.floor(state.minute / 1440);
        state.minute %= 1440;
      }
      syncPrayerDay();
    }
    function current() {
      if (state.minute < 300) return 4;
      if (state.minute >= 420 && state.minute < 465 || state.minute >= 675 && state.minute < 720) return -1;
      if (state.minute >= 465 && state.minute < 675) return complete(0) ? -1 : 0;
      return prayers.findLastIndex(prayer => state.minute >= prayer.hour * 60);
    }
    function prayerMode() {
      if (state.minute >= 420 && state.minute < 465) return "sunrise";
      if (state.minute >= 675 && state.minute < 720) return "noon";
      if (state.minute >= 465 && state.minute < 675) return "makeup";
      if (state.minute >= 1035 && state.minute < 1080) return "afternoon";
      return "normal";
    }
    const complete = index => state.daily.progress[index] === prayers[index].parts.length;
    const pending = index => complete(index) && !state.daily.rewards[index];
    const bonusReady = () => !state.daily.bonus && prayers.every((_, i) => complete(i) && state.daily.rewards[i]);
    function recordPrayer(index) {
      const ap = state.resolvePoints ||= { balance: 0, streak: 0, last: null };
      const ordinal = (prayerDay() - 1) * prayers.length + index;
      if (ap.last === ordinal) return;
      ap.streak = ap.last === ordinal - 1 ? ap.streak + 1 : 1;
      ap.last = ordinal;
      if (ap.streak % 5 === 0) ap.balance += 1;
      if (ap.streak % 40 === 0) ap.balance += 2;
    }
    function finishPart(day, index, part) {
      if (day !== state.day || index !== current() || complete(index) || part !== state.daily.progress[index]) return false;
      state.daily.progress[index]++;
      if (prayerMode() === "makeup" && index === 0 || prayerMode() === "afternoon" && index === 2) {
        state.daily.progress[index] = prayers[index].parts.length;
        if (index === 0) state.daily.morningMakeup = true;
        else {
          state.daily.afternoonFarzOnly = true;
          state.daily.rewards[index] = true;
        }
      }
      if (complete(index)) {
        (state.daily.finishedAt ||= {})[index] = Math.floor(state.minute);
        if (!(index === 0 && state.daily.morningMakeup)) recordPrayer(index);
      }
      save();
      return true;
    }
    // The mosque previews exactly the same capped values as the saved reward.
    function preview(stat) {
      const gain = stat === "strength" ? settings.strengthDailyGain : 1;
      const max = Math.min(statLimit(state, stat), state.stats[stat].max + gain);
      return { max, current: Math.min(max, state.stats[stat].current + gain) };
    }
    function claim(index, stat) {
      if (!Object.hasOwn(attributes, stat)) return false;
      if (index === "bonus") {
        if (!bonusReady()) return false;
        state.daily.bonus = true;
      } else {
        if (!pending(index) || prayers[index].stat !== stat) return false;
        state.daily.rewards[index] = true;
        if (index === 0 && state.daily.morningMakeup) {
          recordPrayer(index);
          save();
          return true;
        }
      }
      Object.assign(state.stats[stat], preview(stat));
      save();
      return true;
    }
    function heal(amount) {
      const health = state.stats.health;
      if (!Number.isFinite(amount) || amount <= 0 || health.current <= 0 || health.current >= health.max) return 0;
      const before = health.current;
      health.current = Math.min(health.max, Math.round((before + amount) * 100) / 100);
      save();
      return Math.round((health.current - before) * 100) / 100;
    }
    return { state, save, advance, current, prayerMode, complete, pending, bonusReady, finishPart, preview, claim, heal, historyRows };
  }

  window.KervanciIbadet = { settings, attributes, prayers, create, formatStat, roundStat, clampStrength, statLimit };
})();
