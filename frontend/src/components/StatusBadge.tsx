import React from 'react';
import { formatLabel } from '../utils/format';

interface BadgeProps {
  value: string | null | undefined;
  variant?: 'stage' | 'priority' | 'owner' | 'decision' | 'neutral';
  className?: string;
}

export const StatusBadge: React.FC<BadgeProps> = ({ value, variant = 'stage', className = '' }) => {
  const raw = (value || 'UNKNOWN').toUpperCase();

  let styles = 'bg-[#E1E5F2] text-[#022B3A] border-[#BFDBF7]';

  if (variant === 'stage' || variant === 'decision') {
    if (
      raw.includes('APPROVED') ||
      raw === 'SETTLED' ||
      raw === 'COVERED' ||
      raw === 'APPROPRIATE' ||
      raw === 'CLEAN' ||
      raw === 'PASS' ||
      raw === 'AUTO_APPROVE'
    ) {
      styles = 'bg-[#1F7A8C] text-[#FFFFFF] border-[#1F7A8C]';
    } else if (
      raw === 'HUMAN_REVIEW' ||
      raw === 'NEEDS_HUMAN_REVIEW' ||
      raw === 'QUERY_RAISED' ||
      raw === 'QUERY_RECOMMENDED' ||
      raw === 'PARTIAL' ||
      raw === 'PARTIAL_APPROVE' ||
      raw === 'WARNING' ||
      raw === 'EXCESSIVE' ||
      raw === 'FLAGGED'
    ) {
      styles = 'bg-[#BFDBF7] text-[#022B3A] border-[#1F7A8C]/50';
    } else if (
      raw === 'REJECTED' ||
      raw === 'EXCLUDED' ||
      raw === 'DENIED' ||
      raw === 'FAILED' ||
      raw === 'HIGH_RISK'
    ) {
      styles = 'bg-[#022B3A] text-[#FFFFFF] border-[#022B3A]';
    } else {
      styles = 'bg-[#E1E5F2] text-[#022B3A] border-[#BFDBF7]';
    }
  } else if (variant === 'priority') {
    if (raw === 'URGENT') {
      styles = 'bg-[#022B3A] text-[#FFFFFF] border-[#022B3A]';
    } else if (raw === 'HIGH') {
      styles = 'bg-[#1F7A8C] text-[#FFFFFF] border-[#1F7A8C]';
    } else if (raw === 'NORMAL') {
      styles = 'bg-[#BFDBF7] text-[#022B3A] border-[#1F7A8C]/30';
    } else {
      styles = 'bg-[#E1E5F2] text-[#022B3A] border-[#BFDBF7]';
    }
  } else if (variant === 'owner') {
    styles = 'bg-[#FFFFFF] text-[#022B3A] border-[#1F7A8C]/40';
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight whitespace-nowrap ${styles} ${className}`}
    >
      {formatLabel(raw)}
    </span>
  );
};
