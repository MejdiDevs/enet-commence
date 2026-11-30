import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
    ChevronRight, MapPin, Building2, FlaskConical, BookOpen,
    GraduationCap, Cpu, Globe, Lightbulb, Award, Users,
    Briefcase, Rocket, HandshakeIcon, Wifi, Landmark, PlusSquare,
    Home, Bus, Trophy, HeartPulse, ShoppingCart, Store, Printer, Dumbbell, ExternalLink, Sparkles
} from 'lucide-react';
import './GeneralInfo.css';
import ScrollStack, { ScrollStackItem } from '../ui/ScrollStack';
import { RESULT_SUMMARIES } from '../../quiz-content/result-summaries';

/* ─── Section IDs for the sticky nav ─── */
const NAV_SECTIONS = [
    { id: 'overview', label: 'Overview' },
    { id: 'infrastructure', label: 'Campus & Infrastructure' },
    { id: 'programs', label: 'Engineering Programs' },
    { id: 'departments', label: 'Departments' },
    { id: 'ecosystem', label: 'Innovation Ecosystem' },
    { id: 'around', label: 'Around Campus' },
    { id: 'why', label: 'Why ENET\'Com' },
];

const INFRA_LOCATIONS = [
    { src: 'https://i.ibb.co/3yCzXZpV/image-Photoroom-2-1.png', tag: 'Exterior', title: "Top View Of ENET'Com", desc: 'Welcome to ENET\'Com', aspect: '4/3' },
    { src: 'https://i.ibb.co/cSGdcFnG/National-School-of-Electronics-and-Telecoms-of-Sfax-Google-Maps.png', tag: 'Amphitheater', title: 'Lecture Hall', desc: 'Main amphitheater for key classes', aspect: '16/10' },
    { src: 'https://i.ibb.co/KcTq666n/IMG-4218.jpg', tag: 'Labs', title: 'Practical Labs', desc: '33 state-of-the-art laboratories', aspect: '3/2' },
    { src: 'https://i.ibb.co/5dJPvVh/IMG-9532.jpg', tag: 'Campus', title: 'Hallways', desc: 'Hallways Where Students Connect And Network', aspect: '16/9' },
];

/* ─── Reusable animation presets ─── */
const fadeUp = {
    hidden: { opacity: 0, y: 40 },
    show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } }
};

const fadeIn = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { duration: 0.6 } }
};

const staggerContainer = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.08 } }
};

const InfraCard = ({ loc, index }) => (
    <motion.div
        className="infra-bento-card group"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, delay: index * 0.1 }}
        style={{
            aspectRatio: loc.aspect,
            borderRadius: '24px',
            position: 'relative',
            overflow: 'hidden',
            backgroundColor: '#0a192f',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            cursor: 'pointer',
            width: '100%'
        }}
    >
        <div style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'translateZ(0)', WebkitMaskImage: '-webkit-radial-gradient(white, black)' }}>
            <img
                src={loc.src}
                alt={loc.title}
                style={{
                    position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 0,
                    transition: 'all 0.3s ease-out'
                }}
                className="infra-img"
            />
            <div className="infra-overlay" style={{
                position: 'absolute', inset: 0,
                background: 'linear-gradient(to top, rgba(0, 20, 40, 0.95), transparent, transparent)',
                zIndex: 0, pointerEvents: 'none',
                opacity: 0, transition: 'opacity 0.3s ease-out'
            }}></div>
            <div className="infra-text" style={{
                position: 'absolute', bottom: 0, left: 0, padding: '1.5rem', zIndex: 10,
                pointerEvents: 'none', display: 'flex', flexDirection: 'column', gap: '0.25rem', width: '100%', color: 'white',
                opacity: 0, transform: 'translateY(1rem)', transition: 'all 0.3s ease-out'
            }}>
                <div style={{ fontSize: '0.8125rem', letterSpacing: '0.1em', fontWeight: 300, opacity: 0.8, textTransform: 'uppercase' }}>{loc.tag}</div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0, color: 'white' }}>{loc.title}</h3>
                <p style={{ fontSize: '0.875rem', opacity: 0.8, fontWeight: 300, margin: 0 }}>{loc.desc}</p>
            </div>
        </div>
    </motion.div>
);

