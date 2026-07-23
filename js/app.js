/* app.js — UI wiring and rendering for SkySfam. */
(function () {
  "use strict";

  var data = Store.load();
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------------- formatting ---------------- */
  function cur() { return data.settings.currency || "₹"; }
  function fmt(n) {
    var v = Number(n) || 0;
    var s = Math.abs(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (v < 0 ? "-" : "") + cur() + s;
  }
  function fmtKg(n) {
    return (Number(n) || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 3 }) + " kg";
  }
  function escapeHtml(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtDate(d) {
    if (!d) return "";
    var parts = d.split("-");
    if (parts.length === 3) return parts[2] + "/" + parts[1] + "/" + parts[0];
    return d;
  }

  function persist() { Store.save(data); }

  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }

  /* ---------------- tabs ---------------- */
  $$(".tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      $$(".tab").forEach(function (t) { t.classList.remove("active"); });
      $$(".panel").forEach(function (p) { p.classList.remove("active"); });
      tab.classList.add("active");
      $("#tab-" + tab.dataset.tab).classList.add("active");
    });
  });

  /* ---------------- generic sorted list by date desc ---------------- */
  function sortedByDate(arr) {
    return arr.slice().sort(function (a, b) {
      return (b.date || "").localeCompare(a.date || "");
    });
  }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function prefillDates() {
    $$('input[type="date"]').forEach(function (i) { if (!i.value) i.value = todayStr(); });
  }

  /* ============================================================
     EXPENSES
  ============================================================ */
  $("#expenseForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target;
    data.expenses.push({
      id: Store.uid(),
      date: f.date.value,
      category: f.category.value,
      description: f.description.value.trim(),
      amount: Number(f.amount.value) || 0
    });
    persist();
    f.reset();
    f.date.value = todayStr();
    renderAll();
    toast("Expense added");
  });

  function renderExpenses() {
    var tbody = $("#expenseTable tbody");
    var rows = sortedByDate(data.expenses);
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty">No expenses yet. Add your first cost above.</td></tr>';
      return;
    }
    var total = 0;
    tbody.innerHTML = rows.map(function (x) {
      total += Number(x.amount) || 0;
      var capital = Calc.isCapitalExpense(x) ? ' <span class="pill loan">capital</span>' : "";
      return "<tr>" +
        "<td>" + fmtDate(x.date) + "</td>" +
        "<td>" + escapeHtml(x.category) + capital + "</td>" +
        "<td>" + escapeHtml(x.description) + "</td>" +
        '<td class="num">' + fmt(x.amount) + "</td>" +
        '<td class="num"><button class="link-btn" data-del="expenses" data-id="' + x.id + '">Delete</button></td>' +
        "</tr>";
    }).join("") +
      '<tr><td colspan="3"><strong>Total</strong></td><td class="num"><strong>' + fmt(total) + "</strong></td><td></td></tr>";
  }

  /* ============================================================
     PRODUCTION
  ============================================================ */
  $("#productionForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target;
    data.production.push({
      id: Store.uid(),
      date: f.date.value,
      variety: f.variety.value.trim(),
      notes: f.notes.value.trim(),
      kg: Number(f.kg.value) || 0
    });
    persist();
    f.reset();
    f.date.value = todayStr();
    renderAll();
    toast("Harvest recorded");
  });

  function renderProduction() {
    var tbody = $("#productionTable tbody");
    var rows = sortedByDate(data.production);
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty">No harvests yet. Record production to compute cost per kg.</td></tr>';
      return;
    }
    var total = 0;
    tbody.innerHTML = rows.map(function (x) {
      total += Number(x.kg) || 0;
      return "<tr>" +
        "<td>" + fmtDate(x.date) + "</td>" +
        "<td>" + escapeHtml(x.variety) + "</td>" +
        "<td>" + escapeHtml(x.notes) + "</td>" +
        '<td class="num">' + fmtKg(x.kg) + "</td>" +
        '<td class="num"><button class="link-btn" data-del="production" data-id="' + x.id + '">Delete</button></td>' +
        "</tr>";
    }).join("") +
      '<tr><td colspan="3"><strong>Total produced</strong></td><td class="num"><strong>' + fmtKg(total) + "</strong></td><td></td></tr>";
  }

  /* ============================================================
     SALES
  ============================================================ */
  $("#salesForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target;
    data.sales.push({
      id: Store.uid(),
      date: f.date.value,
      buyer: f.buyer.value.trim(),
      kg: Number(f.kg.value) || 0,
      pricePerKg: Number(f.pricePerKg.value) || 0
    });
    persist();
    f.reset();
    f.date.value = todayStr();
    renderAll();
    toast("Sale added");
  });

  function renderSales() {
    var tbody = $("#salesTable tbody");
    var rows = sortedByDate(data.sales);
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty">No sales yet. Add sales to see revenue and profit.</td></tr>';
      return;
    }
    var totalKg = 0, totalAmt = 0;
    tbody.innerHTML = rows.map(function (x) {
      var t = Calc.saleTotal(x);
      totalKg += Number(x.kg) || 0; totalAmt += t;
      return "<tr>" +
        "<td>" + fmtDate(x.date) + "</td>" +
        "<td>" + escapeHtml(x.buyer) + "</td>" +
        '<td class="num">' + fmtKg(x.kg) + "</td>" +
        '<td class="num">' + fmt(x.pricePerKg) + "</td>" +
        '<td class="num">' + fmt(t) + "</td>" +
        '<td class="num"><button class="link-btn" data-del="sales" data-id="' + x.id + '">Delete</button></td>' +
        "</tr>";
    }).join("") +
      '<tr><td colspan="2"><strong>Total</strong></td><td class="num"><strong>' + fmtKg(totalKg) +
      '</strong></td><td></td><td class="num"><strong>' + fmt(totalAmt) + "</strong></td><td></td></tr>";
  }

  /* ============================================================
     CAPITAL & LOANS
  ============================================================ */
  $("#capitalForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target;
    data.capital.push({
      id: Store.uid(),
      date: f.date.value,
      type: f.type.value,
      note: f.note.value.trim(),
      amount: Number(f.amount.value) || 0
    });
    persist();
    f.reset();
    f.date.value = todayStr();
    renderAll();
    toast("Entry added");
  });

  function renderCapital() {
    var tbody = $("#capitalTable tbody");
    var rows = sortedByDate(data.capital);
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty">No capital or loans recorded yet.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map(function (x) {
      var isLoan = x.type === "loan";
      var pill = isLoan ? '<span class="pill loan">Loan</span>' : '<span class="pill">Owner capital</span>';
      return "<tr>" +
        "<td>" + fmtDate(x.date) + "</td>" +
        "<td>" + pill + "</td>" +
        "<td>" + escapeHtml(x.note) + "</td>" +
        '<td class="num">' + fmt(x.amount) + "</td>" +
        '<td class="num"><button class="link-btn" data-del="capital" data-id="' + x.id + '">Delete</button></td>' +
        "</tr>";
    }).join("");
  }

  /* ============================================================
     DELETE (event delegation)
  ============================================================ */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-del]");
    if (!btn) return;
    var key = btn.dataset.del, id = btn.dataset.id;
    data[key] = data[key].filter(function (x) { return x.id !== id; });
    persist();
    renderAll();
    toast("Deleted");
  });

  /* ============================================================
     DASHBOARD
  ============================================================ */
  function renderDashboard(r) {
    var kpis = [
      { label: "Total expenses", value: fmt(r.totalExpenses), sub: "Operating " + fmt(r.operatingExpenses) + " · Capital " + fmt(r.capitalExpenses) },
      { label: "Produced", value: fmtKg(r.totalKg), sub: "Sold " + fmtKg(r.soldKg) + " · In stock " + fmtKg(r.unsoldKg) },
      { label: "Cost / kg", value: fmt(r.costPerKg), sub: "Running cost basis" },
      { label: "Revenue", value: fmt(r.revenue), sub: "Avg " + fmt(r.avgSalePrice) + "/kg" },
      { label: "Net profit", value: fmt(r.netProfit), sub: r.netProfit >= 0 ? "Profit" : "Loss", cls: r.netProfit >= 0 ? "pos" : "neg" },
      { label: "Margin / kg", value: fmt(r.marginPerKg), sub: "Price − cost", cls: r.marginPerKg >= 0 ? "pos" : "neg" }
    ];
    $("#kpiGrid").innerHTML = kpis.map(function (k) {
      return '<div class="kpi"><div class="label">' + k.label + '</div>' +
        '<div class="value ' + (k.cls || "") + '">' + k.value + "</div>" +
        '<div class="sub">' + k.sub + "</div></div>";
    }).join("");

    // category bars
    var cats = Object.keys(r.byCategory).map(function (c) { return { c: c, v: r.byCategory[c] }; })
      .sort(function (a, b) { return b.v - a.v; });
    var maxCat = cats.length ? cats[0].v : 0;
    $("#categoryBars").innerHTML = cats.length ? cats.map(function (x) {
      var pct = maxCat > 0 ? (x.v / maxCat * 100) : 0;
      return '<div class="bar-row"><div class="bar-head"><span>' + escapeHtml(x.c) + "</span><span>" + fmt(x.v) +
        '</span></div><div class="bar-track"><div class="bar-fill out" style="width:' + pct + '%"></div></div></div>';
    }).join("") : '<div class="empty">No expenses recorded.</div>';

    // monthly cash flow: money in (capital+loan+sales) vs money out (expenses)
    var months = {};
    function bucket(m) { if (!months[m]) months[m] = { in: 0, out: 0 }; return months[m]; }
    function monthOf(d) { return (d || "").slice(0, 7); }
    data.expenses.forEach(function (x) { if (x.date) bucket(monthOf(x.date)).out += Number(x.amount) || 0; });
    data.sales.forEach(function (x) { if (x.date) bucket(monthOf(x.date)).in += Calc.saleTotal(x); });
    data.capital.forEach(function (x) { if (x.date) bucket(monthOf(x.date)).in += Number(x.amount) || 0; });
    var mk = Object.keys(months).sort().slice(-6);
    var maxFlow = mk.reduce(function (m, k) { return Math.max(m, months[k].in, months[k].out); }, 0);
    $("#monthlyFlow").innerHTML = mk.length ? mk.map(function (k) {
      var mo = months[k];
      var pin = maxFlow > 0 ? mo.in / maxFlow * 100 : 0;
      var pout = maxFlow > 0 ? mo.out / maxFlow * 100 : 0;
      return '<div class="bar-row"><div class="bar-head"><span>' + k + '</span><span>in ' + fmt(mo.in) + " · out " + fmt(mo.out) +
        '</span></div><div class="bar-track"><div class="bar-fill in" style="width:' + pin + '%"></div></div>' +
        '<div class="bar-track" style="margin-top:3px"><div class="bar-fill out" style="width:' + pout + '%"></div></div></div>';
    }).join("") : '<div class="empty">No activity recorded.</div>';
  }

  /* ============================================================
     REPORTS
  ============================================================ */
  function line(label, amount, cls) {
    return '<div class="report-line ' + (cls || "") + '"><span>' + label + '</span><span class="amt">' + fmt(amount) + "</span></div>";
  }

  function renderReports(r) {
    // ---- Cost per kg ----
    $("#costReport").innerHTML =
      '<div class="big-stat">' + fmt(r.costPerKg) + ' <span style="font-size:15px;font-weight:500;color:var(--muted)">per kg</span></div>' +
      line("Operating (running) expenses", r.operatingExpenses) +
      line("Total production", 0).replace(fmt(0), fmtKg(r.totalKg)) +
      line("Cost per kg  =  operating ÷ produced", r.costPerKg, "total") +
      '<p class="hint" style="margin-top:12px">Capital/equipment purchases (' + fmt(r.capitalExpenses) +
      ') are excluded from unit cost — they are fixed assets, not per-kg running costs.</p>';

    // ---- P&L ----
    $("#plReport").innerHTML =
      line("Revenue (sales)", r.revenue) +
      line("Less: cost of goods sold (" + fmtKg(r.soldKg) + " @ " + fmt(r.costPerKg) + ")", -r.cogs, "sub") +
      line("Gross profit", r.grossProfit, "total") +
      '<p class="hint" style="margin-top:10px">Cash view (revenue − all operating spend, ignoring unsold stock): <strong>' +
      fmt(r.cashProfit) + "</strong>. Closing inventory value (unsold " + fmtKg(r.unsoldKg) + "): <strong>" +
      fmt(r.inventoryValue) + "</strong>.</p>" +
      '<div class="big-stat ' + (r.netProfit >= 0 ? "" : "") + '" style="color:' +
      (r.netProfit >= 0 ? "var(--positive)" : "var(--negative)") + '">' +
      (r.netProfit >= 0 ? "Net profit " : "Net loss ") + fmt(Math.abs(r.netProfit)) + "</div>";

    // ---- Balance sheet ----
    var balancedOk = Math.abs(r.balanceDiff) < 0.01;
    $("#balanceReport").innerHTML =
      '<div class="report-grid">' +
        "<div>" +
          "<h4>Assets</h4>" +
          line("Cash", r.cash) +
          line("Inventory (unsold stock at cost)", r.inventoryValue) +
          line("Equipment / fixed assets", r.fixedAssets) +
          line("Total assets", r.totalAssets, "total") +
        "</div>" +
        "<div>" +
          "<h4>Liabilities &amp; Equity</h4>" +
          line("Loans (liabilities)", r.loans) +
          line("Owner capital", r.ownerCapital) +
          line("Retained earnings", r.retainedEarnings) +
          line("Total liabilities &amp; equity", r.totalLiabEquity, "total") +
        "</div>" +
      "</div>" +
      '<div class="balanced ' + (balancedOk ? "ok" : "off") + '">' +
        (balancedOk
          ? "✓ Balanced — assets equal liabilities plus equity."
          : "⚠ Out of balance by " + fmt(r.balanceDiff) + ".") +
      "</div>";
  }

  /* ============================================================
     EXPORT / IMPORT / RESET / PRINT / CURRENCY
  ============================================================ */
  $("#exportBtn").addEventListener("click", function () {
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "skysfam-backup-" + todayStr() + ".json";
    a.click();
    URL.revokeObjectURL(url);
    toast("Backup downloaded");
  });

  $("#importBtn").addEventListener("click", function () { $("#importFile").click(); });
  $("#importFile").addEventListener("change", function (e) {
    var file = e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(reader.result);
        var fresh = Store.defaults();
        fresh.settings = Object.assign(fresh.settings, parsed.settings || {});
        ["expenses", "production", "sales", "capital"].forEach(function (k) {
          if (Array.isArray(parsed[k])) fresh[k] = parsed[k];
        });
        data = fresh;
        persist();
        syncCurrency();
        renderAll();
        toast("Data imported");
      } catch (err) {
        toast("Import failed — invalid file");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  });

  $("#clearBtn").addEventListener("click", function () {
    if (confirm("This permanently deletes all SkySfam data in this browser. Continue?")) {
      data = Store.defaults();
      persist();
      syncCurrency();
      renderAll();
      toast("All data cleared");
    }
  });

  $("#printBtn").addEventListener("click", function () { window.print(); });

  var currencySelect = $("#currencySelect");
  currencySelect.addEventListener("change", function () {
    data.settings.currency = currencySelect.value;
    persist();
    renderAll();
  });
  function syncCurrency() { currencySelect.value = data.settings.currency || "₹"; }

  /* ============================================================
     RENDER ALL
  ============================================================ */
  function renderAll() {
    var r = Calc.buildReport(data);
    renderExpenses();
    renderProduction();
    renderSales();
    renderCapital();
    renderDashboard(r);
    renderReports(r);
  }

  /* ---------------- init ---------------- */
  syncCurrency();
  prefillDates();
  renderAll();
})();
