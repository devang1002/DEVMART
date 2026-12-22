import React from 'react';
import { X, Heart, ShoppingBag } from 'lucide-react';
import { useEcom } from '../context/EcomContext';
import { Header } from './Header';
import { Footer } from './Footer';

export const WishlistDrawer = () => {
  const { 
    activeModal, 
    setActiveModal, 
    wishlist, 
    products, 
    removeFromWishlist,
    addToCart,
    setSelectedProduct,
    showToast
  } = useEcom();

  if (activeModal !== 'wishlist') return null;

  const handleClose = () => {
    setActiveModal(null);
  };

  const wishlistProducts = products.filter(p => {
    const id = p.id || p._id;
    return (
      wishlist.includes(id) ||
      (p.id && wishlist.includes(p.id)) ||
      (p._id && wishlist.includes(p._id)) ||
      (p.id && wishlist.includes(String(p.id))) ||
      (p._id && wishlist.includes(String(p._id)))
    );
  });

  return (
    <div 
      className="animate-fade-in"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: '#ffffff',
        zIndex: 2500,
        overflowY: 'auto',
        overflowX: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}
    >
      {/* 1. TOP NAVBAR (Sticky / Fixed at top) */}
      <div style={{ position: 'sticky', top: 0, zIndex: 1000, width: '100%' }}>
        <Header />
      </div>

      {/* 2. MAIN WISHLIST CONTENT */}
      <main style={{ flex: 1, backgroundColor: '#ffffff', paddingBottom: '90px' }}>
        <div className="container" style={{ maxWidth: '1440px', margin: '0 auto' }}>

          {/* Clean Page Title (Exact Myntra Desktop Spec) */}
          <div style={{
            padding: '28px 0 20px',
            display: 'flex',
            alignItems: 'baseline',
            gap: '8px'
          }}>
            <h1 style={{
              fontSize: '18px',
              fontWeight: '800',
              color: '#282c3f',
              margin: 0,
              textTransform: 'uppercase',
              letterSpacing: '0.4px'
            }}>
              My Wishlist
            </h1>
            <span style={{ fontSize: '15px', color: '#535766', fontWeight: '400' }}>
              {wishlistProducts.length} {wishlistProducts.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          {/* Wishlist Items or Empty State */}
          {wishlistProducts.length === 0 ? (
            <div style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              padding: '90px 24px',
              textAlign: 'center',
              maxWidth: '460px',
              margin: '30px auto',
              border: '1px solid #eaeaec'
            }}>
              <div style={{
                width: '74px',
                height: '74px',
                borderRadius: '50%',
                backgroundColor: '#fff0f3',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 20px auto'
              }}>
                <Heart size={36} style={{ color: '#ff3f6c', fill: 'none' }} />
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#282c3f', marginBottom: '8px' }}>
                YOUR WISHLIST IS EMPTY
              </h3>
              <p style={{ fontSize: '13px', color: '#94969f', lineHeight: 1.6, marginBottom: '24px' }}>
                Add items that you like to your wishlist. Review them anytime and easily move them to the bag.
              </p>
              <button
                type="button"
                onClick={handleClose}
                style={{
                  backgroundColor: '#ff3f6c',
                  color: '#ffffff',
                  border: 'none',
                  padding: '12px 32px',
                  borderRadius: '4px',
                  fontSize: '13px',
                  fontWeight: '800',
                  letterSpacing: '0.5px',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(255, 63, 108, 0.25)',
                  transition: 'transform 0.15s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
              >
                CONTINUE SHOPPING
              </button>
            </div>
          ) : (
            <div className="wishlist-grid" style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))',
              gap: '22px'
            }}>
              {wishlistProducts.map(p => {
                const mrp = p.mrp || Math.round(p.price * 1.35);
                const discount = Math.round(((mrp - p.price) / mrp) * 100);

                return (
                  <div
                    key={p.id || p._id}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: '4px',
                      overflow: 'hidden',
                      border: '1px solid #eaeaec',
                      display: 'flex',
                      flexDirection: 'column',
                      position: 'relative',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
                      transition: 'box-shadow 0.2s ease, transform 0.2s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.boxShadow = '0 6px 18px rgba(0,0,0,0.08)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.03)';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
                  >
                    {/* Subtle Remove Cross (Top-Right) */}
                    <button
                      type="button"
                      onClick={() => {
                        removeFromWishlist(p);
                        showToast(`Removed from Wishlist`, 'info');
                      }}
                      title="Remove from Wishlist"
                      style={{
                        position: 'absolute',
                        top: '10px',
                        right: '10px',
                        width: '26px',
                        height: '26px',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(255, 255, 255, 0.95)',
                        border: '1px solid #d4d5d9',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#535766',
                        zIndex: 10,
                        boxShadow: '0 2px 4px rgba(0,0,0,0.08)'
                      }}
                    >
                      <X size={14} />
                    </button>

                    {/* Product Portrait Image */}
                    <div 
                      onClick={() => {
                        setSelectedProduct(p);
                        setActiveModal('pdp');
                      }}
                      style={{
                        position: 'relative',
                        paddingTop: '130%',
                        overflow: 'hidden',
                        cursor: 'pointer',
                        backgroundColor: '#f8fafc'
                      }}
                    >
                      <img
                        src={p.thumbnail || (p.images && p.images[0])}
                        alt={p.title}
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover'
                        }}
                      />
                    </div>

                    {/* Details Info */}
                    <div style={{ padding: '12px 14px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <div style={{
                        fontSize: '14px',
                        fontWeight: '700',
                        color: '#282c3f',
                        lineHeight: 1.2
                      }}>
                        {p.brand}
                      </div>

                      <div 
                        onClick={() => {
                          setSelectedProduct(p);
                          setActiveModal('pdp');
                        }}
                        style={{
                          fontSize: '12.5px',
                          color: '#535766',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          cursor: 'pointer',
                          marginTop: '4px',
                          marginBottom: '8px'
                        }}
                      >
                        {p.title}
                      </div>

                      {/* Pricing Row */}
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: 'auto', marginBottom: '4px' }}>
                        <span style={{ fontSize: '14px', fontWeight: '700', color: '#282c3f' }}>
                          ₹{p.price.toLocaleString('en-IN')}
                        </span>
                        {mrp > p.price && (
                          <>
                            <span style={{ fontSize: '12px', color: '#94969f', textDecoration: 'line-through' }}>
                              ₹{mrp.toLocaleString('en-IN')}
                            </span>
                            <span style={{ fontSize: '12px', color: '#ff905a', fontWeight: '700' }}>
                              ({discount}% OFF)
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Myntra Standard Full-Width Move to Bag Bar */}
                    <button
                      type="button"
                      onClick={() => {
                        addToCart(p);
                        removeFromWishlist(p);
                        showToast(`Moved "${p.title}" to Bag! 🛍️`, 'success');
                      }}
                      style={{
                        width: '100%',
                        height: '44px',
                        border: 'none',
                        borderTop: '1px solid #eaeaec',
                        backgroundColor: '#ffffff',
                        color: '#ff3f6c',
                        fontSize: '13px',
                        fontWeight: '800',
                        letterSpacing: '0.6px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        textTransform: 'uppercase',
                        transition: 'background-color 0.15s ease, color 0.15s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#ff3f6c';
                        e.currentTarget.style.color = '#ffffff';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = '#ffffff';
                        e.currentTarget.style.color = '#ff3e6c';
                      }}
                    >
                      <ShoppingBag size={14} />
                      MOVE TO BAG
                    </button>
                  </div>
                );
              })}
            </div>
          )}

        </div>
      </main>

      {/* 4. FOOTER */}
      <Footer />
    </div>
  );
};
