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
  const defaultTitle = metaEnv.VITE_SEO_TITLE || "Modelo Template";
  const defaultDesc = metaEnv.VITE_SEO_DESCRIPTION || "Clube de encontros, bar e diversão.";
  const defaultKeywords = metaEnv.VITE_SEO_KEYWORDS || "clube, bar, balada, festas, encontros";
  const defaultImage = metaEnv.VITE_SEO_IMAGE || "";
  const defaultUrl = metaEnv.VITE_SEO_URL || (typeof window !== 'undefined' ? window.location.origin : "");

  const activeTitle = title || defaultTitle;
  const activeDesc = description || defaultDesc;
  const activeKeywords = keywords || defaultKeywords;
  const activeImage = image || defaultImage;
  const activeUrl = url || defaultUrl;

  const fullTitle = activeTitle === defaultTitle ? activeTitle : `${activeTitle} | ${defaultTitle}`;
  const canonicalUrl = typeof window !== 'undefined' ? window.location.href.split('?')[0] : activeUrl;
  
  const finalOgTitle = ogTitle || fullTitle;
  const finalOgDescription = ogDescription || activeDesc;
  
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
      {activeImage && <meta property="og:image" content={activeImage} />}

      {/* Twitter */}
      <meta property="twitter:card" content="summary_large_image" />
      <meta property="twitter:url" content={activeUrl} />
      <meta property="twitter:title" content={finalOgTitle} />
      <meta property="twitter:description" content={finalOgDescription} />
      {activeImage && <meta property="twitter:image" content={activeImage} />}

      {/* Structured Data (JSON-LD) for GEO/SEO */}
      {jsonLd && (
        <script type="application/ld+json">
          {JSON.stringify(jsonLd)}
        </script>
      )}
    </Helmet>
  );
};
