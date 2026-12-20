if ("scrollRestoration" in window.history) {
  window.history.scrollRestoration = "manual";
}

const YOUTUBE_CHANNEL_IDS = [
  "UCjwNlVuvjU9ZLuenZM1mAXA"
];

const YOUTUBE_CHANNEL_NAMES = ["VIDEOPOWER 2"];
let allowProgrammaticCopy = false;

const SHARED_EXTERNAL_DRAG_LINK_SELECTOR = [
  ".main-header .logo-link[href]",
  ".main-header .main-nav a[href]",
  ".hero-static-actions .hero-static-action[href]",
  ".hero .hero-explore[href]",
  "#videos .video-card[href]",
  "#giveaways .giveaway-card--shinobu[href]",
  ".main-footer .footer-nav a[href]",
  ".main-footer .footer-social-links a[href]"
].join(", ");

document.addEventListener("DOMContentLoaded", () => {
  initMobileViewportInteractions();
  initReloadGuard();
  initPageLoader();
  initScrollReset();
  initHeaderScrollState();
  initCustomScrollbar();
  initFloatingSkinAnimations();
  initHeroEntranceSequence();
  disableContextActions();
  initSharedExternalLinkDragging();
  initShinobuGiveawayReturnState();
  initHomepagePopup();
  initHomeNavigationState();
  initHeroExploreHoldState();
  initFooterContactHoldStates();
  initVideosCarouselButtonHoldStates();
  initHamburgerMenu();
  initTouchInteractionCleanup();
  initHeroCodeCopy();
  initPromoCodeCopy();
  initMobileStaticInteractions();
  initScrollReveal();
  initSectionStageReveals();
  initHomeNews();

  let enhancementsStarted = false;
  const runDeferredEnhancements = () => {
    if (enhancementsStarted) return;
    enhancementsStarted = true;
    initNewsShowcase();
    initGiveawayCarousel();
    initGiveawaySkinTilt();
    initGiveawayButtonHover();
    initBonusClaimButtonCleanup();
    initYoutubeVideos();
    initImageWarmCache();
  };

  if (document.documentElement.dataset.sectionPage === "not-found") {
    // Defer video requests and carousel setup until a real section is opened.
    window.addEventListener("videopower:routechange", runDeferredEnhancements, { once: true });
  } else {
    window.requestAnimationFrame(runDeferredEnhancements);
  }
});

function initMobileViewportInteractions() {
  const mobileQuery = window.matchMedia("(max-width: 860px)");
  const preventMobilePinch = (event) => {
    if (!mobileQuery.matches) return;
    const isTouchEvent = typeof TouchEvent !== "undefined" && event instanceof TouchEvent;
    if (!isTouchEvent || event.touches.length > 1) {
      event.preventDefault();
    }
  };

  ["gesturestart", "gesturechange", "gestureend"].forEach((eventName) => {
    document.addEventListener(eventName, preventMobilePinch, { passive: false });
  });
  document.addEventListener("touchmove", preventMobilePinch, { passive: false });
}

function initHeroEntranceSequence() {
  const root = document.documentElement;
  const staticImages = Array.from(document.querySelectorAll(
    ".main-header img, .hero .floating-images img"
  ));
  let finishTimer = 0;
  let assetFallbackTimer = 0;
  let introDelayTimer = 0;
  let firstFrame = 0;
  let secondFrame = 0;
  let runSequence = 0;
  const clearTimers = () => {
    window.clearTimeout(finishTimer);
    window.clearTimeout(assetFallbackTimer);
    window.clearTimeout(introDelayTimer);
    window.cancelAnimationFrame(firstFrame);
    window.cancelAnimationFrame(secondFrame);
    finishTimer = 0;
    assetFallbackTimer = 0;
    introDelayTimer = 0;
    firstFrame = 0;
    secondFrame = 0;
  };
  const finish = () => {
    clearTimers();
    root.classList.remove("hero-intro-running");
    root.classList.remove("hero-intro-pending");
    root.classList.add("hero-intro-complete");
  };
  const isHomeRoute = () => !document.documentElement.dataset.sectionPage;
  const waitForImage = (image) => {
    if (image.complete) {
      return typeof image.decode === "function"
        ? image.decode().catch(() => {})
        : Promise.resolve();
    }

    return new Promise((resolve) => {
      image.addEventListener("load", resolve, { once: true });
      image.addEventListener("error", resolve, { once: true });
    });
  };
  const assetsReady = Promise.allSettled(staticImages.map(waitForImage));
  const start = () => {
    const activeRun = ++runSequence;
    clearTimers();
    root.classList.remove("hero-intro-complete", "hero-intro-running");
    root.classList.add("hero-intro-pending");

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      firstFrame = window.requestAnimationFrame(() => {
        if (activeRun === runSequence && isHomeRoute()) finish();
      });
      return;
    }

    const fallbackReady = new Promise((resolve) => {
      assetFallbackTimer = window.setTimeout(resolve, 2500);
    });

    Promise.race([assetsReady, fallbackReady]).then(() => {
      if (activeRun !== runSequence || !isHomeRoute()) return;
      window.clearTimeout(assetFallbackTimer);
      assetFallbackTimer = 0;
      introDelayTimer = window.setTimeout(() => {
        firstFrame = window.requestAnimationFrame(() => {
          secondFrame = window.requestAnimationFrame(() => {
            if (activeRun !== runSequence || !isHomeRoute()) return;
            root.classList.add("hero-intro-running");
            finishTimer = window.setTimeout(() => {
              if (activeRun === runSequence) finish();
            }, 1000);
          });
        });
      }, 300);
    });
  };

  const stop = () => {
    runSequence += 1;
    clearTimers();
    root.classList.remove("hero-intro-pending", "hero-intro-running");
    root.classList.add("hero-intro-complete");
  };

  window.addEventListener("videopower:routechange", (event) => {
    if (event.detail?.target === "home") start();
    else stop();
  });

  if (isHomeRoute() && root.classList.contains("hero-intro-pending")) start();
  else stop();
}

function initFloatingSkinAnimations() {
  const hero = document.querySelector(".hero");
  const images = Array.from(document.querySelectorAll(".hero .floating-images img"));
  images.forEach((image) => {
    const startAnimation = () => {
      window.requestAnimationFrame(() => {
        image.classList.add("is-floating-animated");
      });
    };

    if (image.complete) {
      if (typeof image.decode === "function") {
        image.decode().catch(() => {}).then(startAnimation);
      } else {
        startAnimation();
      }
      return;
    }

    image.addEventListener("load", startAnimation, { once: true });
    image.addEventListener("error", startAnimation, { once: true });
  });

  let previousRoute = document.documentElement.dataset.sectionPage || "home";
  window.addEventListener("videopower:routechange", (event) => {
    const nextRoute = event.detail?.target || "home";
    if (nextRoute !== "home") {
      previousRoute = nextRoute;
      return;
    }
    if (previousRoute === "home") return;
    previousRoute = "home";

    images.forEach((image) => image.classList.remove("is-floating-animated"));
    void hero?.offsetWidth;
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
      if (document.documentElement.dataset.sectionPage) return;
      images.forEach((image) => image.classList.add("is-floating-animated"));
    }));
  });
}


function initFooterContactHoldStates() {
  const links = Array.from(document.querySelectorAll(
    ".main-footer .footer-social-links a[href], .main-footer .footer-partnership-email[href]"
  ));
  if (!links.length) return;

  const mobile = window.matchMedia("(max-width: 860px)");
  const savedInlineColors = new WeakMap();
  const clearHeldLinks = (event) => {
    links.forEach((link) => {
      if (!link.hasAttribute("data-pointer-held")) return;
      if (event?.pointerId != null && link.dataset.pointerHeld !== String(event.pointerId)) return;
      delete link.dataset.pointerHeld;
      link.classList.remove("is-link-dragging");
      const saved = savedInlineColors.get(link) || [];
      saved.forEach(({ element, color, fill }) => {
        if (color.value) element.style.setProperty("color", color.value, color.priority);
        else element.style.removeProperty("color");
        if (fill.value) element.style.setProperty("-webkit-text-fill-color", fill.value, fill.priority);
        else element.style.removeProperty("-webkit-text-fill-color");
      });
      savedInlineColors.delete(link);
    });
  };

  links.forEach((link) => {
    const social = link.classList.contains("footer-social-link");
    if (social) {
      // Touch capture can keep sending moves to the link outside its bounds.
      link.addEventListener("pointermove", (event) => {
        if (!mobile.matches || link.dataset.pointerHeld !== String(event.pointerId)) return;
        if (!link.contains(document.elementFromPoint(event.clientX, event.clientY))) clearHeldLinks(event);
      }, { passive: true });
      link.addEventListener("pointerleave", (event) => {
        if (mobile.matches) clearHeldLinks(event);
      });
      link.addEventListener("click", () => clearHeldLinks());
    }
    link.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || event.isPrimary === false) return;
      link.dataset.pointerHeld = String(event.pointerId);
      // On mobile the marker alone controls both the link and its label.
      if (social && mobile.matches) return;
      link.classList.add("is-link-dragging");
      const heldColor = link.classList.contains("footer-partnership-email") ? "var(--ice-pressed, #cc8600)" : "var(--ice, #ffa800)";
      const elements = [link, ...link.querySelectorAll("*")];
      savedInlineColors.set(link, elements.map((element) => {
        const style = element.style;
        const saved = {
          element,
          color: { value: style.getPropertyValue("color"), priority: style.getPropertyPriority("color") },
          fill: { value: style.getPropertyValue("-webkit-text-fill-color"), priority: style.getPropertyPriority("-webkit-text-fill-color") }
        };
        style.setProperty("color", heldColor, "important");
        style.setProperty("-webkit-text-fill-color", heldColor, "important");
        return saved;
      }));
    });
  });

  ["pointerup", "pointercancel", "lostpointercapture", "dragend", "drop"].forEach((eventName) => {
    document.addEventListener(eventName, clearHeldLinks, true);
  });
  window.addEventListener("pagehide", clearHeldLinks);
  window.addEventListener("pageshow", clearHeldLinks);
  window.addEventListener("scroll", () => {
    if (mobile.matches) clearHeldLinks();
  }, { passive: true });
  window.addEventListener("blur", clearHeldLinks);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearHeldLinks();
  });
}

function initHeroExploreHoldState() {
  const link = document.querySelector(".hero .hero-explore[href]");
  if (!link) return;

  const mobile = window.matchMedia("(max-width: 860px)");
  const clearHeld = (event, released) => {
    if (!link.hasAttribute("data-explore-pointer-held")) return;
    const pointerId = Number(link.dataset.explorePointerHeld);
    if (Number.isFinite(event?.pointerId) && pointerId !== event.pointerId) return;
    delete link.dataset.explorePointerHeld;
    link.classList.remove("is-explore-holding");
    link.classList.toggle("is-explore-released", Boolean(released));
  };

  link.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || event.isPrimary === false) return;
    link.dataset.explorePointerHeld = String(event.pointerId);
    link.classList.remove("is-explore-released");
    link.classList.add("is-explore-holding");
  });
  link.addEventListener("pointerenter", () => {
    link.classList.remove("is-explore-released");
  });
  link.addEventListener("pointerleave", (event) => {
    if (mobile.matches) clearHeld(event, false);
    if (!link.hasAttribute("data-explore-pointer-held")) link.classList.remove("is-explore-released");
  });
  // Touch capture can keep delivering moves to the link outside its bounds.
  link.addEventListener("pointermove", (event) => {
    if (!mobile.matches || link.dataset.explorePointerHeld !== String(event.pointerId)) return;
    if (!link.contains(document.elementFromPoint(event.clientX, event.clientY))) {
      clearHeld(event, false);
    }
  }, { passive: true });

  ["pointerup", "pointercancel", "lostpointercapture", "dragend", "drop"].forEach((eventName) => {
    document.addEventListener(eventName, (event) => clearHeld(event, eventName === "pointerup"), true);
  });
  window.addEventListener("pagehide", () => clearHeld(null, false));
  window.addEventListener("blur", () => clearHeld(null, false));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearHeld(null, false);
  });
}



function initVideosCarouselButtonHoldStates() {
  const buttons = Array.from(document.querySelectorAll(
    "#videos .videos-carousel-arrow:not(:disabled)"
  ));
  if (!buttons.length) return;

  const savedStyles = new WeakMap();
  const clearHeldButtons = () => {
    buttons.forEach((button) => {
      if (!button.hasAttribute("data-pointer-held")) return;
      delete button.dataset.pointerHeld;
      button.classList.remove("is-button-held");
      const saved = savedStyles.get(button);
      if (saved) {
        ["background", "color"].forEach((property) => {
          const old = saved[property];
          if (old.value) button.style.setProperty(property, old.value, old.priority);
          else button.style.removeProperty(property);
        });
      }
      savedStyles.delete(button);
    });
  };

  buttons.forEach((button) => {
    button.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || event.isPrimary === false || button.disabled) return;
      button.dataset.pointerHeld = String(event.pointerId);
      button.classList.add("is-button-held");
      const style = button.style;
      savedStyles.set(button, Object.fromEntries(["background", "color"].map((property) => [property, {
        value: style.getPropertyValue(property),
        priority: style.getPropertyPriority(property)
      }])));
      style.setProperty("background", "var(--ice, #ffb000)", "important");
      style.setProperty("color", "#151518", "important");
    });
  });

  ["pointerup", "pointercancel", "dragend", "drop"].forEach((eventName) => {
    document.addEventListener(eventName, clearHeldButtons, true);
  });
  window.addEventListener("blur", clearHeldButtons);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearHeldButtons();
  });
}

