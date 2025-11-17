export interface UserOut {
  id: number;
  name: string;
  email: string;
}

export interface TokenOut {
  access_token: string;
  refresh_token: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export type MovementType = "IN" | "OUT";

export interface StockMovementIn {
  product_id: number;
  movement_type: MovementType;
  quantity: number;
  note?: string;
}

export interface StockMovementOut {
  id: number;
  product_id: number;
  product?: {
    id: number;
    name: string;
  };
  movement_type: MovementType;
  quantity: number;
  created_at: string;
  updated_at: string;
  note?: string;
  user: {
    id: number;
    name: string;
  };
}

export interface BalanceOut {
  product_id: number;
  product_name?: string;
  balance: number;
}

export interface ProductOut {
  id: number;
  name: string;
}

export interface ChatbotMessageIn {
  question: string;
  pergunta?: string;
}

export interface ChatbotMessageOut {
  answer: string;
  stock_snapshot: Array<{
    product_id: number;
    product_name: string;
    balance: number;
  }>;
}

export interface ErrorResponse {
  detail: string;
}
