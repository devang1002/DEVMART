import React from 'react';
import { 
  ShieldCheck, 
  RotateCcw, 
  Truck, 
  CreditCard, 
  Sparkles,
  Heart,
  PhoneCall,
  Mail,
  MapPin
} from 'lucide-react';
import { useEcom } from '../context/EcomContext';

export const Footer = () => {
  const { 
    setSelectedCategory, 
    setViewMode, 
    setActiveModal, 
    selectedProduct, 
    setSelectedProduct 
  } = useEcom();

  const handleCategoryClick = (category) => {
    setSelectedCategory(category);
    if (selectedProduct) setSelectedProduct(null);
    if (setActiveModal) setActiveModal(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOrdersClick = (e) => {
    e.preventDefault();
    if (selectedProduct) setSelectedProduct(null);
    setActiveModal('orders');
  };

  return (
    <footer style={{
      backgroundColor: '#0f172a',
      color: '#94a3b8',
      padding: '50px 0 30px 0',
      fontSize: '13px',
      borderTop: '1px solid #1e293b'
    }}>
      <div className="container">
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '36px',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          paddingBottom: '40px',
          marginBottom: '30px'
        }}>
          {/* Brand Info */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <div style={{
                background: 'linear-gradient(135deg, #ff3e6c 0%, #2874f0 100%)',
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontWeight: '900',
                fontSize: '17px'
              }}>
                N
              </div>
              <span style={{ fontSize: '18px', fontWeight: '900', color: '#ffffff', letterSpacing: '-0.5px' }}>
                NEXUS MARKETPLACE
              </span>
            </div>
            <p style={{ fontSize: '12px', lineHeight: 1.6, color: '#64748b', marginBottom: '16px' }}>
              Next-generation multi-vendor e-commerce platform combining customer speed, high-fashion curation, and multi-seller fulfillment excellence.
            </p>
            <div style={{ fontSize: '11px', color: '#ff3e6c', fontWeight: '700' }}>
              React 19 • Node.js Express • Mongoose/MongoDB Architecture
            </div>
          </div>

          {/* Shop Categories */}
          <div>
            <div style={{ fontSize: '14px', fontWeight: '800', color: '#ffffff', marginBottom: '14px' }}>
              SHOP CATEGORIES
            </div>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', padding: 0, margin: 0 }}>
              <li>
                <button 
                  onClick={() => handleCategoryClick('fashion')} 
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, fontSize: '13px' }}
                >
                  Men & Women Fashion
                </button>
              </li>
              <li>
                <button 
                  onClick={() => handleCategoryClick('electronics')} 
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, fontSize: '13px' }}
                >
                  Flagship Electronics & Mobiles
                </button>
              </li>
              <li>
                <button 
                  onClick={() => handleCategoryClick('footwear')} 
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, fontSize: '13px' }}
                >
                  Sneakers & Sports Footwear
                </button>
              </li>
              <li>
                <button 
                  onClick={() => handleCategoryClick('accessories')} 
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, fontSize: '13px' }}
                >
                  Watches & Premium Eyewear
                </button>
              </li>
              <li>
                <button 
                  onClick={() => handleCategoryClick('home-audio')} 
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, fontSize: '13px' }}
                >
                  Audio & ANC Headphones
                </button>
              </li>
            </ul>
          </div>

          {/* Seller Services */}
          <div>
            <div style={{ fontSize: '14px', fontWeight: '800', color: '#ffffff', marginBottom: '14px' }}>
              SELLER SERVICES
            </div>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', padding: 0, margin: 0 }}>
              <li>
                <button 
                  onClick={() => setViewMode('admin')} 
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, fontSize: '13px' }}
                >
                  Seller Onboarding & KYC
                </button>
              </li>
              <li>
                <button 
                  onClick={() => setViewMode('admin')} 
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, fontSize: '13px' }}
                >
                  Commission Matrix (10%-15%)
                </button>
              </li>
              <li>
                <button 
                  onClick={() => setViewMode('admin')} 
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, fontSize: '13px' }}
                >
                  Multi-Vendor Order Splitting
                </button>
              </li>
              <li>
                <button 
                  onClick={() => setViewMode('admin')} 
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, fontSize: '13px' }}
                >
                  Weekly T+7 Escrow Settlements
                </button>
              </li>
              <li>
                <button 
                  onClick={() => setViewMode('admin')} 
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, fontSize: '13px' }}
                >
                  Automated AWB & Shipping Labels
                </button>
              </li>
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <div style={{ fontSize: '14px', fontWeight: '800', color: '#ffffff', marginBottom: '14px' }}>
              CUSTOMER CARE & POLICIES
            </div>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', padding: 0, margin: 0 }}>
              <li>
                <button 
                  onClick={handleOrdersClick} 
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, fontSize: '13px' }}
                >
                  Track Live Orders
                </button>
              </li>
              <li>
                <button 
                  onClick={() => setActiveModal('contact')} 
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, fontSize: '13px' }}
                >
                  24x7 Customer Support Desk
                </button>
              </li>
              <li>
                <button 
                  onClick={() => setActiveModal('giftcards')} 
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, fontSize: '13px' }}
                >
                  Gift Cards & E-Vouchers
                </button>
              </li>
              <li>
                <button 
                  onClick={() => setActiveModal('coupons')} 
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, fontSize: '13px' }}
                >
                  Coupons & Promo Offers
                </button>
              </li>
              <li>
                <button 
                  onClick={() => setActiveModal('orders')} 
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, fontSize: '13px' }}
                >
                  14-Day Free Returns & Refunds
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright row */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          fontSize: '12px'
        }}>
          <div>
            © 2026 Nexus E-Commerce Marketplace Technologies Pvt Ltd. All Rights Reserved.
          </div>
          <div style={{ display: 'flex', gap: '16px', color: '#64748b' }}>
            <span>UPI Autopay Ready</span>
            <span>•</span>
            <span>GSTIN Compliant</span>
            <span>•</span>
            <span>ISO 27001 Certified Security</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
