import React from 'react';
import { 
  X, 
  Crown, 
  Sparkles, 
  CheckCircle2, 
  Truck, 
  RotateCcw, 
  Percent, 
  Gift, 
  Zap,
  ShieldCheck,
  Award
} from 'lucide-react';
import { useEcom } from '../../context/EcomContext';

export const NexusInsiderModal = () => {
  const { activeModal, setActiveModal, currentUser, showToast } = useEcom();

  if (activeModal !== 'insider') return null;

  const perks = [
    {
      icon: <Percent size={22} style={{ color: '#ec4899' }} />,
      title: 'Flat 20% Extra Cashback',
      desc: 'Automatic credit to your Nexus Wallet balance on every verified purchase across multi-vendor categories.'
    },
    {
      icon: <Truck size={22} style={{ color: '#3b82f6' }} />,
      title: 'Free Priority Express Logistics',
      desc: 'Zero shipping charges on all orders with priority next-day dispatch by Delhivery Express.'
    },
    {
      icon: <Zap size={22} style={{ color: '#f59e0b' }} />,
      title: 'Early Access to Festive Drops',
      desc: 'Get exclusive 2-hour early access to high-demand sneaker restocks & audio flagship launches.'
    },
    {
      icon: <RotateCcw size={22} style={{ color: '#10b981' }} />,
      title: '30-Day Extended Return Window',
      desc: 'Double the standard return timeline with complimentary doorstep courier pickups.'
    }
  ];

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
          width: '800px',
          maxWidth: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 25px 60px -15px rgba(0,0,0,0.3)',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative'
        }}
      >
        {/* Header Banner */}
        <div style={{
          padding: '30px 32px',
          background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 60%, #4338ca 100%)',
          color: '#ffffff',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <button
            onClick={() => setActiveModal(null)}
            style={{
              position: 'absolute',
              top: '20px',
              right: '20px',
              backgroundColor: 'rgba(255,255,255,0.12)',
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

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#f59e0b', fontSize: '12px', fontWeight: '800', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '8px' }}>
            <Crown size={16} />
            <span>VIP LOYALTY PRIVILEGE PROGRAM</span>
          </div>

          <h2 style={{ fontSize: '26px', fontWeight: '900', margin: '0 0 8px 0', letterSpacing: '-0.5px' }}>
            Nexus Insider Privilege Club
          </h2>
          <p style={{ fontSize: '13.5px', color: '#cbd5e1', maxWidth: '560px', margin: 0, lineHeight: '1.5' }}>
            Unlock member-only pricing, unlimited free shipping, priority logistics, and 20% instant cashback rewards.
          </p>

          {/* Member Card Preview */}
          <div style={{
            marginTop: '24px',
            backgroundColor: 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(255,255,255,0.18)',
            backdropFilter: 'blur(10px)',
            borderRadius: '16px',
            padding: '18px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px'
          }}>
            <div>
              <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px' }}>
                CURRENT MEMBER STATUS
              </div>
              <div style={{ fontSize: '18px', fontWeight: '800', color: '#ffffff', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>{currentUser ? currentUser.name : 'Nexus Shopper'}</span>
                <span style={{ backgroundColor: '#f59e0b', color: '#78350f', fontSize: '10px', fontWeight: '900', padding: '2px 8px', borderRadius: '10px' }}>
                  GOLD TIER
                </span>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '11px', color: '#94a3b8' }}>Available Rewards</div>
              <div style={{ fontSize: '18px', fontWeight: '800', color: '#38bdf8' }}>
                1,450 Insider Points
              </div>
            </div>
          </div>
        </div>

        {/* Benefits Grid */}
        <div style={{ padding: '28px 32px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', margin: '0 0 18px 0' }}>
            Exclusive Insider Privileges
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px', marginBottom: '28px' }}>
            {perks.map((perk, i) => (
              <div
                key={i}
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: '16px',
                  padding: '18px 20px',
                  backgroundColor: '#f8fafc',
                  display: 'flex',
                  gap: '14px',
                  alignItems: 'flex-start'
                }}
              >
                <div style={{
                  backgroundColor: '#ffffff',
                  padding: '10px',
                  borderRadius: '12px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  {perk.icon}
                </div>
                <div>
                  <h4 style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a', margin: '0 0 4px 0' }}>
                    {perk.title}
                  </h4>
                  <p style={{ fontSize: '12px', color: '#64748b', margin: 0, lineHeight: '1.45' }}>
                    {perk.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Call to Action */}
          <div style={{
            backgroundColor: '#fff1f2',
            border: '1px solid #fecdd3',
            borderRadius: '16px',
            padding: '20px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px'
          }}>
            <div>
              <div style={{ fontSize: '14px', fontWeight: '800', color: '#881337' }}>
                🎉 You are automatically enrolled!
              </div>
              <div style={{ fontSize: '12px', color: '#9f1239', marginTop: '2px' }}>
                Every purchase automatically earns you points and tier upgrades.
              </div>
            </div>

            <button
              onClick={() => {
                setActiveModal(null);
                showToast('Welcome to VIP Insider! Enjoy flat 20% cashback today.', 'success');
              }}
              style={{
                padding: '10px 24px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#ff3e6c',
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: '800',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(255,62,108,0.3)'
              }}
            >
              Start Shopping with VIP Benefits
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
