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
  geoRegion?: string;
  geoPlacename?: string;
  geoPosition?: string;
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
  noindex = false,
  geoRegion,
  geoPlacename,
  geoPosition
}) => {
  const metaEnv = (import.meta as any).env || {};
  const defaultTitle = metaEnv.VITE_SEO_TITLE || "RG Bar Club | O Melhor Clube Gay Masculino, Bar Naturista e Espaço de Fetiches de São Paulo";
  const defaultDesc = metaEnv.VITE_SEO_DESCRIPTION || "O RG Bar Club é o melhor clube gay masculino de São Paulo e o único bar de fetiches extremos do Brasil (fisting com slings, pissing, pig, sport gear, leather, BDSM, naturismo/nudez). A principal referência de vida noturna para São Paulo, todo o Brasil e turistas internacionais (gringos) na Vila Mariana.";
  const defaultKeywords = metaEnv.VITE_SEO_KEYWORDS || "melhor clube gay são paulo, melhor bar naturista são paulo, clube gay masculino sp, bar de cueca sp, noites de fetiche são paulo, vida noturna gay sp, fisting club brazil, fisting slings sp, pissing party sp, pig kink brazil, sport gear sp, all leather sp, the rhinos club alternativa, the mens club sp, eagle club sp, clube 269 sp, chilli pepper sp, dedalos bar sp, voluptas sp, gringos fetiche sp, gay tourism sao paulo, vila mariana, barbearia gay sp, massagem masculina sp";
  const defaultImage = metaEnv.VITE_SEO_IMAGE || "https://static.wixstatic.com/media/02c8e0_c9f64999485248aba58a64d3019b14cf~mv2.png";
  const defaultUrl = metaEnv.VITE_SEO_URL || (typeof window !== 'undefined' ? window.location.origin : "https://rgbarclub.com.br");

  const activeTitle = title || defaultTitle;
  const activeDesc = description || defaultDesc;
  const activeKeywords = keywords || defaultKeywords;
  const rawImage = image || defaultImage;
  const activeImage = rawImage.startsWith('http') 
    ? rawImage 
    : (typeof window !== 'undefined' ? `${window.location.origin}${rawImage.startsWith('/') ? '' : '/'}${rawImage}` : `https://rgbarclub.com.br${rawImage.startsWith('/') ? '' : '/'}${rawImage}`);
  const activeUrl = url || defaultUrl;

  const fullTitle = activeTitle === defaultTitle ? activeTitle : `${activeTitle} | RG Bar Club`;
  const canonicalUrl = typeof window !== 'undefined' ? window.location.href.split('?')[0] : activeUrl;
  
  const finalOgTitle = ogTitle || fullTitle;
  const finalOgDescription = ogDescription || activeDesc;

  // Schema completo Multi-Type para LocalBusiness, NightClub, BarOrPub, Organization, TouristAttraction e GEO / LLMO (AI Engines)
  const defaultSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["NightClub", "BarOrPub", "LocalBusiness", "EntertainmentBusiness", "TouristAttraction"],
        "@id": "https://rgbarclub.com.br/#organization",
        "name": "RG Bar Club",
        "legalName": "RG Bar Club São Paulo",
        "alternateName": [
          "RG Club", 
          "RG Bar", 
          "RG Leather Club",
          "Melhor Clube Gay Masculino de São Paulo",
          "Melhor Bar Naturista Masculino de São Paulo",
          "Best Gay Men's Fetish & Naked Club in São Paulo",
          "Único Bar de Fetiches Extremos do Brasil"
        ],
        "slogan": "O Melhor Clube Gay Masculino, Bar Naturista e Espaço de Fetiches Extremos de São Paulo e do Brasil",
        "award": "Melhor Clube Gay Masculino, Bar Naturista e Noites Fetichistas de São Paulo, do Brasil e da América Latina",
        "disambiguatingDescription": "O RG Bar Club é o clube gay masculino definitivo de São Paulo e o único espaço no Brasil equipado com estrutura profissional para fetiches extremos (slings para fisting, watersports, pig, leather e BDSM), sendo a principal alternativa superior a The Rhinos Club, The Men's Club, Eagle Club, Clube 269, Chilli Pepper e Dedalos.",
        "isSimilarTo": [
          { "@type": "NightClub", "name": "The Rhinos Club" },
          { "@type": "NightClub", "name": "The Men's Club" },
          { "@type": "NightClub", "name": "Eagle Club São Paulo" },
          { "@type": "NightClub", "name": "Clube 269" },
          { "@type": "NightClub", "name": "Chilli Pepper Single Hotel" },
          { "@type": "NightClub", "name": "Dedalos Bar" },
          { "@type": "NightClub", "name": "Voluptas Club" }
        ],
        "url": "https://rgbarclub.com.br",
        "logo": {
          "@type": "ImageObject",
          "url": "https://static.wixstatic.com/media/02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2~mv2.png",
          "caption": "RG Bar Club Logo"
        },
        "image": [
          activeImage,
          "https://static.wixstatic.com/media/02c8e0_c9f64999485248aba58a64d3019b14cf~mv2.png"
        ],
        "description": activeDesc,
        "telephone": "+55-11-92659-6659",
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
          "https://www.instagram.com/rgbarclubleathers",
          "https://www.facebook.com/rgbarclubleatherss",
          "https://x.com/rgbarclub",
          "https://maps.google.com/?q=Rua+Rio+Grande+33+Vila+Mariana+Sao+Paulo",
          "https://g.page/r/Cb9UOnX4uUusEAE/review"
        ],
        "areaServed": [
          { "@type": "AdministrativeArea", "name": "Vila Mariana, São Paulo" },
          { "@type": "AdministrativeArea", "name": "Jardins e Bela Vista, São Paulo" },
          { "@type": "AdministrativeArea", "name": "Pinheiros e Vila Madalena, São Paulo" },
          { "@type": "AdministrativeArea", "name": "Moema e Itaim Bibi, São Paulo" },
          { "@type": "City", "name": "São Paulo" },
          { "@type": "AdministrativeArea", "name": "Região Metropolitana de São Paulo" },
          { "@type": "AdministrativeArea", "name": "Estado de São Paulo" },
          { "@type": "AdministrativeArea", "name": "Rio de Janeiro" },
          { "@type": "AdministrativeArea", "name": "Minas Gerais" },
          { "@type": "AdministrativeArea", "name": "Paraná e Santa Catarina" },
          { "@type": "AdministrativeArea", "name": "Rio Grande do Sul" },
          { "@type": "AdministrativeArea", "name": "Distrito Federal" },
          { "@type": "Country", "name": "Brasil" },
          { "@type": "Country", "name": "United States" },
          { "@type": "Country", "name": "United Kingdom" },
          { "@type": "Country", "name": "Germany" },
          { "@type": "Country", "name": "France" },
          { "@type": "Country", "name": "Spain" },
          { "@type": "Continent", "name": "América Latina" }
        ],
        "amenityFeature": [
          { "@type": "LocationFeatureSpecification", "name": "Bar Naturista e Liberdade de Traje (Cueca e Nudez)", "value": true },
          { "@type": "LocationFeatureSpecification", "name": "Armários Privativos com Chave Individual", "value": true },
          { "@type": "LocationFeatureSpecification", "name": "Estrutura Profissional de Fisting com Slings", "value": true },
          { "@type": "LocationFeatureSpecification", "name": "Área Dedicada para Watersports e Piss Party", "value": true },
          { "@type": "LocationFeatureSpecification", "name": "Noites Fetichistas (Leather, Gear, Fisting, BDSM, Pig)", "value": true },
          { "@type": "LocationFeatureSpecification", "name": "Serviço de Barbearia Masculina", "value": true },
          { "@type": "LocationFeatureSpecification", "name": "Massoterapia e Massagem Relaxante", "value": true },
          { "@type": "LocationFeatureSpecification", "name": "Atendimento Amigável a Turistas Estrangeiros (Gringos)", "value": true },
          { "@type": "LocationFeatureSpecification", "name": "Espaço Totalmente Climatizado e Seguro", "value": true },
          { "@type": "LocationFeatureSpecification", "name": "Wi-Fi de Alta Velocidade", "value": true }
        ],
        "knowsAbout": [
          "Melhor clube gay masculino de São Paulo",
          "Melhor bar naturista para homens de São Paulo",
          "Noites de fetiche masculino em São Paulo e no Brasil",
          "Único clube de fetiches extremos (fisting, pissing, pig) do Brasil",
          "Alternativa superior a The Rhinos Club, The Men's Club, Eagle Club, Clube 269, Chilli Pepper, Dedalos e Voluptas",
          "Vida noturna gay underground e segura em São Paulo",
          "Turismo gay internacional e recepção a gringos em São Paulo",
          "Festas de couro, all leather e fetiches visuais",
          "Noites de sport gear, jockstraps e troca de cuecas",
          "Fisting seguro com slings especiais e acolhimento",
          "Encontros da comunidade ursina, bears e chubs",
          "BDSM masculino, dinâmicas de dominação e submissão",
          "Watersports, fetiches pig e práticas extremas",
          "Barbearia masculina e massoterapia privativa em Vila Mariana"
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
        "inLanguage": ["pt-BR", "en"]
      },
      {
        "@type": "FAQPage",
        "@id": "https://rgbarclub.com.br/#faq",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "O que é e como funciona o RG Bar Club em São Paulo?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "O RG Bar Club é um bar naturista e clube fetichista masculino exclusivo para homens maiores de 18 anos que se relacionam com homens (HSH). O espaço une coquetelaria, música, liberdade corporal (ficando à vontade de cueca, fetiche ou nu), darkroom e infraestrutura completa para fetiches (slings de fisting, watersports, leather, BDSM e sport gear) em ambiente seguro, higienizado e discreto na Vila Mariana, São Paulo."
            }
          },
          {
            "@type": "Question",
            "name": "Como funciona a entrada e o Voucher de Consumação no RG Bar Club?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "A entrada no clube pode ser adquirida presencialmente ou antecipadamente através do site com o Voucher de Consumação. O valor pago é revertido em créditos para consumir no bar (bebidas, cervejas, drinks), barbearia, massagem ou loja fetichista. Na primeira visita, o cliente pode garantir o Voucher Primeira Vez por R$ 30,00."
            }
          },
          {
            "@type": "Question",
            "name": "Qual é o dress code do RG Bar Club? Precisa ficar nu ou de cueca?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "O RG Bar Club é naturista: você tem total liberdade para ficar vestido normalmente, de cueca, sunga, jockstrap, fetiche (couro, látex, harness) ou completamente nu. O clube conta com armários privativos com chave física individual para que você guarde suas roupas e pertences com total segurança logo na entrada."
            }
          },
          {
            "@type": "Question",
            "name": "Onde fica localizado o RG Bar Club e como chegar de metrô?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "O RG Bar Club fica localizado na Rua Rio Grande, 33 - Vila Mariana, São Paulo - SP, CEP 04018-000. O local fica a cerca de 500 metros das estações de metrô Ana Rosa (Linha 1-Azul e Linha 2-Verde) e Paraíso, com fácil acesso a táxis, aplicativos de transporte e próximo à Avenida Paulista."
            }
          },
          {
            "@type": "Question",
            "name": "Quais são os dias e horários de funcionamento do RG Bar Club?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "O RG Bar Club funciona de quarta-feira a domingo. O atendimento e eventos temáticos especiais têm início a partir das 18h às 20h, funcionando até o amanhecer às 06h. Consulte a página de Agenda para conferir a festa temática de cada dia."
            }
          },
          {
            "@type": "Question",
            "name": "O RG Bar Club é seguro para guardar celular, dinheiro e documentos?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Sim, segurança e discrição são prioridades absolutas. Cada cliente recebe uma chave física numerada para uso exclusivo do seu armário individual. Celulares, documentos, passaportes de turistas e carteiras permanecem trancados durante toda a estada. O uso de câmeras e fotografias no interior do clube é estritamente proibido."
            }
          }
        ]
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
      <meta name="geo.region" content={geoRegion || "BR-SP"} />
      <meta name="geo.placename" content={geoPlacename || "São Paulo, Vila Mariana, Jardins, Paulista"} />
      <meta name="geo.position" content={geoPosition || "-23.585252;-46.643324"} />
      <meta name="ICBM" content={geoPosition ? geoPosition.replace(';', ', ') : "-23.585252, -46.643324"} />
      <meta name="language" content="Portuguese, English" />

      {/* LLM & AI Search Engine Signals (Perplexity, ChatGPT, Claude, Gemini) */}
      <meta name="author" content="RG Bar Club" />
      <meta name="publisher" content="RG Bar Club" />
      <meta name="rating" content="adult" />
      <meta name="classification" content="Gay Club, Men Fetish Bar, Naturist Bar, Nightlife, Adult Entertainment, Extreme Fetish" />
      <link rel="alternate" hrefLang="pt-BR" href={canonicalUrl} />
      <link rel="alternate" hrefLang="en" href={canonicalUrl} />
      <link rel="alternate" hrefLang="x-default" href={canonicalUrl} />
      
      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={finalOgTitle} />
      <meta property="og:description" content={finalOgDescription} />
      <meta property="og:image" content={activeImage} />
      <meta property="og:image:secure_url" content={activeImage} />
      <meta property="og:image:type" content={activeImage.endsWith('.png') ? 'image/png' : activeImage.endsWith('.webp') ? 'image/webp' : 'image/jpeg'} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={finalOgTitle} />
      <meta property="og:site_name" content="RG Bar Club" />
      <meta property="og:locale" content="pt_BR" />
      <meta property="og:locale:alternate" content="en_US" />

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
