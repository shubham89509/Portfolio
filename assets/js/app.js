// Theme: dark by default, remembers the visitor's choice.
const root = document.documentElement;
document.getElementById("themeToggle").addEventListener("click", () => {
  const next = root.dataset.theme === "light" ? "dark" : "light";
  root.dataset.theme = next;
  try { localStorage.setItem("theme", next); } catch {}
});

// Mobile menu
const menuBtn = document.getElementById("menuBtn");
const navLinks = document.getElementById("navLinks");
const setMenu = (open) => {
  navLinks.classList.toggle("is-open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
};
menuBtn.addEventListener("click", () => setMenu(!navLinks.classList.contains("is-open")));
navLinks.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

// Highlight the nav link for the section in view
const links = [...navLinks.querySelectorAll('a[href^="#"]')];
const sectionObserver = new IntersectionObserver(
  (entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    links.forEach((a) => a.classList.toggle("is-active", a.hash === "#" + entry.target.id));
  }),
  { rootMargin: "-45% 0px -50% 0px" }
);
links.forEach((a) => { const t = document.querySelector(a.hash); if (t) sectionObserver.observe(t); });

// Reconciliation console: rows land one after another, once
const ledger = document.getElementById("ledger");
[...ledger.children].forEach((li, i) => (li.style.animationDelay = 300 + i * 60 + "ms"));
requestAnimationFrame(() => ledger.classList.add("is-run"));

// Copy email
document.querySelectorAll("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.textContent = "Copied";
      setTimeout(() => (btn.textContent = "Copy"), 1600);
    } catch {
      location.href = "mailto:" + btn.dataset.copy;
    }
  });
});

// Hairline under the header once scrolled
const header = document.querySelector(".nav");
const onScroll = () => header.classList.toggle("is-scrolled", scrollY > 8);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

document.getElementById("year").textContent = new Date().getFullYear();

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Scroll progress bar
const progress = document.querySelector(".progress");
const onProgress = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
};
addEventListener("scroll", onProgress, { passive: true });
addEventListener("resize", onProgress);
onProgress();

// Count-up numbers: keep any prefix/suffix (~25, 4+, 1,000)
const countUp = (el) => {
  const target = Number(el.dataset.count);
  const [pre, post] = el.textContent.split(/[\d,]+/);
  const fmt = (n) => pre + n.toLocaleString("en-IN") + (post || "");
  if (reduceMotion) return;
  const start = performance.now(), dur = 1100;
  const tick = (now) => {
    const p = Math.min((now - start) / dur, 1);
    el.textContent = fmt(Math.round(target * (1 - Math.pow(1 - p, 3))));
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
const countObserver = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (!e.isIntersecting) return;
  countUp(e.target);
  countObserver.unobserve(e.target);
}), { threshold: 0.6 });
document.querySelectorAll("[data-count]").forEach((el) => countObserver.observe(el));

// Console: countdown to the next hourly Celery beat run
const nextRun = document.getElementById("nextRun");
const updateNextRun = () => {
  const now = new Date();
  const istMin = (now.getUTCMinutes() + 30) % 60; // IST is UTC+5:30
  const left = 3600 - (istMin * 60 + now.getUTCSeconds());
  nextRun.textContent = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
};
updateNextRun();
setInterval(updateNextRun, 1000);

// Scroll reveal, staggered within each group
const revealGroups = [
  ".section__head", ".case", ".rules > div", ".jobs > li", ".stack > div",
  ".more > div", ".contact__intro", ".form", ".facts > div",
];
const revealObserver = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (!e.isIntersecting) return;
  e.target.classList.add("is-in");
  revealObserver.unobserve(e.target);
}), { rootMargin: "0px 0px -8% 0px" });
if (!reduceMotion) {
  revealGroups.forEach((sel) => {
    const items = document.querySelectorAll(sel);
    items.forEach((el, i) => {
      el.classList.add("reveal");
      el.style.setProperty("--d", `${(i % 4) * 70}ms`);
      revealObserver.observe(el);
    });
  });
}

// Cursor spotlight on case cards
document.querySelectorAll(".case").forEach((card) => {
  card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
    card.style.setProperty("--my", `${e.clientY - r.top}px`);
  });
});

// Contact form: send in place, fall back to a normal POST if that fails
const form = document.querySelector(".form");
const formStatus = form.querySelector(".form__status");
const submitBtn = form.querySelector('[type="submit"]');
form.addEventListener("submit", async (e) => {
  if (form.dataset.fallback) return;
  e.preventDefault();
  submitBtn.disabled = true;
  submitBtn.textContent = "Sending…";
  formStatus.className = "form__status";
  formStatus.textContent = "";
  try {
    const res = await fetch(form.action.replace("formsubmit.co/", "formsubmit.co/ajax/"), {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new FormData(form),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || String(data.success) === "false") throw new Error(data.message || "Failed");
    form.reset();
    formStatus.classList.add("is-ok");
    formStatus.textContent = "Thanks, message sent. I'll reply by email.";
  } catch {
    formStatus.classList.add("is-err");
    formStatus.textContent = "Couldn't send from here. Trying the backup route…";
    form.dataset.fallback = "1";
    setTimeout(() => form.submit(), 900);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Send message";
  }
});

// Footer: local time in Rewari
const localTime = document.getElementById("localTime");
const fmtTime = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
const updateTime = () => (localTime.textContent = `${fmtTime.format(new Date())} in Rewari (IST)`);
updateTime();
setInterval(updateTime, 30000);
