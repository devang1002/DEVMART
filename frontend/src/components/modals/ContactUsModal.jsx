import React, { useState, useEffect } from 'react';
import { 
  X, 
  PhoneCall, 
  Mail, 
  MapPin, 
  MessageSquare, 
  Clock, 
  CheckCircle2, 
  HelpCircle, 
  ChevronDown, 
  ChevronUp, 
  Send, 
  ShieldCheck, 
  Sparkles,
  Headphones,
  AlertCircle
} from 'lucide-react';
import { useEcom } from '../../context/EcomContext';

export const ContactUsModal = () => {
  const { activeModal, setActiveModal, currentUser, orders, showToast } = useEcom();

  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [category, setCategory] = useState('DELIVERY');
  const [orderNumber, setOrderNumber] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState('NORMAL');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState(null);

  // FAQ state
  const [faqs, setFaqs] = useState([]);
  const [openFaqIdx, setOpenFaqIdx] = useState(null);
  const [activeTab, setActiveTab] = useState('ticket'); // 'ticket', 'faq', 'channels'

  useEffect(() => {
    if (activeModal === 'contact') {
      if (currentUser) {
        if (currentUser.name) setName(currentUser.name);
        if (currentUser.email) setEmail(currentUser.email);
        if (currentUser.phone) setPhone(currentUser.phone);
      }
      // Fetch FAQs from API
      fetch('/api/contact/faqs')
        .then(res => res.json())
        .then(json => {
          if (json.success && json.data) {
            setFaqs(json.data);
          }
        })
        .catch(() => {});
    }
  }, [activeModal, currentUser]);

  if (activeModal !== 'contact') return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      showToast('Please fill in your name, email, and message', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/contact/ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          category,
          orderNumber: orderNumber.trim() || null,
          subject: subject.trim() || `${category} Support Request`,
          message: message.trim(),
          priority
        })
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setSubmittedTicket(json.data);
        showToast(json.message || 'Support ticket submitted!', 'success');
      } else {
        showToast(json.error || 'Failed to submit inquiry', 'error');
      }
    } catch (err) {
      showToast('Network error submitting ticket', 'error');
    } finally {
      setIsSubmitting(false);
    }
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
          width: '840px',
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
              backgroundColor: '#ff3e6c',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff'
            }}>
              <Headphones size={24} />
            </div>
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: '800', margin: 0, letterSpacing: '-0.3px' }}>
                24x7 Customer Support Desk
              </h2>
              <p style={{ fontSize: '12px', color: '#94a3b8', margin: '3px 0 0 0' }}>
                Dedicated resolution center for delivery, payments, returns & seller queries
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

        {/* Quick Contact Badges Strip */}
        <div style={{
          backgroundColor: '#f8fafc',
          borderBottom: '1px solid #e2e8f0',
          padding: '12px 30px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          fontSize: '12.5px',
          color: '#334155'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <PhoneCall size={15} style={{ color: '#ff3e6c' }} />
            <span>Toll-Free: <strong>1800 200 4000</strong> (24x7 Active)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Mail size={15} style={{ color: '#2563eb' }} />
            <span>Email: <strong>support@nexusmarketplace.in</strong></span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Clock size={15} style={{ color: '#16a34a' }} />
            <span>Avg. Response Time: <strong>&lt; 15 mins</strong></span>
          </div>
        </div>

        {/* Tab Navigation */}
        <div style={{
          display: 'flex',
          borderBottom: '1px solid #e2e8f0',
          padding: '0 30px',
          backgroundColor: '#ffffff'
        }}>
          <button
            onClick={() => { setActiveTab('ticket'); setSubmittedTicket(null); }}
            style={{
              padding: '14px 20px',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              color: activeTab === 'ticket' ? '#ff3e6c' : '#64748b',
              borderBottom: activeTab === 'ticket' ? '3px solid #ff3e6c' : '3px solid transparent'
            }}
          >
            Raise Support Ticket
          </button>
          <button
            onClick={() => setActiveTab('faq')}
            style={{
              padding: '14px 20px',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              color: activeTab === 'faq' ? '#ff3e6c' : '#64748b',
              borderBottom: activeTab === 'faq' ? '3px solid #ff3e6c' : '3px solid transparent'
            }}
          >
            Help & FAQs
          </button>
          <button
            onClick={() => setActiveTab('channels')}
            style={{
              padding: '14px 20px',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              color: activeTab === 'channels' ? '#ff3e6c' : '#64748b',
              borderBottom: activeTab === 'channels' ? '3px solid #ff3e6c' : '3px solid transparent'
            }}
          >
            Regional Offices & Escalations
          </button>
        </div>

        {/* Content Body */}
        <div style={{ padding: '28px 30px' }}>

          {/* TAB 1: RAISE TICKET */}
          {activeTab === 'ticket' && (
            <div>
              {submittedTicket ? (
                <div style={{
                  backgroundColor: '#ecfdf5',
                  border: '1.5px solid #a7f3d0',
                  borderRadius: '16px',
                  padding: '28px',
                  textAlign: 'center',
                  animation: 'fadeIn 0.3s ease-in-out'
                }}>
                  <div style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '50%',
                    backgroundColor: '#10b981',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 16px auto'
                  }}>
                    <CheckCircle2 size={32} />
                  </div>
                  <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#065f46', marginBottom: '8px' }}>
                    Support Ticket Registered Successfully!
                  </h3>
                  <div style={{
                    display: 'inline-block',
                    backgroundColor: '#ffffff',
                    padding: '8px 18px',
                    borderRadius: '20px',
                    border: '1px solid #6ee7b7',
                    fontWeight: '800',
                    color: '#047857',
                    fontSize: '14px',
                    marginBottom: '14px'
                  }}>
                    Ticket ID: {submittedTicket.ticketId}
                  </div>
                  <p style={{ fontSize: '13px', color: '#047857', maxWidth: '500px', margin: '0 auto 20px auto', lineHeight: '1.6' }}>
                    A confirmation email has been dispatched to <strong>{submittedTicket.email}</strong>. Our priority customer support executive will review your inquiry and follow up within 2 hours.
                  </p>
                  <button
                    onClick={() => setSubmittedTicket(null)}
                    style={{
                      padding: '10px 24px',
                      backgroundColor: '#059669',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                        Your Full Name <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Rahul Sharma"
                        style={{
                          width: '100%',
                          padding: '10px 14px',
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
                        Email Address <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="e.g. rahul@example.com"
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          borderRadius: '8px',
                          border: '1.5px solid #cbd5e1',
                          fontSize: '13px',
                          outline: 'none',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                        Contact Phone Number
                      </label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        style={{
                          width: '100%',
                          padding: '10px 14px',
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
                        Issue Category <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          borderRadius: '8px',
                          border: '1.5px solid #cbd5e1',
                          fontSize: '13px',
                          backgroundColor: '#ffffff',
                          outline: 'none',
                          boxSizing: 'border-box'
                        }}
                      >
                        <option value="DELIVERY">Delivery & Courier Tracking</option>
                        <option value="RETURN_REFUND">Return Pickup & Refund</option>
                        <option value="PAYMENT">Payment, UPI & Invoices</option>
                        <option value="GIFTCARD">Gift Cards & Nexus Credit</option>
                        <option value="PRODUCT">Product Quality & Seller Warranty</option>
                        <option value="GENERAL">General Inquiry / Feedback</option>
                      </select>
                    </div>
                  </div>

                  {/* Order Number link */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                      Associated Order ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={orderNumber}
                      onChange={(e) => setOrderNumber(e.target.value)}
                      placeholder="e.g. ORD-2026-129503"
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        border: '1.5px solid #cbd5e1',
                        fontSize: '13px',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  {/* Detailed Message */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                      Describe Your Issue / Message <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Please provide details regarding your query so our team can resolve it immediately..."
                      style={{
                        width: '100%',
                        padding: '12px 14px',
                        borderRadius: '8px',
                        border: '1.5px solid #cbd5e1',
                        fontSize: '13px',
                        outline: 'none',
                        resize: 'vertical',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  {/* Submit Button */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
                    <button
                      type="button"
                      onClick={() => setActiveModal(null)}
                      style={{
                        padding: '10px 20px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        backgroundColor: '#ffffff',
                        color: '#475569',
                        fontSize: '13px',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      style={{
                        padding: '10px 28px',
                        borderRadius: '8px',
                        border: 'none',
                        background: 'linear-gradient(135deg, #ff3e6c 0%, #e11d48 100%)',
                        color: '#ffffff',
                        fontSize: '13px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        opacity: isSubmitting ? 0.7 : 1,
                        boxShadow: '0 4px 12px rgba(255,62,108,0.3)'
                      }}
                    >
                      {isSubmitting ? (
                        <>
                          <Clock size={15} className="animate-spin" />
                          <span>Submitting Ticket...</span>
                        </>
                      ) : (
                        <>
                          <Send size={15} />
                          <span>Submit Ticket</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* TAB 2: HELP & FAQS */}
          {activeTab === 'faq' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {(faqs.length > 0 ? faqs : [
                {
                  category: 'Orders & Live Tracking',
                  questions: [
                    { q: 'How do I track my shipment?', a: 'Open "My Orders" from your account menu and click "Track Order". You will see real-time updates from Delhivery Express.' },
                    { q: 'How to cancel an order?', a: 'Click the "Cancel Order" button in your order card. Your money will be refunded instantly and items restocked.' }
                  ]
                },
                {
                  category: 'Returns & Instant Refunds',
                  questions: [
                    { q: 'What is the return policy?', a: '14-day free doorstep return with zero questions asked.' },
                    { q: 'When is refund processed?', a: 'Prepaid orders receive instant refund credit to UPI/Card within 2 hours.' }
                  ]
                }
              ]).map((grp, gIdx) => (
                <div key={gIdx} style={{ border: '1px solid #e2e8f0', borderRadius: '14px', overflow: 'hidden' }}>
                  <div style={{
                    backgroundColor: '#f8fafc',
                    padding: '12px 18px',
                    fontWeight: '800',
                    fontSize: '14px',
                    color: '#0f172a',
                    borderBottom: '1px solid #e2e8f0'
                  }}>
                    {grp.category}
                  </div>
                  <div style={{ padding: '8px 18px' }}>
                    {grp.questions.map((item, qIdx) => {
                      const id = `${gIdx}_${qIdx}`;
                      const isOpen = openFaqIdx === id;
                      return (
                        <div key={qIdx} style={{ borderBottom: qIdx < grp.questions.length - 1 ? '1px solid #f1f5f9' : 'none', padding: '12px 0' }}>
                          <button
                            type="button"
                            onClick={() => setOpenFaqIdx(isOpen ? null : id)}
                            style={{
                              width: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              background: 'none',
                              border: 'none',
                              textAlign: 'left',
                              fontSize: '13.5px',
                              fontWeight: '700',
                              color: '#1e293b',
                              cursor: 'pointer',
                              padding: 0
                            }}
                          >
                            <span>{item.q}</span>
                            {isOpen ? <ChevronUp size={16} color="#ff3e6c" /> : <ChevronDown size={16} color="#64748b" />}
                          </button>
                          {isOpen && (
                            <div style={{
                              marginTop: '8px',
                              fontSize: '13px',
                              color: '#475569',
                              lineHeight: '1.6',
                              padding: '10px 14px',
                              backgroundColor: '#fdf2f8',
                              borderRadius: '8px',
                              borderLeft: '3px solid #ff3e6c'
                            }}>
                              {item.a}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: REGIONAL OFFICES */}
          {activeTab === 'channels' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', backgroundColor: '#f8fafc' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                  <MapPin size={20} style={{ color: '#ff3e6c' }} />
                  <h4 style={{ fontSize: '15px', fontWeight: '800', color: '#0f172a', margin: 0 }}>Corporate Headquarters</h4>
                </div>
                <div style={{ fontSize: '13px', color: '#475569', lineHeight: '1.6' }}>
                  Nexus Marketplace Technologies Ltd.<br />
                  Level 14, Tower B, Peninsula Business Park,<br />
                  Lower Parel, Mumbai, Maharashtra - 400013<br />
                  GSTIN: 27AABCN8901M1Z5
                </div>
              </div>

              <div style={{ border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', backgroundColor: '#f8fafc' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                  <ShieldCheck size={20} style={{ color: '#10b981' }} />
                  <h4 style={{ fontSize: '15px', fontWeight: '800', color: '#0f172a', margin: 0 }}>Grievance Officer</h4>
                </div>
                <div style={{ fontSize: '13px', color: '#475569', lineHeight: '1.6' }}>
                  Attention: Grievance Redressal Cell<br />
                  Email: grievance@nexusmarketplace.in<br />
                  Phone: +91 22 6800 4000 (Mon-Sat, 9AM-6PM)<br />
                  Turnaround Time: Within 24-48 Business Hours
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
