export interface SettlementInputMember {
  userId: number;
  name: string;
  finalBalance: number;
}

export interface SettlementTransfer {
  fromUserId: number;
  fromName: string;
  fromDisplayName: string;
  toUserId: number;
  toName: string;
  toDisplayName: string;
  amount: number;
}

export interface MessFundPayment {
  fromUserId: number;
  fromName: string;
  fromDisplayName: string;
  amount: number;
}

export interface MessFundPayout {
  toUserId: number;
  toName: string;
  toDisplayName: string;
  amount: number;
}

export interface SettlementPlan {
  transfers: SettlementTransfer[];
  messFundPayments: MessFundPayment[];
  messFundPayouts: MessFundPayout[];
  messFundAdds: number;
  allSettled: boolean;
}

function withManagerLabel(name: string, userId: number, managerId: number | null | undefined): string {
  return managerId != null && userId === managerId ? `${name} (Mess Manager)` : name;
}

/**
 * Greedy month-end settlement matcher working in integer poisha (cents) to avoid float drift.
 * Matches every member who owes (finalBalance < 0) against members who receive (finalBalance > 0),
 * preserving any Mess Fund surplus (total payable > total receivable) or shortfall (receivable > payable).
 */
export function computeSettlementPlan(
  members: SettlementInputMember[],
  managerId?: number | null,
): SettlementPlan {
  const debtors: Array<{
    userId: number;
    name: string;
    displayName: string;
    remainingCents: number;
  }> = [];
  const creditors: Array<{
    userId: number;
    name: string;
    displayName: string;
    remainingCents: number;
  }> = [];

  for (const member of members) {
    const cents = Math.round(member.finalBalance * 100);
    if (cents < 0) {
      debtors.push({
        userId: member.userId,
        name: member.name,
        displayName: withManagerLabel(member.name, member.userId, managerId),
        remainingCents: -cents,
      });
    } else if (cents > 0) {
      creditors.push({
        userId: member.userId,
        name: member.name,
        displayName: withManagerLabel(member.name, member.userId, managerId),
        remainingCents: cents,
      });
    }
  }

  debtors.sort((a, b) => b.remainingCents - a.remainingCents || a.userId - b.userId);
  creditors.sort((a, b) => b.remainingCents - a.remainingCents || a.userId - b.userId);

  const transfers: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transferCents = Math.min(debtor.remainingCents, creditor.remainingCents);

    if (transferCents > 0) {
      transfers.push({
        fromUserId: debtor.userId,
        fromName: debtor.name,
        fromDisplayName: debtor.displayName,
        toUserId: creditor.userId,
        toName: creditor.name,
        toDisplayName: creditor.displayName,
        amount: transferCents / 100,
      });
      debtor.remainingCents -= transferCents;
      creditor.remainingCents -= transferCents;
    }

    if (debtor.remainingCents === 0) i += 1;
    if (creditor.remainingCents === 0) j += 1;
  }

  const messFundPayments: MessFundPayment[] = debtors
    .filter((debtor) => debtor.remainingCents > 0)
    .map((debtor) => ({
      fromUserId: debtor.userId,
      fromName: debtor.name,
      fromDisplayName: debtor.displayName,
      amount: debtor.remainingCents / 100,
    }));

  const messFundPayouts: MessFundPayout[] = creditors
    .filter((creditor) => creditor.remainingCents > 0)
    .map((creditor) => ({
      toUserId: creditor.userId,
      toName: creditor.name,
      toDisplayName: creditor.displayName,
      amount: creditor.remainingCents / 100,
    }));

  const messFundAddsCents = creditors.reduce((sum, creditor) => sum + creditor.remainingCents, 0);

  return {
    transfers,
    messFundPayments,
    messFundPayouts,
    messFundAdds: messFundAddsCents / 100,
    allSettled: debtors.length === 0 && creditors.length === 0,
  };
}
