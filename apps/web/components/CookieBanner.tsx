"use client";

import { useEffect, useState } from "react";
import Script from "next/script";

export function CookieBanner({ metrikaId }: { metrikaId: string }) {
  const [visible, setVisible] = useState(false);
  const [consented, setConsented] = useState(false);

  useEffect(() => {
    try {
      const v = localStorage.getItem("taiga_cookie_consent");
      if (v === "accepted") setConsented(true);
      else if (!v) setVisible(true);
    } catch { setVisible(true); }
  }, []);

  function accept() {
    try { localStorage.setItem("taiga_cookie_consent", "accepted"); } catch { /* ignore */ }
    setConsented(true);
    setVisible(false);
  }

  return (
    <>
      {visible && (
        <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-[640px] rounded-card border border-line bg-white p-5 shadow-lg" role="region" aria-label="Согласие на использование cookie">
          <p className="text-sm leading-relaxed">
            Мы используем cookie, чтобы корзина и кабинет работали корректно. Метрика подключается только после вашего согласия.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={accept} className="btn btn-accent">Принять</button>
            <button type="button" onClick={() => { try { localStorage.setItem("taiga_cookie_consent", "essential"); } catch { /* ignore */ } setVisible(false); }} className="btn btn-ghost">Только необходимые</button>
          </div>
        </div>
      )}
      {consented && metrikaId && (
        <Script id="yandex-metrika" strategy="afterInteractive">
          {`(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.src=r,a.parentNode.insertBefore(k,a)})(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");ym(${Number(metrikaId)},"init",{ssr:true,webvisor:false,clickmap:true});`}
        </Script>
      )}
    </>
  );
}