function initHomeNavigationState() {
  const routeTargets = {
    "/": "home",
    "/news": "news",
    "/bonuses": "bonuses",
    "/videos": "videos",
    "/giveaways": "giveaways",
  };
  const targetRoutes = {
    home: "/",
    news: "/news",
    bonuses: "/bonuses",
    videos: "/videos",
    giveaways: "/giveaways",
  };
  const navigationLinks = Array.from(document.querySelectorAll([
    ".main-header .logo-link[href]",
    ".main-nav > a[href]",
    ".hero-static-actions .hero-static-action[data-section-target]",
    ".hero .hero-explore[data-section-target]",
    ".footer-logo-link[href]",
    "[data-home-route-link][href]"
  ].join(", ")));
  const stateLinks = Array.from(document.querySelectorAll(".main-nav > a[href]"));
  const footerStateLinks = Array.from(document.querySelectorAll(
    ".main-footer .footer-nav-link[href][data-section-target]"
  ));
  if (!navigationLinks.length) return;

  const pressLinks = [...stateLinks, ...document.querySelectorAll(
    ".main-footer .footer-nav-link[href]"
  )];
  pressLinks.forEach((link) => {
    const footer = !stateLinks.includes(link);
    link.classList.remove("is-link-dragging", "is-link-dragged", "is-link-drag-settled");
    delete link.dataset.pointerHeld;
    link.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      link.classList.remove("is-link-drag-settled");
    });

    // Touch capture can keep the event target on the link after the finger moves off.
    link.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "touch" || link.dataset.pointerHeld !== String(event.pointerId)) return;
      if (!link.contains(document.elementFromPoint(event.clientX, event.clientY))) {
        clearHeldNavigationLinks(event);
      }
    }, { passive: true });
    link.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "touch") clearHeldNavigationLinks(event);
      link.classList.remove("is-link-drag-settled");
      link.style.removeProperty("color");
      link.style.removeProperty("-webkit-text-fill-color");
    });
    link.addEventListener("pointerdown", (event) => {
      // Mouse feedback follows hover, without a separate press or release color.
      if (footer && (event.pointerType !== "touch" || window.innerWidth > 860)) return;
      if (event.pointerType === "mouse") {
        if (event.button !== 0) event.preventDefault();
        return;
      }
      if (event.button !== 0 || event.isPrimary === false || link.getAttribute("aria-disabled") === "true") return;
      link.classList.remove("is-link-drag-settled");
      link.dataset.pointerHeld = String(event.pointerId);
      link.classList.add("is-link-dragging");
    });
  });

  const clearHeldNavigationLinks = (event) => {
    pressLinks.forEach((link) => {
      if (!link.hasAttribute("data-pointer-held")) return;
      const pointerId = Number(link.dataset.pointerHeld);
      if (Number.isFinite(event?.pointerId) && pointerId !== event.pointerId) return;
      delete link.dataset.pointerHeld;
      link.classList.remove("is-link-dragging", "is-link-dragged", "is-link-drag-settled");
      if (event?.type === "pointerup") link.classList.add("is-link-drag-settled");
      link.style.removeProperty("color");
      link.style.removeProperty("-webkit-text-fill-color");
    });
  };
  ["pointerup", "pointercancel", "lostpointercapture", "dragend", "drop"].forEach((eventName) => {
    document.addEventListener(eventName, clearHeldNavigationLinks, true);
  });
  window.addEventListener("pagehide", clearHeldNavigationLinks);
  window.addEventListener("scroll", clearHeldNavigationLinks, { passive: true });
  window.addEventListener("blur", clearHeldNavigationLinks);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearHeldNavigationLinks();
  });

  const historyWindow = window;
  // GitHub Pages serves the 404 shell at the original address. Back must
  // restore that exact URL, including unknown paths nested under /news/.
  const missingPath = document.documentElement.dataset.sectionPage === "not-found"
    ? window.location.pathname : null;

  const header = document.querySelector(".main-header");
  const trackedSections = ["bonuses", "videos", "giveaways"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  let navigationScrollSequence = 0;
  let navigationScrollFrame = 0;

  const normalizePathname = (pathname) => {
    const normalized = String(pathname || "/").toLowerCase().replace(/\/index\.html$/, "/").replace(/\/+$/, "");
    return normalized || "/";
  };

  const getRouteTarget = () => {
    try {
      if (historyWindow.location.pathname === missingPath) return "not-found";
      const path = normalizePathname(historyWindow.location.pathname);
      return path.startsWith("/news/") ? "news" : routeTargets[path] || "";
    } catch {
      return routeTargets[normalizePathname(window.location.pathname)] || "";
    }
  };

  const getLocationTarget = () => {
    const routeTarget = getRouteTarget();
    if (routeTarget) return routeTarget;

    const hashTarget = window.location.hash.replace(/^#/, "");
    if (trackedSections.some((section) => section.id === hashTarget)) return hashTarget;
    return "home";
  };

  const setRouteView = (target, { resetScroll = true } = {}) => {
    ++navigationScrollSequence;
    window.cancelAnimationFrame(navigationScrollFrame);
    document.documentElement.classList.remove("is-programmatic-scrolling");
    const sectionPage = ["news", "bonuses", "videos", "giveaways", "not-found"].includes(target) ? target : "";
    if (sectionPage) {
      document.documentElement.dataset.sectionPage = sectionPage;
    } else {
      delete document.documentElement.dataset.sectionPage;
    }

    if (resetScroll) window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    if (target !== "not-found") document.title = target === "home" ? "VideoPowerCodes" : target[0].toUpperCase() + target.slice(1) + " | VideoPowerCodes";
    window.dispatchEvent(new CustomEvent("videopower:routechange", { detail: { target } }));
    syncActiveState();
  };

  const getLinkTarget = (link) => {
    const explicitTarget = link.dataset.sectionTarget || "";
    if (explicitTarget) return explicitTarget;

    try {
      const destination = new URL(link.getAttribute("href") || "", historyWindow.location.href);
      if (destination.origin !== historyWindow.location.origin) return "";
      return routeTargets[normalizePathname(destination.pathname)] || "";
    } catch {
      return "";
    }
  };

  const getVisibleTarget = () => {
    const dedicatedPageTarget = document.documentElement.dataset.sectionPage || "";
    if (dedicatedPageTarget) return dedicatedPageTarget;

    const probeY = (header?.offsetHeight || 0) + Math.min(window.innerHeight * 0.22, 160);
    let activeTarget = "home";

    trackedSections.forEach((section) => {
      if (window.getComputedStyle(section).display === "none") return;
      if (section.getBoundingClientRect().top <= probeY) activeTarget = section.id;
    });

    return activeTarget;
  };

  const scrollToSection = (targetId) => {
    const scrollSequence = ++navigationScrollSequence;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;
    const startTop = window.scrollY || window.pageYOffset || 0;
    const startedAt = window.performance.now();
    const duration = 920;

    window.cancelAnimationFrame(navigationScrollFrame);

    const animateTo = (getTargetTop) => {
      if (reduceMotion) {
        root.classList.remove("is-programmatic-scrolling");
        window.scrollTo({ top: getTargetTop(), left: 0, behavior: "auto" });
        return;
      }

      root.classList.add("is-programmatic-scrolling");
      const step = (now) => {
        if (scrollSequence !== navigationScrollSequence) return;
        const progress = Math.min(1, (now - startedAt) / duration);
        const eased = 1 - Math.pow(1 - progress, 4);
        const targetTop = getTargetTop();
        window.scrollTo({
          top: startTop + ((targetTop - startTop) * eased),
          left: 0,
          behavior: "auto"
        });

        if (progress < 1) {
          navigationScrollFrame = window.requestAnimationFrame(step);
        } else {
          navigationScrollFrame = 0;
          root.classList.remove("is-programmatic-scrolling");
          window.scrollTo({ top: getTargetTop(), left: 0, behavior: "auto" });
        }
      };

      navigationScrollFrame = window.requestAnimationFrame(step);
    };

    if (targetId === "home") {
      animateTo(() => 0);
      return;
    }

    const section = document.getElementById(targetId);
    if (!section) return;

    const desktopReference = {
      bonuses: { selector: ".bonuses-reveal-title", gap: 40 },
      videos: { selector: ".videos-heading-row", gap: 71 },
      giveaways: { selector: ".giveaways-heading-row", gap: 10 }
    }[targetId];
    const mobileReference = {
      bonuses: { selector: ".bonuses-reveal-title", gap: 24 },
      // On phones, preserve the breathing room above Latest Videos shown in
      // the reference: the heading starts below the fixed header, not against it.
      videos: { selector: ".videos-heading-row", gap: 110 },
      giveaways: { selector: ".giveaways-heading-row", gap: 24 }
    }[targetId];
    const useDesktopReference = window.matchMedia("(min-width: 861px)").matches;
    const sectionReference = useDesktopReference ? desktopReference : mobileReference;
    const referenceElement = sectionReference
      ? document.querySelector(sectionReference.selector)
      : section;
    const referenceGap = sectionReference
      ? sectionReference.gap
      : 0;
    const activeReference = referenceElement || section;
    const getTargetTop = () => {
      const headerHeight = header?.getBoundingClientRect().height || 0;
      const currentScrollTop = window.scrollY || window.pageYOffset || 0;
      const referenceDocumentTop = currentScrollTop + activeReference.getBoundingClientRect().top;
      return Math.max(
        0,
        referenceDocumentTop - headerHeight - referenceGap
      );
    };

    animateTo(getTargetTop);

    // Re-measure the Videos anchor after the page layout settles on mobile.
    if (targetId === "videos" && !useDesktopReference) {
      const settleMobileVideosAnchor = () => {
        if (scrollSequence !== navigationScrollSequence) return;
        root.classList.remove("is-programmatic-scrolling");
        window.scrollTo({ top: getTargetTop(), left: 0, behavior: "auto" });
      };

      window.setTimeout(settleMobileVideosAnchor, 1150);
      window.setTimeout(settleMobileVideosAnchor, 1650);

    }

  };

  const syncActiveState = () => {
    const activeTarget = getVisibleTarget();
    const currentRouteTarget = getRouteTarget() === "news" && normalizePathname(historyWindow.location.pathname) !== "/news"
      ? "article" : getRouteTarget();

    stateLinks.forEach((link) => {
      const linkTarget = getLinkTarget(link);
      const shouldBeActive = Boolean(linkTarget) && linkTarget === activeTarget;
      const isCurrentRoute = Boolean(linkTarget) && linkTarget === currentRouteTarget;

      link.classList.toggle("is-active", shouldBeActive);
      if (shouldBeActive) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }

      if (isCurrentRoute) {
        link.setAttribute("aria-disabled", "true");
        link.tabIndex = -1;
        link.classList.add("is-current-route");
        link.classList.remove("is-link-dragging", "is-link-dragged", "is-link-drag-settled");
        delete link.dataset.pointerHeld;
      } else {
        link.removeAttribute("aria-disabled");
        link.removeAttribute("tabindex");
        link.classList.remove("is-current-route");
      }
    });

    footerStateLinks.forEach((link) => {
      const isCurrentRoute = getLinkTarget(link) === currentRouteTarget;
      if (isCurrentRoute) {
        link.setAttribute("aria-disabled", "true");
        link.setAttribute("tabindex", "-1");
        link.classList.add("is-current-route");
      } else {
        link.removeAttribute("aria-disabled");
        link.removeAttribute("tabindex");
        link.classList.remove("is-current-route");
      }
    });

  };

  navigationLinks.forEach((link) => {
    const target = getLinkTarget(link);
    if (!target) return;

    link.addEventListener("click", (event) => {
      if (
        event.defaultPrevented
        || event.button !== 0
        || event.metaKey
        || event.ctrlKey
        || event.shiftKey
        || event.altKey
      ) {
        return;
      }

      event.preventDefault();
      if (link.getAttribute("aria-disabled") === "true" || link.classList.contains("is-current-route")) {
        syncActiveState();
        return;
      }
      const dedicatedPageTarget = document.documentElement.dataset.sectionPage || "";
      if (dedicatedPageTarget === target && target !== "news") {
        syncActiveState();
        return;
      }
      const historyUrl = targetRoutes[target];
      if (historyUrl && (dedicatedPageTarget === "not-found" || normalizePathname(historyWindow.location.pathname) !== historyUrl)) {
        historyWindow.history.pushState({ videopowerNavigation: true }, "", historyUrl === "/" ? "/" : historyUrl + "/");
        setRouteView(target);
        return;
      }

      scrollToSection(target);
      syncActiveState();
    });
  });

  // News articles share the same shell and history as the section links.
  document.getElementById("vp-news")?.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-story]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const url = new URL(link.href);
    if (url.origin !== historyWindow.location.origin || !/^\/news(?:\/[a-z0-9-]+)?\/?$/.test(url.pathname)) return;
    event.preventDefault();
    if (historyWindow.location.pathname === url.pathname) return;
    historyWindow.history.pushState({ videopowerNavigation: true }, "", url.pathname);
    setRouteView("news");
  });

  let activeFrame = 0;
  const requestActiveSync = () => {
    if (activeFrame) return;
    activeFrame = window.requestAnimationFrame(() => {
      activeFrame = 0;
      syncActiveState();
    });
  };

  const syncHistoryLocation = () => {
    const target = getLocationTarget() || "home";
    const routeTarget = getRouteTarget();
    const expectedSectionPage = routeTarget && routeTarget !== "home" ? routeTarget : "";
    const pageChanged = document.documentElement.dataset.sectionPage !== expectedSectionPage;

    if (pageChanged || target === "news") setRouteView(routeTarget || "home");
    if (target !== "home" && routeTarget === "home") {
      scrollToSection(target);
    }
  };

  syncActiveState();
  if (window.__videopowerRestoreScrollOnLoad !== true && !document.documentElement.dataset.sectionPage) {
    const initialLocationTarget = getLocationTarget();
    const initialScrollSequence = navigationScrollSequence;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (navigationScrollSequence !== initialScrollSequence) return;
        scrollToSection(initialLocationTarget || "home");
      });
    });
  }
  window.addEventListener("scroll", requestActiveSync, { passive: true });
  window.addEventListener("resize", requestActiveSync);
  window.addEventListener("hashchange", syncHistoryLocation);
  historyWindow.addEventListener("popstate", syncHistoryLocation);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) syncHistoryLocation();
    else requestActiveSync();
  });
}

function initHeroCodeCopy() {
  const buttons = document.querySelectorAll("[data-copy-code]");

  buttons.forEach((button) => {
    if (!(button instanceof HTMLElement)) return;

    const code = String(button.dataset.copyCode || "").trim();
    if (!code) return;

    let resetTimer = 0;
    const newsCopy = button.hasAttribute("data-news-copy");
    const copyStatus = newsCopy ? button.parentElement.querySelector("[data-news-copy-status]") : null;

    const fallbackCopy = () => {
      const scrollX = window.scrollX;
      const scrollY = window.scrollY;
      const focused = document.activeElement;
      const helper = document.createElement("textarea");
      helper.value = code;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.top = "0";
      helper.style.left = "0";
      helper.style.opacity = "0";
      helper.style.pointerEvents = "none";
      helper.style.fontSize = "16px";
      document.body.appendChild(helper);
      helper.focus({ preventScroll: true });
      helper.select();

      let copied = false;
      try {
        allowProgrammaticCopy = true;
        copied = document.execCommand("copy");
      } catch (error) {
        copied = false;
      } finally {
        allowProgrammaticCopy = false;
      }

      helper.remove();
      if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
      window.scrollTo({ left: scrollX, top: scrollY, behavior: "instant" });
      return copied;
    };

    const copyCode = async () => {
      // Keep a synchronous copy attempt inside the original click gesture.
      // This is the most reliable path when the homepage is rendered in an iframe.
      if (fallbackCopy()) return true;

      if (!navigator.clipboard?.writeText) return false;

      try {
        await navigator.clipboard.writeText(code);
        return true;
      } catch (error) {
        return fallbackCopy();
      }
    };

    const triggerCopy = async () => {
      if (button.classList.contains("is-copied")) return;

      if (!(await copyCode())) {
        if (copyStatus) copyStatus.textContent = "Could not copy the code.";
        return;
      }

      window.clearTimeout(resetTimer);
      if (!newsCopy) button.textContent = "Copied!";
      if (copyStatus) copyStatus.textContent = `Code ${code} copied`;
      button.classList.add("is-copied");
      button.setAttribute("aria-label", `Code ${code} copied`);

      resetTimer = window.setTimeout(() => {
        if (!newsCopy) button.textContent = code;
        if (copyStatus) copyStatus.textContent = "";
        button.classList.remove("is-copied");
        button.setAttribute("aria-label", `Copy code ${code}`);
        if (!newsCopy) button.blur();
      }, 1500);
    };

    button.addEventListener("click", triggerCopy);
    button.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      void triggerCopy();
    });
  });
}

function initHeroGiveawaysClickFeedback() {
  const buttons = ["giveaways-button", "partners-button"]
    .map((buttonId) => document.getElementById(buttonId))
    .filter((button) => button instanceof HTMLAnchorElement);

  const resetAllFeedback = () => {
    buttons.forEach((button) => {
      button.classList.remove("is-click-confirmed", "is-touch-pressed", "is-button-hovered");
      if (button.dataset.awaitingReturn === "true") {
        button.classList.add("is-return-clean");
        delete button.dataset.awaitingReturn;
      }
      button.blur();
    });
  };

  buttons.forEach((button) => {
    let feedbackTimer = 0;

    const clearFeedback = () => {
      window.clearTimeout(feedbackTimer);
      feedbackTimer = 0;
      button.classList.remove("is-click-confirmed");
    };

    const playFeedback = () => {
      clearFeedback();
      void button.offsetWidth;
      button.dataset.awaitingReturn = "true";
      button.classList.add("is-click-confirmed");
      feedbackTimer = window.setTimeout(() => {
        button.classList.remove("is-click-confirmed");
        feedbackTimer = 0;
      }, 140);
    };

    button.addEventListener("pointerdown", clearFeedback);
    button.addEventListener("pointercancel", clearFeedback);
    button.addEventListener("dragstart", clearFeedback);
    button.addEventListener("pointerleave", () => {
      button.classList.remove("is-return-clean");
    });
    button.addEventListener("click", playFeedback);
  });

  window.addEventListener("pageshow", resetAllFeedback);
  window.addEventListener("focus", resetAllFeedback);
  window.addEventListener("hashchange", resetAllFeedback);
  window.addEventListener("popstate", resetAllFeedback);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) resetAllFeedback();
  });
}

function initReloadGuard() {
  const LOCK_KEY = "videopowerReloadLockedUntil";
  const RELOAD_LOCK_MS = 5200;

  const now = () => Date.now();
  const getLockedUntil = () => Number(window.sessionStorage.getItem(LOCK_KEY) || 0);
  const isLocked = () => getLockedUntil() > now();
  let allowCurrentReload = false;
  const lockReload = () => {
    window.sessionStorage.setItem(LOCK_KEY, String(now() + RELOAD_LOCK_MS));
  };
  const unlockReload = () => {
    window.sessionStorage.removeItem(LOCK_KEY);
  };

  window.__videopowerUnlockReload = unlockReload;

  document.addEventListener("keydown", (event) => {
    const isReloadShortcut =
      event.key === "F5" ||
      ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "r");

    if (!isReloadShortcut) return;

    if (isLocked()) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    lockReload();
    allowCurrentReload = true;
  }, { capture: true });

  window.addEventListener("beforeunload", (event) => {
    if (allowCurrentReload) {
      allowCurrentReload = false;
      return undefined;
    }

    if (isLocked()) {
      event.preventDefault();
      event.returnValue = "";
      return "";
    }

    lockReload();
    return undefined;
  });
}

function initScrollReset() {
  const storagePrefix = "videopower-scroll:";
  const mobileQuery = window.matchMedia("(max-width: 860px)");

  const getPageWindow = () => {
    try {
      if (window.parent !== window && window.parent.location.origin === window.location.origin) {
        return window.parent;
      }
    } catch {
      // Cross-origin embedding falls back to the current window.
    }
    return window;
  };
  const pageWindow = getPageWindow();

  const getPageLocationKey = () => {
    try {
      return `${storagePrefix}${pageWindow.location.pathname}${pageWindow.location.search}`;
    } catch {
      return `${storagePrefix}${window.location.pathname}${window.location.search}`;
    }
  };

  const getNavigationTypes = () => {
    const navigationTypes = new Set();
    [pageWindow, window].forEach((candidateWindow) => {
      try {
        const entry = candidateWindow.performance.getEntriesByType("navigation")[0];
        if (entry?.type) navigationTypes.add(entry.type);
        if (candidateWindow.performance.navigation?.type === 1) {
          navigationTypes.add("reload");
        }
      } catch {
        // A blocked parent frame does not prevent the local reload check.
      }
    });
    return navigationTypes;
  };

  const readSavedScrollTop = () => {
    try {
      const storedScrollTop = window.sessionStorage.getItem(getPageLocationKey());
      if (storedScrollTop === null) return null;

      const savedScrollTop = Number(storedScrollTop);
      return Number.isFinite(savedScrollTop) ? Math.max(0, savedScrollTop) : null;
    } catch {
      return null;
    }
  };

  const saveScrollTop = () => {
    try {
      const scrollTop = window.scrollY || window.pageYOffset || 0;
      window.sessionStorage.setItem(getPageLocationKey(), String(scrollTop));
    } catch {
      // Scroll restoration remains optional when storage is unavailable.
    }
  };

  const savedScrollTop = readSavedScrollTop();
  const isReloadNavigation = getNavigationTypes().has("reload");
  const shouldRestoreSavedScroll = savedScrollTop !== null
    && (isReloadNavigation || mobileQuery.matches);
  window.__videopowerRestoreScrollOnLoad = shouldRestoreSavedScroll;
  let restorationCancelled = false;
  const restorationTimers = [];

  const restoreSavedScroll = () => {
    if (restorationCancelled || savedScrollTop === null) return;
    const scrollHeight = Math.max(
      document.documentElement.scrollHeight,
      document.body?.scrollHeight || 0
    );
    const maxScrollTop = Math.max(0, scrollHeight - window.innerHeight);
    window.scrollTo({
      top: Math.min(savedScrollTop, maxScrollTop),
      left: 0,
      behavior: "auto"
    });
  };

  const cancelStabilizedRestoration = () => {
    restorationCancelled = true;
    restorationTimers.forEach((timer) => window.clearTimeout(timer));
    restorationTimers.length = 0;
  };

  if (shouldRestoreSavedScroll) {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(restoreSavedScroll);
    });
    window.addEventListener("load", restoreSavedScroll, { once: true });
    document.addEventListener("videopower:loader-hidden", restoreSavedScroll, { once: true });

    if (mobileQuery.matches) {
      [90, 240, 520, 900, 1400].forEach((delay) => {
        restorationTimers.push(window.setTimeout(restoreSavedScroll, delay));
      });
      ["pointerdown", "touchstart", "wheel", "keydown"].forEach((eventName) => {
        window.addEventListener(eventName, cancelStabilizedRestoration, {
          capture: true,
          once: true,
          passive: eventName !== "keydown"
        });
      });
    }
  } else {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }

  let saveFrame = 0;
  const scheduleSave = () => {
    if (saveFrame) return;
    saveFrame = window.requestAnimationFrame(() => {
      saveFrame = 0;
      saveScrollTop();
    });
  };

  window.addEventListener("scroll", scheduleSave, { passive: true });
  window.addEventListener("pagehide", saveScrollTop);
  window.addEventListener("beforeunload", saveScrollTop);
}

function initHeaderScrollState() {
  const root = document.documentElement;
  let updateFrame = 0;

  const sync = () => {
    updateFrame = 0;
    const scrollTop = window.scrollY || window.pageYOffset || 0;
    root.classList.toggle("is-header-scrolled", scrollTop > 4);
  };

  const scheduleSync = () => {
    if (updateFrame) return;
    updateFrame = window.requestAnimationFrame(sync);
  };

  sync();
  window.addEventListener("scroll", scheduleSync, { passive: true });
  window.addEventListener("resize", scheduleSync, { passive: true });
  window.addEventListener("pageshow", scheduleSync);
  window.addEventListener("load", scheduleSync, { once: true });
}

