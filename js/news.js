(() => {
  const root = document.getElementById("vp-news");
  if (!root) return;
  const host = window;
  const mobile = window.matchMedia("(max-width: 860px)");
  const dateFormat = new Intl.DateTimeFormat("en-US", {month:"long", day:"numeric", year:"numeric", timeZone:"UTC"});
  const art = {
    brand: ["videopowercodes-website-logo.png"]
  };
  const icons = {
    arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5V3H3v12h2"/>'
  };
  const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`;
  const readMore = `<span class="n-cta">READ MORE ${icon("arrow")}</span>`;
  const escape = value => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
  let stories, loading;
  let filter = "All";
  let wasNews = false;
  let renderedSlug = null;
  let readingObserver;
  let copyTimer;

  // Use one key per article so opening two stories in different tabs is safe.
  const readPrefix = "vpc:news:read:";
  const sessionReads = new Set();
  const newsLink = document.querySelector('#main-nav > a[data-section-target="news"]');
  function markRead(slug) {
    try {
      localStorage.setItem(readPrefix + slug, "1");
    } catch {
      sessionReads.add(slug);
    }
  }

  function isRead(slug) {
    if (sessionReads.has(slug)) return true;
    try {
      return localStorage.getItem(readPrefix + slug) === "1";
    } catch {
      return false;
    }
  }

  function updateUnread() {
    if (!stories) return;
    const unread = new Set(stories.filter(s => !isRead(s.slug)).map(s => s.slug));
    if (newsLink) {
      newsLink.toggleAttribute("data-unread", unread.size > 0);
      if (unread.size) newsLink.setAttribute("aria-label", "News, unread articles");
      else newsLink.removeAttribute("aria-label");
    }
    for (const card of root.querySelectorAll("a[data-slug]")) {
      const fresh = unread.has(card.dataset.slug);
      card.toggleAttribute("data-unread", fresh);
      if (fresh) card.setAttribute("aria-description", "Unread article");
      else card.removeAttribute("aria-description");
    }
    if (renderedSlug === "") filterCards();
  }

  // The header and the News page share one request, including on direct article visits.
  const refreshMs = 5 * 60 * 1000;
  let checkedAt = 0;
  async function loadStories() {
    if (loading) return loading;
    if (stories && Date.now() - checkedAt < refreshMs) return;
    loading = fetch("/news-stories.json", {cache:"no-cache"})
      .then(response => {
        if (!response.ok) throw new Error("Cannot load news");
        return response.json();
      })
      .then(items => {
        if (!Array.isArray(items) || !items.length) throw new Error("No news");
        // Refresh a changed list without interrupting an open article.
        if (renderedSlug === "" && (items.length !== stories.length || items.some((s, i) => s.slug !== stories[i].slug || s.category !== stories[i].category))) {
          renderedSlug = null;
        }
        stories = items;
        checkedAt = Date.now();
      })
      .finally(() => { loading = null; });
    return loading;
  }

  const theme = story => story.theme === "arctic" ? " n-arctic" : "";
  function illustration(story, eager = false) {
    const images = art[story.art].map(file =>
      `<img alt="" draggable="false" loading="${eager ? "eager" : "lazy"}" src="/assets/${file}">`).join("");
    return `<div aria-hidden="true" class="n-art n-${story.art}">
      <div class="n-orbit"></div><div class="n-objects">${images}</div></div>`;
  }
  function meta(story) {
    const words = [story.summary, ...story.sections.flat(), story.closing].filter(Boolean).join(" ").split(/\s+/).length;
    return `<div class="n-meta"><time datetime="${story.date}">${dateFormat.format(new Date(story.date))}</time>
      <span>${icon("clock")}${Math.ceil(words/200)} min read</span></div>`;
  }
  function card(story) {
    return `<a class="n-card${theme(story)}" data-story data-slug="${escape(story.slug)}" data-category="${escape(story.category)}" draggable="false" href="/news/${story.slug}/" target="_top">
      ${illustration(story)}
      <div class="n-info">
        <div class="n-category">${escape(story.category)}</div>
        <h3>${escape(story.title)}</h3><p>${escape(story.summary)}</p>
        <div class="n-bottom">${meta(story)}${readMore}</div>
      </div></a>`;
  }
  function filterCards() {
    // Count and filter the same set of stories, including the featured one.
    // Keep matching elements mounted to preserve their snow and hover effects.
    const counts = new Map([["All", 0], ["Unread", 0]]);
    for (const card of root.querySelectorAll("a[data-slug]")) {
      const category = card.dataset.category;
      const unread = card.hasAttribute("data-unread");
      counts.set("All", counts.get("All") + 1);
      counts.set(category, (counts.get(category) || 0) + 1);
      if (unread) counts.set("Unread", counts.get("Unread") + 1);
      card.hidden = filter === "Unread" ? !unread : filter !== "All" && category !== filter;
      if (card.hidden && card.matches(".n-feature")) card.classList.add("n-skip-intro");
    }
    for (const button of root.querySelectorAll("[data-filter]")) {
      const key = button.dataset.filter;
      button.setAttribute("aria-pressed", String(key === filter));
      button.querySelector(".n-count").textContent = "(" + (counts.get(key) || 0) + ")";
    }
    root.querySelector(".n-empty").hidden = counts.get(filter) !== 0;
  }
  function listing() {
    const featured = stories[0];
    const categories = ["All", ...new Set(stories.map(s => s.category)), "Unread"];
    if (!categories.includes(filter)) filter = "All";
    root.innerHTML = `<div class="n-intro">
      <h1>Read <span>News</span></h1>
      <p>Latest news about VideoPowerCodes.</p>
    </div>
    <a class="n-feature${theme(featured)}" href="/news/${featured.slug}/" data-slug="${escape(featured.slug)}" data-category="${escape(featured.category)}" data-story draggable="false" target="_top">
      ${illustration(featured, true)}
      <div class="n-lead">
        <div class="n-kicker">FEATURED NEWS</div>
        <h2>${escape(featured.title)}</h2>
        <p>${escape(featured.summary)}</p>
        ${meta(featured)}
        ${readMore}
      </div>
    </a>
    <div class="n-bar"><h2>Latest <span>News</span></h2>
      <div class="n-tabs" role="group" aria-label="Filter latest news">
        ${categories.map(c => `<button type="button" data-filter="${escape(c)}">${escape(c)} <span class="n-count"></span></button>`).join("")}
      </div></div>
    <p class="n-empty" role="status" hidden>You’re all caught up!</p>
    <div class="n-grid" aria-live="polite">${stories.slice(1).map(card).join("")}</div>`;
  }

  function storyLink(url, label) {
    if (!url) return "";
    const target = url.startsWith("/") ? 'target="_top"' : 'target="_blank" rel="noopener noreferrer"';
    return `<a class="n-link" href="${escape(url)}" ${target}>${escape(label)}</a>`;
  }

  function revealArticleSections() {
    if (!window.IntersectionObserver || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new window.IntersectionObserver(entries => {
      if (observer !== readingObserver) return;
      let delay = 0;
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        target.style.setProperty("--reading-delay", `${delay}ms`);
        target.classList.replace("n-waiting", "n-in-view");
        delay = Math.min(delay + 80, 240);
      }
    });
    readingObserver = observer;
    root.querySelectorAll(".n-body > *").forEach(block => {
      block.classList.add("n-waiting");
      observer.observe(block);
    });
  }

  function detail(item) {
    const other = stories.filter(s => s !== item).slice(0,3);
    root.innerHTML = `<article class="n-reader${theme(item)}">
      <div class="n-tools"><a href="/news/" target="_top" data-story draggable="false">${icon("arrow")} All news</a>
      <button type="button" data-copy aria-live="polite">${icon("copy")} Copy link</button></div>
      <div class="n-headline">
        <div class="n-category">${escape(item.category)}</div>
        <h1>${escape(item.title)}</h1>${meta(item)}
      </div>
      ${illustration(item,true)}
      <div class="n-body"><p>${escape(item.summary)}</p>
        ${item.sections.map(([title,text,url,label]) => `<div class="n-section">
          <h2>${escape(title)}</h2><p>${escape(text).replaceAll("\n\n", "</p><p>")}</p>
          ${storyLink(url,label)}</div>`).join("")}
        ${item.closing ? `<p class="n-closing"><strong>${escape(item.closing)}</strong></p>` : ""}
      </div>
    </article>
    ${other.length ? `<div class="n-bar"><h2>More <span>News</span></h2></div>
    <div class="n-grid">${other.map(card).join("")}</div>` : ""}`;
    revealArticleSections();
  }

  // Read every animated value before changing any style so a press mid-hover
  // holds the exact frame, even when the pointer leaves the link.
  function freezeNewsControl(control) {
    const values = {};
    const capture = (name, node, property) => {
      if (node) values[name] = window.getComputedStyle(node)[property];
    };
    if (control.matches(".n-feature, .n-card")) {
      capture("--held-edge", control, "backgroundColor");
      capture("--held-transform", control, "transform");
      capture("--held-cta", control.querySelector(".n-cta"), "backgroundColor");
      capture("--held-arrow", control.querySelector(".n-cta svg"), "transform");
    } else {
      capture("--held-color", control, "color");
      if (control.matches("[data-filter]")) {
        capture("--held-border", control, "borderTopColor");
        capture("--held-fill", control, "backgroundColor");
      }
    }
    for (const [name, value] of Object.entries(values)) control.style.setProperty(name, value);
    control.classList.add("is-news-held");
    return () => {
      control.classList.remove("is-news-held");
      for (const name of Object.keys(values)) control.style.removeProperty(name);
    };
  }

  let held = null;
  function release(event) {
    if (!held || (event?.pointerId != null && held.id !== event.pointerId)) return;
    const {control, restore, mobileTool} = held;
    held = null;
    if (!mobileTool && event?.type === "pointerup" && control.matches(":hover")) {
      control.classList.add("is-news-released");
      control.addEventListener("pointerleave", () => control.classList.remove("is-news-released"), {once:true});
    }
    restore();
  }
  root.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary) return;
    const control = event.target.closest(mobile.matches
      ? "[data-story], [data-copy]"
      : "[data-story], [data-copy], [data-filter]");
    if (!control) return;
    release();
    const mobileTool = mobile.matches && control.matches(".n-tools a, .n-tools button");
    held = {control, id:event.pointerId, mobileTool, restore:freezeNewsControl(control)};
  });
  root.addEventListener("pointermove", event => {
    if (!held?.mobileTool || held.id !== event.pointerId) return;
    if (!held.control.contains(document.elementFromPoint(event.clientX, event.clientY))) release(event);
  }, {passive:true});
  root.addEventListener("pointerleave", event => {
    if (held?.mobileTool && event.target === held.control) release(event);
  }, true);
  window.addEventListener("scroll", () => {
    if (held?.mobileTool) release();
  }, {passive:true});
  for (const type of ["pointerup", "pointercancel", "lostpointercapture", "dragend", "drop"]) {
    window.addEventListener(type, release, true);
  }
  window.addEventListener("blur", release);
  window.addEventListener("pagehide", release);
  window.addEventListener("visibilitychange", () => {
    if (document.hidden) release();
  }, true);
  window.addEventListener("pointerover", event => {
    if (held && !(event.buttons & 1)) release(event);
  }, true);

  async function render() {
    release();
    if (document.documentElement.dataset.sectionPage !== "news") {
      if (wasNews) {
        readingObserver?.disconnect();
        readingObserver = null;
        renderedSlug = null;
        
        root.replaceChildren();
        filter = "All";
      }
      wasNews = false;
      try {
        await loadStories();
        if (!wasNews) updateUnread();
      } catch {
        // A failed background request must not affect other pages.
      }
      return;
    }
    wasNews = true;
    if (!stories) root.setAttribute("aria-busy", "true");
    try {
      await loadStories();
    } catch {
      if (!wasNews) return;
      if (!stories) {
        root.innerHTML = '<p role="alert">Could not load news. <button data-retry>Try again</button></p>';
        return;
      }
    } finally {
      root.removeAttribute("aria-busy");
    }
    if (!wasNews) return;
    const slug = host.location.pathname.replace(/index\.html$/, "").split("/")[2] || "";
    const item = stories.find(s => s.slug === slug);
    const nextSlug = item?.slug || "";
    if (renderedSlug === nextSlug) return updateUnread();
    readingObserver?.disconnect();
    readingObserver = null;
    renderedSlug = nextSlug;
    host.document.title = (item?.title || "News") + " | VideoPowerCodes";
    if (item) {
      detail(item);
      markRead(item.slug);
    } else listing();
    updateUnread();
    if (document.activeElement === document.body) {
      const title = root.querySelector("h1");
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
    }
  }

  root.addEventListener("click", async event => {
    if (held?.mobileTool) release();
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-retry")) return render();
    if (button.dataset.filter) {
      if (button.dataset.filter === filter) return;
      filter = button.dataset.filter;
      filterCards();
    }
    if (button.hasAttribute("data-copy")) {
      const url = host.location.href;
      try {
        await navigator.clipboard.writeText(url);
        if (!button.isConnected) return;
        clearTimeout(copyTimer);
        button.textContent = "Link copied";
        copyTimer = setTimeout(() => {
          button.innerHTML = icon("copy") + " Copy link";
        }, 1800);
      } catch {
        window.prompt("Copy this article link", url);
      }
    }
  });
  window.addEventListener("storage", event => {
    if (event.key === null || event.key.startsWith(readPrefix)) updateUnread();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) render();
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted) render();
  });
  window.setInterval(() => {
    if (!document.hidden && !held && !loading && Date.now() - checkedAt >= refreshMs) render();
  }, refreshMs);
  window.addEventListener("videopower:routechange", render);
  render();
})();
