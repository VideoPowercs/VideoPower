// Each URL has its own HTML metadata. Keep it in sync on client-side navigation too.
(() => {
  const pages = {
    "/": {
      "title": "VideoPowerCodes",
      "description": "Use the best code VIDEOPOWER. Explore the Home, News, Bonuses, Videos, and Giveaways pages on our site."
    },
    "/news/": {
      "title": "News | VideoPowerCodes",
      "description": "Read the latest VideoPowerCodes news, including site updates, new features and changes to Bonuses, Videos and Giveaways."
    },
    "/bonuses/": {
      "title": "CS2 Bonuses | VideoPowerCodes",
      "description": "Compare CS2 offers from Hellcase, SkinBaron and Skin.Club. See what each offer includes and how to use code VIDEOPOWER."
    },
    "/videos/": {
      "title": "CS2 Videos | VideoPowerCodes",
      "description": "Watch the latest CS2 videos from VideoPower 2, including match highlights, clutch plays and standout moments from pro players."
    },
    "/giveaways/": {
      "title": "CS2 Skin Giveaways | VideoPowerCodes",
      "description": "Browse CS2 skin giveaways from VideoPower and Hellcase. Check the prizes and giveaway status, and find winner announcements on X."
    },
    "/news/introducing-arctic-winter-mode/": {
      "title": "Introducing Arctic Winter Mode | VideoPowerCodes",
      "description": "Winter has arrived at VideoPowerCodes! Experience a brand-new seasonal look with Arctic Winter Mode."
    },
    "/news/the-big-website-overhaul/": {
      "title": "A New Look for VideoPowerCodes | VideoPowerCodes",
      "description": "VideoPowerCodes has a fresh new design! Explore the redesigned Home, Bonuses, Videos, and Giveaways pages."
    }
  };
  const base = 'https://videopowercodes.com/';
  const name = 'VideoPowerCodes';
  const logo = base + 'assets/videopowercodes-website-logo.png';

  function structuredData(path) {
    const page = pages[path];
    const site = {
      "@type": "WebSite", "@id": base + "#website", name, url: base,
      description: pages["/"].description, inLanguage: "en",
      publisher: { "@type": "Organization", name, url: base, logo,
        sameAs: ["https://www.youtube.com/@VideoPower_cs2", "https://x.com/VideoPower_cs"] }
    };
    if (path === "/") return { "@context": "https://schema.org", ...site };
    const trail = ["/"];
    if (path.startsWith("/news/") && path !== "/news/") trail.push("/news/");
    trail.push(path);
    return {
      "@context": "https://schema.org", "@type": "WebPage",
      name: page.title, url: base + path.slice(1), description: page.description,
      isPartOf: { "@id": site["@id"] },
      breadcrumb: {
        "@type": "BreadcrumbList",
        itemListElement: trail.map((route, i) => ({
          "@type": "ListItem", position: i + 1,
          name: route === "/" ? "Home" : pages[route].title.split(" | ")[0],
          item: base + route.slice(1)
        }))
      }
    };
  }

  window.addEventListener("videopower:routechange", () => {
    const path = location.pathname.replace(/\/index\.html$/, "/").replace(/\/+$/, "") + "/";
    const page = pages[path];
    if (!page) return;
    const url = base + path.slice(1);
    document.title = page.title;
    document.querySelector('link[rel="canonical"]').href = url;
    document.querySelector('meta[property="og:url"]').content = url;
    document.querySelector('meta[property="og:type"]').content =
      path.startsWith("/news/") && path !== "/news/" ? "article" : "website";
    for (const key of ["title", "description"]) {
      document.querySelectorAll('meta[property="og:' + key + '"], meta[name="twitter:' + key + '"], meta[name="' + key + '"]')
        .forEach(tag => { tag.content = page[key]; });
    }
    document.getElementById("page-schema").textContent = JSON.stringify(structuredData(path));
  });
})();
