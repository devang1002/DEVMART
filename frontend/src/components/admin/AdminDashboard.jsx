import React, { useState, useRef, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingBag, 
  Users, 
  PlusCircle, 
  TrendingUp, 
  DollarSign, 
  AlertTriangle, 
  CheckCircle2, 
  Trash2, 
  RefreshCw, 
  Truck, 
  ShieldCheck,
  Eye,
  Store,
  X,
  Edit3,
  Tag,
  Percent,
  Megaphone,
  Search,
  Sliders,
  Clock,
  ArrowRight,
  ExternalLink,
  Filter,
  Sparkles,
  Check,
  ChevronRight,
  Layers,
  ArrowUpRight,
  Calendar,
  CalendarDays,
  BarChart3,
  HelpCircle,
  Lightbulb,
  CreditCard,
  Send,
  FileText,
  History,
  Download,
  Menu,
  ChevronLeft,
  ChevronDown,
  LogOut
} from 'lucide-react';
import { useEcom } from '../../context/EcomContext';
import { ProductImageManager } from './ProductImageManager';
import { ProductVideoManager } from './ProductVideoManager';
import { getCategorySpecFields } from '../../utils/categorySpecs';
import { calculateSellerCycleFinancials, getSellerPeriodWindow } from '../../utils/settlementCalculator';
import SettlementVoucherModal from './SettlementVoucherModal';
import { COLOR_PRESETS, getColorHex, isLightColor, getClosestColorName } from '../../utils/colorUtils';
import { getAdStatusInfo, isAdExpired, isAdLive, isAdUpcoming, parseDateTime } from '../../utils/adScheduleUtils';

