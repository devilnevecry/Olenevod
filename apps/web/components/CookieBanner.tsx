"use client";

import { useEffect, useState } from "react";
import Script from "next/script";

/**
 * Cookie consent gate for analytics:
 * - Nothing optional loads before consent (no preconnect, no script tags in SSR output).
 * - Yandex.Metrika loads only if consent="accepted" AND an id is configured.
 * - Google Analytics (gtag.js) loads only if consent="accepted" AND a G- id is configured.
 */
export function CookieBanner({ metrikaId, googleId }: { metrikaId: string; googleId: string }) {
  const [visible, setVisible] = useState(false);
  const [consented, setConsented] = useState(false);

  useEffect(() => {
    try {
      const v = localStorage.getItem("olenevod_cookie_consent") ?? localStorage.getItem("taiga_cookie_consent");
      if (v === "accepted") setConsented(true);
      else if (!v) setVisible(true);
    } catch { setVisible(true); }
  }, []);

  function accept() {
    try { localStorage.setItem("olenevod_cookie_consent", "accepted"); } catch { /* ignore */ }
    setConsented(true);
    setVisible(false);
  }

  function essentialOnly() {
    try { localStorage.setItem("olenevod_cookie_consent", "essential"); } catch { /* ignore */ }
    setVisible(false);
  }

  return (
    <>
      {visible && (
        <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-[680px] rounded-card border border-line bg-white p-5 shadow-lg" role="region" aria-label="Согласие на использование cookie">
          <p className="font-semibold">Согласие на cookie и аналитику</p>
          <p className="mt-1 text-sm leading-relaxed text-ink2">
            Мы используем технически необходимые cookie для корзины и кабинета. Если вы нажмёте «Принять», также подключатся
            счётчики Яндекс.Метрика и Google Analytics — они собирают обезличенную статистику посещений (страницы, переходы,
            технические данные браузера). Без вашего согласия аналитика не загружается. Подробнее — в{" "}
            <a className="text-accent underline" href="/privacy" target="_blank" rel="noreferrer">политике конфиденциальности</a>.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={accept} className="btn btn-accent">Принять всё</button>
            <button type="button" onClick={essentialOnly} className="btn btn-ghost">Только необходимые</button>
          </div>
        </div>
      )}
      {consented && metrikaId && (
        <Script id="yandex-metrika" strategy="afterInteractive">
          {`(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.src=r,a.parentNode.insertBefore(k,a)})(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");ym(${Number(metrikaId)},"init",{ssr:true,webvisor:false,clickmap:true});`}
        </Script>
      )}
      {consented && googleId && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(googleId)}`} strategy="afterInteractive" />
          <Script id="google-analytics" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${googleId.replace(/[^A-Za-z0-9-]/g, "")}');`}
          </Script>
        </>
      )}
    </>
  );
}
