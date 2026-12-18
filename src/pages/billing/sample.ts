// Sample data for the M4 preview pages (flag off). Every number is the hand-verified
// four-member example from DESIGN-CONTRACT.md §6.7–6.8 — labelled "Sample data" on screen.
// Nothing here is fetched, saved, or sent anywhere.

export const SAMPLE_MEMBER_COUNT = 4;

export const SAMPLE_BILLS = [
  { category: "Rent", note: "House rent", amount: 12000 },
  { category: "Gas", note: "Titas gas", amount: 1100 },
  { category: "Electricity", note: "DPDC", amount: 2350 },
  { category: "Maid", note: "Bua", amount: 2000 },
  { category: "Wi-Fi", note: "Link3", amount: 800 },
] as const;

export const SAMPLE_BILL_TOTAL = SAMPLE_BILLS.reduce((sum, bill) => sum + bill.amount, 0); // 18250
export const SAMPLE_UTILITY_SHARE = SAMPLE_BILL_TOTAL / SAMPLE_MEMBER_COUNT; // 4562.50

export interface SampleStatementRow {
  name: string;
  isManager: boolean;
  meals: number;
  mealCost: number;
  utilityShare: number;
  deposit: number;
  balance: number;
}

export const SAMPLE_STATEMENT: {
  approvedBazar: number;
  totalMeals: number;
  mealRate: number;
  fixedBills: number;
  members: SampleStatementRow[];
} = {
  approvedBazar: 12000,
  totalMeals: 200,
  mealRate: 60,
  fixedBills: SAMPLE_BILL_TOTAL,
  members: [
    { name: "Morshed", isManager: true, meals: 60, mealCost: 3600, utilityShare: 4562.5, deposit: 16000, balance: 7837.5 },
    { name: "Rahim", isManager: false, meals: 50, mealCost: 3000, utilityShare: 4562.5, deposit: 6000, balance: -1562.5 },
    { name: "Karim", isManager: false, meals: 50, mealCost: 3000, utilityShare: 4562.5, deposit: 6000, balance: -1562.5 },
    { name: "Sakib", isManager: false, meals: 40, mealCost: 2400, utilityShare: 4562.5, deposit: 2250, balance: -4712.5 },
  ],
};

/** Real sum of the sample balances: 0 (the proof line reads "Balances add up to ৳0.00"). */
export const SAMPLE_BALANCE_SUM = SAMPLE_STATEMENT.members.reduce((sum, member) => sum + member.balance, 0);
