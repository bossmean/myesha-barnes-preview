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

  /* ---------- careers page: fit check. Six questions, no pass or fail. ---------- */
  var fit = $("#fit"), fitResult = null;
  if (fit) {
    /* [question, short name, answers from most to least natural, if it comes naturally, if it would take work] */
    var Q = [
      ["A stranger sits next to you on a flight. What do you do?", "Starting conversations", ["Say hello and see where it goes", "Chat if they start it", "Headphones on"],
        "Meeting new people is a big part of the week, and you do not mind going first.", "You would be the one starting most conversations, often with people you have just met."],
      ["A friend is worried about money. What do you do first?", "Listening first", ["Ask questions until I understand", "Share what worked for me", "Tell them what to do"],
        "You ask before you advise. You cannot find a gap in someone’s coverage without that.", "Clients need to be heard before they hear about a product. That takes practice."],
      ["Someone tells you no. What happens next?", "Bouncing back", ["I move on to the next person", "It stings, but I am fine by tomorrow", "I think about it all week"],
        "You can hear no without carrying it into the next conversation.", "You would hear no often, sometimes several times in a day. It gets to some people."],
      ["Nobody has planned your Monday. How does it go?", "Running your own week", ["I make a plan and stick to it", "The important things get done", "I do better when someone sets the plan"],
        "You can organize your own time, and this work asks you to.", "You would set your own schedule. If you like structure, ask me how I plan my week."],
      ["Someone wants to buy something they do not need. What do you do?", "Being straight with people", ["Tell them they do not need it", "Point out a cheaper option", "Sell it. It is their choice"],
        "You would lose a sale before you misled someone. That is how you earn trust.", "Sometimes the right answer is that a client is already covered, and you would have to say so."],
      ["Your income changes from month to month. How does that feel?", "Living on commission", ["I can plan around that", "Fine, if I had savings behind me", "I need a steady paycheque"],
        "You are comfortable planning around income that moves.", "Pay is commission, so it goes up and down. Check how long your savings would last before you decide."]
    ], ans = [], at = 0;
    var show = function (focus) {
      if (at >= Q.length) return done(focus);
      var q = Q[at];
      fit.innerHTML = '<div class="card"><div class="dots" role="img" aria-label="Question ' + (at + 1) + " of " + Q.length + '">' + Q.map(function (_, i) { return '<i class="' + (i <= at ? "on" : "") + '"></i>'; }).join("") +
        '</div><h2 tabindex="-1">' + q[0] + '</h2><div class="opts">' + q[2].map(function (o, i) { return '<button type="button" data-a="' + i + '"' + (ans[at] === i ? ' class="was"' : "") + ">" + o + "</button>"; }).join("") +
        "</div>" + (at ? '<button type="button" class="back">Back</button>' : "") + "</div>";
      if (focus) $("h2", fit).focus({ preventScroll: true });
    };
    var done = function (focus) {
      var good = Q.filter(function (_, i) { return ans[i] === 0; }), low = Math.max.apply(null, ans), hard = Q.filter(function (_, i) { return low > 0 && ans[i] === low; });
      if (low > 0 && ans[5] === low) hard = [Q[5]].concat(hard.filter(function (q) { return q !== Q[5]; }));
      var li = function (q, n) { return "<li><b>" + q[1] + "</b>" + q[n] + "</li>"; };
      fitResult = {}; Q.forEach(function (q, i) { fitResult[q[0]] = q[2][ans[i]]; });
      var title = good.length > 3 ? "A lot of this would come naturally to you." : good.length ? "Some of this would come naturally to you." : low === 1 ? "You could grow into this." : "This work would stretch you.";
      fit.innerHTML = '<div class="card res"><h2 tabindex="-1">' + title + "</h2>" + (good.length ? "<h3>What you would bring</h3><ul>" + good.slice(0, 2).map(function (q) { return li(q, 3); }).join("") + "</ul>" : "") +
        "<h3>" + (hard.length ? "What would take work" : "One thing to ask me") + "</h3><ul>" + (hard.length ? hard.slice(0, good.length ? 1 : 2).map(function (q) { return li(q, 4); }).join("") : "<li>Ask what the hard days are like. Every job has them, and you should hear about them first.</li>") +
        '</ul><a class="btn" href="#talk">Talk it over with Myesha</a><button type="button" class="back again">Start again</button><p class="fine">This is a conversation starter, not a test.</p></div>';
      $("#fit-note").hidden = false;
      if (focus) $("h2", fit).focus({ preventScroll: true });
    };
    fit.addEventListener("click", function (e) {
      var o = e.target.closest("button"); if (!o) return;
      if (o.dataset.a) { ans[at] = +o.dataset.a; at++; }
      else if (o.classList.contains("again")) { at = 0; ans = []; fitResult = null; $("#fit-note").hidden = true; }
      else at--;
      show(true);
      if (fit.getBoundingClientRect().top < 0) fit.scrollIntoView({ block: "start" });
    });
    show(false);
    $("[data-licensed]").addEventListener("click", function () { $("[name=licence][value^=Yes]").checked = true; });
  }

  /* ---------- careers page: weeks to finish a 100 hour course ---------- */
  var jh = $("#j-hours");
  if (jh) {
    var wk = $("#weeks");
    for (var n = 1; n <= 25; n++) wk.insertAdjacentHTML("beforeend", '<div style="--i:' + n + '"><span>Week</span> ' + n + "</div>");
    var plan = function () {
      var h = +jh.value, w = Math.ceil(100 / h);
      $("#j-hours-o").textContent = h + " hours"; jh.setAttribute("aria-valuetext", h + " hours a week, " + w + " weeks");
      jh.style.setProperty("--p", (h - jh.min) / (jh.max - jh.min) * 100 + "%"); $("#j-weeks").textContent = w;
      $$("div", wk).forEach(function (c, i) { c.className = i + 1 < w ? "on" : i + 1 === w ? "on last" : ""; });
    };
    jh.addEventListener("input", plan); plan();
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
      if (fitResult) p.fitCheck = fitResult;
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
