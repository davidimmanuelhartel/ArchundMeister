
import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowRight, ArrowUpRight, CheckCircle } from 'lucide-react';
import { PRODUCTS, LEGAL_TEXTS, WISSEN_TEXTS, FAQ, FAKTEN, FAKTEN_STAND, UEBERSICHT, BETT_HOLZARTEN, ANZAHLUNG } from './data';
import { useSeo } from './useSeo';
import { Picture, imageInfo } from './Picture';
import { Product, OrderForm, WoodOption } from './types';
import { motion, useScroll, useTransform, AnimatePresence, useSpring, useMotionValue, MotionConfig } from 'framer-motion';
import { Analytics } from '@vercel/analytics/react';

// --- Utilities ---

const transition = { duration: 0.8, ease: [0.6, -0.05, 0.01, 0.99] };

const formatPreis = (value: number, ohneCent = false) =>
  value.toLocaleString('de-DE', { style: 'currency', currency: 'EUR', ...(ohneCent ? { maximumFractionDigits: 0 } : {}) });

/** Gewählte Holzart oder die erste (Standard); null bei Produkten ohne Holzauswahl. */
const holzart = (product: Product, id: string | null | undefined): WoodOption | null =>
  product.woodOptions?.find((w) => w.id === id) ?? product.woodOptions?.[0] ?? null;

/** Gewählte Breite in cm oder die Vorauswahl (die größte); null bei Produkten ohne Breitenauswahl. */
const breiteVon = (product: Product, wert: string | number | null | undefined): number | null => {
  const zahl = Number(wert);
  return product.widths?.includes(zahl) ? zahl : product.widths?.at(-1) ?? null;
};

/** Suchparameter für Holz und Breite, nur was von der Vorauswahl abweicht (z. B. "?holz=eiche&breite=160"). */
const auswahlSuche = (product: Product, holzId: string | null | undefined, breite: number | null) => {
  const parameter = new URLSearchParams();
  if (holzId && holzId !== product.woodOptions?.[0]?.id) parameter.set('holz', holzId);
  if (breite && breite !== product.widths?.at(-1)) parameter.set('breite', String(breite));
  const text = parameter.toString();
  return text ? `?${text}` : '';
};

const BILD_MOTIV: Record<string, string> = {
  gemacht: 'gemacht, mit Leinenbettwäsche',
  gestell: 'Gestell ohne Matratze',
  detail: 'Detail der Lattenenden und Doppelwangen',
};

const bildAlt = (product: Product, img: string, idx: number) => {
  const holz = product.woodOptions?.find((w) => w.images.includes(img));
  const motiv = Object.keys(BILD_MOTIV).find((m) => img.includes(`_${m}.`));
  if (holz && motiv) return `${product.name} in ${holz.name} – ${BILD_MOTIV[motiv]}`;
  if (img.includes('drawing')) return `${product.name} – Konstruktionszeichnung`;
  return idx === 0
    ? `${product.name} – Gesamtansicht des handgefertigten Massivholzbetts`
    : `${product.name} – Detail- und Konstruktionsansicht ${idx}`;
};

// --- Custom Components ---

// Module scope on purpose: flipped once the first route has mounted in the browser.
// Stays false during SSR (effects never run there), so every prerendered route is
// rendered in its visible end state.
let hasMountedFirstRoute = false;

// Page Transition Wrapper
const PageTransition = ({ children, className }: { children?: React.ReactNode, className?: string }) => {
  // Skip only the *enter* animation of the very first route, so the prerendered
  // markup is delivered visible instead of at opacity:0 (that first fade is done
  // in CSS on <main> instead, see index.css). Every later route change animates
  // normally. Deliberately scoped to this component rather than passing
  // initial={false} to AnimatePresence -- that propagates through context and
  // would also disable the Hero reveal and the scroll-triggered image reveals.
  const [skipEnter] = useState(() => !hasMountedFirstRoute);

  useEffect(() => {
    hasMountedFirstRoute = true;
  }, []);

  return (
    <motion.div
      initial={skipEnter ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

// Custom Link component: renders a real, crawlable href so right-click/middle-click/
// ctrl+click and crawlers work, but intercepts plain left-clicks for client-side navigation.
const Link = ({ to, children, className, style, onClick, onMouseEnter, onMouseLeave }: any) => {
    const navigate = useNavigate();
    return (
        <motion.a
            href={to}
            whileTap={{ scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className={`cursor-pointer ${className || ''}`}
            style={style}
            onClick={(e) => {
                if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                if (onClick) onClick(e);
                navigate(to);
            }}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
        >
            {children}
        </motion.a>
    );
};

// --- Components ---

const Header = ({ toggleMenu, closeMenu, isMenuOpen }: { toggleMenu: () => void, closeMenu: () => void, isMenuOpen: boolean }) => {
  const { scrollY } = useScroll();
  const headerY = useTransform(scrollY, [0, 100], [0, -20]);

  return (
    <motion.header
      style={{ y: headerY }}
      className="fixed top-0 left-0 w-full z-50 px-6 py-6 md:py-8 flex justify-between items-center mix-blend-difference text-white"
    >
      <Link to="/" onClick={closeMenu} className="font-display font-bold text-xl md:text-2xl tracking-tighter uppercase z-50">
        Architekt & Meister
      </Link>

      <div className="flex items-center gap-4 md:gap-6 z-50">
        <Link
          to="/shop"
          onClick={closeMenu}
          className="hidden sm:inline-block border border-current px-4 py-2 font-mono text-xs md:text-sm uppercase tracking-wide hover:opacity-70 transition-opacity"
        >
          Kollektion entdecken
        </Link>

        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={toggleMenu}
          aria-label={isMenuOpen ? 'Menü schließen' : 'Menü öffnen'}
          className="group flex items-center gap-3 focus:outline-none"
        >
          <span className="hidden md:block text-sm font-mono uppercase tracking-widest group-hover:tracking-[0.2em] group-hover:text-gray-300 transition-all duration-300">
            {isMenuOpen ? 'Close' : 'Menu'}
          </span>
          {/* 44px-Tippfläche um das 24px-Icon; die Striche enden 13px vor ihrem Rand. Um diese 13px nach rechts
              gerückt, enden sie auf dem Seitenrand – bündig mit Hero-Video und Inhalt. */}
          <div className="relative w-11 h-11 -mr-[13px] flex items-center justify-center">
              <AnimatePresence mode='wait'>
                  {isMenuOpen ? (
                      <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
                          <X size={24} />
                      </motion.div>
                  ) : (
                      <motion.div key="menu" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
                          <Menu size={24} />
                      </motion.div>
                  )}
              </AnimatePresence>
          </div>
        </motion.button>
      </div>
    </motion.header>
  );
};

const FullscreenMenu = ({ isOpen, close }: { isOpen: boolean, close: () => void }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ y: "-100%" }}
          animate={{ y: 0 }}
          exit={{ y: "-100%" }}
          transition={{ duration: 0.45, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 bg-am-black text-white z-40 flex flex-col justify-center items-center"
        >
            {/* overflow-y-auto, weil die Liste im Querformat (844 x 390) sonst aus dem Bild laeuft. */}
            <div className="container mx-auto px-6 grid md:grid-cols-2 h-full pt-32 pb-12 overflow-y-auto">
                <div className="flex flex-col justify-between order-2 md:order-1">
                    <div className="font-mono text-sm text-gray-400 space-y-1">
                        <p>Buchenstraße 20</p>
                        <p>01097 Dresden</p>
                        <p className="pt-4">architektundmeister@gmail.com</p>
                        <p className="mb-8">+49 151 22807682</p>

                        {/*
                          Textseiten. Sie stehen NUR hier (User 15.12.2026), nicht auf der
                          Startseite und nicht auf der Produktseite, damit der Weg zum Bett
                          kurz bleibt. Eigene Gruppe ueber den Rechtsseiten: gleiche Groesse,
                          aber durch die Trennlinie als Inhalt statt als Kleingedrucktes lesbar.
                        */}
                        <div className="flex flex-col gap-2 pt-4 border-t border-gray-800 w-fit">
                            {(Object.keys(WISSEN_TEXTS) as (keyof typeof WISSEN_TEXTS)[]).map((slug) => (
                                <Link
                                    key={slug}
                                    to={`/wissen/${slug}`}
                                    onClick={close}
                                    className="hover:text-white transition-colors"
                                >
                                    {WISSEN_TEXTS[slug].menu}
                                </Link>
                            ))}
                        </div>

                        {/* Secondary Navigation / Legal Links */}
                        <div className="flex flex-col gap-2 pt-4 border-t border-gray-800 w-fit">
                            <Link to="/impressum" onClick={close} className="hover:text-white transition-colors">Impressum</Link>
                            <Link to="/datenschutz" onClick={close} className="hover:text-white transition-colors">Datenschutz</Link>
                            <Link to="/agb" onClick={close} className="hover:text-white transition-colors">AGB</Link>
                            <Link to="/widerruf" onClick={close} className="hover:text-white transition-colors">Widerruf</Link>
                            <Link to="/versand" onClick={close} className="hover:text-white transition-colors">Versand</Link>
                        </div>
                    </div>
                    <div className="text-[12vw] md:text-[8vw] font-display font-bold leading-none opacity-10 select-none hidden md:block">
                        A&M
                    </div>
                </div>
                <nav className="flex flex-col justify-center space-y-2 md:space-y-6 order-1 md:order-2">
                    {[
                        { name: "Home", path: "/" },
                        { name: "Kollektion", path: "/shop" },
                        { name: "Kontakt", path: "/kontakt" }
                    ].map((item, i) => (
                        <motion.div
                            key={item.name}
                            initial={{ opacity: 0, x: 50 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.4 + (i * 0.1) }}
                        >
                            <Link 
                                to={item.path} 
                                onClick={close}
                                className="block font-display text-5xl md:text-7xl font-bold hover:text-transparent hover:stroke-text transition-all duration-300"
                                style={{ WebkitTextStroke: "1px white" }}
                            >
                                {item.name}
                            </Link>
                        </motion.div>
                    ))}
                </nav>
            </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Darf sich beim Scrollen etwas bewegen? MotionConfig reducedMotion greift nicht bei Werten, die am
// Scrollstand haengen, deshalb hier eigens abgefragt. Startet mit false und wird erst nach dem Mount
// gesetzt, damit das vorgerenderte HTML beim Hydrieren passt.
const useScrollBewegung = () => {
  const [erlaubt, setErlaubt] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: no-preference)');
    const update = () => setErlaubt(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return erlaubt;
};

const Hero = () => {
  // Uebergang zum schwarzen Abschnitt: Der Hero ist eine helle Tafel auf schwarzem Grund. Sobald seine
  // Unterkante im Bild ist, bleibt er fast stehen, wird kleiner und dunkler, und "Das Konzept" schiebt
  // sich darueber. Auf dem Handy quer ist er hoeher als der Bildschirm; so bewegt sich nichts, solange
  // noch gelesen wird. Der Ursprung liegt in der Mitte des letzten Bildschirms, nicht der ganzen Tafel.
  const ref = useRef<HTMLElement>(null);
  const bewegung = useScrollBewegung();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['end end', 'end start'] });
  const transform = useTransform(scrollYProgress, [0, 1], ['translateY(0vh) scale(1)', 'translateY(88vh) scale(0.72)']);
  const schatten = useTransform(scrollYProgress, [0, 1], [0, 0.35]);

  // Kopfschutz: Ist der Hero hoeher als das Fenster, stuende die Ueberschrift beim Ueberdecken unter
  // dem Logo. Ein Streifen in Tafelfarbe blendet Schrift dort aus. Er liegt unter dem Video, das Bett
  // bleibt frei. Er steckt in der Tafel und schrumpft mit, deshalb wird die Fensteroberkante hier in
  // Tafelmasse umgerechnet (Umkehrung von "transform" oben, Werte 0.88 und 0.72 gemeinsam aendern).
  const rasterRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();
  const kopfschutz = useTransform(scrollY, (scroll) => {
    const tafel = ref.current;
    const raster = rasterRef.current;
    if (!tafel || !raster) return 'translateY(-400px)'; // vor dem Mount ausserhalb der Tafel
    const fenster = window.innerHeight;
    const hoehe = tafel.offsetHeight;
    const p = bewegung ? Math.min(1, Math.max(0, (scroll - hoehe + fenster) / fenster)) : 0;
    const ursprung = hoehe - fenster / 2;
    const oben = (scroll - p * 0.88 * fenster - ursprung) / (1 - 0.28 * p) + ursprung;
    return `translateY(${oben - raster.offsetTop}px)`;
  });

  const containerVariants = {
    hidden: { opacity: 1 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2
      }
    }
  };

  const childVariants = {
    hidden: { y: "105%" }, 
    visible: {
      y: "0%",
      transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const }
    }
  };

  const words = ["Möbel,", "die", "entworfen", "werden."];
  const headline = words.join(' ');

  return (
    <section ref={ref} className="relative overflow-hidden bg-am-black">
      <motion.div
        style={bewegung ? { transform, transformOrigin: '50% calc(100% - 50vh)' } : undefined}
        className="relative overflow-hidden min-h-[100svh] flex items-center px-6 pt-28 pb-16 lg:pb-12 bg-am-offwhite"
      >
      {/* Handy und Tablet hochkant: Überschrift, Video, Text untereinander. Ab lg zwei Spalten im Raster der
          Kopfzeile (gleicher Rand wie Logo und Menü): links oben die Überschrift, links unten der Text, rechts das
          Video. Maße und Schriftgröße stehen in index.css (.hero-raster). */}
      <div ref={rasterRef} className="hero-raster relative w-full grid grid-cols-1 gap-y-10 lg:grid-cols-[5fr_7fr] lg:grid-rows-[auto_1fr_auto] lg:gap-x-12 lg:gap-y-0">
        <div className="lg:row-start-1">
            {/* The headline is split into per-word elements for the reveal animation, which
                strips the spaces between words from the DOM. The sr-only copy keeps the
                full, correctly spaced sentence available to screen readers and crawlers. */}
            <h1 className="hero-titel font-display text-huge font-bold leading-[0.95] tracking-tighter uppercase">
                <span className="sr-only">{headline}</span>
                <motion.span
                    aria-hidden="true"
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    className="flex flex-wrap gap-x-[0.25em] gap-y-0"
                >
                    {words.map((word, i) => (
                        <span key={i} className="block overflow-hidden py-6 -my-6 px-6 -mx-6">
                             <motion.span
                                variants={childVariants}
                                className={`block ${word === 'entworfen' ? 'italic font-light text-am-black/90' : ''}`}
                             >
                                {word}
                             </motion.span>
                        </span>
                    ))}
                </motion.span>
            </h1>
        </div>

        <div className="relative z-20 lg:col-start-2 lg:row-start-1 lg:row-span-3 lg:self-start">
            <div className="hero-video relative aspect-[3/2] w-full overflow-hidden bg-am-gray">
                <HeroVideo />
            </div>
        </div>

        <div className="hero-text lg:row-start-3 lg:self-end">
            <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2, duration: 0.8 }}
                className="font-sans font-normal text-base max-w-md leading-relaxed text-pretty text-gray-600"
            >
                Niclas entwirft unsere Möbel als Architekt. Lukas baut sie als Schreinermeister
                in Dresden aus Massivholz.
            </motion.p>

            <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.5, duration: 0.8 }}
                className="hero-text-ende mt-4 font-sans font-normal text-sm max-w-md leading-relaxed text-pretty text-gray-500"
            >
                Wir bauen erst nach Ihrer Bestellung und liefern nach Deutschland, in die EU und in die Schweiz.
                Bis zum Beginn der Fertigung können Sie kostenfrei stornieren.
            </motion.p>
        </div>
        <motion.div
          aria-hidden="true"
          style={{ transform: kopfschutz }}
          className="absolute -inset-x-6 -top-40 h-64 z-10 bg-gradient-to-b from-am-offwhite from-[87%] to-am-offwhite/0 pointer-events-none"
        />
      </div>
      <motion.div
        aria-hidden="true"
        style={{ opacity: bewegung ? schatten : 0 }}
        className="absolute inset-0 z-30 bg-am-black pointer-events-none"
      />
      </motion.div>
    </section>
  );
};

