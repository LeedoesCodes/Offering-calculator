import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, ChevronRight, Heart, Users, TrendingUp } from 'lucide-react';
import './Landing.css';

const VERSES = [
  { text: '"Bring the full tithe into the storehouse."', ref: 'Malachi 3:10' },
  { text: '"Each of you should give what you have decided in your heart to give."', ref: '2 Corinthians 9:7' },
  { text: '"Honor the Lord with your wealth and with the firstfruits of all your produce."', ref: 'Proverbs 3:9' },
  { text: '"Where your treasure is, there your heart will be also."', ref: 'Matthew 6:21' },
];

const FEATURES = [
  { icon: TrendingUp, label: 'Live Fund Tracking', desc: 'Real-time balances across all fund categories.' },
  { icon: BookOpen, label: 'Offering History', desc: 'Every record kept and searchable at any time.' },
  { icon: Users, label: 'Team Access Control', desc: 'Role-based permissions for your whole team.' },
  { icon: Heart, label: 'Built with Purpose', desc: 'Designed specifically for the local church.' },
];

const Landing = () => {
  const navigate = useNavigate();
  const verseRef = useRef(null);

  // Rotating verse carousel
  useEffect(() => {
    let idx = 0;
    const el = verseRef.current;
    if (!el) return;

    const rotate = () => {
      el.classList.remove('verse-visible');
      setTimeout(() => {
        idx = (idx + 1) % VERSES.length;
        el.querySelector('.verse-text').textContent = VERSES[idx].text;
        el.querySelector('.verse-ref').textContent = VERSES[idx].ref;
        el.classList.add('verse-visible');
      }, 600);
    };

    el.classList.add('verse-visible');
    const timer = setInterval(rotate, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="landing-page">
      {/* Ambient glows */}
      <div className="glow glow-top" />
      <div className="glow glow-bottom" />

      {/* Floating particles */}
      <div className="particles" aria-hidden="true">
        {Array.from({ length: 18 }).map((_, i) => (
          <span key={i} className="particle" style={{ '--i': i }} />
        ))}
      </div>

      {/* ─── Nav ─── */}
      <nav className="landing-nav">
        <div className="landing-logo">
          <BookOpen size={22} className="logo-icon" />
          <span>Divina</span>
        </div>
        <div className="landing-nav-actions">
          <button className="nav-link-btn" onClick={() => navigate('/login')}>Sign In</button>
          <button className="nav-cta-btn" onClick={() => navigate('/register')}>Join Free</button>
        </div>
      </nav>

      {/* ─── Hero ─── */}
      <section className="landing-hero">
        <div className="hero-eyebrow">
          <Heart size={13} className="eyebrow-icon" />
          Built for the Church
        </div>

        <h1 className="hero-heading">
          Faithful stewardship,<br />
          <span className="gradient-text">clearly managed.</span>
        </h1>

        <p className="hero-sub">
          A secure, easy-to-use platform for tracking offerings, managing fund
          allocations, and keeping your congregation's finances transparent and
          accountable.
        </p>

        {/* Rotating bible verse */}
        <div className="verse-block" ref={verseRef}>
          <span className="verse-quote">"</span>
          <p className="verse-text">{VERSES[0].text.replace(/^"|"$/g, '')}</p>
          <span className="verse-ref">{VERSES[0].ref}</span>
        </div>

        {/* CTA */}
        <div className="hero-actions">
          <button className="cta-primary" onClick={() => navigate('/login')}>
            Get Started <ChevronRight size={18} />
          </button>
          <button className="cta-ghost" onClick={() => navigate('/register')}>
            Create Account
          </button>
        </div>
      </section>

      {/* ─── Feature Cards ─── */}
      <section className="features-section">
        <div className="features-grid">
          {FEATURES.map(({ icon: Icon, label, desc }) => (
            <div className="feature-card" key={label}>
              <div className="feature-icon-ring">
                <Icon size={22} />
              </div>
              <h3 className="feature-label">{label}</h3>
              <p className="feature-desc">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── Footer verse ─── */}
      <footer className="landing-footer">
        <p className="footer-verse">
          "Commit to the Lord whatever you do, and he will establish your plans."
          <span> — Proverbs 16:3</span>
        </p>
        <p className="footer-copy">© {new Date().getFullYear()} Divina · All rights reserved.</p>
      </footer>
    </div>
  );
};

export default Landing;
