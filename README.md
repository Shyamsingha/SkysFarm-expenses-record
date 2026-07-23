# 🍄 SkySfam — Mushroom Production Expense Tracker

A lightweight web app for **SkySfam** to record mushroom-farming expenses and
instantly see the numbers that matter:

- **Cost per kilogram** of mushrooms produced
- **Profit & Loss** statement
- A **balance sheet** (that always balances)

It runs entirely in the browser — no server, no database, no sign-up. All data
is stored privately in your browser's `localStorage`, and can be exported to /
imported from a JSON backup file.

## Running it

Because everything is static, you can just open it or serve it:

```bash
# Option A — open directly
open index.html            # macOS  (or double-click the file)

# Option B — serve locally (recommended)
python3 -m http.server 8000
# then visit http://localhost:8000
```

No build step and no dependencies are required.

## How it works

Enter data on four tabs and the reports update live:

| Tab | What you record |
|-----|-----------------|
| **Expenses** | Every running cost — spawn, substrate, labour, utilities, rent, transport, etc. Durable purchases (dryer, fans, shelving) are tagged **Equipment** and treated as fixed assets. |
| **Production** | Each harvest in kilograms, by variety/batch. |
| **Sales** | Quantity sold and price per kg. |
| **Capital & Loans** | Money put into the farm — owner capital (equity) or loans (liability). |

### The numbers

- **Cost per kg** = *operating expenses ÷ total kg produced*. Equipment
  (capital) spend is excluded so the unit cost reflects true running cost.
- **Cost of goods sold (COGS)** = *cost per kg × kg sold*.
- **Net profit** = *revenue − COGS*. Unsold mushrooms are carried as
  **inventory** valued at cost.
- **Balance sheet**: `Assets (cash + inventory + equipment) = Liabilities (loans) + Equity (owner capital + retained earnings)`.
  By construction this always balances; the report shows a ✓ confirmation.

## Project structure

```
index.html          Layout, tabs and forms
css/styles.css      Styling (light, responsive, print-friendly)
js/storage.js       localStorage persistence + JSON import/export
js/calc.js          Accounting engine (cost/kg, P&L, balance sheet)
js/app.js           UI wiring and rendering
```

## Backups

Use **Export** in the header to download a JSON snapshot, and **Import** to
restore it — handy for moving between devices or keeping a periodic backup.

## Printing

The **Reports** tab has a *Print / Save as PDF* button that produces a clean,
form-free copy of the three statements.