// Loop des Echtholz-Betts (Fichte, Vorhang, Eiche, Eiche schwarz) im 3:2-Ausschnitt, Bett vollständig im Bild.
// Startet erst nach dem Hydrieren per Skript: React schreibt das muted-Attribut nicht ins
// vorgerenderte HTML, ohne muted blockieren Browser das automatische Abspielen.
// Bei "Bewegung reduzieren" bleibt das Posterbild stehen.
// Ab 768 px (Tablet, Desktop) ist das Video 700 px und breiter: dort 1620 × 1080 (volle Auflösung der
// Quellclips, scharf auf Retina-Displays), auf dem Handy hochkant reicht 1200 × 800.
const HeroVideo = () => {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.muted = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    video.play().catch(() => {});
  }, []);

  return (
    <motion.video
      ref={ref}
      initial={{ scale: 1.5, filter: "blur(10px)" }}
      animate={{ scale: 1, filter: "blur(0px)" }}
      transition={{ duration: 1.5, ease: "circOut" }}
      poster="/images/echtholzbett_loop_poster.jpg"
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden="true"
      className="absolute inset-0 w-full h-full object-cover pointer-events-none"
    >
      <source src="/videos/echtholzbett_loop_1620.mp4" type="video/mp4" media="(min-width: 768px)" />
      <source src="/videos/echtholzbett_loop.mp4" type="video/mp4" />
    </motion.video>
  );
};

// Schlussabschnitt der Startseite, hinter den Produkten und vor dem Footer.
// Traegt den ausgeschriebenen Markennamen und die Eckdaten in zusammenhaengenden
// Saetzen, damit Suchmaschinen und Antwortmaschinen etwas zum Zitieren haben.
// Er steht bewusst am Ende: wer bis hierher gelesen hat, kennt die Moebel und
// fragt jetzt nach Herkunft und Bestellweg. Unter dem Hero stand er vor dieser
// Frage und unterbrach den Weg Hero -> Konzept -> Produkte.
// border-t: ProductList ist ebenfalls bg-am-offwhite. Ohne Kante gehen beide
// Flaechen ineinander ueber und der Abschnitt liest sich als Teil der Produkte.
// Die Kante ist dasselbe Mittel, mit dem die Produktseite ihre Bloecke trennt.
// Satzbild wie der Kollektion-Abschnitt: Mono-Label als h2, darunter die
// Schlagzeile in Display-Schrift.
const Werkstatt = () => (
  <section className="py-24 md:py-32 bg-am-offwhite border-t border-gray-300">
    <div className="container mx-auto px-6 grid lg:grid-cols-12 gap-y-10 lg:gap-x-12">
      <div className="lg:col-span-6">
        <h2 className="font-mono text-sm uppercase tracking-widest mb-2">Die Werkstatt</h2>
        <p className="font-display text-5xl md:text-7xl lg:text-6xl xl:text-7xl leading-[0.9] font-bold uppercase text-balance">
          Auf Bestellung gebaut
        </p>
      </div>
      <div className="lg:col-span-6 lg:col-start-7 space-y-6 font-sans font-normal text-base md:text-lg leading-relaxed text-pretty text-gray-600">
        <p>
          Architekt und Meister ist eine Möbelmanufaktur in Dresden. Lagerware haben wir nicht,
          wir bauen erst nach Ihrem Auftrag.
        </p>
        <p>
          Das Holz ist Fichte oder Eiche aus deutscher Forstwirtschaft, beide FSC-zertifiziert.
          Die Teile fügen wir mit Holzverbindungen, ohne Metallbeschläge. Fichte bleibt
          geschliffen und unbehandelt, Eiche ölen wir.
        </p>
        <p>
          Im Moment können Sie das <Link to="/product/bett-001" className="underline underline-offset-4 decoration-gray-400 hover:decoration-am-black">Echtholz Bett</Link> bestellen,
          ab 1.699 € in Fichte. Stuhl und Beistelltisch kommen noch. Brauchen Sie andere Maße
          oder ein Möbel nach eigenem Entwurf, sprechen Sie mit uns: im{' '}
          <Link to="/kontakt" className="underline underline-offset-4 decoration-gray-400 hover:decoration-am-black">Atelier</Link> in der
          Buchenstraße 20 oder digital.
        </p>
      </div>
    </div>
  </section>
);

// Uebergang vom schwarzen Abschnitt zur Kollektion: Die Schwarzflaeche teilt sich ueber den ganzen
// Bildschirm in waagerechte Latten, die von unten nach oben schmaler werden. Durch die Fugen sieht man
// die Kollektion schon hochkommen, sie liegt unter dem Abschnitt.
// Als clip-path der Flaeche selbst: So wird auch die Schrift mit zerteilt, und wo offen ist, gehen
// Klicks an die Kollektion durch.
const LATTEN = 9;

const lattenAusschnitt = (fortschritt: number) => {
  if (fortschritt <= 0) return 'none';
  const punkte: string[] = [];
  for (let i = 0; i < LATTEN; i++) {
    const vonUnten = (LATTEN - 1 - i) / (LATTEN - 1);
    const t = Math.min(1, Math.max(0, (fortschritt - vonUnten * 0.45) / 0.55));
    const rest = 1 - t * t * (3 - 2 * t);
    if (rest < 0.005) continue;
    const oben = (i * 100) / LATTEN;
    // Noch geschlossene Latten ragen in die naechste hinein, sonst entsteht eine Haarlinie.
    const unten = rest === 1 ? oben + 100 / LATTEN + 0.2 : oben + (rest * 100) / LATTEN;
    punkte.push(`0% ${oben}%`, `100% ${oben}%`, `100% ${unten}%`, `0% ${unten}%`);
  }
  return punkte.length ? `polygon(${punkte.join(', ')})` : 'inset(100%)';
};

const HorizontalPhilosophy = () => {
    const targetRef = useRef<HTMLDivElement>(null);
    const ausschnittRef = useRef<HTMLDivElement>(null);
    const spurRef = useRef<HTMLDivElement>(null);
    const [weg, setWeg] = useState(0);
    const { scrollYProgress } = useScroll({ target: targetRef });
    // Mit Bewegung ist der Abschnitt 400 statt 300 vh hoch und ragt um 100 vh ueber die Kollektion. Sie
    // steht dadurch an derselben Stelle wie ohne, es springt also nichts, wenn "bewegung" nach dem Mount
    // umschaltet. Der Weg: 0 bis 0.6 waagerechter Lauf, kurz stehen, ab 0.66 oeffnen sich die Latten.
    const bewegung = useScrollBewegung();
    const x = useTransform(scrollYProgress, [0, bewegung ? 0.6 : 1], [0, -weg]);
    const clipPath = useTransform(scrollYProgress, (p) => lattenAusschnitt((p - 0.66) / 0.33));

    // Der Weg wird gemessen, nicht geschaetzt. Vorher stand hier fest -60 % der Spurbreite.
    // Das kann nur bei einer einzigen Bildschirmbreite stimmen: Die Karten rechnen in vw
    // (85vw auf dem Handy, 40/60vw ab md), der Ausschnitt waechst aber nicht proportional
    // dazu, weil Luecken und Seitenrand feste Pixel sind. Gemessen bei 375 px blieben so
    // 212 px der letzten Karte ausserhalb des Bildes, bei 2560 px lief sie 320 px zu weit.
    // Richtig ist die Breite der Spur minus die des Ausschnitts; der ResizeObserver haelt
    // den Wert bei Drehung, Fensteraenderung und neuem Inhalt nach.
    useEffect(() => {
        const spur = spurRef.current;
        const ausschnitt = ausschnittRef.current;
        if (!spur || !ausschnitt) return;
        const messen = () => setWeg(Math.max(0, spur.scrollWidth - ausschnitt.clientWidth));
        messen();
        const beobachter = new ResizeObserver(messen);
        beobachter.observe(spur);
        beobachter.observe(ausschnitt);
        return () => beobachter.disconnect();
    }, []);

    return (
      <section
        ref={targetRef}
        className={`relative z-10 text-white pointer-events-none ${bewegung ? 'h-[400vh] -mb-[100vh]' : 'h-[300vh]'}`}
      >
        <motion.div
          ref={ausschnittRef}
          style={bewegung ? { clipPath } : undefined}
          className="sticky top-0 h-screen flex items-center overflow-hidden bg-am-black pointer-events-auto"
        >
          <motion.div ref={spurRef} style={{ x }} className="flex gap-12 md:gap-24 px-6 md:px-24 w-max">
            
            {/* Intro Card */}
            <div className="w-[85vw] md:w-[40vw] flex flex-col justify-center">
                <h2 className="font-display text-big font-bold leading-none mb-8">DAS<br/>KONZEPT</h2>
                <p className="font-mono text-lg md:text-xl leading-relaxed text-gray-400 max-w-md">
                    Bei uns arbeiten ein Architekt und ein Schreinermeister zusammen. Der eine zeichnet ein Möbel,
                    der andere baut es in Dresden.
                </p>
                <ArrowRight className="mt-8 text-white" size={32} />
            </div>

            {/* Architekt Card */}
            <div className="w-[85vw] md:w-[60vw] h-[70vh] flex flex-col justify-center">
                <h3 className="font-display text-5xl md:text-7xl font-bold mb-8">ARCHITEKT</h3>
                <p className="font-mono text-sm uppercase tracking-widest mb-4 border-b border-white/20 pb-2 w-fit">Entwurf</p>
                <p className="font-mono text-lg md:text-xl leading-relaxed text-gray-400 max-w-md">Niclas ist Architekt. Er entwirft unsere Möbel nach den Prinzipien seines Fachs: Proportion, Silhouette und Balance.</p>
            </div>

            {/* Meister Card */}
            <div className="w-[85vw] md:w-[60vw] h-[70vh] flex flex-col justify-center">
                <h3 className="font-display text-5xl md:text-7xl font-bold mb-8">MEISTER</h3>
                <p className="font-mono text-sm uppercase tracking-widest mb-4 border-b border-white/20 pb-2 w-fit">Handwerk</p>
                <p className="font-mono text-lg md:text-xl leading-relaxed text-gray-400 max-w-md">Lukas ist Schreinermeister und hat zehn Jahre Erfahrung im Handwerk. Er baut die Möbel in Dresden von Hand und fügt sie mit Holzverbindungen.</p>
            </div>

             {/* CTA Card */}
             <div className="w-[85vw] md:w-[40vw] flex flex-col justify-center items-center text-center">
                <p className="font-display text-4xl mb-8 font-bold">Möbel nach Ihren Maßen</p>
                <Link
                    to="/kontakt"
                    className="inline-block px-10 py-5 bg-white text-black border border-white font-display font-bold text-xl uppercase tracking-wide hover:bg-black hover:text-white hover:border-white transition-all duration-300 shadow-lg"
                >
                    Beratung starten
                </Link>
                <p className="mt-6 font-mono text-base leading-relaxed text-gray-400 max-w-xs">
                    Sonderanfertigungen planen wir mit Ihnen im Atelier in Dresden oder in einem digitalen Termin.
                </p>
            </div>
  
          </motion.div>
        </motion.div>
      </section>
    );
};

