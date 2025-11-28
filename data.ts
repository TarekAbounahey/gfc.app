
import { User, Product, Category, SpecialPrice, PriceGroup, Order, OrderItem, MyListItem, PriceGroupSpecialPrice, Supplier } from './types';

export const MOCK_USERS: User[] = [
    { id: 1, username: 'testuser', email: 'test@example.com', telephone: '1234567890', password: 'password', is_admin: false, price_group_id: 1, address: "123 Test St, Testville" },
    { id: 2, username: 'admingfc', email: 'admin@gfc.com', telephone: '0987654321', password: 'password', is_admin: true, price_group_id: null, address: "1 Admin Way, Corporate City" },
    { id: 3, username: 'specialcustomer', email: 'special@example.com', telephone: '1122334455', password: 'password', is_admin: false, price_group_id: null, address: "456 Special Ave, Uniqueton" },
    { id: 4, username: 'bulkbuyer', email: 'bulk@example.com', telephone: '5544332211', password: 'password', is_admin: false, price_group_id: 2, address: "789 Wholesale Rd, Industrio" },
];

export const MOCK_SUPPLIERS: Supplier[] = [
    { id: 1, name: 'Fresh Farms Ltd.' },
    { id: 2, name: 'DairyBest' },
    { id: 3, name: 'Artisan Bakes' },
    { id: 4, name: 'Quality Meats Co.' },
    { id: 5, name: 'Pantry Provisions' },
    { id: 6, name: 'Grove Juicery' },
    { id: 7, name: 'Global Coffee Inc.' },
    { id: 8, name: 'Ocean Fresh Seafood' },
];

export const MOCK_CATEGORIES: Category[] = [
    { id: 1, name: 'Fresh Produce', parent_id: null },
    { id: 2, name: 'Dairy & Eggs', parent_id: null },
    { id: 3, name: 'Bakery', parent_id: null },
    { id: 4, name: 'Meat & Seafood', parent_id: null },
    { id: 5, name: 'Pantry', parent_id: null },
    { id: 6, name: 'Beverages', parent_id: null },
    // Subcategories
    { id: 7, name: 'Fruits', parent_id: 1 },
    { id: 8, name: 'Vegetables', parent_id: 1 },
    { id: 9, name: 'Soft Drinks', parent_id: 6 },
    { id: 10, name: 'Coffee & Tea', parent_id: 6 },
];

export const MOCK_PRODUCTS: Product[] = [
    { id: 1, name: 'Organic Apples', price: 2.50, cost_price: 1.50, supplier_id: 1, category: 'Fruits', image_url: 'https://picsum.photos/id/202/300/300', vat_rate: 0, description: 'Crisp and juicy organic apples, perfect for a healthy snack.' },
    { id: 2, name: 'Milk (1 Gallon)', price: 3.80, cost_price: 2.50, supplier_id: 2, category: 'Dairy & Eggs', image_url: 'https://picsum.photos/id/203/300/300', vat_rate: 0, description: 'Fresh whole milk, rich in calcium and vitamin D.' },
    { id: 3, name: 'Sourdough Bread', price: 4.50, cost_price: 2.00, supplier_id: 3, category: 'Bakery', image_url: 'https://picsum.photos/id/204/300/300', vat_rate: 0.20, description: 'Artisanal sourdough bread with a chewy crust.' },
    { id: 4, name: 'Chicken Breast (1 lb)', price: 5.99, cost_price: 4.00, supplier_id: 4, category: 'Meat & Seafood', image_url: 'https://picsum.photos/id/206/300/300', vat_rate: 0.20, description: 'Lean and tender boneless, skinless chicken breast.' },
    { id: 5, name: 'Pasta (500g)', price: 1.75, cost_price: 0.90, supplier_id: 5, category: 'Pantry', image_url: 'https://picsum.photos/id/208/300/300', vat_rate: 0.20, description: 'Classic Italian pasta, perfect for any sauce.' },
    { id: 6, name: 'Orange Juice (1L)', price: 3.20, cost_price: 1.80, supplier_id: 6, category: 'Soft Drinks', image_url: 'https://picsum.photos/id/209/300/300', vat_rate: 0.20, description: '100% pure squeezed orange juice, not from concentrate.' },
    { id: 7, name: 'Dozen Eggs', price: 2.90, cost_price: 1.50, supplier_id: 2, category: 'Dairy & Eggs', image_url: 'https://picsum.photos/id/210/300/300', vat_rate: 0, description: 'Farm-fresh large brown eggs.' },
    { id: 8, name: 'Bananas (bunch)', price: 1.90, cost_price: 0.80, supplier_id: 1, category: 'Fruits', image_url: 'https://picsum.photos/id/211/300/300', vat_rate: 0, description: 'A bunch of sweet and ripe bananas.' },
    { id: 9, name: 'Ground Coffee (250g)', price: 6.50, cost_price: 4.00, supplier_id: 7, category: 'Coffee & Tea', image_url: 'https://picsum.photos/id/212/300/300', vat_rate: 0.20, description: 'Rich and aromatic medium roast ground coffee.' },
    { id: 10, name: 'Canned Tomatoes', price: 1.20, cost_price: 0.60, supplier_id: 5, category: 'Pantry', image_url: 'https://picsum.photos/id/214/300/300', vat_rate: 0.20, description: 'Diced tomatoes in juice, a pantry essential.' },
    { id: 11, name: 'Salmon Fillet (0.5 lb)', price: 8.50, cost_price: 5.50, supplier_id: 8, category: 'Meat & Seafood', image_url: 'https://picsum.photos/id/215/300/300', vat_rate: 0, description: 'Fresh Atlantic salmon, rich in omega-3s.' },
    { id: 12, name: 'Baguette', price: 2.20, cost_price: 0.90, supplier_id: 3, category: 'Bakery', image_url: 'https://picsum.photos/id/216/300/300', vat_rate: 0.20, description: 'A crusty French baguette, baked fresh daily.' },
];

