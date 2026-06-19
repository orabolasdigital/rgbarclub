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
  
  const baseClasses = "inline-flex items-center justify-center tracking-widest uppercase transition-all duration-300 font-oswald cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-center";
  
  const variantClasses = {
    primary: "border border-rg-orange bg-rg-black text-rg-orange hover:bg-rg-orange hover:text-rg-black shadow-[0_0_10px_rgba(255,77,0,0.1)] hover:shadow-[0_0_15px_rgba(255,77,0,0.4)]",
    secondary: "border border-rg-gray text-rg-muted bg-rg-black hover:bg-rg-gray hover:text-rg-white",
    success: "border border-rg-success bg-rg-black text-rg-success hover:bg-rg-success hover:text-rg-black shadow-[0_0_10px_rgba(57,181,74,0.1)] hover:shadow-[0_0_15px_rgba(57,181,74,0.4)]",
    danger: "border border-red-600 bg-rg-black text-red-600 hover:bg-red-600 hover:text-rg-white shadow-[0_0_10px_rgba(220,38,38,0.1)] hover:shadow-[0_0_15px_rgba(220,38,38,0.4)]",
    outline: "border-2 border-rg-orange text-rg-orange bg-transparent hover:bg-rg-orange hover:text-rg-black",
    ghost: "border border-transparent bg-transparent text-rg-orange hover:bg-rg-orange/10",
  };

  const sizeClasses = {
    sm: "px-3 py-1.5 text-xs font-archivo",
    md: "px-4 py-2 text-sm",
    lg: "px-6 py-3 text-base font-bold",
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
