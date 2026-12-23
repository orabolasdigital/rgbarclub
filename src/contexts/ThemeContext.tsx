import React, { createContext, useContext, useEffect, useState } from 'react';
import { db } from '../lib/firebase';
import { doc, onSnapshot } from 'firebase/firestore';

export interface ThemeConfig {
  preset: string;
  colors: {
    primary: string;
    secondary: string;
    backgroundPrimary: string;
    backgroundSecondary: string;
    textPrimary: string;
    textSecondary: string;
    lines: string;
    accentSuccess?: string;
    accentWarning?: string;
    accentDanger?: string;
  };
  fonts: {
    h1: { family: string; weight: string; style: string };
    h2: { family: string; weight: string; style: string };
    h3: { family: string; weight: string; style: string };
    body: { family: string; weight: string; style: string };
    heading?: string; // keeping these for backwards compatibility if needed
    subtitle?: { family: string; weight: string; style: string };
  };
  buttons: {
    primary: { shape: string; radius: string; fill: string; outlineThickness: string; outlineColor: string; border: string; bg: string; text: string; hoverBg: string; hoverText: string; animation?: string; glow?: boolean; };
    secondary: { shape: string; radius: string; fill: string; outlineThickness: string; outlineColor: string; border: string; bg: string; text: string; hoverBg: string; hoverText: string; animation?: string; };
    danger?: { shape: string; radius: string; fill: string; outlineThickness: string; outlineColor: string; border: string; bg: string; text: string; hoverBg: string; hoverText: string; };
  };
  lines?: {
    thickness: string;
    style: 'solid' | 'dashed' | 'dotted';
    color: string;
    opacity?: string;
  };
  icons?: {
    style: 'outline' | 'solid' | '3d' | 'emoji';
  };
  boxes?: {
    radius: string;
    fillType: 'solid' | 'translucent' | 'gradient';
    fillColor: string;
    borderThickness: string;
    borderColor: string;
    shadow?: 'none' | 'subtle' | 'glow' | 'strong';
    backdropBlur?: boolean;
  };
  modals?: {
    radius: string;
    bgColor: string;
    borderColor: string;
    backdropBlur?: boolean;
    backdropOpacity?: string;
  };
  panels?: {
    theme: 'dark' | 'light';
    pdvTheme?: 'dark' | 'light';
    density?: 'compact' | 'comfortable';
  };
  animations: {
    transition: 'none' | 'horizontal' | 'vertical' | 'crossfade' | 'out-in';
    buttonScale?: boolean;
    buttonGlow?: boolean;
  };
  background: {
    type: 'color' | 'image' | 'video' | 'dark' | 'light' | 'gradient';
    value: string;
    overlayOpacity?: string;
  };
}

export const DEFAULT_THEME: ThemeConfig = {
  preset: 'orange-black-straight-line',
  colors: {
    primary: '#ff4d00',
    secondary: '#ff002c',
    backgroundPrimary: '#000000',
    backgroundSecondary: '#0a0a0a',
    textPrimary: '#ffffff',
    textSecondary: '#cccccc',
    lines: '#333333',
    accentSuccess: '#39b54a',
    accentWarning: '#eab308',
    accentDanger: '#ef4444',
  },
  fonts: {
    h1: { family: 'Oswald, sans-serif', weight: '700', style: 'normal' },
    h2: { family: 'Oswald, sans-serif', weight: '600', style: 'normal' },
    h3: { family: 'Oswald, sans-serif', weight: '500', style: 'normal' },
    body: { family: 'Barlow Condensed, sans-serif', weight: '400', style: 'normal' },
    heading: 'Oswald, sans-serif',
  },
  buttons: {
    primary: { shape: 'straight', radius: '0px', fill: 'solid', outlineThickness: '0px', outlineColor: '#ff4d00', border: 'none', bg: '#ff4d00', text: '#000000', hoverBg: '#ffffff', hoverText: '#000000', animation: 'scale-click', glow: false },
    secondary: { shape: 'straight', radius: '0px', fill: 'solid', outlineThickness: '1px', outlineColor: '#ff4d00', border: '1px solid #ff4d00', bg: 'transparent', text: '#ff4d00', hoverBg: '#ff4d00', hoverText: '#000000', animation: 'scale-click' },
    danger: { shape: 'straight', radius: '0px', fill: 'solid', outlineThickness: '0px', outlineColor: '#ef4444', border: 'none', bg: '#ef4444', text: '#ffffff', hoverBg: '#dc2626', hoverText: '#ffffff' },
  },
  lines: {
    thickness: '1px',
    style: 'solid',
    color: '#333333',
    opacity: '1'
  },
  icons: {
    style: 'outline'
  },
  boxes: {
    radius: '8px',
    fillType: 'solid',
    fillColor: '#0a0a0a',
    borderThickness: '1px',
    borderColor: '#333333',
    shadow: 'subtle',
    backdropBlur: true
  },
  modals: {
    radius: '12px',
    bgColor: '#0c0c0c',
    borderColor: '#333333',
    backdropBlur: true,
    backdropOpacity: '0.9'
  },
  panels: {
    theme: 'dark',
    pdvTheme: 'dark',
    density: 'comfortable'
  },
  animations: {
    transition: 'none',
    buttonScale: true,
    buttonGlow: false
  },
  background: {
    type: 'dark',
    value: '#000000',
    overlayOpacity: '0.6'
  }
};