const ProductListItem: React.FC<{ product: Product, setCursorImage: (img: string | null) => void }> = ({ product, setCursorImage }) => {
    const isComingSoon = product.comingSoon;
    
    const content = (
        <div className={`group block border-t border-gray-300 py-12 md:py-16 relative bg-am-offwhite ${isComingSoon ? 'opacity-60 cursor-not-allowed' : ''}`}
            onMouseEnter={() => !isComingSoon && setCursorImage(product.images[0])}
            onMouseLeave={() => !isComingSoon && setCursorImage(null)}
        >
            <div className="container mx-auto px-6 flex flex-col md:flex-row justify-between items-baseline relative z-10 pointer-events-none">
                {/* flex-wrap: Produktname und das Abzeichen brauchen zusammen 339px.
                    Auf 360px breiten Geräten bietet der Container nur 312px, dann rutscht
                    das Abzeichen in die nächste Zeile statt die Seite breiter zu machen. */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <h3 className={`font-display text-4xl md:text-6xl font-bold uppercase pointer-events-auto ${isComingSoon ? '' : 'group-hover:translate-x-4 transition-transform duration-500'}`}>
                        {product.name}
                    </h3>
                    {isComingSoon && (
                        <span className="font-mono text-xs uppercase tracking-widest text-gray-400 border border-gray-300 px-3 py-1 pointer-events-auto">
                            Coming Soon
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-8 mt-4 md:mt-0 pointer-events-auto">
                     <span className={`font-mono text-sm text-gray-500 hidden md:block ${isComingSoon ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 transition-opacity duration-300'}`}>
                        {product.tagline}
                     </span>
                     <span className="font-mono text-xl font-medium">
                        {product.woodOptions?.some((w) => w.surcharge > 0) ? 'ab ' : ''}{formatPreis(product.price)}
                     </span>
                     {!isComingSoon && (
                        <ArrowUpRight className="opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                     )}
                </div>
            </div>
        </div>
    );
    
    if (isComingSoon) {
        return <div>{content}</div>;
    }
    
    return (
        <Link to={`/product/${product.id}`} className="block">
            {content}
        </Link>
    );
};

const ProductList = () => {
    const [cursorImage, setCursorImage] = useState<string | null>(null);
    const cursorX = useMotionValue(0);
    const cursorY = useMotionValue(0);
    
    // Smooth mouse spring
    const springConfig = { damping: 25, stiffness: 150 };
    const cursorXSpring = useSpring(cursorX, springConfig);
    const cursorYSpring = useSpring(cursorY, springConfig);

    useEffect(() => {
        const moveCursor = (e: MouseEvent) => {
            cursorX.set(e.clientX - 150); // Center the 300px image
            cursorY.set(e.clientY - 200);
        }
        window.addEventListener('mousemove', moveCursor);
        return () => window.removeEventListener('mousemove', moveCursor);
    }, []);

    return (
        <section className="py-32 bg-am-offwhite relative">
            {/* Floating Image Cursor */}
            <motion.div 
                className="fixed top-0 left-0 w-[300px] h-[400px] pointer-events-none z-50 hidden md:block overflow-hidden bg-white shadow-2xl"
                style={{ 
                    x: cursorXSpring, 
                    y: cursorYSpring,
                    opacity: cursorImage ? 1 : 0,
                    scale: cursorImage ? 1 : 0.8
                }}
            >
                {cursorImage && (
                    <Picture src={cursorImage} alt="" className="w-full h-full object-cover" />
                )}
            </motion.div>

            <div className="container mx-auto px-6 mb-16">
                <h2 className="font-mono text-sm uppercase tracking-widest mb-2">Kollektion</h2>
                <p className="font-display text-big leading-none font-bold">AUSGEWÄHLTE<br/>WERKE</p>
            </div>

            <div className="border-b border-gray-300">
                {PRODUCTS.map(p => (
                    <ProductListItem key={p.id} product={p} setCursorImage={setCursorImage} />
                ))}
            </div>
        </section>
    );
};

// Auswahl der Holzart als Radio-Gruppe: Holzmuster, Name, Aufpreis, Oberfläche. "schmal": in der Seitenspalte der
// Produktseite (md bis lg zu eng für drei Kacheln) als Liste untereinander. Ohne "schmal" (Checkout) gilt
// die Liste bis lg: dort ist eine von drei Kacheln schmaler als das Wort „geschliffen,“.
const WoodSelector = ({ name, options, value, onChange, schmal = false }: { name: string, options: WoodOption[], value: string, onChange: (id: string) => void, schmal?: boolean }) => (
    <fieldset>
        <legend className="font-mono text-sm uppercase text-gray-500 mb-3">Holzart</legend>
        <div className={`grid grid-cols-3 gap-2 ${schmal ? 'md:grid-cols-1 lg:grid-cols-3' : 'max-lg:grid-cols-1'}`}>
            {options.map((option) => {
                const aktiv = option.id === value;
                return (
                    <label
                        key={option.id}
                        className={`flex cursor-pointer flex-col gap-3 border p-3 transition-colors duration-300 ${schmal ? 'md:flex-row md:items-center lg:flex-col lg:items-start' : 'max-lg:flex-row max-lg:items-center'} [&>picture]:shrink-0 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-black ${aktiv ? 'border-black bg-white' : 'border-gray-300 hover:border-black'}`}
                    >
                        <input type="radio" name={name} value={option.id} checked={aktiv} onChange={() => onChange(option.id)} className="sr-only" />
                        <Picture src={option.swatch} alt="" className={`h-9 w-9 rounded-full object-cover ring-1 ${aktiv ? 'ring-black' : 'ring-black/10'}`} />
                        <span className="flex flex-col gap-3">
                            <span className="font-display text-sm font-bold uppercase leading-tight">{option.name}</span>
                            <span className="flex flex-col gap-1 font-mono text-xs text-gray-500">
                                {option.surcharge > 0 && <span className="whitespace-nowrap">+ {formatPreis(option.surcharge, true)}</span>}
                                {option.note && <span>{option.note}</span>}
                            </span>
                        </span>
                    </label>
                );
            })}
        </div>
    </fieldset>
);

// Breite in cm, gleiche Optik wie die Holzauswahl (auch "schmal" in der Tablet-Spalte); alle Breiten kosten dasselbe
const WidthSelector = ({ name, options, value, onChange, schmal = false }: { name: string, options: number[], value: number, onChange: (breite: number) => void, schmal?: boolean }) => (
    <fieldset>
        <legend className="font-mono text-sm uppercase text-gray-500 mb-3">Breite</legend>
        <div className={`grid grid-cols-3 gap-2 ${schmal ? 'md:grid-cols-1 lg:grid-cols-3' : ''}`}>
            {options.map((breite) => {
                const aktiv = breite === value;
                return (
                    <label
                        key={breite}
                        className={`flex cursor-pointer flex-col gap-3 border p-3 transition-colors duration-300 ${schmal ? 'md:flex-row md:items-center lg:flex-col lg:items-start' : ''} has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-black ${aktiv ? 'border-black bg-white' : 'border-gray-300 hover:border-black'}`}
                    >
                        <input type="radio" name={name} value={breite} checked={aktiv} onChange={() => onChange(breite)} className="sr-only" />
                        <span className="font-display text-sm font-bold uppercase leading-tight">{breite} cm</span>
                        <span className="font-mono text-xs text-gray-500">× 200 cm</span>
                    </label>
                );
            })}
        </div>
    </fieldset>
);

const ProductDetail = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const productId = location.pathname.split('/').pop();
    const product = PRODUCTS.find(p => p.id === productId);
    // Startet immer mit der Standard-Holzart und der größten Breite, damit die vorgerenderte Seite beim
    // Hydrieren passt; Holzart und Breite aus dem Link (?holz=eiche&breite=160) werden danach übernommen
    const [holzId, setHolzId] = useState<string | null>(product?.woodOptions?.[0]?.id ?? null);
    const [breite, setBreite] = useState<number | null>(product ? breiteVon(product, null) : null);

    useEffect(() => {
        const suche = new URLSearchParams(location.search);
        const ausLink = suche.get('holz');
        if (ausLink && product?.woodOptions?.some((w) => w.id === ausLink)) setHolzId(ausLink);
        const breiteAusLink = Number(suche.get('breite'));
        if (product?.widths?.includes(breiteAusLink)) setBreite(breiteAusLink);
    }, [location.search, product]);

    if (!product) return null;

    const holz = holzart(product, holzId);
    const preis = product.price + (holz?.surcharge ?? 0);
    // Galerie: Bilder der gewählten Holzart, danach alles ohne Holzbezug (Konstruktionszeichnungen)
    const holzBilder = new Set(product.woodOptions?.flatMap((w) => w.images) ?? []);
    const galerie = holz ? [...holz.images, ...product.images.filter((img) => !holzBilder.has(img))] : product.images;
    // Kopfbild: alle Holzarten übereinander, die gewählte wird eingeblendet (kein Nachladen beim Wechsel)
    const kopfbilder = product.woodOptions?.map((w) => ({ id: w.id, src: w.images[0], name: w.name })) ?? [{ id: 'standard', src: product.images[0], name: '' }];
    const aktivesKopfbild = holz?.id ?? 'standard';

    const waehleHolz = (id: string) => {
        setHolzId(id);
        navigate({ search: auswahlSuche(product, id, breite) }, { replace: true });
    };

    const waehleBreite = (wert: number) => {
        setBreite(wert);
        navigate({ search: auswahlSuche(product, holz?.id, wert) }, { replace: true });
    };

    return (
        <div className="bg-am-offwhite min-h-screen">
            {/* Kopfbild im 3:2-Format der Fotos, höchstens 80 % der Bildschirmhöhe: auf Handy und Tablet
                bleibt das ganze Bett sichtbar statt eines schmalen Hochformat-Ausschnitts. Der Titel steht
                dort unter dem Bild, ab lg wie bisher auf dem Bild. */}
            <div className="relative">
            <div className="w-full aspect-[3/2] max-h-[80vh] overflow-hidden relative">
                <motion.div
                    initial={{ scale: 1.2 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                    className="absolute inset-0"
                >
                    {kopfbilder.map((bild, idx) => {
                        const aktiv = bild.id === aktivesKopfbild;
                        return (
                            <picture key={bild.id}>
                                <source srcSet={imageInfo(bild.src)?.webp} type="image/webp" />
                                <img
                                    src={bild.src}
                                    alt={aktiv ? `${product.name}${bild.name ? ` in ${bild.name}` : ''} – ${product.tagline}` : ''}
                                    aria-hidden={!aktiv}
                                    width={imageInfo(bild.src)?.width}
                                    height={imageInfo(bild.src)?.height}
                                    {...(idx === 0 ? { fetchPriority: 'high' as const } : {})}
                                    decoding="async"
                                    className={`absolute inset-0 w-full h-full object-cover object-[50%_65%] transition-opacity duration-700 ${aktiv ? 'opacity-100' : 'opacity-0'}`}
                                />
                            </picture>
                        );
                    })}
                </motion.div>
                {/* Schleier nur dort, wo ab lg Schrift auf dem Bild steht: unteres Drittel, von 70 %
                    Schwarz am unteren Rand auf durchsichtig. Der flaechige Schleier ueber dem ganzen
                    Bild war fuer die 18-px-Zeile zu schwach (2,2:1 statt 4,5:1) und hat gleichzeitig
                    das Logo geschwaecht, das mit mix-blend-difference gezeichnet wird und bei mittlerem
                    Grau verschwindet. Gemessen in allen drei Holzarten: H1 7,6-10,2, Zeile 5,5,
                    Logo 7,1-7,4; die oberen zwei Drittel des Fotos bleiben unberuehrt. */}
                <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent hidden lg:block" />
            </div>
            <div className="px-6 pt-10 lg:absolute lg:bottom-12 lg:left-12 lg:p-0 lg:text-white">
                 <h1 className="font-display text-big font-bold leading-none mb-4 uppercase">{product.name}</h1>
                 <p className="font-mono text-lg">{product.tagline}</p>
            </div>
            </div>

            <div className="container mx-auto px-6 pt-12 pb-24 lg:py-24 grid md:grid-cols-12 gap-12">
                <div className="md:col-span-4 max-md:order-1 md:sticky md:top-24 h-fit bg-am-offwhite md:bg-transparent pb-12 md:pb-0">
                    <div className="border-t border-black pt-6 mb-8">
                        <p className="font-mono text-sm uppercase text-gray-500 mb-2">Preis</p>
                        {/* flex-wrap: in der schmalen Tablet-Spalte rutscht der Zusatz unter den Preis statt in die Nachbarspalte */}
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                            <p className="font-display text-3xl font-bold" aria-live="polite">{formatPreis(preis)}</p>
                            <span className="font-mono text-sm text-gray-500 whitespace-nowrap">zzgl. Versandkosten</span>
                        </div>
                        {product.priceNote && <p className="font-mono text-sm text-gray-500 mt-1">{product.priceNote}</p>}
                    </div>

                    {product.woodOptions && holz && (
                        <div className="mb-8">
                            <WoodSelector name="holzart" options={product.woodOptions} value={holz.id} onChange={waehleHolz} schmal />
                            {/* Genau hier entsteht der Zweifel: drei Holzarten auf dem Bildschirm,
                                keine davon in der Hand. */}
                            <p className="font-mono text-sm text-gray-500 mt-4 text-pretty">
                                Holzmuster gibt es kostenlos:{' '}
                                <Link to={`/kontakt?anliegen=muster&holz=${holz.id}`} className="border-b border-gray-500 hover:text-am-black hover:border-am-black transition-colors">Muster anfordern</Link>
                            </p>
                        </div>
                    )}

                    {product.widths && breite && (
                        <div className="mb-8">
                            <WidthSelector name="breite" options={product.widths} value={breite} onChange={waehleBreite} schmal />
                        </div>
                    )}

                    <div className="space-y-6">
                        {product.features && product.features.length > 0 && (
                            <ul className="space-y-2">
                                {product.features.map((feature, idx) => (
                                    <li key={idx} className="flex items-center gap-2 font-mono text-sm text-gray-700">
                                        <CheckCircle size={16} className="text-black shrink-0" />
                                        {feature}
                                    </li>
                                ))}
                            </ul>
                        )}
                        <div>
                            <p className="font-mono text-sm uppercase text-gray-500 mb-1">Material</p>
                            <p className="font-sans text-lg font-normal">{product.material}</p>
                        </div>
                        <div>
                            <p className="font-mono text-sm uppercase text-gray-500 mb-1">Maße</p>
                            <p className="font-sans text-lg font-normal">{product.dimensions}</p>
                        </div>
                        <div>
                            <p className="font-mono text-sm uppercase text-gray-500 mb-1">Nachhaltigkeit</p>
                            <p className="font-sans text-lg font-normal">{product.sustainability}</p>
                        </div>
                    </div>

                    <Link
                        to={`/checkout?product=${product.id}${holz ? `&holz=${holz.id}` : ''}${breite ? `&breite=${breite}` : ''}`}
                        className="block mt-12 w-full bg-black text-white border border-black text-center py-4 px-8 font-display font-bold uppercase tracking-wide hover:bg-white hover:text-black transition-all duration-300 shadow-lg"
                    >
                        Kaufen
                    </Link>
                    {/* Wer nicht sofort kauft, hatte bisher keinen zweiten Weg. Bewusst leise:
                        eine Zeile unter dem Knopf, nicht daneben. */}
                    <p className="font-mono text-sm text-gray-500 mt-4 text-pretty">
                        Für Sondermaße oder mehrere Betten:{' '}
                        <Link to="/kontakt?anliegen=sondermass" className="border-b border-gray-500 hover:text-am-black hover:border-am-black transition-colors">Anfrage stellen</Link>
                    </p>
                </div>

                <div className="md:col-span-8 max-md:order-2 space-y-24">
                    <div className="space-y-6">
                        {/* Display-Schrift mit leading-tight traegt nur kurze Absaetze.
                            Zahlen und Fakten stehen in Material, Masse und der Merkmalsliste
                            daneben, in Fliesstext-Groesse. text-balance verteilt die zwei
                            Zeilen gleichmaessig, statt ein einzelnes Wort haengen zu lassen.
                            text-2xl auf dem Handy: bei 390px traegt die Spalte nur 342px, und
                            30px Display ergaben 18 Zeichen je Zeile. 24px ergeben 26.
                            Die 36px-Stufe steht auf lg, nicht md: bei 768px verengt das Raster
                            die Spalte auf 8 von 12, und 36px brauchten dort vier Zeilen. */}
                        {product.description.split('\n\n').map((paragraph, idx) => (
                            <p key={idx} className="font-display text-2xl sm:text-3xl lg:text-4xl leading-tight font-medium text-gray-900 text-balance">
                                {paragraph}
                            </p>
                        ))}
                    </div>

                    {/* In Farbe, damit die Holzarten unterscheidbar sind */}
                    {galerie.map((img, idx) => (
                        <motion.div
                            key={img}
                            initial={{ opacity: 0, y: 28, scale: 0.97 }}
                            whileInView={{ opacity: 1, y: 0, scale: 1 }}
                            viewport={{ once: true, margin: "-10%" }}
                            transition={{ type: "spring", bounce: 0, duration: 0.7 }}
                        >
                            <Picture
                                src={img}
                                alt={bildAlt(product, img, idx)}
                                className="w-full h-auto object-cover shadow-xl"
                            />
                        </motion.div>
                    ))}

                    {product.care && (
                        <section className="border-t border-gray-300 pt-12">
                            <h2 className="font-mono text-sm uppercase tracking-widest text-gray-500 mb-6">Pflege</h2>
                            <p className="font-sans text-lg leading-relaxed text-gray-700 max-w-2xl">{product.care}</p>
                        </section>
                    )}

                    <section className="border-t border-gray-300 pt-12">
                        <h2 className="font-mono text-sm uppercase tracking-widest text-gray-500 mb-8">Häufige Fragen</h2>
                        <dl className="space-y-8 max-w-2xl">
                            {FAQ.map((item) => (
                                <div key={item.question}>
                                    <dt className="font-display text-xl font-bold mb-2">{item.question}</dt>
                                    <dd className="font-sans text-base leading-relaxed text-gray-600">{item.answer}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>
                </div>
            </div>
        </div>
    );
};

// Fehlertext für jede gescheiterte Bestellung: sagt, was passiert ist und was hilft
const BESTELLFEHLER = 'Wir konnten Ihre Bestellung nicht senden. Bitte versuchen Sie es noch einmal oder schreiben Sie an architektundmeister@gmail.com.';

/**
 * Name und E-Mail teilen sich dasselbe Markup. Die Liste traegt Beschriftung und
 * autoComplete mit, damit der Platzhalter nicht mehr aus dem Schluesselnamen entsteht
 * (daher kam die Grossschreibung "STRASSE", die mit dem Feldnamen street gekoppelt war).
 */
const ANREDEFELDER = [
  { id: 'name', platzhalter: 'NAME', label: 'Name', type: 'text', autoComplete: 'name' },
  { id: 'email', platzhalter: 'E-MAIL', label: 'E-Mail', type: 'email', autoComplete: 'email' },
] as const;

const Checkout = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const queryParams = new URLSearchParams(location.search);
    const productId = queryParams.get('product');
    const product = PRODUCTS.find(p => p.id === productId);
    // Holzart aus der Produktseite (?holz=…), im Formular weiter änderbar
    const [holzId, setHolzId] = useState<string | null>(() => (product ? holzart(product, queryParams.get('holz'))?.id ?? null : null));
    const holz = product ? holzart(product, holzId) : null;
    // Breite aus der Produktseite (?breite=…), ebenfalls im Formular änderbar
    const [breite, setBreite] = useState<number | null>(() => (product ? breiteVon(product, queryParams.get('breite')) : null));
    const preis = product ? product.price + (holz?.surcharge ?? 0) : 0;
    const anzahlung = Math.round(preis * ANZAHLUNG * 100) / 100;

    const [formData, setFormData] = useState<OrderForm>({
      name: '', email: '', phone: '', street: '', houseNumber: '', postcode: '', city: '', country: 'Deutschland'
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
  
    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsSubmitting(true);
      setError(null);

      if (!product) {
        setError('Produkt nicht gefunden.');
        setIsSubmitting(false);
        return;
      }

      try {
        const res = await fetch('/api/order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            phone: formData.phone || undefined,
            street: formData.street,
            houseNumber: formData.houseNumber,
            postcode: formData.postcode,
            city: formData.city,
            country: formData.country,
            productId: product.id,
            productName: product.name,
            productPrice: preis,
            woodId: holz?.id,
            widthCm: breite ?? undefined,
          }),
        });
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }

        navigate('/confirmation', {
          state: {
            ref: data.reference,
            product,
            formData,
            orderId: data.orderId,
            holzName: holz?.name,
            breite,
            preis,
          },
        });
      } catch (err) {
        // Technische Meldungen ("Failed to fetch", Datenbankfehler) nur in die Konsole, auf der Seite steht BESTELLFEHLER
        console.error('Order submission error:', err);
        setError(BESTELLFEHLER);
        setIsSubmitting(false);
      }
    };
  
    if (!product) return <div className="pt-32 text-center font-mono">Kein Produkt ausgewählt.</div>;
  
    return (
      <div className="pt-32 pb-20 px-6 bg-white min-h-screen">
        <div className="container mx-auto max-w-5xl grid md:grid-cols-2 gap-16">
           <div>
              <h1 className="font-display text-6xl font-bold mb-8 uppercase">CHECKOUT</h1>
              <div className="bg-am-offwhite p-8">
                  <h3 className="font-mono uppercase tracking-widest text-sm mb-4">Bestellübersicht</h3>
                  {/* Unter sm steht die Preisspalte als eigene Zeile unter dem Produktnamen
                      (w-full erzwingt den Umbruch), rechtsbuendig wie darueber auf dem Desktop.
                      Ohne w-full landet der umgebrochene Block links und der Preis wirkt eingerueckt.
                      Ab sm passen Name und Preis wieder nebeneinander. */}
                  <div className="flex flex-wrap justify-between items-end gap-x-4 gap-y-2 border-b border-gray-300 pb-4 mb-4">
                      <span className="font-display text-2xl font-bold">
                          {product.name}
                          {holz && <span className="block font-mono text-sm font-normal text-gray-500 mt-1">Holzart: {holz.name}</span>}
                          {breite && <span className="block font-mono text-sm font-normal text-gray-500 mt-1">Größe: {breite} × 200 cm</span>}
                      </span>
                      <span className="font-mono text-right w-full sm:w-auto">
                          <span className="block" aria-live="polite">{formatPreis(preis)}</span>
                          <span className="block text-sm text-gray-500 mt-1 whitespace-nowrap">zzgl. Versandkosten</span>
                      </span>
                  </div>
                  {/* Die Frage "wie viel kommt noch dazu?" wird genau dort beantwortet, wo sie zum
                      Abbruch fuehrt. Ein fester Betrag existiert nicht: das Bett ist Sperrgut, der
                      Preis haengt vom Ziel ab (Deutschland, EU, Schweiz). Die Anzahlung kommt erst nach
                      der Auftragsbestaetigung, AGB Paragraph 4, deshalb stimmt "vorher zahlen Sie nichts". */}
                  <p className="font-mono text-sm text-gray-500 mb-3 text-pretty">
                      Die Versandkosten nennen wir Ihnen mit der Auftragsbestätigung. Vorher zahlen Sie nichts.
                  </p>
                  {/* Liefergebiet und Zahlungsmittel muessen zu Beginn der Bestellung dastehen
                      (§ 312j Abs. 1 BGB). Wortlaut nach AGB Paragraph 4 und der Seite /versand:
                      aendert sich dort etwas, hier mitziehen. */}
                  <p className="font-mono text-sm text-gray-500 mb-6 text-pretty">
                      Wir liefern nach Deutschland, in die EU und in die Schweiz. Nach der Auftragsbestätigung überweisen Sie {ANZAHLUNG * 100} % des Preises als Anzahlung, den Rest und die Versandkosten bei der Lieferung.
                  </p>
                  {product.woodOptions && holz && (
                      <div className="mb-6">
                          <WoodSelector name="holzart-bestellung" options={product.woodOptions} value={holz.id} onChange={setHolzId} />
                      </div>
                  )}
                  {product.widths && breite && (
                      <div className="mb-6">
                          <WidthSelector name="breite-bestellung" options={product.widths} value={breite} onChange={setBreite} />
                      </div>
                  )}
                  <Picture
                      src={holz?.images[0] ?? product.images[0]}
                      alt={holz ? `${product.name} in ${holz.name}` : product.name}
                      className="w-full h-64 object-cover"
                  />
              </div>
           </div>
  
           <form onSubmit={handleSubmit} className="space-y-8 mt-8 md:mt-0">
                {/* Der Platzhalter ist hier zugleich die Beschriftung. Deshalb traegt jedes Feld
                    zusaetzlich ein aria-label (bleibt auch nach dem Tippen lesbar fuer Screenreader)
                    und placeholder-gray-500 statt -gray-400: gray-400 erreicht auf Weiss nur 2,5:1
                    und ist als einzige Beschriftung zu blass. */}
                {ANREDEFELDER.map(({ id, platzhalter, label, type, autoComplete }) => (
                    <div key={id} className="relative">
                         <input 
                            required 
                            type={type}
                            placeholder={platzhalter}
                            aria-label={label}
                            autoComplete={autoComplete}
                            className="w-full border-b border-black py-4 bg-transparent font-mono focus:outline-none placeholder-gray-500 focus:border-gray-800 transition-colors"
                            onChange={e => setFormData({...formData, [id]: e.target.value})} 
                         />
                    </div>
                ))}
                
                {/* Strasse und Hausnummer getrennt, Ort getrennt von der Hausnummer.
                    autoComplete nach HTML-Standard, damit der Browser in die richtigen Felder
                    einsetzt: postal-code und address-level2 (Ort) sind eindeutig. */}
                <div className="grid grid-cols-3 gap-8">
                    <input 
                        required 
                        type="text" 
                        placeholder="STRASSE"
                        aria-label="Straße"
                        autoComplete="address-line1"
                        className="col-span-2 w-full border-b border-black py-4 bg-transparent font-mono focus:outline-none placeholder-gray-500 focus:border-gray-800 transition-colors"
                        onChange={e => setFormData({...formData, street: e.target.value})} 
                    />
                    <input 
                        required 
                        type="text" 
                        placeholder="HAUSNR."
                        aria-label="Hausnummer"
                        autoComplete="address-line2"
                        className="w-full border-b border-black py-4 bg-transparent font-mono focus:outline-none placeholder-gray-500 focus:border-gray-800 transition-colors"
                        onChange={e => setFormData({...formData, houseNumber: e.target.value})} 
                    />
                </div>

                <div className="grid grid-cols-3 gap-8">
                    <input 
                        required 
                        type="text" 
                        placeholder="PLZ"
                        aria-label="Postleitzahl"
                        autoComplete="postal-code"
                        inputMode="numeric"
                        className="w-full border-b border-black py-4 bg-transparent font-mono focus:outline-none placeholder-gray-500 focus:border-gray-800 transition-colors"
                        onChange={e => setFormData({...formData, postcode: e.target.value})} 
                    />
                     <input 
                        required 
                        type="text" 
                        placeholder="ORT"
                        aria-label="Ort"
                        autoComplete="address-level2"
                        className="col-span-2 w-full border-b border-black py-4 bg-transparent font-mono focus:outline-none placeholder-gray-500 focus:border-gray-800 transition-colors"
                        onChange={e => setFormData({...formData, city: e.target.value})} 
                    />
                </div>

                {/* Im Formular und nicht neben der Uebersicht: dort stuende sie am Computer tiefer als der
                    Bestellknopf. Sie muss ganz zu sehen sein, bevor jemand bestellt, also kein Aufklappen
                    und kein Link allein. Am Handy ueber die volle Breite, damit die Schrift groesser wird;
                    erst ab 360 px, darunter ist die Spalte breiter als der Bildschirm. */}
                <section aria-label="Gesetzliche Gewährleistung">
                    <a href={GEWAEHRLEISTUNG_PFAD} target="_blank" className="group block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black">
                        <span className="block min-[360px]:-mx-6 sm:mx-0"><EuMitteilung /></span>
                        <span className="inline-block py-2 mt-2 font-mono text-sm text-gray-700 underline underline-offset-4 decoration-gray-400 group-hover:decoration-am-black group-hover:text-am-black transition-colors">
                            Größer ansehen und als Text lesen<span className="sr-only"> (neuer Tab)</span>
                        </span>
                    </a>
                    <a href={EU_GARANTIEN} target="_blank" rel="noopener noreferrer" className={`inline-block py-2 font-mono text-sm text-gray-700 break-words ${TEXTLINK_KLASSE}`}>
                        europa.eu/youreurope/garantien<span className="sr-only"> (neuer Tab)</span>
                    </a>
                </section>

                {/* Neuer Tab: ein Wechsel im selben Fenster wuerde das ausgefuellte Formular leeren.
                    Deshalb <a> statt Link, der eigene Link-Baustein kennt kein target. */}
                <p className="font-mono text-sm text-gray-700 text-pretty">
                    Es gelten unsere <a href="/agb" target="_blank" className={TEXTLINK_KLASSE}>AGB<span className="sr-only"> (neuer Tab)</span></a>.
                    {' '}Wie Sie widerrufen können, steht in der <a href="/widerruf" target="_blank" className={TEXTLINK_KLASSE}>Widerrufsbelehrung<span className="sr-only"> (neuer Tab)</span></a>.
                </p>

                <div className="space-y-4">
                    {/* § 312j Abs. 2 BGB: wesentliche Merkmale, Gesamtpreis und Versandkosten stehen
                        unmittelbar vor der Bestellung, hervorgehoben und ohne etwas dazwischen. Die
                        Uebersicht links reicht nicht: auf dem Handy liegt sie mehrere Bildschirme hoeher. */}
                    <div className="bg-am-offwhite p-6 sm:p-8">
                        <h3 className="font-mono uppercase tracking-widest text-sm mb-4">Ihre Bestellung</h3>
                        <p className="font-display text-2xl font-bold">{product.name}</p>
                        <ul className="font-mono text-sm mt-2 space-y-1">
                            {holz && <li>Holzart: {holz.name}{holz.note ? `, ${holz.note}` : ''}</li>}
                            {breite && <li>Größe: {breite} × 200 cm</li>}
                            {product.orderFacts?.map((merkmal) => <li key={merkmal}>{merkmal}</li>)}
                        </ul>
                        <p className="flex justify-between items-baseline gap-4 border-t border-gray-300 pt-4 mt-4 font-mono font-bold">
                            <span>Gesamtpreis</span>
                            <span className="whitespace-nowrap tabular-nums">{formatPreis(preis)}</span>
                        </p>
                        <p className="font-mono text-sm text-right mt-1">zzgl. Versandkosten</p>
                        {/* Wann wie viel faellig ist, steht offen am Knopf und nicht nur in den AGB. */}
                        <ul className="font-mono text-sm border-t border-gray-300 pt-4 mt-4 space-y-1">
                            <li className="flex justify-between items-baseline gap-4">
                                <span>Anzahlung ({ANZAHLUNG * 100} %)</span>
                                <span className="whitespace-nowrap tabular-nums">{formatPreis(anzahlung)}</span>
                            </li>
                            <li className="flex justify-between items-baseline gap-4">
                                <span>Rest bei der Lieferung</span>
                                <span className="whitespace-nowrap tabular-nums">{formatPreis(preis - anzahlung)}</span>
                            </li>
                        </ul>
                    </div>

                    {/* role="alert": die Fehlermeldung wird vorgelesen, sobald sie erscheint.
                        Ohne sie merkt ein Screenreader-Nutzer nicht, dass die Bestellung scheiterte. */}
                    {error && (
                      <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 font-mono text-sm">
                        {error}
                      </div>
                    )}

                    {/* Wortlaut aus § 312j Abs. 3 BGB. Nicht umformulieren und nichts ergaenzen: mit einer
                        unklaren Beschriftung kommt nach Abs. 4 kein Vertrag zustande. */}
                    <motion.button
                        whileTap={isSubmitting ? undefined : { scale: 0.97 }}
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full bg-black text-white border border-black py-5 font-display font-bold text-lg sm:text-xl uppercase tracking-wide hover:bg-white hover:text-black transition-all duration-300 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? 'Wird gesendet …' : 'Zahlungspflichtig bestellen'}
                    </motion.button>
                </div>
           </form>
        </div>
      </div>
    );
  };

/** Seite mit der EU-Mitteilung in voller Breite und ihrem Wortlaut als Text. */
const GEWAEHRLEISTUNG_PFAD = '/gewaehrleistung';
/** Ziel des QR-Codes in der Mitteilung. Am Handy laesst er sich nicht scannen, deshalb auch als Link. */
const EU_GARANTIEN = 'https://europa.eu/youreurope/garantien';

/**
 * Harmonisierte Mitteilung zum gesetzlichen Gewaehrleistungsrecht (Art. 246a § 1 Abs. 1 Nr. 11 EGBGB,
 * Anhang I der Durchfuehrungsverordnung (EU) 2025/1960). Amtliche Datei der EU-Kommission, deutsch und
 * farbig, wie es online vorgeschrieben ist. Nicht umfaerben, zuschneiden, verzerren oder ergaenzen:
 * ist die Datei veraendert, bricht scripts/prerender.mjs den Build ab.
 */
const EuMitteilung = () => (
    <img
        src="/images/eu-mitteilung-gewaehrleistung.svg"
        width={595}
        height={842}
        alt="Mitteilung der EU zur gesetzlichen Gewährleistung: mindestens zwei Jahre für Waren, die in der Europäischen Union verkauft werden."
        className="block w-full h-auto"
    />
);

/** Adresse der Widerrufsfunktion. Sie steht auch in der Widerrufsbelehrung (data.ts) und in den Mails. */
const WIDERRUF_PFAD = '/vertrag-widerrufen';

const Footer = () => {
    // Erst nach dem Hydrieren auf die Uhr des Besuchers schauen. Sonst weicht das Jahr nach Silvester
    // vom ausgelieferten HTML ab, und React verwirft auf jeder Seite das fertige Markup (#418).
    const [jahr, setJahr] = useState(__BAUJAHR__);
    useEffect(() => setJahr(new Date().getFullYear()), []);
    return (
        <footer className="bg-am-black text-white pt-32 pb-12 px-6">
            <div className="container mx-auto">
                <div className="border-b border-white/20 pb-24 mb-12">
                    <h2 className="font-display text-[12vw] leading-[0.8] font-bold mb-8">
                        LET'S TALK
                    </h2>
                    <div className="grid md:grid-cols-2 gap-12">
                        {/* min-w-0: ohne das bekommt die Rasterspalte die Mindestbreite ihres
                            Inhalts. Die Mailadresse hat keine Trennstelle und ist bei text-2xl
                            380px breit, der Container auf dem Handy nur 327px — die Spalte wuchs
                            über den Bildschirm und die ganze Seite ließ sich seitlich schieben. */}
                        <div className="min-w-0">
                            <p className="font-mono text-lg text-gray-400 max-w-md">
                                Für ein Möbel nach Maß oder eine Beratung durch unseren Architekten schreiben Sie uns oder rufen Sie an.
                            </p>
                            {/* break-all lässt die Adresse notfalls umbrechen statt überzulaufen.
                                break-words würde reichen, senkt aber die Mindestbreite eines
                                inline-block nicht, deshalb break-all. */}
                            <a href="mailto:architektundmeister@gmail.com" className="inline-block mt-8 text-xl sm:text-2xl font-display border-b border-white pb-1 break-all hover:text-gray-400 hover:border-gray-400 transition-colors">
                                architektundmeister@gmail.com
                            </a>
                            <a href="tel:+4915122807682" className="block mt-2 text-xl font-display hover:text-gray-400 transition-colors">
                                +49 151 22807682
                            </a>
                        </div>
                        <div className="grid grid-cols-2 font-mono text-sm text-gray-400">
                            <ul>
                                <li className="text-white uppercase mb-4">Rechtliches</li>
                                <li className="mb-2"><Link to="/impressum" className="hover:text-white">Impressum</Link></li>
                                <li className="mb-2"><Link to="/datenschutz" className="hover:text-white">Datenschutz</Link></li>
                                <li className="mb-2"><Link to="/agb" className="hover:text-white">AGB</Link></li>
                                <li className="mb-2"><Link to="/widerruf" className="hover:text-white">Widerruf</Link></li>
                                <li className="mb-2"><Link to={GEWAEHRLEISTUNG_PFAD} className="hover:text-white">Gewährleistung</Link></li>
                                <li className="mb-2"><Link to="/versand" className="hover:text-white">Versand</Link></li>
                            </ul>
                            <div>
                            <ul>
                                <li className="text-white uppercase mb-4">Social</li>
                                <li className="mb-2"><a href="https://www.instagram.com/architekt.meister/" target="_blank" rel="noopener noreferrer" className="hover:text-white">Instagram</a></li>
                                <li className="mb-2"><a href="https://de.pinterest.com/architektundmeister/" target="_blank" rel="noopener noreferrer" className="hover:text-white">Pinterest</a></li>
                            </ul>
                            {/* Das Menue steht erst nach dem Oeffnen im HTML. Diese Links sind der
                                Weg, auf dem Crawler die Textseiten finden (ueber /uebersicht). */}
                            <ul className="mt-8">
                                <li className="text-white uppercase mb-4">Website</li>
                                <li className="mb-2"><Link to="/uebersicht" className="hover:text-white">Alle Seiten</Link></li>
                                <li className="mb-2"><Link to="/fakten" className="hover:text-white">Zahlen und Fakten</Link></li>
                            </ul>
                            </div>
                            {/* Widerrufsfunktion, § 356a BGB: von jeder Seite erreichbar und deutlich anders
                                als die grauen Rechtslinks darüber. Ein Link in derselben Optik genügt dem
                                Gesetz nicht, deshalb Rahmen und Weiß. Nicht umbenennen, nicht ausblenden. */}
                            <Link
                                to={WIDERRUF_PFAD}
                                className="col-span-2 justify-self-start mt-8 border border-white px-6 py-4 uppercase tracking-wide text-white hover:bg-white hover:text-am-black transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                            >
                                Vertrag widerrufen
                            </Link>
                        </div>
                    </div>
                </div>
                <div className="flex justify-between items-end font-mono text-xs uppercase text-gray-400">
                    <span>© {jahr} Architekt & Meister</span>
                    <span>Made in Germany</span>
                </div>
            </div>
        </footer>
    );
};

const Confirmation = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const state = location.state as { ref: string, product: Product, formData: OrderForm, holzName?: string, breite?: number | null, preis?: number } | null;
  
    useEffect(() => {
        if (!state) {
            navigate('/');
        }
    }, [state, navigate]);

    if (!state) {
      return null;
    }
  
    return (
      <div className="h-screen bg-am-black text-white flex items-center justify-center px-6">
        <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="max-w-2xl w-full border border-white/20 p-12 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-white animate-[loading_2s_ease-in-out]" />
          <h1 className="font-display text-6xl font-bold mb-6">DANKE.</h1>
          <p className="font-mono text-gray-400 mb-4">Wir haben Ihre Bestellung erhalten.</p>
          <p className="font-mono text-gray-400 mb-2">Referenznummer: <span className="text-white font-bold">{state.ref}</span></p>
          <p className="font-mono text-gray-400 mb-2">
            {state.product.name}{state.holzName ? `, ${state.holzName}` : ''}{state.breite ? `, ${state.breite} × 200 cm` : ''}
            {state.preis != null ? ` · ${formatPreis(state.preis)}` : ''}
          </p>
          <p className="font-mono text-sm text-gray-400 mb-8">Wir haben Ihnen eine Bestätigung an {state.formData.email} geschickt.</p>
          <Link to="/" className="text-xl font-display underline decoration-1 underline-offset-4 hover:text-gray-300">Zurück zur Startseite</Link>
        </motion.div>
      </div>
    );
  };

const TEXTLINK_KLASSE = 'underline underline-offset-4 decoration-gray-400 hover:decoration-am-black hover:text-am-black transition-colors';

/** Fliesstext mit Verweisen in der Form [Linktext](/pfad). Interne Pfade laufen ueber Link. */
const TextMitLinks = ({ text }: { text: string }) => (
    <>
        {text.split(/(\[[^\]]+\]\([^)]+\))/).map((teil, i) => {
            const treffer = teil.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
            if (!treffer) return teil;
            const [, name, ziel] = treffer;
            return ziel.startsWith('/')
                ? <Link key={i} to={ziel} className={TEXTLINK_KLASSE}>{name}</Link>
                : <a key={i} href={ziel} className={`${TEXTLINK_KLASSE} break-words`}>{name}</a>;
        })}
    </>
);

// Kopf und Satzspiegel wie WissenPage, damit die Textseiten zusammengehoeren.
const SeitenKopf = ({ title, lead }: { title: string, lead?: string }) => (
    <>
        <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold leading-[1.05] uppercase text-balance break-words">{title}</h1>
        {lead && <p className="font-mono text-base sm:text-lg text-gray-500 mt-6 max-w-[48ch] text-pretty">{lead}</p>}
    </>
);

const FaktenPage = () => (
    <div className="pt-32 pb-24 px-6 bg-white min-h-screen">
        <div className="container mx-auto max-w-3xl">
            <SeitenKopf title={FAKTEN.title} lead={FAKTEN.lead} />
            {FAKTEN.gruppen.map((gruppe) => (
                <section key={gruppe.titel} className="mt-12 pt-12 border-t border-gray-300">
                    <h2 className="font-display text-xl font-bold uppercase tracking-wider text-black mb-6">{gruppe.titel}</h2>
                    <dl className="space-y-4">
                        {gruppe.zeilen.map(([name, wert]) => (
                            <div key={name} className="sm:grid sm:grid-cols-[10rem_1fr] sm:gap-x-6 sm:items-baseline">
                                <dt className="font-mono text-sm text-gray-500">{name}</dt>
                                <dd className="text-lg leading-relaxed text-gray-600"><TextMitLinks text={wert} /></dd>
                            </div>
                        ))}
                    </dl>
                </section>
            ))}
            <p className="font-mono text-sm text-gray-500 mt-12 pt-8 border-t border-gray-300">
                Stand: <time dateTime={FAKTEN_STAND}>{FAKTEN_STAND.split('-').reverse().join('.')}</time>
            </p>
        </div>
    </div>
);

const UebersichtPage = () => (
    <div className="pt-32 pb-24 px-6 bg-white min-h-screen">
        <div className="container mx-auto max-w-3xl">
            <SeitenKopf title="Alle Seiten" />
            <div className="mt-12 pt-12 border-t border-gray-300 grid sm:grid-cols-2 gap-x-12 gap-y-12">
                {UEBERSICHT.map((gruppe) => (
                    <section key={gruppe.titel}>
                        <h2 className="font-display text-xl font-bold uppercase tracking-wider text-black mb-2">{gruppe.titel}</h2>
                        <ul>
                            {gruppe.links.map((link) => (
                                <li key={link.pfad}>
                                    {/* py-2: Tippflaeche 44px bei 28px Zeilenhoehe */}
                                    <Link to={link.pfad} className={`inline-block py-2 text-lg text-gray-600 ${TEXTLINK_KLASSE}`}>{link.name}</Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </div>
        </div>
    </div>
);

/**
 * Textseite. Bewusst NICHT LegalPage wiederverwendet: deren Satzspiegel geht
 * bis max-w-3xl. Hier ist er auf Lesbarkeit begrenzt:
 * das Projekt hat kein @tailwindcss/typography, die prose-Klassen auf den
 * Rechtsseiten wirken also nicht und begrenzen dort auch die Zeilenlaenge nicht.
 */
const WissenPage = ({ slug }: { slug: keyof typeof WISSEN_TEXTS }) => {
    const data = WISSEN_TEXTS[slug];
    return (
      <div className="pt-32 pb-24 px-6 bg-white min-h-screen">
        <div className="container mx-auto max-w-3xl">
          <SeitenKopf title={data.title} lead={data.lead} />

          <div className="mt-12 pt-12 border-t border-gray-300 max-w-[58ch]">
            {data.content.trim().split('\n').map((line, i) => {
              const text = line.trim();
              if (!text) return null;
              if (text.startsWith('**')) {
                return (
                  <h2 key={i} className="font-display text-xl font-bold uppercase tracking-wider text-black mt-12 first:mt-0 mb-4">
                    {text.replace(/\*\*/g, '')}
                  </h2>
                );
              }
              return (
                <p key={i} className="text-lg leading-relaxed text-gray-600 mb-4">
                  <TextMitLinks text={text} />
                </p>
              );
            })}
          </div>

          {/* Rueckweg zum Produkt. Der User will keine Links ZU den Textseiten auf der
              Startseite, aber von hier zum Bett zu fuehren hilft der Conversion. */}
          <div className="mt-16 pt-8 border-t border-gray-300 max-w-[58ch]">
            <Link
              to="/product/bett-001"
              className="group inline-flex items-center gap-3 font-display text-2xl sm:text-3xl font-bold uppercase hover:text-gray-600 transition-colors"
            >
              Zum Echtholz Bett
              <ArrowRight size={24} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
            <p className="font-mono text-sm text-gray-500 mt-3">Ab 1.699 €, gefertigt auf Bestellung in Dresden.</p>
          </div>
        </div>
      </div>
    );
}

/**
 * Die EU-Mitteilung gross, darunter Wort fuer Wort als Text: im Bild ist die Schrift auf dem Handy
 * klein, und ein Screenreader liest sie dort nicht. Der Wortlaut ist amtlich, nichts umformulieren.
 */
const GewaehrleistungPage = () => {
    const absatz = 'mb-4 text-gray-600';
    const liste = 'mb-4 pl-6 space-y-1 text-gray-600';
    return (
        <div className="pt-32 pb-24 px-6 bg-white min-h-screen">
            <div className="container mx-auto max-w-3xl">
                {/* Nicht sichtbar: dieselben Worte stehen direkt darunter gross im blauen Balken. */}
                <h1 className="sr-only">Gesetzliche Gewährleistung</h1>
                <div className="-mx-6 sm:mx-0"><EuMitteilung /></div>
                <section aria-labelledby="wortlaut" className="mt-12 pt-12 border-t border-gray-300 max-w-[58ch] text-lg leading-relaxed">
                    <h2 id="wortlaut" className="font-display text-xl font-bold uppercase tracking-wider text-black mb-6">Die Mitteilung als Text</h2>
                    <p className={absatz}><strong className="text-black">Mindestens zwei Jahre gesetzliche Gewährleistung der Vertragsmäßigkeit</strong> für Waren, die in der Europäischen Union verkauft werden.</p>
                    <p className={absatz}>Verbraucherinnen und Verbraucher können ihre Rechte im Rahmen des gesetzlichen Gewährleistungsrechts geltend machen, z.&nbsp;B. wenn die Waren</p>
                    <ul className={`${liste} list-disc`}>
                        <li>nicht der Beschreibung entsprechen,</li>
                        <li>nicht bestimmungsgemäß funktionieren.</li>
                    </ul>
                    <p className={absatz}><strong className="text-black">Verkäufer haften</strong> für jede Vertragswidrigkeit, die zum Zeitpunkt der Lieferung der Waren bestand und innerhalb des Zeitraums der gesetzlichen Gewährleistung erkennbar wird. Verkäufer müssen in solchen Fällen Folgendes anbieten:</p>
                    <ul className={`${liste} list-disc`}>
                        <li><strong className="text-black">kostenlose Nachbesserung</strong> oder <strong className="text-black">kostenlose Ersatzlieferung,</strong></li>
                        <li>in bestimmten Fällen eine <strong className="text-black">Preisminderung</strong> oder eine <strong className="text-black">vollständige Erstattung des Kaufpreises</strong>.</li>
                    </ul>
                    <p className={absatz}>In einigen Ländern gilt ein längerer Zeitraum für die gesetzliche Gewährleistung. Für gebrauchte Waren kann ein kürzerer Zeitraum gelten, jedoch nicht weniger als ein Jahr.</p>
                    <p className={absatz}>Für weitere Informationen zu Ihren Rechten in einem bestimmten Land scannen Sie den nachstehenden QR-Code oder fragen Sie den Verkäufer.</p>
                    <p className={absatz}>
                        <a href={EU_GARANTIEN} target="_blank" rel="noopener noreferrer" className={`inline-block py-1 break-words ${TEXTLINK_KLASSE}`}>europa.eu/youreurope/garantien<span className="sr-only"> (neuer Tab)</span></a>
                    </p>
                    <h3 className="font-display text-xl font-bold text-black mt-8 mb-4 text-balance">Was ist zu tun, wenn Sie vertragswidrige Waren erhalten?</h3>
                    <ol className={`${liste} list-decimal`}>
                        <li>Melden Sie dem Verkäufer das Problem so bald wie möglich.</li>
                        <li>Legen Sie einen Kaufnachweis vor, z.&nbsp;B. die Quittung, Rechnung oder einen Kontoauszug.</li>
                    </ol>
                    <p className={absatz}>Verkäufer und Hersteller können auch gewerbliche Garantien gewähren, die unabhängig von der gesetzlichen Gewährleistung gelten. Diese GARAN-Kennzeichnung zeigt beispielsweise, dass der Hersteller eine <strong className="text-black">gewerbliche Haltbarkeitsgarantie</strong> ohne zusätzliche Kosten gewährt, die die gesamte Ware abdeckt.</p>
                </section>
            </div>
        </div>
    );
};

const LegalPage = ({ type }: { type: keyof typeof LEGAL_TEXTS }) => {
    const data = LEGAL_TEXTS[type];
    return (
      <div className="pt-32 pb-20 px-6 bg-white min-h-screen">
        <div className="container mx-auto max-w-3xl">
          {/* 7.6vw: "Widerrufsbelehrung" passt damit ab 320 px in eine Zeile. Ab md wie zuvor. */}
          <h1 className="font-display text-[clamp(1.5rem,7.6vw,1.875rem)] leading-[1.05] sm:text-5xl md:text-6xl font-bold mb-12 uppercase text-balance break-words">{data.title}</h1>
          {type === 'withdrawal' && (
            <Link
              to={WIDERRUF_PFAD}
              className="inline-block mb-4 bg-black text-white border border-black px-8 py-5 font-display font-bold text-xl uppercase tracking-wide hover:bg-white hover:text-black transition-colors"
            >
              Vertrag widerrufen
            </Link>
          )}
          <div className="prose prose-lg font-sans leading-relaxed">
            {data.content.split('\n').map((line, i) => {
              if (line.trim().startsWith('**')) {
                return <h3 key={i} className="text-xl font-bold mt-8 mb-4 font-display text-black uppercase tracking-wider">{line.replace(/\*\*/g, '')}</h3>;
              }
              // Trim content to ensure empty lines are treated properly or text aligns correctly
              return <p key={i} className="mb-4 text-gray-600 font-normal"><TextMitLinks text={line.trim()} /></p>;
            })}
          </div>
        </div>
      </div>
    );
}

/**
 * Anliegen des Anfrageformulars. Dieselbe Liste fuehrt api/inquiry.ts, das einen
 * unbekannten Wert abweist — bewusst doppelt, weil die Serverless-Funktion keine
 * Frontend-Dateien importiert.
 */
const ANLIEGEN = [
    { id: 'frage', name: 'Frage zum Bett' },
    { id: 'muster', name: 'Holzmuster' },
    { id: 'sondermass', name: 'Sondermaß oder Sonderanfertigung' },
    { id: 'menge', name: 'Mehrere Betten' },
    { id: 'anderes', name: 'Etwas anderes' },
] as const;

// Gleiche Feldoptik wie im Checkout, damit beide Formulare dieselbe Sprache sprechen.
const FELD_KLASSE = 'w-full border-b border-black py-4 bg-transparent font-mono focus:outline-none placeholder-gray-500 focus:border-gray-800 transition-colors';
// Beschriftungen in der Form, die die Produktseite fuer "PREIS" und "Material" nutzt.
const BESCHRIFTUNG_KLASSE = 'block font-mono text-sm uppercase text-gray-500 mb-1';

const Anfrageformular = () => {
    const [anliegen, setAnliegen] = useState<string>('frage');
    const [holz, setHolz] = useState<string>('');
    const [sendet, setSendet] = useState(false);
    const [fertig, setFertig] = useState(false);
    const [fehler, setFehler] = useState<string | null>(null);
    const { search } = useLocation();

    // Ein Link kann Anliegen und Holzart mitgeben (?anliegen=muster&holz=eiche). Die
    // Produktseite haengt die Holzart an, die dort gerade gewaehlt war, damit niemand sie
    // zweimal angeben muss. Erst nach dem Laden setzen: das vorgerenderte HTML kennt die
    // Adresszeile nicht, ein anderer Startwert braeche die Hydrierung — genau das passiert
    // im Checkout mit ?holz= und ?breite= (React #418, siehe CLAUDE.md, Abschnitt
    // Fallstricke). Ein unbekannter Wert aus der Adresse wird verworfen.
    useEffect(() => {
        const p = new URLSearchParams(search);
        const wahl = p.get('anliegen');
        if (ANLIEGEN.some((a) => a.id === wahl)) setAnliegen(wahl!);
        const holzWahl = p.get('holz');
        if (BETT_HOLZARTEN.some((h) => h.id === holzWahl)) setHolz(holzWahl!);
    }, [search]);

    const senden = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setSendet(true);
        setFehler(null);
        try {
            const antwort = await fetch('/api/inquiry', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    anliegen: f.get('anliegen'),
                    holz: f.get('holz') || undefined,
                    name: f.get('name'),
                    email: f.get('email'),
                    phone: f.get('phone') || undefined,
                    company: f.get('company') || undefined,
                    quantity: f.get('quantity') ? Number(f.get('quantity')) : undefined,
                    street: f.get('street') || undefined,
                    houseNumber: f.get('houseNumber') || undefined,
                    postcode: f.get('postcode') || undefined,
                    city: f.get('city') || undefined,
                    message: f.get('message'),
                    website: f.get('website') || undefined,
                }),
            });
            if (!antwort.ok) throw new Error(String(antwort.status));
            setFertig(true);
        } catch {
            setFehler('Die Anfrage ging nicht raus.');
        } finally {
            setSendet(false);
        }
    };

    if (fertig) {
        return (
            <div role="status" className="border border-black p-8 md:p-12">
                <p className="font-display text-3xl md:text-4xl font-bold uppercase mb-4">Ihre Anfrage ist da.</p>
                <p className="font-sans text-lg text-gray-700 max-w-md text-pretty">
                    Wir melden uns innerhalb von zwei Werktagen bei Ihnen. Wenn es eilt, rufen Sie an:{' '}
                    <a href="tel:+4915122807682" className="border-b border-black hover:text-gray-600 transition-colors">+49 151 22807682</a>.
                </p>
            </div>
        );
    }

    return (
        <form onSubmit={senden} className="max-w-xl">
            {/* Honigtopf: ein Mensch sieht dieses Feld nie, ein Bot fuellt es aus. Nicht
                display:none — das ueberspringen Bots. Abseits des Bildschirms, ohne Tabstopp. */}
            <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
                <label htmlFor="website">Website</label>
                <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
            </div>

            <div className="mb-8">
                <label htmlFor="anliegen" className={BESCHRIFTUNG_KLASSE}>Worum geht es?</label>
                <select
                    id="anliegen"
                    name="anliegen"
                    required
                    value={anliegen}
                    onChange={(e) => setAnliegen(e.target.value)}
                    className={FELD_KLASSE}
                >
                    {ANLIEGEN.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
            </div>

            <div className="grid sm:grid-cols-2 gap-x-6 gap-y-8 mb-8">
                <div>
                    <label htmlFor="anfrage-name" className={BESCHRIFTUNG_KLASSE}>Name</label>
                    <input id="anfrage-name" name="name" type="text" required maxLength={120} autoComplete="name" className={FELD_KLASSE} />
                </div>
                <div>
                    <label htmlFor="anfrage-email" className={BESCHRIFTUNG_KLASSE}>E-Mail</label>
                    <input id="anfrage-email" name="email" type="email" required maxLength={180} autoComplete="email" className={FELD_KLASSE} />
                </div>
                <div>
                    <label htmlFor="anfrage-phone" className={BESCHRIFTUNG_KLASSE}>Telefon (optional)</label>
                    <input id="anfrage-phone" name="phone" type="tel" maxLength={40} autoComplete="tel" inputMode="tel" className={FELD_KLASSE} />
                </div>
                {anliegen === 'menge' && (
                    <div>
                        <label htmlFor="anfrage-quantity" className={BESCHRIFTUNG_KLASSE}>Wie viele Betten (optional)</label>
                        <input id="anfrage-quantity" name="quantity" type="number" min={1} max={1000} inputMode="numeric" className={FELD_KLASSE} />
                    </div>
                )}
                {anliegen === 'menge' && (
                    <div className="sm:col-span-2">
                        <label htmlFor="anfrage-company" className={BESCHRIFTUNG_KLASSE}>Firma oder Büro (optional)</label>
                        <input id="anfrage-company" name="company" type="text" maxLength={120} autoComplete="organization" className={FELD_KLASSE} />
                    </div>
                )}
            </div>

            {anliegen === 'muster' && (
                <>
                    {/* Der Vorbehalt steht hier und nicht erst in der Antwortmail: wer das
                        Formular ausfuellt, soll vorher wissen, dass Holz ausgehen kann. */}
                    <p className="font-mono text-sm text-gray-500 mb-8 text-pretty">
                        Das Muster ist kostenlos. Ist die Holzart gerade nicht vorrätig, melden wir uns.
                    </p>
                    {/* Die Holzart als eigenes Feld, nicht als Satz in der Nachricht: so steht sie
                        gleich im Betreff der Mail und niemand muss nachfragen. Leerer Startwert mit
                        required, damit eine Vorauswahl niemandem untergeschoben wird. */}
                    <div className="mb-8">
                        <label htmlFor="anfrage-holz" className={BESCHRIFTUNG_KLASSE}>Welche Holzart?</label>
                        <select
                            id="anfrage-holz"
                            name="holz"
                            required
                            value={holz}
                            onChange={(e) => setHolz(e.target.value)}
                            className={FELD_KLASSE}
                        >
                            <option value="" disabled>Bitte wählen</option>
                            {BETT_HOLZARTEN.map((h) => <option key={h.id} value={h.id}>{h.name}, {h.note}</option>)}
                        </select>
                    </div>
                    {/* Ohne Adresse kann niemand ein Muster verschicken, deshalb hier Pflicht.
                        Aufteilung und autoComplete wie im Checkout: address-line1/2, postal-code
                        und address-level2 sind die Werte, die Browser richtig einsetzen. */}
                    <div className="grid grid-cols-3 gap-x-6 gap-y-8 mb-8">
                        <div className="col-span-2">
                            <label htmlFor="anfrage-street" className={BESCHRIFTUNG_KLASSE}>Straße</label>
                            <input id="anfrage-street" name="street" type="text" required maxLength={120} autoComplete="address-line1" className={FELD_KLASSE} />
                        </div>
                        <div>
                            <label htmlFor="anfrage-housenumber" className={BESCHRIFTUNG_KLASSE}>Hausnr.</label>
                            <input id="anfrage-housenumber" name="houseNumber" type="text" required maxLength={20} autoComplete="address-line2" className={FELD_KLASSE} />
                        </div>
                        <div>
                            <label htmlFor="anfrage-postcode" className={BESCHRIFTUNG_KLASSE}>PLZ</label>
                            <input id="anfrage-postcode" name="postcode" type="text" required maxLength={12} autoComplete="postal-code" inputMode="numeric" className={FELD_KLASSE} />
                        </div>
                        <div className="col-span-2">
                            <label htmlFor="anfrage-city" className={BESCHRIFTUNG_KLASSE}>Ort</label>
                            <input id="anfrage-city" name="city" type="text" required maxLength={80} autoComplete="address-level2" className={FELD_KLASSE} />
                        </div>
                    </div>
                </>
            )}

            <div className="mb-8">
                <label htmlFor="anfrage-message" className={BESCHRIFTUNG_KLASSE}>
                    {anliegen === 'muster' ? 'Ihre Nachricht (optional)' : 'Ihre Nachricht'}
                </label>
                {/* Wer nur ein Muster will, hat mit Holzart und Adresse alles gesagt. Ein
                    Pflichttext von zehn Zeichen waere hier nur eine Huerde. */}
                <textarea
                    id="anfrage-message"
                    name="message"
                    required={anliegen !== 'muster'}
                    rows={6}
                    minLength={anliegen === 'muster' ? undefined : 10}
                    maxLength={4000}
                    className={`${FELD_KLASSE} resize-y`}
                />
            </div>

            {fehler && (
                <div role="alert" className="border border-black bg-white p-4 mb-8 font-mono text-sm">
                    {fehler} Bitte rufen Sie an:{' '}
                    <a href="tel:+4915122807682" className="border-b border-black">+49 151 22807682</a>{' '}
                    oder schreiben Sie an{' '}
                    <a href="mailto:architektundmeister@gmail.com" className="border-b border-black">architektundmeister@gmail.com</a>.
                </div>
            )}

            <motion.button
                whileTap={sendet ? undefined : { scale: 0.97 }}
                type="submit"
                disabled={sendet}
                className="w-full bg-black text-white border border-black py-5 font-display font-bold text-xl uppercase tracking-wide hover:bg-white hover:text-black transition-all duration-300 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {sendet ? 'Wird gesendet …' : 'Anfrage senden'}
            </motion.button>

            <p className="font-mono text-sm text-gray-500 mt-4 text-pretty">
                Ihre Angaben nutzen wir nur, um die Anfrage zu beantworten. Was damit geschieht, steht in der{' '}
                <Link to="/datenschutz" className="border-b border-gray-500 hover:text-am-black hover:border-am-black transition-colors">Datenschutzerklärung</Link>.
            </p>
        </form>
    );
};

type Widerruf = { bestellung: string, name: string, email: string };
type WiderrufEingang = Widerruf & { datum: string, uhrzeit: string, bestaetigt: boolean };

/** Derselbe Wortlaut steht in den Mails aus api/widerruf.ts. */
const WIDERRUF_ERKLAERUNG = 'Hiermit widerrufe ich den Vertrag über die folgende Bestellung:';

/**
 * Widerrufsfunktion nach § 356a BGB. Das Gesetz erlaubt genau diese drei Angaben und gibt die
 * Beschriftung der Schaltfläche vor. Kein Feld für den Grund ergänzen, keinen Zwischenschritt
 * einbauen: beides gilt als Hürde.
 */
const Widerrufsformular = ({ onEingang }: { onEingang: (eingang: WiderrufEingang) => void }) => {
    const [sendet, setSendet] = useState(false);
    const [offen, setOffen] = useState<Widerruf | null>(null);

    const senden = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const wert = (feld: string) => String(f.get(feld) ?? '').trim();
        const angaben: Widerruf = { bestellung: wert('bestellung'), name: wert('name'), email: wert('email') };
        setSendet(true);
        setOffen(null);
        try {
            const antwort = await fetch('/api/widerruf', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...angaben, falle: wert('feld-7') || undefined }),
            });
            if (!antwort.ok) throw new Error(String(antwort.status));
            const { datum, uhrzeit, bestaetigt } = await antwort.json();
            onEingang({ ...angaben, datum, uhrzeit, bestaetigt });
        } catch {
            setOffen(angaben);
            setSendet(false);
        }
    };

    // Kräftigere Linie im Fokus, ohne dass sich etwas verschiebt.
    const feld = `${FELD_KLASSE} focus:shadow-[inset_0_-1px_0_0_#111111]`;

    return (
        // method="post": drückt jemand auf den Knopf, bevor React bereit ist, landen Name und Mailadresse
        // sonst in der Adresszeile.
        <form onSubmit={senden} method="post" className="max-w-xl">
            {/* Honigtopf wie im Anfrageformular, aber mit einem Namen, den kein Browser von selbst
                ausfüllt: hier darf keine echte Erklärung hängen bleiben. */}
            <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
                <label htmlFor="feld-7">Bitte leer lassen</label>
                <input id="feld-7" name="feld-7" type="text" tabIndex={-1} autoComplete="off" />
            </div>

            <p className="font-sans text-lg text-gray-700 mb-8">{WIDERRUF_ERKLAERUNG}</p>

            <div className="space-y-8 mb-10">
                <div>
                    <label htmlFor="widerruf-bestellung" className={BESCHRIFTUNG_KLASSE}>Bestellnummer</label>
                    <input id="widerruf-bestellung" name="bestellung" type="text" required maxLength={300} autoComplete="off" aria-describedby="widerruf-bestellung-hilfe" className={feld} />
                    <p id="widerruf-bestellung-hilfe" className="font-sans text-base text-gray-600 mt-3 text-pretty">
                        Sie beginnt mit AM und steht in Ihrer Bestellbestätigung. Ohne Nummer genügen Produkt und Bestelldatum.
                    </p>
                </div>
                <div>
                    <label htmlFor="widerruf-name" className={BESCHRIFTUNG_KLASSE}>Name</label>
                    <input id="widerruf-name" name="name" type="text" required maxLength={120} autoComplete="name" className={feld} />
                </div>
                <div>
                    <label htmlFor="widerruf-email" className={BESCHRIFTUNG_KLASSE}>E-Mail für die Eingangsbestätigung</label>
                    <input id="widerruf-email" name="email" type="email" required maxLength={180} autoComplete="email" className={feld} />
                </div>
            </div>

            {offen && (
                <div role="alert" className="border border-black bg-white p-4 mb-8 font-sans text-base text-pretty">
                    Ihr Widerruf ist nicht bei uns angekommen. Bitte{' '}
                    {/* Die fertige Erklärung, damit eine Störung bei uns niemanden die Frist kostet. */}
                    <a
                        href={`mailto:architektundmeister@gmail.com?subject=${encodeURIComponent('Widerruf')}&body=${encodeURIComponent(`${WIDERRUF_ERKLAERUNG}\n${offen.bestellung}\n\nName: ${offen.name}\nE-Mail: ${offen.email}`)}`}
                        className={TEXTLINK_KLASSE}
                    >
                        schicken Sie ihn als E-Mail
                    </a>{' '}
                    an architektundmeister@gmail.com. Der Text ist schon fertig.
                </div>
            )}

            <motion.button
                whileTap={sendet ? undefined : { scale: 0.97 }}
                type="submit"
                disabled={sendet}
                className="w-full bg-black text-white border border-black py-5 font-display font-bold text-xl uppercase tracking-wide hover:bg-white hover:text-black transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {sendet ? 'Wird gesendet …' : 'Widerruf bestätigen'}
            </motion.button>

            <p className="font-sans text-base text-gray-600 mt-6 text-pretty">
                Fristen und Folgen stehen in der <Link to="/widerruf" className={TEXTLINK_KLASSE}>Widerrufsbelehrung</Link>,
                der Umgang mit Ihren Angaben in der <Link to="/datenschutz" className={TEXTLINK_KLASSE}>Datenschutzerklärung</Link>.
            </p>
        </form>
    );
};

