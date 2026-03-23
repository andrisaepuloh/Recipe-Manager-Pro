export interface Ingredient {
  id: string;
  name: string;
  amount: string;
  unit: string;
}

export interface MasterIngredient {
  id: string;
  name: string;
  purchaseUnit: string;
  purchasePrice: number;
  usageUnit: string;
  usagePrice: number;
  conversionRatio: number;
  yield: number;
  supplierId?: string;
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  brandId: string;
  ingredients: Ingredient[];
  instructions: string[];
  prepTime: string;
  cookTime: string;
  servings: number;
  imageUrl?: string;
  category: string;
  sellingPrice: number;
  hppPercent: number;
  profitPerPortion: number;
  hppPerPortion: number;
  totalIngredientCost: number;
}

export interface Supplier {
  id: string;
  name: string;
  contact: string;
  email: string;
  category: string;
  rating: number;
}

export interface Brand {
  id: string;
  name: string;
  logo?: string;
  description: string;
}

export interface UserProfile {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: string;
  createdAt: string;
  bio?: string;
  phone?: string;
  address?: string;
}
