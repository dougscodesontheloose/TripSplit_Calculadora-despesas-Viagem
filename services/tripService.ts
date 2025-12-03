import { Balance, Expense, Participant, Settlement } from "../types";

export const calculateBalances = (
  participants: Participant[],
  expenses: Expense[]
): Balance[] => {
  const totalExpense = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const fairShare = totalExpense / (participants.length || 1);

  const paidByPerson: Record<string, number> = {};
  participants.forEach((p) => (paidByPerson[p.id] = 0));

  expenses.forEach((exp) => {
    if (paidByPerson[exp.payerId] !== undefined) {
      paidByPerson[exp.payerId] += exp.amount;
    }
  });

  return participants.map((p) => {
    const paid = paidByPerson[p.id] || 0;
    return {
      participantId: p.id,
      paid,
      fairShare,
      balance: paid - fairShare,
    };
  });
};

export const calculateSettlements = (balances: Balance[]): Settlement[] => {
  let debtors = balances
    .filter((b) => b.balance < -0.01)
    .sort((a, b) => a.balance - b.balance); // Ascending (most negative first)
  
  let creditors = balances
    .filter((b) => b.balance > 0.01)
    .sort((a, b) => b.balance - a.balance); // Descending (most positive first)

  const settlements: Settlement[] = [];

  let i = 0; // debtor index
  let j = 0; // creditor index

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];

    // The amount to settle is the minimum of what the debtor owes and what the creditor is owed
    const amount = Math.min(Math.abs(debtor.balance), creditor.balance);

    settlements.push({
      fromId: debtor.participantId,
      toId: creditor.participantId,
      amount,
    });

    // Adjust remaining balances
    debtor.balance += amount;
    creditor.balance -= amount;

    // Move to next person if their balance is settled (close to 0)
    if (Math.abs(debtor.balance) < 0.01) i++;
    if (creditor.balance < 0.01) j++;
  }

  return settlements;
};