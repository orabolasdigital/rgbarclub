import React from 'react';
import { CaretRight } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';

interface CardProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  imageUrl?: string;
  imageAlt?: string;
  borderColor?: string;
  className?: string;
  href?: string;
  children?: React.ReactNode;
}

export function Card({ 
  title, 
  description, 
  icon, 
  imageUrl, 
  imageAlt, 
  borderColor, 
  className = '', 
  href,
  children
}: CardProps) {
  const CardWrapper = href ? (props: any) => <Link to={href} {...props} /> : (props: any) => <div {...props} />;
  
  return (
    <CardWrapper className={`group bg-rg-card border border-rg-border hover:border-rg-orange transition-all duration-300 ease-[cubic-bezier(0.175,0.885,0.32,1.275)] flex flex-col p-6 md:p-8 cursor-pointer ${className}`}
                 style={borderColor ? { borderColor, borderTopWidth: 2 } : {}}>
      
      {imageUrl && (
        <div className="w-full aspect-video overflow-hidden border border-rg-gray/30 mb-6 bg-rg-black relative">
           <div className="absolute inset-0 bg-black/40 group-hover:bg-transparent transition-all z-10"></div>
           <img src={imageUrl} alt={imageAlt || title} className="w-full h-full object-cover filter grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500" />
        </div>
      )}

      {icon && (
        <div className="mb-4 text-rg-orange group-hover:scale-110 group-hover:-translate-y-1 transition-transform">
          {icon}
        </div>
      )}

      <h3 className="font-alfa text-xl md:text-2xl text-rg-white uppercase tracking-wide mb-2 group-hover:text-rg-orange transition-colors">
        {title}
      </h3>
      
      {description && (
        <p className="font-barlow text-rg-muted text-sm md:text-base leading-relaxed mb-4">
          {description}
        </p>
      )}

      {children}

      {href && !children && (
        <div className="mt-auto pt-4 flex items-center text-rg-gray text-xs font-oswald uppercase tracking-widest group-hover:text-rg-orange transition-colors">
          <span>Acessar</span>
          <CaretRight weight="bold" className="ml-1" />
        </div>
      )}
    </CardWrapper>
  );
}
