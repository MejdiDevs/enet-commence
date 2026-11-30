import React from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, FileText } from 'lucide-react';

const ChatEnrichmentCards = ({ cards, onCardClick }) => {
    if (!cards || cards.length === 0) return null;

    const renderCards = [];
    const seenNames = new Set();

    for (const card of cards) {
        const cardName = card.name || card.title;
        if (!card || !cardName) continue;

        const nameLower = cardName.toLowerCase().replace(/\s+/g, ' ').trim();
        if (seenNames.has(nameLower)) continue;

        seenNames.add(nameLower);
        renderCards.push(card);
    }

    if (renderCards.length === 0) return null;

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="enrichment-cards-container"
        >
            <div className="enrichment-cards-grid">
                {renderCards.map((card, idx) => (
                    <motion.div
                        key={`${card.name || card.title}-${idx}`}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.3, delay: 0.1 * idx + 0.3 }}
                        className="enrichment-card-wrapper"
                    >
                        <CardRenderer card={card} onCardClick={onCardClick} />
                    </motion.div>
                ))}
            </div>
        </motion.div>
    );
};

const CardRenderer = ({ card, onCardClick }) => {
    const isLink = !!card.url;
    const Wrapper = isLink ? 'a' : 'button';
    const props = isLink 
        ? { href: card.url, target: "_blank", rel: "noopener noreferrer", className: "enrichment-card-link" }
        : { type: "button", onClick: () => onCardClick && onCardClick(card), className: "enrichment-card-link" };

    return (
        <Wrapper {...props}>
            <div className="enrichment-card">
                <img src="/blobs/blob1.png" alt="" className="card-hover-blob blob-top-left" />
                <img src="/blobs/blob3.png" alt="" className="card-hover-blob blob-top-right" />
                <img src="/blobs/blob2.png" alt="" className="card-hover-blob blob-bottom-right" />
                <div className="enrichment-card-icon-container">
                    <img src={card.isLocation ? "/glass/pin.png" : (card.icon ? card.icon : "/glass/folder.png")} alt="Resource" className={`enrichment-card-icon ${card.isPerson ? 'enrichment-card-icon-person' : ''}`} onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                    }} />
                    <div className="enrichment-card-icon-fallback" style={{display: 'none'}}>
                        <FileText size={32} />
                    </div>
                </div>
                <h4 className="enrichment-card-title">
                    {card.name || card.title}
                </h4>
                <span className="enrichment-card-badge">
                    {card.role ? card.role : (card.isLocation ? 'Location' : (card.isPerson ? 'Developer' : 'Source'))}
                </span>
            </div>
        </Wrapper>
    );
};

export default ChatEnrichmentCards;
