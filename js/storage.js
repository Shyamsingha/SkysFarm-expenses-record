/* storage.js — tiny persistence layer over localStorage.
 * All SkySfam data lives under a single key as one JSON document. */
(function (global) {
  "use strict";

  var KEY = "skysfam_expenses_v1";

  var DEFAULT_DATA = {
    settings: { currency: "₹" },
    expenses: [],     // { id, date, category, description, amount }
    production: [],    // { id, date, variety, notes, kg }
    sales: [],         // { id, date, buyer, kg, pricePerKg }
    capital: []        // { id, date, type: 'capital'|'loan', note, amount }
  };

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function load() {
    try {
      var raw = global.localStorage.getItem(KEY);
      if (!raw) return clone(DEFAULT_DATA);
      var parsed = JSON.parse(raw);
      // merge with defaults so older/partial documents stay valid
      var data = clone(DEFAULT_DATA);
      data.settings = Object.assign(data.settings, parsed.settings || {});
      ["expenses", "production", "sales", "capital"].forEach(function (k) {
        if (Array.isArray(parsed[k])) data[k] = parsed[k];
      });
      return data;
    } catch (e) {
      console.error("Failed to read stored data:", e);
      return clone(DEFAULT_DATA);
    }
  }

  function save(data) {
    global.localStorage.setItem(KEY, JSON.stringify(data));
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  global.Store = {
    KEY: KEY,
    load: load,
    save: save,
    uid: uid,
    defaults: function () { return clone(DEFAULT_DATA); }
  };
})(window);
