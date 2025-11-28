
// FIX: The React namespace is required for types like React.Dispatch.
import React, { createContext } from 'react';
import { User, CartItem, MyListItem, Product, Category, PriceGroup, SpecialPrice, Order, PriceGroupSpecialPrice, Supplier } from '../types';

interface AppContextType {
    currentUser: User | null;
    handleLogout: () => void;
    cart: CartItem[];
    setCart: React.Dispatch<React.SetStateAction<CartItem[]>>;
    myList: MyListItem[];
    setMyList: React.Dispatch<React.SetStateAction<MyListItem[]>>;
    products: Product[];
    setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
    categories: Category[];
    setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
    users: User[];
    setUsers: React.Dispatch<React.SetStateAction<User[]>>;
    priceGroups: PriceGroup[];
    setPriceGroups: React.Dispatch<React.SetStateAction<PriceGroup[]>>;
    specialPrices: SpecialPrice[];
    setSpecialPrices: React.Dispatch<React.SetStateAction<SpecialPrice[]>>;
    priceGroupSpecialPrices: PriceGroupSpecialPrice[];
    setPriceGroupSpecialPrices: React.Dispatch<React.SetStateAction<PriceGroupSpecialPrice[]>>;
    orders: Order[];
    setOrders: React.Dispatch<React.SetStateAction<Order[]>>;
    handleDeleteOrder: (orderId: number) => void;
    suppliers: Supplier[];
    setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>;
}

export const AppContext = createContext<AppContextType | null>(null);