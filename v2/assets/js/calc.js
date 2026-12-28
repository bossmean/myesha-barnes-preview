/* The three calculators. Pure functions: figures in, result out, no page access.
   The arithmetic is unchanged from the first version of the site. */
(function (g) {
  var clamp = function (n, a, b) { return Math.min(b, Math.max(a, n)); };
  var money = function (n) { return "$" + Math.round(n).toLocaleString("en-CA"); };
  var months = function (r) { var t = r.toFixed(1); return t + (t === "1.0" ? " month" : " months"); };

  /* 1. Income: savings runway = accessible savings / essential monthly expenses.
     Existing coverage is never folded in, it is flagged for the conversation. */
  var COVER = {
    unsure: "You are not sure whether you have income replacement coverage. That is the most useful thing to pin down, and your benefits booklet is the place to look.",
    "yes-known": "You know what your existing coverage pays. Check the waiting period and how long benefits last too, because those two details decide how much of your savings you would need.",
    "yes-unknown": "You have coverage but do not know what it pays. The waiting period, the percentage replaced and the length of the benefit can change this picture completely.",
    no: "Without income replacement coverage, your savings carry most of the weight. Employment Insurance sickness benefits may help for a limited time if you qualify."
  };
  function income(v) {
    var rows = [["Mortgage or rent", v.housing], ["Car and transportation", v.transport], ["Debt payments", v.debt],
      ["Groceries, utilities and essentials", v.essentials], ["Childcare and dependants", v.childcare], ["Other required costs", v.other]];
    var ess = rows.reduce(function (a, r) { return a + r[1]; }, 0), run = ess > 0 ? v.savings / ess : 0, cap;
    if (ess <= 0) cap = "Add your monthly bills and savings, and the windows light up to match.";
    else if (v.savings <= 0) cap = "With no savings entered, bills of " + money(ess) + " a month would have to be met from somewhere else starting in week one.";
    else if (run > 12) cap = "Your savings of " + money(v.savings) + " would cover bills of " + money(ess) + " a month for more than a year.";
    else {
      cap = "Your savings of " + money(v.savings) + " would cover bills of " + money(ess) + " a month for about " + months(run) +
        (Number.isInteger(run) ? ", running out at the end of month " + run : ", running out partway through month " + (Math.floor(run) + 1)) +
        ". What happens in month " + (Math.ceil(run) + 1) + "?";
    }
    return { ready: ess > 0, ess: ess, run: run, big: run.toFixed(1), unit: run.toFixed(1) === "1.0" ? "month" : "months", caption: cap,
      rows: rows.filter(function (r) { return r[1] > 0; }), share: ess > 0 && v.income > 0 ? Math.round(ess / v.income * 100) : null,
      noteTitle: "Your existing coverage", note: COVER[v.cover] + (v.cover === "no" ? "" :
        " It is left out of the number on purpose, because eligibility, waiting periods, tax treatment and benefit length all vary."),
      payload: { "Essential monthly expenses": money(ess), "Accessible emergency savings": money(v.savings),
        "Estimated savings runway": ess > 0 ? run.toFixed(1) + " months" : "not calculated", "Existing income replacement coverage": v.coverText || v.cover } };
  }

  /* 2. Family: 100 points over five weighted parts. Household risk raises the savings target. */
  var MAX = { savings: 25, income: 25, ci: 20, life: 15, know: 15 };
  function band(p, unknown) {
    if (unknown) return ["unknown", "Needs review"];
    if (p >= 0.75) return ["low", "Low exposure"];
    if (p >= 0.40) return ["mod", "Moderate exposure"];
    return ["high", "High exposure"];
  }
  function family(v) {
    var single = v.earners === "single", target = 3 + (v.deps > 0 ? 1 : 0) + (single ? 1 : 0), run = v.fixed > 0 ? v.savings / v.fixed : 0;
    var pick = function (m, k) { return m[k] == null ? 0 : m[k]; };
    var pSav = v.fixed > 0 ? clamp(run / target, 0, 1) * MAX.savings : 0;
    var pInc = pick({ "yes-known": 25, "yes-unknown": 15, unsure: 6, no: 0 }, v.income);
    var pCI = pick({ yes: 20, unsure: 6, no: 0 }, v.ci), pLf = pick({ yes: 15, unsure: 5, no: 0 }, v.life);
    var pKn = pick({ exact: 15, rough: 9, none: 12, unsure: 3 }, v.know);
    var total = Math.round(pSav + pInc + pCI + pLf + pKn);
    var cats = [["Emergency savings", pSav, MAX.savings, v.fixed <= 0], ["Income protection", pInc, MAX.income, v.income === "unsure"],
      ["Critical illness", pCI, MAX.ci, v.ci === "unsure"], ["Life protection", pLf, MAX.life, v.life === "unsure"],
      ["Knowing your benefits", pKn, MAX.know, v.know === "unsure"]].map(function (c) {
        var b = band(c[1] / c[2], c[3]); return { label: c[0], points: c[1], max: c[2], band: b[0], text: b[1] }; });
    var cover = "Your savings cover about " + months(run) + " of fixed bills, against a target of " + target + " for a household like yours.", cap;
    if (v.fixed <= 0) cap = "Add your monthly fixed bills so the savings part of the score can be worked out.";
    else if (total >= 75) cap = "The basics look reasonably well covered. The detail is still worth confirming, particularly waiting periods and how long any benefit would last.";
    else if (total >= 50) cap = "There are gaps here worth a closer look. " + cover;
    else cap = "This household carries a lot of exposure. " + cover;
    var unk = cats.filter(function (c) { return c.band === "unknown"; }).length;
    var pay = { "Family protection score": total + " / 100" };
    cats.forEach(function (c) { pay[c.label] = c.text; });
    pay.Dependants = v.depsText || String(v.deps); pay.Household = single ? "Single income" : "Dual income";
    return { ready: v.fixed > 0, total: total, big: String(total), unit: "out of 100", caption: cap, cats: cats, run: run, target: target,
      noteTitle: unk >= 2 ? unk + " areas need a second look" : "How to read this score",
      note: (unk >= 2 ? "Not being sure is not the same as having a gap. It means there is something to look up, and that is the easiest part to fix. " : "") +
        "This score is an educational indicator only. It is not a statement of insurability and not a formal financial needs analysis.", payload: pay };
  }

  /* 3. Critical illness: gap = max(0, monthly cost x months - (savings + monthly help x months)). */
  function illness(v) {
    var m = v.months, ben = v.benefitKnown === "known" ? v.benefit : 0, monthly = v.essentials + v.childcare + v.recovery;
    var cost = monthly * m, res = v.savings + (ben + v.spouse) * m, gap = Math.max(0, cost - res), cap;
    if (monthly <= 0) cap = "Add your monthly bills to see what the time away would cost.";
    else if (gap === 0) cap = "Over " + m + " months, what you listed would cover the costs you listed. It is worth checking that all of it would really be available for the full period.";
    else cap = "Over " + m + " months away from work, this household would be short about " + money(gap) + " on the figures you entered.";
    var x = " x " + m, costs = [["Essential household bills", v.essentials], ["Extra childcare", v.childcare], ["Other recovery costs", v.recovery]]
      .filter(function (r) { return r[1] > 0; }).map(function (r) { return [r[0], money(r[1]) + x]; });
    var help = [];
    if (v.savings > 0) help.push(["Savings", money(v.savings)]);
    if (ben > 0) help.push(["Employer benefit", money(ben) + x]);
    if (v.spouse > 0) help.push(["Partner income toward bills", money(v.spouse) + x]);
    return { ready: monthly > 0, months: m, cost: cost, res: res, gap: gap, big: money(gap), unit: "", caption: cap, costs: costs, help: help,
      noteTitle: v.benefitKnown === "unsure" ? "Your employer benefit counts as zero here" : "What this number is not",
      note: (v.benefitKnown === "unsure" ? "You are not sure what it pays, and guessing would make this number look better than it is. Finding the real figure is the first thing to do. " : "") +
        "An illustrative gap is not a recommended amount of insurance. For context only: Combined Insurance's Canadian critical illness coverage pays a lump sum on diagnosis of a covered condition, from $10,000 to $100,000 depending on plan and eligibility.",
      payload: { Scenario: m + " months away from work", "Essential household costs over the period": money(cost), "Resources listed": money(res),
        "Illustrative gap": money(gap), "Employer benefit": v.benefitKnown === "known" ? money(ben) + " per month" : v.benefitKnown === "none" ? "None" : "Not sure, counted as zero" } };
  }
  g.MBCalc = { income: income, family: family, illness: illness, money: money, clamp: clamp };
})(typeof window !== "undefined" ? window : globalThis);
