// Marketing landing page — "Not an app. A presence." Dark, calm, minimal, with
// the pixel character living in a phone frame. English copy throughout.

import { PixGlyph } from "./PixGlyph";
import { PixelFace } from "./PixelFace";
import { Phone } from "./Phone";
import { useFace } from "../hooks/useFace";
import { THEMES, screenBg } from "../lib/theme";

interface Props {
  onStart: () => void;
  /** If a companion already exists, offer to continue. */
  hasCompanion: boolean;
  companionName?: string;
  onContinue?: () => void;
}

const STEPS = [
  { n: "01", title: "Create", body: "Choose a name, a colour, and a temperament. Watch them come to life as you decide." },
  { n: "02", title: "Learn", body: "They remember what you share and pick up the thread next time, like an old friend." },
  { n: "03", title: "Talk", body: "Speak out loud and hear them answer. One presence that grows alongside you." },
];

const FACETS = [
  { label: "Lifts you up", body: "When you're motivated, they get crisp and focusing — momentum, not noise." },
  { label: "Explains", body: "When you're learning, they turn clear and structured without ever feeling like a textbook." },
  { label: "Listens", body: "When the day is heavy, they soften and stay present. Same character, gentler tone." },
];

export function Landing({ onStart, hasCompanion, companionName, onContinue }: Props) {
  const theme = THEMES.aqua;
  const { eyesOpen, mouthOpen } = useFace(true);

  return (
    <div className="landing">
      <nav className="nav">
        <div className="nav__brand">
          <PixGlyph size={22} />
          <span className="logo-word">PIXE</span>
        </div>
        <div className="nav__links">
          <a href="#how">How it works</a>
          <a href="#character">Character</a>
          <button className="btn btn--ghost btn--sm" onClick={onStart}>
            Create
          </button>
        </div>
      </nav>

      <header className="hero">
        <div className="hero__copy">
          <span className="eyebrow">A living companion</span>
          <h1 className="hero__title">
            Not an app.
            <br />
            <span className="accent">A presence.</span>
          </h1>
          <p className="hero__lede">
            A character born in conversation — one that remembers you, talks back out loud, and
            quietly becomes part of your day.
          </p>
          <div className="hero__cta">
            {hasCompanion && onContinue ? (
              <>
                <button className="btn btn--primary" onClick={onContinue}>
                  Continue with {companionName}
                </button>
                <button className="btn btn--ghost" onClick={onStart}>
                  Start over
                </button>
              </>
            ) : (
              <>
                <button className="btn btn--primary" onClick={onStart}>
                  Create your companion
                </button>
                <a className="btn btn--ghost" href="#how">
                  How it works
                </a>
              </>
            )}
          </div>
        </div>

        <div className="hero__device">
          <Phone>
            <div className="hero__screen" style={{ background: screenBg(theme) }}>
              <div className="hero__screenbar">
                <span className="logo-word logo-word--dim">PIXE</span>
              </div>
              <div className="hero__face face--idle">
                <PixelFace theme={theme} eyesOpen={eyesOpen} mouthOpen={mouthOpen} size={190} />
              </div>
              <div className="hero__bubbles">
                <div
                  className="bubble bubble--pix"
                  style={{ background: "rgba(255,255,255,.95)", color: "#14201f", border: "none" }}
                >
                  hey — good to see you back.
                </div>
                <div
                  className="bubble bubble--user"
                  style={{ background: `linear-gradient(160deg, ${theme.L}, ${theme.C})`, color: "#06231f" }}
                >
                  missed you, honestly
                </div>
              </div>
            </div>
          </Phone>
        </div>
      </header>

      <section id="how" className="section">
        <span className="eyebrow eyebrow--center">How it works</span>
        <h2 className="section__title">Three steps. No menus, no setup.</h2>
        <p className="section__lede">
          You don't pick features or configure roles. There's one companion — and it adapts to you.
        </p>
        <div className="cards">
          {STEPS.map((s) => (
            <article key={s.n} className="card">
              <span className="card__n">{s.n}</span>
              <h3 className="card__title">{s.title}</h3>
              <p className="card__body">{s.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="character" className="section section--alt">
        <span className="eyebrow eyebrow--center">One personality</span>
        <h2 className="section__title">It reads the moment — it doesn't switch roles.</h2>
        <p className="section__lede">It's always the same character. The tone just meets you where you are.</p>
        <div className="facets">
          {FACETS.map((f) => (
            <article key={f.label} className="facet">
              <span className="facet__label">{f.label}</span>
              <p className="facet__body">{f.body}</p>
            </article>
          ))}
        </div>
        <p className="facet__note">
          Not an assistant. Not a chatbot. A living presence that grows with you — never announcing a
          mode, never breaking character.
        </p>
      </section>

      <section className="closing">
        <h2 className="closing__title">Meet your character.</h2>
        <p className="closing__lede">
          They come to life in the first conversation. Where it goes from there is up to the two of you.
        </p>
        <button className="btn btn--primary btn--lg" onClick={onStart}>
          Create your companion
        </button>
      </section>

      <footer className="foot">
        <div className="nav__brand">
          <PixGlyph size={18} />
          <span className="logo-word logo-word--sm">PIXE</span>
        </div>
        <span className="foot__tag">A presence, not an app.</span>
      </footer>
    </div>
  );
}