const ThemeContext = createContext<{theme: ThemeConfig; loading: boolean}>({
  theme: DEFAULT_THEME,
  loading: true
});

const getStoredTheme = (): ThemeConfig => {
  try {
    const stored = localStorage.getItem('rg_bar_club_theme');
    if (stored) {
      const parsed = JSON.parse(stored);
      return {
        ...DEFAULT_THEME,
        ...parsed,
        colors: { ...DEFAULT_THEME.colors, ...parsed.colors },
        fonts: { ...DEFAULT_THEME.fonts, ...parsed.fonts },
        buttons: { ...DEFAULT_THEME.buttons, ...parsed.buttons },
        lines: parsed.lines ? { ...DEFAULT_THEME.lines, ...parsed.lines } : DEFAULT_THEME.lines,
        boxes: parsed.boxes ? { ...DEFAULT_THEME.boxes, ...parsed.boxes } : DEFAULT_THEME.boxes,
        modals: parsed.modals ? { ...DEFAULT_THEME.modals, ...parsed.modals } : DEFAULT_THEME.modals,
        background: parsed.background ? { ...DEFAULT_THEME.background, ...parsed.background } : DEFAULT_THEME.background,
        panels: parsed.panels ? { ...DEFAULT_THEME.panels, ...parsed.panels } : DEFAULT_THEME.panels,
      };
    }
  } catch (e) {
    console.error("Error reading stored theme from localStorage:", e);
  }
  return DEFAULT_THEME;
};

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeConfig>(getStoredTheme);
  const [loading, setLoading] = useState(() => {
    try {
      return !localStorage.getItem('rg_bar_club_theme');
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'settings', 'layout_config'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as Partial<ThemeConfig>;
        const mergedTheme: ThemeConfig = { 
            ...DEFAULT_THEME, 
            ...data,
            fonts: { ...DEFAULT_THEME.fonts, ...data.fonts },
            buttons: { ...DEFAULT_THEME.buttons, ...data.buttons },
            colors: { ...DEFAULT_THEME.colors, ...data.colors },
            lines: { ...DEFAULT_THEME.lines, ...data.lines },
            boxes: { ...DEFAULT_THEME.boxes, ...data.boxes },
            modals: { ...DEFAULT_THEME.modals, ...data.modals },
            panels: { ...DEFAULT_THEME.panels, ...data.panels },
            animations: { ...DEFAULT_THEME.animations, ...data.animations },
            background: { ...DEFAULT_THEME.background, ...data.background }
        };
        setTheme(mergedTheme);
        try {
          localStorage.setItem('rg_bar_club_theme', JSON.stringify(mergedTheme));
        } catch (e) {
          console.error("Error saving theme to localStorage:", e);
        }
      }
      setLoading(false);
    }, (error) => {
      console.error("Error fetching theme:", error);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    const root = document.documentElement;

    // Apply colors
    root.style.setProperty('--primary-orange', theme.colors.primary);
    root.style.setProperty('--bg-dark', theme.colors.backgroundPrimary);
    root.style.setProperty('--text-light', theme.colors.textPrimary);
    root.style.setProperty('--text-muted', theme.colors.textSecondary);
    root.style.setProperty('--text-gray', theme.colors.textSecondary);
    
    root.style.setProperty('--theme-color-primary', theme.colors.primary);
    root.style.setProperty('--theme-color-secondary', theme.colors.secondary);
    root.style.setProperty('--theme-bg-primary', theme.colors.backgroundPrimary);
    root.style.setProperty('--theme-bg-secondary', theme.colors.backgroundSecondary);
    root.style.setProperty('--theme-text-primary', theme.colors.textPrimary);
    root.style.setProperty('--theme-text-secondary', theme.colors.textSecondary);
    
    // Lines and Separators
    const lineColor = theme.lines?.color || theme.colors.lines || '#333333';
    const lineThickness = theme.lines?.thickness || '1px';
    const lineStyle = theme.lines?.style || 'solid';
    root.style.setProperty('--theme-color-lines', lineColor);
    root.style.setProperty('--theme-line-thickness', lineThickness);
    root.style.setProperty('--theme-line-style', lineStyle);
    
    // Apply fonts
    const headingFont = theme.fonts.h1?.family || theme.fonts.heading || 'Oswald, sans-serif';
    const bodyFont = theme.fonts.body?.family || 'Barlow Condensed, sans-serif';
    root.style.setProperty('--theme-font-heading', headingFont);
    root.style.setProperty('--theme-font-body', bodyFont);
    root.style.setProperty('--font-oswald', headingFont);
    root.style.setProperty('--font-barlow', bodyFont);
    root.style.setProperty('--theme-font-h1', theme.fonts?.h1?.family || headingFont);
    root.style.setProperty('--theme-font-h2', theme.fonts?.h2?.family || headingFont);
    root.style.setProperty('--theme-font-h3', theme.fonts?.h3?.family || headingFont);

    // Load Google Fonts dynamically
    try {
      const fontFamiliesToLoad = new Set<string>();
      ['h1', 'h2', 'h3', 'body'].forEach((type) => {
        const f = (theme.fonts[type as keyof ThemeConfig['fonts']] as any)?.family;
        if (f) {
          const name = f.split(',')[0].replace(/['"]/g, '').trim();
          if (name) fontFamiliesToLoad.add(name);
        }
      });
      
      fontFamiliesToLoad.add('Oswald');
      fontFamiliesToLoad.add('Barlow Condensed');
      fontFamiliesToLoad.add('Inter');

      const fontString = Array.from(fontFamiliesToLoad)
        .map(name => `family=${name.replace(/\s+/g, '+')}:wght@300;400;500;600;700;800;900`)
        .join('&');

      const linkId = 'dynamic-google-fonts';
      let link = document.getElementById(linkId) as HTMLLinkElement;
      if (!link) {
        link = document.createElement('link');
        link.id = linkId;
        link.rel = 'stylesheet';
        document.head.appendChild(link);
      }
      link.href = `https://fonts.googleapis.com/css2?${fontString}&display=swap`;
    } catch (e) {
      console.error('Error loading dynamic fonts', e);
    }
    
    // Background type mapping for the CSS or main wrapper
    root.style.setProperty('--theme-bg-type', theme.background.type);
    root.style.setProperty('--theme-bg-value', theme.background.value);
    root.style.setProperty('--theme-bg-overlay', theme.background.overlayOpacity || '0.6');
    
    // Apply Box styling
    if (theme.boxes) {
      root.style.setProperty('--theme-box-radius', theme.boxes.radius || '8px');
      root.style.setProperty('--theme-box-bg', theme.boxes.fillColor || theme.colors.backgroundSecondary);
      root.style.setProperty('--theme-box-border', theme.boxes.borderThickness === '0px' ? 'none' : `${theme.boxes.borderThickness} ${theme.lines?.style || 'solid'} ${theme.boxes.borderColor || lineColor}`);
      if (theme.boxes.shadow === 'glow') {
        root.style.setProperty('--theme-box-shadow', `0 0 20px ${theme.colors.primary}33`);
      } else if (theme.boxes.shadow === 'strong') {
        root.style.setProperty('--theme-box-shadow', '0 10px 30px rgba(0,0,0,0.8)');
      } else if (theme.boxes.shadow === 'subtle') {
        root.style.setProperty('--theme-box-shadow', '0 4px 12px rgba(0,0,0,0.4)');
      } else {
        root.style.setProperty('--theme-box-shadow', 'none');
      }
    }

    // Apply Modal styling
    if (theme.modals) {
      root.style.setProperty('--theme-modal-radius', theme.modals.radius || '12px');
      root.style.setProperty('--theme-modal-bg', theme.modals.bgColor || '#0c0c0c');
      root.style.setProperty('--theme-modal-border', `1px solid ${theme.modals.borderColor || lineColor}`);
      root.style.setProperty('--theme-modal-backdrop-opacity', theme.modals.backdropOpacity || '0.9');
    }

    // Apply Button styling
    if (theme.buttons) {
      if (theme.buttons.primary) {
        root.style.setProperty('--theme-btn-primary-radius', theme.buttons.primary.radius || '0px');
        root.style.setProperty('--theme-btn-primary-border', theme.buttons.primary.border || 'none');
        root.style.setProperty('--theme-btn-primary-bg', theme.buttons.primary.bg || theme.colors.primary);
        root.style.setProperty('--theme-btn-primary-text', theme.buttons.primary.text || '#000000');
        root.style.setProperty('--theme-btn-primary-hover-bg', theme.buttons.primary.hoverBg || '#ffffff');
        root.style.setProperty('--theme-btn-primary-hover-text', theme.buttons.primary.hoverText || '#000000');
      }
      if (theme.buttons.secondary) {
        root.style.setProperty('--theme-btn-secondary-radius', theme.buttons.secondary.radius || '0px');
        root.style.setProperty('--theme-btn-secondary-border', theme.buttons.secondary.border || `1px solid ${theme.colors.primary}`);
        root.style.setProperty('--theme-btn-secondary-bg', theme.buttons.secondary.bg || 'transparent');
        root.style.setProperty('--theme-btn-secondary-text', theme.buttons.secondary.text || theme.colors.primary);
        root.style.setProperty('--theme-btn-secondary-hover-bg', theme.buttons.secondary.hoverBg || theme.colors.primary);
        root.style.setProperty('--theme-btn-secondary-hover-text', theme.buttons.secondary.hoverText || '#000000');
      }
    }

  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, loading }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useThemeConfig = () => useContext(ThemeContext);
