
import React, { useState, useContext, useMemo, useCallback } from 'react';
import { AppContext } from '../contexts/AppContext';
import { Product, OrderItem } from '../types';
import { 
    ProductsIcon, CartIcon, HeartIcon, UserIcon, 
    ProductsIconSolid, CartIconSolid, HeartIconSolid, UserIconSolid, 
    PlusIcon, MinusIcon, TrashIcon, LogoutIcon, CheckIcon 
} from './Icons';
import { Modal } from './common';

// Helper function to calculate price, defined outside component
const calculatePrice = (product: Product, context: any) => {
    const { currentUser, specialPrices, priceGroups, priceGroupSpecialPrices } = context;
    if (!currentUser) return product.price;

    // Priority 1: User-specific special price
    const userSpecialPrice = specialPrices.find((sp: any) => sp.user_id === currentUser.id && sp.product_id === product.id);
    if (userSpecialPrice) return userSpecialPrice.special_price;

    if (currentUser.price_group_id) {
        // Priority 2: Price group special price
        const groupSpecialPrice = priceGroupSpecialPrices.find((gsp: any) => gsp.price_group_id === currentUser.price_group_id && gsp.product_id === product.id);
        if (groupSpecialPrice) return groupSpecialPrice.special_price;

        // Priority 3: Price group discount
        const group = priceGroups.find((pg: any) => pg.id === currentUser.price_group_id);
        if (group) {
            return product.price * (1 - group.discount_percentage);
        }
    }
    
    // Priority 4: Base price
    return product.price;
};

interface ProductCardProps {
    product: Product;
    quantity: number;
    onIncrement: (productId: number) => void;
    onDecrement: (productId: number) => void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, quantity, onIncrement, onDecrement }) => {
    const context = useContext(AppContext);
    if (!context) return null;
    
    const price = calculatePrice(product, context);

    return (
        <div className="flex flex-col overflow-hidden bg-white border rounded-lg shadow-md">
            <div className="relative">
                <img className="object-cover w-full h-36" src={product.image_url} alt={product.name} />
            </div>
            <div className="flex flex-col flex-grow p-3">
                <h3 className="text-base font-semibold text-gray-800 h-10 leading-tight">{product.name}</h3>
                <div className="flex-grow"></div>
                <div className="flex items-baseline justify-between mt-2">
                    <p className="text-xl font-bold text-green-700">£{price.toFixed(2)}</p>
                </div>
                 <div className="flex items-center justify-center w-full gap-4 mt-3">
                    <button onClick={() => onDecrement(product.id)} disabled={quantity === 0} className="p-2 text-white bg-red-500 rounded-full hover:bg-red-600 disabled:bg-gray-300 disabled:cursor-not-allowed">
                        <MinusIcon className="w-4 h-4"/>
                    </button>
                    <span className="w-8 text-lg font-semibold text-center text-green-700">{quantity}</span>
                    <button onClick={() => onIncrement(product.id)} className="p-2 text-white bg-green-600 rounded-full hover:bg-green-700">
                        <PlusIcon className="w-4 h-4"/>
                    </button>
                </div>
            </div>
        </div>
    );
};

