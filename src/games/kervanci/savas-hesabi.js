"use strict";

window.KervanciSavasHesabi = (() => {
  const settings = { baseMaxDamage: 100 };
  const strengthMultiplier = strength => 1 + window.KervanciIbadet.clampStrength(strength) / 600;
  const piercing = new Set(["arrow", "bow", "spear", "pickaxe"]);
  // Each bonus occupies one stable source key, so a reward can be replaced
  // or removed without adding it again. Values are flat damage points.
  function currentMaxDamage(bonuses) {
    let limit = settings.baseMaxDamage;
    if (!bonuses || typeof bonuses !== "object" || Array.isArray(bonuses)) return limit;
    for (const value of Object.values(bonuses)) {
      if (Number.isFinite(value) && value > 0) limit += Math.min(value, Number.MAX_SAFE_INTEGER - limit);
    }
    return limit;
  }

  function attackDamage(base, strength, bonuses) {
    if (!Number.isFinite(base) || base <= 0) return 0;
    return Math.min(base * strengthMultiplier(strength), currentMaxDamage(bonuses));
  }

  function subtractArmor(amount, armor, remaining) {
    return amount > 0 ? Math.max(1, amount - Math.min(remaining, armor)) : 0;
  }

  function baseArmor(weapon, shield) {
    return (piercing.has(weapon) ? shield?.pierceArmor : shield?.slashArmor) ?? 0;
  }

  function afterArmor(amount, weapon, shield, strength, remaining = Infinity) {
    const armor = baseArmor(weapon, shield) * strengthMultiplier(strength);
    return subtractArmor(amount, armor, remaining);
  }

  // Combat power must not award XP beyond the unscaled hit or the HP lost.
  function combatXpDamage(base, weapon, shield, remaining, healthLost) {
    return Math.min(healthLost, subtractArmor(base, baseArmor(weapon, shield), remaining));
  }

  return { settings, strengthMultiplier, currentMaxDamage, attackDamage, afterArmor, combatXpDamage };
})();
