import React from 'react';

const icons = { success: '✓', error: '✕', info: 'ℹ' };

export default function Toast({ msg, type = 'success' }) {
  return (
    <div className={`toast toast-${type}`}>
      <span>{icons[type] || '✓'}</span>
      <span>{msg}</span>
    </div>
  );
}