export const AdminDashboard = () => {
  const { 
    products, 
    categories,
    sellers,
    orders,
    advertisements,
    bankOffers,
    coupons,
    setActiveModal,
    handleAddNewProduct, 
    handleEditProduct,
    handleUpdateProductVariantStock,
    handleUpdateProductVariantColorStock,
    handleRestockProduct, 
    handleSetProductStock,
    handleUpdateOrderStatus, 
    handleDeleteProduct,
    handleAddCategory,
    handleDeleteCategory,
    handleAddAdvertisement,
    handleEditAdvertisement,
    handleApproveAdvertisement,
    handleToggleAdvertisement,
    handleDeleteAdvertisement,
    handleAddBankOffer,
    handleEditBankOffer,
    handleToggleBankOffer,
    handleDeleteBankOffer,
    handleAddCoupon,
    handleEditCoupon,
    handleToggleCoupon,
    handleDeleteCoupon,
    handleToggleSellerStatus,
    handleUpdateSellerCommission,
    handleUpdateSellerCycle,
    handleTransferSellerPayout,
    handleUpdateSellerDetails,
    handleDeleteSeller,
    showToast,
    setViewMode,
    currentUser,
    logout
  } = useEcom();

  // Full Seller Details Edit Modal State
  const [editingSellerModal, setEditingSellerModal] = useState(null);
  const [editSellerForm, setEditSellerForm] = useState({
    tradeName: '',
    businessName: '',
    email: '',
    phone: '',
    gstin: '',
    pan: '',
    commissionRate: 10,
    commissionCycle: 'QUARTERLY',
    bankName: '',
    accountNumber: '',
    ifsc: '',
    holderName: ''
  });

  const handleOpenEditSeller = (seller) => {
    setEditingSellerModal(seller);
    setEditSellerForm({
      tradeName: seller.tradeName || '',
      businessName: seller.businessName || seller.tradeName || '',
      email: seller.email || '',
      phone: seller.phone || '',
      gstin: seller.gstin || '',
      pan: seller.pan || '',
      commissionRate: seller.commissionRate || 10,
      commissionCycle: seller.commissionCycle || 'QUARTERLY',
      bankName: seller.bankDetails?.bankName || '',
      accountNumber: seller.bankDetails?.accountNumber || '',
      ifsc: seller.bankDetails?.ifsc || '',
      holderName: seller.bankDetails?.holderName || seller.businessName || seller.tradeName || ''
    });
  };

  const handleSaveSellerDetails = async (e) => {
    if (e) e.preventDefault();
    if (!editingSellerModal) return;

    const cleanEmail = (editSellerForm.email || '').toLowerCase().trim();
    if (cleanEmail === 'admin@nexus.com' || cleanEmail === 'patelyatin712@gmail.com') {
      showToast('Cannot assign Super Admin email to seller account!', 'error');
      return;
    }

    const payload = {
      tradeName: editSellerForm.tradeName.trim(),
      businessName: editSellerForm.businessName.trim() || editSellerForm.tradeName.trim(),
      email: cleanEmail,
      phone: editSellerForm.phone.trim(),
      gstin: editSellerForm.gstin.trim(),
      pan: editSellerForm.pan.trim(),
      commissionRate: Number(editSellerForm.commissionRate) || 10,
      commissionCycle: editSellerForm.commissionCycle,
      settlementCycle: editSellerForm.commissionCycle,
      cycleMonths: editSellerForm.commissionCycle === 'MONTHLY' ? 1 : editSellerForm.commissionCycle === 'YEARLY' ? 12 : 3,
      bankDetails: {
        bankName: editSellerForm.bankName.trim(),
        accountNumber: editSellerForm.accountNumber.trim(),
        ifsc: editSellerForm.ifsc.trim(),
        holderName: editSellerForm.holderName.trim()
      }
    };

    const res = await handleUpdateSellerDetails(editingSellerModal.sellerId, payload);
    if (res) {
      setEditingSellerModal(null);
    }
  };

  const handleDeleteSellerConfirm = async (seller) => {
    const confirmDelete = window.confirm(`Are you sure you want to permanently delete seller "${seller.tradeName || seller.sellerId}"?\n\nThis will remove the seller organization from the database.`);
    if (confirmDelete) {
      await handleDeleteSeller(seller.sellerId);
    }
  };

  // Seller Cycle & Payout Modal States
  const [cycleModalSeller, setCycleModalSeller] = useState(null);
  const [cycleRateInput, setCycleRateInput] = useState(10);
  const [cyclePeriodInput, setCyclePeriodInput] = useState('QUARTERLY');
  const [cycleBankAcc, setCycleBankAcc] = useState('');
  const [cycleBankIfsc, setCycleBankIfsc] = useState('');
  const [cycleBankName, setCycleBankName] = useState('');
  const [cycleBankHolder, setCycleBankHolder] = useState('');

  const [payoutModalData, setPayoutModalData] = useState(null);
  const [payoutUtrInput, setPayoutUtrInput] = useState('');
  const [payoutNotesInput, setPayoutNotesInput] = useState('');
  const [historyModalSeller, setHistoryModalSeller] = useState(null);

  // Dedicated Settlement & Payout Cycles Tab Filters
  const [settlementCycleFilter, setSettlementCycleFilter] = useState('all');
  const [settlementStatusFilter, setSettlementStatusFilter] = useState('all');
  const [settlementSearchQuery, setSettlementSearchQuery] = useState('');
  const [selectedVoucherForPrint, setSelectedVoucherForPrint] = useState(null);

  const handleExportPayoutCSV = () => {
    try {
      const headers = [
        'Seller ID',
        'Business Name',
        'Trade Name',
        'Commission Cycle',
        'Cycle Period Window',
        'Due Date',
        'Gross Delivered Sales (INR)',
        'Commission Rate (%)',
        'Marketplace Retained Cut (INR)',
        'Net Amount Payable (INR)',
        'Beneficiary Bank',
        'Account Number',
        'IFSC Code',
        'Account Holder Name',
        'Payout Status'
      ];

      const rows = sellers.map(seller => {
        const fin = calculateSellerCycleFinancials(seller, orders);
        const windowInfo = getSellerPeriodWindow(seller.commissionCycle || 'QUARTERLY');
        const bank = seller.bankDetails || {};
        return [
          seller.sellerId || seller.id,
          `"${(seller.businessName || seller.tradeName || '').replace(/"/g, '""')}"`,
          `"${(seller.tradeName || '').replace(/"/g, '""')}"`,
          seller.commissionCycle || 'QUARTERLY',
          `"${windowInfo.periodLabel}"`,
          windowInfo.dueDate,
          fin.periodGrossSales.toFixed(2),
          seller.commissionRate || 10,
          fin.adminCommissionCut.toFixed(2),
          fin.netSellerPayout.toFixed(2),
          `"${(bank.bankName || 'HDFC Bank').replace(/"/g, '""')}"`,
          `"${bank.accountNumber || '918237461928'}"`,
          `"${bank.ifsc || 'HDFC0001824'}"`,
          `"${(bank.holderName || seller.businessName || seller.tradeName || '').replace(/"/g, '""')}"`,
          fin.netSellerPayout > 0 ? 'PAYOUT DUE' : 'UP TO DATE'
        ];
      });

      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `Seller_Payout_Cycle_Sheet_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('Exported Seller Payout Sheet (CSV) successfully!', 'success');
    } catch (err) {
      showToast('Failed to export CSV: ' + err.message, 'error');
    }
  };

  // Tabs: 'dashboard', 'products', 'categories', 'inventory', 'sellers', 'settlements', 'ads', 'coupons', 'orders'
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [adminProfileOpen, setAdminProfileOpen] = useState(false);
  const adminProfileRef = useRef(null);
  const hoverTimeoutRef = useRef(null);

  const handleProfileMouseEnter = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    setAdminProfileOpen(true);
  };

  const handleProfileMouseLeave = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    hoverTimeoutRef.current = setTimeout(() => {
      setAdminProfileOpen(false);
    }, 250);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (adminProfileRef.current && !adminProfileRef.current.contains(event.target)) {
        setAdminProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    };
  }, []);
  
  // Modals
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [showAddAdModal, setShowAddAdModal] = useState(false);
  const [showAddCouponModal, setShowAddCouponModal] = useState(false);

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

  // Form State: Add Category
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategorySlug, setNewCategorySlug] = useState('');
  const [newCategoryIcon, setNewCategoryIcon] = useState('Tag');
  const [newCategoryCommission, setNewCategoryCommission] = useState('10');

  // Filters & Search
  const [productSearch, setProductSearch] = useState('');
  const [productCatFilter, setProductCatFilter] = useState('all');
  const [productSellerFilter, setProductSellerFilter] = useState('all');
  const [stockStatusFilter, setStockStatusFilter] = useState('all'); // 'all', 'low', 'out', 'healthy'
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');

  // Form State: Add Product
  const [newTitle, setNewTitle] = useState('');
  const [newBrand, setNewBrand] = useState('');
  const [newCategory, setNewCategory] = useState(categories[1]?.slug || 'fashion');
  const [newPrice, setNewPrice] = useState('');
  const [newMrp, setNewMrp] = useState('');
  const [newStock, setNewStock] = useState('45');
  const [newSelectedSizes, setNewSelectedSizes] = useState(['M', 'L', 'XL']);
  const [newSizeStocks, setNewSizeStocks] = useState({ M: 15, L: 20, XL: 10 });
  const [newCustomSizeInput, setNewCustomSizeInput] = useState('');
  const [newSelectedColors, setNewSelectedColors] = useState(['Black', 'Navy Blue', 'White']);
  const [newVariantStocks, setNewVariantStocks] = useState({
    'Black_M': 15, 'Black_L': 20, 'Black_XL': 10,
    'Navy Blue_M': 10, 'Navy Blue_L': 15, 'Navy Blue_XL': 5,
    'White_M': 0, 'White_L': 10, 'White_XL': 5
  });
  const [newCustomColorInput, setNewCustomColorInput] = useState('');
  const [newPickerColor, setNewPickerColor] = useState('#2563eb');
  const [newImages, setNewImages] = useState([]);
  const [primaryImageIndex, setPrimaryImageIndex] = useState(0);
  const [newVideo, setNewVideo] = useState('');
  const [newSellerName, setNewSellerName] = useState(sellers[0]?.tradeName || 'Apex Retail');
  const [newDescription, setNewDescription] = useState('Verified premium quality marketplace item with genuine warranty.');
  const [newIsNewArrival, setNewIsNewArrival] = useState(true);
  const [newArrivalDuration, setNewArrivalDuration] = useState('30_days');
  const [newArrivalExpiresAt, setNewArrivalExpiresAt] = useState('');
  // Category-wise Dynamic Product Specifications State
  const [newSpecs, setNewSpecs] = useState({});
  const handleSpecChange = (key, val) => setNewSpecs(prev => ({ ...prev, [key]: val }));

  const handleToggleNewSize = (sz) => {
    if (newSelectedSizes.includes(sz)) {
      setNewSelectedSizes(prev => prev.filter(s => s !== sz));
    } else {
      setNewSelectedSizes(prev => [...prev, sz]);
      if (newSizeStocks[sz] === undefined) {
        setNewSizeStocks(prev => ({ ...prev, [sz]: 10 }));
      }
    }
  };

  const handleAddNewCustomSize = () => {
    const trimmed = (newCustomSizeInput || '').trim();
    if (trimmed && !newSelectedSizes.includes(trimmed)) {
      setNewSelectedSizes(prev => [...prev, trimmed]);
      setNewSizeStocks(prev => ({ ...prev, [trimmed]: 10 }));
      setNewCustomSizeInput('');
    }
  };

  const handleToggleNewColor = (col) => {
    if (newSelectedColors.includes(col)) {
      setNewSelectedColors(prev => prev.filter(c => c !== col));
    } else {
      setNewSelectedColors(prev => [...prev, col]);
    }
  };

  const handleAddNewCustomColor = () => {
    const trimmed = (newCustomColorInput || '').trim();
    if (trimmed && !newSelectedColors.includes(trimmed)) {
      setNewSelectedColors(prev => [...prev, trimmed]);
      setNewCustomColorInput('');
    }
  };

  // Form State: Add Advertisement
  const [adTitle, setAdTitle] = useState('');
  const [adSub, setAdSub] = useState('');
  const [adTag, setAdTag] = useState('🔥 MEGA FESTIVE DEALS');
  const [adCoupon, setAdCoupon] = useState('USE CODE: NEXUS500');
  const [adCta, setAdCta] = useState('Shop Now');
  const [adCategory, setAdCategory] = useState('footwear');
  const [adGradient, setAdGradient] = useState('linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #4338ca 100%)');
  const [adImage, setAdImage] = useState('https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=700&q=80');
  const [adStartDate, setAdStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [adStartTime, setAdStartTime] = useState('00:00');
  const [adEndDate, setAdEndDate] = useState(new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]);
  const [adEndTime, setAdEndTime] = useState('23:59');
  const [adIsFlashDeal, setAdIsFlashDeal] = useState(false);
  const [adDealDiscountText, setAdDealDiscountText] = useState('Extra 15% auto-applied discount at checkout for next 50 orders');

  // Form State: Edit Advertisement
  const [editingAd, setEditingAd] = useState(null);
  const [editAdTitle, setEditAdTitle] = useState('');
  const [editAdSub, setEditAdSub] = useState('');
  const [editAdTag, setEditAdTag] = useState('');
  const [editAdCoupon, setEditAdCoupon] = useState('');
  const [editAdCta, setEditAdCta] = useState('Shop Now');
  const [editAdCategory, setEditAdCategory] = useState('footwear');
  const [editAdGradient, setEditAdGradient] = useState('linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #4338ca 100%)');
  const [editAdImage, setEditAdImage] = useState('');
  const [editAdStartDate, setEditAdStartDate] = useState('');
  const [editAdStartTime, setEditAdStartTime] = useState('00:00');
  const [editAdEndDate, setEditAdEndDate] = useState('');
  const [editAdEndTime, setEditAdEndTime] = useState('23:59');
  const [editAdIsFlashDeal, setEditAdIsFlashDeal] = useState(false);
  const [editAdDealDiscountText, setEditAdDealDiscountText] = useState('');

  // Form State: Add Coupon
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState('FLAT'); // 'FLAT', 'PERCENT', 'BOGO', 'B2G1'
  const [couponCategory, setCouponCategory] = useState('all'); // 'all', 'beauty', 'footwear', 'fashion', 'electronics', 'accessories', 'luxury'
  const [couponValue, setCouponValue] = useState('');
  const [couponMaxDisc, setCouponMaxDisc] = useState('');
  const [couponMinOrder, setCouponMinOrder] = useState('999');
  const [couponDesc, setCouponDesc] = useState('');
  const [couponExpiry, setCouponExpiry] = useState('2026-12-31');
  const [couponAutoCreateAd, setCouponAutoCreateAd] = useState(true);

  // Form State: Add/Edit Bank Offer
  const [showAddBankOfferModal, setShowAddBankOfferModal] = useState(false);
  const [editingBankOffer, setEditingBankOffer] = useState(null);
  const [boaBadge, setBoaBadge] = useState('BANK OFFER');
  const [boaTitle, setBoaTitle] = useState('');
  const [boaDescription, setBoaDescription] = useState('');
  const [boaOfferCode, setBoaOfferCode] = useState('');
  const [boaBankName, setBoaBankName] = useState('');
  const [boaCardType, setBoaCardType] = useState('CREDIT');
  const [boaDiscountType, setBoaDiscountType] = useState('PERCENT');
  const [boaDiscountValue, setBoaDiscountValue] = useState('');
  const [boaMaxCashback, setBoaMaxCashback] = useState('');
  const [boaMinOrder, setBoaMinOrder] = useState('999');
  const [boaStartDate, setBoaStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [boaStartTime, setBoaStartTime] = useState('00:00');
  const [boaEndDate, setBoaEndDate] = useState('2026-12-31');
  const [boaEndTime, setBoaEndTime] = useState('23:59');

  // Form State: Edit Coupon
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [editCouponCode, setEditCouponCode] = useState('');
  const [editCouponType, setEditCouponType] = useState('FLAT');
  const [editCouponCategory, setEditCouponCategory] = useState('all');
  const [editCouponValue, setEditCouponValue] = useState('');
  const [editCouponMaxDisc, setEditCouponMaxDisc] = useState('');
  const [editCouponMinOrder, setEditCouponMinOrder] = useState('0');
  const [editCouponDesc, setEditCouponDesc] = useState('');
  const [editCouponExpiry, setEditCouponExpiry] = useState('');

  // Stock quick set state
  const [exactStockInputs, setExactStockInputs] = useState({});

  // Period Filter States: 'all', 'monthly', 'quarterly', 'yearly'
  const [periodType, setPeriodType] = useState('all'); // 'all', 'monthly', 'quarterly', 'yearly'
  const [selectedMonth, setSelectedMonth] = useState('2026-10'); // YYYY-MM
  const [selectedQuarter, setSelectedQuarter] = useState('2026-Q4'); // YYYY-Q1, Q2, Q3, Q4
  const [selectedYear, setSelectedYear] = useState('2026'); // YYYY
  const [showCommissionIntelligenceModal, setShowCommissionIntelligenceModal] = useState(false);

  // Industry Suggested Commission Rule Engine (by category & market margin)
  const getSuggestedCommission = (categorySlug, currentRate = 10) => {
    const cat = (categorySlug || '').toLowerCase();
    if (cat.includes('fashion') || cat.includes('ethnic') || cat.includes('clothing') || cat.includes('apparel')) {
      return {
        rate: 15,
        benchmark: '14 - 16%',
        rationale: 'High gross-margin category. Benchmark platform rate is 15%.',
        color: '#ff3e6c'
      };
    }
    if (cat.includes('footwear') || cat.includes('shoe') || cat.includes('sneaker')) {
      return {
        rate: 12,
        benchmark: '12 - 14%',
        rationale: 'Standard footwear marketplace rate with balanced reverse logistics.',
        color: '#2563eb'
      };
    }
    if (cat.includes('elect') || cat.includes('gadget') || cat.includes('audio') || cat.includes('phone') || cat.includes('sound')) {
      return {
        rate: 8,
        benchmark: '6 - 9%',
        rationale: 'High ticket item; lower 8% take-rate maximizes vendor catalogue volume.',
        color: '#0891b2'
      };
    }
    if (cat.includes('beauty') || cat.includes('cosmetic') || cat.includes('care')) {
      return {
        rate: 15,
        benchmark: '15 - 18%',
        rationale: 'High repurchase frequency & lightweight shipping. Standard is 15%.',
        color: '#db2777'
      };
    }
    if (cat.includes('home') || cat.includes('kitchen') || cat.includes('decor')) {
      return {
        rate: 12,
        benchmark: '11 - 13%',
        rationale: 'Stable multi-cart demand. Recommended rate is 12%.',
        color: '#ea580c'
      };
    }
    if (cat.includes('jewel') || cat.includes('watch') || cat.includes('accessory')) {
      return {
        rate: 18,
        benchmark: '16 - 20%',
        rationale: 'Luxury items with high markups. Recommended take-rate is 18%.',
        color: '#7c3aed'
      };
    }
    return {
      rate: 12,
      benchmark: '10 - 12%',
      rationale: 'General marketplace category rate.',
      color: '#475569'
    };
  };

  // Check if an order falls into the selected period
  const isOrderInSelectedPeriod = (order) => {
    if (periodType === 'all') return true;
    const dateStr = order.createdAt || order.date;
    const d = dateStr ? new Date(dateStr) : new Date();
    const year = d.getFullYear().toString();
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const orderYearMonth = `${year}-${month}`;

    if (periodType === 'monthly') {
      return orderYearMonth === selectedMonth;
    }
    if (periodType === 'quarterly') {
      const qNum = Math.floor(d.getMonth() / 3) + 1;
      const orderQuarter = `${year}-Q${qNum}`;
      return orderQuarter === selectedQuarter;
    }
    if (periodType === 'yearly') {
      return year === selectedYear;
    }
    return true;
  };

  // Filter orders by period
  const periodOrders = orders.filter(isOrderInSelectedPeriod);
  const periodGmv = periodOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
  const periodCommission = periodOrders.reduce((sum, o) => {
    return sum + (o.sellerOrders ? o.sellerOrders.reduce((sSum, so) => sSum + (Number(so.commissionAmount) || 0), 0) : 0);
  }, 0);

  // Suggested commission projected calculation for the active period
  const projectedSuggestedCommission = periodOrders.reduce((sum, o) => {
    if (!o.sellerOrders || o.sellerOrders.length === 0) {
      return sum + (Number(o.totalAmount || 0) * 0.12);
    }
    return sum + o.sellerOrders.reduce((sSum, so) => {
      const items = so.items || [];
      const soSuggested = items.reduce((itSum, it) => {
        const p = products.find(prod => String(prod.id || prod._id) === String(it.productId || it.id));
        const cat = p?.category || it.category || 'fashion';
        const suggRate = getSuggestedCommission(cat).rate;
        return itSum + ((Number(it.price || 0) * Number(it.quantity || 1) * suggRate) / 100);
      }, 0);
      return sSum + (soSuggested > 0 ? soSuggested : (Number(so.subtotal || 0) * 0.12));
    }, 0);
  }, 0);

  const potentialRevenueDelta = Math.max(0, projectedSuggestedCommission - periodCommission);

  // Overall Platform Metrics
  const gmv = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const platformCommission = orders.reduce((sum, o) => {
    return sum + (o.sellerOrders ? o.sellerOrders.reduce((sSum, so) => sSum + (so.commissionAmount || 0), 0) : 0);
  }, 0);
  const lowStockCount = products.filter(p => p.stock <= (p.lowStockThreshold || 5) && p.stock > 0).length;
  const outOfStockCount = products.filter(p => p.stock === 0).length;

  // Handlers
  const handleCreateCategorySubmit = async (e) => {
    e.preventDefault();
    if (!newCategoryName || !newCategoryName.trim()) {
      showToast('Category name is required', 'error');
      return;
    }
    const created = await handleAddCategory({
      name: newCategoryName.trim(),
      slug: newCategorySlug ? newCategorySlug.trim().toLowerCase() : undefined,
      commissionRate: Number(newCategoryCommission) || 10,
      icon: newCategoryIcon || 'Tag'
    });
    if (created) {
      setNewCategory(created.slug);
    }
    setShowAddCategoryModal(false);
    setNewCategoryName('');
    setNewCategorySlug('');
    setNewCategoryCommission('10');
    setNewCategoryIcon('Tag');
  };

  const handleCreateProduct = (e) => {
    e.preventDefault();
    if (!newTitle || !newPrice || !newMrp) {
      showToast('Please fill title, selling price, and MRP', 'error');
      return;
    }
    const matchedSeller = sellers.find(s => s.tradeName === newSellerName) || sellers[0];
    const primaryImg = newImages.length > 0 ? (newImages[primaryImageIndex] || newImages[0]) : '';
    const reorderedImages = newImages.length > 0 
      ? (primaryImg ? [primaryImg, ...newImages.filter(img => img !== primaryImg)] : newImages)
      : [];

    const validatedPrice = Number(newPrice) || 0;
    let validatedMrp = Number(newMrp) || 0;
    if (validatedMrp <= validatedPrice) {
      validatedMrp = (validatedMrp > 0 && validatedMrp < validatedPrice)
        ? Math.max(Math.round(validatedPrice * 1.5), validatedPrice + validatedMrp)
        : Math.round(validatedPrice * 1.45);
    }
    const validatedDiscount = Math.round(((validatedMrp - validatedPrice) / validatedMrp) * 100);

    let variants = [];
    if (newSelectedColors.length > 0 && newSelectedSizes.length > 0) {
      variants = newSelectedColors.flatMap(col => 
        newSelectedSizes.map(sz => {
          const key = `${col}_${sz}`;
          const qty = newVariantStocks[key] !== undefined 
            ? Number(newVariantStocks[key]) 
            : (newSizeStocks[sz] !== undefined ? Number(newSizeStocks[sz]) : 10);
          return {
            sku: `${(newBrand || 'PROD').toUpperCase().replace(/[^A-Z0-9]/g, '')}-${col.slice(0,3).toUpperCase().replace(/[^A-Z0-9]/g, '')}-${sz.replace(/[^A-Z0-9]/gi, '')}-${Date.now().toString().slice(-4)}`,
            title: `${newTitle} / ${col} / ${sz}`,
            color: col,
            size: sz,
            price: validatedPrice,
            mrp: validatedMrp,
            stock: qty
          };
        })
      );
    } else if (newSelectedSizes.length > 0) {
      variants = newSelectedSizes.map(sz => {
        const qty = newSizeStocks[sz] !== undefined ? Number(newSizeStocks[sz]) : 10;
        return {
          sku: `${(newBrand || 'PROD').toUpperCase().replace(/[^A-Z0-9]/g, '')}-${sz.replace(/[^A-Z0-9]/gi, '')}-${Date.now().toString().slice(-4)}`,
          title: `${newTitle} / ${sz}`,
          color: newSelectedColors[0] || 'Default',
          size: sz,
          price: validatedPrice,
          mrp: validatedMrp,
          stock: qty
        };
      });
    } else if (newSelectedColors.length > 0) {
      variants = newSelectedColors.map(col => {
        const key = `${col}_Standard`;
        const qty = newVariantStocks[key] !== undefined ? Number(newVariantStocks[key]) : (Number(newStock) || 10);
        return {
          sku: `${(newBrand || 'PROD').toUpperCase().replace(/[^A-Z0-9]/g, '')}-${col.slice(0,3).toUpperCase().replace(/[^A-Z0-9]/g, '')}-STD-${Date.now().toString().slice(-4)}`,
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
        sku: `${(newBrand || 'PROD').toUpperCase().replace(/[^A-Z0-9]/g, '')}-STD-${Date.now().toString().slice(-4)}`,
        title: `${newTitle} / Standard`,
        color: 'Default',
        size: 'Standard',
        price: validatedPrice,
        mrp: validatedMrp,
        stock: Number(newStock) || 10
      }];
    }

    const totalCalculatedStock = variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);

    handleAddNewProduct({
      title: newTitle,
      brand: newBrand || 'Nexus Exclusive',
      category: newCategory,
      price: validatedPrice,
      mrp: validatedMrp,
      discountPercent: validatedDiscount,
      stock: totalCalculatedStock,
      sizes: newSelectedSizes,
      colors: newSelectedColors,
      color: newSelectedColors[0] || '',
      variants: variants,
      thumbnail: primaryImg,
      images: reorderedImages,
      video: newVideo,
      videoUrl: newVideo,
      videos: newVideo ? [newVideo] : [],
      sellerName: matchedSeller?.tradeName || 'Apex Retail',
      sellerId: matchedSeller?.sellerId || 'sel_apex',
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
      newArrivalExpiresAt: newArrivalDuration === 'custom' && newArrivalExpiresAt ? newArrivalExpiresAt : null
    });
    setShowAddProductModal(false);
    setNewTitle('');
    setNewBrand('');
    setNewPrice('');
    setNewMrp('');
    setNewSpecs({});
    setNewImages([]);
    setPrimaryImageIndex(0);
    setNewVideo('');
    setNewIsNewArrival(true);
    setNewArrivalDuration('30_days');
    setNewArrivalExpiresAt('');
    showToast(`Product published with ${newCategory} category specifications, ${variants.length} size variants & ${newSelectedColors.length} color options!`, 'success');
  };

  const handleUpdateProductSubmit = (e) => {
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

  const handleCreateAdSubmit = (e) => {
    e.preventDefault();
    if (!adTitle) {
      showToast('Advertisement title is required', 'error');
      return;
    }
    handleAddAdvertisement({
      title: adTitle,
      sub: adSub || 'Special multi-seller promotional offer',
      tag: adTag,
      coupon: adCoupon,
      cta: adCta,
      category: adCategory,
      gradient: adGradient,
      accentColor: '#f43f5e',
      image: adImage,
      startDate: adStartDate,
      startTime: adStartTime,
      endDate: adEndDate,
      endTime: adEndTime,
      isFlashDeal: adIsFlashDeal,
      dealDiscountText: adDealDiscountText
    });
    setShowAddAdModal(false);
    setAdTitle('');
    setAdSub('');
  };

  const handleOpenEditAd = (ad) => {
    setEditingAd(ad);
    setEditAdTitle(ad.title || '');
    setEditAdSub(ad.sub || '');
    setEditAdTag(ad.tag || '🔥 MEGA FESTIVE DEALS');
    setEditAdCoupon(ad.coupon || '');
    setEditAdCta(ad.cta || 'Shop Now');
    setEditAdCategory(ad.category || 'footwear');
    setEditAdGradient(ad.gradient || 'linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #4338ca 100%)');
    setEditAdImage(ad.image || 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=700&q=80');
    setEditAdStartDate(ad.startDate ? new Date(ad.startDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
    setEditAdStartTime(ad.startTime || '00:00');
    setEditAdEndDate(ad.endDate ? new Date(ad.endDate).toISOString().split('T')[0] : new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]);
    setEditAdEndTime(ad.endTime || '23:59');
    setEditAdIsFlashDeal(!!ad.isFlashDeal);
    setEditAdDealDiscountText(ad.dealDiscountText || '');
  };

  const handleEditAdSubmit = async (e) => {
    e.preventDefault();
    if (!editingAd) return;
    if (!editAdTitle) {
      showToast('Advertisement title is required', 'error');
      return;
    }
    const endDateTime = parseDateTime(editAdEndDate, editAdEndTime, '23:59');
    const isNewEndInFuture = endDateTime ? endDateTime.getTime() > Date.now() : true;
    const shouldBeActive = isNewEndInFuture;

    await handleEditAdvertisement(editingAd.id || editingAd._id, {
      title: editAdTitle,
      sub: editAdSub || 'Special multi-seller promotional offer',
      tag: editAdTag,
      coupon: editAdCoupon,
      cta: editAdCta,
      category: editAdCategory,
      gradient: editAdGradient,
      accentColor: '#f43f5e',
      image: editAdImage,
      startDate: editAdStartDate,
      startTime: editAdStartTime,
      endDate: editAdEndDate,
      endTime: editAdEndTime,
      active: shouldBeActive,
      isFlashDeal: editAdIsFlashDeal,
      dealDiscountText: editAdDealDiscountText
    });
    setEditingAd(null);
    if (!isNewEndInFuture) {
      showToast('⚠️ Banner updated! Note: End date is in the past, banner remains EXPIRED / INACTIVE.', 'warning');
    }
  };

  const handleCreateCouponSubmit = (e) => {
    e.preventDefault();
    if (!couponCode || (couponType !== 'BOGO' && couponType !== 'B2G1' && !couponValue)) {
      showToast('Coupon code and discount value are required', 'error');
      return;
    }
    const finalValue = (couponType === 'BOGO' || couponType === 'B2G1') ? 100 : Number(couponValue);
    const cleanCode = couponCode.trim().toUpperCase();
    const cleanDesc = couponDesc || (couponType === 'BOGO' ? 'Buy 1 Get 1 Free Promo' : `${couponType === 'PERCENT' ? `${couponValue}% OFF` : `₹${couponValue} OFF`} on marketplace orders`);

    handleAddCoupon({
      code: cleanCode,
      type: couponType,
      category: couponCategory,
      value: finalValue,
      maxDiscount: couponMaxDisc ? Number(couponMaxDisc) : null,
      minOrder: Number(couponMinOrder) || 0,
      description: cleanDesc,
      expiry: couponExpiry
    });

    if (couponAutoCreateAd) {
      handleAddAdvertisement({
        title: `${cleanCode} Special Offer`,
        sub: cleanDesc,
        tag: `🔥 USE CODE: ${cleanCode}`,
        coupon: cleanCode,
        cta: 'Claim Offer',
        category: couponCategory || 'all',
        gradient: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #4338ca 100%)',
        accentColor: '#ff3e6c',
        image: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=800&q=80',
        startDate: new Date().toISOString().split('T')[0],
        startTime: '00:00',
        endDate: couponExpiry || '2026-12-31',
        endTime: '23:59',
        isFlashDeal: false
      });
    }

    setShowAddCouponModal(false);
    setCouponCode('');
    setCouponValue('');
    setCouponDesc('');
    setCouponCategory('all');
  };

  const handleOpenEditCoupon = (c) => {
    setEditingCoupon(c);
    setEditCouponCode(c.code || '');
    setEditCouponType(c.type || 'FLAT');
    setEditCouponCategory(c.category || 'all');
    setEditCouponValue(c.value !== undefined ? String(c.value) : '');
    setEditCouponMaxDisc(c.maxDiscount !== undefined && c.maxDiscount !== null ? String(c.maxDiscount) : '');
    setEditCouponMinOrder(c.minOrder !== undefined ? String(c.minOrder) : '0');
    setEditCouponDesc(c.description || '');
    setEditCouponExpiry(c.expiry ? new Date(c.expiry).toISOString().split('T')[0] : '2026-12-31');
  };

  const handleEditCouponSubmit = async (e) => {
    e.preventDefault();
    if (!editingCoupon) return;
    if (!editCouponCode || (editCouponType !== 'BOGO' && editCouponType !== 'B2G1' && !editCouponValue)) {
      showToast('Coupon code and discount value are required', 'error');
      return;
    }
    const finalValue = (editCouponType === 'BOGO' || editCouponType === 'B2G1') ? 100 : Number(editCouponValue);
    await handleEditCoupon(editingCoupon.id || editingCoupon._id, {
      code: editCouponCode.trim().toUpperCase(),
      type: editCouponType,
      category: editCouponCategory,
      value: finalValue,
      maxDiscount: editCouponMaxDisc ? Number(editCouponMaxDisc) : null,
      minOrder: Number(editCouponMinOrder) || 0,
      description: editCouponDesc || (editCouponType === 'BOGO' ? 'Buy 1 Get 1 Free Promo' : `${editCouponType === 'PERCENT' ? `${editCouponValue}% OFF` : `₹${editCouponValue} OFF`} on marketplace orders`),
      expiry: editCouponExpiry
    });
    setEditingCoupon(null);
  };

  // Unified Sellers List for Filtering with accurate Counts
  const sellerFilterOptions = React.useMemo(() => {
    const list = [];
    const seen = new Set();

    // 1. From registered sellers collection
    sellers.forEach(s => {
      const id = (s.sellerId || s._id || s.tradeName || '').toString();
      const name = s.tradeName || s.businessName || s.name || s.sellerId || 'Seller';
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        const count = products.filter(p => {
          const pSellerId = (p.sellerId || '').toString().toLowerCase();
          const pSellerName = (p.sellerName || '').toLowerCase();
          const pBrand = (p.brand || '').toLowerCase();
          const sId = (s.sellerId || '').toString().toLowerCase();
          const sTrade = (s.tradeName || '').toLowerCase();
          const sBus = (s.businessName || '').toLowerCase();
          return (sId && pSellerId === sId) ||
                 (sTrade && (pSellerName === sTrade || pBrand === sTrade)) ||
                 (sBus && pSellerName === sBus) ||
                 (pSellerName && pSellerName === name.toLowerCase());
        }).length;
        list.push({ id, name, count, sellerObj: s });
      }
    });

    // 2. From products that might have a sellerName/brand not explicitly registered
    products.forEach(p => {
      const name = p.sellerName || p.brand;
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        const count = products.filter(pr => (pr.sellerName?.toLowerCase() === name.toLowerCase()) || (pr.brand?.toLowerCase() === name.toLowerCase()) || (pr.sellerId === p.sellerId)).length;
        list.push({ id: p.sellerId || name, name, count });
      }
    });

    return list;
  }, [sellers, products]);

  // Filtered Products
  const filteredProducts = products.filter(p => {
    if (productCatFilter !== 'all' && p.category?.toLowerCase() !== productCatFilter.toLowerCase()) return false;
    if (productSellerFilter !== 'all') {
      const selFilt = productSellerFilter.toLowerCase();
      const pSellerId = (p.sellerId || '').toString().toLowerCase();
      const pSellerName = (p.sellerName || '').toLowerCase();
      const pBrand = (p.brand || '').toLowerCase();

      const matchDirect = pSellerId === selFilt || pSellerName === selFilt || pBrand === selFilt;
      if (!matchDirect) {
        const matchedSellerObj = sellers.find(s => 
          (s.sellerId && s.sellerId.toString().toLowerCase() === selFilt) ||
          (s.tradeName && s.tradeName.toLowerCase() === selFilt) ||
          (s.businessName && s.businessName.toLowerCase() === selFilt) ||
          (s._id && s._id.toString().toLowerCase() === selFilt)
        );
        if (matchedSellerObj) {
          const sId = (matchedSellerObj.sellerId || '').toString().toLowerCase();
          const sTrade = (matchedSellerObj.tradeName || '').toLowerCase();
          const sBus = (matchedSellerObj.businessName || '').toLowerCase();
          const matchesObj = (sId && pSellerId === sId) ||
                             (sTrade && (pSellerName === sTrade || pBrand === sTrade)) ||
                             (sBus && pSellerName === sBus);
          if (!matchesObj) return false;
        } else {
          return false;
        }
      }
    }
    if (productSearch.trim()) {
      const q = productSearch.toLowerCase();
      const matchT = p.title?.toLowerCase().includes(q);
      const matchB = p.brand?.toLowerCase().includes(q);
      if (!matchT && !matchB) return false;
    }
    return true;
  });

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

  // Filtered Inventory
  const filteredInventory = products.filter(p => {
    if (stockStatusFilter === 'out') return isProductOutOfStock(p);
    if (stockStatusFilter === 'low') return isProductLowStock(p);
    if (stockStatusFilter === 'healthy') return !isProductOutOfStock(p) && !isProductLowStock(p);
    return true;
  });

  // Filtered Orders
  const filteredOrders = orders.filter(o => {
    if (orderStatusFilter !== 'all' && o.masterStatus !== orderStatusFilter) return false;
    if (orderSearch.trim()) {
      const q = orderSearch.toLowerCase();
      const matchNum = o.orderNumber?.toLowerCase().includes(q);
      const matchName = o.customer?.name?.toLowerCase().includes(q);
      if (!matchNum && !matchName) return false;
    }
    return true;
  });

  // Metadata mapping for each administration page
  const tabMetadata = {
    dashboard: {
      title: 'Executive Marketplace Dashboard',
      subtitle: 'Holistic performance overview, GMV volume, merchant commissions, order pipeline, and operational alerts',
      icon: LayoutDashboard,
      badge: 'Live Overview',
      color: '#ff3e6c',
      bgColor: '#fff1f2',
      borderColor: '#fecdd3',
      badgeBg: '#ffe4e6',
      badgeColor: '#e11d48'
    },
    products: {
      title: 'Product Catalog & Inventory Listings',
      subtitle: 'Manage multi-vendor catalog items, variants, stock pricing, and storefront visibility',
      icon: Package,
      badge: `${products.length} Products`,
      color: '#2563eb',
      bgColor: '#eff6ff',
      borderColor: '#bfdbfe',
      badgeBg: '#dbeafe',
      badgeColor: '#1d4ed8'
    },
    categories: {
      title: 'Marketplace Categories & Taxonomy',
      subtitle: 'Configure product categories, slug keys, and category-weighted commission take-rates',
      icon: Layers,
      badge: `${categories.filter(c => c.slug !== 'all').length} Categories`,
      color: '#7c3aed',
      bgColor: '#f5f3ff',
      borderColor: '#ddd6fe',
      badgeBg: '#ede9fe',
      badgeColor: '#6d28d9'
    },
    inventory: {
      title: 'Warehouse Stock & Inventory Balances',
      subtitle: 'Real-time multi-vendor stock levels, variant allocations, and replenishment alerts',
      icon: AlertTriangle,
      badge: `${lowStockCount + outOfStockCount} Low/Out`,
      color: '#ea580c',
      bgColor: '#fff7ed',
      borderColor: '#fed7aa',
      badgeBg: (lowStockCount + outOfStockCount) > 0 ? '#fee2e2' : '#dcfce7',
      badgeColor: (lowStockCount + outOfStockCount) > 0 ? '#dc2626' : '#15803d'
    },
    sellers: {
      title: 'Verified Merchant Directory & Take-Rates',
      subtitle: 'Onboard new sellers, verify GSTIN, configure commission percentages, and inspect stores',
      icon: Store,
      badge: `${sellers.length} Registered Sellers`,
      color: '#0284c7',
      bgColor: '#f0f9ff',
      borderColor: '#bae6fd',
      badgeBg: '#e0f2fe',
      badgeColor: '#0369a1'
    },
    settlements: {
      title: 'Settlement Cycles, Balances & Payout Transfers',
      subtitle: 'Audit quarterly/monthly settlement cycles, generate UTR receipts, and remit bank payouts',
      icon: CreditCard,
      badge: `${sellers.length} Merchant Cycles`,
      color: '#16a34a',
      bgColor: '#f0fdf4',
      borderColor: '#bbf7d0',
      badgeBg: '#dcfce7',
      badgeColor: '#15803d'
    },
    ads: {
      title: 'Prime Storefront Advertisements & Hero Banners',
      subtitle: 'Control promotional carousel banners, deal callouts, and vendor sponsorship spots',
      icon: Megaphone,
      badge: `${advertisements.length} Campaigns`,
      color: '#d97706',
      bgColor: '#fffbeb',
      borderColor: '#fde68a',
      badgeBg: '#fef3c7',
      badgeColor: '#b45309'
    },
    coupons: {
      title: 'Global Marketplace Coupons & Promo Codes',
      subtitle: 'Manage discount codes, percentage cuts, minimum purchase thresholds, and promotional deals',
      icon: Tag,
      badge: `${coupons.length} Active Vouchers`,
      color: '#db2777',
      bgColor: '#fdf2f8',
      borderColor: '#fbcfe8',
      badgeBg: '#fce7f3',
      badgeColor: '#be185d'
    },
    bankoffers: {
      title: 'Bank & Card Offer Management',
      subtitle: 'Create dynamic credit card, debit card & UPI cashback offers with date/time scheduling for the checkout carousel',
      icon: CreditCard,
      badge: `${bankOffers.length} Card Offers`,
      color: '#0369a1',
      bgColor: '#eff6ff',
      borderColor: '#bfdbfe',
      badgeBg: '#dbeafe',
      badgeColor: '#1d4ed8'
    },
    orders: {
      title: 'Multi-Seller Orders & Customer Shipments',
      subtitle: 'Track order packages, fulfillment dispatches, delivery statuses, and customer addresses',
      icon: Truck,
      badge: `${orders.length} Package Orders`,
      color: '#059669',
      bgColor: '#ecfdf5',
      borderColor: '#a7f3d0',
      badgeBg: '#d1fae5',
      badgeColor: '#047857'
    }
  };

  const currentMeta = tabMetadata[activeTab] || tabMetadata.dashboard;
  const CurrentIcon = currentMeta.icon;

  const navSections = [
    {
      group: 'MAIN DASHBOARD',
      items: [
        { id: 'dashboard', label: 'Executive Dashboard', icon: LayoutDashboard, color: '#ff3e6c' }
      ]
    },
    {
      group: 'CORE COMMERCE',
      items: [
        { id: 'products', label: 'Product Catalog', icon: Package, count: products.length, color: '#38bdf8' },
        { id: 'categories', label: 'Categories Matrix', icon: Layers, count: categories.filter(c => c.slug !== 'all').length, color: '#a855f7' },
        { id: 'inventory', label: 'Stock & Inventory', icon: AlertTriangle, count: lowStockCount + outOfStockCount, alert: (lowStockCount + outOfStockCount) > 0, color: '#fb923c' },
        { id: 'orders', label: 'Orders & Shipments', icon: Truck, count: orders.length, color: '#4ade80' }
      ]
    },
    {
      group: 'MERCHANTS & FINANCES',
      items: [
        { id: 'sellers', label: 'Registered Sellers', icon: Store, count: sellers.length, color: '#38bdf8' },
        { id: 'settlements', label: 'Settlement Cycles & Payouts', icon: CreditCard, color: '#34d399' }
      ]
    },
    {
      group: 'MARKETING & PROMOTIONS',
      items: [
        { id: 'ads', label: 'Advertisements & Banners', icon: Megaphone, count: advertisements.length, color: '#facc15' },
        { id: 'coupons', label: 'Coupons & Discounts', icon: Tag, count: coupons.length, color: '#f472b6' },
        { id: 'bankoffers', label: 'Bank & Card Offers', icon: CreditCard, count: bankOffers.length, color: '#38bdf8' }
      ]
    }
  ];

  return (
    <div className="admin-dashboard-layout" style={{ backgroundColor: '#f1f5f9', minHeight: '100vh', display: 'flex' }}>
      
      {/* ========================================================= */}
      {/* ENTERPRISE SUPER ADMIN SIDEBAR NAVIGATION                  */}
      {/* ========================================================= */}
      <aside
        className="admin-sidebar-aside"
        style={{
          width: isSidebarCollapsed ? '78px' : '270px',
          transition: 'width 0.22s cubic-bezier(0.4, 0, 0.2, 1)',
          backgroundColor: '#0f172a',
          color: '#f8fafc',
          borderRight: '1px solid #1e293b',
          display: 'flex',
          flexDirection: 'column',
          position: 'sticky',
          top: 0,
          height: '100vh',
          maxHeight: '100vh',
          overflow: 'hidden',
          zIndex: 100,
          flexShrink: 0,
          boxShadow: '4px 0 24px rgba(0,0,0,0.08)'
        }}
      >
        {/* Sidebar Header Brand */}
        <div style={{
          height: '64px',
          boxSizing: 'border-box',
          padding: isSidebarCollapsed ? '0 12px' : '0 20px',
          borderBottom: '1px solid #1e293b',
          display: 'flex',
          alignItems: 'center',
          justifyContent: isSidebarCollapsed ? 'center' : 'space-between',
          gap: '10px',
          flexShrink: 0
        }}>
          {!isSidebarCollapsed ? (
            <div style={{ overflow: 'hidden' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: 'linear-gradient(135deg, #ff3e6c, #e11d48)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  fontWeight: '900',
                  boxShadow: '0 4px 12px rgba(255, 62, 108, 0.3)'
                }}>
                  ⚡
                </div>
                <div>
                  <div style={{ fontSize: '15px', fontWeight: '900', color: '#ffffff', letterSpacing: '-0.3px', lineHeight: 1.1 }}>
                    NEXUS ADMIN
                  </div>
                  <div style={{ fontSize: '10px', color: '#38bdf8', fontWeight: '800', letterSpacing: '0.5px' }}>
                    ENTERPRISE CONTROL
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #ff3e6c, #e11d48)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontWeight: '900'
            }}>
              ⚡
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#94a3b8',
              borderRadius: '6px',
              padding: '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease'
            }}
            title={isSidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {isSidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        {/* Sidebar Nav Items - Smooth Dedicated Scrollable Container */}
        <div 
          className="admin-sidebar-scrollable-menu"
          style={{ 
            flex: '1 1 0%', 
            minHeight: 0, 
            height: 'calc(100vh - 64px)',
            overflowY: 'auto', 
            overflowX: 'hidden',
            overscrollBehavior: 'contain',
            padding: isSidebarCollapsed ? '16px 8px' : '16px 14px' 
          }}
        >
          {navSections.map((sec, secIdx) => (
            <div key={secIdx} style={{ marginBottom: '22px' }}>
              {!isSidebarCollapsed && (
                <div style={{
                  fontSize: '10px',
                  fontWeight: '800',
                  color: '#64748b',
                  letterSpacing: '0.8px',
                  textTransform: 'uppercase',
                  padding: '0 10px',
                  marginBottom: '8px'
                }}>
                  {sec.group}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {sec.items.map(item => {
                  const isSel = activeTab === item.id;
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveTab(item.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: isSidebarCollapsed ? 'center' : 'space-between',
                        gap: '12px',
                        padding: isSidebarCollapsed ? '12px 0' : '10px 14px',
                        borderRadius: '10px',
                        backgroundColor: isSel ? 'rgba(255, 62, 108, 0.15)' : 'transparent',
                        color: isSel ? '#ffffff' : '#94a3b8',
                        border: isSel ? '1px solid rgba(255, 62, 108, 0.4)' : '1px solid transparent',
                        cursor: 'pointer',
                        textAlign: 'left',
                        position: 'relative',
                        transition: 'all 0.15s ease',
                        width: '100%'
                      }}
                      title={isSidebarCollapsed ? item.label : undefined}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                          color: isSel ? '#ff3e6c' : item.color,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          <Icon size={18} />
                        </div>
                        {!isSidebarCollapsed && (
                          <span style={{ fontSize: '13px', fontWeight: isSel ? '800' : '600' }}>
                            {item.label}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* ========================================================= */}
      {/* MAIN WORKSPACE CONTENT AREA WITH TOP NAVBAR                */}
      {/* ========================================================= */}
      <main style={{
        flex: 1,
        minWidth: 0,
        backgroundColor: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        overflowX: 'hidden'
      }}>
        {/* Sleek Top Admin Navbar matching Dark Sidebar Theme */}
        <header style={{
          backgroundColor: '#0f172a',
          borderBottom: '1px solid #1e293b',
          height: '64px',
          boxSizing: 'border-box',
          padding: '0 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 90,
          boxShadow: '0 4px 20px rgba(0,0,0,0.2)'
        }}>
          {/* Left: Refined Console Badge & System Pulse */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              backgroundColor: 'rgba(56, 189, 248, 0.08)',
              color: '#38bdf8',
              border: '1px solid rgba(56, 189, 248, 0.22)',
              fontSize: '11px',
              fontWeight: '800',
              padding: '5px 12px',
              borderRadius: '8px',
              letterSpacing: '0.6px',
              display: 'flex',
              alignItems: 'center',
              gap: '7px'
            }}>
              <ShieldCheck size={13} color="#38bdf8" />
              <span>NEXUS CONTROL HUB</span>
            </div>
            <div style={{
              fontSize: '11.5px',
              color: '#94a3b8',
              fontWeight: '500',
              display: 'flex',
              alignItems: 'center',
              gap: '7px'
            }}>
              <span style={{
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                backgroundColor: '#22c55e',
                display: 'inline-block',
                boxShadow: '0 0 10px rgba(34, 197, 94, 0.8)'
              }} />
              <span>Gateway Online</span>
            </div>
          </div>

          {/* Right Corner: Ultra-Modern SaaS Profile Pill with Hover & Click Dropdown */}
          <div 
            ref={adminProfileRef}
            style={{ position: 'relative' }}
            onMouseEnter={handleProfileMouseEnter}
            onMouseLeave={handleProfileMouseLeave}
          >
            <div 
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
                setAdminProfileOpen(prev => !prev);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setAdminProfileOpen(prev => !prev);
                }
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '4px 12px 4px 6px',
                borderRadius: '9999px',
                backgroundColor: adminProfileOpen ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.03)',
                border: '1px solid',
                borderColor: adminProfileOpen ? 'rgba(56, 189, 248, 0.4)' : 'rgba(255, 255, 255, 0.08)',
                cursor: 'pointer',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                boxShadow: adminProfileOpen ? '0 0 16px rgba(56, 189, 248, 0.15)' : 'none',
                backdropFilter: 'blur(10px)',
                userSelect: 'none'
              }}
            >
              {/* Vibrant Gradient Avatar with Live Status Ring */}
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #3b82f6 0%, #6366f1 50%, #8b5cf6 100%)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '800',
                  fontSize: '12px',
                  boxShadow: '0 2px 8px rgba(99, 102, 241, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.4)'
                }}>
                  <ShieldCheck size={16} />
                </div>
                <span style={{
                  position: 'absolute',
                  bottom: '0',
                  right: '0',
                  width: '8.5px',
                  height: '8.5px',
                  borderRadius: '50%',
                  backgroundColor: '#22c55e',
                  border: '2px solid #0f172a',
                  boxShadow: '0 0 6px rgba(34, 197, 94, 0.9)'
                }} />
              </div>

              {/* Identity & Role Badge */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', textAlign: 'left' }}>
                <div style={{
                  fontSize: '12.5px',
                  fontWeight: '700',
                  color: '#ffffff',
                  lineHeight: 1.1,
                  letterSpacing: '-0.2px'
                }}>
                  {currentUser?.name || 'Super Admin'}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{
                    fontSize: '9px',
                    fontWeight: '800',
                    color: '#38bdf8',
                    backgroundColor: 'rgba(56, 189, 248, 0.14)',
                    border: '1px solid rgba(56, 189, 248, 0.25)',
                    padding: '1px 5px',
                    borderRadius: '4px',
                    letterSpacing: '0.4px'
                  }}>
                    ADMIN
                  </span>
                  <span style={{ fontSize: '10px', color: '#94a3b8', fontWeight: '500' }}>
                    Operator
                  </span>
                </div>
              </div>

              <ChevronDown 
                size={14} 
                style={{ 
                  color: adminProfileOpen ? '#38bdf8' : '#94a3b8', 
                  marginLeft: '2px',
                  transform: adminProfileOpen ? 'rotate(180deg)' : 'none', 
                  transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)' 
                }} 
              />
            </div>

            {/* Elevated Modern Dropdown Menu with zero hover-gap container */}
            {adminProfileOpen && (
              <div 
                style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  paddingTop: '8px',
                  zIndex: 1000
                }}
                onMouseEnter={handleProfileMouseEnter}
                onMouseLeave={handleProfileMouseLeave}
              >
                <div style={{
                  width: '260px',
                  backgroundColor: '#0b1120',
                  borderRadius: '16px',
                  boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  padding: '10px',
                  backdropFilter: 'blur(20px)',
                  animation: 'fadeIn 0.15s ease'
                }}>
                  {/* User Identity Banner Card */}
                  <div style={{
                    padding: '12px',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.05)',
                    marginBottom: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px'
                  }}>
                    <div style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '10px',
                      background: 'linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '14px',
                      fontWeight: '800',
                      flexShrink: 0,
                      boxShadow: '0 2px 10px rgba(99, 102, 241, 0.3)'
                    }}>
                      <ShieldCheck size={18} />
                    </div>
                    <div style={{ overflow: 'hidden', flex: 1 }}>
                      <div style={{
                        fontSize: '13px',
                        fontWeight: '800',
                        color: '#ffffff',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}>
                        {currentUser?.name || 'Super Admin'}
                      </div>
                      <div style={{
                        fontSize: '11px',
                        color: '#64748b',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        marginTop: '1px'
                      }}>
                        {currentUser?.email || 'admin@nexus.com'}
                      </div>
                    </div>
                  </div>

                  {/* Option 1: Preview Storefront */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setAdminProfileOpen(false);
                      if (setViewMode) setViewMode('customer');
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid transparent',
                      backgroundColor: 'transparent',
                      color: '#f8fafc',
                      fontSize: '12.5px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(56, 189, 248, 0.08)';
                      e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.2)';
                      e.currentTarget.style.color = '#38bdf8';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.borderColor = 'transparent';
                      e.currentTarget.style.color = '#f8fafc';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(56, 189, 248, 0.12)',
                        color: '#38bdf8',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <ShoppingBag size={14} />
                      </div>
                      <div>
                        <div>Preview Storefront</div>
                        <div style={{ fontSize: '10.5px', color: '#64748b', fontWeight: '500' }}>
                          Switch to customer view
                        </div>
                      </div>
                    </div>
                    <ChevronRight size={14} style={{ color: '#475569' }} />
                  </button>

                  {/* Option 2: Logout */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setAdminProfileOpen(false);
                      if (logout) logout();
                      if (setViewMode) setViewMode('customer');
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid transparent',
                      backgroundColor: 'transparent',
                      color: '#f87171',
                      fontSize: '12.5px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.15s ease',
                      marginTop: '4px'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
                      e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.2)';
                      e.currentTarget.style.color = '#ef4444';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.borderColor = 'transparent';
                      e.currentTarget.style.color = '#f87171';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(239, 68, 68, 0.12)',
                        color: '#ef4444',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <LogOut size={14} />
                      </div>
                      <div>
                        <div>Logout Session</div>
                        <div style={{ fontSize: '10.5px', color: '#7f1d1d', fontWeight: '500' }}>
                          End admin session
                        </div>
                      </div>
                    </div>
                    <ChevronRight size={14} style={{ color: '#7f1d1d' }} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Inner Tab Content Area */}
        <div style={{ padding: '24px 32px 70px 32px', flex: 1 }}>
        
        {/* ========================================================= */}
        {/* TAB: DASHBOARD OVERVIEW & EXECUTIVE ANALYTICS            */}
        {/* ========================================================= */}
        {activeTab === 'dashboard' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Top Executive Header with Quick Actions */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '16px',
              marginBottom: '4px'
            }}>
              <div>
                <h2 style={{ fontSize: '26px', fontWeight: '900', color: '#0f172a', letterSpacing: '-0.5px', marginTop: '0' }}>
                  ⚡ Executive Operations & Analytics Dashboard
                </h2>
                <p style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
                  Live multi-seller marketplace metrics, gross revenue, merchant settlements, fulfillment status, and catalog health.
                </p>
              </div>

            </div>

            {/* PERIOD SELECTION & COMMISSION ANALYTICS TOOLBAR */}
            <div style={{
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              padding: '14px 20px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '14px'
            }}>
              {/* Left: Period Type Switcher */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '12px', fontWeight: '800', color: '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Calendar size={15} style={{ color: '#2563eb' }} />
                  <span>Select Period:</span>
                </span>

                <div style={{
                  display: 'inline-flex',
                  backgroundColor: '#f1f5f9',
                  padding: '3px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0'
                }}>
                  {[
                    { id: 'all', label: 'All Time' },
                    { id: 'monthly', label: '📅 Monthly' },
                    { id: 'quarterly', label: '📊 Quarterly' },
                    { id: 'yearly', label: '🗓️ Yearly' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPeriodType(tab.id)}
                      style={{
                        padding: '6px 14px',
                        borderRadius: '6px',
                        border: 'none',
                        fontSize: '12px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        backgroundColor: periodType === tab.id ? '#0f172a' : 'transparent',
                        color: periodType === tab.id ? '#ffffff' : '#64748b',
                        transition: 'all 0.15s ease',
                        boxShadow: periodType === tab.id ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Dynamic Period Dropdowns based on active selection */}
                {periodType === 'monthly' && (
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '12px',
                      fontWeight: '700',
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      cursor: 'pointer',
                      outline: 'none'
                    }}
                  >
                    <option value="2026-10">October 2026 (Current Month)</option>
                    <option value="2026-09">September 2026</option>
                    <option value="2026-08">August 2026</option>
                    <option value="2026-07">July 2026</option>
                    <option value="2026-06">June 2026</option>
                    <option value="2026-05">May 2026</option>
                    <option value="2026-04">April 2026</option>
                    <option value="2026-03">March 2026</option>
                    <option value="2026-02">February 2026</option>
                    <option value="2026-01">January 2026</option>
                  </select>
                )}

                {periodType === 'quarterly' && (
                  <select
                    value={selectedQuarter}
                    onChange={(e) => setSelectedQuarter(e.target.value)}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '12px',
                      fontWeight: '700',
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      cursor: 'pointer',
                      outline: 'none'
                    }}
                  >
                    <option value="2026-Q4">Q4 2026 (Oct - Dec) • Current Quarter</option>
                    <option value="2026-Q3">Q3 2026 (Jul - Sep)</option>
                    <option value="2026-Q2">Q2 2026 (Apr - Jun)</option>
                    <option value="2026-Q1">Q1 2026 (Jan - Mar)</option>
                  </select>
                )}

                {periodType === 'yearly' && (
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '12px',
                      fontWeight: '700',
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      cursor: 'pointer',
                      outline: 'none'
                    }}
                  >
                    <option value="2026">Financial Year 2026 (Current)</option>
                    <option value="2025">Financial Year 2025</option>
                    <option value="2024">Financial Year 2024</option>
                  </select>
                )}
              </div>

              {/* Right: Suggested Commission & AI Revenue Intelligence Trigger */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowCommissionIntelligenceModal(true)}
                  style={{
                    backgroundColor: '#fff1f2',
                    color: '#e11d48',
                    border: '1.5px solid #fecdd3',
                    padding: '8px 14px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: '800',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <Sparkles size={15} style={{ color: '#e11d48' }} />
                  <span>Suggested Commission Intelligence</span>
                  {potentialRevenueDelta > 0 && (
                    <span style={{
                      backgroundColor: '#e11d48',
                      color: '#ffffff',
                      fontSize: '10px',
                      fontWeight: '900',
                      padding: '2px 7px',
                      borderRadius: '10px'
                    }}>
                      +₹{Math.round(potentialRevenueDelta).toLocaleString('en-IN')} Boost
                    </span>
                  )}
                </button>
              </div>
            </div>

        {/* Executive KPI Metric Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '14px',
          marginBottom: '24px'
        }}>
          {/* Card 1: GMV */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '16px 18px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>
              <span>Marketplace GMV</span>
              <DollarSign size={16} style={{ color: '#10b981' }} />
            </div>
            <div style={{ fontSize: '22px', fontWeight: '900', color: '#0f172a', marginTop: '6px' }}>
              ₹{periodGmv.toLocaleString('en-IN')}
            </div>
            <div style={{ fontSize: '11px', color: '#10b981', fontWeight: '600', marginTop: '4px' }}>
              {periodType === 'all' ? 'Gross Customer Volume' : `${periodType.toUpperCase()} Period Volume`}
            </div>
          </div>

          {/* Card 2: Platform Commission */}
          <div 
            onClick={() => setShowCommissionIntelligenceModal(true)}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              padding: '16px 18px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
              cursor: 'pointer',
              transition: 'border-color 0.15s ease'
            }}
            onMouseEnter={(e) => e.currentTarget.style.borderColor = '#ff3e6c'}
            onMouseLeave={(e) => e.currentTarget.style.borderColor = '#e2e8f0'}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>
              <span>Commission Earned</span>
              <TrendingUp size={16} style={{ color: '#ff3e6c' }} />
            </div>
            <div style={{ fontSize: '22px', fontWeight: '900', color: '#ff3e6c', marginTop: '6px' }}>
              ₹{periodCommission.toLocaleString('en-IN')}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px' }}>
              <span style={{ fontSize: '11px', color: '#64748b' }}>
                {periodType === 'all' ? 'From multi-seller orders' : `${periodType.toUpperCase()} Net Earned`}
              </span>
              <span style={{
                fontSize: '10px',
                fontWeight: '800',
                color: '#059669',
                backgroundColor: '#ecfdf5',
                padding: '1px 6px',
                borderRadius: '4px'
              }}>
                💡 Suggested: ₹{Math.round(projectedSuggestedCommission).toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Card 3: Master Orders */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '16px 18px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>
              <span>Total Orders</span>
              <ShoppingBag size={16} style={{ color: '#2563eb' }} />
            </div>
            <div style={{ fontSize: '22px', fontWeight: '900', color: '#0f172a', marginTop: '6px' }}>
              {periodOrders.length} Orders
            </div>
            <div style={{ fontSize: '11px', color: '#2563eb', fontWeight: '600', marginTop: '4px' }}>
              {periodType === 'all' ? 'Multi-vendor shipments' : 'In Selected Period'}
            </div>
          </div>

          {/* Card 4: Inventory Alert */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '16px 18px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>
              <span>Low Stock Alerts</span>
              <AlertTriangle size={16} style={{ color: (lowStockCount + outOfStockCount) > 0 ? '#ef4444' : '#10b981' }} />
            </div>
            <div style={{ fontSize: '22px', fontWeight: '900', color: (lowStockCount + outOfStockCount) > 0 ? '#ef4444' : '#10b981', marginTop: '6px' }}>
              {lowStockCount + outOfStockCount} Items
            </div>
            <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
              {outOfStockCount > 0 ? `${outOfStockCount} out of stock` : 'Healthy stock levels'}
            </div>
          </div>

          {/* Card 5: Active Sellers */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '16px 18px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>
              <span>Verified Sellers</span>
              <Store size={16} style={{ color: '#0891b2' }} />
            </div>
            <div style={{ fontSize: '22px', fontWeight: '900', color: '#0f172a', marginTop: '6px' }}>
              {sellers.length} Vendors
            </div>
            <div style={{ fontSize: '11px', color: '#0891b2', fontWeight: '600', marginTop: '4px' }}>
              GST & Bank Verified
            </div>
          </div>

          {/* Card 6: Active Promos */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '16px 18px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>
              <span>Active Promos</span>
              <Tag size={16} style={{ color: '#ec4899' }} />
            </div>
            <div style={{ fontSize: '22px', fontWeight: '900', color: '#0f172a', marginTop: '6px' }}>
              {coupons.filter(c => c.active !== false).length + advertisements.filter(a => a.active !== false).length} Live
            </div>
            <div style={{ fontSize: '11px', color: '#ec4899', fontWeight: '600', marginTop: '4px' }}>
              {coupons.length} Coupons • {advertisements.length} Ads
            </div>
          </div>
        </div>

        {/* Dashboard Operational Deep Dive (2-Column Grid) */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
          gap: '20px'
        }}>
          {/* Widget 1: Recent Orders Overview */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            padding: '20px',
            boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Truck size={18} style={{ color: '#2563eb' }} />
                <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                  Recent Marketplace Orders
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#2563eb',
                  fontSize: '12px',
                  fontWeight: '800',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <span>View All ({orders.length})</span>
                <ArrowRight size={13} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {orders.slice(0, 5).map(o => (
                <div
                  key={o.orderNumber}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    backgroundColor: '#f8fafc',
                    borderRadius: '10px',
                    border: '1px solid #f1f5f9'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: '800', fontSize: '13px', color: '#0f172a' }}>
                      {o.orderNumber}
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                      {o.customer?.name || 'Customer'} • {new Date(o.createdAt || Date.now()).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: '900', fontSize: '13px', color: '#0f172a' }}>
                      ₹{Number(o.totalAmount || 0).toLocaleString('en-IN')}
                    </div>
                    <span style={{
                      display: 'inline-block',
                      marginTop: '3px',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      fontSize: '10px',
                      fontWeight: '800',
                      backgroundColor: o.masterStatus === 'DELIVERED' ? '#dcfce7' : (o.masterStatus === 'SHIPPED' ? '#e0f2fe' : '#fef3c7'),
                      color: o.masterStatus === 'DELIVERED' ? '#15803d' : (o.masterStatus === 'SHIPPED' ? '#0369a1' : '#b45309')
                    }}>
                      {o.masterStatus || 'PROCESSING'}
                    </span>
                  </div>
                </div>
              ))}
              {orders.length === 0 && (
                <div style={{ padding: '24px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>
                  No customer orders recorded yet.
                </div>
              )}
            </div>
          </div>

          {/* Widget 2: Critical Stock & Replenishment Alerts */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            padding: '20px',
            boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle size={18} style={{ color: '#ea580c' }} />
                <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                  Stock Replenishment Alerts
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('inventory')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#ea580c',
                  fontSize: '12px',
                  fontWeight: '800',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <span>Manage Stock ({lowStockCount + outOfStockCount})</span>
                <ArrowRight size={13} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {products.filter(p => p.stock <= 5).slice(0, 5).map(p => (
                <div
                  key={p.id || p._id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    backgroundColor: p.stock === 0 ? '#fff5f5' : '#fffaf5',
                    borderRadius: '10px',
                    border: p.stock === 0 ? '1px solid #fee2e2' : '1px solid #ffedd5'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <img 
                      src={p.thumbnail || (p.images && p.images[0]) || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=100'} 
                      alt="" 
                      style={{ width: '38px', height: '38px', borderRadius: '8px', objectFit: 'cover' }}
                    />
                    <div>
                      <div style={{ fontWeight: '800', fontSize: '13px', color: '#0f172a', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {p.title}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        {p.sellerName || 'Merchant'} • ₹{p.price}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <span style={{
                      padding: '3px 8px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: '900',
                      backgroundColor: p.stock === 0 ? '#fee2e2' : '#ffedd5',
                      color: p.stock === 0 ? '#dc2626' : '#c2410c'
                    }}>
                      {p.stock === 0 ? '🚫 OUT OF STOCK' : `⚠️ ${p.stock} left`}
                    </span>
                  </div>
                </div>
              ))}

              {products.filter(p => p.stock <= 5).length === 0 && (
                <div style={{ padding: '30px', textAlign: 'center', color: '#10b981', fontWeight: '700', fontSize: '13px' }}>
                  ✓ All product inventory levels are healthy!
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Widget 3: Quick Navigation Launchpad */}
        <div style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          padding: '20px 24px',
          boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
        }}>
          <div style={{ fontSize: '13px', fontWeight: '900', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '14px' }}>
            🚀 Direct Admin Workspaces
          </div>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '12px'
          }}>
            {[
              { id: 'products', label: 'Product Catalog', icon: Package, count: `${products.length} Items`, color: '#2563eb', bg: '#eff6ff' },
              { id: 'categories', label: 'Categories Matrix', icon: Layers, count: `${categories.filter(c => c.slug !== 'all').length} Categories`, color: '#7c3aed', bg: '#f5f3ff' },
              { id: 'inventory', label: 'Stock & Inventory', icon: AlertTriangle, count: `${lowStockCount + outOfStockCount} Alerts`, color: '#ea580c', bg: '#fff7ed' },
              { id: 'orders', label: 'Orders & Shipments', icon: Truck, count: `${orders.length} Orders`, color: '#059669', bg: '#ecfdf5' },
              { id: 'sellers', label: 'Registered Sellers', icon: Store, count: `${sellers.length} Merchants`, color: '#0284c7', bg: '#f0f9ff' },
              { id: 'settlements', label: 'Settlement Cycles', icon: CreditCard, count: `${sellers.length} Cycles`, color: '#16a34a', bg: '#f0fdf4' },
              { id: 'ads', label: 'Advertisements', icon: Megaphone, count: `${advertisements.length} Campaigns`, color: '#d97706', bg: '#fffbeb' },
              { id: 'coupons', label: 'Coupons & Vouchers', icon: Tag, count: `${coupons.length} Active`, color: '#db2777', bg: '#fdf2f8' }
            ].map(card => {
              const CardIcon = card.icon;
              return (
                <div
                  key={card.id}
                  onClick={() => setActiveTab(card.id)}
                  style={{
                    padding: '14px 16px',
                    borderRadius: '12px',
                    backgroundColor: card.bg,
                    border: '1px solid #e2e8f0',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ color: card.color }}>
                      <CardIcon size={20} />
                    </div>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>
                        {card.label}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        {card.count}
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={14} style={{ color: '#94a3b8' }} />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    )}

    {/* ========================================================= */}
    {/* DEDICATED MANAGEMENT PAGE HEADER (PRODUCTS, CATEGORIES, ETC.) */}
    {/* ========================================================= */}
    {activeTab !== 'dashboard' && (
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        padding: '18px 24px',
        border: '1px solid #e2e8f0',
        marginBottom: '20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px',
        boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            backgroundColor: currentMeta.bgColor,
            color: currentMeta.color,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: `1px solid ${currentMeta.borderColor}`
          }}>
            <CurrentIcon size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0f172a', margin: 0 }}>
                {currentMeta.title}
              </h3>
              <span style={{
                fontSize: '11px',
                fontWeight: '800',
                padding: '2px 8px',
                borderRadius: '999px',
                backgroundColor: currentMeta.badgeBg,
                color: currentMeta.badgeColor
              }}>
                {currentMeta.badge}
              </span>
            </div>
            <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0' }}>
              {currentMeta.subtitle}
            </p>
          </div>
        </div>

        {/* DEDICATED ADD / ACTION BUTTON FOR ACTIVE PAGE */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {activeTab === 'products' && (
            <button
              type="button"
              onClick={() => {
                setNewImages([]);
                setPrimaryImageIndex(0);
                setShowAddProductModal(true);
              }}
              className="btn-primary"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 20px',
                fontSize: '13px',
                fontWeight: '800',
                borderRadius: '10px',
                boxShadow: '0 4px 12px rgba(255, 62, 108, 0.3)',
                cursor: 'pointer'
              }}
            >
              <PlusCircle size={16} />
              <span>+ Add New Product</span>
            </button>
          )}

          {activeTab === 'categories' && (
            <button
              type="button"
              onClick={() => setShowAddCategoryModal(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 20px',
                fontSize: '13px',
                fontWeight: '800',
                borderRadius: '10px',
                backgroundColor: '#7c3aed',
                color: '#ffffff',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(124, 58, 237, 0.3)'
              }}
            >
              <PlusCircle size={16} />
              <span>+ Add New Category</span>
            </button>
          )}

          {activeTab === 'sellers' && (
            <button
              type="button"
              onClick={() => setActiveModal('addSeller')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 20px',
                fontSize: '13px',
                fontWeight: '800',
                borderRadius: '10px',
                backgroundColor: '#0284c7',
                color: '#ffffff',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(2, 132, 199, 0.3)'
              }}
            >
              <Store size={16} />
              <span>+ Onboard Seller</span>
            </button>
          )}

          {activeTab === 'settlements' && (
            <button
              type="button"
              onClick={handleExportPayoutCSV}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 20px',
                fontSize: '13px',
                fontWeight: '800',
                borderRadius: '10px',
                backgroundColor: '#059669',
                color: '#ffffff',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(5, 150, 105, 0.3)'
              }}
            >
              <Download size={16} />
              <span>Export Payout Sheet (CSV)</span>
            </button>
          )}

          {activeTab === 'ads' && (
            <button
              type="button"
              onClick={() => setShowAddAdModal(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 20px',
                fontSize: '13px',
                fontWeight: '800',
                borderRadius: '10px',
                backgroundColor: '#d97706',
                color: '#ffffff',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(217, 119, 6, 0.3)'
              }}
            >
              <Megaphone size={16} />
              <span>+ New Banner Ad</span>
            </button>
          )}

          {activeTab === 'coupons' && (
            <button
              type="button"
              onClick={() => setShowAddCouponModal(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 20px',
                fontSize: '13px',
                fontWeight: '800',
                borderRadius: '10px',
                backgroundColor: '#db2777',
                color: '#ffffff',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(219, 39, 119, 0.3)'
              }}
            >
              <Tag size={16} />
              <span>+ Create Coupon</span>
            </button>
          )}

          {activeTab === 'inventory' && (
            <button
              type="button"
              onClick={() => setStockStatusFilter(stockStatusFilter === 'low' ? 'all' : 'low')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 18px',
                fontSize: '12px',
                fontWeight: '800',
                borderRadius: '10px',
                backgroundColor: stockStatusFilter === 'low' ? '#ea580c' : '#fff7ed',
                color: stockStatusFilter === 'low' ? '#ffffff' : '#ea580c',
                border: '1.5px solid #fed7aa',
                cursor: 'pointer'
              }}
            >
              <AlertTriangle size={15} />
              <span>{stockStatusFilter === 'low' ? 'Showing Low Stock' : `Low Stock Items (${lowStockCount + outOfStockCount})`}</span>
            </button>
          )}

          {activeTab === 'orders' && (
            <span style={{
              fontSize: '12px',
              fontWeight: '800',
              padding: '8px 14px',
              borderRadius: '8px',
              backgroundColor: '#ecfdf5',
              color: '#059669',
              border: '1px solid #a7f3d0'
            }}>
              📦 Total Orders: {orders.length}
            </span>
          )}
        </div>
      </div>
    )}

        {/* ========================================================= */}
        {/* TAB 1: PRODUCT CATALOG & ACTIONS                          */}
        {/* ========================================================= */}
        {activeTab === 'products' && (
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            overflow: 'hidden',
            boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
          }}>
            {/* Catalog Filter Controls */}
            <div style={{
              padding: '16px 20px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              backgroundColor: '#f8fafc'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: '280px' }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  backgroundColor: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  padding: '6px 12px',
                  flex: 1,
                  maxWidth: '360px'
                }}>
                  <Search size={16} style={{ color: '#94a3b8' }} />
                  <input
                    type="text"
                    placeholder="Search by title or brand..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    style={{ border: 'none', outline: 'none', fontSize: '13px', width: '100%' }}
                  />
                </div>

                <select
                  value={productCatFilter}
                  onChange={(e) => setProductCatFilter(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                    fontWeight: '600',
                    backgroundColor: '#ffffff'
                  }}
                >
                  <option value="all">All Categories ({products.length})</option>
                  {categories.filter(c => c.slug !== 'all').map(cat => {
                    const count = products.filter(p => (p.category || '').toLowerCase() === (cat.slug || '').toLowerCase() || (p.category || '').toLowerCase() === (cat.name || '').toLowerCase()).length;
                    return (
                      <option key={cat.slug || cat._id} value={cat.slug}>
                        {cat.name} ({count})
                      </option>
                    );
                  })}
                </select>

                <select
                  value={productSellerFilter}
                  onChange={(e) => setProductSellerFilter(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                    fontWeight: '600',
                    backgroundColor: '#ffffff'
                  }}
                >
                  <option value="all">All Marketplace Sellers ({products.length})</option>
                  {sellerFilterOptions.map(s => (
                    <option key={s.id || s.name} value={s.name}>
                      {s.name} ({s.count})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ fontSize: '12px', color: '#64748b', fontWeight: '600' }}>
                  Showing <strong>{filteredProducts.length}</strong> of {products.length} products
                </div>
              </div>
            </div>

            {/* Catalog Table */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                <thead>
                    <tr style={{ backgroundColor: '#ffffff', borderBottom: '2px solid #e2e8f0', color: '#64748b', fontSize: '11px', textTransform: 'uppercase' }}>
                    <th style={{ padding: '14px 20px' }}>Product</th>
                    <th style={{ padding: '14px 16px' }}>Category</th>
                    <th style={{ padding: '14px 16px' }}>Merchant / Seller</th>
                    <th style={{ padding: '14px 16px' }}>Price & MRP</th>
                    <th style={{ padding: '14px 16px' }}>Commission</th>
                    <th style={{ padding: '14px 16px' }}>Stock Balance</th>
                    <th style={{ padding: '14px 20px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map(p => {
                    const isLow = p.stock > 0 && p.stock <= 5;
                    const isOut = p.stock === 0;
                    return (
                      <tr key={p.id || p._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <img 
                            src={p.thumbnail || (p.images && p.images[0]) || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=120'} 
                            alt="" 
                            style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover', border: '1px solid #e2e8f0' }} 
                          />
                          <div>
                            <div style={{ fontWeight: '800', color: '#0f172a', maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {p.title}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                              <span style={{ fontSize: '11px', color: '#ff3e6c', fontWeight: '800' }}>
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
                          <span className="badge-verified">
                            <ShieldCheck size={12} /> {p.sellerName || 'Verified Seller'}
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

                        {/* Commission Column with Active Rate & Suggested Benchmark */}
                        <td style={{ padding: '14px 16px' }}>
                          {(() => {
                            const sellerObj = sellers.find(s => s.sellerId === p.sellerId || s.tradeName?.toLowerCase() === p.sellerName?.toLowerCase());
                            const commRate = Number(sellerObj?.commissionRate || 10);
                            const unitCut = Number(((p.price * commRate) / 100).toFixed(1));
                            const suggested = getSuggestedCommission(p.category, commRate);
                            const isUnderBenchmark = suggested.rate > commRate;

                            return (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <span style={{
                                    fontSize: '11.5px',
                                    fontWeight: '900',
                                    color: '#ff3e6c',
                                    backgroundColor: '#fff1f2',
                                    border: '1px solid #fecdd3',
                                    padding: '2px 7px',
                                    borderRadius: '5px'
                                  }}>
                                    {commRate}% Cut
                                  </span>
                                  <span style={{ fontSize: '12px', fontWeight: '800', color: '#0f172a' }}>
                                    ₹{unitCut.toLocaleString('en-IN')}<span style={{ fontSize: '10px', color: '#64748b', fontWeight: '600' }}>/unit</span>
                                  </span>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                                  <span 
                                    title={suggested.rationale}
                                    onClick={() => setShowCommissionIntelligenceModal(true)}
                                    style={{
                                      fontSize: '10px',
                                      fontWeight: '700',
                                      padding: '1px 6px',
                                      borderRadius: '4px',
                                      backgroundColor: isUnderBenchmark ? '#fef3c7' : '#ecfdf5',
                                      color: isUnderBenchmark ? '#b45309' : '#047857',
                                      border: isUnderBenchmark ? '1px solid #fde68a' : '1px solid #a7f3d0',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '3px',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    <Sparkles size={9} />
                                    <span>Suggested: {suggested.rate}%</span>
                                  </span>
                                  {isUnderBenchmark && (
                                    <span style={{ fontSize: '10px', color: '#059669', fontWeight: '800' }}>
                                      (+₹{Number(((p.price * (suggested.rate - commRate)) / 100).toFixed(1))})
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })()}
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
                              title="Edit Product"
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
                              title="Add 10 units"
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
                              +10
                            </button>

                            <button
                              onClick={() => {
                                if (window.confirm(`Are you sure you want to delete "${p.title}"?`)) {
                                  handleDeleteProduct(p.id || p._id);
                                }
                              }}
                              title="Delete Product"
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
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB: CATEGORIES MATRIX                                     */}
        {/* ========================================================= */}
        {activeTab === 'categories' && (
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            overflow: 'hidden',
            boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
          }}>
            {/* Header & Action Bar */}
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '16px',
              backgroundColor: '#f8fafc'
            }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>🗂️</span> Marketplace Categories & Taxonomy Matrix
                </h3>
                <p style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                  Manage store classifications, default platform commissions, and customer storefront navigation tabs.
                </p>
              </div>
            </div>

            {/* Quick Metrics Bar */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '16px',
              padding: '20px 24px',
              backgroundColor: '#ffffff',
              borderBottom: '1px solid #f1f5f9'
            }}>
              <div style={{ padding: '14px 18px', borderRadius: '12px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>
                  Total Active Categories
                </div>
                <div style={{ fontSize: '24px', fontWeight: '900', color: '#0f172a', marginTop: '4px' }}>
                  {categories.filter(c => c.slug !== 'all').length}
                </div>
                <div style={{ fontSize: '11px', color: '#10b981', fontWeight: '700', marginTop: '2px' }}>
                  ✓ Live on Storefront Header
                </div>
              </div>

              <div style={{ padding: '14px 18px', borderRadius: '12px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>
                  Avg. Category Commission
                </div>
                <div style={{ fontSize: '24px', fontWeight: '900', color: '#0f172a', marginTop: '4px' }}>
                  {(
                    categories.filter(c => c.slug !== 'all').reduce((sum, c) => sum + (c.commissionRate || 10), 0) /
                    (categories.filter(c => c.slug !== 'all').length || 1)
                  ).toFixed(1)}%
                </div>
                <div style={{ fontSize: '11px', color: '#6366f1', fontWeight: '700', marginTop: '2px' }}>
                  Platform Revenue Cut per Sale
                </div>
              </div>

              <div style={{ padding: '14px 18px', borderRadius: '12px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>
                  Total Classified Products
                </div>
                <div style={{ fontSize: '24px', fontWeight: '900', color: '#0f172a', marginTop: '4px' }}>
                  {products.length}
                </div>
                <div style={{ fontSize: '11px', color: '#f59e0b', fontWeight: '700', marginTop: '2px' }}>
                  Across All Marketplace Sellers
                </div>
              </div>
            </div>

            {/* Categories Table */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#64748b', fontSize: '11px', textTransform: 'uppercase' }}>
                    <th style={{ padding: '14px 20px' }}>Category Name</th>
                    <th style={{ padding: '14px 16px' }}>Slug / Key</th>
                    <th style={{ padding: '14px 16px' }}>Platform Commission</th>
                    <th style={{ padding: '14px 16px' }}>Catalog Products</th>
                    <th style={{ padding: '14px 16px' }}>Status</th>
                    <th style={{ padding: '14px 20px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.filter(c => c.slug !== 'all').map(cat => {
                    const catProducts = products.filter(p => {
                      const cName = (p.category || '').toLowerCase();
                      const slug = (cat.slug || '').toLowerCase();
                      const name = (cat.name || '').toLowerCase();
                      return cName === slug || cName === name;
                    });
                    const count = catProducts.length;

                    return (
                      <tr key={cat.slug || cat._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '10px',
                            backgroundColor: '#fce7f3',
                            color: '#db2777',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: '800',
                            fontSize: '14px',
                            border: '1px solid #fbcfe8'
                          }}>
                            <Tag size={18} />
                          </div>
                          <div>
                            <div style={{ fontWeight: '800', color: '#0f172a', fontSize: '14px' }}>
                              {cat.name}
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748b' }}>
                              Icon: {cat.icon || 'Tag'}
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: '14px 16px' }}>
                          <code style={{
                            backgroundColor: '#f1f5f9',
                            color: '#334155',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: '700'
                          }}>
                            {cat.slug}
                          </code>
                        </td>

                        <td style={{ padding: '14px 16px' }}>
                          <span style={{
                            backgroundColor: '#eff6ff',
                            color: '#2563eb',
                            padding: '4px 10px',
                            borderRadius: '999px',
                            fontSize: '12px',
                            fontWeight: '800'
                          }}>
                            {cat.commissionRate || 10}% Commission
                          </span>
                        </td>

                        <td style={{ padding: '14px 16px' }}>
                          <button
                            onClick={() => {
                              setProductCatFilter(cat.slug);
                              setActiveTab('products');
                            }}
                            style={{
                              backgroundColor: count > 0 ? '#ecfdf5' : '#f8fafc',
                              color: count > 0 ? '#059669' : '#94a3b8',
                              border: count > 0 ? '1px solid #a7f3d0' : '1px solid #e2e8f0',
                              padding: '4px 12px',
                              borderRadius: '8px',
                              fontSize: '12px',
                              fontWeight: '700',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}
                          >
                            <span>{count} Products</span>
                            <ArrowRight size={12} />
                          </button>
                        </td>

                        <td style={{ padding: '14px 16px' }}>
                          <span style={{
                            backgroundColor: '#f0fdf4',
                            color: '#16a34a',
                            padding: '3px 10px',
                            borderRadius: '999px',
                            fontSize: '11px',
                            fontWeight: '800',
                            border: '1px solid #bbf7d0'
                          }}>
                            ● Active
                          </span>
                        </td>

                        <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                            <button
                              onClick={() => {
                                setNewCategory(cat.slug);
                                setNewImages([]);
                                setPrimaryImageIndex(0);
                                setShowAddProductModal(true);
                              }}
                              className="btn-secondary"
                              style={{ padding: '5px 10px', fontSize: '11px' }}
                              title="List Product in this category"
                            >
                              + Add Product
                            </button>

                            <button
                              onClick={() => {
                                if (window.confirm(`Delete category "${cat.name}"? Products under this category will remain intact.`)) {
                                  handleDeleteCategory(cat._id || cat.slug);
                                }
                              }}
                              title="Delete Category"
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
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: STOCK & INVENTORY MATRIX                           */}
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
                  Real-time Stock Management & Restock Controller
                </h3>
                <div style={{ fontSize: '12px', color: '#64748b' }}>
                  Directly adjust SKU quantities across sellers to update availability on customer storefront
                </div>
              </div>

              {/* Status Filter */}
              <div style={{ display: 'flex', gap: '8px' }}>
                {[
                  { id: 'all', label: 'All Items' },
                  { id: 'low', label: '⚠️ Low Stock (≤ 5)' },
                  { id: 'out', label: '🚫 Out of Stock (0)' },
                  { id: 'healthy', label: '✅ Healthy (> 5)' }
                ].map(flt => (
                  <button
                    key={flt.id}
                    onClick={() => setStockStatusFilter(flt.id)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      border: stockStatusFilter === flt.id ? '2px solid #0f172a' : '1px solid #cbd5e1',
                      backgroundColor: stockStatusFilter === flt.id ? '#0f172a' : '#ffffff',
                      color: stockStatusFilter === flt.id ? '#ffffff' : '#475569'
                    }}
                  >
                    {flt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Inventory Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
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
                      justifyContent: 'space-between',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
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
                          <div style={{ fontSize: '11px', color: '#ff3e6c', fontWeight: '800' }}>
                            {p.brand}
                          </div>
                          <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a', lineHeight: 1.3 }}>
                            {p.title}
                          </div>
                          <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                            Seller: <strong>{p.sellerName}</strong>
                          </div>
                        </div>
                      </div>

                      {/* Stock Level Display */}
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
                            ðŸŽ¨ Stock Per Color &times; Size:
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

                    {/* Stock Quick Actions */}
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

                      {/* Exact Stock Input */}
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
        {/* TAB 3: REGISTERED SELLERS & ONBOARDING                    */}
        {/* ========================================================= */}
        {activeTab === 'sellers' && (
          <div>
            {/* Top KPI Cards for Seller Cycles & Payouts */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '14px',
              marginBottom: '20px'
            }}>
              <div style={{
                backgroundColor: '#ffffff',
                borderRadius: '14px',
                padding: '16px 20px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
              }}>
                <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Registered Vendors
                </div>
                <div style={{ fontSize: '24px', fontWeight: '900', color: '#0f172a', marginTop: '6px' }}>
                  {sellers.length} Active Stores
                </div>
                <div style={{ fontSize: '12px', color: '#059669', marginTop: '4px', fontWeight: '700' }}>
                  ✓ 100% KYC & Bank Verified
                </div>
              </div>

              <div style={{
                backgroundColor: '#ffffff',
                borderRadius: '14px',
                padding: '16px 20px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
              }}>
                <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Active Commission Cycles
                </div>
                <div style={{ fontSize: '18px', fontWeight: '900', color: '#2563eb', marginTop: '6px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '12px', padding: '3px 8px', borderRadius: '6px', backgroundColor: '#eff6ff', color: '#1d4ed8' }}>
                    ⚡ 3-Mo Quarterly: {sellers.filter(s => (s.commissionCycle || 'QUARTERLY') === 'QUARTERLY').length}
                  </span>
                  <span style={{ fontSize: '12px', padding: '3px 8px', borderRadius: '6px', backgroundColor: '#f0fdf4', color: '#15803d' }}>
                    📅 Monthly: {sellers.filter(s => s.commissionCycle === 'MONTHLY').length}
                  </span>
                  <span style={{ fontSize: '12px', padding: '3px 8px', borderRadius: '6px', backgroundColor: '#faf5ff', color: '#7e22ce' }}>
                    🗓️ Yearly: {sellers.filter(s => s.commissionCycle === 'YEARLY').length}
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '6px' }}>
                  Per-seller custom cycle agreements
                </div>
              </div>

              <div style={{
                backgroundColor: '#ffffff',
                borderRadius: '14px',
                padding: '16px 20px',
                border: '1px solid #fed7aa',
                backgroundColor: '#fffaf5',
                boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
              }}>
                <div style={{ fontSize: '11px', fontWeight: '800', color: '#ea580c', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Cycle Net Payout Due
                </div>
                <div style={{ fontSize: '24px', fontWeight: '900', color: '#c2410c', marginTop: '6px' }}>
                  ₹{sellers.reduce((sum, s) => {
                    const fin = calculateSellerCycleFinancials(s, orders);
                    return sum + (fin?.settlementStatus !== 'TRANSFERRED' ? (fin?.netSellerPayout || 0) : 0);
                  }, 0).toLocaleString('en-IN')}
                </div>
                <div style={{ fontSize: '12px', color: '#ea580c', marginTop: '4px', fontWeight: '600' }}>
                  Across all active settlement windows
                </div>
              </div>
            </div>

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
                    Marketplace Sellers & Commission Settlement Cycles ({sellers.length})
                  </h3>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>
                    Set custom 3-Months (Quarterly), Monthly, or Yearly commission rates & execute period amount transfers
                  </div>
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#ffffff', borderBottom: '2px solid #e2e8f0', color: '#64748b', fontSize: '11px', textTransform: 'uppercase' }}>
                      <th style={{ padding: '14px 18px' }}>Seller Store</th>
                      <th style={{ padding: '14px 16px' }}>Commission & Cycle</th>
                      <th style={{ padding: '14px 16px' }}>Cycle Calculation & Cut</th>
                      <th style={{ padding: '14px 16px' }}>Net Transfer Due</th>
                      <th style={{ padding: '14px 16px' }}>Bank Account</th>
                      <th style={{ padding: '14px 18px', textAlign: 'right' }}>Actions & Payout Transfer</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sellers.map(s => {
                      const isSuspended = s.status === 'SUSPENDED';
                      const fin = calculateSellerCycleFinancials(s, orders);
                      const cycle = s.commissionCycle || 'QUARTERLY';
                      const isSettled = fin.settlementStatus === 'TRANSFERRED';

                      return (
                        <tr key={s.sellerId || s.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          {/* Col 1: Seller Store */}
                          <td style={{ padding: '14px 18px' }}>
                            <div style={{ fontWeight: '800', color: '#0f172a', fontSize: '14px' }}>
                              {s.tradeName}
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                              {s.businessName || s.tradeName} • <code>{s.sellerId}</code>
                            </div>
                            <div style={{ fontSize: '11px', color: '#0284c7', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              <span>✉️ {s.email || 'No email'}</span>
                              {s.phone && <span>• 📞 {s.phone}</span>}
                            </div>
                            <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '3px', fontFamily: 'monospace' }}>
                              GSTIN: {s.gstin || '27AAACR9921D1Z4'} {s.pan ? `• PAN: ${s.pan}` : ''}
                            </div>
                          </td>

                          {/* Col 2: Commission & Cycle */}
                          <td style={{ padding: '14px 16px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '3px 8px',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontWeight: '800',
                                backgroundColor: cycle === 'QUARTERLY' ? '#eff6ff' : cycle === 'MONTHLY' ? '#f0fdf4' : '#faf5ff',
                                color: cycle === 'QUARTERLY' ? '#1d4ed8' : cycle === 'MONTHLY' ? '#15803d' : '#7e22ce',
                                border: `1px solid ${cycle === 'QUARTERLY' ? '#bfdbfe' : cycle === 'MONTHLY' ? '#bbf7d0' : '#e9d5ff'}`
                              }}>
                                {cycle === 'QUARTERLY' ? '⚡ 3-Month (Quarterly)' : cycle === 'MONTHLY' ? '📅 1-Month (Monthly)' : '🗓️ 1-Year (Yearly)'}
                              </span>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ fontSize: '14px', fontWeight: '900', color: '#ff3e6c' }}>
                                  {s.commissionRate || 10}%
                                </span>
                                <span style={{ fontSize: '11px', color: '#64748b' }}>Admin Cut</span>
                                <button
                                  onClick={() => {
                                    setCycleModalSeller(s);
                                    setCycleRateInput(s.commissionRate || 10);
                                    setCyclePeriodInput(s.commissionCycle || 'QUARTERLY');
                                    setCycleBankAcc(s.bankDetails?.accountNumber || '918237461928');
                                    setCycleBankIfsc(s.bankDetails?.ifsc || 'HDFC0001824');
                                    setCycleBankName(s.bankDetails?.bankName || 'HDFC Bank Ltd');
                                    setCycleBankHolder(s.bankDetails?.holderName || s.businessName || s.tradeName);
                                  }}
                                  title="Edit Commission & Settlement Period"
                                  style={{
                                    padding: '2px 6px',
                                    borderRadius: '4px',
                                    border: '1px solid #cbd5e1',
                                    backgroundColor: '#ffffff',
                                    fontSize: '11px',
                                    fontWeight: '700',
                                    cursor: 'pointer',
                                    color: '#475569'
                                  }}
                                >
                                  ⚙️ Edit
                                </button>
                              </div>
                            </div>
                          </td>

                          {/* Col 3: Cycle Calculation & Cut */}
                          <td style={{ padding: '14px 16px' }}>
                            <div style={{ fontSize: '11px', fontWeight: '700', color: '#475569' }}>
                              {fin.periodLabel}
                            </div>
                            <div style={{ fontSize: '12px', marginTop: '3px' }}>
                              Sales: <strong>₹{fin.periodGrossSales.toLocaleString('en-IN')}</strong> ({fin.periodOrderCount} orders)
                            </div>
                            <div style={{ fontSize: '11px', color: '#ff3e6c', fontWeight: '700', marginTop: '2px' }}>
                              Admin Commission Cut: -₹{fin.adminCommissionCut.toLocaleString('en-IN')} ({fin.commRate}%)
                            </div>
                          </td>

                          {/* Col 4: Net Transfer Due */}
                          <td style={{ padding: '14px 16px' }}>
                            <div style={{ fontSize: '16px', fontWeight: '900', color: isSettled ? '#059669' : '#0f172a' }}>
                              ₹{fin.netSellerPayout.toLocaleString('en-IN')}
                            </div>
                            <div style={{ marginTop: '4px' }}>
                              {isSettled ? (
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '2px 7px',
                                  borderRadius: '5px',
                                  fontSize: '10px',
                                  fontWeight: '800',
                                  backgroundColor: '#dcfce7',
                                  color: '#15803d'
                                }}>
                                  ✓ TRANSFERRED
                                </span>
                              ) : fin.periodGrossSales > 0 ? (
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '2px 7px',
                                  borderRadius: '5px',
                                  fontSize: '10px',
                                  fontWeight: '800',
                                  backgroundColor: '#ffedd5',
                                  color: '#c2410c'
                                }}>
                                  PAYOUT DUE
                                </span>
                              ) : (
                                <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                                  No cycle dues
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Col 5: Bank Details */}
                          <td style={{ padding: '14px 16px' }}>
                            <div style={{ fontSize: '12px', fontWeight: '700', color: '#334155' }}>
                              {s.bankDetails?.bankName || 'HDFC Bank Ltd'}
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748b', fontFamily: 'monospace' }}>
                              A/C: ••••{(s.bankDetails?.accountNumber || '918237461928').slice(-4)}
                            </div>
                            <div style={{ fontSize: '10px', color: '#94a3b8' }}>
                              IFSC: {s.bankDetails?.ifsc || 'HDFC0001824'}
                            </div>
                          </td>

                          {/* Col 6: Actions & Payout Transfer */}
                          <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                              {/* Transfer Payout Button */}
                              <button
                                onClick={() => {
                                  setPayoutModalData({
                                    seller: s,
                                    financials: fin
                                  });
                                  setPayoutUtrInput(`UTR-HDFC-${Math.floor(10000000 + Math.random() * 90000000)}`);
                                  setPayoutNotesInput(`Payout settlement for ${fin.periodLabel}`);
                                }}
                                className="btn-primary"
                                style={{
                                  padding: '6px 12px',
                                  fontSize: '11px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                                }}
                                title="Transfer Period Amount to Seller"
                              >
                                <CreditCard size={13} />
                                <span>Transfer ₹{fin.netSellerPayout.toLocaleString('en-IN')}</span>
                              </button>

                              {/* Edit Seller Profile & Details Button */}
                              <button
                                onClick={() => handleOpenEditSeller(s)}
                                style={{
                                  padding: '6px 10px',
                                  borderRadius: '6px',
                                  fontSize: '11px',
                                  fontWeight: '700',
                                  backgroundColor: '#fef3c7',
                                  border: '1px solid #fde68a',
                                  cursor: 'pointer',
                                  color: '#b45309',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}
                                title="Edit Full Seller Details, Contact, Email, KYC & Bank"
                              >
                                <Edit3 size={13} />
                                <span>Edit</span>
                              </button>

                              {/* History / Statement Button */}
                              <button
                                onClick={() => setHistoryModalSeller(s)}
                                style={{
                                  padding: '6px 10px',
                                  borderRadius: '6px',
                                  fontSize: '11px',
                                  fontWeight: '700',
                                  backgroundColor: '#f1f5f9',
                                  border: '1px solid #cbd5e1',
                                  cursor: 'pointer',
                                  color: '#334155',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}
                                title="View Past Settlements & Statement Receipts"
                              >
                                <History size={13} />
                                <span>History ({s.settlementHistory?.length || 0})</span>
                              </button>

                              {/* Edit Agreement / Cycle Button */}
                              <button
                                onClick={() => {
                                  setCycleModalSeller(s);
                                  setCycleRateInput(s.commissionRate || 10);
                                  setCyclePeriodInput(s.commissionCycle || 'QUARTERLY');
                                  setCycleBankAcc(s.bankDetails?.accountNumber || '918237461928');
                                  setCycleBankIfsc(s.bankDetails?.ifsc || 'HDFC0001824');
                                  setCycleBankName(s.bankDetails?.bankName || 'HDFC Bank Ltd');
                                  setCycleBankHolder(s.bankDetails?.holderName || s.businessName || s.tradeName);
                                }}
                                style={{
                                  padding: '6px 10px',
                                  borderRadius: '6px',
                                  fontSize: '11px',
                                  fontWeight: '700',
                                  backgroundColor: '#eff6ff',
                                  border: '1px solid #bfdbfe',
                                  cursor: 'pointer',
                                  color: '#2563eb',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}
                                title="Update Commission Rate & Payout Cycle Period"
                              >
                                <CalendarDays size={13} />
                                <span>Cycle ({s.commissionCycle || 'QUARTERLY'})</span>
                              </button>

                              {/* Suspend / Activate Toggle */}
                              <button
                                onClick={() => handleToggleSellerStatus(s.sellerId)}
                                style={{
                                  padding: '5px 8px',
                                  borderRadius: '6px',
                                  fontSize: '10px',
                                  fontWeight: '700',
                                  backgroundColor: '#ffffff',
                                  border: '1px solid #cbd5e1',
                                  cursor: 'pointer',
                                  color: isSuspended ? '#059669' : '#64748b'
                                }}
                                title={isSuspended ? 'Activate Seller Store' : 'Suspend Seller Store'}
                              >
                                {isSuspended ? 'Activate' : 'Suspend'}
                              </button>

                              {/* Delete Seller Organization Button */}
                              <button
                                onClick={() => handleDeleteSellerConfirm(s)}
                                style={{
                                  padding: '5px 8px',
                                  borderRadius: '6px',
                                  fontSize: '10px',
                                  fontWeight: '700',
                                  backgroundColor: '#fef2f2',
                                  border: '1px solid #fecaca',
                                  cursor: 'pointer',
                                  color: '#dc2626',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '3px'
                                }}
                                title="Permanently Delete Seller Organization"
                              >
                                <Trash2 size={12} />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB: SETTLEMENTS & PAYOUT CYCLES (ADMIN COMMAND CENTER)  */}
        {/* ========================================================= */}
        {activeTab === 'settlements' && (() => {
          // Precalculate financials for all sellers
          const sellerFinancials = sellers.map(s => {
            const fin = calculateSellerCycleFinancials(s, orders);
            return {
              seller: s,
              fin
            };
          });

          // Aggregate Metrics
          const totalGrossAllCycles = sellerFinancials.reduce((sum, item) => sum + (item.fin?.periodGrossSales || 0), 0);
          const totalCommCutAllCycles = sellerFinancials.reduce((sum, item) => sum + (item.fin?.adminCommissionCut || 0), 0);
          const totalNetPayoutDue = sellerFinancials.reduce((sum, item) => {
            return sum + (item.fin?.settlementStatus !== 'TRANSFERRED' ? (item.fin?.netSellerPayout || 0) : 0);
          }, 0);
          const dueSellersCount = sellerFinancials.filter(item => item.fin?.settlementStatus === 'DUE_FOR_SETTLEMENT').length;
          const completedTransfersCount = sellerFinancials.reduce((sum, item) => sum + (item.seller?.settlementHistory?.length || 0), 0);

          // Filtering
          const filteredItems = sellerFinancials.filter(item => {
            const s = item.seller;
            const cycle = s.commissionCycle || 'QUARTERLY';
            if (settlementCycleFilter !== 'all' && cycle !== settlementCycleFilter) return false;
            if (settlementStatusFilter === 'due' && item.fin?.settlementStatus !== 'DUE_FOR_SETTLEMENT') return false;
            if (settlementStatusFilter === 'settled' && item.fin?.settlementStatus !== 'TRANSFERRED') return false;
            if (settlementSearchQuery.trim()) {
              const q = settlementSearchQuery.toLowerCase();
              const matchName = s.tradeName?.toLowerCase().includes(q) || s.businessName?.toLowerCase().includes(q);
              const matchId = s.sellerId?.toLowerCase().includes(q);
              const matchBank = s.bankDetails?.bankName?.toLowerCase().includes(q) || s.bankDetails?.accountNumber?.includes(q);
              if (!matchName && !matchId && !matchBank) return false;
            }
            return true;
          });

          return (
            <div>
              {/* Executive Header Banner */}
              <div style={{
                background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                color: '#ffffff',
                borderRadius: '16px',
                padding: '24px 28px',
                marginBottom: '22px',
                border: '1px solid #334155',
                boxShadow: '0 10px 30px rgba(0,0,0,0.12)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '18px' }}>
                  <div>
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      backgroundColor: 'rgba(56, 189, 248, 0.2)',
                      border: '1px solid #38bdf8',
                      color: '#7dd3fc',
                      padding: '4px 12px',
                      borderRadius: '999px',
                      fontSize: '11px',
                      fontWeight: '800',
                      letterSpacing: '0.8px',
                      textTransform: 'uppercase',
                      marginBottom: '10px'
                    }}>
                      ⚡ ADMIN SETTLEMENT & PAYOUT COMMAND
                    </div>
                    <h2 style={{ fontSize: '24px', fontWeight: '900', color: '#ffffff', margin: 0, letterSpacing: '-0.5px' }}>
                      Seller Settlement & Commission Cycles Control
                    </h2>
                    <p style={{ fontSize: '13px', color: '#94a3b8', margin: '6px 0 0', maxWidth: '700px', lineHeight: '1.5' }}>
                      Automated real-time calculation of customer sales, platform commission cuts, and the exact net payout amount to transfer into each seller's bank account according to their 3-Months (Quarterly), Monthly, or Yearly cycle.
                    </p>
                  </div>
                </div>
              </div>

              {/* 4 Executive KPI Cards */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                gap: '14px',
                marginBottom: '22px'
              }}>
                {/* KPI 1: Net Payout To Transfer */}
                <div style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '14px',
                  padding: '18px 20px',
                  border: '2px solid #fdba74',
                  backgroundColor: '#fffaf5',
                  boxShadow: '0 4px 12px rgba(249,115,22,0.06)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#c2410c', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    <span>Total Payout Due (To Transfer)</span>
                    <CreditCard size={18} style={{ color: '#ea580c' }} />
                  </div>
                  <div style={{ fontSize: '28px', fontWeight: '900', color: '#c2410c', marginTop: '8px' }}>
                    ₹{totalNetPayoutDue.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '12px', color: '#ea580c', fontWeight: '700', marginTop: '4px' }}>
                    🚨 {dueSellersCount} Stores Awaiting Transfer
                  </div>
                </div>

                {/* KPI 2: Platform Commission Cut Retained */}
                <div style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '14px',
                  padding: '18px 20px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    <span>Platform Commission Cut Retained</span>
                    <Percent size={18} style={{ color: '#ff3e6c' }} />
                  </div>
                  <div style={{ fontSize: '28px', fontWeight: '900', color: '#ff3e6c', marginTop: '8px' }}>
                    ₹{totalCommCutAllCycles.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                    From ₹{totalGrossAllCycles.toLocaleString('en-IN')} cycle customer volume
                  </div>
                </div>

                {/* KPI 3: Active Cycle Agreements */}
                <div style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '14px',
                  padding: '18px 20px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    <span>Active Cycle Schedules</span>
                    <Calendar size={18} style={{ color: '#2563eb' }} />
                  </div>
                  <div style={{ fontSize: '20px', fontWeight: '900', color: '#0f172a', marginTop: '8px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '11px', padding: '3px 8px', borderRadius: '5px', backgroundColor: '#eff6ff', color: '#1d4ed8', fontWeight: '800' }}>
                      ⚡ 3-Mo: {sellers.filter(s => (s.commissionCycle || 'QUARTERLY') === 'QUARTERLY').length}
                    </span>
                    <span style={{ fontSize: '11px', padding: '3px 8px', borderRadius: '5px', backgroundColor: '#f0fdf4', color: '#15803d', fontWeight: '800' }}>
                      📅 Monthly: {sellers.filter(s => s.commissionCycle === 'MONTHLY').length}
                    </span>
                    <span style={{ fontSize: '11px', padding: '3px 8px', borderRadius: '5px', backgroundColor: '#faf5ff', color: '#7e22ce', fontWeight: '800' }}>
                      🗓️ Yearly: {sellers.filter(s => s.commissionCycle === 'YEARLY').length}
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '6px' }}>
                    Total {sellers.length} configured merchant stores
                  </div>
                </div>

                {/* KPI 4: Historical Statements Settled */}
                <div style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '14px',
                  padding: '18px 20px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    <span>Settlements Completed</span>
                    <CheckCircle2 size={18} style={{ color: '#10b981' }} />
                  </div>
                  <div style={{ fontSize: '28px', fontWeight: '900', color: '#059669', marginTop: '8px' }}>
                    {completedTransfersCount} Statements
                  </div>
                  <div style={{ fontSize: '12px', color: '#059669', fontWeight: '700', marginTop: '4px' }}>
                    ✓ 100% Tracked with Bank UTR Numbers
                  </div>
                </div>
              </div>

              {/* Settlement Cycle Schedule Cards Strip */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '14px',
                marginBottom: '20px'
              }}>
                {/* Quarterly Card */}
                <div style={{
                  backgroundColor: '#eff6ff',
                  border: '1.5px solid #bfdbfe',
                  borderRadius: '12px',
                  padding: '14px 18px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px'
                }}>
                  <div style={{ fontSize: '24px' }}>⚡</div>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: '900', color: '#1e40af' }}>
                      Quarterly Settlement Model (Every 3 Months)
                    </div>
                    <div style={{ fontSize: '11px', color: '#3b82f6', marginTop: '2px', fontWeight: '700' }}>
                      Active Window: Q4 2026 (01 Oct 2026 - 31 Dec 2026)
                    </div>
                    <div style={{ fontSize: '11px', color: '#475569', marginTop: '4px' }}>
                      Admin transfers amount at the end of each 3-month quarter. Next transfer date: <strong>31 Dec 2026</strong>.
                    </div>
                  </div>
                </div>

                {/* Monthly Card */}
                <div style={{
                  backgroundColor: '#f0fdf4',
                  border: '1.5px solid #bbf7d0',
                  borderRadius: '12px',
                  padding: '14px 18px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px'
                }}>
                  <div style={{ fontSize: '24px' }}>📅</div>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: '900', color: '#15803d' }}>
                      Monthly Settlement Model (Every 1 Month)
                    </div>
                    <div style={{ fontSize: '11px', color: '#16a34a', marginTop: '2px', fontWeight: '700' }}>
                      Active Window: October 2026 (01 Oct - 31 Oct 2026)
                    </div>
                    <div style={{ fontSize: '11px', color: '#475569', marginTop: '4px' }}>
                      Admin transfers amount at the close of every calendar month. Next transfer date: <strong>31 Oct 2026</strong>.
                    </div>
                  </div>
                </div>

                {/* Yearly Card */}
                <div style={{
                  backgroundColor: '#faf5ff',
                  border: '1.5px solid #e9d5ff',
                  borderRadius: '12px',
                  padding: '14px 18px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px'
                }}>
                  <div style={{ fontSize: '24px' }}>🗓️</div>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: '900', color: '#7e22ce' }}>
                      Yearly Settlement Model (Annual 12 Months)
                    </div>
                    <div style={{ fontSize: '11px', color: '#9333ea', marginTop: '2px', fontWeight: '700' }}>
                      Active Window: Fiscal Year 2026 (01 Jan - 31 Dec 2026)
                    </div>
                    <div style={{ fontSize: '11px', color: '#475569', marginTop: '4px' }}>
                      Annual single cycle settlement for enterprise brand agreements.
                    </div>
                  </div>
                </div>
              </div>

              {/* Main Master Table Container */}
              <div style={{
                backgroundColor: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                overflow: 'hidden',
                boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
              }}>
                {/* Search & Filter Toolbar */}
                <div style={{
                  padding: '16px 20px',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: '#f8fafc',
                  flexWrap: 'wrap',
                  gap: '14px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <div style={{ position: 'relative' }}>
                      <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                      <input
                        type="text"
                        value={settlementSearchQuery}
                        onChange={(e) => setSettlementSearchQuery(e.target.value)}
                        placeholder="Search seller, bank, or ID..."
                        style={{
                          padding: '8px 12px 8px 34px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '12px',
                          width: '230px'
                        }}
                      />
                    </div>

                    {/* Cycle Filter */}
                    <select
                      value={settlementCycleFilter}
                      onChange={(e) => setSettlementCycleFilter(e.target.value)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '12px',
                        fontWeight: '700',
                        backgroundColor: '#ffffff',
                        color: '#0f172a'
                      }}
                    >
                      <option value="all">All Cycle Models</option>
                      <option value="QUARTERLY">⚡ 3-Month Quarterly Only</option>
                      <option value="MONTHLY">📅 Monthly Only</option>
                      <option value="YEARLY">🗓️ Yearly Only</option>
                    </select>

                    {/* Status Filter */}
                    <select
                      value={settlementStatusFilter}
                      onChange={(e) => setSettlementStatusFilter(e.target.value)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '12px',
                        fontWeight: '700',
                        backgroundColor: '#ffffff',
                        color: '#0f172a'
                      }}
                    >
                      <option value="all">All Payout Statuses</option>
                      <option value="due">🚨 Payout Transfer Due Now</option>
                      <option value="settled">✓ Settled & Transferred</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                    <button
                      onClick={handleExportPayoutCSV}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 16px',
                        borderRadius: '8px',
                        backgroundColor: '#10b981',
                        color: '#ffffff',
                        border: 'none',
                        fontSize: '12px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        boxShadow: '0 2px 4px rgba(16, 185, 129, 0.2)'
                      }}
                      title="Export Payout Remittance Advice as CSV"
                    >
                      <Download size={14} />
                      Export Payout Sheet (CSV)
                    </button>

                    <div style={{ fontSize: '12px', color: '#64748b' }}>
                      Showing <strong>{filteredItems.length}</strong> of <strong>{sellers.length}</strong> Seller Agreements
                    </div>
                  </div>
                </div>

                {/* Table: Which seller, when settlement, how much commission, how much to transfer */}
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#ffffff', borderBottom: '2px solid #e2e8f0', color: '#64748b', fontSize: '11px', textTransform: 'uppercase' }}>
                        <th style={{ padding: '14px 18px' }}>Seller & Store</th>
                        <th style={{ padding: '14px 16px' }}>Cycle & Period Window</th>
                        <th style={{ padding: '14px 16px' }}>Settlement Due Date</th>
                        <th style={{ padding: '14px 16px' }}>Cycle Gross Sales</th>
                        <th style={{ padding: '14px 16px' }}>Admin Cut (Commission)</th>
                        <th style={{ padding: '14px 18px', backgroundColor: '#f0fdf4', color: '#15803d' }}>NET AMOUNT TO TRANSFER</th>
                        <th style={{ padding: '14px 16px' }}>Beneficiary Bank Details</th>
                        <th style={{ padding: '14px 18px', textAlign: 'right' }}>Transfer Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredItems.map(item => {
                        const s = item.seller;
                        const fin = item.fin;
                        const cycle = s.commissionCycle || 'QUARTERLY';
                        const isSettled = fin.settlementStatus === 'TRANSFERRED';

                        return (
                          <tr key={s.sellerId || s.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            {/* Col 1: Seller & Store */}
                            <td style={{ padding: '14px 18px' }}>
                              <div style={{ fontWeight: '800', color: '#0f172a', fontSize: '14px' }}>
                                {s.tradeName}
                              </div>
                              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                                {s.businessName || s.tradeName}
                              </div>
                              <div style={{ fontSize: '11px', color: '#2563eb', fontFamily: 'monospace', marginTop: '2px' }}>
                                ID: {s.sellerId}
                              </div>
                            </td>

                            {/* Col 2: Cycle & Period Window */}
                            <td style={{ padding: '14px 16px' }}>
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '3px 8px',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontWeight: '800',
                                backgroundColor: cycle === 'QUARTERLY' ? '#eff6ff' : cycle === 'MONTHLY' ? '#f0fdf4' : '#faf5ff',
                                color: cycle === 'QUARTERLY' ? '#1d4ed8' : cycle === 'MONTHLY' ? '#15803d' : '#7e22ce',
                                border: `1px solid ${cycle === 'QUARTERLY' ? '#bfdbfe' : cycle === 'MONTHLY' ? '#bbf7d0' : '#e9d5ff'}`,
                                marginBottom: '4px'
                              }}>
                                {cycle === 'QUARTERLY' ? '⚡ 3-Month (Quarterly)' : cycle === 'MONTHLY' ? '📅 1-Month (Monthly)' : '🗓️ 1-Year (Yearly)'}
                              </span>
                              <div style={{ fontSize: '11px', fontWeight: '700', color: '#475569' }}>
                                {fin.periodLabel}
                              </div>
                            </td>

                            {/* Col 3: Settlement Due Date */}
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                {isSettled ? (
                                  <span style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    padding: '3px 8px',
                                    borderRadius: '5px',
                                    fontSize: '10px',
                                    fontWeight: '800',
                                    backgroundColor: '#dcfce7',
                                    color: '#15803d'
                                  }}>
                                    ✓ SETTLED & PAID
                                  </span>
                                ) : (
                                  <span style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    padding: '3px 8px',
                                    borderRadius: '5px',
                                    fontSize: '10px',
                                    fontWeight: '800',
                                    backgroundColor: '#ffedd5',
                                    color: '#c2410c'
                                  }}>
                                    🚨 TRANSFER DUE
                                  </span>
                                )}
                                <div style={{ fontSize: '11px', color: '#64748b' }}>
                                  Due: <strong>{fin.nextSettlementDate ? new Date(fin.nextSettlementDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'End of Cycle'}</strong>
                                </div>
                              </div>
                            </td>

                            {/* Col 4: Cycle Gross Sales */}
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ fontSize: '15px', fontWeight: '800', color: '#0f172a' }}>
                                ₹{fin.periodGrossSales.toLocaleString('en-IN')}
                              </div>
                              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                                {fin.periodOrderCount} Customer Orders
                              </div>
                            </td>

                            {/* Col 5: Commission Cut (Admin) */}
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ fontSize: '15px', fontWeight: '800', color: '#ff3e6c' }}>
                                -₹{fin.adminCommissionCut.toLocaleString('en-IN')}
                              </div>
                              <div style={{ fontSize: '11px', color: '#ff3e6c', fontWeight: '700', marginTop: '2px' }}>
                                {fin.commRate}% Admin Platform Cut
                              </div>
                            </td>

                            {/* Col 6: NET AMOUNT TO TRANSFER */}
                            <td style={{ padding: '14px 18px', backgroundColor: '#f0fdf4' }}>
                              <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                                <span style={{ fontSize: '20px', fontWeight: '900', color: '#15803d' }}>
                                  ₹{fin.netSellerPayout.toLocaleString('en-IN')}
                                </span>
                              </div>
                              <div style={{ fontSize: '11px', color: '#166534', fontWeight: '700', marginTop: '2px' }}>
                                Exact transfer to bank
                              </div>
                            </td>

                            {/* Col 7: Beneficiary Bank Details */}
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ fontSize: '12px', fontWeight: '800', color: '#0f172a' }}>
                                {s.bankDetails?.bankName || 'HDFC Bank Ltd'}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                                <span style={{ fontSize: '12px', color: '#475569', fontFamily: 'monospace', fontWeight: '700' }}>
                                  {s.bankDetails?.accountNumber || '918237461928'}
                                </span>
                                <button
                                  onClick={() => {
                                    navigator.clipboard.writeText(s.bankDetails?.accountNumber || '918237461928');
                                    showToast('Account number copied to clipboard', 'info');
                                  }}
                                  style={{
                                    border: 'none',
                                    background: 'none',
                                    cursor: 'pointer',
                                    fontSize: '11px',
                                    color: '#2563eb',
                                    padding: '1px 4px'
                                  }}
                                  title="Copy Account Number"
                                >
                                  📋
                                </button>
                              </div>
                              <div style={{ fontSize: '11px', color: '#64748b', fontFamily: 'monospace' }}>
                                IFSC: {s.bankDetails?.ifsc || 'HDFC0001824'}
                              </div>
                            </td>

                            {/* Col 8: Action Buttons */}
                            <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-end' }}>
                                {/* Transfer Button */}
                                <button
                                  onClick={() => {
                                    setPayoutModalData({
                                      seller: s,
                                      financials: fin
                                    });
                                    setPayoutUtrInput(`UTR-HDFC-${Math.floor(10000000 + Math.random() * 90000000)}`);
                                    setPayoutNotesInput(`Payout settlement transfer for ${fin.periodLabel}`);
                                  }}
                                  className="btn-primary"
                                  style={{
                                    padding: '7px 14px',
                                    fontSize: '11px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                    whiteSpace: 'nowrap'
                                  }}
                                  title="Transfer Net Amount to Seller's Bank"
                                >
                                  <CreditCard size={13} />
                                  <span>Transfer ₹{fin.netSellerPayout.toLocaleString('en-IN')}</span>
                                </button>

                                <div style={{ display: 'flex', gap: '6px' }}>
                                  {/* Edit Cycle */}
                                  <button
                                    onClick={() => {
                                      setCycleModalSeller(s);
                                      setCycleRateInput(s.commissionRate || 10);
                                      setCyclePeriodInput(s.commissionCycle || 'QUARTERLY');
                                      setCycleBankAcc(s.bankDetails?.accountNumber || '918237461928');
                                      setCycleBankIfsc(s.bankDetails?.ifsc || 'HDFC0001824');
                                      setCycleBankName(s.bankDetails?.bankName || 'HDFC Bank Ltd');
                                      setCycleBankHolder(s.bankDetails?.holderName || s.businessName || s.tradeName);
                                    }}
                                    style={{
                                      padding: '4px 8px',
                                      borderRadius: '5px',
                                      fontSize: '10px',
                                      fontWeight: '700',
                                      backgroundColor: '#ffffff',
                                      border: '1px solid #cbd5e1',
                                      cursor: 'pointer',
                                      color: '#475569'
                                    }}
                                    title="Edit Commission Rate & Cycle Schedule"
                                  >
                                    ⚙️ Cycle
                                  </button>

                                  {/* View History */}
                                  <button
                                    onClick={() => setHistoryModalSeller(s)}
                                    style={{
                                      padding: '4px 8px',
                                      borderRadius: '5px',
                                      fontSize: '10px',
                                      fontWeight: '700',
                                      backgroundColor: '#f1f5f9',
                                      border: '1px solid #cbd5e1',
                                      cursor: 'pointer',
                                      color: '#334155'
                                    }}
                                    title="View Statement Receipts"
                                  >
                                    📜 Receipts ({s.settlementHistory?.length || 0})
                                  </button>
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

              {/* Master Completed Settlement Receipts Ledger */}
              <div style={{
                backgroundColor: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                marginTop: '24px',
                overflow: 'hidden'
              }}>
                <div style={{
                  padding: '16px 20px',
                  borderBottom: '1px solid #e2e8f0',
                  backgroundColor: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <div>
                    <h4 style={{ fontSize: '15px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                      📜 Completed Settlement Transfer Records & Bank UTR Receipts
                    </h4>
                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                      Historical record of bank payouts executed by Admin across all seller cycles
                    </div>
                  </div>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#ffffff', borderBottom: '2px solid #e2e8f0', color: '#64748b', fontSize: '11px', textTransform: 'uppercase' }}>
                        <th style={{ padding: '10px 16px' }}>Settlement ID & Period</th>
                        <th style={{ padding: '10px 14px' }}>Seller Store</th>
                        <th style={{ padding: '10px 14px' }}>Gross Sales</th>
                        <th style={{ padding: '10px 14px' }}>Commission Deducted</th>
                        <th style={{ padding: '10px 14px' }}>Amount Transferred</th>
                        <th style={{ padding: '10px 14px' }}>Bank UTR / Ref</th>
                        <th style={{ padding: '10px 14px' }}>Status</th>
                        <th style={{ padding: '10px 16px', textAlign: 'right' }}>Voucher</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sellers.flatMap(s => (s.settlementHistory || []).map(h => ({ ...h, sellerName: s.tradeName, sId: s.sellerId }))).map((rec, idx) => (
                        <tr key={rec.settlementId || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '12px 16px' }}>
                            <div style={{ fontWeight: '800', color: '#0f172a' }}>{rec.periodLabel}</div>
                            <div style={{ fontSize: '10px', color: '#64748b', fontFamily: 'monospace' }}>{rec.settlementId}</div>
                          </td>
                          <td style={{ padding: '12px 14px', fontWeight: '700', color: '#2563eb' }}>
                            {rec.sellerName}
                          </td>
                          <td style={{ padding: '12px 14px', fontWeight: '600' }}>
                            ₹{(rec.grossSales || 0).toLocaleString('en-IN')}
                          </td>
                          <td style={{ padding: '12px 14px', color: '#ff3e6c', fontWeight: '700' }}>
                            -₹{(rec.commissionCut || 0).toLocaleString('en-IN')} ({rec.commissionRate || 10}%)
                          </td>
                          <td style={{ padding: '12px 14px', color: '#059669', fontWeight: '900', fontSize: '14px' }}>
                            ₹{(rec.netPayout || 0).toLocaleString('en-IN')}
                          </td>
                          <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontSize: '11px', color: '#475569' }}>
                            {rec.utrNumber || 'N/A'}
                          </td>
                          <td style={{ padding: '12px 14px' }}>
                            <span style={{
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontSize: '10px',
                              fontWeight: '800',
                              backgroundColor: '#dcfce7',
                              color: '#15803d'
                            }}>
                              ✓ TRANSFERRED
                            </span>
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                            <button
                              onClick={() => {
                                const parentSeller = sellers.find(s => s.sellerId === rec.sId || s.tradeName === rec.sellerName) || {};
                                setSelectedVoucherForPrint({
                                  ...rec,
                                  seller: parentSeller
                                });
                              }}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '4px 10px',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontWeight: '700',
                                backgroundColor: '#eff6ff',
                                color: '#2563eb',
                                border: '1px solid #bfdbfe',
                                cursor: 'pointer'
                              }}
                              title="Print or view official settlement voucher"
                            >
                              <FileText size={12} />
                              Voucher
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          );
        })()}
        {/* TAB 4: ADVERTISEMENTS & HERO BANNERS                      */}
        {/* ========================================================= */}
        {activeTab === 'ads' && (
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            padding: '24px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                    Homepage Hero Banners & Promotional Advertisements ({advertisements.length})
                  </h3>
                  <div style={{ display: 'flex', gap: '6px', fontSize: '11px', fontWeight: '700' }}>
                    <span style={{ backgroundColor: '#dcfce7', color: '#15803d', padding: '2px 8px', borderRadius: '999px' }}>
                      {advertisements.filter(a => isAdLive(a)).length} Live
                    </span>
                    <span style={{ backgroundColor: '#fee2e2', color: '#dc2626', padding: '2px 8px', borderRadius: '999px' }}>
                      {advertisements.filter(a => isAdExpired(a)).length} Expired
                    </span>
                    {advertisements.filter(a => isAdUpcoming(a)).length > 0 && (
                      <span style={{ backgroundColor: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '999px' }}>
                        {advertisements.filter(a => isAdUpcoming(a)).length} Scheduled
                      </span>
                    )}
                  </div>
                </div>
                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                  Control hero carousel banners and flash event graphics. Expired banners are automatically excluded from customer storefront.
                </div>
              </div>
            </div>

            {/* Banners Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
              {advertisements.map(ad => (
                <div
                  key={ad.id || ad._id || ad.title}
                  style={{
                    borderRadius: '16px',
                    border: '1px solid #e2e8f0',
                    overflow: 'hidden',
                    backgroundColor: '#ffffff',
                    boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  {/* Banner Preview Card */}
                  <div style={{
                    background: ad.gradient || 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)',
                    padding: '20px',
                    color: '#ffffff',
                    position: 'relative',
                    minHeight: '140px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div style={{ maxWidth: '210px', zIndex: 2 }}>
                      <span style={{
                        backgroundColor: 'rgba(255,255,255,0.2)',
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontSize: '10px',
                        fontWeight: '800',
                        letterSpacing: '0.5px'
                      }}>
                        {ad.tag || 'PROMOTION'}
                      </span>
                      <h4 style={{ fontSize: '14px', fontWeight: '900', marginTop: '6px', lineHeight: 1.2 }}>
                        {ad.title}
                      </h4>
                      <p style={{ fontSize: '11px', opacity: 0.85, marginTop: '4px', lineHeight: 1.3 }}>
                        {ad.sub}
                      </p>
                    </div>

                    <img 
                      src={ad.image} 
                      alt="" 
                      style={{
                        width: '90px',
                        height: '70px',
                        objectFit: 'cover',
                        borderRadius: '8px',
                        border: '2px solid rgba(255,255,255,0.3)',
                        boxShadow: '0 8px 16px rgba(0,0,0,0.3)'
                      }} 
                    />
                  </div>

                  {/* Schedule Details */}
                  <div style={{ padding: '8px 18px', backgroundColor: '#f1f5f9', borderTop: '1px solid #e2e8f0', fontSize: '11px', color: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span>🗓️ <strong>Start:</strong> {ad.startDate ? new Date(ad.startDate).toLocaleDateString() : 'Immediate'} ({ad.startTime || '00:00'})</span>
                      <span style={{ margin: '0 4px' }}>•</span>
                      <span><strong>End:</strong> {ad.endDate ? new Date(ad.endDate).toLocaleDateString() : 'Continuous'} ({ad.endTime || '23:59'})</span>
                      {isAdExpired(ad) && (
                        <span style={{ backgroundColor: '#fee2e2', color: '#dc2626', fontWeight: '800', fontSize: '10px', padding: '2px 6px', borderRadius: '4px', border: '1px solid #fca5a5' }}>
                          ⏰ Date Ended
                        </span>
                      )}
                    </div>
                    {ad.isFlashDeal && (
                      <span style={{ backgroundColor: '#fee2e2', color: '#dc2626', fontWeight: '800', fontSize: '10px', padding: '2px 6px', borderRadius: '4px' }}>
                        ⚡ Flash Deal Bar
                      </span>
                    )}
                  </div>

                  {/* Seller & Approval Status Notification Bar */}
                  {ad.sellerId && (
                    <div style={{
                      padding: '8px 18px',
                      backgroundColor: ad.status === 'PENDING_APPROVAL' ? '#fef3c7' : (ad.status === 'REJECTED' ? '#fee2e2' : '#f0fdf4'),
                      borderTop: '1px solid #e2e8f0',
                      fontSize: '11px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontWeight: '700', color: '#1e293b' }}>
                          🏬 Seller: {ad.sellerName || ad.sellerId}
                        </span>
                        <span style={{
                          padding: '2px 7px',
                          borderRadius: '4px',
                          fontSize: '10px',
                          fontWeight: '800',
                          backgroundColor: ad.status === 'PENDING_APPROVAL' ? '#d97706' : (ad.status === 'REJECTED' ? '#dc2626' : '#16a34a'),
                          color: '#ffffff'
                        }}>
                          {ad.status === 'PENDING_APPROVAL' ? '⏳ PENDING APPROVAL' : (ad.status === 'REJECTED' ? '✕ REJECTED' : '✓ APPROVED')}
                        </span>
                      </div>

                      {ad.status === 'PENDING_APPROVAL' && (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            onClick={() => handleApproveAdvertisement(ad.id || ad._id, 'APPROVED')}
                            style={{
                              padding: '4px 10px',
                              borderRadius: '6px',
                              border: 'none',
                              backgroundColor: '#16a34a',
                              color: '#ffffff',
                              fontSize: '11px',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            ✓ Approve & Publish
                          </button>
                          <button
                            onClick={() => handleApproveAdvertisement(ad.id || ad._id, 'REJECTED')}
                            style={{
                              padding: '4px 10px',
                              borderRadius: '6px',
                              border: 'none',
                              backgroundColor: '#dc2626',
                              color: '#ffffff',
                              fontSize: '11px',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            ✕ Reject
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Banner Controls */}
                  <div style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      {(() => {
                        const status = getAdStatusInfo(ad);
                        return (
                          <span style={{
                            padding: '3px 9px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: '800',
                            backgroundColor: status.bg,
                            color: status.color,
                            border: status.border || 'none'
                          }}>
                            {status.label}
                          </span>
                        );
                      })()}
                      {ad.coupon && (
                        <span style={{ fontSize: '11px', color: '#64748b' }}>
                          {ad.coupon}
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <button
                        onClick={() => handleOpenEditAd(ad)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          backgroundColor: '#ffffff',
                          fontSize: '11px',
                          fontWeight: '700',
                          color: '#0f172a',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          cursor: 'pointer'
                        }}
                      >
                        <Edit3 size={12} />
                        <span>Edit</span>
                      </button>

                      {ad.status !== 'PENDING_APPROVAL' && (
                        <button
                          onClick={() => {
                            if (isAdExpired(ad) && (!ad.active || ad.active === false)) {
                              showToast('⚠️ Banner date has ended! Please update the End Date to re-activate on store.', 'warning');
                              handleOpenEditAd(ad);
                            } else {
                              handleToggleAdvertisement(ad.id || ad._id);
                            }
                          }}
                          style={{
                            padding: '5px 12px',
                            borderRadius: '6px',
                            border: isAdExpired(ad) ? '1px solid #fca5a5' : '1px solid #cbd5e1',
                            backgroundColor: isAdExpired(ad) ? '#fff1f2' : '#ffffff',
                            color: isAdExpired(ad) ? '#e11d48' : '#0f172a',
                            fontSize: '11px',
                            fontWeight: '700',
                            cursor: 'pointer'
                          }}
                        >
                          {isAdExpired(ad) ? 'Extend Date' : (ad.active !== false ? 'Disable' : 'Enable')}
                        </button>
                      )}

                      <button
                        onClick={() => handleDeleteAdvertisement(ad.id || ad._id)}
                        style={{
                          padding: '5px 8px',
                          borderRadius: '6px',
                          border: '1px solid #fecaca',
                          backgroundColor: '#fef2f2',
                          color: '#ef4444',
                          cursor: 'pointer'
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 5: COUPONS & PROMO ENGINE                             */}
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
                  Marketplace Coupons & Discount Engine ({coupons.length})
                </h3>
                <div style={{ fontSize: '12px', color: '#64748b' }}>
                  Create and manage promo codes directly applied by customers at checkout for instant discounts
                </div>
              </div>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ backgroundColor: '#ffffff', borderBottom: '2px solid #e2e8f0', color: '#64748b', fontSize: '11px', textTransform: 'uppercase' }}>
                  <th style={{ padding: '14px 20px' }}>Coupon Code</th>
                  <th style={{ padding: '14px 16px' }}>Discount Type</th>
                  <th style={{ padding: '14px 16px' }}>Min Order Value</th>
                  <th style={{ padding: '14px 16px' }}>Redemption Details</th>
                  <th style={{ padding: '14px 16px' }}>Expiry Date</th>
                  <th style={{ padding: '14px 20px', textAlign: 'right' }}>Status & Controls</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map(c => {
                  const isActive = c.active !== false;
                  return (
                    <tr key={c.id || c._id || c.code} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{
                            fontFamily: 'monospace',
                            fontSize: '14px',
                            fontWeight: '900',
                            backgroundColor: '#fff1f2',
                            color: '#e11d48',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            border: '1px dashed #f43f5e'
                          }}>
                            {c.code}
                          </span>
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                          {c.description}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span>
                            {c.type === 'BOGO' 
                              ? '🎁 Buy 1 Get 1 (BOGO)' 
                              : (c.type === 'B2G1' 
                                ? '🎉 Buy 2 Get 1 (B2G1)' 
                                : (c.type === 'PERCENT' ? `${c.value}% OFF` : `₹${c.value} FLAT OFF`))}
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
                          <span style={{
                            fontSize: '10px',
                            fontWeight: '800',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            backgroundColor: c.category && c.category !== 'all' ? '#eff6ff' : '#f1f5f9',
                            color: c.category && c.category !== 'all' ? '#2563eb' : '#475569',
                            border: '1px solid #cbd5e1'
                          }}>
                            🏷️ {c.category === 'beauty' ? 'Beauty & Grooming' : (c.category === 'footwear' ? 'Sneakers & Shoes' : (c.category === 'fashion' ? 'Clothing & Apparel' : (c.category === 'electronics' ? 'Tech & Gadgets' : (c.category === 'accessories' ? 'Watches & Shades' : (c.category === 'luxury' ? 'Luxury Collection' : 'Storewide (All)')))))}
                          </span>
                          {c.maxDiscount && (
                            <span style={{ fontSize: '10px', color: '#64748b', alignSelf: 'center' }}>
                              Max ₹{c.maxDiscount}
                            </span>
                          )}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px', fontWeight: '700' }}>
                        ₹{(c.minOrder || 0).toLocaleString('en-IN')}
                      </td>

                      <td style={{ padding: '14px 16px', color: '#64748b' }}>
                        <strong>{c.usageCount || 0}</strong> uses
                        {c.usageLimit ? ` of ${c.usageLimit}` : ''}
                      </td>

                      <td style={{ padding: '14px 16px', color: '#475569' }}>
                        {c.expiry || '2026-12-31'}
                      </td>

                      <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: '800',
                            backgroundColor: isActive ? '#dcfce7' : '#fee2e2',
                            color: isActive ? '#15803d' : '#b91c1c'
                          }}>
                            {isActive ? 'ACTIVE' : 'DISABLED'}
                          </span>

                          <button
                            onClick={() => handleOpenEditCoupon(c)}
                            style={{
                              padding: '5px 10px',
                              borderRadius: '6px',
                              fontSize: '11px',
                              fontWeight: '700',
                              backgroundColor: '#ffffff',
                              border: '1px solid #cbd5e1',
                              color: '#0f172a',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              cursor: 'pointer'
                            }}
                          >
                            <Edit3 size={12} />
                            <span>Edit</span>
                          </button>

                          <button
                            onClick={() => handleToggleCoupon(c.id || c._id)}
                            style={{
                              padding: '5px 10px',
                              borderRadius: '6px',
                              fontSize: '11px',
                              fontWeight: '700',
                              backgroundColor: '#ffffff',
                              border: '1px solid #cbd5e1',
                              cursor: 'pointer'
                            }}
                          >
                            {isActive ? 'Deactivate' : 'Activate'}
                          </button>

                          <button
                            onClick={() => handleDeleteCoupon(c.id || c._id)}
                            style={{
                              padding: '5px 8px',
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
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB: BANK & CARD OFFERS MANAGEMENT                         */}
        {/* ========================================================= */}
        {activeTab === 'bankoffers' && (() => {
          const now = new Date();
          const activeBankOffers = bankOffers.filter(o => {
            if (!o.active) return false;
            const start = new Date(`${o.startDate}T${o.startTime || '00:00'}:00`);
            const end = new Date(`${o.endDate}T${o.endTime || '23:59'}:00`);
            return now >= start && now <= end;
          });
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

              {/* Header + Add Button */}
              <div style={{
                backgroundColor: '#ffffff',
                borderRadius: '14px',
                padding: '18px 24px',
                border: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                    <CreditCard size={20} color="#0369a1" />
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '900', color: '#0f172a' }}>
                      Bank & Card Offers
                    </h3>
                    <span style={{ backgroundColor: '#dbeafe', color: '#1d4ed8', fontSize: '11px', fontWeight: '800', padding: '2px 8px', borderRadius: '20px' }}>
                      {activeBankOffers.length} LIVE NOW
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>
                    Configure credit/debit/UPI cashback offers shown in checkout "Available Offers" carousel. Active offers are shown live to customers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBoaBadge('BANK OFFER'); setBoaTitle(''); setBoaDescription('');
                    setBoaOfferCode(''); setBoaBankName(''); setBoaCardType('CREDIT');
                    setBoaDiscountType('PERCENT'); setBoaDiscountValue(''); setBoaMaxCashback('');
                    setBoaMinOrder('999');
                    setBoaStartDate(new Date().toISOString().split('T')[0]);
                    setBoaStartTime('00:00'); setBoaEndDate('2026-12-31'); setBoaEndTime('23:59');
                    setEditingBankOffer(null);
                    setShowAddBankOfferModal(true);
                  }}
                  style={{
                    backgroundColor: '#0369a1', color: '#ffffff', border: 'none',
                    padding: '10px 20px', borderRadius: '10px', fontSize: '13px',
                    fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
                  }}
                >
                  <CreditCard size={15} />
                  + Add Bank / Card Offer
                </button>
              </div>

              {/* Offers Table */}
              {bankOffers.length === 0 ? (
                <div style={{
                  backgroundColor: '#ffffff', borderRadius: '14px', padding: '60px 24px',
                  border: '1px dashed #bfdbfe', textAlign: 'center'
                }}>
                  <CreditCard size={40} color="#93c5fd" style={{ marginBottom: '12px' }} />
                  <div style={{ fontSize: '16px', fontWeight: '800', color: '#1e40af', marginBottom: '6px' }}>
                    No Bank Offers Created Yet
                  </div>
                  <div style={{ fontSize: '13px', color: '#64748b', marginBottom: '16px' }}>
                    Add credit card, debit card or UPI cashback offers to show customers in the checkout carousel.
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddBankOfferModal(true)}
                    style={{ backgroundColor: '#0369a1', color: '#ffffff', border: 'none', padding: '10px 24px', borderRadius: '8px', fontSize: '13px', fontWeight: '800', cursor: 'pointer' }}
                  >
                    + Create First Bank Offer
                  </button>
                </div>
              ) : (
                <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                        {['Badge / Bank', 'Offer Title', 'Discount', 'Min Order', 'Valid Period', 'Status', 'Actions'].map(h => (
                          <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {bankOffers.map((o, idx) => {
                        const start = new Date(`${o.startDate}T${o.startTime || '00:00'}:00`);
                        const end = new Date(`${o.endDate}T${o.endTime || '23:59'}:00`);
                        const isLiveNow = o.active && now >= start && now <= end;
                        const isExpired = now > end;
                        const isScheduled = now < start;
                        return (
                          <tr key={o.id} style={{ borderBottom: idx < bankOffers.length - 1 ? '1px solid #f1f5f9' : 'none', backgroundColor: idx % 2 === 0 ? '#ffffff' : '#fafcff' }}>
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                <span style={{ backgroundColor: '#0f172a', color: '#ffffff', fontSize: '10px', fontWeight: '800', padding: '2px 8px', borderRadius: '4px', letterSpacing: '0.5px', display: 'inline-block', width: 'fit-content' }}>
                                  {o.badge}
                                </span>
                                <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '600' }}>
                                  {o.bankName} {o.cardType && `· ${o.cardType}`}
                                </span>
                              </div>
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a', marginBottom: '2px' }}>{o.title}</div>
                              <div style={{ fontSize: '11.5px', color: '#64748b' }}>{o.description}</div>
                              {o.offerCode && (
                                <span style={{ fontSize: '10.5px', backgroundColor: '#fef3c7', color: '#b45309', fontWeight: '800', padding: '1px 6px', borderRadius: '4px', marginTop: '3px', display: 'inline-block' }}>
                                  CODE: {o.offerCode}
                                </span>
                              )}
                            </td>
                            <td style={{ padding: '14px 16px', fontSize: '13px', fontWeight: '800', color: '#16a34a', whiteSpace: 'nowrap' }}>
                              {o.discountType === 'PERCENT' ? `${o.discountValue}% OFF` : `₹${o.discountValue} OFF`}
                              {o.maxCashback > 0 && <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '600' }}>Max: ₹{o.maxCashback}</div>}
                            </td>
                            <td style={{ padding: '14px 16px', fontSize: '12px', color: '#475569', fontWeight: '700' }}>
                              ₹{o.minOrder?.toLocaleString('en-IN') || 0}
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ fontSize: '11.5px', color: '#475569', fontWeight: '700' }}>
                                📅 {o.startDate} {o.startTime && <span style={{ color: '#94a3b8' }}>· {o.startTime}</span>}
                              </div>
                              <div style={{ fontSize: '11.5px', color: '#475569', fontWeight: '700', marginTop: '2px' }}>
                                🔚 {o.endDate} {o.endTime && <span style={{ color: '#94a3b8' }}>· {o.endTime}</span>}
                              </div>
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              {isLiveNow && (
                                <span style={{ backgroundColor: '#dcfce7', color: '#15803d', fontSize: '11px', fontWeight: '800', padding: '3px 8px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '4px', width: 'fit-content' }}>
                                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#16a34a', display: 'inline-block' }} />
                                  LIVE
                                </span>
                              )}
                              {isScheduled && o.active && (
                                <span style={{ backgroundColor: '#fef3c7', color: '#b45309', fontSize: '11px', fontWeight: '800', padding: '3px 8px', borderRadius: '20px', width: 'fit-content', display: 'block' }}>
                                  ⏰ SCHEDULED
                                </span>
                              )}
                              {isExpired && (
                                <span style={{ backgroundColor: '#f1f5f9', color: '#94a3b8', fontSize: '11px', fontWeight: '800', padding: '3px 8px', borderRadius: '20px', width: 'fit-content', display: 'block' }}>
                                  EXPIRED
                                </span>
                              )}
                              {!o.active && !isExpired && (
                                <span style={{ backgroundColor: '#fee2e2', color: '#dc2626', fontSize: '11px', fontWeight: '800', padding: '3px 8px', borderRadius: '20px', width: 'fit-content', display: 'block' }}>
                                  PAUSED
                                </span>
                              )}
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                <button
                                  type="button"
                                  onClick={() => handleToggleBankOffer(o.id)}
                                  title={o.active ? 'Pause Offer' : 'Activate Offer'}
                                  style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid', fontSize: '11px', fontWeight: '800', cursor: 'pointer', borderColor: o.active ? '#fde68a' : '#bbf7d0', backgroundColor: o.active ? '#fffbeb' : '#f0fdf4', color: o.active ? '#b45309' : '#15803d' }}
                                >
                                  {o.active ? 'Pause' : 'Activate'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingBankOffer(o);
                                    setBoaBadge(o.badge || 'BANK OFFER');
                                    setBoaTitle(o.title || '');
                                    setBoaDescription(o.description || '');
                                    setBoaOfferCode(o.offerCode || '');
                                    setBoaBankName(o.bankName || '');
                                    setBoaCardType(o.cardType || 'CREDIT');
                                    setBoaDiscountType(o.discountType || 'PERCENT');
                                    setBoaDiscountValue(String(o.discountValue || ''));
                                    setBoaMaxCashback(String(o.maxCashback || ''));
                                    setBoaMinOrder(String(o.minOrder || 999));
                                    setBoaStartDate(o.startDate || '');
                                    setBoaStartTime(o.startTime || '00:00');
                                    setBoaEndDate(o.endDate || '2026-12-31');
                                    setBoaEndTime(o.endTime || '23:59');
                                    setShowAddBankOfferModal(true);
                                  }}
                                  style={{ padding: '5px 8px', borderRadius: '6px', color: '#0369a1', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', cursor: 'pointer' }}
                                >
                                  <Edit3 size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteBankOffer(o.id)}
                                  style={{ padding: '5px 8px', borderRadius: '6px', color: '#ef4444', backgroundColor: '#fef2f2', border: '1px solid #fecaca', cursor: 'pointer' }}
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
                </div>
              )}
            </div>
          );
        })()}

        {/* ========================================================= */}
        {/* TAB 6: MULTI-SELLER ORDERS & FULFILLMENT                  */}
        {/* ========================================================= */}
        {activeTab === 'orders' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Filter Bar */}
            <div style={{
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              padding: '14px 20px',
              border: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, maxWidth: '360px' }}>
                <Search size={16} style={{ color: '#94a3b8' }} />
                <input
                  type="text"
                  placeholder="Search order # or customer..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  style={{ border: 'none', outline: 'none', fontSize: '13px', width: '100%' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                {['all', 'PROCESSING', 'SHIPPED', 'DELIVERED'].map(st => (
                  <button
                    key={st}
                    onClick={() => setOrderStatusFilter(st)}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: '800',
                      cursor: 'pointer',
                      border: orderStatusFilter === st ? '2px solid #0f172a' : '1px solid #cbd5e1',
                      backgroundColor: orderStatusFilter === st ? '#0f172a' : '#ffffff',
                      color: orderStatusFilter === st ? '#ffffff' : '#475569'
                    }}
                  >
                    {st === 'all' ? 'All Orders' : st}
                  </button>
                ))}
              </div>
            </div>

            {/* Orders Cards */}
            {filteredOrders.map(order => (
              <div 
                key={order.orderNumber}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  padding: '20px',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                }}
              >
                {/* Master Order Top Bar */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: '1px solid #f1f5f9',
                  paddingBottom: '14px',
                  marginBottom: '16px',
                  flexWrap: 'wrap',
                  gap: '10px'
                }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '16px', fontWeight: '900', color: '#0f172a' }}>
                        Master Order #{order.orderNumber}
                      </span>
                      <span className="badge-tag" style={{ backgroundColor: '#ecfdf5', color: '#059669' }}>
                        {order.paymentStatus || 'PAID'} via {order.paymentMethod || 'UPI'}
                      </span>
                      <span className="badge-tag" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
                        {order.masterStatus}
                      </span>
                    </div>
                    <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                      Customer: <strong>{order.customer?.name}</strong> ({order.customer?.phone || order.customer?.email}) • Deliver to: {order.shippingAddress?.city}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '18px', fontWeight: '900', color: '#0f172a' }}>
                      ₹{(order.totalAmount || 0).toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>
                      {order.sellerOrders?.length || 1} Split Packages
                    </div>
                  </div>
                </div>

                {/* Sub-Orders Partitioned by Seller */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {order.sellerOrders?.map(so => (
                    <div
                      key={so.sellerOrderId}
                      style={{
                        backgroundColor: '#f8fafc',
                        border: '1px solid #cbd5e1',
                        borderRadius: '10px',
                        padding: '14px 18px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '12px'
                      }}
                    >
                      <div style={{ flex: 1, minWidth: '280px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>
                            {so.sellerName} (Sub-Order #{so.sellerOrderId})
                          </span>
                          <span className="badge-tag">
                            AWB: {so.awbNumber}
                          </span>
                          <span style={{ fontSize: '11px', color: '#64748b' }}>
                            ({so.courierPartner || 'Delhivery Express'})
                          </span>
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748b', marginTop: '3px' }}>
                          Package: <strong>₹{(so.subtotal || 0).toLocaleString('en-IN')}</strong> | Platform Comm ({so.commissionRate || 10}%): <strong>₹{so.commissionAmount || 0}</strong> | Net Seller: <strong>₹{so.netSellerPayable || 0}</strong>
                        </div>

                        {/* Ordered Products from this Seller */}
                        {(() => {
                          const items = (so.items && so.items.length > 0) 
                            ? so.items 
                            : (order.items || []).filter(it => it.sellerId === so.sellerId || it.sellerName === so.sellerName);
                          if (!items || items.length === 0) return null;
                          return (
                            <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              {items.map((item, idx) => (
                                <div 
                                  key={idx}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px',
                                    padding: '8px 12px',
                                    backgroundColor: '#ffffff',
                                    borderRadius: '8px',
                                    border: '1px solid #e2e8f0'
                                  }}
                                >
                                  {item.image ? (
                                    <img src={item.image} alt={item.title || item.name} style={{ width: '36px', height: '36px', objectFit: 'cover', borderRadius: '6px' }} />
                                  ) : (
                                    <div style={{ width: '36px', height: '36px', borderRadius: '6px', backgroundColor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                                      <Package size={18} />
                                    </div>
                                  )}
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                      {item.title || item.name || 'Product'}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#64748b' }}>
                                      Qty: <strong>{item.quantity || 1}</strong> × ₹{(item.price || 0).toLocaleString('en-IN')} {item.size ? `• Size: ${item.size}` : ''} {item.color ? `• Color: ${item.color}` : ''}
                                    </div>
                                  </div>
                                  <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>
                                    ₹{((item.price || 0) * (item.quantity || 1)).toLocaleString('en-IN')}
                                  </div>
                                </div>
                              ))}
                            </div>
                          );
                        })()}
                      </div>

                      {/* Interactive Status Changer */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '12px', fontWeight: '700', color: '#475569' }}>Fulfillment:</span>
                        <select
                          value={so.status}
                          onChange={(e) => handleUpdateOrderStatus(order.orderNumber, so.sellerOrderId, e.target.value)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: '1px solid #cbd5e1',
                            fontSize: '12px',
                            fontWeight: '800',
                            backgroundColor: '#ffffff',
                            color: so.status === 'DELIVERED' ? '#059669' : (so.status === 'SHIPPED' ? '#2563eb' : '#d97706')
                          }}
                        >
                          <option value="ORDER_CONFIRMED">ORDER_CONFIRMED</option>
                          <option value="PACKED">PACKED</option>
                          <option value="SHIPPED">SHIPPED</option>
                          <option value="OUT_FOR_DELIVERY">OUT_FOR_DELIVERY</option>
                          <option value="DELIVERED">DELIVERED</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>

              </div>
            ))}
          </div>
        )}
        </div>
      </main>

      {/* ========================================================= */}
      {/* MODAL 1: ADD NEW PRODUCT                                  */}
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
            width: '740px',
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

            <h3 style={{ fontSize: '20px', fontWeight: '900', color: '#0f172a', marginBottom: '6px' }}>
              List New Product on Marketplace
            </h3>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '20px' }}>
              Submit a multi-vendor catalog listing with size variants, per-size inventory, and seller assignment.
            </p>

            <form onSubmit={handleCreateProduct}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Product Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Puma Deviate Nitro 2 Elite Running Shoes"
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
                    placeholder="e.g. Puma / Nike / Zara"
                    value={newBrand}
                    onChange={(e) => setNewBrand(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    required
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <label style={{ fontSize: '12px', fontWeight: '700', color: '#475569' }}>
                      Category *
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowAddCategoryModal(true)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#ff3e6c',
                        fontSize: '11px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '3px'
                      }}
                    >
                      <PlusCircle size={12} />
                      <span>+ Add New Category</span>
                    </button>
                  </div>
                  <select
                    value={newCategory}
                    onChange={(e) => {
                      if (e.target.value === '__add_new__') {
                        setShowAddCategoryModal(true);
                      } else {
                        const cat = e.target.value;
                        setNewCategory(cat);
                        if (cat === 'footwear') {
                          setNewSelectedSizes(['UK 7', 'UK 8', 'UK 9', 'UK 10']);
                          setNewSizeStocks({ 'UK 7': 10, 'UK 8': 15, 'UK 9': 15, 'UK 10': 10 });
                        } else if (cat === 'electronics') {
                          setNewSelectedSizes(['128 GB', '256 GB']);
                          setNewSizeStocks({ '128 GB': 20, '256 GB': 15 });
                        } else {
                          setNewSelectedSizes(['M', 'L', 'XL']);
                          setNewSizeStocks({ M: 15, L: 20, XL: 10 });
                        }
                      }
                    }}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#ffffff' }}
                  >
                    {categories.filter(c => c.slug !== 'all').map(cat => (
                      <option key={cat.slug || cat._id} value={cat.slug}>
                        {cat.name} ({cat.commissionRate || 10}% Comm.)
                      </option>
                    ))}
                    <option value="__add_new__" style={{ fontWeight: '800', color: '#ff3e6c' }}>
                      ➕ + Add New Category...
                    </option>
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
                    placeholder="2499"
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
                    placeholder="4999"
                    value={newMrp}
                    onChange={(e) => setNewMrp(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Total Stock (Calculated)
                  </label>
                  <input
                    type="number"
                    value={newSelectedSizes.length > 0 
                      ? newSelectedSizes.reduce((sum, sz) => sum + (newSizeStocks[sz] !== undefined ? Number(newSizeStocks[sz]) : 10), 0)
                      : (newStock || 10)}
                    readOnly
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#f1f5f9', fontWeight: '800', color: '#059669' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Assigning Merchant / Seller Store *
                </label>
                <select
                  value={newSellerName}
                  onChange={(e) => setNewSellerName(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                >
                  {sellers.map(s => (
                    <option key={s.sellerId} value={s.tradeName}>
                      {s.tradeName} ({s.businessName || s.tradeName}) • Comm: {s.commissionRate || 10}%
                    </option>
                  ))}
                </select>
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

              {/* Category-Specific Size & Variant Manager (Same as Seller Portal) */}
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
                    const active = newSelectedSizes.includes(preset);
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleToggleNewSize(preset)}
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
                    value={newCustomSizeInput}
                    onChange={(e) => setNewCustomSizeInput(e.target.value)}
                    style={{ flex: 1, padding: '7px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddNewCustomSize();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddNewCustomSize}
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
                  <span style={{ fontSize: '11px', color: newSelectedColors.length > 0 ? '#ff3e6c' : '#64748b', fontWeight: '700' }}>
                    {newSelectedColors.length > 0 ? `✓ ${newSelectedColors.length} colors selected` : 'No color specified (Standard)'}
                  </span>
                </div>

                {/* Popular Preset Color Chips */}
                <div style={{ marginBottom: '12px' }}>
                  <div style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '6px', textTransform: 'uppercase' }}>
                    Quick Presets:
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {COLOR_PRESETS.map(preset => {
                      const active = newSelectedColors.includes(preset.name);
                      return (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => handleToggleNewColor(preset.name)}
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
                      htmlFor="admin-new-color-picker" 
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
                        id="admin-new-color-picker"
                        type="color"
                        value={newPickerColor}
                        onChange={(e) => {
                          const hex = e.target.value;
                          setNewPickerColor(hex);
                          setNewCustomColorInput(getClosestColorName(hex));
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
                        backgroundColor: newPickerColor, 
                        border: '1px solid #94a3b8',
                        display: 'inline-block'
                      }} />
                    </label>
                  </div>

                  <input
                    type="text"
                    placeholder="Color name or hex (e.g. Sierra Blue, #60a5fa, Burgundy)"
                    value={newCustomColorInput}
                    onChange={(e) => setNewCustomColorInput(e.target.value)}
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
                        handleAddNewCustomColor();
                      }
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => {
                      if (!newCustomColorInput.trim()) {
                        const autoName = getClosestColorName(newPickerColor);
                        if (!newSelectedColors.includes(autoName)) {
                          setNewSelectedColors(prev => [...prev, autoName]);
                        }
                      } else {
                        handleAddNewCustomColor();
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
                {newSelectedColors.length > 0 && (
                  <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed #cbd5e1', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '11px', fontWeight: '800', color: '#475569', marginRight: '4px' }}>
                      Selected:
                    </span>
                    {newSelectedColors.map(c => {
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
                            onClick={() => handleToggleNewColor(c)}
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
                        Variant Stock Allocation {newSelectedColors.length > 0 ? '(Color × Size Matrix)' : '(Size Stock)'}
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
                        if (newSelectedColors.length > 0 && newSelectedSizes.length > 0) {
                          newSelectedColors.forEach(c => {
                            newSelectedSizes.forEach(sz => {
                              updated[`${c}_${sz}`] = 10;
                            });
                          });
                        } else if (newSelectedSizes.length > 0) {
                          newSelectedSizes.forEach(sz => {
                            updated[sz] = 10;
                          });
                        }
                        setNewVariantStocks(prev => ({ ...prev, ...updated }));
                        setNewSizeStocks(prev => ({ ...prev, ...updated }));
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
                        newSelectedColors.length > 0 && newSelectedSizes.length > 0
                          ? newSelectedColors.reduce((sum, c) => 
                              sum + newSelectedSizes.reduce((sSum, sz) => 
                                sSum + (newVariantStocks[`${c}_${sz}`] !== undefined ? Number(newVariantStocks[`${c}_${sz}`]) : (newSizeStocks[sz] !== undefined ? Number(newSizeStocks[sz]) : 10)), 0), 0)
                          : (newSelectedSizes.length > 0
                              ? newSelectedSizes.reduce((sum, sz) => sum + (newSizeStocks[sz] !== undefined ? Number(newSizeStocks[sz]) : 10), 0)
                              : (Number(newStock) || 0))
                      } units
                    </span>
                  </div>
                </div>

                {newSelectedColors.length > 0 && newSelectedSizes.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '12px' }}>
                    {newSelectedColors.map(colorName => {
                      const hex = getColorHex(colorName);
                      const isLight = isLightColor(colorName);
                      const colorTotal = newSelectedSizes.reduce((sum, sz) => {
                        const v = newVariantStocks[`${colorName}_${sz}`] !== undefined 
                          ? Number(newVariantStocks[`${colorName}_${sz}`]) 
                          : (newSizeStocks[sz] !== undefined ? Number(newSizeStocks[sz]) : 10);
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
                                  setNewVariantStocks(prev => {
                                    const next = { ...prev };
                                    newSelectedSizes.forEach(sz => {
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
                                  setNewVariantStocks(prev => {
                                    const next = { ...prev };
                                    newSelectedSizes.forEach(sz => {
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
                            {newSelectedSizes.map(sz => {
                              const key = `${colorName}_${sz}`;
                              const qty = newVariantStocks[key] !== undefined 
                                ? newVariantStocks[key] 
                                : (newSizeStocks[sz] !== undefined ? newSizeStocks[sz] : 10);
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
                                        setNewVariantStocks(prev => ({ ...prev, [key]: val }));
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
                ) : newSelectedSizes.length > 0 ? (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(135px, 1fr))',
                    gap: '8px',
                    marginTop: '10px'
                  }}>
                    {newSelectedSizes.map(sz => {
                      const qty = newSizeStocks[sz] !== undefined ? newSizeStocks[sz] : 10;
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
                                setNewSizeStocks(prev => ({ ...prev, [sz]: val }));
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

              {/* ✨ Dynamic New Arrival Badge & Display Duration Settings */}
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
                  Description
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
                  style={{ padding: '10px 18px', fontSize: '13px' }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="btn-primary"
                  style={{ padding: '10px 24px', fontSize: '13px' }}
                >
                  Publish Product Listing
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: EDIT PRODUCT                                     */}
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
            width: '600px',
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
              Edit Product Details
            </h3>

            <form onSubmit={handleUpdateProductSubmit}>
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
                    Brand
                  </label>
                  <input
                    type="text"
                    value={editingProduct.brand || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <label style={{ fontSize: '12px', fontWeight: '700', color: '#475569' }}>
                      Category
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowAddCategoryModal(true)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#ff3e6c',
                        fontSize: '11px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '3px'
                      }}
                    >
                      <PlusCircle size={12} />
                      <span>+ Add New Category</span>
                    </button>
                  </div>
                  <select
                    value={editingProduct.category || 'fashion'}
                    onChange={(e) => {
                      if (e.target.value === '__add_new__') {
                        setShowAddCategoryModal(true);
                      } else {
                        setEditingProduct({ ...editingProduct, category: e.target.value });
                      }
                    }}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#ffffff' }}
                  >
                    {categories.filter(c => c.slug !== 'all').map(cat => (
                      <option key={cat.slug || cat._id} value={cat.slug}>
                        {cat.name} ({cat.commissionRate || 10}% Comm.)
                      </option>
                    ))}
                    <option value="__add_new__" style={{ fontWeight: '800', color: '#ff3e6c' }}>
                      ➕ + Add New Category...
                    </option>
                  </select>
                </div>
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

                {/* Preset Chips */}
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
                      htmlFor="admin-edit-color-picker" 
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
                        id="admin-edit-color-picker"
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

              {/* ✨ Dynamic New Arrival Badge & Display Duration Settings for Edit Product */}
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

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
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
                  style={{ padding: '9px 22px', fontSize: '13px' }}
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: ADD ADVERTISEMENT BANNER                         */}
      {/* ========================================================= */}
      {showAddAdModal && (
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
              onClick={() => setShowAddAdModal(false)}
              style={{ position: 'absolute', top: '18px', right: '18px', color: '#64748b' }}
            >
              <X size={20} />
            </button>

            <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0f172a', marginBottom: '6px' }}>
              Create Homepage Promotional Banner
            </h3>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '18px' }}>
              Adds an interactive slide to the homepage hero banner carousel.
            </p>

            <form onSubmit={handleCreateAdSubmit}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Main Banner Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. DIWALI GRAND SUPER SALE"
                  value={adTitle}
                  onChange={(e) => setAdTitle(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  required
                />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Sub-title / Offer Text
                </label>
                <input
                  type="text"
                  placeholder="e.g. Flat 60% Off on Premium Brands + Extra 10% on UPI"
                  value={adSub}
                  onChange={(e) => setAdSub(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Top Badge Tag
                  </label>
                  <input
                    type="text"
                    value={adTag}
                    onChange={(e) => setAdTag(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Target Category
                  </label>
                  <select
                    value={adCategory}
                    onChange={(e) => setAdCategory(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  >
                    <option value="footwear">Footwear</option>
                    <option value="fashion">Fashion</option>
                    <option value="electronics">Electronics</option>
                    <option value="beauty">Beauty</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Promo Coupon Callout Text
                </label>
                <input
                  type="text"
                  placeholder="USE CODE: FESTIVE20 FOR 20% OFF"
                  value={adCoupon}
                  onChange={(e) => setAdCoupon(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Image URL
                </label>
                <input
                  type="text"
                  value={adImage}
                  onChange={(e) => setAdImage(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                />
              </div>

              {/* Start Date & Start Time */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Start Date 📅
                  </label>
                  <input
                    type="date"
                    value={adStartDate}
                    onChange={(e) => setAdStartDate(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Start Time ⏰
                  </label>
                  <input
                    type="time"
                    value={adStartTime}
                    onChange={(e) => setAdStartTime(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    required
                  />
                </div>
              </div>

              {/* End Date & End Time */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    End Date 📅
                  </label>
                  <input
                    type="date"
                    value={adEndDate}
                    onChange={(e) => setAdEndDate(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    End Time ⏰
                  </label>
                  <input
                    type="time"
                    value={adEndTime}
                    onChange={(e) => setAdEndTime(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    required
                  />
                </div>
              </div>

              {/* Flash Deal & Countdown Banner Checkbox */}
              <div style={{
                marginBottom: '14px',
                padding: '12px 14px',
                backgroundColor: '#fff1f2',
                border: '1px solid #fecdd3',
                borderRadius: '10px'
              }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: '700', color: '#e11d48' }}>
                  <input
                    type="checkbox"
                    checked={adIsFlashDeal}
                    onChange={(e) => setAdIsFlashDeal(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: '#ff3e6c' }}
                  />
                  <span>⚡ Link to Homepage "DEAL OF THE DAY" Flash Banner & Countdown Timer</span>
                </label>
                {adIsFlashDeal && (
                  <div style={{ marginTop: '10px' }}>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                      Flash Deal Banner Subtext (shown next to live countdown timer)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Extra 15% auto-applied discount at checkout for next 50 orders"
                      value={adDealDiscountText}
                      onChange={(e) => setAdDealDiscountText(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                    />
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={() => setShowAddAdModal(false)}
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
                  Publish Banner Ad
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 4: CREATE COUPON                                    */}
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

            <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0f172a', marginBottom: '6px' }}>
              Create Marketplace Promo Coupon
            </h3>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '18px' }}>
              Configure discounts, minimum cart spend, and activation limits for checkout.
            </p>

            <form onSubmit={handleCreateCouponSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Coupon Code *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. BOGO_GLOW or DIWALI50"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '14px',
                      fontWeight: '800',
                      letterSpacing: '0.5px',
                      textTransform: 'uppercase'
                    }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Applicable Category 🏷️ *
                  </label>
                  <select
                    value={couponCategory}
                    onChange={(e) => setCouponCategory(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: '700', backgroundColor: '#f8fafc' }}
                  >
                    <option value="all">🌐 All Categories (Storewide)</option>
                    <option value="beauty">🌸 Beauty & Grooming</option>
                    <option value="footwear">👟 Sneakers & Footwear</option>
                    <option value="fashion">👔 Clothing & Apparel</option>
                    <option value="electronics">🎧 Tech & Gadgets</option>
                    <option value="accessories">⌚ Watches & Shades</option>
                    <option value="luxury">✨ Luxury Collection</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Discount / Deal Type *
                  </label>
                  <select
                    value={couponType}
                    onChange={(e) => {
                      const t = e.target.value;
                      setCouponType(t);
                      if (t === 'BOGO') {
                        setCouponDesc(`Buy 1 Get 1 Free on ${couponCategory === 'all' ? 'eligible items' : couponCategory}`);
                      } else if (t === 'B2G1') {
                        setCouponDesc(`Buy 2 Get 1 Free on ${couponCategory === 'all' ? 'eligible items' : couponCategory}`);
                      }
                    }}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: '700' }}
                  >
                    <option value="PERCENT">Percentage % Off</option>
                    <option value="FLAT">Flat ₹ Amount</option>
                    <option value="BOGO">🎁 Buy 1 Get 1 Free (BOGO)</option>
                    <option value="B2G1">🎉 Buy 2 Get 1 Free (B2G1)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    {couponType === 'BOGO' || couponType === 'B2G1' ? 'Free Item Discount (%)' : `Discount Value (${couponType === 'PERCENT' ? '%' : '₹'}) *`}
                  </label>
                  <input
                    type="number"
                    placeholder={couponType === 'PERCENT' ? '25' : (couponType === 'BOGO' ? '100' : '500')}
                    value={couponType === 'BOGO' || couponType === 'B2G1' ? '100' : couponValue}
                    disabled={couponType === 'BOGO' || couponType === 'B2G1'}
                    onChange={(e) => setCouponValue(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: '700', backgroundColor: (couponType === 'BOGO' || couponType === 'B2G1') ? '#f1f5f9' : '#ffffff' }}
                    required={couponType !== 'BOGO' && couponType !== 'B2G1'}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Min Order Value (₹)
                  </label>
                  <input
                    type="number"
                    placeholder="999"
                    value={couponMinOrder}
                    onChange={(e) => setCouponMinOrder(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Max Discount Cap (₹)
                  </label>
                  <input
                    type="number"
                    placeholder="Optional max cap"
                    value={couponMaxDisc}
                    onChange={(e) => setCouponMaxDisc(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Description / Offer Highlight
                </label>
                <input
                  type="text"
                  placeholder="e.g. Buy 1 Get 1 Free on all Beauty & Grooming items"
                  value={couponDesc}
                  onChange={(e) => setCouponDesc(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
              </div>

              {/* Auto Create Live Marketing Banner Checkbox */}
              <div style={{
                marginBottom: '16px',
                padding: '12px 14px',
                backgroundColor: '#f0fdf4',
                border: '1px solid #bbf7d0',
                borderRadius: '10px'
              }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '9px', cursor: 'pointer', fontSize: '12.5px', fontWeight: '800', color: '#15803d' }}>
                  <input
                    type="checkbox"
                    checked={couponAutoCreateAd}
                    onChange={(e) => setCouponAutoCreateAd(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: '#16a34a', cursor: 'pointer' }}
                  />
                  <span>📢 Also Feature in Homepage Hero Banners & Checkout "Available Offers"</span>
                </label>
                <div style={{ fontSize: '11px', color: '#166534', marginTop: '4px', marginLeft: '25px' }}>
                  Automatically generates a live promotional banner in the Advertisements manager with your promo coupon code callout.
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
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
                  Activate Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: EDIT ADVERTISEMENT BANNER                          */}
      {/* ========================================================= */}
      {editingAd && (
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
            width: '620px',
            maxWidth: '100%',
            maxHeight: '92vh',
            overflowY: 'auto',
            padding: '28px',
            boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
            position: 'relative'
          }}>
            <button
              onClick={() => setEditingAd(null)}
              style={{ position: 'absolute', top: '18px', right: '18px', color: '#64748b', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: '#fef3c7',
                color: '#d97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Edit3 size={18} />
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0f172a' }}>
                Edit Homepage Promotional Banner
              </h3>
            </div>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '18px' }}>
              Update promotional copy, hero visual styling, live scheduling, and flash deals.
            </p>

            {/* Live Banner Preview */}
            <div style={{
              background: editAdGradient || 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)',
              borderRadius: '14px',
              padding: '16px 20px',
              color: '#ffffff',
              marginBottom: '18px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              boxShadow: '0 8px 20px rgba(0,0,0,0.15)',
              position: 'relative',
              overflow: 'hidden'
            }}>
              <div style={{ maxWidth: '65%', zIndex: 2 }}>
                <span style={{
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  fontSize: '10px',
                  fontWeight: '800',
                  letterSpacing: '0.5px'
                }}>
                  {editAdTag || 'PROMOTION'}
                </span>
                <h4 style={{ fontSize: '15px', fontWeight: '900', marginTop: '6px', lineHeight: 1.2 }}>
                  {editAdTitle || 'Banner Title Preview'}
                </h4>
                <p style={{ fontSize: '11px', opacity: 0.9, marginTop: '4px', lineHeight: 1.3 }}>
                  {editAdSub || 'Sub-heading and offer highlights'}
                </p>
                {editAdCoupon && (
                  <div style={{ marginTop: '8px', fontSize: '10px', fontWeight: '800', color: '#fef08a' }}>
                    🏷️ {editAdCoupon}
                  </div>
                )}
              </div>

              {editAdImage && (
                <img
                  src={editAdImage}
                  alt="preview"
                  style={{
                    width: '90px',
                    height: '70px',
                    objectFit: 'cover',
                    borderRadius: '8px',
                    border: '2px solid rgba(255,255,255,0.3)',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.3)'
                  }}
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
              )}
            </div>

            <form onSubmit={handleEditAdSubmit}>
              {/* Gradient Presets */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>
                  Background Gradient Theme Preset
                </label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {[
                    { label: 'Royal Indigo', grad: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #4338ca 100%)' },
                    { label: 'Cyber Violet', grad: 'linear-gradient(135deg, #3b0764 0%, #581c87 50%, #7e22ce 100%)' },
                    { label: 'Sunset Fire', grad: 'linear-gradient(135deg, #4c0519 0%, #881337 50%, #be123c 100%)' },
                    { label: 'Emerald Mint', grad: 'linear-gradient(135deg, #022c22 0%, #064e3b 50%, #047857 100%)' },
                    { label: 'Midnight Dark', grad: 'linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #334155 100%)' },
                    { label: 'Amber Gold', grad: 'linear-gradient(135deg, #451a03 0%, #78350f 50%, #b45309 100%)' }
                  ].map(g => (
                    <button
                      key={g.label}
                      type="button"
                      onClick={() => setEditAdGradient(g.grad)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: '700',
                        color: '#ffffff',
                        background: g.grad,
                        border: editAdGradient === g.grad ? '2px solid #0f172a' : '1px solid rgba(0,0,0,0.1)',
                        boxShadow: editAdGradient === g.grad ? '0 0 0 2px #38bdf8' : 'none',
                        cursor: 'pointer'
                      }}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Main Banner Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. DIWALI GRAND SUPER SALE"
                  value={editAdTitle}
                  onChange={(e) => setEditAdTitle(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: '700' }}
                  required
                />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Sub-title / Promotional Offer Text
                </label>
                <input
                  type="text"
                  placeholder="e.g. Flat 60% Off on Premium Brands + Extra 10% on UPI"
                  value={editAdSub}
                  onChange={(e) => setEditAdSub(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Top Badge Tag
                  </label>
                  <input
                    type="text"
                    value={editAdTag}
                    onChange={(e) => setEditAdTag(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Target Category Routing
                  </label>
                  <select
                    value={editAdCategory}
                    onChange={(e) => setEditAdCategory(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#ffffff' }}
                  >
                    <option value="footwear">Footwear</option>
                    <option value="fashion">Fashion</option>
                    <option value="electronics">Electronics</option>
                    <option value="beauty">Beauty</option>
                    <option value="accessories">Accessories</option>
                    {categories.map(c => (
                      <option key={c.slug || c.id} value={c.slug}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Promo Coupon Callout Text
                  </label>
                  <input
                    type="text"
                    placeholder="USE CODE: FESTIVE20 FOR 20% OFF"
                    value={editAdCoupon}
                    onChange={(e) => setEditAdCoupon(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    CTA Button Text
                  </label>
                  <input
                    type="text"
                    placeholder="Shop Now"
                    value={editAdCta}
                    onChange={(e) => setEditAdCta(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Image URL
                </label>
                <input
                  type="text"
                  value={editAdImage}
                  onChange={(e) => setEditAdImage(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                />
              </div>

              {/* Start Date & Start Time */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Start Date 📅
                  </label>
                  <input
                    type="date"
                    value={editAdStartDate}
                    onChange={(e) => setEditAdStartDate(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Start Time ⏰
                  </label>
                  <input
                    type="time"
                    value={editAdStartTime}
                    onChange={(e) => setEditAdStartTime(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    required
                  />
                </div>
              </div>

              {/* End Date & End Time */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    End Date 📅
                  </label>
                  <input
                    type="date"
                    value={editAdEndDate}
                    onChange={(e) => setEditAdEndDate(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    End Time ⏰
                  </label>
                  <input
                    type="time"
                    value={editAdEndTime}
                    onChange={(e) => setEditAdEndTime(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    required
                  />
                </div>
              </div>

              {/* Expiration Notice if date has ended */}
              {isAdExpired(editingAd) && (
                <div style={{
                  marginBottom: '14px',
                  padding: '10px 14px',
                  backgroundColor: '#fff1f2',
                  border: '1px solid #fecdd3',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#e11d48',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <span>⚠️ <strong>Schedule Expired:</strong> This banner ended on {editingAd.endDate ? new Date(editingAd.endDate).toLocaleDateString() : 'N/A'} ({editingAd.endTime || '23:59'}). Choose a future End Date to reactivate it on the customer storefront.</span>
                </div>
              )}

              {/* Flash Deal Checkbox */}
              <div style={{
                marginBottom: '14px',
                padding: '12px 14px',
                backgroundColor: '#fff1f2',
                border: '1px solid #fecdd3',
                borderRadius: '10px'
              }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: '700', color: '#e11d48' }}>
                  <input
                    type="checkbox"
                    checked={editAdIsFlashDeal}
                    onChange={(e) => setEditAdIsFlashDeal(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: '#ff3e6c' }}
                  />
                  <span>⚡ Link to Homepage "DEAL OF THE DAY" Flash Banner & Countdown Timer</span>
                </label>
                {editAdIsFlashDeal && (
                  <div style={{ marginTop: '10px' }}>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                      Flash Deal Banner Subtext (shown next to live countdown timer)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Extra 15% auto-applied discount at checkout for next 50 orders"
                      value={editAdDealDiscountText}
                      onChange={(e) => setEditAdDealDiscountText(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                    />
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={() => setEditingAd(null)}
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
                  Save Banner Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: EDIT COUPON                                        */}
      {/* ========================================================= */}
      {editingCoupon && (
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
              onClick={() => setEditingCoupon(null)}
              style={{ position: 'absolute', top: '18px', right: '18px', color: '#64748b', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: '#fce7f3',
                color: '#db2777',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Edit3 size={18} />
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0f172a' }}>
                Edit Marketplace Promo Coupon
              </h3>
            </div>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '18px' }}>
              Modify coupon discount, minimum cart spend, maximum discount cap, and expiry date.
            </p>

            <form onSubmit={handleEditCouponSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Coupon Code *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. BOGO_GLOW or DIWALI50"
                    value={editCouponCode}
                    onChange={(e) => setEditCouponCode(e.target.value.toUpperCase())}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '14px',
                      fontWeight: '800',
                      letterSpacing: '0.5px',
                      textTransform: 'uppercase'
                    }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Applicable Category 🏷️ *
                  </label>
                  <select
                    value={editCouponCategory}
                    onChange={(e) => setEditCouponCategory(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: '700', backgroundColor: '#f8fafc' }}
                  >
                    <option value="all">🌐 All Categories (Storewide)</option>
                    <option value="beauty">🌸 Beauty & Grooming</option>
                    <option value="footwear">👟 Sneakers & Footwear</option>
                    <option value="fashion">👔 Clothing & Apparel</option>
                    <option value="electronics">🎧 Tech & Gadgets</option>
                    <option value="accessories">⌚ Watches & Shades</option>
                    <option value="luxury">✨ Luxury Collection</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Discount / Deal Type *
                  </label>
                  <select
                    value={editCouponType}
                    onChange={(e) => {
                      const t = e.target.value;
                      setEditCouponType(t);
                      if (t === 'BOGO') {
                        setEditCouponDesc(`Buy 1 Get 1 Free on ${editCouponCategory === 'all' ? 'eligible items' : editCouponCategory}`);
                      } else if (t === 'B2G1') {
                        setEditCouponDesc(`Buy 2 Get 1 Free on ${editCouponCategory === 'all' ? 'eligible items' : editCouponCategory}`);
                      }
                    }}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: '700' }}
                  >
                    <option value="PERCENT">Percentage % Off</option>
                    <option value="FLAT">Flat ₹ Amount</option>
                    <option value="BOGO">🎁 Buy 1 Get 1 Free (BOGO)</option>
                    <option value="B2G1">🎉 Buy 2 Get 1 Free (B2G1)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    {editCouponType === 'BOGO' || editCouponType === 'B2G1' ? 'Free Item Discount (%)' : `Discount Value (${editCouponType === 'PERCENT' ? '%' : '₹'}) *`}
                  </label>
                  <input
                    type="number"
                    placeholder={editCouponType === 'PERCENT' ? '25' : (editCouponType === 'BOGO' ? '100' : '500')}
                    value={editCouponType === 'BOGO' || editCouponType === 'B2G1' ? '100' : editCouponValue}
                    disabled={editCouponType === 'BOGO' || editCouponType === 'B2G1'}
                    onChange={(e) => setEditCouponValue(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: '700', backgroundColor: (editCouponType === 'BOGO' || editCouponType === 'B2G1') ? '#f1f5f9' : '#ffffff' }}
                    required={editCouponType !== 'BOGO' && editCouponType !== 'B2G1'}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Min Order Value (₹)
                  </label>
                  <input
                    type="number"
                    placeholder="999"
                    value={editCouponMinOrder}
                    onChange={(e) => setEditCouponMinOrder(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Max Discount Cap (₹)
                  </label>
                  <input
                    type="number"
                    placeholder="Optional max limit"
                    value={editCouponMaxDisc}
                    onChange={(e) => setEditCouponMaxDisc(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Expiry Date 📅
                  </label>
                  <input
                    type="date"
                    value={editCouponExpiry}
                    onChange={(e) => setEditCouponExpiry(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Description / Offer Highlight
                </label>
                <input
                  type="text"
                  placeholder="e.g. Buy 1 Get 1 Free on all Beauty & Grooming items"
                  value={editCouponDesc}
                  onChange={(e) => setEditCouponDesc(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={() => setEditingCoupon(null)}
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
                  Save Coupon Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: ADD CATEGORY                                       */}
      {/* ========================================================= */}
      {showAddCategoryModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15,23,42,0.65)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1100,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            width: '540px',
            maxWidth: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '28px',
            boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
            position: 'relative'
          }}>
            <button
              onClick={() => setShowAddCategoryModal(false)}
              style={{ position: 'absolute', top: '18px', right: '18px', color: '#64748b', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: '#fce7f3',
                color: '#db2777',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Tag size={18} />
              </div>
              <h3 style={{ fontSize: '20px', fontWeight: '900', color: '#0f172a' }}>
                Create New Category
              </h3>
            </div>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '22px' }}>
              Add a new category taxonomy for multi-vendor product listings, seller assignments, and storefront navigation.
            </p>

            <form onSubmit={handleCreateCategorySubmit}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>
                  Category Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sports & Fitness, Luxury Watches, Home Kitchen"
                  value={newCategoryName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewCategoryName(val);
                    if (!newCategorySlug || newCategorySlug === newCategoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')) {
                      setNewCategorySlug(val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''));
                    }
                  }}
                  style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  required
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>
                  URL Slug / System Identifier *
                </label>
                <input
                  type="text"
                  placeholder="e.g. sports-fitness"
                  value={newCategorySlug}
                  onChange={(e) => setNewCategorySlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, ''))}
                  style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px', fontFamily: 'monospace' }}
                  required
                />
                <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '4px' }}>
                  Lowercase URL key used for storefront filters and API routing
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>
                    Default Commission Rate (%) *
                  </label>
                  <select
                    value={newCategoryCommission}
                    onChange={(e) => setNewCategoryCommission(e.target.value)}
                    style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#ffffff' }}
                  >
                    <option value="5">5% (Bulk / Low Margin)</option>
                    <option value="8">8% (Consumer Tech)</option>
                    <option value="10">10% (Marketplace Standard)</option>
                    <option value="12">12% (Premium Lifestyle)</option>
                    <option value="15">15% (Fashion & High Margin)</option>
                    <option value="18">18% (Luxury & Fine Goods)</option>
                    <option value="20">20% (Exclusive Designer)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>
                    Visual Icon Tag
                  </label>
                  <select
                    value={newCategoryIcon}
                    onChange={(e) => setNewCategoryIcon(e.target.value)}
                    style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#ffffff' }}
                  >
                    <option value="Tag">🏷️ Tag (General & Deals)</option>
                    <option value="Shirt">👕 Shirt (Fashion & Apparel)</option>
                    <option value="Smartphone">📱 Smartphone (Electronics)</option>
                    <option value="Footprints">👟 Footprints (Footwear)</option>
                    <option value="Watch">⌚ Watch (Accessories)</option>
                    <option value="Headphones">🎧 Headphones (Audio & Sound)</option>
                    <option value="Sparkle">✨ Sparkle (Beauty & Grooming)</option>
                    <option value="ShoppingBag">🛍️ ShoppingBag (Luggage & Bags)</option>
                    <option value="Package">📦 Package (General Merchandise)</option>
                    <option value="Layers">📑 Layers (Collections)</option>
                  </select>
                </div>
              </div>

              <div style={{
                backgroundColor: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: '10px',
                padding: '12px 16px',
                marginBottom: '22px',
                fontSize: '12px',
                color: '#1e40af',
                lineHeight: 1.5
              }}>
                💡 <strong>Instant Sync:</strong> Once created, this category will immediately appear across product listing modals, seller portals, and customer storefront navigation tabs.
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowAddCategoryModal(false)}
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
                  Create & Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: COMMISSION INTELLIGENCE & PERIOD OPTIMIZER         */}
      {/* ========================================================= */}
      {showCommissionIntelligenceModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15,23,42,0.7)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1200,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            width: '840px',
            maxWidth: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 25px 60px -15px rgba(0,0,0,0.3)',
            animation: 'fadeIn 0.2s ease-out'
          }}>
            {/* Modal Header */}
            <div style={{
              backgroundColor: '#0f172a',
              color: '#ffffff',
              padding: '20px 26px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid rgba(255,255,255,0.1)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(244, 63, 94, 0.2)',
                  color: '#fb7185',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Sparkles size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '900', letterSpacing: '-0.3px' }}>
                    Commission Intelligence & Period Revenue Optimizer
                  </h3>
                  <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                    Period Active: <strong>{periodType.toUpperCase()}</strong> ({periodType === 'monthly' ? selectedMonth : periodType === 'quarterly' ? selectedQuarter : periodType === 'yearly' ? selectedYear : 'All Time History'})
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCommissionIntelligenceModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: '6px',
                  borderRadius: '8px'
                }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Executive Period Summary Strip */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '12px'
              }}>
                <div style={{
                  backgroundColor: '#f8fafc',
                  padding: '14px 16px',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0'
                }}>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>Period Commission</div>
                  <div style={{ fontSize: '20px', fontWeight: '900', color: '#0f172a', marginTop: '4px' }}>
                    ₹{periodCommission.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                    Earned on {periodOrders.length} orders
                  </div>
                </div>

                <div style={{
                  backgroundColor: '#fff1f2',
                  padding: '14px 16px',
                  borderRadius: '12px',
                  border: '1px solid #fecdd3'
                }}>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: '#e11d48', textTransform: 'uppercase' }}>Suggested Commission</div>
                  <div style={{ fontSize: '20px', fontWeight: '900', color: '#e11d48', marginTop: '4px' }}>
                    ₹{Math.round(projectedSuggestedCommission).toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '11px', color: '#be123c', marginTop: '2px' }}>
                    Category-weighted target
                  </div>
                </div>

                <div style={{
                  backgroundColor: '#ecfdf5',
                  padding: '14px 16px',
                  borderRadius: '12px',
                  border: '1px solid #a7f3d0'
                }}>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: '#059669', textTransform: 'uppercase' }}>Projected Revenue Boost</div>
                  <div style={{ fontSize: '20px', fontWeight: '900', color: '#059669', marginTop: '4px' }}>
                    +₹{Math.round(potentialRevenueDelta).toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '11px', color: '#047857', fontWeight: '700', marginTop: '2px' }}>
                    {periodCommission > 0 ? `+${Math.round((potentialRevenueDelta / periodCommission) * 100)}% Potential Upside` : 'Optimal Baseline'}
                  </div>
                </div>

                <div style={{
                  backgroundColor: '#eff6ff',
                  padding: '14px 16px',
                  borderRadius: '12px',
                  border: '1px solid #bfdbfe'
                }}>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: '#2563eb', textTransform: 'uppercase' }}>Period GMV</div>
                  <div style={{ fontSize: '20px', fontWeight: '900', color: '#1e40af', marginTop: '4px' }}>
                    ₹{periodGmv.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '11px', color: '#3b82f6', marginTop: '2px' }}>
                    Multi-seller volume
                  </div>
                </div>
              </div>

              {/* Category Optimization Matrix */}
              <div style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                overflow: 'hidden'
              }}>
                <div style={{
                  padding: '14px 18px',
                  backgroundColor: '#f8fafc',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <BarChart3 size={16} style={{ color: '#2563eb' }} />
                    <span style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>
                      Category Commission Benchmark Matrix & Suggestions
                    </span>
                  </div>
                  <span style={{ fontSize: '11px', color: '#64748b' }}>
                    Based on Indian e-commerce marketplace benchmarks
                  </span>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#ffffff', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: '11px', textTransform: 'uppercase' }}>
                        <th style={{ padding: '12px 16px' }}>Category</th>
                        <th style={{ padding: '12px 16px' }}>Catalog Items</th>
                        <th style={{ padding: '12px 16px' }}>Market Benchmark</th>
                        <th style={{ padding: '12px 16px' }}>Suggested Rate</th>
                        <th style={{ padding: '12px 16px' }}>Strategic Rationale</th>
                        <th style={{ padding: '12px 16px', textAlign: 'right' }}>One-Click Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {categories.filter(c => c.slug !== 'all').map(cat => {
                        const count = products.filter(p => (p.category || '').toLowerCase() === (cat.slug || '').toLowerCase()).length;
                        const suggested = getSuggestedCommission(cat.slug);

                        return (
                          <tr key={cat.slug || cat._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '12px 16px', fontWeight: '800', color: '#0f172a' }}>
                              {cat.name}
                            </td>
                            <td style={{ padding: '12px 16px', color: '#64748b' }}>
                              {count} products
                            </td>
                            <td style={{ padding: '12px 16px', fontWeight: '700', color: '#475569' }}>
                              {suggested.benchmark}
                            </td>
                            <td style={{ padding: '12px 16px' }}>
                              <span style={{
                                fontWeight: '900',
                                color: '#ffffff',
                                backgroundColor: suggested.color,
                                padding: '3px 8px',
                                borderRadius: '5px'
                              }}>
                                {suggested.rate}%
                              </span>
                            </td>
                            <td style={{ padding: '12px 16px', color: '#64748b', maxWidth: '280px', lineHeight: '1.3' }}>
                              {suggested.rationale}
                            </td>
                            <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  // Update all sellers offering this category
                                  sellers.forEach(s => {
                                    handleUpdateSellerCommission(s.sellerId, suggested.rate);
                                  });
                                  showToast(`Applied ${suggested.rate}% suggested commission rate to ${cat.name} sellers!`, 'success');
                                }}
                                style={{
                                  backgroundColor: '#f1f5f9',
                                  color: '#0f172a',
                                  border: '1px solid #cbd5e1',
                                  padding: '5px 12px',
                                  borderRadius: '6px',
                                  fontSize: '11px',
                                  fontWeight: '800',
                                  cursor: 'pointer'
                                }}
                              >
                                Apply {suggested.rate}% Rate
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Registered Sellers Quick Commission Tuning */}
              <div style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                overflow: 'hidden'
              }}>
                <div style={{
                  padding: '14px 18px',
                  backgroundColor: '#f8fafc',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Store size={16} style={{ color: '#0891b2' }} />
                    <span style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>
                      Registered Sellers Commission Take-Rates
                    </span>
                  </div>
                  <span style={{ fontSize: '11px', color: '#64748b' }}>
                    Real-time adjustment applied immediately to new orders
                  </span>
                </div>

                <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {sellers.map(s => {
                    const currentRate = Number(s.commissionRate || 10);
                    return (
                      <div 
                        key={s.sellerId}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          backgroundColor: '#f8fafc',
                          padding: '12px 16px',
                          borderRadius: '10px',
                          border: '1px solid #e2e8f0',
                          flexWrap: 'wrap',
                          gap: '10px'
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>
                            {s.tradeName} <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '600' }}>({s.businessName || 'Merchant'})</span>
                          </div>
                          <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                            ID: <code>{s.sellerId}</code> • GSTIN: <strong>{s.gstin || '27AAAPL1234E1Z1'}</strong>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ fontSize: '12px', fontWeight: '700', color: '#475569' }}>Active Commission:</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <input
                              type="number"
                              min="0"
                              max="50"
                              value={currentRate}
                              onChange={(e) => handleUpdateSellerCommission(s.sellerId, e.target.value)}
                              style={{
                                width: '60px',
                                padding: '6px 8px',
                                borderRadius: '6px',
                                border: '1.5px solid #cbd5e1',
                                fontSize: '13px',
                                fontWeight: '800',
                                color: '#e11d48',
                                textAlign: 'center',
                                outline: 'none'
                              }}
                            />
                            <span style={{ fontWeight: '800', color: '#e11d48' }}>%</span>
                          </div>

                          <div style={{ display: 'flex', gap: '5px' }}>
                            {[10, 12, 15, 18].map(r => (
                              <button
                                key={r}
                                type="button"
                                onClick={() => handleUpdateSellerCommission(s.sellerId, r)}
                                style={{
                                  padding: '4px 8px',
                                  borderRadius: '5px',
                                  fontSize: '11px',
                                  fontWeight: '800',
                                  backgroundColor: currentRate === r ? '#0f172a' : '#ffffff',
                                  color: currentRate === r ? '#ffffff' : '#475569',
                                  border: '1px solid #cbd5e1',
                                  cursor: 'pointer'
                                }}
                              >
                                {r}%
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div style={{
              padding: '16px 26px',
              borderTop: '1px solid #e2e8f0',
              backgroundColor: '#f8fafc',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '10px'
            }}>
              <button
                type="button"
                onClick={() => setShowCommissionIntelligenceModal(false)}
                className="btn-primary"
                style={{ padding: '9px 24px', fontSize: '13px' }}
              >
                Done / Close Optimizer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: EDIT FULL SELLER DETAILS (EMAIL, KYC, BANK, COMM)  */}
      {/* ========================================================= */}
      {editingSellerModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15,23,42,0.7)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1300,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            width: '740px',
            maxWidth: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
            border: '1px solid #cbd5e1'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#f8fafc'
            }}>
              <div>
                <div style={{ fontSize: '11px', fontWeight: '800', color: '#d97706', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Merchant Partner Management
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0f172a', margin: '2px 0 0' }}>
                  Edit Seller Details: {editingSellerModal.tradeName}
                </h3>
                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                  Seller ID: <code>{editingSellerModal.sellerId}</code>
                </div>
              </div>
              <button
                onClick={() => setEditingSellerModal(null)}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#64748b'
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveSellerDetails} style={{ padding: '24px' }}>
              {/* Section 1: Business Identity */}
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ fontSize: '13px', fontWeight: '800', color: '#1e293b', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Store size={15} style={{ color: '#d97706' }} />
                  <span>Store & Legal Identity</span>
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                      Store / Trade Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editSellerForm.tradeName}
                      onChange={(e) => setEditSellerForm(prev => ({ ...prev, tradeName: e.target.value }))}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: '600' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                      Registered Business / Company Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editSellerForm.businessName}
                      onChange={(e) => setEditSellerForm(prev => ({ ...prev, businessName: e.target.value }))}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Contact & Email (with Admin protection) */}
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ fontSize: '13px', fontWeight: '800', color: '#1e293b', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>✉️</span>
                  <span>Contact & Communication</span>
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                      Partner Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={editSellerForm.email}
                      onChange={(e) => setEditSellerForm(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="seller@store.com"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    />
                    <div style={{ fontSize: '10px', color: '#64748b', marginTop: '3px' }}>
                      * Cannot use Super Admin email address.
                    </div>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                      Phone / Support Contact *
                    </label>
                    <input
                      type="text"
                      required
                      value={editSellerForm.phone}
                      onChange={(e) => setEditSellerForm(prev => ({ ...prev, phone: e.target.value }))}
                      placeholder="+91 98765 43210"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Tax & KYC */}
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ fontSize: '13px', fontWeight: '800', color: '#1e293b', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ShieldCheck size={15} style={{ color: '#059669' }} />
                  <span>GST & Tax Identification</span>
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                      GSTIN Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={editSellerForm.gstin}
                      onChange={(e) => setEditSellerForm(prev => ({ ...prev, gstin: e.target.value.toUpperCase() }))}
                      placeholder="27AAACR9921D1Z4"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontFamily: 'monospace' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                      PAN Card Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={editSellerForm.pan}
                      onChange={(e) => setEditSellerForm(prev => ({ ...prev, pan: e.target.value.toUpperCase() }))}
                      placeholder="AAACR9921D"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontFamily: 'monospace' }}
                    />
                  </div>
                </div>
              </div>

              {/* Section 4: Commission & Settlement Schedule */}
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ fontSize: '13px', fontWeight: '800', color: '#1e293b', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Percent size={15} style={{ color: '#2563eb' }} />
                  <span>Commission & Settlement Agreement</span>
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                      Admin Commission Cut (%) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      required
                      value={editSellerForm.commissionRate}
                      onChange={(e) => setEditSellerForm(prev => ({ ...prev, commissionRate: e.target.value }))}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: '700' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                      Settlement Frequency Period *
                    </label>
                    <select
                      value={editSellerForm.commissionCycle}
                      onChange={(e) => setEditSellerForm(prev => ({ ...prev, commissionCycle: e.target.value }))}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#ffffff', fontWeight: '600' }}
                    >
                      <option value="QUARTERLY">⚡ 3-Month (Quarterly Settlement)</option>
                      <option value="MONTHLY">📅 1-Month (Monthly Settlement)</option>
                      <option value="YEARLY">🗓️ 1-Year (Yearly Settlement)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 5: Payout Bank Account */}
              <div style={{
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                padding: '16px',
                border: '1px solid #e2e8f0',
                marginBottom: '20px'
              }}>
                <h4 style={{ fontSize: '13px', fontWeight: '800', color: '#1e293b', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CreditCard size={15} style={{ color: '#059669' }} />
                  <span>Beneficiary Bank Account Details</span>
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                      Bank Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editSellerForm.bankName}
                      onChange={(e) => setEditSellerForm(prev => ({ ...prev, bankName: e.target.value }))}
                      placeholder="e.g. HDFC Bank Ltd"
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                      Account Holder Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editSellerForm.holderName}
                      onChange={(e) => setEditSellerForm(prev => ({ ...prev, holderName: e.target.value }))}
                      placeholder="Account holder name"
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                      Account Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={editSellerForm.accountNumber}
                      onChange={(e) => setEditSellerForm(prev => ({ ...prev, accountNumber: e.target.value }))}
                      placeholder="918237461928"
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontFamily: 'monospace' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                      IFSC Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={editSellerForm.ifsc}
                      onChange={(e) => setEditSellerForm(prev => ({ ...prev, ifsc: e.target.value.toUpperCase() }))}
                      placeholder="HDFC0001824"
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontFamily: 'monospace' }}
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setEditingSellerModal(null)}
                  className="btn-secondary"
                  style={{ padding: '9px 18px', fontSize: '13px' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{
                    padding: '9px 24px',
                    fontSize: '13px',
                    background: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)'
                  }}
                >
                  Save Seller Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: CONFIGURE SELLER COMMISSION & SETTLEMENT CYCLE     */}
      {/* ========================================================= */}
      {cycleModalSeller && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15,23,42,0.7)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1300,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            width: '640px',
            maxWidth: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
            border: '1px solid #cbd5e1'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#f8fafc'
            }}>
              <div>
                <div style={{ fontSize: '11px', fontWeight: '800', color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Commission & Settlement Model
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0f172a', margin: '2px 0 0' }}>
                  Configure Cycle for {cycleModalSeller.tradeName}
                </h3>
              </div>
              <button
                onClick={() => setCycleModalSeller(null)}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#64748b'
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Form */}
            <div style={{ padding: '24px' }}>
              {/* Notice */}
              <div style={{
                backgroundColor: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: '10px',
                padding: '12px 16px',
                marginBottom: '20px',
                fontSize: '12px',
                color: '#1e40af',
                lineHeight: '1.5'
              }}>
                💡 <strong>Per-Seller Custom Periods:</strong> The system automatically calculates gross sales, admin commission cuts, and net transferable payouts according to each seller's assigned cycle (Monthly, 3-Month Quarterly, or Yearly).
              </div>

              {/* Commission Rate (%) */}
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                  Admin Platform Commission Rate (%)
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={cycleRateInput}
                    onChange={(e) => setCycleRateInput(e.target.value)}
                    style={{
                      width: '100px',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '16px',
                      fontWeight: '800',
                      color: '#0f172a'
                    }}
                  />
                  <span style={{ fontSize: '16px', fontWeight: '800', color: '#ff3e6c' }}>% Cut</span>
                  <div style={{ display: 'flex', gap: '6px', marginLeft: 'auto' }}>
                    {[8, 10, 12, 15, 18].map(r => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setCycleRateInput(r)}
                        style={{
                          padding: '5px 9px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: '800',
                          backgroundColor: Number(cycleRateInput) === r ? '#0f172a' : '#f1f5f9',
                          color: Number(cycleRateInput) === r ? '#ffffff' : '#475569',
                          border: '1px solid #cbd5e1',
                          cursor: 'pointer'
                        }}
                      >
                        {r}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Commission & Settlement Period Cycle */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#334155', marginBottom: '8px' }}>
                  Commission Calculation & Settlement Schedule Period
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                  {[
                    { id: 'QUARTERLY', label: '⚡ Quarterly (3 Months)', desc: 'Calculated every 3 months (Q1, Q2, Q3, Q4)' },
                    { id: 'MONTHLY', label: '📅 Monthly (1 Month)', desc: 'Calculated every calendar month' },
                    { id: 'YEARLY', label: '🗓️ Yearly (12 Months)', desc: 'Calculated annually per fiscal year' }
                  ].map(c => {
                    const isSelected = cyclePeriodInput === c.id;
                    return (
                      <div
                        key={c.id}
                        onClick={() => setCyclePeriodInput(c.id)}
                        style={{
                          padding: '14px',
                          borderRadius: '10px',
                          border: `2px solid ${isSelected ? '#2563eb' : '#e2e8f0'}`,
                          backgroundColor: isSelected ? '#eff6ff' : '#ffffff',
                          cursor: 'pointer',
                          transition: 'all 0.15s'
                        }}
                      >
                        <div style={{ fontSize: '13px', fontWeight: '800', color: isSelected ? '#1d4ed8' : '#0f172a' }}>
                          {c.label}
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px', lineHeight: '1.4' }}>
                          {c.desc}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bank Account Details for Payout Transfer */}
              <div style={{
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                padding: '16px',
                border: '1px solid #e2e8f0',
                marginBottom: '20px'
              }}>
                <div style={{ fontSize: '12px', fontWeight: '800', color: '#0f172a', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CreditCard size={15} style={{ color: '#2563eb' }} />
                  <span>Beneficiary Bank Account Details for Payout Transfers</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                      Bank Name
                    </label>
                    <input
                      type="text"
                      value={cycleBankName}
                      onChange={(e) => setCycleBankName(e.target.value)}
                      placeholder="e.g. HDFC Bank Ltd"
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                      Account Number
                    </label>
                    <input
                      type="text"
                      value={cycleBankAcc}
                      onChange={(e) => setCycleBankAcc(e.target.value)}
                      placeholder="e.g. 918237461928"
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', fontFamily: 'monospace' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                      IFSC Code
                    </label>
                    <input
                      type="text"
                      value={cycleBankIfsc}
                      onChange={(e) => setCycleBankIfsc(e.target.value.toUpperCase())}
                      placeholder="e.g. HDFC0001824"
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', fontFamily: 'monospace' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                      Beneficiary Account Holder
                    </label>
                    <input
                      type="text"
                      value={cycleBankHolder}
                      onChange={(e) => setCycleBankHolder(e.target.value)}
                      placeholder="e.g. Apex Retail Solutions LLP"
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setCycleModalSeller(null)}
                  className="btn-secondary"
                  style={{ padding: '9px 18px', fontSize: '13px' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await handleUpdateSellerCycle(cycleModalSeller.sellerId, {
                      commissionRate: Number(cycleRateInput),
                      commissionCycle: cyclePeriodInput,
                      settlementCycle: cyclePeriodInput,
                      cycleMonths: cyclePeriodInput === 'MONTHLY' ? 1 : cyclePeriodInput === 'YEARLY' ? 12 : 3,
                      bankDetails: {
                        bankName: cycleBankName,
                        accountNumber: cycleBankAcc,
                        ifsc: cycleBankIfsc,
                        holderName: cycleBankHolder
                      }
                    });
                    setCycleModalSeller(null);
                  }}
                  className="btn-primary"
                  style={{ padding: '9px 24px', fontSize: '13px' }}
                >
                  Save & Apply Cycle Agreement
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: EXECUTE PERIOD PAYOUT TRANSFER TO SELLER           */}
      {/* ========================================================= */}
      {payoutModalData && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15,23,42,0.7)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1300,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            width: '620px',
            maxWidth: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
            border: '1px solid #cbd5e1'
          }}>
            {/* Header */}
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#f8fafc'
            }}>
              <div>
                <div style={{ fontSize: '11px', fontWeight: '800', color: '#059669', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Payout Transfer Authorization
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0f172a', margin: '2px 0 0' }}>
                  Transfer Settlement to {payoutModalData.seller.tradeName}
                </h3>
              </div>
              <button
                onClick={() => setPayoutModalData(null)}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#64748b'
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '24px' }}>
              {/* Financial Calculation Breakdown Card */}
              <div style={{
                backgroundColor: '#f8fafc',
                borderRadius: '14px',
                border: '1px solid #e2e8f0',
                padding: '18px 20px',
                marginBottom: '18px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <span style={{ fontSize: '12px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>
                    Settlement Period Window:
                  </span>
                  <span style={{
                    padding: '3px 10px',
                    borderRadius: '6px',
                    backgroundColor: '#eff6ff',
                    color: '#1d4ed8',
                    fontWeight: '800',
                    fontSize: '12px'
                  }}>
                    {payoutModalData.financials.periodLabel}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '13px', paddingBottom: '14px', borderBottom: '1px solid #e2e8f0' }}>
                  <div>
                    <span style={{ color: '#64748b' }}>Period Gross Sales:</span>
                    <div style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a' }}>
                      ₹{payoutModalData.financials.periodGrossSales.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div>
                    <span style={{ color: '#64748b' }}>Admin Commission Cut ({payoutModalData.financials.commRate}%):</span>
                    <div style={{ fontSize: '16px', fontWeight: '800', color: '#ff3e6c' }}>
                      -₹{payoutModalData.financials.adminCommissionCut.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '14px' }}>
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: '800', color: '#059669', textTransform: 'uppercase' }}>
                      Net Payable to Seller:
                    </div>
                    <div style={{ fontSize: '26px', fontWeight: '900', color: '#059669' }}>
                      ₹{payoutModalData.financials.netSellerPayout.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <span style={{
                    padding: '4px 12px',
                    borderRadius: '999px',
                    fontSize: '11px',
                    fontWeight: '800',
                    backgroundColor: '#dcfce7',
                    color: '#15803d'
                  }}>
                    CALCULATED PER {payoutModalData.financials.cycleName.toUpperCase()}
                  </span>
                </div>
              </div>

              {/* Beneficiary Bank Account */}
              <div style={{
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                border: '1px solid #cbd5e1',
                padding: '14px 18px',
                marginBottom: '18px'
              }}>
                <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', marginBottom: '8px' }}>
                  Target Beneficiary Bank
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a' }}>
                      {payoutModalData.financials.bankDetails?.bankName || 'HDFC Bank Ltd'}
                    </div>
                    <div style={{ fontSize: '12px', color: '#475569', fontFamily: 'monospace', marginTop: '2px' }}>
                      A/C: {payoutModalData.financials.bankDetails?.accountNumber || '918237461928'} • IFSC: {payoutModalData.financials.bankDetails?.ifsc || 'HDFC0001824'}
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                      Holder: {payoutModalData.financials.bankDetails?.holderName || payoutModalData.seller.tradeName}
                    </div>
                  </div>
                  <span style={{ fontSize: '11px', padding: '3px 8px', borderRadius: '4px', backgroundColor: '#f1f5f9', fontWeight: '700', color: '#0f172a' }}>
                    IMPS / NEFT
                  </span>
                </div>
              </div>

              {/* Transaction Input */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#334155', marginBottom: '4px' }}>
                  Bank UTR / Transaction Reference ID *
                </label>
                <input
                  type="text"
                  value={payoutUtrInput}
                  onChange={(e) => setPayoutUtrInput(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontFamily: 'monospace' }}
                  required
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#334155', marginBottom: '4px' }}>
                  Settlement Memo / Notes
                </label>
                <input
                  type="text"
                  value={payoutNotesInput}
                  onChange={(e) => setPayoutNotesInput(e.target.value)}
                  placeholder="e.g. Q4 2026 payout transfer completed"
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
              </div>

              {/* Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setPayoutModalData(null)}
                  className="btn-secondary"
                  style={{ padding: '9px 18px', fontSize: '13px' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await handleTransferSellerPayout(payoutModalData.seller.sellerId, {
                      periodLabel: payoutModalData.financials.periodLabel,
                      periodType: payoutModalData.financials.periodType,
                      periodStart: payoutModalData.financials.startDate,
                      periodEnd: payoutModalData.financials.endDate,
                      grossSales: payoutModalData.financials.periodGrossSales,
                      commissionRate: payoutModalData.financials.commRate,
                      commissionCut: payoutModalData.financials.adminCommissionCut,
                      netPayout: payoutModalData.financials.netSellerPayout,
                      utrNumber: payoutUtrInput,
                      notes: payoutNotesInput
                    });
                    setPayoutModalData(null);
                  }}
                  className="btn-primary"
                  style={{
                    padding: '9px 24px',
                    fontSize: '13px',
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                  }}
                >
                  Confirm & Transfer ₹{payoutModalData.financials.netSellerPayout.toLocaleString('en-IN')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: SELLER SETTLEMENT HISTORY & STATEMENTS             */}
      {/* ========================================================= */}
      {historyModalSeller && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15,23,42,0.7)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1300,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            width: '780px',
            maxWidth: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
            border: '1px solid #cbd5e1'
          }}>
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#f8fafc'
            }}>
              <div>
                <div style={{ fontSize: '11px', fontWeight: '800', color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Settlement Ledger Statements
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0f172a', margin: '2px 0 0' }}>
                  Payout Statements for {historyModalSeller.tradeName}
                </h3>
              </div>
              <button
                onClick={() => setHistoryModalSeller(null)}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#64748b'
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '24px' }}>
              {(!historyModalSeller.settlementHistory || historyModalSeller.settlementHistory.length === 0) ? (
                <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748b' }}>
                  <History size={40} style={{ color: '#cbd5e1', margin: '0 auto 12px' }} />
                  <p style={{ fontWeight: '700' }}>No past settlement records found for this seller.</p>
                  <p style={{ fontSize: '12px', marginTop: '4px' }}>Execute a period payout transfer to record the first statement.</p>
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#64748b', fontSize: '11px', textTransform: 'uppercase' }}>
                        <th style={{ padding: '10px 14px' }}>Settlement ID & Period</th>
                        <th style={{ padding: '10px 12px' }}>Gross Sales</th>
                        <th style={{ padding: '10px 12px' }}>Commission Cut</th>
                        <th style={{ padding: '10px 12px' }}>Amount Transferred</th>
                        <th style={{ padding: '10px 12px' }}>Bank UTR / Ref</th>
                        <th style={{ padding: '10px 12px' }}>Status</th>
                        <th style={{ padding: '10px 14px', textAlign: 'right' }}>Voucher</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historyModalSeller.settlementHistory.map((h, idx) => (
                        <tr key={h.settlementId || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '12px 14px' }}>
                            <div style={{ fontWeight: '800', color: '#0f172a' }}>{h.periodLabel || 'Cycle Settlement'}</div>
                            <div style={{ fontSize: '10px', color: '#64748b', fontFamily: 'monospace' }}>{h.settlementId}</div>
                          </td>
                          <td style={{ padding: '12px 12px', fontWeight: '700' }}>
                            ₹{(h.grossSales || 0).toLocaleString('en-IN')}
                          </td>
                          <td style={{ padding: '12px 12px', color: '#ff3e6c', fontWeight: '700' }}>
                            -₹{(h.commissionCut || 0).toLocaleString('en-IN')} ({h.commissionRate || 10}%)
                          </td>
                          <td style={{ padding: '12px 12px', color: '#059669', fontWeight: '800', fontSize: '13px' }}>
                            ₹{(h.netPayout || 0).toLocaleString('en-IN')}
                          </td>
                          <td style={{ padding: '12px 12px', fontFamily: 'monospace', fontSize: '11px', color: '#475569' }}>
                            {h.utrNumber || 'N/A'}
                          </td>
                          <td style={{ padding: '12px 12px' }}>
                            <span style={{
                              padding: '2px 8px',
                              borderRadius: '5px',
                              fontSize: '10px',
                              fontWeight: '800',
                              backgroundColor: '#dcfce7',
                              color: '#15803d'
                            }}>
                              ✓ TRANSFERRED
                            </span>
                          </td>
                          <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                            <button
                              onClick={() => {
                                setSelectedVoucherForPrint({
                                  ...h,
                                  seller: historyModalSeller
                                });
                              }}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '4px 10px',
                                borderRadius: '6px',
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
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setHistoryModalSeller(null)}
                  className="btn-primary"
                  style={{ padding: '8px 20px', fontSize: '12px' }}
                >
                  Close History
                </button>
              </div>
            </div>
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

      {/* ========================================================= */}
      {/* MODAL: ADD / EDIT BANK & CARD OFFER                       */}
      {/* ========================================================= */}
      {showAddBankOfferModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '18px',
            width: '100%',
            maxWidth: '560px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            maxHeight: '90vh'
          }}>
            {/* Header */}
            <div style={{
              padding: '18px 24px',
              backgroundColor: '#0f172a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              color: '#ffffff'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  backgroundColor: '#0284c7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <CreditCard size={18} color="#ffffff" />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800' }}>
                    {editingBankOffer ? 'Edit Bank Card Offer' : 'Create Bank / Card Offer'}
                  </h3>
                  <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>
                    Configured offers will appear dynamically in Checkout carousel
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddBankOfferModal(false);
                  setEditingBankOffer(null);
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: '4px'
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!boaTitle.trim()) {
                  showToast('Please enter an offer title', 'error');
                  return;
                }
                const offerPayload = {
                  badge: boaBadge.trim() || 'BANK OFFER',
                  title: boaTitle.trim(),
                  description: boaDescription.trim(),
                  offerCode: boaOfferCode.trim(),
                  bankName: boaBankName.trim(),
                  cardType: boaCardType,
                  discountType: boaDiscountType,
                  discountValue: Number(boaDiscountValue) || 0,
                  maxCashback: Number(boaMaxCashback) || 0,
                  minOrder: Number(boaMinOrder) || 0,
                  startDate: boaStartDate,
                  startTime: boaStartTime,
                  endDate: boaEndDate,
                  endTime: boaEndTime
                };

                if (editingBankOffer) {
                  handleEditBankOffer(editingBankOffer.id, offerPayload);
                } else {
                  handleAddBankOffer(offerPayload);
                }

                setShowAddBankOfferModal(false);
                setEditingBankOffer(null);
              }}
              style={{
                padding: '20px 24px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px'
              }}
            >
              {/* Row 1: Bank Name & Badge */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#475569', marginBottom: '4px', textTransform: 'uppercase' }}>
                    Bank / Partner Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. HDFC Bank, ICICI, SBI, Axis"
                    value={boaBankName}
                    onChange={(e) => setBoaBankName(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#475569', marginBottom: '4px', textTransform: 'uppercase' }}>
                    Card Type / Mode *
                  </label>
                  <select
                    value={boaCardType}
                    onChange={(e) => setBoaCardType(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none' }}
                  >
                    <option value="CREDIT">Credit Card</option>
                    <option value="DEBIT">Debit Card</option>
                    <option value="CREDIT & DEBIT">Credit & Debit Card</option>
                    <option value="UPI">UPI Payment</option>
                    <option value="NETBANKING">Net Banking</option>
                  </select>
                </div>
              </div>

              {/* Row 2: Badge & Offer Code */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#475569', marginBottom: '4px', textTransform: 'uppercase' }}>
                    Offer Badge
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. BANK OFFER, 10% INSTANT, EMI OFFER"
                    value={boaBadge}
                    onChange={(e) => setBoaBadge(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#475569', marginBottom: '4px', textTransform: 'uppercase' }}>
                    Promo / Card Code (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. HDFC10, ICICICC"
                    value={boaOfferCode}
                    onChange={(e) => setBoaOfferCode(e.target.value.toUpperCase())}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none', fontWeight: '700' }}
                  />
                </div>
              </div>

              {/* Offer Title */}
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#475569', marginBottom: '4px', textTransform: 'uppercase' }}>
                  Offer Title / Headline *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 10% Instant Discount on HDFC Bank Credit Cards"
                  value={boaTitle}
                  onChange={(e) => setBoaTitle(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none' }}
                />
              </div>

              {/* Description */}
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#475569', marginBottom: '4px', textTransform: 'uppercase' }}>
                  Offer Terms / Short Description
                </label>
                <input
                  type="text"
                  placeholder="e.g. Min spend ₹2,000. Max discount up to ₹1,500. Valid on non-EMI transactions."
                  value={boaDescription}
                  onChange={(e) => setBoaDescription(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none' }}
                />
              </div>

              {/* Discount Type, Value, Max Cashback, Min Order */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '8px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '10px', fontWeight: '800', color: '#475569', marginBottom: '4px', textTransform: 'uppercase' }}>
                    Type
                  </label>
                  <select
                    value={boaDiscountType}
                    onChange={(e) => setBoaDiscountType(e.target.value)}
                    style={{ width: '100%', padding: '8px 6px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', outline: 'none' }}
                  >
                    <option value="PERCENT">% Off</option>
                    <option value="FLAT">Flat ₹</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '10px', fontWeight: '800', color: '#475569', marginBottom: '4px', textTransform: 'uppercase' }}>
                    Discount Val *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="10"
                    value={boaDiscountValue}
                    onChange={(e) => setBoaDiscountValue(e.target.value)}
                    style={{ width: '100%', padding: '8px 6px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', outline: 'none', fontWeight: '700' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '10px', fontWeight: '800', color: '#475569', marginBottom: '4px', textTransform: 'uppercase' }}>
                    Max Disc (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="1500"
                    value={boaMaxCashback}
                    onChange={(e) => setBoaMaxCashback(e.target.value)}
                    style={{ width: '100%', padding: '8px 6px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '10px', fontWeight: '800', color: '#475569', marginBottom: '4px', textTransform: 'uppercase' }}>
                    Min Order (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="999"
                    value={boaMinOrder}
                    onChange={(e) => setBoaMinOrder(e.target.value)}
                    style={{ width: '100%', padding: '8px 6px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', outline: 'none' }}
                  />
                </div>
              </div>

              {/* Start & End Dates with Times */}
              <div style={{ backgroundColor: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '11px', fontWeight: '800', color: '#0369a1', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  ⏳ Dynamic Offer Validity Window
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '10px', fontWeight: '800', color: '#64748b', marginBottom: '3px' }}>
                      START DATE & TIME
                    </label>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <input
                        type="date"
                        required
                        value={boaStartDate}
                        onChange={(e) => setBoaStartDate(e.target.value)}
                        style={{ flex: 1, padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                      />
                      <input
                        type="time"
                        value={boaStartTime}
                        onChange={(e) => setBoaStartTime(e.target.value)}
                        style={{ width: '80px', padding: '6px 6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                      />
                    </div>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '10px', fontWeight: '800', color: '#64748b', marginBottom: '3px' }}>
                      END DATE & TIME
                    </label>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <input
                        type="date"
                        required
                        value={boaEndDate}
                        onChange={(e) => setBoaEndDate(e.target.value)}
                        style={{ flex: 1, padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                      />
                      <input
                        type="time"
                        value={boaEndTime}
                        onChange={(e) => setBoaEndTime(e.target.value)}
                        style={{ width: '80px', padding: '6px 6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddBankOfferModal(false);
                    setEditingBankOffer(null);
                  }}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#f8fafc',
                    color: '#475569',
                    fontSize: '13px',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '9px 22px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: '800',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 4px 6px -1px rgba(2, 132, 199, 0.3)'
                  }}
                >
                  <Check size={16} />
                  {editingBankOffer ? 'Update Bank Offer' : 'Save & Publish Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
