"use strict";

window.KervanciScreen = (() => {
  // Keep the field of view independent of the display's pixel density.
  // Leave space above and below a 355-unit radius for the clock and hotbar.
  function viewport(width, height, map, dpr) {
    const zoom = Math.max(width / map.width, height / map.height,
      Math.max(.68, Math.min(1.4, height / 920)));
    const density = Math.min(2, dpr || 1);
    return {
      width: width / zoom, height: height / zoom, zoom,
      pixelsX: Math.round(width * density), pixelsY: Math.round(height * density)
    };
  }

  function follow(camera, map, player, ease = 1) {
    const x = Math.max(0, Math.min(map.width - camera.width, player.x - camera.width / 2));
    const y = Math.max(0, Math.min(map.height - camera.height, player.y - camera.height / 2));
    camera.x = Math.abs(x - camera.x) < .1 ? x : camera.x + (x - camera.x) * ease;
    camera.y = Math.abs(y - camera.y) < .1 ? y : camera.y + (y - camera.y) * ease;
  }

  function pointerPosition(camera, rect, event) {
    return {
      x: (event.clientX - rect.left) * camera.width / rect.width,
      y: (event.clientY - rect.top) * camera.height / rect.height
    };
  }

  function mount(onResize, notify) {
    const button = document.getElementById("fullscreen");
    const menu = document.getElementById("game-menu");
    const root = document.documentElement;
    const active = () => document.fullscreenElement || document.webkitFullscreenElement;
    function syncButton() {
      const label = active() ? "Tam ekrandan çık" : "Tam ekran";
      button.classList.toggle("is-fullscreen", Boolean(active()));
      button.setAttribute("aria-label", label);
      button.querySelector("span").textContent = label;
      button.title = label + " (Alt + Enter)";
    }
    async function toggleFullscreen() {
      menu.open = false;
      try {
        if (active()) {
          await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        } else {
          // Dialogs and the recipe tracker are siblings of the game surface.
          const enter = root.requestFullscreen || root.webkitRequestFullscreen;
          if (!enter) return notify("Tarayıcı tam ekranı desteklemiyor. Oyun pencereyi kaplıyor.");
          await enter.call(root);
        }
      } catch {
        notify("Tam ekran değiştirilemedi. Tarayıcının tam ekran seçeneğini kullanabilirsin.");
      }
    }
    button.addEventListener("click", toggleFullscreen);
    for (const event of ["fullscreenchange", "webkitfullscreenchange"]) {
      document.addEventListener(event, () => {
        syncButton();
        onResize();
      });
    }
    syncButton();
    window.addEventListener("resize", onResize);
    document.addEventListener("pointerdown", event => {
      if (!menu.contains(event.target)) menu.open = false;
    });
    menu.addEventListener("click", event => {
      if (event.target.closest("button, a")) menu.open = false;
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && menu.open) {
        menu.open = false;
        menu.querySelector("summary").focus();
        event.preventDefault();
      }
      if (event.key === "Enter" && event.altKey && !event.ctrlKey && !event.metaKey &&
          !document.querySelector("dialog[open]")) {
        event.preventDefault();
        if (!event.repeat) toggleFullscreen();
      }
    });

    // Near a map boundary the camera stops, but the player can still walk under the HUD.
    const panels = document.querySelectorAll(".player-hud, .location-hud, .game-tools, .inventory-bar, " +
      ".caravan-hud, #special-action, #defense-action, #healing-action");
    let atEdge = false;
    return function updateVisibility(camera, player) {
      const x = (player.x - camera.x) * camera.zoom;
      const y = (player.y - camera.y) * camera.zoom;
      const nearEdge = y < 185 + 74 * camera.zoom || y > camera.height * camera.zoom - 180;
      if (!nearEdge && !atEdge) return;
      atEdge = nearEdge;
      for (const panel of panels) {
        const rect = panel.getBoundingClientRect();
        const covers = x > rect.left - 24 * camera.zoom && x < rect.right + 24 * camera.zoom &&
          y > rect.top - 24 * camera.zoom && y < rect.bottom + 74 * camera.zoom;
        panel.classList.toggle("over-player", covers);
      }
    };
  }

  return { viewport, follow, pointerPosition, mount };
})();