const Store: React.FC = () => {
    const context = useContext(AppContext);
    if (!context) return null;
    const { currentUser, handleLogout, products, categories, cart, setCart, myList, setMyList, priceGroups, orders, setOrders } = context;

    const [activeView, setActiveView] = useState('home');
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [isCheckoutModalOpen, setCheckoutModalOpen] = useState(false);
    const [orderPlaced, setOrderPlaced] = useState(false);

    const handleIncrement = useCallback((productId: number) => {
        // Update cart
        setCart(prevCart => {
            const existingItem = prevCart.find(item => item.product_id === productId);
            if (existingItem) {
                return prevCart.map(item => item.product_id === productId ? { ...item, quantity: item.quantity + 1 } : item);
            }
            return [...prevCart, { product_id: productId, quantity: 1 }];
        });

        // Update My List if the item is new to the list
        setMyList(prevMyList => {
            const isItemInMyList = prevMyList.some(item => item.product_id === productId);
            if (!isItemInMyList) {
                return [...prevMyList, { product_id: productId, quantity: 0 }];
            }
            return prevMyList;
        });
    }, [setCart, setMyList]);

    const handleDecrement = useCallback((productId: number) => {
        setCart(prevCart => {
            const existingItem = prevCart.find(item => item.product_id === productId);
            if (!existingItem) return prevCart;

            if (existingItem.quantity > 1) {
                return prevCart.map(item => item.product_id === productId ? { ...item, quantity: item.quantity - 1 } : item);
            }
            return prevCart.filter(item => item.product_id !== productId);
        });
    }, [setCart]);
    
    const handleRemoveItem = useCallback((productId: number) => {
        setCart(prevCart => prevCart.filter(item => item.product_id !== productId));
    }, [setCart]);

    const handleRemoveFromMyList = useCallback((productId: number) => {
        setMyList(prevList => prevList.filter(item => item.product_id !== productId));
        // Also remove from cart if it exists there
        setCart(prevCart => prevCart.filter(item => item.product_id !== productId));
    }, [setMyList, setCart]);


    const filteredProducts = useMemo(() => {
        if (!selectedCategory) return products;
        return products.filter(p => p.category === selectedCategory);
    }, [products, selectedCategory]);

    const cartDetails = useMemo(() => {
        return cart.map(item => {
            const product = products.find(p => p.id === item.product_id);
            if (!product) return null;
            const price = calculatePrice(product, context);
            const subtotal = item.quantity * price;
            const vat = subtotal * product.vat_rate;
            return { ...item, product, price, subtotal, vat };
        }).filter(Boolean);
    }, [cart, products, context]);
    
    const cartTotal = useMemo(() => cartDetails.reduce((acc, item) => acc + (item?.subtotal ?? 0), 0), [cartDetails]);
    const cartVat = useMemo(() => cartDetails.reduce((acc, item) => acc + (item?.vat ?? 0), 0), [cartDetails]);

    const totalCartQuantity = useMemo(() => {
        return cart.reduce((total, item) => total + item.quantity, 0);
    }, [cart]);
    
    const handlePlaceOrder = () => {
        if (!currentUser || cartDetails.length === 0) return;

        const newOrderItems: OrderItem[] = cartDetails.map(item => ({
            product_id: item!.product.id,
            quantity: item!.quantity,
            price: item!.price, // Price at time of order
        }));
        
        const newOrder = {
            id: (orders.length > 0 ? Math.max(...orders.map(o => o.id)) : 1000) + 1,
            user_id: currentUser.id,
            total_amount: cartTotal,
            vat_amount: cartVat,
            order_date: new Date().toISOString(),
            items: newOrderItems,
        };

        setOrders(prevOrders => [newOrder, ...prevOrders]);

        setCheckoutModalOpen(false);
        setOrderPlaced(true);
        setCart([]);
        setTimeout(() => setOrderPlaced(false), 3000);
    };


    const renderContent = () => {
        switch (activeView) {
            case 'cart':
                return (
                    <div className="p-4">
                        <h2 className="text-3xl font-bold text-gray-800">Shopping Cart</h2>
                        {cartDetails.length === 0 ? (
                            <p className="mt-4 text-gray-600">Your cart is empty.</p>
                        ) : (
                            <div className="mt-6">
                                {cartDetails.map(item => item && (
                                    <div key={item.product_id} className="flex items-center justify-between p-4 mb-4 bg-white rounded-lg shadow">
                                        <img src={item.product.image_url} alt={item.product.name} className="w-16 h-16 mr-4 rounded-md"/>
                                        <div className="flex-grow">
                                            <p className="font-semibold">{item.product.name}</p>
                                            <p className="text-sm text-gray-500">£{item.price.toFixed(2)}</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button onClick={() => handleDecrement(item.product_id)} className="p-1 text-gray-600 bg-gray-200 rounded-full hover:bg-gray-300"><MinusIcon className="w-5 h-5"/></button>
                                            <span className="w-8 font-semibold text-center text-gray-800">{item.quantity}</span>
                                            <button onClick={() => handleIncrement(item.product_id)} className="p-1 text-gray-600 bg-gray-200 rounded-full hover:bg-gray-300"><PlusIcon className="w-5 h-5"/></button>
                                        </div>
                                        <p className="w-24 ml-4 font-semibold text-right">£{item.subtotal.toFixed(2)}</p>
                                        <button onClick={() => handleRemoveItem(item.product_id)} className="ml-4 text-red-500 hover:text-red-700"><TrashIcon className="w-6 h-6"/></button>
                                    </div>
                                ))}
                                <div className="p-4 mt-6 bg-white rounded-lg shadow">
                                    <div className="flex justify-between text-lg">
                                        <span>Subtotal</span>
                                        <span className="font-semibold">£{cartTotal.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-sm text-gray-600">
                                        <span>VAT (included)</span>
                                        <span>£{cartVat.toFixed(2)}</span>
                                    </div>
                                     <div className="flex justify-between mt-2 text-xl font-bold text-green-700">
                                        <span>Total</span>
                                        <span>£{(cartTotal).toFixed(2)}</span>
                                    </div>
                                    <button onClick={() => setCheckoutModalOpen(true)} className="w-full px-4 py-3 mt-4 text-lg font-semibold text-white bg-green-600 rounded-md hover:bg-green-700">
                                        Proceed to Checkout
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                );
            case 'mylist':
                 const myListDetails = myList.map(item => {
                    const product = products.find(p => p.id === item.product_id);
                    const cartItem = cart.find(ci => ci.product_id === item.product_id);
                    const cartQuantity = cartItem ? cartItem.quantity : 0;
                    return product ? { ...item, product, cartQuantity } : null;
                }).filter(Boolean);

                return (
                    <div className="p-4">
                        <h2 className="text-3xl font-bold text-gray-800">My List</h2>
                        <p className="mt-1 text-gray-600">Your favorite items for quick ordering. Adjust quantities to add them to your current cart.</p>
                        {myListDetails.length === 0 ? (
                            <p className="mt-4 text-gray-600">Your list is empty. Add items from the Products page to build your list!</p>
                        ) : (
                            <div className="mt-6">
                                {myListDetails.map(item => item && (
                                     <div key={item.product_id} className="flex items-center justify-between p-4 mb-4 bg-white rounded-lg shadow">
                                        <img src={item.product.image_url} alt={item.product.name} className="w-16 h-16 mr-4 rounded-md"/>
                                        <div className="flex-grow">
                                            <p className="font-semibold">{item.product.name}</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button onClick={() => handleDecrement(item.product_id)} className="p-1 text-gray-600 bg-gray-200 rounded-full hover:bg-gray-300"><MinusIcon className="w-5 h-5"/></button>
                                            <span className="w-8 font-semibold text-center text-gray-800">{item.cartQuantity}</span>
                                            <button onClick={() => handleIncrement(item.product_id)} className="p-1 text-gray-600 bg-gray-200 rounded-full hover:bg-gray-300"><PlusIcon className="w-5 h-5"/></button>
                                        </div>
                                        <button onClick={() => handleRemoveFromMyList(item.product_id)} className="ml-4 text-red-500 hover:text-red-700"><TrashIcon className="w-6 h-6"/></button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                );
            case 'profile':
                const userPriceGroup = priceGroups.find(pg => pg.id === currentUser?.price_group_id);
                return (
                     <div className="p-4">
                        <h2 className="text-3xl font-bold text-gray-800">Profile</h2>
                        <div className="p-6 mt-6 space-y-4 bg-white rounded-lg shadow">
                            <div>
                                <label className="text-sm font-medium text-gray-500">Username</label>
                                <p className="mt-1 text-lg text-gray-900">{currentUser?.username}</p>
                            </div>
                            <hr/>
                            <div>
                                <label className="text-sm font-medium text-gray-500">Email</label>
                                <p className="mt-1 text-lg text-gray-900">{currentUser?.email}</p>
                            </div>
                            <hr/>
                            <div>
                                <label className="text-sm font-medium text-gray-500">Telephone</label>
                                <p className="mt-1 text-lg text-gray-900">{currentUser?.telephone}</p>
                            </div>
                            <hr/>
                            <div>
                                <label className="text-sm font-medium text-gray-500">Pricing Tier</label>
                                <p className="mt-1 text-lg text-gray-900">{userPriceGroup ? userPriceGroup.name : 'Standard'}</p>
                            </div>
                            <button onClick={handleLogout} className="flex items-center justify-center w-full gap-2 px-4 py-3 text-lg font-semibold text-white bg-red-600 rounded-md !mt-8 hover:bg-red-700">
                                <LogoutIcon className="w-6 h-6" /> Logout
                            </button>
                        </div>
                    </div>
                );
            default: // home
                return (
                    <div>
                        <div className="sticky top-0 z-10 p-4 bg-gray-100/80 backdrop-blur-sm">
                            <h2 className="mb-2 text-xl font-semibold text-gray-800">Categories</h2>
                            <div className="flex pb-2 -mx-4 overflow-x-auto scrolling-touch">
                                <button onClick={() => setSelectedCategory(null)} className={`flex-shrink-0 px-4 py-2 mx-2 text-sm font-medium rounded-full ${!selectedCategory ? 'bg-green-600 text-white' : 'bg-white text-gray-700'}`}>All</button>
                                {categories.map(cat => (
                                    <button key={cat.id} onClick={() => setSelectedCategory(cat.name)} className={`flex-shrink-0 px-4 py-2 mx-2 text-sm font-medium rounded-full ${selectedCategory === cat.name ? 'bg-green-600 text-white' : 'bg-white text-gray-700'}`}>{cat.name}</button>
                                ))}
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                            {filteredProducts.map(product => {
                                const cartItem = cart.find(item => item.product_id === product.id);
                                const quantity = cartItem ? cartItem.quantity : 0;
                                return (
                                    <ProductCard 
                                        key={product.id} 
                                        product={product}
                                        quantity={quantity}
                                        onIncrement={handleIncrement} 
                                        onDecrement={handleDecrement} 
                                    />
                                );
                            })}
                        </div>
                    </div>
                );
        }
    };
    
    const navItems = [
        { id: 'home', label: 'Products', icon: ProductsIcon, activeIcon: ProductsIconSolid },
        { id: 'cart', label: 'Cart', icon: CartIcon, activeIcon: CartIconSolid, badge: totalCartQuantity },
        { id: 'mylist', label: 'My List', icon: HeartIcon, activeIcon: HeartIconSolid },
        { id: 'profile', label: 'Profile', icon: UserIcon, activeIcon: UserIconSolid },
    ];

    return (
        <div className="flex flex-col min-h-screen">
            <header className="sticky top-0 z-20 p-4 text-center bg-white shadow-md">
                <h1 className="text-2xl font-bold text-green-700">GFC Cash & Carry</h1>
            </header>

            <main className="flex-grow pb-24">{renderContent()}</main>

            {orderPlaced && (
                <div className="fixed z-50 flex items-center gap-2 p-4 text-white bg-green-500 rounded-lg shadow-lg top-5 right-5">
                    <CheckIcon className="w-6 h-6"/>
                    <span>Order placed successfully!</span>
                </div>
            )}

            <Modal isOpen={isCheckoutModalOpen} onClose={() => setCheckoutModalOpen(false)} title="Confirm Order">
                <div className="space-y-4">
                    <p>You are about to place an order with a total of <strong>£{cartTotal.toFixed(2)}</strong>.</p>
                    <p className="text-sm text-gray-500">VAT (included): £{cartVat.toFixed(2)}</p>
                    <div className="flex justify-end gap-4 pt-4">
                        <button onClick={() => setCheckoutModalOpen(false)} className="px-4 py-2 font-semibold text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300">Cancel</button>
                        <button onClick={handlePlaceOrder} className="px-4 py-2 font-semibold text-white bg-green-600 rounded-md hover:bg-green-700">Confirm & Place Order</button>
                    </div>
                </div>
            </Modal>

            <footer className="fixed bottom-0 left-0 right-0 z-20 bg-white border-t border-gray-200">
                <div className="grid max-w-lg grid-cols-4 gap-1 p-1 mx-auto">
                    {navItems.map(item => {
                        const Icon = activeView === item.id ? item.activeIcon : item.icon;
                        return (
                             <button key={item.id} onClick={() => setActiveView(item.id)} className={`flex flex-col items-center justify-center py-2 text-sm transition-colors rounded-lg ${activeView === item.id ? 'text-green-600 bg-green-50' : 'text-gray-600 hover:bg-gray-100'}`}>
                                <div className="relative">
                                    <Icon className="w-6 h-6 mb-1"/>
                                    {item.badge > 0 && <span className="absolute -top-1 -right-2 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold leading-none text-red-100 bg-red-600 rounded-full">{item.badge}</span>}
                                </div>
                                <span className="text-xs">{item.label}</span>
                            </button>
                        )
                    })}
                </div>
            </footer>
        </div>
    );
};

export default Store;
