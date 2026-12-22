import React, { useState, useMemo } from 'react';
import { 
  Store, 
  Package, 
  ShoppingBag, 
  PlusCircle, 
  TrendingUp, 
  DollarSign, 
  AlertTriangle, 
  CheckCircle2, 
  Trash2, 
  Edit3, 
  ShieldCheck, 
  Tag, 
  Percent, 
  Truck, 
  Search, 
  ExternalLink,
  ChevronDown,
  Building,
  CreditCard,
  X,
  RotateCcw,
  LogOut,
  Sparkles,
  Lock,
  ArrowRight,
  Megaphone,
  Calendar,
  Clock,
  User,
  MapPin,
  Phone,
  Mail,
  Copy,
  LayoutList,
  LayoutGrid,
  Download,
  FileText,
  Eye,
  EyeOff,
  Wand2
} from 'lucide-react';
import { useEcom } from '../../context/EcomContext';
import { ProductImageManager } from './ProductImageManager';
import { ProductVideoManager } from './ProductVideoManager';
import { getCategorySpecFields } from '../../utils/categorySpecs';
import { downloadAndPrintInvoice } from '../../utils/invoiceGenerator';
import { calculateSellerCycleFinancials, getSellerPeriodWindow, calculateSellerAllQuartersFinancials } from '../../utils/settlementCalculator';
import SettlementVoucherModal from './SettlementVoucherModal';
import { COLOR_PRESETS, getColorHex, isLightColor, getClosestColorName } from '../../utils/colorUtils';
import { calculatePasswordStrength, generateStrongPassword } from '../../utils/passwordUtils';