function initCustomScrollbar() {
  const existingTrack = document.querySelector(".vp-scrollbar");
  const track = existingTrack instanceof HTMLElement
    ? existingTrack
    : document.createElement("div");
  const existingThumb = track.querySelector(".vp-scrollbar__thumb");
  const thumb = existingThumb instanceof HTMLElement
    ? existingThumb
    : document.createElement("div");

  if (track.dataset.scrollbarReady === "true") return;

  let isDragging = false;
  let dragPointerOffset = 0;
  let dragCaptureTarget = null;
  let dragPointerId = null;
  let updateFrame = 0;
  let mobileHideTimer = 0;
  const mobileQuery = window.matchMedia("(max-width: 860px)");

  track.className = "vp-scrollbar";
  track.setAttribute("aria-hidden", "true");
  thumb.className = "vp-scrollbar__thumb";
  if (!track.contains(thumb)) track.appendChild(thumb);
  if (!track.isConnected) document.body.appendChild(track);
  track.dataset.scrollbarReady = "true";
  document.documentElement.classList.add("has-custom-scrollbar");

  const getMetrics = () => {
    const root = document.documentElement;
    const viewportHeight = window.innerHeight;
    const scrollHeight = Math.max(viewportHeight, root.scrollHeight, document.body.scrollHeight);
    const maxScrollTop = Math.max(0, scrollHeight - viewportHeight);
    const trackHeight = track.clientHeight || viewportHeight;
    const trackInset = 0;
    const usableTrackHeight = Math.max(0, trackHeight - (trackInset * 2));
    const thumbHeight = Math.min(
      usableTrackHeight,
      Math.max(140, usableTrackHeight * (viewportHeight / scrollHeight))
    );
    const maxThumbTop = Math.max(0, usableTrackHeight - thumbHeight);

    return { maxScrollTop, thumbHeight, maxThumbTop, trackInset };
  };

  const update = () => {
    updateFrame = 0;
    const { maxScrollTop, thumbHeight, maxThumbTop, trackInset } = getMetrics();
    const scrollTop = Math.min(maxScrollTop, Math.max(0, window.scrollY || document.documentElement.scrollTop || 0));
    const thumbTop = trackInset + (maxScrollTop > 0 ? (scrollTop / maxScrollTop) * maxThumbTop : 0);

    track.classList.toggle("is-hidden", maxScrollTop <= 0);
    thumb.style.height = `${thumbHeight}px`;
    thumb.style.transform = `translate3d(0, ${thumbTop}px, 0)`;
  };

  const scheduleUpdate = () => {
    if (updateFrame) return;
    updateFrame = window.requestAnimationFrame(update);
  };

  const revealMobileScrollbar = () => {
    if (!mobileQuery.matches) return;
    if (document.querySelector(".main-nav.show")) return;
    track.classList.add("is-scroll-active");
    window.clearTimeout(mobileHideTimer);
    // Mobile rail remains visible; the menu state controls its visibility.
  };

  const setScrollTop = (top) => {
    const { maxScrollTop } = getMetrics();
    const scrollingElement = document.scrollingElement || document.documentElement;
    scrollingElement.scrollTop = Math.max(0, Math.min(maxScrollTop, top));
    update();
  };

  const beginDragging = (event, pointerOffset, captureTarget) => {
    if (isDragging || event.isPrimary === false || event.button !== 0) return;
    event.preventDefault();
    isDragging = true;
    dragPointerId = event.pointerId;
    track.classList.toggle("is-touch-held", mobileQuery.matches);
    dragPointerOffset = pointerOffset;
    dragCaptureTarget = captureTarget;
    document.documentElement.classList.add("is-scrollbar-dragging");
    document.body.classList.add("is-scrollbar-dragging");
    thumb.classList.add("is-dragging");
    revealMobileScrollbar();

    if (
      event.pointerId !== undefined
      && typeof captureTarget?.setPointerCapture === "function"
    ) {
      captureTarget.setPointerCapture(event.pointerId);
    }
  };

  thumb.addEventListener("pointerdown", (event) => {
    beginDragging(
      event,
      event.clientY - thumb.getBoundingClientRect().top,
      thumb
    );
  });

  const moveThumb = (event) => {
    if (!isDragging || event.pointerId !== dragPointerId) return;
    event.preventDefault();
    const { maxScrollTop, maxThumbTop, trackInset } = getMetrics();
    const rect = track.getBoundingClientRect();
    // Capture keeps dragging functional outside the rail. Only the color resets.
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) {
      track.classList.remove("is-touch-held");
    }
    if (maxThumbTop <= 0) return;
    const thumbTop = Math.max(
      0,
      Math.min(maxThumbTop, event.clientY - rect.top - trackInset - dragPointerOffset)
    );
    setScrollTop((thumbTop / maxThumbTop) * maxScrollTop);
  };

  window.addEventListener("pointermove", moveThumb, { passive: false });

  const release = (event) => {
    if (!isDragging || (event.pointerId != null && event.pointerId !== dragPointerId)) return;
    isDragging = false;
    track.classList.remove("is-touch-held");
    const captureTarget = dragCaptureTarget;
    const pointerId = dragPointerId;
    dragPointerId = null;
    dragCaptureTarget = null;
    if (
      pointerId != null
      && typeof captureTarget?.hasPointerCapture === "function"
      && captureTarget.hasPointerCapture(pointerId)
    ) {
      captureTarget.releasePointerCapture(pointerId);
    }
    thumb.classList.remove("is-dragging");
    document.documentElement.classList.remove("is-scrollbar-dragging");
    document.body.classList.remove("is-scrollbar-dragging");
    revealMobileScrollbar();
    scheduleUpdate();
  };

  thumb.addEventListener("pointerup", release);
  thumb.addEventListener("pointercancel", release);
  thumb.addEventListener("lostpointercapture", release);
  track.addEventListener("lostpointercapture", release);
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  window.addEventListener("blur", () => release({}));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) release({});
  });

  window.addEventListener("pagehide", () => { release({}); track.classList.remove("is-hovered"); });
  window.addEventListener("pageshow", () => { track.classList.remove("is-hovered"); thumb.classList.remove("is-dragging"); scheduleUpdate(); });
  const setHovered = (event) => { if(event.pointerType !== "touch") track.classList.add("is-hovered"); };
  track.addEventListener("pointerenter", setHovered);
  track.addEventListener("pointermove", setHovered);
  track.addEventListener("pointerleave", (event) => {
    if (event.pointerId === dragPointerId) track.classList.remove("is-touch-held");
    if (!isDragging) track.classList.remove("is-hovered");
  });
  window.addEventListener("pointermove", (event) => {
    if(event.pointerType === "touch") return;
    const rect = track.getBoundingClientRect();
    const isInsideTrack =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;

    track.classList.toggle("is-hovered", isDragging || isInsideTrack);
  }, { passive: true });

  track.addEventListener("pointerdown", (event) => {
    if (event.target === thumb) return;
    if (isDragging || event.isPrimary === false || event.button !== 0) return;
    const { maxScrollTop, maxThumbTop, trackInset } = getMetrics();
    const rect = track.getBoundingClientRect();
    const thumbTop = Math.max(
      0,
      Math.min(maxThumbTop, event.clientY - rect.top - trackInset - (thumb.clientHeight / 2))
    );
    setScrollTop(maxThumbTop > 0 ? (thumbTop / maxThumbTop) * maxScrollTop : 0);
    beginDragging(event, thumb.clientHeight / 2, track);
  });

  window.addEventListener("scroll", () => {
    scheduleUpdate();
    revealMobileScrollbar();
  }, { passive: true });
  window.addEventListener("touchstart", (event) => {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest(".hamburger, .main-header .main-nav")) return;
    revealMobileScrollbar();
  }, { passive: true });
  window.addEventListener("resize", scheduleUpdate, { passive: true });
  window.addEventListener("load", scheduleUpdate, { once: true });
  // Dynamic content can change the height after load.
  const sizeObserver = new ResizeObserver(scheduleUpdate);
  sizeObserver.observe(document.documentElement);
  sizeObserver.observe(document.body);
  const contentObserver = new MutationObserver(scheduleUpdate);
  contentObserver.observe(document.body, { childList: true, subtree: true });
  window.visualViewport?.addEventListener("resize", scheduleUpdate, { passive: true });
  document.fonts?.ready.then(scheduleUpdate);
  window.addEventListener("pagehide", () => {
    if (updateFrame) window.cancelAnimationFrame(updateFrame);
    updateFrame = 0;
    sizeObserver.disconnect();
    contentObserver.disconnect();
  });
  window.addEventListener("pageshow", () => {
    sizeObserver.observe(document.documentElement);
    sizeObserver.observe(document.body);
    contentObserver.observe(document.body, { childList: true, subtree: true });
    scheduleUpdate();
  });
  scheduleUpdate();
}

function initBlockedPageKeys() {
  document.addEventListener("keydown", (event) => {
    const isDesktop = window.matchMedia("(min-width: 861px)").matches;
    const blockedKeys = isDesktop
      ? new Set(["PageUp", "PageDown", "ArrowUp", "ArrowDown"])
      : new Set(["PageUp", "PageDown"]);

    if (blockedKeys.has(event.key)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, { capture: true });
}

function initDisableMiddleClickScroll() {
  const blockMiddleClick = (event) => {
    if (event.button !== 1) return;
    event.preventDefault();
    event.stopPropagation();
  };

  document.addEventListener("mousedown", blockMiddleClick, { capture: true });
  document.addEventListener("mouseup", blockMiddleClick, { capture: true });
  document.addEventListener("auxclick", blockMiddleClick, { capture: true });
}

function initPageLoader() {
  const loader = document.getElementById("page-loader");
  const root = document.documentElement;
  root.classList.remove("loader-ready", "is-loading", "is-entering");
  document.body.classList.remove("is-loading", "is-entering");

  if (loader?.parentNode) {
    loader.parentNode.removeChild(loader);
  }

  if (typeof window.__videopowerUnlockReload === "function") {
    window.__videopowerUnlockReload();
  }

  window.requestAnimationFrame(() => {
    document.dispatchEvent(new CustomEvent("videopower:loader-hidden"));
  });
}

function initHomepagePopup() {
  const popup = document.getElementById("homepage-popup");
  const closeButton = document.getElementById("homepage-popup-close");
  if (!popup || !closeButton) return;
  const POPUP_DELAY_MS = 850;
  let isOpen = false;

  const closePopup = () => {
    if (!isOpen) return;
    isOpen = false;
    popup.classList.remove("is-visible");
    popup.setAttribute("aria-hidden", "true");
    document.body.classList.remove("popup-open");
    closeButton.blur();
  };

  const openPopup = () => {
    if (
      isOpen ||
      document.body.classList.contains("is-loading") ||
      window.getComputedStyle(popup).display === "none"
    ) {
      return false;
    }
    isOpen = true;
    popup.classList.add("is-visible");
    popup.setAttribute("aria-hidden", "false");
    document.body.classList.add("popup-open");
    return true;
  };

  const requestOpen = () => {
    window.setTimeout(() => {
      window.requestAnimationFrame(() => {
        openPopup();
      });
    }, POPUP_DELAY_MS);
  };

  closeButton.addEventListener("click", closePopup);

  popup.addEventListener("click", (event) => {
    const closer = event.target.closest("[data-popup-close='true']");
    if (closer) {
      closePopup();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closePopup();
    }
  });

  if (document.body.classList.contains("is-loading")) {
    document.addEventListener("videopower:loader-hidden", requestOpen, { once: true });
  } else {
    requestOpen();
  }
}

function disableContextActions() {
  // Disable browser context menus and common drag-to-copy actions for assets and links.
  document.addEventListener("contextmenu", (event) => {
    event.preventDefault();
  }, { capture: true });
  document.addEventListener("dragstart", (event) => {
    if (event.target instanceof Element && event.target.closest("img, a[href]")) event.preventDefault();
  });
  document.addEventListener("selectstart", (event) => {
    if (event.target instanceof Element && event.target.closest(".footer-code-copy")) return;
    event.preventDefault();
  }, { capture: true });
  document.addEventListener("copy", (event) => {
    const selection = window.getSelection();
    const anchor = selection?.anchorNode;
    const element = anchor instanceof Element ? anchor : anchor?.parentElement;
    if (!allowProgrammaticCopy && !element?.closest(".footer-code-copy")) event.preventDefault();
  }, { capture: true });
  document.querySelectorAll("img").forEach((image) => {
    image.setAttribute("draggable", "false");
    if (!image.hasAttribute("decoding")) {
      image.decoding = "async";
    }
    if (image.loading === "lazy" && "fetchPriority" in image) {
      image.fetchPriority = "low";
    }
  });
}

let externalLinkDragImage = null;
let externalLinkUrlPreview = null;

function clearExternalLinkDragPreview() {
  if (externalLinkUrlPreview?.isConnected) externalLinkUrlPreview.remove();
  externalLinkUrlPreview = null;
}

function getExternalLinkDragImage() {
  if (externalLinkDragImage?.isConnected) return externalLinkDragImage;

  const canvas = document.createElement("canvas");
  canvas.className = "external-link-drag-image";
  canvas.width = 1;
  canvas.height = 1;
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  externalLinkDragImage = canvas;
  return canvas;
}

function setExternalLinkDragData(event, url, hidePreview = false) {
  if (!event.dataTransfer || !url) return;

  event.dataTransfer.effectAllowed = "copyLink";
  event.dataTransfer.setData("text/uri-list", url);
  event.dataTransfer.setData("text/plain", url);

  if (hidePreview && typeof event.dataTransfer.setDragImage === "function") {
    event.dataTransfer.setDragImage(getExternalLinkDragImage(), 0, 0);
  }
}

function getExternalLinkPreviewTitle(link, url) {
  const preferredText = link?.querySelector?.(".video-card__title, h3, strong")?.textContent;
  let title = link?.dataset?.dragTitle
    || link?.getAttribute?.("aria-label")
    || link?.getAttribute?.("title")
    || preferredText
    || link?.textContent
    || "";

  title = String(title).replace(/\s+/g, " ").trim();
  if (title) return title;

  try {
    return new URL(url, window.location.href).hostname;
  } catch (error) {
    return "Link";
  }
}

function setExternalLinkDragPreview(event, url, link = null) {
  if (!event.dataTransfer || !url || typeof event.dataTransfer.setDragImage !== "function") return;

  clearExternalLinkDragPreview();
  const logicalHeight = 52;
  const pixelRatio = 1;
  const title = getExternalLinkPreviewTitle(link, url);
  const displayTitle = title.length > 36 ? `${title.slice(0, 33)}...` : title;
  const displayUrl = String(url).length > 54 ? `${String(url).slice(0, 51)}...` : String(url);
  const canvas = document.createElement("canvas");
  canvas.className = "external-link-url-preview";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.position = "fixed";
  canvas.style.left = "-10000px";
  canvas.style.top = "-10000px";
  canvas.style.opacity = "1";
  canvas.style.background = "#17191f";
  canvas.style.borderRadius = "9px";
  document.body.appendChild(canvas);
  externalLinkUrlPreview = canvas;

  const measure = canvas.getContext("2d");
  if (!measure) {
    clearExternalLinkDragPreview();
    return;
  }
  measure.font = "700 12px Arial, sans-serif";
  const titleWidth = measure.measureText(displayTitle).width;
  measure.font = "400 12px Arial, sans-serif";
  const urlWidth = measure.measureText(displayUrl).width;
  const logicalWidth = Math.round(Math.min(340, Math.max(156, Math.max(titleWidth, urlWidth) + 24)));

  canvas.width = Math.round(logicalWidth * pixelRatio);
  canvas.height = Math.round(logicalHeight * pixelRatio);
  canvas.style.width = `${logicalWidth}px`;
  canvas.style.height = `${logicalHeight}px`;
  const draw = canvas.getContext("2d");
  if (!draw) {
    clearExternalLinkDragPreview();
    return;
  }

  draw.scale(pixelRatio, pixelRatio);
  draw.globalAlpha = 1;
  draw.globalCompositeOperation = "copy";
  draw.fillStyle = "#17191f";
  draw.beginPath();
  draw.roundRect(0, 0, logicalWidth, logicalHeight, 9);
  draw.fill();
  // Draw text over the solid card instead of replacing its background pixels.
  draw.globalCompositeOperation = "source-over";
  draw.fillStyle = "#f3f4f7";
  draw.textBaseline = "alphabetic";
  draw.font = "700 12px Arial, sans-serif";
  draw.fillText(displayTitle, 12, 21, logicalWidth - 24);
  draw.font = "400 12px Arial, sans-serif";
  draw.fillStyle = "#b0b4c0";
  draw.fillText(displayUrl, 12, 39, logicalWidth - 24);
  void canvas.offsetWidth;
  event.dataTransfer.setDragImage(canvas, 10, logicalHeight / 2);
}

function enableExternalLinkDragging(link) {
  if (!(link instanceof HTMLAnchorElement)) return;
  link.draggable = false;
  link.setAttribute("draggable", "false");
  link.style.setProperty("-webkit-user-drag", "none", "important");
}

function initSharedExternalLinkDragging() {
  getExternalLinkDragImage();
  document
    .querySelectorAll("a[href]")
    .forEach(enableExternalLinkDragging);
  document.addEventListener("dragstart", (event) => {
    if (event.defaultPrevented || !(event.target instanceof Element)) return;
    const link = event.target.closest("a[href]");
    if (!(link instanceof HTMLAnchorElement) || !link.draggable) return;
    const destination = event.dataTransfer?.getData("text/uri-list") || link.href;
    setExternalLinkDragData(event, destination);
    setExternalLinkDragPreview(event, destination, link);
  });
  document.addEventListener("dragend", clearExternalLinkDragPreview, true);
  document.addEventListener("drop", clearExternalLinkDragPreview, true);
  document.addEventListener("pointercancel", clearExternalLinkDragPreview, true);
  window.addEventListener("pagehide", clearExternalLinkDragPreview);
  window.addEventListener("blur", clearExternalLinkDragPreview);
}

function initShinobuGiveawayReturnState() {
  const cards = document.querySelectorAll("#giveaways .giveaway-card--shinobu[href]");
  const mobileQuery = window.matchMedia("(max-width: 860px)");
  cards.forEach((card) => {
    if (!(card instanceof HTMLAnchorElement)) return;

    let activePointerId = null;

    const snapshotHeldLogos = () => {
      const hellcaseLogo = card.querySelector(".hellcase-giveaway-watermark");
      if (hellcaseLogo) {
        const style = window.getComputedStyle(hellcaseLogo);
        hellcaseLogo.style.setProperty("--giveaway-held-transform", style.transform);
        hellcaseLogo.style.setProperty("--giveaway-held-transform-origin", style.transformOrigin);
        hellcaseLogo.style.setProperty("--giveaway-held-filter", style.filter);
      }

      const imageWrapper = card.querySelector(".giveaway-image-wrapper");
      if (imageWrapper) {
        const style = window.getComputedStyle(imageWrapper, "::after");
        imageWrapper.style.setProperty("--giveaway-held-vp-transform", style.transform);
        imageWrapper.style.setProperty("--giveaway-held-vp-transform-origin", style.transformOrigin);
        imageWrapper.style.setProperty("--giveaway-held-vp-filter", style.filter);
      }
    };

    const clearHeldLogoSnapshot = () => {
      card.querySelector(".hellcase-giveaway-watermark")?.style.removeProperty("--giveaway-held-transform");
      card.querySelector(".hellcase-giveaway-watermark")?.style.removeProperty("--giveaway-held-transform-origin");
      card.querySelector(".hellcase-giveaway-watermark")?.style.removeProperty("--giveaway-held-filter");
      const imageWrapper = card.querySelector(".giveaway-image-wrapper");
      imageWrapper?.style.removeProperty("--giveaway-held-vp-transform");
      imageWrapper?.style.removeProperty("--giveaway-held-vp-transform-origin");
      imageWrapper?.style.removeProperty("--giveaway-held-vp-filter");
    };

    const releasePointerHold = () => {
      if (activePointerId === null) return;
      activePointerId = null;
      card.classList.remove("is-card-mouse-held");
      clearHeldLogoSnapshot();
      if (!card.matches(":hover")) holdAtRest();
    };

    const releasePointerEvent = (event) => {
      if (event.pointerId === activePointerId) releasePointerHold();
    };

    const isStaticMobileFeaturedCard = () => (
      mobileQuery.matches && card.classList.contains("giveaway-card--featured-carousel")
    );
    const releaseMobileState = () => {
      delete card.dataset.awaitingReturn;
      card.classList.remove("is-return-resting", "is-touch-pressed");
      card.blur();
    };
    const holdAtRest = () => {
      if (activePointerId !== null) return;
      if (isStaticMobileFeaturedCard()) {
        releaseMobileState();
        return;
      }
      card.classList.add("is-return-resting");
      card.blur();
    };

    card.addEventListener("pointerdown", (event) => {
      if (mobileQuery.matches || event.pointerType === "touch" || event.button !== 0 || event.isPrimary === false) return;
      activePointerId = event.pointerId;
      snapshotHeldLogos();
      card.classList.remove("is-return-resting");
      card.classList.add("is-card-mouse-held");
    });
    window.addEventListener("pointerup", releasePointerEvent, true);
    window.addEventListener("pointercancel", releasePointerEvent, true);
    window.addEventListener("dragend", releasePointerHold, true);
    window.addEventListener("blur", releasePointerHold);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) releasePointerHold();
    });

    card.addEventListener("click", () => {
      if (isStaticMobileFeaturedCard()) {
        releaseMobileState();
        return;
      }
      card.dataset.awaitingReturn = "true";
      holdAtRest();
    });

    card.addEventListener("dragstart", () => {
      if (isStaticMobileFeaturedCard()) {
        releaseMobileState();
        return;
      }
      card.dataset.awaitingReturn = "true";
      holdAtRest();
    });

    card.addEventListener("dragend", () => {
      if (isStaticMobileFeaturedCard()) {
        releaseMobileState();
        return;
      }
      delete card.dataset.awaitingReturn;
      holdAtRest();
      window.setTimeout(() => {
        if (!card.matches(":hover")) card.classList.remove("is-return-resting");
      }, 0);
    });

    card.addEventListener("pointerleave", () => {
      if (activePointerId !== null) return;
      delete card.dataset.awaitingReturn;
      holdAtRest();
    });
    card.addEventListener("pointerenter", () => {
      card.classList.remove("is-return-resting");
    });
    window.addEventListener("pointermove", (event) => {
      if (mobileQuery.matches || event.pointerType === "touch") return;
      if (activePointerId !== null) return;
      const bounds = card.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right
        || event.clientY < bounds.top || event.clientY > bounds.bottom) {
        holdAtRest();
      }
    }, { passive: true });

    const resetAfterReturn = () => {
      if (isStaticMobileFeaturedCard()) {
        releaseMobileState();
        return;
      }
      if (card.dataset.awaitingReturn === "true") holdAtRest();
    };

    window.addEventListener("pageshow", resetAfterReturn);
    window.addEventListener("focus", resetAfterReturn);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) resetAfterReturn();
    });
  });
}

