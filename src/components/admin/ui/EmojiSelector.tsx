import React, { useState, useRef, useEffect } from 'react';
import EmojiPicker, { Theme } from 'emoji-picker-react';

interface EmojiSelectorProps {
  value: string;
  onChange: (emoji: string) => void;
  label?: string;
}

export function EmojiSelector({ value, onChange, label = 'Emoji' }: EmojiSelectorProps) {
  const [showPicker, setShowPicker] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowPicker(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <label className="block text-xs uppercase tracking-widest text-[#ff4d00] font-oswald mb-2">
        {label}
      </label>
      <div 
        onClick={() => setShowPicker(!showPicker)}
        className="w-full bg-black border border-white/20 p-2 text-white h-[42px] flex items-center justify-center text-xl cursor-pointer hover:border-[#ff4d00] transition-colors"
      >
        {value || '😊'}
      </div>
      
      {showPicker && (
        <div className="absolute z-50 top-full left-0 mt-1 shadow-2xl">
          <EmojiPicker 
            theme={Theme.DARK} 
            onEmojiClick={(e) => {
              onChange(e.emoji);
              setShowPicker(false);
            }} 
            lazyLoadEmojis={true}
          />
        </div>
      )}
    </div>
  );
}
