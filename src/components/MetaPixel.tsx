"use client";

import { useEffect, useRef } from "react";import { usePathname } from "next/navigation";import Script from "next/script";import { trackPixelEvent } from "@/lib/pixel";

export function MetaPixel({ pixelId }: { pixelId: string }) {
  const cleanId = pixelId.trim(); const pathname = usePathname(); const lastPageViewPath = useRef<string | null>(null); useEffect(() => { if (!cleanId || lastPageViewPath.current === pathname) return; lastPageViewPath.current = pathname; const fire = () => { if (typeof window.fbq === "function") { trackPixelEvent("PageView", {}); return true; } return false; }; if (fire()) return; const timer = setInterval(() => { if (fire()) clearInterval(timer); }, 100); const timeout = setTimeout(() => clearInterval(timer), 10000); return () => { clearInterval(timer); clearTimeout(timeout); }; }, [cleanId, pathname]);
  if (!cleanId) return null;

  return (
    <>
      <Script id="kingplus-meta-pixel" strategy="afterInteractive">
        {`
          !function(f,b,e,v,n,t,s)
          {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};
          if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
          n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];
          s.parentNode.insertBefore(t,s)}(window, document,'script',
          'https://connect.facebook.net/en_US/fbevents.js');
          fbq('init', '${cleanId.replace(/[^0-9]/g, "")}');
          
        `}
      </Script>
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          height="1"
          width="1"
          style={{ display: "none" }}
          alt=""
          src={`https://www.facebook.com/tr?id=${encodeURIComponent(
            cleanId
          )}&ev=PageView&noscript=1`}
        />
      </noscript>
    </>
  );
}
