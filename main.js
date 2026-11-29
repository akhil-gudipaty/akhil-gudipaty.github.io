// Feature-detect native Popover API and load polyfill only when missing.
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  import("https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js");
}

/* 1. Responsive Navbar (single <nav> tree, popover when collapsed, inline when it fits) */
const header = document.querySelector(".site-header");
const headerInner = document.querySelector(".header-inner");
const siteMenu = document.getElementById("site-menu");

if (header && headerInner && siteMenu) {
  let lastCollapsedWidth = 0;

  const updateNavLayout = (forceMeasure = false) => {
    const isCurrentlyWide = header.classList.contains("is-wide");
    const currentWidth = headerInner.clientWidth;

    if (!isCurrentlyWide && !forceMeasure && currentWidth <= lastCollapsedWidth) {
      return;
    }

    const wasOpen =
      siteMenu.matches(":popover-open") || siteMenu.classList.contains(":popover-open");

    header.classList.add("is-measuring", "is-wide");
    siteMenu.removeAttribute("popover");

    const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth;

    if (!fitsInline) {
      header.classList.remove("is-wide");
      siteMenu.setAttribute("popover", "auto");
      lastCollapsedWidth = currentWidth;
      if (wasOpen && typeof siteMenu.showPopover === "function") {
        try {
          siteMenu.showPopover();
        } catch {
          /* Popover may already be open */
        }
      }
    } else {
      lastCollapsedWidth = 0;
    }

    requestAnimationFrame(() => {
      header.classList.remove("is-measuring");
    });
  };

  siteMenu.addEventListener("click", (event) => {
    const link = event.target.closest("a[href^='#']");
    if (link && !header.classList.contains("is-wide") && typeof siteMenu.hidePopover === "function") {
      try {
        siteMenu.hidePopover();
      } catch {
        /* Ignore if already closed */
      }
    }
  });

  const navObserver = new ResizeObserver(() => updateNavLayout(false));
  navObserver.observe(header);
  navObserver.observe(siteMenu);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => updateNavLayout(true));
  }
  updateNavLayout(true);
}

/* 2. Scrollspy: native scroll-target-group + aria-current sync, with IntersectionObserver fallback */
const navLinks = Array.from(document.querySelectorAll('#site-menu a[href^="#"]'));
const trackedSections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

if (navLinks.length > 0 && trackedSections.length > 0) {
  if (CSS.supports("scroll-target-group: auto")) {
    const syncAriaCurrent = () => {
      const currentLink = document.querySelector("#site-menu a:target-current");
      navLinks.forEach((link) => {
        link.setAttribute("aria-current", link === currentLink ? "true" : "false");
      });
    };

    syncAriaCurrent();
    document.addEventListener("scrollend", syncAriaCurrent);
  } else {
    const setActive = (id) => {
      navLinks.forEach((link) => {
        const isActive = link.getAttribute("href") === `#${id}`;
        link.classList.toggle("target-current", isActive);
        link.setAttribute("aria-current", isActive ? "true" : "false");
      });
    };

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(entry.target.id);
          }
        }
      },
      { rootMargin: "-40% 0px -50% 0px", threshold: 0 }
    );

    trackedSections.forEach((section) => sectionObserver.observe(section));
  }
}

/* 3. Cursor-tracking spotlight coordinates passed via CSS custom properties */
if (window.matchMedia("(hover: hover)").matches) {
  document.querySelectorAll(".entry").forEach((entry) => {
    entry.addEventListener("pointermove", (event) => {
      const rect = entry.getBoundingClientRect();
      entry.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      entry.style.setProperty("--my", `${event.clientY - rect.top}px`);
    });
  });
}
