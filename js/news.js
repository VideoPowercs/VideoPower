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
  const escape = value => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
  let stories, loading;
  let filter = "All";
  let wasNews = false;
  let renderedSlug = null;
  let readingObserver;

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
    return `<a class="n-card${theme(story)}" data-story data-category="${escape(story.category)}" draggable="false" href="/news/${story.slug}/" target="_top">
      ${illustration(story)}
      <div class="n-info">
        <div class="n-category">${escape(story.category)}</div>
        <h3>${escape(story.title)}</h3><p>${escape(story.summary)}</p>
        <div class="n-bottom"><time datetime="${story.date}">${dateFormat.format(new Date(story.date))}</time>
        <span>READ MORE ${icon("arrow")}</span></div>
      </div></a>`;
  }
  function filterCards() {
    root.querySelectorAll("[data-filter]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.filter === filter)));
    // Keep matching cards mounted so their snow does not fade in again.
    root.querySelectorAll(".n-grid > .n-card").forEach(node => {
      node.hidden = filter !== "All" && node.dataset.category !== filter;
    });
  }
  function listing() {
    const featured = stories[0];
    const categories = ["All", ...new Set(stories.slice(1).map(s => s.category))];
    root.innerHTML = `<div class="n-intro">
      <h1>Read <span>News</span></h1>
      <p>Latest news about VideoPowerCodes.</p>
    </div>
    <a class="n-feature${theme(featured)}" href="/news/${featured.slug}/" data-story draggable="false" target="_top">
      ${illustration(featured, true)}
      <div class="n-lead">
        <div class="n-kicker">FEATURED NEWS</div>
        <h2>${escape(featured.title)}</h2>
        <p>${escape(featured.summary)}</p>
        ${meta(featured)}
        <span class="n-cta">READ MORE ${icon("arrow")}</span>
      </div>
    </a>
    ${stories.length > 1 ? `<div class="n-bar"><h2>Latest <span>News</span></h2>
      <div class="n-tabs" role="group" aria-label="Filter latest news">
        ${categories.map(c => `<button type="button" data-filter="${escape(c)}">${escape(c)}</button>`).join("")}
      </div></div>
    <div class="n-grid" aria-live="polite">${stories.slice(1).map(card).join("")}</div>` : ""}`;
    if (stories.length > 1) filterCards();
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
      capture("--held-art", control.querySelector(".n-objects"), "transform");
      capture("--held-cta", control.querySelector(".n-cta"), "backgroundColor");
      capture("--held-arrow", control.querySelector(".n-cta svg, .n-bottom svg"), "transform");
    } else {
      capture("--held-color", control, "color");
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
    const control = event.target.closest("[data-story], [data-copy]");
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
      return;
    }
    wasNews = true;
    if (!stories) {
      root.replaceChildren();
      root.setAttribute("aria-busy", "true");
      try {
        loading ??= fetch("/news-stories.json?v=winter-news-20").then(r => {
          if (!r.ok) throw new Error("Cannot load news");
          return r.json();
        });
        stories = await loading;
      } catch {
        loading = null;
        if (!wasNews) return;
        root.innerHTML = '<p role="alert">Could not load news. <button data-retry>Try again</button></p>';
        return;
      } finally {
        root.removeAttribute("aria-busy");
      }
    }
    if (!wasNews) return;
    const slug = host.location.pathname.replace(/index\.html$/, "").split("/")[2] || "";
    const item = stories.find(s => s.slug === slug);
    const nextSlug = item?.slug || "";
    if (renderedSlug === nextSlug) return;
    readingObserver?.disconnect();
    readingObserver = null;
    renderedSlug = nextSlug;
    host.document.title = (item?.title || "News") + " | VideoPowerCodes";
    if (item) detail(item);
    else listing();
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
        if (mobile.matches) {
          // Keep the icon and label in place while confirming the copy below them.
          button.querySelector(".n-copy-status")?.remove();
          const status = document.createElement("span");
          status.className = "n-copy-status";
          status.textContent = "Link copied";
          button.append(status);
          setTimeout(() => status.remove(), 1800);
        } else {
          button.textContent = "Link copied";
          setTimeout(() => { button.innerHTML = icon("copy") + " Copy link"; }, 1800);
        }
      } catch {
        window.prompt("Copy this article link", url);
      }
    }
  });
  window.addEventListener("videopower:routechange", render);
  render();
})();
