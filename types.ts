export interface Participant {
  id: string;
  name: string;
}

export enum PaymentMethod {
  CASH = 'A VISTA',
  CREDIT = 'CREDITO',
  INSTALLMENT = 'PARCELADO'
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: string;
  payerId: string;
  paymentMethod: PaymentMethod;
  installments?: number; // Only if method is INSTALLMENT
  date: string;
}

export interface Settlement {
  fromId: string;
  toId: string;
  amount: number;
}

export interface Balance {
  participantId: string;
  paid: number;
  fairShare: number;
  balance: number; // positive = owed to them, negative = they owe
}