function initImageWarmCache() {
  const warmedElements = new WeakSet();
  const warmedUrls = new Set();
  const queue = [];
  const MAX_ACTIVE_WARMS = 3;
  const CRITICAL_IMAGE_SELECTOR = ".vp-logo-mark, .logo, .footer-vp-logo-mark, .footer-logo, .floating-images img";
  let activeWarms = 0;
  let pumpScheduled = false;
  let imageObserver = null;

  const runWhenIdle = (callback, timeout = 1200) => {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(callback, { timeout });
      return;
    }

    window.setTimeout(callback, Math.min(timeout, 450));
  };

  const getImageUrl = (image) => image.currentSrc || image.src || image.getAttribute("src") || "";

  const setImagePriority = (image, priority) => {
    image.decoding = "async";

    if ("fetchPriority" in image) {
      image.fetchPriority = priority === "critical" ? "high" : "low";
    }

    if (priority === "critical" && image.loading === "lazy") {
      image.loading = "eager";
    }
  };

  const decodeElement = (image) => {
    if (warmedElements.has(image)) return;
    warmedElements.add(image);

    if (typeof image.decode !== "function") return;

    const decode = () => image.decode().catch(() => undefined);
    if (image.complete) {
      decode();
      return;
    }

    image.addEventListener("load", decode, { once: true });
  };

  const warmUrl = (url) => new Promise((resolve) => {
    if (!url || warmedUrls.has(url)) {
      resolve();
      return;
    }

    warmedUrls.add(url);
    const probe = new Image();
    probe.decoding = "async";

    if ("fetchPriority" in probe) {
      probe.fetchPriority = "low";
    }

    const finish = () => {
      if (typeof probe.decode === "function") {
        probe.decode().catch(() => undefined).finally(resolve);
        return;
      }

      resolve();
    };

    probe.onload = finish;
    probe.onerror = resolve;
    probe.src = url;
  });

  const pumpQueue = () => {
    pumpScheduled = false;

    while (activeWarms < MAX_ACTIVE_WARMS && queue.length) {
      const item = queue.shift();
      activeWarms += 1;
      warmUrl(item.url).finally(() => {
        activeWarms -= 1;
        if (queue.length) {
          schedulePump();
        }
      });
    }
  };

  const schedulePump = () => {
    if (pumpScheduled) return;
    pumpScheduled = true;
    runWhenIdle(pumpQueue, 900);
  };

  const enqueueWarm = (image, priority = "idle") => {
    const url = getImageUrl(image);
    if (!url || warmedUrls.has(url)) return;

    if (priority === "critical") {
      warmedUrls.add(url);
      decodeElement(image);
      return;
    }

    queue.push({ url });
    schedulePump();
  };

  const scoreImage = (image, index) => {
    if (image.matches(CRITICAL_IMAGE_SELECTOR)) {
      return 0;
    }

    const rect = image.getBoundingClientRect();
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
    if (rect.top < viewportHeight * 1.35) return 1;
    if (index < 18) return 2;
    return 3;
  };

  const warmImage = (image, index = 0) => {
    if (!(image instanceof HTMLImageElement)) return;
    const score = scoreImage(image, index);
    const priority = score <= 1 ? "critical" : "idle";
    setImagePriority(image, priority);
    decodeElement(image);
    enqueueWarm(image, priority);
  };

  const observeNextImages = (images) => {
    if (!("IntersectionObserver" in window)) return;

    if (!imageObserver) {
      imageObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const image = entry.target;
          imageObserver.unobserve(image);
          warmImage(image);
        });
      }, {
        rootMargin: "1200px 0px",
        threshold: 0
      });
    }

    images.forEach((image) => {
      if (!warmedElements.has(image)) {
        imageObserver.observe(image);
      }
    });
  };

  const warmImages = () => {
    const images = Array.from(document.images)
      .filter((image) => getImageUrl(image))
      .sort((a, b) => scoreImage(a, 0) - scoreImage(b, 0));

    images.forEach((image, index) => {
      warmImage(image, index);
    });

    observeNextImages(images);
  };

  const observeAddedImages = () => {
    if (!("MutationObserver" in window)) return;

    const mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node instanceof HTMLImageElement) {
            warmImage(node);
            return;
          }

          if (node instanceof HTMLElement) {
            const images = Array.from(node.querySelectorAll("img"));
            images.forEach((image) => warmImage(image));
            observeNextImages(images);
          }
        });
      });
    });

    mutationObserver.observe(document.body, { childList: true, subtree: true });
  };

  const scheduleWarm = () => {
    runWhenIdle(() => {
      warmImages();
      observeAddedImages();
    }, 300);
  };

  const warmCriticalImages = () => {
    const criticalImages = Array.from(document.querySelectorAll(CRITICAL_IMAGE_SELECTOR));
    criticalImages.forEach((image) => warmImage(image, 0));
  };

  if (document.body.classList.contains("is-loading")) {
    warmCriticalImages();
    observeAddedImages();
    document.addEventListener("videopower:loader-hidden", scheduleWarm, { once: true });
    return;
  }

  scheduleWarm();
}

function initNewsShowcase() {
  const showcase = document.getElementById("news-showcase");
  if (!showcase) return;

  const slides = Array.from(showcase.querySelectorAll("[data-news-slide]"));
  const dots = Array.from(showcase.querySelectorAll(".news-showcase__dot"));
  const prevButton = showcase.querySelector(".news-showcase__arrow--prev");
  const nextButton = showcase.querySelector(".news-showcase__arrow--next");
  const progressFill = showcase.querySelector(".news-showcase__progress span");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ROTATE_MS = 5600;

  if (!slides.length) return;

  let activeIndex = Math.max(0, slides.findIndex((slide) => slide.classList.contains("is-active")));
  let autoTimer = 0;
  let rotationStartedAt = 0;
  let remainingMs = ROTATE_MS;
  let isAnimating = false;
  let unlockTimer = 0;
  const usesProgressAnimation = Boolean(progressFill && !prefersReducedMotion && slides.length > 1);

  const normalizeIndex = (index) => (index + slides.length) % slides.length;
  const isUserHoldingShowcase = () => showcase.matches(":hover");

  function clearAutoTimer() {
    if (!autoTimer) return;
    window.clearTimeout(autoTimer);
    autoTimer = 0;
  }

  function restartProgress(durationMs = ROTATE_MS) {
    showcase.classList.remove("is-rotating");
    if (prefersReducedMotion || slides.length < 2) return;
    if (progressFill) {
      progressFill.style.animationDuration = `${durationMs}ms`;
    }
    void showcase.offsetWidth;
    showcase.classList.add("is-rotating");
  }

  function render() {
    slides.forEach((slide, index) => {
      const isActive = index === activeIndex;
      slide.classList.toggle("is-active", isActive);
      slide.setAttribute("aria-hidden", isActive ? "false" : "true");
      slide.tabIndex = isActive ? 0 : -1;
    });

    dots.forEach((dot, index) => {
      const isActive = index === activeIndex;
      dot.classList.toggle("is-active", isActive);
      dot.setAttribute("aria-current", isActive ? "true" : "false");
    });

  }

  function pauseAutoPlay() {
    if (!autoTimer && !usesProgressAnimation) return;
    clearAutoTimer();
    const elapsed = window.performance.now() - rotationStartedAt;
    remainingMs = Math.max(260, remainingMs - elapsed);
    showcase.classList.add("is-paused");
  }

  function setArrowsDisabled(disabled) {
    if (prevButton) prevButton.disabled = disabled;
    if (nextButton) nextButton.disabled = disabled;
  }

  function unlockNavigation() {
    window.clearTimeout(unlockTimer);
    isAnimating = false;
    showcase.dataset.carouselState = "idle";
    setArrowsDisabled(false);
  }

  function lockNavigation() {
    isAnimating = true;
    showcase.dataset.carouselState = "animating";
    setArrowsDisabled(true);
    window.clearTimeout(unlockTimer);
    unlockTimer = window.setTimeout(() => {
      unlockNavigation();
    }, 900);
  }

  function goTo(nextIndex, restartAutoPlay = true) {
    if (slides.length < 2 || isAnimating) return false;
    lockNavigation();
    activeIndex = normalizeIndex(nextIndex);
    render();

    if (restartAutoPlay) {
      startAutoPlay();
      if (isUserHoldingShowcase()) {
        pauseAutoPlay();
      }
    }

    return true;
  }

  function startAutoPlay(delayMs = ROTATE_MS) {
    clearAutoTimer();
    if (prefersReducedMotion || slides.length < 2 || document.hidden) return;

    remainingMs = Math.max(260, delayMs);
    rotationStartedAt = window.performance.now();
    showcase.classList.remove("is-paused");
    restartProgress(remainingMs);
    if (!usesProgressAnimation) {
      autoTimer = window.setTimeout(() => {
        autoTimer = 0;
        remainingMs = ROTATE_MS;
        goTo(activeIndex + 1);
      }, remainingMs);
    }
  }

  function resumeAutoPlay() {
    if (prefersReducedMotion || slides.length < 2 || document.hidden) return;
    clearAutoTimer();
    rotationStartedAt = window.performance.now();
    showcase.classList.remove("is-paused");
    if (!usesProgressAnimation) {
      autoTimer = window.setTimeout(() => {
        autoTimer = 0;
        remainingMs = ROTATE_MS;
        goTo(activeIndex + 1);
      }, remainingMs);
    }
  }

  if (progressFill) {
    progressFill.addEventListener("animationend", (event) => {
      if (event.animationName !== "newsProgress") return;
      if (!usesProgressAnimation || showcase.classList.contains("is-paused") || document.hidden) return;
      remainingMs = ROTATE_MS;
      goTo(activeIndex + 1);
    });
  }

  if (prevButton) {
    prevButton.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (prevButton.disabled || isAnimating) return;
      prevButton.dataset.soundReady = "true";
      goTo(activeIndex - 1);
    });
  }

  if (nextButton) {
    nextButton.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (nextButton.disabled || isAnimating) return;
      nextButton.dataset.soundReady = "true";
      goTo(activeIndex + 1);
    });
  }

  showcase.addEventListener("mouseenter", () => {
    pauseAutoPlay();
  });

  showcase.addEventListener("mouseleave", () => {
    resumeAutoPlay();
  });

  dots.forEach((dot, index) => {
    dot.addEventListener("click", (event) => {
      event.preventDefault();
      goTo(index);
    });
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pauseAutoPlay();
    } else {
      resumeAutoPlay();
    }
  });

  render();
  startAutoPlay();
}

function initGiveawaySkinTilt() {
  // Home uses the same independent artwork layer as the featured carousel.
  if (!document.documentElement.dataset.sectionPage) {
    document.querySelectorAll("#giveaways .giveaway-card--midnight .giveaway-image-wrapper > img.giveaway-img").forEach((image) => {
      const stage = document.createElement("div");
      stage.className = "giveaway-art-stage";
      image.replaceWith(stage);
      image.classList.remove("giveaway-img", "active");
      image.classList.add("giveaway-art-image");
      stage.append(image);
    });
  }
  const finePointer = window.matchMedia("(min-width: 861px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  document.querySelectorAll("#giveaways .giveaway-row > .giveaway-card").forEach((card) => {
    let frame = 0;
    let pointer = null;
    const reset = () => {
      window.cancelAnimationFrame(frame);
      frame = 0;
      pointer = null;
      card.style.removeProperty("--skin-tilt-x");
      card.style.removeProperty("--skin-tilt-y");
    };
    card.addEventListener("pointermove", (event) => {
      const section = document.documentElement.dataset.sectionPage;
      if (!finePointer.matches || event.pointerType !== "mouse"
        || (section && section !== "giveaways")) return;
      pointer = { x: event.clientX, y: event.clientY };
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        if (!pointer) return;
        const bounds = card.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        const x = Math.max(-1, Math.min(1, (pointer.x - bounds.left) / bounds.width * 2 - 1));
        const y = Math.max(-1, Math.min(1, (pointer.y - bounds.top) / bounds.height * 2 - 1));
        card.style.setProperty("--skin-tilt-x", `${-y * 9}deg`);
        card.style.setProperty("--skin-tilt-y", `${x * 13}deg`);
      });
    }, { passive: true });
    card.addEventListener("pointerleave", reset);
    card.addEventListener("pointercancel", reset);
    window.addEventListener("videopower:routechange", reset);
    finePointer.addEventListener("change", reset);
  });
}

function initGiveawayCarousel() {
  document.querySelectorAll(".giveaway-img-carousel").forEach((carousel) => {
    const track = carousel.querySelector(".giveaway-img-track");
    const card = carousel.closest(".giveaway-card");
    if (!track || !card) return;
    const prizes = [...track.querySelectorAll(".giveaway-img")].map((image) => ({
      src: image.src, alt: image.alt, ...image.dataset
    }));
    if (!prizes.length) return;

    // The displayed artwork has its own layer. Hover rules on legacy slides
    // cannot override its visibility or the image swap animation.
    const stage = document.createElement("div");
    stage.className = "giveaway-art-stage";
    const artwork = document.createElement("img");
    artwork.className = "giveaway-art-image";
    artwork.draggable = false;
    stage.append(artwork);
    track.replaceChildren(stage);
    const dots = [...carousel.querySelectorAll(".dot")];
    const fields = {
      weapon: card.querySelector(".featured-skin-weapon"),
      finish: card.querySelector(".featured-skin-finish"),
      condition: card.querySelector(".featured-item-condition"),
      price: card.querySelector(".featured-item-price")
    };
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Warm the cache before the first automatic change.
    prizes.forEach((prize) => { const image = new Image(); image.src = prize.src; });
    let index = 0;
    function show(next, animate = true) {
      index = (next + prizes.length) % prizes.length;
      const prize = prizes[index];
      artwork.src = prize.src;
      artwork.alt = prize.alt;
      Object.entries(fields).forEach(([key, element]) => {
        if (element && prize[key] !== undefined) element.textContent = prize[key];
      });
      const name = card.querySelector(".featured-skin-name");
      name?.setAttribute("aria-label", prize.alt);
      dots.forEach((dot, i) => dot.classList.toggle("active", i === index));
      if (animate && !reducedMotion.matches) {
        artwork.getAnimations().forEach((animation) => animation.cancel());
        artwork.animate(
          [{ opacity: 0.35, translate: "14px 0" }, { opacity: 1, translate: "0 0" }],
          { duration: 380, easing: "cubic-bezier(.16,1,.3,1)" }
        );
      }
      carousel.style.setProperty("--giveaway-carousel-duration", "3000ms");
      carousel.classList.remove("is-progress-running", "is-progress-paused");
      void carousel.offsetWidth;
      carousel.classList.add("is-progress-running");
    }
    show(0, false);
    if (prizes.length > 1) {
      window.setInterval(() => show(index + 1), 3000);
      carousel.querySelector(".giveaway-arrow.prev")?.addEventListener("click", (event) => {
        event.preventDefault(); event.stopPropagation(); show(index - 1);
      });
      carousel.querySelector(".giveaway-arrow.next")?.addEventListener("click", (event) => {
        event.preventDefault(); event.stopPropagation(); show(index + 1);
      });
    }
  });
}

function initSectionButtonMotion() {
  const mappings = [
    { buttonSelector: ".promo-banner .cta-button", containerSelector: ".promo-banner" }
  ];

  mappings.forEach(({ buttonSelector, containerSelector }) => {
    document.querySelectorAll(buttonSelector).forEach((button) => {
      const container = button.closest(containerSelector);
      if (!container) return;
      if (container.classList.contains("promo-banner--hellcase")) return;

      const addState = () => container.classList.add("is-button-hovered");
      const removeState = () => container.classList.remove("is-button-hovered");

      button.addEventListener("mouseenter", addState);
      button.addEventListener("mouseleave", removeState);
      button.addEventListener("focus", addState);
      button.addEventListener("blur", removeState);
      button.addEventListener("touchstart", addState, { passive: true });
      button.addEventListener("touchend", removeState, { passive: true });
      button.addEventListener("touchcancel", removeState, { passive: true });
    });
  });
}

function initGiveawayButtonHover() {
  const buttons = document.querySelectorAll(".giveaway-card .enter-btn");
  if (!buttons.length) return;

  buttons.forEach((button) => {
    const card = button.closest(".giveaway-card");
    if (!card) return;

    const addHoverState = () => card.classList.add("is-cta-hovered");
    const removeHoverState = () => card.classList.remove("is-cta-hovered");
    const releaseButtonState = () => {
      window.setTimeout(() => {
        removeHoverState();
        button.classList.remove("is-touch-pressed");
        button.blur();
      }, 80);
    };

    button.addEventListener("mouseenter", addHoverState);
    button.addEventListener("mouseleave", removeHoverState);
    button.addEventListener("pointerdown", removeHoverState);
    button.addEventListener("pointerup", releaseButtonState);
    button.addEventListener("click", releaseButtonState);
    button.addEventListener("focus", removeHoverState);
    button.addEventListener("blur", removeHoverState);
  });
}

