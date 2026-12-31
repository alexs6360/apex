/* Memphis city guide — four interactive homeowner-concern tabs
   (roofing / flashing / drainage / documentation), FAQ accordion,
   and the native <dialog> inspection popup. Same dialog recipe as
   /roof-system/roof-system.js and /service-areas/service-areas.js. */
(function () {
  "use strict";

  // ---------- Four interactive concern tabs ----------
  var cases = [
    {
      kicker: "01 / Roof Surface",
      title: "What changed on the roof?",
      copy: "Missing shingles, exposed edges, or displaced materials are reasons to ask for a closer look. A clear assessment can document visible conditions and help identify whether a repair or a wider evaluation makes sense.",
      note: "Stay on the ground; a damaged roof isn’t a safe place to inspect yourself."
    },
    {
      kicker: "02 / Water Paths",
      title: "Where could water be entering?",
      copy: "Flashing at chimneys, walls, valleys, and roof openings needs particular care. Moisture may travel before it becomes visible indoors, so the stain might not be directly below the entry point.",
      note: "Ask the inspector to explain the likely water path, not just point to the stain."
    },
    {
      kicker: "03 / Drainage",
      title: "Is water moving away properly?",
      copy: "Clogged or detached gutters and poor drainage can affect fascia, siding, and other exterior details. Looking at how water moves around your home helps provide a fuller picture.",
      note: "Inspect drainage only from safe ground-level locations."
    },
    {
      kicker: "04 / Documentation",
      title: "What should the findings explain?",
      copy: "Ask for photos of observable conditions, an explanation of why they matter, and a clear discussion of available options. Good documentation helps you decide without pressure.",
      note: "An inspection should make the next decision clearer — not rush it."
    }
  ];

  var tabs = [].slice.call(document.querySelectorAll(".mt-issue-tab"));
  var panel = document.getElementById("issuePanel");
  var kickerEl = document.getElementById("issueKicker");
  var titleEl = document.getElementById("issueTitle");
  var copyEl = document.getElementById("issueCopy");
  var noteEl = document.getElementById("issueNote");

  function selectIssue(index) {
    var item = cases[index];
    if (!item || !panel) return;
    tabs.forEach(function (tab, i) {
      var active = i === index;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.setAttribute("tabindex", active ? "0" : "-1");
    });
    panel.setAttribute("aria-labelledby", "issueTab" + index);
    if (kickerEl) kickerEl.textContent = item.kicker;
    if (titleEl) titleEl.textContent = item.title;
    if (copyEl) copyEl.textContent = item.copy;
    if (noteEl) noteEl.textContent = item.note;
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () {
      selectIssue(i);
    });
    tab.addEventListener("keydown", function (e) {
      if (["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].indexOf(e.key) === -1) return;
      e.preventDefault();
      var dir = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
      var next = (i + dir + tabs.length) % tabs.length;
      tabs[next].focus();
      selectIssue(next);
    });
  });

  // ---------- Native <dialog> inspection popup ----------
  (function () {
    var modal = document.getElementById("mtInspectionModal");
    var triggers = [].slice.call(document.querySelectorAll("#mtHeroCta, #mtFinalCta"));
    if (!modal || !triggers.length || typeof modal.showModal !== "function") return;
    var previousFocus = null;

    function open() {
      if (modal.open) return;
      previousFocus = document.activeElement;
      modal.showModal();
      document.body.classList.add("mt-inspection-open");
      requestAnimationFrame(function () {
        var nameField = document.getElementById("mtInspectionName");
        if (nameField) nameField.focus({ preventScroll: true });
      });
    }
    function close() {
      if (modal.open) modal.close();
    }

    triggers.forEach(function (t) { t.addEventListener("click", open); });
    modal.querySelectorAll("[data-mt-inspection-close]").forEach(function (el) {
      el.addEventListener("click", close);
    });
    modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
    modal.addEventListener("close", function () {
      document.body.classList.remove("mt-inspection-open");
      if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus({ preventScroll: true });
    });
  })();

  // ---------- FAQ accordion (single open at a time) ----------
  (function () {
    var items = [].slice.call(document.querySelectorAll(".mt-faq-item"));
    items.forEach(function (item) {
      var btn = item.querySelector("button");
      if (!btn) return;
      btn.addEventListener("click", function () {
        var expanding = btn.getAttribute("aria-expanded") !== "true";
        items.forEach(function (other) {
          other.classList.remove("is-open");
          other.querySelector("button").setAttribute("aria-expanded", "false");
        });
        if (expanding) {
          item.classList.add("is-open");
          btn.setAttribute("aria-expanded", "true");
        }
      });
    });
  })();
})();
