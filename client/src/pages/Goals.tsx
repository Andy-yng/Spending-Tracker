import { useEffect, useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { api } from "../lib/api";
import { SpendingGoal, Transaction } from "../types";
import { CATEGORIES } from "../constants";

function getMonthLabel(year: number, month: number) {
  return new Date(year, month).toLocaleString("default", {
    month: "long",
    year: "numeric",
  });
}

export default function Goals() {
  const [goals, setGoals] = useState<Record<string, string>>({});
  const [savedGoals, setSavedGoals] = useState<SpendingGoal[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [saving, setSaving] = useState<string | null>(null);

  // Month selector for PDF report
  const today = new Date();
  const [reportYear, setReportYear] = useState(today.getFullYear());
  const [reportMonth, setReportMonth] = useState(today.getMonth());

  async function load() {
    const [goalsData, txData] = await Promise.all([
      api.getGoals(),
      api.getTransactions(),
    ]);
    setSavedGoals(goalsData);
    setTransactions(txData);

    // Populate form inputs from saved goals
    const map: Record<string, string> = {};
    goalsData.forEach((g: SpendingGoal) => {
      map[g.category] = String(g.amount);
    });
    setGoals(map);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSave(category: string) {
    const amount = parseFloat(goals[category] || "0");
    if (isNaN(amount) || amount < 0) return;
    setSaving(category);
    try {
      await api.saveGoal(category, amount);
      await load();
    } finally {
      setSaving(null);
    }
  }

  function prevMonth() {
    if (reportMonth === 0) { setReportMonth(11); setReportYear(y => y - 1); }
    else setReportMonth(m => m - 1);
  }

  function nextMonth() {
    if (reportMonth === 11) { setReportMonth(0); setReportYear(y => y + 1); }
    else setReportMonth(m => m + 1);
  }

  function generatePDF() {
    const monthLabel = getMonthLabel(reportYear, reportMonth);

    // Filter transactions for the selected month
    const monthlyTx = transactions.filter((t) => {
      const d = new Date(t.date);
      return d.getFullYear() === reportYear && d.getMonth() === reportMonth;
    });

    const totalSpending = monthlyTx.reduce((sum, t) => sum + t.amount, 0);

    // Build rows: one per category that has spending or a goal
    const goalMap: Record<string, number> = {};
    savedGoals.forEach((g) => { goalMap[g.category] = g.amount; });

    const rows = CATEGORIES.map((cat) => {
      const spent = monthlyTx
        .filter((t) => t.category === cat)
        .reduce((sum, t) => sum + t.amount, 0);
      const goal = goalMap[cat];
      const hasGoal = goal !== undefined && goal > 0;

      let status = "—";
      if (hasGoal) {
        status = spent <= goal ? "✓ Goal Met" : "✗ Over Budget";
      }

      return {
        category: cat,
        spent,
        goal: hasGoal ? goal : null,
        status,
        hasGoal,
      };
    }).filter((r) => r.spent > 0 || r.hasGoal);

    // Build PDF
    const doc = new jsPDF();

    // Header
    doc.setFontSize(20);
    doc.setTextColor(79, 70, 229); // indigo
    doc.text("Spending Tracker", 14, 20);

    doc.setFontSize(13);
    doc.setTextColor(60, 60, 60);
    doc.text(`Monthly Report — ${monthLabel}`, 14, 30);

    doc.setFontSize(11);
    doc.setTextColor(100, 100, 100);
    doc.text(`Generated on ${new Date().toLocaleDateString()}`, 14, 38);

    // Summary line
    doc.setFontSize(12);
    doc.setTextColor(30, 30, 30);
    doc.text(`Total Spending: $${totalSpending.toFixed(2)}`, 14, 50);

    // Table
    autoTable(doc, {
      startY: 58,
      head: [["Category", "Spent", "Goal", "Status"]],
      body: rows.map((r) => [
        r.category,
        `$${r.spent.toFixed(2)}`,
        r.goal !== null ? `$${r.goal.toFixed(2)}` : "No goal set",
        r.status,
      ]),
      headStyles: { fillColor: [79, 70, 229] },
      bodyStyles: { textColor: [30, 30, 30] },
      alternateRowStyles: { fillColor: [245, 245, 255] },
      didParseCell(data) {
        if (data.section === "body" && data.column.index === 3) {
          const val = String(data.cell.raw);
          if (val.startsWith("✓")) data.cell.styles.textColor = [22, 163, 74];
          if (val.startsWith("✗")) data.cell.styles.textColor = [220, 38, 38];
        }
      },
    });

    doc.save(`spending-report-${reportYear}-${String(reportMonth + 1).padStart(2, "0")}.pdf`);
  }

  const goalMap: Record<string, number> = {};
  savedGoals.forEach((g) => { goalMap[g.category] = g.amount; });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Spending Goals</h1>

      {/* Goals per category */}
      <div className="bg-white rounded-lg shadow p-6">
        <p className="text-gray-500 text-sm mb-4">
          Set a monthly spending limit for each category. Leave blank for no goal.
        </p>
        <div className="space-y-3">
          {CATEGORIES.map((cat) => (
            <div key={cat} className="flex items-center gap-3">
              <span className="w-32 text-gray-700 font-medium">{cat}</span>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={goals[cat] ?? ""}
                  onChange={(e) =>
                    setGoals((prev) => ({ ...prev, [cat]: e.target.value }))
                  }
                  className="border rounded-lg pl-7 pr-3 py-2 w-36"
                />
              </div>
              <button
                onClick={() => handleSave(cat)}
                disabled={saving === cat}
                className="bg-indigo-600 text-white px-3 py-2 rounded-lg hover:bg-indigo-700 transition text-sm disabled:opacity-50"
              >
                {saving === cat ? "Saving..." : goalMap[cat] ? "Update" : "Set Goal"}
              </button>
              {goalMap[cat] ? (
                <span className="text-sm text-gray-400">
                  Current: ${goalMap[cat].toFixed(2)}/mo
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      {/* PDF Report */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Generate Monthly Report</h2>
        <p className="text-gray-500 text-sm mb-4">
          Download a PDF summary of your spending vs goals for any month.
        </p>

        {/* Month picker */}
        <div className="flex items-center gap-3 mb-5">
          <button onClick={prevMonth} className="p-2 rounded-lg hover:bg-gray-100 transition">
            &#8592;
          </button>
          <span className="font-medium w-44 text-center">
            {getMonthLabel(reportYear, reportMonth)}
          </span>
          <button
            onClick={nextMonth}
            disabled={reportYear === today.getFullYear() && reportMonth === today.getMonth()}
            className="p-2 rounded-lg hover:bg-gray-100 transition disabled:opacity-30"
          >
            &#8594;
          </button>
        </div>

        <button
          onClick={generatePDF}
          className="bg-indigo-600 text-white px-5 py-2.5 rounded-lg hover:bg-indigo-700 transition flex items-center gap-2"
        >
          Download PDF Report
        </button>
      </div>
    </div>
  );
}
