import React from 'react';

export interface Tab {
  id: string;
  label: string;
  icon?: React.ReactNode;
  color?: string;
}

interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onChange: (tabId: string) => void;
  className?: string;
}

export function Tabs({ tabs, activeTab, onChange, className = '' }: TabsProps) {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {tabs.map(tab => {
        const isActive = activeTab === tab.id;
        const color = tab.color || '#ff4d00';
        
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`flex items-center gap-2 px-6 py-3 font-barlow font-bold uppercase tracking-widest text-sm border-b-2 whitespace-nowrap transition-colors focus:outline-none`}
            style={{
               borderColor: isActive ? color : 'transparent',
               color: isActive ? color : '#9ca3af',
               backgroundColor: isActive ? `${color}15` : 'transparent'
            }}
          >
            {tab.icon && <span>{tab.icon}</span>}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
