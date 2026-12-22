import React from 'react';
import { 
  Printer, 
  X, 
  CheckCircle, 
  Building2, 
  CreditCard, 
  Calendar, 
  ShieldCheck, 
  FileText,
  DollarSign
} from 'lucide-react';

export default function SettlementVoucherModal({ isOpen, onClose, voucher }) {
  if (!isOpen || !voucher) return null;

  const seller = voucher.seller || {};
  const bank = seller.bankDetails || voucher.bankDetails || {};
  const grossSales = Number(voucher.grossSales || 0);
  const commissionRate = Number(voucher.commissionRate || 10);
  const commissionCut = Number(voucher.commissionCut || (grossSales * commissionRate) / 100);
  const netPayout = Number(voucher.netPayout || (grossSales - commissionCut));

  const handlePrint = () => {
    window.print();
  };

  return (
    <div 
      className="voucher-modal-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.75)',
        backdropFilter: 'blur(5px)',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        overflowY: 'auto'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .printable-voucher, .printable-voucher * {
            visibility: visible;
          }
          .printable-voucher {
            position: absolute;
            left: 0;
            top: 0;
            width: 100% !important;
            margin: 0 !important;
            padding: 24px !important;
            box-shadow: none !important;
            border: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div 
        style={{
          width: '100%',
          maxWidth: '750px',
          backgroundColor: '#ffffff',
          borderRadius: '20px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '92vh'
        }}
      >
        {/* Top Header Toolbar (No Print) */}
        <div 
          className="no-print"
          style={{
            padding: '16px 24px',
            backgroundColor: '#0f172a',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #1e293b'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FileText size={20} color="#38bdf8" />
            <span style={{ fontWeight: '800', fontSize: '15px', letterSpacing: '0.3px' }}>
              Official Settlement Remittance Advice
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              onClick={handlePrint}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 16px',
                borderRadius: '8px',
                backgroundColor: '#2563eb',
                color: '#ffffff',
                border: 'none',
                fontWeight: '700',
                fontSize: '13px',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              <Printer size={15} />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                backgroundColor: '#1e293b',
                color: '#94a3b8',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Printable Document Body */}
        <div 
          style={{ 
            overflowY: 'auto', 
            padding: '36px 36px 30px', 
            backgroundColor: '#ffffff' 
          }}
        >
          <div 
            className="printable-voucher"
            style={{
              border: '2px solid #e2e8f0',
              borderRadius: '16px',
              padding: '32px',
              backgroundColor: '#ffffff',
              color: '#0f172a',
              fontFamily: 'Inter, system-ui, -apple-system, sans-serif'
            }}
          >
            {/* Document Watermark / Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0f172a', paddingBottom: '20px', marginBottom: '24px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    backgroundColor: '#ff3e6c',
                    color: '#ffffff',
                    fontWeight: '900',
                    fontSize: '18px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>M</span>
                  <span style={{ fontSize: '22px', fontWeight: '900', letterSpacing: '-0.5px', color: '#0f172a' }}>
                    MARKETPLACE ENTERPRISE
                  </span>
                </div>
                <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                  Merchant Treasury & Settlement Division • Payout Advice
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{
                  display: 'inline-block',
                  padding: '4px 12px',
                  borderRadius: '6px',
                  backgroundColor: '#ecfdf5',
                  color: '#059669',
                  border: '1px solid #a7f3d0',
                  fontWeight: '900',
                  fontSize: '12px',
                  letterSpacing: '0.5px'
                }}>
                  PAID & SETTLED
                </div>
                <div style={{ fontSize: '12px', fontFamily: 'monospace', fontWeight: '800', color: '#0f172a', marginTop: '6px' }}>
                  {voucher.settlementId}
                </div>
                <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                  Date: {voucher.transferredAt ? new Date(voucher.transferredAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : new Date().toLocaleDateString('en-IN')}
                </div>
              </div>
            </div>

            {/* Merchant and Beneficiary Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px', padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <div>
                <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>
                  Beneficiary Merchant Details
                </div>
                <div style={{ fontSize: '15px', fontWeight: '900', color: '#0f172a' }}>
                  {seller.tradeName || 'Authorized Seller'}
                </div>
                <div style={{ fontSize: '12px', color: '#475569', marginTop: '2px' }}>
                  {seller.businessName || seller.tradeName}
                </div>
                <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                  <strong>Seller ID:</strong> {seller.sellerId || voucher.sellerId || 'sel_apex'}
                </div>
                <div style={{ fontSize: '11px', color: '#64748b' }}>
                  <strong>GSTIN:</strong> {seller.gstin || '27AAAPL1234E1Z1'} • <strong>PAN:</strong> {seller.pan || 'AAAPL1234E'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>
                  Direct Credit Bank Account
                </div>
                <div style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a' }}>
                  {bank.bankName || 'HDFC Bank Ltd'}
                </div>
                <div style={{ fontSize: '12px', color: '#334155', fontFamily: 'monospace', marginTop: '2px' }}>
                  A/C: {bank.accountNumber ? `••••${bank.accountNumber.slice(-4)}` : '••••1928'}
                </div>
                <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                  <strong>IFSC:</strong> {bank.ifsc || 'HDFC0001824'}
                </div>
                <div style={{ fontSize: '11px', color: '#64748b' }}>
                  <strong>A/C Holder:</strong> {bank.holderName || seller.ownerName || seller.businessName}
                </div>
              </div>
            </div>

            {/* Cycle & Period Information */}
            <div style={{ marginBottom: '24px', padding: '12px 16px', borderRadius: '10px', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Calendar size={18} color="#2563eb" />
                <span style={{ fontSize: '13px', fontWeight: '800', color: '#1e40af' }}>
                  Settlement Cycle Period:
                </span>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#1e3a8a' }}>
                  {voucher.periodLabel || '3-Month Quarter Agreement'}
                </span>
              </div>
              <span style={{ fontSize: '11px', fontWeight: '800', padding: '3px 8px', borderRadius: '4px', backgroundColor: '#dbeafe', color: '#1d4ed8' }}>
                {voucher.periodType || 'QUARTERLY (3 MONTHS)'}
              </span>
            </div>

            {/* Financial Ledger Calculation Table */}
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '24px' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a', color: '#ffffff', fontSize: '12px', textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', borderRadius: '8px 0 0 0' }}>Description</th>
                  <th style={{ padding: '12px 16px', textAlign: 'center' }}>Rate / Basis</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right', borderRadius: '0 8px 0 0' }}>Amount (INR)</th>
                </tr>
              </thead>
              <tbody style={{ fontSize: '13px' }}>
                <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '14px 16px', fontWeight: '600' }}>
                    Gross Sales Volume (Fulfilled & Delivered Orders)
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 'normal' }}>
                      Cancelled and returned orders strictly excluded from settlement calculation
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'center', color: '#64748b' }}>
                    Cycle Total
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: '800', color: '#0f172a' }}>
                    ₹{grossSales.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                </tr>

                <tr style={{ borderBottom: '1px solid #e2e8f0', backgroundColor: '#fff5f5' }}>
                  <td style={{ padding: '14px 16px', color: '#be123c', fontWeight: '600' }}>
                    Platform Commission Fee (Retained by Marketplace)
                    <div style={{ fontSize: '11px', color: '#9f1239', fontWeight: 'normal' }}>
                      Agreed contractual platform fee for technology, hosting, and payment gateway facilitation
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'center', color: '#be123c', fontWeight: '700' }}>
                    {commissionRate}%
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: '800', color: '#be123c' }}>
                    -₹{commissionCut.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                </tr>

                <tr style={{ backgroundColor: '#f0fdf4', borderTop: '2px solid #059669', borderBottom: '2px solid #059669' }}>
                  <td style={{ padding: '16px', fontWeight: '900', color: '#065f46', fontSize: '14px' }}>
                    NET REMITTANCE AMOUNT TRANSFERRED
                  </td>
                  <td style={{ padding: '16px', textAlign: 'center', color: '#065f46', fontWeight: '800', fontSize: '12px' }}>
                    Direct Bank NEFT / IMPS
                  </td>
                  <td style={{ padding: '16px', textAlign: 'right', fontWeight: '900', color: '#047857', fontSize: '20px' }}>
                    ₹{netPayout.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Bank Remittance Details & UTR Stamp */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px', marginBottom: '24px', alignItems: 'center' }}>
              <div style={{ padding: '14px 18px', borderRadius: '12px', border: '1px dashed #cbd5e1', backgroundColor: '#f8fafc' }}>
                <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>
                  Banking Reference & UTR
                </div>
                <div style={{ fontSize: '16px', fontWeight: '900', fontFamily: 'monospace', color: '#2563eb', marginTop: '4px' }}>
                  {voucher.utrNumber || 'HDFC98234710293'}
                </div>
                <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                  Method: Corporate RTGS/NEFT • Status: <strong>Settled Successfully</strong>
                </div>
                {voucher.notes && (
                  <div style={{ fontSize: '11px', color: '#475569', marginTop: '4px', fontStyle: 'italic' }}>
                    Note: "{voucher.notes}"
                  </div>
                )}
              </div>

              <div style={{ textAlign: 'center', border: '2px dashed #059669', padding: '12px', borderRadius: '12px', backgroundColor: '#f0fdf4' }}>
                <ShieldCheck size={28} color="#059669" style={{ margin: '0 auto 4px' }} />
                <div style={{ fontSize: '12px', fontWeight: '900', color: '#065f46', textTransform: 'uppercase' }}>
                  Digitally Authenticated
                </div>
                <div style={{ fontSize: '10px', color: '#047857', marginTop: '2px' }}>
                  Automated Merchant Payout Engine v2.4
                </div>
              </div>
            </div>

            {/* Legal Footnote */}
            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', color: '#94a3b8' }}>
              <div>
                This is a computer-generated remittance advice. No signature is required.
              </div>
              <div>
                Confidential • For Merchant & Platform Audit Only
              </div>
            </div>
          </div>
        </div>

        {/* Footer Close Button */}
        <div 
          className="no-print"
          style={{
            padding: '16px 24px',
            backgroundColor: '#f8fafc',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '12px'
          }}
        >
          <button
            onClick={onClose}
            style={{
              padding: '10px 20px',
              borderRadius: '8px',
              backgroundColor: '#e2e8f0',
              color: '#334155',
              border: 'none',
              fontWeight: '700',
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            Close
          </button>
          <button
            onClick={handlePrint}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 24px',
              borderRadius: '8px',
              backgroundColor: '#2563eb',
              color: '#ffffff',
              border: 'none',
              fontWeight: '700',
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            <Printer size={16} />
            Print Voucher
          </button>
        </div>
      </div>
    </div>
  );
}
