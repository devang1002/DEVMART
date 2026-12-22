import React, { useState } from 'react';
import { 
  X, 
  Trash2, 
  ShoppingBag, 
  ShieldCheck, 
  ArrowRight, 
  Tag, 
  Plus, 
  Minus,
  Truck,
  Sparkles
} from 'lucide-react';
import { useEcom } from '../context/EcomContext';

export const CartDrawer = () => {
  const { 
    activeModal, 
    setActiveModal, 
    cartItems, 
    updateCartQty, 
    removeFromCart, 
    getCartTotals,
    getAvailableStock,
    showToast,
    products,
    selectedProduct,
    setSelectedProduct,
    currentUser
  } = useEcom();

  if (activeModal !== 'cart') return null;

  const handleClose = () => {
    setActiveModal(null);
  };

  const [couponCode, setCouponCode] = useState('');
  const [discountApplied, setDiscountApplied] = useState(false);

  const totals = getCartTotals();
  const adjustedTotal = discountApplied ? Math.max(0, totals.grandTotal - 250) : totals.grandTotal;

  const handleOpenProduct = (productId) => {
    const prod = products.find(p => String(p.id || p._id) === String(productId));
    if (prod) {
      setSelectedProduct(prod);
      setActiveModal('pdp');
    } else {
      showToast('Product details not found', 'error');
    }
  };

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    if (couponCode.toUpperCase() === 'NEXUSFEST' || couponCode.toUpperCase() === 'BIGDEAL') {
      setDiscountApplied(true);
      showToast('🎉 Coupon Applied: ₹250 Instant Discount!', 'success');
    } else {
      showToast('Invalid Coupon Code. Try: NEXUSFEST', 'error');
    }
  };

  return (
    <div 
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.7)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        justifyContent: 'flex-end',
        zIndex: 2000
      }}
    >
      <div 
        className="animate-slide-in cart-drawer-panel"
        style={{
          width: '520px',
          maxWidth: '100%',
          height: '100%',
          backgroundColor: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-10px 0 30px rgba(0,0,0,0.2)'
        }}
      >
        {/* Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#0f172a',
          color: '#ffffff'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShoppingBag size={22} style={{ color: '#ff3e6c' }} />
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: '800', lineHeight: 1.1 }}>
                Multi-Seller Cart
              </h3>
              <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                {totals.totalCount} {totals.totalCount === 1 ? 'item' : 'items'} across {totals.sellerPackages.length} {totals.sellerPackages.length === 1 ? 'seller' : 'sellers'}
              </span>
            </div>
          </div>
          <button
            onClick={handleClose}
            style={{
              backgroundColor: 'rgba(255,255,255,0.1)',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Free Shipping Progress Indicator */}
        <div style={{
          backgroundColor: '#eff6ff',
          padding: '10px 24px',
          borderBottom: '1px solid #bfdbfe',
          fontSize: '12px',
          color: '#1e40af',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <Truck size={16} />
          <span>
            {totals.subtotal >= 999 
              ? '🎉 Free delivery unlocked on this order!' 
              : `Add ₹${(999 - totals.subtotal).toLocaleString('en-IN')} more for FREE Delivery!`}
          </span>
        </div>

        {/* Items Container */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
          {cartItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
              <div style={{
                width: '70px',
                height: '70px',
                borderRadius: '50%',
                backgroundColor: '#f1f5f9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px auto',
                color: '#94a3b8'
              }}>
                <ShoppingBag size={32} />
              </div>
              <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a', marginBottom: '6px' }}>
                Your Shopping Bag is Empty
              </h4>
              <p style={{ fontSize: '13px', marginBottom: '20px' }}>
                Explore products from top verified sellers across Fashion, Electronics, Footwear & Accessories!
              </p>
              <button
                onClick={() => setActiveModal(null)}
                className="btn-primary"
              >
                Start Shopping Now
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

              {/* Dynamic Concurrency & Stock Alert Banner */}
              {(() => {
                const outOfStockItems = cartItems.filter(item => getAvailableStock(item.productId, item.size) === 0);
                const stockExceededItems = cartItems.filter(item => {
                  const stock = getAvailableStock(item.productId, item.size);
                  return stock > 0 && item.quantity > stock;
                });
                if (outOfStockItems.length > 0 || stockExceededItems.length > 0) {
                  return (
                    <div style={{
                      backgroundColor: '#fef2f2',
                      border: '1px solid #fecaca',
                      borderRadius: '10px',
                      padding: '10px 14px',
                      fontSize: '12px',
                      color: '#b91c1c',
                      fontWeight: '700',
                      lineHeight: 1.4
                    }}>
                      ⚠️ <strong>High demand alert:</strong> Some items in your bag exceed live stock balances. Please adjust quantities to proceed to checkout.
                    </div>
                  );
                }
                return null;
              })()}
              
              {/* Grouped by Seller Packages */}
              {totals.sellerPackages.map((pkg, idx) => (
                <div 
                  key={pkg.sellerId}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    backgroundColor: '#ffffff',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
                  }}
                >
                  {/* Seller Header Pill */}
                  <div style={{
                    backgroundColor: '#f8fafc',
                    padding: '10px 16px',
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '12px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span className="badge-tag">PACKAGE {idx + 1}</span>
                      <span style={{ fontWeight: '700', color: '#0f172a' }}>
                        Dispatched by {pkg.sellerName}
                      </span>
                    </div>
                    <span style={{ color: '#10b981', fontWeight: '600' }}>
                      Free Dispatch
                    </span>
                  </div>

                  {/* Items in this package */}
                  <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {pkg.items.map(item => {
                      const availStock = getAvailableStock(item.productId, item.size);
                      const isOutOfStock = availStock === 0;
                      const isMaxReached = item.quantity >= availStock;
                      const exceedsStock = item.quantity > availStock;

                      return (
                        <div 
                          key={item.cartItemId}
                          style={{
                            display: 'flex',
                            gap: '14px',
                            alignItems: 'center',
                            padding: isOutOfStock ? '8px' : '0',
                            borderRadius: '8px',
                            backgroundColor: isOutOfStock ? '#fff5f5' : 'transparent',
                            border: isOutOfStock ? '1px dashed #fca5a5' : 'none'
                          }}
                        >
                          <img
                            src={item.thumbnail}
                            alt={item.title}
                            title="Click to view product details"
                            onClick={() => handleOpenProduct(item.productId)}
                            style={{
                              width: '64px',
                              height: '64px',
                              borderRadius: '8px',
                              objectFit: 'cover',
                              backgroundColor: '#f1f5f9',
                              filter: isOutOfStock ? 'grayscale(80%)' : 'none',
                              cursor: 'pointer',
                              transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                              flexShrink: 0
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.transform = 'scale(1.05)';
                              e.currentTarget.style.boxShadow = '0 4px 10px rgba(0,0,0,0.12)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.transform = 'scale(1)';
                              e.currentTarget.style.boxShadow = 'none';
                            }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                              <h4 
                                onClick={() => handleOpenProduct(item.productId)}
                                title="Click to view product details"
                                style={{
                                  fontSize: '13px',
                                  fontWeight: '700',
                                  color: isOutOfStock ? '#dc2626' : '#0f172a',
                                  lineHeight: 1.3,
                                  marginBottom: '4px',
                                  display: '-webkit-box',
                                  WebkitLineClamp: 1,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                  cursor: 'pointer',
                                  transition: 'color 0.15s ease'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.color = '#ff3e6c'}
                                onMouseLeave={(e) => e.currentTarget.style.color = isOutOfStock ? '#dc2626' : '#0f172a'}
                              >
                                {item.title}
                              </h4>
                              <button
                                type="button"
                                onClick={() => handleOpenProduct(item.productId)}
                                title="View product details"
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  color: '#ff3e6c',
                                  fontSize: '11px',
                                  fontWeight: '700',
                                  cursor: 'pointer',
                                  padding: '0 2px',
                                  whiteSpace: 'nowrap',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '2px'
                                }}
                              >
                                View ↗
                              </button>
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              <span>Variant: <strong>{item.size || 'Standard'}</strong> {item.color ? `| ${item.color}` : ''}</span>
                              {isOutOfStock ? (
                                <span style={{ fontSize: '10px', color: '#dc2626', backgroundColor: '#fee2e2', padding: '1px 6px', borderRadius: '4px', fontWeight: '800' }}>
                                  Out of Stock
                                </span>
                              ) : isMaxReached ? (
                                <span style={{ fontSize: '10px', color: '#ea580c', backgroundColor: '#ffedd5', padding: '1px 6px', borderRadius: '4px', fontWeight: '700' }}>
                                  Max stock ({availStock})
                                </span>
                              ) : null}
                            </div>
                            {exceedsStock && (
                              <div style={{ fontSize: '10px', color: '#dc2626', fontWeight: '700', marginBottom: '4px' }}>
                                ⚠️ Only {availStock} left in stock. Please reduce quantity.
                              </div>
                            )}
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                              <span style={{ fontSize: '14px', fontWeight: '800', color: isOutOfStock ? '#dc2626' : '#0f172a' }}>
                                ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                              </span>
                              <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                                (₹{item.price.toLocaleString('en-IN')} each)
                              </span>
                            </div>
                          </div>

                          {/* Quantity Stepper */}
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            border: '1px solid #cbd5e1',
                            borderRadius: '6px',
                            overflow: 'hidden',
                            opacity: isOutOfStock ? 0.5 : 1
                          }}>
                            <button
                              onClick={() => updateCartQty(item.cartItemId, item.quantity - 1)}
                              style={{ padding: '6px 8px', backgroundColor: '#f8fafc', color: '#475569' }}
                            >
                              <Minus size={12} />
                            </button>
                            <span style={{ padding: '0 10px', fontSize: '12px', fontWeight: '700' }}>
                              {item.quantity}
                            </span>
                            <button
                              disabled={isMaxReached || isOutOfStock}
                              onClick={() => {
                                if (isMaxReached) {
                                  showToast(`Cannot add more. Only ${availStock} available in size ${item.size}!`, 'error');
                                  return;
                                }
                                updateCartQty(item.cartItemId, item.quantity + 1);
                              }}
                              style={{
                                padding: '6px 8px',
                                backgroundColor: isMaxReached ? '#f1f5f9' : '#f8fafc',
                                color: isMaxReached ? '#cbd5e1' : '#475569',
                                cursor: isMaxReached ? 'not-allowed' : 'pointer'
                              }}
                              title={isMaxReached ? `Only ${availStock} available in stock` : 'Add quantity'}
                            >
                              <Plus size={12} />
                            </button>
                          </div>

                          {/* Remove Button */}
                          <button
                            onClick={() => removeFromCart(item.cartItemId)}
                            style={{
                              color: '#94a3b8',
                              padding: '6px',
                              borderRadius: '6px',
                              transition: 'color 0.2s'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.color = '#ef4444'}
                            onMouseLeave={(e) => e.currentTarget.style.color = '#94a3b8'}
                            title="Remove from bag"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                </div>
              ))}

              {/* Promo Code Form */}
              <div style={{
                backgroundColor: '#f8fafc',
                border: '1px dashed #cbd5e1',
                borderRadius: '12px',
                padding: '14px'
              }}>
                <div style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Tag size={14} style={{ color: '#ff3e6c' }} />
                  Apply Marketplace Promo Code
                </div>
                <form onSubmit={handleApplyCoupon} style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Enter Code: NEXUSFEST"
                    style={{
                      flex: 1,
                      padding: '8px 12px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      fontSize: '12px',
                      textTransform: 'uppercase',
                      fontWeight: '700',
                      outline: 'none'
                    }}
                  />
                  <button
                    type="submit"
                    style={{
                      padding: '8px 16px',
                      backgroundColor: '#0f172a',
                      color: '#ffffff',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: '700'
                    }}
                  >
                    Apply
                  </button>
                </form>
                {discountApplied && (
                  <div style={{ fontSize: '11px', color: '#10b981', fontWeight: '700', marginTop: '6px' }}>
                    ✓ ₹250 festive discount applied!
                  </div>
                )}
              </div>

              {/* Itemized Order Breakdown */}
              <div style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '16px',
                fontSize: '13px'
              }}>
                <h4 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '12px' }}>
                  Price Summary ({totals.totalCount} items)
                </h4>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#64748b' }}>
                  <span>Total MRP</span>
                  <span>₹{totals.totalMrp.toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#10b981' }}>
                  <span>Bag Discount</span>
                  <span>-₹{totals.bagDiscount.toLocaleString('en-IN')}</span>
                </div>
                {discountApplied && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#10b981' }}>
                    <span>Coupon Savings</span>
                    <span>-₹250</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#64748b' }}>
                  <span>Estimated GST (12%)</span>
                  <span>₹{totals.estimatedTax.toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', color: '#64748b' }}>
                  <span>Seller Shipping Fee</span>
                  <span>{totals.shippingFee === 0 ? <strong style={{ color: '#10b981' }}>FREE</strong> : `₹${totals.shippingFee}`}</span>
                </div>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingTop: '12px',
                  borderTop: '1px solid #e2e8f0',
                  fontSize: '16px',
                  fontWeight: '800',
                  color: '#0f172a'
                }}>
                  <span>Total Amount</span>
                  <span style={{ color: '#ff3e6c' }}>
                    ₹{adjustedTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

            </div>
          )}
        </div>

        {/* Footer Checkout CTA */}
        {cartItems.length > 0 && (
          <div style={{
            padding: '16px 24px',
            borderTop: '1px solid #e2e8f0',
            backgroundColor: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 -4px 15px rgba(0,0,0,0.05)'
          }}>
            <div>
              <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '500' }}>Final Payable</div>
              <div style={{ fontSize: '20px', fontWeight: '900', color: '#0f172a' }}>
                ₹{adjustedTotal.toLocaleString('en-IN')}
              </div>
            </div>

            {(() => {
              const hasOutOfStock = cartItems.some(item => getAvailableStock(item.productId, item.size) === 0);
              const hasOverStock = cartItems.some(item => item.quantity > getAvailableStock(item.productId, item.size));
              const hasIssue = hasOutOfStock || hasOverStock;

              return (
                <button
                  type="button"
                  onClick={() => {
                    if (hasIssue) {
                      showToast('Please adjust quantities or remove out-of-stock items before checkout!', 'error');
                      return;
                    }
                    if (!currentUser) {
                      showToast('Please login or create an account to proceed with checkout!', 'info');
                      setActiveModal('auth');
                      return;
                    }
                    setActiveModal('checkout');
                  }}
                  className="btn-primary"
                  style={{
                    padding: '12px 28px',
                    fontSize: '15px',
                    backgroundColor: hasIssue ? '#94a3b8' : '#ff3e6c',
                    cursor: hasIssue ? 'not-allowed' : 'pointer',
                    boxShadow: hasIssue ? 'none' : '0 4px 15px rgba(255,62,108,0.3)'
                  }}
                >
                  <span>{hasIssue ? 'Adjust Bag to Checkout' : 'Proceed to Checkout'}</span>
                  <ArrowRight size={18} />
                </button>
              );
            })()}
          </div>
        )}

      </div>
    </div>
  );
};
