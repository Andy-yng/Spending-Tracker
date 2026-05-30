export interface Transaction {
  id: string;
  userId: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  description: string | null;
  date: string;
  billId: string | null;
  createdAt: string;
}

export interface SpendingGoal {
  id: string;
  userId: string;
  category: string;
  amount: number;
}
