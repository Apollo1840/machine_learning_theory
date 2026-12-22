(() => {
  for (const nav of document.querySelectorAll(".nav-scroll")) {
    const current = nav.querySelector("[aria-current]");
    if (!current || nav.scrollWidth <= nav.clientWidth) continue;
    const viewport = nav.getBoundingClientRect();
    const link = current.getBoundingClientRect();
    nav.scrollBy({ left: (link.left + link.right - viewport.left - viewport.right) / 2 });
  }

  const lessons = [...document.querySelectorAll("main[data-lesson], main [data-lesson]")];
  const chapters = [...document.querySelectorAll("[data-chapter-link]")];
  const branches = document.querySelectorAll(".sidebar details.tree");
  const topicBars = [...document.querySelectorAll("[data-lesson-topics]")];
  const contents = document.querySelectorAll("[data-lesson-toc]");
  const combined = lessons[0].hasAttribute("data-area");
  const areas = [...document.querySelectorAll(".section-nav a")];
  const sidebars = [...document.querySelectorAll(".sidebar[data-area]")];
  const workspace = document.querySelector(".workspace");
  if (combined) {
    for (const link of document.querySelectorAll("a[href]")) {
      if (link.hash && link.pathname === location.pathname && link.origin === location.origin) {
        link.setAttribute("href", link.hash);
      }
    }
  }
  const defaultChapter = chapters.find((link) => link.pathname === location.pathname);
  const defaultTarget = !combined && defaultChapter && document.getElementById(defaultChapter.hash.slice(1));
  const { lessonTitle, siteTitle } = lessons[0].closest("main").dataset;
  let pendingTopic;
  let activeLesson = null;

  // Remember the bar before native fragment navigation scrolls to the article.
  for (const bar of topicBars) {
    bar.addEventListener("click", (event) => {
      const link = event.target.closest("a");
      if (!link || event.defaultPrevented || event.button !== 0 ||
          event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      if (link.hash === location.hash) {
        event.preventDefault();
        return;
      }
      pendingTopic = { bar, hash: link.hash, top: bar.getBoundingClientRect().top };
    });
  }

  function setCurrent(link, active, value = "location") {
    if (active) link.setAttribute("aria-current", value);
    else link.removeAttribute("aria-current");
  }

  function lessonFor(target) {
    if (target?.matches("[data-lesson-topics]")) {
      const firstTopic = target.querySelector("a");
      return document.getElementById(firstTopic.hash.slice(1));
    }
    return target?.closest("[data-lesson]");
  }

  function showLesson() {
    const target = document.getElementById(location.hash.slice(1));
    const previous = pendingTopic;
    pendingTopic = undefined;
    const lesson = lessonFor(target) ?? lessonFor(defaultTarget) ?? lessons[0];
    let areaTitle = lessonTitle;
    if (combined) {
      const hash = new URL(lesson.dataset.area, location.href).hash;
      const current = areas.find(link => link.hash === hash);
      for (const link of areas) setCurrent(link, link === current, "page");
      areaTitle = current.getAttribute("aria-label") || current.textContent;
      for (const sidebar of sidebars) sidebar.hidden = sidebar.dataset.area !== lesson.dataset.area;
      workspace.classList.toggle("workspace-without-sidebar", !sidebars.some(item => !item.hidden));
      const rect = current.getBoundingClientRect();
      const nav = current.parentElement;
      const bounds = nav.getBoundingClientRect();
      if (rect.left < bounds.left || rect.right > bounds.right) {
        nav.scrollBy({ left: (rect.left + rect.right - bounds.left - bounds.right) / 2 });
      }
    }
    const chapter = lesson.dataset.lessonGroup ?? lesson.id;
    const currentChapter = chapters.find((link) =>
      link.pathname === location.pathname && link.hash === `#${chapter}`);
    const currentBranch = currentChapter?.closest("details.tree");
    const currentTopics = topicBars.find((bar) => bar.id === lesson.dataset.lessonGroup);

    for (const candidate of lessons) {
      candidate.toggleAttribute("hidden", candidate !== lesson);
    }
    for (const link of chapters) {
      const active = link === currentChapter;
      link.classList.toggle("tree-active", active);
      setCurrent(link, active);
    }
    for (const branch of branches) {
      const active = branch === currentBranch;
      branch.open = active;
      setCurrent(branch.querySelector("summary a"), active, "true");
    }
    for (const bar of topicBars) {
      bar.hidden = bar !== currentTopics;
      for (const link of bar.querySelectorAll("a")) {
        setCurrent(link, !bar.hidden && link.hash === `#${lesson.id}`, "true");
      }
    }
    for (const toc of contents) {
      toc.hidden = toc.dataset.lessonToc !== lesson.id;
      const links = [...toc.querySelectorAll("a")].reverse();
      const activeLink = !toc.hidden && target && links.find((link) =>
        document.getElementById(link.hash.slice(1))?.contains(target));
      for (const link of links) setCurrent(link, link === activeLink);
    }

    const title = lesson.querySelector("h1").textContent;
    document.title = [title, areaTitle, siteTitle].filter(Boolean).join(" · ");
    if (lesson !== activeLesson) {
      const previousLesson = activeLesson;
      activeLesson = lesson;
      const notify = () => document.dispatchEvent(new CustomEvent("lantai:lessonchange", {
        detail: { lesson, previousLesson }
      }));
      // Page scripts are deferred after the framework and can subscribe on load.
      if (!previousLesson && document.readyState !== "complete") {
        document.addEventListener("DOMContentLoaded", notify, { once: true });
      } else {
        notify();
      }
    }
    if (currentTopics) {
      // The browser may scroll to the article again after deferred scripts finish.
      const offset = lesson.getBoundingClientRect().top - currentTopics.getBoundingClientRect().top;
      lesson.style.scrollMarginTop = offset + "px";
    }
    if (previous && previous.bar === currentTopics && previous.hash === location.hash) {
      window.scrollBy(0, currentTopics.getBoundingClientRect().top - previous.top);
      currentTopics.querySelector("[aria-current]").focus({ preventScroll: true });
      return;
    }
    const scrollTarget = target === lesson ? currentTopics ?? lesson : target;
    scrollTarget?.scrollIntoView();
  }

  window.addEventListener("hashchange", showLesson);
  showLesson();
})();
