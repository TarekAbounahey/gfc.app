import React, { useState, useContext, useMemo, useCallback, useEffect } from 'react';
import { AppContext } from '../contexts/AppContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { analyzeSalesData, generateProductDescription } from '../services/geminiService';
import { Product, User, Category, Order, PriceGroup, PriceGroupSpecialPrice, Supplier } from '../types';
import { LogoutIcon, SparklesIcon, DashboardIcon, ProductsIcon, UserIcon, ChartBarIcon, TagIcon, ListIcon } from './Icons';
import { Button, Input, Spinner, Modal } from './common';

type AdminView = 'dashboard' | 'orders' | 'products' | 'users' | 'categories' | 'suppliers' | 'pricing' | 'reports';
type ReportTab = 'overview' | 'top_users' | 'product_performance';

const Admin: React.FC = () => {
    const context = useContext(AppContext);
    if (!context) return null;

    const { 
        currentUser, handleLogout, products, setProducts, categories, setCategories, users, setUsers, 
        priceGroups, setPriceGroups, specialPrices, orders, priceGroupSpecialPrices, setPriceGroupSpecialPrices,
        suppliers, setSuppliers,
        handleDeleteOrder
    } = context;
    const [activeView, setActiveView] = useState<AdminView>('orders');
    const [activeReportTab, setActiveReportTab] = useState<ReportTab>('overview');
    
    // Report Date Filters
    const [reportStartDate, setReportStartDate] = useState('');
    const [reportEndDate, setReportEndDate] = useState('');

    const [analysisResult, setAnalysisResult] = useState('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    
    // Modal States
    const [isProductModalOpen, setProductModalOpen] = useState(false);
    const [currentProduct, setCurrentProduct] = useState<Partial<Product> | null>(null);
    const [isGeneratingDesc, setIsGeneratingDesc] = useState(false);
    
    // Bulk Upload States
    const [isBulkUploadModalOpen, setBulkUploadModalOpen] = useState(false);
    const [bulkUploadCsv, setBulkUploadCsv] = useState<File | null>(null);
    const [bulkUploadImages, setBulkUploadImages] = useState<FileList | null>(null);

    const [isUserModalOpen, setUserModalOpen] = useState(false);
    const [currentUserForEdit, setCurrentUserForEdit] = useState<Partial<User> | null>(null);

    const [isCategoryModalOpen, setCategoryModalOpen] = useState(false);
    const [currentCategory, setCurrentCategory] = useState<Partial<Category> | null>(null);

    const [isSupplierModalOpen, setSupplierModalOpen] = useState(false);
    const [currentSupplier, setCurrentSupplier] = useState<Partial<Supplier> | null>(null);

    const [isOrderDetailsModalOpen, setOrderDetailsModalOpen] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [readOrderIds, setReadOrderIds] = useState<Set<number>>(new Set());

    const [isPriceGroupModalOpen, setPriceGroupModalOpen] = useState(false);
    const [currentPriceGroup, setCurrentPriceGroup] = useState<Partial<PriceGroup> | null>(null);
    const [isManageUsersModalOpen, setManageUsersModalOpen] = useState(false);
    const [selectedGroupForUsers, setSelectedGroupForUsers] = useState<PriceGroup | null>(null);
    const [isManagePricesModalOpen, setManagePricesModalOpen] = useState(false);
    const [selectedGroupForPrices, setSelectedGroupForPrices] = useState<PriceGroup | null>(null);
    
    const [selectedUserToAdd, setSelectedUserToAdd] = useState<number | null>(null);
    const [selectedProductForSpecialPrice, setSelectedProductForSpecialPrice] = useState<number | null>(null);
    const [newSpecialPriceValue, setNewSpecialPriceValue] = useState<string>('');

    useEffect(() => {
        if (!isManagePricesModalOpen) {
            setSelectedProductForSpecialPrice(null);
            setNewSpecialPriceValue('');
        }
    }, [isManagePricesModalOpen]);

    const handleAnalyze = useCallback(async () => {
        setIsAnalyzing(true);
        const result = await analyzeSalesData(orders, products);
        setAnalysisResult(result);
        setIsAnalyzing(false);
    }, [orders, products]);

    // Filter orders based on date range for reports
    const filteredReportOrders = useMemo(() => {
        return orders.filter(order => {
            const orderDate = new Date(order.order_date);
            const start = reportStartDate ? new Date(reportStartDate) : null;
            if (start) start.setHours(0, 0, 0, 0);
            
            const end = reportEndDate ? new Date(reportEndDate) : null;
            if (end) end.setHours(23, 59, 59, 999);

            if (start && orderDate < start) return false;
            if (end && orderDate > end) return false;
            return true;
        });
    }, [orders, reportStartDate, reportEndDate]);

    const salesDataForChart = useMemo(() => {
        const categorySales: { [key: string]: number } = {};
        filteredReportOrders.forEach(order => {
            order.items.forEach(item => {
                const product = products.find(p => p.id === item.product_id);
                if (product) {
                    if (!categorySales[product.category]) {
                        categorySales[product.category] = 0;
                    }
                    categorySales[product.category] += item.price * item.quantity;
                }
            });
        });
        return Object.entries(categorySales).map(([name, sales]) => ({ name, sales: parseFloat(sales.toFixed(2)) }));
    }, [filteredReportOrders, products]);

    const salesProfitData = useMemo(() => {
        let totalRevenue = 0;
        let totalCost = 0;

        filteredReportOrders.forEach(order => {
            totalRevenue += (order.total_amount - order.vat_amount);
            order.items.forEach(item => {
                const product = products.find(p => p.id === item.product_id);
                if (product && product.cost_price) {
                    totalCost += item.quantity * product.cost_price;
                }
            });
        });
        
        const totalProfit = totalRevenue - totalCost;
        return { totalRevenue, totalCost, totalProfit };
    }, [filteredReportOrders, products]);

    const topUsersData = useMemo(() => {
        const userStats: Record<number, { spent: number, count: number }> = {};
        
        filteredReportOrders.forEach(order => {
            if (!userStats[order.user_id]) {
                userStats[order.user_id] = { spent: 0, count: 0 };
            }
            userStats[order.user_id].spent += order.total_amount;
            userStats[order.user_id].count += 1;
        });

        return Object.entries(userStats)
            .map(([userId, stats]) => {
                const user = users.find(u => u.id === parseInt(userId));
                return {
                    id: parseInt(userId),
                    username: user?.username || 'Unknown User',
                    email: user?.email || '-',
                    orderCount: stats.count,
                    totalSpent: stats.spent
                };
            })
            .sort((a, b) => b.totalSpent - a.totalSpent);
    }, [filteredReportOrders, users]);

    const productPerformanceData = useMemo(() => {
        const productStats: Record<number, { quantity: number, revenue: number, vat: number }> = {};

        filteredReportOrders.forEach(order => {
            order.items.forEach(item => {
                if (!productStats[item.product_id]) {
                    productStats[item.product_id] = { quantity: 0, revenue: 0, vat: 0 };
                }
                
                const lineTotal = item.price * item.quantity;
                const product = products.find(p => p.id === item.product_id);
                const lineVat = product ? lineTotal * product.vat_rate : 0;

                productStats[item.product_id].quantity += item.quantity;
                productStats[item.product_id].revenue += lineTotal;
                productStats[item.product_id].vat += lineVat;
            });
        });

        return Object.entries(productStats)
            .map(([productId, stats]) => {
                const product = products.find(p => p.id === parseInt(productId));
                const supplier = suppliers.find(s => s.id === product?.supplier_id);
                return {
                    id: parseInt(productId),
                    name: product?.name || 'Unknown Product',
                    category: product?.category || '-',
                    supplier_name: supplier?.name || '-',
                    quantity: stats.quantity,
                    revenue: stats.revenue,
                    vat: stats.vat
                };
            })
            .sort((a, b) => b.revenue - a.revenue);
    }, [filteredReportOrders, products, suppliers]);
    
    // Product handlers
    const openProductModal = (product?: Product) => {
        setCurrentProduct(product || { 
            name: '', 
            price: 0, 
            cost_price: 0,
            supplier_id: suppliers[0]?.id || 0, 
            category: categories[0]?.name || '', 
            vat_rate: 0.20, 
            image_url: 'https://picsum.photos/300/300' 
        });
        setProductModalOpen(true);
    };

    const handleProductChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        if (!currentProduct) return;
        const { name, value } = e.target;
        if (['price', 'vat_rate', 'cost_price', 'supplier_id'].includes(name)) {
            setCurrentProduct({ ...currentProduct, [name]: parseFloat(value) });
        } else {
            setCurrentProduct({ ...currentProduct, [name]: value });
        }
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && currentProduct) {
            const reader = new FileReader();
            reader.onloadend = () => {
                if (typeof reader.result === 'string') {
                    setCurrentProduct(prev => prev ? ({ ...prev, image_url: reader.result as string }) : null);
                }
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSaveProduct = () => {
        if (!currentProduct) return;
        setProducts(prev => {
            if (currentProduct.id) {
                return prev.map(p => p.id === currentProduct.id ? { ...p, ...currentProduct } as Product : p);
            } else {
                const newId = Math.max(...prev.map(p => p.id)) + 1;
                return [...prev, { ...currentProduct, id: newId } as Product];
            }
        });
        setProductModalOpen(false);
        setCurrentProduct(null);
    };

    const handleDeleteProduct = (productId: number) => {
        if (window.confirm('Are you sure you want to delete this product?')) {
            setProducts(prev => prev.filter(p => p.id !== productId));
        }
    };
    
    const handleGenerateDescription = async () => {
        if(!currentProduct || !currentProduct.name || !currentProduct.category) return;
        setIsGeneratingDesc(true);
        const desc = await generateProductDescription(currentProduct.name, currentProduct.category);
        setCurrentProduct({...currentProduct, description: desc});
        setIsGeneratingDesc(false);
    };

    const handleDownloadTemplate = () => {
        const headers = "name,price,cost_price,supplier_name,category,vat_rate,description,image_filename";
        const exampleRow = `"Organic Bananas",1.99,0.80,"Fresh Farms Ltd.","Fruits",0,"A bunch of sweet and ripe organic bananas.","bananas.jpg"`;
        const csvContent = "data:text/csv;charset=utf-8," + headers + "\n" + exampleRow;
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "product_upload_template.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleProcessBulkUpload = async () => {
        if (!bulkUploadCsv) {
            alert("Please select a CSV file.");
            return;
        }

        const readCsvAsText = (file: File): Promise<string> => new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsText(file);
        });

        const readImageAsDataUrl = (file: File): Promise<string> => new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });

        try {
            const csvText = await readCsvAsText(bulkUploadCsv);
            const lines = csvText.split(/\r\n|\n/).filter(line => line.trim() !== '');
            if (lines.length < 2) {
                alert("CSV file must have a header row and at least one data row.");
                return;
            }
            
            const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
            const requiredHeaders = ["name", "price", "cost_price", "supplier_name", "category", "vat_rate", "image_filename"];
            if (!requiredHeaders.every(h => headers.includes(h))) {
                 alert(`CSV file is missing one of the required headers: ${requiredHeaders.join(', ')}`);
                 return;
            }

            const imageMap = new Map<string, File>();
            if (bulkUploadImages) {
                for (let i = 0; i < bulkUploadImages.length; i++) {
                    const file = bulkUploadImages[i];
                    imageMap.set(file.name, file);
                }
            }

            const newProductsPromises = lines.slice(1).map(async (line) => {
                const values = line.split(',');
                const productData: any = {};
                headers.forEach((header, index) => {
                    productData[header] = values[index]?.trim().replace(/"/g, '') || '';
                });

                const price = parseFloat(productData.price);
                const cost_price = parseFloat(productData.cost_price);
                const vat_rate = parseFloat(productData.vat_rate);
                const supplier = suppliers.find(s => s.name.toLowerCase() === productData.supplier_name.toLowerCase());

                if (!productData.name || isNaN(price) || isNaN(cost_price) || !supplier || !productData.category || isNaN(vat_rate)) {
                    console.warn(`Skipping invalid row (check for valid supplier name):`, line);
                    return null;
                }

                let imageUrl = 'https://picsum.photos/300/300';
                const imageFilename = productData.image_filename;
                if (imageFilename && imageMap.has(imageFilename)) {
                    const imageFile = imageMap.get(imageFilename)!;
                    imageUrl = await readImageAsDataUrl(imageFile);
                }
                
                return {
                    name: productData.name,
                    price,
                    cost_price,
                    supplier_id: supplier.id,
                    category: productData.category,
                    vat_rate,
                    description: productData.description || '',
                    image_url: imageUrl,
                };
            });

            const resolvedProducts = (await Promise.all(newProductsPromises)).filter(p => p !== null) as Omit<Product, 'id'>[];

            if (resolvedProducts.length > 0) {
                const maxId = Math.max(...products.map(p => p.id), 0);
                const productsToAdd = resolvedProducts.map((p, index) => ({ ...p, id: maxId + index + 1 } as Product));
                setProducts(prev => [...prev, ...productsToAdd]);
                alert(`${productsToAdd.length} products were successfully uploaded.`);
                setBulkUploadModalOpen(false);
                setBulkUploadCsv(null);
                setBulkUploadImages(null);
            } else {
                alert("No valid products were found. Please check your CSV file for errors and ensure image filenames match.");
            }
        } catch (error) {
            console.error("Error processing bulk upload:", error);
            alert("An error occurred during the upload process. Please check the console for details.");
        }
    };

    // User handlers
    const openUserModal = (user?: User) => {
        setCurrentUserForEdit(user || { username: '', email: '', telephone: '', password: '', is_admin: false, price_group_id: null });
        setUserModalOpen(true);
    };

    const handleUserChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        if (!currentUserForEdit) return;
        const { name, value } = e.target;
        setCurrentUserForEdit({ ...currentUserForEdit, [name]: name === 'price_group_id' ? (value ? parseInt(value) : null) : value });
    };

    const handleSaveUser = () => {
        if (!currentUserForEdit || !currentUserForEdit.username) return;
        setUsers(prev => {
            if (currentUserForEdit.id) {
                return prev.map(u => {
                    if (u.id === currentUserForEdit.id) {
                        const updatedUser = { ...u, ...currentUserForEdit };
                        if (!currentUserForEdit.password) {
                            updatedUser.password = u.password;
                        }
                        return updatedUser;
                    }
                    return u;
                });
            } else {
                const newId = Math.max(...prev.map(u => u.id), 0) + 1;
                const newUser = {
                    ...currentUserForEdit,
                    id: newId,
                    password: currentUserForEdit.password || 'password',
                } as User;
                return [...prev, newUser];
            }
        });
        setUserModalOpen(false);
        setCurrentUserForEdit(null);
    };

    const handleDeleteUser = (userId: number) => {
        if (window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
            setUsers(prev => prev.filter(u => u.id !== userId));
        }
    };

    // Category Handlers
    const openCategoryModal = (category?: Category) => {
        setCurrentCategory(category || { name: '', parent_id: null });
        setCategoryModalOpen(true);
    };

    const handleCategoryChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        if (!currentCategory) return;
        const { name, value } = e.target;
        if (name === 'parent_id') {
            setCurrentCategory({ ...currentCategory, parent_id: value ? parseInt(value) : null });
        } else {
            setCurrentCategory({ ...currentCategory, name: value });
        }
    };

    const handleSaveCategory = () => {
        if (!currentCategory || !currentCategory.name) return;
        setCategories(prev => {
            if (currentCategory.id) {
                return prev.map(c => c.id === currentCategory.id ? { ...c, ...currentCategory } as Category : c);
            } else {
                const newId = Math.max(...prev.map(c => c.id), 0) + 1;
                return [...prev, { ...currentCategory, id: newId } as Category];
            }
        });
        setCategoryModalOpen(false);
        setCurrentCategory(null);
    };

    const handleDeleteCategory = (categoryId: number) => {
        if (window.confirm('Are you sure you want to delete this category?')) {
            setCategories(prev => prev.filter(c => c.id !== categoryId));
        }
    };

    // Supplier Handlers
    const openSupplierModal = (supplier?: Supplier) => {
        setCurrentSupplier(supplier || { name: '' });
        setSupplierModalOpen(true);
    };

    const handleSupplierChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!currentSupplier) return;
        const { name, value } = e.target;
        setCurrentSupplier({ ...currentSupplier, [name]: value });
    };

    const handleSaveSupplier = () => {
        if (!currentSupplier || !currentSupplier.name) return;
        setSuppliers(prev => {
            if (currentSupplier.id) {
                return prev.map(s => s.id === currentSupplier.id ? { ...s, ...currentSupplier } as Supplier : s);
            } else {
                const newId = Math.max(...prev.map(s => s.id), 0) + 1;
                return [...prev, { ...currentSupplier, id: newId } as Supplier];
            }
        });
        setSupplierModalOpen(false);
        setCurrentSupplier(null);
    };

    const handleDeleteSupplier = (supplierId: number) => {
        if (window.confirm('Are you sure you want to delete this supplier? Products from this supplier will need to be reassigned.')) {
            setSuppliers(prev => prev.filter(s => s.id !== supplierId));
        }
    };
    
    // Order Handlers
    const openOrderDetailsModal = (order: Order) => {
        setSelectedOrder(order);
        setOrderDetailsModalOpen(true);
        setReadOrderIds(prev => new Set(prev).add(order.id));
    };

    const printOrderToA4 = (order: Order) => {
        const user = users.find(u => u.id === order.user_id);
        const orderDate = new Date(order.order_date);
        const formattedDate = `${orderDate.getFullYear()}-${(orderDate.getMonth() + 1).toString().padStart(2, '0')}-${orderDate.getDate().toString().padStart(2, '0') } ${orderDate.getHours().toString().padStart(2, '0')}:${orderDate.getMinutes().toString().padStart(2, '0')}:${orderDate.getSeconds().toString().padStart(2, '0')}`;

        setReadOrderIds(prev => new Set(prev).add(order.id));

        const orderItemsHtml = order.items.map(item => {
            const product = products.find(p => p.id === item.product_id);
            return `
                <tr style="border-bottom: 1px solid #eee;">
                    <td style="padding: 8px 4px; word-wrap: break-word;">${product?.name || 'Unknown Product'}</td>
                    <td style="padding: 8px 4px; text-align: center;">${item.quantity}</td>
                    <td style="padding: 8px 4px; text-align: right;">£${item.price.toFixed(2)}</td>
                    <td style="padding: 8px 4px; text-align: right;">£${(item.quantity * item.price).toFixed(2)}</td>
                </tr>
            `;
        }).join('');

        const content = `
            <html>
            <head>
                <title>Order #${order.id}</title>
                <style>
                    @page { size: A4; margin: 20mm; }
                    body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #333; margin: 0; padding: 0; box-sizing: border-box; line-height: 1.6; -webkit-print-color-adjust: exact; color-adjust: exact; }
                    .container { width: 100%; max-width: 180mm; margin: 0 auto; padding: 0; }
                    h1 { color: #10B981; font-size: 28px; margin-bottom: 15px; border-bottom: 2px solid #eee; padding-bottom: 10px; text-align: center; }
                    .header-info { margin-bottom: 25px; padding: 10px 0; border-bottom: 1px solid #eee; }
                    .header-info p { margin: 5px 0; font-size: 14px; }
                    .header-info strong { color: #1a202c; }
                    h2 { font-size: 20px; margin-top: 30px; margin-bottom: 15px; color: #1a202c; }
                    table { width: 100%; border-collapse: collapse; margin-bottom: 30px; table-layout: fixed; }
                    th, td { text-align: left; padding: 8px 4px; font-size: 14px; vertical-align: top; box-sizing: border-box; }
                    th { background-color: #f9fafb; color: #4a5568; font-weight: bold; text-transform: uppercase; border-bottom: 2px solid #eee; padding-bottom: 12px; }
                    table th:nth-child(1), table td:nth-child(1) { width: 40%; }
                    table th:nth-child(2), table td:nth-child(2) { width: 20%; text-align: center; }
                    table th:nth-child(3), table td:nth-child(3) { width: 20%; text-align: right; }
                    table th:nth-child(4), table td:nth-child(4) { width: 20%; text-align: right; }
                    .totals { text-align: right; margin-top: 20px; padding-top: 15px; border-top: 2px solid #eee; }
                    .totals p { margin: 5px 0; font-size: 16px; }
                    .totals .grand-total { font-size: 20px; font-weight: bold; color: #10B981; }
                </style>
            </head>
            <body>
                <div class="container">
                    <h1>Order #${order.id}</h1>
                    <div class="header-info">
                        <p><strong>Customer:</strong> ${user?.username || 'N/A'}</p>
                        <p><strong>Date:</strong> ${formattedDate}</p>
                    </div>
                    <h2>Order Items</h2>
                    <table>
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Quantity</th>
                                <th>Price</th>
                                <th>Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${orderItemsHtml}
                        </tbody>
                    </table>
                    <div class="totals">
                         <p><strong>Subtotal:</strong> £${(order.total_amount - order.vat_amount).toFixed(2)}</p>
                         <p><strong>VAT:</strong> £${order.vat_amount.toFixed(2)}</p>
                         <p class="grand-total"><strong>Total:</strong> £${order.total_amount.toFixed(2)}</p>
                    </div>
                </div>
            </body>
            </html>
        `;

        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(content);
            printWindow.document.close();
            printWindow.focus();
            printWindow.print();
        }
    };
    
    // Price Group Handlers
    const openPriceGroupModal = (group?: PriceGroup) => {
        setCurrentPriceGroup(group || { name: '', discount_percentage: 0 });
        setPriceGroupModalOpen(true);
    };

    const handlePriceGroupChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!currentPriceGroup) return;
        const { name, value } = e.target;
        setCurrentPriceGroup({ ...currentPriceGroup, [name]: name === 'discount_percentage' ? parseFloat(value) : value });
    };

    const handleSavePriceGroup = () => {
        if (!currentPriceGroup || !currentPriceGroup.name) return;
        setPriceGroups(prev => {
            if (currentPriceGroup.id) {
                return prev.map(pg => pg.id === currentPriceGroup.id ? { ...pg, ...currentPriceGroup } as PriceGroup : pg);
            } else {
                const newId = Math.max(...prev.map(pg => pg.id), 0) + 1;
                return [...prev, { ...currentPriceGroup, id: newId } as PriceGroup];
            }
        });
        setPriceGroupModalOpen(false);
    };

    const handleDeletePriceGroup = (groupId: number) => {
        if (window.confirm('Are you sure you want to delete this price group?')) {
            setPriceGroups(prev => prev.filter(pg => pg.id !== groupId));
            setUsers(prev => prev.map(u => u.price_group_id === groupId ? { ...u, price_group_id: null } : u));
        }
    };

    const handleManageUsers = (group: PriceGroup) => {
        setSelectedGroupForUsers(group);
        setManageUsersModalOpen(true);
    };

    const handleAddUserToGroup = () => {
        if (selectedUserToAdd && selectedGroupForUsers) {
            setUsers(prev => prev.map(u => u.id === selectedUserToAdd ? { ...u, price_group_id: selectedGroupForUsers.id } : u));
            setSelectedUserToAdd(null);
        }
    };

    const handleRemoveUserFromGroup = (userId: number) => {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, price_group_id: null } : u));
    };

    const handleManagePrices = (group: PriceGroup) => {
        setSelectedGroupForPrices(group);
        setManagePricesModalOpen(true);
    };
    
    const handleSetSpecialPrice = () => {
        if (selectedProductForSpecialPrice && newSpecialPriceValue && selectedGroupForPrices) {
            const price = parseFloat(newSpecialPriceValue);
            if (isNaN(price)) return;

            setPriceGroupSpecialPrices(prev => {
                const existingIndex = prev.findIndex(p => p.price_group_id === selectedGroupForPrices.id && p.product_id === selectedProductForSpecialPrice);
                const newPrice: PriceGroupSpecialPrice = {
                    price_group_id: selectedGroupForPrices.id,
                    product_id: selectedProductForSpecialPrice,
                    special_price: price,
                };
                if (existingIndex !== -1) {
                    const updatedPrices = [...prev];
                    updatedPrices[existingIndex] = newPrice;
                    return updatedPrices;
                }
                return [...prev, newPrice];
            });
            
            setSelectedProductForSpecialPrice(null);
            setNewSpecialPriceValue('');
        }
    };

    const handleDeleteSpecialPrice = (productId: number) => {
         if (selectedGroupForPrices) {
            setPriceGroupSpecialPrices(prev => prev.filter(p => !(p.price_group_id === selectedGroupForPrices.id && p.product_id === productId)));
        }
    };
    
    // Print Report Functions
    const printTopUsersReport = () => {
        const reportTitle = `Top Users Report (${reportStartDate || 'Start'} to ${reportEndDate || 'End'})`;
        const tableRows = topUsersData.map(user => `
            <tr>
                <td>${user.username}</td>
                <td>${user.email}</td>
                <td>${user.orderCount}</td>
                <td>£${user.totalSpent.toFixed(2)}</td>
            </tr>
        `).join('');
        
        printReport(reportTitle, `
            <thead>
                <tr>
                    <th>Username</th>
                    <th>Email</th>
                    <th>Orders</th>
                    <th>Total Spent</th>
                </tr>
            </thead>
            <tbody>${tableRows}</tbody>
        `);
    };

    const printProductPerformanceReport = () => {
        const reportTitle = `Product Performance Report (${reportStartDate || 'Start'} to ${reportEndDate || 'End'})`;
        const tableRows = productPerformanceData.map(prod => `
            <tr>
                <td>${prod.name}</td>
                <td>${prod.category}</td>
                <td>${prod.quantity}</td>
                <td>£${prod.revenue.toFixed(2)}</td>
                <td>£${prod.vat.toFixed(2)}</td>
            </tr>
        `).join('');
        
        printReport(reportTitle, `
            <thead>
                <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Quantity Sold</th>
                    <th>Total Revenue</th>
                    <th>Total VAT</th>
                </tr>
            </thead>
            <tbody>${tableRows}</tbody>
        `);
    };

    const printProductReorderList = () => {
        const reportTitle = `Product Reorder List (${reportStartDate || 'Start'} to ${reportEndDate || 'End'})`;
        const tableRows = productPerformanceData.map(prod => `
            <tr>
                <td>${prod.name}</td>
                <td>${prod.supplier_name}</td>
                <td>${prod.quantity}</td>
            </tr>
        `).join('');
        
        printReport(reportTitle, `
            <thead>
                <tr>
                    <th>Product</th>
                    <th>Supplier</th>
                    <th>Quantity Sold</th>
                </tr>
            </thead>
            <tbody>${tableRows}</tbody>
        `);
    };

    const printReport = (title: string, tableContent: string) => {
         const content = `
            <html>
                <head>
                    <title>${title}</title>
                    <style>
                        @page { size: A4; margin: 20mm; }
                        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; }
                        h1 { text-align: center; }
                        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                        th { background-color: #f2f2f2; }
                    </style>
                </head>
                <body>
                    <h1>${title}</h1>
                    <table>${tableContent}</table>
                </body>
            </html>
        `;
        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(content);
            printWindow.document.close();
            printWindow.focus();
            printWindow.print();
        }
    };
    
    const navItems = [
        { id: 'orders', label: 'Orders', icon: ListIcon },
        { id: 'products', label: 'Products', icon: ProductsIcon },
        { id: 'categories', label: 'Categories', icon: TagIcon },
        { id: 'suppliers', label: 'Suppliers', icon: UserIcon },
        { id: 'users', label: 'Users', icon: UserIcon },
        { id: 'pricing', label: 'Pricing', icon: TagIcon },
        { id: 'reports', label: 'Reports', icon: ChartBarIcon },
    ];

    const sortedOrders = useMemo(() => [...orders].sort((a, b) => new Date(b.order_date).getTime() - new Date(a.order_date).getTime()), [orders]);

    const renderContent = () => {
        switch (activeView) {
            case 'orders':
                return (
                    <>
                        <div className="flex items-center justify-between mb-6">
                            <h1 className="text-3xl font-bold text-gray-800">Orders</h1>
                        </div>
                        <div className="overflow-x-auto bg-white rounded-lg shadow">
                            <table className="min-w-full leading-normal">
                                <thead>
                                    <tr>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Order ID</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Customer</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Date</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-right text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Total</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-center text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sortedOrders.length > 0 ? sortedOrders.map(order => {
                                        const user = users.find(u => u.id === order.user_id);
                                        const isRead = readOrderIds.has(order.id);
                                        return (
                                            <tr key={order.id} className={`${!isRead ? 'bg-blue-100' : 'bg-white'} hover:bg-gray-50`}>
                                                <td className="px-5 py-4 text-sm bg-transparent border-b border-gray-200">{order.id}</td>
                                                <td className="px-5 py-4 text-sm bg-transparent border-b border-gray-200">{user?.username || 'Unknown'}</td>
                                                <td className="px-5 py-4 text-sm bg-transparent border-b border-gray-200">{new Date(order.order_date).toLocaleString()}</td>
                                                <td className="px-5 py-4 text-sm text-right bg-transparent border-b border-gray-200">£{order.total_amount.toFixed(2)}</td>
                                                <td className="px-5 py-4 text-sm text-center bg-transparent border-b border-gray-200">
                                                    <div className="flex items-center justify-center space-x-2">
                                                        <Button size="md" variant="secondary" onClick={() => openOrderDetailsModal(order)} className='!text-black'>View Details</Button>
                                                        <Button size="md" variant="primary" onClick={() => printOrderToA4(order)}>Print</Button>
                                                        <Button size="md" variant="danger" onClick={() => handleDeleteOrder(order.id)}>Delete</Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    }) : (
                                        <tr>
                                            <td colSpan={5} className="py-10 text-center text-gray-500">No orders available.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </>
                );

            case 'products':
                return (
                    <>
                        <div className="flex items-center justify-between mb-6">
                            <h1 className="text-3xl font-bold text-gray-800">Products</h1>
                            <div className="flex gap-2">
                                <Button onClick={() => setBulkUploadModalOpen(true)}>Bulk Upload Products</Button>
                                <Button onClick={() => openProductModal()}>Add New Product</Button>
                            </div>
                        </div>
                         <div className="overflow-x-auto bg-white rounded-lg shadow">
                            <table className="min-w-full leading-normal">
                                <thead>
                                    <tr>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Name</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Category</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Supplier</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-right text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Price</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-right text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Cost Price</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-center text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {products.map(product => {
                                        const supplier = suppliers.find(s => s.id === product.supplier_id);
                                        return(
                                        <tr key={product.id} className="hover:bg-gray-50">
                                            <td className="px-5 py-4 text-sm bg-white border-b border-gray-200">{product.name}</td>
                                            <td className="px-5 py-4 text-sm bg-white border-b border-gray-200">{product.category}</td>
                                            <td className="px-5 py-4 text-sm bg-white border-b border-gray-200">{supplier?.name || 'N/A'}</td>
                                            <td className="px-5 py-4 text-sm text-right bg-white border-b border-gray-200">£{product.price.toFixed(2)}</td>
                                            <td className="px-5 py-4 text-sm text-right bg-white border-b border-gray-200">£{product.cost_price.toFixed(2)}</td>
                                            <td className="px-5 py-4 text-sm text-center bg-white border-b border-gray-200">
                                                <Button size="sm" variant="secondary" onClick={() => openProductModal(product)}>Edit</Button>
                                                <Button size="sm" variant="danger" className="ml-2" onClick={() => handleDeleteProduct(product.id)}>Delete</Button>
                                            </td>
                                        </tr>
                                    )})}
                                </tbody>
                            </table>
                        </div>
                    </>
                );
            case 'categories':
                 return (
                    <>
                        <div className="flex items-center justify-between mb-6">
                            <h1 className="text-3xl font-bold text-gray-800">Categories</h1>
                            <Button onClick={() => openCategoryModal()}>Add New Category</Button>
                        </div>
                        <div className="overflow-x-auto bg-white rounded-lg shadow">
                            <table className="min-w-full leading-normal">
                                <thead>
                                    <tr>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">ID</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Name</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Parent Category</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-center text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {categories.map(category => {
                                        const parent = categories.find(c => c.id === category.parent_id);
                                        return (
                                        <tr key={category.id} className="hover:bg-gray-50">
                                            <td className="px-5 py-4 text-sm bg-white border-b border-gray-200">{category.id}</td>
                                            <td className="px-5 py-4 text-sm font-semibold bg-white border-b border-gray-200">{category.name}</td>
                                            <td className="px-5 py-4 text-sm italic text-gray-600 bg-white border-b border-gray-200">{parent ? parent.name : '—'}</td>
                                            <td className="px-5 py-4 text-sm text-center bg-white border-b border-gray-200">
                                                <Button size="sm" variant="secondary" onClick={() => openCategoryModal(category)}>Edit</Button>
                                                <Button size="sm" variant="danger" className="ml-2" onClick={() => handleDeleteCategory(category.id)}>Delete</Button>
                                            </td>
                                        </tr>
                                    )})}
                                </tbody>
                            </table>
                        </div>
                    </>
                );
            case 'suppliers':
                 return (
                    <>
                        <div className="flex items-center justify-between mb-6">
                            <h1 className="text-3xl font-bold text-gray-800">Suppliers</h1>
                            <Button onClick={() => openSupplierModal()}>Add New Supplier</Button>
                        </div>
                        <div className="overflow-x-auto bg-white rounded-lg shadow">
                            <table className="min-w-full leading-normal">
                                <thead>
                                    <tr>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">ID</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Name</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-center text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {suppliers.map(supplier => (
                                        <tr key={supplier.id} className="hover:bg-gray-50">
                                            <td className="px-5 py-4 text-sm bg-white border-b border-gray-200">{supplier.id}</td>
                                            <td className="px-5 py-4 text-sm font-semibold bg-white border-b border-gray-200">{supplier.name}</td>
                                            <td className="px-5 py-4 text-sm text-center bg-white border-b border-gray-200">
                                                <Button size="sm" variant="secondary" onClick={() => openSupplierModal(supplier)}>Edit</Button>
                                                <Button size="sm" variant="danger" className="ml-2" onClick={() => handleDeleteSupplier(supplier.id)}>Delete</Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                );
             case 'users':
                return (
                    <>
                        <div className="flex items-center justify-between mb-6">
                            <h1 className="text-3xl font-bold text-gray-800">Users</h1>
                            <Button onClick={() => openUserModal()}>Add New User</Button>
                        </div>
                        <div className="overflow-x-auto bg-white rounded-lg shadow">
                            <table className="min-w-full leading-normal">
                                <thead>
                                    <tr>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Username</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Email</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Price Group</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-center text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map(user => {
                                        const group = priceGroups.find(pg => pg.id === user.price_group_id);
                                        return (
                                        <tr key={user.id} className="hover:bg-gray-50">
                                            <td className="px-5 py-4 text-sm bg-white border-b border-gray-200">{user.username}</td>
                                            <td className="px-5 py-4 text-sm bg-white border-b border-gray-200">{user.email}</td>
                                            <td className="px-5 py-4 text-sm bg-white border-b border-gray-200">{group ? group.name : '—'}</td>
                                            <td className="px-5 py-4 text-sm text-center bg-white border-b border-gray-200">
                                                <Button size="sm" variant="secondary" onClick={() => openUserModal(user)}>Edit</Button>
                                                <Button size="sm" variant="danger" className="ml-2" onClick={() => handleDeleteUser(user.id)}>Delete</Button>
                                            </td>
                                        </tr>
                                    )})}
                                </tbody>
                            </table>
                        </div>
                    </>
                );
             case 'pricing':
                return (
                    <>
                        <div className="flex items-center justify-between mb-6">
                            <h1 className="text-3xl font-bold text-gray-800">Manage Price Groups</h1>
                            <Button onClick={() => openPriceGroupModal()}>Add New Price Group</Button>
                        </div>
                        <div className="overflow-x-auto bg-white rounded-lg shadow">
                            <table className="min-w-full leading-normal">
                                <thead>
                                    <tr>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">ID</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Name</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-right text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Discount %</th>
                                        <th className="px-5 py-3 text-xs font-semibold tracking-wider text-center text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {priceGroups.map(group => (
                                        <tr key={group.id} className="hover:bg-gray-50">
                                            <td className="px-5 py-4 text-sm bg-white border-b border-gray-200">{group.id}</td>
                                            <td className="px-5 py-4 text-sm bg-white border-b border-gray-200">{group.name}</td>
                                            <td className="px-5 py-4 text-sm text-right bg-white border-b border-gray-200">{group.discount_percentage.toFixed(2)}%</td>
                                            <td className="px-5 py-4 text-sm text-center bg-white border-b border-gray-200">
                                                <div className="flex justify-center gap-2">
                                                    <Button size="sm" variant="secondary" onClick={() => handleManageUsers(group)}>Manage Users</Button>
                                                    <Button size="sm" variant="secondary" onClick={() => handleManagePrices(group)}>Manage Prices</Button>
                                                    <Button size="sm" variant="secondary" onClick={() => openPriceGroupModal(group)}>Edit</Button>
                                                    <Button size="sm" variant="danger" onClick={() => handleDeletePriceGroup(group.id)}>Delete</Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                );

            case 'reports':
                return (
                    <>
                        <div className="flex items-center justify-between mb-6">
                            <h1 className="text-3xl font-bold text-gray-800">Sales Reports</h1>
                        </div>
                        <div className="flex items-center justify-between p-4 mb-6 bg-white rounded-lg shadow">
                            <div className="flex items-center gap-4">
                                <div>
                                    <label htmlFor="start-date" className="block text-sm font-medium text-gray-700">Start Date</label>
                                    <Input id="start-date" type="date" value={reportStartDate} onChange={e => setReportStartDate(e.target.value)} />
                                </div>
                                <div>
                                    <label htmlFor="end-date" className="block text-sm font-medium text-gray-700">End Date</label>
                                    <Input id="end-date" type="date" value={reportEndDate} onChange={e => setReportEndDate(e.target.value)} />
                                </div>
                            </div>
                            <div>
                                <Button onClick={handleAnalyze} disabled={isAnalyzing} className="flex items-center gap-2">
                                    {isAnalyzing ? <Spinner className="w-5 h-5 border-white"/> : <SparklesIcon className="w-5 h-5"/>}
                                    {isAnalyzing ? 'Analyzing...' : 'Analyze with AI'}
                                </Button>
                            </div>
                        </div>

                        {/* Tabs */}
                        <div className="mb-6 border-b border-gray-200">
                            <nav className="flex -mb-px space-x-8" aria-label="Tabs">
                                <button onClick={() => setActiveReportTab('overview')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeReportTab === 'overview' ? 'border-green-500 text-green-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
                                    Overview
                                </button>
                                <button onClick={() => setActiveReportTab('top_users')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeReportTab === 'top_users' ? 'border-green-500 text-green-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
                                    Top Users
                                </button>
                                <button onClick={() => setActiveReportTab('product_performance')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeReportTab === 'product_performance' ? 'border-green-500 text-green-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
                                    Product Performance
                                </button>
                            </nav>
                        </div>
                        
                        {/* Tab Content */}
                        {activeReportTab === 'overview' && (
                             <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                                <div className="p-6 bg-white rounded-lg shadow lg:col-span-2">
                                    <h2 className="mb-4 text-xl font-semibold text-gray-800">Sales by Category</h2>
                                    <div style={{ height: '400px' }}>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={salesDataForChart} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                                                <CartesianGrid strokeDasharray="3 3" />
                                                <XAxis dataKey="name" />
                                                <YAxis />
                                                <Tooltip formatter={(value: number) => `£${value.toFixed(2)}`} />
                                                <Legend />
                                                <Bar dataKey="sales" fill="#10B981" />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                                <div className="space-y-6">
                                    <div className="p-6 bg-white rounded-lg shadow">
                                        <h2 className="mb-4 text-xl font-semibold text-gray-800">AI Sales Analysis</h2>
                                        {isAnalyzing && <div className="flex justify-center"><Spinner /></div>}
                                        {analysisResult && <div className="prose-sm text-gray-700 max-w-none" dangerouslySetInnerHTML={{ __html: analysisResult.replace(/\n/g, '<br/>') }}></div>}
                                        {!isAnalyzing && !analysisResult && <p className="text-gray-500">Click "Analyze with AI" to generate insights.</p>}
                                    </div>
                                    <div className="p-6 bg-white rounded-lg shadow">
                                        <h2 className="mb-4 text-xl font-semibold text-gray-800">Profit Analysis</h2>
                                        <div className="space-y-3">
                                            <div className="flex justify-between"><span>Total Revenue (ex. VAT)</span> <span className="font-semibold">£{salesProfitData.totalRevenue.toFixed(2)}</span></div>
                                            <div className="flex justify-between"><span>Total Cost of Goods</span> <span className="font-semibold">£{salesProfitData.totalCost.toFixed(2)}</span></div>
                                            <hr/>
                                            <div className="flex justify-between text-lg font-bold text-green-700"><span>Total Profit</span> <span>£{salesProfitData.totalProfit.toFixed(2)}</span></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                        {activeReportTab === 'top_users' && (
                             <div className="p-6 bg-white rounded-lg shadow">
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-xl font-semibold text-gray-800">Top Users</h2>
                                    <Button size="sm" onClick={printTopUsersReport}>Print Report</Button>
                                </div>
                                 <table className="min-w-full leading-normal">
                                    <thead>
                                        <tr>
                                            <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Username</th>
                                            <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Orders</th>
                                            <th className="px-5 py-3 text-xs font-semibold tracking-wider text-right text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Total Spent</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {topUsersData.map(user => (
                                            <tr key={user.id}>
                                                <td className="px-5 py-4 text-sm bg-white border-b border-gray-200">{user.username}</td>
                                                <td className="px-5 py-4 text-sm bg-white border-b border-gray-200">{user.orderCount}</td>
                                                <td className="px-5 py-4 text-sm text-right bg-white border-b border-gray-200">£{user.totalSpent.toFixed(2)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                        {activeReportTab === 'product_performance' && (
                             <div className="p-6 bg-white rounded-lg shadow">
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-xl font-semibold text-gray-800">Product Performance</h2>
                                    <div className="flex gap-2">
                                        <Button size="sm" onClick={printProductReorderList}>Print Reorder List</Button>
                                        <Button size="sm" onClick={printProductPerformanceReport}>Print Report</Button>
                                    </div>
                                </div>
                                <table className="min-w-full leading-normal">
                                    <thead>
                                        <tr>
                                            <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Product</th>
                                            <th className="px-5 py-3 text-xs font-semibold tracking-wider text-right text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Quantity Sold</th>
                                            <th className="px-5 py-3 text-xs font-semibold tracking-wider text-right text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">Total Revenue</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {productPerformanceData.map(p => (
                                            <tr key={p.id}>
                                                <td className="px-5 py-4 text-sm bg-white border-b border-gray-200">{p.name}</td>
                                                <td className="px-5 py-4 text-sm text-right bg-white border-b border-gray-200">{p.quantity}</td>
                                                <td className="px-5 py-4 text-sm text-right bg-white border-b border-gray-200">£{p.revenue.toFixed(2)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </>
                );
            default:
                return null;
        }
    };

    return (
        <div className="flex h-screen bg-gray-100">
            {/* Sidebar */}
            <div className="flex-shrink-0 w-64 bg-gray-900">
                <div className="flex flex-col h-full">
                    <div className="flex items-center justify-center h-20 border-b border-gray-700">
                        <h1 className="text-2xl font-bold text-white">GFC Admin</h1>
                    </div>
                    <nav className="flex-grow p-4 space-y-2">
                        {navItems.map(item => (
                             <button key={item.id} onClick={() => setActiveView(item.id as AdminView)} className={`flex items-center w-full px-4 py-2 text-sm font-medium text-left rounded-lg transition-colors duration-200 ${activeView === item.id ? 'bg-gray-800 text-white' : 'text-gray-100 hover:bg-gray-700'}`}>
                                <item.icon className="w-5 h-5 mr-3"/>
                                {item.label}
                            </button>
                        ))}
                    </nav>
                    <div className="p-4 border-t border-gray-700">
                         <button onClick={handleLogout} className="flex items-center w-full px-4 py-2 text-sm font-medium text-left text-gray-100 rounded-lg hover:bg-gray-700">
                            <LogoutIcon className="w-5 h-5 mr-3"/> Logout
                        </button>
                    </div>
                </div>
            </div>
            {/* Main content */}
            <main className="flex-1 p-10 overflow-y-auto">
                {renderContent()}
            </main>
            
            {/* Modals */}
            <Modal isOpen={isProductModalOpen} onClose={() => setProductModalOpen(false)} title={currentProduct?.id ? 'Edit Product' : 'Add New Product'}>
                {currentProduct && (
                    <div className="space-y-4 text-black">
                        <Input name="name" placeholder="Product Name" value={currentProduct.name} onChange={handleProductChange} />
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="product-price" className="block mb-1 text-sm font-medium text-gray-700">Sales Price</label>
                                <Input id="product-price" name="price" type="number" placeholder="Sales Price" value={currentProduct.price} onChange={handleProductChange} />
                            </div>
                            <div>
                                <label htmlFor="product-cost-price" className="block mb-1 text-sm font-medium text-gray-700">Cost Price</label>
                                <Input id="product-cost-price" name="cost_price" type="number" placeholder="Cost Price" value={currentProduct.cost_price} onChange={handleProductChange} />
                            </div>
                        </div>
                         <div className="grid grid-cols-2 gap-4">
                            <select name="supplier_id" value={currentProduct.supplier_id} onChange={handleProductChange} className="w-full px-3 py-2 text-gray-700 bg-white border border-gray-300 rounded-md focus:border-green-500 focus:ring-green-500 focus:outline-none focus:ring focus:ring-opacity-40">
                                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                             <select name="category" value={currentProduct.category} onChange={handleProductChange} className="w-full px-3 py-2 text-gray-700 bg-white border border-gray-300 rounded-md focus:border-green-500 focus:ring-green-500 focus:outline-none focus:ring focus:ring-opacity-40">
                                {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                            </select>
                        </div>
                        <Input name="vat_rate" type="number" step="0.01" placeholder="VAT Rate (e.g., 0.20)" value={currentProduct.vat_rate} onChange={handleProductChange} />
                        <div>
                            <label className="block mb-2 text-sm font-medium text-gray-700">Product Image</label>
                            <Input name="image_url" type="file" accept="image/*" onChange={handleImageUpload} />
                            {currentProduct.image_url && <img src={currentProduct.image_url} alt="preview" className="mt-2 h-24 rounded"/>}
                        </div>
                        <textarea name="description" placeholder="Description" value={currentProduct.description || ''} onChange={(e) => setCurrentProduct({...currentProduct, description: e.target.value})} className="w-full px-3 py-2 text-gray-700 bg-white border border-gray-300 rounded-md focus:border-green-500 focus:ring-green-500 focus:outline-none focus:ring focus:ring-opacity-40" rows={3}></textarea>
                        <Button onClick={handleGenerateDescription} variant="secondary" className="w-full !text-sm flex items-center justify-center gap-2" disabled={isGeneratingDesc}>
                            {isGeneratingDesc ? <Spinner className="w-4 h-4" /> : <SparklesIcon className="w-4 h-4"/>}
                            {isGeneratingDesc ? 'Generating...' : 'Generate Description with AI'}
                        </Button>
                         <div className="flex justify-end gap-2 pt-4">
                            <Button variant="secondary" onClick={() => setProductModalOpen(false)}>Cancel</Button>
                            <Button onClick={handleSaveProduct}>Save Product</Button>
                        </div>
                    </div>
                )}
            </Modal>

            <Modal isOpen={isBulkUploadModalOpen} onClose={() => setBulkUploadModalOpen(false)} title="Bulk Upload Products">
                <div className="space-y-6 text-black">
                    <div>
                        <h3 className="text-lg font-semibold text-gray-800">Step 1: Get the Template</h3>
                        <p className="mt-1 text-sm text-gray-600">
                            Download the CSV template and fill it with your product data. Use the exact filename of your images (e.g., "apples.jpg") in the <code>image_filename</code> column.
                        </p>
                        <Button onClick={handleDownloadTemplate} variant="secondary" className="mt-2">Download CSV Template</Button>
                    </div>
                    <hr />
                    <div>
                        <h3 className="text-lg font-semibold text-gray-800">Step 2: Upload Your Files</h3>
                        <div className="space-y-4 mt-2">
                             <div>
                                <label className="block mb-1 text-sm font-medium text-gray-700">Upload CSV File</label>
                                <Input type="file" accept=".csv" onChange={(e) => setBulkUploadCsv(e.target.files ? e.target.files[0] : null)} />
                            </div>
                            <div>
                                <label className="block mb-1 text-sm font-medium text-gray-700">Upload Product Images</label>
                                <Input type="file" accept="image/*" multiple onChange={(e) => setBulkUploadImages(e.target.files)} />
                            </div>
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-4">
                        <Button variant="secondary" onClick={() => setBulkUploadModalOpen(false)}>Cancel</Button>
                        <Button onClick={handleProcessBulkUpload} disabled={!bulkUploadCsv}>Process Upload</Button>
                    </div>
                </div>
            </Modal>


             <Modal isOpen={isUserModalOpen} onClose={() => setUserModalOpen(false)} title={currentUserForEdit?.id ? 'Edit User' : 'Add New User'}>
                {currentUserForEdit && (
                    <div className="space-y-4 text-black">
                        <Input name="username" placeholder="Username" value={currentUserForEdit.username} onChange={handleUserChange} />
                        <Input name="email" type="email" placeholder="Email" value={currentUserForEdit.email} onChange={handleUserChange} />
                        <Input name="telephone" placeholder="Telephone" value={currentUserForEdit.telephone} onChange={handleUserChange} />
                        <Input name="password" type="password" placeholder="Set New Password (leave blank to keep current)" onChange={handleUserChange} />
                        <select name="price_group_id" value={currentUserForEdit.price_group_id || ''} onChange={handleUserChange} className="w-full px-3 py-2 text-gray-700 bg-white border border-gray-300 rounded-md focus:border-green-500 focus:ring-green-500 focus:outline-none focus:ring focus:ring-opacity-40">
                            <option value="">No Price Group</option>
                            {priceGroups.map(pg => <option key={pg.id} value={pg.id}>{pg.name}</option>)}
                        </select>
                         <div className="flex justify-end gap-2 pt-4">
                            <Button variant="secondary" onClick={() => setUserModalOpen(false)}>Cancel</Button>
                            <Button onClick={handleSaveUser}>Save User</Button>
                        </div>
                    </div>
                )}
            </Modal>

            <Modal isOpen={isCategoryModalOpen} onClose={() => setCategoryModalOpen(false)} title={currentCategory?.id ? 'Edit Category' : 'Add New Category'}>
                {currentCategory && (
                    <div className="space-y-4 text-black">
                        <Input name="name" placeholder="Category Name" value={currentCategory.name} onChange={handleCategoryChange} />
                        <select name="parent_id" value={currentCategory.parent_id || ''} onChange={handleCategoryChange} className="w-full px-3 py-2 text-gray-700 bg-white border border-gray-300 rounded-md focus:border-green-500 focus:ring-green-500 focus:outline-none focus:ring focus:ring-opacity-40">
                            <option value="">No Parent (Top-level)</option>
                            {categories.filter(c => !c.parent_id && c.id !== currentCategory.id).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                        <div className="flex justify-end gap-2 pt-4">
                            <Button variant="secondary" onClick={() => setCategoryModalOpen(false)}>Cancel</Button>
                            <Button onClick={handleSaveCategory}>Save Category</Button>
                        </div>
                    </div>
                )}
            </Modal>

            <Modal isOpen={isSupplierModalOpen} onClose={() => setSupplierModalOpen(false)} title={currentSupplier?.id ? 'Edit Supplier' : 'Add New Supplier'}>
                {currentSupplier && (
                    <div className="space-y-4 text-black">
                        <Input name="name" placeholder="Supplier Name" value={currentSupplier.name} onChange={handleSupplierChange} />
                        <div className="flex justify-end gap-2 pt-4">
                            <Button variant="secondary" onClick={() => setSupplierModalOpen(false)}>Cancel</Button>
                            <Button onClick={handleSaveSupplier}>Save Supplier</Button>
                        </div>
                    </div>
                )}
            </Modal>

            <Modal isOpen={isOrderDetailsModalOpen} onClose={() => setOrderDetailsModalOpen(false)} title={`Order Details: #${selectedOrder?.id}`}>
                {selectedOrder && (
                     <div className="text-black space-y-4">
                        <div>
                            <p><strong>Customer:</strong> {users.find(u => u.id === selectedOrder.user_id)?.username}</p>
                            <p><strong>Date:</strong> {new Date(selectedOrder.order_date).toLocaleString()}</p>
                        </div>
                        <hr className="border-gray-200" />
                        <h4 className="font-semibold">Items</h4>
                        <div className="max-h-60 overflow-y-auto pr-2">
                             {selectedOrder.items.map(item => {
                                const product = products.find(p => p.id === item.product_id);
                                return (
                                <div key={item.product_id} className="flex justify-between items-center py-2 border-b border-gray-200">
                                    <div>
                                        <p>{product?.name || 'Unknown Product'}</p>
                                        <p className="text-sm text-gray-500">{item.quantity} x £{item.price.toFixed(2)}</p>
                                    </div>
                                    <p className="font-semibold">£{(item.quantity * item.price).toFixed(2)}</p>
                                </div>
                            )})}
                        </div>
                        <hr className="border-gray-200" />
                        <div className="space-y-1 text-right">
                            <p><strong>VAT:</strong> £{selectedOrder.vat_amount.toFixed(2)}</p>
                            <p className="text-xl font-bold"><strong>Total:</strong> £{selectedOrder.total_amount.toFixed(2)}</p>
                        </div>
                    </div>
                )}
            </Modal>

            <Modal isOpen={isPriceGroupModalOpen} onClose={() => setPriceGroupModalOpen(false)} title={currentPriceGroup?.id ? 'Edit Price Group' : 'Add New Price Group'}>
                 {currentPriceGroup && (
                    <div className="space-y-4 text-black">
                        <Input name="name" placeholder="Group Name" value={currentPriceGroup.name} onChange={handlePriceGroupChange} />
                        <Input name="discount_percentage" type="number" step="0.01" placeholder="Discount %" value={currentPriceGroup.discount_percentage} onChange={handlePriceGroupChange} />
                         <div className="flex justify-end gap-2 pt-4">
                            <Button variant="secondary" onClick={() => setPriceGroupModalOpen(false)}>Cancel</Button>
                            <Button onClick={handleSavePriceGroup}>Save Group</Button>
                        </div>
                    </div>
                )}
            </Modal>

            <Modal isOpen={isManageUsersModalOpen} onClose={() => setManageUsersModalOpen(false)} title={`Manage Users in "${selectedGroupForUsers?.name}"`}>
                <div className="text-black space-y-4">
                    <div>
                        <h4 className="font-semibold">Current Users</h4>
                        <ul className="mt-2 space-y-1">
                            {users.filter(u => u.price_group_id === selectedGroupForUsers?.id).map(user => (
                                <li key={user.id} className="flex justify-between items-center">
                                    <span>{user.username} ({user.email})</span>
                                    <Button size="sm" variant="danger" onClick={() => handleRemoveUserFromGroup(user.id)}>Remove</Button>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <hr />
                    <div>
                        <h4 className="font-semibold">Add User</h4>
                        <div className="flex gap-2 mt-2">
                            <select onChange={(e) => setSelectedUserToAdd(parseInt(e.target.value))} className="flex-grow w-full px-3 py-2 text-gray-700 bg-white border border-gray-300 rounded-md focus:border-green-500 focus:ring-green-500 focus:outline-none focus:ring focus:ring-opacity-40">
                                <option>Select User</option>
                                {users.filter(u => u.price_group_id !== selectedGroupForUsers?.id).map(u => <option key={u.id} value={u.id}>{u.username}</option>)}
                            </select>
                            <Button onClick={handleAddUserToGroup}>Add User</Button>
                        </div>
                    </div>
                </div>
            </Modal>
            
            <Modal isOpen={isManagePricesModalOpen} onClose={() => setManagePricesModalOpen(false)} title={`Manage Special Prices for "${selectedGroupForPrices?.name}"`}>
                <div className="text-black space-y-4">
                    <div>
                        <h4 className="font-semibold">Current Special Prices</h4>
                        <div className="mt-2 space-y-1 max-h-48 overflow-y-auto">
                            {priceGroupSpecialPrices.filter(p => p.price_group_id === selectedGroupForPrices?.id).map(sp => {
                                const product = products.find(p => p.id === sp.product_id);
                                return (
                                <div key={sp.product_id} className="flex justify-between items-center p-2 rounded hover:bg-gray-100">
                                    <div>
                                        <p>{product?.name}</p>
                                        <p className="text-sm text-gray-500">Regular: £{product?.price.toFixed(2)}</p>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <p className="font-semibold">Group Price: £{sp.special_price.toFixed(2)}</p>
                                        <Button size="sm" variant="danger" onClick={() => handleDeleteSpecialPrice(sp.product_id)}>Delete</Button>
                                    </div>
                                </div>
                            )})}
                        </div>
                    </div>
                    <hr />
                     <div>
                        <h4 className="font-semibold">Add / Edit Special Price</h4>
                        <div className="flex flex-col gap-2 mt-2">
                             <select onChange={(e) => setSelectedProductForSpecialPrice(parseInt(e.target.value))} className="w-full px-3 py-2 text-gray-700 bg-white border border-gray-300 rounded-md focus:border-green-500 focus:ring-green-500 focus:outline-none focus:ring focus:ring-opacity-40">
                                <option>Select Product</option>
                                {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                            </select>
                            <Input type="number" placeholder="Group Price" value={newSpecialPriceValue} onChange={e => setNewSpecialPriceValue(e.target.value)} />
                            <Button onClick={handleSetSpecialPrice}>Set Price</Button>
                        </div>
                    </div>
                </div>
            </Modal>

        </div>
    );
};

export default Admin;