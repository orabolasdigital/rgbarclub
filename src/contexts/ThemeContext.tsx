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
  };
  fonts: {
    h1: { family: string; weight: string; style: string };
    h2: { family: string; weight: string; style: string };
    h3: { family: string; weight: string; style: string };
    body: { family: string; weight: string; style: string };
    heading?: string; // keeping these for backwards compatibility if needed
  };
  buttons: {
    primary: { shape: string; radius: string; fill: string; outlineThickness: string; outlineColor: string; border: string; bg: string; text: string; hoverBg: string; hoverText: string; };
    secondary: { shape: string; radius: string; fill: string; outlineThickness: string; outlineColor: string; border: string; bg: string; text: string; hoverBg: string; hoverText: string; };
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
  };
  panels?: {
    theme: 'dark' | 'light';
  };
  animations: {
    transition: 'none' | 'horizontal' | 'vertical' | 'crossfade' | 'out-in';
  };
  background: {
    type: 'color' | 'image' | 'video' | 'dark' | 'light';
    value: string;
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
  },
  fonts: {
    h1: { family: 'Oswald, sans-serif', weight: '700', style: 'normal' },
    h2: { family: 'Oswald, sans-serif', weight: '600', style: 'normal' },
    h3: { family: 'Oswald, sans-serif', weight: '500', style: 'normal' },
    body: { family: 'Barlow Condensed, sans-serif', weight: '400', style: 'normal' },
    heading: 'Oswald, sans-serif',
  },
  buttons: {
    primary: { shape: 'straight', radius: '0px', fill: 'solid', outlineThickness: '0px', outlineColor: '#ff4d00', border: 'none', bg: '#ff4d00', text: '#000000', hoverBg: '#ffffff', hoverText: '#000000' },
    secondary: { shape: 'straight', radius: '0px', fill: 'solid', outlineThickness: '1px', outlineColor: '#ff4d00', border: '1px solid #ff4d00', bg: 'transparent', text: '#ff4d00', hoverBg: '#ff4d00', hoverText: '#000000' },
  },
  icons: {
    style: 'outline'
  },
  boxes: {
    radius: '0px',
    fillType: 'solid',
    fillColor: '#0a0a0a',
    borderThickness: '0px',
    borderColor: '#333333'
  },
  panels: {
    theme: 'dark'
  },
  animations: {
    transition: 'none',
  },
  background: {
    type: 'dark',
    value: '#000000',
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
        boxes: parsed.boxes ? { ...DEFAULT_THEME.boxes, ...parsed.boxes } : DEFAULT_THEME.boxes,
        background: parsed.background ? { ...DEFAULT_THEME.background, ...parsed.background } : DEFAULT_THEME.background,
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
        const mergedTheme = { 
            ...DEFAULT_THEME, 
            ...data,
            fonts: { ...DEFAULT_THEME.fonts, ...data.fonts },
            buttons: { ...DEFAULT_THEME.buttons, ...data.buttons },
            colors: { ...DEFAULT_THEME.colors, ...data.colors }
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
    root.style.setProperty('--theme-color-lines', theme.colors.lines);
    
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
        .map(name => `family=${name.replace(/\s+/g, '+')}:wght@300;400;500;600;700`)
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
    
    // Apply Box styling
    if (theme.boxes) {
      root.style.setProperty('--theme-box-radius', theme.boxes.radius);
      root.style.setProperty('--theme-box-bg', theme.boxes.fillColor);
      root.style.setProperty('--theme-box-border', theme.boxes.borderThickness === '0px' ? 'none' : `${theme.boxes.borderThickness} solid ${theme.boxes.borderColor}`);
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
