"use strict";

(() => {
  const { state, save } = window.KervanciSave;
  const inventory = window.KervanciKaynak;
  const jobs = [
    { id: "hearth", name: "Ocağın Ateşi", needs: { wood: 10 }, reward: 5, cooldown: 360 },
    { id: "winter", name: "Kış Hazırlığı", needs: { wood: 25 }, reward: 14, cooldown: 360 },
    { id: "fruit", name: "Han İçin Meyve", needs: { food: 10 }, reward: 3, cooldown: 360 },
    { id: "supplies", name: "Büyük Erzak Teslimatı", needs: { wood: 40, food: 20 }, reward: 30, cooldown: 360 }
  ];
  const plans = [
    { id: "small", name: "Küçük Sandık", grams: 100000, price: 5, days: 7 },
    { id: "large", name: "Büyük Sandık", grams: 250000, price: 10, days: 7 },
    { id: "room", name: "Depo Odası", grams: 500000, price: 18, days: 7 }
  ];
  const records = state.jobs ||= {};
  const stores = state.stores ||= {};
  const storage = stores["taif-inn"] ||= {
    id: "taif-inn", location: { map: "taif", place: "inn" },
    owner: "taif-innkeeper", access: "rented", tenant: null,
    plan: null, capacityGrams: 0, items: Array(64).fill(null),
    startsAt: null, endsAt: null
  };
  const time = () => (state.day - 1) * 1440 + state.minute;
  const rented = () => storage.endsAt !== null && storage.endsAt > time();
  const storedWeight = () => inventory.stackWeight(storage.items);

  function caravanCargo() {
    const mounts = state.mounts;
    const list = mounts?.list ?? [];
    // The ridden mount leads, followed by the occupied slots in bar order.
    const leader = mounts?.riding;
    const ordered = [list[leader], ...list.filter((_, index) => index !== leader)];
    return ordered.flatMap(mount => Array.isArray(mount?.inventory) ? [mount.inventory] : []);
  }

  const deliveryCount = kind => inventory.count(kind, caravanCargo());

  function status(job) {
    const record = records[job.id];
    if (!record || (record.completedAt != null && time() >= record.recoversAt)) return "available";
    if (record.completedAt != null) return time() < record.completedAt + 1 ? "completed" : "cooldown";
    return Object.entries(job.needs).every(([kind, amount]) => deliveryCount(kind) >= amount)
      ? "ready" : "active";
  }

  function accept(id) {
    const job = jobs.find(entry => entry.id === id);
    if (!job || status(job) !== "available") return false;
    records[id] = { acceptedAt: time(), lastCompletedAt: records[id]?.completedAt ?? null };
    save();
    return true;
  }

  function deliver(id) {
    const job = jobs.find(entry => entry.id === id);
    if (!job || status(job) !== "ready" || !inventory.consume(job.needs, caravanCargo())) return false;
    const completedAt = time();
    Object.assign(records[id], { completedAt, recoversAt: completedAt + job.cooldown });
    state.dirhem += job.reward;
    save();
    inventory.render();
    window.dispatchEvent(new Event("kervanci-delivery"));
    return true;
  }

  function rent(id) {
    const plan = plans.find(entry => entry.id === id);
    if (!plan || state.dirhem < plan.price || storedWeight() > plan.grams) return false;
    const now = time();
    const renewing = storage.plan === id && rented();
    storage.startsAt = now;
    storage.endsAt = (renewing ? storage.endsAt : now) + plan.days * 1440;
    storage.plan = id;
    storage.tenant = "player";
    storage.capacityGrams = plan.grams;
    state.dirhem -= plan.price;
    save();
    return true;
  }

  window.KervanciHan = { state, jobs, plans, records, storage, time, status, deliveryCount, accept, deliver, rent, rented, storedWeight };
})();
