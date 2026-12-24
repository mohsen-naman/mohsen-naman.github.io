const themeSelect = document.getElementById("article-theme");
const themes = new Set([...themeSelect.options].map(option => option.value));
const themeStorageKey = "falcon-tube-article-theme";

function applyTheme(theme) {
  themeSelect.value = theme;
  document.body.classList.toggle("dark", theme === "dark");
}

let initialTheme = themeSelect.value;
try {
  const savedTheme = localStorage.getItem(themeStorageKey);
  if (themes.has(savedTheme)) initialTheme = savedTheme;
} catch {
  // Some browsers restrict storage for locally opened files.
}
applyTheme(initialTheme);

themeSelect.addEventListener("change", () => {
  applyTheme(themeSelect.value);
  try {
    localStorage.setItem(themeStorageKey, themeSelect.value);
  } catch {
    // Theme changes still apply for the current page.
  }
});

const articleNav = document.querySelector(".topbar");
const linksBySection = new Map(
  [...articleNav.querySelectorAll('a[href^="#"]')].map(link => [link.hash.slice(1), link])
);
const sectionStops = [...document.querySelectorAll("#minute, main section[id]")].map(section => ({
  section,
  link: linksBySection.get(section.id) ?? linksBySection.get({faults: "results", recovery: "results", progress: "results"}[section.id]) ?? null,
}));
let activeSectionLink = null;

function updateArticleNavigation() {
  const readingLine = articleNav.getBoundingClientRect().bottom + 24;
  let nextLink = null;
  for (const {section, link} of sectionStops) {
    if (section.getBoundingClientRect().top > readingLine) break;
    nextLink = link;
  }
  if (nextLink === activeSectionLink) return;
  activeSectionLink?.removeAttribute("aria-current");
  activeSectionLink = nextLink;
  activeSectionLink?.setAttribute("aria-current", "location");
}

window.addEventListener("scroll", updateArticleNavigation, {passive: true});
window.addEventListener("resize", updateArticleNavigation);
window.addEventListener("hashchange", updateArticleNavigation);
window.addEventListener("load", updateArticleNavigation);
updateArticleNavigation();

const tabButtons = [...document.querySelectorAll('.tabs [role="tab"]')];
function selectTab(button, focus) {
  for (const b of tabButtons) {
    const on = b === button;
    b.setAttribute("aria-selected", on ? "true" : "false");
    b.tabIndex = on ? 0 : -1;
    const pane = document.getElementById(b.getAttribute("aria-controls"));
    pane.hidden = !on;
    if (!on) pane.querySelector("video")?.pause();
    document.querySelector(`.tab-lead[data-for="${pane.id}"]`).hidden = !on;
  }
  if (focus) button.focus();
}
tabButtons.forEach((b, i) => {
  b.addEventListener("click", () => selectTab(b, false));
  b.addEventListener("keydown", e => {
    const step = {ArrowRight: 1, ArrowLeft: -1}[e.key];
    if (step) { e.preventDefault(); selectTab(tabButtons[(i + step + tabButtons.length) % tabButtons.length], true); }
    if (e.key === "Home") { e.preventDefault(); selectTab(tabButtons[0], true); }
    if (e.key === "End") { e.preventDefault(); selectTab(tabButtons[tabButtons.length - 1], true); }
  });
});

// Case chooser for the side-by-side clips (main page). Without JavaScript all clips stay listed.
const chooser = document.querySelector(".clips .chooser");
if (chooser) {
  const clipsBox = chooser.closest(".clips");
  const caseTabs = [...chooser.querySelectorAll('[role="tab"]')];
  const casePanels = caseTabs.map(tab => document.getElementById(tab.getAttribute("aria-controls")));
  chooser.hidden = false;
  clipsBox.classList.add("chooser-on");
  casePanels.forEach((panel, i) => {
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", caseTabs[i].id);
    panel.tabIndex = 0;
  });
  const resetVideo = video => {
    if (!video) return;
    if (!video.paused) video.pause();
    if (video.currentTime > 0 || video.readyState > 0) video.load(); // back to the poster, nothing downloads (preload none)
  };
  function chooseCase(index, focus) {
    caseTabs.forEach((tab, k) => {
      const on = k === index;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
      if (!on && !casePanels[k].hidden) resetVideo(casePanels[k].querySelector("video"));
      casePanels[k].hidden = !on;
    });
    if (focus) caseTabs[index].focus();
  }
  caseTabs.forEach((tab, i) => {
    tab.addEventListener("click", () => chooseCase(i, false));
    tab.addEventListener("keydown", e => {
      const step = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key];
      let next = null;
      if (step) next = (i + step + caseTabs.length) % caseTabs.length;
      if (e.key === "Home") next = 0;
      if (e.key === "End") next = caseTabs.length - 1;
      if (next !== null) { e.preventDefault(); chooseCase(next, true); }
    });
  });
  const caseFromHash = () => casePanels.findIndex(panel => "#" + panel.id === location.hash);
  const start = caseFromHash();
  chooseCase(start >= 0 ? start : 0, false);
  if (start >= 0) requestAnimationFrame(() => casePanels[start].scrollIntoView());
  window.addEventListener("hashchange", () => {
    const k = caseFromHash();
    if (k >= 0) { chooseCase(k, false); casePanels[k].scrollIntoView(); }
  });
}
