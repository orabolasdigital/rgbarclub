import React, { useEffect, useState } from 'react';
import { db } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Helmet } from 'react-helmet-async';

export function TrackingInjector() {
  const [tracking, setTracking] = useState<any>(null);
  const [shouldRenderPixels, setShouldRenderPixels] = useState(false);

  useEffect(() => {
    const fetchTracking = async () => {
      try {
        const docRef = doc(db, 'settings', 'tracking');
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          setTracking(snap.data());
        }
      } catch (e) {
        console.error('Failed to load tracking settings', e);
      }
    };
    fetchTracking();

    const timer = setTimeout(() => {
      setShouldRenderPixels(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!tracking || !shouldRenderPixels) return;

    // Inject Custom Head Code
    if (tracking.customHeadCode) {
      const fragment = document.createRange().createContextualFragment(tracking.customHeadCode);
      document.head.appendChild(fragment);
    }
    
    // Inject Custom Body Code
    if (tracking.customBodyCode) {
      const fragment = document.createRange().createContextualFragment(tracking.customBodyCode);
      document.body.appendChild(fragment);
    }
  }, [tracking, shouldRenderPixels]);

  if (!tracking || !shouldRenderPixels) return null;

  return (
    <Helmet>
      {tracking.googleVerification && <meta name="google-site-verification" content={tracking.googleVerification} />}
      {tracking.metaVerification && <meta name="facebook-domain-verification" content={tracking.metaVerification} />}
      
      {/* Google Analytics (Simple GTag) */}
      {tracking.googleAnalytics && (
        <script async src={`https://www.googletagmanager.com/gtag/js?id=${tracking.googleAnalytics}`}></script>
      )}
      {tracking.googleAnalytics && (
        <script>
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${tracking.googleAnalytics}');
          `}
        </script>
      )}

      {/* Google Tag Manager */}
      {tracking.googleTagManager && (
         <script>
           {`
             (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
             new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
             j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
             'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
             })(window,document,'script','dataLayer','${tracking.googleTagManager}');
           `}
         </script>
      )}

      {/* Meta Pixel */}
      {tracking.metaPixel && (
        <script>
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${tracking.metaPixel}');
            fbq('track', 'PageView');
          `}
        </script>
      )}

      {/* TikTok Pixel */}
      {tracking.tiktokPixel && (
         <script>
           {`
             !function (w, d, t) {
               w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=i,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript",o.async=!0,o.src=i+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};
               ttq.load('${tracking.tiktokPixel}');
               ttq.page();
             }(window, document, 'ttq');
           `}
         </script>
      )}

      {/* Twitter Pixel */}
      {tracking.twitterPixel && (
         <script>
           {`
             !function(e,t,n,s,u,a){e.twq||(s=e.twq=function(){s.exe?s.exe.apply(s,arguments):s.queue.push(arguments);
             },s.version='1.1',s.queue=[],u=t.createElement(n),u.async=!0,u.src='https://static.ads-twitter.com/uwt.js',
             a=t.getElementsByTagName(n)[0],a.parentNode.insertBefore(u,a))}(window,document,'script');
             twq('config','${tracking.twitterPixel}');
           `}
         </script>
      )}
    </Helmet>
  );
}