function initBonusClaimButtonCleanup() {
  const buttons = document.querySelectorAll("#bonuses .code-block a, #bonuses .bonus-reward-card__button");
  const cards = document.querySelectorAll("#bonuses .bonus-reward-card");
  if (!cards.length) return;
  getExternalLinkDragImage();

  const setPartnerDragData = (event, link) => {
    const card = link.closest(".bonus-reward-card");
    const partnerUrl = card?.dataset.bonusUrl?.trim() || link.href;
    setExternalLinkDragData(event, partnerUrl);
  };

  const transientCardClasses = [
    "is-touch-pressed",
    "is-button-hovered",
    "is-claiming",
    "is-card-pressing",
    "is-card-dragging",
    "is-card-mouse-held",
    "is-card-drag-locked",
    "is-card-dragged"
  ];

  const clearBonusClaimStates = () => {
    document
      .querySelectorAll(
        "#bonuses .bonus-reward-card, #bonuses .bonus-reward-card__button, #bonuses .bonus-reward-card__surface-link, #bonuses .code-block a"
      )
      .forEach((element) => {
        element.classList.remove(...transientCardClasses);
      });

    cards.forEach((card) => {
      delete card.dataset.activePointerId;
      delete card.dataset.dragStartX;
      delete card.dataset.dragStartY;
      if (!card.matches(":hover")) card.classList.remove("is-card-hovered");
    });
  };

  const blurActiveBonusLink = () => {
    const activeElement = document.activeElement;
    if (
      activeElement instanceof HTMLElement
      && activeElement.matches(
        "#bonuses .bonus-reward-card__button, #bonuses .bonus-reward-card__surface-link, #bonuses .code-block a"
      )
    ) {
      activeElement.blur();
    }
  };

  const clearAndBlurBonusClaimStates = () => {
    clearBonusClaimStates();
    blurActiveBonusLink();
  };

  const settleDraggedCards = () => {
    clearAndBlurBonusClaimStates();
  };

  const finishPotentialPointerDrags = () => {
    clearBonusClaimStates();
    blurActiveBonusLink();
  };

  const releaseButtonState = (button) => {
    window.setTimeout(() => {
      const card = button.closest(".bonus-reward-card");
      if (card) {
        card.classList.remove("is-touch-pressed", "is-button-hovered", "is-claiming", "is-card-pressing");
      }
      button.classList.remove("is-touch-pressed", "is-button-hovered", "is-claiming");
      button.blur();
    }, 80);
  };

  buttons.forEach((button) => {
    button.draggable = false;
    button.setAttribute("draggable", "false");
    button.addEventListener("dragstart", (event) => {
      event.preventDefault();
      const card = button.closest(".bonus-reward-card");
      if (card) {
        card.classList.remove(...transientCardClasses);
      }
    });
    button.addEventListener("pointerdown", () => {
      const card = button.closest(".bonus-reward-card");
      if (card) {
        card.classList.remove(...transientCardClasses);
      }
      button.classList.remove(...transientCardClasses);
    });
    button.addEventListener("click", () => releaseButtonState(button));
    button.addEventListener("pointerup", () => releaseButtonState(button));
    button.addEventListener("mouseleave", () => releaseButtonState(button));
    button.addEventListener("blur", () => releaseButtonState(button));
  });

  cards.forEach((card) => {
    let clickAnimationTimer = 0;

    const clearClickAnimation = () => {
      window.clearTimeout(clickAnimationTimer);
      clickAnimationTimer = 0;
      card.classList.remove("is-card-clicked");
    };

    const playClickAnimation = () => {
      clearClickAnimation();
      void card.offsetWidth;
      card.classList.add("is-card-clicked");
      clickAnimationTimer = window.setTimeout(() => {
        card.classList.remove("is-card-clicked");
        clickAnimationTimer = 0;
      }, 140);
    };

    const clearCardMotion = () => {
      card.classList.remove(...transientCardClasses);
      delete card.dataset.activePointerId;
      delete card.dataset.dragStartX;
      delete card.dataset.dragStartY;
    };

    const surfaceLink = card.querySelector(".bonus-reward-card__surface-link[href]");
    const finishCardPointer = () => {
      clearCardMotion();
      if (surfaceLink instanceof HTMLElement) surfaceLink.blur();
    };

    card.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "touch") card.classList.add("is-card-hovered");
    });

    if (surfaceLink instanceof HTMLAnchorElement) {
      // initMobileStaticInteractions owns draggable across viewport changes.
      surfaceLink.addEventListener("pointerdown", () => {
        clearClickAnimation();
      });
      surfaceLink.addEventListener("dragstart", (event) => {
        if (!surfaceLink.draggable) {
          event.preventDefault();
          return;
        }
        surfaceLink.dataset.wasDragged = "true";
        clearClickAnimation();
        clearCardMotion();
        card.classList.add("is-card-hovered", "is-card-dragging");
        setPartnerDragData(event, surfaceLink);
      });
      surfaceLink.addEventListener("click", (event) => {
        if (surfaceLink.dataset.wasDragged === "true") {
          event.preventDefault();
          event.stopImmediatePropagation();
          delete surfaceLink.dataset.wasDragged;
          return;
        }
        clearCardMotion();
        clearClickAnimation();
        if (event.button === 0) surfaceLink.blur();
      });
      surfaceLink.addEventListener("dragend", () => {
        clearCardMotion();
        surfaceLink.blur();
        window.setTimeout(() => delete surfaceLink.dataset.wasDragged, 0);
      });
      surfaceLink.addEventListener("pointercancel", finishCardPointer);
      surfaceLink.addEventListener("pointerup", finishCardPointer);
    }

    card.addEventListener("pointerup", finishCardPointer);
    card.addEventListener("mouseup", finishCardPointer);
    card.addEventListener("pointercancel", finishCardPointer);
    const handleCardLeave = () => {
      card.classList.remove("is-card-hovered");
      if (!card.classList.contains("is-card-dragging")) {
        clearCardMotion();
      }
    };
    card.addEventListener("pointerleave", handleCardLeave);
    card.addEventListener("mouseleave", handleCardLeave);
    card.addEventListener("dragstart", (event) => {
      if (
        event.target instanceof Element
        && event.target.closest(".bonus-reward-card__surface-link")
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      clearCardMotion();
    });
  });

  document.addEventListener("pointerup", finishPotentialPointerDrags);
  document.addEventListener("mouseup", finishPotentialPointerDrags);
  document.addEventListener("dragend", settleDraggedCards);
  document.addEventListener("drop", settleDraggedCards);
  window.addEventListener("dragend", settleDraggedCards, { capture: true });
  window.addEventListener("drop", settleDraggedCards, { capture: true });
  window.addEventListener("pageshow", clearAndBlurBonusClaimStates);
  window.addEventListener("focus", clearAndBlurBonusClaimStates);
  window.addEventListener("pagehide", settleDraggedCards);
  window.addEventListener("blur", settleDraggedCards);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      settleDraggedCards();
    } else {
      clearAndBlurBonusClaimStates();
    }
  });
}

function initTouchInteractionCleanup() {
  const touchMedia = window.matchMedia("(hover: none), (pointer: coarse)");
  if (!touchMedia.matches) return;
  document.body.classList.add("touch-device");

  const touchFocusableSelector =
    ".btn, .promo-copy-btn, .bonus-copy-code, #bonuses .code-block a, a.footer-nav-link, .main-nav a, .main-nav .nav-social-link, .social-icon, .hamburger, .promo-banner, .promo-banner .cta-button, .video-card";

  const clearTouchPress = () => {
    document.querySelectorAll(".is-touch-pressed").forEach((element) => {
      element.classList.remove("is-touch-pressed");
    });
  };

  const clearTouchStates = () => {
    clearTouchPress();

    document.querySelectorAll(".promo-banner.is-button-hovered, .giveaway-card.is-cta-hovered").forEach((element) => {
      element.classList.remove("is-button-hovered", "is-cta-hovered");
    });

    const activeElement = document.activeElement;
    if (activeElement instanceof HTMLElement && activeElement.matches(touchFocusableSelector)) {
      activeElement.blur();
    }

    document.querySelectorAll(touchFocusableSelector).forEach((element) => {
      if (element instanceof HTMLElement) {
        element.blur();
      }
    });

    if (window.getSelection) {
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        selection.removeAllRanges();
      }
    }
  };

  const scheduleCleanup = () => {
    window.setTimeout(clearTouchStates, 60);
  };

  document.addEventListener("touchstart", (event) => {
    const touchTarget = event.target.closest(".video-card, .news-showcase__arrow, .news-showcase__dot, .main-nav a, a.footer-nav-link, .social-icon, .main-nav .nav-social-link, #bonuses .code-block a");
    if (touchTarget) {
      clearTouchPress();
      touchTarget.classList.add("is-touch-pressed");
    }
  }, { passive: true });

  document.addEventListener("touchend", scheduleCleanup, { passive: true });
  document.addEventListener("touchcancel", clearTouchStates, { passive: true });
  document.addEventListener("pointerup", scheduleCleanup, { passive: true });
  document.addEventListener("contextmenu", clearTouchStates);
  window.addEventListener("blur", clearTouchStates);
  window.addEventListener("pagehide", clearTouchStates);
}

function initScrollReveal() {
  const revealSelector = [
    ".section:not(#bonuses):not(#news):not(#videos):not(#giveaways)",
    "#specials",
    ".partners-title",
    ".specials-title",
    ".news-title",
    ".partner-card",
    ".promo-banner",
    ".news-showcase",
    ".footer-side"
  ].join(", ");

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const preparedElements = new WeakSet();
  const revealTimers = new WeakMap();
  let lastScrollY = window.scrollY || window.pageYOffset || 0;
  let scrollDirection = "down";

  const syncScrollDirection = () => {
    const currentScrollY = window.scrollY || window.pageYOffset || 0;
    const delta = currentScrollY - lastScrollY;

    if (Math.abs(delta) < 4) return;
    scrollDirection = delta > 0 ? "down" : "up";
    document.documentElement.classList.toggle("is-scrolling-up", scrollDirection === "up");
    document.documentElement.classList.toggle("is-scrolling-down", scrollDirection === "down");
    lastScrollY = currentScrollY;
  };

  document.documentElement.classList.add("is-scrolling-down");
  window.addEventListener("scroll", syncScrollDirection, { passive: true });

  const revealElement = (element) => {
    window.clearTimeout(revealTimers.get(element));
    syncScrollDirection();
    element.dataset.revealDirection = scrollDirection;
    element.style.willChange = "opacity, transform";
    if (scrollDirection === "up") {
      element.classList.add("reveal-without-motion");
    }
    element.classList.add("is-revealed");

    if (element.classList.contains("video-card--entering")) {
      window.requestAnimationFrame(() => {
        element.classList.add("is-ready");
      });
    }

    const timer = window.setTimeout(() => {
      element.style.willChange = "auto";
    }, 920);
    revealTimers.set(element, timer);
  };

  const observer = !prefersReducedMotion && "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        revealElement(entry.target);
        observer.unobserve(entry.target);
      });
    }, {
      rootMargin: "0px 0px -8% 0px",
      threshold: [0, 0.12]
    })
    : null;

  const prepareElement = (element, index = 0) => {
    if (!(element instanceof HTMLElement) || preparedElements.has(element)) return;
    preparedElements.add(element);
    element.classList.add("reveal-on-scroll");

    element.style.setProperty(
      "--reveal-delay",
      `${Math.min((index % 8) * 55, 330)}ms`
    );

    if (!observer) {
      revealElement(element);
      return;
    }

    observer.observe(element);
  };

  const prepareTree = (root = document) => {
    const elements = root instanceof HTMLElement && root.matches(revealSelector)
      ? [root, ...root.querySelectorAll(revealSelector)]
      : [...root.querySelectorAll(revealSelector)];

    elements.forEach((element, index) => prepareElement(element, index));
  };

  prepareTree();

  if ("MutationObserver" in window) {
    const mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node instanceof HTMLElement) {
            prepareTree(node);
          }
        });
      });
    });

    const main = document.querySelector("main");
    if (main) {
      mutationObserver.observe(main, { childList: true, subtree: true });
    }
  }
}

function initSectionStageReveals() {
  const bonusHeading = document.querySelector("#bonuses .bonuses-reveal-title");
  const bonusSubtitle = document.querySelector("#bonuses .bonuses-reveal-subtitle");
  const bonusCards = Array.from(document.querySelectorAll("#bonuses .bonus-reward-card"));
  const skinClubCard = document.querySelector('#bonuses .bonus-reward-card[data-bonus-id="skinclub"]');
  const primaryBonusCards = bonusCards.filter((card) => card !== skinClubCard).slice(0, 3);
  const videosHeading = document.querySelector("#videos .videos-heading-row");
  const videosCarousel = document.querySelector("#videos .videos-carousel-shell");
  const giveawaysHeading = document.querySelector("#giveaways .giveaways-heading-row");
  const giveawayCards = Array.from(document.querySelectorAll("#giveaways .giveaway-row > .giveaway-card"));

  const groups = [
    {
      name: "bonuses-heading",
      trigger: bonusHeading,
      elements: [bonusHeading, bonusSubtitle],
      delays: [0, 80]
    },
    {
      name: "bonuses-primary-cards",
      trigger: primaryBonusCards[0],
      elements: primaryBonusCards,
      delays: [0, 130, 260]
    },
    {
      name: "bonuses-skinclub-card",
      trigger: skinClubCard,
      elements: [skinClubCard],
      delays: [390]
    },
    {
      name: "videos-heading",
      trigger: videosHeading,
      elements: [videosHeading],
      delays: [0]
    },
    {
      name: "videos-carousel",
      trigger: videosCarousel,
      elements: [videosCarousel],
      delays: [0]
    },
    {
      name: "giveaways-heading",
      trigger: giveawaysHeading,
      elements: [giveawaysHeading],
      delays: [0]
    },
    {
      name: "giveaways-cards",
      trigger: giveawayCards[0],
      elements: giveawayCards,
      delays: [0, 100, 200]
    }
  ].filter((group) => group.trigger && group.elements.some(Boolean));

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let activeObservers = [];
  let activeRevealPage = null;
  const revealTimers = new WeakMap();
  const finishReveal = (element) => {
    window.clearTimeout(revealTimers.get(element));
    revealTimers.delete(element);
    element.classList.remove("is-bonus-entering");
    element.style.willChange = "auto";
  };
  const revealGroup = (group, { respectScrollDirection = true } = {}) => {
    const revealWithoutMotion = respectScrollDirection
      && document.documentElement.classList.contains("is-scrolling-up");
    group.elements.filter(Boolean).forEach((element) => {
      if (revealWithoutMotion) {
        element.classList.add("stage-reveal-without-motion");
      }

      if (activeRevealPage === "bonuses" && !prefersReducedMotion) {
        element.classList.add("is-bonus-entering");
      }
      element.classList.add("is-stage-revealed");
      const revealDelay = Number.parseInt(
        element.style.getPropertyValue("--section-stage-delay"),
        10
      ) || 0;
      revealTimers.set(element, window.setTimeout(() => finishReveal(element), 620 + revealDelay));
    });
  };

  groups.forEach((group) => {
    group.elements.filter(Boolean).forEach((element, index) => {
      element.classList.add("section-stage-reveal");
      element.dataset.sectionStage = group.name;
      const revealDelay = group.delays[index] ?? 0;
      element.style.setProperty("--section-stage-delay", `${revealDelay}ms`);
      element.style.willChange = "opacity, transform";
    });
  });

  const stopActiveObservers = () => {
    activeObservers.forEach((observer) => observer.disconnect());
    activeObservers = [];
  };

  const resetGroups = (groupsToReset) => {
    groupsToReset.forEach((group) => {
      group.elements.filter(Boolean).forEach((element) => {
        finishReveal(element);
        element.style.willChange = "opacity, transform";
        element.classList.remove("is-stage-revealed", "stage-reveal-without-motion");
      });
    });
  };

  const startScrollReveals = (pageGroups) => {
    resetGroups(pageGroups);
    // Dedicated routes scroll to the top automatically on navigation.
    const options = { respectScrollDirection: activeRevealPage === "home" };
    // Stacked cards can be a full screen apart. Keep the desktop delays, but
    // start each card's entrance only when that card reaches the viewport.
    const mobile = window.matchMedia("(max-width: 860px)").matches;
    const stages = pageGroups.flatMap(group => {
      if (!mobile || !group.name.endsWith("-cards")) return [group];
      return group.elements.map(card => ({ ...group, trigger: card, elements: [card] }));
    });
    stages.forEach((group) => {
      if (prefersReducedMotion || !("IntersectionObserver" in window)) {
        revealGroup(group, options);
        return;
      }

      const observer = new IntersectionObserver((entries) => {
        if (!activeObservers.includes(observer) || !entries.some((entry) => entry.isIntersecting)) return;
        revealGroup(group, options);
        observer.disconnect();
        activeObservers = activeObservers.filter((activeObserver) => activeObserver !== observer);
      }, {
        rootMargin: mobile ? "0px" : "0px 0px 8% 0px",
        threshold: 0.01
      });

      activeObservers.push(observer);
      // On a direct Videos visit, wait for the first cards or the unavailable message.
      const grid = activeRevealPage === "videos" && group.name === "videos-carousel"
        ? document.querySelector("#videos-grid") : null;
      if (grid && !grid.firstElementChild && "MutationObserver" in window) {
        const ready = new MutationObserver(() => {
          if (!activeObservers.includes(ready) || !grid.firstElementChild) return;
          ready.disconnect();
          activeObservers = activeObservers.filter((item) => item !== ready);
          observer.observe(group.trigger);
        });
        activeObservers.push(ready);
        ready.observe(grid, { childList: true });
      } else {
        observer.observe(group.trigger);
      }
    });
  };

  const activateCurrentPage = () => {
    const sectionPage = document.documentElement.dataset.sectionPage || "";
    const nextPage = sectionPage || "home";
    if (activeRevealPage === nextPage) return;
    if (activeRevealPage) {
      groups
        .filter((group) => group.name.startsWith(`${activeRevealPage}-`))
        .forEach((group) => group.elements.filter(Boolean).forEach(finishReveal));
    }
    activeRevealPage = nextPage;
    stopActiveObservers();
    if (sectionPage === "not-found") return;
    if (["bonuses", "videos", "giveaways"].includes(sectionPage)) {
      startScrollReveals(groups.filter((group) => group.name.startsWith(`${sectionPage}-`)));
    } else {
      startScrollReveals(groups);
    }
  };

  activateCurrentPage();
  window.addEventListener("videopower:routechange", activateCurrentPage);
}

function initPromoCodeCopy() {
  const copyButtons = Array.from(document.querySelectorAll(".promo-copy-btn, #bonuses .bonus-copy-code"));
  if (!copyButtons.length) return;

  copyButtons.forEach((copyButton) => {
    if (!(copyButton instanceof HTMLButtonElement)) return;

    const codeToCopy = String(copyButton.dataset.copyText || "").trim();
    if (!codeToCopy) return;

    const defaultLabel = copyButton.getAttribute("aria-label") || "Copy promo code VIDEOPOWER";
    const status = copyButton.querySelector(".bonus-copy-code__status");
    const isBonusCopyButton = copyButton.classList.contains("bonus-copy-code");
    let resetTimer = 0;

    const setButtonState = (label, className = "") => {
      window.clearTimeout(resetTimer);
      copyButton.dataset.copyFeedback = label;
      copyButton.setAttribute("aria-label", `${label} ${codeToCopy}`);
      if (status) {
        status.textContent = className === "is-copied"
          ? `Code ${codeToCopy} copied`
          : `Could not copy code ${codeToCopy}`;
      }
      copyButton.classList.remove("is-copying", "is-copied", "is-error");
      if (className) {
        copyButton.classList.add(className);
      }
      resetTimer = window.setTimeout(() => {
        copyButton.dataset.copyFeedback = "";
        copyButton.setAttribute("aria-label", defaultLabel);
        copyButton.classList.remove("is-copying", "is-copied", "is-error");
        if (status) status.textContent = "";
      }, 1800);
    };

    const releaseButtonState = () => {
      window.setTimeout(() => {
        copyButton.blur();
        if (window.getSelection) {
          const selection = window.getSelection();
          if (selection && selection.rangeCount > 0) {
            selection.removeAllRanges();
          }
        }
      }, 0);
    };

    const fallbackCopy = () => {
      const helperInput = document.createElement("textarea");
      helperInput.value = codeToCopy;
      helperInput.setAttribute("readonly", "");
      helperInput.style.position = "fixed";
      helperInput.style.top = "-9999px";
      helperInput.style.left = "-9999px";
      document.body.appendChild(helperInput);
      helperInput.focus();
      helperInput.select();

      let copied = false;

      try {
        document.execCommand("copy");
        copied = true;
      } catch (error) {
        copied = false;
      }

      document.body.removeChild(helperInput);
      return copied;
    };

    const copyCode = async () => {
      const copiedWithFallback = fallbackCopy();
      if (copiedWithFallback) {
        if (navigator.clipboard?.writeText) {
          void navigator.clipboard.writeText(codeToCopy).catch(() => {});
        }
        return true;
      }

      if (navigator.clipboard?.writeText) {
        try {
          const clipboardResult = Promise.resolve(navigator.clipboard.writeText(codeToCopy))
            .then(() => true)
            .catch(() => false);
          const copiedWithClipboard = await Promise.race([
            clipboardResult,
            new Promise((resolve) => window.setTimeout(() => resolve(false), 320))
          ]);
          if (copiedWithClipboard) return true;
        } catch (error) {
          // Fall through to the synchronous copy path below.
        }
      }

      return fallbackCopy();
    };

    if (isBonusCopyButton) {
      ["pointerdown", "pointerup", "mousedown", "mouseup"].forEach((eventName) => {
        copyButton.addEventListener(eventName, (event) => event.stopPropagation());
      });
      copyButton.addEventListener("dragstart", (event) => {
        event.preventDefault();
        event.stopPropagation();
      });
    }

    copyButton.addEventListener("click", async (event) => {
      if (isBonusCopyButton) event.stopPropagation();
      copyButton.classList.remove("is-copied", "is-error");
      copyButton.classList.add("is-copying");
      copyButton.dataset.copyFeedback = "COPYING";
      if (status) status.textContent = `Copying code ${codeToCopy}`;
      const copied = await copyCode();
      if (copied) {
        setButtonState("Copied!", "is-copied");
        releaseButtonState();
        return;
      }

      setButtonState("TRY AGAIN", "is-error");
      releaseButtonState();
    });

    copyButton.addEventListener("touchend", releaseButtonState, { passive: true });
    copyButton.addEventListener("pointerup", releaseButtonState, { passive: true });
  });
}

