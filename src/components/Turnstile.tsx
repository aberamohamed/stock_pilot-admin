'use client';

import React, { useEffect, useRef } from 'react';

// Cloudflare Turnstile (bot check). Without a site key nothing is shown and nothing is sent.
const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
let token = '';
let renew = () => {};

/** The token for the request being sent now; each works once, so the widget starts on the next one. */
export function takeTurnstileToken(): string | undefined {
  const current = token;
  token = '';
  if (current) renew();
  return current || undefined;
}

interface TurnstileApi {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
}

export function Turnstile() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!siteKey) return;
    const api = () => (window as unknown as { turnstile?: TurnstileApi }).turnstile;
    let id: string | undefined;
    const draw = () => {
      if (id || !box.current || !api()) return;
      id = api()!.render(box.current, {
        sitekey: siteKey,
        callback: (value: string) => { token = value; },
        'expired-callback': () => { token = ''; },
      });
      renew = () => api()!.reset(id!);
    };
    let script = document.querySelector<HTMLScriptElement>('script[data-turnstile]');
    if (!script) {
      script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.dataset.turnstile = '';
      document.head.appendChild(script);
    }
    script.addEventListener('load', draw);
    draw();
    return () => {
      script.removeEventListener('load', draw);
      if (id) api()?.remove(id);
      token = '';
      renew = () => {};
    };
  }, []);
  return siteKey ? <div ref={box} style={{ display: 'flex', justifyContent: 'center', minHeight: 65, marginTop: 12 }} /> : null;
}
