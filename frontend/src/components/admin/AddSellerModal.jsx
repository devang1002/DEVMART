import React, { useState } from 'react';
import { 
  X, 
  Store, 
  Building, 
  Mail, 
  Phone, 
  CreditCard, 
  ShieldCheck, 
  Percent, 
  CheckCircle2,
  Calendar,
  Clock,
  Sparkles,
  Eye,
  EyeOff,
  Wand2
} from 'lucide-react';
import { useEcom } from '../../context/EcomContext';
import { calculatePasswordStrength, generateStrongPassword } from '../../utils/passwordUtils';

export const AddSellerModal = () => {
  const { activeModal, setActiveModal, handleAddNewSeller, currentUser, showToast } = useEcom();

  if (activeModal !== 'addSeller') return null;

  const [tradeName, setTradeName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [gstin, setGstin] = useState('27AAACR9921D1Z4');
  const [pan, setPan] = useState('AAACR9921D');
  const [commissionRate, setCommissionRate] = useState('12');
  const [commissionCycle, setCommissionCycle] = useState('QUARTERLY'); // 'QUARTERLY' | 'MONTHLY' | 'YEARLY'
  const [bankAccount, setBankAccount] = useState('992817441029');
  const [ifsc, setIfsc] = useState('HDFC0000123');
  const [bankName, setBankName] = useState('HDFC Bank Ltd');
  const [bankHolder, setBankHolder] = useState('');
  const [password, setPassword] = useState('seller123');
  const [showPassword, setShowPassword] = useState(false);

  const pwdStrength = calculatePasswordStrength(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!tradeName || !email || !phone) return;

    const cleanEmail = email.toLowerCase().trim();
    if (cleanEmail === 'admin@nexus.com' || (currentUser?.role === 'ADMIN' && cleanEmail === currentUser?.email?.toLowerCase()?.trim())) {
      showToast('Cannot use Super Admin email address for seller onboarding. Please enter the merchant partner’s own business email.', 'error');
      return;
    }

    const cycleMonths = commissionCycle === 'MONTHLY' ? 1 : commissionCycle === 'YEARLY' ? 12 : 3;

    const newSeller = await handleAddNewSeller({
      tradeName,
      businessName: businessName || tradeName,
      email: cleanEmail,
      phone,
      gstin,
      pan,
      commissionRate: Number(commissionRate) || 12,
      commissionCycle,
      settlementCycle: commissionCycle,
      cycleMonths,
      password: password || 'seller123',
      bankDetails: {
        accountNumber: bankAccount,
        ifsc: ifsc.toUpperCase(),
        bankName: bankName || 'HDFC Bank Ltd',
        holderName: bankHolder || businessName || tradeName
      }
    });

    if (newSeller) {
      showToast(`Merchant Partner "${tradeName}" Onboarded Successfully! Credentials set with password: ${password || 'seller123'}`, 'success');
      setActiveModal(null);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.75)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1100,
      padding: '20px'
    }}>
      <div 
        className="animate-fade-in"
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '24px',
          width: '680px',
          maxWidth: '100%',
          maxHeight: '94vh',
          overflowY: 'auto',
          boxShadow: '0 25px 60px -15px rgba(0,0,0,0.3)',
          position: 'relative'
        }}
      >
        {/* Header */}
        <div style={{
          backgroundColor: '#0f172a',
          color: '#ffffff',
          padding: '22px 28px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              backgroundColor: '#ff3e6c',
              color: '#ffffff',
              padding: '8px',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Store size={22} />
            </div>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: '800', margin: 0 }}>
                {currentUser?.role === 'CUSTOMER' ? 'Become a Marketplace Seller • Open Store' : 'Onboard & Register New Seller Store'}
              </h3>
              <p style={{ fontSize: '12px', color: '#94a3b8', margin: '3px 0 0' }}>
                {currentUser?.role === 'CUSTOMER' 
                  ? 'Set up your merchant identity and start selling your products directly on Nexus Marketplace.'
                  : 'Create independent merchant tenant with GSTIN, settlement time periods, and commission contract.'}
              </p>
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
              cursor: 'pointer'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <div style={{ padding: '24px 28px' }}>
          <form onSubmit={handleSubmit}>
            {/* Store & Business Identity */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                  Seller Store / Trade Name *
                </label>
                <input
                  type="text"
                  required
                  value={tradeName}
                  onChange={(e) => {
                    setTradeName(e.target.value);
                    if (!bankHolder) setBankHolder(e.target.value);
                  }}
                  placeholder="e.g. Royal Fashion Hub"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                  Legal Registered Entity Name
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => {
                    setBusinessName(e.target.value);
                    if (!bankHolder) setBankHolder(e.target.value);
                  }}
                  placeholder="e.g. Royal Fashion Hub Pvt Ltd"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
              </div>
            </div>

            {/* Contact Email & Phone */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                  Seller Contact Email *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="merchant@royalfashion.in"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                  Mobile / Support Phone *
                </label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
              </div>
            </div>

            {/* SELLER PORTAL LOGIN PASSWORD */}
            <div style={{ marginBottom: '16px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px 16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <label style={{ fontSize: '12px', fontWeight: '700', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>🔑</span> Seller Portal Initial Password *
                </label>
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
                    padding: '3px 8px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Wand2 size={12} />
                  <span>Suggest Strong Password</span>
                </button>
              </div>

              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter initial password"
                  style={{
                    width: '100%',
                    padding: '10px 42px 10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '13px',
                    background: '#ffffff',
                    fontWeight: '600',
                    color: '#0f172a',
                    letterSpacing: !showPassword ? '1px' : 'normal'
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
                    padding: '4px',
                    borderRadius: '4px'
                  }}
                  title={showPassword ? 'Hide Password' : 'Show Password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Password Strength Indicator */}
              <div style={{ marginTop: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span style={{ fontSize: '11px', color: '#64748b' }}>Strength:</span>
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

              <p style={{ margin: '6px 0 0 0', fontSize: '11px', color: '#64748b' }}>
                💡 Share this initial password with the merchant. They can sign in and change it anytime.
              </p>
            </div>

            {/* GSTIN & PAN */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                  GSTIN (India)
                </label>
                <input
                  type="text"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontFamily: 'monospace' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                  PAN Number
                </label>
                <input
                  type="text"
                  value={pan}
                  onChange={(e) => setPan(e.target.value.toUpperCase())}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontFamily: 'monospace' }}
                />
              </div>
            </div>

            {/* CONTRACTUAL COMMISSION & SETTLEMENT CYCLE SELECTION */}
            <div style={{
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '14px',
              padding: '16px 18px',
              marginBottom: '16px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Calendar size={16} color="#2563eb" />
                  Commission Cut & Settlement Time Period Selection *
                </div>
                <span style={{ fontSize: '11px', color: '#64748b' }}>
                  Admin can adjust cycle anytime later
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: '14px', alignItems: 'start' }}>
                {/* Commission % Input */}
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Platform Cut (%) *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="number"
                      min="0"
                      max="50"
                      required
                      value={commissionRate}
                      onChange={(e) => setCommissionRate(e.target.value)}
                      style={{ 
                        width: '100%', 
                        padding: '10px 12px', 
                        paddingRight: '28px',
                        borderRadius: '8px', 
                        border: '1px solid #cbd5e1', 
                        fontSize: '15px', 
                        fontWeight: '800', 
                        color: '#ff3e6c' 
                      }}
                    />
                    <span style={{ position: 'absolute', right: '10px', top: '10px', fontWeight: '800', color: '#94a3b8' }}>%</span>
                  </div>
                  <div style={{ fontSize: '10px', color: '#64748b', marginTop: '4px' }}>
                    Contractual rate
                  </div>
                </div>

                {/* Settlement Period Model Buttons */}
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Settlement Payout Cycle Model *
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                    {[
                      { id: 'QUARTERLY', label: 'Quarterly', sub: '⚡ 3-Month Cycle', icon: '⚡', hint: 'Recommended' },
                      { id: 'MONTHLY', label: 'Monthly', sub: '📅 Every 30 Days', icon: '📅', hint: '30 Days' },
                      { id: 'YEARLY', label: 'Yearly', sub: '🗓️ Annual / 12 Mo', icon: '🗓️', hint: 'Annual' }
                    ].map(cycle => {
                      const isSelected = commissionCycle === cycle.id;
                      return (
                        <button
                          key={cycle.id}
                          type="button"
                          onClick={() => setCommissionCycle(cycle.id)}
                          style={{
                            padding: '9px 6px',
                            borderRadius: '8px',
                            border: isSelected ? '2px solid #2563eb' : '1px solid #cbd5e1',
                            backgroundColor: isSelected ? '#eff6ff' : '#ffffff',
                            textAlign: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <div style={{ fontSize: '15px' }}>{cycle.icon}</div>
                          <div style={{ fontSize: '12px', fontWeight: '800', color: isSelected ? '#1e40af' : '#0f172a', marginTop: '2px' }}>
                            {cycle.label}
                          </div>
                          <div style={{ fontSize: '10px', color: isSelected ? '#2563eb' : '#64748b', marginTop: '1px', fontWeight: '600' }}>
                            {cycle.sub}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div style={{ fontSize: '11px', color: '#2563eb', marginTop: '6px', fontWeight: '600' }}>
                    ✓ {commissionCycle === 'QUARTERLY' 
                        ? '3-Month Quarterly agreement: Platform calculates sales & transfers payout every quarter (Q1-Q4).' 
                        : commissionCycle === 'MONTHLY' 
                          ? 'Monthly agreement: Platform calculates sales & transfers payout on a 30-day recurring calendar schedule.' 
                          : 'Yearly agreement: Platform tallies all 12 months delivered sales for fiscal year-end settlement.'}
                  </div>
                </div>
              </div>
            </div>

            {/* SETTLEMENT BANK ACCOUNT DETAILS */}
            <div style={{
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '14px',
              padding: '16px 18px',
              marginBottom: '20px'
            }}>
              <div style={{ fontSize: '12px', fontWeight: '800', color: '#0f172a', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CreditCard size={15} style={{ color: '#2563eb' }} />
                Beneficiary Direct Credit Bank Account
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Bank Name
                  </label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="e.g. HDFC Bank, ICICI Bank, SBI"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Beneficiary Account Holder Name
                  </label>
                  <input
                    type="text"
                    value={bankHolder}
                    onChange={(e) => setBankHolder(e.target.value)}
                    placeholder="e.g. Royal Fashion Hub LLP"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Bank Account Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={bankAccount}
                    onChange={(e) => setBankAccount(e.target.value.replace(/\s+/g, ''))}
                    placeholder="e.g. 992817441029"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', fontFamily: 'monospace' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    IFSC Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={ifsc}
                    onChange={(e) => setIfsc(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                    placeholder="e.g. HDFC0000123"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', fontFamily: 'monospace', textTransform: 'uppercase' }}
                  />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="btn-secondary"
                style={{ padding: '10px 18px', fontSize: '13px' }}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="btn-primary"
                style={{ 
                  padding: '11px 24px', 
                  fontSize: '13px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '8px' 
                }}
              >
                <CheckCircle2 size={16} />
                <span>{currentUser?.role === 'CUSTOMER' ? '🚀 Launch My Store & Open Portal' : 'Onboard & Activate Seller'}</span>
              </button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
};
export default AddSellerModal;
