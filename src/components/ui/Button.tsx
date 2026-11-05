import React from 'react';
import { Link } from 'react-router-dom';

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  href?: string;
  children?: React.ReactNode;
};

export function Button({ 
  children, 
  variant = 'primary', 
  size = 'md',
  className = '', 
  icon,
  iconPosition = 'left',
  fullWidth,
  href,
  ...props 
}: ButtonProps) {
  
  const baseClasses = "inline-flex items-center justify-center tracking-widest uppercase transition-all duration-200 font-oswald cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-center select-none touch-manipulation active:scale-[0.98]";
  
  const variantClasses = {
    primary: "border border-rg-orange bg-rg-black text-rg-orange hover:!bg-[#ff4d00] hover:!text-black hover:text-black shadow-[0_0_10px_rgba(255,77,0,0.1)] hover:shadow-[0_0_15px_rgba(255,77,0,0.4)]",
    secondary: "border border-rg-gray text-rg-muted bg-rg-black hover:bg-rg-gray hover:text-rg-white",
    success: "border border-rg-success bg-rg-black text-rg-success hover:bg-rg-success hover:text-rg-black shadow-[0_0_10px_rgba(57,181,74,0.1)] hover:shadow-[0_0_15px_rgba(57,181,74,0.4)]",
    danger: "border border-red-600 bg-rg-black text-red-600 hover:bg-red-600 hover:text-rg-white shadow-[0_0_10px_rgba(220,38,38,0.1)] hover:shadow-[0_0_15px_rgba(220,38,38,0.4)]",
    outline: "border-2 border-rg-orange text-rg-orange bg-transparent hover:!bg-[#ff4d00] hover:!text-black hover:text-black",
    ghost: "border border-transparent bg-transparent text-rg-orange hover:bg-rg-orange/10",
  };

  const sizeClasses = {
    sm: "min-h-[40px] px-3.5 py-2 text-xs font-archivo rounded-md",
    md: "min-h-[46px] px-5 py-2.5 text-sm rounded-md",
    lg: "min-h-[52px] px-6 py-3.5 text-base font-bold rounded-lg",
  };

  const widthClass = fullWidth ? "w-full" : "";

  const finalClasses = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${widthClass} ${className}`.trim();

  const content = (
    <>
      {icon && iconPosition === 'left' && <span className={children ? "mr-2" : ""}>{icon}</span>}
      {children}
      {icon && iconPosition === 'right' && <span className={children ? "ml-2" : ""}>{icon}</span>}
    </>
  );

  if (href) {
    if (href.startsWith('http') || href.startsWith('mailto') || href.startsWith('tel')) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" className={finalClasses}>
          {content}
        </a>
      );
    }
    return (
      <Link to={href} className={finalClasses}>
        {content}
      </Link>
    );
  }

  return (
    <button className={finalClasses} {...props}>
      {content}
    </button>
  );
}
