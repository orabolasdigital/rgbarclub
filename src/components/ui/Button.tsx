import React from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'success' | 'outline';
  href?: string;
  icon?: React.ReactNode;
};

export function Button({ 
  children, 
  variant = 'primary', 
  className = '', 
  href, 
  icon,
  ...props 
}: ButtonProps) {
  
  const baseClasses = "inline-flex items-center justify-center font-barlow font-bold tracking-widest text-sm uppercase transition-colors cursor-pointer text-center";
  
  const variantClasses = {
    primary: "border-2 border-[#ff4d00] text-[#ff4d00] bg-black hover:bg-[#ff4d00] hover:text-black",
    secondary: "border-2 border-white/50 text-white/50 bg-black hover:bg-white hover:text-black",
    success: "border-2 border-green-500 text-green-500 bg-black hover:bg-green-500 hover:text-black",
    outline: "border-2 border-[#ff4d00] text-[#ff4d00] bg-black hover:bg-[#ff4d00] hover:text-black"
  };

  const finalClasses = `${baseClasses} ${variantClasses[variant as keyof typeof variantClasses] || variantClasses.primary} px-4 py-2 ${className.replace(/rounded(?:-[a-z]+|-xl|-2xl|-3xl|-full)?/g, '')}`.trim();

  if (href) {
    // If it's an external link
    if (href.startsWith('http') || href.startsWith('mailto') || href.startsWith('tel')) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" className={finalClasses}>
          {icon && <span className="mr-2">{icon}</span>}
          {children}
        </a>
      );
    }
    // Internal link
    return (
      <Link to={href} className={finalClasses}>
        {icon && <span className="mr-2">{icon}</span>}
        {children}
      </Link>
    );
  }

  return (
    <button className={finalClasses} {...props}>
      {icon && <span className="mr-2">{icon}</span>}
      {children}
    </button>
  );
}
