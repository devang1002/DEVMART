import React from 'react';
import { 
  User, 
  ShoppingBag, 
  Heart, 
  Gift, 
  HelpCircle, 
  CreditCard, 
  Tag, 
  MapPin, 
  LogOut, 
  Sparkles,
  ChevronRight,
  ShieldCheck,
  Building,
  Store
} from 'lucide-react';
import { useEcom } from '../../context/EcomContext';

export const ProfileDropdown = ({ isOpen, onClose }) => {
  const { 
    currentUser, 
    logout, 
    setActiveModal, 
    openProfile,
    wishlist, 
    orders, 
    setTrackingOrder,
    viewMode,
    setViewMode 
  } = useEcom();

  // Strictly filter orders to only the logged-in customer's own orders
  const myCustomerOrders = React.useMemo(() => {
    if (!currentUser) return [];
    const userEmail = (currentUser.email || '').toLowerCase().trim();
    const userPhone = (currentUser.phone || '').trim();
    const userId = currentUser.id || currentUser._id;
    return (orders || []).filter(o => {
      const oEmail = (o.customerEmail || o.customer?.email || o.shippingAddress?.email || o.email || '').toLowerCase().trim();
      const oPhone = (o.customerPhone || o.customer?.phone || o.shippingAddress?.phone || o.phone || '').trim();
      const oUserId = o.userId || o.customer?.id || o.customerId;
      return (userEmail && oEmail === userEmail) || (userId && oUserId === userId) || (userPhone && oPhone && oPhone === userPhone);
    });
  }, [orders, currentUser]);

  if (!isOpen) return null;

  const handleOpenAuth = () => {
    setActiveModal('auth');
    onClose();
  };

  const handleOpenProfileTab = (tab = 'profile') => {
    if (openProfile) {
      openProfile(tab);
    } else {
      setActiveModal('profile');
    }
    onClose();
  };

  const handleOpenProfile = () => {
    handleOpenProfileTab('profile');
  };

  const handleOpenOrders = () => {
    setActiveModal('orders');
    onClose();
  };

  const handleOpenWishlist = () => {
    setActiveModal('wishlist');
    onClose();
  };

  return (
    <div 
      className="animate-fade-in header-profile-dropdown"
      style={{
        position: 'absolute',
        top: 'calc(100% + 8px)',
        right: '-30px',
        width: '290px',
        backgroundColor: '#ffffff',
        borderRadius: '8px',
        boxShadow: '0 15px 35px rgba(0,0,0,0.18), 0 5px 15px rgba(0,0,0,0.08)',
        border: '1px solid #e2e8f0',
        zIndex: 1000,
        overflow: 'hidden',
        color: '#0f172a',
        textAlign: 'left'
      }}
    >
      {/* Top Welcome / User Card (Exact Myntra layout) */}
      <div style={{ padding: '20px 20px 16px 20px', borderBottom: '1px solid #f1f5f9' }}>
        {currentUser ? (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
              <div style={{ fontSize: '15px', fontWeight: '800', color: '#0f172a' }}>
                Hello, {currentUser.name}
              </div>
              <span className="badge-tag" style={{ backgroundColor: '#eff6ff', color: '#2563eb', fontSize: '10px' }}>
                {currentUser.role}
              </span>
            </div>
            <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '14px' }}>
              {currentUser.phone || currentUser.email}
            </div>

            <button
              onClick={handleOpenProfile}
              style={{
                width: '100%',
                padding: '9px',
                border: '1px solid #ff3e6c',
                backgroundColor: '#fff0f3',
                color: '#ff3e6c',
                borderRadius: '4px',
                fontSize: '12px',
                fontWeight: '800',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <span>VIEW / EDIT PROFILE</span>
              <ChevronRight size={14} />
            </button>
          </div>
        ) : (
          <div>
            <div style={{ fontSize: '15px', fontWeight: '800', color: '#0f172a', marginBottom: '2px' }}>
              Welcome
            </div>
            <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '14px' }}>
              To access account and manage orders
            </div>

            <button
              onClick={handleOpenAuth}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #ff3e6c',
                backgroundColor: '#ffffff',
                color: '#ff3e6c',
                borderRadius: '4px',
                fontSize: '13px',
                fontWeight: '800',
                letterSpacing: '0.5px',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#ff3e6c';
                e.currentTarget.style.color = '#ffffff';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#ffffff';
                e.currentTarget.style.color = '#ff3e6c';
              }}
            >
              LOGIN / SIGNUP
            </button>
          </div>
        )}
      </div>

      {/* Middle Menu Items: Strictly Role-Aware */}
      <div style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
        {/* CUSTOMER MENU */}
        {(!currentUser || currentUser.role === 'CUSTOMER') && (
          <>
            <button
              onClick={handleOpenOrders}
              style={{
                width: '100%',
                padding: '8px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '13px',
                color: '#334155',
                fontWeight: '500',
                background: 'none',
                border: 'none',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <span>My Orders</span>
              {currentUser && myCustomerOrders.length > 0 && (
                <span style={{ fontSize: '11px', color: '#ff3e6c', fontWeight: '700' }}>
                  {myCustomerOrders.length}
                </span>
              )}
            </button>

            <button
              onClick={handleOpenWishlist}
              style={{
                width: '100%',
                padding: '8px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '13px',
                color: '#334155',
                fontWeight: '500',
                background: 'none',
                border: 'none',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <span>My Wishlist</span>
              {wishlist.length > 0 && (
                <span style={{ fontSize: '11px', color: '#ff3e6c', fontWeight: '700' }}>
                  {wishlist.length}
                </span>
              )}
            </button>
          </>
        )}

        {/* ADMIN MENU (No shopping bag or wishlist) */}
        {currentUser?.role === 'ADMIN' && (
          <>
            <button
              onClick={() => {
                setViewMode('admin');
                onClose();
              }}
              style={{
                width: '100%',
                padding: '8px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                color: '#0284c7',
                fontWeight: '700',
                background: 'none',
                border: 'none',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f0f9ff'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <ShieldCheck size={15} />
              <span>Admin Hub & Metrics</span>
            </button>

            <button
              onClick={() => {
                setViewMode('admin');
                onClose();
              }}
              style={{
                width: '100%',
                padding: '8px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                color: '#334155',
                fontWeight: '600',
                background: 'none',
                border: 'none',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <Tag size={15} />
              <span>Categories & Commissions</span>
            </button>
          </>
        )}

        {/* SELLER MENU (No customer wishlist) */}
        {currentUser?.role === 'SELLER' && (
          <>
            <button
              onClick={() => {
                setViewMode('seller');
                onClose();
              }}
              style={{
                width: '100%',
                padding: '8px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                color: '#059669',
                fontWeight: '700',
                background: 'none',
                border: 'none',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f0fdf4'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <Store size={15} />
              <span>{currentUser.tradeName || 'Seller'} Portal</span>
            </button>

            <button
              onClick={() => {
                setViewMode('seller');
                onClose();
              }}
              style={{
                width: '100%',
                padding: '8px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                color: '#334155',
                fontWeight: '600',
                background: 'none',
                border: 'none',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <ShoppingBag size={15} />
              <span>My Store Inventory</span>
            </button>
          </>
        )}

        <button
          onClick={() => {
            setActiveModal('giftcards');
            onClose();
          }}
          style={{
            width: '100%',
            padding: '8px 20px',
            display: 'flex',
            alignItems: 'center',
            fontSize: '13px',
            color: '#334155',
            fontWeight: '500',
            background: 'none',
            border: 'none',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
        >
          <span>Gift Cards</span>
        </button>

        <button
          onClick={() => {
            setActiveModal('contact');
            onClose();
          }}
          style={{
            width: '100%',
            padding: '8px 20px',
            display: 'flex',
            alignItems: 'center',
            fontSize: '13px',
            color: '#334155',
            fontWeight: '500',
            background: 'none',
            border: 'none',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
        >
          <span>Contact Us</span>
        </button>

        <div style={{
          padding: '8px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '13px',
          color: '#334155',
          fontWeight: '500',
          cursor: 'pointer'
        }}
        onClick={() => {
          setActiveModal('insider');
          onClose();
        }}
        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
        >
          <span>Nexus Insider</span>
          <span style={{
            backgroundColor: '#ff3e6c',
            color: '#ffffff',
            fontSize: '10px',
            fontWeight: '800',
            fontStyle: 'italic',
            padding: '1px 6px',
            borderRadius: '4px'
          }}>
            New
          </span>
        </div>
      </div>

      {/* Bottom Items: Credit, Coupons, Saved Cards, Addresses */}
      <div style={{ padding: '8px 0' }}>
        <button
          onClick={() => {
            setActiveModal('giftcards');
            onClose();
          }}
          style={{
            width: '100%',
            padding: '8px 20px',
            display: 'flex',
            alignItems: 'center',
            fontSize: '13px',
            color: '#334155',
            fontWeight: '500',
            background: 'none',
            border: 'none',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
        >
          <span>Nexus Credit (₹500 Available)</span>
        </button>

        <button
          onClick={() => {
            setActiveModal('coupons');
            onClose();
          }}
          style={{
            width: '100%',
            padding: '8px 20px',
            display: 'flex',
            alignItems: 'center',
            fontSize: '13px',
            color: '#334155',
            fontWeight: '500',
            background: 'none',
            border: 'none',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
        >
          <span>Coupons</span>
        </button>

        <button
          onClick={() => handleOpenProfileTab('cards')}
          style={{
            width: '100%',
            padding: '8px 20px',
            display: 'flex',
            alignItems: 'center',
            fontSize: '13px',
            color: '#334155',
            fontWeight: '500'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
        >
          <span>Saved Cards</span>
        </button>

        <button
          onClick={() => handleOpenProfileTab('cards')}
          style={{
            width: '100%',
            padding: '8px 20px',
            display: 'flex',
            alignItems: 'center',
            fontSize: '13px',
            color: '#334155',
            fontWeight: '500'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
        >
          <span>Saved VPA (UPI)</span>
        </button>

        <button
          onClick={() => handleOpenProfileTab('addresses')}
          style={{
            width: '100%',
            padding: '8px 20px',
            display: 'flex',
            alignItems: 'center',
            fontSize: '13px',
            color: '#334155',
            fontWeight: '500'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
        >
          <span>Saved Addresses</span>
        </button>

        {/* Role-Specific Portal Navigation */}
        <div style={{ borderTop: '1px solid #f1f5f9', marginTop: '6px', paddingTop: '6px' }}>
          {/* If ADMIN */}
          {currentUser?.role === 'ADMIN' && (
            <>
              {viewMode !== 'admin' && (
                <button
                  onClick={() => {
                    setViewMode('admin');
                    onClose();
                  }}
                  style={{
                    width: '100%',
                    padding: '8px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '13px',
                    color: '#2563eb',
                    fontWeight: '700',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#eff6ff'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  <ShieldCheck size={15} />
                  <span>⚡ Super Admin Command Center</span>
                </button>
              )}

              {viewMode !== 'customer' && (
                <button
                  onClick={() => {
                    setViewMode('customer');
                    onClose();
                  }}
                  style={{
                    width: '100%',
                    padding: '8px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '13px',
                    color: '#ff3e6c',
                    fontWeight: '700',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#fff1f2'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  <ShoppingBag size={15} />
                  <span>🛍️ Preview Customer Storefront</span>
                </button>
              )}

              <button
                onClick={() => {
                  setActiveModal('addSeller');
                  onClose();
                }}
                style={{
                  width: '100%',
                  padding: '8px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  fontSize: '13px',
                  color: '#0891b2',
                  fontWeight: '600',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#ecfeff'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <Building size={15} />
                <span>+ Onboard / Register New Seller</span>
              </button>
            </>
          )}

          {/* If SELLER */}
          {currentUser?.role === 'SELLER' && (
            <>
              {viewMode !== 'seller' && (
                <button
                  onClick={() => {
                    setViewMode('seller');
                    onClose();
                  }}
                  style={{
                    width: '100%',
                    padding: '8px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '13px',
                    color: '#059669',
                    fontWeight: '700',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#ecfdf5'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  <Store size={15} />
                  <span>🏪 My Dedicated Seller Portal</span>
                </button>
              )}

              {viewMode !== 'customer' && (
                <button
                  onClick={() => {
                    setViewMode('customer');
                    onClose();
                  }}
                  style={{
                    width: '100%',
                    padding: '8px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '13px',
                    color: '#ff3e6c',
                    fontWeight: '700',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#fff1f2'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  <ShoppingBag size={15} />
                  <span>🛍️ Preview Customer Storefront</span>
                </button>
              )}
            </>
          )}
        </div>

        {currentUser && (
          <div style={{ borderTop: '1px solid #f1f5f9', marginTop: '6px', paddingTop: '6px' }}>
            <button
              onClick={() => {
                logout();
                onClose();
              }}
              style={{
                width: '100%',
                padding: '8px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                color: '#ef4444',
                fontWeight: '700'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#fef2f2'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <LogOut size={14} />
              <span>LOGOUT</span>
            </button>
          </div>
        )}
      </div>

    </div>
  );
};
