import React, { useState, useRef, useEffect } from 'react';
import { 
  Heart, 
  Star, 
  ShoppingBag, 
  Truck, 
  ShieldCheck, 
  Layers,
  Tag,
  ChevronRight
} from 'lucide-react';
import { useEcom } from '../context/EcomContext';
import { getColorHex, isLightColor } from '../utils/colorUtils';
import { isProductNewArrival } from '../utils/newArrivalsHelper';

export const ProductCard = ({ product }) => {
  const { 
    isInWishlist, 
    toggleWishlist, 
    addToCart, 
    setSelectedProduct, 
    fetchProductDetails,
    setActiveModal,
    showToast
  } = useEcom();

  const isLiked = isInWishlist(product.id || product._id);
  const [isHovered, setIsHovered] = useState(false);
  const [activeImgIndex, setActiveImgIndex] = useState(0);
  const autoPlayTimerRef = useRef(null);

  // Prepare full multi-angle image gallery with primary image strictly first
  const imageList = React.useMemo(() => {
    let list = [];
    if (product.images && Array.isArray(product.images) && product.images.length > 0) {
      list = [...product.images];
    } else if (product.thumbnail) {
      list = [product.thumbnail];
    }

    if (product.thumbnail) {
      list = [product.thumbnail, ...list.filter(img => img !== product.thumbnail)];
    }

    if (list.length === 1) {
      if (product.category === 'footwear') {
        list.push('https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=800&q=80');
        list.push('https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=800&q=80');
      } else if (product.category === 'home-audio' || product.category === 'electronics') {
        list.push('https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=800&q=80');
        list.push('https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=800&q=80');
      } else if (product.category === 'fashion') {
        list.push('https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80');
        list.push('https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=80');
      } else {
        list.push(product.thumbnail);
      }
    }

    return list;
  }, [product]);

  // Deduplicated clean sizes list
  const uniqueSizes = React.useMemo(() => {
    let raw = [];
    if (product.variants && product.variants.length > 0) {
      raw = product.variants.map(v => v.size || v.title).filter(Boolean);
    }
    const filtered = [...new Set(raw)].filter(s => s && s.toLowerCase() !== 'standard');
    if (filtered.length > 0) return filtered;
    if (product.category === 'footwear') return ['UK 7', 'UK 8', 'UK 9', 'UK 10'];
    if (product.category === 'fashion') return ['S', 'M', 'L', 'XL'];
    return ['One Size'];
  }, [product]);

  // Slow auto-play slideshow every 2.2s on hover only (no mouse-move switching)
  const handleMouseEnter = () => {
    setIsHovered(true);
    if (imageList.length > 1) {
      if (autoPlayTimerRef.current) clearInterval(autoPlayTimerRef.current);
      autoPlayTimerRef.current = setInterval(() => {
        setActiveImgIndex(prev => (prev + 1) % imageList.length);
      }, 2200);
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setActiveImgIndex(0);
    if (autoPlayTimerRef.current) {
      clearInterval(autoPlayTimerRef.current);
      autoPlayTimerRef.current = null;
    }
  };

  const handleCardClick = () => {
    setSelectedProduct(product);
    setActiveModal('pdp');
    const pId = product.id || product._id;
    if (pId && fetchProductDetails) {
      fetchProductDetails(pId);
    }
  };

  const handleWishlistClick = (e) => {
    e.stopPropagation();
    toggleWishlist(product);
    showToast(isLiked ? 'Removed from Wishlist' : 'Saved to your Wishlist!', 'success');
  };

  // Dedicated size selection handler (Never directly add without size)
  const handleSelectSizeAndAdd = (e, size) => {
    e.stopPropagation();
    addToCart(product, size);
    showToast(`Added Size "${size}" of ${product.title.slice(0, 22)}... to Bag!`, 'success');
  };

  return (
    <div 
      className="product-card-item"
      onClick={handleCardClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        overflow: 'hidden',
        border: '1px solid #e2e8f0',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        boxShadow: isHovered ? '0 12px 28px rgba(0,0,0,0.09)' : '0 1px 3px rgba(0,0,0,0.03)'
      }}
    >
      {/* 1. Media Area with Slow Side-by-Side Hover Slider */}
      <div 
        style={{
          position: 'relative',
          width: '100%',
          paddingTop: '128%', // 3:4 Myntra portrait aspect ratio
          backgroundColor: '#f5f5f6',
          overflow: 'hidden'
        }}
      >
        {/* Horizontal Carousel Track */}
        <div 
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: `${imageList.length * 100}%`,
            height: '100%',
            display: 'flex',
            transform: `translateX(-${(activeImgIndex * 100) / imageList.length}%)`,
            transition: 'transform 0.65s cubic-bezier(0.25, 1, 0.5, 1)'
          }}
        >
          {imageList.map((imgUrl, idx) => (
            <div 
              key={idx}
              style={{
                width: `${100 / imageList.length}%`,
                height: '100%',
                position: 'relative'
              }}
            >
              <img
                src={imgUrl}
                alt={`${product.title} view ${idx + 1}`}
                loading="lazy"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block'
                }}
              />
            </div>
          ))}
        </div>

        {/* Top Badges */}
        <div style={{ position: 'absolute', top: '10px', left: '10px', zIndex: 4, display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
          {(product.video || product.videoUrl || (product.videos && product.videos.length > 0)) && (
            <span 
              onClick={(e) => {
                e.stopPropagation();
                setSelectedProduct({ ...product, _startWithVideo: true });
                setActiveModal('pdp');
                const pId = product.id || product._id;
                if (pId && fetchProductDetails) {
                  fetchProductDetails(pId);
                }
              }}
              style={{
                backgroundColor: 'rgba(15, 23, 42, 0.88)',
                backdropFilter: 'blur(4px)',
                color: '#ffffff',
                fontSize: '9px',
                fontWeight: '900',
                padding: '3px 7px',
                borderRadius: '4px',
                letterSpacing: '0.4px',
                textTransform: 'uppercase',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                border: '1px solid rgba(255,255,255,0.2)',
                cursor: 'pointer'
              }}
              title="Click to play product video"
            >
              <span style={{ color: '#f43f5e' }}>▶</span> VIDEO
            </span>
          )}
          {isProductNewArrival(product) && (
            <span style={{
              backgroundColor: '#0f172a',
              color: '#facc15',
              fontSize: '9px',
              fontWeight: '900',
              padding: '2px 6px',
              borderRadius: '3px',
              letterSpacing: '0.4px',
              textTransform: 'uppercase',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              boxShadow: '0 2px 6px rgba(0,0,0,0.25)'
            }}>
              <span>✨ NEW</span>
            </span>
          )}
          {product.discountPercent > 0 && (
            <span style={{
              backgroundColor: '#ff3e6c',
              color: '#ffffff',
              fontSize: '10px',
              fontWeight: '800',
              padding: '3px 7px',
              borderRadius: '3px',
              letterSpacing: '0.4px',
              textTransform: 'uppercase'
            }}>
              {product.discountPercent}% OFF
            </span>
          )}
        </div>

        {/* Top-Right Static Wishlist Heart */}
        <button
          onClick={handleWishlistClick}
          style={{
            position: 'absolute',
            top: '10px',
            right: '10px',
            backgroundColor: 'rgba(255, 255, 255, 0.9)',
            backdropFilter: 'blur(4px)',
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: 'none',
            boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
            zIndex: 4,
            cursor: 'pointer',
            transition: 'transform 0.15s ease'
          }}
        >
          <Heart 
            size={16} 
            style={{ 
              color: isLiked ? '#ff3e6c' : '#282c3f',
              fill: isLiked ? '#ff3e6c' : 'transparent',
              transition: 'all 0.15s ease'
            }} 
          />
        </button>

        {/* Unified Bottom Floating Info Row (Rating, Dots, Photo Counter) */}
        <div style={{
          position: 'absolute',
          bottom: isHovered ? '60px' : '10px',
          left: '10px',
          right: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 5,
          pointerEvents: 'none',
          transition: 'bottom 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
        }}>
          {/* 1. Left: Rating Pill */}
          {/* 1. Left: Dynamic Rating Badge */}
          {((product.reviews && product.reviews.length > 0) || (product.numReviews > 0 && product.rating > 0)) ? (
            <div style={{
              backgroundColor: 'rgba(255, 255, 255, 0.94)',
              backdropFilter: 'blur(6px)',
              padding: '3px 8px',
              borderRadius: '4px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '11px',
              fontWeight: '700',
              color: '#282c3f',
              boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
              pointerEvents: 'auto'
            }}>
              <span>
                {((product.reviews && product.reviews.length > 0)
                  ? (product.reviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / product.reviews.length).toFixed(1)
                  : Number(product.rating || 5).toFixed(1))}
              </span>
              <Star size={11} style={{ color: '#10b981', fill: '#10b981' }} />
              <span style={{ color: '#d4d5d9' }}>|</span>
              <span style={{ color: '#535766', fontWeight: '500' }}>
                {product.reviews && product.reviews.length > 0 ? product.reviews.length : product.numReviews}
              </span>
            </div>
          ) : (
            <div style={{ width: '4px' }} />
          )}

          {/* 2. Center: Carousel Navigation Dots */}
          {imageList.length > 1 ? (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              backgroundColor: 'rgba(15, 23, 42, 0.45)',
              backdropFilter: 'blur(6px)',
              padding: '4px 10px',
              borderRadius: '12px',
              boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
              pointerEvents: 'auto'
            }}>
              {imageList.map((_, dotIdx) => (
                <span
                  key={dotIdx}
                  style={{
                    width: dotIdx === activeImgIndex ? '7px' : '5px',
                    height: dotIdx === activeImgIndex ? '7px' : '5px',
                    borderRadius: '50%',
                    backgroundColor: dotIdx === activeImgIndex ? '#ff3e6c' : 'rgba(255, 255, 255, 0.8)',
                    transition: 'all 0.2s ease'
                  }}
                />
              ))}
            </div>
          ) : <div />}

          {/* 3. Right: Total Photos Indicator */}
          {imageList.length > 1 ? (
            <div style={{
              backgroundColor: 'rgba(255, 255, 255, 0.94)',
              backdropFilter: 'blur(6px)',
              padding: '3px 7px',
              borderRadius: '4px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '10px',
              fontWeight: '700',
              color: '#282c3f',
              boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
              pointerEvents: 'auto'
            }}>
              <Layers size={11} style={{ color: '#ff3e6c' }} />
              <span>{activeImgIndex + 1}/{imageList.length}</span>
            </div>
          ) : <div style={{ width: '40px' }} />}
        </div>

        {/* Slide-Up WISHLIST Full Width Button on Hover */}
        <div style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          padding: '8px 12px',
          backgroundColor: '#ffffff',
          boxShadow: '0 -4px 12px rgba(0,0,0,0.06)',
          zIndex: 6,
          transform: isHovered ? 'translateY(0)' : 'translateY(100%)',
          transition: 'transform 0.22s cubic-bezier(0.16, 1, 0.3, 1)'
        }}>
          <button
            onClick={handleWishlistClick}
            style={{
              width: '100%',
              backgroundColor: '#ffffff',
              border: '1px solid #d4d5d9',
              borderRadius: '4px',
              padding: '8px 0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              fontSize: '12px',
              fontWeight: '800',
              letterSpacing: '0.6px',
              color: isLiked ? '#ff3e6c' : '#282c3f',
              cursor: 'pointer',
              transition: 'border-color 0.15s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.borderColor = '#282c3f'}
            onMouseLeave={(e) => e.currentTarget.style.borderColor = '#d4d5d9'}
          >
            <Heart 
              size={14} 
              style={{ 
                color: isLiked ? '#ff3e6c' : '#282c3f',
                fill: isLiked ? '#ff3e6c' : 'transparent' 
              }} 
            />
            <span>{isLiked ? 'WISHLISTED' : 'WISHLIST'}</span>
          </button>
        </div>
      </div>

      {/* 2. Product Information & Size Selectors */}
      <div className="card-content-area" style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', flex: 1, backgroundColor: '#ffffff' }}>
        
        {/* Brand Name & Delivery Tag */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
          <div className="card-brand-text" style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
            {product.brand}
          </div>
          <span style={{ 
            fontSize: '10px', 
            fontWeight: '700', 
            color: '#15803d', 
            backgroundColor: '#f0fdf4',
            padding: '2px 7px',
            borderRadius: '4px',
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '3px' 
          }}>
            <span>⚡ Express</span>
          </span>
        </div>

        {/* Title: 2-line clamp with uniform height */}
        <div className="card-title-text" style={{
          fontSize: '13px',
          fontWeight: '500',
          color: '#475569',
          lineHeight: '1.35',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          minHeight: '35px',
          marginBottom: '6px'
        }}
        title={product.title}
        >
          {product.title}
        </div>

        {/* Color Preview Dots (Rendered only if product has colors) */}
        {((Array.isArray(product.colors) && product.colors.length > 0) || product.color) && (() => {
          const cols = Array.isArray(product.colors) && product.colors.length > 0
            ? product.colors
            : [product.color];
          const displayCols = cols.slice(0, 4);
          const extraCount = cols.length - 4;

          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '8px' }}>
              {displayCols.map((c) => {
                const hex = getColorHex(c);
                const isLight = isLightColor(c);
                return (
                  <span
                    key={c}
                    title={c}
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      backgroundColor: hex,
                      border: isLight ? '1px solid #cbd5e1' : '1px solid rgba(0,0,0,0.15)',
                      display: 'inline-block',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.08)'
                    }}
                  />
                );
              })}
              {extraCount > 0 && (
                <span style={{ fontSize: '10px', color: '#64748b', fontWeight: '700' }}>
                  +{extraCount}
                </span>
              )}
            </div>
          );
        })()}

        {/* Pricing Row: Clean Rupee symbol with baseline alignment and zero split */}
        {(() => {
          const cardPrice = Number(product.price) || 0;
          const rawMrp = Number(product.mrp) || 0;
          const cardMrp = rawMrp > cardPrice 
            ? rawMrp 
            : (rawMrp > 0 && rawMrp < cardPrice 
                ? Math.max(Math.round(cardPrice * 1.5), cardPrice + rawMrp) 
                : Math.round(cardPrice * 1.45)
              );
          const cardDiscount = (product.discountPercent && product.discountPercent > 0)
            ? product.discountPercent
            : Math.max(5, Math.round(((cardMrp - cardPrice) / cardMrp) * 100));

          return (
            <div style={{ 
              display: 'flex', 
              alignItems: 'baseline', 
              gap: '6px', 
              flexWrap: 'wrap', 
              marginBottom: '10px' 
            }}>
              <span className="card-price-text" style={{ fontSize: '16px', fontWeight: '900', color: '#0f172a', whiteSpace: 'nowrap' }}>
                ₹{cardPrice.toLocaleString('en-IN')}
              </span>
              {cardMrp > cardPrice && (
                <span className="card-mrp-text" style={{ fontSize: '12px', color: '#94a3b8', textDecoration: 'line-through', whiteSpace: 'nowrap' }}>
                  ₹{cardMrp.toLocaleString('en-IN')}
                </span>
              )}
              {cardDiscount > 0 && (
                <span className="card-discount-tag" style={{ 
                  fontSize: '11px', 
                  fontWeight: '800', 
                  color: '#16a34a',
                  backgroundColor: '#f0fdf4',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  whiteSpace: 'nowrap'
                }}>
                  {cardDiscount}% OFF
                </span>
              )}
            </div>
          );
        })()}

        {/* Best Offer Tag Hint */}
        <div className="card-offer-pill" style={{
          backgroundColor: '#fffbeb',
          border: '1px dashed #f59e0b',
          borderRadius: '6px',
          padding: '4px 8px',
          display: 'flex',
          alignItems: 'center',
          gap: '5px',
          marginBottom: '10px',
          fontSize: '11px',
          color: '#92400e',
          fontWeight: '600'
        }}>
          <Tag size={12} style={{ color: '#d97706', flexShrink: 0 }} />
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            Extra 10% OFF with code <strong style={{ color: '#78350f', fontWeight: '800' }}>SAVE10</strong>
          </span>
        </div>

        {/* Footer: Verified Seller + View Details Action */}
        <div className="card-footer-row" style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '11px',
          color: '#64748b',
          marginTop: 'auto',
          paddingTop: '8px',
          borderTop: '1px solid #f1f5f9'
        }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px', maxWidth: '60%', overflow: 'hidden' }}>
            <ShieldCheck size={13} style={{ color: '#2563eb', flexShrink: 0 }} />
            <span style={{ fontWeight: '600', color: '#334155', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {product.sellerName || 'Verified Store'}
            </span>
          </span>

          <span 
            onClick={handleCardClick}
            style={{
              color: '#ff3e6c',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '2px',
              fontSize: '11px',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => e.currentTarget.style.color = '#e11d48'}
            onMouseLeave={(e) => e.currentTarget.style.color = '#ff3e6c'}
            title="View full specifications, warranty, offers, and options"
          >
            <span>View Details</span>
            <ChevronRight size={13} />
          </span>
        </div>

      </div>
    </div>
  );
};