const WiderrufBestaetigung = ({ eingang }: { eingang: WiderrufEingang }) => {
    const kasten = useRef<HTMLDivElement>(null);

    // Das Formular ist weg. Ohne neuen Fokus stünde die Tastatur im Nichts, und auf dem Handy läge
    // die Bestätigung oberhalb des Bildschirms.
    useEffect(() => {
        kasten.current?.focus({ preventScroll: true });
        window.scrollTo(0, 0);
    }, []);

    return (
        <div ref={kasten} role="status" tabIndex={-1} className="focus:outline-none">
            <p className="font-sans text-lg text-gray-700 text-pretty">
                Ihre Widerrufserklärung ist am {eingang.datum.replace('. ', '.\u00a0')} um {eingang.uhrzeit}&nbsp;Uhr bei uns eingegangen.{' '}
                {eingang.bestaetigt
                    ? <>Die Eingangsbestätigung haben wir an <span className="break-words">{eingang.email}</span> geschickt.</>
                    : 'Die Bestätigung per E-Mail ließ sich nicht verschicken, wir holen das nach. Bitte speichern Sie bis dahin diese Seite.'}
            </p>
            <div className="border border-black p-6 sm:p-10 mt-10">
                <p className="font-sans text-lg text-gray-700">{WIDERRUF_ERKLAERUNG}</p>
                <dl className="mt-6 space-y-4">
                    {[['Bestellung', eingang.bestellung], ['Name', eingang.name], ['E-Mail für die Eingangsbestätigung', eingang.email]].map(([name, angabe]) => (
                        <div key={name}>
                            <dt className={BESCHRIFTUNG_KLASSE}>{name}</dt>
                            <dd className="font-mono break-words">{angabe}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </div>
    );
};

const WiderrufPage = () => {
    const [eingang, setEingang] = useState<WiderrufEingang | null>(null);
    return (
        <div className="pt-32 pb-24 px-6 bg-white min-h-screen">
            <div className="container mx-auto max-w-3xl">
                {eingang
                    ? <SeitenKopf title="Widerruf eingegangen" />
                    : <SeitenKopf title="Vertrag widerrufen" lead="Einen Grund müssen Sie nicht nennen. Den Eingang bestätigen wir sofort per E-Mail." />}
                <div className="mt-12 pt-12 border-t border-gray-300">
                    {eingang ? <WiderrufBestaetigung eingang={eingang} /> : <Widerrufsformular onEingang={setEingang} />}
                </div>
            </div>
        </div>
    );
};

const Consultation = () => (
    <div className="min-h-screen bg-am-offwhite px-6 pt-32 pb-24">
        <div className="container mx-auto">
             <h1 className="font-display text-huge leading-none mb-12 font-bold">KONTAKT</h1>
             <div className="grid md:grid-cols-2 gap-12 border-t border-black pt-12">
                <div>
                    <p className="font-mono text-xl mb-8">
                        Besuchen Sie uns im Atelier oder vereinbaren Sie einen digitalen Termin.
                    </p>
                    <div className="font-display text-3xl space-y-2 font-bold">
                        <a href="tel:+4915122807682" className="block hover:text-gray-600 transition-colors">+49 151 22807682</a>
                        <a href="mailto:architektundmeister@gmail.com" className="block hover:text-gray-600 transition-colors">Mail senden</a>
                    </div>
                </div>
                <div className="aspect-video bg-gray-200 relative overflow-hidden">
                    <Picture
                        src="/images/echtholzbett_fichte_gemacht.jpg"
                        alt="Echtholz-Bett aus der Manufaktur Architekt & Meister in Dresden"
                        className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-1000"
                    />
                    <div className="absolute inset-0 border border-black/5 pointer-events-none"></div>
                </div>
             </div>
             <div className="border-t border-black mt-24 pt-12">
                <h2 className="font-display text-big font-bold leading-none uppercase mb-4">Anfrage</h2>
                <p className="font-sans text-lg text-gray-700 max-w-md mb-12 text-pretty">
                    Schreiben Sie uns, worum es geht. Wir antworten innerhalb von zwei Werktagen.
                </p>
                <Anfrageformular />
             </div>
        </div>
    </div>
);


const NotFound = () => (
    <div className="min-h-screen bg-am-offwhite flex flex-col justify-center px-6 pt-32 pb-20">
        <div className="container mx-auto max-w-3xl">
            <p className="font-mono text-sm uppercase tracking-widest text-gray-500 mb-4">Fehler 404</p>
            <h1 className="font-display text-big font-bold leading-none uppercase mb-8">Seite nicht gefunden</h1>
            <p className="font-sans text-lg text-gray-600 max-w-md mb-12">
                Unter dieser Adresse gibt es keine Seite.
            </p>
            <div className="flex flex-wrap gap-6 font-display text-xl font-bold uppercase">
                <Link to="/" className="border-b border-black pb-1 hover:text-gray-600 transition-colors">Zur Startseite</Link>
                <Link to="/shop" className="border-b border-black pb-1 hover:text-gray-600 transition-colors">Zur Kollektion</Link>
            </div>
        </div>
    </div>
);

// --- Main Wrapper for Routing Context ---

export const AppContent = () => {
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useSeo();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    // reducedMotion="user": Framer Motion wertet damit prefers-reduced-motion selbst aus und laesst
    // bei "Bewegung reduzieren" Bewegung und Groessenaenderung weg, waehrend Deckkraft und Farbe
    // weiter ueberblenden. Ohne diese Zeile ignoriert Framer Motion die Einstellung vollstaendig
    // (Standard ist "never"); die Regel in index.css greift nur fuer reine CSS-Uebergaenge.
    <MotionConfig reducedMotion="user">
    <div className="bg-am-offwhite min-h-screen selection:bg-am-black selection:text-white">
        <Header toggleMenu={() => setIsMenuOpen(!isMenuOpen)} closeMenu={() => setIsMenuOpen(false)} isMenuOpen={isMenuOpen} />
        <FullscreenMenu isOpen={isMenuOpen} close={() => setIsMenuOpen(false)} />
        
        <main>
            <AnimatePresence mode='wait'>
                <Routes location={location}>
                    <Route path="/" element={
                        <PageTransition>
                            <Hero />
                            <HorizontalPhilosophy />
                            <ProductList />
                            <Werkstatt />
                        </PageTransition>
                    } />
                    <Route path="/shop" element={<PageTransition><ProductList /></PageTransition>} />
                    <Route path="/product/:id" element={<PageTransition><ProductDetail /></PageTransition>} />
                    <Route path="/checkout" element={<PageTransition><Checkout /></PageTransition>} />
                    <Route path="/confirmation" element={<PageTransition><Confirmation /></PageTransition>} />
                    {/* /beratung und /kontakt zeigten dieselbe Seite: doppelter Inhalt, und im
                        Menue zwei Eintraege fuer denselben Ort. /kontakt ist jetzt die eine
                        Adresse. Die 301-Weiterleitung fuer Suchmaschinen steht in vercel.json;
                        diese hier faengt Aufrufe ab, die innerhalb der App entstehen. */}
                    <Route path="/beratung" element={<Navigate to="/kontakt" replace />} />
                    <Route path="/kontakt" element={<PageTransition><Consultation /></PageTransition>} />
                    
                    {/* Legal Routes */}
                    {/* Textseiten. Nur ueber das Menue erreichbar, aber vollwertige Routen:
                        vorgerendert, in der Sitemap und in llms.txt. */}
                    <Route path="/wissen/holzverbindungen" element={<PageTransition><WissenPage slug="holzverbindungen" /></PageTransition>} />
                    <Route path="/wissen/bett-ohne-kopfteil" element={<PageTransition><WissenPage slug="bett-ohne-kopfteil" /></PageTransition>} />
                    <Route path="/wissen/fichte-oder-eiche" element={<PageTransition><WissenPage slug="fichte-oder-eiche" /></PageTransition>} />
                    <Route path="/wissen/massivholz-aus-dresden" element={<PageTransition><WissenPage slug="massivholz-aus-dresden" /></PageTransition>} />
                    <Route path="/fakten" element={<PageTransition><FaktenPage /></PageTransition>} />
                    <Route path="/uebersicht" element={<PageTransition><UebersichtPage /></PageTransition>} />
                    <Route path="/impressum" element={<PageTransition><LegalPage type="imprint" /></PageTransition>} />
                    <Route path="/agb" element={<PageTransition><LegalPage type="terms" /></PageTransition>} />
                    <Route path="/datenschutz" element={<PageTransition><LegalPage type="privacy" /></PageTransition>} />
                    <Route path="/widerruf" element={<PageTransition><LegalPage type="withdrawal" /></PageTransition>} />
                    <Route path={WIDERRUF_PFAD} element={<PageTransition><WiderrufPage /></PageTransition>} />
                    <Route path={GEWAEHRLEISTUNG_PFAD} element={<PageTransition><GewaehrleistungPage /></PageTransition>} />
                    <Route path="/versand" element={<PageTransition><LegalPage type="shipping" /></PageTransition>} />

                    <Route path="*" element={<PageTransition><NotFound /></PageTransition>} />
                </Routes>
            </AnimatePresence>
        </main>

        <Footer />
    </div>
    </MotionConfig>
  );
};

const App: React.FC = () => {
  return (
    <BrowserRouter>
        <AppContent />
        {/* Besucherzaehlung. Steht bewusst hier und nicht in AppContent: AppContent rendert
            der Prerender (entry-server.tsx), und das vorgerenderte HTML soll sich nicht aendern.
            Analytics mountet nur im Browser und laedt /_vercel/insights/script.js von Vercel.

            Ohne Cookies, ohne Eintrag im Speicher des Geraets: Vercel bildet aus der Anfrage
            einen Hashwert, der nach einem Tag verfaellt. Deshalb braucht die Seite kein
            Einwilligungsbanner (Paragraph 25 TDDDG greift nur, wenn etwas auf dem Geraet
            abgelegt oder von dort gelesen wird).

            Der Bestelltrichter braucht keine Custom Events (die gibt es erst ab dem Pro-Tarif):
            /checkout und /confirmation sind eigene Routen, ihre Seitenaufrufe sind die beiden
            Stufen. Angefangen = Aufrufe von /checkout, abgeschlossen = Aufrufe von /confirmation
            (dorthin kommt man nur nach einer erfolgreichen Bestellung). */}
        <Analytics />
    </BrowserRouter>
  );
};

export default App;