/* Recruit questions. sortLead holds every rule for who Myesha should call first.
   It sorts, it never rejects: Myesha makes the decision. */
(function () {
  function sortLead(a) {
    var no = [], ask = [];
    if (a.where === "Outside Canada") no.push("Lives outside Canada");
    if (a.pay === "I need a steady paycheque right now") no.push("Needs a steady paycheque right now");
    if (a.people === "I would rather not") no.push("Would rather not talk to new people");
    if (a.where === "Another province") ask.push("Lives outside Ontario, so check which licence they need");
    if (a.pay === "I am open to it, with questions") ask.push("Has questions about commission");
    if (a.travel === "Not right now") ask.push("Has no way to get to clients yet");
    if (a.hours === "Under 10") ask.push("Has under 10 hours a week");
    if (a.licence !== "Yes, I am licensed" && a.start === "I am just looking for now") ask.push("Is just looking for now");
    if (String(a.story || "").trim().split(/\s+/).length < 12) ask.push("Gave a very short answer about hearing no");
    /* one open question is normal in a good recruit, two or more needs a conversation */
    var v = no.length ? "later" : ask.length > 1 ? "maybe" : "first";
    return { verdict: v, label: { first: "Call first", maybe: "Ask a bit more", later: "Not right now" }[v], reasons: no.concat(ask) };
  }
  window.MBSort = sortLead;

  var d = document, cfg = window.MB || {}, KEY = "mb-test-lead";
  var $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return Array.from((r || d).querySelectorAll(s)); };

  /* ---------- the questions ---------- */
  var f = $("#screen");
  if (f) {
    var all = $$(".step", f), at = 0, next = $("#next"), back = $("#back"), st = $(".status", f), bar = $("#blocks"), sent = false;
    var val = function (n) { var e = f.elements[n]; return e ? e.value.trim() : ""; };
    /* licensed people are not asked when they could start the course */
    var steps = function () { return all.filter(function (s) { return !(s.dataset.step === "start" && val("licence") === "Yes, I am licensed"); }); };
    var stop = $("#stop"), done = $("#done");
    f.classList.add("live");
    /* carried over from the recruiting page: the week they built, and which button they pressed */
    var week = null, lic = { yes: "Yes, I am licensed", no: "Not yet" }[new URLSearchParams(location.search).get("licence")];
    try { week = JSON.parse(sessionStorage.getItem("mb-week")); } catch (e) {}
    $("#week-note").hidden = !week;
    if (lic) $$("[name=licence]", f).forEach(function (r) { r.checked = r.value === lic; });
    var show = function (move) {
      var s = steps(); at = Math.min(at, s.length - 1);
      all.forEach(function (x) { x.hidden = x !== s[at]; });
      back.hidden = at === 0; next.textContent = at === s.length - 1 ? "Send my answers" : "Next";
      st.textContent = "";
      bar.innerHTML = s.map(function (_, i) { return '<i class="' + (i < at ? "past" : i === at ? "now" : "") + '"></i>'; }).join("");
      $("#count").textContent = "Question " + (at + 1) + " of " + s.length;
      if (move) { $("h2", s[at]).focus({ preventScroll: true }); var top = innerWidth < 900 ? $(".track") : f; if (top.getBoundingClientRect().top < 0) top.scrollIntoView(); }
    };
    var fail = function (msg, el) { st.className = "status err"; st.textContent = msg; if (el) el.focus(); };
    var finish = function (box) { f.hidden = true; box.hidden = false; $("h2", box).focus(); };
    var go = function () {
      var s = steps()[at], radios = $$("input[type=radio]", s), bad = null;
      if (radios.length && !radios.some(function (r) { return r.checked; })) return fail("Please choose an answer.", radios[0]);
      $$("input:not([type=radio]),textarea", s).forEach(function (e) { var no = !e.checkValidity() || !e.value.trim(); e.setAttribute("aria-invalid", no); if (no && !bad) bad = e; });
      if (bad) return fail(bad.type === "checkbox" ? "Please tick the consent box so Myesha is allowed to contact you."
        : bad.type === "email" && bad.value ? "That email address does not look complete. Please check it."
        : bad.name === "story" ? "Please write a sentence or two." : "Please fill in: " + $("label[for=" + bad.id + "]", s).textContent.toLowerCase() + ".", bad);
      if (s.dataset.step === "able" && val("able") === "No") return finish(stop);
      if (at < steps().length - 1) { at++; return show(true); }
      send();
    };
    var send = async function () {
      if (sent) return;
      var a = {}, asked = steps().map(function (s) { return s.dataset.step; });
      all.forEach(function (s) { var k = s.dataset.step; if (k !== "contact" && asked.indexOf(k) > -1) a[k] = val(k); });
      if (week) { a.week = week.week; a.open = week.open; }
      var r = sortLead(a), p = { source: "Recruit questions", name: val("name"), phone: val("phone"), email: val("email"), city: val("city"), best: val("best"), answers: a,
        sorted: r.label, reasons: r.reasons, consent: true, consentText: $(".consent span", f).textContent, consentAt: new Date().toISOString() };
      if (!cfg.formEndpoint) {
        try { sessionStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {}
        $("#done h2").textContent = "This is a preview, so nothing was sent.";
        $("#done p").textContent = "Your answers are only in this browser tab. You can see how they would look to Myesha.";
        $("#see").hidden = false; return finish(done);
      }
      sent = next.disabled = true; st.className = "status"; st.textContent = "Sending...";
      try {
        var q = await fetch(cfg.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(p) });
        if (!q.ok) throw new Error("Status " + q.status);
        finish(done);
      } catch (e) { sent = false; fail("That did not go through. Your answers are still here, so please try again, or call " + cfg.phone + "."); }
      next.disabled = false;
    };
    f.addEventListener("submit", function (e) { e.preventDefault(); go(); });
    back.addEventListener("click", function () { if (at) { at--; show(true); } });
    $("#again").addEventListener("click", function () { stop.hidden = true; f.hidden = false; show(true); });
    show(false); next.disabled = false;
  }

  /* ---------- what Myesha sees ---------- */
  var box = $("#leads");
  if (box) {
    var data = JSON.parse($("#samples").textContent), Q = JSON.parse($("#labels").textContent), mine = null;
    try { mine = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {}
    if (mine) { mine.test = true; data.unshift(mine); }
    var el = function (tag, text, cls) { var n = d.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
    [["first", "Call first"], ["maybe", "Ask a bit more"], ["later", "Not right now"]].forEach(function (g) {
      var sec = el("section", "", "pile " + g[0]), w = el("div", "", "wrap"), list = el("div"); w.append(el("h2", g[1]), list); sec.append(w);
      data.forEach(function (p) {
        var r = sortLead(p.answers); if (r.verdict !== g[0]) return;
        var c = el("article", "", "leadrow"), l = el("div"), m = el("div"), ul = el("ul");
        l.append(el("h3", p.name + (p.test ? " (your test)" : "")), el("p", p.phone), el("p", p.email), el("p", p.city + ". Best time: " + p.best.toLowerCase() + "."));
        (r.reasons.length ? r.reasons : ["Nothing to flag"]).forEach(function (x) { ul.append(el("li", x)); });
        var det = el("details"), dl = el("dl"); det.append(el("summary", "All answers"), dl);
        Object.keys(Q).forEach(function (k) { if (k !== "story" && p.answers[k]) { var v = el("div"); v.append(el("dt", Q[k]), el("dd", p.answers[k])); dl.append(v); } });
        m.append(ul, el("blockquote", p.answers.story), det); c.append(l, m); list.append(c);
      });
      if (!list.children.length) list.append(el("p", "Nobody here right now."));
      box.append(sec);
    });
  }
})();
