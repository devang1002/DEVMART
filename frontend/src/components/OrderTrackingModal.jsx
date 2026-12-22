import React, { useState, useEffect } from 'react';
import { 
  X, 
  Package, 
  Truck, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  Download, 
  ShieldCheck,
  ChevronRight,
  RotateCw,
  Search,
  AlertCircle,
  ExternalLink,
  Building2,
  Calendar,
  Layers
} from 'lucide-react';
import { useEcom } from '../context/EcomContext';
import { downloadAndPrintInvoice } from '../utils/invoiceGenerator';

export const OrderTrackingModal = () => {
  const { 
    activeModal, 
    setActiveModal, 
    trackingOrder, 
    setTrackingOrder,
    fetchTrackOrder,
    handleCancelOrder,
    handleReturnOrder,
    showToast 
  } = useEcom();

  const [isSyncing, setIsSyncing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [expandedEvents, setExpandedEvents] = useState({});

  // Auto-fetch latest live status from backend API when modal is opened or order changes
  useEffect(() => {
    if (activeModal === 'tracking' && trackingOrder?.orderNumber) {
      let isMounted = true;
      setIsSyncing(true);
      fetchTrackOrder(trackingOrder.orderNumber, true)
        .catch(() => {})
        .finally(() => {
          if (isMounted) setIsSyncing(false);
        });
      return () => { isMounted = false; };
    }
  }, [activeModal, trackingOrder?.orderNumber]);

  if (activeModal !== 'tracking' || !trackingOrder) return null;

  const steps = [
    { key: 'ORDER_CONFIRMED', label: 'Order Confirmed' },
    { key: 'PACKED', label: 'Packed & Invoice Generated' },
    { key: 'SHIPPED', label: 'Shipped (AWB Assigned)' },
    { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
    { key: 'DELIVERED', label: 'Delivered' }
  ];

  const getStepIndex = (status) => {
    switch (status) {
      case 'ORDER_CONFIRMED': return 0;
      case 'PACKED': return 1;
      case 'SHIPPED': return 2;
      case 'OUT_FOR_DELIVERY': return 3;
      case 'DELIVERED': return 4;
      default: return 0;
    }
  };

  const handleRefreshLive = async () => {
    if (!trackingOrder?.orderNumber) return;
    setIsSyncing(true);
    try {
      const updated = await fetchTrackOrder(trackingOrder.orderNumber, true);
      if (updated) {
        showToast('Live tracking synchronized with courier partner!', 'success');
      }
    } catch (e) {
      showToast('Could not refresh tracking', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSearchTrack = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const found = await fetchTrackOrder(searchQuery.trim(), true);
      if (found) {
        setSearchQuery('');
        showToast(`Tracking details found for #${found.orderNumber}`, 'success');
      }
    } catch (err) {
      showToast(err.message || 'No tracking record found for this ID/AWB', 'error');
    } finally {
      setIsSearching(false);
    }
  };

  const handleDownloadInvoice = (so) => {
    try {
      downloadAndPrintInvoice(trackingOrder, so);
      showToast(`Tax Invoice for package #${so?.sellerOrderId || trackingOrder?.orderNumber} downloaded!`, 'success');
    } catch (e) {
      showToast('Failed to download invoice', 'error');
    }
  };

  const togglePackageEvents = (sellerOrderId) => {
    setExpandedEvents(prev => ({
      ...prev,
      [sellerOrderId]: !prev[sellerOrderId]
    }));
  };

  const isOrderDelivered = trackingOrder.masterStatus === 'DELIVERED' || trackingOrder.sellerOrders?.every(s => s.status === 'DELIVERED');
  const isOrderCancelled = trackingOrder.masterStatus === 'CANCELLED' || trackingOrder.sellerOrders?.every(s => s.status === 'CANCELLED');
  const isReturnRequested = trackingOrder.masterStatus === 'RETURN_REQUESTED';

  return (
    <div 
      onClick={() => setActiveModal('orders')}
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
          width: '920px',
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
          padding: '20px 28px',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#0f172a',
          color: '#ffffff',
          flexWrap: 'wrap',
          gap: '14px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setActiveModal('orders')}
              style={{
                backgroundColor: 'rgba(255,255,255,0.12)',
                color: '#ffffff',
                border: '1px solid rgba(255,255,255,0.2)',
                padding: '6px 12px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: '700',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer'
              }}
              title="Return to Order List"
            >
              <span>← All Orders</span>
            </button>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Package size={20} style={{ color: '#38bdf8' }} />
                <h3 style={{ fontSize: '18px', fontWeight: '800', margin: 0 }}>
                  Live Tracking • #{trackingOrder.orderNumber}
                </h3>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  backgroundColor: isOrderCancelled ? 'rgba(239,68,68,0.2)' : isOrderDelivered ? 'rgba(16,185,129,0.2)' : 'rgba(56,189,248,0.2)',
                  color: isOrderCancelled ? '#f87171' : isOrderDelivered ? '#4ade80' : '#38bdf8',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  fontSize: '11px',
                  fontWeight: '700'
                }}>
                  <span style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    backgroundColor: 'currentColor',
                    animation: isOrderCancelled ? 'none' : 'pulse 2s infinite'
                  }} />
                  {isOrderCancelled ? 'Cancelled' : isOrderDelivered ? 'Delivered' : isSyncing ? 'Syncing...' : 'Live Connected'}
                </span>
              </div>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                Placed on {new Date(trackingOrder.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} | Total: ₹{trackingOrder.totalAmount?.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={handleRefreshLive}
              disabled={isSyncing}
              style={{
                backgroundColor: 'rgba(255,255,255,0.12)',
                color: '#ffffff',
                border: '1px solid rgba(255,255,255,0.2)',
                padding: '6px 12px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                cursor: isSyncing ? 'not-allowed' : 'pointer'
              }}
              title="Fetch latest updates from logistics partner"
            >
              <RotateCw size={13} className={isSyncing ? 'animate-spin' : ''} />
              <span>{isSyncing ? 'Refreshing...' : 'Live Sync'}</span>
            </button>

            <button
              onClick={() => setActiveModal('orders')}
              style={{
                backgroundColor: 'rgba(255,255,255,0.1)',
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                cursor: 'pointer',
                border: 'none'
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div style={{ padding: '24px 28px' }}>
          
          {/* Quick Track Input Bar */}
          <form 
            onSubmit={handleSearchTrack}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: '#f8fafc',
              border: '1px solid #cbd5e1',
              borderRadius: '12px',
              padding: '6px 10px 6px 14px',
              marginBottom: '20px'
            }}
          >
            <Search size={16} style={{ color: '#64748b' }} />
            <input 
              type="text"
              placeholder="Track another shipment by Order ID (e.g. ORD-2026-98124) or AWB..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                border: 'none',
                background: 'transparent',
                outline: 'none',
                flex: 1,
                fontSize: '13px',
                color: '#0f172a'
              }}
            />
            <button
              type="submit"
              disabled={isSearching || !searchQuery.trim()}
              style={{
                backgroundColor: '#2563eb',
                color: '#ffffff',
                border: 'none',
                padding: '6px 14px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: '700',
                cursor: (isSearching || !searchQuery.trim()) ? 'not-allowed' : 'pointer',
                opacity: (isSearching || !searchQuery.trim()) ? 0.6 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              {isSearching ? <RotateCw size={13} className="animate-spin" /> : null}
              <span>Track API</span>
            </button>
          </form>

          {/* Shipping Address Snapshot */}
          <div style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            padding: '14px 18px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <MapPin size={20} style={{ color: '#ff3e6c', flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Delivery Destination</div>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a' }}>
                  {trackingOrder.customer?.name} • {trackingOrder.shippingAddress?.street}, {trackingOrder.shippingAddress?.city}, {trackingOrder.shippingAddress?.pincode}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {!isOrderCancelled && !isOrderDelivered && !isReturnRequested && (
                <button
                  type="button"
                  onClick={() => handleCancelOrder(trackingOrder.orderNumber)}
                  style={{
                    backgroundColor: '#fee2e2',
                    color: '#dc2626',
                    border: '1px solid #fecaca',
                    padding: '5px 12px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Cancel Order
                </button>
              )}
              {isOrderDelivered && !isReturnRequested && (
                <button
                  type="button"
                  onClick={() => handleReturnOrder(trackingOrder.orderNumber)}
                  style={{
                    backgroundColor: '#fef3c7',
                    color: '#d97706',
                    border: '1px solid #fde68a',
                    padding: '5px 12px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Request Return / Refund
                </button>
              )}
            </div>
          </div>

          {/* Seller Packages Steppers */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {trackingOrder.sellerOrders?.map((so, idx) => {
              const currentStepIdx = getStepIndex(so.status);
              const isPkgCancelled = so.status === 'CANCELLED';
              const isEventsOpen = expandedEvents[so.sellerOrderId];

              return (
                <div 
                  key={so.sellerOrderId || idx}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: '16px',
                    padding: '20px',
                    backgroundColor: '#ffffff',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
                  }}
                >
                  {/* Package Top Meta */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '18px',
                    borderBottom: '1px solid #f1f5f9',
                    paddingBottom: '12px',
                    flexWrap: 'wrap',
                    gap: '10px'
                  }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span className="badge-tag">PACKAGE {idx + 1}</span>
                        <h4 style={{ fontSize: '15px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                          {so.sellerName}
                        </h4>
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginTop: '3px' }}>
                        Tracking AWB: <strong style={{ color: '#0284c7' }}>{so.awbNumber || 'Generating...'}</strong> ({so.courierPartner || 'Delhivery Express'})
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        onClick={() => togglePackageEvents(so.sellerOrderId)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '12px',
                          color: '#475569',
                          fontWeight: '600',
                          backgroundColor: '#f1f5f9',
                          padding: '6px 12px',
                          borderRadius: '6px',
                          border: '1px solid #e2e8f0',
                          cursor: 'pointer'
                        }}
                      >
                        <Clock size={13} />
                        <span>{isEventsOpen ? 'Hide History' : 'Timeline'}</span>
                      </button>

                      <button
                        onClick={() => handleDownloadInvoice(so)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '12px',
                          color: '#2563eb',
                          fontWeight: '700',
                          backgroundColor: '#eff6ff',
                          padding: '6px 12px',
                          borderRadius: '6px',
                          border: '1px solid #bfdbfe',
                          cursor: 'pointer'
                        }}
                      >
                        <Download size={14} />
                        <span>GST Tax Invoice</span>
                      </button>
                    </div>
                  </div>

                  {/* Visual Stepper */}
                  {!isPkgCancelled ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', margin: '24px 0' }}>
                      {steps.map((st, i) => {
                        const isCompleted = i <= currentStepIdx;
                        const isCurrent = i === currentStepIdx;

                        return (
                          <div 
                            key={st.key}
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              zIndex: 2,
                              width: '90px',
                              textAlign: 'center'
                            }}
                          >
                            <div style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              backgroundColor: isCompleted ? '#10b981' : '#f1f5f9',
                              color: isCompleted ? '#ffffff' : '#94a3b8',
                              border: isCurrent ? '3px solid #6ee7b7' : 'none',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '12px',
                              fontWeight: '800',
                              boxShadow: isCompleted ? '0 4px 10px rgba(16,185,129,0.3)' : 'none',
                              marginBottom: '6px'
                            }}>
                              {isCompleted ? <CheckCircle2 size={16} /> : i + 1}
                            </div>
                            <span style={{
                              fontSize: '11px',
                              fontWeight: isCompleted ? '700' : '500',
                              color: isCompleted ? '#0f172a' : '#94a3b8',
                              lineHeight: 1.2
                            }}>
                              {st.label}
                            </span>
                          </div>
                        );
                      })}

                      {/* Stepper Horizontal Connecting Line */}
                      <div style={{
                        position: 'absolute',
                        top: '16px',
                        left: '45px',
                        right: '45px',
                        height: '3px',
                        backgroundColor: '#e2e8f0',
                        zIndex: 1
                      }}>
                        <div style={{
                          height: '100%',
                          backgroundColor: '#10b981',
                          width: `${(currentStepIdx / (steps.length - 1)) * 100}%`,
                          transition: 'width 0.4s ease'
                        }} />
                      </div>
                    </div>
                  ) : (
                    <div style={{
                      backgroundColor: '#fef2f2',
                      border: '1px solid #fee2e2',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      margin: '16px 0',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      color: '#b91c1c'
                    }}>
                      <AlertCircle size={18} />
                      <span style={{ fontSize: '13px', fontWeight: '600' }}>
                        This package was cancelled.
                      </span>
                    </div>
                  )}

                  {/* Expandable Carrier Timeline Events */}
                  {isEventsOpen && (
                    <div style={{
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                      padding: '16px',
                      marginBottom: '16px',
                      animation: 'fadeIn 0.2s ease-in-out'
                    }}>
                      <div style={{ fontSize: '12px', fontWeight: '800', color: '#334155', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Clock size={14} style={{ color: '#0284c7' }} />
                        <span>Live Courier & Gateway History</span>
                      </div>
                      
                      {so.trackingEvents && so.trackingEvents.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingLeft: '8px', borderLeft: '2px solid #cbd5e1' }}>
                          {so.trackingEvents.map((evt, eIdx) => (
                            <div key={eIdx} style={{ position: 'relative', paddingLeft: '12px' }}>
                              <div style={{
                                position: 'absolute',
                                left: '-15px',
                                top: '4px',
                                width: '8px',
                                height: '8px',
                                borderRadius: '50%',
                                backgroundColor: eIdx === so.trackingEvents.length - 1 ? '#0284c7' : '#94a3b8'
                              }} />
                              <div style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a' }}>
                                {evt.status}
                              </div>
                              <div style={{ fontSize: '11px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span>📍 {evt.location}</span>
                                {evt.timestamp && (
                                  <span>• {new Date(evt.timestamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div style={{ fontSize: '12px', color: '#94a3b8' }}>No milestone events recorded yet.</div>
                      )}
                    </div>
                  )}

                  {/* Items list */}
                  <div style={{ backgroundColor: '#f8fafc', borderRadius: '10px', padding: '12px 16px' }}>
                    <div style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', marginBottom: '8px' }}>
                      Items in this package:
                    </div>
                    {so.items?.map((item, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '13px', padding: '4px 0' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <img src={item.thumbnail} alt="" style={{ width: '32px', height: '32px', borderRadius: '4px', objectFit: 'cover' }} />
                          <span>
                            {item.title}
                            <span style={{ fontSize: '11px', color: '#64748b', marginLeft: '6px' }}>
                              {item.size ? `[${item.size}]` : ''} {item.color ? `• ${item.color}` : ''}
                            </span>
                            <strong style={{ marginLeft: '4px' }}>×{item.quantity}</strong>
                          </span>
                        </div>
                        <span style={{ fontWeight: '700' }}>₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                  </div>

                </div>
              );
            })}
          </div>

        </div>

      </div>
    </div>
  );
};

