import React from 'react';
import { Helmet } from 'react-helmet-async';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
  type?: string;
  jsonLd?: Record<string, any>;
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
  const defaultTitle = metaEnv.VITE_SEO_TITLE || "RG Bar Club";
  const defaultDesc = metaEnv.VITE_SEO_DESCRIPTION || "RG Bar Club - O clube mais exclusivo e seguro de São Paulo. Festas, barbearia, massagem, bar e eventos.";
  const defaultKeywords = metaEnv.VITE_SEO_KEYWORDS || "RG Bar Club, clube são paulo, bar libertino, festas gay sp, armários sp, eventos";
  const defaultImage = metaEnv.VITE_SEO_IMAGE || "https://static.wixstatic.com/media/02c8e0_c90f85f3ee824087b9ceecf8f898c700~mv2.png";
  const defaultUrl = metaEnv.VITE_SEO_URL || (typeof window !== 'undefined' ? window.location.origin : "https://rgbarclub.com.br");

  const activeTitle = title || defaultTitle;
  const activeDesc = description || defaultDesc;
  const activeKeywords = keywords || defaultKeywords;
  const activeImage = image || defaultImage;
  const activeUrl = url || defaultUrl;

  const fullTitle = activeTitle === defaultTitle ? activeTitle : `${activeTitle} | ${defaultTitle}`;
  const canonicalUrl = typeof window !== 'undefined' ? window.location.href.split('?')[0] : activeUrl;
  
  const finalOgTitle = ogTitle || fullTitle;
  const finalOgDescription = ogDescription || activeDesc;

  // Schema padrão LocalBusiness + Organization para GEO / AEO / LLMO
  const defaultSchema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": "RG Bar Club",
    "image": activeImage,
    "url": activeUrl,
    "telephone": "+5511999999999",
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "São Paulo",
      "addressRegion": "SP",
      "addressCountry": "BR"
    },
    "description": activeDesc,
    "priceRange": "$$"
  };

  const finalSchema = jsonLd || defaultSchema;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={activeDesc} />
      <meta name="keywords" content={activeKeywords} />
      <meta name="robots" content={noindex ? "noindex, nofollow" : "index, follow"} />
      <link rel="canonical" href={canonicalUrl} />
      
      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={activeUrl} />
      <meta property="og:title" content={finalOgTitle} />
      <meta property="og:description" content={finalOgDescription} />
      <meta property="og:image" content={activeImage} />
      <meta property="og:image:alt" content={finalOgTitle} />
      <meta property="og:site_name" content="RG Bar Club" />

      {/* Twitter */}
      <meta property="twitter:card" content="summary_large_image" />
      <meta property="twitter:url" content={activeUrl} />
      <meta property="twitter:title" content={finalOgTitle} />
      <meta property="twitter:description" content={finalOgDescription} />
      <meta property="twitter:image" content={activeImage} />

      {/* Structured Data (JSON-LD) para SEO / GEO / AEO / LLMO */}
      <script type="application/ld+json">
        {JSON.stringify(finalSchema)}
      </script>
    </Helmet>
  );
};