function initFaqAccordion() {
  const faqItems = Array.from(document.querySelectorAll(".faq-item"));
  if (!faqItems.length) return;

  faqItems.forEach((item) => {
    const summary = item.querySelector("summary");
    if (!(summary instanceof HTMLElement)) return;

    summary.addEventListener("click", (event) => {
      event.preventDefault();
      const isOpen = item.hasAttribute("open");

      faqItems.forEach((otherItem) => {
        if (otherItem !== item) {
          otherItem.removeAttribute("open");
        }
      });

      if (isOpen) {
        item.removeAttribute("open");
      } else {
        item.setAttribute("open", "");
      }

      window.requestAnimationFrame(() => {
        summary.blur();
        item.blur();

        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      });
    });

    summary.addEventListener("pointerup", () => {
      summary.blur();
    });
  });
}

function initSpecialsCountdown() {
  const chips = [...document.querySelectorAll(".countdown-chip[data-countdown-duration-ms], .countdown-chip[data-countdown-target]")];
  if (!chips.length) return;

  const storagePrefix = "videopower-special-countdown-session:";

  const readTargetTime = (chip) => {
    const countdownKey = String(chip.dataset.countdownKey || "").trim();
    const explicitTarget = Date.parse(String(chip.dataset.countdownTarget || "").trim());
    const durationMs = Number(chip.dataset.countdownDurationMs || 0);

    if (Number.isFinite(explicitTarget) && explicitTarget > 0) {
      return explicitTarget;
    }

    if (!Number.isFinite(durationMs) || durationMs <= 0) {
      return null;
    }

    const now = Date.now();

    if (!countdownKey) {
      return now + durationMs;
    }

    try {
      const storageKey = `${storagePrefix}${countdownKey}`;
      const savedTarget = Number(window.sessionStorage.getItem(storageKey));
      if (Number.isFinite(savedTarget) && savedTarget > now) {
        return savedTarget;
      }

      const nextTarget = now + durationMs;
      window.sessionStorage.setItem(storageKey, String(nextTarget));
      return nextTarget;
    } catch (error) {
      return now + durationMs;
    }
  };

  const countdownTargets = new Map();

  chips.forEach((chip) => {
    const targetTime = readTargetTime(chip);
    if (targetTime) {
      countdownTargets.set(chip, targetTime);
    }
  });

  if (!countdownTargets.size) return;

  const formatCountdown = (remainingMs) => {
    if (remainingMs <= 0) return "EVENT HAS ENDED";

    const totalMinutes = Math.ceil(remainingMs / 60000);
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;

    return `ENDS IN ${days}D ${hours}H ${minutes}MIN`;
  };

  const renderCountdowns = () => {
    const now = Date.now();
    countdownTargets.forEach((targetTime, chip) => {
      const remaining = targetTime - now;
      chip.textContent = formatCountdown(remaining);
      chip.dataset.countdownEnded = remaining <= 0 ? "true" : "false";
    });
  };

  renderCountdowns();
  window.setInterval(renderCountdowns, 1000);
}

function getHomeNewsMonth(date = new Date()) {
  return new Intl.DateTimeFormat("en", { month: "long", timeZone: "Europe/Riga" }).format(date).toUpperCase();
}

function initHomeNews() {
  const root = document.querySelector(".home-news");
  if (!root) return;
  const slides = [...root.querySelectorAll("[data-news-slide]")];
  const dots = [...root.querySelectorAll(".home-news__dot")];
  const parallaxSlides = [...root.querySelectorAll("[data-news-parallax]")];
  const mobileNews = window.matchMedia("(max-width: 860px)");
  const motion = window.matchMedia("(min-width: 861px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const resetParallax = (slide) => {
    slide.style.removeProperty("--news-x");
    slide.style.removeProperty("--news-y");
  };
  for (const slide of parallaxSlides) {
    slide.addEventListener("pointermove", (event) => {
      if (!motion.matches || event.pointerType !== "mouse") return;
      const bounds = slide.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const x = (event.clientX - bounds.left) / bounds.width * 2 - 1;
      const y = (event.clientY - bounds.top) / bounds.height * 2 - 1;
      slide.style.setProperty("--news-x", x.toFixed(3));
      slide.style.setProperty("--news-y", y.toFixed(3));
    }, { passive: true });
    slide.addEventListener("pointerleave", () => resetParallax(slide));
    slide.addEventListener("click", (event) => {
      if (!mobileNews.matches || event.target.closest("a, button")) return;
      const target = slide.querySelector(".home-news__partner-cta[href]");
      if (target instanceof HTMLAnchorElement) target.click();
    });
  }
  motion.addEventListener("change", () => parallaxSlides.forEach(resetParallax));
  let current = 0;
  let touchStart;
  const month = root.querySelector("[data-news-month]");
  const updateMonth = () => {
    const text = ` IN ${getHomeNewsMonth()}`;
    if (month.textContent !== text) month.textContent = text;
    month.hidden = false;
  };
  updateMonth();
  window.setInterval(updateMonth, 15000);
  document.addEventListener("visibilitychange", updateMonth);

  const show = (index, direction = "next") => {
    parallaxSlides.forEach(resetParallax);
    root.dataset ??= {};
    root.dataset.newsDirection = direction;
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => { slide.hidden = i !== current; });
    dots.forEach((dot, i) => dot.setAttribute("aria-current", String(i === current)));
  };
  root.addEventListener("animationend", (event) => {
    if (event.animationName === "home-news-fill" && event.target === dots[current]) show(current + 1);
  });
  const syncPageVisibility = () => root.classList.toggle("is-page-hidden", document.hidden);
  document.addEventListener("visibilitychange", syncPageVisibility);
  syncPageVisibility();
  root.classList.add("is-autoplay-ready");
  root.addEventListener("click", (event) => {
    const control = event.target.closest("button");
    if (!control) return;
    if (control.hasAttribute("data-news-step")) {
      const step = Number(control.dataset.newsStep);
      show(current + step, step < 0 ? "previous" : "next");
    }
  });
  root.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    show(current + (event.key === "ArrowRight" ? 1 : -1));
    root.querySelector(`[data-news-step="${event.key === "ArrowRight" ? 1 : -1}"]`)?.focus();
  });
  root.addEventListener("touchstart", (event) => {
    touchStart = event.touches.length === 1 ? event.touches[0] : undefined;
  }, { passive: true });
  root.addEventListener("touchend", (event) => {
    if (!touchStart) return;
    const { clientX, clientY } = event.changedTouches[0];
    const dx = clientX - touchStart.clientX;
    const dy = clientY - touchStart.clientY;
    touchStart = undefined;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1));
  }, { passive: true });
}

