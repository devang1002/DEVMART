import React, { useState } from 'react';
import { 
  X, 
  Tag, 
  Copy, 
  CheckCircle2, 
  Percent, 
  Sparkles, 
  Clock, 
  ShoppingBag, 
  Check, 
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { useEcom } from '../../context/EcomContext';

export const CouponsModal = () => {
  const { 
    activeModal, 
    setActiveModal, 
    coupons = [], 
    appliedCoupon, 
    applyCoupon, 
    removeCoupon, 
    showToast 
  } = useEcom();

  const [inputCode, setInputCode] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [copiedCode, setCopiedCode] = useState(null);

  if (activeModal !== 'coupons') return null;

  const defaultCoupons = [
    {
      id: 'c1',
      code: 'NEXUSFEST',
      type: 'FLAT',
      value: 500,
      minOrder: 1999,
      description: 'Flat ₹500 OFF on all flagship electronics, audio & sneakers orders above ₹1,999',
      category: 'FESTIVE_SPECIAL',
      expiryDate: '2026-11-30',
      isActive: true
    },
    {
      id: 'c2',
      code: 'FESTIVE20',
      type: 'PERCENT',
      value: 20,
      maxDiscount: 1500,
      minOrder: 999,
      description: 'Extra 20% instant discount across verified multi-vendor apparel & headphones',
      category: 'MARKETPLACE_EXCLUSIVE',
      expiryDate: '2026-11-15',
      isActive: true
    },
    {
      id: 'c3',
      code: 'FREESHIP',
      type: 'FREE_SHIPPING',
      value: 99,
      minOrder: 499,
      description: 'Free Express Delhivery shipping on all orders above ₹499',
      category: 'LOGISTICS_BENEFIT',
      expiryDate: '2026-12-31',
      isActive: true
    },
    {
      id: 'c4',
      code: 'BIGDEAL',
      type: 'PERCENT',
      value: 15,
      maxDiscount: 800,
      minOrder: 799,
      description: 'Instant 15% OFF for new and returning shoppers on entire cart value',
      category: 'GENERAL',
      expiryDate: '2026-12-31',
      isActive: true
    },
    {
      id: 'c5',
      code: 'TEST10',
      type: 'FLAT',
      value: 10,
      minOrder: 50,
      description: 'Instant ₹10 discount voucher on any checkout',
      category: 'QUICK_OFFER',
      expiryDate: '2026-12-31',
      isActive: true
    }
  ];

  const activeCouponList = (coupons && coupons.length > 0) ? coupons : defaultCoupons;

  const handleApply = async (code) => {
    setIsValidating(true);
    try {
      const res = await applyCoupon(code);
      if (res) {
        showToast(`Coupon "${code}" applied to your shopping bag!`, 'success');
      }
    } finally {
      setIsValidating(false);
    }
  };

  const handleManualApply = (e) => {
    e.preventDefault();
    if (!inputCode.trim()) {
      showToast('Please enter a voucher promo code', 'error');
      return;
    }
    handleApply(inputCode.trim().toUpperCase());
  };

  const handleCopy = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    showToast(`Coupon code "${code}" copied to clipboard!`, 'info');
    setTimeout(() => setCopiedCode(null), 2500);
  };

  return (
    <div 
      onClick={() => setActiveModal(null)}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.75)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1100,
        padding: '20px'
      }}
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="animate-fade-in"
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '24px',
          width: '780px',
          maxWidth: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 25px 60px -15px rgba(0,0,0,0.3)',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative'
        }}
      >
        {/* Header */}
        <div style={{
          padding: '24px 30px',
          borderBottom: '1px solid #e2e8f0',
          backgroundColor: '#0f172a',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              backgroundColor: '#ff3e6c',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff'
            }}>
              <Tag size={24} />
            </div>
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: '800', margin: 0, letterSpacing: '-0.3px' }}>
                Marketplace Coupons & Promo Deals
              </h2>
              <p style={{ fontSize: '12px', color: '#94a3b8', margin: '3px 0 0 0' }}>
                Instant cashback, flat discounts & free express delivery vouchers
              </p>
            </div>
          </div>

          <button
            onClick={() => setActiveModal(null)}
            style={{
              backgroundColor: 'rgba(255,255,255,0.1)',
              border: 'none',
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              cursor: 'pointer'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Voucher Apply Search Input */}
        <div style={{ padding: '20px 30px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
          <form onSubmit={handleManualApply} style={{ display: 'flex', gap: '10px' }}>
            <input
              type="text"
              placeholder="Enter coupon code (e.g. NEXUSFEST, FESTIVE20)..."
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.toUpperCase())}
              style={{
                flex: 1,
                padding: '11px 16px',
                borderRadius: '10px',
                border: '1.5px solid #cbd5e1',
                fontSize: '13.5px',
                fontWeight: '700',
                letterSpacing: '1px',
                outline: 'none',
                backgroundColor: '#ffffff'
              }}
            />
            <button
              type="submit"
              disabled={isValidating}
              style={{
                padding: '11px 24px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: '#ff3e6c',
                color: '#ffffff',
                fontWeight: '800',
                fontSize: '13px',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(255,62,108,0.25)'
              }}
            >
              {isValidating ? 'Applying...' : 'Apply Voucher'}
            </button>
          </form>
        </div>

        {/* Coupon Cards List */}
        <div style={{ padding: '24px 30px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {activeCouponList.map((coupon, idx) => {
            const isApplied = appliedCoupon && (appliedCoupon.code === coupon.code || appliedCoupon.id === coupon.id);
            const isCopied = copiedCode === coupon.code;

            return (
              <div
                key={idx}
                style={{
                  border: isApplied ? '2px solid #10b981' : '1px solid #e2e8f0',
                  borderRadius: '16px',
                  padding: '20px 24px',
                  backgroundColor: isApplied ? '#f0fdf4' : '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '16px',
                  transition: 'all 0.2s',
                  boxShadow: isApplied ? '0 4px 15px rgba(16,185,129,0.15)' : '0 2px 8px rgba(0,0,0,0.03)'
                }}
              >
                {/* Left Info */}
                <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', flex: 1, minWidth: '280px' }}>
                  <div style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '12px',
                    backgroundColor: isApplied ? '#dcfce7' : '#fff1f2',
                    color: isApplied ? '#16a34a' : '#ff3e6c',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    {coupon.type === 'FREE_SHIPPING' ? <Sparkles size={22} /> : <Percent size={22} />}
                  </div>

                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '4px 12px',
                        borderRadius: '6px',
                        backgroundColor: '#0f172a',
                        color: '#ffffff',
                        fontFamily: 'monospace',
                        fontSize: '14px',
                        fontWeight: '800',
                        letterSpacing: '1px'
                      }}>
                        {coupon.code}
                      </span>

                      {isApplied && (
                        <span style={{
                          backgroundColor: '#10b981',
                          color: '#ffffff',
                          fontSize: '11px',
                          fontWeight: '800',
                          padding: '3px 8px',
                          borderRadius: '12px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}>
                          <Check size={12} /> Active in Cart
                        </span>
                      )}

                      {coupon.type === 'PERCENT' && (
                        <span style={{ fontSize: '12px', fontWeight: '800', color: '#ff3e6c' }}>
                          {coupon.value}% OFF
                        </span>
                      )}
                      {coupon.type === 'FLAT' && (
                        <span style={{ fontSize: '12px', fontWeight: '800', color: '#10b981' }}>
                          Flat ₹{coupon.value} OFF
                        </span>
                      )}
                      {coupon.type === 'FREE_SHIPPING' && (
                        <span style={{ fontSize: '12px', fontWeight: '800', color: '#2563eb' }}>
                          FREE SHIPPING
                        </span>
                      )}
                    </div>

                    <p style={{ fontSize: '13px', color: '#334155', margin: '8px 0 6px 0', lineHeight: '1.4' }}>
                      {coupon.description || `Save ${coupon.value}% on your eligible order.`}
                    </p>

                    <div style={{ display: 'flex', gap: '14px', fontSize: '11.5px', color: '#64748b' }}>
                      {coupon.minOrder > 0 && <span>Min. Order: <strong>₹{coupon.minOrder.toLocaleString('en-IN')}</strong></span>}
                      {coupon.maxDiscount > 0 && <span>Max Discount: <strong>₹{coupon.maxDiscount.toLocaleString('en-IN')}</strong></span>}
                      {coupon.sellerName && <span>Seller: <strong>{coupon.sellerName}</strong></span>}
                    </div>
                  </div>
                </div>

                {/* Right Action Buttons */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => handleCopy(coupon.code)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      backgroundColor: '#ffffff',
                      color: '#475569',
                      fontSize: '12.5px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    {isCopied ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                    <span>{isCopied ? 'Copied' : 'Copy'}</span>
                  </button>

                  {isApplied ? (
                    <button
                      type="button"
                      onClick={() => {
                        removeCoupon();
                        showToast('Coupon removed from cart', 'info');
                      }}
                      style={{
                        padding: '8px 18px',
                        borderRadius: '8px',
                        border: '1px solid #f87171',
                        backgroundColor: '#fef2f2',
                        color: '#dc2626',
                        fontSize: '12.5px',
                        fontWeight: '800',
                        cursor: 'pointer'
                      }}
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleApply(coupon.code)}
                      style={{
                        padding: '8px 20px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: '#0f172a',
                        color: '#ffffff',
                        fontSize: '12.5px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <span>Apply to Cart</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </div>
  );
};
