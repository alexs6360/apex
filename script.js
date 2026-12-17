(function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Fixed glass header, site-wide: firms up past 40px scroll on every
     page (the old is-scrolled toggle, now also mirrored onto <html> as
     .scrolled). .hero-only concerns — the sticky hero's own --p
     progress and the nav's retreat-on-scroll-down / past-hero CTA swap
     — only ever activate on pages that actually have a .hero, so every
     other page's header just stays put, same as before this hero
     redesign. */
  (function () {
    var nav = document.getElementById("nav");
    var hero = document.querySelector(".hero");
    var root = document.documentElement;
    if (!nav) return;
    var ticking = false,
      lastY = 0;
    var apply = function () {
      ticking = false;
      var y = window.scrollY;
      nav.classList.toggle("is-scrolled", y > 40);
      root.classList.toggle("scrolled", y > 40);
      if (hero) {
        var h = hero.offsetHeight || 1;
        hero.style.setProperty("--p", Math.min(Math.max(y / h, 0), 1).toFixed(4));
        root.classList.toggle("past-hero", y > h - 90);
        if (!reduceMotion) {
          var dy = y - lastY;
          if (y > h && dy > 4) root.classList.add("nav-hidden");
          else if (dy < -4 || y < 40) root.classList.remove("nav-hidden");
        }
      }
      lastY = y;
    };
    apply();
    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(apply);
        }
      },
      { passive: true }
    );
    window.addEventListener("resize", apply, { passive: true });
  })();

  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    document.documentElement.classList.add("js-reveal");
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    reveals.forEach(function (el) {
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  /* Same drift effect as the hero mark/video, generalized: any image
     opted in via [data-parallax] shifts a few pixels based on how far its
     own center sits from the viewport's center, rather than hero's
     page-scroll-position math (which only makes sense for an element
     pinned at the top of the page). The matching transform: scale(1.12)
     in styles.css gives it cropped-but-hidden edges to draw from. */
  var parallaxEls = document.querySelectorAll("[data-parallax]");
  if (!reduceMotion && parallaxEls.length) {
    var tickingParallax = false;
    var onParallaxScroll = function () {
      if (tickingParallax) return;
      window.requestAnimationFrame(function () {
        var viewportMid = window.innerHeight / 2;
        parallaxEls.forEach(function (el) {
          var rect = el.getBoundingClientRect();
          var elMid = rect.top + rect.height / 2;
          var offset = Math.max(Math.min((elMid - viewportMid) * 0.06, 14), -14);
          el.style.transform = "translateY(" + offset.toFixed(1) + "px) scale(1.12)";
        });
        tickingParallax = false;
      });
      tickingParallax = true;
    };
    window.addEventListener("scroll", onParallaxScroll, { passive: true });
    onParallaxScroll();
  }

  /* Highlights whichever section's content occupies the middle of the
     viewport right now. rootMargin shrinks the intersection root to a
     thin band around vertical center, so "active" tracks what's actually
     being read rather than flipping the moment any sliver of the next
     section peeks into view at the bottom of the screen. */
  var navSectionLinks = document.querySelectorAll('.nav-links a[href^="#"]');
  if (navSectionLinks.length && "IntersectionObserver" in window) {
    var linkForSection = {};
    navSectionLinks.forEach(function (link) {
      var id = link.getAttribute("href").slice(1);
      var section = document.getElementById(id);
      if (section) linkForSection[id] = link;
    });
    var sectionIds = Object.keys(linkForSection);
    if (sectionIds.length) {
      var navObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            var link = linkForSection[entry.target.id];
            if (link) link.classList.toggle("is-active", entry.isIntersecting);
          });
        },
        { rootMargin: "-45% 0px -45% 0px" }
      );
      sectionIds.forEach(function (id) {
        navObserver.observe(document.getElementById(id));
      });
    }
  }

  var navToggle = document.getElementById("navToggle");
  var mobileMenu = document.getElementById("mobileMenu");
  if (navToggle && mobileMenu) {
    var closeMenu = function () {
      navToggle.setAttribute("aria-expanded", "false");
      mobileMenu.classList.remove("is-open");
      document.body.style.overflow = "";
    };
    var openMenu = function () {
      navToggle.setAttribute("aria-expanded", "true");
      mobileMenu.classList.add("is-open");
      document.body.style.overflow = "hidden";
    };
    navToggle.addEventListener("click", function () {
      var isOpen = navToggle.getAttribute("aria-expanded") === "true";
      if (isOpen) {
        closeMenu();
      } else {
        openMenu();
      }
    });
    mobileMenu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMenu);
    });
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMenu();
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth >= 720) closeMenu();
    });
  }

  /* Symptom feature rotation: the approved "What's going on at your
     home?" assessment. Four conditions auto-advance every 5000ms;
     each .symptom-choice tab carries its own progress bar that fills
     over that window, the photo/headline/description update together,
     and a manual tab click holds that choice until "Resume rotation"
     is pressed — mirrors the approved reference's own timer/progress
     logic almost exactly, just reading/writing this site's markup
     instead of the reference's standalone page, and gating on the
     real #symptom-modal's .is-open class (below) instead of the
     reference's own now-unused demo dialog.

     mayRotate() is the single source of truth for "should the timer
     be running right now" — inView (IntersectionObserver, same 0.35
     threshold the rest of the site uses for "arrived"), not hovering
     the tab strip or CTA, not focus inside either, not the lead modal
     open, not userPaused, not reduced-motion, and the tab itself
     visible (visibilitychange). Any one of those false stops the
     timer; syncRotation() re-derives the whole state from scratch
     every time something changes rather than trying to patch it,
     since the number of things that can independently start/stop
     this is too high to track as incremental diffs correctly. */
  (function () {
    var feature = document.getElementById("symptom-feature");
    var tabs = Array.prototype.slice.call(document.querySelectorAll(".symptom-choice"));
    var section = document.querySelector(".services");
    if (!feature || !tabs.length || !section) return;

    var states = [
      {
        label: "Leak or ceiling stain",
        title: "A leak shouldn&rsquo;t be<br>a guessing game.",
        detail: "Water stains, active drips, or missing shingles? Get an honest assessment of what needs attention.",
        caption: "Water stain &middot; reference photo"
      },
      {
        label: "Dark streaks or wear",
        title: "Know when it&rsquo;s time<br>to replace.",
        detail: "Worn patches, curling shingles, or an aging roof? Understand its condition before deciding what comes next.",
        caption: "Weathered shingles &middot; reference photo"
      },
      {
        label: "Wind or hail damage",
        title: "After the storm,<br>get answers.",
        detail: "A storm came through. We can help check for visible damage and explain the next steps.",
        caption: "Roof surface &middot; reference photo"
      },
      {
        label: "Just need an inspection",
        title: "Peace of mind<br>starts here.",
        detail: "Buying, selling, or simply checking in on your home? Start with a straightforward inspection.",
        caption: "Roof inspection &middot; reference photo"
      }
    ];

    var photos = Array.prototype.slice.call(feature.querySelectorAll(".symptom-feature__photo"));
    var nav = document.querySelector(".symptom-choice-nav");
    var cta = document.getElementById("symptom-inspection-trigger");
    var toggle = document.getElementById("symptom-rotation-toggle");
    var status = document.getElementById("symptom-rotation-status");
    var numberEl = document.getElementById("symptom-issue-number");
    var counterEl = document.getElementById("symptom-issue-counter");
    var headlineEl = document.getElementById("symptom-issue-headline");
    var detailEl = document.getElementById("symptom-issue-description");
    var captionEl = document.getElementById("symptom-photo-caption");
    var modal = document.getElementById("symptom-modal");
    if (!nav || !cta || !toggle || !status) return;

    // Service category tabs (Roofing/Siding/Gutters) — new in the Phase 3
    // reference, sharing this scope with the rotation below because
    // switching categories has to pause/resume that same rotation
    // (mayRotate() below gates on activeService === 0) and restart it
    // fresh every time a visitor returns to Roofing.
    var serviceTabs = Array.prototype.slice.call(document.querySelectorAll(".service-tab"));
    var roofingPanel = document.getElementById("roofing-panel");
    var altPanel = document.getElementById("alt-panel");
    var stage = document.getElementById("service-stage");
    var stageImage = document.getElementById("serviceStageImage");
    var stageLabel = document.getElementById("serviceImageLabel");
    var stageCaption = document.getElementById("serviceImageCaption");
    var activeService = 0;

    // Confirmed byte-identical (MD5) to the approved Phase 3 reference's
    // own embedded Roofing stage photo — same completed tan-brick home
    // already used as Featured Work's Project 02 cover, not a new asset.
    var ROOFING_STAGE_IMAGE = {
      src: "/images/work/roof2/01.webp",
      alt: "Real Apex Exteriors roofing project: brick residence with gray shingles and established landscaping",
      label: "01 / Residential Roofing",
      caption: "Actual Apex Project / Roofing"
    };
    // Real Apex photography only — the siding photo is Featured Work's
    // own finished chimney/dormer siding project; the gutters photo is
    // the one real gutters asset in the repo. Neither is stock/AI/placeholder.
    var ALT_SERVICES = [
      null,
      {
        kicker: "02 / Residential Siding",
        title: "Siding for your whole home.",
        copy: "From complete exterior updates to focused siding work, Apex can help plan a solution that fits your home. The photograph shows detail work from a real Apex project.",
        chips: ["Whole-Home Siding", "Targeted Siding Work"],
        image: "/images/work/siding/02-after.webp",
        alt: "Completed chimney and dormer siding on an Apex Exteriors project",
        label: "02 / Residential Siding",
        caption: "Actual Apex Siding Project / Detail Shown"
      },
      {
        kicker: "03 / 6-Inch Black Gutters",
        title: "A cleaner line. Better water control.",
        copy: "Six-inch black gutters and downspouts complement this home’s roofline. Ask us about a system that suits your exterior.",
        chips: ["6-Inch Gutters", "Black Finish"],
        image: "/images/services/6-inch-black-gutters.webp",
        alt: "Home exterior with six-inch black gutters and downspouts installed",
        label: "03 / 6-Inch Black Gutters",
        caption: "6-Inch Black Gutters / Real Home"
      }
    ];

    var reducedMotionMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
    var ROTATE_MS = 5000;
    var active = 0;
    var intervalHandle = null;
    var startedAt = 0;
    var remaining = ROTATE_MS;
    var inView = false;
    var hovering = false;
    var focusInside = false;
    var userPaused = false;

    function progressBar() {
      return tabs[active].querySelector(".symptom-choice__progress");
    }

    function setProgress(fraction, animateFor) {
      var bar = progressBar();
      if (!bar) return;
      bar.style.transition = "none";
      bar.style.width = Math.max(0, Math.min(1, fraction)) * 100 + "%";
      // Force layout so the next transition starts from this width,
      // not wherever the bar happened to be before the reset above.
      void bar.offsetWidth;
      if (animateFor > 0) {
        bar.style.transition = "width " + animateFor + "ms linear";
        bar.style.width = "100%";
      }
    }

    function stopTimer() {
      if (intervalHandle === null) return;
      window.clearTimeout(intervalHandle);
      intervalHandle = null;
      remaining = Math.max(0, remaining - (performance.now() - startedAt));
      setProgress(1 - remaining / ROTATE_MS, 0);
    }

    function dialogOpen() {
      return !!(modal && modal.classList.contains("is-open"));
    }

    function mayRotate() {
      return (
        activeService === 0 &&
        inView &&
        !hovering &&
        !focusInside &&
        !dialogOpen() &&
        !userPaused &&
        !reducedMotionMQ.matches &&
        document.visibilityState === "visible"
      );
    }

    function syncRotation() {
      if (mayRotate()) {
        if (intervalHandle === null) {
          startedAt = performance.now();
          var delay = Math.max(100, remaining);
          setProgress(1 - remaining / ROTATE_MS, delay);
          intervalHandle = window.setTimeout(function () {
            intervalHandle = null;
            remaining = ROTATE_MS;
            select(active + 1, false);
            syncRotation();
          }, delay);
        }
      } else {
        stopTimer();
      }
      toggle.textContent = userPaused ? "Resume rotation" : "Pause rotation";
      toggle.setAttribute("aria-pressed", String(userPaused));
      toggle.setAttribute(
        "aria-label",
        userPaused ? "Resume automatic rotation" : "Pause automatic rotation"
      );
      if (reducedMotionMQ.matches) {
        status.textContent = "Automatic motion disabled by device setting";
        toggle.hidden = true;
      } else {
        toggle.hidden = false;
        status.textContent = userPaused
          ? "Rotation paused — your selection is held"
          : mayRotate()
          ? "Automatically changes every 5 seconds"
          : "Rotation pauses while you interact";
      }
    }

    function select(index, focus) {
      stopTimer();
      var prevBar = progressBar();
      if (prevBar) prevBar.style.width = "0%";
      active = ((index % states.length) + states.length) % states.length;
      var state = states[active];
      var condition = tabs[active].dataset.condition || state.label;
      tabs.forEach(function (tab, i) {
        var selected = i === active;
        tab.setAttribute("aria-selected", String(selected));
        tab.tabIndex = selected ? 0 : -1;
      });
      photos.forEach(function (photo, i) {
        photo.classList.toggle("is-active", i === active);
      });
      feature.setAttribute("aria-labelledby", tabs[active].id);
      if (numberEl) numberEl.textContent = "0" + (active + 1) + " / " + state.label;
      if (counterEl) counterEl.textContent = "0" + (active + 1) + " / 0" + states.length;
      if (headlineEl) headlineEl.innerHTML = state.title;
      if (detailEl) detailEl.textContent = state.detail;
      if (captionEl) captionEl.innerHTML = state.caption;
      cta.dataset.condition = condition;
      // Separate from the condition value above — the modal heading
      // shows the visitor's own polished wording (e.g. "Leak or ceiling
      // stain"), while the hidden field underneath carries the legacy
      // condition string ("Leaking or damaged roof") for backward-
      // compatible lead routing. Same split as the reference's own
      // concern.label vs mapped[] arrays.
      cta.dataset.label = state.label;
      remaining = ROTATE_MS;
      setProgress(0, 0);
      if (focus) tabs[active].focus();
    }

    function selectManually(index, focus) {
      select(index, focus);
      // A homeowner's choice must not be replaced mid-read by the timer.
      userPaused = true;
      syncRotation();
    }

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        selectManually(Number(tab.dataset.index), false);
        // Per the approved reference: choosing a concern goes straight to
        // the inspection modal rather than only previewing it — cta's own
        // click handler (separate IIFE below) reads cta.dataset.condition,
        // which select() above just set, so this is always in sync.
        cta.click();
      });
      tab.addEventListener("keydown", function (e) {
        // Accepts both axes — these rows render as a vertical list now
        // (Up/Down is the natural key), but Left/Right still works too
        // since the ARIA role is still "tab" (a horizontal-by-default
        // widget) and some screen reader users will reach for those
        // out of habit either way.
        var dir =
          e.key === "ArrowRight" || e.key === "ArrowDown"
            ? 1
            : e.key === "ArrowLeft" || e.key === "ArrowUp"
            ? -1
            : 0;
        if (dir) {
          e.preventDefault();
          selectManually(active + dir, true);
        } else if (e.key === "Home") {
          e.preventDefault();
          selectManually(0, true);
        } else if (e.key === "End") {
          e.preventDefault();
          selectManually(states.length - 1, true);
        }
      });
    });

    toggle.addEventListener("click", function () {
      userPaused = !userPaused;
      remaining = ROTATE_MS;
      setProgress(0, 0);
      syncRotation();
    });

    nav.addEventListener("mouseenter", function () {
      hovering = true;
      syncRotation();
    });
    nav.addEventListener("mouseleave", function () {
      hovering = false;
      syncRotation();
    });
    cta.addEventListener("mouseenter", function () {
      hovering = true;
      syncRotation();
    });
    cta.addEventListener("mouseleave", function () {
      hovering = false;
      syncRotation();
    });

    section.addEventListener("focusin", function (e) {
      focusInside = !!(e.target.closest(".symptom-choice-nav") || e.target === cta);
      syncRotation();
    });
    section.addEventListener("focusout", function (e) {
      if (!section.contains(e.relatedTarget)) {
        focusInside = false;
        syncRotation();
      }
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        function (entries) {
          inView = entries[0].intersectionRatio >= 0.35;
          syncRotation();
        },
        { threshold: [0, 0.35, 0.7, 1] }
      ).observe(section);
    } else {
      inView = true;
    }

    document.addEventListener("visibilitychange", syncRotation);
    if (typeof reducedMotionMQ.addEventListener === "function") {
      reducedMotionMQ.addEventListener("change", syncRotation);
    }
    // The lead modal below toggles #symptom-modal's .is-open class;
    // this just needs to notice when that happens, not own it.
    if (modal && "MutationObserver" in window) {
      new MutationObserver(syncRotation).observe(modal, {
        attributes: true,
        attributeFilter: ["class"]
      });
    }

    /* Service category tabs (Roofing/Siding/Gutters): swaps the big stage
       photo/caption, shows the roofing concern-rotator or the simpler
       alt-panel, and — only when actually arriving at Roofing from
       elsewhere — restarts the rotation fresh at concern 0, matching the
       approved reference's setService() exactly. */
    if (!serviceTabs.length || !roofingPanel || !altPanel || !stage || !stageImage) return;

    function setService(i, focus) {
      i = ((i % serviceTabs.length) + serviceTabs.length) % serviceTabs.length;
      var prior = activeService;
      activeService = i;
      serviceTabs.forEach(function (btn, n) {
        var selected = n === i;
        btn.setAttribute("aria-selected", String(selected));
        btn.tabIndex = selected ? 0 : -1;
      });
      stage.setAttribute("aria-labelledby", serviceTabs[i].id);
      stage.classList.toggle("is-roofing", i === 0);
      stage.classList.toggle("is-siding", i === 1);
      stage.classList.toggle("is-gutters", i === 2);
      roofingPanel.hidden = i !== 0;
      altPanel.hidden = i === 0;

      var d = i === 0 ? ROOFING_STAGE_IMAGE : ALT_SERVICES[i];
      stageImage.src = d.image || d.src;
      stageImage.alt = d.alt;
      if (stageLabel) stageLabel.textContent = d.label;
      if (stageCaption) stageCaption.textContent = d.caption;

      if (i > 0) {
        var a = ALT_SERVICES[i];
        var kickerEl = document.getElementById("altKicker");
        var titleEl = document.getElementById("altTitle");
        var copyEl = document.getElementById("altCopy");
        var chip1El = document.getElementById("altChip1");
        var chip2El = document.getElementById("altChip2");
        if (kickerEl) kickerEl.textContent = a.kicker;
        if (titleEl) titleEl.textContent = a.title;
        if (copyEl) copyEl.textContent = a.copy;
        if (chip1El) chip1El.textContent = a.chips[0];
        if (chip2El) chip2El.textContent = a.chips[1];
      }

      if (i === 0 && prior !== 0) {
        userPaused = false;
        select(0, false);
      }
      syncRotation();
      if (focus) serviceTabs[i].focus();
    }

    serviceTabs.forEach(function (btn, i) {
      btn.addEventListener("click", function () {
        setService(i);
      });
      btn.addEventListener("keydown", function (e) {
        var dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (dir) {
          e.preventDefault();
          setService(i + dir, true);
        } else if (e.key === "Home") {
          e.preventDefault();
          setService(0, true);
        } else if (e.key === "End") {
          e.preventDefault();
          setService(serviceTabs.length - 1, true);
        }
      });
    });

    select(0, false);
    syncRotation();
  })();

  /* Symptom feature lead modal: a short, high-intent form instead of
     scrolling to the hero form — three fields, not the full contact
     form, since someone who just told us what's wrong with their roof
     shouldn't have to re-answer that in a dropdown. Triggered by the
     feature card's single "Get a free inspection" CTA (not by the
     four condition tabs above, which only change the selection) —
     the rotation IIFE above keeps that CTA's data-condition in sync
     with whichever tab is currently active, so this just reads it at
     click time. Standard dialog behavior: Escape and a backdrop click
     both close it, focus moves to the first field on open and is
     trapped inside while open (manual Tab/Shift+Tab wrap — no native
     <dialog> here, so nothing does this for free), focus returns to
     the CTA on close, body scroll locked the same way the mobile nav
     menu already does it elsewhere in this file. Submission itself
     needs no JS: the form posts natively to /thanks, same as the hero
     form, both now under the apex-estimate name. */
  (function () {
    var modal = document.getElementById("symptom-modal");
    var cta = document.getElementById("symptom-inspection-trigger");
    if (!modal || !cta) return;

    var dialog = modal.querySelector(".symptom-modal-dialog");
    var heading = document.getElementById("symptom-modal-heading");
    var conditionField = document.getElementById("symptom-modal-condition");
    var nameField = document.getElementById("symptom-modal-name");
    var closeEls = modal.querySelectorAll("[data-modal-close]");
    var lastFocused = null;
    var closeTimer = null;

    function focusableEls() {
      return Array.prototype.filter.call(
        dialog.querySelectorAll("button, input, [href], [tabindex]"),
        function (el) {
          return !el.disabled && el.tabIndex !== -1 && el.offsetParent !== null;
        }
      );
    }

    function onKeydown(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
        return;
      }
      if (e.key !== "Tab") return;
      var items = focusableEls();
      if (!items.length) return;
      var first = items[0],
        last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    function openModal(triggerEl, condition, label) {
      if (closeTimer) {
        window.clearTimeout(closeTimer);
        closeTimer = null;
      }
      lastFocused = triggerEl;
      heading.textContent = label || condition;
      conditionField.value = condition;
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      // Force layout before adding .is-open so the opacity/transform
      // transition actually runs instead of starting from the final
      // state (same reflow-then-animate need as the mobile menu would
      // have if it animated open).
      modal.offsetHeight;
      modal.classList.add("is-open");
      document.addEventListener("keydown", onKeydown);
      nameField.focus();
    }

    function closeModal() {
      modal.classList.remove("is-open");
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKeydown);
      closeTimer = window.setTimeout(function () {
        modal.hidden = true;
        closeTimer = null;
      }, 220);
      if (lastFocused) lastFocused.focus();
    }

    cta.addEventListener("click", function () {
      openModal(cta, cta.dataset.condition || "", cta.dataset.label || "");
    });

    closeEls.forEach(function (el) {
      el.addEventListener("click", closeModal);
    });
  })();

  /* Town pills hand off to the bottom estimate form (the nearer of the
     two forms to this section) with the address field prefilled to that
     town, rather than linking to a per-town landing page that doesn't
     exist yet. Same real-href-plus-click-handler pattern as the service
     tiles above, for the same reason: works with JS disabled too. */
  (function () {
    var pills = document.querySelectorAll(".area-cities a[data-town]");
    var selectionMsg = document.getElementById("area-selection");
    pills.forEach(function (pill) {
      pill.addEventListener("click", function (e) {
        e.preventDefault();
        pills.forEach(function (item) {
          item.classList.remove("is-selected");
          item.removeAttribute("aria-current");
        });
        pill.classList.add("is-selected");
        pill.setAttribute("aria-current", "true");
        if (selectionMsg) {
          selectionMsg.textContent = "Selected: " + pill.dataset.town + " — continuing to your free inspection.";
        }
        var target = document.getElementById("estimate");
        if (target) target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
        var cityField = document.getElementById("city");
        if (cityField) cityField.value = pill.dataset.town;
        var nameField = document.getElementById("name");
        if (nameField) nameField.focus({ preventScroll: true });
      });
    });
  })();

  /* Storm sky treatment: falling rain streaks, drifting clouds, and
     occasional lightning — shared between storm-history.html's page
     header (.sh-intro) and the homepage's storm-check section
     (.storm-sky); storm-weather.css has the CSS half. Generated here
     rather than hand-written in markup since dozens of randomized
     positions/speeds aren't maintainable as HTML. No-ops entirely on
     every other page (elements just don't exist). Rain and the cloud
     drift are ambient and run under prefers-reduced-motion's exclusion
     like everything else here; the clouds photo itself still loads
     either way (see the --defer branch below) since fetching an image
     isn't motion. */
  (function () {
    var cloudsEl = document.querySelector(".sh-clouds");
    var rainContainer = document.querySelector(".sh-rain");
    var lightningEl = document.querySelector(".sh-lightning");
    var boltEl = document.querySelector(".sh-bolt");
    var boltPath = boltEl ? boltEl.querySelector("path") : null;

    if (rainContainer && !reduceMotion) {
      var dropCount = 70;
      for (var i = 0; i < dropCount; i++) {
        var drop = document.createElement("span");
        drop.className = "sh-raindrop";
        drop.style.setProperty("--x", (Math.random() * 100).toFixed(1) + "%");
        drop.style.setProperty("--h", (40 + Math.random() * 60).toFixed(0) + "px");
        drop.style.setProperty("--w", (1 + Math.random() * 1).toFixed(2) + "px");
        drop.style.setProperty("--o", (0.35 + Math.random() * 0.4).toFixed(2));
        drop.style.setProperty("--duration", (0.6 + Math.random() * 0.9).toFixed(2) + "s");
        drop.style.setProperty("--delay", (Math.random() * -2).toFixed(2) + "s");
        rainContainer.appendChild(drop);
      }
    }

    /* --defer (storm-weather.css): the clouds photo loads only once this
       element is near the viewport, for a section that sits below its
       own page's other hero media (the homepage's video) rather than
       being the page's own header the way storm-history.html's is. A
       bandwidth choice, independent of prefers-reduced-motion — the
       photo still loads under reduced motion, it just doesn't drift. */
    if (cloudsEl && cloudsEl.classList.contains("sh-clouds--defer")) {
      if ("IntersectionObserver" in window) {
        /* A negative bottom margin, not 0 or a positive lead-in. .hero is
           exactly 100vh, so storm-check's top edge sits precisely at the
           fold on every device — a touching-but-zero-height "overlap"
           that both a positive margin (tried 200px first) and 0px itself
           still count as intersecting (confirmed live: it fired at
           scroll position 0, before any actual scrolling). Shrinking the
           effective viewport by 150px instead means the section's real
           edge has to cross 150px inside the actual viewport — i.e. the
           visitor has genuinely scrolled toward it — before this loads. */
        var cloudsObserver = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            cloudsEl.classList.add("is-loaded");
            cloudsObserver.disconnect();
          });
        }, { rootMargin: "0px 0px -150px 0px" });
        cloudsObserver.observe(cloudsEl);
      } else {
        cloudsEl.classList.add("is-loaded");
      }
    }

    /* Lightning: a visible bolt plus a soft ambient flash. Each flicker
       resolves in under a second via the CSS animations, and
       animationend removes the trigger classes so they can fire again
       later instead of looping — never a rapid strobe either way this
       fires. Three jagged path variants (viewBox 0 0 100 400, so they
       scale with .sh-bolt's own height) picked at random each strike so
       it isn't the same bolt every time. */
    var boltVariants = [
      "M52,0 L38,90 L56,96 L26,220 L44,226 L14,400",
      "M30,0 L47,80 L27,87 L58,205 L36,212 L64,400",
      "M62,0 L46,60 L66,67 L32,180 L52,187 L20,320 L40,327 L10,400"
    ];
    var strikeOnce = function () {
      if (boltEl && boltPath) {
        boltPath.setAttribute("d", boltVariants[Math.floor(Math.random() * boltVariants.length)]);
        boltEl.style.setProperty("--bolt-x", (15 + Math.random() * 70).toFixed(0) + "%");
        boltEl.classList.add("is-striking");
        boltEl.addEventListener("animationend", function onBoltEnd() {
          boltEl.classList.remove("is-striking");
          boltEl.removeEventListener("animationend", onBoltEnd);
        });
      }
      if (lightningEl) {
        lightningEl.classList.add("is-flashing");
        lightningEl.addEventListener("animationend", function onFlashEnd() {
          lightningEl.classList.remove("is-flashing");
          lightningEl.removeEventListener("animationend", onFlashEnd);
        });
      }
    };

    if ((lightningEl || boltEl) && !reduceMotion) {
      var root = (boltEl || lightningEl).closest(".sh-intro, .storm-sky");

      if (root && root.classList.contains("storm-sky")) {
        /* Homepage: one strike when the section first arrives, then
           stopped for good — repeating every 3-8s would mean it's still
           flashing while a visitor is reading the headline and typing
           their address. One strike catches the eye on arrival and then
           leaves them alone to do that. */
        if ("IntersectionObserver" in window) {
          var lightningObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
              if (!entry.isIntersecting) return;
              strikeOnce();
              lightningObserver.disconnect();
            });
          }, { threshold: 0.3 });
          lightningObserver.observe(root);
        } else {
          strikeOnce();
        }
      } else {
        /* storm-history.html's page header: repeats every 3-8s for as
           long as the visitor is on the page — this page's own subject
           is the storm tool itself, so continuous atmosphere is earned
           here in a way it isn't on a homepage teaser section. */
        var scheduleLightning = function () {
          var delay = 3000 + Math.random() * 5000;
          setTimeout(function () {
            strikeOnce();
            scheduleLightning();
          }, delay);
        };
        scheduleLightning();
      }
    }
  })();

  /* Radar sweep (homepage storm-check only): pauses via
     animation-play-state whenever the panel is off-screen, the tab itself
     is hidden, reduced-motion is on, or the visitor pauses it manually —
     matching the approved Phase 2 reference's own update() exactly
     (same four conditions). Unlike a one-shot observer this never
     disconnects — the sweep needs to pause and resume every time the
     section leaves and re-enters, not just once. A spinning radar in a
     section nobody can see (or a backgrounded tab) is pure battery cost
     for no visible effect. No-ops on storm-history.html, which has no
     .storm-check element. */
  (function () {
    var stormCheckEl = document.querySelector(".storm-check");
    var pauseBtn = document.getElementById("storm-radar-pause");
    if (!stormCheckEl) return;

    var reduceMotionMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
    var isVisible = true; // correct default if IntersectionObserver is unavailable below
    var userPaused = false;

    function sync() {
      var active =
        isVisible &&
        !userPaused &&
        !document.hidden &&
        !reduceMotionMQ.matches;
      stormCheckEl.classList.toggle("is-radar-active", active);
      if (pauseBtn) {
        pauseBtn.disabled = reduceMotionMQ.matches;
        pauseBtn.textContent = reduceMotionMQ.matches
          ? "Motion disabled"
          : active
          ? "Pause sweep"
          : "Resume sweep";
        pauseBtn.setAttribute("aria-pressed", String(userPaused));
      }
    }

    if ("IntersectionObserver" in window) {
      isVisible = false; // real initial state once observation starts below
      var radarObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          isVisible = entry.isIntersecting;
          sync();
        });
      }, { threshold: 0.3 });
      radarObserver.observe(stormCheckEl);
    }

    document.addEventListener("visibilitychange", sync);
    if (typeof reduceMotionMQ.addEventListener === "function") {
      reduceMotionMQ.addEventListener("change", sync);
    }

    if (pauseBtn) {
      pauseBtn.addEventListener("click", function () {
        userPaused = !userPaused;
        sync();
      });
    }

    sync();
  })();

  /* Radar panel dots (homepage only — storm-history.html has no
     .storm-radar-panel, so this no-ops there via the panel == null
     check below). Own deferred-load trigger rather than piggybacking on
     the clouds photo's: same near-viewport moment in practice, but a
     separate concern — this fetches archive data, that loads an image —
     so kept as its own observer rather than coupling two unrelated
     things to one callback. Same negative-bottom-margin rootMargin as
     that one, for the same reason: .hero is exactly 100vh, so a
     positive or zero margin fires immediately on load instead of on
     real scroll (see the clouds-defer comment above for how that was
     confirmed).

     The panel's aspect ratio (740x430, locked by styles.css's
     aspect-ratio) is hardcoded below rather than read from
     getBoundingClientRect(). Angle only depends on that ratio, not the
     panel's absolute rendered size, and the two must already match —
     it's one CSS declaration, not something expected to drift. */
  (function () {
    var panel = document.querySelector(".storm-radar-panel");
    if (!panel) return;

    var PANEL_W = 740;
    var PANEL_H = 430;
    var PING_COUNT = 60; // see styles.css's .storm-radar-dot--ping comment

    function loadRadarPoints() {
      if (getComputedStyle(panel).display === "none") return; // below 1180px: no panel, nothing to fetch

      fetch("/data/radar-points.json")
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) {
          if (!data || !panel.isConnected) return;
          var bbox = data.bbox;
          var lonSpan = bbox.maxLon - bbox.minLon;
          var latSpan = bbox.maxLat - bbox.minLat;
          var frag = document.createDocumentFragment();

          /* Big number is every report (data.reportCount) — the panel's
             own distinct-location count (data.count) reads as understated
             next to it, so it moves into the caption instead, matching
             the phrasing the per-address result already uses. */
          var countEl = document.getElementById("storm-radar-count");
          var labelEl = document.getElementById("storm-radar-count-label");
          if (countEl) countEl.textContent = data.reportCount.toLocaleString("en-US");
          if (labelEl) {
            labelEl.textContent =
              "storms across " + data.count + " locations since " + data.sinceYear;
          }

          data.points.forEach(function (p, i) {
            var xFrac = (p.lon - bbox.minLon) / lonSpan;
            var yFrac = (bbox.maxLat - p.lat) / latSpan; // lat increases north; top:% increases south
            var dot = document.createElement("span");
            dot.className = "storm-radar-dot storm-radar-dot--" + p.kind;
            dot.setAttribute("aria-hidden", "true");
            dot.style.left = (xFrac * 100).toFixed(2) + "%";
            dot.style.top = (yFrac * 100).toFixed(2) + "%";

            if (i < PING_COUNT) {
              /* Bearing from panel centre, 0deg = up, clockwise — the
                 same reference .storm-sweep's rotation and the wedge's
                 conic-gradient both use. dx/dy are in the panel's own
                 740x430 units, not raw percent, so the angle accounts
                 for the panel being a rectangle, not a square: a point
                 at (75%, 75%) is not at a naive-percent 45deg once width
                 and height differ. */
              var dx = (xFrac - 0.5) * PANEL_W;
              var dy = (yFrac - 0.5) * PANEL_H;
              var bearing = (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360;
              /* --angle feeds styles.css's calc(var(--angle) / -360 * 6s)
                 directly, so it's set here as bearing's complement
                 (counterclockwise-from-up), not the clockwise bearing
                 itself — confirmed against an isolated rotate/opacity
                 test rather than assumed, see that rule's comment. */
              dot.style.setProperty("--angle", ((360 - bearing) % 360).toFixed(1));
              dot.className += " storm-radar-dot--ping";
            }

            frag.appendChild(dot);
          });

          panel.appendChild(frag);
        })
        .catch(function () {}); // decorative; a failed fetch just means no dots, not an error state
    }

    if ("IntersectionObserver" in window) {
      var dotsObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          loadRadarPoints();
          dotsObserver.disconnect();
        });
      }, { rootMargin: "0px 0px -150px 0px" });
      dotsObserver.observe(panel);
    } else {
      loadRadarPoints();
    }
  })();

  /* Estimate form: inline validation on blur (not just on submit), and
     the submit button disables itself with a spinner so a slow
     connection can't be double-tapped into two submissions. The form
     carries novalidate specifically so the browser's own validation UI
     never fights with this one — checkValidity()/.validity still work
     fine with novalidate present, it only suppresses the native popup
     and auto-block-on-submit behavior. */
  var estimateForm = document.querySelector(".form-card");
  if (estimateForm) {
    var estimateFields = estimateForm.querySelectorAll("#name, #phone, #email, #service");

    var validateField = function (el) {
      var field = el.closest(".field");
      var error = field ? field.querySelector(".field-error") : null;
      var valid = el.checkValidity();
      if (field) field.classList.toggle("is-invalid", !valid);
      if (error) error.hidden = valid;
      return valid;
    };

    estimateFields.forEach(function (el) {
      el.addEventListener("blur", function () {
        validateField(el);
      });
    });

    estimateForm.addEventListener("submit", function (e) {
      var allValid = true;
      estimateFields.forEach(function (el) {
        if (!validateField(el)) allValid = false;
      });
      if (!allValid) {
        e.preventDefault();
        var firstInvalid = estimateForm.querySelector(".field.is-invalid input, .field.is-invalid select");
        if (firstInvalid) firstInvalid.focus();
        return;
      }
      var submitBtn = estimateForm.querySelector(".form-submit");
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add("is-submitting");
      }
    });
  }

  /* Homepage hero entrance: the sticky hero's .fx elements (badge, h1,
     lede, cta, chips, panel, band) start at opacity:0 and only reveal
     via the body.anim/body.go keyframes in styles.css. No-ops on every
     page but index.html, since <body class="anim"> is only set there.
     Pulled out to a named function (not run inline) because the mark
     entrance below needs to delay this, not skip it — it still reuses
     these exact keyframes unchanged, just starts them later so the
     reveal overlaps the tail of the mark's travel instead of finishing
     under the overlay before the overlay's even begun fading. */
  var heroFxStarted = false;
  function startHeroFx() {
    if (heroFxStarted) return;
    heroFxStarted = true;
    if (!document.body.classList.contains("anim")) return;
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        document.body.classList.add("go");
      });
    });
    // animation-fill-mode:both pins the final opacity/transform once the
    // entrance finishes — dropping the classes afterward frees those
    // properties again instead of leaving them pinned forever.
    window.setTimeout(function () {
      document.body.classList.remove("anim", "go");
    }, 2200);
  }

  /* Hero entrance: the logo mark starts large and centered on the
     hero's own grid, then travels to its real nav position while an
     opaque backdrop fades away to reveal the hero underneath (which
     starts its own normal fade-in, startHeroFx() above, timed to
     begin partway through the travel rather than before or after it —
     see HERO_FX_DELAY). The hero and nav underneath are the real,
     already-fully-rendered page — see the comment on #heroIntro in
     index.html for why this is an overlay painted on top rather than
     something the real hero/nav wait behind. Every guard below is a
     reason to leave the overlay exactly as it started (hidden): there
     is no code path here that hides anything that was already
     visible, and whichever guard returns early still calls
     startHeroFx() immediately after, so the normal (non-entrance)
     reveal always still happens. */
  function releaseIntroPaintGuard() {
    if (typeof window.__apexIntroBootRelease === "function") {
      window.__apexIntroBootRelease();
    }
  }
  function skipHeroEntrance() {
    releaseIntroPaintGuard();
    startHeroFx();
  }

  function runHeroEntrance(opts) {
    opts = opts || {};
    // The head's first-paint curtain is a safety layer, not part of the
    // animation. If slow external scripts exceed its fallback deadline,
    // never start a late logo intro over a page already revealed.
    if (!opts.force && window.__apexIntroBootExpired) return skipHeroEntrance();
    if (!opts.force && reduceMotion) return skipHeroEntrance();
    if (!document.body.classList.contains("anim")) return; // index.html only

    var SESSION_KEY = "apex:heroIntroSeen";
    if (!opts.force) {
      try {
        if (sessionStorage.getItem(SESSION_KEY)) return skipHeroEntrance();
      } catch (e) {
        // Storage blocked (private browsing, locked-down profile, etc.) —
        // skip the entrance rather than risk replaying it every single
        // page view for visitors in that state.
        return skipHeroEntrance();
      }
    }

    var intro = document.getElementById("heroIntro");
    var mark = document.getElementById("heroIntroMark");
    var hero = document.querySelector(".hero");
    var navLogo = document.querySelector(".logo-lockup");
    if (!intro || !mark || !hero || !navLogo) return skipHeroEntrance();
    if (typeof mark.animate !== "function") return skipHeroEntrance(); // no Web Animations API

    var heroRect = hero.getBoundingClientRect();
    var navRect = navLogo.getBoundingClientRect();
    if (!heroRect.width || !navRect.width) return skipHeroEntrance(); // hero/nav not laid out yet

    // Cancel anything left over from a previous run — only reachable
    // via .replay(), since a normal visit only ever gets here once,
    // but a developer calling .replay() twice in a row shouldn't
    // layer a second set of animations on top of the first.
    [
      intro.querySelector(".hero-intro__grid"),
      intro.querySelector(".hero-intro__backdrop"),
      mark,
      mark.querySelector(".hero-intro__mark-accent"),
    ].forEach(function (el) {
      el.getAnimations().forEach(function (a) {
        a.cancel();
      });
    });

    // Start: large, centered in the hero's own box. Capped at 288px
    // (six squares of the hero's 48px grid) so it never reads as
    // comically oversized on a short, wide viewport.
    var startSize = Math.min(288, heroRect.height * 0.4, heroRect.width * 0.5);
    var startCenterX = heroRect.left + heroRect.width / 2;
    var startCenterY = heroRect.top + heroRect.height / 2;

    // End: the icon portion of the nav lockup. The lockup image is
    // icon-over-wordmark, not icon-beside-wordmark, so the icon itself
    // is roughly the top half of the rendered image, centered
    // horizontally — approximated, not measured pixel-for-pixel against
    // the PNG's own content, since the mark fades into/under the real
    // logo at the handoff rather than needing to land on it exactly.
    var endSize = navRect.height * 0.55;
    var endCenterX = navRect.left + navRect.width / 2;
    var endCenterY = navRect.top + endSize / 2;

    mark.style.width = endSize + "px";
    mark.style.height = endSize + "px";
    mark.style.left = endCenterX - endSize / 2 + "px";
    mark.style.top = endCenterY - endSize / 2 + "px";

    // FLIP: the element's real box is already the end state (set
    // above); the transform below makes it LOOK like it's still at
    // the start state, and animating that transform back to identity
    // is the entire "travel." Nothing but transform/opacity moves
    // during the animation itself, so this never triggers layout.
    var dx = startCenterX - endCenterX;
    var dy = startCenterY - endCenterY;
    var s0 = startSize / endSize;
    function flip(localScale) {
      return "translate(" + dx.toFixed(1) + "px, " + dy.toFixed(1) + "px) scale(" + (s0 * localScale).toFixed(4) + ")";
    }

    // speed multiplies every duration below, read fresh on every run
    // (not cached at load) so window.__apexEntrance.speed can be set
    // from the console before calling .replay(). 1 = the shipped
    // timing; 0.1 = slow enough to actually watch each phase.
    var SPEED = (window.__apexEntrance && window.__apexEntrance.speed) || 1;
    var DURATION = 1700 * SPEED;
    var GRID_REVEAL = 350 * SPEED;
    var MARK_FADE_START = 250 * SPEED;
    var MARK_FADE_END = 700 * SPEED;
    var HOLD_END = 1000 * SPEED;
    var HERO_FX_DELAY = 1500 * SPEED; // backdrop starts fading here too — same moment, same reasoning

    intro.hidden = false;

    // Easing goes on each keyframe (the segment FROM that keyframe to
    // the next), never as a single top-level option: confirmed live
    // that a top-level easing on a multi-keyframe animation distorts
    // hold/plateau segments in this environment — e.g. an earlier pass
    // at this had the mark's "stay invisible" hold already ~90%
    // opacity a ninth of the way through it, because the easing was
    // being applied across the whole 0-1 timeline rather than per
    // segment. Per-keyframe easing (last keyframe needs none — nothing
    // follows it) is what actually keeps a flat segment flat
    // regardless of what easing neighboring segments use.
    // Grid and mark fade/scale both use the same curve: confirmed by
    // sampling it directly (an isolated 0-1000 animation, read back at
    // each tenth of its duration) that "ease-out" — what both of these
    // used before — is 93.8% done by 80% of its own slot, 2% from its
    // starting point used to describe the shipped travel curve too.
    // cubic-bezier(0.33, 0, 0.67, 1) — symmetric, no front-load — is
    // 89.5% done at the same point, a real, checked difference, not
    // just a different-looking number on paper.
    var EASE_DISTRIBUTED = "cubic-bezier(0.33, 0, 0.67, 1)";
    var animations = [
      intro.querySelector(".hero-intro__grid").animate(
        [
          { clipPath: "circle(0% at 50% 50%)", offset: 0, easing: EASE_DISTRIBUTED },
          { clipPath: "circle(75vmax at 50% 50%)", offset: GRID_REVEAL / DURATION, easing: "linear" },
          { clipPath: "circle(75vmax at 50% 50%)", offset: 1 },
        ],
        { duration: DURATION, fill: "forwards" }
      ),
      intro.querySelector(".hero-intro__backdrop").animate(
        [
          { opacity: 1, offset: 0, easing: "linear" },
          { opacity: 1, offset: HERO_FX_DELAY / DURATION, easing: "ease-out" },
          { opacity: 0, offset: 1 },
        ],
        { duration: DURATION, fill: "forwards" }
      ),
      mark.animate(
        [
          { opacity: 0, transform: flip(0.92), offset: 0, easing: "linear" },
          { opacity: 0, transform: flip(0.92), offset: MARK_FADE_START / DURATION, easing: EASE_DISTRIBUTED },
          { opacity: 1, transform: flip(1), offset: MARK_FADE_END / DURATION, easing: "linear" },
          // Travel's own curve, distinct from EASE_DISTRIBUTED above:
          // cubic-bezier(0.16, 1, 0.3, 1) shipped first and read as
          // "slow out" on paper, but sampled the same way as above it
          // was 97.1% done by 80% of its slot — a 700ms segment
          // delivering well under half that in visible motion before
          // parking for the rest. cubic-bezier(0.2, 0, 0.8, 1) is
          // 85.7% done at that point instead (confirmed the same way)
          // — still the most front-loaded of the three curves here,
          // which is what gives travel the longest tail of the three,
          // but no longer front-loaded enough to read as arrived with
          // a fifth of its slot still to run.
          { opacity: 1, transform: flip(1), offset: HOLD_END / DURATION, easing: "cubic-bezier(0.2, 0, 0.8, 1)" },
          { opacity: 1, transform: "translate(0px, 0px) scale(1)", offset: 1 },
        ],
        { duration: DURATION, fill: "forwards" }
      ),
      // The accent triangle settling late: a quick scale pulse inside
      // the hold (700-1000ms), not stretched to fill it — "a small
      // accent beat," not a second main event.
      mark.querySelector(".hero-intro__mark-accent").animate(
        [
          { transform: "scale(1)", offset: 0, easing: "ease-out" },
          { transform: "scale(1.18)", offset: 0.5, easing: "ease-in" },
          { transform: "scale(1)", offset: 1 },
        ],
        { duration: 150 * SPEED, delay: MARK_FADE_END, fill: "forwards" }
      ),
    ];

    // All four entrance animations now exist and are ready for their
    // first paint. Hand off from the early black curtain to the real
    // intro overlay without exposing a frame of the Homepage.
    releaseIntroPaintGuard();

    var heroFxTimer = window.setTimeout(startHeroFx, HERO_FX_DELAY);

    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      animations.forEach(function (a) {
        try {
          a.finish();
        } catch (e) {}
      });
      intro.hidden = true;
      try {
        sessionStorage.setItem(SESSION_KEY, "1");
      } catch (e) {}
      interruptEvents.forEach(function (evt) {
        window.removeEventListener(evt, finish, true);
      });
      // Finishing the overlay animations above only affects the
      // overlay itself — without this, an early interrupt (before
      // HERO_FX_DELAY has elapsed) would cancel the overlay but never
      // start the hero's own reveal, leaving it pinned at opacity:0
      // forever (body.anim never gets body.go to animate against).
      window.clearTimeout(heroFxTimer);
      startHeroFx();
    }

    // Any of these, anywhere on the page, jumps straight to final
    // state — a visitor who's already doing something doesn't wait
    // out a decorative intro to do it.
    // "scroll" can fire on browser scroll restoration before anyone
    // interacts, which previously ended (and marked as seen) a fresh intro.
    // Wheel/touch/key/click still let real visitors skip immediately.
    var interruptEvents = ["click", "keydown", "touchstart", "wheel"];
    interruptEvents.forEach(function (evt) {
      window.addEventListener(evt, finish, { passive: true, capture: true });
    });

    window.setTimeout(finish, DURATION + 50);
  }

  /* Console-only tuning hook, no UI: window.__apexEntrance.speed
     multiplies every duration above (read live each run, see SPEED
     inside runHeroEntrance — set it before calling .replay(), not
     after). .replay() clears the session flag and reruns the
     entrance regardless of reduced-motion or whether it already
     played — an explicit console call is itself the "yes, show me
     this again" a real visit would otherwise need sessionStorage or a
     motion preference to arrive at. Exposed whenever this is actually
     index.html, not gated behind reduced-motion/session checks like
     the automatic run below is — those are preferences for a real
     visit, not limits on what a developer can ask to see. */
  if (document.body.classList.contains("anim")) {
    window.__apexEntrance = {
      speed: 1,
      replay: function () {
        try {
          sessionStorage.removeItem("apex:heroIntroSeen");
        } catch (e) {}
        // Puts the hero's own fade (startHeroFx) back to its pre-run
        // state too, not just the overlay — without this, a second
        // .replay() would show the mark travel again but the hero
        // content behind it would already be sitting at opacity:1
        // from the first run, since startHeroFx() only ever runs
        // once per heroFxStarted. body.anim back on (go off) so the
        // .fx elements are actually hidden again going into it, same
        // as a real fresh load.
        heroFxStarted = false;
        document.body.classList.remove("go");
        document.body.classList.add("anim");
        runHeroEntrance({ force: true });
      },
    };
  }

  runHeroEntrance();

  /* Hero video handoff: the long "story" clip (inspection through
     finished house) plays once, then crossfades into a short looping
     clip of the finished house. Both <video> elements carry data-src,
     not src — set here rather than in markup so a phone can skip
     straight to the light loop instead of fetching the heavy story
     file it's about to discard anyway. No-ops everywhere but the
     homepage, since #bg/#bgloop only exist in the hero.

     Reduced-motion skips this entirely, poster only, no src ever
     assigned — kept from the full-bleed rebuild even though the rest
     of that rebuild didn't survive: a still-playing clip (camera
     movement, people walking) is motion regardless of panel size, so
     "static" per the brief means no video source at all, not one
     that merely holds still on screen. */
  (function () {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    var v = document.getElementById("bg"),
      lv = document.getElementById("bgloop");
    if (!v || !lv) return;

    var handed = false;
    function startLoop() {
      if (handed) return;
      handed = true;
      if (!lv.src) lv.src = lv.dataset.src;
      var p = lv.play();
      if (p && p.catch) p.catch(function () {});
      lv.classList.add("on");
    }

    // Phones: skip the long story file and run the short loop only.
    if (window.matchMedia("(max-width:640px)").matches) {
      startLoop();
      return;
    }

    lv.src = lv.dataset.src; // warm the loop so the handoff never stalls
    v.src = v.dataset.src;
    var p = v.play();
    if (p && p.catch) p.catch(function () { startLoop(); });

    v.addEventListener("timeupdate", function () {
      if (!v.duration) return;
      // begin the crossfade just before the story ends
      if (v.currentTime > v.duration - 1.1) startLoop();
    });
    v.addEventListener("ended", startLoop);
    v.addEventListener("error", startLoop);

    /* Pause whichever video is actually playing once hero scrolls
       fully offscreen — decoding a 1080p clip costs real per-frame
       work regardless of whether anyone can see it, and hero is the
       very first section, so it's offscreen for the entire rest of
       every scroll past it. Resume on return; "ended"/"error" above
       still apply normally since pause() doesn't reset currentTime. */
    if ("IntersectionObserver" in window) {
      var heroEl = document.querySelector(".hero");
      if (heroEl) {
        var videoVisibilityIo = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              var active = handed ? lv : v;
              if (entry.isIntersecting) {
                var resumeP = active.play();
                if (resumeP && resumeP.catch) resumeP.catch(function () {});
              } else {
                active.pause();
              }
            });
          },
          { threshold: 0 }
        );
        videoVisibilityIo.observe(heroEl);
      }
    }
  })();


  /* Featured Work — cinematic 3-project switcher + shared gallery
     modal. Approved reference:
     ~/Downloads/Apex_Featured_Work_Project_02_03_Claude_Kit/index.html
     Every project (01 included) is a single representative cover photo
     with category/title/description/CTA overlaid on it — Project 01
     no longer autoplays its own 5-stage sequence inline (that bespoke
     engine and its markup were removed entirely); its full photo
     sequence, in original order, lives in the gallery modal like the
     other two, opened from the one "Explore project gallery" CTA.
     Covers are deliberately NOT always photos[0]: Project 01's cover
     is its finished/aerial shot even though the gallery itself still
     starts from day one, preserving that project's real chronology
     without forcing the hero photo to be the least dramatic one. */
  (function () {
    var section = document.getElementById("recent-work");
    var art = document.getElementById("featuredWorkArt");
    var slides = Array.prototype.slice.call(document.querySelectorAll(".featured-work__slide"));
    var chooseBtns = Array.prototype.slice.call(document.querySelectorAll(".featured-work__choose"));
    var exploreBtn = document.getElementById("recentWorkExplore");
    var prevBtn = document.getElementById("featuredWorkPrev");
    var nextBtn = document.getElementById("featuredWorkNext");
    var contentEl = document.getElementById("featuredWorkContent");
    var counterEl = document.getElementById("featuredWorkCounterNum");
    var categoryEl = document.getElementById("featuredWorkCategory");
    var titleEl = document.getElementById("featuredWorkTitle");
    var copyEl = document.getElementById("featuredWorkCopy");
    var modal = document.getElementById("recentWorkModal");
    if (!section || !art || !slides.length || !chooseBtns.length || !modal) return;

    var motionOK = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Cover = the single photo shown in the big switchable art box and
    // used as this project's .featured-work__slide (data-project
    // already matches these indexes in the markup). photos = the full,
    // ORIGINAL-order sequence the gallery modal shows — independent of
    // which one is the cover.
    var PROJECTS = [
      {
        category: "Roofing",
        titleHTML: "A full replacement,<br>start to finish.",
        name: "Estate roof replacement",
        description: "Five stages on one roof — tarped, torn off, decked, and the new roof installed.",
        photos: [
          { src: "/images/work/roof_1.jpg", alt: "Full roof replacement, day one: tarps staged before tear-off begins.", caption: "Tarps down before a single shingle comes off." },
          { src: "/images/work/roof2.jpg", alt: "Early morning on site at the start of the roof replacement.", caption: "Early start." },
          { src: "/images/work/roof_3.jpg", alt: "Roof stripped down to the decking mid-replacement.", caption: "Every square foot of decking exposed. This is where rot and old damage actually show up." },
          { src: "/images/work/roof_4.jpg", alt: "New roof installed, finished shingles seen from above.", caption: "Laid back in, plane by plane." },
          { src: "/images/work/roof_5.jpg", alt: "Completed roof replacement, wide aerial view of the finished property.", caption: "Finished." }
        ]
      },
      {
        category: "Roofing",
        titleHTML: "From the decking<br>to the finish.",
        name: "Residential roof replacement",
        description: "A residential roof replacement shown through actual decking, underlayment, and finished-roof images.",
        photos: [
          { src: "/images/work/roof2/01.webp", alt: "Finished front view of residential roof replacement", caption: "Finished front view of residential roof replacement" },
          { src: "/images/work/roof2/02.webp", alt: "Roof decking visible from the front", caption: "Roof decking visible from the front" },
          { src: "/images/work/roof2/03.webp", alt: "Rear roof decking stage", caption: "Rear roof decking stage" },
          { src: "/images/work/roof2/04.webp", alt: "Garage roof decking stage", caption: "Garage roof decking stage" },
          { src: "/images/work/roof2/05.webp", alt: "Underlayment installed on front roof slopes", caption: "Underlayment installed on front roof slopes" },
          { src: "/images/work/roof2/06.webp", alt: "Underlayment installed on rear roof slopes", caption: "Underlayment installed on rear roof slopes" },
          { src: "/images/work/roof2/07.webp", alt: "Underlayment installed at garage", caption: "Underlayment installed at garage" },
          { src: "/images/work/roof2/08.webp", alt: "Finished rear roof view", caption: "Finished rear roof view" },
          { src: "/images/work/roof2/09.webp", alt: "Finished garage roof view", caption: "Finished garage roof view" }
        ]
      },
      {
        category: "Siding",
        titleHTML: "The details make<br>the difference.",
        name: "Chimney & dormer siding",
        description: "See the exterior siding work during installation and in its completed form.",
        photos: [
          { src: "/images/work/siding/01-during.webp", alt: "Chimney and dormer siding during installation", caption: "Chimney and dormer siding during installation" },
          { src: "/images/work/siding/02-after.webp", alt: "Completed chimney and dormer siding", caption: "Completed chimney and dormer siding" }
        ]
      }
    ];

    var active = 0;
    var swapTimer = 0;

    /* Gallery modal always opens on frame 0 of whichever project is
       active — but frame 0 is the ORIGINAL first photo in that
       project's own sequence, not necessarily the cover photo shown
       in the art box above (see the comment on PROJECTS), so for two
       of the three projects it's a file the browser has never
       fetched. Confirmed live: opening the gallery on the default
       project showed the main photo at naturalWidth 0 (genuinely not
       loaded yet) and 4 of 5 thumbnails still blank at that exact
       instant — a real cold-fetch delay, not a design choice to
       preserve. Warming frame 0 here (on load, for the default
       project, and again whenever a different project becomes
       active) means it's very likely already cached by the time
       Explore Project Gallery is actually clicked, with no change to
       photo order, navigation, or the gallery's own markup. */
    function preloadGalleryFirstFrame(project) {
      var first = project.photos[0];
      if (!first || !first.src) return;
      new Image().src = first.src;
    }
    preloadGalleryFirstFrame(PROJECTS[active]);

    function selectProject(i) {
      var next = ((i % PROJECTS.length) + PROJECTS.length) % PROJECTS.length;
      if (next === active) return;
      window.clearTimeout(swapTimer);
      active = next;
      var p = PROJECTS[active];
      preloadGalleryFirstFrame(p);

      slides.forEach(function (el, n) {
        el.classList.toggle("is-active", n === active);
      });
      chooseBtns.forEach(function (btn, n) {
        var selected = n === active;
        btn.classList.toggle("is-active", selected);
        btn.setAttribute("aria-selected", String(selected));
        btn.tabIndex = selected ? 0 : -1;
      });
      if (counterEl) counterEl.textContent = String(active + 1).padStart(2, "0");

      if (contentEl) contentEl.classList.add("is-transitioning");
      var finish = function () {
        if (categoryEl) {
          categoryEl.innerHTML =
            String(active + 1).padStart(2, "0") +
            " &nbsp;/&nbsp; " +
            p.category +
            " &nbsp;/&nbsp; " +
            String(p.photos.length).padStart(2, "0") +
            " photos";
        }
        if (titleEl) titleEl.innerHTML = p.titleHTML;
        if (copyEl) copyEl.textContent = p.description;
        if (contentEl) contentEl.classList.remove("is-transitioning");
      };
      if (motionOK) swapTimer = window.setTimeout(finish, 170);
      else finish();
    }

    chooseBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectProject(Number(btn.dataset.project));
      });
    });
    if (prevBtn) prevBtn.addEventListener("click", function () { selectProject(active - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { selectProject(active + 1); });

    // Swipe left/right on the photo itself steps projects, same as
    // the approved reference — ignored when the touch started on the
    // chooser strip or the explore button, so those keep their own
    // tap behavior instead of also being read as a swipe.
    var touchX = null;
    art.addEventListener(
      "touchstart",
      function (e) {
        if (e.touches.length === 1) touchX = e.touches[0].clientX;
      },
      { passive: true }
    );
    art.addEventListener(
      "touchend",
      function (e) {
        if (touchX === null || e.changedTouches.length !== 1) return;
        var delta = e.changedTouches[0].clientX - touchX;
        touchX = null;
        if (Math.abs(delta) > 70 && !e.target.closest(".featured-work__chooser, .featured-work__explore")) {
          selectProject(active + (delta < 0 ? 1 : -1));
        }
      },
      { passive: true }
    );

    document.addEventListener("keydown", function (e) {
      if (!e.target || typeof e.target.closest !== "function" || !e.target.closest(".featured-work")) return;
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      // Only when focus is on the art box's own controls (chooser/
      // prev/next) — not e.g. inside the gallery modal's own Left/
      // Right photo stepping, which is a different listener entirely.
      if (modal && modal.classList.contains("is-open")) return;
      e.preventDefault();
      selectProject(active + (e.key === "ArrowRight" ? 1 : -1));
    });

    /* Gallery modal: one shared accessible viewer for whichever
       project is currently selected. Same focus-trap/Escape/backdrop-
       click/body-scroll-lock contract as #symptom-modal above, a
       different stage layout (full-bleed photo + prev/next + thumbs,
       not a form) since it's a different kind of content. */
    // modal*-prefixed, not reusing titleEl/prevBtn/nextBtn from above:
    // this is one shared outer scope (the art-box switcher and this
    // modal used to be two separate IIFEs), and titleEl in particular
    // is read again later, asynchronously, inside selectProject()'s
    // own setTimeout callback — a bare reassignment here would have
    // silently pointed that later read at the modal's title instead
    // of the art box's.
    var dialog = modal.querySelector(".recent-work-modal-dialog");
    var labelEl = document.getElementById("rwModalLabel");
    var modalTitleEl = document.getElementById("rwModalTitle");
    var photoEl = document.getElementById("rwModalPhoto");
    var captionEl = document.getElementById("rwModalCaption");
    var thumbsEl = document.getElementById("rwModalThumbs");
    var modalPrevBtn = document.getElementById("rwModalPrev");
    var modalNextBtn = document.getElementById("rwModalNext");
    var closeEls = modal.querySelectorAll("[data-rwmodal-close]");

    var frame = 0;
    var modalOpen = false;
    var lastFocused = null;
    var closeTimer = null;

    function focusableEls() {
      return Array.prototype.filter.call(
        dialog.querySelectorAll("button, [href], [tabindex]"),
        function (el) {
          return !el.disabled && el.tabIndex !== -1 && el.offsetParent !== null;
        }
      );
    }

    function renderModal() {
      var p = PROJECTS[active];
      var photos = p.photos;
      var photo = photos[frame];
      if (labelEl) {
        labelEl.textContent =
          "Project " + String(active + 1).padStart(2, "0") + " / " + p.category.toUpperCase();
      }
      if (modalTitleEl) modalTitleEl.textContent = p.name;
      if (photoEl) {
        photoEl.src = photo.src;
        photoEl.alt = "Apex Exteriors " + p.name + ", photo " + (frame + 1) + " of " + photos.length;
      }
      if (captionEl) {
        captionEl.innerHTML =
          "<strong>" +
          String(frame + 1).padStart(2, "0") +
          " / " +
          String(photos.length).padStart(2, "0") +
          "</strong> &nbsp;&mdash;&nbsp; " +
          photo.caption;
      }
      if (thumbsEl) {
        /* No loading="lazy" here (unlike the thumbnails this same
           markup shape appears with elsewhere): this whole strip is
           injected into a dialog that was display:none a moment ago
           and is already fully in view the instant it un-hides, so
           lazy-loading has nothing to defer — it only adds the delay
           of a layout pass before the browser's intersection check
           even runs, which is what produced the blank-thumbnail flash
           reported on open. Confirmed live: 4 of 5 thumbnails still
           unloaded at the instant the modal became visible, with this
           attribute present. */
        thumbsEl.innerHTML = photos
          .map(function (ph, n) {
            return (
              '<button type="button" class="recent-work-modal-thumb' +
              (n === frame ? " is-active" : "") +
              '" data-photo="' +
              n +
              '" aria-label="View photo ' +
              (n + 1) +
              '" aria-current="' +
              (n === frame ? "true" : "false") +
              '"><img src="' +
              ph.src +
              '" alt=""></button>'
            );
          })
          .join("");
        Array.prototype.forEach.call(thumbsEl.querySelectorAll("button"), function (b) {
          b.addEventListener("click", function () {
            frame = Number(b.dataset.photo);
            renderModal();
          });
        });
      }
    }

    function stepPhoto(dir) {
      var n = PROJECTS[active].photos.length;
      frame = (frame + dir + n) % n;
      renderModal();
    }

    function onKeydown(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
        return;
      }
      if (e.key === "ArrowRight") {
        stepPhoto(1);
        return;
      }
      if (e.key === "ArrowLeft") {
        stepPhoto(-1);
        return;
      }
      if (e.key !== "Tab") return;
      var items = focusableEls();
      if (!items.length) return;
      var first = items[0],
        last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    function openModal() {
      if (closeTimer) {
        window.clearTimeout(closeTimer);
        closeTimer = null;
      }
      lastFocused = document.activeElement;
      frame = 0;
      modalOpen = true;
      renderModal();
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      // Force layout before adding .is-open so the opacity transition
      // actually runs instead of starting from the final state (same
      // reflow-then-animate need as #symptom-modal above).
      modal.offsetHeight;
      modal.classList.add("is-open");
      document.addEventListener("keydown", onKeydown);
      modal.querySelector(".recent-work-modal-close").focus();
    }

    function closeModal() {
      modalOpen = false;
      modal.classList.remove("is-open");
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKeydown);
      closeTimer = window.setTimeout(function () {
        modal.hidden = true;
        closeTimer = null;
      }, 220);
      if (lastFocused) lastFocused.focus();
    }

    exploreBtn.addEventListener("click", openModal);
    if (modalPrevBtn) modalPrevBtn.addEventListener("click", function () { stepPhoto(-1); });
    if (modalNextBtn) modalNextBtn.addEventListener("click", function () { stepPhoto(1); });
    closeEls.forEach(function (el) {
      el.addEventListener("click", closeModal);
    });
  })();

  /* Lenis (inertial smooth scroll) was tried here and removed: it
     stuttered on the user's real machine even at lerp:1 (effectively
     no smoothing at all), which meant the underlying per-frame cost
     — not the easing curve — was the problem, and native scroll that
     tracks instantly beats smooth scroll that hitches. Nav header and
     parallax went back to being the only scroll consumers, each
     independent again, same as before Lenis existed. (The symptom
     router's own scroll-linked active row, a third consumer at the
     time, was later replaced outright by the timer-based assessment
     rotation below — it isn't a scroll consumer at all any more.)
     window.__apexScroll is gone with it. */

  /* Scroll-triggered reveals — eyebrow/heading-line/photo/lede,
     sitewide. Same opt-in safety pattern as the existing .js-reveal/
     .reveal pair above (not a new one): every hiding style below is
     scoped under .js-reveal, which JS adds on init — if JS never
     runs (disabled, blocked, throws before this point), .rv-eyebrow/
     .rv-line/.rv-photo/.rv-lede render with their NORMAL, fully
     visible styles, since the hiding rule simply never matches.
     Fires once per element (observer unobserves immediately after),
     not on every re-entry. The reduced-motion CSS override (see
     styles.css) is a second, independent safety net on top of this —
     content reveals even if that override is somehow wrong, since
     the only thing it's responsible for is the ANIMATION, not the
     eventual visible state, which this observer still sets on every
     code path including the no-IntersectionObserver fallback. */
  (function () {
    /* Two categories of reveal target, not one — this is the fix for
       the bug found while wiring .rv-line, now applied consistently:

       SELF-OBSERVABLE (.rv-eyebrow, .rv-lede): their hidden state is
       just opacity+translateY, which doesn't clip the element to
       zero size, so observing them directly works fine.

       WRAPPER-OBSERVED (.rv-line-wrap -> .rv-line, .rv-photo-wrap ->
       .rv-photo): the CHILD's hidden state (translateY(105%) for
       lines, clip-path:inset(0 0 100% 0) for photos) clips it to zero
       visible area in its own box — an element can't ever report a
       nonzero IntersectionObserver ratio while its own hidden state
       makes it invisible, confirmed live on .rv-line before this fix
       existed. The WRAPPER carries none of that hiding (just
       overflow:hidden for lines, nothing at all for photos), so its
       geometry tracks scroll position normally; observe the wrapper,
       hand .is-visible to its child. */
    var rvSelf = document.querySelectorAll(".rv-eyebrow, .rv-lede");
    var rvWrapped = document.querySelectorAll(".rv-line-wrap, .rv-photo-wrap");
    if (!rvSelf.length && !rvWrapped.length) return;
    document.documentElement.classList.add("js-reveal");

    function revealWrapped(wrapEl) {
      var child = wrapEl.querySelector(".rv-line, .rv-photo");
      if (child) child.classList.add("is-visible");
    }

    if ("IntersectionObserver" in window) {
      var rvIo = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            if (entry.target.classList.contains("rv-line-wrap") || entry.target.classList.contains("rv-photo-wrap")) {
              revealWrapped(entry.target);
            } else {
              entry.target.classList.add("is-visible");
            }
            rvIo.unobserve(entry.target);
          });
        },
        { threshold: 0.15 }
      );
      rvSelf.forEach(function (el) {
        rvIo.observe(el);
      });
      rvWrapped.forEach(function (el) {
        rvIo.observe(el);
      });
    } else {
      rvSelf.forEach(function (el) {
        el.classList.add("is-visible");
      });
      rvWrapped.forEach(revealWrapped);
    }
  })();

  /* Hero headline — per-line reveal, page load only, never on scroll.
     Replaces the old per-character reveal (each letter its own
     fading/rising span) with a cinematic two-line cascade instead —
     this starts at the exact same moment (HERO_FX_DELAY, matched
     below) the hero-intro overlay finishes fading, so the headline
     animates exactly once, in sync with the Apex mark landing.

     .js-head-reveal is the opt-in gate (same pattern as .js-reveal):
     every hiding style in styles.css is scoped under it, added only
     once this has actually run. If this never runs — JS disabled,
     throws before this point, reduced motion — the h1's real markup
     (plain visible text inside .ln spans) is what renders, same as
     before this feature existed. No DOM splitting needed this time:
     the two lines are already separate .ln > span elements in
     index.html, each clipped by its own overflow:hidden .ln wrapper —
     this only ever toggles one class. */
  (function () {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    var h1 = document.querySelector(".hero h1");
    if (!h1) return;
    if (!h1.querySelectorAll(".ln > span").length) return;

    document.documentElement.classList.add("js-head-reveal");

    var SPEED = (window.__apexEntrance && window.__apexEntrance.speed) || 1;
    var HERO_FX_DELAY = 1500 * SPEED; // matches the hero-intro overlay's own fade start
    window.setTimeout(function () {
      h1.classList.add("is-visible");
    }, HERO_FX_DELAY);
  })();

})();
