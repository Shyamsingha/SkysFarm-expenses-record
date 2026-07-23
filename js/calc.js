/* calc.js — the accounting engine for SkySfam.
 *
 * Accounting model (cash-basis with simple inventory valuation):
 *   - Expenses are split into OPERATING costs (running production costs) and
 *     CAPITAL costs (durable equipment -> fixed assets, not part of unit cost).
 *   - Cost per kg = operating expenses / total kg produced (COGS basis).
 *   - Inventory = unsold kg valued at that unit cost.
 *   - The balance sheet is constructed so that Assets = Liabilities + Equity
 *     by definition (see buildReport for the derivation).
 */
(function (global) {
  "use strict";

  var CAPITAL_CATEGORIES = ["Equipment"];

  function sum(arr, fn) {
    return arr.reduce(function (t, x) { return t + (fn ? fn(x) : x); }, 0);
  }

  function round(n, d) {
    var f = Math.pow(10, d == null ? 2 : d);
    return Math.round((n + Number.EPSILON) * f) / f;
  }

  function isCapitalExpense(exp) {
    return CAPITAL_CATEGORIES.indexOf(exp.category) !== -1;
  }

  function saleTotal(s) {
    return (Number(s.kg) || 0) * (Number(s.pricePerKg) || 0);
  }

  function buildReport(data) {
    var expenses = data.expenses || [];
    var production = data.production || [];
    var sales = data.sales || [];
    var capital = data.capital || [];

    // ----- Expenses split -----
    var totalExpenses = sum(expenses, function (e) { return Number(e.amount) || 0; });
    var capitalExpenses = sum(expenses.filter(isCapitalExpense), function (e) { return Number(e.amount) || 0; });
    var operatingExpenses = totalExpenses - capitalExpenses;

    // Per-category breakdown (for dashboard)
    var byCategory = {};
    expenses.forEach(function (e) {
      var c = e.category || "Other";
      byCategory[c] = (byCategory[c] || 0) + (Number(e.amount) || 0);
    });

    // ----- Production & sales -----
    var totalKg = sum(production, function (p) { return Number(p.kg) || 0; });
    var soldKg = sum(sales, function (s) { return Number(s.kg) || 0; });
    var unsoldKg = Math.max(0, totalKg - soldKg);
    var revenue = sum(sales, saleTotal);

    // ----- Unit economics -----
    // Cost per kg is based on operating (running) cost only.
    var costPerKg = totalKg > 0 ? operatingExpenses / totalKg : 0;
    var avgSalePrice = soldKg > 0 ? revenue / soldKg : 0;
    var marginPerKg = avgSalePrice - costPerKg;

    // Cost of goods sold = operating cost attributable to the kg actually sold.
    var cogs = costPerKg * soldKg;
    var inventoryValue = costPerKg * unsoldKg; // unsold stock valued at cost

    // ----- Profit & Loss (accrual: recognise cost of what was sold) -----
    // Net profit = revenue - COGS. Operating cost not yet sold stays as inventory.
    var grossProfit = revenue - cogs;
    var netProfit = grossProfit; // (single-stage P&L for this model)

    // Simple cash-basis profit too (useful reality check for the farmer)
    var cashProfit = revenue - operatingExpenses;

    // ----- Capital & liabilities -----
    var ownerCapital = sum(capital.filter(function (c) { return c.type === "capital"; }),
      function (c) { return Number(c.amount) || 0; });
    var loans = sum(capital.filter(function (c) { return c.type === "loan"; }),
      function (c) { return Number(c.amount) || 0; });

    // ----- Balance sheet -----
    // Cash = money in (capital + loans + sales) minus money out (all expenses).
    var cash = ownerCapital + loans + revenue - totalExpenses;
    var fixedAssets = capitalExpenses;           // equipment at cost
    var totalAssets = cash + fixedAssets + inventoryValue;

    // Retained earnings under this model:
    //   RE = revenue - COGS  (net profit) ...but cash already spent the full
    //   operating cost; the unsold portion sits in inventory, so:
    //   RE = revenue - operatingExpenses + inventoryValue = netProfit
    var retainedEarnings = revenue - operatingExpenses + inventoryValue;
    var equity = ownerCapital + retainedEarnings;
    var totalLiabEquity = loans + equity;

    // Derivation check (should be ~0):
    //   Assets       = ownerCapital + loans + revenue - totalExpenses + capitalExpenses + inventoryValue
    //                = ownerCapital + loans + revenue - operatingExpenses + inventoryValue
    //   Liab+Equity  = loans + ownerCapital + (revenue - operatingExpenses + inventoryValue)
    //   => equal.
    var balanceDiff = round(totalAssets - totalLiabEquity, 2);

    return {
      // expenses
      totalExpenses: round(totalExpenses),
      operatingExpenses: round(operatingExpenses),
      capitalExpenses: round(capitalExpenses),
      byCategory: byCategory,
      // production / sales
      totalKg: round(totalKg, 3),
      soldKg: round(soldKg, 3),
      unsoldKg: round(unsoldKg, 3),
      revenue: round(revenue),
      // unit economics
      costPerKg: round(costPerKg),
      avgSalePrice: round(avgSalePrice),
      marginPerKg: round(marginPerKg),
      cogs: round(cogs),
      inventoryValue: round(inventoryValue),
      // p&l
      grossProfit: round(grossProfit),
      netProfit: round(netProfit),
      cashProfit: round(cashProfit),
      // balance sheet
      ownerCapital: round(ownerCapital),
      loans: round(loans),
      cash: round(cash),
      fixedAssets: round(fixedAssets),
      totalAssets: round(totalAssets),
      retainedEarnings: round(retainedEarnings),
      equity: round(equity),
      totalLiabEquity: round(totalLiabEquity),
      balanceDiff: balanceDiff
    };
  }

  global.Calc = {
    buildReport: buildReport,
    saleTotal: saleTotal,
    isCapitalExpense: isCapitalExpense,
    round: round
  };
})(window);
