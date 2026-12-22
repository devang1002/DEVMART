import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useEcom } from '../context/EcomContext';

export const Toast = () => {
  const { toast } = useEcom();
  if (!toast) return null;

  const icons = {
    success: <CheckCircle2 size={18} className="text-emerald-500" />,
    error: <AlertCircle size={18} className="text-rose-500" />,
    info: <Info size={18} className="text-blue-500" />
  };

  return (
    <div style={{
      position: 'fixed',
      bottom: '24px',
      right: '24px',
      zIndex: 9999,
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      backgroundColor: '#0f172a',
      color: '#ffffff',
      padding: '12px 20px',
      borderRadius: '12px',
      boxShadow: '0 20px 30px -10px rgba(0,0,0,0.3)',
      border: '1px solid rgba(255,255,255,0.1)',
      fontSize: '14px',
      fontWeight: '500',
      animation: 'fadeIn 0.2s ease-out'
    }}>
      {icons[toast.type] || icons.success}
      <span>{toast.message}</span>
    </div>
  );
};
