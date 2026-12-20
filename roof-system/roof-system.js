/* Interactive roof-system explorer — restored from the approved
   reference (Apex_Roof_System_FINAL_Inspection_Popup_Auto_Resume.html).
   Seven-second guided tour per layer, manual navigation, keyboard
   support, pause/resume/replay, and automatic resumption when the
   explorer scrolls back into view (unless explicitly paused). */
(function () {
  "use strict";

  var items = [
    { id: 1, name: "Decking", short: "The foundation of the entire roof", detail: "Plywood or OSB sheathing fastened to the rafters. If it has been softened by a past leak, it may need to be replaced before new roofing can be installed securely." },
    { id: 2, name: "Ice & Water", short: "Seals the most vulnerable areas", detail: "A self-adhering waterproof membrane placed where water collects or roof planes meet, including valleys and other high-risk transitions." },
    { id: 3, name: "Synthetic Underlayment", short: "A second line of protection", detail: "A water-resistant layer across the roof deck beneath the shingles that helps shield the decking when the outer surface is compromised." },
    { id: 4, name: "Starter Strip", short: "Protects the roof edges", detail: "Reinforced starter shingles create the foundation for the first course along the eaves and rakes, helping resist wind uplift." },
    { id: 5, name: "Shingles", short: "The surface everyone sees", detail: "The visible weather-shedding layer. It is essential, but its performance depends on what has been installed beneath and around it." },
    { id: 6, name: "Ridge Vent", short: "Helps the attic breathe", detail: "Ridge ventilation allows hot, humid air to exhaust at the roof peak when paired with properly designed intake ventilation." },
    { id: 7, name: "Cap Shingles", short: "Seals the roof peak", detail: "Specially shaped shingles finish and protect the ridge and hip lines, covering exposed transitions at the top of the roof." },
    { id: 8, name: "Drip Edge", short: "Directs runoff away from trim", detail: "Metal installed along eaves and rakes helps direct water away from the fascia and into the drainage system." },
    { id: 9, name: "Flashing", short: "Water protection at transitions", detail: "Metal pieces help waterproof roof interruptions such as chimneys, pipe penetrations, walls, and other junctions." }
  ];

  var layerList = document.getElementById("rsLayerList");
  if (!layerList) return; // page doesn't have the explorer — nothing to wire up

  layerList.innerHTML = items.map(function (x) {
    return (
      '<button type="button" class="rs-layer-item" data-layer="' + x.id + '" aria-pressed="false">' +
      '<span class="id">' + String(x.id).padStart(2, "0") + "</span>" +
      "<span><strong>" + x.name + "</strong>" +
      (x.id > 7 ? '<span class="label-extra">NOT PICTURED IN IMAGE</span>' : "") +
      "</span>" +
      '<span class="arrow" aria-hidden="true">&#8599;</span>' +
      "</button>"
    );
  }).join("");

  var buttons = [].slice.call(document.querySelectorAll(".rs-layer-item"));
  var pins = [].slice.call(document.querySelectorAll(".rs-hotspot"));
  var locatorGroups = [].slice.call(document.querySelectorAll(".rs-locator g[data-locator]"));
  var visual = document.getElementById("rsImageContent");
  var imageStage = document.getElementById("rsImageStage");
  var zoomToggle = document.getElementById("rsZoomToggle");
  var resetView = document.getElementById("rsResetView");
  var detailGiant = document.getElementById("rsDetailGiant");
  var auto = document.getElementById("rsAuto");
  var quickAuto = document.getElementById("rsAutoQuick");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var selected = 1, timer = null, zoomed = false;

  // ---------- Seven-second guided tour ----------
  var TOUR_MS = 7000;
  var tourBar = document.getElementById("rsTourCountdown");
  var tourStatus = document.getElementById("rsTourStatus");
  var tourCount = document.getElementById("rsTourCount");
  var tourRemaining = document.getElementById("rsTourRemaining");
  var timerTrack = document.getElementById("rsTourTimerTrack");
  var tourState = "idle", remainingMs = TOUR_MS, tourStartedAt = 0, tourFrame = 0;
  var tourHasManualInteraction = false;
  var tourExplicitlyPaused = false;

  function getItem(id) { return items[id - 1]; }

  function paintTourProgress(value) {
    var fraction = Math.max(0, Math.min(1, value));
    tourBar.style.transform = "scaleX(" + fraction.toFixed(4) + ")";
    timerTrack.setAttribute("aria-valuenow", String(Math.round(fraction * 7)));
    var remainingSec = Math.max(0, (1 - fraction) * 7);
    tourRemaining.textContent = (Math.ceil(remainingSec * 10) / 10).toFixed(1) + "s";
    timerTrack.setAttribute("aria-valuetext", remainingSec.toFixed(1) + " seconds remaining on this layer");
  }

  function updateTourUI() {
    var labels = { idle: "START TOUR", running: "PAUSE TOUR", paused: "RESUME TOUR", complete: "REPLAY TOUR" };
    auto.textContent = labels[tourState];
    auto.setAttribute("aria-pressed", String(tourState === "running"));
    var ariaLabels = {
      idle: "Start the guided tour, seven seconds per roof layer",
      running: "Pause guided roof tour",
      paused: "Resume guided roof tour",
      complete: "Replay guided roof tour from layer one"
    };
    auto.setAttribute("aria-label", ariaLabels[tourState]);
    if (quickAuto) {
      var quickLabels = { idle: "START", running: "PAUSE", paused: "RESUME", complete: "REPLAY" };
      quickAuto.textContent = quickLabels[tourState];
      quickAuto.setAttribute("aria-label", ariaLabels[tourState]);
      quickAuto.setAttribute("aria-pressed", String(tourState === "running"));
    }
    tourCount.textContent = String(selected).padStart(2, "0") + " / 09";
    var statusText = {
      idle: "GUIDED TOUR · 7 SECONDS PER LAYER",
      running: "AUTO-ADVANCING · 7 SECONDS EACH",
      paused: "TOUR PAUSED · RESUME WHEN READY",
      complete: "GUIDED TOUR COMPLETE"
    };
    tourStatus.textContent = statusText[tourState];
  }

  function cancelTourClocks() {
    if (timer !== null) { window.clearTimeout(timer); timer = null; }
    if (tourFrame) { window.cancelAnimationFrame(tourFrame); tourFrame = 0; }
  }

  function stopAuto() {
    // A direct layer selection stops the current run; a future scroll-away-
    // and-back can begin a new run, unless the user explicitly paused.
    tourHasManualInteraction = true;
    tourExplicitlyPaused = false;
    cancelTourClocks();
    tourState = "idle";
    remainingMs = TOUR_MS;
    paintTourProgress(0);
    updateTourUI();
  }

  function paintTourFrame() {
    if (tourState !== "running") return;
    var elapsed = performance.now() - tourStartedAt;
    paintTourProgress(1 - Math.max(0, remainingMs - elapsed) / TOUR_MS);
    tourFrame = window.requestAnimationFrame(paintTourFrame);
  }

  function finishTour() {
    cancelTourClocks();
    tourState = "complete";
    remainingMs = 0;
    paintTourProgress(1);
    updateTourUI();
  }

  function scheduleTourStep() {
    cancelTourClocks();
    tourStartedAt = performance.now();
    updateTourUI();
    tourFrame = window.requestAnimationFrame(paintTourFrame);
    timer = window.setTimeout(function () {
      cancelTourClocks();
      if (tourState !== "running") return;
      if (selected >= 9) { finishTour(); return; }
      setLayer(selected + 1, { animate: true });
      remainingMs = TOUR_MS;
      paintTourProgress(0);
      scheduleTourStep();
    }, remainingMs);
  }

  function pauseTour() {
    if (tourState !== "running") return;
    remainingMs = Math.max(0, remainingMs - (performance.now() - tourStartedAt));
    cancelTourClocks();
    tourState = "paused";
    paintTourProgress(1 - remainingMs / TOUR_MS);
    updateTourUI();
  }

  function startOrResumeTour() {
    if (tourState === "running") {
      tourExplicitlyPaused = true;
      pauseTour();
      return;
    }
    tourExplicitlyPaused = false;
    if (tourState === "idle" || tourState === "complete") {
      // Always begin a new tour on decking; selections remain manual otherwise.
      setLayer(1, { animate: !reduceMotion });
      remainingMs = TOUR_MS;
      paintTourProgress(0);
    }
    tourState = "running";
    scheduleTourStep();
  }

  function clearZoom() {
    zoomed = false;
    visual.classList.remove("is-zoomed");
    zoomToggle.setAttribute("aria-pressed", "false");
    zoomToggle.textContent = "+ INSPECT DETAIL";
    zoomToggle.classList.remove("is-active");
  }

  function animateContent() {
    if (reduceMotion) return;
    var targets = [
      document.getElementById("rsSelectedNum"),
      document.getElementById("rsSelectedTitle"),
      document.getElementById("rsSelectedShort"),
      document.getElementById("rsDetailKicker"),
      document.getElementById("rsDetailTitle"),
      document.getElementById("rsDetailCopy")
    ];
    targets.forEach(function (t, i) {
      if (!t || !t.animate) return;
      t.getAnimations().forEach(function (a) { try { a.cancel(); } catch (_e) {} });
      t.animate(
        [{ opacity: 0.3, transform: "translateY(10px)" }, { opacity: 1, transform: "translateY(0)" }],
        { duration: 360 + Math.min(i, 2) * 80, easing: "cubic-bezier(.18,.83,.24,1)" }
      );
    });
  }

  function setLayer(id, opts) {
    opts = opts || {};
    if (!getItem(id)) return;
    selected = id;
    var x = getItem(id);
    buttons.forEach(function (b, i) {
      var on = i + 1 === id;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    pins.forEach(function (pin) {
      var on = Number(pin.dataset.layer) === id;
      pin.classList.toggle("is-active", on);
      pin.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var currentPin = pins.filter(function (p) { return +p.dataset.layer === id; })[0];
    visual.classList.toggle("not-pictured", !currentPin);
    if (currentPin) {
      visual.style.setProperty("--rs-focus-x", currentPin.style.getPropertyValue("--x"));
      visual.style.setProperty("--rs-focus-y", currentPin.style.getPropertyValue("--y"));
    }
    document.getElementById("rsSelectedNum").textContent = String(id).padStart(2, "0");
    document.getElementById("rsSelectedTitle").textContent = x.name;
    document.getElementById("rsSelectedShort").textContent = x.short;
    document.getElementById("rsDetailKicker").textContent = String(id).padStart(2, "0") + " / COMPLETE ROOF SYSTEM";
    document.getElementById("rsDetailTitle").textContent = x.short;
    document.getElementById("rsDetailCopy").textContent = x.detail;
    detailGiant.textContent = String(id).padStart(2, "0");
    var status = document.getElementById("rsSelectedStatus");
    status.textContent = id > 7 ? "COMPONENT NOT SHOWN IN ART" : "HIGHLIGHTED ON DIAGRAM";
    status.classList.toggle("is-off", id > 7);
    tourCount.textContent = String(id).padStart(2, "0") + " / 09";
    zoomToggle.disabled = !currentPin;
    zoomToggle.title = currentPin ? "Zoom into the selected layer" : "This component is not shown in the illustration";
    if (zoomed && !currentPin) clearZoom();
    if (opts.animate !== false) animateContent();

    // Re-trigger the leader-line draw-on-select animation for this layer.
    locatorGroups.forEach(function (group) {
      var chosen = Number(group.dataset.locator) === id && id <= 7;
      group.classList.remove("is-locating");
      if (chosen) {
        void group.getBoundingClientRect().width; // force reflow to restart the animation
        group.classList.add("is-locating");
      }
    });
  }

  buttons.forEach(function (b) {
    b.addEventListener("click", function () { stopAuto(); setLayer(Number(b.dataset.layer)); });
  });
  pins.forEach(function (p) {
    p.addEventListener("click", function () { stopAuto(); setLayer(Number(p.dataset.layer)); });
  });
  document.getElementById("rsPrev").addEventListener("click", function () {
    stopAuto();
    setLayer(selected === 1 ? 9 : selected - 1);
  });
  document.getElementById("rsNext").addEventListener("click", function () {
    stopAuto();
    setLayer(selected === 9 ? 1 : selected + 1);
  });
  auto.addEventListener("click", startOrResumeTour);
  if (quickAuto) quickAuto.addEventListener("click", startOrResumeTour);

  // Manual selections cancel the tour; intentional keyboard focus pauses it.
  // Mere mouse hover does not stop the 7-second auto-advance unexpectedly.
  pins.concat(buttons).forEach(function (el) {
    el.addEventListener("focus", function () { pauseTour(); });
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) pauseTour();
  });

  zoomToggle.addEventListener("click", function () {
    stopAuto();
    if (selected > 7) { clearZoom(); return; }
    zoomed = !zoomed;
    visual.classList.toggle("is-zoomed", zoomed);
    zoomToggle.classList.toggle("is-active", zoomed);
    zoomToggle.setAttribute("aria-pressed", String(zoomed));
    zoomToggle.textContent = zoomed ? "− EXIT CLOSE-UP" : "+ INSPECT DETAIL";
  });
  resetView.addEventListener("click", function () { clearZoom(); });

  // Arrow keys work while interacting with the explorer, not while reading
  // the rest of the page.
  document.getElementById("exhibit").addEventListener("keydown", function (e) {
    if (e.key === "Escape" && zoomed) { clearZoom(); return; }
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    if (!e.target.closest(".rs-navigator,.rs-hotspot,.rs-diagram-toolbar")) return;
    e.preventDefault();
    stopAuto();
    setLayer(e.key === "ArrowRight" ? (selected === 9 ? 1 : selected + 1) : (selected === 1 ? 9 : selected - 1));
  });

  paintTourProgress(0);
  updateTourUI();
  setLayer(1, { animate: false });

  // ---------- Auto-start on first view; pause/resume on scroll + tab visibility ----------
  (function autoStartAndResumeVisibleTour() {
    var stage = imageStage;
    if (!stage || reduceMotion) return;
    var hasEntered = false, currentlyInView = false, hasLeftSinceEntry = false;

    function enter() {
      if (currentlyInView) return;
      currentlyInView = true;
      if (!hasEntered) {
        hasEntered = true;
        if (!tourHasManualInteraction && !tourExplicitlyPaused && !document.hidden) {
          startOrResumeTour();
        }
        return;
      }
      if (!hasLeftSinceEntry) return;
      hasLeftSinceEntry = false;
      if (tourExplicitlyPaused || document.hidden) return;
      var modal = document.getElementById("rsInspectionModal");
      if (modal && modal.open) return;
      // A tour paused by scrolling continues its remaining seconds. If it had
      // completed, or a layer had been selected manually, replay from #1.
      if (tourState !== "running") startOrResumeTour();
    }
    function leave() {
      if (!currentlyInView) return;
      currentlyInView = false;
      hasLeftSinceEntry = true;
      if (tourState === "running") pauseTour();
    }
    function checkRatio(ratio) {
      // Two thresholds avoid start/stop jitter along the viewport boundary.
      if (ratio >= 0.2) enter();
      else if (ratio <= 0.05) leave();
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.target === stage) checkRatio(entry.intersectionRatio);
        });
      }, { threshold: [0, 0.05, 0.2, 0.5] }).observe(stage);
    } else {
      function check() {
        var r = stage.getBoundingClientRect();
        var visibleHeight = Math.max(0, Math.min(window.innerHeight, r.bottom) - Math.max(0, r.top));
        checkRatio(visibleHeight / Math.max(1, r.height));
      }
      window.addEventListener("scroll", check, { passive: true });
      window.addEventListener("resize", check);
      requestAnimationFrame(check);
    }
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && currentlyInView && tourState === "paused" && !tourExplicitlyPaused) {
        var modal = document.getElementById("rsInspectionModal");
        if (!modal || !modal.open) startOrResumeTour();
      }
    });
  })();

  // ---------- Native <dialog> inspection popup ----------
  (function () {
    var modal = document.getElementById("rsInspectionModal");
    var triggers = [].slice.call(document.querySelectorAll(".rs-inspection-trigger"));
    if (!modal || !triggers.length || typeof modal.showModal !== "function") return;
    var previousFocus = null;
    function open() {
      if (modal.open) return;
      previousFocus = document.activeElement;
      modal.showModal();
      document.body.classList.add("rs-inspection-open");
      requestAnimationFrame(function () {
        var nameField = document.getElementById("rsInspectionName");
        if (nameField) nameField.focus({ preventScroll: true });
      });
    }
    function close() {
      if (modal.open) modal.close();
    }
    triggers.forEach(function (t) { t.addEventListener("click", open); });
    modal.querySelectorAll("[data-rs-inspection-close]").forEach(function (el) {
      el.addEventListener("click", close);
    });
    modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
    modal.addEventListener("close", function () {
      document.body.classList.remove("rs-inspection-open");
      if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus({ preventScroll: true });
    });
  })();
})();
