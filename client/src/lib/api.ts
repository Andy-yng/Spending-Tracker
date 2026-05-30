const API_BASE = "/api";

async function request(path: string, options: RequestInit = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error(error.error || "Request failed");
  }

  return res.json();
}

export const api = {
  // Transactions
  getTransactions: () => request("/transactions"),
  createTransaction: (data: {
    amount: number;
    category: string;
    description?: string;
    date: string;
  }) => request("/transactions", { method: "POST", body: JSON.stringify({ ...data, type: "expense" }) }),
  deleteTransaction: (id: string) =>
    request(`/transactions/${id}`, { method: "DELETE" }),

  // Spending Goals
  getGoals: () => request("/goals"),
  saveGoal: (category: string, amount: number) =>
    request("/goals", { method: "POST", body: JSON.stringify({ category, amount }) }),
};
