import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Sparkles, Timer, Tag, Check, ArrowRight, Zap, Copy } from 'lucide-react';
import { useEcom } from '../context/EcomContext';
import { isAdLive } from '../utils/adScheduleUtils';

export const DealsBar = () => {
  const { 
    setSelectedCategory, 
    selectedCategory, 
    coupons, 
    appliedCoupon, 
    applyCoupon, 
    showToast,
    products,
    advertisements: contextAds,
    activeAdSlideIndex 
  } = useEcom();

  const reduxAds = useSelector((state) => state.marketing?.advertisements);
  const advertisements = (reduxAds && reduxAds.length > 0) ? reduxAds : contextAds;

  // Active advertisements (strictly validated to ensure expired/scheduled ads are excluded)
  const activeAds = (advertisements || []).filter(a => isAdLive(a));
  
  const currentAd = (activeAds.length > 0)
    ? (activeAds[(activeAdSlideIndex || 0) % activeAds.length] || activeAds[0])
    : null;

  // Primary active coupon code to claim
  const topCoupon = (coupons || []).find(c => c.active !== false && c.isActive !== false) || {
    code: 'NEXUS500',
    type: 'FLAT',
    value: 500,
    minOrder: 1999,
    description: 'Flat ₹500 OFF on festive orders above ₹1,999'
  };

  const isCouponApplied = appliedCoupon && (appliedCoupon.code === topCoupon.code);

  const handleClaimCoupon = () => {
    navigator.clipboard?.writeText(topCoupon.code);
    showToast(`📋 Code "${topCoupon.code}" copied! Enter it at checkout for ₹${topCoupon.value || 500} instant discount.`, 'info');
  };

  // Base Category Definitions (dynamically enriched with real seller product stats)
  const baseCategories = [
    {
      id: 'footwear',
      name: 'Sneakers & Shoes',
      fallbackDiscount: 'Min. 40% OFF',
      tag: '🔥 TRENDING',
      fallbackImage: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300&q=80',
      gradient: 'linear-gradient(135deg, #f43f5e 0%, #fb7185 100%)'
    },
    {
      id: 'fashion',
      name: 'Clothing & Apparel',
      fallbackDiscount: 'Starting ₹499',
      tag: '✨ NEW LOOK',
      fallbackImage: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=300&q=80',
      gradient: 'linear-gradient(135deg, #a855f7 0%, #c084fc 100%)'
    },
    {
      id: 'electronics',
      name: 'Tech & Gadgets',
      fallbackDiscount: 'Up to 50% OFF',
      tag: '⚡ FLAGSHIP',
      fallbackImage: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300&q=80',
      gradient: 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)'
    },
    {
      id: 'accessories',
      name: 'Watches & Shades',
      fallbackDiscount: 'Flat 30% OFF',
      tag: '⭐ LUXURY',
      fallbackImage: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&q=80',
      gradient: 'linear-gradient(135deg, #d97706 0%, #fbbf24 100%)'
    },
    {
      id: 'beauty',
      name: 'Beauty & Grooming',
      fallbackDiscount: 'Buy 1 Get 1',
      tag: '🌸 GLOW DEALS',
      fallbackImage: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=300&q=80',
      gradient: 'linear-gradient(135deg, #db2777 0%, #f472b6 100%)'
    }
  ];

  // Dynamically calculate live discounts, min prices, and top images from current active seller products
  const spotlightCategories = baseCategories.map(cat => {
    const catProds = (products || []).filter(p => p.category === cat.id);
    if (catProds.length === 0) {
      return {
        ...cat,
        discount: cat.fallbackDiscount,
        image: cat.fallbackImage,
        itemCount: 0
      };
    }

    // 1. Calculate highest discount percentage among all products in this category
    const discounts = catProds
      .map(p => {
        if (p.discount && typeof p.discount === 'number') return p.discount;
        if (p.originalPrice && p.price && p.originalPrice > p.price) {
          return Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100);
        }
        return 0;
      })
      .filter(d => d > 0);

    const maxDisc = discounts.length > 0 ? Math.max(...discounts) : 0;

    // 2. Calculate lowest price in this category
    const minPrice = Math.min(...catProds.map(p => Number(p.price) || 999999));

    // Check if there is an active Category-specific coupon (like BOGO or special discount)
    const catCoupon = (coupons || []).find(c => (c.active !== false && c.isActive !== false) && c.category === cat.id);

    // Dynamic label: Check category coupon first (e.g. BOGO), else max discount, else starting price
    let dynamicDiscount = cat.fallbackDiscount;
    let dynamicTag = cat.tag;

    if (catCoupon) {
      if (catCoupon.type === 'BOGO') {
        dynamicDiscount = 'Buy 1 Get 1';
        dynamicTag = '🌸 BOGO DEAL';
      } else if (catCoupon.type === 'B2G1') {
        dynamicDiscount = 'Buy 2 Get 1';
        dynamicTag = '🎁 B2G1 DEAL';
      } else if (catCoupon.type === 'PERCENT') {
        dynamicDiscount = `${catCoupon.value}% OFF Code`;
      } else if (catCoupon.type === 'FLAT') {
        dynamicDiscount = `Flat ₹${catCoupon.value} OFF`;
      }
    } else if (maxDisc >= 20) {
      dynamicDiscount = `Up to ${maxDisc}% OFF`;
    } else if (minPrice < 999999) {
      dynamicDiscount = `Starting ₹${minPrice.toLocaleString('en-IN')}`;
    }

    // Dynamic Image: pick top rated product image from live catalog if available
    const topProd = [...catProds].sort((a, b) => (b.rating || 0) - (a.rating || 0))[0];
    const dynamicImage = topProd?.image || topProd?.images?.[0] || cat.fallbackImage;

    return {
      ...cat,
      tag: dynamicTag,
      discount: dynamicDiscount,
      image: dynamicImage,
      itemCount: catProds.length
    };
  });

  const format = (n) => String(n).padStart(2, '0');

  return (
    <section style={{ padding: '6px 0 24px 0' }}>
      <div className="container">
        
        {/* 1. Sleek Lightweight Promo Banner (Non-Intrusive, Clean Glassmorphic Style) */}
        <div className="deals-promo-banner" style={{
          backgroundColor: '#ffffff',
          borderRadius: '14px',
          padding: '10px 18px',
          border: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '16px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
        }}>
          {/* Left Promo Info */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{
              backgroundColor: '#fee2e2',
              color: '#dc2626',
              fontSize: '11px',
              fontWeight: '900',
              padding: '3px 10px',
              borderRadius: '999px',
              letterSpacing: '0.5px'
            }}>
              SPECIAL OFFER
            </span>
            <span style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a' }}>
              Extra <strong style={{ color: '#ff3e6c' }}>₹{topCoupon.value || 500} instant discount</strong> with coupon <code style={{ backgroundColor: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', color: '#0f172a', fontWeight: '800' }}>{topCoupon.code}</code>
            </span>
          </div>

          {/* Right Claim Button */}
          <button
            onClick={handleClaimCoupon}
            style={{
              backgroundColor: isCouponApplied ? '#10b981' : '#0f172a',
              color: '#ffffff',
              padding: '7px 16px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: '800',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            {isCouponApplied ? (
              <>
                <Check size={14} />
                <span>Coupon Applied ✓</span>
              </>
            ) : (
              <>
                <Copy size={13} />
                <span>Claim {topCoupon.code}</span>
              </>
            )}
          </button>
        </div>

        {/* 2. BOTTOM: Interactive Category Spotlight Circles (Myntra / Nykaa Style) */}
        <div className="deals-spotlight-grid" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '14px'
        }}>
          {spotlightCategories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <div
                key={cat.id}
                onClick={() => {
                  setSelectedCategory(cat.id);
                  const el = document.getElementById('catalog-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '16px',
                  border: isSelected ? '2px solid #ff3e6c' : '1px solid #e2e8f0',
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: isSelected ? '0 8px 20px rgba(255, 62, 108, 0.15)' : '0 2px 8px rgba(0,0,0,0.03)',
                  transform: isSelected ? 'translateY(-2px)' : 'none',
                  position: 'relative',
                  overflow: 'hidden'
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.transform = 'translateY(-3px)';
                    e.currentTarget.style.boxShadow = '0 8px 18px rgba(0,0,0,0.08)';
                    e.currentTarget.style.borderColor = '#cbd5e1';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.transform = 'none';
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.03)';
                    e.currentTarget.style.borderColor = '#e2e8f0';
                  }
                }}
              >
                {/* Circular Avatar with Glowing Border */}
                <div style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '50%',
                  padding: '2px',
                  background: cat.gradient,
                  flexShrink: 0,
                  boxShadow: '0 4px 10px rgba(0,0,0,0.12)'
                }}>
                  <img
                    src={cat.image}
                    alt={cat.name}
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '2px solid #ffffff'
                    }}
                  />
                </div>

                {/* Text & Discount Callout */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: '9px',
                    fontWeight: '800',
                    color: '#ff3e6c',
                    letterSpacing: '0.4px',
                    lineHeight: 1
                  }}>
                    {cat.tag}
                  </div>
                  <div style={{
                    fontSize: '13px',
                    fontWeight: '800',
                    color: '#0f172a',
                    marginTop: '3px',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {cat.name}
                  </div>
                  <div style={{
                    fontSize: '11px',
                    fontWeight: '700',
                    color: '#16a34a',
                    marginTop: '2px'
                  }}>
                    {cat.discount}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
