import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'outline' | 'custom';
  color?: string; // used for custom variant ONLY
  className?: string;
  size?: string;
  key?: any;
}

export function Badge({ children, variant = 'primary', color, className = '', ...props }: BadgeProps) {
  const baseClasses = "inline-flex items-center justify-center px-2 py-0.5 text-[10px] font-oswald uppercase tracking-widest rounded-sm";
  
  if (variant === 'custom' && color) {
    return (
      <span 
        className={`${baseClasses} ${className}`}
        style={{
          backgroundColor: `${color}15`,
          color: color,
          border: `1px solid ${color}40`,
        }}
        {...props}
      >
        {children}
      </span>
    );
  }

  const variantClasses = {
    primary: "bg-[#ff4d00]/10 text-[#ff4d00] border border-[#ff4d00]/30",
    secondary: "bg-white/10 text-gray-300 border border-white/20",
    success: "bg-green-500/10 text-green-500 border border-green-500/30",
    danger: "bg-red-500/10 text-red-500 border border-red-500/30",
    warning: "bg-yellow-500/10 text-yellow-500 border border-yellow-500/30",
    info: "bg-blue-500/10 text-blue-500 border border-blue-500/30",
    outline: "bg-transparent text-gray-400 border border-gray-600",
    custom: "" // Handled above
  };

  return (
    <span className={`${baseClasses} ${variantClasses[variant]} ${className}`} {...props}>
      {children}
    </span>
  );
}
