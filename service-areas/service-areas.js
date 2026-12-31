/* Service Area hub — community finder (search + region filter +
   selection), FAQ accordion, and the native <dialog> inspection popup.
   Same dialog recipe as /roof-system/roof-system.js: showModal(),
   focus moves to the first field on open, focus returns to the
   trigger on close, Escape/backdrop handled by the dialog itself. */
(function () {
  "use strict";

  var towns = [].slice.call(document.querySelectorAll(".sa-town"));
  var tabs = [].slice.call(document.querySelectorAll(".sa-region-tab"));
  var search = document.getElementById("townSearch");
  var empty = document.getElementById("emptySearch");
  var resultCount = document.getElementById("townResultCount");
  var selectedName = document.getElementById("selectedName");
  var inspectionCondition = document.getElementById("saInspectionCondition");
  var inspectionCommunityName = document.getElementById("saInspectionCommunityName");
  var addressField = document.getElementById("saInspectionAddress");

  var region = "all";
  var chosenTown = "Memphis";
  var chosenState = "TN";

  function refreshTowns() {
    var q = ((search && search.value) || "").trim().toLowerCase();
    var count = 0;
    towns.forEach(function (btn) {
      var matchesRegion = region === "all" || region === btn.dataset.state;
      var matchesQuery = btn.dataset.town.toLowerCase().indexOf(q) !== -1;
      var visible = matchesRegion && matchesQuery;
      btn.hidden = !visible;
      if (visible) count++;
    });
    if (empty) empty.hidden = count !== 0;
    if (resultCount) {
      resultCount.textContent = count === 1 ? "1 community shown" : count + " communities shown";
    }
  }

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      region = tab.dataset.filter;
      tabs.forEach(function (t) {
        var active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-pressed", String(active));
      });
      refreshTowns();
    });
  });

  if (search) search.addEventListener("input", refreshTowns);

  function selectTown(btn) {
    chosenTown = btn.dataset.town;
    chosenState = btn.dataset.state;
    towns.forEach(function (t) {
      var active = t === btn;
      t.classList.toggle("is-selected", active);
      t.setAttribute("aria-pressed", String(active));
    });
    if (selectedName) selectedName.textContent = chosenTown + ", " + chosenState;
    // Visible confirmation inside the popup, and an address-field hint —
    // neither ever touches the field's actual value, only its label text
    // and placeholder, so a homeowner's typed address is never overwritten.
    if (inspectionCommunityName) inspectionCommunityName.textContent = chosenTown + ", " + chosenState;
    if (addressField) addressField.placeholder = "Street address in " + chosenTown + ", " + chosenState;
  }

  towns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      selectTown(btn);
    });
  });

  refreshTowns();

  // ---------- Native <dialog> inspection popup ----------
  (function () {
    var modal = document.getElementById("saInspectionModal");
    var townTrigger = document.getElementById("requestInspectionBtn");
    var finalTrigger = document.getElementById("saFinalCta");
    if (!modal || typeof modal.showModal !== "function" || (!townTrigger && !finalTrigger)) return;
    var previousFocus = null;

    function open(withTown) {
      if (modal.open) return;
      previousFocus = document.activeElement;
      if (inspectionCondition) {
        inspectionCondition.value = withTown
          ? chosenTown + ", " + chosenState + " — Service Area directory request"
          : "Service Area directory — free inspection";
      }
      modal.showModal();
      document.body.classList.add("sa-inspection-open");
      requestAnimationFrame(function () {
        var nameField = document.getElementById("saInspectionName");
        if (nameField) nameField.focus({ preventScroll: true });
      });
    }
    function close() {
      if (modal.open) modal.close();
    }

    if (townTrigger) townTrigger.addEventListener("click", function () { open(true); });
    if (finalTrigger) finalTrigger.addEventListener("click", function () { open(false); });
    modal.querySelectorAll("[data-sa-inspection-close]").forEach(function (el) {
      el.addEventListener("click", close);
    });
    modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
    modal.addEventListener("close", function () {
      document.body.classList.remove("sa-inspection-open");
      if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus({ preventScroll: true });
    });
  })();

  // ---------- FAQ accordion (single open at a time) ----------
  (function () {
    var items = [].slice.call(document.querySelectorAll(".sa-faq-item"));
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
