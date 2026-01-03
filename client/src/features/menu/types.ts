export type Category = 'NOODLES' | 'RICE' | 'APPETIZERS' | 'SOUPS' | 'DESSERTS' | 'DRINKS';

export interface Dish {
  id: string;
  name: string;
  description: string;
  price: string; // Decimal comes as string from API
  category: Category;
  image: string;
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
}
