import React, { useState } from 'react';
import { 
  X, 
  User, 
  ShieldCheck, 
  Store, 
  Smartphone, 
  Mail, 
  Lock, 
  ArrowRight,
  Eye,
  EyeOff,
  Wand2,
  Check
} from 'lucide-react';
import { useEcom } from '../../context/EcomContext';
import { calculatePasswordStrength, generateStrongPassword } from '../../utils/passwordUtils';

export const AuthModal = () => {
  const { activeModal, setActiveModal, login, register, setViewMode, showToast } = useEcom();

  if (activeModal !== 'auth') return null;

  const [authRole, setAuthRole] = useState('CUSTOMER'); // 'CUSTOMER', 'ADMIN', 'SELLER'
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('Male'); // 'Male', 'Female', 'Other'
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const pwdStrength = calculatePasswordStrength(password);

  const afterLoginRouting = (user) => {
    if (user.role === 'ADMIN') {
      setViewMode('admin');
      setActiveModal(null);
    } else if (user.role === 'SELLER') {
      setViewMode('seller');
      setActiveModal(null);
    } else {
      setViewMode('customer');
      setActiveModal(null);
      showToast(`Welcome back, ${user.name || 'Shopper'}!`, 'success');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    let loggedInUser = null;

    if (isSignup) {
      if (!fullName.trim()) {
        showToast('Please enter your full name', 'warning');
        return;
      }
      if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
        showToast('Please enter a valid email address', 'warning');
        return;
      }
      const digitsOnly = phone.replace(/\D/g, '');
      if (digitsOnly.length < 10) {
        showToast('Please enter a valid 10-digit mobile number', 'warning');
        return;
      }
      if (!gender) {
        showToast('Please select your gender', 'warning');
        return;
      }
      if (!password || password.length < 6) {
        showToast('Password must be at least 6 characters', 'warning');
        return;
      }

      loggedInUser = await register({
        name: fullName.trim(),
        email: email.trim(),
        phone: digitsOnly,
        gender,
        password,
        role: authRole
      });
    } else {
      if (!email.trim()) {
        showToast('Please enter your email address', 'warning');
        return;
      }
      if (!password) {
        showToast('Please enter your password', 'warning');
        return;
      }

      loggedInUser = await login(email.trim(), password, authRole);
    }

    if (loggedInUser) {
      afterLoginRouting(loggedInUser);
    }
  };

  return (
    <div 
      className="auth-modal-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.75)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 3000,
        padding: '16px'
      }}
    >
      <div 
        className="animate-fade-in modal-dialog-responsive auth-modal-card"
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '24px',
          width: '520px',
          maxWidth: '100%',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 25px 60px -15px rgba(0,0,0,0.3)',
          position: 'relative'
        }}
      >
        {/* Top Header Banner */}
        <div 
          className="auth-modal-header"
          style={{
            background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
            color: '#ffffff',
            padding: '20px 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexShrink: 0
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <div style={{
                background: 'linear-gradient(135deg, #ff3e6c 0%, #2874f0 100%)',
                width: '28px',
                height: '28px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontWeight: '900',
                fontSize: '14px'
              }}>
                N
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: '800', margin: 0 }}>
                {isSignup ? 'Create Nexus Account' : 'Nexus Authentication'}
              </h3>
            </div>
            <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>
              {isSignup 
                ? 'Join India\'s premier multi-vendor fashion & electronics marketplace'
                : 'Sign in to manage your orders, bag, and personalized shopping'}
            </p>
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

        {/* Role Selector Tabs (Only shown in Login mode) */}
        {!isSignup && (
          <div 
            className="auth-role-tabs"
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              borderBottom: '1px solid #e2e8f0',
              backgroundColor: '#f8fafc',
              flexShrink: 0
            }}
          >
            {[
              { id: 'CUSTOMER', label: 'Customer', icon: <User size={15} /> },
              { id: 'ADMIN', label: 'Super Admin', icon: <ShieldCheck size={15} /> },
              { id: 'SELLER', label: 'Seller Portal', icon: <Store size={15} /> }
            ].map(r => {
              const isSel = authRole === r.id;
              return (
                <button
                  key={r.id}
                  onClick={() => {
                    setAuthRole(r.id);
                    setEmail('');
                    setPassword('');
                  }}
                  className="auth-role-tab-btn"
                  style={{
                    padding: '12px 10px',
                    fontSize: '12px',
                    fontWeight: isSel ? '800' : '600',
                    color: isSel ? '#0f172a' : '#64748b',
                    backgroundColor: isSel ? '#ffffff' : 'transparent',
                    borderBottom: isSel ? '2px solid #ff3e6c' : '2px solid transparent',
                    borderTop: 'none',
                    borderLeft: 'none',
                    borderRight: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  <span style={{ color: isSel ? '#ff3e6c' : '#94a3b8' }}>{r.icon}</span>
                  <span>{r.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Scrollable Form Body */}
        <div 
          className="auth-modal-body" 
          style={{ 
            padding: '24px',
            overflowY: 'auto',
            flex: 1
          }}
        >
          {authRole === 'SELLER' && !isSignup && (
            <div style={{
              backgroundColor: '#fefce8',
              border: '1px solid #fef08a',
              borderRadius: '8px',
              padding: '10px 12px',
              fontSize: '12px',
              color: '#854d0e',
              marginBottom: '16px',
              lineHeight: '1.4'
            }}>
              <strong>Merchant Notice:</strong> Only verified marketplace sellers can access the Seller Portal. New sellers can only be registered & onboarded by the Marketplace Super Admin.
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* FULL NAME (Registration Only) */}
            {isSignup && (
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                  Full Name <span style={{ color: '#ff3e6c' }}>*</span>
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <User size={16} style={{ position: 'absolute', left: '12px', color: '#94a3b8', pointerEvents: 'none' }} />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Yatin Patel"
                    style={{ 
                      width: '100%', 
                      padding: '11px 14px 11px 38px', 
                      borderRadius: '10px', 
                      border: '1px solid #cbd5e1', 
                      fontSize: '14px',
                      outline: 'none',
                      transition: 'border-color 0.2s'
                    }}
                  />
                </div>
              </div>
            )}

            {/* EMAIL ADDRESS (Both Register & Login) */}
            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                {isSignup 
                  ? 'Email Address' 
                  : authRole === 'CUSTOMER' 
                    ? 'Email Address' 
                    : authRole === 'SELLER' 
                      ? 'Seller Business Email' 
                      : 'Super Admin Email Address'}{' '}
                <span style={{ color: '#ff3e6c' }}>*</span>
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Mail size={16} style={{ position: 'absolute', left: '12px', color: '#94a3b8', pointerEvents: 'none' }} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    isSignup || authRole === 'CUSTOMER'
                      ? 'name@example.com' 
                      : authRole === 'SELLER' 
                        ? 'seller@apexretail.in' 
                        : 'admin@nexus.com'
                  }
                  style={{ 
                    width: '100%', 
                    padding: '11px 14px 11px 38px', 
                    borderRadius: '10px', 
                    border: '1px solid #cbd5e1', 
                    fontSize: '14px',
                    outline: 'none'
                  }}
                />
              </div>
            </div>

            {/* MOBILE NUMBER (Registration Only) */}
            {isSignup && (
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                  Mobile Number <span style={{ color: '#ff3e6c' }}>*</span>
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <div style={{
                    position: 'absolute',
                    left: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    color: '#475569',
                    fontWeight: '700',
                    fontSize: '13px',
                    pointerEvents: 'none'
                  }}>
                    <Smartphone size={15} style={{ color: '#ff3e6c' }} />
                    <span>+91</span>
                    <span style={{ color: '#cbd5e1' }}>|</span>
                  </div>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="98765 43210"
                    style={{ 
                      width: '100%', 
                      padding: '11px 14px 11px 78px', 
                      borderRadius: '10px', 
                      border: '1px solid #cbd5e1', 
                      fontSize: '14px',
                      letterSpacing: '1px',
                      outline: 'none'
                    }}
                  />
                </div>
                <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '3px' }}>
                  10-digit mobile number for order OTP & delivery SMS tracking
                </div>
              </div>
            )}

            {/* GENDER SELECTOR (Registration Only) */}
            {isSignup && (
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                  Gender <span style={{ color: '#ff3e6c' }}>*</span>
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                  {[
                    { id: 'Male', label: 'Male', emoji: '👨' },
                    { id: 'Female', label: 'Female', emoji: '👩' },
                    { id: 'Other', label: 'Other', emoji: '🧑' }
                  ].map(g => {
                    const isSelected = gender === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setGender(g.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          padding: '10px 8px',
                          borderRadius: '10px',
                          border: isSelected ? '2px solid #ff3e6c' : '1px solid #cbd5e1',
                          backgroundColor: isSelected ? 'rgba(255, 62, 108, 0.08)' : '#f8fafc',
                          color: isSelected ? '#ff3e6c' : '#334155',
                          fontWeight: isSelected ? '800' : '600',
                          fontSize: '13px',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        <span>{g.emoji}</span>
                        <span>{g.label}</span>
                        {isSelected && <Check size={14} style={{ strokeWidth: 3 }} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PASSWORD (Both Register & Login) */}
            <div style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <label style={{ fontSize: '12px', fontWeight: '700', color: '#334155' }}>
                  {isSignup ? 'Create Password' : 'Password'}{' '}
                  <span style={{ color: '#ff3e6c' }}>*</span>
                </label>
                {isSignup && (
                  <button
                    type="button"
                    onClick={() => {
                      const generated = generateStrongPassword();
                      setPassword(generated);
                      setShowPassword(true);
                    }}
                    style={{
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      color: '#2563eb',
                      fontSize: '11px',
                      fontWeight: '700',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <Wand2 size={12} />
                    <span>Suggest Strong</span>
                  </button>
                )}
              </div>

              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Lock size={16} style={{ position: 'absolute', left: '12px', color: '#94a3b8', pointerEvents: 'none' }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSignup ? 'Create at least 6 characters' : 'Enter your password'}
                  style={{
                    width: '100%',
                    padding: '11px 42px 11px 38px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    letterSpacing: !showPassword ? '1px' : 'normal',
                    outline: 'none'
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    background: 'none',
                    border: 'none',
                    color: '#64748b',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '4px'
                  }}
                  title={showPassword ? 'Hide Password' : 'Show Password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Password Strength Indicator on Signup */}
              {isSignup && password && (
                <div style={{ marginTop: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontSize: '11px', color: '#64748b' }}>Password Strength:</span>
                    <span style={{ fontSize: '11px', fontWeight: '800', color: pwdStrength.color }}>
                      {pwdStrength.label}
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '5px', backgroundColor: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{
                      width: `${pwdStrength.percentage}%`,
                      height: '100%',
                      backgroundColor: pwdStrength.color,
                      borderRadius: '4px',
                      transition: 'all 0.3s ease'
                    }} />
                  </div>
                </div>
              )}
            </div>

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              className="btn-primary"
              style={{ 
                width: '100%', 
                padding: '13px', 
                fontSize: '14px',
                fontWeight: '800',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                background: authRole === 'SELLER' && !isSignup
                  ? 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)' 
                  : 'linear-gradient(135deg, #ff3e6c 0%, #e11d48 100%)',
                boxShadow: '0 4px 14px rgba(255, 62, 108, 0.3)',
                cursor: 'pointer',
                border: 'none',
                color: '#ffffff'
              }}
            >
              <span>{isSignup ? 'CREATE ACCOUNT' : authRole === 'CUSTOMER' ? 'LOGIN TO ACCOUNT' : `CONTINUE AS ${authRole}`}</span>
              <ArrowRight size={16} />
            </button>
          </form>

          {/* Toggle Login / Signup */}
          {authRole === 'CUSTOMER' ? (
            <div style={{ textAlign: 'center', marginTop: '16px', fontSize: '13px', color: '#64748b' }}>
              {isSignup ? 'Already have an account?' : 'New to Nexus Marketplace?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setIsSignup(!isSignup);
                  setPassword('');
                }}
                style={{ 
                  color: '#ff3e6c', 
                  fontWeight: '800',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '2px 4px',
                  textDecoration: 'underline'
                }}
              >
                {isSignup ? 'Login' : 'Create Free Account'}
              </button>
            </div>
          ) : authRole === 'SELLER' ? (
            <div style={{ textAlign: 'center', marginTop: '16px', fontSize: '12px', color: '#64748b' }}>
              Want to sell on Nexus Marketplace?{' '}
              <span style={{ color: '#16a34a', fontWeight: '700' }}>
                Contact Super Admin to onboard your seller store
              </span>
            </div>
          ) : null}

        </div>

      </div>
    </div>
  );
};
