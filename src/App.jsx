import { useState } from 'react';
import CustomCursor from './components/CustomCursor';
import FeralReveal from './components/FeralReveal';
import FullscreenPortfolio from './components/FullscreenPortfolio';
import YoungKnightsFilm from './components/YoungKnightsFilm';
import './index.css';

function Impressum() {
  return (
    <footer className="impressum">
      <div className="impressum__inner">
        <div>
          <p className="impressum__heading">Impressum</p>
          <p>Eden Bachar</p>
          <p>Wiener Str. 11</p>
          <p>10999 Berlin</p>
          <p>Germany</p>
        </div>
        <div>
          <p className="impressum__heading">Kontakt</p>
          <p><a href="mailto:itsedenbachar@gmail.com">itsedenbachar@gmail.com</a></p>
          <p>+49 176 36899257</p>
        </div>
        <div>
          <p className="impressum__heading impressum__spacer" aria-hidden="true">&nbsp;</p>
          <p>Freiberufler</p>
          <p>Kleinunternehmer gemäß § 19 UStG</p>
        </div>
      </div>
      <style>{`
        .impressum {
          position: relative; z-index: 2;
          background: #000;
          border-top: 1px solid rgba(255,255,255,0.06);
          padding: 72px 6vw;
        }
        .impressum__inner {
          display: flex; gap: 72px; flex-wrap: wrap;
          font-size: 12px; color: rgba(255,255,255,0.4);
          line-height: 1.9; letter-spacing: 0.02em;
        }
        .impressum__heading {
          font-size: 11px; font-weight: 600; letter-spacing: 0.18em;
          text-transform: uppercase; color: rgba(255,255,255,0.6);
          margin-bottom: 6px;
        }
        .impressum a { color: rgba(255,255,255,0.4); text-decoration: none; }
        .impressum a:hover { color: rgba(255,255,255,0.6); }
        @media (max-width: 640px) {
          .impressum { padding: 40px 24px; }
          .impressum__inner { gap: 32px; flex-direction: column; }
          .impressum__spacer { display: none; }
        }
      `}</style>
    </footer>
  );
}

export default function App() {
  const [loaded, setLoaded] = useState(false);

  if (typeof window !== 'undefined' && window.location.pathname.replace(/\/$/, '') === '/youngnightsfilm') {
    return <YoungKnightsFilm />;
  }

  return (
    <>
      <CustomCursor />
      <FeralReveal onComplete={() => setLoaded(true)} />
      <div className={`site ${loaded ? 'site--loaded' : ''}`}>
        <div className="site__content">
          <FullscreenPortfolio />
        </div>
        <Impressum />
      </div>
      <style>{`
        .site { opacity: 0; transition: opacity 0.6s ease; position: relative; }
        .site--loaded { opacity: 1; }
        .site__content { position: relative; z-index: 1; }
      `}</style>
    </>
  );
}