export const SellerPortal = () => {
  const { 
    products, 
    categories,
    orders, 
    sellers, 
    coupons,
    advertisements = [],
    currentUser,
    login,
    logout,
    setViewMode,
    setActiveModal,
    handleAddNewSeller,
    handleAddNewProduct,
    handleEditProduct,
    handleUpdateProductVariantStock,
    handleUpdateProductVariantColorStock,
    handleRestockProduct,
    handleSetProductStock,
    handleUpdateOrderStatus,
    handleDeleteProduct,
    handleDeleteAllProducts,
    handleAddAdvertisement,
    handleDeleteAdvertisement,
    handleAddCoupon,
    handleToggleCoupon,
    handleDeleteCoupon,
    handleUpdateSellerBankDetails,
    showToast
  } = useEcom();

  // Active Seller selection: strictly locked to logged-in SELLER's sellerId
  const effectiveSellerId = currentUser?.role === 'SELLER' && currentUser?.sellerId 
    ? currentUser.sellerId 
    : (sellers[0]?.sellerId || 'sel_apex');

  const currentSeller = sellers.find(s => s.sellerId === effectiveSellerId) || {
    sellerId: effectiveSellerId,
    tradeName: currentUser?.tradeName || currentUser?.name || 'Apex Retail',
    businessName: currentUser?.businessName || 'Apex Retail Solutions LLP',
    commissionRate: currentUser?.commissionRate || 10,
    gstin: currentUser?.gstin || '27AAAPL1234E1Z1'
  };

  // Login state for Seller Gate
  const [sellerEmailInput, setSellerEmailInput] = useState('seller@apexretail.in');
  const [sellerPassInput, setSellerPassInput] = useState('sellerpass');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const handlePortalLoginSubmit = async (e) => {
    e.preventDefault();
    if (!sellerEmailInput) return;
    await login(sellerEmailInput, sellerPassInput, 'SELLER');
  };

  const handleQuickSellerSelect = async (sellerObj) => {
    await login(sellerObj.email || `${sellerObj.sellerId}@nexus.in`, 'sellerpass', 'SELLER');
  };

  const handleInstantActivateSeller = async () => {
    const isCurrentUserAdmin = currentUser?.role === 'ADMIN' || currentUser?.role === 'SUPER_ADMIN' || currentUser?.email === 'admin@nexus.com';
    const sellerEmail = isCurrentUserAdmin ? `merchant_${Date.now().toString().slice(-4)}@nexus.in` : (currentUser?.email || 'seller@nexus.in');
    const storeName = currentUser?.name && !isCurrentUserAdmin ? `${currentUser.name}'s Collections` : 'Elite Merchant Hub';
    const newSeller = await handleAddNewSeller({
      tradeName: storeName,
      businessName: `${storeName} LLP`,
      email: sellerEmail,
      phone: currentUser?.phone || '',
      gstin: '24AAAYP1234F1Z9',
      commissionRate: 10
    });
    await login(newSeller?.email || sellerEmail, 'sellerpass', 'SELLER');
    showToast(`Store "${storeName}" Activated! Welcome to your Seller Portal.`, 'success');
  };

  // Tabs: 'products', 'inventory', 'orders', 'coupons', 'campaigns', 'finances'
  const [activeTab, setActiveTab] = useState('products');

  // Modals
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showAddCouponModal, setShowAddCouponModal] = useState(false);
  const [showAddCampaignModal, setShowAddCampaignModal] = useState(false);

  // Campaign Form State
  const [campaignTitle, setCampaignTitle] = useState('');
  const [campaignSubtitle, setCampaignSubtitle] = useState('');
  const [campaignCategory, setCampaignCategory] = useState('all');
  const [campaignImageUrl, setCampaignImageUrl] = useState('');
  const [campaignStartDate, setCampaignStartDate] = useState('');
  const [campaignStartTime, setCampaignStartTime] = useState('00:00');
  const [campaignEndDate, setCampaignEndDate] = useState('');
  const [campaignEndTime, setCampaignEndTime] = useState('23:59');
  const [campaignIsFlashDeal, setCampaignIsFlashDeal] = useState(false);
  const [campaignDealDiscountText, setCampaignDealDiscountText] = useState('');

  // Settlement Voucher & Bank Details Management
  const [selectedVoucherForPrint, setSelectedVoucherForPrint] = useState(null);
  const [isEditBankModalOpen, setIsEditBankModalOpen] = useState(false);
  const [bankFormData, setBankFormData] = useState({
    bankName: '',
    accountNumber: '',
    ifsc: '',
    holderName: ''
  });

  // Password Management Modal State
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetPhone, setResetPhone] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState('');
  const [resetError, setResetError] = useState('');

  const pwdResetStrength = calculatePasswordStrength(resetNewPass);

  const handleSetSellerPassword = async (e) => {
    e.preventDefault();
    if (!resetNewPass || resetNewPass.length < 6) {
      setResetError('Password must be at least 6 characters.');
      return;
    }
    setResetLoading(true);
    setResetError('');
    setResetSuccess('');
    try {
      const targetEmail = resetEmail || currentUser?.email || currentSeller?.email || '';
      const targetPhone = resetPhone || currentUser?.phone || currentSeller?.phone || '';
      const res = await fetch('/api/v1/auth/seller/set-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: targetEmail,
          phone: targetPhone,
          newPassword: resetNewPass
        })
      });
      const data = await res.json();
      if (data.success) {
        setResetSuccess(data.message || 'Password successfully updated! You can now log into your Seller Portal.');
        showToast('Password updated successfully!', 'success');
        setTimeout(() => {
          setShowPasswordModal(false);
          setResetSuccess('');
        }, 2200);
      } else {
        setResetError(data.error || 'Failed to update password. Please check your email/phone.');
      }
    } catch (err) {
      setResetError(err.message || 'Server connection error.');
    } finally {
      setResetLoading(false);
    }
  };

  // Quarter-wise Balance & Commission Breakdown State
  const [selectedQuarterFilter, setSelectedQuarterFilter] = useState('ALL'); // 'ALL' | '1' | '2' | '3' | '4'
  const [selectedFinancialYear, setSelectedFinancialYear] = useState(new Date().getFullYear());

  const handleOpenBankModal = () => {
    setBankFormData({
      accountNumber: currentSeller.bankDetails?.accountNumber || '',
      ifsc: currentSeller.bankDetails?.ifsc || '',
      bankName: currentSeller.bankDetails?.bankName || '',
      holderName: currentSeller.bankDetails?.holderName || currentSeller.businessName || currentSeller.tradeName || ''
    });
    setIsEditBankModalOpen(true);
  };

  const handleSaveBankDetails = async (e) => {
    e.preventDefault();
    if (!bankFormData.accountNumber || !bankFormData.ifsc || !bankFormData.bankName || !bankFormData.holderName) {
      showToast('Please fill in all bank details', 'error');
      return;
    }
    await handleUpdateSellerBankDetails(currentSeller.sellerId, bankFormData);
    setIsEditBankModalOpen(false);
  };

  // Filters & Search
  const [productSearch, setProductSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderViewMode, setOrderViewMode] = useState('table'); // 'table' | 'cards'
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');

  const [newTitle, setNewTitle] = useState('');
  const [newBrand, setNewBrand] = useState(currentSeller?.tradeName || 'My Brand');
  const [newCategory, setNewCategory] = useState('fashion');
  const [newPrice, setNewPrice] = useState('');
  const [newMrp, setNewMrp] = useState('');
  const [newStock, setNewStock] = useState('45');
  const [newImages, setNewImages] = useState([]);
  const [primaryImageIndex, setPrimaryImageIndex] = useState(0);
  const [newVideo, setNewVideo] = useState('');
  const [newDescription, setNewDescription] = useState('Directly fulfilled from our authorized brand warehouse with original brand warranty.');
  const [newIsNewArrival, setNewIsNewArrival] = useState(true);
  const [newArrivalDuration, setNewArrivalDuration] = useState('30_days');
  const [newArrivalExpiresAt, setNewArrivalExpiresAt] = useState('');
  const [selectedSizes, setSelectedSizes] = useState(['M', 'L', 'XL']);
  const [sizeStocks, setSizeStocks] = useState({ 'M': 15, 'L': 20, 'XL': 10 });
  const [variantStocks, setVariantStocks] = useState({
    'Black_M': 15, 'Black_L': 20, 'Black_XL': 10,
    'Navy Blue_M': 10, 'Navy Blue_L': 15, 'Navy Blue_XL': 5,
    'White_M': 0, 'White_L': 10, 'White_XL': 5
  });
  const [customSizeInput, setCustomSizeInput] = useState('');
  const [selectedColors, setSelectedColors] = useState(['Black', 'Navy Blue', 'White']);
  const [customColorInput, setCustomColorInput] = useState('');
  const [pickerColor, setPickerColor] = useState('#2563eb');

  // Category-wise Dynamic Product Specifications State
  const [newSpecs, setNewSpecs] = useState({});
  const handleSpecChange = (key, val) => setNewSpecs(prev => ({ ...prev, [key]: val }));

  // Edit Product Size & Variant & Images & Color State
  const [editSizes, setEditSizes] = useState([]);
  const [editSizeStocks, setEditSizeStocks] = useState({});
  const [editVariantStocks, setEditVariantStocks] = useState({});
  const [editCustomSizeInput, setEditCustomSizeInput] = useState('');
  const [editColors, setEditColors] = useState([]);
  const [editCustomColorInput, setEditCustomColorInput] = useState('');
  const [editPickerColor, setEditPickerColor] = useState('#2563eb');
  const [editImages, setEditImages] = useState([]);
  const [editPrimaryIndex, setEditPrimaryIndex] = useState(0);
  const [editVideo, setEditVideo] = useState('');

  const handleOpenEditProduct = (p) => {
    setEditingProduct({ 
      ...p,
      isNewArrival: p.isNewArrival !== undefined ? p.isNewArrival : true,
      newArrivalDuration: p.newArrivalDuration || '30_days',
      newArrivalExpiresAt: p.newArrivalExpiresAt ? (typeof p.newArrivalExpiresAt === 'string' ? p.newArrivalExpiresAt.slice(0, 10) : new Date(p.newArrivalExpiresAt).toISOString().slice(0, 10)) : ''
    });
    setEditVideo(p.video || p.videoUrl || (p.videos && p.videos[0]) || '');
    // Initialize gallery and primary image
    let imgs = [];
    if (p.images && Array.isArray(p.images) && p.images.length > 0) {
      imgs = [...p.images];
    } else if (p.thumbnail) {
      imgs = [p.thumbnail];
    }
    if (p.thumbnail && !imgs.includes(p.thumbnail)) {
      imgs.unshift(p.thumbnail);
    }
    const safeImgs = imgs.length > 0 ? imgs : ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80'];
    setEditImages(safeImgs);
    const primIdx = p.thumbnail ? safeImgs.indexOf(p.thumbnail) : 0;
    setEditPrimaryIndex(primIdx >= 0 ? primIdx : 0);

    const cols = Array.isArray(p.colors) && p.colors.length > 0
      ? p.colors
      : (p.color ? [p.color] : []);
    setEditColors(cols);

    const vStocks = {};
    const stocks = {};
    if (p.variants && p.variants.length > 0) {
      const sizes = [...new Set(p.variants.map(v => v.size || v.title).filter(Boolean))];
      p.variants.forEach(v => {
        const sz = v.size || v.title || 'Standard';
        const col = v.color || cols[0] || 'Standard';
        const qty = v.stock !== undefined ? Number(v.stock) : 10;
        vStocks[`${col}_${sz}`] = qty;
        stocks[sz] = (stocks[sz] || 0) + qty;
      });
      setEditSizes(sizes.length > 0 ? sizes : ['Standard']);
      setEditSizeStocks(stocks);
      setEditVariantStocks(vStocks);
    } else {
      const defaultSizes = p.category === 'footwear' 
        ? ['UK 7', 'UK 8', 'UK 9', 'UK 10'] 
        : (p.category === 'electronics' ? ['128 GB', '256 GB'] : ['M', 'L', 'XL']);
      const perSize = Math.max(1, Math.floor((Number(p.stock) || 15) / defaultSizes.length));
      defaultSizes.forEach(s => {
        stocks[s] = perSize;
        cols.forEach(c => {
          vStocks[`${c}_${s}`] = perSize;
        });
      });
      setEditSizes(defaultSizes);
      setEditSizeStocks(stocks);
      setEditVariantStocks(vStocks);
    }
  };

  const handleToggleEditColor = (col) => {
    if (editColors.includes(col)) {
      setEditColors(prev => prev.filter(c => c !== col));
    } else {
      setEditColors(prev => [...prev, col]);
    }
  };

  const handleAddEditCustomColor = () => {
    const trimmed = (editCustomColorInput || '').trim();
    if (trimmed && !editColors.includes(trimmed)) {
      setEditColors(prev => [...prev, trimmed]);
      setEditCustomColorInput('');
    }
  };

  const handleToggleColor = (col) => {
    if (selectedColors.includes(col)) {
      setSelectedColors(prev => prev.filter(c => c !== col));
    } else {
      setSelectedColors(prev => [...prev, col]);
    }
  };

  const handleAddCustomColor = () => {
    const trimmed = (customColorInput || '').trim();
    if (trimmed && !selectedColors.includes(trimmed)) {
      setSelectedColors(prev => [...prev, trimmed]);
      setCustomColorInput('');
    }
  };

  const handleToggleEditSize = (sz) => {
    if (editSizes.includes(sz)) {
      setEditSizes(prev => prev.filter(s => s !== sz));
    } else {
      setEditSizes(prev => [...prev, sz]);
      setEditSizeStocks(prev => ({
        ...prev,
        [sz]: prev[sz] !== undefined ? prev[sz] : 10
      }));
    }
  };

  const handleAddEditCustomSize = () => {
    const trimmed = editCustomSizeInput.trim();
    if (trimmed && !editSizes.includes(trimmed)) {
      setEditSizes(prev => [...prev, trimmed]);
      setEditSizeStocks(prev => ({ ...prev, [trimmed]: 10 }));
      setEditCustomSizeInput('');
    }
  };

  const handleToggleSize = (sz) => {
    if (selectedSizes.includes(sz)) {
      setSelectedSizes(prev => prev.filter(s => s !== sz));
    } else {
      setSelectedSizes(prev => [...prev, sz]);
      setSizeStocks(prev => ({
        ...prev,
        [sz]: prev[sz] !== undefined ? prev[sz] : 10
      }));
    }
  };

  const handleAddCustomSize = () => {
    const trimmed = customSizeInput.trim();
    if (trimmed && !selectedSizes.includes(trimmed)) {
      setSelectedSizes(prev => [...prev, trimmed]);
      setSizeStocks(prev => ({ ...prev, [trimmed]: 10 }));
      setCustomSizeInput('');
    }
  };

  // Form: Add Coupon (locked to currentSeller)
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState('FLAT');
  const [couponValue, setCouponValue] = useState('');
  const [couponMinOrder, setCouponMinOrder] = useState('999');
  const [couponDesc, setCouponDesc] = useState('');

  // Exact stock inputs
  const [exactStockInputs, setExactStockInputs] = useState({});

  // ISOLATED DATA: Strictly only this seller's products!
  const myProducts = products.filter(p => 
    p.sellerId === currentSeller.sellerId || 
    p.sellerName?.toLowerCase() === currentSeller.tradeName?.toLowerCase()
  );

  // ISOLATED DATA: Strictly only this seller's sub-orders!
  const myOrderPackages = [];
  orders.forEach(order => {
    if (order.sellerOrders && Array.isArray(order.sellerOrders)) {
      order.sellerOrders.forEach(so => {
        if (so.sellerId === currentSeller.sellerId || so.sellerName?.toLowerCase() === currentSeller.tradeName?.toLowerCase()) {
          const mOrderNum = order.orderNumber || so.orderNumber || (so.sellerOrderId ? so.sellerOrderId.replace(/-S\d+$/, '') : 'ORD');
          myOrderPackages.push({
            ...so,
            orderNumber: mOrderNum,
            customer: so.customer || order.customer || { name: 'Customer Guest', email: 'N/A', phone: 'N/A' },
            shippingAddress: so.shippingAddress || order.shippingAddress || { street: 'Delivery Destination', city: 'Mumbai', pincode: '400001', state: 'Gujarat', country: 'India' },
            paymentStatus: so.paymentStatus || order.paymentStatus || 'PAID',
            paymentMethod: so.paymentMethod || order.paymentMethod || 'Razorpay',
            createdAt: so.createdAt || order.createdAt || new Date().toISOString(),
            items: so.items || []
          });
        }
      });
    } else if (order.sellerId === currentSeller.sellerId || order.sellerName?.toLowerCase() === currentSeller.tradeName?.toLowerCase()) {
      const mOrderNum = order.orderNumber || (order.sellerOrderId ? order.sellerOrderId.replace(/-S\d+$/, '') : 'ORD');
      myOrderPackages.push({
        ...order,
        orderNumber: mOrderNum,
        customer: order.customer || { name: 'Customer Guest', email: 'N/A', phone: 'N/A' },
        shippingAddress: order.shippingAddress || { street: 'Delivery Destination', city: 'Mumbai', pincode: '400001', state: 'Gujarat', country: 'India' },
        paymentStatus: order.paymentStatus || 'PAID',
        paymentMethod: order.paymentMethod || 'Razorpay',
        items: order.items || []
      });
    }
  });

  // ISOLATED DATA: Strictly only this seller's coupons!
  const myCoupons = coupons.filter(c => 
    c.sellerId === currentSeller.sellerId || 
    (c.sellerName && c.sellerName.toLowerCase() === currentSeller.tradeName?.toLowerCase())
  );

  // ISOLATED DATA: Strictly only this seller's sponsored campaigns!
  const myCampaigns = advertisements.filter(a => 
    a.sellerId === currentSeller.sellerId || 
    (a.sellerName && a.sellerName.toLowerCase() === currentSeller.tradeName?.toLowerCase())
  );

  const handleCreateCampaignRequest = async (e) => {
    e.preventDefault();
    if (!campaignTitle.trim()) {
      showToast('Please enter a campaign title', 'error');
      return;
    }
    const payload = {
      title: campaignTitle.trim(),
      subtitle: campaignSubtitle.trim(),
      category: campaignCategory,
      image: campaignImageUrl.trim() || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200&q=80',
      startDate: campaignStartDate || null,
      startTime: campaignStartTime || '00:00',
      endDate: campaignEndDate || null,
      endTime: campaignEndTime || '23:59',
      isFlashDeal: Boolean(campaignIsFlashDeal),
      dealDiscountText: campaignDealDiscountText.trim(),
      sellerId: currentSeller.sellerId,
      sellerName: currentSeller.tradeName
    };
    await handleAddAdvertisement(payload);
    setShowAddCampaignModal(false);
    setCampaignTitle('');
    setCampaignSubtitle('');
    setCampaignImageUrl('');
    setCampaignIsFlashDeal(false);
    setCampaignDealDiscountText('');
  };

  // Calculated Metrics for this specific seller
  const commRate = currentSeller?.commissionRate || 10;
  const liveGrossSales = myOrderPackages.reduce((sum, so) => sum + (Number(so.subtotal) || 0), 0);
  const livePlatformCommissionPaid = parseFloat(((liveGrossSales * commRate) / 100).toFixed(2));
  const liveNetEarnings = parseFloat((liveGrossSales - livePlatformCommissionPaid).toFixed(2));

  // Compute complete quarter-wise and annual financials for this seller
  const allQuartersFinancials = useMemo(() => {
    return calculateSellerAllQuartersFinancials(currentSeller, orders, selectedFinancialYear);
  }, [currentSeller, orders, selectedFinancialYear]);

  // Full Year totals from all 4 quarters
  const fyGrossSales = allQuartersFinancials.reduce((sum, q) => sum + (Number(q.grossSales) || 0), 0);
  const fyCommissionCut = allQuartersFinancials.reduce((sum, q) => sum + (Number(q.commissionCut) || 0), 0);
  const fyNetPayout = allQuartersFinancials.reduce((sum, q) => sum + (Number(q.netPayout) || 0), 0);

  // Historical settlements recorded in seller profile
  const settlementHistory = currentSeller?.settlementHistory || [];
  const historyGross = settlementHistory.reduce((sum, h) => sum + (Number(h.grossSales) || 0), 0);
  const historyCommission = settlementHistory.reduce((sum, h) => sum + (Number(h.commissionCut) || 0), 0);
  const historyNet = settlementHistory.reduce((sum, h) => sum + (Number(h.netPayout) || 0), 0);
  const settledQuartersCount = settlementHistory.filter(h => h.status === 'TRANSFERRED' || h.status === 'PAID').length;

  // True Cumulative Lifetime / Full Year Totals (includes past quarter settlements: Q2, Q3, Q4)
  const grossSales = Math.max(fyGrossSales, historyGross, liveGrossSales);
  const platformCommissionPaid = Math.max(fyCommissionCut, historyCommission, livePlatformCommissionPaid);
  const netEarnings = Math.max(fyNetPayout, historyNet, liveNetEarnings);

  const isProductOutOfStock = (p) => {
    if (Number(p.stock) === 0) return true;
    if (p.variants && p.variants.length > 0) {
      return p.variants.some(v => Number(v.stock) === 0);
    }
    return false;
  };

  const isProductLowStock = (p) => {
    if (Number(p.stock) > 0 && Number(p.stock) <= 5) return true;
    if (p.variants && p.variants.length > 0) {
      return p.variants.some(v => Number(v.stock) > 0 && Number(v.stock) <= 5);
    }
    return false;
  };

  const lowStockCount = myProducts.filter(p => isProductLowStock(p)).length;
  const outOfStockCount = myProducts.filter(p => isProductOutOfStock(p)).length;
  const pendingOrdersCount = myOrderPackages.filter(so => so.status !== 'DELIVERED').length;

  const handleCreateSellerProduct = (e) => {
    e.preventDefault();
    if (!newTitle || !newPrice || !newMrp) {
      showToast('Please fill title, selling price, and MRP', 'error');
      return;
    }

    const validatedPrice = Number(newPrice) || 0;
    let validatedMrp = Number(newMrp) || 0;
    if (validatedMrp <= validatedPrice) {
      validatedMrp = (validatedMrp > 0 && validatedMrp < validatedPrice)
        ? Math.max(Math.round(validatedPrice * 1.5), validatedPrice + validatedMrp)
        : Math.round(validatedPrice * 1.45);
    }
    const validatedDiscount = Math.round(((validatedMrp - validatedPrice) / validatedMrp) * 100);

    let variants = [];
    if (selectedColors.length > 0 && selectedSizes.length > 0) {
      variants = selectedColors.flatMap(col => 
        selectedSizes.map(sz => {
          const key = `${col}_${sz}`;
          const qty = variantStocks[key] !== undefined 
            ? Number(variantStocks[key]) 
            : (sizeStocks[sz] !== undefined ? Number(sizeStocks[sz]) : 10);
          return {
            sku: `${(newBrand || currentSeller.tradeName || 'PROD').toUpperCase().replace(/[^A-Z0-9]/g, '')}-${col.slice(0,3).toUpperCase().replace(/[^A-Z0-9]/g, '')}-${sz.replace(/[^A-Z0-9]/gi, '')}-${Date.now().toString().slice(-4)}`,
            title: `${newTitle} / ${col} / ${sz}`,
            color: col,
            size: sz,
            price: validatedPrice,
            mrp: validatedMrp,
            stock: qty
          };
        })
      );
    } else if (selectedSizes.length > 0) {
      variants = selectedSizes.map(sz => {
        const qty = sizeStocks[sz] !== undefined ? Number(sizeStocks[sz]) : 10;
        return {
          sku: `${(newBrand || currentSeller.tradeName || 'PROD').toUpperCase().replace(/[^A-Z0-9]/g, '')}-${sz.replace(/[^A-Z0-9]/gi, '')}-${Date.now().toString().slice(-4)}`,
          title: `${newTitle} / ${sz}`,
          color: selectedColors[0] || 'Default',
          size: sz,
          price: validatedPrice,
          mrp: validatedMrp,
          stock: qty
        };
      });
    } else if (selectedColors.length > 0) {
      variants = selectedColors.map(col => {
        const key = `${col}_Standard`;
        const qty = variantStocks[key] !== undefined ? Number(variantStocks[key]) : (Number(newStock) || 10);
        return {
          sku: `${(newBrand || currentSeller.tradeName || 'PROD').toUpperCase().replace(/[^A-Z0-9]/g, '')}-${col.slice(0,3).toUpperCase().replace(/[^A-Z0-9]/g, '')}-STD-${Date.now().toString().slice(-4)}`,
          title: `${newTitle} / ${col}`,
          color: col,
          size: 'Standard',
          price: validatedPrice,
          mrp: validatedMrp,
          stock: qty
        };
      });
    } else {
      variants = [{
        sku: `${(newBrand || currentSeller.tradeName || 'PROD').toUpperCase().replace(/[^A-Z0-9]/g, '')}-STD-${Date.now().toString().slice(-4)}`,
        title: `${newTitle} / Standard`,
        color: 'Default',
        size: 'Standard',
        price: validatedPrice,
        mrp: validatedMrp,
        stock: Number(newStock) || 10
      }];
    }

    const totalCalculatedStock = variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);

    const primaryImg = newImages.length > 0 ? (newImages[primaryImageIndex] || newImages[0]) : '';
    const reorderedImages = newImages.length > 0 
      ? (primaryImg ? [primaryImg, ...newImages.filter(img => img !== primaryImg)] : newImages)
      : [];

    handleAddNewProduct({
      title: newTitle,
      brand: newBrand || currentSeller.tradeName,
      category: newCategory,
      price: validatedPrice,
      mrp: validatedMrp,
      discountPercent: validatedDiscount,
      stock: totalCalculatedStock,
      sizes: selectedSizes,
      colors: selectedColors,
      color: selectedColors[0] || '',
      thumbnail: primaryImg,
      images: reorderedImages,
      video: newVideo,
      videoUrl: newVideo,
      videos: newVideo ? [newVideo] : [],
      sellerName: currentSeller.tradeName,
      sellerId: currentSeller.sellerId,
      description: newDescription,
      specs: newSpecs,
      fabric: newSpecs.fabric || newSpecs.modelSeries || '',
      fit: newSpecs.fit || newSpecs.connectivity || '',
      pattern: newSpecs.pattern || newSpecs.batteryPower || '',
      washCare: newSpecs.washCare || newSpecs.displayAudio || '',
      countryOfOrigin: newSpecs.countryOfOrigin || 'India',
      warranty: newSpecs.warranty || '',
      isNewArrival: newIsNewArrival,
      newArrivalDuration: newArrivalDuration,
      newArrivalExpiresAt: newArrivalDuration === 'custom' && newArrivalExpiresAt ? newArrivalExpiresAt : null,
      variants
    });

    setShowAddProductModal(false);
    setNewTitle('');
    setNewPrice('');
    setNewMrp('');
    setNewSpecs({});
    setNewImages([]);
    setPrimaryImageIndex(0);
    setNewVideo('');
    setNewIsNewArrival(true);
    setNewArrivalDuration('30_days');
    setNewArrivalExpiresAt('');
    showToast(`Product published with ${newCategory} category specifications, ${variants.length} size variants & ${selectedColors.length} color options!`, 'success');
  };

  const handleUpdateSellerProduct = (e) => {
    e.preventDefault();
    if (!editingProduct) return;

    const validatedPrice = Number(editingProduct.price) || 0;
    let validatedMrp = Number(editingProduct.mrp) || 0;
    if (validatedMrp <= validatedPrice) {
      validatedMrp = (validatedMrp > 0 && validatedMrp < validatedPrice)
        ? Math.max(Math.round(validatedPrice * 1.5), validatedPrice + validatedMrp)
        : Math.round(validatedPrice * 1.45);
    }
    const validatedDiscount = Math.round(((validatedMrp - validatedPrice) / validatedMrp) * 100);

    let variants = [];
    if (editColors.length > 0 && editSizes.length > 0) {
      variants = editColors.flatMap(col => 
        editSizes.map(sz => {
          const key = `${col}_${sz}`;
          const qty = editVariantStocks[key] !== undefined 
            ? Number(editVariantStocks[key]) 
            : (editSizeStocks[sz] !== undefined ? Number(editSizeStocks[sz]) : 10);
          return {
            sku: `${(editingProduct.brand || 'PROD').toUpperCase().replace(/[^A-Z0-9]/g, '')}-${col.slice(0,3).toUpperCase().replace(/[^A-Z0-9]/g, '')}-${sz.replace(/[^A-Z0-9]/gi, '')}-${Date.now().toString().slice(-4)}`,
            title: `${editingProduct.title} / ${col} / ${sz}`,
            color: col,
            size: sz,
            price: validatedPrice,
            mrp: validatedMrp,
            stock: qty
          };
        })
      );
    } else if (editSizes.length > 0) {
      variants = editSizes.map(sz => {
        const qty = editSizeStocks[sz] !== undefined ? Number(editSizeStocks[sz]) : 10;
        return {
          sku: `${(editingProduct.brand || 'PROD').toUpperCase().replace(/[^A-Z0-9]/g, '')}-${sz.replace(/[^A-Z0-9]/gi, '')}-${Date.now().toString().slice(-4)}`,
          title: `${editingProduct.title} / ${sz}`,
          color: editColors[0] || 'Default',
          size: sz,
          price: validatedPrice,
          mrp: validatedMrp,
          stock: qty
        };
      });
    } else if (editColors.length > 0) {
      variants = editColors.map(col => {
        const key = `${col}_Standard`;
        const qty = editVariantStocks[key] !== undefined ? Number(editVariantStocks[key]) : (Number(editingProduct.stock) || 10);
        return {
          sku: `${(editingProduct.brand || 'PROD').toUpperCase().replace(/[^A-Z0-9]/g, '')}-${col.slice(0,3).toUpperCase().replace(/[^A-Z0-9]/g, '')}-STD-${Date.now().toString().slice(-4)}`,
          title: `${editingProduct.title} / ${col}`,
          color: col,
          size: 'Standard',
          price: validatedPrice,
          mrp: validatedMrp,
          stock: qty
        };
      });
    } else {
      variants = [{
        sku: `${(editingProduct.brand || 'PROD').toUpperCase().replace(/[^A-Z0-9]/g, '')}-STD-${Date.now().toString().slice(-4)}`,
        title: `${editingProduct.title} / Standard`,
        color: 'Default',
        size: 'Standard',
        price: validatedPrice,
        mrp: validatedMrp,
        stock: Number(editingProduct.stock) || 10
      }];
    }

    const totalStock = variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
    const primaryImg = editImages[editPrimaryIndex] || editImages[0] || editingProduct.thumbnail || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800';
    const reorderedImages = [primaryImg, ...editImages.filter(img => img !== primaryImg)];

    const updated = {
      ...editingProduct,
      price: validatedPrice,
      mrp: validatedMrp,
      discountPercent: validatedDiscount,
      thumbnail: primaryImg,
      images: reorderedImages,
      video: editVideo,
      videoUrl: editVideo,
      videos: editVideo ? [editVideo] : [],
      variants,
      sizes: editSizes,
      colors: editColors,
      color: editColors[0] || '',
      stock: totalStock,
      isNewArrival: editingProduct.isNewArrival !== undefined ? Boolean(editingProduct.isNewArrival) : true,
      newArrivalDuration: editingProduct.newArrivalDuration || '30_days',
      newArrivalExpiresAt: editingProduct.newArrivalDuration === 'custom' && editingProduct.newArrivalExpiresAt ? editingProduct.newArrivalExpiresAt : null
    };

    handleEditProduct(editingProduct.id || editingProduct._id, updated);
    setEditingProduct(null);
    setEditVideo('');
    showToast(`Updated product with MRP ₹${validatedMrp.toLocaleString('en-IN')} & ${validatedDiscount}% OFF saved!`, 'success');
  };

  const handleCreateSellerCoupon = (e) => {
    e.preventDefault();
    if (!couponCode || !couponValue) {
      showToast('Coupon code and discount value required', 'error');
      return;
    }

    handleAddCoupon({
      code: couponCode.trim().toUpperCase(),
      type: couponType,
      value: Number(couponValue),
      minOrder: Number(couponMinOrder) || 0,
      description: couponDesc || `${couponType === 'PERCENT' ? `${couponValue}% OFF` : `₹${couponValue} OFF`} on ${currentSeller.tradeName} items`,
      sellerId: currentSeller.sellerId,
      sellerName: currentSeller.tradeName,
      expiry: '2026-12-31'
    });

    setShowAddCouponModal(false);
    setCouponCode('');
    setCouponValue('');
    setCouponDesc('');
  };

  // Filtered Products for this seller
  const filteredProducts = myProducts.filter(p => {
    if (productSearch.trim()) {
      const q = productSearch.toLowerCase();
      const matchT = p.title?.toLowerCase().includes(q);
      const matchB = p.brand?.toLowerCase().includes(q);
      if (!matchT && !matchB) return false;
    }
    return true;
  });

  // Filtered Inventory
  const filteredInventory = myProducts.filter(p => {
    if (stockFilter === 'out') return isProductOutOfStock(p);
    if (stockFilter === 'low') return isProductLowStock(p);
    if (stockFilter === 'healthy') return !isProductOutOfStock(p) && !isProductLowStock(p);
    return true;
  });

  // =========================================================
  // STRICT SECURITY GATE: CUSTOMER ROLE FORBIDDEN
  // =========================================================
  if (currentUser?.role === 'CUSTOMER') {
    return (
      <div style={{ backgroundColor: '#f8fafc', minHeight: 'calc(100vh - 120px)', padding: '60px 20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{
          maxWidth: '560px',
          width: '100%',
          backgroundColor: '#ffffff',
          borderRadius: '24px',
          border: '1px solid #fee2e2',
          padding: '44px 36px',
          textAlign: 'center',
          boxShadow: '0 20px 40px -15px rgba(239, 68, 68, 0.12)'
        }}>
          <div style={{
            width: '72px',
            height: '72px',
            borderRadius: '50%',
            backgroundColor: '#fee2e2',
            color: '#dc2626',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
            boxShadow: '0 8px 20px rgba(220, 38, 38, 0.2)'
          }}>
            <Lock size={36} />
          </div>

          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            padding: '4px 14px',
            borderRadius: '999px',
            fontSize: '11px',
            fontWeight: '800',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            marginBottom: '14px'
          }}>
            <ShieldCheck size={14} /> Access Restricted • Merchant Only
          </div>

          <h2 style={{ fontSize: '24px', fontWeight: '900', color: '#0f172a', marginBottom: '10px' }}>
            Customer Access Restricted
          </h2>

          <p style={{ fontSize: '14px', color: '#64748b', lineHeight: '1.6', marginBottom: '28px' }}>
            You are currently signed in as customer <strong style={{ color: '#0f172a' }}>{currentUser.name}</strong> ({currentUser.email}). 
            Customer accounts are strictly prohibited from accessing the Seller Portal, managing product inventory, orders, or seller financials.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => setViewMode('customer')}
              style={{
                width: '100%',
                padding: '13px 24px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #ff3e6c 0%, #e11d48 100%)',
                color: '#ffffff',
                border: 'none',
                fontSize: '14px',
                fontWeight: '800',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 4px 16px rgba(255, 62, 108, 0.35)'
              }}
            >
              <ShoppingBag size={18} />
              <span>Return to Shopping Marketplace</span>
            </button>

            <button
              type="button"
              onClick={() => {
                logout();
                setViewMode('customer');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#64748b',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer',
                padding: '6px 12px',
                textDecoration: 'underline'
              }}
            >
              Sign out to login with authorized Seller account
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // SELLER PORTAL AUTHENTICATION GATE (For Guests)
  // =========================================================
  if (currentUser?.role !== 'SELLER') {
    return (
      <div style={{ backgroundColor: '#f8fafc', minHeight: 'calc(100vh - 120px)', padding: '40px 0 80px 0' }}>
        <div className="container" style={{ maxWidth: '640px' }}>
          
          {/* Top Gate Banner */}
          <div style={{
            backgroundColor: '#0f172a',
            color: '#ffffff',
            borderRadius: '24px 24px 0 0',
            padding: '32px 36px',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                gap: '6px', 
                backgroundColor: 'rgba(34, 197, 94, 0.15)', 
                border: '1px solid rgba(34, 197, 94, 0.3)', 
                color: '#4ade80', 
                padding: '4px 12px', 
                borderRadius: '999px', 
                fontSize: '11px', 
                fontWeight: '800', 
                marginBottom: '12px' 
              }}>
                <ShieldCheck size={14} /> AUTHORIZED MERCHANT ACCESS ONLY
              </div>
              <h2 style={{ fontSize: '24px', fontWeight: '900', letterSpacing: '-0.5px', marginBottom: '8px' }}>
                Nexus Marketplace • Merchant Sign In
              </h2>
              <p style={{ fontSize: '13px', color: '#94a3b8', lineHeight: '1.5' }}>
                Please sign in with your verified merchant credentials. Customers must use the marketplace shopping view.
              </p>
            </div>
          </div>

          {/* Form Card */}
          <div style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderTop: 'none',
            borderRadius: '0 0 24px 24px',
            padding: '32px 36px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.04)'
          }}>

            {/* Manual Login Form */}
            <div style={{
              borderTop: '1px solid #e2e8f0',
              paddingTop: '24px'
            }}>
              <div style={{ fontSize: '12px', fontWeight: '800', color: '#475569', textTransform: 'uppercase', marginBottom: '14px' }}>
                Or Sign In with Merchant Credentials:
              </div>

              <form onSubmit={handlePortalLoginSubmit}>
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr auto', gap: '12px', alignItems: 'flex-end' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                      Seller Email or Merchant ID
                    </label>
                    <input
                      type="text"
                      required
                      value={sellerEmailInput}
                      onChange={(e) => setSellerEmailInput(e.target.value)}
                      placeholder="seller@apexretail.in or sel_apex"
                      style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                      Password
                    </label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <input
                        type={showLoginPassword ? 'text' : 'password'}
                        required
                        value={sellerPassInput}
                        onChange={(e) => setSellerPassInput(e.target.value)}
                        placeholder="Enter password"
                        style={{
                          width: '100%',
                          padding: '10px 38px 10px 14px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '13px',
                          letterSpacing: !showLoginPassword ? '1px' : 'normal'
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        style={{
                          position: 'absolute',
                          right: '8px',
                          background: 'none',
                          border: 'none',
                          color: '#64748b',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '4px'
                        }}
                        title={showLoginPassword ? 'Hide Password' : 'Show Password'}
                      >
                        {showLoginPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn-primary"
                    style={{ padding: '10px 20px', fontSize: '13px', height: '42px' }}
                  >
                    <span>Log In to Hub</span>
                    <ArrowRight size={14} />
                  </button>
                </div>

                <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(sellerEmailInput);
                      setResetPhone('');
                      setResetNewPass('');
                      setResetError('');
                      setResetSuccess('');
                      setShowPasswordModal(true);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#2563eb',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: 0
                    }}
                  >
                    <span>🔑 Forgot or Need to Set Custom Password?</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Global Quick Links */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '30px', paddingTop: '20px', borderTop: '1px solid #f1f5f9', flexWrap: 'wrap', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setViewMode('customer')}
                className="btn-secondary"
                style={{ fontSize: '12px' }}
              >
                🛍️ Return to Customer Marketplace
              </button>

              {currentUser?.role === 'ADMIN' && (
                <button
                  type="button"
                  onClick={() => setViewMode('admin')}
                  style={{
                    fontSize: '12px',
                    fontWeight: '700',
                    color: '#be185d',
                    backgroundColor: '#fdf2f8',
                    border: '1px solid #fbcfe8',
                    borderRadius: '8px',
                    padding: '8px 14px',
                    cursor: 'pointer'
                  }}
                >
                  🛡️ Super Admin Hub
                </button>
              )}
            </div>

          </div>

        </div>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: '#f8fafc', minHeight: 'calc(100vh - 120px)', padding: '24px 0 70px 0' }}>
      <div className="container">

        {/* Top Seller Bar & Store Identity */}
        <div style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          padding: '20px 24px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '24px'
        }}>
          {/* Store Info */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 16px rgba(37,99,235,0.25)'
            }}>
              <Store size={28} />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h2 style={{ fontSize: '22px', fontWeight: '900', color: '#0f172a', letterSpacing: '-0.5px' }}>
                  {currentSeller.tradeName}
                </h2>
                <span className="badge-tag" style={{ backgroundColor: '#ecfdf5', color: '#059669', fontSize: '11px', fontWeight: '800' }}>
                  <ShieldCheck size={13} /> VERIFIED SELLER
                </span>
              </div>

              <div style={{ fontSize: '12px', color: '#64748b', display: 'flex', gap: '14px', flexWrap: 'wrap', marginTop: '2px' }}>
                <span>Merchant ID: <code style={{ fontWeight: '700', color: '#2563eb' }}>{currentSeller.sellerId}</code></span>
                <span>GSTIN: <strong>{currentSeller.gstin || '27AAAPL1234E1Z1'}</strong></span>
                <span>Platform Comm: <strong>{currentSeller.commissionRate || 10}%</strong></span>
              </div>
            </div>
          </div>

          {/* Private Store Badge & Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#f1f5f9',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              padding: '7px 12px',
              fontSize: '12px',
              fontWeight: '800',
              color: '#0f172a'
            }}>
              <Lock size={13} style={{ color: '#059669' }} />
              <span>Private Store: <strong>{currentSeller.tradeName}</strong></span>
            </div>

            <button
              onClick={() => {
                setNewImages([]);
                setPrimaryImageIndex(0);
                setNewVideo('');
                setShowAddProductModal(true);
              }}
              className="btn-primary"
              style={{ padding: '8px 16px', fontSize: '12px' }}
            >
              <PlusCircle size={15} />
              <span>+ Add My Product</span>
            </button>

            <button
              onClick={() => {
                setResetEmail(currentSeller?.email || currentUser?.email || '');
                setResetPhone(currentSeller?.phone || currentUser?.phone || '');
                setResetNewPass('');
                setResetError('');
                setResetSuccess('');
                setShowPasswordModal(true);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#475569',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              <Lock size={14} style={{ color: '#2563eb' }} />
              <span>Change Password</span>
            </button>

            <button
              onClick={() => {
                logout();
                setViewMode('customer');
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#dc2626',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              <LogOut size={14} />
              <span>Sign Out ({currentSeller.tradeName})</span>
            </button>

            <button
              onClick={() => setViewMode('customer')}
              className="btn-secondary"
              style={{ padding: '8px 14px', fontSize: '12px' }}
            >
              <span>🛍️ Customer Store</span>
            </button>
          </div>
        </div>

        {/* Executive KPI Cards (Strictly for this Seller) */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '14px',
          marginBottom: '24px'
        }}>
          {/* Card 1: My Gross Sales */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '16px 18px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>
              <span>Gross Sales (કુલ વેચાણ)</span>
              <DollarSign size={16} style={{ color: '#10b981' }} />
            </div>
            <div style={{ fontSize: '22px', fontWeight: '900', color: '#0f172a', marginTop: '6px' }}>
              ₹{grossSales.toLocaleString('en-IN')}
            </div>
            <div style={{ fontSize: '11px', color: '#10b981', fontWeight: '700', marginTop: '4px' }}>
              {settledQuartersCount > 0 ? `✓ ${settledQuartersCount} Quarters Settled (Q2, Q3, Q4) • FY ${selectedFinancialYear}` : `From ${myOrderPackages.length} package orders`}
            </div>
          </div>

          {/* Card 2: Net Seller Earnings */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '16px 18px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>
              <span>Net Earnings (ચોખ્ખી કમાણી)</span>
              <TrendingUp size={16} style={{ color: '#2563eb' }} />
            </div>
            <div style={{ fontSize: '22px', fontWeight: '900', color: '#2563eb', marginTop: '6px' }}>
              ₹{netEarnings.toLocaleString('en-IN')}
            </div>
            <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
              Bank Transferred after {commRate}% fee (-₹{platformCommissionPaid.toLocaleString('en-IN')})
            </div>
          </div>

          {/* Card 3: My Catalog Products */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '16px 18px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>
              <span>My Catalog Products</span>
              <Package size={16} style={{ color: '#ff3e6c' }} />
            </div>
            <div style={{ fontSize: '22px', fontWeight: '900', color: '#0f172a', marginTop: '6px' }}>
              {myProducts.length} Items Listed
            </div>
            <div style={{ fontSize: '11px', color: '#ff3e6c', fontWeight: '600', marginTop: '4px' }}>
              Active on customer catalog
            </div>
          </div>

          {/* Card 4: Orders to Ship */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '16px 18px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>
              <span>Pending Fulfillment</span>
              <Truck size={16} style={{ color: '#f59e0b' }} />
            </div>
            <div style={{ fontSize: '22px', fontWeight: '900', color: pendingOrdersCount > 0 ? '#ea580c' : '#059669', marginTop: '6px' }}>
              {pendingOrdersCount} Packages
            </div>
            <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
              Awaiting dispatch/delivery
            </div>
          </div>

          {/* Card 5: Inventory Health */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '16px 18px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>
              <span>Stock Status</span>
              <AlertTriangle size={16} style={{ color: (lowStockCount + outOfStockCount) > 0 ? '#ef4444' : '#10b981' }} />
            </div>
            <div style={{ fontSize: '22px', fontWeight: '900', color: (lowStockCount + outOfStockCount) > 0 ? '#ef4444' : '#10b981', marginTop: '6px' }}>
              {lowStockCount + outOfStockCount} Low / Out
            </div>
            <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
              {lowStockCount} low stock • {outOfStockCount} zero stock
            </div>
          </div>
        </div>

        {/* Seller Navigation Tabs */}
        <div style={{
          display: 'flex',
          gap: '4px',
          borderBottom: '2px solid #e2e8f0',
          marginBottom: '20px',
          overflowX: 'auto',
          paddingBottom: '2px'
        }}>
          {[
            { id: 'products', label: '📦 My Catalog Products', count: myProducts.length },
            { id: 'inventory', label: '📊 My Stock Balances', count: lowStockCount + outOfStockCount },
            { id: 'orders', label: '📑 My Shipments & Orders', count: myOrderPackages.length },
            { id: 'coupons', label: '🎟️ My Store Coupons', count: myCoupons.length },
            { id: 'campaigns', label: '📢 Sponsored Campaigns', count: myCampaigns.length },
            { id: 'finances', label: '💰 Settlements & Payouts', count: 'Active' }
          ].map(tab => {
            const isSel = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '12px 18px',
                  fontSize: '13px',
                  fontWeight: isSel ? '800' : '600',
                  color: isSel ? '#0f172a' : '#64748b',
                  borderBottom: isSel ? '3px solid #2563eb' : '3px solid transparent',
                  backgroundColor: isSel ? '#ffffff' : 'transparent',
                  borderRadius: '10px 10px 0 0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s'
                }}
              >
                <span>{tab.label}</span>
                <span style={{
                  backgroundColor: isSel ? '#2563eb' : '#e2e8f0',
                  color: isSel ? '#ffffff' : '#475569',
                  fontSize: '11px',
                  padding: '2px 7px',
                  borderRadius: '999px',
                  fontWeight: '800'
                }}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* ========================================================= */}
        {/* TAB 1: SELLER'S OWN PRODUCTS                              */}
        {/* ========================================================= */}
        {activeTab === 'products' && (
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            overflow: 'hidden'
          }}>
            {/* Header / Search Controls */}
            <div style={{
              padding: '16px 20px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#f8fafc',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, maxWidth: '360px' }}>
                <Search size={16} style={{ color: '#94a3b8' }} />
                <input
                  type="text"
                  placeholder={`Search in ${currentSeller.tradeName} products...`}
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  style={{ border: 'none', outline: 'none', fontSize: '13px', width: '100%', backgroundColor: 'transparent' }}
                />
              </div>

              <button
                onClick={() => {
                  setNewImages([]);
                  setPrimaryImageIndex(0);
                  setNewVideo('');
                  setShowAddProductModal(true);
                }}
                className="btn-primary"
                style={{ padding: '8px 18px', fontSize: '12px' }}
              >
                <PlusCircle size={15} />
                <span>+ List New Product</span>
              </button>

              {myProducts.length > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    if (window.confirm(`⚠️ DELETE ALL ${myProducts.length} products from the catalog?\n\nThis action cannot be undone. All products will be permanently removed from MongoDB.`)) {
                      await handleDeleteAllProducts();
                    }
                  }}
                  style={{
                    padding: '8px 16px',
                    fontSize: '12px',
                    fontWeight: '700',
                    borderRadius: '8px',
                    border: '1.5px solid #ef4444',
                    backgroundColor: '#fff5f5',
                    color: '#ef4444',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}
                >
                  <Trash2 size={14} /> Delete All Products
                </button>
              )}
            </div>

            {/* Store Catalog Isolation Notice */}
            <div style={{
              backgroundColor: '#eff6ff',
              borderBottom: '1px solid #bfdbfe',
              padding: '10px 20px',
              fontSize: '12px',
              color: '#1e40af',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <ShieldCheck size={16} style={{ color: '#2563eb', flexShrink: 0 }} />
              <span>
                <strong>Private Catalog:</strong> You are viewing products owned exclusively by <strong>{currentSeller.tradeName}</strong>. 
                Other sellers' products are strictly hidden from your portal. You can only view, add, edit, or adjust stock for your own inventory.
              </span>
            </div>

            {/* Products Table */}
            {filteredProducts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
                <Package size={48} style={{ margin: '0 auto 12px auto', opacity: 0.4 }} />
                <h4 style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a' }}>No products listed yet</h4>
                <p style={{ fontSize: '13px', marginTop: '4px' }}>
                  Click "+ List New Product" to add your first product to {currentSeller.tradeName}.
                </p>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#ffffff', borderBottom: '2px solid #e2e8f0', color: '#64748b', fontSize: '11px', textTransform: 'uppercase' }}>
                    <th style={{ padding: '14px 20px' }}>Product</th>
                    <th style={{ padding: '14px 16px' }}>Category</th>
                    <th style={{ padding: '14px 16px' }}>Price & MRP</th>
                    <th style={{ padding: '14px 16px' }}>Stock</th>
                    <th style={{ padding: '14px 20px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map(p => {
                    const isOut = p.stock === 0;
                    const isLow = p.stock > 0 && p.stock <= 5;
                    return (
                      <tr key={p.id || p._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <img 
                            src={p.thumbnail || (p.images && p.images[0]) || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=120'} 
                            alt="" 
                            style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover', border: '1px solid #e2e8f0' }} 
                          />
                          <div>
                            <div style={{ fontWeight: '800', color: '#0f172a', maxWidth: '320px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {p.title}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                              <span style={{ fontSize: '11px', color: '#2563eb', fontWeight: '800' }}>
                                {p.brand}
                              </span>
                              {(p.video || p.videoUrl || (p.videos && p.videos.length > 0)) && (
                                <span style={{ fontSize: '10px', background: '#fdf2f8', color: '#db2777', border: '1px solid #fbcfe8', padding: '1px 6px', borderRadius: '4px', fontWeight: '700' }}>
                                  🎬 Video
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: '14px 16px' }}>
                          <span className="badge-tag" style={{ textTransform: 'capitalize' }}>
                            {p.category}
                          </span>
                        </td>

                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ fontWeight: '800', color: '#0f172a' }}>
                            ₹{Number(p.price).toLocaleString('en-IN')}
                          </div>
                          <div style={{ fontSize: '11px', color: '#94a3b8', textDecoration: 'line-through' }}>
                            ₹{Number(p.mrp || p.price * 1.3).toLocaleString('en-IN')}
                          </div>
                        </td>

                        <td style={{ padding: '14px 16px', minWidth: '220px' }}>
                          <div style={{ marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{
                              fontWeight: '800',
                              fontSize: '11.5px',
                              color: isOut ? '#b91c1c' : (isLow ? '#c2410c' : '#047857'),
                              backgroundColor: isOut ? '#fee2e2' : (isLow ? '#ffedd5' : '#dcfce7'),
                              padding: '2px 8px',
                              borderRadius: '6px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}>
                              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: isOut ? '#dc2626' : (isLow ? '#ea580c' : '#10b981') }} />
                              {isOut ? 'Out of Stock' : `${p.stock} Total Units`}
                            </span>
                          </div>

                          {/* Color & Variant Stock Breakdown */}
                          {(() => {
                            const rawColors = (p.colors && p.colors.length > 0)
                              ? p.colors
                              : (p.color ? [p.color] : Array.from(new Set((p.variants || []).map(v => v.color).filter(Boolean))));
                            const distinctColors = rawColors.filter(c => c && c.toLowerCase() !== 'default');

                            if (distinctColors.length > 0) {
                              return (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
                                  {distinctColors.map((colName, cIdx) => {
                                    const colHex = getColorHex(colName);
                                    const colVariants = (p.variants || []).filter(v => (v.color || '').toLowerCase() === colName.toLowerCase());
                                    const colTotalStock = colVariants.length > 0
                                      ? colVariants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0)
                                      : (distinctColors.length === 1 ? (Number(p.stock) || 0) : 0);
                                    const isColOut = colTotalStock === 0;

                                    return (
                                      <div 
                                        key={cIdx} 
                                        style={{ 
                                          backgroundColor: isColOut ? '#fef2f2' : '#f8fafc',
                                          border: isColOut ? '1px dashed #fca5a5' : '1px solid #e2e8f0',
                                          borderRadius: '6px',
                                          padding: '3px 7px',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'space-between',
                                          gap: '6px',
                                          maxWidth: '260px'
                                        }}
                                      >
                                        {/* Color Dot & Name */}
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', overflow: 'hidden' }}>
                                          <span style={{
                                            width: '9px',
                                            height: '9px',
                                            borderRadius: '50%',
                                            backgroundColor: colHex,
                                            border: isLightColor(colHex) ? '1px solid #94a3b8' : '1px solid rgba(0,0,0,0.15)',
                                            flexShrink: 0
                                          }} />
                                          <span style={{ 
                                            fontSize: '11px', 
                                            fontWeight: '700', 
                                            color: isColOut ? '#991b1b' : '#1e293b',
                                            whiteSpace: 'nowrap',
                                            textDecoration: isColOut ? 'line-through' : 'none'
                                          }}>
                                            {colName}
                                          </span>
                                        </div>

                                        {/* Stock count / sizes breakdown */}
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '3px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                          {isColOut ? (
                                            <span style={{ fontSize: '9.5px', color: '#dc2626', fontWeight: '800' }}>
                                              0 (Out)
                                            </span>
                                          ) : colVariants.length > 1 ? (
                                            colVariants.map((v, vIdx) => {
                                              const vQ = Number(v.stock) || 0;
                                              return (
                                                <span 
                                                  key={vIdx}
                                                  style={{
                                                    fontSize: '9.5px',
                                                    fontWeight: '700',
                                                    backgroundColor: vQ === 0 ? '#fee2e2' : '#e0f2fe',
                                                    color: vQ === 0 ? '#dc2626' : '#0369a1',
                                                    padding: '1px 4px',
                                                    borderRadius: '3px',
                                                    textDecoration: vQ === 0 ? 'line-through' : 'none'
                                                  }}
                                                  title={`${colName} - Size ${v.size || v.title}: ${vQ} units`}
                                                >
                                                  {v.size || 'Std'}:{vQ}
                                                </span>
                                              );
                                            })
                                          ) : (
                                            <span style={{
                                              fontSize: '10.5px',
                                              fontWeight: '800',
                                              color: colTotalStock <= 3 ? '#ea580c' : '#059669'
                                            }}>
                                              {colTotalStock} avail
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              );
                            }

                            if (p.variants && p.variants.length > 0) {
                              return (
                                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', maxWidth: '240px' }}>
                                  {p.variants.map((v, vIdx) => {
                                    const vQty = Number(v.stock) || 0;
                                    const isVZero = vQty === 0;
                                    return (
                                      <span
                                        key={vIdx}
                                        style={{
                                          fontSize: '10px',
                                          fontWeight: '700',
                                          padding: '2px 5px',
                                          borderRadius: '4px',
                                          backgroundColor: isVZero ? '#fee2e2' : (vQty <= 3 ? '#ffedd5' : '#f1f5f9'),
                                          color: isVZero ? '#dc2626' : (vQty <= 3 ? '#c2410c' : '#334155'),
                                          border: isVZero ? '1px solid #fecaca' : '1px solid #e2e8f0',
                                          textDecoration: isVZero ? 'line-through' : 'none'
                                        }}
                                        title={`Size ${v.size || v.title}: ${vQty} in stock`}
                                      >
                                        {v.size || v.title}: <strong>{vQty}</strong>
                                      </span>
                                    );
                                  })}
                                </div>
                              );
                            }

                            return null;
                          })()}
                        </td>

                        <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '6px' }}>
                            <button
                              onClick={() => handleOpenEditProduct(p)}
                              style={{
                                padding: '6px 10px',
                                borderRadius: '6px',
                                backgroundColor: '#f1f5f9',
                                color: '#334155',
                                fontSize: '12px',
                                fontWeight: '700',
                                border: '1px solid #cbd5e1',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <Edit3 size={13} />
                              <span>Edit</span>
                            </button>

                            <button
                              onClick={() => handleRestockProduct(p.id || p._id, 10)}
                              style={{
                                padding: '6px 10px',
                                borderRadius: '6px',
                                backgroundColor: '#eff6ff',
                                color: '#2563eb',
                                fontSize: '12px',
                                fontWeight: '700',
                                border: '1px solid #bfdbfe',
                                cursor: 'pointer'
                              }}
                            >
                              +10 Stock
                            </button>

                            <button
                              onClick={() => {
                                if (window.confirm(`Delete "${p.title}" from your store catalog?`)) {
                                  handleDeleteProduct(p.id || p._id);
                                }
                              }}
                              style={{
                                padding: '6px 8px',
                                borderRadius: '6px',
                                color: '#ef4444',
                                backgroundColor: '#fef2f2',
                                border: '1px solid #fecaca',
                                cursor: 'pointer'
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: SELLER'S OWN STOCK & INVENTORY MATRIX              */}
        {/* ========================================================= */}
        {activeTab === 'inventory' && (
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            padding: '24px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a' }}>
                  {currentSeller.tradeName} Stock Balances & Warehouse Restocking
                </h3>
                <div style={{ fontSize: '12px', color: '#64748b' }}>
                  Update stock availability for your products across the marketplace
                </div>
              </div>

              {/* Status Filter */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {[
                  { id: 'all', label: `All Items (${myProducts.length})` },
                  { id: 'low', label: `⚠️ Low Stock (${lowStockCount})` },
                  { id: 'out', label: `🚫 Out of Stock (${outOfStockCount})` },
                  { id: 'healthy', label: `✅ Healthy (${myProducts.filter(p => !isProductOutOfStock(p) && !isProductLowStock(p)).length})` }
                ].map(flt => (
                  <button
                    key={flt.id}
                    onClick={() => setStockFilter(flt.id)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      border: stockFilter === flt.id ? '2px solid #2563eb' : '1px solid #cbd5e1',
                      backgroundColor: stockFilter === flt.id ? '#2563eb' : '#ffffff',
                      color: stockFilter === flt.id ? '#ffffff' : '#475569'
                    }}
                  >
                    {flt.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
              {filteredInventory.map(p => {
                const isOut = p.stock === 0;
                const isLow = p.stock > 0 && p.stock <= 5;
                const pId = p.id || p._id;
                const exactVal = exactStockInputs[pId] !== undefined ? exactStockInputs[pId] : p.stock;

                return (
                  <div
                    key={pId}
                    style={{
                      border: isOut ? '2px solid #fecaca' : (isLow ? '2px solid #fed7aa' : '1px solid #e2e8f0'),
                      backgroundColor: isOut ? '#fff5f5' : (isLow ? '#fffaf5' : '#ffffff'),
                      borderRadius: '14px',
                      padding: '16px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', gap: '12px', marginBottom: '14px' }}>
                        <img 
                          src={p.thumbnail || (p.images && p.images[0]) || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=120'} 
                          alt="" 
                          style={{ width: '56px', height: '56px', borderRadius: '10px', objectFit: 'cover', border: '1px solid #e2e8f0' }} 
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '11px', color: '#2563eb', fontWeight: '800' }}>
                              {p.brand}
                            </span>
                            {(p.video || p.videoUrl || (p.videos && p.videos.length > 0)) && (
                              <span style={{ fontSize: '10px', background: '#fdf2f8', color: '#db2777', border: '1px solid #fbcfe8', padding: '1px 6px', borderRadius: '4px', fontWeight: '700' }}>
                                🎬 Video
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a', lineHeight: 1.3, marginTop: '2px' }}>
                            {p.title}
                          </div>
                        </div>
                      </div>

                      <div style={{
                        display: 'flex',
                        alignItems: 'baseline',
                        justifyContent: 'space-between',
                        padding: '10px 14px',
                        backgroundColor: '#f8fafc',
                        borderRadius: '10px',
                        marginBottom: '14px'
                      }}>
                        <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '700' }}>
                          AVAILABLE STOCK:
                        </div>
                        <div style={{
                          fontSize: '22px',
                          fontWeight: '900',
                          color: isOut ? '#dc2626' : (isLow ? '#ea580c' : '#059669')
                        }}>
                          {p.stock} units
                        </div>
                      </div>
                    </div>

                    {/* Per-Size Stock Breakdown & Interactive Adjusters */}
                    {p.variants && p.variants.length > 0 ? (() => {
                      const uniqueSizes = [...new Set(p.variants.map(v => v.size || v.title).filter(Boolean))];
                      return (
                        <div style={{ marginBottom: '14px', backgroundColor: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                            <span style={{ fontSize: '11px', fontWeight: '800', color: '#1e293b', textTransform: 'uppercase' }}>
                              📦 Stock Per Size:
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenEditProduct(p)}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: '#2563eb',
                                fontSize: '11px',
                                fontWeight: '700',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '3px'
                              }}
                            >
                              <Edit3 size={11} />
                              <span>Manage Sizes</span>
                            </button>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                            {uniqueSizes.map((vSize, vIdx) => {
                              const matchingVariants = p.variants.filter(v => (v.size || v.title) === vSize);
                              const vStock = matchingVariants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
                              const isVZero = vStock === 0;
                              const isVLow = vStock > 0 && vStock <= 3;
                              return (
                                <div
                                  key={vIdx}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    backgroundColor: '#ffffff',
                                    padding: '6px 10px',
                                    borderRadius: '6px',
                                    border: isVZero ? '1px solid #fca5a5' : '1px solid #cbd5e1'
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <span style={{
                                      fontWeight: '800',
                                      fontSize: '12px',
                                      minWidth: '32px',
                                      color: isVZero ? '#dc2626' : '#0f172a'
                                    }}>
                                      {vSize}
                                    </span>
                                    <span style={{
                                      fontSize: '9px',
                                      fontWeight: '800',
                                      padding: '1px 5px',
                                      borderRadius: '4px',
                                      backgroundColor: isVZero ? '#fee2e2' : (isVLow ? '#ffedd5' : '#dcfce7'),
                                      color: isVZero ? '#dc2626' : (isVLow ? '#c2410c' : '#15803d')
                                    }}>
                                      {isVZero ? 'Out of Stock' : (isVLow ? `${vStock} left` : `${vStock} pcs`)}
                                    </span>
                                  </div>

                                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateProductVariantStock(pId, vSize, Math.max(0, vStock - 1))}
                                      style={{
                                        width: '22px',
                                        height: '22px',
                                        borderRadius: '4px',
                                        border: '1px solid #cbd5e1',
                                        backgroundColor: '#f1f5f9',
                                        color: '#334155',
                                        fontWeight: '900',
                                        fontSize: '12px',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center'
                                      }}
                                      title="Minus 1"
                                    >
                                      -
                                    </button>

                                    <input
                                      type="number"
                                      min="0"
                                      value={vStock}
                                      onChange={(e) => {
                                        const val = Math.max(0, parseInt(e.target.value) || 0);
                                        handleUpdateProductVariantStock(pId, vSize, val);
                                      }}
                                      style={{
                                        width: '42px',
                                        padding: '2px 4px',
                                        borderRadius: '4px',
                                        border: isVZero ? '1px solid #ef4444' : '1px solid #cbd5e1',
                                        fontSize: '11px',
                                        fontWeight: '800',
                                        textAlign: 'center',
                                        color: isVZero ? '#ef4444' : '#0f172a'
                                      }}
                                      title={`Direct edit stock for size ${vSize}`}
                                    />

                                    <button
                                      type="button"
                                      onClick={() => handleUpdateProductVariantStock(pId, vSize, vStock + 1)}
                                      style={{
                                        width: '22px',
                                        height: '22px',
                                        borderRadius: '4px',
                                        border: '1px solid #cbd5e1',
                                        backgroundColor: '#f1f5f9',
                                        color: '#334155',
                                        fontWeight: '900',
                                        fontSize: '12px',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center'
                                      }}
                                      title="Plus 1"
                                    >
                                      +
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleUpdateProductVariantStock(pId, vSize, 0)}
                                      style={{
                                        padding: '2px 5px',
                                        borderRadius: '4px',
                                        border: '1px solid #fecaca',
                                        backgroundColor: '#fff1f2',
                                        color: '#e11d48',
                                        fontSize: '9px',
                                        fontWeight: '800',
                                        cursor: 'pointer'
                                      }}
                                      title="Mark size Out of Stock"
                                    >
                                      OOS
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleUpdateProductVariantStock(pId, vSize, vStock + 10)}
                                      style={{
                                        padding: '2px 5px',
                                        borderRadius: '4px',
                                        border: '1px solid #bfdbfe',
                                        backgroundColor: '#eff6ff',
                                        color: '#2563eb',
                                        fontSize: '9px',
                                        fontWeight: '800',
                                        cursor: 'pointer'
                                      }}
                                      title="Add 10 units"
                                    >
                                      +10
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })() : null}

                    {/* Color x Size Stock Matrix */}
                    {p.variants && p.variants.length > 0 && (() => {
                      const uniqueColors = [...new Set(p.variants.map(v => v.color).filter(Boolean))];
                      if (uniqueColors.length === 0) return null;
                      const uniqueSizesForColor = [...new Set(p.variants.map(v => v.size || v.title).filter(Boolean))];
                      return (
                        <div style={{ marginBottom: '14px', backgroundColor: '#f0fdf4', padding: '12px', borderRadius: '10px', border: '1px solid #bbf7d0' }}>
                          <div style={{ fontSize: '11px', fontWeight: '800', color: '#166534', textTransform: 'uppercase', marginBottom: '8px' }}>
                            ðŸŽ¨ Stock Per Color Ã— Size:
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {uniqueColors.map(col => (
                              <div key={col}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '5px' }}>
                                  <span style={{ display: 'inline-block', width: '12px', height: '12px', borderRadius: '50%', backgroundColor: col.startsWith('#') ? col : col.toLowerCase(), border: '1px solid #e2e8f0', flexShrink: 0 }} />
                                  <span style={{ fontSize: '11px', fontWeight: '800', color: '#1e293b' }}>{col}</span>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', paddingLeft: '18px' }}>
                                  {uniqueSizesForColor.map(sz => {
                                    const variant = p.variants.find(v =>
                                      (v.color || '').toLowerCase() === col.toLowerCase() &&
                                      (v.size || v.title) === sz
                                    );
                                    const cStock = variant ? (Number(variant.stock) || 0) : 0;
                                    const isCZero = cStock === 0;
                                    const isCLow = cStock > 0 && cStock <= 3;
                                    return (
                                      <div key={sz} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#ffffff', padding: '5px 8px', borderRadius: '6px', border: isCZero ? '1px solid #fca5a5' : '1px solid #d1fae5' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                          <span style={{ fontWeight: '800', fontSize: '11px', minWidth: '28px', color: isCZero ? '#dc2626' : '#0f172a' }}>{sz}</span>
                                          <span style={{ fontSize: '9px', fontWeight: '800', padding: '1px 5px', borderRadius: '4px', backgroundColor: isCZero ? '#fee2e2' : (isCLow ? '#ffedd5' : '#dcfce7'), color: isCZero ? '#dc2626' : (isCLow ? '#c2410c' : '#15803d') }}>
                                            {isCZero ? "OOS" : (isCLow ? `${cStock} left` : `${cStock} pcs`)}
                                          </span>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                                          <button type="button" onClick={() => handleUpdateProductVariantColorStock(pId, col, sz, Math.max(0, cStock - 1))} style={{ width: "20px", height: "20px", borderRadius: "4px", border: "1px solid #d1d5db", backgroundColor: "#f9fafb", color: "#374151", fontWeight: "900", fontSize: "11px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title="Minus 1">-</button>
                                          <input type="number" min="0" value={cStock} onChange={e => handleUpdateProductVariantColorStock(pId, col, sz, Math.max(0, parseInt(e.target.value) || 0))} style={{ width: "40px", padding: "2px 4px", borderRadius: "4px", border: isCZero ? "1px solid #ef4444" : "1px solid #d1fae5", fontSize: "11px", fontWeight: "800", textAlign: "center", color: isCZero ? "#ef4444" : "#0f172a" }} />
                                          <button type="button" onClick={() => handleUpdateProductVariantColorStock(pId, col, sz, cStock + 1)} style={{ width: "20px", height: "20px", borderRadius: "4px", border: "1px solid #d1d5db", backgroundColor: "#f9fafb", color: "#374151", fontWeight: "900", fontSize: "11px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title="Plus 1">+</button>
                                          <button type="button" onClick={() => handleUpdateProductVariantColorStock(pId, col, sz, 0)} style={{ padding: "2px 5px", borderRadius: "4px", border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#e11d48", fontSize: "9px", fontWeight: "800", cursor: "pointer" }} title="Mark Out of Stock">OOS</button>
                                          <button type="button" onClick={() => handleUpdateProductVariantColorStock(pId, col, sz, cStock + 10)} style={{ padding: "2px 5px", borderRadius: "4px", border: "1px solid #bfdbfe", backgroundColor: "#eff6ff", color: "#2563eb", fontSize: "9px", fontWeight: "800", cursor: "pointer" }} title="Add 10 units">+10</button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}

                    {(!p.variants || p.variants.length === 0) && (
                      <div style={{ marginBottom: '14px', backgroundColor: '#f8fafc', padding: '10px', borderRadius: '10px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                        <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '6px' }}>
                          Standard single size/variant
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenEditProduct(p)}
                          className="btn-secondary"
                          style={{ fontSize: '11px', padding: '5px 10px', width: '100%', justifyContent: 'center' }}
                        >
                          Configure Sizing & Stock (S, M, L, XL...)
                        </button>
                      </div>
                    )}

                    <div>
                      <div style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '8px' }}>
                        TOTAL STOCK RESTOCK:
                      </div>
                      <div style={{ display: 'flex', gap: '6px', marginBottom: '12px' }}>
                        {[10, 50, 100].map(amt => (
                          <button
                            key={amt}
                            onClick={() => handleRestockProduct(pId, amt)}
                            style={{
                              flex: 1,
                              padding: '6px',
                              borderRadius: '6px',
                              backgroundColor: '#eff6ff',
                              color: '#2563eb',
                              border: '1px solid #bfdbfe',
                              fontSize: '11px',
                              fontWeight: '800',
                              cursor: 'pointer'
                            }}
                          >
                            +{amt}
                          </button>
                        ))}
                      </div>

                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          type="number"
                          min="0"
                          value={exactVal}
                          onChange={(e) => setExactStockInputs({ ...exactStockInputs, [pId]: e.target.value })}
                          style={{
                            width: '80px',
                            padding: '6px 10px',
                            borderRadius: '6px',
                            border: '1px solid #cbd5e1',
                            fontSize: '12px',
                            fontWeight: '700'
                          }}
                        />
                        <button
                          onClick={() => handleSetProductStock(pId, exactVal)}
                          style={{
                            flex: 1,
                            backgroundColor: '#0f172a',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: '700',
                            cursor: 'pointer'
                          }}
                        >
                          Set Total Stock
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: SELLER'S OWN SHIPMENTS & ORDERS                    */}
        {/* ========================================================= */}
        {activeTab === 'orders' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Orders Control Toolbar */}
            <div style={{
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              padding: '14px 18px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              {/* Left: Search & Status Filter */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flex: 1, minWidth: '280px' }}>
                <div style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  flex: 1,
                  maxWidth: '340px'
                }}>
                  <Search size={15} style={{ position: 'absolute', left: '12px', color: '#94a3b8' }} />
                  <input
                    type="text"
                    placeholder="Search by Order #, Customer, Item..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px 8px 34px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '13px',
                      outline: 'none',
                      backgroundColor: '#f8fafc'
                    }}
                  />
                  {orderSearch && (
                    <button
                      onClick={() => setOrderSearch('')}
                      style={{
                        position: 'absolute',
                        right: '10px',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#94a3b8'
                      }}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                    fontWeight: '700',
                    backgroundColor: '#ffffff',
                    color: '#334155',
                    cursor: 'pointer'
                  }}
                >
                  <option value="ALL">All Statuses ({myOrderPackages.length})</option>
                  <option value="ORDER_CONFIRMED">ORDER_CONFIRMED</option>
                  <option value="PACKED">PACKED</option>
                  <option value="SHIPPED">SHIPPED</option>
                  <option value="OUT_FOR_DELIVERY">OUT_FOR_DELIVERY</option>
                  <option value="DELIVERED">DELIVERED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </div>

              {/* Right: View Mode Toggle (Table View vs Card View) */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#64748b' }}>View:</span>
                <div style={{
                  display: 'inline-flex',
                  backgroundColor: '#f1f5f9',
                  padding: '3px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0'
                }}>
                  <button
                    type="button"
                    onClick={() => setOrderViewMode('table')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      border: 'none',
                      fontSize: '12px',
                      fontWeight: '800',
                      cursor: 'pointer',
                      backgroundColor: orderViewMode === 'table' ? '#0f172a' : 'transparent',
                      color: orderViewMode === 'table' ? '#ffffff' : '#64748b',
                      transition: 'all 0.15s ease',
                      boxShadow: orderViewMode === 'table' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                    }}
                  >
                    <LayoutList size={14} />
                    <span>Table View</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setOrderViewMode('cards')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      border: 'none',
                      fontSize: '12px',
                      fontWeight: '800',
                      cursor: 'pointer',
                      backgroundColor: orderViewMode === 'cards' ? '#0f172a' : 'transparent',
                      color: orderViewMode === 'cards' ? '#ffffff' : '#64748b',
                      transition: 'all 0.15s ease',
                      boxShadow: orderViewMode === 'cards' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                    }}
                  >
                    <LayoutGrid size={14} />
                    <span>Card View</span>
                  </button>
                </div>
              </div>
            </div>

            {(() => {
              const filteredOrders = myOrderPackages.filter(pkg => {
                if (orderStatusFilter !== 'ALL' && pkg.status !== orderStatusFilter) return false;
                if (orderSearch.trim()) {
                  const q = orderSearch.toLowerCase();
                  const matchId = pkg.sellerOrderId?.toLowerCase().includes(q) || pkg.orderNumber?.toLowerCase().includes(q);
                  const matchCustomer = pkg.customer?.name?.toLowerCase().includes(q) || pkg.customer?.phone?.includes(q) || pkg.customer?.email?.toLowerCase().includes(q);
                  const matchItem = pkg.items?.some(it => it.title?.toLowerCase().includes(q) || it.size?.toLowerCase().includes(q));
                  const matchCity = pkg.shippingAddress?.city?.toLowerCase().includes(q) || pkg.shippingAddress?.pincode?.includes(q);
                  return matchId || matchCustomer || matchItem || matchCity;
                }
                return true;
              });

              const getStatusBadgeStyle = (status) => {
                switch (status) {
                  case 'DELIVERED':
                    return { bg: '#ecfdf5', text: '#059669', border: '#a7f3d0' };
                  case 'SHIPPED':
                    return { bg: '#eff6ff', text: '#2563eb', border: '#bfdbfe' };
                  case 'OUT_FOR_DELIVERY':
                    return { bg: '#faf5ff', text: '#7e22ce', border: '#e9d5ff' };
                  case 'PACKED':
                    return { bg: '#f0fdf4', text: '#16a34a', border: '#bbf7d0' };
                  case 'CANCELLED':
                    return { bg: '#fef2f2', text: '#dc2626', border: '#fecaca' };
                  case 'ORDER_CONFIRMED':
                  default:
                    return { bg: '#fffbeb', text: '#d97706', border: '#fde68a' };
                }
              };

              if (filteredOrders.length === 0) {
                return (
                  <div style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '16px',
                    padding: '60px 20px',
                    textAlign: 'center',
                    border: '1px solid #e2e8f0',
                    color: '#64748b'
                  }}>
                    <ShoppingBag size={48} style={{ margin: '0 auto 12px auto', opacity: 0.4 }} />
                    <h4 style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a' }}>No orders found</h4>
                    <p style={{ fontSize: '13px', marginTop: '4px' }}>
                      {orderSearch || orderStatusFilter !== 'ALL' ? 'Try adjusting your search query or filter.' : `Orders placed for ${currentSeller.tradeName} will appear here.`}
                    </p>
                  </div>
                );
              }

              // ==========================================
              // 1. TABLE VIEW (Default)
              // ==========================================
              if (orderViewMode === 'table') {
                return (
                  <div style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '14px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                    overflow: 'hidden'
                  }}>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '1080px' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                            <th style={{ padding: '14px 16px', fontSize: '11px', fontWeight: '800', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Sub-Order & Date</th>
                            <th style={{ padding: '14px 16px', fontSize: '11px', fontWeight: '800', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Customer Info</th>
                            <th style={{ padding: '14px 16px', fontSize: '11px', fontWeight: '800', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Delivery Address</th>
                            <th style={{ padding: '14px 16px', fontSize: '11px', fontWeight: '800', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Ordered Items</th>
                            <th style={{ padding: '14px 16px', fontSize: '11px', fontWeight: '800', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Net Payout</th>
                            <th style={{ padding: '14px 16px', fontSize: '11px', fontWeight: '800', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Logistics</th>
                            <th style={{ padding: '14px 16px', fontSize: '11px', fontWeight: '800', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Fulfillment Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredOrders.map((pkg, idx) => {
                            const statusStyle = getStatusBadgeStyle(pkg.status);
                            return (
                              <tr 
                                key={pkg.sellerOrderId || idx}
                                style={{
                                  borderBottom: '1px solid #f1f5f9',
                                  transition: 'background-color 0.15s ease',
                                  backgroundColor: idx % 2 === 0 ? '#ffffff' : '#fafafa'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f1f5f9'}
                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = idx % 2 === 0 ? '#ffffff' : '#fafafa'}
                              >
                                {/* 1. Sub-Order & Master ID */}
                                <td style={{ padding: '14px 16px', verticalAlign: 'top' }}>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                    <span style={{ fontSize: '13px', fontWeight: '900', color: '#0f172a' }}>
                                      #{pkg.sellerOrderId}
                                    </span>
                                    <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748b' }}>
                                      Master: #{pkg.orderNumber}
                                    </span>
                                    <div style={{ fontSize: '11px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                                      <Clock size={11} />
                                      <span>
                                        {pkg.createdAt ? new Date(pkg.createdAt).toLocaleDateString('en-IN', {
                                          day: 'numeric',
                                          month: 'short',
                                          hour: '2-digit',
                                          minute: '2-digit'
                                        }) : 'Recent'}
                                      </span>
                                    </div>
                                    <span style={{
                                      display: 'inline-block',
                                      marginTop: '4px',
                                      fontSize: '10px',
                                      fontWeight: '800',
                                      padding: '2px 6px',
                                      borderRadius: '4px',
                                      width: 'fit-content',
                                      backgroundColor: pkg.paymentStatus === 'PAID' ? '#ecfdf5' : '#fffbeb',
                                      color: pkg.paymentStatus === 'PAID' ? '#059669' : '#b45309',
                                      border: pkg.paymentStatus === 'PAID' ? '1px solid #a7f3d0' : '1px solid #fde68a'
                                    }}>
                                      💳 {pkg.paymentMethod || 'Razorpay'} ({pkg.paymentStatus || 'PAID'})
                                    </span>
                                  </div>
                                </td>

                                {/* 2. Customer Info */}
                                <td style={{ padding: '14px 16px', verticalAlign: 'top' }}>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                    <span style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>
                                      {pkg.customer?.name || 'Customer Guest'}
                                    </span>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#475569' }}>
                                      <Phone size={11} style={{ color: '#94a3b8' }} />
                                      <span>{pkg.customer?.phone || 'N/A'}</span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#475569' }}>
                                      <Mail size={11} style={{ color: '#94a3b8' }} />
                                      <span style={{ maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={pkg.customer?.email}>
                                        {pkg.customer?.email || 'N/A'}
                                      </span>
                                    </div>
                                  </div>
                                </td>

                                {/* 3. Delivery Destination */}
                                <td style={{ padding: '14px 16px', verticalAlign: 'top', maxWidth: '200px' }}>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                    <div style={{ fontSize: '12px', fontWeight: '700', color: '#1e293b', lineHeight: '1.3' }}>
                                      {pkg.shippingAddress?.street || 'Standard Delivery Street'}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#64748b' }}>
                                      {pkg.shippingAddress?.city}{pkg.shippingAddress?.state ? `, ${pkg.shippingAddress?.state}` : ''}
                                    </div>
                                    <div style={{ fontSize: '11px', fontWeight: '700', color: '#ea580c' }}>
                                      PIN: {pkg.shippingAddress?.pincode}
                                    </div>
                                  </div>
                                </td>

                                {/* 4. Ordered Items (Thumbnail, Title, Size pill, Qty, Price) */}
                                <td style={{ padding: '14px 16px', verticalAlign: 'top', minWidth: '240px' }}>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    {(pkg.items || []).map((it, itIdx) => (
                                      <div key={itIdx} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <img
                                          src={it.thumbnail || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=120'}
                                          alt={it.title}
                                          style={{
                                            width: '42px',
                                            height: '42px',
                                            objectFit: 'cover',
                                            borderRadius: '6px',
                                            border: '1px solid #cbd5e1',
                                            flexShrink: 0
                                          }}
                                        />
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                          <span style={{ fontSize: '12px', fontWeight: '800', color: '#0f172a', lineHeight: '1.2' }}>
                                            {it.title}
                                          </span>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                                            <span style={{
                                              fontSize: '10px',
                                              fontWeight: '800',
                                              backgroundColor: '#eff6ff',
                                              color: '#1d4ed8',
                                              border: '1px solid #bfdbfe',
                                              padding: '1px 6px',
                                              borderRadius: '4px'
                                            }}>
                                              Size: {it.size || 'Standard'}
                                            </span>
                                            <span style={{
                                              fontSize: '10px',
                                              fontWeight: '800',
                                              backgroundColor: '#fef3c7',
                                              color: '#92400e',
                                              border: '1px solid #fde68a',
                                              padding: '1px 6px',
                                              borderRadius: '4px'
                                            }}>
                                              Qty: {it.quantity || 1}
                                            </span>
                                            <span style={{ fontSize: '11px', fontWeight: '700', color: '#475569' }}>
                                              ₹{(Number(it.price) * Number(it.quantity || 1)).toLocaleString('en-IN')}
                                            </span>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </td>

                                {/* 5. Net Payout */}
                                <td style={{ padding: '14px 16px', verticalAlign: 'top', whiteSpace: 'nowrap' }}>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                    <span style={{ fontSize: '15px', fontWeight: '900', color: '#059669' }}>
                                      ₹{Number(pkg.netSellerPayable || (pkg.subtotal * 0.9)).toLocaleString('en-IN')}
                                    </span>
                                    <span style={{ fontSize: '11px', color: '#64748b' }}>
                                      Subtotal: ₹{Number(pkg.subtotal).toLocaleString('en-IN')}
                                    </span>
                                    <span style={{ fontSize: '10px', color: '#94a3b8' }}>
                                      Fee (10%): -₹{Number(pkg.commissionAmount || (pkg.subtotal * 0.1)).toLocaleString('en-IN')}
                                    </span>
                                  </div>
                                </td>

                                {/* 6. Courier & AWB */}
                                <td style={{ padding: '14px 16px', verticalAlign: 'top', whiteSpace: 'nowrap' }}>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', fontWeight: '700', color: '#0f172a' }}>
                                      <Truck size={12} style={{ color: '#2563eb' }} />
                                      <span>{pkg.courierPartner || 'Delhivery Express'}</span>
                                    </div>
                                    <span style={{
                                      fontSize: '10px',
                                      fontWeight: '800',
                                      backgroundColor: '#f1f5f9',
                                      color: '#475569',
                                      padding: '2px 6px',
                                      borderRadius: '4px',
                                      border: '1px solid #e2e8f0',
                                      width: 'fit-content'
                                    }}>
                                      AWB: {pkg.awbNumber || 'DEL-992817441'}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        downloadAndPrintInvoice(pkg, pkg);
                                        showToast(`Invoice downloaded for #${pkg.sellerOrderId}!`, 'success');
                                      }}
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        fontSize: '10px',
                                        fontWeight: '700',
                                        backgroundColor: '#ffffff',
                                        color: '#0284c7',
                                        border: '1px solid #bae6fd',
                                        padding: '2px 8px',
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        width: 'fit-content',
                                        marginTop: '2px'
                                      }}
                                    >
                                      <Download size={11} />
                                      <span>Invoice</span>
                                    </button>
                                  </div>
                                </td>

                                {/* 7. Fulfillment Status Interactive Dropdown */}
                                <td style={{ padding: '14px 16px', verticalAlign: 'top' }}>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    <select
                                      value={pkg.status}
                                      onChange={(e) => handleUpdateOrderStatus(pkg.orderNumber, pkg.sellerOrderId, e.target.value)}
                                      style={{
                                        padding: '6px 10px',
                                        borderRadius: '7px',
                                        border: `1.5px solid ${statusStyle.border}`,
                                        fontSize: '11px',
                                        fontWeight: '800',
                                        backgroundColor: statusStyle.bg,
                                        color: statusStyle.text,
                                        cursor: 'pointer',
                                        outline: 'none',
                                        boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                                      }}
                                    >
                                      <option value="ORDER_CONFIRMED">ORDER_CONFIRMED</option>
                                      <option value="PACKED">PACKED</option>
                                      <option value="SHIPPED">SHIPPED</option>
                                      <option value="OUT_FOR_DELIVERY">OUT_FOR_DELIVERY</option>
                                      <option value="DELIVERED">DELIVERED</option>
                                      <option value="CANCELLED">CANCELLED</option>
                                    </select>

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px', color: '#64748b' }}>
                                      <CheckCircle2 size={11} style={{ color: '#10b981' }} />
                                      <span>Saved & Synced</span>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              }

              // ==========================================
              // 2. DETAILED CARD VIEW
              // ==========================================
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {filteredOrders.map(pkg => (
                    <div
                      key={pkg.sellerOrderId}
                      style={{
                        backgroundColor: '#ffffff',
                        borderRadius: '16px',
                        border: '1px solid #e2e8f0',
                        padding: '20px',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '16px'
                      }}
                    >
                      {/* Top Bar: Sub-Order #, Master Order #, Date, Payment Badge, and Net Payout */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderBottom: '1px solid #f1f5f9',
                        paddingBottom: '14px',
                        flexWrap: 'wrap',
                        gap: '12px'
                      }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '15px', fontWeight: '900', color: '#0f172a' }}>
                              Package Sub-Order #{pkg.sellerOrderId}
                            </span>
                            <span style={{
                              fontSize: '11px',
                              fontWeight: '800',
                              backgroundColor: '#f1f5f9',
                              color: '#475569',
                              padding: '2px 8px',
                              borderRadius: '6px'
                            }}>
                              Master Order: #{pkg.orderNumber}
                            </span>
                            <span style={{
                              fontSize: '11px',
                              fontWeight: '800',
                              backgroundColor: pkg.paymentStatus === 'PAID' ? '#ecfdf5' : '#fffbeb',
                              color: pkg.paymentStatus === 'PAID' ? '#059669' : '#b45309',
                              border: pkg.paymentStatus === 'PAID' ? '1px solid #a7f3d0' : '1px solid #fde68a',
                              padding: '2px 8px',
                              borderRadius: '6px'
                            }}>
                              💳 {pkg.paymentMethod || 'Razorpay'} ({pkg.paymentStatus || 'PAID'})
                            </span>
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <Clock size={12} />
                            <span>
                              Ordered: {pkg.createdAt ? new Date(pkg.createdAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              }) : 'Recent'}
                            </span>
                          </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '17px', fontWeight: '900', color: '#0f172a' }}>
                            Net Payout: ₹{Number(pkg.netSellerPayable || (pkg.subtotal * 0.9)).toLocaleString('en-IN')}
                          </div>
                          <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '600' }}>
                            Subtotal ₹{Number(pkg.subtotal).toLocaleString('en-IN')} - Fee (10%) ₹{Number(pkg.commissionAmount || (pkg.subtotal * 0.1)).toLocaleString('en-IN')}
                          </div>
                        </div>
                      </div>

                      {/* 2-Column Section: Customer Info & Shipping Address */}
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                        gap: '12px',
                        backgroundColor: '#f8fafc',
                        borderRadius: '12px',
                        padding: '14px',
                        border: '1px solid #e2e8f0'
                      }}>
                        {/* Customer Details */}
                        <div>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            fontSize: '11px',
                            fontWeight: '800',
                            color: '#2563eb',
                            textTransform: 'uppercase',
                            marginBottom: '6px'
                          }}>
                            <User size={13} />
                            <span>Customer Information</span>
                          </div>
                          <div style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a', marginBottom: '4px' }}>
                            {pkg.customer?.name || 'Customer Guest'}
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '12px', color: '#475569' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <Mail size={12} style={{ color: '#94a3b8' }} />
                              <span>{pkg.customer?.email || 'N/A'}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <Phone size={12} style={{ color: '#94a3b8' }} />
                              <span>{pkg.customer?.phone || 'N/A'}</span>
                            </div>
                          </div>
                        </div>

                        {/* Delivery Destination */}
                        <div>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            fontSize: '11px',
                            fontWeight: '800',
                            color: '#ea580c',
                            textTransform: 'uppercase',
                            marginBottom: '6px'
                          }}>
                            <MapPin size={13} />
                            <span>Delivery Destination</span>
                          </div>
                          <div style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a', lineHeight: '1.4' }}>
                            {pkg.shippingAddress?.street || 'Standard Delivery Street'}
                          </div>
                          <div style={{ fontSize: '12px', color: '#475569', marginTop: '3px' }}>
                            {pkg.shippingAddress?.city}{pkg.shippingAddress?.state ? `, ${pkg.shippingAddress?.state}` : ''} - <strong>{pkg.shippingAddress?.pincode}</strong>
                          </div>
                          <div style={{ fontSize: '11px', color: '#64748b' }}>
                            {pkg.shippingAddress?.country || 'India'}
                          </div>
                        </div>
                      </div>

                      {/* Purchased Items Section (Products, Sizes, Quantities) */}
                      <div style={{
                        border: '1px solid #f1f5f9',
                        borderRadius: '12px',
                        padding: '14px',
                        backgroundColor: '#ffffff'
                      }}>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: '10px'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: '800', color: '#0f172a' }}>
                            <Package size={14} style={{ color: '#2563eb' }} />
                            <span>Ordered Items in this Package ({pkg.items?.length || 0})</span>
                          </div>
                        </div>

                        {pkg.items && pkg.items.length > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {pkg.items.map((it, itIdx) => (
                              <div 
                                key={itIdx}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  backgroundColor: '#f8fafc',
                                  borderRadius: '8px',
                                  padding: '10px 12px',
                                  border: '1px solid #e2e8f0',
                                  flexWrap: 'wrap',
                                  gap: '10px'
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                  <img 
                                    src={it.thumbnail || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=120'} 
                                    alt={it.title}
                                    style={{
                                      width: '46px',
                                      height: '46px',
                                      objectFit: 'cover',
                                      borderRadius: '6px',
                                      border: '1px solid #cbd5e1'
                                    }}
                                  />
                                  <div>
                                    <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>
                                      {it.title}
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px', flexWrap: 'wrap' }}>
                                      <span style={{
                                        fontSize: '11px',
                                        fontWeight: '800',
                                        backgroundColor: '#eff6ff',
                                        color: '#1d4ed8',
                                        border: '1px solid #bfdbfe',
                                        padding: '2px 8px',
                                        borderRadius: '4px'
                                      }}>
                                        Size: <strong>{it.size || 'Standard'}</strong>
                                      </span>
                                      {it.color && it.color !== 'Default' && it.color !== '1' && (
                                        <span style={{
                                          fontSize: '11px',
                                          fontWeight: '700',
                                          backgroundColor: '#f1f5f9',
                                          color: '#475569',
                                          padding: '2px 8px',
                                          borderRadius: '4px'
                                        }}>
                                          Color: {it.color}
                                        </span>
                                      )}
                                      <span style={{
                                        fontSize: '11px',
                                        fontWeight: '800',
                                        backgroundColor: '#fef3c7',
                                        color: '#92400e',
                                        border: '1px solid #fde68a',
                                        padding: '2px 8px',
                                        borderRadius: '4px'
                                      }}>
                                        Qty: <strong>{it.quantity || 1}</strong>
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                <div style={{ textAlign: 'right' }}>
                                  <div style={{ fontSize: '14px', fontWeight: '900', color: '#0f172a' }}>
                                    ₹{(Number(it.price) * Number(it.quantity || 1)).toLocaleString('en-IN')}
                                  </div>
                                  <div style={{ fontSize: '11px', color: '#64748b' }}>
                                    ₹{Number(it.price).toLocaleString('en-IN')} × {it.quantity || 1}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div style={{ fontSize: '12px', color: '#94a3b8', fontStyle: 'italic' }}>
                            No line item details attached to this sub-order.
                          </div>
                        )}
                      </div>

                      {/* Shipment Tracking Info & Status Dropdown */}
                      <div style={{
                        backgroundColor: '#f8fafc',
                        borderRadius: '10px',
                        padding: '12px 16px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '12px',
                        border: '1px solid #e2e8f0'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                          <span className="badge-tag" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Truck size={12} />
                            AWB: {pkg.awbNumber || 'DEL-992817441'}
                          </span>
                          <span style={{ fontSize: '12px', color: '#475569' }}>
                            Courier: <strong>{pkg.courierPartner || 'Delhivery Express'}</strong>
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '12px', fontWeight: '700', color: '#475569' }}>Fulfillment Status:</span>
                          <select
                            value={pkg.status}
                            onChange={(e) => handleUpdateOrderStatus(pkg.orderNumber, pkg.sellerOrderId, e.target.value)}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '6px',
                              border: '1px solid #cbd5e1',
                              fontSize: '12px',
                              fontWeight: '800',
                              backgroundColor: '#ffffff',
                              color: pkg.status === 'DELIVERED' ? '#059669' : (pkg.status === 'SHIPPED' ? '#2563eb' : '#d97706'),
                              cursor: 'pointer'
                            }}
                          >
                            <option value="ORDER_CONFIRMED">ORDER_CONFIRMED</option>
                            <option value="PACKED">PACKED</option>
                            <option value="SHIPPED">SHIPPED</option>
                            <option value="OUT_FOR_DELIVERY">OUT_FOR_DELIVERY</option>
                            <option value="DELIVERED">DELIVERED</option>
                            <option value="CANCELLED">CANCELLED</option>
                          </select>
                        </div>
                      </div>

                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 4: SELLER'S OWN COUPONS                               */}
        {/* ========================================================= */}
        {activeTab === 'coupons' && (
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            overflow: 'hidden'
          }}>
            <div style={{
              padding: '16px 20px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#f8fafc',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a' }}>
                  {currentSeller.tradeName} Promo Coupons ({myCoupons.length})
                </h3>
                <div style={{ fontSize: '12px', color: '#64748b' }}>
                  Create and manage discount codes for customers purchasing from your store
                </div>
              </div>

              <button
                onClick={() => setShowAddCouponModal(true)}
                className="btn-primary"
                style={{ padding: '8px 18px', fontSize: '12px' }}
              >
                <PlusCircle size={15} />
                <span>+ Create Store Coupon</span>
              </button>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ backgroundColor: '#ffffff', borderBottom: '2px solid #e2e8f0', color: '#64748b', fontSize: '11px', textTransform: 'uppercase' }}>
                  <th style={{ padding: '14px 20px' }}>Coupon Code</th>
                  <th style={{ padding: '14px 16px' }}>Discount Type</th>
                  <th style={{ padding: '14px 16px' }}>Min Order Value</th>
                  <th style={{ padding: '14px 16px' }}>Expiry</th>
                  <th style={{ padding: '14px 20px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {myCoupons.map(c => (
                  <tr key={c.id || c.code} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '14px 20px' }}>
                      <span style={{
                        fontFamily: 'monospace',
                        fontSize: '13px',
                        fontWeight: '900',
                        backgroundColor: '#fff1f2',
                        color: '#e11d48',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        border: '1px dashed #f43f5e'
                      }}>
                        {c.code}
                      </span>
                      <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                        {c.description}
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px', fontWeight: '800' }}>
                      {c.type === 'PERCENT' ? `${c.value}% OFF` : `₹${c.value} FLAT OFF`}
                    </td>

                    <td style={{ padding: '14px 16px', fontWeight: '700' }}>
                      ₹{(c.minOrder || 0).toLocaleString('en-IN')}
                    </td>

                    <td style={{ padding: '14px 16px', color: '#475569' }}>
                      {c.expiry || '2026-12-31'}
                    </td>

                    <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '8px' }}>
                        <button
                          onClick={() => handleToggleCoupon(c.id)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: '6px',
                            border: '1px solid #cbd5e1',
                            fontSize: '11px',
                            fontWeight: '700',
                            backgroundColor: '#ffffff',
                            cursor: 'pointer'
                          }}
                        >
                          {c.active !== false ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          onClick={() => handleDeleteCoupon(c.id)}
                          style={{
                            padding: '4px 8px',
                            borderRadius: '6px',
                            border: '1px solid #fecaca',
                            backgroundColor: '#fef2f2',
                            color: '#ef4444',
                            cursor: 'pointer'
                          }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}



        {/* ========================================================= */}
        {/* TAB 6: SPONSORED CAMPAIGNS & PROMOTIONS                   */}
        {/* ========================================================= */}
        {activeTab === 'campaigns' && (
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            overflow: 'hidden'
          }}>
            {/* Header */}
            <div style={{
              padding: '18px 24px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#f8fafc',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Megaphone size={18} style={{ color: '#2563eb' }} />
                  <span>My Sponsored Campaigns & Ads</span>
                </h3>
                <p style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                  Propose promotional storefront banners and flash deals. Super Admin review is required before campaigns go live.
                </p>
              </div>

              <button
                onClick={() => setShowAddCampaignModal(true)}
                className="btn-primary"
                style={{ padding: '8px 16px', fontSize: '12px' }}
              >
                <PlusCircle size={15} />
                <span>+ Request Sponsored Campaign</span>
              </button>
            </div>

            {/* Campaign Governance Notice */}
            <div style={{
              backgroundColor: '#eff6ff',
              borderBottom: '1px solid #bfdbfe',
              padding: '12px 24px',
              fontSize: '12px',
              color: '#1e40af',
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <ShieldCheck size={18} style={{ color: '#2563eb', flexShrink: 0 }} />
              <div>
                <strong>Brand Quality Standard:</strong> Submitted campaign proposals are vetted by Marketplace Compliance. Once approved, campaigns automatically run on storefront prime spots within the scheduled start and end dates.
              </div>
            </div>

            {/* Campaigns Grid */}
            <div style={{ padding: '24px' }}>
              {myCampaigns.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '50px 20px', color: '#64748b' }}>
                  <div style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    backgroundColor: '#f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 16px auto',
                    color: '#94a3b8'
                  }}>
                    <Megaphone size={28} />
                  </div>
                  <h4 style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', marginBottom: '6px' }}>
                    No Sponsored Campaigns Requested Yet
                  </h4>
                  <p style={{ fontSize: '13px', maxWidth: '440px', margin: '0 auto 18px auto' }}>
                    Boost your store's visibility! Propose a hero advertisement or flash deal banner targeting millions of shoppers.
                  </p>
                  <button
                    onClick={() => setShowAddCampaignModal(true)}
                    className="btn-primary"
                    style={{ padding: '8px 18px', fontSize: '13px' }}
                  >
                    <PlusCircle size={15} />
                    <span>Create Your First Proposal</span>
                  </button>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
                  {myCampaigns.map(camp => (
                    <div
                      key={camp.id || camp._id}
                      style={{
                        backgroundColor: '#ffffff',
                        borderRadius: '14px',
                        border: '1px solid #e2e8f0',
                        overflow: 'hidden',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                        display: 'flex',
                        flexDirection: 'column'
                      }}
                    >
                      {/* Banner Image Preview */}
                      <div style={{ position: 'relative', height: '140px', backgroundColor: '#0f172a' }}>
                        <img
                          src={camp.image}
                          alt={camp.title}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          onError={(e) => {
                            e.target.src = 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&q=80';
                          }}
                        />
                        <div style={{
                          position: 'absolute',
                          inset: 0,
                          background: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.2) 60%, transparent 100%)',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'flex-end',
                          padding: '12px 14px'
                        }}>
                          <span style={{
                            alignSelf: 'flex-start',
                            padding: '2px 8px',
                            borderRadius: '4px',
                            fontSize: '10px',
                            fontWeight: '800',
                            backgroundColor: '#2563eb',
                            color: '#ffffff',
                            textTransform: 'uppercase',
                            marginBottom: '4px'
                          }}>
                            {camp.category || 'Storefront'}
                          </span>
                          <h4 style={{ color: '#ffffff', fontSize: '15px', fontWeight: '800', lineHeight: '1.2', margin: 0 }}>
                            {camp.title}
                          </h4>
                          {camp.subtitle && (
                            <p style={{ color: '#cbd5e1', fontSize: '11px', margin: '2px 0 0 0' }}>
                              {camp.subtitle}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Campaign Schedule & Flash Deal */}
                      <div style={{ padding: '12px 16px', flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ fontSize: '11px', color: '#475569', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Calendar size={13} style={{ color: '#64748b' }} />
                          <span>
                            <strong>Dates:</strong> {camp.startDate ? new Date(camp.startDate).toLocaleDateString() : 'Immediate'} ({camp.startTime || '00:00'}) ➔ {camp.endDate ? new Date(camp.endDate).toLocaleDateString() : 'Continuous'} ({camp.endTime || '23:59'})
                          </span>
                        </div>

                        {camp.isFlashDeal && (
                          <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            fontSize: '11px',
                            fontWeight: '800',
                            color: '#dc2626',
                            backgroundColor: '#fef2f2',
                            padding: '4px 8px',
                            borderRadius: '6px'
                          }}>
                            <span>⚡ Flash Deal Bar Requested</span>
                            {camp.dealDiscountText && <span>({camp.dealDiscountText})</span>}
                          </div>
                        )}
                      </div>

                      {/* Approval Status Footer */}
                      <div style={{
                        padding: '12px 16px',
                        backgroundColor: '#f8fafc',
                        borderTop: '1px solid #e2e8f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}>
                        <div>
                          {camp.status === 'PENDING_APPROVAL' ? (
                            <span style={{
                              padding: '3px 8px',
                              borderRadius: '6px',
                              fontSize: '11px',
                              fontWeight: '800',
                              backgroundColor: '#fef3c7',
                              color: '#b45309'
                            }}>
                              ⏳ Pending Admin Approval
                            </span>
                          ) : camp.status === 'REJECTED' ? (
                            <span style={{
                              padding: '3px 8px',
                              borderRadius: '6px',
                              fontSize: '11px',
                              fontWeight: '800',
                              backgroundColor: '#fee2e2',
                              color: '#dc2626'
                            }}>
                              ✕ Rejected by Admin
                            </span>
                          ) : (
                            <span style={{
                              padding: '3px 8px',
                              borderRadius: '6px',
                              fontSize: '11px',
                              fontWeight: '800',
                              backgroundColor: camp.active !== false ? '#dcfce7' : '#f1f5f9',
                              color: camp.active !== false ? '#15803d' : '#64748b'
                            }}>
                              {camp.active !== false ? '✓ LIVE ON HOMEPAGE' : 'Paused'}
                            </span>
                          )}
                        </div>

                        {camp.status !== 'APPROVED' && (
                          <button
                            onClick={() => handleDeleteAdvertisement(camp.id || camp._id)}
                            style={{
                              padding: '4px 8px',
                              borderRadius: '6px',
                              border: '1px solid #fecaca',
                              backgroundColor: '#ffffff',
                              color: '#ef4444',
                              fontSize: '11px',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                            title="Withdraw / Remove campaign proposal"
                          >
                            Withdraw
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 6: SETTLEMENTS, COMMISSION CYCLES & PAYOUTS           */}
        {/* ========================================================= */}
        {activeTab === 'finances' && (() => {
          const fin = calculateSellerCycleFinancials(currentSeller, orders);
          const cycle = currentSeller.commissionCycle || 'QUARTERLY';
          const history = currentSeller.settlementHistory || [];

          // Compute comprehensive financials for all 4 quarters of the selected year
          const allQuarters = calculateSellerAllQuartersFinancials(currentSeller, orders, selectedFinancialYear);
          const selectedQ = selectedQuarterFilter !== 'ALL' 
            ? allQuarters.find(q => String(q.quarter) === String(selectedQuarterFilter))
            : null;

          // Compute display figures based on quarter filter
          const displayGrossSales = selectedQ ? selectedQ.grossSales : allQuarters.reduce((acc, q) => acc + q.grossSales, 0);
          const displayCommissionCut = selectedQ ? selectedQ.commissionCut : allQuarters.reduce((acc, q) => acc + q.commissionCut, 0);
          const displayNetPayout = selectedQ ? selectedQ.netPayout : allQuarters.reduce((acc, q) => acc + q.netPayout, 0);
          const displayOrderCount = selectedQ ? selectedQ.orderCount : allQuarters.reduce((acc, q) => acc + q.orderCount, 0);
          const displayLabel = selectedQ ? selectedQ.periodLabel : `Full Year ${selectedFinancialYear} (All 4 Quarters Consolidated)`;
          const displayStatus = selectedQ ? selectedQ.status : (allQuarters.some(q => q.status === 'TRANSFERRED') ? 'SETTLED & TRANSFERRED' : 'ACTIVE CYCLE');

          return (
            <div>
              {/* Executive Commission & Settlement Cycle Agreement Banner */}
              <div style={{
                background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                color: '#ffffff',
                borderRadius: '16px',
                padding: '24px',
                marginBottom: '20px',
                border: '1px solid #334155',
                boxShadow: '0 8px 24px rgba(0,0,0,0.1)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
                  <div>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: 'rgba(37,99,235,0.25)', border: '1px solid #3b82f6', color: '#93c5fd', padding: '4px 12px', borderRadius: '999px', fontSize: '11px', fontWeight: '800', letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: '10px' }}>
                      ⚡ Contractual Agreement: {cycle === 'QUARTERLY' ? 'Quarterly (3-Month Cycle)' : cycle === 'MONTHLY' ? 'Monthly Cycle' : 'Annual Cycle'}
                    </div>
                    <h3 style={{ fontSize: '22px', fontWeight: '900', color: '#ffffff', margin: 0, letterSpacing: '-0.5px' }}>
                      {currentSeller.tradeName} Payouts & Commission Engine
                    </h3>
                    <p style={{ fontSize: '13px', color: '#94a3b8', margin: '6px 0 0', maxWidth: '650px', lineHeight: '1.5' }}>
                      Review live balance, admin commission cut, and net seller payout for any quarter (Q1, Q2, Q3, Q4) or across full fiscal years.
                    </p>
                  </div>

                  <div style={{
                    backgroundColor: 'rgba(255,255,255,0.06)',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    padding: '12px 18px',
                    display: 'flex',
                    gap: '20px'
                  }}>
                    <div>
                      <div style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: '800' }}>Admin Cut</div>
                      <div style={{ fontSize: '20px', fontWeight: '900', color: '#ff3e6c', marginTop: '2px' }}>
                        {fin.commRate}%
                      </div>
                    </div>
                    <div style={{ width: '1px', backgroundColor: 'rgba(255,255,255,0.15)' }} />
                    <div>
                      <div style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: '800' }}>Cycle Agreement</div>
                      <div style={{ fontSize: '14px', fontWeight: '800', color: '#38bdf8', marginTop: '4px' }}>
                        {cycle === 'QUARTERLY' ? '⚡ 3-Month Quarter' : cycle === 'MONTHLY' ? '📅 Monthly' : '🗓️ Yearly'}
                      </div>
                    </div>
                  </div>
                </div>

                <div style={{
                  marginTop: '18px',
                  paddingTop: '16px',
                  borderTop: '1px solid rgba(255,255,255,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  flexWrap: 'wrap',
                  fontSize: '12px',
                  color: '#cbd5e1'
                }}>
                  <span>📅 Active Fiscal Window: <strong>{fin.periodLabel}</strong></span>
                  <span>•</span>
                  <span>💳 Scheduled Payout Date: <strong>{fin.nextSettlementDate ? new Date(fin.nextSettlementDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'End of Quarter'}</strong></span>
                </div>
              </div>

              {/* Quarter-Wise Breakdown & Selector Bar */}
              <div style={{
                backgroundColor: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                padding: '18px 22px',
                marginBottom: '20px',
                boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '16px' }}>
                  <div>
                    <h4 style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Calendar size={18} color="#2563eb" />
                      Quarter-Wise Financial Balance & Commission Breakdown (ત્રિમાસિક હિસાબ)
                    </h4>
                    <p style={{ fontSize: '12px', color: '#64748b', margin: '3px 0 0' }}>
                      Select a specific quarter (Q1, Q2, Q3, Q4) to inspect exact gross sales, commission deducted, and net transferred balance
                    </p>
                  </div>

                  {/* Year Selector */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '12px', fontWeight: '700', color: '#475569' }}>Financial Year:</span>
                    <select
                      value={selectedFinancialYear}
                      onChange={(e) => setSelectedFinancialYear(Number(e.target.value))}
                      style={{
                        padding: '6px 14px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '13px',
                        fontWeight: '800',
                        backgroundColor: '#f8fafc',
                        color: '#0f172a',
                        cursor: 'pointer'
                      }}
                    >
                      <option value={2026}>FY 2026</option>
                      <option value={2025}>FY 2025</option>
                      <option value={2024}>FY 2024</option>
                    </select>
                  </div>
                </div>

                {/* Quarter Tabs / Pills */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setSelectedQuarterFilter('ALL')}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '10px',
                      fontSize: '12px',
                      fontWeight: '800',
                      cursor: 'pointer',
                      border: selectedQuarterFilter === 'ALL' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                      backgroundColor: selectedQuarterFilter === 'ALL' ? '#2563eb' : '#ffffff',
                      color: selectedQuarterFilter === 'ALL' ? '#ffffff' : '#334155',
                      transition: 'all 0.15s ease',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <span>🌐 All Quarters (Full Year Total)</span>
                    <span style={{
                      padding: '2px 8px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: '900',
                      backgroundColor: selectedQuarterFilter === 'ALL' ? 'rgba(255,255,255,0.25)' : '#dcfce7',
                      color: selectedQuarterFilter === 'ALL' ? '#ffffff' : '#15803d'
                    }}>
                      ₹{allQuarters.reduce((acc, q) => acc + q.netPayout, 0).toLocaleString('en-IN')}
                    </span>
                  </button>

                  {allQuarters.map(q => {
                    const isSelected = selectedQuarterFilter === String(q.quarter);
                    return (
                      <button
                        key={q.quarter}
                        type="button"
                        onClick={() => setSelectedQuarterFilter(String(q.quarter))}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '10px',
                          fontSize: '12px',
                          fontWeight: '800',
                          cursor: 'pointer',
                          border: isSelected ? '2px solid #2563eb' : '1px solid #cbd5e1',
                          backgroundColor: isSelected ? '#eff6ff' : '#ffffff',
                          color: isSelected ? '#1d4ed8' : '#334155',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <span>⚡ Q{q.quarter}</span>
                        <span style={{ fontSize: '11px', color: isSelected ? '#1e40af' : '#64748b', fontWeight: 'normal' }}>
                          ({q.quarter === 1 ? 'Jan-Mar' : q.quarter === 2 ? 'Apr-Jun' : q.quarter === 3 ? 'Jul-Sep' : 'Oct-Dec'})
                        </span>
                        <span style={{
                          padding: '1px 6px',
                          borderRadius: '4px',
                          fontSize: '10px',
                          fontWeight: '800',
                          backgroundColor: isSelected ? '#2563eb' : '#f1f5f9',
                          color: isSelected ? '#ffffff' : '#059669'
                        }}>
                          ₹{q.netPayout.toLocaleString('en-IN')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4-QUARTER COMPARISON MATRIX CARDS */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '14px',
                marginBottom: '22px'
              }}>
                {allQuarters.map(q => {
                  const isQuarterActive = selectedQuarterFilter === String(q.quarter);
                  const isPaid = q.status === 'TRANSFERRED';

                  return (
                    <div
                      key={q.quarter}
                      onClick={() => setSelectedQuarterFilter(String(q.quarter))}
                      style={{
                        backgroundColor: isQuarterActive ? '#f0fdf4' : '#ffffff',
                        borderRadius: '14px',
                        border: isQuarterActive ? '2px solid #059669' : '1px solid #e2e8f0',
                        padding: '18px',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        boxShadow: isQuarterActive ? '0 8px 16px -4px rgba(5, 150, 105, 0.15)' : '0 2px 4px rgba(0,0,0,0.02)',
                        position: 'relative'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                        <div>
                          <div style={{ fontSize: '15px', fontWeight: '900', color: '#0f172a' }}>
                            Q{q.quarter} {q.year}
                          </div>
                          <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                            {q.quarter === 1 ? 'Jan 01 - Mar 31' : q.quarter === 2 ? 'Apr 01 - Jun 30' : q.quarter === 3 ? 'Jul 01 - Sep 30' : 'Oct 01 - Dec 31'}
                          </div>
                        </div>

                        <span style={{
                          padding: '2px 8px',
                          borderRadius: '5px',
                          fontSize: '10px',
                          fontWeight: '800',
                          backgroundColor: isPaid ? '#dcfce7' : q.isCurrent ? '#eff6ff' : '#fef3c7',
                          color: isPaid ? '#15803d' : q.isCurrent ? '#2563eb' : '#b45309'
                        }}>
                          {isPaid ? '✓ PAID' : q.isCurrent ? 'ACTIVE' : q.grossSales > 0 ? 'DUE' : 'UPCOMING'}
                        </span>
                      </div>

                      {/* Financial Numbers */}
                      <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '10px', marginTop: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                          <span style={{ color: '#64748b' }}>Gross Sales:</span>
                          <span style={{ fontWeight: '700', color: '#0f172a' }}>₹{q.grossSales.toLocaleString('en-IN')}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '8px' }}>
                          <span style={{ color: '#ff3e6c' }}>Admin Cut ({q.commissionRate}%):</span>
                          <span style={{ fontWeight: '700', color: '#ff3e6c' }}>-₹{q.commissionCut.toLocaleString('en-IN')}</span>
                        </div>
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          borderTop: '1px dashed #cbd5e1',
                          paddingTop: '8px',
                          marginTop: '4px'
                        }}>
                          <span style={{ fontSize: '11px', fontWeight: '800', color: '#166534', textTransform: 'uppercase' }}>
                            Net Seller Pay:
                          </span>
                          <span style={{ fontSize: '18px', fontWeight: '900', color: '#059669' }}>
                            ₹{q.netPayout.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>

                      {/* Voucher Action if settled */}
                      {q.settlementRecord && (
                        <div style={{ marginTop: '10px', borderTop: '1px solid #e2e8f0', paddingTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '10px', color: '#64748b', fontFamily: 'monospace' }}>
                            {q.utrNumber || 'UTR-SETTLED'}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedVoucherForPrint({
                                ...q.settlementRecord,
                                seller: currentSeller
                              });
                            }}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '3px 8px',
                              borderRadius: '5px',
                              fontSize: '11px',
                              fontWeight: '700',
                              backgroundColor: '#eff6ff',
                              color: '#2563eb',
                              border: '1px solid #bfdbfe',
                              cursor: 'pointer'
                            }}
                          >
                            <FileText size={12} />
                            Voucher
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Dynamic Focus KPI Cards based on selection */}
              <div style={{
                backgroundColor: '#f8fafc',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                padding: '20px',
                marginBottom: '20px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ fontSize: '13px', fontWeight: '800', color: '#1e40af', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>Focused Statement:</span>
                    <strong style={{ color: '#0f172a' }}>{displayLabel}</strong>
                  </div>
                  <span style={{
                    padding: '3px 10px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: '800',
                    backgroundColor: displayStatus === 'TRANSFERRED' ? '#dcfce7' : '#eff6ff',
                    color: displayStatus === 'TRANSFERRED' ? '#15803d' : '#2563eb'
                  }}>
                    {displayStatus}
                  </span>
                </div>

                {/* If single quarter selected, show persistent full year total banner */}
                {selectedQuarterFilter !== 'ALL' && (
                  <div style={{
                    marginBottom: '14px',
                    padding: '10px 14px',
                    backgroundColor: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#1e40af',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '8px'
                  }}>
                    <span>
                      📊 <strong>Full Year FY {selectedFinancialYear} Consolidated Total (કુલ વાર્ષિક હિસાબ):</strong> Gross ₹{allQuarters.reduce((acc, q) => acc + q.grossSales, 0).toLocaleString('en-IN')} • Net Bank Transfer <strong>₹{allQuarters.reduce((acc, q) => acc + q.netPayout, 0).toLocaleString('en-IN')}</strong> (across 3 Settled Quarters)
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedQuarterFilter('ALL')}
                      style={{
                        background: '#2563eb',
                        color: '#ffffff',
                        border: 'none',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: '800',
                        cursor: 'pointer'
                      }}
                    >
                      View All Quarters Total →
                    </button>
                  </div>
                )}

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '14px'
                }}>
                  {/* Period Gross Sales */}
                  <div style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    padding: '16px 18px',
                    border: '1px solid #e2e8f0'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>
                      <span>{selectedQ ? `Q${selectedQ.quarter} Delivered GMV` : `Consolidated Gross Sales (કુલ વાર્ષિક વેચાણ)`}</span>
                      <DollarSign size={16} style={{ color: '#10b981' }} />
                    </div>
                    <div style={{ fontSize: '24px', fontWeight: '900', color: '#0f172a', marginTop: '6px' }}>
                      ₹{displayGrossSales.toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: '11px', color: '#10b981', fontWeight: '700', marginTop: '4px' }}>
                      {selectedQ ? `${displayOrderCount} fulfilled packages` : `All 4 Quarters Combined Total`}
                    </div>
                  </div>

                  {/* Admin Commission Cut */}
                  <div style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    padding: '16px 18px',
                    border: '1px solid #e2e8f0'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>
                      <span>Marketplace Cut ({fin.commRate}%)</span>
                      <Percent size={16} style={{ color: '#ff3e6c' }} />
                    </div>
                    <div style={{ fontSize: '24px', fontWeight: '900', color: '#ff3e6c', marginTop: '6px' }}>
                      -₹{displayCommissionCut.toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                      Contractual platform cut
                    </div>
                  </div>

                  {/* Net Payout to Seller */}
                  <div style={{
                    backgroundColor: '#f0fdf4',
                    borderRadius: '12px',
                    padding: '16px 18px',
                    border: '1px solid #bbf7d0'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#15803d', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase' }}>
                      <span>{selectedQ ? `Net Seller Transfer (ચોખ્ખી આવક)` : `Consolidated Net Payout (કુલ ચોખ્ખી આવક)`}</span>
                      <TrendingUp size={16} style={{ color: '#15803d' }} />
                    </div>
                    <div style={{ fontSize: '24px', fontWeight: '900', color: '#15803d', marginTop: '6px' }}>
                      ₹{displayNetPayout.toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: '11px', color: '#166534', fontWeight: '700', marginTop: '4px' }}>
                      {selectedQ ? 'Direct credit to beneficiary A/C' : 'Total transferred across all quarters to bank'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Beneficiary Bank Account On File */}
              <div style={{
                backgroundColor: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                padding: '20px 24px',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '16px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '12px',
                    backgroundColor: '#eff6ff',
                    color: '#2563eb',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <CreditCard size={24} />
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>
                      Target Payout Bank Account (Admin Direct Credit)
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: '900', color: '#0f172a', marginTop: '2px' }}>
                      {currentSeller.bankDetails?.bankName || 'HDFC Bank Ltd'}
                    </div>
                    <div style={{ fontSize: '12px', color: '#475569', fontFamily: 'monospace', marginTop: '2px' }}>
                      A/C: ••••{(currentSeller.bankDetails?.accountNumber || '918237461928').slice(-4)} • IFSC: {currentSeller.bankDetails?.ifsc || 'HDFC0001824'}
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'flex-end' }}>
                    <span style={{
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: '800',
                      backgroundColor: '#ecfdf5',
                      color: '#059669',
                      border: '1px solid #a7f3d0'
                    }}>
                      ✓ VERIFIED BENEFICIARY
                    </span>
                    <button
                      onClick={handleOpenBankModal}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: '700',
                        backgroundColor: '#f1f5f9',
                        color: '#2563eb',
                        border: '1px solid #cbd5e1',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                      title="Update direct deposit bank account"
                    >
                      <Edit3 size={12} />
                      Update A/C
                    </button>
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                    Holder: {currentSeller.bankDetails?.holderName || currentSeller.businessName || currentSeller.tradeName}
                  </div>
                </div>
              </div>

              {/* Past Settlement Statements & History */}
              <div style={{
                backgroundColor: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                overflow: 'hidden'
              }}>
                <div style={{
                  padding: '16px 20px',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: '#f8fafc'
                }}>
                  <div>
                    <h4 style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                      Past Payout Settlement Statements & Receipts ({history.length})
                    </h4>
                    <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                      {selectedQuarterFilter !== 'ALL' 
                        ? `Showing statements for Q${selectedQuarterFilter} ${selectedFinancialYear}` 
                        : 'Official settlement ledger records and bank UTR reference numbers'}
                    </div>
                  </div>
                </div>

                {(() => {
                  const filteredHistory = history.filter(h => {
                    if (selectedQuarterFilter === 'ALL') return true;
                    return h.periodLabel && (h.periodLabel.includes(`Q${selectedQuarterFilter}`) || h.periodLabel.includes(`Quarter ${selectedQuarterFilter}`));
                  });

                  if (filteredHistory.length === 0) {
                    return (
                      <div style={{ padding: '36px 20px', textAlign: 'center', color: '#64748b' }}>
                        <p style={{ fontWeight: '700' }}>
                          {selectedQuarterFilter !== 'ALL' 
                            ? `No payout statements recorded for Q${selectedQuarterFilter} ${selectedFinancialYear} yet.` 
                            : 'No past payout statements recorded yet.'}
                        </p>
                        <p style={{ fontSize: '12px', marginTop: '4px' }}>
                          Settlement statements will appear here once Admin completes the bank remittance for this cycle.
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#ffffff', borderBottom: '2px solid #e2e8f0', color: '#64748b', fontSize: '11px', textTransform: 'uppercase' }}>
                            <th style={{ padding: '12px 18px' }}>Settlement Period</th>
                            <th style={{ padding: '12px 16px' }}>Gross Sales</th>
                            <th style={{ padding: '12px 16px' }}>Commission Cut</th>
                            <th style={{ padding: '12px 16px' }}>Net Transferred</th>
                            <th style={{ padding: '12px 16px' }}>Bank UTR / Ref</th>
                            <th style={{ padding: '12px 16px' }}>Status</th>
                            <th style={{ padding: '12px 18px', textAlign: 'right' }}>Receipt</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredHistory.map((h, idx) => (
                          <tr key={h.settlementId || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '14px 18px' }}>
                              <div style={{ fontWeight: '800', color: '#0f172a' }}>
                                {h.periodLabel || 'Quarterly Cycle'}
                              </div>
                              <div style={{ fontSize: '11px', color: '#64748b', fontFamily: 'monospace', marginTop: '2px' }}>
                                {h.settlementId} • {h.transferredAt ? new Date(h.transferredAt).toLocaleDateString('en-IN') : 'Completed'}
                              </div>
                            </td>
                            <td style={{ padding: '14px 16px', fontWeight: '700', color: '#0f172a' }}>
                              ₹{(h.grossSales || 0).toLocaleString('en-IN')}
                            </td>
                            <td style={{ padding: '14px 16px', color: '#ff3e6c', fontWeight: '700' }}>
                              -₹{(h.commissionCut || 0).toLocaleString('en-IN')} ({h.commissionRate || 10}%)
                            </td>
                            <td style={{ padding: '14px 16px', color: '#059669', fontWeight: '900', fontSize: '15px' }}>
                              ₹{(h.netPayout || 0).toLocaleString('en-IN')}
                            </td>
                            <td style={{ padding: '14px 16px', fontFamily: 'monospace', fontSize: '12px', color: '#475569' }}>
                              {h.utrNumber || 'HDFC91823746'}
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              <span style={{
                                padding: '3px 8px',
                                borderRadius: '5px',
                                fontSize: '11px',
                                fontWeight: '800',
                                backgroundColor: '#dcfce7',
                                color: '#15803d'
                              }}>
                                ✓ TRANSFERRED
                              </span>
                            </td>
                            <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                              <button
                                onClick={() => {
                                  setSelectedVoucherForPrint({
                                    ...h,
                                    seller: currentSeller
                                  });
                                }}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  padding: '6px 12px',
                                  borderRadius: '6px',
                                  fontSize: '11px',
                                  fontWeight: '800',
                                  backgroundColor: '#eff6ff',
                                  border: '1px solid #bfdbfe',
                                  cursor: 'pointer',
                                  color: '#2563eb'
                                }}
                              >
                                <FileText size={13} />
                                View Voucher
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>
          </div>
          );
        })()}

      </div>

      {/* ========================================================= */}
      {/* MODAL 1: ADD PRODUCT FOR THIS SELLER                      */}
      {/* ========================================================= */}
      {showAddProductModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.65)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            width: '600px',
            maxWidth: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '28px',
            boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
            position: 'relative'
          }}>
            <button
              onClick={() => setShowAddProductModal(false)}
              style={{ position: 'absolute', top: '18px', right: '18px', color: '#64748b' }}
            >
              <X size={20} />
            </button>

            <h3 style={{ fontSize: '20px', fontWeight: '900', color: '#0f172a', marginBottom: '4px' }}>
              Add New Product to {currentSeller.tradeName}
            </h3>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '16px' }}>
              This product will be listed exclusively under your merchant store and split shipments.
            </p>

            {/* Merchant Identity Lock Notice */}
            <div style={{
              backgroundColor: '#f8fafc',
              border: '1px solid #cbd5e1',
              borderRadius: '10px',
              padding: '10px 14px',
              marginBottom: '18px',
              fontSize: '12px',
              color: '#334155',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Store size={15} style={{ color: '#2563eb' }} />
                <span>Store Identity: <strong>{currentSeller.tradeName}</strong> (<code>{currentSeller.sellerId}</code>)</span>
              </div>
              <span style={{ fontSize: '10px', fontWeight: '900', color: '#059669', backgroundColor: '#ecfdf5', padding: '2px 8px', borderRadius: '4px', letterSpacing: '0.5px' }}>
                LOCKED TO OWN STORE
              </span>
            </div>

            <form onSubmit={handleCreateSellerProduct}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Product Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Pure Cotton Slim Fit Casual Shirt"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Brand Name *
                  </label>
                  <input
                    type="text"
                    value={newBrand}
                    onChange={(e) => setNewBrand(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Category *
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => {
                      const cat = e.target.value;
                      setNewCategory(cat);
                      if (cat === 'footwear') {
                        setSelectedSizes(['UK 7', 'UK 8', 'UK 9', 'UK 10']);
                      } else if (cat === 'electronics') {
                        setSelectedSizes(['128 GB', '256 GB']);
                      } else {
                        setSelectedSizes(['M', 'L', 'XL']);
                      }
                    }}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#ffffff' }}
                  >
                    {categories.filter(c => c.slug !== 'all').map(cat => (
                      <option key={cat.slug || cat._id} value={cat.slug}>
                        {cat.name} ({cat.commissionRate || 10}% Commission)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    placeholder="1899"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    MRP (₹) *
                  </label>
                  <input
                    type="number"
                    placeholder="3499"
                    value={newMrp}
                    onChange={(e) => setNewMrp(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Initial Stock *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={newStock}
                    onChange={(e) => setNewStock(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    required
                  />
                </div>
              </div>

              <ProductImageManager
                images={newImages}
                primaryIndex={primaryImageIndex}
                onChangeImages={setNewImages}
                onChangePrimaryIndex={setPrimaryImageIndex}
                category={newCategory}
              />

              {/* Product Video & 360 Demo Manager */}
              <ProductVideoManager
                videoUrl={newVideo}
                onChangeVideo={setNewVideo}
              />

              {/* Category-Specific Size & Variant Manager */}
              <div style={{
                marginBottom: '16px',
                padding: '14px',
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                border: '1px solid #e2e8f0'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <label style={{ fontSize: '12px', fontWeight: '800', color: '#1e293b' }}>
                    Available Sizes for this Product *
                  </label>
                  <span style={{ fontSize: '11px', color: '#64748b' }}>
                    Unselected sizes will be disabled on storefront
                  </span>
                </div>

                {/* Preset Chips according to category */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  {(newCategory === 'footwear' 
                    ? ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11', 'UK 12']
                    : (newCategory === 'electronics'
                      ? ['64 GB', '128 GB', '256 GB', '512 GB', '1 TB']
                      : ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL']
                    )
                  ).map(preset => {
                    const active = selectedSizes.includes(preset);
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleToggleSize(preset)}
                        style={{
                          padding: '6px 14px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: '800',
                          border: active ? '2px solid #ff3e6c' : '1px solid #cbd5e1',
                          backgroundColor: active ? '#fff0f3' : '#ffffff',
                          color: active ? '#ff3e6c' : '#475569',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {active ? `✓ ${preset}` : `+ ${preset}`}
                      </button>
                    );
                  })}
                </div>

                {/* Custom Size Addition */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '14px' }}>
                  <input
                    type="text"
                    placeholder="Add custom size (e.g. 28, 30, Free Size)"
                    value={customSizeInput}
                    onChange={(e) => setCustomSizeInput(e.target.value)}
                    style={{ flex: 1, padding: '7px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomSize();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomSize}
                    style={{
                      padding: '7px 14px',
                      backgroundColor: '#0f172a',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    + Add Size
                  </button>
                </div>
              </div>

              {/* Optional Color Options Manager with Visual Color Picker for Add Product */}
              <div style={{
                marginBottom: '16px',
                padding: '16px',
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                border: '1px solid #e2e8f0'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '800', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>🎨 Product Colors & Shades</span>
                    <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '500' }}>(Optional)</span>
                  </label>
                  <span style={{ fontSize: '11px', color: selectedColors.length > 0 ? '#ff3e6c' : '#64748b', fontWeight: '700' }}>
                    {selectedColors.length > 0 ? `✓ ${selectedColors.length} colors selected` : 'No color specified (Standard)'}
                  </span>
                </div>

                {/* Popular Preset Color Chips */}
                <div style={{ marginBottom: '12px' }}>
                  <div style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '6px', textTransform: 'uppercase' }}>
                    Quick Presets:
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {COLOR_PRESETS.map(preset => {
                      const active = selectedColors.includes(preset.name);
                      return (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => handleToggleColor(preset.name)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '5px 12px 5px 8px',
                            borderRadius: '20px',
                            fontSize: '12px',
                            fontWeight: '700',
                            border: active ? '2px solid #ff3e6c' : '1px solid #cbd5e1',
                            backgroundColor: active ? '#fff0f3' : '#ffffff',
                            color: active ? '#ff3e6c' : '#475569',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <span style={{
                            width: '12px',
                            height: '12px',
                            borderRadius: '50%',
                            backgroundColor: preset.hex,
                            border: `1px solid ${preset.border || '#cbd5e1'}`,
                            display: 'inline-block'
                          }} />
                          <span>{active ? `✓ ${preset.name}` : `+ ${preset.name}`}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Visual Color Picker & Custom Color Input */}
                <div style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <label 
                      htmlFor="seller-new-color-picker" 
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '6px', 
                        cursor: 'pointer', 
                        padding: '4px 8px', 
                        borderRadius: '6px', 
                        border: '1px solid #cbd5e1',
                        backgroundColor: '#f8fafc',
                        fontSize: '11px',
                        fontWeight: '700',
                        color: '#334155'
                      }}
                      title="Click to open Color Picker"
                    >
                      <input
                        id="seller-new-color-picker"
                        type="color"
                        value={pickerColor}
                        onChange={(e) => {
                          const hex = e.target.value;
                          setPickerColor(hex);
                          setCustomColorInput(getClosestColorName(hex));
                        }}
                        style={{
                          width: '24px',
                          height: '24px',
                          padding: 0,
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          backgroundColor: 'transparent'
                        }}
                      />
                      <span>Color Picker</span>
                      <span style={{ 
                        width: '14px', 
                        height: '14px', 
                        borderRadius: '50%', 
                        backgroundColor: pickerColor, 
                        border: '1px solid #94a3b8',
                        display: 'inline-block'
                      }} />
                    </label>
                  </div>

                  <input
                    type="text"
                    placeholder="Color name or hex (e.g. Sierra Blue, #60a5fa, Burgundy)"
                    value={customColorInput}
                    onChange={(e) => setCustomColorInput(e.target.value)}
                    style={{
                      flex: 1,
                      minWidth: '180px',
                      padding: '7px 12px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      fontSize: '12px'
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomColor();
                      }
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => {
                      if (!customColorInput.trim()) {
                        const autoName = getClosestColorName(pickerColor);
                        if (!selectedColors.includes(autoName)) {
                          setSelectedColors(prev => [...prev, autoName]);
                        }
                      } else {
                        handleAddCustomColor();
                      }
                    }}
                    style={{
                      padding: '7px 14px',
                      backgroundColor: '#0f172a',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    + Add Color
                  </button>
                </div>

                {/* Active Selected Colors Tags */}
                {selectedColors.length > 0 && (
                  <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed #cbd5e1', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '11px', fontWeight: '800', color: '#475569', marginRight: '4px' }}>
                      Selected:
                    </span>
                    {selectedColors.map(c => {
                      const hex = getColorHex(c);
                      const isLight = isLightColor(c);
                      return (
                        <span
                          key={c}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            backgroundColor: '#ffffff',
                            border: '1px solid #cbd5e1',
                            borderRadius: '16px',
                            padding: '3px 8px 3px 6px',
                            fontSize: '11px',
                            fontWeight: '700',
                            color: '#0f172a',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.04)'
                          }}
                        >
                          <span style={{
                            width: '10px',
                            height: '10px',
                            borderRadius: '50%',
                            backgroundColor: hex,
                            border: isLight ? '1px solid #94a3b8' : '1px solid rgba(0,0,0,0.15)'
                          }} />
                          <span>{c}</span>
                          <button
                            type="button"
                            onClick={() => handleToggleColor(c)}
                            style={{
                              border: 'none',
                              background: 'none',
                              color: '#94a3b8',
                              cursor: 'pointer',
                              fontSize: '11px',
                              padding: '0 2px',
                              lineHeight: 1
                            }}
                            title={`Remove ${c}`}
                          >
                            ✕
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Variant Stock Allocation Matrix (Color × Size Stock Breakdown) */}
              <div style={{
                marginBottom: '16px',
                padding: '16px',
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                border: '1.5px solid #e2e8f0',
                boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '15px' }}>📦</span>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>
                        Variant Stock Allocation {selectedColors.length > 0 ? '(Color × Size Matrix)' : '(Size Stock)'}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        Specify stock for each variant. Sizes with 0 pcs will be marked as Out of Stock for that specific color.
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = {};
                        if (selectedColors.length > 0 && selectedSizes.length > 0) {
                          selectedColors.forEach(c => {
                            selectedSizes.forEach(sz => {
                              updated[`${c}_${sz}`] = 10;
                            });
                          });
                        } else if (selectedSizes.length > 0) {
                          selectedSizes.forEach(sz => {
                            updated[sz] = 10;
                          });
                        }
                        setVariantStocks(prev => ({ ...prev, ...updated }));
                        setSizeStocks(prev => ({ ...prev, ...updated }));
                      }}
                      style={{
                        padding: '4px 10px',
                        backgroundColor: '#f1f5f9',
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: '700',
                        color: '#334155',
                        cursor: 'pointer'
                      }}
                      title="Set all variant stock quantities to 10"
                    >
                      ⚡ Set All to 10
                    </button>
                    <span style={{ 
                      fontSize: '12px', 
                      color: '#059669', 
                      fontWeight: '800', 
                      backgroundColor: '#ecfdf5', 
                      padding: '4px 10px', 
                      borderRadius: '6px',
                      border: '1px solid #a7f3d0'
                    }}>
                      Total Stock: {
                        selectedColors.length > 0 && selectedSizes.length > 0
                          ? selectedColors.reduce((sum, c) => 
                              sum + selectedSizes.reduce((sSum, sz) => 
                                sSum + (variantStocks[`${c}_${sz}`] !== undefined ? Number(variantStocks[`${c}_${sz}`]) : (sizeStocks[sz] !== undefined ? Number(sizeStocks[sz]) : 10)), 0), 0)
                          : (selectedSizes.length > 0
                              ? selectedSizes.reduce((sum, sz) => sum + (sizeStocks[sz] !== undefined ? Number(sizeStocks[sz]) : 10), 0)
                              : (Number(newStock) || 0))
                      } units
                    </span>
                  </div>
                </div>

                {selectedColors.length > 0 && selectedSizes.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '12px' }}>
                    {selectedColors.map(colorName => {
                      const hex = getColorHex(colorName);
                      const isLight = isLightColor(colorName);
                      const colorTotal = selectedSizes.reduce((sum, sz) => {
                        const v = variantStocks[`${colorName}_${sz}`] !== undefined 
                          ? Number(variantStocks[`${colorName}_${sz}`]) 
                          : (sizeStocks[sz] !== undefined ? Number(sizeStocks[sz]) : 10);
                        return sum + v;
                      }, 0);

                      return (
                        <div 
                          key={colorName}
                          style={{
                            backgroundColor: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            borderRadius: '10px',
                            padding: '12px 14px'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', flexWrap: 'wrap', gap: '6px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{
                                width: '14px',
                                height: '14px',
                                borderRadius: '50%',
                                backgroundColor: hex,
                                border: isLight ? '1px solid #94a3b8' : '1px solid rgba(0,0,0,0.2)',
                                display: 'inline-block'
                              }} />
                              <span style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>
                                Color: {colorName}
                              </span>
                              <span style={{ fontSize: '11px', color: colorTotal > 0 ? '#059669' : '#ef4444', fontWeight: '700', backgroundColor: colorTotal > 0 ? '#ecfdf5' : '#fef2f2', padding: '1px 7px', borderRadius: '4px' }}>
                                {colorTotal} pcs
                              </span>
                            </div>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setVariantStocks(prev => {
                                    const next = { ...prev };
                                    selectedSizes.forEach(sz => {
                                      next[`${colorName}_${sz}`] = 10;
                                    });
                                    return next;
                                  });
                                }}
                                style={{
                                  padding: '2px 8px',
                                  fontSize: '10px',
                                  fontWeight: '700',
                                  backgroundColor: '#ffffff',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  color: '#334155'
                                }}
                              >
                                All 10
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setVariantStocks(prev => {
                                    const next = { ...prev };
                                    selectedSizes.forEach(sz => {
                                      next[`${colorName}_${sz}`] = 0;
                                    });
                                    return next;
                                  });
                                }}
                                style={{
                                  padding: '2px 8px',
                                  fontSize: '10px',
                                  fontWeight: '700',
                                  backgroundColor: '#ffffff',
                                  border: '1px solid #fca5a5',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  color: '#dc2626'
                                }}
                              >
                                Set 0 (OOS)
                              </button>
                            </div>
                          </div>

                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
                            gap: '8px'
                          }}>
                            {selectedSizes.map(sz => {
                              const key = `${colorName}_${sz}`;
                              const qty = variantStocks[key] !== undefined 
                                ? variantStocks[key] 
                                : (sizeStocks[sz] !== undefined ? sizeStocks[sz] : 10);
                              const isZero = Number(qty) === 0;

                              return (
                                <div
                                  key={sz}
                                  style={{
                                    backgroundColor: isZero ? '#fff5f5' : '#ffffff',
                                    border: isZero ? '1.5px solid #fca5a5' : '1px solid #cbd5e1',
                                    borderRadius: '8px',
                                    padding: '6px 8px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '4px'
                                  }}
                                >
                                  <div>
                                    <div style={{ fontSize: '11px', fontWeight: '800', color: isZero ? '#dc2626' : '#ff3e6c' }}>
                                      {sz}
                                    </div>
                                    <span style={{ fontSize: '9px', fontWeight: '700', color: isZero ? '#ef4444' : '#059669' }}>
                                      {isZero ? 'Out of Stock' : 'In Stock'}
                                    </span>
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                                    <input
                                      type="number"
                                      min="0"
                                      value={qty}
                                      onChange={(e) => {
                                        const val = Math.max(0, parseInt(e.target.value) || 0);
                                        setVariantStocks(prev => ({ ...prev, [key]: val }));
                                      }}
                                      style={{
                                        width: '46px',
                                        padding: '3px 4px',
                                        borderRadius: '4px',
                                        border: isZero ? '1px solid #ef4444' : '1px solid #94a3b8',
                                        fontSize: '12px',
                                        fontWeight: '800',
                                        textAlign: 'center',
                                        color: isZero ? '#ef4444' : '#0f172a',
                                        backgroundColor: isZero ? '#ffffff' : '#f8fafc'
                                      }}
                                      title={`Stock for ${colorName} - Size ${sz}`}
                                    />
                                    <span style={{ fontSize: '9px', color: '#64748b' }}>pcs</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : selectedSizes.length > 0 ? (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(135px, 1fr))',
                    gap: '8px',
                    marginTop: '10px'
                  }}>
                    {selectedSizes.map(sz => {
                      const qty = sizeStocks[sz] !== undefined ? sizeStocks[sz] : 10;
                      const isZero = Number(qty) === 0;
                      return (
                        <div
                          key={sz}
                          style={{
                            backgroundColor: isZero ? '#fff5f5' : '#f8fafc',
                            border: isZero ? '1px solid #fecaca' : '1px solid #cbd5e1',
                            borderRadius: '8px',
                            padding: '8px 10px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between'
                          }}
                        >
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: '800', color: isZero ? '#ef4444' : '#ff3e6c' }}>
                              {sz}
                            </div>
                            <span style={{ fontSize: '9px', fontWeight: '700', color: isZero ? '#dc2626' : '#059669' }}>
                              {isZero ? 'Out of Stock' : 'In Stock'}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <input
                              type="number"
                              min="0"
                              value={qty}
                              onChange={(e) => {
                                const val = Math.max(0, parseInt(e.target.value) || 0);
                                setSizeStocks(prev => ({ ...prev, [sz]: val }));
                              }}
                              style={{
                                width: '50px',
                                padding: '4px 6px',
                                borderRadius: '4px',
                                border: isZero ? '1px solid #ef4444' : '1px solid #94a3b8',
                                fontSize: '12px',
                                fontWeight: '800',
                                textAlign: 'center',
                                color: isZero ? '#ef4444' : '#0f172a'
                              }}
                              title={`Quantity in stock for size ${sz}`}
                            />
                            <span style={{ fontSize: '10px', color: '#64748b' }}>pcs</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ fontSize: '12px', color: '#64748b', fontStyle: 'italic', marginTop: '8px' }}>
                    Select at least one size or color above to allocate stock quantities.
                  </div>
                )}
              </div>

              {/* Product Specifications & Details (Category-Wise Dynamic) */}
              <div style={{
                marginBottom: '20px',
                padding: '16px',
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                border: '1px solid #e2e8f0'
              }}>
                <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a', marginBottom: '4px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>📋 Specifications for {newCategory.toUpperCase()}</span>
                  <span style={{ fontSize: '11px', color: '#2563eb', fontWeight: '700', backgroundColor: '#eff6ff', padding: '2px 8px', borderRadius: '4px' }}>
                    Category-Specific
                  </span>
                </div>
                <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '14px' }}>
                  Enter specifications tailored for {newCategory} products to display on the storefront product page.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                  {getCategorySpecFields(newCategory).map(field => (
                    <div key={field.key}>
                      <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                        {field.label}
                      </label>
                      <input
                        type="text"
                        placeholder={field.placeholder}
                        value={newSpecs[field.key] !== undefined ? newSpecs[field.key] : (field.key === 'countryOfOrigin' ? 'India' : '')}
                        onChange={(e) => handleSpecChange(field.key, e.target.value)}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* ✨ Dynamic New Arrival Badge & Display Duration Settings for Seller */}
              <div style={{
                marginBottom: '20px',
                padding: '16px',
                backgroundColor: '#fffbeb',
                borderRadius: '12px',
                border: '1px solid #fde68a'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '16px' }}>✨</span>
                    <div>
                      <span style={{ fontSize: '13px', fontWeight: '800', color: '#92400e' }}>
                        New Arrival Badge & Display Duration
                      </span>
                      <span style={{ fontSize: '11px', color: '#b45309', display: 'block' }}>
                        Display "✨ NEW" tag on storefront and auto-expire after selected time
                      </span>
                    </div>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: '700', color: '#78350f' }}>
                    <input
                      type="checkbox"
                      checked={newIsNewArrival}
                      onChange={(e) => setNewIsNewArrival(e.target.checked)}
                      style={{ width: '16px', height: '16px', accentColor: '#d97706', cursor: 'pointer' }}
                    />
                    Enable "✨ NEW" Badge
                  </label>
                </div>

                {newIsNewArrival && (
                  <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px dashed #fcd34d' }}>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#92400e', marginBottom: '8px' }}>
                      Badge Duration (Automatic Expiry):
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px', marginBottom: '10px' }}>
                      {[
                        { id: '3_days', label: '⚡ 3 Days', sub: 'Flash Launch' },
                        { id: '7_days', label: '🗓️ 7 Days', sub: '1 Week Drop' },
                        { id: '15_days', label: '📅 15 Days', sub: '2 Weeks' },
                        { id: '30_days', label: '⭐ 30 Days', sub: '1 Month (Default)' },
                        { id: '60_days', label: '🌟 60 Days', sub: '2 Months' },
                        { id: 'custom', label: '🎯 Custom', sub: 'Pick Expiry Date' }
                      ].map(opt => {
                        const isSelected = newArrivalDuration === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setNewArrivalDuration(opt.id)}
                            style={{
                              padding: '8px 10px',
                              borderRadius: '8px',
                              border: isSelected ? '2px solid #d97706' : '1px solid #fcd34d',
                              backgroundColor: isSelected ? '#fef3c7' : '#ffffff',
                              color: isSelected ? '#78350f' : '#92400e',
                              fontWeight: isSelected ? '800' : '600',
                              cursor: 'pointer',
                              textAlign: 'left',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <div style={{ fontSize: '12px', fontWeight: '800' }}>{opt.label}</div>
                            <div style={{ fontSize: '10px', opacity: 0.85 }}>{opt.sub}</div>
                          </button>
                        );
                      })}
                    </div>

                    {newArrivalDuration === 'custom' && (
                      <div style={{ marginTop: '10px', backgroundColor: '#ffffff', padding: '10px 12px', borderRadius: '8px', border: '1px solid #fcd34d' }}>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#78350f', marginBottom: '4px' }}>
                          Custom Badge Expiry Date (Optional):
                        </label>
                        <input
                          type="date"
                          value={newArrivalExpiresAt}
                          onChange={(e) => setNewArrivalExpiresAt(e.target.value)}
                          min={new Date().toISOString().slice(0, 10)}
                          style={{
                            width: '100%',
                            padding: '7px 10px',
                            borderRadius: '6px',
                            border: '1px solid #cbd5e1',
                            fontSize: '12px',
                            color: '#0f172a'
                          }}
                        />
                        <span style={{ fontSize: '10px', color: '#92400e', marginTop: '3px', display: 'block' }}>
                          "✨ NEW" badge will automatically expire at 11:59 PM on selected date.
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Product Description
                </label>
                <textarea
                  rows="3"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowAddProductModal(false)}
                  className="btn-secondary"
                  style={{ padding: '9px 18px', fontSize: '13px' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ padding: '9px 24px', fontSize: '13px' }}
                >
                  Publish to My Store
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: EDIT SELLER PRODUCT                              */}
      {/* ========================================================= */}
      {editingProduct && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.65)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            width: '580px',
            maxWidth: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '28px',
            boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
            position: 'relative'
          }}>
            <button
              onClick={() => setEditingProduct(null)}
              style={{ position: 'absolute', top: '18px', right: '18px', color: '#64748b' }}
            >
              <X size={20} />
            </button>

            <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', marginBottom: '16px' }}>
              Edit Store Product
            </h3>

            <form onSubmit={handleUpdateSellerProduct}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Title
                </label>
                <input
                  type="text"
                  value={editingProduct.title || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, title: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    value={editingProduct.price || ''}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setEditingProduct(prev => {
                        const next = { ...prev, price: val };
                        if (val && (!prev.mrp || Number(prev.mrp) <= val)) {
                          next.mrp = Math.round(val * 1.5);
                        }
                        return next;
                      });
                    }}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    required
                  />
                  <span style={{ fontSize: '11px', color: '#64748b', marginTop: '2px', display: 'block' }}>Customer pay price</span>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    MRP (₹) *
                  </label>
                  <input
                    type="number"
                    value={editingProduct.mrp || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, mrp: Number(e.target.value) })}
                    style={{ 
                      width: '100%', 
                      padding: '10px 14px', 
                      borderRadius: '8px', 
                      border: (editingProduct.mrp && Number(editingProduct.mrp) <= Number(editingProduct.price)) ? '1px solid #f87171' : '1px solid #cbd5e1', 
                      fontSize: '13px' 
                    }}
                  />
                  <span style={{ fontSize: '11px', color: '#64748b', marginTop: '2px', display: 'block' }}>Strike-through original price</span>
                </div>

                {/* Live Pricing Preview & Warning */}
                {editingProduct.price && (
                  <div style={{
                    gridColumn: '1 / -1',
                    backgroundColor: (editingProduct.mrp && Number(editingProduct.mrp) <= Number(editingProduct.price)) ? '#fff5f5' : '#fffdf5',
                    border: (editingProduct.mrp && Number(editingProduct.mrp) <= Number(editingProduct.price)) ? '1px solid #fecaca' : '1px solid #fef3c7',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    fontSize: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '8px'
                  }}>
                    {editingProduct.mrp && Number(editingProduct.mrp) <= Number(editingProduct.price) ? (
                      <>
                        <span style={{ color: '#dc2626', fontWeight: '600' }}>
                          ⚠️ MRP (₹{editingProduct.mrp}) must be higher than Selling Price (₹{editingProduct.price}) to show discount & strikethrough!
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingProduct(prev => ({ ...prev, mrp: Math.round(Number(prev.price) * 1.5) }))}
                          style={{
                            padding: '4px 10px',
                            backgroundColor: '#ef4444',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: '700',
                            cursor: 'pointer'
                          }}
                        >
                          Fix MRP to ₹{Math.round(Number(editingProduct.price) * 1.5)}
                        </button>
                      </>
                    ) : (
                      <>
                        <span style={{ color: '#0f172a' }}>
                          🏷️ <strong>Storefront Display:</strong> ₹{Number(editingProduct.price).toLocaleString('en-IN')} <span style={{ textDecoration: 'line-through', color: '#94a3b8' }}>MRP ₹{Number(editingProduct.mrp || Math.round(editingProduct.price * 1.5)).toLocaleString('en-IN')}</span>
                        </span>
                        <span style={{ backgroundColor: '#ff3e6c', color: '#fff', padding: '3px 8px', borderRadius: '4px', fontWeight: '800', fontSize: '11px' }}>
                          Save ₹{((Number(editingProduct.mrp || Math.round(editingProduct.price * 1.5))) - Number(editingProduct.price)).toLocaleString('en-IN')} ({Math.round((((Number(editingProduct.mrp || Math.round(editingProduct.price * 1.5))) - Number(editingProduct.price)) / (Number(editingProduct.mrp || Math.round(editingProduct.price * 1.5)))) * 100)}% OFF)
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Product Multi-Image & Primary Selector for Edit Product */}
              <ProductImageManager
                images={editImages}
                primaryIndex={editPrimaryIndex}
                onChangeImages={setEditImages}
                onChangePrimaryIndex={setEditPrimaryIndex}
                category={editingProduct.category}
              />

              {/* Product Video & 360 Demo Manager */}
              <ProductVideoManager
                videoUrl={editVideo}
                onChangeVideo={setEditVideo}
              />

              {/* Category-Specific Size & Variant Manager for Edit Product */}
              <div style={{
                marginBottom: '18px',
                padding: '14px',
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                border: '1px solid #e2e8f0'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <label style={{ fontSize: '12px', fontWeight: '800', color: '#1e293b' }}>
                    Available Sizes & Stock for this Product *
                  </label>
                  <span style={{ fontSize: '11px', color: '#64748b' }}>
                    Unselected sizes will be disabled on storefront
                  </span>
                </div>

                {/* Preset Chips according to category */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  {(editingProduct.category === 'footwear' 
                    ? ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11', 'UK 12']
                    : (editingProduct.category === 'electronics'
                      ? ['64 GB', '128 GB', '256 GB', '512 GB', '1 TB']
                      : ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL']
                    )
                  ).map(preset => {
                    const active = editSizes.includes(preset);
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleToggleEditSize(preset)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: '800',
                          border: active ? '2px solid #ff3e6c' : '1px solid #cbd5e1',
                          backgroundColor: active ? '#fff0f3' : '#ffffff',
                          color: active ? '#ff3e6c' : '#475569',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {active ? `✓ ${preset}` : `+ ${preset}`}
                      </button>
                    );
                  })}
                </div>

                {/* Custom Size Addition */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '14px' }}>
                  <input
                    type="text"
                    placeholder="Add custom size (e.g. 28, 30, Free Size)"
                    value={editCustomSizeInput}
                    onChange={(e) => setEditCustomSizeInput(e.target.value)}
                    style={{ flex: 1, padding: '7px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddEditCustomSize();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddEditCustomSize}
                    style={{
                      padding: '7px 14px',
                      backgroundColor: '#0f172a',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    + Add Size
                  </button>
                </div>
              </div>

              {/* Optional Color Options Manager with Visual Color Picker for Edit Product */}
              <div style={{
                marginBottom: '16px',
                padding: '16px',
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                border: '1px solid #e2e8f0'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '800', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>🎨 Product Colors & Shades</span>
                    <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '500' }}>(Optional)</span>
                  </label>
                  <span style={{ fontSize: '11px', color: editColors.length > 0 ? '#ff3e6c' : '#64748b', fontWeight: '700' }}>
                    {editColors.length > 0 ? `✓ ${editColors.length} colors selected` : 'No color specified (Standard)'}
                  </span>
                </div>

                {/* Popular Preset Color Chips */}
                <div style={{ marginBottom: '12px' }}>
                  <div style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '6px', textTransform: 'uppercase' }}>
                    Quick Presets:
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {COLOR_PRESETS.map(preset => {
                      const active = editColors.includes(preset.name);
                      return (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => handleToggleEditColor(preset.name)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '5px 12px 5px 8px',
                            borderRadius: '20px',
                            fontSize: '12px',
                            fontWeight: '700',
                            border: active ? '2px solid #ff3e6c' : '1px solid #cbd5e1',
                            backgroundColor: active ? '#fff0f3' : '#ffffff',
                            color: active ? '#ff3e6c' : '#475569',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <span style={{
                            width: '12px',
                            height: '12px',
                            borderRadius: '50%',
                            backgroundColor: preset.hex,
                            border: `1px solid ${preset.border || '#cbd5e1'}`,
                            display: 'inline-block'
                          }} />
                          <span>{active ? `✓ ${preset.name}` : `+ ${preset.name}`}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Visual Color Picker & Custom Color Input */}
                <div style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <label 
                      htmlFor="seller-edit-color-picker" 
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '6px', 
                        cursor: 'pointer', 
                        padding: '4px 8px', 
                        borderRadius: '6px', 
                        border: '1px solid #cbd5e1',
                        backgroundColor: '#f8fafc',
                        fontSize: '11px',
                        fontWeight: '700',
                        color: '#334155'
                      }}
                      title="Click to open Color Picker"
                    >
                      <input
                        id="seller-edit-color-picker"
                        type="color"
                        value={editPickerColor}
                        onChange={(e) => {
                          const hex = e.target.value;
                          setEditPickerColor(hex);
                          setEditCustomColorInput(getClosestColorName(hex));
                        }}
                        style={{
                          width: '24px',
                          height: '24px',
                          padding: 0,
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          backgroundColor: 'transparent'
                        }}
                      />
                      <span>Color Picker</span>
                      <span style={{ 
                        width: '14px', 
                        height: '14px', 
                        borderRadius: '50%', 
                        backgroundColor: editPickerColor, 
                        border: '1px solid #94a3b8',
                        display: 'inline-block'
                      }} />
                    </label>
                  </div>

                  <input
                    type="text"
                    placeholder="Color name or hex (e.g. Space Grey, Crimson Red, Gold, #7c3aed)"
                    value={editCustomColorInput}
                    onChange={(e) => setEditCustomColorInput(e.target.value)}
                    style={{
                      flex: 1,
                      minWidth: '180px',
                      padding: '7px 12px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      fontSize: '12px'
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddEditCustomColor();
                      }
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => {
                      if (!editCustomColorInput.trim()) {
                        const autoName = getClosestColorName(editPickerColor);
                        if (!editColors.includes(autoName)) {
                          setEditColors(prev => [...prev, autoName]);
                        }
                      } else {
                        handleAddEditCustomColor();
                      }
                    }}
                    style={{
                      padding: '7px 14px',
                      backgroundColor: '#0f172a',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    + Add Color
                  </button>
                </div>

                {/* Active Selected Colors Tags */}
                {editColors.length > 0 && (
                  <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed #cbd5e1', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '11px', fontWeight: '800', color: '#475569', marginRight: '4px' }}>
                      Selected:
                    </span>
                    {editColors.map(c => {
                      const hex = getColorHex(c);
                      const isLight = isLightColor(c);
                      return (
                        <span
                          key={c}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            backgroundColor: '#ffffff',
                            border: '1px solid #cbd5e1',
                            borderRadius: '16px',
                            padding: '3px 8px 3px 6px',
                            fontSize: '11px',
                            fontWeight: '700',
                            color: '#0f172a',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.04)'
                          }}
                        >
                          <span style={{
                            width: '10px',
                            height: '10px',
                            borderRadius: '50%',
                            backgroundColor: hex,
                            border: isLight ? '1px solid #94a3b8' : '1px solid rgba(0,0,0,0.15)'
                          }} />
                          <span>{c}</span>
                          <button
                            type="button"
                            onClick={() => handleToggleEditColor(c)}
                            style={{
                              border: 'none',
                              background: 'none',
                              color: '#94a3b8',
                              cursor: 'pointer',
                              fontSize: '11px',
                              padding: '0 2px',
                              lineHeight: 1
                            }}
                            title={`Remove ${c}`}
                          >
                            ✕
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Variant Stock Allocation Matrix (Color × Size Stock Breakdown) */}
              <div style={{
                marginBottom: '16px',
                padding: '16px',
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                border: '1.5px solid #e2e8f0',
                boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '15px' }}>📦</span>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>
                        Variant Stock Allocation {editColors.length > 0 ? '(Color × Size Matrix)' : '(Size Stock)'}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        Specify stock for each variant. Sizes with 0 pcs will be marked as Out of Stock for that specific color.
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = {};
                        if (editColors.length > 0 && editSizes.length > 0) {
                          editColors.forEach(c => {
                            editSizes.forEach(sz => {
                              updated[`${c}_${sz}`] = 10;
                            });
                          });
                        } else if (editSizes.length > 0) {
                          editSizes.forEach(sz => {
                            updated[sz] = 10;
                          });
                        }
                        setEditVariantStocks(prev => ({ ...prev, ...updated }));
                        setEditSizeStocks(prev => ({ ...prev, ...updated }));
                      }}
                      style={{
                        padding: '4px 10px',
                        backgroundColor: '#f1f5f9',
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: '700',
                        color: '#334155',
                        cursor: 'pointer'
                      }}
                      title="Set all variant stock quantities to 10"
                    >
                      ⚡ Set All to 10
                    </button>
                    <span style={{ 
                      fontSize: '12px', 
                      color: '#059669', 
                      fontWeight: '800', 
                      backgroundColor: '#ecfdf5', 
                      padding: '4px 10px', 
                      borderRadius: '6px',
                      border: '1px solid #a7f3d0'
                    }}>
                      Total Stock: {
                        editColors.length > 0 && editSizes.length > 0
                          ? editColors.reduce((sum, c) => 
                              sum + editSizes.reduce((sSum, sz) => 
                                sSum + (editVariantStocks[`${c}_${sz}`] !== undefined ? Number(editVariantStocks[`${c}_${sz}`]) : (editSizeStocks[sz] !== undefined ? Number(editSizeStocks[sz]) : 10)), 0), 0)
                          : (editSizes.length > 0
                              ? editSizes.reduce((sum, sz) => sum + (editSizeStocks[sz] !== undefined ? Number(editSizeStocks[sz]) : 10), 0)
                              : (Number(editingProduct.stock) || 0))
                      } units
                    </span>
                  </div>
                </div>

                {editColors.length > 0 && editSizes.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '12px' }}>
                    {editColors.map(colorName => {
                      const hex = getColorHex(colorName);
                      const isLight = isLightColor(colorName);
                      const colorTotal = editSizes.reduce((sum, sz) => {
                        const v = editVariantStocks[`${colorName}_${sz}`] !== undefined 
                          ? Number(editVariantStocks[`${colorName}_${sz}`]) 
                          : (editSizeStocks[sz] !== undefined ? Number(editSizeStocks[sz]) : 10);
                        return sum + v;
                      }, 0);

                      return (
                        <div 
                          key={colorName}
                          style={{
                            backgroundColor: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            borderRadius: '10px',
                            padding: '12px 14px'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', flexWrap: 'wrap', gap: '6px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{
                                width: '14px',
                                height: '14px',
                                borderRadius: '50%',
                                backgroundColor: hex,
                                border: isLight ? '1px solid #94a3b8' : '1px solid rgba(0,0,0,0.2)',
                                display: 'inline-block'
                              }} />
                              <span style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>
                                Color: {colorName}
                              </span>
                              <span style={{ fontSize: '11px', color: colorTotal > 0 ? '#059669' : '#ef4444', fontWeight: '700', backgroundColor: colorTotal > 0 ? '#ecfdf5' : '#fef2f2', padding: '1px 7px', borderRadius: '4px' }}>
                                {colorTotal} pcs
                              </span>
                            </div>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditVariantStocks(prev => {
                                    const next = { ...prev };
                                    editSizes.forEach(sz => {
                                      next[`${colorName}_${sz}`] = 10;
                                    });
                                    return next;
                                  });
                                }}
                                style={{
                                  padding: '2px 8px',
                                  fontSize: '10px',
                                  fontWeight: '700',
                                  backgroundColor: '#ffffff',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  color: '#334155'
                                }}
                              >
                                All 10
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditVariantStocks(prev => {
                                    const next = { ...prev };
                                    editSizes.forEach(sz => {
                                      next[`${colorName}_${sz}`] = 0;
                                    });
                                    return next;
                                  });
                                }}
                                style={{
                                  padding: '2px 8px',
                                  fontSize: '10px',
                                  fontWeight: '700',
                                  backgroundColor: '#ffffff',
                                  border: '1px solid #fca5a5',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  color: '#dc2626'
                                }}
                              >
                                Set 0 (OOS)
                              </button>
                            </div>
                          </div>

                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
                            gap: '8px'
                          }}>
                            {editSizes.map(sz => {
                              const key = `${colorName}_${sz}`;
                              const qty = editVariantStocks[key] !== undefined 
                                ? editVariantStocks[key] 
                                : (editSizeStocks[sz] !== undefined ? editSizeStocks[sz] : 10);
                              const isZero = Number(qty) === 0;

                              return (
                                <div
                                  key={sz}
                                  style={{
                                    backgroundColor: isZero ? '#fff5f5' : '#ffffff',
                                    border: isZero ? '1.5px solid #fca5a5' : '1px solid #cbd5e1',
                                    borderRadius: '8px',
                                    padding: '6px 8px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '4px'
                                  }}
                                >
                                  <div>
                                    <div style={{ fontSize: '11px', fontWeight: '800', color: isZero ? '#dc2626' : '#ff3e6c' }}>
                                      {sz}
                                    </div>
                                    <span style={{ fontSize: '9px', fontWeight: '700', color: isZero ? '#ef4444' : '#059669' }}>
                                      {isZero ? 'Out of Stock' : 'In Stock'}
                                    </span>
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                                    <input
                                      type="number"
                                      min="0"
                                      value={qty}
                                      onChange={(e) => {
                                        const val = Math.max(0, parseInt(e.target.value) || 0);
                                        setEditVariantStocks(prev => ({ ...prev, [key]: val }));
                                      }}
                                      style={{
                                        width: '46px',
                                        padding: '3px 4px',
                                        borderRadius: '4px',
                                        border: isZero ? '1px solid #ef4444' : '1px solid #94a3b8',
                                        fontSize: '12px',
                                        fontWeight: '800',
                                        textAlign: 'center',
                                        color: isZero ? '#ef4444' : '#0f172a',
                                        backgroundColor: isZero ? '#ffffff' : '#f8fafc'
                                      }}
                                      title={`Stock for ${colorName} - Size ${sz}`}
                                    />
                                    <span style={{ fontSize: '9px', color: '#64748b' }}>pcs</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : editSizes.length > 0 ? (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(135px, 1fr))',
                    gap: '8px',
                    marginTop: '10px'
                  }}>
                    {editSizes.map(sz => {
                      const qty = editSizeStocks[sz] !== undefined ? editSizeStocks[sz] : 10;
                      const isZero = Number(qty) === 0;
                      return (
                        <div
                          key={sz}
                          style={{
                            backgroundColor: isZero ? '#fff5f5' : '#f8fafc',
                            border: isZero ? '1px solid #fecaca' : '1px solid #cbd5e1',
                            borderRadius: '8px',
                            padding: '8px 10px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between'
                          }}
                        >
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: '800', color: isZero ? '#ef4444' : '#ff3e6c' }}>
                              {sz}
                            </div>
                            <span style={{ fontSize: '9px', fontWeight: '700', color: isZero ? '#dc2626' : '#059669' }}>
                              {isZero ? 'Out of Stock' : 'In Stock'}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <input
                              type="number"
                              min="0"
                              value={qty}
                              onChange={(e) => {
                                const val = Math.max(0, parseInt(e.target.value) || 0);
                                setEditSizeStocks(prev => ({ ...prev, [sz]: val }));
                              }}
                              style={{
                                width: '50px',
                                padding: '4px 6px',
                                borderRadius: '4px',
                                border: isZero ? '1px solid #ef4444' : '1px solid #94a3b8',
                                fontSize: '12px',
                                fontWeight: '800',
                                textAlign: 'center',
                                color: isZero ? '#ef4444' : '#0f172a'
                              }}
                              title={`Quantity in stock for size ${sz}`}
                            />
                            <span style={{ fontSize: '10px', color: '#64748b' }}>pcs</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ fontSize: '12px', color: '#64748b', fontStyle: 'italic', marginTop: '8px' }}>
                    Select at least one size or color above to allocate stock quantities.
                  </div>
                )}
              </div>

              {/* Product Specifications & Details (Category-Wise Dynamic) */}
              <div style={{
                marginBottom: '20px',
                padding: '16px',
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                border: '1px solid #e2e8f0'
              }}>
                <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a', marginBottom: '4px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>📋 Specifications for {(editingProduct.category || '').toUpperCase()}</span>
                  <span style={{ fontSize: '11px', color: '#2563eb', fontWeight: '700', backgroundColor: '#eff6ff', padding: '2px 8px', borderRadius: '4px' }}>
                    Category-Specific
                  </span>
                </div>
                <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '14px' }}>
                  Update dynamic specifications tailored for this {editingProduct.category} item.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                  {getCategorySpecFields(editingProduct.category).map(field => {
                    const currentVal = editingProduct.specs?.[field.key] !== undefined
                      ? editingProduct.specs[field.key]
                      : (editingProduct[field.key] !== undefined ? editingProduct[field.key] : (field.key === 'countryOfOrigin' ? 'India' : ''));
                    return (
                      <div key={field.key}>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                          {field.label}
                        </label>
                        <input
                          type="text"
                          placeholder={field.placeholder}
                          value={currentVal || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditingProduct(prev => ({
                              ...prev,
                              specs: { ...(prev.specs || {}), [field.key]: val },
                              [field.key]: val
                            }));
                          }}
                          style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ✨ Dynamic New Arrival Badge & Display Duration Settings for Edit Seller Product */}
              <div style={{
                marginBottom: '20px',
                padding: '16px',
                backgroundColor: '#fffbeb',
                borderRadius: '12px',
                border: '1px solid #fde68a'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '16px' }}>✨</span>
                    <div>
                      <span style={{ fontSize: '13px', fontWeight: '800', color: '#92400e' }}>
                        New Arrival Badge & Display Duration
                      </span>
                      <span style={{ fontSize: '11px', color: '#b45309', display: 'block' }}>
                        Display "✨ NEW" tag on storefront and auto-expire after selected time
                      </span>
                    </div>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: '700', color: '#78350f' }}>
                    <input
                      type="checkbox"
                      checked={editingProduct.isNewArrival !== false}
                      onChange={(e) => setEditingProduct(prev => ({ ...prev, isNewArrival: e.target.checked }))}
                      style={{ width: '16px', height: '16px', accentColor: '#d97706', cursor: 'pointer' }}
                    />
                    Enable "✨ NEW" Badge
                  </label>
                </div>

                {editingProduct.isNewArrival !== false && (
                  <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px dashed #fcd34d' }}>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#92400e', marginBottom: '8px' }}>
                      Badge Duration (Automatic Expiry):
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px', marginBottom: '10px' }}>
                      {[
                        { id: '3_days', label: '⚡ 3 Days', sub: 'Flash Launch' },
                        { id: '7_days', label: '🗓️ 7 Days', sub: '1 Week Drop' },
                        { id: '15_days', label: '📅 15 Days', sub: '2 Weeks' },
                        { id: '30_days', label: '⭐ 30 Days', sub: '1 Month (Default)' },
                        { id: '60_days', label: '🌟 60 Days', sub: '2 Months' },
                        { id: 'custom', label: '🎯 Custom', sub: 'Pick Expiry Date' }
                      ].map(opt => {
                        const currentDur = editingProduct.newArrivalDuration || '30_days';
                        const isSelected = currentDur === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setEditingProduct(prev => ({ ...prev, newArrivalDuration: opt.id }))}
                            style={{
                              padding: '8px 10px',
                              borderRadius: '8px',
                              border: isSelected ? '2px solid #d97706' : '1px solid #fcd34d',
                              backgroundColor: isSelected ? '#fef3c7' : '#ffffff',
                              color: isSelected ? '#78350f' : '#92400e',
                              fontWeight: isSelected ? '800' : '600',
                              cursor: 'pointer',
                              textAlign: 'left',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <div style={{ fontSize: '12px', fontWeight: '800' }}>{opt.label}</div>
                            <div style={{ fontSize: '10px', opacity: 0.85 }}>{opt.sub}</div>
                          </button>
                        );
                      })}
                    </div>

                    {editingProduct.newArrivalDuration === 'custom' && (
                      <div style={{ marginTop: '10px', backgroundColor: '#ffffff', padding: '10px 12px', borderRadius: '8px', border: '1px solid #fcd34d' }}>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#78350f', marginBottom: '4px' }}>
                          Custom Badge Expiry Date (Optional):
                        </label>
                        <input
                          type="date"
                          value={editingProduct.newArrivalExpiresAt ? (typeof editingProduct.newArrivalExpiresAt === 'string' ? editingProduct.newArrivalExpiresAt.slice(0, 10) : new Date(editingProduct.newArrivalExpiresAt).toISOString().slice(0, 10)) : ''}
                          onChange={(e) => setEditingProduct(prev => ({ ...prev, newArrivalExpiresAt: e.target.value }))}
                          min={new Date().toISOString().slice(0, 10)}
                          style={{
                            width: '100%',
                            padding: '7px 10px',
                            borderRadius: '6px',
                            border: '1px solid #cbd5e1',
                            fontSize: '12px',
                            color: '#0f172a'
                          }}
                        />
                        <span style={{ fontSize: '10px', color: '#92400e', marginTop: '3px', display: 'block' }}>
                          "✨ NEW" badge will automatically expire at 11:59 PM on selected date.
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="btn-secondary"
                  style={{ padding: '9px 18px', fontSize: '13px' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ padding: '9px 24px', fontSize: '13px' }}
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: CREATE STORE COUPON                              */}
      {/* ========================================================= */}
      {showAddCouponModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.65)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            width: '560px',
            maxWidth: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '28px',
            boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
            position: 'relative'
          }}>
            <button
              onClick={() => setShowAddCouponModal(false)}
              style={{ position: 'absolute', top: '18px', right: '18px', color: '#64748b' }}
            >
              <X size={20} />
            </button>

            <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0f172a', marginBottom: '4px' }}>
              Create Coupon for {currentSeller.tradeName}
            </h3>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '18px' }}>
              Offer direct discounts on your products to drive customer sales.
            </p>

            <form onSubmit={handleCreateSellerCoupon}>
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Coupon Code *
                  </label>
                  <input
                    type="text"
                    placeholder={`e.g. ${currentSeller.tradeName.slice(0, 4).toUpperCase()}100`}
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', fontWeight: '800', letterSpacing: '0.5px' }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Type *
                  </label>
                  <select
                    value={couponType}
                    onChange={(e) => setCouponType(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: '700' }}
                  >
                    <option value="FLAT">Flat ₹ Amount</option>
                    <option value="PERCENT">Percentage % Off</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Discount Value ({couponType === 'PERCENT' ? '%' : '₹'}) *
                  </label>
                  <input
                    type="number"
                    placeholder="100"
                    value={couponValue}
                    onChange={(e) => setCouponValue(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Min Order Value (₹)
                  </label>
                  <input
                    type="number"
                    value={couponMinOrder}
                    onChange={(e) => setCouponMinOrder(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Description
                </label>
                <input
                  type="text"
                  placeholder="e.g. Special festive discount on all items"
                  value={couponDesc}
                  onChange={(e) => setCouponDesc(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowAddCouponModal(false)}
                  className="btn-secondary"
                  style={{ padding: '9px 18px', fontSize: '13px' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ padding: '9px 24px', fontSize: '13px' }}
                >
                  Activate Store Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 4: REQUEST SPONSORED CAMPAIGN (SELLER)              */}
      {/* ========================================================= */}
      {showAddCampaignModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.65)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            width: '600px',
            maxWidth: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '28px',
            boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
            position: 'relative'
          }}>
            <button
              onClick={() => setShowAddCampaignModal(false)}
              style={{ position: 'absolute', top: '18px', right: '18px', color: '#64748b' }}
            >
              <X size={20} />
            </button>

            <h3 style={{ fontSize: '20px', fontWeight: '900', color: '#0f172a', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Megaphone size={22} style={{ color: '#2563eb' }} />
              <span>Request Sponsored Campaign</span>
            </h3>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '16px' }}>
              Propose a storefront advertisement or flash deal. Super Admin approval is required before publishing.
            </p>

            {/* Merchant Identity Notice */}
            <div style={{
              backgroundColor: '#f8fafc',
              border: '1px solid #cbd5e1',
              borderRadius: '10px',
              padding: '10px 14px',
              marginBottom: '18px',
              fontSize: '12px',
              color: '#334155',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Store size={15} style={{ color: '#2563eb' }} />
                <span>Requesting Merchant: <strong>{currentSeller.tradeName}</strong> (<code>{currentSeller.sellerId}</code>)</span>
              </div>
              <span style={{ fontSize: '10px', fontWeight: '900', color: '#b45309', backgroundColor: '#fef3c7', padding: '2px 8px', borderRadius: '4px' }}>
                REQUIRES ADMIN APPROVAL
              </span>
            </div>

            <form onSubmit={handleCreateCampaignRequest}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Campaign Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Festive Super Sale • Extra 40% Off"
                  value={campaignTitle}
                  onChange={(e) => setCampaignTitle(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Subtitle / Tagline
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Exclusive collection from our verified warehouse"
                    value={campaignSubtitle}
                    onChange={(e) => setCampaignSubtitle(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Target Category
                  </label>
                  <select
                    value={campaignCategory}
                    onChange={(e) => setCampaignCategory(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#ffffff' }}
                  >
                    <option value="all">All Storefront</option>
                    {categories.filter(c => c.slug !== 'all').map(cat => (
                      <option key={cat.slug || cat._id} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Banner Image URL */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Banner Image URL (High Resolution 16:9 or 21:9)
                </label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/photo-..."
                  value={campaignImageUrl}
                  onChange={(e) => setCampaignImageUrl(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
                {campaignImageUrl && (
                  <div style={{ marginTop: '8px', borderRadius: '8px', overflow: 'hidden', height: '110px', backgroundColor: '#0f172a' }}>
                    <img
                      src={campaignImageUrl}
                      alt="Banner Preview"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  </div>
                )}
              </div>

              {/* Campaign Schedule Dates & Times */}
              <div style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '14px',
                marginBottom: '14px'
              }}>
                <div style={{ fontSize: '12px', fontWeight: '800', color: '#1e293b', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Calendar size={14} style={{ color: '#2563eb' }} />
                  <span>Campaign Flight Schedule (Start & End)</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '3px' }}>
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={campaignStartDate}
                      onChange={(e) => setCampaignStartDate(e.target.value)}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '3px' }}>
                      Start Time
                    </label>
                    <input
                      type="time"
                      value={campaignStartTime}
                      onChange={(e) => setCampaignStartTime(e.target.value)}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '3px' }}>
                      End Date
                    </label>
                    <input
                      type="date"
                      value={campaignEndDate}
                      onChange={(e) => setCampaignEndDate(e.target.value)}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '3px' }}>
                      End Time
                    </label>
                    <input
                      type="time"
                      value={campaignEndTime}
                      onChange={(e) => setCampaignEndTime(e.target.value)}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                    />
                  </div>
                </div>
              </div>

              {/* Flash Deal Feature Request */}
              <div style={{
                backgroundColor: '#fff5f5',
                border: '1px solid #fecaca',
                borderRadius: '10px',
                padding: '12px 14px',
                marginBottom: '18px'
              }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '800', color: '#dc2626' }}>
                  <input
                    type="checkbox"
                    checked={campaignIsFlashDeal}
                    onChange={(e) => setCampaignIsFlashDeal(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: '#dc2626' }}
                  />
                  <span>⚡ Request feature in "Deals of the Day" Flash Bar</span>
                </label>

                {campaignIsFlashDeal && (
                  <div style={{ marginTop: '10px' }}>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '3px' }}>
                      Discount Tagline for Flash Bar
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. FLAT 50% OFF TODAY ONLY"
                      value={campaignDealDiscountText}
                      onChange={(e) => setCampaignDealDiscountText(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #fca5a5', fontSize: '12px' }}
                    />
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowAddCampaignModal(false)}
                  className="btn-secondary"
                  style={{ padding: '9px 18px', fontSize: '13px' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ padding: '9px 24px', fontSize: '13px' }}
                >
                  Submit Proposal for Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Official Printable Settlement Remittance Voucher Modal */}
      {selectedVoucherForPrint && (
        <SettlementVoucherModal
          isOpen={Boolean(selectedVoucherForPrint)}
          onClose={() => setSelectedVoucherForPrint(null)}
          voucher={selectedVoucherForPrint}
        />
      )}

      {/* Update Direct Credit Bank Details Modal */}
      {isEditBankModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(5px)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            width: '100%',
            maxWidth: '520px',
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            overflow: 'hidden'
          }}>
            <div style={{
              padding: '18px 24px',
              backgroundColor: '#0f172a',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid #1e293b'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <CreditCard size={20} color="#38bdf8" />
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800' }}>
                  Update Payout Bank Account
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditBankModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: '4px'
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveBankDetails} style={{ padding: '24px' }}>
              <div style={{
                padding: '12px 14px',
                borderRadius: '8px',
                backgroundColor: '#eff6ff',
                border: '1px solid #bfdbfe',
                fontSize: '12px',
                color: '#1e40af',
                marginBottom: '18px',
                lineHeight: '1.5'
              }}>
                ℹ️ <strong>Direct Credit Notice:</strong> Ensure the account holder name and IFSC accurately match your business bank account. Platform settlements will be remitted to this account per your agreement.
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '5px' }}>
                  Account Holder Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Retail Solutions LLP"
                  value={bankFormData.holderName}
                  onChange={(e) => setBankFormData({ ...bankFormData, holderName: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '5px' }}>
                  Bank Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. HDFC Bank, ICICI Bank, State Bank of India"
                  value={bankFormData.bankName}
                  onChange={(e) => setBankFormData({ ...bankFormData, bankName: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '14px', marginBottom: '22px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '5px' }}>
                    Account Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 50200012345678"
                    value={bankFormData.accountNumber}
                    onChange={(e) => setBankFormData({ ...bankFormData, accountNumber: e.target.value.replace(/\s+/g, '') })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontFamily: 'monospace' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '5px' }}>
                    IFSC Code *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. HDFC0001824"
                    value={bankFormData.ifsc}
                    onChange={(e) => setBankFormData({ ...bankFormData, ifsc: e.target.value.toUpperCase().replace(/\s+/g, '') })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontFamily: 'monospace', textTransform: 'uppercase' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', borderTop: '1px solid #f1f5f9', paddingTop: '16px' }}>
                <button
                  type="button"
                  onClick={() => setIsEditBankModalOpen(false)}
                  style={{
                    padding: '10px 18px',
                    borderRadius: '8px',
                    backgroundColor: '#f1f5f9',
                    color: '#475569',
                    border: 'none',
                    fontWeight: '700',
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '10px 22px',
                    borderRadius: '8px',
                    backgroundColor: '#059669',
                    color: '#ffffff',
                    border: 'none',
                    fontWeight: '700',
                    fontSize: '13px',
                    cursor: 'pointer',
                    boxShadow: '0 4px 6px -1px rgba(5, 150, 105, 0.2)'
                  }}
                >
                  Save Bank Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PASSWORD MANAGEMENT MODAL */}
      {showPasswordModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10000,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            width: '100%',
            maxWidth: '460px',
            overflow: 'hidden',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            border: '1px solid #e2e8f0',
            animation: 'modalSlideIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid #f1f5f9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#f8fafc'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  backgroundColor: '#eff6ff',
                  color: '#2563eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Lock size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: '#0f172a' }}>
                    Seller Password Setup
                  </h3>
                  <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>
                    Set or update your Seller Portal password
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: '4px',
                  borderRadius: '6px',
                  display: 'flex'
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSetSellerPassword} style={{ padding: '24px' }}>
              {resetSuccess && (
                <div style={{
                  padding: '12px 14px',
                  borderRadius: '8px',
                  backgroundColor: '#f0fdf4',
                  border: '1px solid #86efac',
                  fontSize: '12px',
                  color: '#166534',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontWeight: '600'
                }}>
                  <CheckCircle2 size={16} color="#16a34a" />
                  <span>{resetSuccess}</span>
                </div>
              )}

              {resetError && (
                <div style={{
                  padding: '12px 14px',
                  borderRadius: '8px',
                  backgroundColor: '#fef2f2',
                  border: '1px solid #fecaca',
                  fontSize: '12px',
                  color: '#991b1b',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontWeight: '600'
                }}>
                  <AlertTriangle size={16} color="#dc2626" />
                  <span>{resetError}</span>
                </div>
              )}

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '5px' }}>
                  Seller Registered Email *
                </label>
                <input
                  type="email"
                  required
                  placeholder="seller@apexretail.in"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '5px' }}>
                  Registered Mobile / Phone (Optional verification)
                </label>
                <input
                  type="text"
                  placeholder="+91 98765 43210"
                  value={resetPhone}
                  onChange={(e) => setResetPhone(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
              </div>

              <div style={{ marginBottom: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '12px', fontWeight: '700', color: '#334155' }}>
                    New Password * (Min. 6 characters)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const generated = generateStrongPassword();
                      setResetNewPass(generated);
                      setShowResetPassword(true);
                    }}
                    style={{
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      color: '#2563eb',
                      fontSize: '11px',
                      fontWeight: '700',
                      padding: '3px 8px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <Wand2 size={12} />
                    <span>Suggest Strong</span>
                  </button>
                </div>

                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input
                    type={showResetPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter new strong password"
                    value={resetNewPass}
                    onChange={(e) => setResetNewPass(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 42px 10px 14px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '13px',
                      letterSpacing: !showResetPassword ? '1px' : 'normal'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword(!showResetPassword)}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      background: 'none',
                      border: 'none',
                      color: '#64748b',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '4px'
                    }}
                    title={showResetPassword ? 'Hide Password' : 'Show Password'}
                  >
                    {showResetPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                {/* Password Strength Indicator */}
                {resetNewPass && (
                  <div style={{ marginTop: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <span style={{ fontSize: '11px', color: '#64748b' }}>Strength:</span>
                      <span style={{ fontSize: '11px', fontWeight: '800', color: pwdResetStrength.color }}>
                        {pwdResetStrength.label}
                      </span>
                    </div>
                    <div style={{ width: '100%', height: '5px', backgroundColor: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{
                        width: `${pwdResetStrength.percentage}%`,
                        height: '100%',
                        backgroundColor: pwdResetStrength.color,
                        borderRadius: '4px',
                        transition: 'all 0.3s ease'
                      }} />
                    </div>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', borderTop: '1px solid #f1f5f9', paddingTop: '16px' }}>
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  style={{
                    padding: '10px 18px',
                    borderRadius: '8px',
                    backgroundColor: '#f1f5f9',
                    color: '#475569',
                    border: 'none',
                    fontWeight: '700',
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetLoading}
                  style={{
                    padding: '10px 22px',
                    borderRadius: '8px',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    fontWeight: '700',
                    fontSize: '13px',
                    cursor: resetLoading ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 6px -1px rgba(37, 99, 235, 0.25)',
                    opacity: resetLoading ? 0.7 : 1
                  }}
                >
                  {resetLoading ? 'Updating Password...' : 'Save New Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
