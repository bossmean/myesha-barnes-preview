/* Calculators, drawings, forms and menu. Works without the motion script. */
(function () {
  var C = window.MBCalc, d = document, cfg = window.MB || {};
  var $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return Array.from((r || d).querySelectorAll(s)); };

  /* ---------- drawings ---------- */
  function windows(el, run) {
    if (!el.children.length) for (var i = 0; i < 12; i++) {
      var w = d.createElement("div"); w.className = "win"; w.style.setProperty("--i", i);
      w.innerHTML = '<div class="pane"><i></i></div><s></s><b><span>Month </span>' + (i + 1) + "</b>"; el.appendChild(w);
    }
    $$(".win", el).forEach(function (w, i) {
      var f = C.clamp(run - i, 0, 1); w.style.setProperty("--f", f); w.classList.toggle("lit", f > 0.35);
    });
  }
  function skyline(el, cats) {
    if (!el.children.length) cats.forEach(function (c, n) {
      var b = d.createElement("div"); b.className = "tower"; b.style.setProperty("--n", n);
      for (var i = 0; i < c.max; i++) b.insertAdjacentHTML("beforeend", '<i style="--i:' + i + '"></i>');
      el.appendChild(b);
    });
    cats.forEach(function (c, n) {
      $$("i", el.children[n]).forEach(function (w, i) { w.style.setProperty("--f", C.clamp(c.points - i, 0, 1)); });
    });
  }
  function stacks(el, r) {
    if (!el.children.length) el.innerHTML = '<div class="stk cost"><div class="col"></div><p><b></b><span>What it would cost</span></p></div>' +
      '<div class="stk have"><div class="col"><em><span></span></em><i></i></div><p><b></b><span>What you listed</span></p></div>';
    var top = Math.max(r.cost, r.res, 1), a = $(".cost .col", el), h = $(".have .col", el);
    if (a.children.length !== r.months) a.innerHTML = Array(r.months + 1).join("<i></i>");
    a.style.setProperty("--h", r.cost / top); h.style.setProperty("--h", 1);
    $("i", h).style.setProperty("--h", r.res / top); $("em", h).style.setProperty("--h", r.gap / top);
    $("em span", h).textContent = r.gap / top > 0.12 ? "Gap" : "";
    $(".cost b", el).textContent = C.money(r.cost); $(".have b", el).textContent = C.money(r.res);
  }
  var draw = { income: function (el, r) { windows(el, r.run); }, family: function (el, r) { skyline(el, r.cats); }, illness: stacks };
  window.MBDraw = draw;

  /* ---------- figures shared between the checks, this tab only ---------- */
  var KEY = "mb-figures";
  function shared() { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function share(o) { try { sessionStorage.setItem(KEY, JSON.stringify(Object.assign(shared(), o))); } catch (e) {} }

  /* ---------- home hero ---------- */
  var hero = $("#heroCalc");
  if (hero) {
    var hb = $("#h-bills"), hs = $("#h-savings"), touched = false;
    var paint = function () {
      var b = +hb.value, s = +hs.value, run = s / b;
      $("#h-bills-o").textContent = C.money(b); $("#h-savings-o").textContent = C.money(s) + (s >= +hs.max ? " or more" : "");
      [hb, hs].forEach(function (e) { e.style.setProperty("--p", (e.value - e.min) / (e.max - e.min) * 100 + "%"); });
      hb.setAttribute("aria-valuetext", C.money(b)); hs.setAttribute("aria-valuetext", C.money(s));
      $("#h-months").textContent = run > 12 ? "12+" : run.toFixed(1);
      $("#h-unit").textContent = run.toFixed(1) === "1.0" ? "month" : "months";
      windows($("#heroWin"), run);
      $("#h-sign").textContent = run <= 0 ? "No savings, no lights" : run >= 12 ? "Lights on for a full year"
        : Number.isInteger(run) ? "Lights out after month " + run : "Lights out in month " + (Math.floor(run) + 1);
    };
    hero.addEventListener("input", function (e) {
      if (!touched) { touched = true; $("#h-src").textContent = "of lights on, using your figures"; }
      share(e.target === hb ? { bills: +hb.value } : { savings: +hs.value }); paint();
    });
    window.MBHero = paint; paint();
  }

  /* ---------- careers page: build a week ---------- */
  var grid = $("#grid"), week = null;
  if (grid) {
    var DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], PARTS = ["Morning", "Afternoon", "Evening"];
    /* name, words for the sentence, label in the calendar, blocks as day * 3 + part */
    var W = [["Fridays off", "Fridays off", "Day off", [12, 13, 14]], ["Weekends free", "free weekends", "Weekend", [15, 16, 17, 18, 19, 20]],
      ["Mornings with my kids", "mornings with your kids", "Kids", [0, 3, 6, 9, 12]], ["Evenings at home", "evenings at home", "Home", [2, 5, 8, 11, 14]],
      ["Time to train", "time to train", "Training", [0, 6, 12]], ["Going back to school", "time for school", "Class", [4, 10]],
      ["Keep my job for now", "your current job", "Job", [0, 1, 3, 4, 6, 7, 9, 10, 12, 13]]];
    var on = [0, 1], own = {}, used = false;
    $("#chips").innerHTML = W.map(function (w, i) { return '<button type="button" data-w="' + i + '">' + w[0] + "</button>"; }).join("");
    grid.innerHTML = DAYS.map(function (d, i) { return '<div class="day"><h3>' + d.slice(0, 3) + '<span class="sr">' + d.slice(3) + "</span></h3>" + PARTS.map(function (_, j) { return '<button type="button" data-b="' + (i * 3 + j) + '"></button>'; }).join("") + "</div>"; }).join("");
    var list = function (a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; };
    var plot = function () {
      var free = 0;
      $$("button", $("#chips")).forEach(function (b, i) { b.setAttribute("aria-pressed", on.indexOf(i) > -1); });
      $$("button", grid).forEach(function (b, i) {
        var hit = on.filter(function (n) { return W[n][3].indexOf(i) > -1; }), mine = i in own ? own[i] : hit.length > 0, l = mine ? (hit.length ? W[hit[hit.length - 1]][2] : "Yours") : "Clients";
        if (!mine) free++;
        b.className = mine ? "mine" : "work"; b.innerHTML = "<small>" + PARTS[i % 3] + "</small><b>" + l + "</b>"; b.setAttribute("aria-label", DAYS[i / 3 | 0] + " " + PARTS[i % 3].toLowerCase() + ": " + l);
      });
      var names = on.map(function (n) { return W[n][1]; }), s = list(names);
      $("#week-say").textContent = free ? (s ? s.charAt(0).toUpperCase() + s.slice(1) + ", with " : "Your week, with ") + free + (free === 1 ? " time" : " times") + " to see clients."
        : "That is a full week. Tap any time to open it up for a client.";
      week = used ? { "What matters": s || "Built their own week", "Times open for clients each week": free } : null;
      $("#fit-note").hidden = !used;
    };
    $("#chips").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return; var i = +b.dataset.w, k = on.indexOf(i);
      if (k > -1) on.splice(k, 1); else on.push(i); own = {}; used = true; plot();
    });
    grid.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; own[b.dataset.b] = b.className === "work"; used = true; plot(); });
    $$("[data-lic]").forEach(function (a) { a.addEventListener("click", function () { $$("[name=licence]").forEach(function (r) { r.checked = r.value === a.dataset.lic; }); }); });
    plot();
  }

  /* ---------- example drawings on the home page ---------- */
  var EX = {
    income: { income: 7800, housing: 2650, transport: 850, debt: 600, essentials: 1500, childcare: 450, other: 200, savings: 12000, cover: "unsure" },
    family: { savings: 12000, fixed: 4000, deps: 2, earners: "dual", know: "rough", income: "yes-unknown", ci: "no", life: "yes" },
    illness: { months: 6, essentials: 5600, childcare: 300, recovery: 500, savings: 15000, benefitKnown: "none", benefit: 0, spouse: 0 }
  };
  $$("[data-example]").forEach(function (el) {
    var k = el.dataset.example, r = C[k](EX[k]);
    draw[k]($(".viz", el), r); $(".ex-big", el).textContent = r.big; $(".ex-unit", el).textContent = r.unit;
  });

  /* ---------- a calculator page ---------- */
  var form = $("#calc"), result = null;
  if (form) {
    var kind = form.dataset.kind;
    var numv = function (el) { var v = parseFloat(String(el.value).replace(/[^\d.]/g, "")); return isFinite(v) && v > 0 ? v : 0; };
    var fmt = function (el) { var v = numv(el); el.value = v ? v.toLocaleString("en-CA", { maximumFractionDigits: 2 }) : ""; };
    var read = function () {
      var v = {};
      $$("[data-k]", form).forEach(function (el) {
        if (el.type === "radio") { if (el.checked) { v[el.dataset.k] = el.dataset.int ? +el.value : el.value; v[el.dataset.k + "Text"] = $("span", el.parentNode).textContent; } }
        else v[el.dataset.k] = numv(el);
      });
      return v;
    };
    var table = function (rows) { return rows.map(function (r) { return "<tr" + (r[2] ? ' class="tot"' : "") + "><th scope=\"row\">" + r[0] + "</th><td>" + r[1] + "</td></tr>"; }).join(""); };
    var update = function () {
      var r = result = C[kind](read()), body = "";
      if (kind === "family" && !r.ready) { r = Object.assign({}, r, { big: "0", cats: r.cats.map(function (c) { return Object.assign({}, c, { points: 0 }); }) }); }
      draw[kind]($("#viz"), r);
      d.body.classList.toggle("empty", !r.ready);
      $$("[data-big]").forEach(function (e) { e.textContent = r.big; }); $$("[data-unit]").forEach(function (e) { e.textContent = r.unit; });
      $("#caption").textContent = r.caption;
      if (kind === "income" && r.ready) {
        body = table(r.rows.map(function (x) { return [x[0], C.money(x[1])]; }).concat([["Essential bills each month", C.money(r.ess), 1]],
          r.share === null ? [] : [["Share of take home income already spoken for", r.share + "%"]]));
      }
      if (kind === "family" && r.ready) body = r.cats.map(function (c) {
        return '<tr><th scope="row">' + c.label + '<small>' + (Math.round(c.points * 10) / 10) + " of " + c.max + ' points</small></th><td><span class="tag ' + c.band + '">' + c.text + "</span></td></tr>"; }).join("");
      if (kind === "illness") {
        var row = $("#benefit-row"); row.hidden = read().benefitKnown !== "known";
        if (r.ready) body = table(r.costs.concat([["Cost over " + r.months + " months", C.money(r.cost), 1]], r.help, [["What you listed", C.money(r.res), 1], ["Illustrative gap", C.money(r.gap), 1]]));
      }
      $("#ledger").innerHTML = body || '<tr><td colspan="2">Your breakdown appears here once you add your figures.</td></tr>';
      $("#note-t").textContent = r.noteTitle; $("#note").textContent = r.note;
    };
    var SHARE = { savings: "savings", fixed: "bills" }; if (kind === "illness") SHARE.essentials = "bills";
    form.addEventListener("input", function (e) {
      var t = e.target, k = t.dataset.k; update();
      if (SHARE[k] && t.type !== "radio") { var o = {}; o[SHARE[k]] = numv(t); share(o); }
      if (kind === "income" && result.ready && k !== "savings") share({ bills: result.ess });
    });
    form.addEventListener("focusout", function (e) { if (e.target.matches("input[type=text]")) fmt(e.target); });
    form.addEventListener("submit", function (e) { e.preventDefault(); });
    var fill = function (v) {
      $$("[data-k]", form).forEach(function (el) {
        if (el.type === "radio") el.checked = v ? String(v[el.dataset.k]) === el.value : el.defaultChecked;
        else { el.value = v ? v[el.dataset.k] || "" : ""; fmt(el); }
      });
      $("#carried").hidden = true; update();
    };
    $("#example").addEventListener("click", function () { fill(EX[kind]); });
    $("#clear").addEventListener("click", function () { fill(null); try { sessionStorage.removeItem(KEY); } catch (e) {} });
    var s = shared(), used = false;
    $$("[data-k]", form).forEach(function (el) { var n = SHARE[el.dataset.k]; if (n && s[n] && el.type === "text") { el.value = s[n]; fmt(el); used = true; } });
    $("#carried").hidden = !used;
    update();
    var bar = $("#minibar"), stage = $(".stage");
    if (bar && "IntersectionObserver" in window) {
      var see = { stage: false, form: false };
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { see[e.target === stage ? "stage" : "form"] = e.isIntersecting; });
        var on = see.form && !see.stage; bar.classList.toggle("on", on); bar.inert = !on;
      });
      io.observe(stage); io.observe(form);
    }
  }

  /* ---------- lead forms ---------- */
  $$("form.lead").forEach(function (f) {
    f.addEventListener("submit", async function (e) {
      e.preventDefault();
      var st = $(".status", f), btn = $("button", f), bad = null;
      $$("input,textarea", f).forEach(function (el) { var no = !el.checkValidity(); el.setAttribute("aria-invalid", no); if (no && !bad) bad = el; });
      st.className = "status err";
      if (bad) {
        st.textContent = bad.type === "checkbox" ? "Please tick the consent box so I am allowed to contact you."
          : bad.type === "email" && bad.value ? "That email address does not look complete. Please check it."
          : "Please fill in: " + $("label[for=" + bad.id + "]", f).textContent.toLowerCase() + ".";
        bad.focus(); return;
      }
      var p = { source: f.dataset.src, name: f.elements.name.value.trim(), email: f.elements.email.value.trim(), phone: f.elements.phone.value.trim(),
        location: f.elements.location.value.trim(), consent: true, consentText: $(".consent span", f).textContent, consentAt: new Date().toISOString() };
      if (f.elements.message) p.message = f.elements.message.value.trim();
      if (f.elements.licence) p.licence = f.elements.licence.value;
      if (week) p.week = week;
      if (result) p.result = result.payload;
      if (!cfg.formEndpoint) { st.textContent = "This is a preview, so nothing was sent. To reach Myesha now, call " + cfg.phone + " or email " + cfg.email + "."; return; }
      btn.disabled = true; st.className = "status"; st.textContent = "Sending...";
      try {
        var r = await fetch(cfg.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(p) });
        if (!r.ok) throw new Error("Status " + r.status);
        st.className = "status ok"; st.textContent = "Sent. I will have your details in front of me when I call."; f.reset();
      } catch (err) { st.className = "status err"; st.textContent = "That did not go through. Please try again, or call " + cfg.phone + "."; }
      btn.disabled = false;
    });
  });

  /* ---------- menu ---------- */
  var mb = $("#menuBtn"), nav = $("#nav");
  if (mb) {
    var set = function (o) { nav.classList.toggle("open", o); mb.setAttribute("aria-expanded", o); mb.textContent = o ? "Close" : "Menu"; };
    mb.addEventListener("click", function () { set(!nav.classList.contains("open")); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { set(false); mb.focus(); } });
  }
})();
