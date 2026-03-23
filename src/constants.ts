import { Recipe, Supplier, Brand, MasterIngredient } from './types';

export const INITIAL_BRANDS: Brand[] = [
  { id: 'b1', name: 'Gourmet Elite', description: 'Premium fine dining concepts' },
  { id: 'b2', name: 'Street Bites', description: 'Casual urban street food' },
  { id: 'b3', name: 'Green Leaf', description: 'Healthy and organic focused' },
];

export const INITIAL_SUPPLIERS: Supplier[] = [
  { id: 's1', name: 'Fresh Farms Co.', contact: '+1 234 567 890', email: 'orders@freshfarms.com', category: 'Produce', rating: 4.8 },
  { id: 's2', name: 'Ocean Catch', contact: '+1 987 654 321', email: 'sales@oceancatch.com', category: 'Seafood', rating: 4.5 },
  { id: 's3', name: 'Spice Route', contact: '+1 555 012 345', email: 'hello@spiceroute.com', category: 'Spices', rating: 4.9 },
];

export const INITIAL_RECIPES: Recipe[] = [
  {
    id: 'r1',
    title: 'RCP - Bumbu Sambal Mercon',
    description: 'A creamy, luxurious risotto with fresh black truffles and aged parmesan.',
    brandId: 'b1',
    ingredients: [
      { id: 'i1', name: 'Arborio Rice', amount: '200', unit: 'g' },
      { id: 'i2', name: 'Black Truffle', amount: '20', unit: 'g' },
      { id: 'i3', name: 'Parmesan Cheese', amount: '50', unit: 'g' },
      { id: 'i4', name: 'Vegetable Stock', amount: '500', unit: 'ml' },
    ],
    instructions: [
      'Heat the stock in a saucepan.',
      'Toast the rice in a large pan with some butter.',
      'Slowly add stock one ladle at a time, stirring constantly.',
      'Finish with grated parmesan and sliced truffles.'
    ],
    prepTime: '15 min',
    cookTime: '25 min',
    servings: 2,
    category: 'Main Course',
    imageUrl: 'https://picsum.photos/seed/risotto/800/600',
    sellingPrice: 3000,
    hppPercent: 97.21,
    profitPerPortion: 83.72,
    hppPerPortion: 2916.28,
    totalIngredientCost: 11665.13
  },
  {
    id: 'r2',
    title: 'RCP - Tetelan Rebus Merah / 2kg',
    description: 'Mini wagyu beef burgers with spicy aioli and pickled onions.',
    brandId: 'b2',
    ingredients: [
      { id: 'i5', name: 'Wagyu Beef', amount: '300', unit: 'g' },
      { id: 'i6', name: 'Slider Buns', amount: '4', unit: 'pcs' },
      { id: 'i7', name: 'Sriracha Aioli', amount: '50', unit: 'ml' },
    ],
    instructions: [
      'Form beef into small patties.',
      'Grill to medium-rare.',
      'Toast buns and assemble with aioli and onions.'
    ],
    prepTime: '20 min',
    cookTime: '10 min',
    servings: 2,
    category: 'Appetizer',
    imageUrl: 'https://picsum.photos/seed/burger/800/600',
    sellingPrice: 13500,
    hppPercent: 99.32,
    profitPerPortion: 91.61,
    hppPerPortion: 13408.39,
    totalIngredientCost: 268167.78
  },
  {
    id: 'r3',
    title: 'TETELAN MERCON MERAH MERONA',
    description: 'A vibrant and spicy beef dish.',
    brandId: 'b1',
    ingredients: [
      { id: 'i8', name: 'Beef', amount: '500', unit: 'g' },
      { id: 'i9', name: 'Chili', amount: '100', unit: 'g' },
    ],
    instructions: [
      'Sauté the spices.',
      'Add beef and cook until tender.'
    ],
    prepTime: '30 min',
    cookTime: '60 min',
    servings: 4,
    category: 'Main Course',
    imageUrl: 'https://picsum.photos/seed/mercon/800/600',
    sellingPrice: 35000,
    hppPercent: 46.64,
    profitPerPortion: 18675.33,
    hppPerPortion: 16324.67,
    totalIngredientCost: 16324.67
  }
];

export const INITIAL_MASTER_INGREDIENTS: MasterIngredient[] = [
  { 
    id: 'mi1', 
    name: 'AIR GALON ISI ULANG 3T / 18000ML', 
    purchaseUnit: 'Galon', 
    purchasePrice: 7000, 
    usageUnit: 'Ml', 
    usagePrice: 0.39, 
    conversionRatio: 18000,
    yield: 100
  },
  { 
    id: 'mi2', 
    name: 'AIR GALON ISI ULANG PIRAMIC / 18000ML', 
    purchaseUnit: 'Galon', 
    purchasePrice: 8000, 
    usageUnit: 'Ml', 
    usagePrice: 0.44, 
    conversionRatio: 18000,
    yield: 100
  },
  { 
    id: 'mi3', 
    name: 'AIR MINERAL LE MINERALE / 600ML', 
    purchaseUnit: 'Box', 
    purchasePrice: 54000, 
    usageUnit: 'Botol', 
    usagePrice: 2250, 
    conversionRatio: 24,
    yield: 100
  },
  { id: 'mi4', name: 'Wagyu Beef', purchaseUnit: 'kg', purchasePrice: 500000, usageUnit: 'g', usagePrice: 500, conversionRatio: 1000, yield: 100 },
  { id: 'mi5', name: 'Black Truffle', purchaseUnit: 'g', purchasePrice: 100000, usageUnit: 'g', usagePrice: 100000, conversionRatio: 1, yield: 100 },
  { id: 'mi6', name: 'Arborio Rice', purchaseUnit: 'kg', purchasePrice: 45000, usageUnit: 'g', usagePrice: 45, conversionRatio: 1000, yield: 100 },
  { id: 'mi7', name: 'Parmesan Cheese', purchaseUnit: 'kg', purchasePrice: 250000, usageUnit: 'g', usagePrice: 250, conversionRatio: 1000, yield: 100 },
];

export const COMMON_INGREDIENTS = [
  'Salt', 'Black Pepper', 'Olive Oil', 'Garlic', 'Onion', 'Butter', 'Flour', 'Sugar', 
  'Milk', 'Eggs', 'Chicken Breast', 'Beef', 'Rice', 'Pasta', 'Tomato', 'Basil', 
  'Lemon', 'Ginger', 'Soy Sauce', 'Honey', 'Vinegar', 'Heavy Cream', 'Parmesan',
  'Cheddar', 'Potatoes', 'Carrots', 'Bell Pepper', 'Spinach', 'Mushrooms'
];

export const COMMON_UNITS = [
  'g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'pcs', 'oz', 'lb', 'pinch', 'clove'
];