export const MOCK_SPECIAL_PRICES: SpecialPrice[] = [
    { user_id: 3, product_id: 1, special_price: 2.00 }, // Special customer gets cheaper apples
    { user_id: 3, product_id: 4, special_price: 5.50 }, // and cheaper chicken
];

export const MOCK_PRICE_GROUPS: PriceGroup[] = [
    { id: 1, name: 'wign', discount_percentage: 0.40 }, // 40% discount
    { id: 2, name: 'milano urmston', discount_percentage: 0.00 }, // 0% discount
];

export const MOCK_PRICE_GROUP_SPECIAL_PRICES: PriceGroupSpecialPrice[] = [
    { price_group_id: 1, product_id: 5, special_price: 1.50 }, // 'wign' group gets cheaper pasta
    { price_group_id: 1, product_id: 6, special_price: 3.00 }, // and cheaper orange juice
    { price_group_id: 2, product_id: 11, special_price: 8.00 }, // 'milano urmston' gets cheaper salmon
];

const createOrderItems = (): OrderItem[] => [
    { product_id: 1, quantity: 2, price: 2.50 },
    { product_id: 3, quantity: 1, price: 4.50 },
    { product_id: 6, quantity: 3, price: 3.20 },
];

export const MOCK_ORDERS: Order[] = [
    {
        id: 1001,
        user_id: 1,
        total_amount: 19.1,
        vat_amount: (4.50 * 0.20) + (3 * 3.20 * 0.20),
        order_date: new Date(Date.now() - 86400000 * 5).toISOString(),
        items: createOrderItems(),
    },
    {
        id: 1002,
        user_id: 4,
        total_amount: 120.5,
        vat_amount: 20.0,
        order_date: new Date(Date.now() - 86400000 * 3).toISOString(),
        items: [
            { product_id: 4, quantity: 10, price: 5.99 },
            { product_id: 5, quantity: 20, price: 1.75 },
            { product_id: 9, quantity: 5, price: 6.50 },
        ],
    },
    {
        id: 1003,
        user_id: 3,
        total_amount: 7.50,
        vat_amount: 1.10,
        order_date: new Date(Date.now() - 86400000 * 1).toISOString(),
        items: [
            { product_id: 1, quantity: 1, price: 2.00 }, // special price
            { product_id: 4, quantity: 1, price: 5.50 }, // special price
        ],
    },
];

// This will act as our mutable "database" for user-specific data like My List.
export let MOCK_USER_DATA: { [userId: number]: { myList: MyListItem[] } } = {
    1: { myList: [ // Pre-populated list for testuser
        { product_id: 1, quantity: 2 },
        { product_id: 3, quantity: 1 },
        { product_id: 6, quantity: 3 },
    ]},
    2: { myList: [] },
    3: { myList: [] },
    4: { myList: [] },
};
