'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import original from './home-original.json';
import { BUSINESS, STUDENT } from '@/lib/constants';

const heroActions = `
  <div class="connect-hero" role="group" aria-labelledby="connect-hero-label">
    <span class="connect-hero-label" id="connect-hero-label">Cynbit Connect</span>
    <div class="connect-hero-actions">
      <a class="connect-hero-primary" data-audience="business"
        href="/enquiry?for=business&amp;source=homepage" aria-label="For Businesses – Start discovery">
        Start discovery <span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
      </a>
      <a class="connect-hero-student" data-audience="student"
        href="/enquiry?for=student&amp;source=homepage">
        For Students <span aria-hidden="true">→</span>
      </a>
      <a class="connect-hero-work" href="https://www.cynbit.in/case-studies">View work</a>
    </div>
  </div>
`;

const header = original.header.replace(
  '<div class="flex items-center gap-4"><a href="/track"',
  '<div class="flex items-center gap-4 connect-header-actions"><a class="connect-header-admin" href="/admin/login">Admin</a><a href="/track"'
);

const main = original.main
  .replace(/<div class="connect-hero-audience">[\s\S]*?<\/div>/, '')
  .replace(/<div class="flex flex-wrap gap-5 pt-4 text-left">[\s\S]*?<\/div>/, heroActions)
  .replace(
    'relative h-[1.2em] md:h-[1.3em] w-full overflow-hidden mt-2 md:mt-4',
    'mt-2 md:mt-4'
  )
  .replace(
    'absolute left-0 top-0 block w-full text-gradient-primary italic leading-[1.1] whitespace-nowrap pr-6 pb-2',
    'block text-gradient-primary italic leading-[1.1] pr-2 pb-1'
  );

const bottomNav = original.nav.replace(
  /^<nav class="[^"]+">/,
  '<nav class="connect-bottom-nav" aria-label="Bottom navigation">'
);

export default function Home() {
  const root = useRef<HTMLDivElement>(null);
  const [portal, setPortal] = useState<HTMLElement | null>(null);
  const [aud, setAud] = useState('');

  useEffect(() => {
    const el = root.current!;

    setPortal(
      el.querySelector<HTMLElement>('#connect-audience-root')
    );

    const wanted = new URLSearchParams(location.search).get('for');

    let saved = '';

    try {
      saved = localStorage.getItem('connect-audience') || '';
    } catch {}

    setAud(
      wanted === 'business' || wanted === 'student'
        ? wanted
        : saved
    );

    function handle(ev: MouseEvent) {
      const target = ev.target as HTMLElement;

      const link = target.closest<HTMLElement>(
        '[data-audience]'
      );

      if (link?.dataset.audience) {
        try {
          localStorage.setItem(
            'connect-audience',
            link.dataset.audience
          );
        } catch {}
      }

      const button = target.closest('button');

      if (!button) return;

      if (button.dataset.go) {
        location.href = button.dataset.go;
        return;
      }

      const open =
        button.getAttribute('aria-expanded') !== 'true';

      if (button.dataset.menu === 'dropdown') {
        el.querySelectorAll('[data-menu="dropdown"]').forEach(b => {
          b.setAttribute('aria-expanded', 'false');
          b.nextElementSibling?.classList.remove('connect-open');
        });

        button.setAttribute('aria-expanded', String(open));

        button.nextElementSibling?.classList.toggle(
          'connect-open',
          open
        );
      }

      if (button.dataset.menu === 'mobile') {
        button.setAttribute('aria-expanded', String(open));

        el.querySelector('header > div')?.classList.toggle(
          'connect-mobile-open',
          open
        );
      }
    }

    function close(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;

      el.querySelectorAll('[data-menu]').forEach(b => {
        b.setAttribute('aria-expanded', 'false');
      });

      el.querySelectorAll(
        '.connect-open,.connect-mobile-open'
      ).forEach(x => {
        x.classList.remove(
          'connect-open',
          'connect-mobile-open'
        );
      });
    }

    el.addEventListener('click', handle);
    document.addEventListener('keydown', close);

    return () => {
      el.removeEventListener('click', handle);
      document.removeEventListener('keydown', close);
    };
  }, []);

  return (
    <>
      <div
        ref={root}
        className="original-home"
        dangerouslySetInnerHTML={{
          __html:
            header +
            main +
            original.footer +
            bottomNav
        }}
      />

      {portal &&
        createPortal(
          <section
            className="connect-shell connect-audience"
            id="connect"
          >
            <div className="connect-topline">
              <span className="kicker">Cynbit Connect</span>

              <a href="/track">
                Track your enquiry →
              </a>
            </div>

            <h2>Choose your path.</h2>

            <p>
              Submit your requirements, track the response
              and arrange a consultation in one place.
            </p>

            <div className="connect-grid">

              {/* Business enquiry */}
              <article
                className={`connect-card ${
                  aud === 'business' ? 'preferred-card' : ''
                }`}
              >
                <h3>For Businesses</h3>

                <p>
                  Find the right service or product
                  for your business.
                </p>

                <div className="chips">
                  {BUSINESS.map(category => (
                    <a
                      key={category}
                      data-audience="business"
                      href={
                        '/enquiry?for=business&source=homepage&category=' +
                        encodeURIComponent(category)
                      }
                    >
                      {category}
                    </a>
                  ))}
                </div>

                <a
                  className="connect-btn"
                  data-audience="business"
                  href="/enquiry?for=business&source=homepage"
                >
                  Start business enquiry
                </a>
              </article>

              {/* Student enquiry */}
              <article
                className={`connect-card ${
                  aud === 'student' ? 'preferred-card' : ''
                }`}
              >
                <h3>For Students</h3>

                <p>
                  Explore the BitElevate 60-day
                  program and find the right lab.
                </p>

                <div className="chips">
                  {STUDENT.map(category => (
                    <a
                      key={category}
                      data-audience="student"
                      href={
                        '/enquiry?for=student&source=homepage&category=' +
                        encodeURIComponent(category)
                      }
                    >
                      {category}
                    </a>
                  ))}
                </div>

                <div className="connect-actions">
                  <a
                    className="connect-btn"
                    data-audience="student"
                    href="/enquiry?for=student&source=homepage"
                  >
                    Start student enquiry
                  </a>

                  <a href="https://www.cynbit.in/bitelevate">
                    Official registration
                  </a>
                </div>
              </article>

            </div>
          </section>,
          portal
        )}
    </>
  );
}
