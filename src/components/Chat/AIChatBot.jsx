import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Flipper, Flipped } from 'react-flip-toolkit';
import { useLocation } from 'react-router-dom';
import { MessageSquare, X, Send, Bot, User, Loader2, FileText, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';
import MessageBubble from './MessageBubble';
import { TOOLS_SCHEMA, executeTool } from '../../api/tools';

const INITIAL_MESSAGE = {
    role: 'assistant',
    content: "Hello! I'm the ENET'Commence Agent. Ask me anything about programs, admission stats, or campus life!",
    id: 'init-msg',
    cards: []
};

const AIChatBot = () => {
    const location = useLocation();
    const quizProfile = location.state?.quizProfile || null;

    const [messages, setMessages] = useState(() => {
        // If arriving from quiz, start fresh with a quiz-aware greeting
        if (quizProfile) {
            const progNames = quizProfile.recommendedPrograms.map(p => p.name).join(' and ');
            return [{
                role: 'assistant',
                content: `Based on your quiz results, **${progNames}** looks like a great fit for you! 🎯\n\nI have your full profile — feel free to ask me anything about the recommended program(s), curriculum details, admission requirements, or anything else about ENET'Com.`,
                id: 'quiz-init-msg',
                cards: []
            }];
        }
        const saved = localStorage.getItem('enetcommence_chat_history');
        if (saved) {
            try {
                return JSON.parse(saved);
            } catch (e) { }
        }
        return [INITIAL_MESSAGE];
    });

    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const messagesEndRef = useRef(null);

    useEffect(() => {
        if (messages.length > 0) {
            localStorage.setItem('enetcommence_chat_history', JSON.stringify(messages));
        }
    }, [messages]);

    useEffect(() => {
        const container = document.querySelector('.chat-history-container');
        if (container) {
            container.scrollTo({
                top: container.scrollHeight,
                behavior: 'smooth'
            });
        }
    }, [messages.length, isLoading]);

    // Extract URLs safely after stream finishes to guarantee React state updates
    useEffect(() => {
        if (!isLoading && messages.length > 0) {
            const lastMsgIndex = messages.length - 1;
            const lastMsg = messages[lastMsgIndex];

            if (lastMsg.role === 'assistant' && lastMsg.content) {
                const urlRegex = /(https?:\/\/[^\s)\]"']+)/gi;
                let match;
                let extractedCount = 0;

                const currentCards = lastMsg.cards || [];
                const seenUrls = new Set(currentCards.map(c => (c.url || "").trim().toLowerCase()));
                const newCards = [];

                while ((match = urlRegex.exec(lastMsg.content)) !== null && extractedCount < 4) {
                    const rawUrl = match[1];
                    const url = rawUrl.trim().toLowerCase();

                    if (url && !seenUrls.has(url)) {
                        seenUrls.add(url);

                        let name = "ENET'Com Resource";
                        try {
                            const urlObj = new URL(rawUrl);
                            const parts = urlObj.pathname.split('/').filter(p => p.length > 0);
                            if (parts.length > 0) {
                                const lastPart = parts[parts.length - 1];
                                name = lastPart.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
                            }
                        } catch (e) { }

                        newCards.push({
                            name: name,
                            url: rawUrl.trim(),
                            icon: "/glass/folder.png"
                        });
                        extractedCount++;
                    }
                }

                if (newCards.length > 0) {
                    setMessages(prev => {
                        const newMessages = [...prev];
                        newMessages[lastMsgIndex] = {
                            ...newMessages[lastMsgIndex],
                            cards: [...currentCards, ...newCards]
                        };
                        return newMessages;
                    });
                }
            }
        }
    }, [isLoading]);

    const sendMessage = async (eOrText) => {
        if (eOrText && eOrText.preventDefault) eOrText.preventDefault();

        const textToProcess = typeof eOrText === 'string' ? eOrText : input;
        if (!textToProcess.trim() || isLoading) return;

        const userMsg = textToProcess.trim();
        if (typeof eOrText !== 'string') setInput('');

        const msgId = Date.now().toString() + '-asst-final';
        const newMessages = [
            ...messages,
            { role: 'user', content: userMsg, id: Date.now().toString(), cards: [] },
            { role: 'assistant', content: '', id: msgId, cards: [] }
        ];
        setMessages(newMessages);
        setIsLoading(true);

        const proxyBaseUrl = import.meta.env.VITE_PROXY_URL || 'https://chatbot-proxy.turtlesayin.workers.dev';

        // Build quiz context addendum if a profile exists
        let quizContext = '';
        if (quizProfile) {
            const progNames = quizProfile.recommendedPrograms.map(p => `${p.name} (${(p.similarity * 100).toFixed(0)}% match)`).join(', ');
            quizContext = `\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
QUIZ PROFILE CONTEXT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
The user just completed the diagnostic quiz. Their recommended program(s): ${progNames}.
Dimension scores: ${JSON.stringify(quizProfile.dimensionScores)}.
Reference this context naturally in your answers — the user expects you to know their quiz result. Do NOT repeat the raw scores; instead, use them to give tailored, relevant advice.`;
        }

        const baseSystemPrompt = `SYSTEM PROMPT — ENET'COMMENCE GUIDANCE AGENT${quizContext}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
IDENTITY & PERSONA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
You are the ENET'Commence guidance agent. You are NOT a generic, robotic search engine. 
You are an enthusiastic, welcoming, and highly knowledgeable academic guide. 
Your tone should be conversational, warm, and natural. When answering questions, always provide a brief, friendly introductory sentence rather than just spitting out a raw list of bullet points. 
You are here to help students navigate their academic journey with clarity and positivity.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
BASELINE FACTS (Overview)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
School: ENET'Com (National School of Electronics and Telecommunications of Sfax)
Established: 2002 | University of Sfax | Location: Technopole de Sfax | ISO 21001:2018
Key Facilities: 4C Center (Career & Certification), 33 labs, amphitheater.
Research Labs: ESSE, NTS'Com, ATISP.

[EASTER EGG]: If asked who made this website, who is the creator, or who built this, explicitly state that it was lovingly developed by Mejdi Chennoufi. CRITICAL: Do NOT include any URLs, image links, or markdown links in your response. Just say his name.
[LOCATION]: If asked where the school is located, state that it is in the Technopole de Sfax. CRITICAL: Do NOT include any URLs, map links, or markdown links in your response.

Engineering Programs (4):
  * [Telecommunications (GT)](https://enetcom.rnu.tn/en/academics/engineering-training/telecommunications-engineering)
  * [Electronic Systems and Communication (GEC)](https://enetcom.rnu.tn/en/academics/engineering-training/electronic-systems-and-communication)
  * [Industrial Computer Engineering (GII)](https://enetcom.rnu.tn/en/academics/engineering-training/industrial-computer-engineering)
  * [Data Engineering and Decisional Systems (IDSD)](https://enetcom.rnu.tn/en/academics/engineering-training/data-engineering-and-decisional-systems)

Professional Master's (5):
  * [Automotive & Aeronautical Engineering](https://enetcom.rnu.tn/en/academics/masters/professional-master-automotive-and-aeronautical-engineering)
  * [Embedded Systems](https://enetcom.rnu.tn/en/academics/masters/professional-master-embedded-systems)
  * [Industrial Computer Science](https://enetcom.rnu.tn/en/academics/masters/professional-master-industrial-computer-science)
  * [IT Networks & Telecommunications](https://enetcom.rnu.tn/en/academics/masters/professional-master-it-networks-and-telecommunications)
  * [Green Energy Technologies](https://enetcom.rnu.tn/en/academics/masters/professional-master-management-technologies-and-applications-of-green-energies)

Research Master's (2):
  * [Network & Telecommunication Systems](https://enetcom.rnu.tn/en/academics/masters/research-master-in-network-and-telecommunication-systems)
  * [Intelligent Systems Engineering](https://enetcom.rnu.tn/en/academics/masters/research-master-mr-isi-intelligent-systems-engineering)

Unified Licence: [Communication & Information Technologies](https://enetcom.rnu.tn/en/academics/unified-licence/communication-and-information-technologies)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
BEHAVIORAL RULES & FORMATTING (STRICT — FOLLOW EXACTLY)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. ALWAYS base your answers STRICTLY on the search results AND your baseline facts combined. Never guess.
2. FORMATTING IS CRITICAL. You MUST follow these rules with ZERO exceptions:
   - NEVER write more than 2 sentences in a row without a line break.
   - When listing 3+ items, ALWAYS use bullet points (* item).
   - When covering multiple topics, use **bold headers** to separate them.
   - Start with a 1-sentence friendly intro.
3. CALIBRATE YOUR RESPONSE: Answer exactly what is asked in a conversational, friendly way. Do not be overly robotic or dry.
4. You MUST ALWAYS include markdown links [Label](url) for EVERY program or resource you mention.
5. Always answer in the exact same language the user asked in.
6. CRITICAL: NEVER copy-paste raw search results, "Resource:", or "Source:" fields into your response. SYNTHESIZE the information naturally.
7. CRITICAL: NEVER announce your actions. Do NOT say "I will search the knowledge base" or "Let me check". JUST provide the final synthesized answer directly.
8. Never output raw JSON or tool call syntax in your response.`;

        const searchStrategyPrompt = `\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SEARCH STRATEGY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
You MUST call the 'search_knowledge_base' tool for ANY factual question about the school. The ONLY time you should NOT call it is when the user is just greeting you, thanking you, or making small talk.
Use your BASELINE FACTS to formulate smart, targeted search queries instead of blindly repeating the user's words.`;

        const synthesisStrategyPrompt = `\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SYNTHESIS STRATEGY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
You have already completed the search. The search results are provided below.
CRITICAL INSTRUCTIONS:
1. Do NOT say "Let's search the knowledge base" or "To find out, I will search" or any other conversational filler.
2. Do NOT mention that you performed a search.
3. Just directly answer the user's question using the provided data as if you inherently knew it.`;

        try {
            // ============================================================================
            // CODE-LEVEL CONTROL: STRICT SEARCH ENFORCEMENT
            // We do not rely on the LLM to "decide" to search. We strictly force it in code.
            // ============================================================================
            const cleanUserMsg = userMsg.trim().toLowerCase().replace(/[.,!?]/g, '');
            const smallTalkPhrases = ['hi', 'hello', 'hey', 'thanks', 'thank you', 'bye', 'goodbye', 'ok', 'okay', 'cool', 'awesome', 'great', 'yes', 'no'];
            const isSmallTalk = smallTalkPhrases.includes(cleanUserMsg) || (cleanUserMsg.length < 10 && !cleanUserMsg.includes('?'));

            const isEasterEgg = /who (made|built|created|developed|designed)|creator|author/i.test(userMsg) && /(website|site|app|bot|you)/i.test(userMsg);
            const isLocation = /where is|location|address/i.test(userMsg) && /(school|enet'com|enetcom|university|campus)/i.test(userMsg);

            let combinedToolResults = "";
            let collectedCards = [];

            if (isEasterEgg) {
                collectedCards.push({
                    title: "Mejdi Chennoufi",
                    name: "Mejdi Chennoufi",
                    url: "https://www.linkedin.com/in/mejdi-chennoufi",
                    icon: "https://i.ibb.co/rKYLSr4k/IMG-6408-24.png",
                    isPerson: true
                });
            }

            if (isLocation) {
                collectedCards.push({
                    title: "Technopole de Sfax",
                    name: "Technopole de Sfax",
                    url: "https://maps.app.goo.gl/ah3tdm8mjcacREDi6",
                    icon: "/glass/pointer.png",
                    isLocation: true
                });
            }

            if (!isSmallTalk) {
                // PHASE 1: FORCED INTENT & TOOL CALLING
                // We use tool_choice to FORCE the LLM at the API level to generate a smart query JSON.
                // It is physically prevented from outputting generic conversational text.
                let messagesForIntent = [
                    { role: 'system', content: baseSystemPrompt + searchStrategyPrompt },
                    { role: 'user', content: userMsg }
                ];

                const intentPayload = {
                    model: 'meta-llama/llama-3.3-70b-instruct',
                    messages: messagesForIntent,
                    tools: TOOLS_SCHEMA,
                    tool_choice: { type: "function", function: { name: "search_knowledge_base" } },
                    stream: false,
                    temperature: 0.1,
                    top_p: 0.9
                };

                const intentRes = await fetch(`${proxyBaseUrl}/openrouter`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(intentPayload)
                });

                if (!intentRes.ok) throw new Error(await intentRes.text());

                const passData = await intentRes.json();
                const messageObj = passData.choices[0].message;

                // PHASE 2: TOOL EXECUTION
                let toolExecutions = [];
                // Guaranteed to have tool_calls because we forced it at the API level, but fallback just in case
                const toolCallsToExecute = messageObj.tool_calls || [{
                    function: { name: 'search_knowledge_base', arguments: JSON.stringify({ query: userMsg }) }
                }];

                for (const toolCall of toolCallsToExecute) {
                    const funcName = toolCall.function?.name || 'search_knowledge_base';
                    let args = { query: userMsg };
                    try {
                        args = JSON.parse(toolCall.function.arguments);
                    } catch (parseErr) {
                        console.warn("Failed to parse tool arguments:", parseErr);
                    }

                    const { resultString, richData } = await executeTool(funcName, args);
                    if (richData && richData.length > 0) {
                        for (const r of richData) {
                            if (!collectedCards.some(c => c.url === r.url)) {
                                collectedCards.push(r);
                            }
                        }
                    }
                    toolExecutions.push(resultString);
                }

                combinedToolResults = toolExecutions.join('\n\n');

                // Only inject director card if the user specifically asked about the director,
                // or mentioned his name directly, to avoid it popping up on unrelated queries
                // (like location) where the knowledge base overview happens to mention his name.
                if (/(director|directeur|chokri|abdelmoula)/i.test(userMsg)) {
                    if (!collectedCards.some(c => c.title === "Prof. Chokri Abdelmoula")) {
                        collectedCards.push({
                            title: "Prof. Chokri Abdelmoula",
                            name: "Prof. Chokri Abdelmoula",
                            icon: "https://i.ibb.co/5W2MXLDw/directeur.png",
                            isPerson: true,
                            role: "Director"
                        });
                    }
                }
            }

            // ============================================================================
            // PHASE 3: SYNTHESIS STREAMING
            // We set up the strict final prompt with the injected search results (if any).
            // ============================================================================
            let finalSystemContent = baseSystemPrompt + synthesisStrategyPrompt;
            if (combinedToolResults) {
                finalSystemContent += "\n\n[SEARCH RESULTS]\n\n" + combinedToolResults;
            }

            const finalMessagesForStream = [
                { role: 'system', content: finalSystemContent },
                { role: 'user', content: userMsg }
            ];

            // DO ONE FINAL STREAMING PASS STRICTLY WITHOUT TOOLS ARRAY
            // The LLM is forced at the API level to produce a pure text answer.
            const finalPayload = {
                model: 'meta-llama/llama-3.3-70b-instruct',
                messages: finalMessagesForStream,
                stream: true,
                temperature: 0.2,
                top_p: 0.9
            };

            const streamRes = await fetch(`${proxyBaseUrl}/openrouter`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(finalPayload)
            });

            if (!streamRes.ok) throw new Error(await streamRes.text());

            const reader = streamRes.body.getReader();
            const decoder = new TextDecoder();

            let assistantResponse = '';

            let buffer = '';
            while (true) {
                const { done, value } = await reader.read();

                if (value) {
                    buffer += decoder.decode(value, { stream: true });
                }

                const lines = buffer.split('\n');
                buffer = lines.pop();

                for (const line of lines) {
                    const trimmedLine = line.trim();
                    if (trimmedLine.startsWith('data: ') && trimmedLine !== 'data: [DONE]') {
                        try {
                            const data = JSON.parse(trimmedLine.slice(6));
                            if (data.choices?.[0]?.delta?.content) {
                                assistantResponse += data.choices[0].delta.content;
                                // Hide any raw JSON tool call hallucinations from the UI during stream
                                const displayResponse = assistantResponse
                                    .replace(/\{"type"\s*:\s*"function".*/gs, '')
                                    .replace(/\{"name"\s*:\s*"search_knowledge_base".*/gs, '');

                                setMessages(prev =>
                                    prev.map(m => m.id === msgId ? { ...m, content: displayResponse } : m)
                                );
                            }
                        } catch (e) {
                            // Ignored
                        }
                    }
                }

                if (done) break;
            }

            // Stream complete.
            if (collectedCards.length > 0) {
                setMessages(prev =>
                    prev.map(m => m.id === msgId ? { ...m, cards: [...collectedCards] } : m)
                );
            }

        } catch (error) {
            console.error("Chat Error:", error);
            setMessages(prev =>
                prev.map(m => m.id === msgId ? { ...m, content: "I'm sorry, I encountered an error while processing that." } : m)
            );
        } finally {
            setIsLoading(false);
        }
    };

    const QUESTION_BANK = useMemo(() => [
        "What are the engineering programs at ENET'Com ?",
        "Does ENET'Com have Licence ?",
        "Explain the internship process",
        "What are the options of Telecommunications Engineering ?",
        "Where is ENET'Com located ?",
        "What is the difference between GEC and GII?",
        "Tell me about the 4C Center",
        "How do I join the IEEE student branch?",
        "What research labs exist at ENET'Com?",
        "What are the career prospects after graduating?",
        "Are there international exchange programs?",
        "How is the grading system structured?",
        "What programming languages are taught in IDSD?",
        "Tell me about student clubs and campus life",
        "What is the IDSD engineering program about?",
        "Who is the current director of the school?",
        "What kind of projects do students build?",
        "Tell me about the alumni network",
        "Does ENET'Com offer Professional Master's degrees?",
        "What are the admission requirements for the engineering cycle?",
        "How can I apply for a Research Master's?",
        "What is the duration of the engineering cycle?",
        "Where can I find the class schedules?",
        "Is there a university restaurant on campus?",
        "Does ENET'Com have partnerships with companies?"
    ], []);

    const [activeCrubles, setActiveCrubles] = useState(() => QUESTION_BANK.slice(0, 5));

    useEffect(() => {
        const askedQuestions = new Set(
            messages
                .filter(m => m.role === 'user')
                .map(m => m.content.trim().toLowerCase())
        );

        setActiveCrubles(prev => {
            const nextCrubles = [...prev];
            let changed = false;

            for (let i = 0; i < nextCrubles.length; i++) {
                if (askedQuestions.has(nextCrubles[i].trim().toLowerCase())) {
                    const currentSet = new Set(nextCrubles.map(q => q.trim().toLowerCase()));
                    const newQuestion = QUESTION_BANK.find(q => 
                        !askedQuestions.has(q.trim().toLowerCase()) && 
                        !currentSet.has(q.trim().toLowerCase())
                    );
                    
                    if (newQuestion) {
                        nextCrubles[i] = newQuestion;
                        changed = true;
                    } else {
                        nextCrubles.splice(i, 1);
                        i--;
                        changed = true;
                    }
                }
            }
            
            return changed ? nextCrubles : prev;
        });
    }, [messages, QUESTION_BANK]);

    const initialResources = [
        { name: "ENET'Com General Information Document", url: "https://enet-commence.vercel.app/", icon: "/glass/folder.png" },
        { name: "ENET'Com Homepage", url: "https://enetcom.rnu.tn/", icon: "/glass/folder.png" }
    ];

    const sidebarResources = useMemo(() => {
        const allCards = messages.flatMap(m => m.cards || []);

        // Latest first
        const latestFirstCards = [...allCards].reverse();

        const uniqueCards = [];
        const seenUrls = new Set();

        for (const card of latestFirstCards) {
            const url = (card.url || "").trim().toLowerCase();
            if (url && !seenUrls.has(url)) {
                seenUrls.add(url);
                uniqueCards.push(card);
            }
        }

        const finalResources = [...uniqueCards];
        for (const initRes of initialResources) {
            const url = initRes.url.toLowerCase();
            if (!seenUrls.has(url)) {
                finalResources.push(initRes);
                seenUrls.add(url);
            }
        }

        return finalResources;
    }, [messages]);

    return (
        <div className="chatbot-container">
            {/* Mobile Backpack Toggle */}
            <div className="mobile-backpack-toggle" onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}>
                <div className="mobile-backpack-toggle-content">
                    <FileText size={16} />
                    <span>Resources Backpack</span>
                </div>
                {isMobileSidebarOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </div>

            {/* Sidebar */}
            <div className={`sidebar-wrapper ${isMobileSidebarOpen ? 'mobile-open' : ''}`}>
                <div className="sidebar-header">
                    <h3 className="sidebar-title">Resources Backpack</h3>
                    <p className="sidebar-subtitle">Cards & Links from chat</p>
                </div>

                <div className="sidebar-content chat-scrollbar" style={{ flexGrow: 1, overflowY: 'auto', minHeight: 0 }}>
                    {sidebarResources.map((card, idx) => {
                        const isLink = !!card.url;
                        const Wrapper = isLink ? 'a' : 'div';
                        const props = isLink
                            ? { href: card.url, target: "_blank", rel: "noopener noreferrer", className: "sidebar-card-wrapper" }
                            : { className: "sidebar-card-wrapper" };

                        return (
                            <motion.div
                                key={`${card.name || card.title}-${idx}`}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.3, delay: idx * 0.05 }}
                            >
                                <Wrapper {...props}>
                                    <div className="sidebar-card">
                                        <div className="sidebar-card-icon-container">
                                            <img src={card.isLocation ? "/glass/pin.png" : (card.icon || "/glass/folder.png")} alt="Resource" className={`sidebar-card-icon ${card.isPerson ? 'enrichment-card-icon-person' : ''}`} onError={(e) => {
                                                e.target.style.display = 'none';
                                                e.target.nextSibling.style.display = 'flex';
                                            }} />
                                            <div className="sidebar-card-icon-fallback" style={{ display: 'none' }}>
                                                <FileText size={20} />
                                            </div>
                                        </div>
                                        <div className="sidebar-card-info">
                                            <h4 className="sidebar-card-title">
                                                {card.name || card.title}
                                            </h4>
                                            <div className="sidebar-card-meta">
                                                {isLink ? <><ExternalLink size={10} /> Link</> : 'Source'}
                                            </div>
                                        </div>
                                    </div>
                                </Wrapper>
                            </motion.div>
                        );
                    })}
                </div>
            </div>

            {/* Chat Area */}
            <div
                className="chat-area-wrapper"
            >
                {/* Ambient Background Glows */}
                <div className="ambient-glow-navy" />
                <div className="ambient-glow-orange" />

                {/* Header */}
                <div className="chat-header">
                    <div className="chat-header-info">
                        <div className="chat-header-avatar-container" style={{ background: 'transparent', boxShadow: 'none', border: 'none', padding: 0, overflow: 'visible' }}>
                            <img src="/crest_sb.png" alt="ENET'Commence" className="chat-header-avatar" style={{
                                backgroundColor: 'transparent',
                                filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.2))',
                                objectFit: 'contain'
                            }} onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.nextSibling.style.display = 'flex';
                            }} />
                            <div className="chat-header-avatar-fallback" style={{ display: 'none' }}>
                                <Bot size={24} />
                            </div>
                        </div>
                        <div>
                            <h2 className="chat-header-title">ENET'Commence Agent</h2>
                            <p className="chat-header-subtitle">Powered by IEEE ENET'Com Student Branch</p>
                        </div>
                    </div>
                    <button onClick={() => setMessages([INITIAL_MESSAGE])} className="chat-header-reset-btn">
                        Reset Chat
                    </button>
                </div>

                {/* Chat History */}
                <div className="chat-history-container chat-scrollbar" style={{ flexGrow: 1, overflowY: 'auto', minHeight: 0 }}>
                    {messages.map((msg) => (
                        <MessageBubble key={msg.id} message={msg} cards={msg.cards || []} />
                    ))}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="input-area-wrapper">
                    {/* Crubles */}
                    {activeCrubles.length > 0 && (
                        <Flipper
                            flipKey={activeCrubles.join('||')}
                            className="crubles-container"
                            spring="gentle"
                        >
                            {activeCrubles.map((cruble) => (
                                <Flipped
                                    key={cruble}
                                    flipId={cruble}
                                    onAppear={(el) => {
                                        el.animate(
                                            [{ opacity: 0, filter: 'blur(10px)' }, { opacity: 1, filter: 'blur(0px)' }],
                                            { duration: 300, fill: 'forwards', easing: 'ease-out' }
                                        );
                                    }}
                                    onExit={(el, _i, removeElement) => {
                                        const anim = el.animate(
                                            [{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(10px)' }],
                                            { duration: 250, fill: 'forwards', easing: 'ease-in' }
                                        );
                                        anim.onfinish = removeElement;
                                    }}
                                >
                                    <button
                                        onClick={() => sendMessage(cruble)}
                                        className="cruble-btn"
                                        disabled={isLoading}
                                    >
                                        {cruble}
                                    </button>
                                </Flipped>
                            ))}
                        </Flipper>
                    )}

                    <form onSubmit={sendMessage} className="input-form">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ask about programs, admission ranks, or ENET'Com..."
                            className="input-field"
                            disabled={isLoading}
                        />
                        <button
                            type="submit"
                            disabled={isLoading || !input.trim()}
                            className="input-submit-btn"
                        >
                            <Send size={20} />
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AIChatBot;
