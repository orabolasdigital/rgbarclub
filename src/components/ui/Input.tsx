import React from 'react';

type BaseInputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
  fullWidth?: boolean;
  inputClassName?: string;
};

export function Input({ label, error, fullWidth = true, className = '', inputClassName = '', ...props }: BaseInputProps) {
  const containerClass = fullWidth ? 'w-full' : '';
  
  return (
    <div className={`flex flex-col gap-2 ${containerClass} ${className}`}>
      {label && <label className="font-oswald tracking-widest text-[#a0a0a0] text-sm uppercase">{label}</label>}
      <input 
        className={`bg-[#050505] border ${error ? 'border-red-500' : 'border-white/20'} p-3 text-white font-barlow focus:border-[#ff4d00] focus:shadow-[0_0_10px_rgba(255,77,0,0.15)] outline-none transition-all ${inputClassName}`}
        {...props}
      />
      {error && <span className="font-barlow text-xs text-red-500">{error}</span>}
    </div>
  );
}

type BaseTextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  error?: string;
  fullWidth?: boolean;
  inputClassName?: string;
};

export function Textarea({ label, error, fullWidth = true, className = '', inputClassName = '', ...props }: BaseTextareaProps) {
  const containerClass = fullWidth ? 'w-full' : '';
  
  return (
    <div className={`flex flex-col gap-2 ${containerClass} ${className}`}>
      {label && <label className="font-oswald tracking-widest text-[#a0a0a0] text-sm uppercase">{label}</label>}
      <textarea 
        className={`bg-[#050505] border ${error ? 'border-red-500' : 'border-white/20'} p-3 text-white font-barlow focus:border-[#ff4d00] focus:shadow-[0_0_10px_rgba(255,77,0,0.15)] outline-none transition-all min-h-[120px] ${inputClassName}`}
        {...props}
      />
      {error && <span className="font-barlow text-xs text-red-500">{error}</span>}
    </div>
  );
}

type BaseSelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  error?: string;
  fullWidth?: boolean;
  options: {value: string; label: string}[];
  inputClassName?: string;
};

export function Select({ label, error, fullWidth = true, options, className = '', inputClassName = '', ...props }: BaseSelectProps) {
  const containerClass = fullWidth ? 'w-full' : '';
  
  return (
    <div className={`flex flex-col gap-2 ${containerClass} ${className}`}>
      {label && <label className="font-oswald tracking-widest text-[#a0a0a0] text-sm uppercase">{label}</label>}
      <select 
        className={`bg-[#050505] border ${error ? 'border-red-500' : 'border-white/20'} p-3 text-white font-barlow focus:border-[#ff4d00] focus:shadow-[0_0_10px_rgba(255,77,0,0.15)] outline-none transition-all appearance-none cursor-pointer ${inputClassName}`}
        {...props}
      >
        <option key="default-empty" value="" disabled hidden>Selecione...</option>
        {options.map((opt, idx) => (
          <option key={`${opt.value}-${idx}`} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      {error && <span className="font-barlow text-xs text-red-500">{error}</span>}
    </div>
  );
}
