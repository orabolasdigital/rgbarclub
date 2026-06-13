import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';

export function AgeGate() {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const isVerified = localStorage.getItem('rg_age_verified');
    if (!isVerified) {
      setIsOpen(true);
      // Optional: Prevent scrolling while open
      document.body.style.overflow = 'hidden';
    }
  }, []);

  const handleConfirm = () => {
    localStorage.setItem('rg_age_verified', 'true');
    setIsOpen(false);
    document.body.style.overflow = 'auto';
  };

  const handleRules = () => {
    navigate('/regras');
    handleConfirm();
  };
  
  const handlePrivacy = () => {
    // Add logic or a link for privacy if exists.
    // Assuming there isn't a direct route, but we can navigate to legal or fallback to regras
    navigate('/sobre');
    handleConfirm();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div 
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="w-full max-w-[500px] bg-[#0a0a0a] border border-[#ff4d00]/30 shadow-[0_0_30px_rgba(255,77,0,0.15)] flex flex-col items-center text-center p-8 md:p-12"
          >
            {/* Logo */}
            <div className="mb-8">
               <img src="https://static.wixstatic.com/media/02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2~mv2.png" alt="RG Logo" className="w-[120px] md:w-[150px] object-contain mx-auto" />
            </div>

            {/* Title */}
            <div className="flex items-center justify-center gap-3 mb-6 w-full">
              <i className="ph ph-warning text-[#ff4d00] text-3xl md:text-4xl"></i>
              <h1 className="font-alfa text-2xl md:text-3xl text-[#ff4d00] uppercase tracking-wider mb-0 text-shadow-sm" style={{ textShadow: '0 0 10px rgba(255,77,0,0.5)' }}>CONTEÚDO ADULTO</h1>
            </div>

            {/* Description */}
            <p className="font-barlow italic text-gray-300 text-sm md:text-base leading-relaxed mb-10 w-full max-w-[400px]">
              Este site é restrito a conteúdo adulto voltado exclusivamente ao público masculino (HSH). Para acessar, você deve confirmar legalmente que possui 18 anos ou mais.
            </p>

            {/* Button */}
            <button 
              onClick={handleConfirm}
              className="w-full bg-[#ff4d00] text-black font-oswald font-bold uppercase tracking-widest text-sm md:text-base py-4 px-6 hover:bg-white hover:text-black transition-colors duration-300 shadow-[0_0_15px_rgba(255,77,0,0.4)] mb-8"
            >
              Confirmamos Que Sou Maior De Idade
            </button>

            {/* Links */}
            <div className="flex items-center justify-center gap-4 text-xs font-oswald uppercase tracking-widest text-gray-500">
               <button onClick={handleRules} className="hover:text-[#ff4d00] transition-colors">Regras do Clube</button>
               <span className="text-gray-700">•</span>
               <button onClick={handlePrivacy} className="hover:text-[#ff4d00] transition-colors">Privacidade e Sigilo</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
