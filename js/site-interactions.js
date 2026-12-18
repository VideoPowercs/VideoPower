(() => {
  const explore = document.querySelector('[data-explore-scroll]');
  const bonuses = document.querySelector('#bonuses');
  if (explore && bonuses) {
    const mobile = matchMedia('(max-width: 860px)');
    const header = document.querySelector('.main-header');
    const title = bonuses.querySelector('.bonuses-reveal-title');
    const firstCard = bonuses.querySelector('.bonus-reward-card');

    const destination = () => {
      const bar = header?.getBoundingClientRect();
      if (!mobile.matches || !title) {
        return window.scrollY + bonuses.getBoundingClientRect().top - (bar?.height || 0) - 24;
      }

      // The title and card scale around their centers during the entrance animation.
      const bounds = title.getBoundingClientRect();
      const titleTop = bounds.top + (bounds.height - title.offsetHeight) / 2;
      const headerBottom = bar?.bottom || 0;
      let gap = 32;
      if (firstCard) {
        const card = firstCard.getBoundingClientRect();
        const cardBottom = card.bottom + (firstCard.offsetHeight - card.height) / 2;
        const height = window.visualViewport?.height || window.innerHeight;
        const room = height - headerBottom - (cardBottom - titleTop) - 16;
        gap = Math.max(12, Math.min(gap, room));
      }
      return Math.round(window.scrollY + titleTop - headerBottom - gap);
    };

    let pending;
    explore.addEventListener('click', (event) => {
      event.preventDefault();
      pending?.abort();
      const top = destination();
      if (mobile.matches && 'onscrollend' in document) {
        // The mobile browser toolbar can resize the hero while the page scrolls.
        const controller = new AbortController();
        pending = controller;
        const options = { once: true, passive: true, signal: controller.signal };
        const cancel = () => controller.abort();
        for (const type of ['touchstart', 'pointerdown', 'wheel', 'keydown']) {
          window.addEventListener(type, cancel, options);
        }
        document.addEventListener('scrollend', () => {
          cancel();
          if (!mobile.matches || document.documentElement.dataset.sectionPage) return;
          const adjusted = destination();
          if (Math.abs(adjusted - window.scrollY) > 1) {
            window.scrollTo({ top: adjusted, behavior: 'instant' });
          }
        }, options);
        window.setTimeout(cancel, 2000);
      }
      window.scrollTo({ top, behavior: 'smooth' });
    });
  }

  const syncNavigation = () => {
    document.querySelectorAll('.hero-explore').forEach((link) => {
      link.draggable = false;
      link.style.setProperty('-webkit-user-drag', 'none', 'important');
    });
    document.querySelectorAll('.main-header a, #main-nav a, .main-footer a').forEach((link) => {
      link.draggable = false;
      link.style.setProperty('-webkit-user-drag', 'none', 'important');
      link.querySelectorAll('img').forEach((image) => { image.draggable = false; });
    });
  };
  document.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  }, true);
  document.addEventListener('dragstart', (event) => {
    if (event.target instanceof Element && event.target.closest('img, a[href]')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
  }, true);
  syncNavigation();
  document.addEventListener('DOMContentLoaded', syncNavigation);
  // Run after the legacy responsive navigation has applied its own styles.
  matchMedia('(max-width: 860px)').addEventListener('change', () => queueMicrotask(syncNavigation));
  window.addEventListener('pageshow', syncNavigation);

  const copyButton = document.querySelector('.footer-code-copy');
  if (copyButton) {
    copyButton.addEventListener('dragstart', (event) => event.preventDefault());
    copyButton.addEventListener('pointercancel', () => copyButton.blur());
  }

  document.querySelectorAll('.footer-partnership-email').forEach((email) => {
    let downAt = 0;
    let wasLongPress = false;
    const isMobile = () => matchMedia('(max-width: 860px), (pointer: coarse)').matches;
    email.addEventListener('contextmenu', (event) => {
      if (isMobile()) { event.preventDefault(); wasLongPress = true; }
    });
    email.addEventListener('pointerdown', () => { downAt = performance.now(); wasLongPress = false; });
    email.addEventListener('pointerup', () => {
      if (isMobile() && performance.now() - downAt > 450) wasLongPress = true;
    });
    email.addEventListener('click', (event) => {
      if (isMobile() && wasLongPress) { event.preventDefault(); event.stopImmediatePropagation(); }
    }, true);
  });
})();
