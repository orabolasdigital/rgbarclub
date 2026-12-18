# Relatório Completo do Design System — RG Bar Club

Este documento reúne a especificação completa do **Design System Oficial do RG Bar Club (`RG Black Orange`)**, estruturada como modelo reutilizável para importação em outros projetos (React + Tailwind CSS v4 + Phosphor Icons + Google Fonts).

> **Dica:** Você também pode exportar este modelo diretamente em **JSON**, **CSS** ou **Markdown** pelo painel administrativo em **Personalização → Banco de Layouts / Design System & Relatório**.

---

## 1. Fundamentos & Direção Visual

- **Tema Base:** Dark-first de alto contraste (`#000000` / `#0A0A0A` / `#0C0C0C`)
- **Cor de Assinatura:** Laranja vibrante `#ff4d00` com brilho quente `#ff9b0d`
- **Geometria:** Linhas retas (`0px` border-radius) nos botões principais e containers operacionais
- **Tipografia:** Títulos condensados em caixa alta (`Oswald`) + corpo condensado legível (`Barlow Condensed`) + display marcante (`Alfa Slab One`)
- **Iconografia:** Phosphor Icons (`@phosphor-icons/web`), estilo padrão `outline` (`ph`) com preenchimento (`ph-fill`) para estados ativos e badges

---

## 2. Tokens de Cores

| Categoria | Token CSS | Valor | Uso Principal |
| :--- | :--- | :--- | :--- |
| Marca | `--theme-color-primary` / `--primary-orange` | `#ff4d00` | CTAs primários, bordas ativas, destaques |
| Marca | `--theme-color-primary-glow` | `#ff9b0d` | Brilho de hover e gradientes quentes |
| Marca | `--theme-color-secondary` | `#ff002c` | Acento secundário e avisos críticos |
| Semântica | `--theme-color-success` | `#39b54a` | Botão Comprar (`.btn-comprar`), aprovações |
| Semântica | `--theme-color-warning` | `#f59e0b` | Pagamentos pendentes e modo degustação |
| Semântica | `--theme-color-danger` | `#ef4444` | Erros, exclusões e bloqueios |
| Superfície | `--theme-bg-primary` / `--bg-dark` | `#000000` | Fundo global |
| Superfície | `--theme-bg-secondary` | `#0a0a0a` | Painéis administrativos e containers |
| Superfície | `--theme-bg-card` | `#0c0c0c` | Cards de eventos, produtos e boxes |
| Superfície | `--theme-bg-elevated` | `#111111` | Blocos internos e previews |
| Texto | `--theme-text-primary` | `#ffffff` | Títulos e valores principais |
| Texto | `--theme-text-secondary` | `#cccccc` | Descrições e textos corridos |
| Texto | `--theme-text-muted` | `#a0a0a0` | Metadados e placeholders |
| Bordas | `--theme-color-lines` | `#333333` | Divisores e bordas estruturais |

---

## 3. Tipografia

```html
<link href="https://fonts.googleapis.com/css2?family=Alfa+Slab+One&family=Archivo+Narrow:wght@400;500;600;700&family=Barlow+Condensed:wght@300;400;500;600;700&family=Oswald:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
```

- **Display:** `'Alfa Slab One', cursive`
- **H1 / H2 / H3:** `'Oswald', sans-serif` (pesos `700` / `600` / `500`, `uppercase`, `letter-spacing: 0.08em`)
- **Corpo:** `'Barlow Condensed', sans-serif` (pesos `400` / `500`, `line-height: 1.5`)

---

## 4. Variáveis CSS Prontas (`index.css`)

```css
:root {
  --theme-color-primary: #ff4d00;
  --theme-color-primary-glow: #ff9b0d;
  --theme-color-secondary: #ff002c;
  --theme-color-success: #39b54a;
  --theme-bg-primary: #000000;
  --theme-bg-secondary: #0a0a0a;
  --theme-bg-card: #0c0c0c;
  --theme-text-primary: #ffffff;
  --theme-text-secondary: #cccccc;
  --theme-text-muted: #a0a0a0;
  --theme-color-lines: #333333;
  --theme-font-display: 'Alfa Slab One', cursive;
  --theme-font-h1: 'Oswald', sans-serif;
  --theme-font-h2: 'Oswald', sans-serif;
  --theme-font-h3: 'Oswald', sans-serif;
  --theme-font-body: 'Barlow Condensed', sans-serif;
  --theme-btn-primary-radius: 0px;
  --theme-btn-primary-bg: #ff4d00;
  --theme-btn-primary-text: #000000;
  --theme-box-radius: 0px;
  --theme-box-bg: #0a0a0a;
  --theme-box-border: 1px solid rgba(255, 255, 255, 0.1);
}
```

---

## 5. Modelo JSON Importável (`rg-design-system.json`)

```json
{
  "$schema": "https://orabolas.digital/schemas/design-system/v1.json",
  "meta": {
    "name": "RG Bar Club — Design System Oficial",
    "presetId": "orange-black-straight-line",
    "version": "1.0.0",
    "mode": "dark",
    "stack": ["React", "Tailwind CSS v4", "Phosphor Icons", "Google Fonts"]
  },
  "tokens": {
    "colors": {
      "primary": "#ff4d00",
      "primaryGlow": "#ff9b0d",
      "secondary": "#ff002c",
      "success": "#39b54a",
      "backgroundPrimary": "#000000",
      "backgroundSecondary": "#0a0a0a",
      "card": "#0c0c0c",
      "textPrimary": "#ffffff",
      "textSecondary": "#cccccc",
      "lines": "#333333"
    },
    "fonts": {
      "display": "Alfa Slab One, cursive",
      "h1": { "family": "Oswald, sans-serif", "weight": "700", "style": "normal" },
      "h2": { "family": "Oswald, sans-serif", "weight": "600", "style": "normal" },
      "h3": { "family": "Oswald, sans-serif", "weight": "500", "style": "normal" },
      "body": { "family": "Barlow Condensed, sans-serif", "weight": "400", "style": "normal" }
    },
    "buttons": {
      "primary": { "shape": "straight", "radius": "0px", "fill": "solid", "bg": "#ff4d00", "text": "#000000", "hoverBg": "#ffffff", "hoverText": "#000000" },
      "secondary": { "shape": "straight", "radius": "0px", "fill": "solid", "border": "1px solid #ff4d00", "bg": "transparent", "text": "#ff4d00" }
    },
    "boxes": { "radius": "0px", "fillType": "solid", "fillColor": "#0a0a0a", "borderThickness": "1px", "borderColor": "#333333" },
    "icons": { "library": "Phosphor Icons", "style": "outline" },
    "panels": { "theme": "dark" },
    "animations": { "transition": "none" },
    "background": { "type": "dark", "value": "#000000" }
  }
}
```
