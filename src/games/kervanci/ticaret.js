"use strict";

(() => {
  const prices = { axe: 15, pickaxe: 25, bow: 35, spear: 20, arrow: 1, honey: 20, chili: 20 };
  const offers = {
    wood: { limit: 20, price: 1 }, stone: { limit: 20, price: 1 },
    limestone: { limit: 20, price: 1 }, sandstone: { limit: 20, price: 1 },
    rockSalt: { limit: 20, price: 1 }, copper: { limit: 10, price: 3 }, tin: { limit: 15, price: 2 }
  };

  function create({ harvest, state, save, getCargo }) {
    const { world } = harvest;
    function refresh() {
      const stocked = window.KervanciTraveler.refreshStock(world, state.day, state.minute);
      const morning = window.KervanciTraveler.morningIndex(state.day, state.minute);
      // Preserve existing daily sales when migrating an older calendar-day save.
      if (world.travelerSales && world.travelerSales.morning === undefined) {
        world.travelerSales = world.travelerSales.day === state.day
          ? { ...world.travelerSales, morning } : { morning };
        save();
      }
      const newDay = world.travelerSales?.morning !== morning;
      if (newDay) world.travelerSales = { morning };
      if (stocked || newDay) save();
      return stocked || newDay;
    }
    function quote(mode, kind) {
      if (mode === "sell" && Object.hasOwn(offers, kind)) {
        const { price, limit } = offers[kind];
        const remaining = Math.max(0, limit - (world.travelerSales[kind] || 0));
        const owned = harvest.count(kind, getCargo());
        const reason = !remaining ? "Limit doldu" : !owned ? "Sende yok" : "";
        return { price, limit, remaining, owned, max: Math.min(remaining, owned), reason };
      }
      if (mode === "buy" && Object.hasOwn(prices, kind)) {
        const price = prices[kind];
        const stock = world.travelerStock[kind] || 0;
        const affordable = Math.floor(state.dirhem / price);
        const max = Math.min(stock, affordable, harvest.itemRoom(kind));
        const reason = !stock ? "Tükendi" : !affordable ? "Dirhem yetersiz" : !max ? "Çanta dolu" : "";
        return { price, stock, max, reason };
      }
      return null;
    }
    function transact(mode, kind, amount) {
      refresh();
      const offer = quote(mode, kind);
      if (!offer || !Number.isInteger(amount) || amount < 1 || amount > offer.max) return false;
      const cost = amount * offer.price;
      if (mode === "sell") {
        if (!harvest.consume({ [kind]: amount }, getCargo())) return false;
        world.travelerSales[kind] = (world.travelerSales[kind] || 0) + amount;
        state.dirhem += cost;
      } else {
        if (harvest.storeItem(kind, amount) !== amount) return false;
        world.travelerStock[kind] -= amount;
        state.dirhem -= cost;
      }
      save();
      harvest.render();
      return true;
    }
    refresh();
    return { refresh, quote, transact };
  }

  function mount(options) {
    const { dialog, harvest, state, onTrade, getCargo } = options;
    const market = create(options);
    const get = id => dialog.querySelector("#" + id);
    const bag = get("traveler-bag-view");
    const detail = get("trade-item");
    const list = get("trade-list");
    const tabs = [...dialog.querySelectorAll('[role="tab"]')];
    const feedback = get("traveler-feedback");
    let selected = null;
    let mode = "buy";
    let timer;
    const make = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text !== undefined) element.textContent = text;
      return element;
    };
    function picture(item) {
      const image = make("img", "trade-icon");
      image.alt = "";
      image.draggable = false;
      image.src = harvest.assetRoot + item.icon;
      return image;
    }
    function notify(message, success) {
      clearTimeout(timer);
      feedback.classList.toggle("error", !success);
      feedback.textContent = message;
      timer = setTimeout(() => { feedback.textContent = ""; }, 2800);
    }
    function selectSlot(slot) {
      selected?.classList.remove("inspected");
      selected = slot;
      const stack = slot && harvest.getStack({
        group: slot.dataset.inventoryGroup, index: Number(slot.dataset.inventoryIndex)
      });
      if (!stack) {
        detail.replaceChildren(make("span", "", "Bilgilerini görmek için bir eşya seç."));
        return;
      }
      slot.classList.add("inspected");
      const item = harvest.items[stack.kind];
      const info = make("div");
      const offer = offers[stack.kind];
      info.append(make("strong", "", item.name),
        make("span", "", stack.count + " adet · " + harvest.formatWeight(item.grams * stack.count)),
        make("span", "trade-value", offer ? "Birim satış fiyatı · " + offer.price + " dirhem" : "Kervan bu eşyayı almıyor."));
      detail.replaceChildren(picture(item), info);
    }
    bag.addEventListener("click", event => {
      const slot = event.target.closest(".item-slot");
      if (slot) selectSlot(slot);
    });
    function updateBag() {
      const capacity = bag.querySelector("#bag-capacity");
      const ratio = capacity.value / capacity.max;
      capacity.dataset.load = ratio >= .9 ? "high" : ratio >= .7 ? "medium" : "low";
      const slots = [...harvest.world.quick, ...harvest.world.bag, ...getCargo().flat()];
      const load = get("trade-load");
      load.textContent = slots.filter(Boolean).length + "/" + slots.length + " yuva";
      load.title = "Çanta ve tüm bineklerde dolu / toplam yuva";
      selectSlot(selected);
    }

    function card(kind) {
      const selling = mode === "sell";
      const item = harvest.items[kind];
      const offer = market.quote(mode, kind);
      const row = make("article", "trade-card");
      row.dataset.kind = kind;
      const info = make("div", "trade-info");
      const meta = make("div", "trade-meta");
      meta.append(make("span", "trade-price", offer.price + " d."),
        make("span", "", selling ? "Kalan limit " + offer.remaining + "/" + offer.limit : "Stok " + offer.stock));
      if (selling) {
        const owned = make("span", "", "Sende " + offer.owned);
        owned.title = "Çanta ve bineklerdeki toplam miktar";
        meta.append(owned);
      }
      info.append(make("strong", "", item.name), meta);
      const action = make("button", "trade-action", selling ? "Sat" : "Satın al");
      action.type = "button";
      action.setAttribute("aria-label", item.name + " " + action.textContent.toLocaleLowerCase("tr-TR"));
      action.disabled = !offer.max;
      const controls = make("div", "trade-quantity");
      let amount = 1;
      if (offer.reason) {
        controls.textContent = offer.reason;
        controls.classList.add("trade-unavailable");
      } else if (selling || offer.stock >= 10) {
        const input = make("input");
        input.setAttribute("aria-label", item.name + " miktarı");
        input.type = "range";
        input.min = "1";
        input.max = String(offer.max);
        input.value = "1";
        const total = make("small");
        function setAmount() {
          amount = Number(input.value);
          total.textContent = amount + " adet · " + (selling ? "+" : "") + amount * offer.price + " d.";
        }
        input.addEventListener("input", setAmount);
        setAmount();
        controls.append(input, total);
      }
      action.addEventListener("click", () => {
        const buying = mode === "buy";
        if (!market.transact(mode, kind, amount)) {
          render();
          notify("İşlem yapılamadı. Miktarı ve bakiyeni kontrol et.", false);
          return;
        }
        onTrade();
        notify(amount + " adet " + item.name + (buying ? " alındı · −" : " satıldı · +") +
          amount * offer.price + " dirhem", true);
      });
      row.append(picture(item), info, controls, action);
      return row;
    }

    function render() {
      get("traveler-money").textContent = state.dirhem.toLocaleString("tr-TR") + " dirhem";
      updateBag();
      const selling = mode === "sell";
      const dawnHour = String(Math.floor(window.KervanciTraveler.morningMinute() / 60)).padStart(2, "0") + "." +
        String(window.KervanciTraveler.morningMinute() % 60).padStart(2, "0");
      get("trade-summary").textContent = selling ? "Limitler sabah namazında (" + dawnHour + ") yenilenir" : "Fiyatlar adet başına";
      const focusKind = document.activeElement?.closest(".trade-card")?.dataset.kind;
      const scrollTop = list.scrollTop;
      list.replaceChildren(...Object.keys(selling ? offers : prices).map(card));
      list.scrollTop = scrollTop;
      if (focusKind) {
        const next = list.querySelector('[data-kind="' + focusKind + '"] button:enabled');
        (next || list).focus({ preventScroll: true });
      }
    }
    function showTab(tab) {
      feedback.textContent = "";
      mode = tab === tabs[0] ? "buy" : "sell";
      for (const control of tabs) {
        control.tabIndex = control === tab ? 0 : -1;
        control.setAttribute("aria-selected", String(control === tab));
      }
      list.setAttribute("aria-labelledby", tab.id);
      list.scrollTop = 0;
      render();
    }
    for (const tab of tabs) {
      tab.addEventListener("click", () => showTab(tab));
      tab.addEventListener("keydown", event => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === "Home" ? tabs[0] : event.key === "End" ? tabs[1] : tabs.find(t => t !== tab);
        next.focus();
        showTab(next);
      });
    }
    window.addEventListener("kervanci-clock", () => {
      if (market.refresh() && dialog.open) render();
    });
    window.addEventListener("kervanci-inventory", () => {
      if (dialog.open) render();
    });
    dialog.addEventListener("close", () => {
      clearTimeout(timer);
      feedback.textContent = "";
      selected?.classList.remove("inspected");
      selected = null;
      harvest.moveBagView(null);
    });
    return {
      open() {
        market.refresh();
        harvest.moveBagView(bag);
        selected = bag.querySelector('.item-slot[aria-pressed="true"][draggable="true"]') ||
          bag.querySelector('.item-slot[draggable="true"]');
        showTab(tabs[0]);
        dialog.showModal();
        bag.scrollTop = bag.parentElement.scrollTop = 0;
      }
    };
  }
  window.KervanciTrade = { create, mount };
})();
