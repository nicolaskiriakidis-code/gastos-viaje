export type Category = 'Hotel' | 'Transporte' | 'Comida' | 'Compras' | 'Entretenimiento' | 'Varios';
export type PaymentMethod = 'Tarjeta' | 'Efectivo';

export type Expense = {
  id: string;
  date: string;
  merchant: string;
  concept?: string;
  country: string;
  category: Category;
  currency: string;
  amount: number;
  usdRate: number;
  paymentMethod: PaymentMethod;
  receiptImage?: string;
};

export type Trip = {
  id: string;
  name: string;
  startDate?: string;
  endDate?: string;
  budgetUsd?: number;
  expenses: Expense[];
  createdAt: string;
};
