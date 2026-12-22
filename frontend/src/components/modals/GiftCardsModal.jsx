import React, { useState } from 'react';
import { 
  X, 
  Gift, 
  CreditCard, 
  Sparkles, 
  CheckCircle2, 
  Copy, 
  Clock, 
  Send, 
  ShieldCheck, 
  RefreshCw,
  Award,
  DollarSign
} from 'lucide-react';
import { useEcom } from '../../context/EcomContext';

export const GiftCardsModal = () => {
  const { activeModal, setActiveModal, currentUser, showToast } = useEcom();

  const [activeTab, setActiveTab] = useState('buy'); // 'buy', 'claim'

  // Buy State
  const [amount, setAmount] = useState('1000');
  const [customAmount, setCustomAmount] = useState('');
  const [theme, setTheme] = useState('FESTIVE_GOLD');
  const [senderName, setSenderName] = useState(currentUser?.name || 'Nexus Shopper');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [message, setMessage] = useState('');
  const [isBuying, setIsBuying] = useState(false);
  const [purchasedCard, setPurchasedCard] = useState(null);

  // Claim State
  const [claimCode, setClaimCode] = useState('');
  const [claimPin, setClaimPin] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [balanceResult, setBalanceResult] = useState(null);
  const [claimSuccessResult, setClaimSuccessResult] = useState(null);

  if (activeModal !== 'giftcards') return null;

  const themes = [
    { id: 'FESTIVE_GOLD', name: 'Festive Gold', gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 50%, #78350f 100%)', textColor: '#ffffff' },
    { id: 'MIDNIGHT_LUXE', name: 'Midnight Luxe', gradient: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #4338ca 100%)', textColor: '#ffffff' },
    { id: 'NEON_CELEBRATION', name: 'Neon Celebration', gradient: 'linear-gradient(135deg, #ff3e6c 0%, #db2777 50%, #9333ea 100%)', textColor: '#ffffff' },
    { id: 'EMERALD_EXCLUSIVE', name: 'Emerald Privilege', gradient: 'linear-gradient(135deg, #059669 0%, #047857 50%, #064e3b 100%)', textColor: '#ffffff' }
  ];

  const currentThemeObj = themes.find(t => t.id === theme) || themes[0];
  const finalAmount = amount === 'CUSTOM' ? (Number(customAmount) || 0) : Number(amount);

  const handleBuySubmit = async (e) => {
    e.preventDefault();
    if (!finalAmount || finalAmount < 100) {
      showToast('Minimum gift card amount is ₹100', 'error');
      return;
    }
    if (!recipientName.trim() || !recipientEmail.trim()) {
      showToast('Please enter recipient name and email', 'error');
      return;
    }

    setIsBuying(true);
    try {
      const res = await fetch('/api/giftcards/buy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: finalAmount,
          theme,
          senderName: senderName.trim(),
          recipientName: recipientName.trim(),
          recipientEmail: recipientEmail.trim(),
          message: message.trim() || `Enjoy your ₹${finalAmount.toLocaleString('en-IN')} Nexus Gift Card!`
        })
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setPurchasedCard(json.data);
        showToast(json.message || 'Gift Card purchased successfully!', 'success');
      } else {
        showToast(json.error || 'Failed to purchase gift card', 'error');
      }
    } catch (err) {
      showToast('Network error purchasing gift card', 'error');
    } finally {
      setIsBuying(false);
    }
  };

  const handleCheckBalance = async (e) => {
    e.preventDefault();
    if (!claimCode.trim() || !claimPin.trim()) {
      showToast('Please enter 16-digit Card Number and 4-digit PIN', 'error');
      return;
    }

    setIsChecking(true);
    setBalanceResult(null);
    setClaimSuccessResult(null);
    try {
      const res = await fetch('/api/giftcards/check-balance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: claimCode.trim(),
          pin: claimPin.trim()
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setBalanceResult(json.data);
        showToast(`Gift Card has ₹${json.data.balance?.toLocaleString('en-IN')} available balance!`, 'success');
      } else {
        showToast(json.error || 'Invalid gift card or PIN', 'error');
      }
    } catch (err) {
      showToast('Error checking balance', 'error');
    } finally {
      setIsChecking(false);
    }
  };

  const handleClaimCard = async () => {
    if (!claimCode.trim() || !claimPin.trim()) return;
    setIsClaiming(true);
    try {
      const res = await fetch('/api/giftcards/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: claimCode.trim(),
          pin: claimPin.trim()
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setClaimSuccessResult(json);
        setBalanceResult(null);
        showToast(json.message || 'Gift card redeemed to your wallet!', 'success');
      } else {
        showToast(json.error || 'Failed to redeem gift card', 'error');
      }
    } catch (err) {
      showToast('Network error redeeming card', 'error');
    } finally {
      setIsClaiming(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    showToast('Copied to clipboard!', 'info');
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
          width: '860px',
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
              backgroundColor: '#f59e0b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff'
            }}>
              <Gift size={24} />
            </div>
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: '800', margin: 0, letterSpacing: '-0.3px' }}>
                Nexus E-Gift Cards & Vouchers
              </h2>
              <p style={{ fontSize: '12px', color: '#94a3b8', margin: '3px 0 0 0' }}>
                Instant gifting for fashion, footwear, electronics & luxury audio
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

        {/* Tab Navigation */}
        <div style={{
          display: 'flex',
          borderBottom: '1px solid #e2e8f0',
          padding: '0 30px',
          backgroundColor: '#f8fafc'
        }}>
          <button
            onClick={() => { setActiveTab('buy'); setPurchasedCard(null); }}
            style={{
              padding: '14px 20px',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              color: activeTab === 'buy' ? '#ff3e6c' : '#64748b',
              borderBottom: activeTab === 'buy' ? '3px solid #ff3e6c' : '3px solid transparent'
            }}
          >
            Buy & Send E-Gift Card
          </button>
          <button
            onClick={() => setActiveTab('claim')}
            style={{
              padding: '14px 20px',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              color: activeTab === 'claim' ? '#ff3e6c' : '#64748b',
              borderBottom: activeTab === 'claim' ? '3px solid #ff3e6c' : '3px solid transparent'
            }}
          >
            Check Balance / Claim to Wallet
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '28px 30px' }}>

          {/* TAB 1: BUY GIFT CARD */}
          {activeTab === 'buy' && (
            <div>
              {purchasedCard ? (
                <div style={{
                  backgroundColor: '#fdf2f8',
                  border: '1.5px solid #fbcfe8',
                  borderRadius: '16px',
                  padding: '28px',
                  textAlign: 'center',
                  animation: 'fadeIn 0.3s ease-in-out'
                }}>
                  <div style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '50%',
                    backgroundColor: '#ff3e6c',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 16px auto'
                  }}>
                    <Award size={32} />
                  </div>
                  <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#881337', marginBottom: '8px' }}>
                    🎉 E-Gift Card Issued Successfully!
                  </h3>
                  <p style={{ fontSize: '13px', color: '#9f1239', maxWidth: '500px', margin: '0 auto 16px auto' }}>
                    An electronic voucher has been generated and dispatched to <strong>{purchasedCard.recipientEmail}</strong>.
                  </p>

                  <div style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    padding: '18px 24px',
                    maxWidth: '440px',
                    margin: '0 auto 20px auto',
                    border: '1px solid #f472b6',
                    textAlign: 'left'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>Gift Card Voucher:</span>
                      <strong style={{ fontSize: '14px', color: '#0f172a', letterSpacing: '1px' }}>{purchasedCard.code}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>Security PIN:</span>
                      <strong style={{ fontSize: '14px', color: '#ff3e6c' }}>{purchasedCard.pin}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>Denomination Value:</span>
                      <strong style={{ fontSize: '15px', color: '#16a34a' }}>₹{Number(purchasedCard.denomination).toLocaleString('en-IN')}</strong>
                    </div>
                  </div>

                  <button
                    onClick={() => setPurchasedCard(null)}
                    style={{
                      padding: '10px 24px',
                      backgroundColor: '#ff3e6c',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    Send Another Gift Card
                  </button>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: '30px' }}>
                  
                  {/* Left Form */}
                  <form onSubmit={handleBuySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    
                    {/* Amount Selector */}
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '8px' }}>
                        Select Gift Card Value <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '8px' }}>
                        {['500', '1000', '2500', '5000'].map(amt => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => { setAmount(amt); setCustomAmount(''); }}
                            style={{
                              padding: '10px 0',
                              borderRadius: '8px',
                              border: amount === amt ? '2px solid #ff3e6c' : '1px solid #cbd5e1',
                              backgroundColor: amount === amt ? '#fff1f2' : '#ffffff',
                              color: amount === amt ? '#e11d48' : '#334155',
                              fontWeight: '800',
                              fontSize: '13px',
                              cursor: 'pointer'
                            }}
                          >
                            ₹{amt}
                          </button>
                        ))}
                      </div>
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <input
                          type="number"
                          placeholder="Or enter custom amount (e.g. ₹3000)"
                          value={customAmount}
                          onChange={(e) => {
                            setCustomAmount(e.target.value);
                            setAmount('CUSTOM');
                          }}
                          style={{
                            flex: 1,
                            padding: '10px 14px',
                            borderRadius: '8px',
                            border: amount === 'CUSTOM' ? '2px solid #ff3e6c' : '1.5px solid #cbd5e1',
                            fontSize: '13px',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>
                    </div>

                    {/* Theme Selector */}
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '8px' }}>
                        Card Aesthetic Theme
                      </label>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {themes.map(t => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setTheme(t.id)}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '20px',
                              border: theme === t.id ? '2px solid #0f172a' : '1px solid #e2e8f0',
                              backgroundColor: theme === t.id ? '#0f172a' : '#f8fafc',
                              color: theme === t.id ? '#ffffff' : '#475569',
                              fontSize: '11.5px',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            {t.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Recipient Details */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                          Recipient Name <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={recipientName}
                          onChange={(e) => setRecipientName(e.target.value)}
                          placeholder="e.g. Priya Shah"
                          style={{
                            width: '100%',
                            padding: '9px 12px',
                            borderRadius: '8px',
                            border: '1.5px solid #cbd5e1',
                            fontSize: '13px',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                          Recipient Email <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="email"
                          required
                          value={recipientEmail}
                          onChange={(e) => setRecipientEmail(e.target.value)}
                          placeholder="e.g. priya@example.com"
                          style={{
                            width: '100%',
                            padding: '9px 12px',
                            borderRadius: '8px',
                            border: '1.5px solid #cbd5e1',
                            fontSize: '13px',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>
                    </div>

                    {/* Sender Name & Message */}
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                        Your Name (Sender)
                      </label>
                      <input
                        type="text"
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        placeholder="e.g. Yatin"
                        style={{
                          width: '100%',
                          padding: '9px 12px',
                          borderRadius: '8px',
                          border: '1.5px solid #cbd5e1',
                          fontSize: '13px',
                          outline: 'none',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                        Personalized Greeting Note
                      </label>
                      <textarea
                        rows={2}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Happy Birthday! Pick something amazing from Nexus..."
                        style={{
                          width: '100%',
                          padding: '9px 12px',
                          borderRadius: '8px',
                          border: '1.5px solid #cbd5e1',
                          fontSize: '13px',
                          outline: 'none',
                          resize: 'none',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isBuying}
                      style={{
                        padding: '12px 20px',
                        backgroundColor: '#ff3e6c',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '10px',
                        fontWeight: '800',
                        fontSize: '14px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        marginTop: '4px',
                        boxShadow: '0 4px 14px rgba(255,62,108,0.35)'
                      }}
                    >
                      {isBuying ? (
                        <>
                          <Clock size={16} className="animate-spin" />
                          <span>Generating E-Gift Voucher...</span>
                        </>
                      ) : (
                        <>
                          <CreditCard size={16} />
                          <span>Pay & Send ₹{finalAmount ? finalAmount.toLocaleString('en-IN') : '0'} Gift Card</span>
                        </>
                      )}
                    </button>
                  </form>

                  {/* Right Live Card Visual Preview */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ fontSize: '12px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>
                      Live Voucher Preview
                    </div>

                    <div style={{
                      background: currentThemeObj.gradient,
                      color: currentThemeObj.textColor,
                      borderRadius: '18px',
                      padding: '24px',
                      aspectRatio: '1.6 / 1',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      boxShadow: '0 15px 30px rgba(0,0,0,0.2)',
                      position: 'relative',
                      overflow: 'hidden'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ fontSize: '10px', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', opacity: 0.8 }}>
                            NEXUS MARKETPLACE E-GIFT
                          </div>
                          <div style={{ fontSize: '24px', fontWeight: '900', marginTop: '4px' }}>
                            ₹{finalAmount ? finalAmount.toLocaleString('en-IN') : '1,000'}
                          </div>
                        </div>
                        <Gift size={28} style={{ opacity: 0.9 }} />
                      </div>

                      <div>
                        <div style={{ fontSize: '11px', opacity: 0.75 }}>For:</div>
                        <div style={{ fontSize: '14px', fontWeight: '800' }}>
                          {recipientName || 'Recipient Name'}
                        </div>
                        <div style={{ fontSize: '11px', opacity: 0.9, marginTop: '4px', fontStyle: 'italic', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          "{message || 'Best wishes from ' + (senderName || 'Nexus')}"
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10.5px', opacity: 0.8, borderTop: '1px solid rgba(255,255,255,0.2)', paddingTop: '8px' }}>
                        <span>Code: NXGC-••••-••••</span>
                        <span>Valid for 1 Year</span>
                      </div>
                    </div>

                    <div style={{
                      backgroundColor: '#f8fafc',
                      borderRadius: '12px',
                      padding: '14px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                      color: '#475569',
                      lineHeight: '1.5'
                    }}>
                      <strong>💡 Instant Redemption:</strong> The recipient will receive the 16-digit code and PIN instantly via email. It can be applied on any products across our marketplace.
                    </div>
                  </div>

                </div>
              )}
            </div>
          )}

          {/* TAB 2: CHECK BALANCE & CLAIM */}
          {activeTab === 'claim' && (
            <div style={{ maxWidth: '520px', margin: '0 auto' }}>
              <form onSubmit={handleCheckBalance} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ textAlign: 'center', marginBottom: '8px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', margin: '0 0 6px 0' }}>
                    Redeem Voucher to Nexus Wallet
                  </h3>
                  <p style={{ fontSize: '12.5px', color: '#64748b', margin: 0 }}>
                    Enter your 16-digit Gift Card voucher number and 4-digit PIN to check balance or add funds directly.
                  </p>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    16-Digit Gift Card Number <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={claimCode}
                    onChange={(e) => setClaimCode(e.target.value)}
                    placeholder="e.g. NXGC-8842-9912-4019"
                    style={{
                      width: '100%',
                      padding: '11px 14px',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '14px',
                      letterSpacing: '1px',
                      fontWeight: '700',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    4-Digit Security PIN <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="password"
                    maxLength={6}
                    required
                    value={claimPin}
                    onChange={(e) => setClaimPin(e.target.value)}
                    placeholder="••••"
                    style={{
                      width: '100%',
                      padding: '11px 14px',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '14px',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                  <button
                    type="submit"
                    disabled={isChecking}
                    style={{
                      flex: 1,
                      padding: '11px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      fontSize: '13px',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    {isChecking ? 'Verifying...' : 'Check Balance'}
                  </button>

                  <button
                    type="button"
                    onClick={handleClaimCard}
                    disabled={isClaiming || !claimCode.trim() || !claimPin.trim()}
                    style={{
                      flex: 1,
                      padding: '11px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#10b981',
                      color: '#ffffff',
                      fontSize: '13px',
                      fontWeight: '800',
                      cursor: 'pointer',
                      boxShadow: '0 4px 12px rgba(16,185,129,0.3)'
                    }}
                  >
                    {isClaiming ? 'Redeeming...' : 'Claim to Wallet'}
                  </button>
                </div>
              </form>

              {/* Balance Result Card */}
              {balanceResult && (
                <div style={{
                  marginTop: '20px',
                  backgroundColor: '#f0fdf4',
                  border: '1.5px solid #86efac',
                  borderRadius: '12px',
                  padding: '16px 20px',
                  animation: 'fadeIn 0.2s'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '13px', color: '#166534', fontWeight: '700' }}>Available Voucher Balance:</span>
                    <strong style={{ fontSize: '18px', color: '#15803d' }}>₹{Number(balanceResult.balance || 0).toLocaleString('en-IN')}</strong>
                  </div>
                  <div style={{ fontSize: '12px', color: '#166534' }}>
                    Sender: <strong>{balanceResult.senderName}</strong> • Recipient: <strong>{balanceResult.recipientName}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={handleClaimCard}
                    disabled={isClaiming}
                    style={{
                      width: '100%',
                      marginTop: '12px',
                      padding: '10px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#16a34a',
                      color: '#ffffff',
                      fontWeight: '800',
                      fontSize: '13px',
                      cursor: 'pointer'
                    }}
                  >
                    {isClaiming ? 'Redeeming Funds...' : `Claim ₹${Number(balanceResult.balance || 0).toLocaleString('en-IN')} to My Account`}
                  </button>
                </div>
              )}

              {/* Claim Success Card */}
              {claimSuccessResult && (
                <div style={{
                  marginTop: '20px',
                  backgroundColor: '#ecfdf5',
                  border: '1.5px solid #6ee7b7',
                  borderRadius: '12px',
                  padding: '18px 20px',
                  textAlign: 'center',
                  animation: 'fadeIn 0.2s'
                }}>
                  <CheckCircle2 size={32} style={{ color: '#10b981', margin: '0 auto 8px auto' }} />
                  <h4 style={{ fontSize: '16px', fontWeight: '800', color: '#065f46', margin: '0 0 4px 0' }}>
                    Redeemed Successfully!
                  </h4>
                  <div style={{ fontSize: '13px', color: '#047857' }}>
                    {claimSuccessResult.message}
                  </div>
                </div>
              )}

            </div>
          )}

        </div>
      </div>
    </div>
  );
};