function initYoutubeVideos() {
  const container = document.getElementById("videos-grid");
  if (!container) return;

  const previousVideoButton = document.getElementById("videos-previous");
  const nextVideoButton = document.getElementById("videos-next");
  const previousChannelButton = null;
  const nextChannelButton = null;
  const channelPagination = null;

  let loadedVideosByChannel = YOUTUBE_CHANNEL_IDS.map(() => []);
  let activeChannelIndex = 0;
  let hasRenderedVideos = false;
  const MAX_RESULTS = 5;
  const FETCH_RESULTS = 15;
  const VIDEO_CHANNEL_ROTATION_MS = 12500;
  const VIDEO_CHANNEL_TRANSITION_OUT_MS = 260;
  const VIDEO_CHANNEL_TRANSITION_IN_MS = 560;
  const channelFeedUrls = YOUTUBE_CHANNEL_IDS
    .filter(Boolean)
    .map((channelId) => `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`);

  const VIDEO_RETRY_DELAY_MS = 12000;
  let retryTimer = 0;
  let rotationTimer = 0;
  let rotationDeadline = 0;
  let rotationRemainingMs = VIDEO_CHANNEL_ROTATION_MS;
  let focusReleaseTimer = 0;
  let carouselTargetIndex = 0;
  const mobileVideos = window.matchMedia("(max-width: 860px)");
  let heldVideo = null;
  const releasePointerHeldVideoCard = (event) => {
    if (!heldVideo || (event?.pointerId != null && event.pointerId !== heldVideo.pointerId)) return;
    heldVideo.card.classList.remove("is-video-pointer-held");
    heldVideo = null;
  };
  // Implicit touch capture can keep sending moves to the original card
  // even when the finger has left it. Check the actual hit target.
  container.addEventListener("pointermove", (event) => {
    if (!heldVideo || event.pointerId !== heldVideo.pointerId || !mobileVideos.matches) return;
    if (!heldVideo.card.contains(document.elementFromPoint(event.clientX, event.clientY))) {
      releasePointerHeldVideoCard(event);
    }
  }, { passive: true });
  ["pointerup", "pointercancel", "lostpointercapture", "dragend", "drop", "pagehide", "blur"].forEach((eventName) => {
    window.addEventListener(eventName, releasePointerHeldVideoCard, eventName !== "blur");
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) releasePointerHeldVideoCard();
  });
  const rotationPauseReasons = new Set();
  let channelTransitionTimer = 0;
  let channelTransitionCleanupTimer = 0;

  const channelIndicators = YOUTUBE_CHANNEL_IDS.map((channelId, index) => {
    if (!channelPagination) return null;

    const indicator = document.createElement("button");
    indicator.className = "videos-channel-indicator";
    indicator.type = "button";
    indicator.setAttribute("aria-label", `Show ${YOUTUBE_CHANNEL_NAMES[index] || `video channel ${index + 1}`}`);
    indicator.dataset.channelIndex = String(index);
    channelPagination.appendChild(indicator);
    return indicator;
  });

  function syncChannelControls() {
    const availableChannelIndexes = getAvailableChannelIndexes();
    const hasMultipleChannels = availableChannelIndexes.length > 1;

    [previousChannelButton, nextChannelButton].forEach((button) => {
      if (!button) return;
      button.disabled = !hasMultipleChannels;
      button.setAttribute("aria-disabled", String(!hasMultipleChannels));
    });

    channelIndicators.forEach((indicator, index) => {
      if (!indicator) return;
      const isAvailable = availableChannelIndexes.includes(index);
      const isActive = isAvailable && index === activeChannelIndex;
      indicator.disabled = !isAvailable;
      indicator.classList.toggle("is-active", isActive);
      indicator.setAttribute("aria-current", isActive ? "true" : "false");
      indicator.setAttribute("aria-disabled", String(!isAvailable));
    });
  }

  function renderLoading(showUnavailableMessage = false) {
    container.dataset.loading = "true";
    container.setAttribute("aria-busy", "true");
    container.innerHTML = "";

    if (showUnavailableMessage) {
      const status = document.createElement("p");
      status.className = "videos-loading-status";
      status.setAttribute("role", "status");
      const channel = document.createElement("a");
      channel.href = "https://www.youtube.com/channel/" + YOUTUBE_CHANNEL_IDS[0];
      channel.target = "_blank";
      channel.rel = "noopener noreferrer";
      channel.style.color = "#ffb000";
      channel.textContent = "Watch VideoPower 2 on YouTube";
      status.style.flexDirection = "column";
      status.style.gap = "8px";
      status.style.textAlign = "center";
      status.append("Videos are unavailable right now.", channel);
      container.appendChild(status);
    }

    syncCarouselControls();
    window.requestAnimationFrame(syncCarouselControls);
  }

  function createMeta(className, iconSrc, text) {
    const meta = document.createElement("span");
    meta.className = className;

    const icon = document.createElement(className === "video-date" ? "span" : "img");
    icon.className = className === "video-date" ? "clock-icon" : "duration-icon";
    if (className === "video-date") {
      icon.setAttribute("aria-hidden", "true");
      icon.style.maskImage = `url("${iconSrc}")`;
      icon.style.webkitMaskImage = `url("${iconSrc}")`;
    } else {
      icon.src = iconSrc;
      icon.alt = "Duration";
    }

    meta.append(icon, document.createTextNode(text));
    return meta;
  }

  function getYoutubeThumbnail(videoId, quality = "maxresdefault") {
    return videoId ? `https://i.ytimg.com/vi/${videoId}/${quality}.jpg` : "";
  }

  function setHdVideoThumbnail(image, video) {
    const videoId = video.videoId || getVideoIdFromUrl(video.url || "");
    const fallbacks = videoId
      ? [
          getYoutubeThumbnail(videoId, "maxresdefault"),
          getYoutubeThumbnail(videoId, "sddefault"),
          getYoutubeThumbnail(videoId, "hqdefault"),
          video.image
        ].filter(Boolean)
      : [video.image].filter(Boolean);
    let index = 0;

    image.src = fallbacks[index] || "";
    image.addEventListener("error", () => {
      index += 1;
      if (index < fallbacks.length) {
        image.src = fallbacks[index];
      }
    });
  }

  function resolveVideoType(video) {
    const explicitType = String(video.type || "").trim().toUpperCase();
    if (explicitType === "COMMUNITY" || explicitType === "PLAYLIST") return explicitType;
    if (explicitType === "SHORT" || explicitType === "VIDEO") return explicitType;

    const durationSeconds = Number(video.durationSeconds || 0);
    const url = String(video.url || "").toLowerCase();
    const title = String(video.title || "").toLowerCase();
    const length = String(video.length || "").toLowerCase();
    const hasVideoStyleTitle = title.includes("(") && title.includes(")");
    const hasShortStyleKeyword = /\bkills?\b/.test(title);

    const shortMatch = length.match(/(\d+)\s*min/);
    const shortMinutes = shortMatch ? Number.parseInt(shortMatch[1], 10) : Number.NaN;

    if (hasVideoStyleTitle) return "VIDEO";
    if (hasShortStyleKeyword) return "SHORT";
    if (url.includes("/shorts") || title.includes("#shorts")) return "SHORT";
    if (durationSeconds > 0 && durationSeconds <= 90) return "SHORT";
    if (durationSeconds > 90) return "VIDEO";
    if (Number.isFinite(shortMinutes) && shortMinutes < 2) return "SHORT";
    if (Number.isFinite(shortMinutes) && shortMinutes >= 2) return "VIDEO";
    if (!shortMatch && length.includes("sec")) return "SHORT";
    if (url.includes("/community")) return "COMMUNITY";
    if (url.includes("/playlists") || title.includes("playlist")) return "PLAYLIST";
    return "VIDEO";
  }

  function createCard(video, shouldAnimate = true) {
    const card = document.createElement("a");
    const videoType = resolveVideoType(video);
    card.className = shouldAnimate ? "video-card video-card--entering" : "video-card";
    card.classList.add(`video-card--type-${videoType.toLowerCase()}`);
    card.dataset.videoType = videoType;
    card.href = video.url;
    card.target = "_blank";
    card.rel = "noopener noreferrer";
    enableExternalLinkDragging(card);
    card.addEventListener("dragstart", (event) => {
      if (!mobileVideos.matches) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      card.classList.remove("is-link-dragging", "is-link-dragged", "is-touch-pressed");
    }, true);
    card.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || event.isPrimary === false) return;
      releasePointerHeldVideoCard();
      heldVideo = { card, pointerId: event.pointerId };
      card.classList.add("is-video-pointer-held");
    });
    card.addEventListener("pointerleave", (event) => {
      if (mobileVideos.matches && heldVideo?.card === card) releasePointerHeldVideoCard(event);
    });

    const image = document.createElement("img");
    setHdVideoThumbnail(image, video);
    image.alt = video.title;
    image.loading = "eager";
    image.decoding = "async";
    image.fetchPriority = "high";
    image.draggable = false;
    image.sizes = "(max-width: 680px) 100vw, (max-width: 1020px) 50vw, 440px";

    const media = document.createElement("div");
    media.className = "video-media";
    const playButton = document.createElement("span");
    playButton.className = "video-play-button";
    playButton.setAttribute("aria-hidden", "true");

    const platform = document.createElement("span");
    platform.className = "video-platform-pill";
    platform.textContent = "YouTube";
    media.append(image, playButton, platform);

    const info = document.createElement("div");
    info.className = "video-info";
    const hasDate = Boolean(video.date);

    if (!hasDate) {
      info.classList.add("video-info--compact");
      card.classList.add("video-card--fallback");
    }

    const title = document.createElement("h3");
    title.textContent = video.title;
    info.append(title);

    if (hasDate) {
      const date = createMeta(
        "video-date",
        "/assets/video-date-clock.png",
        video.date
      );
      info.append(date);
    }

    const frame = document.createElement("span");
    frame.className = "video-card__frame";
    frame.setAttribute("aria-hidden", "true");

    card.append(media, info, frame);
    return card;
  }

  function renderVideos(videos) {
    const shouldAnimateCards = document.documentElement.dataset.sectionPage !== "videos"
      && container.dataset.initialVideosRendered !== "true";
    container.innerHTML = "";
    const fragment = document.createDocumentFragment();
    videos.forEach((video, index) => {
      const card = createCard(video, shouldAnimateCards);
      if (index === 0) {
        const newest = document.createElement("span");
        newest.className = "video-newest-badge";
        newest.textContent = "Latest";
        newest.style.setProperty("color", "#111113", "important");
        newest.style.setProperty("-webkit-text-fill-color", "#111113", "important");
        card.appendChild(newest);
      }
      card.style.setProperty("--video-enter-delay", `${Math.min(index * 70, 280)}ms`);
      fragment.appendChild(card);
    });
    container.appendChild(fragment);
    container.dataset.loading = "false";
    container.setAttribute("aria-busy", "false");
    container.dataset.initialVideosRendered = "true";
    carouselTargetIndex = 0;

    if (container.dataset.initialScrollReady !== "true") {
      container.style.setProperty("scroll-snap-type", "none", "important");
      container.style.setProperty("scroll-behavior", "auto", "important");
      container.scrollLeft = 0;
      window.requestAnimationFrame(() => {
        container.scrollLeft = 0;
        window.requestAnimationFrame(() => {
          container.scrollLeft = 0;
          container.style.removeProperty("scroll-snap-type");
          container.style.removeProperty("scroll-behavior");
          container.dataset.initialScrollReady = "true";
          syncCarouselControls();
        });
      });
    }

    syncCarouselControls();
    window.requestAnimationFrame(syncCarouselControls);

    if (shouldAnimateCards) {
      window.requestAnimationFrame(() => {
        container.querySelectorAll(".video-card--entering").forEach((card) => {
          card.classList.add("is-ready");
        });
      });
    }
  }

  function formatPublishedDate(value) {
    const parsed = Date.parse(String(value || ""));
    if (Number.isNaN(parsed)) return "";

    return new Date(parsed).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric"
    });
  }

  function parseIsoDurationToSeconds(value) {
    const match = String(value || "").match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return 0;

    const days = Number.parseInt(match[1] || "0", 10);
    const hours = Number.parseInt(match[2] || "0", 10);
    const minutes = Number.parseInt(match[3] || "0", 10);
    const seconds = Number.parseInt(match[4] || "0", 10);

    return (days * 86400) + (hours * 3600) + (minutes * 60) + seconds;
  }

  function formatDurationFromSeconds(totalSeconds) {
    const secondsValue = Math.max(0, Number(totalSeconds) || 0);
    const hours = Math.floor(secondsValue / 3600);
    const minutes = Math.floor((secondsValue % 3600) / 60);
    const seconds = secondsValue % 60;
    const parts = [];

    if (hours > 0) parts.push(`${hours} H`);
    if (minutes > 0) parts.push(`${minutes} Min`);
    if (hours === 0 && minutes === 0) parts.push(`${seconds} Sec`);
    else if (seconds > 0) parts.push(`${seconds} Sec`);

    return parts.join(" ");
  }

  function getVideoIdFromUrl(value) {
    const url = String(value || "").trim();
    if (!url) return "";

    try {
      const parsed = new URL(url);
      if (parsed.searchParams.get("v")) {
        return parsed.searchParams.get("v") || "";
      }

      const pathnameParts = parsed.pathname.split("/").filter(Boolean);
      return pathnameParts[pathnameParts.length - 1] || "";
    } catch (error) {
      const match = url.match(/(?:v=|\/)([a-zA-Z0-9_-]{11})(?:[/?&#]|$)/);
      return match?.[1] || "";
    }
  }

  function normalizeFeedVideos(items) {
    return items
      .map((item) => {
        const rawLink = item.link || item.guid || item.url || "";
        const videoId = getVideoIdFromUrl(rawLink);
        const title = String(item.title || "").trim();
        const publishedValue = item.pubDate || item.published || item.isoDate || "";
        const publishedTimestamp = Date.parse(String(publishedValue || ""));
        const image =
          String(item.thumbnail || item.enclosure?.link || "").trim() ||
          getYoutubeThumbnail(videoId);

        return {
          title,
          url: videoId ? `https://www.youtube.com/watch?v=${videoId}` : rawLink,
          image,
          date: formatPublishedDate(publishedValue),
          publishedTimestamp: Number.isNaN(publishedTimestamp) ? 0 : publishedTimestamp,
          length: "",
          videoId,
          durationSeconds: 0
        };
      })
      .filter((video) => video.title && video.url);
  }

  function parseXmlVideos(xmlText) {
    const parser = new DOMParser();
    const xmlDocument = parser.parseFromString(xmlText, "application/xml");
    const entries = [...xmlDocument.querySelectorAll("entry")].slice(0, FETCH_RESULTS);

    return entries
      .map((entry) => {
        const videoId =
          entry.getElementsByTagName("yt:videoId")[0]?.textContent?.trim() ||
          entry.getElementsByTagName("videoId")[0]?.textContent?.trim() ||
          "";
        const title = entry.getElementsByTagName("title")[0]?.textContent?.trim() || "";
        const published = entry.getElementsByTagName("published")[0]?.textContent?.trim() || "";
        const publishedTimestamp = Date.parse(published);

        return {
          title,
          url: videoId ? `https://www.youtube.com/watch?v=${videoId}` : "",
          image: getYoutubeThumbnail(videoId),
          date: formatPublishedDate(published),
          publishedTimestamp: Number.isNaN(publishedTimestamp) ? 0 : publishedTimestamp,
          length: "",
          videoId,
          durationSeconds: 0
        };
      })
      .filter((video) => video.title && video.url);
  }

  function sortAndLimitVideos(videos) {
    const uniqueVideos = [...videos.reduce((map, video) => {
      const key = video.videoId || video.url;
      if (key && !map.has(key)) {
        map.set(key, video);
      }
      return map;
    }, new Map()).values()];

    return uniqueVideos
      .sort((first, second) => (second.publishedTimestamp || 0) - (first.publishedTimestamp || 0))
      .slice(0, FETCH_RESULTS);
  }

  function normalizeVideoForDisplay(video) {
    const type = resolveVideoType(video);
    return {
      ...video,
      type
    };
  }

  function getAvailableChannelIndexes() {
    return loadedVideosByChannel.flatMap((videos, index) => (
      videos.length ? [index] : []
    ));
  }

  function renderLatestVideos() {
    const availableChannelIndexes = getAvailableChannelIndexes();

    if (!availableChannelIndexes.length) {
      renderLoading(true);
      return;
    }

    const videos = loadedVideosByChannel[0]
      .slice(0, MAX_RESULTS);

    if (!videos.length) {
      renderLoading(true);
      return;
    }

    container.dataset.activeChannelName = "VIDEOPOWER 2";
    renderVideos(videos);
  }

  function getCarouselStep() {
    const firstCard = container.querySelector(".video-card");
    if (!firstCard) return container.clientWidth;

    const styles = window.getComputedStyle(container);
    const gap = Number.parseFloat(styles.columnGap || styles.gap || "0") || 0;
    // The entrance scales the shell visually, but scrolling uses layout pixels.
    return firstCard.offsetWidth + gap;
  }

  function syncCarouselControls() {
    const isLoading = container.dataset.loading === "true";
    const width = container.clientWidth;
    // A hidden section has no layout. Keep the last measured state until it returns.
    if (!isLoading && !width) return;
    const controlsDisabled = isLoading || container.scrollWidth - width <= 2;

    if (previousVideoButton) {
      previousVideoButton.disabled = controlsDisabled;
      previousVideoButton.setAttribute("aria-disabled", String(controlsDisabled));
    }

    if (nextVideoButton) {
      nextVideoButton.disabled = controlsDisabled;
      nextVideoButton.setAttribute("aria-disabled", String(controlsDisabled));
    }
  }

  function getCarouselPositions(cards = Array.from(container.querySelectorAll(".video-card:not(.skeleton)"))) {
    if (!cards.length) return [];

    const step = getCarouselStep();
    const maxScrollLeft = Math.max(0, container.scrollWidth - container.clientWidth);
    if (!Number.isFinite(step) || step <= 0 || maxScrollLeft <= 2) return [0];

    const finalPositionIndex = Math.max(1, Math.round(maxScrollLeft / step));
    return Array.from({ length: finalPositionIndex + 1 }, (_, index) => (
      index === finalPositionIndex
        ? maxScrollLeft
        : Math.min(maxScrollLeft, index * step)
    ));
  }

  function getNearestCarouselIndex(positions, scrollLeft = container.scrollLeft) {
    if (!positions.length) return 0;

    return positions.reduce((closestIndex, position, index) => (
      Math.abs(position - scrollLeft) < Math.abs(positions[closestIndex] - scrollLeft)
        ? index
        : closestIndex
    ), 0);
  }

  function moveCarousel(direction) {
    if (container.dataset.loading === "true") return;

    const cards = Array.from(container.querySelectorAll(".video-card:not(.skeleton)"));
    if (!cards.length) return;

    const positions = getCarouselPositions(cards);
    if (positions.length < 2) {
      syncCarouselControls();
      return;
    }

    carouselTargetIndex = getNearestCarouselIndex(positions);
    const targetPositionIndex = (
      carouselTargetIndex + Math.sign(direction) + positions.length
    ) % positions.length;
    carouselTargetIndex = targetPositionIndex;

    container.scrollTo({
      left: positions[targetPositionIndex],
      behavior: "auto"
    });
    window.requestAnimationFrame(syncCarouselControls);
  }

  function clearChannelTransition() {
    window.clearTimeout(channelTransitionTimer);
    window.clearTimeout(channelTransitionCleanupTimer);
    channelTransitionTimer = 0;
    channelTransitionCleanupTimer = 0;
    container.classList.remove("is-channel-leaving", "is-channel-entering");
  }

  function transitionToChannel(nextChannelIndex) {
    if (nextChannelIndex === activeChannelIndex) return;

    clearChannelTransition();
    activeChannelIndex = nextChannelIndex;
    renderLatestVideos();
  }

  function clearVideoRotationTimer() {
    window.clearTimeout(rotationTimer);
    rotationTimer = 0;
    rotationDeadline = 0;
  }

  function getNextVideoChannelIndex() {
    const availableChannelIndexes = getAvailableChannelIndexes();
    if (availableChannelIndexes.length < 2) return -1;

    const currentPosition = availableChannelIndexes.indexOf(activeChannelIndex);
    return availableChannelIndexes[
      ((currentPosition < 0 ? -1 : currentPosition) + 1) % availableChannelIndexes.length
    ];
  }

  function getPreviousVideoChannelIndex() {
    const availableChannelIndexes = getAvailableChannelIndexes();
    if (availableChannelIndexes.length < 2) return -1;

    const currentPosition = availableChannelIndexes.indexOf(activeChannelIndex);
    const safePosition = currentPosition < 0 ? 0 : currentPosition;
    return availableChannelIndexes[
      (safePosition - 1 + availableChannelIndexes.length) % availableChannelIndexes.length
    ];
  }

  function selectVideoChannel(nextChannelIndex) {
    const availableChannelIndexes = getAvailableChannelIndexes();
    if (!availableChannelIndexes.includes(nextChannelIndex) || nextChannelIndex === activeChannelIndex) return;

    transitionToChannel(nextChannelIndex);
  }

  function scheduleVideoRotation(delayMs = rotationRemainingMs) {
    clearVideoRotationTimer();
    rotationRemainingMs = Number.isFinite(delayMs) ? delayMs : VIDEO_CHANNEL_ROTATION_MS;
  }

  function pauseVideoRotation(reason) {
    if (rotationPauseReasons.has(reason)) return;

    rotationPauseReasons.add(reason);
    if (!rotationTimer) return;

    rotationRemainingMs = Math.max(0, rotationDeadline - window.performance.now());
    clearVideoRotationTimer();
  }

  function resumeVideoRotation(reason) {
    if (!rotationPauseReasons.delete(reason)) return;
    if (rotationPauseReasons.size || document.hidden) return;

    scheduleVideoRotation(rotationRemainingMs);
  }

  function startVideoRotation() {
    clearVideoRotationTimer();
    rotationRemainingMs = VIDEO_CHANNEL_ROTATION_MS;
  }

  const getVideoCardFromTarget = (target) => {
    const card = target instanceof Element ? target.closest(".video-card") : null;
    return card && container.contains(card) ? card : null;
  };

  const syncVideoHoverPause = () => {};

  container.addEventListener("focusin", (event) => {
    window.clearTimeout(focusReleaseTimer);
    if (getVideoCardFromTarget(event.target)) pauseVideoRotation("focus");
  });

  container.addEventListener("focusout", () => {
    window.clearTimeout(focusReleaseTimer);
    focusReleaseTimer = window.setTimeout(() => {
      if (!getVideoCardFromTarget(document.activeElement)) resumeVideoRotation("focus");
    }, 0);
  });

  container.addEventListener("dragstart", (event) => {
    if (getVideoCardFromTarget(event.target)) pauseVideoRotation("drag");
  }, true);

  const finishVideoDrag = () => {
    window.requestAnimationFrame(() => {
      const activeElement = document.activeElement;
      if (activeElement instanceof HTMLElement && getVideoCardFromTarget(activeElement)) {
        activeElement.blur();
      }

      syncVideoHoverPause();
      resumeVideoRotation("drag");
    });
  };

  container.addEventListener("dragend", finishVideoDrag, true);
  window.addEventListener("dragend", finishVideoDrag, true);
  window.addEventListener("drop", finishVideoDrag, true);

  previousChannelButton?.addEventListener("click", () => {
    const previousChannelIndex = getPreviousVideoChannelIndex();
    if (previousChannelIndex >= 0) selectVideoChannel(previousChannelIndex);
  });

  nextChannelButton?.addEventListener("click", () => {
    const nextChannelIndex = getNextVideoChannelIndex();
    if (nextChannelIndex >= 0) selectVideoChannel(nextChannelIndex);
  });

  channelIndicators.forEach((indicator, index) => {
    indicator?.addEventListener("click", () => selectVideoChannel(index));
  });

  previousVideoButton?.addEventListener("click", () => moveCarousel(-1));
  nextVideoButton?.addEventListener("click", () => moveCarousel(1));
  container.addEventListener("scroll", syncCarouselControls, { passive: true });
  window.addEventListener("resize", syncCarouselControls, { passive: true });
  window.addEventListener("pageshow", syncCarouselControls);
  window.addEventListener("videopower:routechange", () => {
    const page = document.documentElement.dataset.sectionPage;
    if (!page || page === "videos") window.requestAnimationFrame(syncCarouselControls);
  });
  // Also catch layout changes that do not resize the browser window.
  if (window.ResizeObserver) {
    new window.ResizeObserver(syncCarouselControls).observe(container);
  }

  async function fetchVideosFromRss2Json(channelFeedUrl) {
    const rss2JsonUrl = new URL("https://api.rss2json.com/v1/api.json");
    rss2JsonUrl.search = new URLSearchParams({
      rss_url: channelFeedUrl
    }).toString();

    const response = await fetch(rss2JsonUrl.toString(), {
      headers: {
        Accept: "application/json"
      }
    });

    if (!response.ok) throw new Error("rss2json request failed.");
    const payload = await response.json();
    const videos = normalizeFeedVideos(Array.isArray(payload.items) ? payload.items : []);
    if (!videos.length) throw new Error("rss2json returned no videos.");
    return videos;
  }

  async function fetchVideosFromXmlProxy(proxyBaseUrl, channelFeedUrl) {
    const response = await fetch(`${proxyBaseUrl}${encodeURIComponent(channelFeedUrl)}`, {
      headers: {
        Accept: "application/xml,text/xml"
      }
    });

    if (!response.ok) throw new Error("XML proxy request failed.");
    const xmlText = await response.text();
    const videos = parseXmlVideos(xmlText);
    if (!videos.length) throw new Error("XML proxy returned no videos.");
    return videos;
  }

  async function fetchVideosDirectXml(channelFeedUrl) {
    const response = await fetch(channelFeedUrl, {
      headers: {
        Accept: "application/xml,text/xml"
      }
    });

    if (!response.ok) throw new Error("Direct feed request failed.");
    const xmlText = await response.text();
    const videos = parseXmlVideos(xmlText);
    if (!videos.length) throw new Error("Direct feed returned no videos.");
    return videos;
  }

  function parseDurationFromVideoPage(htmlText) {
    const source = String(htmlText || "");
    const approxDurationMatch = source.match(/"approxDurationMs":"(\d+)"/);
    if (approxDurationMatch) {
      return Math.round(Number.parseInt(approxDurationMatch[1], 10) / 1000);
    }

    const lengthSecondsMatch = source.match(/"lengthSeconds":"(\d+)"/);
    if (lengthSecondsMatch) {
      return Number.parseInt(lengthSecondsMatch[1], 10);
    }

    const isoDurationMatch = source.match(/"duration":"(P[^"]+)"/);
    if (isoDurationMatch) {
      return parseIsoDurationToSeconds(isoDurationMatch[1]);
    }

    return 0;
  }

  async function fetchDurationFromVideoPage(proxyBaseUrl, video) {
    const videoUrl = String(video.url || "").trim();
    if (!videoUrl) throw new Error("Missing video URL.");

    const response = await fetch(`${proxyBaseUrl}${encodeURIComponent(videoUrl)}`, {
      headers: {
        Accept: "text/html,application/xhtml+xml"
      }
    });

    if (!response.ok) {
      throw new Error("Video page proxy request failed.");
    }

    const htmlText = await response.text();
    const durationSeconds = parseDurationFromVideoPage(htmlText);
    if (!durationSeconds) {
      throw new Error("Duration not found in video page.");
    }

    return durationSeconds;
  }

  async function fetchVideoDurationSeconds(video) {
    const strategies = [
      () => fetchDurationFromVideoPage("https://api.allorigins.win/raw?url=", video),
      () => fetchDurationFromVideoPage("https://api.codetabs.com/v1/proxy/?quest=", video)
    ];

    for (const strategy of strategies) {
      try {
        const durationSeconds = await strategy();
        if (durationSeconds > 0) {
          return durationSeconds;
        }
      } catch (error) {
        continue;
      }
    }

    return 0;
  }

  async function hydrateVideoDurations(videos) {
    if (!videos.length) return videos;

    const updatedVideos = await Promise.all(
      videos.map(async (video) => {
        const durationSeconds = await fetchVideoDurationSeconds(video);
        return {
          ...video,
          durationSeconds,
          length: durationSeconds > 0 ? formatDurationFromSeconds(durationSeconds) : video.length
        };
      })
    );

    return updatedVideos;
  }

  async function fetchVideosFromChannel(channelFeedUrl) {
    const strategyPromises = [
      fetchVideosFromRss2Json(channelFeedUrl),
      fetchVideosFromXmlProxy("https://api.allorigins.win/raw?url=", channelFeedUrl),
      fetchVideosFromXmlProxy("https://api.codetabs.com/v1/proxy/?quest=", channelFeedUrl),
      fetchVideosDirectXml(channelFeedUrl)
    ];

    if (typeof Promise.any === "function") {
      let timeout;
      try {
        return await Promise.race([
          Promise.any(strategyPromises),
          new Promise((_, reject) => {
            timeout = window.setTimeout(() => reject(new Error("Channel feed timed out")), 12000);
          })
        ]);
      } finally {
        window.clearTimeout(timeout);
      }
    }

    for (const strategyPromise of strategyPromises) {
      try {
        const videos = await strategyPromise;
        if (videos.length) {
          return videos;
        }
      } catch (error) {
        continue;
      }
    }

    throw new Error("No client-side video source returned channel data.");
  }

  async function fetchVideos() {
    const channelResults = await Promise.allSettled(channelFeedUrls.map(fetchVideosFromChannel));
    const channelVideos = channelResults.map((result) => (
      result.status === "fulfilled"
        ? sortAndLimitVideos(result.value).map(normalizeVideoForDisplay)
        : []
    ));

    if (channelVideos.some((videos) => videos.length)) {
      return {
        channelVideos,
        hasMissingChannel: channelVideos.some((videos) => !videos.length)
      };
    }

    throw new Error("No client-side video source returned data.");
  }

  const loadVideos = () => {
    window.clearTimeout(retryTimer);

    fetchVideos()
      .then(({ channelVideos, hasMissingChannel }) => {
        const previousPrimary = loadedVideosByChannel[0] ?? [];

        loadedVideosByChannel = channelVideos.map((videos, index) => (
          videos.length ? videos : loadedVideosByChannel[index]
        ));

        const availableChannelIndexes = getAvailableChannelIndexes();
        const primary = loadedVideosByChannel[0] ?? [];
        const primaryBecameAvailable = !previousPrimary.length && Boolean(primary.length);
        const visibleVideos = (videos) => JSON.stringify(videos.slice(0, MAX_RESULTS));
        const primaryChanged = visibleVideos(primary) !== visibleVideos(previousPrimary);

        if (!hasRenderedVideos || primaryBecameAvailable) {
          activeChannelIndex = availableChannelIndexes.includes(0)
            ? 0
            : availableChannelIndexes[0];
        }

        const shouldRenderVideos = !hasRenderedVideos || primaryChanged;
        hasRenderedVideos = true;

        if (shouldRenderVideos) {
          clearChannelTransition();
          renderLatestVideos();
        }
        if (hasMissingChannel) {
          retryTimer = window.setTimeout(loadVideos, VIDEO_RETRY_DELAY_MS);
        }
      })
      .catch(() => {
        if (!getAvailableChannelIndexes().length) {
          renderLoading(true);
        }
        retryTimer = window.setTimeout(loadVideos, VIDEO_RETRY_DELAY_MS);
      });
  };

  renderLoading();
  syncChannelControls();
  syncCarouselControls();
  loadVideos();
  window.setInterval(loadVideos, 300000);
}

function initHamburgerMenu() {
  const hamburger = document.getElementById("hamburger");
  const nav = document.getElementById("main-nav");
  if (!hamburger || !nav) return;

  const navLinks = nav.querySelectorAll("a");
  const isMobile = () => window.innerWidth <= 860;
  const desktopNavParent = nav.parentNode;
  const desktopNavNextSibling = nav.nextSibling;
  let lockedScrollY = 0;
  let pageScrollLocked = false;

  const lockPageScroll = () => {
    if (!isMobile()) return;
    document.documentElement.classList.add("menu-open");
    document.body.classList.add("menu-open");
  };

  const unlockPageScroll = () => {
    pageScrollLocked = false;
    document.documentElement.style.overflow = "";
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.right = "";
    document.body.style.left = "";
    document.body.style.width = "";
    document.body.style.overflow = "";
  };
  const syncMobileNavLayer = () => {
    if (isMobile()) {
      nav.classList.add("mobile-nav-layer");
      if (nav.parentNode !== document.body) document.body.appendChild(nav);
      return;
    }

    nav.classList.remove("mobile-nav-layer");
    if (desktopNavParent && nav.parentNode !== desktopNavParent) {
      const referenceNode = desktopNavNextSibling?.parentNode === desktopNavParent
        ? desktopNavNextSibling
        : null;
      desktopNavParent.insertBefore(nav, referenceNode);
    }
  };
  const releaseFocus = (element) => {
    if (!(element instanceof HTMLElement)) return;
    window.setTimeout(() => {
      element.blur();
    }, 0);
  };

  function syncNavAccessibility() {
    const mobile = isMobile();
    const isOpen = nav.classList.contains("show");
    nav.setAttribute("aria-hidden", mobile && !isOpen ? "true" : "false");
    if ("inert" in nav) {
      nav.inert = mobile && !isOpen;
    }
  }

  function openMenu() {
    hamburger.classList.add("active");
    nav.classList.add("show");
    document.documentElement.classList.add("vp-mobile-menu-open");
    document.body.classList.add("vp-mobile-menu-open");
    lockPageScroll();
    hamburger.setAttribute("aria-expanded", "true");
    hamburger.setAttribute("aria-label", "Close navigation");
    nav.scrollTop = 0;
    syncNavAccessibility();
  }

  function closeMenu() {
    hamburger.classList.remove("active");
    nav.classList.remove("show");
    document.documentElement.classList.remove("menu-open");
    document.body.classList.remove("menu-open");
    document.documentElement.classList.remove("vp-mobile-menu-open");
    document.body.classList.remove("vp-mobile-menu-open");
    unlockPageScroll();
    hamburger.setAttribute("aria-expanded", "false");
    hamburger.setAttribute("aria-label", "Open navigation");
    releaseFocus(hamburger);
    syncNavAccessibility();
  }

  function toggleMenu() {
    if (nav.classList.contains("show")) closeMenu();
    else openMenu();
  }

  hamburger.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleMenu();
  });

  hamburger.addEventListener("touchend", () => {
    releaseFocus(hamburger);
  }, { passive: true });

  hamburger.addEventListener("pointerup", () => {
    releaseFocus(hamburger);
  });

  hamburger.addEventListener("pointercancel", () => {
    releaseFocus(hamburger);
  });

  hamburger.addEventListener("mouseleave", () => {
    releaseFocus(hamburger);
  });

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (isMobile()) closeMenu();
      releaseFocus(link);
    });
  });

  nav.addEventListener("click", (event) => {
    if (!isMobile()) return;
    if (event.target === nav) {
      closeMenu();
    }
  });

  document.addEventListener("click", (event) => {
    if (!nav.classList.contains("show")) return;
    if (
      !nav.contains(event.target)
      && !hamburger.contains(event.target)
    ) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("show")) {
      closeMenu();
    }
  });

  window.addEventListener("hashchange", () => {
    if (isMobile()) closeMenu();
  });

  window.addEventListener("resize", debounce(() => {
    if (!isMobile()) {
      closeMenu();
      syncMobileNavLayer();
    } else {
      syncMobileNavLayer();
      syncNavAccessibility();
    }
  }, 120));

  syncMobileNavLayer();
  syncNavAccessibility();
}

