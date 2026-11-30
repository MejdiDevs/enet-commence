import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { motion } from 'framer-motion';
import { Bot, User } from 'lucide-react';
import ChatEnrichmentCards from './ChatEnrichmentCards';

const MessageBubble = ({ message, cards = [] }) => {
    const isBot = message.role === 'assistant';

    return (
        <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, type: 'spring', bounce: 0.3 }}
            className={`message-bubble-wrapper ${isBot ? 'is-bot' : 'is-user'}`}
        >
            <div className={`message-bubble-container ${isBot ? 'is-bot' : 'is-user'}`}>
                {/* Avatar */}
                <div className="message-avatar-col">
                    {isBot ? (
                        <div className="message-avatar-bot" style={{ background: 'transparent', boxShadow: 'none', border: 'none', padding: 0, overflow: 'visible' }}>
                            <img src="/mass.png" alt="ENET'Commence" className="message-avatar-bot-img" style={{
                                backgroundColor: 'transparent',
                                filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.2))',
                                objectFit: 'contain'
                            }} onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.nextSibling.style.display = 'flex';
                            }} />
                            <div className="message-avatar-bot-fallback" style={{display: 'none'}}>
                                <Bot size={20} />
                            </div>
                        </div>
                    ) : (
                        <div className="message-avatar-user">
                            <User size={20} />
                        </div>
                    )}
                </div>

                {/* Content */}
                <div className="message-content-col">
                    <div className={`message-bubble ${isBot ? 'is-bot' : 'is-user'}`}>
                        <div className={`message-text ${isBot ? 'is-bot' : 'is-user'}`}>
                            {isBot && message.content === '' ? (
                                <div className="typing-indicator">
                                    <span></span>
                                    <span></span>
                                    <span></span>
                                </div>
                            ) : (
                                <ReactMarkdown 
                                    remarkPlugins={[remarkGfm]}
                                    components={{
                                        a: ({node, ...props}) => <a {...props} target="_blank" rel="noopener noreferrer" />,
                                    }}
                                >
                                    {message.content}
                                </ReactMarkdown>
                            )}
                        </div>
                    </div>

                    {/* Enrichment Cards (if any) */}
                    {isBot && cards.length > 0 && (
                        <ChatEnrichmentCards cards={cards} />
                    )}
                </div>
            </div>
        </motion.div>
    );
};

export default MessageBubble;