/* ─── Scroll-spy hook ─── */
function useScrollSpy(ids, containerRef) {
    const [active, setActive] = useState(ids[0]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        setActive(entry.target.id);
                    }
                });
            },
            { root: container, rootMargin: '-25% 0px -65% 0px', threshold: 0 }
        );

        ids.forEach(id => {
            const el = document.getElementById(id);
            if (el) observer.observe(el);
        });

        return () => observer.disconnect();
    }, [ids, containerRef]);

    return active;
}

const GeneralInfo = () => {
    const scrollRef = useRef(null);
    const activeSection = useScrollSpy(
        NAV_SECTIONS.map(s => s.id),
        scrollRef
    );

    const scrollTo = (id) => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    return (
        <div className="general-info-container chat-scrollbar" ref={scrollRef}>

            {/* ═══════════════════════════════════════
                1. HERO
            ═══════════════════════════════════════ */}
            <section className="gi-section gi-hero">
                <div className="gi-wrap gi-hero-inner" style={{ maxWidth: '1450px' }}>

                    {/* Left column — text */}
                    <motion.div
                        className="gi-hero-text"
                        initial={{ opacity: 0, x: -40 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.7, ease: 'easeOut' }}
                    >


                        <h1 className="gi-hero-title">
                            Inside ENET'Com :
                            <span>Your Complete Guide</span>
                        </h1>

                        <p className="gi-hero-intro">
                            Everything you need to know about the National School of Electronics
                            and Telecommunications of Sfax: campus, labs, departments, and life
                            around the Technopôle.
                        </p>

                        <div className="gi-hero-actions">
                            <Link to="/quiz" className="gi-hero-btn gi-hero-btn--primary">
                                <img src="/glass/rocket.png" alt="" className="gi-hero-btn-asset" />
                                Find Your Specialty
                            </Link>
                            <Link to="/chat" className="gi-hero-btn gi-hero-btn--secondary">
                                <img src="/glass/robot.png" alt="" className="gi-hero-btn-asset" />
                                Chat with AI Assistant
                            </Link>
                        </div>
                    </motion.div>

                    {/* Right column — hero image with floating stats */}
                    <motion.div
                        className="gi-hero-visual"
                        initial={{ opacity: 0, x: 40, scale: 0.97 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        transition={{ duration: 0.8, ease: 'easeOut', delay: 0.15 }}
                    >
                        <img src="/blobs/blob1.png" alt="" className="card-hover-blob blob-top-left" />
                        <img src="/blobs/blob3.png" alt="" className="card-hover-blob blob-top-right" />
                        <img src="/blobs/blob2.png" alt="" className="card-hover-blob blob-bottom-right" />
                        <div className="gi-hero-visual-clip">
                            <img
                                src="/general/campus.webp"
                                alt="Main building of the ENET'Com campus in Sfax"
                                loading="eager"
                                className="gi-hero-campus-img"
                            />
                        </div>
                        <div className="gi-hero-building-wrapper">
                            <img
                                src="/building.png"
                                alt=""
                                className="gi-hero-building-overflow"
                            />
                        </div>
                        <div className="gi-hero-overlay-stat">
                            <div className="gi-mini-stat">
                                <span className="gi-mini-stat__num">33</span>
                                <span className="gi-mini-stat__label">Labs</span>
                            </div>
                            <div className="gi-mini-stat">
                                <span className="gi-mini-stat__num">2002</span>
                                <span className="gi-mini-stat__label">Founded</span>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* ═══════════════════════════════════════
                SECTION NAV — sticky
            ═══════════════════════════════════════ */}
            <nav className="gi-section-nav" aria-label="Page sections">
                <div className="gi-wrap gi-nav-pills">
                    {NAV_SECTIONS.map(sec => (
                        <button
                            key={sec.id}
                            className={`gi-nav-pill${activeSection === sec.id ? ' is-active' : ''}`}
                            onClick={() => scrollTo(sec.id)}
                        >
                            {sec.label}
                        </button>
                    ))}
                </div>
            </nav>

            {/* ═══════════════════════════════════════
                2. AT A GLANCE
            ═══════════════════════════════════════ */}
            <section id="overview" className="gi-section gi-glance">
                <div className="gi-wrap">
                    <motion.div
                        className="gi-section-header"
                        variants={fadeUp}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: true, amount: 0.3 }}
                    >
                        <div className="gi-section-label">Overview</div>
                        <h2 className="gi-section-title">At a Glance</h2>
                    </motion.div>

                    <motion.div
                        className="gi-facts-grid"
                        variants={staggerContainer}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: true, amount: 0.2 }}
                    >
                        <motion.div variants={fadeUp} className="gi-fact-card">
                            <div className="gi-fact-card__label">Full name</div>
                            <div className="gi-fact-card__value">
                                National School of Electronics and Telecommunications of Sfax
                            </div>
                        </motion.div>
                        <motion.div variants={fadeUp} className="gi-fact-card">
                            <div className="gi-fact-card__label">Established</div>
                            <div className="gi-fact-card__value">2002</div>
                        </motion.div>
                        <motion.div variants={fadeUp} className="gi-fact-card">
                            <div className="gi-fact-card__label">Affiliation</div>
                            <div className="gi-fact-card__value">University of Sfax</div>
                        </motion.div>
                        <motion.div variants={fadeUp} className="gi-fact-card">
                            <div className="gi-fact-card__label">Supervision</div>
                            <div className="gi-fact-card__value">
                                Ministry of Higher Education and Scientific Research
                            </div>
                        </motion.div>
                    </motion.div>

                    {/* Map + context */}
                    <motion.div
                        className="gi-map-row"
                        variants={fadeUp}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: true, amount: 0.2 }}
                    >
                        <div className="gi-map-visual-wrapper" style={{ position: 'relative' }}>
                            <img src="/glass/pin.png" alt="" className="gi-map-floating-pin" />
                            <div className="gi-map-visual">
                                <iframe
                                    src="https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d125398.98411625194!2d10.7661638!3d34.8351792!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x1301d19d7d347b8b%3A0xca1fc87ce9d5f37b!2z2KfZhNmF2K_Ysdiz2Kkg2KfZhNmI2LfZhtmK2Kkg2YTZhNil2YTZg9iq2LHZiNmG2YrZgyDZiCDYp9mE2KfYqti12KfZhNin2Kog2KjYtdmB2KfZgtiz!5e0!3m2!1sar!2stn!4v1783849814343!5m2!1sar!2stn"
                                    allowFullScreen
                                    loading="lazy"
                                    referrerPolicy="strict-origin-when-cross-origin"
                                    title="ENET'Com location on Google Maps"
                                />
                            </div>
                        </div>
                        <div className="gi-map-context">
                            <div className="gi-section-label">Location</div>
                            <h3 className="gi-section-title">Strategically Located</h3>
                            <p>
                                Positioned inside the Technopôle de Sfax along Route de Tunis Km 11,
                                ENET'Com benefits from direct proximity to research centers, IT firms,
                                startup incubators, and the broader innovation ecosystem of Cité El Ons.
                            </p>
                            <a
                                href="https://maps.app.goo.gl/k448KhMEc32CFiPB8"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="gi-map-btn"
                            >
                                See More <ExternalLink size={16} />
                            </a>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* ═══════════════════════════════════════
                3. CAMPUS & INFRASTRUCTURE
            ═══════════════════════════════════════ */}
            <section id="infrastructure" className="gi-section gi-infra">
                <div className="gi-wrap" style={{ maxWidth: '1550px' }}>
                    <motion.div
                        className="gi-section-header"
                        variants={fadeUp}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: true, amount: 0.3 }}
                    >
                        <div className="gi-section-label">Facilities</div>
                        <h2 className="gi-section-title">Campus &amp; Academic Infrastructure</h2>
                        <p className="gi-section-subtitle">
                            Modern facilities across the campus supporting teaching, research, and student life.
                        </p>
                    </motion.div>

                    <div className="gi-infra-grid">
                        <motion.div
                            className="gi-infra-left"
                            variants={staggerContainer}
                            initial="hidden"
                            whileInView="show"
                            viewport={{ once: true, amount: 0.15 }}
                        >
                            <motion.p variants={fadeUp} className="gi-infra-summary">
                                The campus spans a modern, purpose-built complex designed
                                to support teaching, research, and student life across
                                all engineering disciplines.
                            </motion.p>

                            <motion.ul variants={staggerContainer} className="gi-infra-bullets">
                                {[
                                    'Large amphitheater for lectures and events',
                                    '33 practical laboratories',
                                    'Library and dedicated reading room',
                                    'Project and thesis rooms',
                                    'Green spaces, cafeteria, and sociocultural room'
                                ].map((item, i) => (
                                    <motion.li key={i} variants={fadeUp}>{item}</motion.li>
                                ))}
                            </motion.ul>
                        </motion.div>

                        <div className="gi-infra-bento-container" style={{ position: 'relative', width: '100%', marginLeft: 'auto', marginTop: '-3rem' }}>
                            <style>{`
                                .infra-bento-card .infra-img {
                                    transform: scale(1);
                                }
                                .infra-bento-card:hover .infra-img {
                                    transform: scale(1.05);
                                    opacity: 0.6;
                                }
                                .infra-bento-card .infra-overlay {
                                    opacity: 0 !important;
                                }
                                .infra-bento-card:hover .infra-overlay {
                                    opacity: 1 !important;
                                }
                                .infra-bento-card .infra-text {
                                    opacity: 0 !important;
                                    transform: translateY(1rem) !important;
                                }
                                .infra-bento-card:hover .infra-text {
                                    opacity: 1 !important;
                                    transform: translateY(0) !important;
                                }
                                
                                .gi-infra-bento-mobile { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; width: 100%; }
                                .gi-infra-bento-desktop { display: none; }
                                
                                @media (min-width: 768px) {
                                    .gi-infra-bento-mobile { display: none; }
                                    .gi-infra-bento-desktop { display: flex; gap: 1.5rem; }
                                    .gi-infra-bento-col { display: flex; flex-direction: column; width: 50%; gap: 1.5rem; }
                                    .gi-infra-bento-col:first-child { padding-top: 4rem; }
                                    .gi-infra-bento-col:last-child { padding-bottom: 4rem; }
                                }
                            `}</style>

                            {/* Mobile View */}
                            <div className="gi-infra-bento-mobile">
                                <div style={{ gridColumn: 'span 2' }}>
                                    <InfraCard loc={INFRA_LOCATIONS[0]} index={0} />
                                </div>
                                <div style={{ gridColumn: 'span 1' }}>
                                    <InfraCard loc={INFRA_LOCATIONS[1]} index={1} />
                                </div>
                                <div style={{ gridColumn: 'span 1' }}>
                                    <InfraCard loc={INFRA_LOCATIONS[2]} index={2} />
                                </div>
                            </div>

                            {/* Desktop View */}
                            <div className="gi-infra-bento-desktop">
                                <div className="gi-infra-bento-col">
                                    {INFRA_LOCATIONS.slice(0, 2).map((loc, i) => (
                                        <InfraCard key={i} loc={loc} index={i} />
                                    ))}
                                </div>
                                <div className="gi-infra-bento-col">
                                    {INFRA_LOCATIONS.slice(2, 4).map((loc, i) => (
                                        <InfraCard key={i + 2} loc={loc} index={i + 2} />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ═══════════════════════════════════════
                4. ENGINEERING PROGRAMS
            ═══════════════════════════════════════ */}
            <section id="programs" className="gi-section gi-programs" style={{ padding: '0 0 4rem 0' }}>
                <div className="gi-wrap" style={{ paddingTop: '5rem', paddingBottom: '0' }}>
                    <motion.div
                        className="gi-section-header"
                        variants={fadeUp}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: true, amount: 0.3 }}
                    >
                        <div className="gi-section-label">Academics</div>
                        <h2 className="gi-section-title">Engineering Programs</h2>
                        <p className="gi-section-subtitle">
                            Four specialized pathways designed to build the next generation of innovators and tech leaders.
                        </p>
                    </motion.div>
                </div>

                <div style={{ width: '100%', maxWidth: '1000px', margin: '0 auto', padding: '0 1.5rem' }}>
                    <ScrollStack
                        useWindowScroll={true}
                        customScrollerSelector=".general-info-container"
                        itemDistance={40}
                        itemStackDistance={30}
                        stackPosition="25%"
                        scaleEndPosition="10%"
                        baseScale={0.9}
                        blurAmount={1.5}
                    >
                        {Object.entries(RESULT_SUMMARIES).map(([id, prog], i) => (
                            <ScrollStackItem key={id} itemClassName={`gi-program-stack-card program-${id}`}>
                                <div className="gi-program-card-inner">
                                    <h3 className="gi-program-card-title">{prog.name}</h3>
                                    <p className="gi-program-card-desc">{prog.summary}</p>
                                    <div className="gi-program-card-specs">
                                        <h4 className="gi-program-specs-title">3rd Year Specializations</h4>
                                        <div className="gi-chips" style={{ marginTop: '0.75rem' }}>
                                            {prog.specializations.map((spec, j) => (
                                                <span key={j} className="gi-chip">{spec}</span>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Decorative glass elements */}
                                    <div className="gi-program-card-glass1"></div>
                                    <div className="gi-program-card-glass2"></div>
                                </div>
                            </ScrollStackItem>
                        ))}
                    </ScrollStack>
                </div>
            </section>

            {/* ═══════════════════════════════════════
                5. RESEARCH LABORATORIES
            ═══════════════════════════════════════ */}
            <section id="research" className="gi-section gi-research">
                <div className="gi-wrap" style={{ maxWidth: '1300px' }}>
                    <motion.div
                        className="gi-section-header"
                        variants={fadeUp}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: true, amount: 0.3 }}
                    >
                        <div className="gi-section-label">Research</div>
                        <h2 className="gi-section-title">Research Laboratories</h2>
                        <p className="gi-section-subtitle">
                            ENET'Com hosts three main research structures driving innovation
                            across electronics, telecommunications, and signal processing.
                        </p>
                    </motion.div>

                    <motion.div
                        className="gi-labs-grid"
                        variants={staggerContainer}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: true, amount: 0.15 }}
                    >
                        {/* ESSE */}
                        <motion.article variants={fadeUp} className="gi-lab-card">
                            <div className="gi-lab-head">
                                <span className="gi-lab-acronym">ESSE</span>
                                <span className="gi-lab-name">
                                    Advanced Electronic Systems and Sustainable Energy Laboratory
                                </span>
                            </div>
                            <div className="gi-chips">
                                {['Analog & RF electronics', 'Embedded systems', 'Renewable energy',
                                    'Electric vehicles', 'Smart transportation', 'e-Health',
                                    'Precision agriculture', 'Energy management'].map(t => (
                                        <span key={t} className="gi-chip">{t}</span>
                                    ))}
                            </div>
                        </motion.article>

                        {/* NTS'Com */}
                        <motion.article variants={fadeUp} className="gi-lab-card">
                            <div className="gi-lab-head">
                                <span className="gi-lab-acronym">NTS'Com</span>
                                <span className="gi-lab-name">
                                    New Telecommunication Technologies and Systems Laboratory
                                </span>
                            </div>
                            <div className="gi-chips">
                                {['Telecommunications', '5G / 6G', 'IoT', 'Artificial Intelligence',
                                    'Machine Learning', 'Cloud Computing', 'Big Data', 'Blockchain',
                                    'Wireless networks'].map(t => (
                                        <span key={t} className="gi-chip">{t}</span>
                                    ))}
                            </div>
                        </motion.article>

                        {/* ATISP */}
                        <motion.article variants={fadeUp} className="gi-lab-card">
                            <div className="gi-lab-head">
                                <span className="gi-lab-acronym">ATISP</span>
                                <span className="gi-lab-name">
                                    Advanced Technologies for Image and Signal Processing Research Unit
                                </span>
                            </div>
                            <div className="gi-chips">
                                {['Image processing', 'Signal processing', 'AI',
                                    'Computer vision', 'Biomedical signal analysis',
                                    'Pattern recognition'].map(t => (
                                        <span key={t} className="gi-chip">{t}</span>
                                    ))}
                            </div>
                        </motion.article>
                    </motion.div>
                </div>
            </section>

            {/* ═══════════════════════════════════════
                5. ENGINEERING DEPARTMENTS — dark band
            ═══════════════════════════════════════ */}
            <section id="departments" className="gi-section gi-departments">
                <div className="gi-wrap">
                    <motion.div
                        className="gi-section-header"
                        variants={fadeUp}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: true, amount: 0.3 }}
                    >
                        <div className="gi-section-label">Academics</div>
                        <h2 className="gi-section-title">Engineering Departments</h2>
                    </motion.div>

                    <motion.div
                        className="gi-depts-grid"
                        variants={staggerContainer}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: true, amount: 0.2 }}
                    >
                        {[
                            { num: '01', name: 'Telecommunications', link: 'https://enetcom.rnu.tn/en/the-school/departments/telecommunications' },
                            { num: '02', name: 'Electronics', link: 'https://enetcom.rnu.tn/en/the-school/departments/electronics' },
                            { num: '03', name: 'Industrial Computer Engineering', link: 'https://enetcom.rnu.tn/en/the-school/departments/industrial-computer-science' },
                            { num: '04', name: 'Mathematics and Decision Informatics', link: 'https://enetcom.rnu.tn/en/the-school/departments/decisional-mathematics-and-it' },
                        ].map(dept => (
                            <motion.div key={dept.num} variants={fadeUp} className="gi-dept-card">
                                <div className="gi-dept-card-content">
                                    <span className="gi-dept-num">{dept.num}</span>
                                    <span className="gi-dept-name">{dept.name}</span>
                                </div>
                                <a href={dept.link} target="_blank" rel="noopener noreferrer" className="gi-dept-link">
                                    See More <ChevronRight size={16} />
                                </a>
                            </motion.div>
                        ))}
                    </motion.div>
                </div>
            </section>

            {/* ═══════════════════════════════════════
                6. INNOVATION & ENTREPRENEURSHIP
            ═══════════════════════════════════════ */}
            <section id="ecosystem" className="gi-section gi-innovation">
                <div className="gi-wrap">
                    <motion.div
                        className="gi-section-header"
                        variants={fadeUp}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: true, amount: 0.3 }}
                    >
                        <div className="gi-section-label">Ecosystem</div>
                        <h2 className="gi-section-title">Innovation &amp; Entrepreneurship</h2>
                        <p className="gi-section-subtitle">
                            Students benefit from a rich ecosystem connecting academics,
                            industry, and global networks.
                        </p>
                    </motion.div>

                    <motion.div
                        className="gi-innovation-grid"
                        variants={staggerContainer}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: true, amount: 0.15 }}
                    >
                        {[
                            { icon: Award, text: '4C Center (career & certifications)' },
                            { icon: Briefcase, text: 'Industry-sponsored internships' },
                            { icon: Rocket, text: 'End-of-study industrial projects (PFE)' },
                            { icon: Globe, text: 'International mobility opportunities' },
                            { icon: HandshakeIcon, text: 'Partnerships with national and international companies' },
                            { icon: Lightbulb, text: 'Innovation and entrepreneurship programs' },
                            { icon: Wifi, text: 'IEEE Student Branch and technical chapters (EMBS, CS, RAS, WIE…)' },
                        ].map((item, i) => (
                            <motion.div key={i} variants={fadeUp} className="gi-innovation-item" style={{ position: 'relative' }}>
                                <img src={`/blobs/blob${(i % 3) + 1}.png`} alt="" className={`card-hover-blob ${i % 2 === 0 ? 'blob-bottom-right' : 'blob-bottom-left'}`} />
                                <div className="gi-innovation-icon" style={{ position: 'relative', zIndex: 1, transition: 'transform 0.3s' }}>
                                    <item.icon size={20} />
                                </div>
                                <span style={{ position: 'relative', zIndex: 1 }}>{item.text}</span>
                            </motion.div>
                        ))}
                    </motion.div>
                </div>
            </section>

            {/* ═══════════════════════════════════════
                7. AROUND CAMPUS
            ═══════════════════════════════════════ */}
            <section id="around" className="gi-section gi-around">
                <div className="gi-wrap">
                    <motion.div
                        className="gi-section-header"
                        variants={fadeUp}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: true, amount: 0.3 }}
                    >
                        <div className="gi-section-label">Neighbourhood</div>
                        <h2 className="gi-section-title">Around Campus</h2>
                        <p className="gi-section-subtitle">
                            Located inside Technopôle de Sfax, students have direct access to
                            tech companies, engineering firms, ICT startups, incubators, and
                            research collaborations.
                        </p>
                    </motion.div>

                    <motion.div
                        className="gi-places-grid"
                        variants={staggerContainer}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: true, amount: 0.1 }}
                    >
                        {/* Mall of Sfax — featured / large */}
                        <motion.article variants={fadeUp} className="gi-place-card gi-place-card--featured">
                            <img src="/blobs/blob1.png" alt="" className="card-hover-blob blob-top-left" />
                            <img src="/blobs/blob3.png" alt="" className="card-hover-blob blob-top-right" />
                            <img src="/blobs/blob2.png" alt="" className="card-hover-blob blob-bottom-right" />
                            <img
                                className="gi-place-img"
                                src="https://www.leconomistemaghrebin.com/wp-content/uploads/2023/10/IMG-20231024-WA0007-1.jpg"
                                alt="Mall of Sfax exterior"
                                loading="lazy"
                            />
                            <div className="gi-place-body">
                                <div className="gi-place-title">Mall of Sfax</div>
                                <div className="gi-place-desc">
                                    130+ shops, hypermarket, food court and leisure zones on the main
                                    road — free wifi, parking, post office and banks.
                                </div>
                            </div>
                        </motion.article>

                        {/* Technopôle */}
                        <motion.article variants={fadeUp} className="gi-place-card">
                            <img src="/blobs/blob1.png" alt="" className="card-hover-blob blob-top-left" />
                            <img src="/blobs/blob3.png" alt="" className="card-hover-blob blob-top-right" />
                            <img src="/blobs/blob2.png" alt="" className="card-hover-blob blob-bottom-right" />
                            <img
                                className="gi-place-img"
                                src="https://i.ibb.co/n8LNWNp1/unnamed.jpg"
                                alt="Digital Research Center of Sfax"
                                loading="lazy"
                            />
                            <div className="gi-place-body">
                                <div className="gi-place-title">Digital Research Center</div>
                                <div className="gi-place-desc">
                                    Research centers in computing, multimedia and digital processing.
                                </div>
                            </div>
                        </motion.article>

                        {/* Iyed Collab */}
                        <motion.article variants={fadeUp} className="gi-place-card">
                            <img src="/blobs/blob1.png" alt="" className="card-hover-blob blob-top-left" />
                            <img src="/blobs/blob3.png" alt="" className="card-hover-blob blob-top-right" />
                            <img src="/blobs/blob2.png" alt="" className="card-hover-blob blob-bottom-right" />
                            <img
                                className="gi-place-img"
                                src="https://i.ibb.co/DgDRBr1m/Gemini-Generated-Image-ggqy05ggqy05ggqy-1-1.png"
                                alt="Iyed Collab"
                                loading="lazy"
                            />
                            <div className="gi-place-body">
                                <div className="gi-place-title">Iyed Collab</div>
                                <div className="gi-place-desc">
                                    A young coworking and community hub behind the Mall of Sfax,
                                    part of the technopole's entrepreneurial ecosystem.
                                </div>
                            </div>
                        </motion.article>

                        {/* Djagora Fablab */}
                        <motion.article variants={fadeUp} className="gi-place-card">
                            <img src="/blobs/blob1.png" alt="" className="card-hover-blob blob-top-left" />
                            <img src="/blobs/blob3.png" alt="" className="card-hover-blob blob-top-right" />
                            <img src="/blobs/blob2.png" alt="" className="card-hover-blob blob-bottom-right" />
                            <img
                                className="gi-place-img"
                                src="https://i.ibb.co/TqdSDtG5/Gemini-Generated-Image-kx5he0kx5he0kx5h.png"
                                alt="Djagora Fablab"
                                loading="lazy"
                            />
                            <div className="gi-place-body">
                                <div className="gi-place-title">Djagora Fablab</div>
                                <div className="gi-place-desc">
                                    A digital fabrication workshop in the Entrepreneurship Village
                                    (Sakiet Ezzit), supporting startups, training and prototyping since 2019.
                                </div>
                            </div>
                        </motion.article>

                        {/* Cafés & Restaurants */}
                        <motion.article variants={fadeUp} className="gi-place-card">
                            <img src="/blobs/blob1.png" alt="" className="card-hover-blob blob-top-left" />
                            <img src="/blobs/blob3.png" alt="" className="card-hover-blob blob-top-right" />
                            <img src="/blobs/blob2.png" alt="" className="card-hover-blob blob-bottom-right" />
                            <img
                                className="gi-place-img"
                                src="/general/cafe.webp"
                                alt="The Dineway restaurant storefront on Route de Tunis"
                                loading="lazy"
                            />
                            <div className="gi-place-body">
                                <div className="gi-place-title">Cafés &amp; Restaurants</div>
                                <div className="gi-place-desc">
                                    Rachfa Coffee near Cité El Ons and The Dineway on Route de
                                    Tunis Km 10, among many others.
                                </div>
                            </div>
                        </motion.article>
                    </motion.div>

                    {/* Essentials ribbon */}
                    <motion.div
                        className="gi-essentials-bar"
                        variants={fadeUp}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: true, amount: 0.3 }}
                    >
                        <h3 className="gi-essentials-title">Everyday essentials nearby</h3>
                        <div className="gi-essentials-chips">
                            {[
                                { text: 'Banks & ATMs', Icon: Landmark },
                                { text: 'Pharmacies', Icon: PlusSquare },
                                { text: 'Student housing', Icon: Home },
                                { text: 'Public transportation', Icon: Bus },
                                { text: 'Sports facilities', Icon: Trophy },
                                { text: 'Medical services', Icon: HeartPulse },
                                { text: 'Shopping & convenience stores', Icon: ShoppingCart },
                                { text: 'Supermarkets', Icon: Store },
                                { text: 'Print & Copy shops', Icon: Printer },
                                { text: 'Gym & Fitness', Icon: Dumbbell }
                            ].map((e, i) => (
                                <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                    <e.Icon size={14} />
                                    {e.text}
                                </span>
                            ))}
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* ═══════════════════════════════════════
                8. WHY ENET'COM
            ═══════════════════════════════════════ */}
            <section id="why" className="gi-section gi-why">
                <div className="gi-wrap">
                    <motion.div
                        className="gi-section-header"
                        variants={fadeUp}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: true, amount: 0.3 }}
                    >
                        <div className="gi-section-label">Differentiators</div>
                        <h2 className="gi-section-title">Why ENET'Com Stands Out</h2>
                    </motion.div>

                    <motion.div
                        className="gi-reasons-list"
                        variants={staggerContainer}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: true, amount: 0.15 }}
                    >
                        {[
                            'Specialized engineering education in electronics, telecommunications, industrial computing, and data engineering.',
                            'Strong research activity with specialized laboratories.',
                            'Modern teaching and laboratory infrastructure.',
                            'Strategic location within the Sfax Technopole innovation ecosystem.',
                            'Active collaboration with industry and international partners.',
                            'Dynamic student life supported by clubs, competitions, and organizations such as IEEE.',
                        ].map((reason, i) => (
                            <motion.div key={i} variants={fadeUp} className="gi-reason">
                                <span className="gi-reason__num">{i + 1}</span>
                                <span className="gi-reason__text">{reason}</span>
                            </motion.div>
                        ))}
                    </motion.div>
                </div>
            </section>



            {/* ═══════════════════════════════════════
                10. FOOTER
            ═══════════════════════════════════════ */}
            <footer className="app-footer" style={{ marginTop: 'auto', paddingBottom: '2rem' }}>
                <p className="app-footer-text">
                    Made By <a href="https://www.Mejdi.Ch" target="_blank" rel="noopener noreferrer" className="app-footer-link color-blue">Mejdi Chennoufi</a>, member of the <a href="https://enetcom.ieee.tn/" target="_blank" rel="noopener noreferrer" className="app-footer-link color-orange">IEEE ENET'Com Student Branch</a>
                </p>
            </footer>

        </div>
    );
};

export default GeneralInfo;
