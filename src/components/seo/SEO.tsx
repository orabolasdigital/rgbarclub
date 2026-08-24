import React from 'react';
import { Helmet } from 'react-helmet-async';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
  type?: string;
  jsonLd?: Record<string, any> | Array<Record<string, any>>;
  ogTitle?: string;
  ogDescription?: string;
  noindex?: boolean;
}

export const SEO: React.FC<SEOProps> = ({ 
  title, 
  description,
  keywords,
  image,
  url,
  type = "website",
  jsonLd,
  ogTitle,
  ogDescription,
  noindex = false
}) => {
  const metaEnv = (import.meta as any).env || {};
  const defaultTitle = metaEnv.VITE_SEO_TITLE || "RG Bar Club | O Clube Mais Exclusivo de São Paulo";
  const defaultDesc = metaEnv.VITE_SEO_DESCRIPTION || "RG Bar Club - O clube e bar libertino mais tradicional e exclusivo de São Paulo. Festas temáticas, barbearia, massagem, bar premium, armários privativos e eventos exclusivos em Vila Mariana.";
  const defaultKeywords = metaEnv.VITE_SEO_KEYWORDS || "RG Bar Club, clube são paulo, bar libertino sp, festas temáticas sp, vila mariana, barbearia sp, massagem sp, armários sp, eventos gay sp, sauna sp, vida noturna sp";
  const defaultImage = metaEnv.VITE_SEO_IMAGE || "https://static.wixstatic.com/media/02c8e0_c90f85f3ee824087b9ceecf8f898c700~mv2.png";
  const defaultUrl = metaEnv.VITE_SEO_URL || (typeof window !== 'undefined' ? window.location.origin : "https://rgbarclub.com.br");

  const activeTitle = title || defaultTitle;
  const activeDesc = description || defaultDesc;
  const activeKeywords = keywords || defaultKeywords;
  const activeImage = image || defaultImage;
  const activeUrl = url || defaultUrl;

  const fullTitle = activeTitle === defaultTitle ? activeTitle : `${activeTitle} | RG Bar Club`;
  const canonicalUrl = typeof window !== 'undefined' ? window.location.href.split('?')[0] : activeUrl;
  
  const finalOgTitle = ogTitle || fullTitle;
  const finalOgDescription = ogDescription || activeDesc;

  // Schema completo Multi-Type para LocalBusiness, NightClub, BarOrPub, Organization e GEO / LLMO (AI Engines)
  const defaultSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["NightClub", "BarOrPub", "LocalBusiness", "EntertainmentBusiness"],
        "@id": "https://rgbarclub.com.br/#organization",
        "name": "RG Bar Club",
        "legalName": "RG Bar Club São Paulo",
        "alternateName": ["RG Club", "RG Bar", "RG Leather Club"],
        "url": "https://rgbarclub.com.br",
        "logo": {
          "@type": "ImageObject",
          "url": "https://static.wixstatic.com/media/02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2~mv2.png",
          "caption": "RG Bar Club Logo"
        },
        "image": [
          activeImage,
          "https://static.wixstatic.com/media/02c8e0_c90f85f3ee824087b9ceecf8f898c700~mv2.png"
        ],
        "description": activeDesc,
        "telephone": "+55-11-92525-6659",
        "email": "rgbarclubleather@gmail.com",
        "priceRange": "$$",
        "currenciesAccepted": "BRL",
        "paymentAccepted": "Cash, Credit Card, Debit Card, PIX",
        "address": {
          "@type": "PostalAddress",
          "streetAddress": "Rua Rio Grande, 33",
          "addressLocality": "São Paulo",
          "addressRegion": "SP",
          "postalCode": "04018-000",
          "addressCountry": "BR"
        },
        "geo": {
          "@type": "GeoCoordinates",
          "latitude": -23.585252,
          "longitude": -46.643324
        },
        "hasMap": "https://maps.google.com/?q=Rua+Rio+Grande+33+Vila+Mariana+Sao+Paulo",
        "openingHoursSpecification": [
          {
            "@type": "OpeningHoursSpecification",
            "dayOfWeek": ["Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
            "opens": "20:00",
            "closes": "06:00"
          }
        ],
        "sameAs": [
          "https://instagram.com/rgbarclub",
          "https://www.facebook.com/rgbarclub"
        ],
        "areaServed": {
          "@type": "City",
          "name": "São Paulo"
        },
        "amenityFeature": [
          { "@type": "LocationFeatureSpecification", "name": "Bar Premium", "value": true },
          { "@type": "LocationFeatureSpecification", "name": "Armários Privativos", "value": true },
          { "@type": "LocationFeatureSpecification", "name": "Serviço de Barbearia", "value": true },
          { "@type": "LocationFeatureSpecification", "name": "Serviço de Massagem", "value": true },
          { "@type": "LocationFeatureSpecification", "name": "Espaço Climatizado", "value": true },
          { "@type": "LocationFeatureSpecification", "name": "Wi-Fi Gratuito", "value": true }
        ],
        "knowsAbout": [
          "Festas temáticas em São Paulo",
          "Vida noturna masculina",
          "Eventos e baladas em Vila Mariana",
          "Espaço para eventos e locações privadas"
        ]
      },
      {
        "@type": "WebSite",
        "@id": "https://rgbarclub.com.br/#website",
        "url": "https://rgbarclub.com.br",
        "name": "RG Bar Club",
        "publisher": {
          "@id": "https://rgbarclub.com.br/#organization"
        },
        "inLanguage": "pt-BR"
      }
    ]
  };

  const finalSchema = jsonLd ? (
    Array.isArray(jsonLd) 
      ? { "@context": "https://schema.org", "@graph": jsonLd }
      : (jsonLd["@context"] ? jsonLd : { "@context": "https://schema.org", ...jsonLd })
  ) : defaultSchema;

  return (
    <Helmet>
      {/* Título e Metadados Básicos */}
      <title>{fullTitle}</title>
      <meta name="description" content={activeDesc} />
      <meta name="keywords" content={activeKeywords} />
      <meta name="robots" content={noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"} />
      <link rel="canonical" href={canonicalUrl} />
      
      {/* Metadados Geográficos (GEO / Local SEO) */}
      <meta name="geo.region" content="BR-SP" />
      <meta name="geo.placename" content="São Paulo" />
      <meta name="geo.position" content="-23.585252;-46.643324" />
      <meta name="ICBM" content="-23.585252, -46.643324" />
      <meta name="language" content="Portuguese" />

      {/* LLM & AI Search Engine Signals (Perplexity, ChatGPT, Claude, Gemini) */}
      <meta name="author" content="RG Bar Club" />
      <meta name="publisher" content="RG Bar Club" />
      <meta name="rating" content="adult" />
      <link rel="alternate" hrefLang="pt-BR" href={canonicalUrl} />
      
      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={finalOgTitle} />
      <meta property="og:description" content={finalOgDescription} />
      <meta property="og:image" content={activeImage} />
      <meta property="og:image:alt" content={finalOgTitle} />
      <meta property="og:site_name" content="RG Bar Club" />
      <meta property="og:locale" content="pt_BR" />

      {/* Twitter */}
      <meta property="twitter:card" content="summary_large_image" />
      <meta property="twitter:url" content={canonicalUrl} />
      <meta property="twitter:title" content={finalOgTitle} />
      <meta property="twitter:description" content={finalOgDescription} />
      <meta property="twitter:image" content={activeImage} />

      {/* Structured Data (JSON-LD) para SEO / GEO / Schema.org / LLMs */}
      <script type="application/ld+json">
        {JSON.stringify(finalSchema)}
      </script>
    </Helmet>
  );
};
