/* Motion: GSAP + ScrollTrigger, Lenis as the only smooth scroll engine.
   Skipped entirely under reduced motion. The page is complete without it. */
(function () {
  var d = document, root = d.documentElement;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !window.gsap || !window.ScrollTrigger) { root.classList.remove("js"); return; }
  gsap.registerPlugin(ScrollTrigger);
  var $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return Array.from((r || d).querySelectorAll(s)); };

  function split(el) {
    var t = el.textContent.trim().replace(/\s+/g, " ");
    el.innerHTML = '<span class="sr"></span><span aria-hidden="true"></span>'; el.firstChild.textContent = t;
    el.lastChild.innerHTML = t.split(" ").map(function (w) { return '<span class="w"><span>' + w + "</span></span>"; }).join(" ");
    return $$(".w > span", el);
  }

  if (window.Lenis && !$("#calc") && matchMedia("(pointer:fine)").matches) {
    var lenis = new Lenis({ lerp: 0.12, anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); }); gsap.ticker.lagSmoothing(0);
  }

  /* opening sequence: headline, then the building lights up and goes dark to the example */
  var h1 = $("h1[data-split]");
  if (h1) gsap.from(split(h1), { yPercent: 110, duration: 0.9, ease: "power4.out", stagger: 0.045 });
  root.classList.remove("js");
  var fig = $(".hero-me"), win = $("#heroWin");
  if (fig) gsap.from(fig, { yPercent: 9, autoAlpha: 0, duration: 1.1, ease: "power3.out", delay: 0.15 });
  if (win) {
    var alive = true; $("#heroCalc").addEventListener("input", function () { alive = false; }, { once: true });
    $$(".win", win).forEach(function (w, i) { w.style.setProperty("--f", 0); w.classList.remove("lit"); });
    gsap.delayedCall(0.3, function () { if (alive) MBDraw.income(win, { run: 12 }); });
    gsap.delayedCall(1.9, function () { win.classList.add("rev"); if (alive) MBHero(); });
    gsap.delayedCall(3.4, function () { win.classList.remove("rev"); });
  }

  /* the statement lights up word by word as you scroll */
  var say = $(".say p");
  if (say) gsap.fromTo(split(say), { opacity: 0.16 }, { opacity: 1, stagger: 0.1, ease: "none",
    scrollTrigger: { trigger: say, start: "top 80%", end: "bottom 45%", scrub: true } });

  /* each check draws its own result as its panel arrives */
  $$("[data-example]").forEach(function (p) {
    p.classList.add("wait");
    ScrollTrigger.create({ trigger: p, start: "top 62%", once: true, onEnter: function () { p.classList.remove("wait"); } });
  });
  gsap.matchMedia().add("(min-width: 900px)", function () {
    $$(".check").forEach(function (p, i, a) {
      if (i < a.length - 1) gsap.to($(".check-in", p), { scale: 0.93, opacity: 0.35, ease: "none",
        scrollTrigger: { trigger: a[i + 1], start: "top bottom", end: "top top", scrub: true } });
    });
  });

  var g = $("#grid");
  if (g) gsap.from($$("button", g), { scale: 0.6, autoAlpha: 0, duration: 0.45, ease: "back.out(1.6)", stagger: { each: 0.03, grid: [7, 3], from: "start" }, clearProps: "all", scrollTrigger: { trigger: g, start: "top 78%", once: true } });
  $$(".need dt").forEach(function (n) { gsap.from(n, { yPercent: 60, autoAlpha: 0, duration: 0.8, ease: "power4.out", scrollTrigger: { trigger: n, start: "top 88%", once: true } }); });

  var line = $(".steps");
  if (line) gsap.fromTo(line, { "--p": 0 }, { "--p": 1, ease: "none", scrollTrigger: { trigger: line, start: "top 75%", end: "bottom 55%", scrub: true } });
  var mark = $(".foot-mark");
  if (mark) gsap.from(mark, { yPercent: 45, ease: "none", scrollTrigger: { trigger: mark, start: "top bottom", end: "bottom bottom", scrub: true } });
  if (d.fonts) d.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
