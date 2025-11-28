
import React, { useState, useCallback, useMemo } from 'react';
import { User, CartItem, MyListItem, Product, Category, PriceGroup, SpecialPrice, Order, PriceGroupSpecialPrice, Supplier } from './types';
import { MOCK_USERS, MOCK_PRODUCTS, MOCK_CATEGORIES, MOCK_PRICE_GROUPS, MOCK_SPECIAL_PRICES, MOCK_ORDERS, MOCK_USER_DATA, MOCK_PRICE_GROUP_SPECIAL_PRICES, MOCK_SUPPLIERS } from './data';
import Store from './components/Store';
import Admin from './components/Admin';
import { AppContext } from './contexts/AppContext';

const App: React.FC = () => {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [cart, setCart] = useState<CartItem[]>([]);
    const [myList, setMyList] = useState<MyListItem[]>([]);
    
    // Admin state management
    const [products, setProducts] = useState<Product[]>(MOCK_PRODUCTS);
    const [categories, setCategories] = useState<Category[]>(MOCK_CATEGORIES);
    const [users, setUsers] = useState<User[]>(MOCK_USERS);
    const [priceGroups, setPriceGroups] = useState<PriceGroup[]>(MOCK_PRICE_GROUPS);
    const [specialPrices, setSpecialPrices] = useState<SpecialPrice[]>(MOCK_SPECIAL_PRICES);
    const [priceGroupSpecialPrices, setPriceGroupSpecialPrices] = useState<PriceGroupSpecialPrice[]>(MOCK_PRICE_GROUP_SPECIAL_PRICES);
    const [orders, setOrders] = useState<Order[]>(MOCK_ORDERS);
    const [suppliers, setSuppliers] = useState<Supplier[]>(MOCK_SUPPLIERS);

    // Auth state
    const [authView, setAuthView] = useState<'login' | 'register' | 'reset'>('login');
    const [loginError, setLoginError] = useState<string>('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');

    // Registration state
    const [registerUsername, setRegisterUsername] = useState('');
    const [registerEmail, setRegisterEmail] = useState('');
    const [registerPassword, setRegisterPassword] = useState('');
    const [registerTelephone, setRegisterTelephone] = useState('');
    const [registerAddress, setRegisterAddress] = useState('');
    const [registerError, setRegisterError] = useState('');
    
    // Password Reset state
    const [resetEmail, setResetEmail] = useState('');
    const [resetMessage, setResetMessage] = useState('');

    const handleDeleteOrder = useCallback((orderId: number) => {
        setOrders(prevOrders => prevOrders.filter(order => order.id !== orderId));
    }, []);

    const handleLogin = useCallback(() => {
        const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());
        if (user && user.password === password) {
            const userData = MOCK_USER_DATA[user.id];
            setMyList(userData?.myList || []);
            setCurrentUser(user);
            setLoginError('');
        } else {
            setLoginError('Invalid Username or password.');
        }
    }, [username, password, users]);

    const handleRegister = useCallback(() => {
        if (!registerUsername || !registerEmail || !registerPassword || !registerAddress) {
            setRegisterError('Please fill in all required fields.');
            return;
        }
        const existingUser = users.find(u => u.username.toLowerCase() === registerUsername.toLowerCase() || u.email.toLowerCase() === registerEmail.toLowerCase());
        if (existingUser) {
            setRegisterError('Username or email already exists.');
            return;
        }

        const newId = (users.length > 0 ? Math.max(...users.map(u => u.id)) : 0) + 1;
        const newUser: User = {
            id: newId,
            username: registerUsername,
            email: registerEmail,
            password: registerPassword,
            telephone: registerTelephone,
            address: registerAddress,
            is_admin: registerUsername.toLowerCase().endsWith('gfc'),
            price_group_id: null,
        };
        
        const updatedUsers = [...users, newUser];
        setUsers(updatedUsers);
        
        // In this mock setup, we add to the original array too
        MOCK_USERS.push(newUser);
        
        setCurrentUser(newUser);
        setLoginError('');
        setRegisterError('');

    }, [registerUsername, registerEmail, registerPassword, registerTelephone, registerAddress, users]);
    
    const handlePasswordReset = useCallback(() => {
        const user = users.find(u => u.email.toLowerCase() === resetEmail.toLowerCase());
        if (user) {
            setResetMessage(`Password for ${user.username} is: "${user.password}". (This is a demo. In a real app, a secure reset link would be emailed.)`);
        } else {
            setResetMessage('No user found with that email address.');
        }
    }, [resetEmail, users]);

    const handleLogout = useCallback(() => {
        if (currentUser) {
            MOCK_USER_DATA[currentUser.id] = {
                ...(MOCK_USER_DATA[currentUser.id] || {}),
                myList: myList,
            };
        }
        
        setCurrentUser(null);
        setUsername('');
        setPassword('');
        setCart([]);
        setMyList([]);
        setAuthView('login');
    }, [currentUser, myList]);

    const appContextValue = useMemo(() => ({
        currentUser,
        handleLogout,
        cart,
        setCart,
        myList,
        setMyList,
        products,
        setProducts,
        categories,
        setCategories,
        users,
        setUsers,
        priceGroups,
        setPriceGroups,
        specialPrices,
        setSpecialPrices,
        priceGroupSpecialPrices,
        setPriceGroupSpecialPrices,
        orders,
        setOrders,
        handleDeleteOrder,
        suppliers,
        setSuppliers,
    }), [
        currentUser, handleLogout, cart, myList, products, categories, users, priceGroups, specialPrices, priceGroupSpecialPrices, orders, handleDeleteOrder, suppliers
    ]);

    if (!currentUser) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50">
                <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-lg shadow-md">
                    <div className="text-center">
                        <h1 className="text-4xl font-bold text-green-700">GFC Cash & Carry</h1>
                        <p className="mt-2 text-gray-600">
                            {authView === 'login' && 'Please sign in to your account'}
                            {authView === 'register' && 'Create your new account'}
                            {authView === 'reset' && 'Reset your password'}
                        </p>
                    </div>

                    {authView === 'login' && (
                        <div className="space-y-6">
                            <input
                                type="text"
                                placeholder="Username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full px-4 py-2 text-gray-700 bg-gray-100 border rounded-md focus:border-green-500 focus:ring-green-500 focus:outline-none focus:ring focus:ring-opacity-40"
                            />
                            <input
                                type="password"
                                placeholder="Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-4 py-2 text-gray-700 bg-gray-100 border rounded-md focus:border-green-500 focus:ring-green-500 focus:outline-none focus:ring focus:ring-opacity-40"
                            />
                             {loginError && <p className="text-sm text-red-600">{loginError}</p>}
                            <button
                                onClick={handleLogin}
                                className="w-full px-4 py-2 font-semibold text-white transition-colors duration-200 transform bg-green-600 rounded-md hover:bg-green-700 focus:outline-none focus:bg-green-700"
                            >
                                Login
                            </button>
                             <div className="flex justify-between text-sm">
                                <button onClick={() => setAuthView('register')} className="font-medium text-green-600 hover:text-green-500">Create an account</button>
                                <button onClick={() => setAuthView('reset')} className="font-medium text-green-600 hover:text-green-500">Forgot password?</button>
                            </div>
                        </div>
                    )}
                    
                     {authView === 'register' && (
                        <div className="space-y-4">
                            <input type="text" placeholder="Username" value={registerUsername} onChange={(e) => setRegisterUsername(e.target.value)} className="w-full px-4 py-2 text-gray-700 bg-gray-100 border rounded-md focus:border-green-500"/>
                            <input type="email" placeholder="Email" value={registerEmail} onChange={(e) => setRegisterEmail(e.target.value)} className="w-full px-4 py-2 text-gray-700 bg-gray-100 border rounded-md focus:border-green-500"/>
                            <input type="password" placeholder="Password" value={registerPassword} onChange={(e) => setRegisterPassword(e.target.value)} className="w-full px-4 py-2 text-gray-700 bg-gray-100 border rounded-md focus:border-green-500"/>
                            <input type="tel" placeholder="Telephone" value={registerTelephone} onChange={(e) => setRegisterTelephone(e.target.value)} className="w-full px-4 py-2 text-gray-700 bg-gray-100 border rounded-md focus:border-green-500"/>
                            <input type="text" placeholder="Address" value={registerAddress} onChange={(e) => setRegisterAddress(e.target.value)} className="w-full px-4 py-2 text-gray-700 bg-gray-100 border rounded-md focus:border-green-500"/>
                            {registerError && <p className="text-sm text-red-600">{registerError}</p>}
                             <button onClick={handleRegister} className="w-full px-4 py-2 font-semibold text-white transition-colors duration-200 transform bg-green-600 rounded-md hover:bg-green-700">Register</button>
                             <div className="text-sm text-center">
                                <button onClick={() => setAuthView('login')} className="font-medium text-green-600 hover:text-green-500">Already have an account? Login</button>
                             </div>
                        </div>
                    )}

                    {authView === 'reset' && (
                        <div className="space-y-6">
                            <input
                                type="email"
                                placeholder="Enter your email address"
                                value={resetEmail}
                                onChange={(e) => setResetEmail(e.target.value)}
                                className="w-full px-4 py-2 text-gray-700 bg-gray-100 border rounded-md focus:border-green-500"
                            />
                            {resetMessage && <p className="p-2 text-sm text-center text-blue-800 bg-blue-100 rounded-md">{resetMessage}</p>}
                            <button
                                onClick={handlePasswordReset}
                                className="w-full px-4 py-2 font-semibold text-white transition-colors duration-200 transform bg-green-600 rounded-md hover:bg-green-700"
                            >
                                Reset Password
                            </button>
                            <div className="text-sm text-center">
                                <button onClick={() => setAuthView('login')} className="font-medium text-green-600 hover:text-green-500">Back to Login</button>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        );
    }

    return (
        <AppContext.Provider value={appContextValue}>
            {currentUser.is_admin ? <Admin /> : <Store />}
        </AppContext.Provider>
    );
};

export default App;
