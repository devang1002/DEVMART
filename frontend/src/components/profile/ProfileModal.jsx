import React, { useState, useEffect } from 'react';
import { 
  X, 
  User, 
  MapPin, 
  ShoppingBag, 
  CreditCard, 
  Heart, 
  Plus, 
  Edit3, 
  CheckCircle2, 
  Truck,
  ShieldCheck,
  LogOut,
  Trash2,
  QrCode,
  RotateCw,
  Smartphone,
  Sparkles,
  Lock
} from 'lucide-react';
import { useEcom } from '../../context/EcomContext';

export const ProfileModal = () => {
  const { 
    activeModal, 
    setActiveModal, 
    profileActiveTab,
    setProfileActiveTab,
    currentUser, 
    updateUserProfile, 
    refreshUserProfile,
    handleAddUpi,
    handleDeleteUpi,
    handleAddCard,
    handleDeleteCard,
    addAddress, 
    deleteAddress,
    orders, 
    setTrackingOrder, 
    wishlist, 
    logout,
    showToast
  } = useEcom();

  if (activeModal !== 'profile') return null;

  const [activeTab, setActiveTab] = useState(profileActiveTab || 'profile'); // 'profile', 'addresses', 'orders', 'cards'

  useEffect(() => {
    if (profileActiveTab) {
      setActiveTab(profileActiveTab);
    }
  }, [profileActiveTab, activeModal]);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    if (setProfileActiveTab) {
      setProfileActiveTab(tabId);
    }
  };

  // Strictly filter orders to only the logged-in customer's own orders
  const myCustomerOrders = React.useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'ADMIN') return orders;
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
  
  // Profile edit form
  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [gender, setGender] = useState(currentUser?.gender || 'Male');
  const [dob, setDob] = useState(currentUser?.dob || '');
  const [alternatePhone, setAlternatePhone] = useState(currentUser?.alternatePhone || '');
  const [city, setCity] = useState(currentUser?.city || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name || '');
      setEmail(currentUser.email || '');
      setPhone(currentUser.phone || '');
      setGender(currentUser.gender || 'Male');
      setDob(currentUser.dob || '');
      setAlternatePhone(currentUser.alternatePhone || '');
      setCity(currentUser.city || '');
    }
  }, [currentUser]);

  // Profile completion score calculation (0% to 100%)
  const profileCompletion = React.useMemo(() => {
    let score = 0;
    const checks = [
      { key: 'name', label: 'Full Name', weight: 20, completed: Boolean(name && name.trim()) },
      { key: 'email', label: 'Email Address', weight: 20, completed: Boolean(email && email.trim()) },
      { key: 'phone', label: 'Mobile Number', weight: 20, completed: Boolean(phone && phone.trim()) },
      { key: 'gender', label: 'Gender', weight: 15, completed: Boolean(gender && gender.trim()) },
      { key: 'dob', label: 'Date of Birth', weight: 15, completed: Boolean(dob && dob.trim()) },
      { key: 'city', label: 'City / Location', weight: 10, completed: Boolean(city && city.trim()) }
    ];
    checks.forEach(c => {
      if (c.completed) score += c.weight;
    });
    return {
      percentage: Math.min(100, score),
      checks,
      isComplete: score >= 100
    };
  }, [name, email, phone, gender, dob, city]);

  useEffect(() => {
    if (activeModal === 'profile' && refreshUserProfile) {
      refreshUserProfile();
    }
  }, [activeModal]);

  // New Address form
  const [showAddAddr, setShowAddAddr] = useState(false);
  const [addrType, setAddrType] = useState('HOME');
  const [recipient, setRecipient] = useState(currentUser?.name || '');
  const [addrPhone, setAddrPhone] = useState(currentUser?.phone || '');
  const [street, setStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [pincode, setPincode] = useState('');

  // New UPI Form
  const [showAddUpi, setShowAddUpi] = useState(false);
  const [newUpiId, setNewUpiId] = useState('');
  const [newUpiProvider, setNewUpiProvider] = useState('Google Pay');
  const [newUpiDefault, setNewUpiDefault] = useState(true);
  const [isSavingUpi, setIsSavingUpi] = useState(false);

  // New Card Form
  const [showAddCard, setShowAddCard] = useState(false);
  const [cardholderName, setCardholderName] = useState(currentUser?.name || '');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiryMonth, setCardExpiryMonth] = useState('08');
  const [cardExpiryYear, setCardExpiryYear] = useState('2028');
  const [cardBankName, setCardBankName] = useState('HDFC Bank');
  const [cardType, setCardType] = useState('Visa');
  const [cardDefault, setCardDefault] = useState(true);
  const [isSavingCard, setIsSavingCard] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      await updateUserProfile({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        gender,
        dob,
        alternatePhone: alternatePhone.trim(),
        city: city.trim()
      });
      if (refreshUserProfile) {
        await refreshUserProfile();
      }
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleCreateAddress = (e) => {
    e.preventDefault();
    if (!street || !addrCity || !pincode) return;
    addAddress({
      type: addrType,
      name: recipient,
      phone: addrPhone,
      street,
      city: addrCity,
      state: 'Gujarat',
      pincode,
      isDefault: false
    });
    setShowAddAddr(false);
    setStreet('');
    setAddrCity('');
    setPincode('');
  };

  const handleSaveUpiSubmit = async (e) => {
    e.preventDefault();
    if (!newUpiId || !newUpiId.includes('@')) {
      showToast('Please enter a valid UPI ID (e.g. yourname@okhdfcbank or user@paytm)', 'error');
      return;
    }
    setIsSavingUpi(true);
    try {
      await handleAddUpi({
        upiId: newUpiId.trim(),
        provider: newUpiProvider,
        isDefault: newUpiDefault
      });
      setNewUpiId('');
      setShowAddUpi(false);
    } finally {
      setIsSavingUpi(false);
    }
  };

  const handleSaveCardSubmit = async (e) => {
    e.preventDefault();
    const cleanNum = cardNumber.replace(/\s+/g, '');
    if (cleanNum.length < 12) {
      showToast('Please enter a valid 16-digit Card Number', 'error');
      return;
    }
    setIsSavingCard(true);
    try {
      await handleAddCard({
        cardholderName: (cardholderName || currentUser?.name || 'Cardholder').trim(),
        cardNumber: cleanNum,
        expiryMonth: cardExpiryMonth,
        expiryYear: cardExpiryYear,
        bankName: cardBankName,
        cardType,
        isDefault: cardDefault
      });
      setCardNumber('');
      setShowAddCard(false);
    } finally {
      setIsSavingCard(false);
    }
  };

  // Purely dynamic user payment methods (empty for new users, filter any obsolete default mocks)
  const savedUpis = (Array.isArray(currentUser?.savedUpi) ? currentUser.savedUpi : [])
    .filter(u => u.id !== 'upi_default' && u.upiId !== 'patel@okaxis');
  const savedCards = (Array.isArray(currentUser?.savedCards) ? currentUser.savedCards : [])
    .filter(c => c.id !== 'card_default' && c.last4 !== '4092');

  return (
    <div 
      className="profile-modal-overlay"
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
        className="animate-fade-in modal-dialog-responsive profile-modal-card"
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '20px',
          width: '740px',
          maxWidth: 'calc(100vw - 24px)',
          minHeight: '520px',
          maxHeight: '90vh',
          boxShadow: '0 25px 60px -15px rgba(0,0,0,0.3)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          position: 'relative'
        }}
      >
        {/* Header - Pinned at top */}
        <div 
          className="profile-modal-header"
          style={{
            backgroundColor: '#0f172a',
            color: '#ffffff',
            padding: '16px 22px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexShrink: 0
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '50%',
              backgroundColor: '#ff3e6c',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              fontWeight: '800',
              boxShadow: '0 4px 12px rgba(255,62,108,0.4)',
              flexShrink: 0
            }}>
              {currentUser?.name ? currentUser.name[0].toUpperCase() : 'U'}
            </div>
            <div className="profile-modal-user-meta" style={{ minWidth: 0, overflow: 'hidden' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h3 style={{ fontSize: '17px', fontWeight: '800', margin: 0 }}>
                  {currentUser?.name || 'Customer Account'}
                </h3>
                <span className="badge-tag" style={{ backgroundColor: '#2563eb', color: '#ffffff', fontSize: '10px' }}>
                  {currentUser?.role || 'CUSTOMER'}
                </span>
                {profileCompletion.isComplete && (
                  <span className="badge-tag" style={{ backgroundColor: '#059669', color: '#ffffff', fontSize: '10px', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                    <ShieldCheck size={11} /> 100% VERIFIED
                  </span>
                )}
              </div>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentUser?.email} {currentUser?.phone ? `• ${currentUser?.phone}` : ''}
              </div>
            </div>
          </div>

          <button
            onClick={() => setActiveModal(null)}
            style={{
              backgroundColor: 'rgba(255,255,255,0.1)',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              border: 'none',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Navigation - Fixed & Pinned right under header */}
        <div 
          className="profile-modal-tabs"
          style={{
            display: 'flex',
            borderBottom: '1px solid #e2e8f0',
            backgroundColor: '#f8fafc',
            padding: '0 16px',
            overflowX: 'auto',
            scrollbarWidth: 'none',
            flexShrink: 0
          }}
        >
          {[
            { id: 'profile', label: 'Personal Profile', icon: <User size={15} /> },
            { id: 'addresses', label: 'Saved Addresses', icon: <MapPin size={15} /> },
            { id: 'orders', label: 'My Orders', icon: <ShoppingBag size={15} /> },
            { id: 'cards', label: 'Cards & UPI', icon: <CreditCard size={15} /> }
          ].map(tab => {
            const isSel = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className="profile-modal-tab-btn"
                style={{
                  padding: '11px 16px',
                  fontSize: '13px',
                  fontWeight: isSel ? '800' : '600',
                  color: isSel ? '#0f172a' : '#64748b',
                  borderBottom: isSel ? '2.5px solid #ff3e6c' : '2.5px solid transparent',
                  backgroundColor: 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  borderTop: 'none',
                  borderLeft: 'none',
                  borderRight: 'none',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0
                }}
              >
                <span style={{ color: isSel ? '#ff3e6c' : '#94a3b8' }}>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Body - Scrollable Container */}
        <div 
          className="profile-modal-body" 
          style={{ 
            padding: '18px 22px',
            flex: 1,
            overflowY: 'auto'
          }}
        >
          
          {/* TAB 1: PERSONAL PROFILE */}
          {activeTab === 'profile' && (
            <div className="profile-form-container" style={{ width: '100%' }}>
              
              {/* Profile Completion Meter (0% to 100%) */}
              <div 
                style={{
                  background: profileCompletion.isComplete 
                    ? 'linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%)' 
                    : 'linear-gradient(135deg, #fff1f2 0%, #f8fafc 100%)',
                  border: profileCompletion.isComplete ? '1.5px solid #a7f3d0' : '1px solid #fed7aa',
                  borderRadius: '12px',
                  padding: '12px 14px',
                  marginBottom: '14px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      backgroundColor: profileCompletion.isComplete ? '#10b981' : '#ff3e6c',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      {profileCompletion.isComplete ? <CheckCircle2 size={16} /> : <Sparkles size={14} />}
                    </div>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span>Profile Completion</span>
                        <span style={{
                          padding: '1px 7px',
                          borderRadius: '10px',
                          fontSize: '11px',
                          fontWeight: '800',
                          backgroundColor: profileCompletion.isComplete ? '#059669' : '#ff3e6c',
                          color: '#ffffff'
                        }}>
                          {profileCompletion.percentage}% Completed
                        </span>
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        {profileCompletion.isComplete
                          ? '🎉 Verified Shopper! Your profile is 100% complete.'
                          : 'Complete remaining details to achieve 100% and unlock fast checkouts.'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Progress Bar Track */}
                <div style={{
                  width: '100%',
                  height: '8px',
                  backgroundColor: '#e2e8f0',
                  borderRadius: '999px',
                  overflow: 'hidden',
                  marginBottom: '9px'
                }}>
                  <div style={{
                    width: `${profileCompletion.percentage}%`,
                    height: '100%',
                    background: profileCompletion.isComplete
                      ? 'linear-gradient(90deg, #10b981, #059669)'
                      : 'linear-gradient(90deg, #ff3e6c 0%, #f59e0b 60%, #10b981 100%)',
                    borderRadius: '999px',
                    transition: 'width 0.4s ease'
                  }} />
                </div>

                {/* Checklist Chips */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                  {profileCompletion.checks.map(c => (
                    <span
                      key={c.key}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        fontSize: '10.5px',
                        fontWeight: '700',
                        padding: '2px 7px',
                        borderRadius: '5px',
                        backgroundColor: c.completed ? '#dcfce7' : '#ffffff',
                        color: c.completed ? '#166534' : '#64748b',
                        border: c.completed ? '1px solid #bbf7d0' : '1px dashed #cbd5e1'
                      }}
                    >
                      {c.completed ? '✓' : `+${c.weight}%`} {c.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Profile Details Form */}
              <form onSubmit={handleSaveProfile}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <h4 style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                    General Profile Information
                  </h4>
                  <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                    User ID: <span style={{ fontFamily: 'monospace', color: '#475569' }}>{currentUser?.id || currentUser?._id || 'Registered User'}</span>
                  </span>
                </div>

                {/* Full Name */}
                <div style={{ marginBottom: '10px' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '3px' }}>
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    placeholder="Enter your full name"
                    onChange={(e) => setName(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>

                {/* Email & Mobile */}
                <div className="profile-form-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px', marginBottom: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '3px' }}>
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      placeholder="e.g. name@example.com"
                      onChange={(e) => setEmail(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '3px' }}>
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      placeholder="e.g. +91 98765 43210"
                      onChange={(e) => setPhone(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                {/* Date of Birth & Alternate Mobile */}
                <div className="profile-form-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px', marginBottom: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '3px' }}>
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '3px' }}>
                      Alternate Mobile Number (Optional)
                    </label>
                    <input
                      type="tel"
                      value={alternatePhone}
                      placeholder="+91 Emergency / Home contact"
                      onChange={(e) => setAlternatePhone(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                {/* City / Location */}
                <div style={{ marginBottom: '10px' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '3px' }}>
                    City / Town Location
                  </label>
                  <input
                    type="text"
                    value={city}
                    placeholder="e.g. Ahmedabad, Mumbai, Bengaluru"
                    onChange={(e) => setCity(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>

                {/* Gender */}
                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '5px' }}>
                    Gender *
                  </label>
                  <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                    {['Male', 'Female', 'Other'].map(g => (
                      <label key={g} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', cursor: 'pointer', fontWeight: gender === g ? '700' : '500', color: gender === g ? '#0f172a' : '#64748b' }}>
                        <input
                          type="radio"
                          name="gender"
                          value={g}
                          checked={gender === g}
                          onChange={() => setGender(g)}
                        />
                        <span>{g}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="profile-form-actions" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    className="btn-primary profile-save-btn"
                    style={{ padding: '9px 20px', fontSize: '13px', opacity: isSavingProfile ? 0.7 : 1 }}
                  >
                    {isSavingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
                  </button>

                  <button
                    type="button"
                    className="profile-logout-btn"
                    onClick={() => {
                      logout();
                      setActiveModal(null);
                    }}
                    style={{
                      padding: '9px 18px',
                      borderRadius: '8px',
                      backgroundColor: '#fef2f2',
                      border: '1px solid #fecaca',
                      color: '#ef4444',
                      fontWeight: '700',
                      fontSize: '13px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      cursor: 'pointer'
                    }}
                  >
                    <LogOut size={14} />
                    <span>Logout</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 2: SAVED ADDRESSES */}
          {activeTab === 'addresses' && (
            <div>
              <div className="profile-tab-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h4 style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                  Saved Delivery Addresses ({currentUser?.addresses?.length || 0})
                </h4>
                <button
                  onClick={() => setShowAddAddr(!showAddAddr)}
                  className="btn-primary"
                  style={{ padding: '8px 16px', fontSize: '12px' }}
                >
                  <Plus size={14} />
                  <span>Add New Address</span>
                </button>
              </div>

              {/* Add Address Form */}
              {showAddAddr && (
                <form 
                  onSubmit={handleCreateAddress}
                  className="profile-address-form"
                  style={{
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: '16px',
                    padding: '20px',
                    marginBottom: '24px'
                  }}
                >
                  <div style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a', marginBottom: '14px' }}>
                    Enter New Shipping Address
                  </div>
                  <div className="profile-address-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', marginBottom: '4px' }}>Recipient Name</label>
                      <input
                        type="text"
                        required
                        value={recipient}
                        onChange={(e) => setRecipient(e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', marginBottom: '4px' }}>Mobile Number</label>
                      <input
                        type="text"
                        required
                        value={addrPhone}
                        onChange={(e) => setAddrPhone(e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                      />
                    </div>
                  </div>

                  <div style={{ marginBottom: '12px' }}>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', marginBottom: '4px' }}>Street / House / Colony</label>
                    <input
                      type="text"
                      required
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      placeholder="e.g. 101, Galaxy Heights, City Road"
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div className="profile-address-grid-3" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px', marginBottom: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', marginBottom: '4px' }}>City</label>
                      <input
                        type="text"
                        required
                        value={addrCity}
                        onChange={(e) => setAddrCity(e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', marginBottom: '4px' }}>PIN Code</label>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', marginBottom: '4px' }}>Type</label>
                      <select
                        value={addrType}
                        onChange={(e) => setAddrType(e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                      >
                        <option value="HOME">Home</option>
                        <option value="OFFICE">Office</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      type="button"
                      onClick={() => setShowAddAddr(false)}
                      className="btn-secondary"
                      style={{ padding: '8px 16px', fontSize: '12px' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-primary"
                      style={{ padding: '8px 18px', fontSize: '12px' }}
                    >
                      Save Address
                    </button>
                  </div>
                </form>
              )}

              {/* Addresses List or Empty State */}
              {(!currentUser?.addresses || currentUser.addresses.length === 0) && !showAddAddr ? (
                <div 
                  style={{ 
                    border: '2px dashed #cbd5e1', 
                    borderRadius: '16px', 
                    padding: '36px 20px', 
                    textAlign: 'center',
                    backgroundColor: '#f8fafc',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '12px 0 20px 0'
                  }}
                >
                  <div 
                    style={{ 
                      width: '56px', 
                      height: '56px', 
                      borderRadius: '50%', 
                      backgroundColor: '#fee2e2', 
                      color: '#ef4444', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center', 
                      marginBottom: '14px' 
                    }}
                  >
                    <MapPin size={28} />
                  </div>
                  <h4 style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', marginBottom: '6px' }}>
                    No Saved Delivery Addresses
                  </h4>
                  <p style={{ fontSize: '13px', color: '#64748b', maxWidth: '360px', margin: '0 auto 16px auto', lineHeight: 1.4 }}>
                    Add a home or work address for lightning fast 1-click checkout and automated delivery tracking.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddAddr(true)}
                    className="btn-primary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '10px 20px', fontSize: '13px', borderRadius: '10px' }}
                  >
                    <Plus size={16} />
                    <span>Add Your First Address</span>
                  </button>
                </div>
              ) : (
                <div className="profile-address-cards-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                  {currentUser?.addresses?.map(addr => (
                    <div
                      key={addr.id}
                      style={{
                        border: '1px solid #e2e8f0',
                        borderRadius: '14px',
                        padding: '16px',
                        backgroundColor: '#ffffff',
                        position: 'relative'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className="badge-tag" style={{ backgroundColor: addr.type === 'HOME' ? '#eff6ff' : '#ecfdf5', color: addr.type === 'HOME' ? '#1d4ed8' : '#059669' }}>
                            {addr.type}
                          </span>
                          {addr.isDefault && (
                            <span style={{ fontSize: '11px', color: '#10b981', fontWeight: '700' }}>
                              ✓ Default Shipping Address
                            </span>
                          )}
                        </div>
                        {deleteAddress && (
                          <button
                            type="button"
                            onClick={() => deleteAddress(addr.id)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#94a3b8',
                              cursor: 'pointer',
                              padding: '4px',
                              borderRadius: '6px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              transition: 'color 0.15s ease'
                            }}
                            title="Delete Address"
                            onMouseEnter={e => e.currentTarget.style.color = '#ef4444'}
                            onMouseLeave={e => e.currentTarget.style.color = '#94a3b8'}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                      <div style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a', marginBottom: '4px' }}>
                        {addr.name}
                      </div>
                      <div style={{ fontSize: '13px', color: '#475569', lineHeight: 1.4, marginBottom: '6px' }}>
                        {addr.street}, {addr.city}, {addr.state} - <strong>{addr.pincode}</strong>
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>
                        Phone: {addr.phone}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: MY ORDERS */}
          {activeTab === 'orders' && (
            <div>
              <h4 style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', marginBottom: '16px' }}>
                Recent Order History ({myCustomerOrders.length})
              </h4>
              {myCustomerOrders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>
                  <ShoppingBag size={40} style={{ margin: '0 auto 12px auto', color: '#cbd5e1' }} />
                  <p>You have not placed any orders yet.</p>
                </div>
              ) : (
                <div className="profile-orders-list" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {myCustomerOrders.map(order => (
                    <div
                      key={order.orderNumber}
                      className="profile-order-card"
                      style={{
                        border: '1px solid #e2e8f0',
                        borderRadius: '12px',
                        padding: '16px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        backgroundColor: '#ffffff'
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a' }}>
                          Master Order #{order.orderNumber}
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                          Split into {order.sellerOrders?.length} Seller Packages • Paid via {order.paymentMethod}
                        </div>
                      </div>

                      <div className="profile-order-actions-row" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '16px', fontWeight: '900', color: '#0f172a' }}>
                            ₹{order.totalAmount?.toLocaleString('en-IN')}
                          </div>
                          <span className="badge-tag" style={{ backgroundColor: '#ecfdf5', color: '#059669' }}>
                            {order.masterStatus}
                          </span>
                        </div>

                        <button
                          onClick={() => {
                            setTrackingOrder(order);
                            setActiveModal('tracking');
                          }}
                          className="btn-secondary"
                          style={{ padding: '8px 14px', fontSize: '12px' }}
                        >
                          <Truck size={14} />
                          <span>Track Order</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: CARDS & UPI (Interactive & Dynamic via API) */}
          {activeTab === 'cards' && (
            <div>
              
              {/* SECTION A: UPI IDS */}
              <div style={{ marginBottom: '36px' }}>
                <div className="profile-tab-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div>
                    <h4 style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                      Saved UPI IDs (Fast 1-Click Checkout)
                    </h4>
                    <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0' }}>
                      Linked directly with your bank for instant UPI autopay
                    </p>
                  </div>

                  <button 
                    onClick={() => setShowAddUpi(!showAddUpi)}
                    className="btn-secondary"
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', fontSize: '12px' }}
                  >
                    <Plus size={15} />
                    <span>{showAddUpi ? 'Cancel' : 'Add UPI ID'}</span>
                  </button>
                </div>

                {/* Add UPI Form */}
                {showAddUpi && (
                  <form 
                    onSubmit={handleSaveUpiSubmit}
                    style={{
                      backgroundColor: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      borderRadius: '16px',
                      padding: '20px',
                      marginBottom: '20px',
                      animation: 'fadeIn 0.2s ease-in-out'
                    }}
                  >
                    <h5 style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a', marginBottom: '14px' }}>
                      Link New UPI ID
                    </h5>
                    
                    <div className="profile-upi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '14px' }}>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                          VPA / UPI ID *
                        </label>
                        <input 
                          type="text" 
                          placeholder="e.g. yourname@okhdfcbank or 9876543210@paytm"
                          value={newUpiId}
                          onChange={(e) => setNewUpiId(e.target.value)}
                          required
                          style={{
                            width: '100%',
                            padding: '9px 12px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            fontSize: '13px',
                            outline: 'none',
                            backgroundColor: '#ffffff',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                          UPI App / Provider
                        </label>
                        <select 
                          value={newUpiProvider}
                          onChange={(e) => setNewUpiProvider(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '9px 12px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            fontSize: '13px',
                            outline: 'none',
                            backgroundColor: '#ffffff',
                            boxSizing: 'border-box'
                          }}
                        >
                          <option value="Google Pay">Google Pay (@okaxis, @okhdfcbank)</option>
                          <option value="PhonePe">PhonePe (@ybl, @ibl)</option>
                          <option value="Paytm">Paytm (@paytm)</option>
                          <option value="BHIM UPI">BHIM UPI (@upi)</option>
                          <option value="Amazon Pay">Amazon Pay (@apl)</option>
                          <option value="Other Bank UPI">Other Bank UPI</option>
                        </select>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#334155', cursor: 'pointer' }}>
                        <input 
                          type="checkbox" 
                          checked={newUpiDefault}
                          onChange={(e) => setNewUpiDefault(e.target.checked)}
                        />
                        <span>Set as primary UPI method for checkout</span>
                      </label>

                      <button 
                        type="submit" 
                        disabled={isSavingUpi}
                        className="btn-primary" 
                        style={{ padding: '8px 20px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}
                      >
                        {isSavingUpi && <RotateCw size={14} className="animate-spin" />}
                        <span>Verify & Save UPI</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* Saved UPI Grid */}
                {savedUpis.length === 0 ? (
                  <div style={{
                    border: '2px dashed #cbd5e1',
                    borderRadius: '16px',
                    padding: '28px 20px',
                    textAlign: 'center',
                    backgroundColor: '#f8fafc'
                  }}>
                    <div style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(37, 99, 235, 0.1)',
                      color: '#2563eb',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 10px'
                    }}>
                      <Smartphone size={20} />
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: '800', color: '#1e293b', marginBottom: '4px' }}>
                      No Saved UPI IDs Yet
                    </div>
                    <p style={{ fontSize: '12px', color: '#64748b', maxWidth: '360px', margin: '0 auto 14px' }}>
                      Add your UPI ID (Google Pay, PhonePe, Paytm, BHIM) for instant 1-click checkout.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAddUpi(true)}
                      className="btn-secondary"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', padding: '7px 14px' }}
                    >
                      <Plus size={14} />
                      <span>Add UPI ID</span>
                    </button>
                  </div>
                ) : (
                  <div className="profile-cards-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
                    {savedUpis.map((upi, i) => (
                      <div 
                        key={upi.id || upi._id || i}
                        style={{
                          border: '1px solid #e2e8f0',
                          borderRadius: '16px',
                          padding: '18px',
                          backgroundColor: '#f8fafc',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                          position: 'relative'
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <Smartphone size={15} style={{ color: '#2563eb' }} />
                              <span style={{ fontSize: '11px', fontWeight: '800', color: '#2563eb', textTransform: 'uppercase' }}>
                                {upi.isDefault ? 'PRIMARY UPI ID' : (upi.provider || 'SAVED UPI')}
                              </span>
                            </div>
                            
                            <button
                              type="button"
                              onClick={() => handleDeleteUpi(upi.id || upi.upiId || upi._id)}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#ef4444',
                                cursor: 'pointer',
                                padding: '4px',
                                borderRadius: '4px',
                                display: 'flex',
                                alignItems: 'center'
                              }}
                              title="Delete UPI ID"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>

                          <div style={{ fontSize: '15px', fontWeight: '800', color: '#0f172a' }}>
                            {upi.upiId}
                          </div>
                        </div>

                        <div style={{ fontSize: '11px', color: '#10b981', fontWeight: '700', marginTop: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <CheckCircle2 size={13} />
                          <span>Verified for 1-Click UPI Autopay</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* SECTION B: CREDIT & DEBIT CARDS */}
              <div>
                <div className="profile-tab-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div>
                    <h4 style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                      Saved Credit & Debit Cards (RBI Tokenized)
                    </h4>
                    <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0' }}>
                      Secure 128-bit card tokenization with end-to-end encryption
                    </p>
                  </div>

                  <button 
                    onClick={() => setShowAddCard(!showAddCard)}
                    className="btn-secondary"
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', fontSize: '12px' }}
                  >
                    <Plus size={15} />
                    <span>{showAddCard ? 'Cancel' : 'Add New Card'}</span>
                  </button>
                </div>

                {/* Add Card Form */}
                {showAddCard && (
                  <form 
                    onSubmit={handleSaveCardSubmit}
                    style={{
                      backgroundColor: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      borderRadius: '16px',
                      padding: '20px',
                      marginBottom: '20px',
                      animation: 'fadeIn 0.2s ease-in-out'
                    }}
                  >
                    <h5 style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a', marginBottom: '14px' }}>
                      Add New Credit / Debit Card
                    </h5>

                    <div className="profile-upi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '14px' }}>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                          Name on Card *
                        </label>
                        <input 
                          type="text" 
                          placeholder="e.g. Yatin Patel"
                          value={cardholderName}
                          onChange={(e) => setCardholderName(e.target.value)}
                          required
                          style={{
                            width: '100%',
                            padding: '9px 12px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            fontSize: '13px',
                            outline: 'none',
                            backgroundColor: '#ffffff',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                          Card Number (16 Digits) *
                        </label>
                        <input 
                          type="text" 
                          placeholder="4532 •••• •••• 4092"
                          maxLength={19}
                          value={cardNumber}
                          onChange={(e) => {
                            const v = e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim();
                            setCardNumber(v);
                          }}
                          required
                          style={{
                            width: '100%',
                            padding: '9px 12px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            fontSize: '13px',
                            letterSpacing: '1px',
                            outline: 'none',
                            backgroundColor: '#ffffff',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>
                    </div>

                    <div className="profile-card-expiry-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '12px', marginBottom: '16px' }}>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                          Issuing Bank
                        </label>
                        <select
                          value={cardBankName}
                          onChange={(e) => setCardBankName(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '9px 10px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            fontSize: '12px',
                            backgroundColor: '#ffffff',
                            boxSizing: 'border-box'
                          }}
                        >
                          <option value="HDFC Bank">HDFC Bank</option>
                          <option value="ICICI Bank">ICICI Bank</option>
                          <option value="State Bank of India">State Bank of India (SBI)</option>
                          <option value="Axis Bank">Axis Bank</option>
                          <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                          <option value="Other Bank">Other Bank</option>
                        </select>
                      </div>

                      <div>
                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                          Card Network
                        </label>
                        <select
                          value={cardType}
                          onChange={(e) => setCardType(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '9px 10px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            fontSize: '12px',
                            backgroundColor: '#ffffff',
                            boxSizing: 'border-box'
                          }}
                        >
                          <option value="Visa">Visa</option>
                          <option value="Mastercard">Mastercard</option>
                          <option value="RuPay">RuPay</option>
                          <option value="American Express">American Express</option>
                        </select>
                      </div>

                      <div>
                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                          Expiry Month
                        </label>
                        <select
                          value={cardExpiryMonth}
                          onChange={(e) => setCardExpiryMonth(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '9px 10px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            fontSize: '12px',
                            backgroundColor: '#ffffff',
                            boxSizing: 'border-box'
                          }}
                        >
                          {['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map(m => (
                            <option key={m} value={m}>{m}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                          Expiry Year
                        </label>
                        <select
                          value={cardExpiryYear}
                          onChange={(e) => setCardExpiryYear(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '9px 10px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            fontSize: '12px',
                            backgroundColor: '#ffffff',
                            boxSizing: 'border-box'
                          }}
                        >
                          {['2025', '2026', '2027', '2028', '2029', '2030', '2031', '2032', '2033', '2034', '2035'].map(y => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#16a34a', fontWeight: '600' }}>
                        <Lock size={14} />
                        <span>Secured via RBI compliant tokenization guidelines</span>
                      </div>

                      <button 
                        type="submit" 
                        disabled={isSavingCard}
                        className="btn-primary" 
                        style={{ padding: '8px 20px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}
                      >
                        {isSavingCard && <RotateCw size={14} className="animate-spin" />}
                        <span>Save Card Securely</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* Saved Cards Grid */}
                {savedCards.length === 0 ? (
                  <div style={{
                    border: '2px dashed #cbd5e1',
                    borderRadius: '16px',
                    padding: '28px 20px',
                    textAlign: 'center',
                    backgroundColor: '#f8fafc'
                  }}>
                    <div style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(255, 62, 108, 0.1)',
                      color: '#ff3e6c',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 10px'
                    }}>
                      <CreditCard size={20} />
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: '800', color: '#1e293b', marginBottom: '4px' }}>
                      No Saved Cards Yet
                    </div>
                    <p style={{ fontSize: '12px', color: '#64748b', maxWidth: '360px', margin: '0 auto 14px' }}>
                      Save your Credit or Debit Card securely with RBI-compliant tokenization for instant checkout.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAddCard(true)}
                      className="btn-secondary"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', padding: '7px 14px' }}
                    >
                      <Plus size={14} />
                      <span>Add New Card</span>
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
                    {savedCards.map((c, idx) => (
                      <div 
                        key={c.id || c._id || idx}
                        style={{
                          border: '1px solid #e2e8f0',
                          borderRadius: '16px',
                          padding: '18px',
                          backgroundColor: '#f8fafc',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                            <span style={{ fontSize: '11px', fontWeight: '800', color: '#475569', textTransform: 'uppercase' }}>
                              {c.bankName} {c.cardType}
                            </span>

                            <button
                              type="button"
                              onClick={() => handleDeleteCard(c.id || c.last4 || c._id)}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#ef4444',
                                cursor: 'pointer',
                                padding: '4px',
                                borderRadius: '4px',
                                display: 'flex',
                                alignItems: 'center'
                              }}
                              title="Delete Card"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>

                          <div style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', letterSpacing: '1px', margin: '4px 0' }}>
                            {c.cardNumberMasked || `•••• •••• •••• ${c.last4}`}
                          </div>
                          {c.cardholderName && (
                            <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>
                              {c.cardholderName}
                            </div>
                          )}
                        </div>

                        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span>Expires {c.expiryMonth}/{c.expiryYear}</span>
                          <span style={{ color: '#0284c7', fontWeight: '700' }}>• RBI Tokenized</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
};
