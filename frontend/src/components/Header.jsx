import React, { useState, useRef, useEffect } from 'react';
import { 
  ShoppingBag, 
  Heart, 
  Search, 
  ShieldCheck, 
  PackageCheck, 
  Store, 
  User, 
  Sparkles,
  ChevronDown,
  X
} from 'lucide-react';
import { useEcom } from '../context/EcomContext';
import { ProfileDropdown } from './profile/ProfileDropdown';

export const Header = () => {
  const { 
    searchQuery, 
    setSearchQuery, 
    cartItems, 
    wishlist, 
    setActiveModal, 
    viewMode, 
    setViewMode, 
    orders,
    setTrackingOrder,
    getCartTotals,
    currentUser,
    setSelectedProduct,
    searchProductsAPI
  } = useEcom();

  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const cartTotals = getCartTotals();
  const profileRef = useRef(null);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchProductsAPI && searchQuery.trim()) {
      searchProductsAPI(searchQuery.trim());
    }
  };

  // Dynamic Role checks
  const isAdmin = currentUser?.role === 'ADMIN';
  const isSeller = currentUser?.role === 'SELLER';
  const isCustomer = !currentUser || currentUser.role === 'CUSTOMER';

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  return (
    <header className="glass-header" style={{ position: 'relative', zIndex: 100 }}>

      {/* Main Navigation Bar */}
      <div style={{ padding: '12px 0' }}>
        <div className="container header-nav-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '20px' }}>
          
          {/* Logo */}
          <div className="header-logo-section" style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
            <div 
              onClick={() => {
                setViewMode('customer');
                if (setSelectedProduct) setSelectedProduct(null);
                if (setActiveModal) setActiveModal(null);
              }} 
              style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <div style={{
                background: 'linear-gradient(135deg, #ff3e6c 0%, #2874f0 100%)',
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontWeight: '900',
                fontSize: '20px',
                boxShadow: '0 4px 12px rgba(255, 62, 108, 0.4)'
              }}>
                N
              </div>
              <div>
                <span style={{ fontSize: '20px', fontWeight: '800', color: '#ffffff', letterSpacing: '-0.5px' }}>
                  NEXUS
                </span>
                <span style={{ fontSize: '10px', display: 'block', color: '#94a3b8', marginTop: '-4px', fontWeight: '600', letterSpacing: '1px' }}>
                  MARKETPLACE
                </span>
              </div>
            </div>
          </div>

          {/* Search Bar with live HTTP API submission */}
          <div className="header-search-section" style={{ flex: 1, maxWidth: 'clamp(500px, 48vw, 920px)', position: 'relative' }}>
            <form 
              onSubmit={handleSearchSubmit}
              style={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: '#ffffff',
                borderRadius: '8px',
                overflow: 'hidden',
                boxShadow: '0 4px 15px rgba(0,0,0,0.15)',
                border: '2px solid transparent',
                transition: 'border 0.2s'
              }}
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for products, brands, sneakers, iPhones, sunglasses..."
                style={{
                  flex: 1,
                  padding: '11px 16px',
                  border: 'none',
                  outline: 'none',
                  fontSize: '14px',
                  color: '#0f172a'
                }}
              />
              <button 
                type="submit"
                style={{
                  backgroundColor: '#ff9900',
                  color: '#0f172a',
                  padding: '11px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '700',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                <Search size={18} />
              </button>
            </form>
          </div>

          {/* User Controls: Exact Myntra Profile, Wishlist, Bag */}
          <div className="header-actions-section" style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
            
            {/* Role-Specific Portal Switchers & Status Badges */}
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              {/* ADMIN ROLE CONTROLS */}
              {isAdmin && (
                <>
                  {viewMode === 'admin' ? (
                    <button
                      onClick={() => setViewMode('customer')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        background: 'linear-gradient(135deg, #ff3e6c 0%, #e11d48 100%)',
                        color: '#ffffff',
                        border: 'none',
                        fontSize: '11px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        boxShadow: '0 2px 8px rgba(255, 62, 108, 0.3)'
                      }}
                      title="Preview how customers view the marketplace"
                    >
                      <ShoppingBag size={14} />
                      <span>Preview Storefront</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => setViewMode('admin')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 14px',
                        borderRadius: '8px',
                        backgroundColor: '#0284c7',
                        color: '#ffffff',
                        border: 'none',
                        fontSize: '11px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        boxShadow: '0 2px 8px rgba(2, 132, 199, 0.4)'
                      }}
                    >
                      <ShieldCheck size={14} />
                      <span>Return to Admin Hub</span>
                    </button>
                  )}
                </>
              )}

              {/* SELLER ROLE CONTROLS */}
              {isSeller && (
                <>
                  {viewMode === 'seller' ? (
                    <button
                      onClick={() => setViewMode('customer')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        background: 'linear-gradient(135deg, #ff3e6c 0%, #e11d48 100%)',
                        color: '#ffffff',
                        border: 'none',
                        fontSize: '11px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        boxShadow: '0 2px 8px rgba(255, 62, 108, 0.3)'
                      }}
                      title="Preview live marketplace products"
                    >
                      <ShoppingBag size={14} />
                      <span>Preview Storefront</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => setViewMode('seller')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 14px',
                        borderRadius: '8px',
                        backgroundColor: '#059669',
                        color: '#ffffff',
                        border: 'none',
                        fontSize: '11px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        boxShadow: '0 2px 8px rgba(5, 150, 105, 0.4)'
                      }}
                    >
                      <Store size={14} />
                      <span>Return to Seller Portal</span>
                    </button>
                  )}
                </>
              )}

              {/* CUSTOMER CONTROLS: Strictly no seller portal access */}
              {isCustomer && viewMode !== 'customer' && (
                <button
                  onClick={() => setViewMode('customer')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 14px',
                    borderRadius: '8px',
                    background: 'linear-gradient(135deg, #ff3e6c 0%, #e11d48 100%)',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: '11px',
                    fontWeight: '800',
                    cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(255, 62, 108, 0.3)'
                  }}
                  title="Back to Customer Marketplace"
                >
                  <ShoppingBag size={14} />
                  <span>Back to Store</span>
                </button>
              )}
            </div>

            {/* Profile Dropdown Container */}
            <div 
              ref={profileRef}
              style={{ position: 'relative' }}
              onMouseEnter={() => setShowProfileDropdown(true)}
            >
              <button
                onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  color: '#f8fafc',
                  gap: '2px',
                  cursor: 'pointer',
                  background: 'none',
                  border: 'none'
                }}
              >
                <div style={{ position: 'relative' }}>
                  <User size={22} style={{ color: currentUser ? '#38bdf8' : '#cbd5e1' }} />
                  {currentUser && (
                    <span style={{
                      position: 'absolute',
                      bottom: '-2px',
                      right: '-2px',
                      backgroundColor: isAdmin ? '#38bdf8' : isSeller ? '#4ade80' : '#10b981',
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      border: '1px solid #0f172a'
                    }} />
                  )}
                </div>
                <span style={{ fontSize: '11px', fontWeight: '600' }}>
                  {currentUser ? currentUser.name.split(' ')[0] : 'Profile'}
                </span>
              </button>

              {/* Exact Myntra Dropdown */}
              <ProfileDropdown 
                isOpen={showProfileDropdown} 
                onClose={() => setShowProfileDropdown(false)} 
              />
            </div>

            {/* CUSTOMER ONLY: Wishlist and Shopping Bag */}
            {isCustomer ? (
              <>
                {/* Wishlist Button */}
                <button
                  onClick={() => setActiveModal('wishlist')}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    color: '#f8fafc',
                    position: 'relative',
                    gap: '2px',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ position: 'relative' }}>
                    <Heart size={22} style={{ color: wishlist.length > 0 ? '#ff3e6c' : '#cbd5e1' }} />
                    {wishlist.length > 0 && (
                      <span style={{
                        position: 'absolute',
                        top: '-6px',
                        right: '-8px',
                        backgroundColor: '#ff3e6c',
                        color: '#ffffff',
                        fontSize: '10px',
                        fontWeight: '800',
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        {wishlist.length}
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: '11px', fontWeight: '600' }}>Wishlist</span>
                </button>

                {/* Multi-Seller Bag Button */}
                <button
                  onClick={() => setActiveModal('cart')}
                  className="header-bag-btn"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    backgroundColor: 'rgba(255, 62, 108, 0.15)',
                    border: '1px solid rgba(255, 62, 108, 0.4)',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    color: '#ffffff',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ position: 'relative' }}>
                    <ShoppingBag size={22} style={{ color: '#ff3e6c' }} />
                    {cartTotals.totalCount > 0 && (
                      <span style={{
                        position: 'absolute',
                        top: '-7px',
                        right: '-8px',
                        backgroundColor: '#ff3e6c',
                        color: '#ffffff',
                        fontSize: '11px',
                        fontWeight: '800',
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 2px 5px rgba(255,62,108,0.5)'
                      }}>
                        {cartTotals.totalCount}
                      </span>
                    )}
                  </div>
                  <div className="header-bag-text" style={{ textAlign: 'left', lineHeight: 1.1 }}>
                    <div style={{ fontSize: '10px', color: '#cbd5e1', fontWeight: '500' }}>Bag Total</div>
                    <div style={{ fontSize: '13px', fontWeight: '800', color: '#ff3e6c' }}>
                      ₹{cartTotals.grandTotal.toLocaleString('en-IN')}
                    </div>
                  </div>
                </button>
              </>
            ) : isAdmin ? (
              /* ADMIN ACTIVE ROLE BADGE (No Customer Bag / Wishlist) */
              <div 
                onClick={() => setViewMode('admin')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  backgroundColor: 'rgba(56, 189, 248, 0.12)',
                  border: '1px solid rgba(56, 189, 248, 0.35)',
                  padding: '7px 14px',
                  borderRadius: '8px',
                  cursor: 'pointer'
                }}
              >
                <ShieldCheck size={18} style={{ color: '#38bdf8' }} />
                <div>
                  <div style={{ fontSize: '9px', color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Role Active
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: '800', color: '#38bdf8' }}>
                    Super Admin Console
                  </div>
                </div>
              </div>
            ) : isSeller ? (
              /* SELLER ACTIVE ROLE BADGE (No Customer Bag / Wishlist) */
              <div 
                onClick={() => setViewMode('seller')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  backgroundColor: 'rgba(74, 222, 128, 0.12)',
                  border: '1px solid rgba(74, 222, 128, 0.35)',
                  padding: '7px 14px',
                  borderRadius: '8px',
                  cursor: 'pointer'
                }}
              >
                <Store size={18} style={{ color: '#4ade80' }} />
                <div>
                  <div style={{ fontSize: '9px', color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Merchant Portal
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: '800', color: '#4ade80' }}>
                    {currentUser.tradeName || 'Verified Seller'}
                  </div>
                </div>
              </div>
            ) : null}
          </div>

        </div>
      </div>
    </header>
  );
};

