import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { Transaction } from "../types";
import { CATEGORIES } from "../constants";

function getMonthLabel(year: number, month: number) {
  return new Date(year, month).toLocaleString("default", {
    month: "long",
    year: "numeric",
  });
}

export default function Dashboard() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  // Month navigation
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  // Form state
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(today.toISOString().split("T")[0]);

  async function loadTransactions() {
    try {
      const data = await api.getTransactions();
      setTransactions(data);
    } catch (err) {
      console.error("Failed to load transactions", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTransactions();
  }, []);

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  }

  function nextMonth() {
    if (month === 11) { setMonth(0); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  }

  // Transactions for the selected month
  const monthlyTransactions = transactions.filter((t) => {
    const d = new Date(t.date);
    return d.getFullYear() === year && d.getMonth() === month;
  });

  // All transactions strictly before the selected month
  const pastTransactions = transactions.filter((t) => {
    const d = new Date(t.date);
    const ty = d.getFullYear(), tm = d.getMonth();
    return ty < year || (ty === year && tm < month);
  });

  // Count how many distinct past months have any transactions
  const pastMonthKeys = new Set(
    pastTransactions.map((t) => {
      const d = new Date(t.date);
      return `${d.getFullYear()}-${d.getMonth()}`;
    })
  );
  const numPastMonths = pastMonthKeys.size;

  // Total spending for the month
  const totalSpending = monthlyTransactions.reduce((sum, t) => sum + t.amount, 0);

  // Category breakdown (for the bar chart card)
  const byCategory = CATEGORIES.map((cat) => {
    const total = monthlyTransactions
      .filter((t) => t.category === cat)
      .reduce((sum, t) => sum + t.amount, 0);
    return { cat, total };
  }).filter((c) => c.total > 0).sort((a, b) => b.total - a.total);

  // vs. Average comparison (only relevant if there's at least 1 past month)
  const comparisons = numPastMonths > 0
    ? CATEGORIES.map((cat) => {
        const thisMonth = monthlyTransactions
          .filter((t) => t.category === cat)
          .reduce((sum, t) => sum + t.amount, 0);

        const pastTotal = pastTransactions
          .filter((t) => t.category === cat)
          .reduce((sum, t) => sum + t.amount, 0);

        const avg = pastTotal / numPastMonths;

        // Skip categories with no activity at all
        if (thisMonth === 0 && avg === 0) return null;

        const diff = thisMonth - avg;
        // pct is null when there's no past history for this category (brand new)
        const pct = avg > 0 ? (diff / avg) * 100 : null;

        return { cat, thisMonth, avg, diff, pct };
      }).filter(Boolean)
    : [];

  async function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    try {
      await api.createTransaction({ amount: parseFloat(amount), category, description, date });
      setAmount("");
      setDescription("");
      loadTransactions();
    } catch (err) {
      console.error("Failed to create transaction", err);
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.deleteTransaction(id);
      loadTransactions();
    } catch (err) {
      console.error("Failed to delete transaction", err);
    }
  }

  if (loading) return <p className="text-gray-500">Loading...</p>;

  return (
    <div className="space-y-6">
      {/* Month navigation */}
      <div className="flex items-center gap-4">
        <button onClick={prevMonth} className="p-2 rounded-lg hover:bg-gray-200 transition">
          &#8592;
        </button>
        <h1 className="text-2xl font-bold w-52 text-center">
          {getMonthLabel(year, month)}
        </h1>
        <button
          onClick={nextMonth}
          disabled={year === today.getFullYear() && month === today.getMonth()}
          className="p-2 rounded-lg hover:bg-gray-200 transition disabled:opacity-30"
        >
          &#8594;
        </button>
      </div>

      {/* Monthly total + category breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Total */}
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-500 text-sm mb-1">Total Spending</p>
          <p className="text-3xl font-bold text-gray-900">${totalSpending.toFixed(2)}</p>
          <p className="text-sm text-gray-400 mt-1">
            {monthlyTransactions.length} transaction{monthlyTransactions.length !== 1 ? "s" : ""}
          </p>
        </div>

        {/* Category breakdown */}
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-500 text-sm mb-3">By Category</p>
          {byCategory.length === 0 ? (
            <p className="text-gray-400 text-sm">No spending this month.</p>
          ) : (
            <ul className="space-y-2">
              {byCategory.map(({ cat, total }) => {
                const pct = totalSpending > 0 ? (total / totalSpending) * 100 : 0;
                return (
                  <li key={cat}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-700">{cat}</span>
                      <span className="font-medium">${total.toFixed(2)}</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5">
                      <div
                        className="bg-indigo-500 h-1.5 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* vs. Average comparison */}
      {comparisons.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-800 font-semibold mb-1">vs. Your Average</p>
          <p className="text-gray-400 text-sm mb-4">
            Compared to your monthly average across the past {numPastMonths} month{numPastMonths !== 1 ? "s" : ""}
          </p>
          <div className="divide-y">
            {comparisons.map((row) => {
              if (!row) return null;
              const { cat, thisMonth, avg, diff, pct } = row;

              const isNew = pct === null;
              const isUp = !isNew && diff > 0;
              const isDown = !isNew && diff < 0;
              const isFlat = !isNew && diff === 0;

              const badgeClass = isNew
                ? "bg-gray-100 text-gray-500"
                : isUp
                ? "bg-red-100 text-red-600"
                : isDown
                ? "bg-green-100 text-green-600"
                : "bg-gray-100 text-gray-500";

              const badgeText = isNew
                ? "New"
                : isFlat
                ? "No change"
                : `${isUp ? "+" : ""}${pct!.toFixed(0)}%`;

              return (
                <div key={cat} className="py-3 flex items-center justify-between">
                  <span className="text-gray-700 w-28">{cat}</span>
                  <div className="flex items-center gap-6 text-sm">
                    <div className="text-right">
                      <p className="text-gray-400 text-xs">This month</p>
                      <p className="font-semibold text-gray-800">${thisMonth.toFixed(2)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-gray-400 text-xs">Avg</p>
                      <p className="font-medium text-gray-500">${avg.toFixed(2)}</p>
                    </div>
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${badgeClass}`}>
                      {badgeText}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add expense form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Add Expense</h2>
        <div className="grid grid-cols-2 gap-4">
          <input
            type="number"
            step="0.01"
            placeholder="Amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            className="border rounded-lg px-3 py-2"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="border rounded-lg px-3 py-2"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="border rounded-lg px-3 py-2"
          />
          <input
            type="text"
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="border rounded-lg px-3 py-2"
          />
        </div>
        <button
          type="submit"
          className="mt-4 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition"
        >
          Add Expense
        </button>
      </form>

      {/* Transaction list for selected month */}
      <div className="bg-white rounded-lg shadow">
        <h2 className="text-lg font-semibold p-6 pb-3">Transactions</h2>
        {monthlyTransactions.length === 0 ? (
          <p className="px-6 pb-6 text-gray-500">No transactions this month.</p>
        ) : (
          <ul className="divide-y">
            {monthlyTransactions
              .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
              .map((t) => (
                <li key={t.id} className="px-6 py-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium">
                      {t.category}
                      {t.description && (
                        <span className="text-gray-500 font-normal"> — {t.description}</span>
                      )}
                    </p>
                    <p className="text-sm text-gray-400">
                      {new Date(t.date).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-semibold text-gray-800">
                      ${t.amount.toFixed(2)}
                    </span>
                    <button
                      onClick={() => handleDelete(t.id)}
                      className="text-gray-400 hover:text-red-500 text-sm"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
          </ul>
        )}
      </div>
    </div>
  );
}