function debounce(callback, delay) {
  let timeoutId = 0;

  return (...args) => {
    window.clearTimeout(timeoutId);
    timeoutId = window.setTimeout(() => callback(...args), delay);
  };
}

function initButtonSounds() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  const SOUND_PRESETS = {
    partners: [
      { frequency: 320, duration: 0.03, volume: 0.042, type: "triangle" },
      { frequency: 430, duration: 0.045, volume: 0.03, type: "sine", delay: 0.014 }
    ],
    videos: [
      { frequency: 520, duration: 0.028, volume: 0.044, type: "triangle" },
      { frequency: 720, duration: 0.05, volume: 0.032, type: "sine", delay: 0.016 }
    ],
    specials: [
      { frequency: 410, duration: 0.03, volume: 0.038, type: "triangle" },
      { frequency: 620, duration: 0.048, volume: 0.03, type: "triangle", delay: 0.016 }
    ],
    giveaways: [
      { frequency: 520, duration: 0.032, volume: 0.05, type: "square" },
      { frequency: 760, duration: 0.05, volume: 0.038, type: "triangle", delay: 0.016 },
      { frequency: 960, duration: 0.045, volume: 0.028, type: "sine", delay: 0.042 }
    ],
    bonus: [
      { frequency: 300, duration: 0.036, volume: 0.052, type: "square" },
      { frequency: 540, duration: 0.045, volume: 0.04, type: "square", delay: 0.015 },
      { frequency: 860, duration: 0.055, volume: 0.03, type: "triangle", delay: 0.04 }
    ],
    social: [
      { frequency: 430, duration: 0.032, volume: 0.036, type: "triangle" },
      { frequency: 610, duration: 0.05, volume: 0.026, type: "sine", delay: 0.016 }
    ],
    logo: [
      { frequency: 350, duration: 0.03, volume: 0.038, type: "triangle" },
      { frequency: 510, duration: 0.048, volume: 0.028, type: "sine", delay: 0.014 }
    ],
    action: [
      { frequency: 470, duration: 0.03, volume: 0.042, type: "square" },
      { frequency: 670, duration: 0.046, volume: 0.03, type: "triangle", delay: 0.015 }
    ],
    menu: [
      { frequency: 250, duration: 0.024, volume: 0.032, type: "triangle" },
      { frequency: 380, duration: 0.036, volume: 0.022, type: "sine", delay: 0.012 }
    ]
  };

  let audioContext = null;
  let lastPlayedControl = null;
  let lastPlayedAt = 0;

  function getAudioContext() {
    if (!audioContext) {
      audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
      void audioContext.resume().catch(() => undefined);
    }

    return audioContext;
  }

  function playSound(presetName) {
    try {
      const context = getAudioContext();
      const preset = SOUND_PRESETS[presetName] || SOUND_PRESETS.action;
      const now = context.currentTime;

      preset.forEach((tone) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const startAt = now + (tone.delay || 0);
        const endAt = startAt + tone.duration;

        oscillator.type = tone.type || "triangle";
        oscillator.frequency.setValueAtTime(tone.frequency, startAt);
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(tone.volume, startAt + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(startAt);
        oscillator.stop(endAt + 0.01);
      });
    } catch (error) {
      console.warn("Button sound playback failed.", error);
    }
  }

  function resolvePreset(control) {
    const href = String(control.getAttribute("href") || "").toLowerCase();

    if (control.matches(".hamburger, .giveaway-arrow")) return "menu";
    if (control.matches(".video-card")) return "videos";
    if (control.matches("#promo-code, .promo-copy-btn")) return "bonus";
    if (control.matches(".social-icon")) return "social";
    if (href.endsWith("#bonuses")) return "partners";
    if (href.endsWith("#videos")) return "videos";
    if (href.endsWith("#specials")) return "specials";
    if (href.endsWith("#giveaways")) return "giveaways";
    if (control.matches(".main-nav a, .footer-nav a")) {
      return "action";
    }
    if (control.matches(".enter-btn")) return "giveaways";
    if (control.matches(".promo-banner")) return "specials";
    if (control.matches(".code-block a")) return "bonus";

    if (
      href.includes("youtube") ||
      href.includes("x.com") ||
      href.includes("twitter") ||
      href.includes("fourthwall")
    ) {
      return "social";
    }

    if (
      href.includes("hellca") ||
      href.includes("skinbaron") ||
      href.includes("skin.club")
    ) {
      return "bonus";
    }

    return "action";
  }

  function triggerSound(control) {
    const now = window.performance.now();
    if (control === lastPlayedControl && now - lastPlayedAt < 160) return;
    lastPlayedControl = control;
    lastPlayedAt = now;
    playSound(resolvePreset(control));

    if (control.matches(".giveaway-arrow")) {
      delete control.dataset.soundReady;
    }
  }

  function findSoundControl(event) {
    const control = event.target.closest(
      ".main-nav a, .footer-nav a, .btn, .promo-copy-btn, .video-card, #promo-code, .social-icon, .code-block a, .bonus-reward-card__button, .bonus-reward-card__surface-link, .news-team-action, .promo-banner, .giveaway-arrow, .hamburger"
    );

    if (!control) return null;
    if (control.matches(".main-nav a") && (event.button !== 0 || control.getAttribute("aria-disabled") === "true")) return null;
    if (event.type === "pointerdown" && control.matches(".giveaway-arrow")) return null;
    if (control.matches(".giveaway-arrow")) {
      const allowOneSuccessfulClickSound = control.dataset.soundReady === "true";
      if (control.disabled && !allowOneSuccessfulClickSound) return null;
    }

    return control;
  }

  document.addEventListener("pointerdown", (event) => {
    const control = findSoundControl(event);
    if (!control) return;
    triggerSound(control);
  });

  document.addEventListener("click", (event) => {
    const control = findSoundControl(event);
    if (!control) return;
    triggerSound(control);
  });
}

function initLogoHop() {
  const logoLink = document.querySelector(".logo-link");
  if (!logoLink) return;

  const press = () => {
    logoLink.classList.add("is-pressed");
  };

  const release = () => {
    window.setTimeout(() => {
      logoLink.classList.remove("is-pressed");
    }, 120);
  };

  logoLink.addEventListener("pointerdown", press);
  logoLink.addEventListener("click", release);
  logoLink.addEventListener("pointerup", release);
  logoLink.addEventListener("pointerleave", () => {
    logoLink.classList.remove("is-pressed");
  });
}

function initMobileStaticInteractions() {
  const mobileQuery = window.matchMedia("(max-width: 860px)");
  const savedInlineStyles = new WeakMap();
  const visuallyLockedElements = new Set();
  const settleTokens = new WeakMap();
  const transientClasses = [
    "is-touch-pressed",
    "is-card-hovered",
    "is-card-pressing",
    "is-card-clicked",
    "is-card-mouse-held",
    "is-card-drag-locked",
    "is-card-dragging",
    "is-card-dragged",
    "is-card-pressed",
    "is-card-holding",
    "is-return-resting",
    "is-news-action-pressing",
    "is-news-action-dragging",
    "is-news-link-dragging",
    "is-news-action-resting",
    "is-link-drag-ready",
    "is-link-dragging",
    "is-link-dragged",
    "is-video-pressing"
  ];
  const staticRootSelector = [
    "#bonuses .bonus-reward-card",
    "#news .news-team-member",
    "#news .news-team-action",
    "#videos .video-card",
    "#giveaways .giveaway-card--featured-carousel",
    ".main-footer .footer-nav-link",
    ".main-footer .footer-social-links a"
  ].join(", ");
  const mobileNoDragSelector = [
    "#bonuses .bonus-reward-card__surface-link",
    "#news .news-team-action",
    "#videos .video-card",
    "#giveaways .giveaway-card--featured-carousel",
    "#giveaways .giveaway-card--featured-carousel .hellcase-giveaway-watermark",
    "#giveaways .giveaway-card--featured-carousel .hellcase-giveaway-watermark-mobile",
    ".main-footer .footer-nav-link",
    ".main-footer .footer-social-links a"
  ].join(", ");
  const mobileVisualLocks = [
    // Keep the artwork fixed on touch. The outer card owns the entrance.
    {
      selector: "#giveaways .giveaway-card--featured-carousel .giveaway-image-wrapper",
      styles: {
        animation: "none",
        rotate: "0deg",
        scale: "1",
        transform: "none",
        transition: "none",
        translate: "0 0",
        "will-change": "auto"
      }
    },
    {
      selector: "#giveaways .giveaway-card--featured-carousel .hellcase-giveaway-watermark",
      styles: {
        animation: "none",
        "backface-visibility": "hidden",
        bottom: "auto",
        display: "none",
        filter: "brightness(0) saturate(0) invert(1) drop-shadow(0 10px 18px rgba(0, 0, 0, 0.28))",
        height: "76%",
        inset: "auto",
        left: "12%",
        margin: "0",
        "object-fit": "contain",
        "object-position": "center",
        opacity: "1",
        "pointer-events": "none",
        position: "absolute",
        right: "12%",
        rotate: "0deg",
        scale: "1",
        top: "18%",
        "touch-action": "none",
        transform: "none",
        "transform-origin": "50% 50%",
        transition: "none",
        translate: "0 0",
        "user-select": "none",
        "-webkit-touch-callout": "none",
        "-webkit-user-drag": "none",
        width: "76%",
        "will-change": "auto"
      }
    },
    {
      selector: "#giveaways .giveaway-card--featured-carousel .hellcase-giveaway-watermark-mobile",
      styles: {
        animation: "none",
        "backface-visibility": "hidden",
        display: "block",
        filter: "brightness(0) saturate(0) invert(1) drop-shadow(0 10px 18px rgba(0, 0, 0, 0.28))",
        height: "228px",
        left: "12%",
        margin: "0",
        "object-fit": "contain",
        "object-position": "center",
        opacity: "1",
        "pointer-events": "none",
        position: "absolute",
        right: "12%",
        rotate: "0deg",
        scale: "1",
        top: "54px",
        "touch-action": "none",
        transform: "none",
        transition: "none",
        translate: "0 0",
        "user-select": "none",
        "-webkit-touch-callout": "none",
        "-webkit-user-drag": "none",
        width: "76%",
        "will-change": "auto",
        "z-index": "1"
      }
    },
    {
      selector: "#videos .video-card, #videos .video-card .video-info, #videos .video-card .video-card__frame, #videos .video-card .video-media img",
      styles: {
        animation: "none",
        rotate: "0deg",
        scale: "1",
        transform: "none",
        transition: "none",
        translate: "0 0",
        "will-change": "auto"
      }
    },
    {
      selector: "#news .news-team-member",
      styles: {
        animation: "none",
        filter: "none",
        rotate: "0deg",
        scale: "1",
        transform: "none",
        transition: "none",
        translate: "0 0",
        "will-change": "auto"
      }
    },
    {
      selector: "#news .news-team-member__avatar, #news .news-team-member__glow",
      styles: {
        animation: "none",
        filter: "none",
        rotate: "0deg",
        scale: "1",
        transform: "none",
        transition: "none",
        translate: "0 0",
        "will-change": "auto"
      }
    },
    {
      selector: ".main-footer .footer-social-links a, .main-footer .footer-social-links a *",
      styles: {
        animation: "none",
        "background-clip": "border-box",
        "background-image": "none",
        filter: "none",
        rotate: "0deg",
        scale: "1",
        "text-shadow": "none",
        transform: "none",
        transition: "none",
        translate: "0 0",
        "-webkit-background-clip": "border-box"
      }
    }
  ];

  const lockInlineStyles = (element, styles) => {
    if (!(element instanceof HTMLElement)) return;

    let savedStyles = savedInlineStyles.get(element);
    if (!savedStyles) {
      savedStyles = new Map();
      savedInlineStyles.set(element, savedStyles);
      visuallyLockedElements.add(element);
    }

    Object.entries(styles).forEach(([property, value]) => {
      if (!savedStyles.has(property)) {
        savedStyles.set(property, {
          value: element.style.getPropertyValue(property),
          priority: element.style.getPropertyPriority(property)
        });
      }
      element.style.setProperty(property, value, "important");
    });
  };

  const restoreInlineStyles = () => {
    visuallyLockedElements.forEach((element) => {
      const savedStyles = savedInlineStyles.get(element);
      if (!savedStyles) return;

      savedStyles.forEach(({ value, priority }, property) => {
        if (value) {
          element.style.setProperty(property, value, priority);
        } else {
          element.style.removeProperty(property);
        }
      });
      savedInlineStyles.delete(element);
    });
    visuallyLockedElements.clear();
  };

  const syncMobileVisualLocks = (scope = document) => {
    if (!mobileQuery.matches) {
      restoreInlineStyles();
      return;
    }

    mobileVisualLocks.forEach(({ selector, styles }) => {
      const elements = [];
      if (scope instanceof Element && scope.matches(selector)) {
        elements.push(scope);
      }
      if (typeof scope.querySelectorAll === "function") {
        elements.push(...scope.querySelectorAll(selector));
      }
      elements.forEach((element) => lockInlineStyles(element, styles));
    });
  };

  const clearTransientStates = (scope = document) => {
    if (!mobileQuery.matches) return;
    const elements = [];

    if (scope instanceof Element && scope.matches(staticRootSelector)) {
      elements.push(scope);
    }

    if (typeof scope.querySelectorAll === "function") {
      elements.push(...scope.querySelectorAll(staticRootSelector));
    }

    elements.forEach((element) => {
      element.classList.remove(...transientClasses);
      if (element.matches("#news .news-team-action")) {
        delete element.dataset.awaitingReturn;
      }
      if (element instanceof HTMLElement && element.matches(":focus")) {
        element.blur();
      }
    });
  };

  const syncDraggableState = (scope = document) => {
    const links = [];

    if (scope instanceof HTMLElement && scope.matches(mobileNoDragSelector)) {
      links.push(scope);
    }

    if (typeof scope.querySelectorAll === "function") {
      links.push(...scope.querySelectorAll(mobileNoDragSelector));
    }

    links.forEach((link) => {
      if (!(link instanceof HTMLElement)) return;
      const isMobile = mobileQuery.matches;
      if (!(link instanceof HTMLAnchorElement)) {
        link.draggable = false;
        link.setAttribute("draggable", "false");
        link.style.setProperty("-webkit-user-drag", "none", "important");
        link.style.setProperty("user-select", "none", "important");
        return;
      }
      link.draggable = !isMobile;
      link.setAttribute("draggable", String(!isMobile));
      link.style.setProperty("-webkit-user-drag", isMobile ? "none" : "element", "important");
      link.style.setProperty("user-select", "none", "important");
      if (isMobile) {
        link.classList.remove(...transientClasses);
        if (link.matches(".bonus-reward-card__surface-link")) delete link.dataset.wasDragged;
      }
    });
  };

  const syncMode = () => {
    document.documentElement.classList.toggle("is-mobile-static-ui", mobileQuery.matches);
    syncDraggableState();
    clearTransientStates();
    syncMobileVisualLocks();
  };

  const clearFromEvent = (event) => {
    if (!mobileQuery.matches) return;
    const target = event.target instanceof Element
      ? event.target.closest(staticRootSelector)
      : null;
    if (!target) return;
    const settleToken = (settleTokens.get(target) || 0) + 1;
    settleTokens.set(target, settleToken);
    const settleTarget = () => {
      if (settleTokens.get(target) !== settleToken) return;
      clearTransientStates(target);
      syncMobileVisualLocks(target);
    };
    settleTarget();
    window.queueMicrotask(settleTarget);
    window.requestAnimationFrame(() => {
      settleTarget();
      window.requestAnimationFrame(settleTarget);
    });
    window.setTimeout(settleTarget, 80);
  };

  document.addEventListener("pointerdown", clearFromEvent, { capture: true, passive: true });
  document.addEventListener("pointerup", clearFromEvent, { capture: true, passive: true });
  document.addEventListener("pointercancel", clearFromEvent, { capture: true, passive: true });
  document.addEventListener("touchstart", clearFromEvent, { capture: true, passive: true });
  document.addEventListener("touchend", clearFromEvent, { capture: true, passive: true });
  document.addEventListener("click", clearFromEvent, { capture: true, passive: true });
  document.addEventListener("contextmenu", clearFromEvent, { capture: true });
  document.addEventListener("dragstart", (event) => {
    if (!mobileQuery.matches || !(event.target instanceof Element)) return;
    const artworkTarget = event.target.closest(
      "#videos .video-card, #giveaways .giveaway-img-carousel .giveaway-img"
    );
    if (artworkTarget) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    const giveawayLogoTarget = event.target.closest(
      "#giveaways .giveaway-card--featured-carousel, #giveaways .giveaway-card--featured-carousel .hellcase-giveaway-watermark"
    );
    if (!giveawayLogoTarget) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    clearTransientStates(giveawayLogoTarget);
    syncMobileVisualLocks(giveawayLogoTarget);
  }, true);

  const observer = new MutationObserver((records) => {
    if (!mobileQuery.matches) return;
    records.forEach((record) => {
      record.addedNodes.forEach((node) => {
        if (!(node instanceof Element)) return;
        syncDraggableState(node);
        clearTransientStates(node);
        syncMobileVisualLocks(node);
      });
    });
  });

  observer.observe(document.body, { childList: true, subtree: true });
  if (typeof mobileQuery.addEventListener === "function") {
    mobileQuery.addEventListener("change", syncMode);
  } else if (typeof mobileQuery.addListener === "function") {
    mobileQuery.addListener(syncMode);
  }
  window.addEventListener("pageshow", syncMode);
  window.addEventListener("focus", syncMode);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) syncMode();
  });
  syncMode();
}
