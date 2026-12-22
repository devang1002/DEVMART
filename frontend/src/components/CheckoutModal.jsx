import React, { useState, useEffect } from 'react';
import { 
  X, 
  CheckCircle2, 
  MapPin, 
  Truck, 
  CreditCard, 
  ShieldCheck, 
  Package, 
  ArrowRight, 
  ShoppingBag, 
  Tag, 
  Percent, 
  AlertCircle, 
  ChevronLeft, 
  ChevronRight, 
  Trash2, 
  Heart, 
  Plus, 
  Minus,
  Sparkles,
  Info,
  Clock,
  ArrowLeft
} from 'lucide-react';
import { useEcom } from '../context/EcomContext';
import { getAuthHeaders } from '../utils/authHeaders';

export const CheckoutModal = ({ initialStep = 1 }) => {
  const { 
    activeModal, 
    setActiveModal, 
    cartItems, 
    removeFromCart,
    updateCartQty,
    getCartTotals, 
    placeOrder, 
    setTrackingOrder,
    openTrackingModal,
    setOrders,
    clearCart,
    showToast,
    refreshCatalog,
    deliveryCity,
    deliveryPincode,
    coupons,
    advertisements,
    bankOffers,
    appliedBankOffer,
    applyBankOffer,
    removeBankOffer,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    currentUser,
    addAddress,
    deleteAddress,
    toggleWishlist,
    products,
    setSelectedProduct
  } = useEcom();

  if (activeModal !== 'checkout' && activeModal !== 'cart') return null;

  // 1: BAG, 2: ADDRESS, 3: PAYMENT, 4: SUCCESS
  const [step, setStep] = useState(1);
  const [selectedItems, setSelectedItems] = useState(() => cartItems.map(i => i.cartItemId));
  const [activeOfferIndex, setActiveOfferIndex] = useState(0);
  const [offersTicker, setOffersTicker] = useState(Date.now());
  const [donationAmount, setDonationAmount] = useState(0);
  const [isVipAdded, setIsVipAdded] = useState(false);
  const [showCouponDrawer, setShowCouponDrawer] = useState(false);
  const [couponInput, setCouponInput] = useState('');

  // Add Address Form State
  const [showAddAddressForm, setShowAddAddressForm] = useState(false);
  const [newAddrName, setNewAddrName] = useState('');
  const [newAddrPhone, setNewAddrPhone] = useState('');
  const [newAddrStreet, setNewAddrStreet] = useState('');
  const [newAddrCity, setNewAddrCity] = useState(deliveryCity || 'Mumbai');
  const [newAddrPincode, setNewAddrPincode] = useState(deliveryPincode || '400001');
  const [newAddrType, setNewAddrType] = useState('HOME');
  const [newAddrIsDefault, setNewAddrIsDefault] = useState(false);

  // Always reset to step 1 (BAG) when modal is opened
  useEffect(() => {
    if (activeModal === 'cart' || activeModal === 'checkout') {
      setStep(1);
    }
  }, [activeModal]);

  // Robust Brand Resolver for Cart Items (Clinique, Nike, Levi's, etc.)
  const getItemBrand = (item) => {
    if (item.brand && item.brand.trim() && item.brand.toLowerCase() !== 'nexus brand') {
      return item.brand;
    }
    const matchedProd = products?.find(p => String(p.id || p._id) === String(item.productId || item.id || item._id));
    if (matchedProd?.brand && matchedProd.brand.toLowerCase() !== 'nexus brand') {
      return matchedProd.brand;
    }
    if (item.title) {
      const firstWord = item.title.trim().split(/\s+/)[0];
      if (firstWord && firstWord.length > 1) {
        return firstWord;
      }
    }
    return matchedProd?.brand || item.sellerName || 'Brand';
  };

  // Auto-slide bank offers every 3.5 seconds & tick clock to drop expired offers dynamically
  useEffect(() => {
    if (activeModal !== 'cart' && activeModal !== 'checkout') return;
    const interval = setInterval(() => {
      setOffersTicker(Date.now());
      setActiveOfferIndex(prev => prev + 1);
    }, 3500);
    return () => clearInterval(interval);
  }, [activeModal]);

  // Address State
  const defaultAddr = (currentUser?.addresses && currentUser.addresses.length > 0)
    ? (currentUser.addresses.find(a => a.isDefault) || currentUser.addresses[0])
    : null;

  const [customerName, setCustomerName] = useState(currentUser?.name || '');
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email || '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone || '');
  const [streetAddress, setStreetAddress] = useState(defaultAddr?.street || '');
  const [city, setCity] = useState(defaultAddr?.city || deliveryCity || '');
  const [pincode, setPincode] = useState(defaultAddr?.pincode || deliveryPincode || '');
  const [selectedAddrId, setSelectedAddrId] = useState(defaultAddr?.id || 'custom');

  const [paymentMethod, setPaymentMethod] = useState('RAZORPAY'); // 'RAZORPAY' or 'COD'
  const [placedOrderResult, setPlacedOrderResult] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [razorpayPaymentId, setRazorpayPaymentId] = useState(null);
  const [stockError, setStockError] = useState(null);

  // Keep selected item IDs synced
  useEffect(() => {
    setSelectedItems(cartItems.map(i => i.cartItemId));
  }, [cartItems.length]);

  // Sync user details
  useEffect(() => {
    if (currentUser) {
      setCustomerName(currentUser.name || '');
      setCustomerEmail(currentUser.email || '');
      setCustomerPhone(currentUser.phone || '');
      const addr = (currentUser.addresses && currentUser.addresses.length > 0)
        ? (currentUser.addresses.find(a => a.isDefault) || currentUser.addresses[0])
        : null;
      if (addr) {
        setStreetAddress(addr.street || '');
        setCity(addr.city || deliveryCity || '');
        setPincode(addr.pincode || deliveryPincode);
        setSelectedAddrId(addr.id);
      }
    }
  }, [currentUser]);

  // Selected items calculation (Dynamic deduction on unselect)
  const selectedCartItems = cartItems.filter(i => selectedItems.includes(i.cartItemId));
  const totals = getCartTotals(selectedCartItems);

  // Bank Offer Discount calculation
  const bankOfferDiscount = (() => {
    if (!appliedBankOffer) return 0;
    const orderSubtotal = totals.subtotal - (totals.bagDiscount || 0);
    if (appliedBankOffer.minOrder && orderSubtotal < appliedBankOffer.minOrder) return 0;
    
    let discount = 0;
    if (appliedBankOffer.discountType === 'PERCENT') {
      discount = Math.round((orderSubtotal * (Number(appliedBankOffer.discountValue) || 0)) / 100);
      if (appliedBankOffer.maxCashback && discount > appliedBankOffer.maxCashback) {
        discount = appliedBankOffer.maxCashback;
      }
    } else {
      discount = Number(appliedBankOffer.discountValue) || 0;
    }
    return Math.min(discount, orderSubtotal);
  })();

  const grandTotalWithAddons = totals.totalCount > 0 
    ? Math.max(0, totals.grandTotal - bankOfferDiscount + donationAmount + (isVipAdded ? 19 : 0)) 
    : 0;

  // Live stock-checked quantity handlers
  const handleIncreaseQty = (item) => {
    const prod = products.find(p => String(p.id || p._id) === String(item.productId));
    const currentQty = Number(item.quantity) || 1;
    let maxStock = prod ? (Number(prod.stock) || 10) : 10;
    if (prod?.sizes && typeof prod.sizes === 'object' && prod.sizes[item.size]) {
      maxStock = Number(prod.sizes[item.size]) || maxStock;
    }
    if (currentQty >= maxStock) {
      showToast(`Only ${maxStock} units available in stock for this item!`, 'error');
      return;
    }
    updateCartQty(item.cartItemId, currentQty + 1);
  };

  const handleDecreaseQty = (item) => {
    const currentQty = Number(item.quantity) || 1;
    if (currentQty <= 1) {
      removeFromCart(item.cartItemId);
    } else {
      updateCartQty(item.cartItemId, currentQty - 1);
    }
  };

  // Dynamically derive Available Offers ONLY from Admin Bank & Card Offers (Active & Date Validated)
  const dynamicOffers = (() => {
    const list = [];
    const now = new Date();

    if (Array.isArray(bankOffers) && bankOffers.length > 0) {
      bankOffers.filter(bo => {
        if (!bo.active) return false;
        try {
          const start = new Date(`${bo.startDate}T${bo.startTime || '00:00'}:00`);
          const end = new Date(`${bo.endDate}T${bo.endTime || '23:59'}:00`);
          // Show only currently active offers; once end date/time passes, it disappears immediately
          return now >= start && now <= end;
        } catch (e) {
          return false;
        }
      }).forEach(bo => {
        const discountText = bo.discountType === 'PERCENT'
          ? `${bo.discountValue}% OFF`
          : `₹${bo.discountValue} FLAT OFF`;
        list.push({
          id: bo.id,
          title: bo.title || `${bo.bankName} ${bo.cardType || ''} ${discountText}`,
          desc: bo.description || (bo.minOrder > 0 ? `Min order ₹${bo.minOrder}.${bo.maxCashback > 0 ? ` Max discount ₹${bo.maxCashback}.` : ''}` : 'Special bank card discount'),
          badge: bo.badge || bo.bankName || 'BANK OFFER',
          code: bo.offerCode || '',
          bankName: bo.bankName,
          cardType: bo.cardType,
          discountType: bo.discountType,
          discountValue: bo.discountValue,
          maxCashback: bo.maxCashback,
          minOrder: bo.minOrder,
          endDate: bo.endDate,
          endTime: bo.endTime,
          isBankOffer: true,
          rawOffer: bo
        });
      });
    }

    return list;
  })();

  // Stock pre-check
  const validateStockLive = async () => {
    try {
      const res = await fetch('/api/products/check-stock', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          items: cartItems.map(item => ({
            productId: item.productId || item.id || item._id,
            size: item.size,
            quantity: Number(item.quantity) || 1
          }))
        })
      });
      const data = await res.json();
      if (!data.success || !data.allInStock) {
        const issues = (data.items || []).filter(i => !i.inStock);
        const msg = issues.map(i => i.message).join('. ') || 'Some items in your cart are no longer available in requested quantities.';
        setStockError(msg);
        showToast(msg, 'error');
        await refreshCatalog();
        return false;
      }
      setStockError(null);
      return true;
    } catch (err) {
      return true;
    }
  };

  // Razorpay payment handler
  const handleRazorpayPayment = async () => {
    if (!window.Razorpay) {
      showToast('Razorpay gateway loading... Please try again in a second.', 'info');
      return;
    }

    setIsProcessing(true);
    setStockError(null);

    const isAvailable = await validateStockLive();
    if (!isAvailable) {
      setIsProcessing(false);
      return;
    }

    try {
      const res = await fetch('/api/payment/create-order', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          amount: grandTotalWithAddons,
          receipt: `nexus_rcpt_${Date.now()}`
        })
      });

      const orderData = await res.json();
      if (!orderData.success) {
        throw new Error(orderData.error || 'Failed to create payment order');
      }

      const keyId = orderData.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_T6AXC8OCFslaq5';

      const options = {
        key: keyId,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'NEXUS Marketplace',
        description: `Payment for ${totals.totalCount} items`,
        image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=120',
        order_id: orderData.orderId,
        prefill: {
          name: customerName,
          email: customerEmail,
          contact: customerPhone
        },
        theme: {
          color: '#ff3e6c'
        },
        handler: async function (response) {
          try {
            showToast('Verifying payment signature with Razorpay...', 'info');

            const orderPayload = {
              customer: {
                name: customerName,
                email: customerEmail,
                phone: customerPhone
              },
              shippingAddress: {
                street: streetAddress,
                city,
                state: 'Gujarat',
                pincode,
                country: 'India'
              },
              paymentMethod: appliedBankOffer ? `${appliedBankOffer.bankName} ${appliedBankOffer.cardType || 'Card'} (Razorpay)` : 'Razorpay',
              subtotal: totals.subtotal,
              discount: (totals.couponDiscount || 0) + (bankOfferDiscount || 0),
              bankOfferDiscount: bankOfferDiscount || 0,
              appliedBankOffer: appliedBankOffer ? {
                id: appliedBankOffer.id,
                bankName: appliedBankOffer.bankName,
                cardType: appliedBankOffer.cardType,
                discountValue: appliedBankOffer.discountValue,
                discountType: appliedBankOffer.discountType,
                title: appliedBankOffer.title,
                savings: bankOfferDiscount
              } : null,
              shippingFee: totals.shippingFee,
              tax: totals.estimatedTax,
              totalAmount: grandTotalWithAddons,
              items: cartItems.map(item => ({
                productId: item.productId || item.id || item._id || (item.cartItemId ? item.cartItemId.split('_')[0] : 'prod'),
                title: item.title,
                brand: getItemBrand(item),
                price: Number(item.price),
                quantity: Number(item.quantity) || 1,
                sellerId: item.sellerId || 'sel_apex',
                sellerName: item.sellerName || 'Apex Retail',
                size: item.size || 'Standard',
                color: item.color || 'Default',
                selectedVariant: item.size ? { size: item.size, color: item.color } : null,
                thumbnail: item.thumbnail || (item.images && item.images[0]) || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=120'
              }))
            };

            const verifyRes = await fetch('/api/payment/verify', {
              method: 'POST',
              headers: getAuthHeaders(),
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                orderPayload
              })
            });

            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              setRazorpayPaymentId(response.razorpay_payment_id);
              const finalized = verifyData.order || await placeOrder(orderPayload);
              if (verifyData.order) {
                setOrders(prev => [verifyData.order, ...prev]);
                clearCart();
                removeCoupon();
                removeBankOffer();
              }
              removeCoupon();
              removeBankOffer();
              await refreshCatalog();
              setPlacedOrderResult(finalized);
              setStep(4); // Success Screen
              showToast(`🎉 Payment of ₹${grandTotalWithAddons.toLocaleString('en-IN')} Verified!`, 'success');
            } else {
              alert('Payment Verification Failed: ' + verifyData.error);
            }
          } catch (verr) {
            setStockError(verr.message);
            alert('Verification Error: ' + verr.message);
          } finally {
            setIsProcessing(false);
          }
        },
        modal: {
          ondismiss: function () {
            setIsProcessing(false);
            showToast('Razorpay checkout window closed.', 'info');
          }
        }
      };

      const rzpInstance = new window.Razorpay(options);
      rzpInstance.on('payment.failed', function (response) {
        setIsProcessing(false);
        alert('Payment Failed: ' + response.error.description);
      });
      rzpInstance.open();

    } catch (err) {
      setStockError(err.message);
      showToast('Error opening Razorpay: ' + err.message, 'error');
      setIsProcessing(false);
    }
  };

  // Cash on Delivery Handler
  const handleCompleteOrder = async () => {
    if (paymentMethod === 'RAZORPAY') {
      return handleRazorpayPayment();
    }

    setIsProcessing(true);
    setStockError(null);

    const isAvailable = await validateStockLive();
    if (!isAvailable) {
      setIsProcessing(false);
      return;
    }

    const orderData = {
      customer: {
        name: customerName,
        email: customerEmail,
        phone: customerPhone
      },
      shippingAddress: {
        street: streetAddress,
        city,
        state: 'Gujarat',
        pincode,
        country: 'India'
      },
      paymentMethod: 'Cash on Delivery (COD)'
    };

    try {
      const res = await placeOrder(orderData);
      setIsProcessing(false);
      setPlacedOrderResult(res);
      setStep(4); // Success Screen
      removeCoupon();
    } catch (err) {
      setIsProcessing(false);
      setStockError(err.message);
      showToast(err.message, 'error');
    }
  };

  const handleOpenProduct = (productId) => {
    const prod = products.find(p => String(p.id || p._id) === String(productId));
    if (prod) {
      setSelectedProduct(prod);
      setActiveModal('pdp');
    }
  };

  return (
    <div 
      className="animate-fade-in"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: '#f5f5f6',
        zIndex: 2500,
        overflowY: 'auto',
        overflowX: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}
    >
      {/* 1. TOP MINIMALIST HEADER WITH STEPPER (Exact Myntra Style) */}
      <header style={{
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #eaeaec',
        padding: '14px 24px',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
      }}>
        <div className="checkout-header-inner" style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px'
        }}>
          {/* Logo & Back */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <button
              onClick={() => setActiveModal(null)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: 'none',
                border: 'none',
                color: '#282c3f',
                fontSize: '13px',
                fontWeight: '700',
                cursor: 'pointer',
                padding: '4px 8px',
                borderRadius: '6px'
              }}
            >
              <ArrowLeft size={16} />
              <span>Back to Store</span>
            </button>

            <span style={{ fontSize: '18px', fontWeight: '900', color: '#ff3e6c', letterSpacing: '1px' }}>
              NEXUS
            </span>
          </div>

          {/* Stepper Navigation: BAG ------- ADDRESS ------- PAYMENT */}
          {step < 4 && (
            <div className="checkout-stepper-nav" style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '12px',
              letterSpacing: '1.5px',
              fontWeight: '700',
              textTransform: 'uppercase'
            }}>
              {/* Step 1: BAG */}
              <span 
                onClick={() => cartItems.length > 0 && setStep(1)}
                style={{
                  color: step === 1 ? '#20bd99' : '#282c3f',
                  borderBottom: step === 1 ? '2px solid #20bd99' : 'none',
                  paddingBottom: '2px',
                  cursor: cartItems.length > 0 ? 'pointer' : 'default'
                }}
              >
                BAG
              </span>

              <span className="checkout-stepper-divider" style={{ color: '#d4d5d9', letterSpacing: '2px' }}>------------</span>

              {/* Step 2: ADDRESS */}
              <span 
                onClick={() => {
                  if (!currentUser) {
                    setActiveModal('auth');
                    return;
                  }
                  if (cartItems.length > 0) setStep(2);
                }}
                style={{
                  color: step === 2 ? '#20bd99' : '#94969f',
                  borderBottom: step === 2 ? '2px solid #20bd99' : 'none',
                  paddingBottom: '2px',
                  cursor: 'pointer'
                }}
              >
                ADDRESS
              </span>

              <span className="checkout-stepper-divider" style={{ color: '#d4d5d9', letterSpacing: '2px' }}>------------</span>

              {/* Step 3: PAYMENT */}
              <span 
                style={{
                  color: step === 3 ? '#20bd99' : '#94969f',
                  borderBottom: step === 3 ? '2px solid #20bd99' : 'none',
                  paddingBottom: '2px'
                }}
              >
                PAYMENT
              </span>
            </div>
          )}

          {/* 100% SECURE BADGE */}
          <div className="checkout-secure-badge" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#535766', fontSize: '12px', fontWeight: '700', letterSpacing: '0.5px' }}>
            <ShieldCheck size={24} style={{ color: '#20bd99' }} />
            <span>100% SECURE</span>
          </div>
        </div>
      </header>

      {/* 2. MAIN CONTAINER WITH BALANCED LEFT & RIGHT LAYOUT */}
      <main style={{ maxWidth: '1200px', width: '100%', margin: '0 auto', padding: '24px 20px 80px 20px', flex: 1, boxSizing: 'border-box' }}>
        
        {/* Realtime Concurrency Stock Alert Banner */}
        {stockError && (
          <div style={{
            backgroundColor: '#fef2f2',
            border: '1px solid #f87171',
            borderRadius: '6px',
            padding: '12px 18px',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            color: '#b91c1c',
            fontSize: '13px',
            fontWeight: '600'
          }}>
            <AlertCircle size={18} />
            <span>{stockError}</span>
          </div>
        )}

        {/* Empty Bag Screen */}
        {step < 4 && cartItems.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 20px', backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #eaeaec' }}>
            <ShoppingBag size={56} style={{ color: '#cbd5e1', margin: '0 auto 16px auto' }} />
            <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#282c3f', marginBottom: '8px' }}>
              Hey, your bag is empty!
            </h3>
            <p style={{ fontSize: '13px', color: '#94969f', maxWidth: '380px', margin: '0 auto 24px auto' }}>
              There is nothing in your bag. Let's add some items.
            </p>
            <button
              onClick={() => setActiveModal(null)}
              style={{
                backgroundColor: '#ff3e6c',
                color: '#ffffff',
                border: 'none',
                padding: '12px 32px',
                borderRadius: '4px',
                fontSize: '14px',
                fontWeight: '800',
                cursor: 'pointer'
              }}
            >
              ADD ITEMS FROM WISHLIST / CATALOG
            </button>
          </div>
        ) : (
          step < 4 && (
            <div className="checkout-main-grid" style={{
              display: 'flex',
              alignItems: 'flex-start',
              backgroundColor: '#ffffff',
              border: '1px solid #eaeaec',
              borderRadius: '8px',
              boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
              boxSizing: 'border-box'
            }}>
              
              {/* ========================================================================= */}
              {/* LEFT SIDE (Items, Address, Offers & Payment)                              */}
              {/* ========================================================================= */}
              <div className="checkout-left-col" style={{
                flex: '1 1 0%',
                minWidth: 0,
                padding: '24px 28px',
                borderRight: '1px solid #eaeaec',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                boxSizing: 'border-box'
              }}>

                {/* -------------------- STEP 1: BAG ITEMS -------------------- */}
                {step === 1 && (
                  <>
                    {/* 1. Deliver to Address Card */}
                    <div style={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #eaeaec',
                      borderRadius: '6px',
                      padding: '14px 18px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px'
                    }}>
                      <div>
                        <div style={{ fontSize: '13px', color: '#282c3f', lineHeight: 1.4 }}>
                          Deliver to: <strong>{customerName}, {pincode}</strong>
                        </div>
                        <div style={{ fontSize: '12px', color: '#686b78', marginTop: '2px' }}>
                          {streetAddress}, {city}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (!currentUser) {
                            setActiveModal('auth');
                            return;
                          }
                          setStep(2);
                        }}
                        style={{
                          border: '1px solid #ff3f6c',
                          backgroundColor: '#ffffff',
                          color: '#ff3f6c',
                          fontSize: '12px',
                          fontWeight: '800',
                          padding: '7px 16px',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        CHANGE ADDRESS
                      </button>
                    </div>

                    {/* Available Bank / Card Offers Banner (Matching Myntra UI: Icon, Counter, Card graphic, Arrows & Dots) */}
                    {dynamicOffers.length > 0 && (() => {
                      const curIdx = activeOfferIndex % dynamicOffers.length;
                      const currentOffer = dynamicOffers[curIdx] || dynamicOffers[0];
                      return (
                        <div style={{
                          backgroundColor: '#ffffff',
                          border: '1px solid #eaeaec',
                          borderRadius: '8px',
                          padding: '16px 20px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '14px'
                        }}>
                          {/* Top Header: Badge icon + Offers count */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{
                              width: '20px',
                              height: '20px',
                              borderRadius: '50%',
                              border: '1.5px dashed #282c3f',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '11px',
                              fontWeight: '900',
                              color: '#282c3f'
                            }}>
                              %
                            </div>
                            <span style={{ fontSize: '14px', fontWeight: '800', color: '#282c3f' }}>
                              Offers ({dynamicOffers.length})
                            </span>
                          </div>

                          {/* Card Offer Slider Row with Arrows */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            {/* Prev Arrow */}
                            <button
                              type="button"
                              onClick={() => setActiveOfferIndex(prev => (prev === 0 ? dynamicOffers.length - 1 : prev - 1))}
                              style={{
                                border: 'none',
                                background: 'transparent',
                                cursor: 'pointer',
                                color: '#282c3f',
                                padding: '6px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                              aria-label="Previous Offer"
                            >
                              <ChevronLeft size={22} strokeWidth={2.2} />
                            </button>

                            {/* Offer Card Container */}
                            {(() => {
                              const isSelected = appliedBankOffer && (appliedBankOffer.id === currentOffer.id || appliedBankOffer.offerCode === currentOffer.code);
                              return (
                                <div
                                  onClick={() => {
                                    if (isSelected) {
                                      removeBankOffer();
                                      showToast(`Removed offer "${currentOffer.title}"`, 'info');
                                    } else {
                                      applyBankOffer(currentOffer.rawOffer || currentOffer);
                                      showToast(`🎉 Applied ${currentOffer.badge} offer! Discount applied to total.`, 'success');
                                    }
                                  }}
                                  style={{
                                    flex: 1,
                                    border: isSelected ? '1.5px solid #059669' : '1px solid #f0f0f2',
                                    borderRadius: '6px',
                                    padding: '12px 18px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '14px',
                                    backgroundColor: isSelected ? '#f0fdf4' : '#ffffff',
                                    cursor: 'pointer',
                                    minHeight: '58px',
                                    transition: 'all 0.2s ease',
                                    boxShadow: isSelected ? '0 2px 8px rgba(5, 150, 105, 0.1)' : 'none'
                                  }}
                                >
                                  {/* Mini Credit Card Graphic */}
                                  <div style={{
                                    width: '42px',
                                    height: '28px',
                                    borderRadius: '4px',
                                    background: isSelected 
                                      ? 'linear-gradient(135deg, #065f46 0%, #047857 50%, #059669 100%)'
                                      : 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
                                    position: 'relative',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                    boxShadow: '0 2px 5px rgba(0,0,0,0.18)',
                                    border: isSelected ? '1px solid #34d399' : '1px solid #475569'
                                  }}>
                                    <div style={{
                                      position: 'absolute',
                                      top: '4px',
                                      left: '4px',
                                      width: '8px',
                                      height: '6px',
                                      backgroundColor: '#fbbf24',
                                      borderRadius: '1px'
                                    }} />
                                    <div style={{
                                      width: '100%',
                                      height: '2px',
                                      background: 'linear-gradient(90deg, #ec4899, #8b5cf6, #3b82f6)',
                                      position: 'absolute',
                                      bottom: '5px'
                                    }} />
                                  </div>

                                  {/* Title & Terms */}
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{
                                      fontSize: '14px',
                                      fontWeight: '800',
                                      color: isSelected ? '#065f46' : '#282c3f',
                                      lineHeight: '1.2'
                                    }}>
                                      {currentOffer.title}
                                    </div>
                                    <div style={{
                                      fontSize: '12px',
                                      color: isSelected ? '#047857' : '#686b78',
                                      marginTop: '3px',
                                      lineHeight: '1.2'
                                    }}>
                                      {currentOffer.desc}
                                    </div>
                                  </div>

                                  {/* Applied / Apply Action Badge */}
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    {isSelected ? (
                                      <span style={{
                                        fontSize: '11px',
                                        backgroundColor: '#059669',
                                        color: '#ffffff',
                                        fontWeight: '800',
                                        padding: '4px 10px',
                                        borderRadius: '4px',
                                        letterSpacing: '0.5px',
                                        whiteSpace: 'nowrap'
                                      }}>
                                        APPLIED ✓
                                      </span>
                                    ) : (
                                      <span style={{
                                        fontSize: '11px',
                                        color: '#ff3f6c',
                                        fontWeight: '800',
                                        letterSpacing: '0.5px',
                                        whiteSpace: 'nowrap'
                                      }}>
                                        APPLY OFFER
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })()}

                            {/* Next Arrow */}
                            <button
                              type="button"
                              onClick={() => setActiveOfferIndex(prev => (prev + 1) % dynamicOffers.length)}
                              style={{
                                border: 'none',
                                background: 'transparent',
                                cursor: 'pointer',
                                color: '#282c3f',
                                padding: '6px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                              aria-label="Next Offer"
                            >
                              <ChevronRight size={22} strokeWidth={2.2} />
                            </button>
                          </div>

                          {/* Pagination Dots (matching screenshot) */}
                          {dynamicOffers.length > 1 && (
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '5px',
                              marginTop: '2px'
                            }}>
                              {dynamicOffers.map((_, i) => (
                                <button
                                  key={i}
                                  type="button"
                                  onClick={() => setActiveOfferIndex(i)}
                                  style={{
                                    width: i === curIdx ? '6px' : '5px',
                                    height: i === curIdx ? '6px' : '5px',
                                    borderRadius: '50%',
                                    backgroundColor: i === curIdx ? '#71747e' : '#e0e0e3',
                                    border: 'none',
                                    padding: 0,
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease'
                                  }}
                                  aria-label={`Go to offer ${i + 1}`}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* 4. Selection Header */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '4px 2px',
                      fontSize: '13px',
                      fontWeight: '800',
                      color: '#282c3f'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <input 
                          type="checkbox" 
                          checked={cartItems.length > 0 && selectedItems.length === cartItems.length}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedItems(cartItems.map(i => i.cartItemId));
                            else setSelectedItems([]);
                          }}
                          style={{ accentColor: '#ff3f6c', width: '16px', height: '16px', cursor: 'pointer' }}
                        />
                        <span>{selectedItems.length}/{cartItems.length} ITEMS SELECTED</span>
                      </div>

                      <div style={{ display: 'flex', gap: '14px', fontSize: '12px', color: '#535766' }}>
                        <button
                          type="button"
                          onClick={() => {
                            if (selectedItems.length === 0) {
                              showToast('Please select items to remove', 'info');
                              return;
                            }
                            selectedItems.forEach(id => removeFromCart(id));
                            setSelectedItems([]);
                            showToast(`Removed selected items from bag`, 'info');
                          }}
                          style={{ background: 'none', border: 'none', color: '#535766', fontWeight: '800', cursor: 'pointer' }}
                        >
                          REMOVE
                        </button>
                        <span style={{ color: '#d4d5d9' }}>|</span>
                        <button
                          type="button"
                          onClick={() => {
                            if (selectedItems.length === 0) {
                              showToast('Please select items to move to wishlist', 'info');
                              return;
                            }
                            const itemsToMove = cartItems.filter(i => selectedItems.includes(i.cartItemId));
                            itemsToMove.forEach(i => {
                              toggleWishlist(i.productId);
                              removeFromCart(i.cartItemId);
                            });
                            setSelectedItems([]);
                            showToast(`Moved ${itemsToMove.length} items to wishlist ❤️`, 'success');
                          }}
                          style={{ background: 'none', border: 'none', color: '#535766', fontWeight: '800', cursor: 'pointer' }}
                        >
                          MOVE TO WISHLIST
                        </button>
                      </div>
                    </div>

                    {/* 5. Product Item Cards */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {cartItems.map((item) => {
                        const mrp = Number(item.mrp || (item.price * 1.6)).toFixed(0);
                        const diff = Math.max(0, mrp - item.price);

                        return (
                          <div
                            key={item.cartItemId}
                            style={{
                              backgroundColor: '#ffffff',
                              border: selectedItems.includes(item.cartItemId) ? '1px solid #cbd5e1' : '1px dashed #e2e8f0',
                              borderRadius: '6px',
                              padding: '14px',
                              position: 'relative',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '10px',
                              opacity: selectedItems.includes(item.cartItemId) ? 1 : 0.7
                            }}
                          >
                            <div style={{ display: 'flex', gap: '14px' }}>
                              {/* Left Checkbox */}
                              <input
                                type="checkbox"
                                checked={selectedItems.includes(item.cartItemId)}
                                onChange={(e) => {
                                  if (e.target.checked) setSelectedItems(prev => [...prev, item.cartItemId]);
                                  else setSelectedItems(prev => prev.filter(id => id !== item.cartItemId));
                                }}
                                style={{ accentColor: '#ff3f6c', width: '16px', height: '16px', marginTop: '4px', cursor: 'pointer' }}
                              />

                              {/* Product Image */}
                              <img
                                src={item.thumbnail}
                                alt={item.title}
                                onClick={() => handleOpenProduct(item.productId)}
                                style={{
                                  width: '100px',
                                  height: '130px',
                                  objectFit: 'cover',
                                  borderRadius: '4px',
                                  backgroundColor: '#f5f5f6',
                                  cursor: 'pointer'
                                }}
                              />

                              {/* Details */}
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: '14px', fontWeight: '800', color: '#282c3f', textTransform: 'capitalize' }}>
                                  {getItemBrand(item)}
                                </div>
                                
                                <div 
                                  onClick={() => handleOpenProduct(item.productId)}
                                  style={{ fontSize: '13px', color: '#535766', marginTop: '2px', cursor: 'pointer', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                                >
                                  {item.title}
                                </div>

                                <div style={{ fontSize: '11px', color: '#94969f', marginTop: '3px' }}>
                                  Sold by: {item.sellerName || 'Apex Retail Store'}
                                </div>

                                {/* Size and Qty Selectors */}
                                <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                                  <div style={{
                                    backgroundColor: '#f5f5f6',
                                    padding: '4px 8px',
                                    borderRadius: '4px',
                                    fontSize: '12px',
                                    fontWeight: '700',
                                    color: '#282c3f'
                                  }}>
                                    Size: {item.size || 'Standard'}
                                  </div>

                                  <div style={{
                                    backgroundColor: '#f5f5f6',
                                    padding: '2px 8px',
                                    borderRadius: '4px',
                                    fontSize: '12px',
                                    fontWeight: '700',
                                    color: '#282c3f',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px'
                                  }}>
                                    <span>Qty:</span>
                                    <button
                                      type="button"
                                      onClick={() => handleDecreaseQty(item)}
                                      style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '2px' }}
                                      title="Decrease quantity"
                                    >
                                      <Minus size={11} />
                                    </button>
                                    <span style={{ minWidth: '14px', textAlign: 'center' }}>{item.quantity}</span>
                                    <button
                                      type="button"
                                      onClick={() => handleIncreaseQty(item)}
                                      style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '2px' }}
                                      title="Increase quantity (checks stock)"
                                    >
                                      <Plus size={11} />
                                    </button>
                                  </div>
                                </div>

                                {/* Price Row */}
                                <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '10px' }}>
                                  <span style={{ fontSize: '14px', fontWeight: '800', color: '#282c3f' }}>
                                    ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                                  </span>
                                  {diff > 0 && (
                                    <>
                                      <span style={{ fontSize: '12px', color: '#94969f', textDecoration: 'line-through' }}>
                                        ₹{(mrp * item.quantity).toLocaleString('en-IN')}
                                      </span>
                                      <span style={{ fontSize: '12px', color: '#ff3f6c', fontWeight: '700' }}>
                                        ₹{(diff * item.quantity).toLocaleString('en-IN')} OFF ⓘ
                                      </span>
                                    </>
                                  )}
                                </div>

                                {/* Guarantee Badges */}
                                <div style={{ marginTop: '8px', fontSize: '11px', color: '#282c3f', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <CheckCircle2 size={12} style={{ color: '#282c3f' }} />
                                    <span><strong>7 days</strong> return available</span>
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <Truck size={12} style={{ color: '#20bd99' }} />
                                    <span>Delivery between <strong>3 - 5 Days</strong></span>
                                  </div>
                                </div>

                              </div>

                              {/* Remove X Button */}
                              <button
                                type="button"
                                onClick={() => removeFromCart(item.cartItemId)}
                                style={{
                                  position: 'absolute',
                                  top: '10px',
                                  right: '10px',
                                  background: 'none',
                                  border: 'none',
                                  color: '#282c3f',
                                  cursor: 'pointer',
                                  padding: '4px'
                                }}
                                title="Remove item"
                              >
                                <X size={15} />
                              </button>
                            </div>

                            {/* Per-Item Wishlist and Remove Row */}
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'flex-start',
                              gap: '16px',
                              paddingTop: '8px',
                              borderTop: '1px solid #f1f2f4',
                              fontSize: '12px',
                              fontWeight: '700',
                              color: '#535766'
                            }}>
                              <button
                                type="button"
                                onClick={() => {
                                  toggleWishlist(item.productId);
                                  removeFromCart(item.cartItemId);
                                  showToast('Moved to Wishlist ❤️', 'success');
                                }}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  color: '#535766',
                                  cursor: 'pointer',
                                  padding: 0,
                                  fontSize: '12px',
                                  fontWeight: '700'
                                }}
                              >
                                <Heart size={13} style={{ color: '#ff3f6c' }} />
                                <span>Move to Wishlist</span>
                              </button>

                              <span style={{ color: '#d4d5d9' }}>|</span>

                              <button
                                type="button"
                                onClick={() => removeFromCart(item.cartItemId)}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  color: '#535766',
                                  cursor: 'pointer',
                                  padding: 0,
                                  fontSize: '12px',
                                  fontWeight: '700'
                                }}
                              >
                                <Trash2 size={13} />
                                <span>Remove</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* -------------------- STEP 2: ADDRESS FORM -------------------- */}
                {/* -------------------- STEP 2: ADDRESS FORM & SAVED ADDRESSES -------------------- */}
                {step === 2 && (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#282c3f', margin: 0 }}>
                          Select Delivery Address
                        </h3>
                        <div style={{ fontSize: '12px', color: '#686b78', marginTop: '2px' }}>
                          Choose an address below or add a new one
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <button
                          type="button"
                          onClick={() => setShowAddAddressForm(prev => !prev)}
                          style={{
                            border: '1px solid #ff3f6c',
                            backgroundColor: showAddAddressForm ? '#ff3f6c' : '#ffffff',
                            color: showAddAddressForm ? '#ffffff' : '#ff3f6c',
                            fontSize: '12px',
                            fontWeight: '800',
                            padding: '6px 14px',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <Plus size={14} />
                          <span>{showAddAddressForm ? 'Cancel Add' : '+ ADD NEW ADDRESS'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          style={{ background: 'none', border: 'none', color: '#ff3f6c', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}
                        >
                          ← Back to Bag
                        </button>
                      </div>
                    </div>

                    {/* ADD NEW ADDRESS FORM (Expandable Card) */}
                    {showAddAddressForm && (
                      <div style={{
                        backgroundColor: '#fafbfc',
                        border: '2px dashed #ff3f6c',
                        borderRadius: '8px',
                        padding: '18px',
                        marginBottom: '20px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                          <span style={{ fontSize: '13px', fontWeight: '800', color: '#ff3f6c', textTransform: 'uppercase' }}>
                            Add New Delivery Address
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowAddAddressForm(false)}
                            style={{ background: 'none', border: 'none', color: '#686b78', cursor: 'pointer' }}
                          >
                            <X size={16} />
                          </button>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                          <div>
                            <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#535766', marginBottom: '4px' }}>Full Name *</label>
                            <input
                              type="text"
                              value={newAddrName}
                              onChange={(e) => setNewAddrName(e.target.value)}
                              placeholder="e.g. Rahul Sharma"
                              style={{ width: '100%', padding: '9px 12px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#535766', marginBottom: '4px' }}>10-Digit Mobile *</label>
                            <input
                              type="text"
                              maxLength={10}
                              value={newAddrPhone}
                              onChange={(e) => setNewAddrPhone(e.target.value)}
                              placeholder="e.g. 9876543210"
                              style={{ width: '100%', padding: '9px 12px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none' }}
                            />
                          </div>
                        </div>

                        <div style={{ marginBottom: '12px' }}>
                          <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#535766', marginBottom: '4px' }}>Address (Flat/House No, Building, Street, Area) *</label>
                          <input
                            type="text"
                            value={newAddrStreet}
                            onChange={(e) => setNewAddrStreet(e.target.value)}
                            placeholder="e.g. Flat 402, Shivalik Residency, Drive-In Road"
                            style={{ width: '100%', padding: '9px 12px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none' }}
                          />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                          <div>
                            <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#535766', marginBottom: '4px' }}>PIN Code (6-Digits) *</label>
                            <input
                              type="text"
                              maxLength={6}
                              value={newAddrPincode}
                              onChange={(e) => setNewAddrPincode(e.target.value)}
                              placeholder="e.g. 380054"
                              style={{ width: '100%', padding: '9px 12px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: '700', outline: 'none' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#535766', marginBottom: '4px' }}>City *</label>
                            <input
                              type="text"
                              value={newAddrCity}
                              onChange={(e) => setNewAddrCity(e.target.value)}
                              placeholder="e.g. Ahmedabad"
                              style={{ width: '100%', padding: '9px 12px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#535766', marginBottom: '4px' }}>State</label>
                            <input
                              type="text"
                              defaultValue="Gujarat"
                              readOnly
                              style={{ width: '100%', padding: '9px 12px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#f1f5f9', outline: 'none' }}
                            />
                          </div>
                        </div>

                        {/* Address Type & Default */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '11px', fontWeight: '700', color: '#535766' }}>Type:</span>
                            {['HOME', 'WORK', 'OTHER'].map(t => (
                              <button
                                key={t}
                                type="button"
                                onClick={() => setNewAddrType(t)}
                                style={{
                                  padding: '4px 10px',
                                  borderRadius: '20px',
                                  border: newAddrType === t ? '2px solid #ff3f6c' : '1px solid #cbd5e1',
                                  backgroundColor: newAddrType === t ? '#fff0f3' : '#ffffff',
                                  color: newAddrType === t ? '#ff3f6c' : '#475569',
                                  fontSize: '11px',
                                  fontWeight: '800',
                                  cursor: 'pointer'
                                }}
                              >
                                {t}
                              </button>
                            ))}
                          </div>

                          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#282c3f', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={newAddrIsDefault}
                              onChange={(e) => setNewAddrIsDefault(e.target.checked)}
                              style={{ accentColor: '#ff3f6c', width: '14px', height: '14px' }}
                            />
                            <span>Make this my default address</span>
                          </label>
                        </div>

                        {/* Save / Cancel buttons */}
                        <div style={{ display: 'flex', gap: '10px' }}>
                          <button
                            type="button"
                            onClick={() => {
                              if (!newAddrName.trim() || !newAddrPhone.trim() || !newAddrStreet.trim() || !newAddrCity.trim() || !newAddrPincode.trim()) {
                                showToast('Please fill all required address fields', 'error');
                                return;
                              }
                              if (newAddrPincode.trim().length !== 6) {
                                showToast('Please enter a valid 6-digit PIN code', 'error');
                                return;
                              }

                              const saved = addAddress({
                                name: newAddrName.trim(),
                                phone: newAddrPhone.trim(),
                                street: newAddrStreet.trim(),
                                city: newAddrCity.trim(),
                                state: 'Gujarat',
                                pincode: newAddrPincode.trim(),
                                type: newAddrType,
                                isDefault: newAddrIsDefault
                              });

                              if (saved) {
                                setSelectedAddrId(saved.id);
                                setCustomerName(saved.name);
                                setCustomerPhone(saved.phone);
                                setStreetAddress(saved.street);
                                setCity(saved.city);
                                setPincode(saved.pincode);
                                setShowAddAddressForm(false);
                                setNewAddrName('');
                                setNewAddrPhone('');
                                setNewAddrStreet('');
                              }
                            }}
                            style={{
                              backgroundColor: '#ff3f6c',
                              color: '#ffffff',
                              border: 'none',
                              padding: '9px 20px',
                              borderRadius: '4px',
                              fontSize: '12.5px',
                              fontWeight: '800',
                              cursor: 'pointer',
                              letterSpacing: '0.5px'
                            }}
                          >
                            SAVE ADDRESS
                          </button>

                          <button
                            type="button"
                            onClick={() => setShowAddAddressForm(false)}
                            style={{
                              backgroundColor: '#ffffff',
                              color: '#686b78',
                              border: '1px solid #cbd5e1',
                              padding: '9px 16px',
                              borderRadius: '4px',
                              fontSize: '12.5px',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            CANCEL
                          </button>
                        </div>
                      </div>
                    )}

                    {/* SAVED ADDRESSES LIST */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
                      {(() => {
                        const addressesToDisplay = (currentUser?.addresses && currentUser.addresses.length > 0)
                          ? currentUser.addresses
                          : [
                              {
                                id: 'addr_default_1',
                                name: customerName || 'Nexus Shopper',
                                phone: customerPhone || '+91 98765 00000',
                                street: streetAddress || '123 Market Street, Nariman Point',
                                city: city || 'Mumbai',
                                state: 'Gujarat',
                                pincode: pincode || '400021',
                                type: 'HOME',
                                isDefault: true
                              }
                            ];

                        return addressesToDisplay.map(addr => {
                          const isSelected = selectedAddrId === addr.id || (selectedAddrId === 'custom' && addr.isDefault);
                          return (
                            <div
                              key={addr.id}
                              onClick={() => {
                                setSelectedAddrId(addr.id);
                                setCustomerName(addr.name || currentUser?.name || '');
                                setCustomerPhone(addr.phone || currentUser?.phone || '');
                                setStreetAddress(addr.street || '');
                                setCity(addr.city || deliveryCity);
                                setPincode(addr.pincode || deliveryPincode);
                              }}
                              style={{
                                border: isSelected ? '2px solid #ff3f6c' : '1px solid #eaeaec',
                                borderRadius: '8px',
                                padding: '16px',
                                backgroundColor: isSelected ? '#fff0f3' : '#ffffff',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                position: 'relative'
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '6px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <input
                                    type="radio"
                                    name="selectedDeliveryAddress"
                                    checked={isSelected}
                                    onChange={() => {}}
                                    style={{ accentColor: '#ff3f6c', width: '16px', height: '16px', cursor: 'pointer' }}
                                  />
                                  <span style={{
                                    fontSize: '11px',
                                    fontWeight: '900',
                                    padding: '2px 8px',
                                    borderRadius: '4px',
                                    backgroundColor: isSelected ? '#ff3f6c' : '#f1f5f9',
                                    color: isSelected ? '#ffffff' : '#475569',
                                    letterSpacing: '0.5px'
                                  }}>
                                    {addr.type || 'HOME'}
                                  </span>
                                  {addr.isDefault && (
                                    <span style={{ fontSize: '11px', color: '#16a34a', fontWeight: '800', backgroundColor: '#ecfdf5', padding: '2px 6px', borderRadius: '4px' }}>
                                      Default
                                    </span>
                                  )}
                                </div>

                                {currentUser?.addresses && currentUser.addresses.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      deleteAddress(addr.id);
                                    }}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      color: '#94a3b8',
                                      fontSize: '11px',
                                      fontWeight: '700',
                                      cursor: 'pointer',
                                      padding: '2px 6px'
                                    }}
                                    title="Delete address"
                                  >
                                    Remove 🗑️
                                  </button>
                                )}
                              </div>

                              <div style={{ marginLeft: '24px' }}>
                                <div style={{ fontSize: '14px', fontWeight: '800', color: '#282c3f' }}>
                                  {addr.name}
                                </div>
                                <div style={{ fontSize: '12.5px', color: '#535766', marginTop: '3px', lineHeight: 1.4 }}>
                                  {addr.street}, {addr.city} - <strong>{addr.pincode}</strong>
                                </div>
                                <div style={{ fontSize: '12px', color: '#282c3f', marginTop: '5px', fontWeight: '600' }}>
                                  📞 Mobile: {addr.phone}
                                </div>

                                {isSelected && (
                                  <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{
                                      backgroundColor: '#ff3f6c',
                                      color: '#ffffff',
                                      fontSize: '11px',
                                      fontWeight: '800',
                                      padding: '4px 10px',
                                      borderRadius: '4px'
                                    }}>
                                      DELIVERING HERE ✓
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>

                    {/* Editable active fields preview */}
                    <div style={{ borderTop: '1px solid #eaeaec', paddingTop: '16px' }}>
                      <div style={{ fontSize: '13px', fontWeight: '800', color: '#282c3f', marginBottom: '14px' }}>
                        Selected Address Details
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#535766', marginBottom: '4px' }}>Recipient Name *</label>
                          <input
                            type="text"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            placeholder="Name"
                            style={{ width: '100%', padding: '9px 12px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#535766', marginBottom: '4px' }}>Mobile Number *</label>
                          <input
                            type="text"
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value)}
                            placeholder="10-digit mobile"
                            style={{ width: '100%', padding: '9px 12px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none' }}
                          />
                        </div>
                      </div>

                      <div style={{ marginBottom: '12px' }}>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#535766', marginBottom: '4px' }}>Address (House No, Building, Street) *</label>
                        <input
                          type="text"
                          value={streetAddress}
                          onChange={(e) => setStreetAddress(e.target.value)}
                          placeholder="House No., Building, Street"
                          style={{ width: '100%', padding: '9px 12px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none' }}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#535766', marginBottom: '4px' }}>PIN Code *</label>
                          <input
                            type="text"
                            maxLength={6}
                            value={pincode}
                            onChange={(e) => setPincode(e.target.value)}
                            style={{ width: '100%', padding: '9px 12px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: '700', outline: 'none' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#535766', marginBottom: '4px' }}>City *</label>
                          <input
                            type="text"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            style={{ width: '100%', padding: '9px 12px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#535766', marginBottom: '4px' }}>State</label>
                          <input
                            type="text"
                            defaultValue="Gujarat"
                            readOnly
                            style={{ width: '100%', padding: '9px 12px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#f8fafc', outline: 'none' }}
                          />
                        </div>
                      </div>

                    </div>
                  </div>
                )}

                {/* -------------------- STEP 3: PAYMENT METHOD -------------------- */}
                {step === 3 && (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                      <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#282c3f', margin: 0 }}>
                        Choose Payment Mode
                      </h3>
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        style={{ background: 'none', border: 'none', color: '#ff3f6c', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}
                      >
                        ← Change Address
                      </button>
                    </div>

                    {/* Applied Bank Offer Callout in Payment Step */}
                    {appliedBankOffer && (
                      <div style={{
                        backgroundColor: '#f0fdf4',
                        border: '1px solid #86efac',
                        borderRadius: '8px',
                        padding: '12px 16px',
                        marginBottom: '16px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{
                            width: '32px',
                            height: '22px',
                            borderRadius: '3px',
                            background: 'linear-gradient(135deg, #065f46 0%, #059669 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#ffffff',
                            fontSize: '9px',
                            fontWeight: '900'
                          }}>
                            CARD
                          </div>
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: '800', color: '#065f46' }}>
                              {appliedBankOffer.title || `${appliedBankOffer.bankName} ${appliedBankOffer.cardType} Offer`}
                            </div>
                            <div style={{ fontSize: '11.5px', color: '#047857' }}>
                              Instant discount of <strong>₹{bankOfferDiscount.toLocaleString('en-IN')}</strong> applied! Card payment required.
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            removeBankOffer();
                            showToast('Bank offer removed', 'info');
                          }}
                          style={{
                            border: '1px solid #f87171',
                            backgroundColor: '#ffffff',
                            color: '#ef4444',
                            fontSize: '11px',
                            fontWeight: '800',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            cursor: 'pointer'
                          }}
                        >
                          REMOVE
                        </button>
                      </div>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
                      {/* Razorpay (Credit/Debit Cards & Online) */}
                      <div
                        onClick={() => setPaymentMethod('RAZORPAY')}
                        style={{
                          padding: '16px',
                          borderRadius: '6px',
                          border: paymentMethod === 'RAZORPAY' ? '2px solid #059669' : '1px solid #eaeaec',
                          backgroundColor: paymentMethod === 'RAZORPAY' ? '#f0fdf4' : '#ffffff',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ backgroundColor: '#0c2340', color: '#38bdf8', padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: '900' }}>
                              ONLINE CARDS
                            </span>
                            <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#282c3f' }}>
                              Credit / Debit Card & Online Gateway
                            </span>
                          </div>
                          {appliedBankOffer ? (
                            <span style={{ backgroundColor: '#dcfce7', color: '#15803d', fontSize: '10px', fontWeight: '900', padding: '3px 8px', borderRadius: '4px' }}>
                              OFFER ELIGIBLE ✓
                            </span>
                          ) : (
                            <span style={{ backgroundColor: '#ecfdf5', color: '#059669', fontSize: '10px', fontWeight: '800', padding: '2px 6px', borderRadius: '4px' }}>
                              FASTEST
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '11.5px', color: '#686b78', marginTop: '4px' }}>
                          {appliedBankOffer
                            ? `Pay via ${appliedBankOffer.bankName} ${appliedBankOffer.cardType || 'Card'} to avail ₹${bankOfferDiscount} discount.`
                            : 'Instant confirmation via Credit/Debit Cards, UPI, NetBanking & Wallets.'}
                        </div>
                      </div>

                      {/* Cash on Delivery (Disabled if Bank Offer Selected) */}
                      <div
                        onClick={() => {
                          if (appliedBankOffer) {
                            showToast(`COD is not available with Bank Card Offers. Please use Online Card Payment to save ₹${bankOfferDiscount}!`, 'info');
                            return;
                          }
                          setPaymentMethod('COD');
                        }}
                        style={{
                          padding: '16px',
                          borderRadius: '6px',
                          border: paymentMethod === 'COD' ? '2px solid #ff3f6c' : '1px solid #eaeaec',
                          backgroundColor: appliedBankOffer ? '#f8fafc' : (paymentMethod === 'COD' ? '#fff0f3' : '#ffffff'),
                          cursor: appliedBankOffer ? 'not-allowed' : 'pointer',
                          opacity: appliedBankOffer ? 0.6 : 1,
                          position: 'relative'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: '13.5px', fontWeight: '800', color: appliedBankOffer ? '#94a3b8' : '#282c3f' }}>
                            Cash on Delivery (Cash / UPI on Delivery)
                          </span>
                          {appliedBankOffer ? (
                            <span style={{ fontSize: '10px', color: '#ef4444', fontWeight: '800', backgroundColor: '#fee2e2', padding: '2px 6px', borderRadius: '4px' }}>
                              NOT ELIGIBLE WITH CARD OFFER
                            </span>
                          ) : (
                            <span style={{ fontSize: '10px', color: '#ff3f6c', fontWeight: '700' }}>
                              Pay at Doorstep
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '11.5px', color: appliedBankOffer ? '#94a3b8' : '#686b78', marginTop: '4px' }}>
                          {appliedBankOffer 
                            ? 'Bank Card offers require online card verification and cannot be redeemed on Cash on Delivery.'
                            : 'Pay with physical cash or courier UPI QR upon delivery at your doorstep.'}
                        </div>
                      </div>
                    </div>

                    {/* Dispatch Breakdown */}
                    <div style={{ backgroundColor: '#f9f9fa', border: '1px solid #eaeaec', borderRadius: '6px', padding: '12px 14px' }}>
                      <div style={{ fontSize: '11px', fontWeight: '800', color: '#282c3f', marginBottom: '6px' }}>
                        Dispatch Across Verified Sellers ({totals.sellerPackages.length} Packages):
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {totals.sellerPackages.map((pkg, i) => (
                          <div key={pkg.sellerId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: '#535766' }}>
                            <span>Package #{i + 1}: {pkg.sellerName} ({pkg.items.length} items)</span>
                            <strong>₹{pkg.subtotal.toLocaleString('en-IN')}</strong>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                )}

              </div>

              {/* ========================================================================= */}
              {/* RIGHT SIDE (Sticky Sidebar with exact Myntra styling)                    */}
              {/* ========================================================================= */}
              <div className="checkout-right-col" style={{
                width: '380px',
                minWidth: '380px',
                flexShrink: 0,
                padding: '24px 28px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                backgroundColor: '#ffffff',
                boxSizing: 'border-box'
              }}>
                
                {/* 1. Coupons Block */}
                <div>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: '#535766', textTransform: 'uppercase', marginBottom: '10px' }}>
                    COUPONS
                  </div>

                  {appliedCoupon ? (
                    <div style={{
                      backgroundColor: '#ecfdf5',
                      border: '1px solid #a7f3d0',
                      borderRadius: '6px',
                      padding: '12px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <CheckCircle2 size={18} style={{ color: '#059669' }} />
                        <div>
                          <div style={{ fontSize: '12.5px', fontWeight: '800', color: '#065f46' }}>
                            Code "{appliedCoupon.code}" Applied!
                          </div>
                          <div style={{ fontSize: '11.5px', color: '#047857', marginTop: '2px' }}>
                            You saved ₹{(totals.couponDiscount || 0).toLocaleString('en-IN')}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={() => setShowCouponDrawer(true)}
                          style={{
                            border: '1px solid #059669',
                            backgroundColor: '#ffffff',
                            color: '#059669',
                            fontSize: '11px',
                            fontWeight: '800',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            cursor: 'pointer'
                          }}
                        >
                          CHANGE
                        </button>
                        <button
                          type="button"
                          onClick={removeCoupon}
                          style={{
                            border: '1px solid #f87171',
                            backgroundColor: '#ffffff',
                            color: '#ef4444',
                            fontSize: '11px',
                            fontWeight: '800',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            cursor: 'pointer'
                          }}
                        >
                          REMOVE
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: '#fafafa',
                      padding: '12px 14px',
                      borderRadius: '6px',
                      border: '1px dashed #cbd5e1'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: '700', color: '#282c3f' }}>
                        <Tag size={16} style={{ color: '#ff3f6c' }} />
                        <span>Apply Coupons</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowCouponDrawer(true)}
                        style={{
                          border: '1px solid #ff3f6c',
                          backgroundColor: '#ffffff',
                          color: '#ff3f6c',
                          fontSize: '12px',
                          fontWeight: '800',
                          padding: '6px 16px',
                          borderRadius: '4px',
                          cursor: 'pointer'
                        }}
                      >
                        APPLY
                      </button>
                    </div>
                  )}
                </div>

                <div style={{ height: '1px', backgroundColor: '#eaeaec' }} />

                {/* 2. Social Work Donation */}
                <div>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: '#535766', textTransform: 'uppercase', marginBottom: '6px' }}>
                    SUPPORT TRANSFORMATIVE SOCIAL WORK IN INDIA
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: '700', color: '#282c3f', cursor: 'pointer' }}>
                    <input 
                      type="checkbox" 
                      checked={donationAmount > 0}
                      onChange={(e) => setDonationAmount(e.target.checked ? 10 : 0)}
                      style={{ accentColor: '#ff3f6c', width: '14px', height: '14px' }}
                    />
                    <span>Donate and make a difference</span>
                  </label>

                  <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                    {[10, 20, 50, 100].map(amt => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setDonationAmount(amt)}
                        style={{
                          flex: 1,
                          padding: '5px 0',
                          borderRadius: '999px',
                          border: donationAmount === amt ? '2px solid #ff3f6c' : '1px solid #d4d5d9',
                          backgroundColor: donationAmount === amt ? '#fff0f3' : '#ffffff',
                          color: donationAmount === amt ? '#ff3f6c' : '#282c3f',
                          fontSize: '11px',
                          fontWeight: '800',
                          cursor: 'pointer'
                        }}
                      >
                        ₹{amt}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ height: '1px', backgroundColor: '#eaeaec' }} />

                {/* 3. Price Details Breakdown */}
                <div>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: '#535766', textTransform: 'uppercase', marginBottom: '12px' }}>
                    PRICE DETAILS ({totals.totalCount} {totals.totalCount === 1 ? 'Item' : 'Items'})
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12.5px', color: '#282c3f' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Total MRP</span>
                      <span>₹{totals.totalMrp.toLocaleString('en-IN')}</span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#03a685' }}>
                      <span>Discount on MRP</span>
                      <span>- ₹{totals.bagDiscount.toLocaleString('en-IN')}</span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Coupon Discount</span>
                      {totals.couponDiscount > 0 ? (
                        <span style={{ color: '#03a685', fontWeight: '700' }}>- ₹{totals.couponDiscount.toLocaleString('en-IN')}</span>
                      ) : (
                        <span 
                          onClick={() => setShowCouponDrawer(true)} 
                          style={{ color: '#ff3f6c', fontWeight: '700', cursor: 'pointer' }}
                        >
                          Apply Coupon
                        </span>
                      )}
                    </div>

                    {/* Bank Card Offer Discount Line Item */}
                    {appliedBankOffer && bankOfferDiscount > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669', fontWeight: '700' }}>
                        <span>Bank Offer ({appliedBankOffer.badge || appliedBankOffer.bankName})</span>
                        <span>- ₹{bankOfferDiscount.toLocaleString('en-IN')}</span>
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Delivery / Platform Fee</span>
                      <span>
                        {totals.shippingFee === 0 
                          ? <span style={{ color: '#03a685', fontWeight: '700' }}>FREE</span> 
                          : `₹${totals.shippingFee}`}
                      </span>
                    </div>

                    {donationAmount > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Social Donation</span>
                        <span>₹{donationAmount}</span>
                      </div>
                    )}

                    {isVipAdded && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#b45309' }}>
                        <span>VIP Pass Upgrade</span>
                        <span>₹19</span>
                      </div>
                    )}

                    <div style={{ height: '1px', backgroundColor: '#eaeaec', margin: '4px 0' }} />

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', fontWeight: '900', color: '#282c3f' }}>
                      <span>Total Amount</span>
                      <span>₹{grandTotalWithAddons.toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  <div style={{ fontSize: '10.5px', color: '#686b78', marginTop: '12px', lineHeight: 1.4 }}>
                    By placing the order, you agree to Nexus Marketplace's <strong>Terms of Use</strong> and <strong>Privacy Policy</strong>.
                  </div>

                  {/* Contextual Action Button based on Step */}
                  {step === 1 && (
                    <button
                      type="button"
                      disabled={selectedItems.length === 0}
                      onClick={() => {
                        if (selectedItems.length === 0) {
                          showToast('Please select at least 1 item to proceed', 'error');
                          return;
                        }
                        if (!currentUser) {
                          showToast('Please sign in to proceed to address & payment', 'info');
                          setActiveModal('auth');
                          return;
                        }
                        setStep(2);
                      }}
                      style={{
                        width: '100%',
                        backgroundColor: selectedItems.length === 0 ? '#cbd5e1' : '#ff3f6c',
                        color: '#ffffff',
                        border: 'none',
                        padding: '13px 0',
                        borderRadius: '4px',
                        fontSize: '13.5px',
                        fontWeight: '800',
                        letterSpacing: '1px',
                        textTransform: 'uppercase',
                        cursor: selectedItems.length === 0 ? 'not-allowed' : 'pointer',
                        marginTop: '14px',
                        boxShadow: selectedItems.length === 0 ? 'none' : '0 4px 12px rgba(255, 63, 108, 0.25)'
                      }}
                    >
                      {selectedItems.length === 0 ? 'SELECT ITEMS TO PROCEED' : 'PLACE ORDER'}
                    </button>
                  )}

                  {step === 2 && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (!customerName.trim() || !customerPhone.trim() || !streetAddress.trim() || !city.trim() || !pincode.trim()) {
                          showToast('Please fill all delivery address fields', 'error');
                          return;
                        }
                        if (pincode.trim().length !== 6) {
                          showToast('Please enter a valid 6-digit PIN code', 'error');
                          return;
                        }
                        const valid = await validateStockLive();
                        if (valid) setStep(3);
                      }}
                      style={{
                        width: '100%',
                        backgroundColor: '#ff3f6c',
                        color: '#ffffff',
                        border: 'none',
                        padding: '13px 0',
                        borderRadius: '4px',
                        fontSize: '13.5px',
                        fontWeight: '800',
                        letterSpacing: '1px',
                        textTransform: 'uppercase',
                        cursor: 'pointer',
                        marginTop: '14px',
                        boxShadow: '0 4px 12px rgba(255, 63, 108, 0.25)'
                      }}
                    >
                      CONTINUE TO PAYMENT
                    </button>
                  )}

                  {step === 3 && (
                    paymentMethod === 'RAZORPAY' ? (
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={handleCompleteOrder}
                        style={{
                          width: '100%',
                          backgroundColor: '#ff3f6c',
                          color: '#ffffff',
                          border: 'none',
                          padding: '13px 0',
                          borderRadius: '4px',
                          fontSize: '13.5px',
                          fontWeight: '800',
                          letterSpacing: '1px',
                          textTransform: 'uppercase',
                          cursor: isProcessing ? 'not-allowed' : 'pointer',
                          marginTop: '14px',
                          boxShadow: '0 4px 12px rgba(255, 63, 108, 0.25)'
                        }}
                      >
                        {isProcessing ? 'OPENING GATEWAY...' : `PAY ₹${grandTotalWithAddons.toLocaleString('en-IN')} VIA RAZORPAY`}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={handleCompleteOrder}
                        style={{
                          width: '100%',
                          backgroundColor: '#ff3f6c',
                          color: '#ffffff',
                          border: 'none',
                          padding: '13px 0',
                          borderRadius: '4px',
                          fontSize: '13.5px',
                          fontWeight: '800',
                          letterSpacing: '1px',
                          textTransform: 'uppercase',
                          cursor: isProcessing ? 'not-allowed' : 'pointer',
                          marginTop: '14px',
                          boxShadow: '0 4px 12px rgba(255, 63, 108, 0.25)'
                        }}
                      >
                        {isProcessing ? 'CONFIRMING...' : 'CONFIRM CASH ON DELIVERY'}
                      </button>
                    )
                  )}

                </div>

              </div>

            </div>
          )
        )}

        {/* ========================================================================= */}
        {/* STEP 4: SUCCESS SCREEN                                                   */}
        {/* ========================================================================= */}
        {step === 4 && placedOrderResult && (
          <div style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'center', backgroundColor: '#ffffff', border: '1px solid #eaeaec', borderRadius: '8px', padding: '36px 28px', boxShadow: '0 4px 16px rgba(0,0,0,0.05)' }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: '#ecfdf5',
              color: '#10b981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px auto'
            }}>
              <CheckCircle2 size={38} />
            </div>

            <h2 style={{ fontSize: '22px', fontWeight: '900', color: '#282c3f', marginBottom: '6px' }}>
              Order Placed Successfully!
            </h2>

            <p style={{ fontSize: '13.5px', color: '#686b78', marginBottom: '22px' }}>
              Your order <strong>#{placedOrderResult.orderNumber}</strong> is confirmed and being prepared for shipment across {placedOrderResult.sellerOrders?.length || 1} verified sellers.
            </p>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => {
                  removeCoupon();
                  setActiveModal('orders');
                }}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #d4d5d9',
                  padding: '11px 22px',
                  borderRadius: '4px',
                  fontSize: '13px',
                  fontWeight: '800',
                  color: '#282c3f',
                  cursor: 'pointer'
                }}
              >
                View My Orders
              </button>

              <button
                type="button"
                onClick={() => {
                  removeCoupon();
                  if (openTrackingModal) openTrackingModal(placedOrderResult);
                  else {
                    setTrackingOrder(placedOrderResult);
                    setActiveModal('tracking');
                  }
                }}
                style={{
                  backgroundColor: '#ff3e6c',
                  border: 'none',
                  padding: '11px 24px',
                  borderRadius: '4px',
                  fontSize: '13px',
                  fontWeight: '800',
                  color: '#ffffff',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(255,63,108,0.25)'
                }}
              >
                Track Live Order ↗
              </button>
            </div>
          </div>
        )}

      </main>

      {/* ========================================================================= */}
      {/* MYNTRA DEDICATED APPLY COUPON MODAL DRAWER                                */}
      {/* ========================================================================= */}
      {showCouponDrawer && (
        <div 
          className="animate-fade-in"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.65)',
            zIndex: 3000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCouponDrawer(false);
          }}
        >
          <div 
            className="animate-scale-in"
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              maxWidth: '460px',
              width: '100%',
              maxHeight: '85vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              overflow: 'hidden'
            }}
          >
            {/* Header */}
            <div style={{
              padding: '18px 20px',
              borderBottom: '1px solid #eaeaec',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#ffffff'
            }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: '900', color: '#282c3f', margin: 0 }}>
                  Apply Coupon
                </h3>
                <div style={{ fontSize: '11.5px', color: '#686b78', marginTop: '2px' }}>
                  Eligible Bag Total: <strong>₹{totals.subtotal.toLocaleString('en-IN')}</strong>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCouponDrawer(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#535766',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '18px' }}>
              
              {/* Promo Code Input Box */}
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#535766', textTransform: 'uppercase', marginBottom: '6px' }}>
                  ENTER COUPON CODE
                </label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    placeholder="e.g. NEXUS200, FESTIVE300"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && couponInput.trim()) {
                        applyCoupon(couponInput, totals.subtotal);
                        setCouponInput('');
                      }
                    }}
                    style={{
                      flex: 1,
                      padding: '10px 14px',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      fontSize: '13px',
                      fontWeight: '800',
                      letterSpacing: '1px',
                      textTransform: 'uppercase',
                      outline: 'none'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (couponInput.trim()) {
                        applyCoupon(couponInput, totals.subtotal);
                        setCouponInput('');
                      } else {
                        showToast('Please enter a coupon code', 'error');
                      }
                    }}
                    style={{
                      backgroundColor: '#ff3f6c',
                      color: '#ffffff',
                      border: 'none',
                      padding: '10px 20px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: '800',
                      letterSpacing: '0.5px',
                      textTransform: 'uppercase',
                      cursor: 'pointer'
                    }}
                  >
                    CHECK
                  </button>
                </div>
              </div>

              {/* Active / Applied Coupon Banner if any */}
              {appliedCoupon && (
                <div style={{
                  backgroundColor: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  borderRadius: '8px',
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <CheckCircle2 size={20} style={{ color: '#059669' }} />
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: '900', color: '#065f46' }}>
                        "{appliedCoupon.code}" Applied!
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#047857' }}>
                        Maximum Savings: <strong>₹{(totals.couponDiscount || 0).toLocaleString('en-IN')}</strong>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      removeCoupon();
                      showToast('Coupon removed', 'info');
                    }}
                    style={{
                      border: '1px solid #f87171',
                      backgroundColor: '#ffffff',
                      color: '#ef4444',
                      fontSize: '11px',
                      fontWeight: '800',
                      padding: '5px 10px',
                      borderRadius: '4px',
                      cursor: 'pointer'
                    }}
                  >
                    REMOVE
                  </button>
                </div>
              )}

              {/* Available Coupons Section */}
              <div>
                <div style={{ fontSize: '11.5px', fontWeight: '900', color: '#282c3f', textTransform: 'uppercase', marginBottom: '12px', letterSpacing: '0.5px' }}>
                  AVAILABLE OFFERS & COUPONS
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {(() => {
                    // Combine loaded coupons with guaranteed high-value coupons
                    const allCoupons = [
                      ...(coupons && coupons.length > 0 ? coupons : []),
                      { code: 'NEXUS200', title: 'Flat ₹200 OFF', type: 'FLAT', value: 200, minOrder: 499, description: 'Save ₹200 on orders above ₹499' },
                      { code: 'FESTIVE300', title: 'Flat ₹300 OFF', type: 'FLAT', value: 300, minOrder: 999, description: 'Special Festive Bonanza on orders above ₹999' },
                      { code: 'EXTRA15', title: '15% Instant Discount', type: 'PERCENT', value: 15, maxDiscount: 500, minOrder: 599, description: '15% instant discount up to ₹500 on min order ₹599' },
                      { code: 'WELCOME100', title: 'Flat ₹100 Welcome Offer', type: 'FLAT', value: 100, minOrder: 299, description: 'Flat ₹100 discount on your order above ₹299' },
                      { code: 'FREESHIP', title: 'Free Doorstep Delivery', type: 'FLAT', value: 99, minOrder: 199, description: 'Get 100% Free doorstep delivery on any order above ₹199' }
                    ];

                    // Deduplicate by code
                    const uniqueCoupons = Array.from(new Map(allCoupons.map(c => [c.code, c])).values());

                    return uniqueCoupons.map((c) => {
                      const isCurrentApplied = appliedCoupon && appliedCoupon.code === c.code;
                      const minOrder = Number(c.minOrder || c.minCartValue) || 0;
                      const isEligible = totals.subtotal >= minOrder;
                      const shortfall = Math.max(0, minOrder - totals.subtotal);

                      let expectedSavings = 0;
                      if (c.code === 'FREESHIP') {
                        expectedSavings = totals.shippingFee || 99;
                      } else if (c.type === 'PERCENT') {
                        const raw = Math.round((totals.subtotal * (Number(c.value) || 15)) / 100);
                        expectedSavings = c.maxDiscount ? Math.min(raw, c.maxDiscount) : raw;
                      } else {
                        expectedSavings = Math.min(Number(c.value) || 100, totals.subtotal);
                      }

                      return (
                        <div
                          key={c.code}
                          style={{
                            border: isCurrentApplied 
                              ? '2px solid #10b981' 
                              : (isEligible ? '1px solid #d4d5d9' : '1px dashed #e2e8f0'),
                            borderRadius: '8px',
                            padding: '14px 16px',
                            backgroundColor: isCurrentApplied ? '#f0fdf4' : (isEligible ? '#ffffff' : '#fafafa'),
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                            position: 'relative'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
                            <div>
                              {/* Voucher Tag Pill */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                                <span style={{
                                  backgroundColor: '#fff0f3',
                                  color: '#ff3f6c',
                                  border: '1px dashed #ff3f6c',
                                  padding: '3px 8px',
                                  borderRadius: '4px',
                                  fontSize: '11px',
                                  fontWeight: '900',
                                  letterSpacing: '0.8px'
                                }}>
                                  {c.code}
                                </span>
                                <span style={{ fontSize: '13px', fontWeight: '900', color: '#282c3f' }}>
                                  {c.type === 'PERCENT' ? `${c.value}% OFF` : `Save ₹${c.value}`}
                                </span>
                              </div>

                              <div style={{ fontSize: '12px', color: '#535766', lineHeight: 1.4 }}>
                                {c.description || `Applicable on min order of ₹${minOrder.toLocaleString('en-IN')}`}
                              </div>
                            </div>

                            {/* Action Button */}
                            <div>
                              {isCurrentApplied ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    removeCoupon();
                                    showToast('Coupon removed', 'info');
                                  }}
                                  style={{
                                    border: '1px solid #f87171',
                                    backgroundColor: '#ffffff',
                                    color: '#ef4444',
                                    padding: '6px 14px',
                                    borderRadius: '4px',
                                    fontSize: '11.5px',
                                    fontWeight: '800',
                                    cursor: 'pointer'
                                  }}
                                >
                                  REMOVE
                                </button>
                              ) : isEligible ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const ok = await applyCoupon(c.code, totals.subtotal);
                                    if (ok) {
                                      setShowCouponDrawer(false);
                                    }
                                  }}
                                  style={{
                                    backgroundColor: '#ffffff',
                                    border: '1px solid #ff3f6c',
                                    color: '#ff3f6c',
                                    padding: '6px 16px',
                                    borderRadius: '4px',
                                    fontSize: '11.5px',
                                    fontWeight: '800',
                                    cursor: 'pointer'
                                  }}
                                >
                                  APPLY
                                </button>
                              ) : (
                                <span style={{
                                  fontSize: '11px',
                                  fontWeight: '800',
                                  color: '#94a3b8',
                                  padding: '6px 10px',
                                  backgroundColor: '#f1f5f9',
                                  borderRadius: '4px'
                                }}>
                                  LOCKED
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Eligibility Indicator */}
                          <div style={{
                            paddingTop: '8px',
                            borderTop: '1px solid #f1f5f9',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            fontSize: '11px'
                          }}>
                            {isEligible ? (
                              <span style={{ color: '#059669', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                ✓ Eligible • Save ₹{expectedSavings.toLocaleString('en-IN')} on this order
                              </span>
                            ) : (
                              <span style={{ color: '#d97706', fontWeight: '700' }}>
                                ⚠️ Add items worth ₹{shortfall.toLocaleString('en-IN')} more to unlock
                              </span>
                            )}

                            <span style={{ color: '#94a3b8', fontSize: '10.5px' }}>
                              Min spend: ₹{minOrder.toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>

            </div>

            {/* Footer */}
            <div style={{
              padding: '14px 20px',
              borderTop: '1px solid #eaeaec',
              backgroundColor: '#fafafa',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div>
                <span style={{ fontSize: '11px', color: '#686b78', textTransform: 'uppercase', fontWeight: '700' }}>
                  Maximum Savings
                </span>
                <div style={{ fontSize: '15px', fontWeight: '900', color: totals.couponDiscount > 0 ? '#059669' : '#282c3f' }}>
                  {totals.couponDiscount > 0 ? `₹${totals.couponDiscount.toLocaleString('en-IN')} SAVED` : 'Select a coupon above'}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCouponDrawer(false)}
                style={{
                  backgroundColor: '#ff3f6c',
                  color: '#ffffff',
                  border: 'none',
                  padding: '10px 24px',
                  borderRadius: '4px',
                  fontSize: '12.5px',
                  fontWeight: '800',
                  letterSpacing: '0.5px',
                  cursor: 'pointer'
                }}
              >
                DONE
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
