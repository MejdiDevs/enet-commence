import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ArrowRight, Target, Zap, Bot, X, RotateCcw } from 'lucide-react';
import {
    createInitialState,
    applyAnswer,
    selectNextQuestion,
    shouldTerminate,
    getResults,
    QUIZ_CONFIG,
} from '../../engine/quizEngine.js';
import QuizQuestion from './QuizQuestion.jsx';
import QuizResults from './QuizResults.jsx';
import QuizDebugPanel from './QuizDebugPanel.jsx';

const PHASES = { INTRO: 'intro', QUIZ: 'quiz', RESULTS: 'results' };

const getSavedState = () => {
    try {
        const saved = localStorage.getItem('enet_quiz_state');
        if (saved) {
            const parsed = JSON.parse(saved);
            if (parsed && Array.isArray(parsed.answered)) {
                return parsed;
            }
        }
    } catch (e) {
        console.warn("Failed to parse saved quiz state");
    }
    return null;
};

const Quiz = () => {
    const [searchParams] = useSearchParams();
    const debugMode = searchParams.get('debug') === '1';

    const savedState = useMemo(getSavedState, []);

    const [phase, setPhase] = useState(() => {
        if (savedState) return savedState.terminated ? PHASES.RESULTS : PHASES.QUIZ;
        return PHASES.INTRO;
    });
    
    const [quizState, setQuizState] = useState(savedState);
    
    const [currentQuestion, setCurrentQuestion] = useState(() => {
        if (savedState && !savedState.terminated) {
            const next = selectNextQuestion(savedState);
            return next?.question || null;
        }
        return null;
    });
    
    const [currentRouting, setCurrentRouting] = useState(() => {
        if (savedState && !savedState.terminated) {
            const next = selectNextQuestion(savedState);
            return next?.reasoning || null;
        }
        return null;
    });
    
    const [results, setResults] = useState(() => {
        if (savedState && savedState.terminated) {
            return getResults(savedState);
        }
        return null;
    });

    // Save state to local storage whenever it changes
    useEffect(() => {
        if (quizState) {
            localStorage.setItem('enet_quiz_state', JSON.stringify(quizState));
        }
    }, [quizState]);

    // Start or restart the quiz
    const startQuiz = useCallback(() => {
        const initial = createInitialState();
        const next = selectNextQuestion(initial);

        setQuizState({ ...initial, routing: next?.reasoning || null });
        setCurrentQuestion(next?.question || null);
        setCurrentRouting(next?.reasoning || null);
        setResults(null);
        setPhase(PHASES.QUIZ);
    }, []);

    // Exit the quiz completely
    const exitQuiz = useCallback(() => {
        localStorage.removeItem('enet_quiz_state');
        setQuizState(null);
        setCurrentQuestion(null);
        setCurrentRouting(null);
        setResults(null);
        setPhase(PHASES.INTRO);
    }, []);

    // Handle an answer selection
    const handleAnswer = useCallback((questionId, optionId) => {
        if (!quizState) return;

        // Apply answer to state
        const newState = applyAnswer(quizState, questionId, optionId);

        // Check termination
        const termination = shouldTerminate(newState);

        if (termination.done) {
            // Quiz complete
            const finalResults = getResults(newState);
            setQuizState({ ...newState, terminated: true, terminationReason: termination.reason });
            setCurrentQuestion(null);
            setCurrentRouting(null);
            setResults(finalResults);
            setPhase(PHASES.RESULTS);
            return;
        }

        // Select next question
        const next = selectNextQuestion(newState);
        setQuizState({ ...newState, routing: next?.reasoning || null });
        setCurrentQuestion(next?.question || null);
        setCurrentRouting(next?.reasoning || null);
    }, [quizState]);

    // Progress calculation
    const progress = useMemo(() => {
        if (!quizState) return 0;
        return quizState.answered.length / QUIZ_CONFIG.MAX_QUESTIONS;
    }, [quizState]);

    const questionNumber = quizState ? quizState.answered.length + 1 : 0;

    return (
        <div className={`quiz-page-container ${debugMode ? 'with-debug' : ''}`}>
            {/* Ambient Background Glows */}
            <div className="ambient-glow-navy" />
            <div className="ambient-glow-orange" />

            <div className="quiz-layout">
                {/* Main Quiz Panel */}
                <div className="quiz-main-panel">

                    {/* ── INTRO PHASE ── */}
                    <AnimatePresence mode="wait">
                        {phase === PHASES.INTRO && (
                            <motion.div
                                key="intro"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0, scale: 0.95, filter: "blur(8px)" }}
                                transition={{ duration: 0.5, ease: "easeInOut" }}
                                className="quiz-hero-container"
                                style={{ willChange: "opacity, transform, filter" }}
                            >
                                <div className="quiz-hero-content">
                                    <motion.h1
                                        className="quiz-hero-title"
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.2 }}
                                    >
                                        Discover <span className="highlight-word">Your
                                            <svg className="handwritten-underline" viewBox="0 0 100 20" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
                                                <path d="M 5,15 Q 40,5 95,12" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
                                            </svg>
                                        </span> <br />
                                        <span className="text-gradient">Engineering Path</span>
                                    </motion.h1>

                                    <motion.p
                                        className="quiz-hero-subtitle"
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.3 }}
                                    >
                                        Not sure which ENET'Com program fits you best? <br /> Answer a few quick questions and let our intelligent agent guide your future.
                                    </motion.p>

                                    <motion.div
                                        className="quiz-hero-actions"
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.4 }}
                                    >
                                        <motion.button
                                            className="quiz-hero-start-btn"
                                            whileHover={{ scale: 1.05, boxShadow: "0 20px 40px rgba(211, 85, 0, 0.4)" }}
                                            whileTap={{ scale: 0.95 }}
                                            onClick={startQuiz}
                                        >
                                            <span>Start the Quiz</span>
                                            <ArrowRight size={20} />
                                        </motion.button>
                                    </motion.div>
                                </div>

                                <motion.div
                                    className="quiz-hero-visual"
                                    initial={{ opacity: 0, x: 40 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: 20 }}
                                    transition={{ duration: 0.4, ease: "easeOut" }}
                                >
                                    <motion.div className="hero-feature-card card-1" exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.3 }}>
                                        <img src="/blobs/blob2.png" alt="" className="card-hover-blob blob-bottom-right" />
                                        <div className="asset-glow"></div>
                                        <img src="/glass/job_seeker.png" alt="" className="card-glass-asset asset-left" />
                                        <div className="feature-text">
                                            <h4>Adaptive Quiz</h4>
                                            <p>Questions adjust to your answers.</p>
                                        </div>
                                    </motion.div>
                                    <motion.div className="hero-feature-card card-2" exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.3 }}>
                                        <img src="/blobs/blob1.png" alt="" className="card-hover-blob blob-bottom-left" />
                                        <div className="asset-glow"></div>
                                        <img src="/glass/rocket.png" alt="" className="card-glass-asset asset-right" />
                                        <div className="feature-text">
                                            <h4>Lightning Fast</h4>
                                            <p>Only 5 to 10 questions max !</p>
                                        </div>
                                    </motion.div>
                                    <motion.div className="hero-feature-card card-3" exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.3 }}>
                                        <img src="/blobs/blob3.png" alt="" className="card-hover-blob blob-bottom-right mirrored" />
                                        <div className="asset-glow"></div>
                                        <img src="/glass/robot.png" alt="" className="card-glass-asset asset-left" />
                                        <div className="feature-text">
                                            <h4>AI Agent Handoff</h4>
                                            <p>Discuss your results instantly with AI.</p>
                                        </div>
                                    </motion.div>
                                </motion.div>
                            </motion.div>
                        )}

                        {/* ── QUIZ PHASE ── */}
                        {phase === PHASES.QUIZ && currentQuestion && (
                            <motion.div
                                key="quiz"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="quiz-active-container"
                            >
                                {/* Header with Progress and Controls */}
                                <div className="quiz-active-header">
                                    <div className="quiz-progress-wrapper">
                                        <div className="quiz-progress-bar-container">
                                            <div className="quiz-progress-bar-track">
                                                <motion.div
                                                    className="quiz-progress-bar-fill"
                                                    animate={{ width: `${progress * 100}%` }}
                                                    transition={{ duration: 0.4, ease: 'easeInOut' }}
                                                />
                                            </div>
                                            <span className="quiz-progress-label">
                                                {quizState.answered.length} / {QUIZ_CONFIG.MAX_QUESTIONS}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="quiz-active-controls">
                                        <button className="quiz-icon-btn" onClick={startQuiz} title="Restart Quiz">
                                            <RotateCcw size={18} />
                                        </button>
                                        <button className="quiz-icon-btn" onClick={exitQuiz} title="Exit Quiz">
                                            <X size={20} />
                                        </button>
                                    </div>
                                </div>

                                <QuizQuestion
                                    question={currentQuestion}
                                    questionNumber={questionNumber}
                                    totalQuestions={QUIZ_CONFIG.MAX_QUESTIONS}
                                    onAnswer={handleAnswer}
                                />
                            </motion.div>
                        )}

                        {/* ── RESULTS PHASE ── */}
                        {phase === PHASES.RESULTS && results && (
                            <motion.div
                                key="results"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                            >
                                <QuizResults results={results} onRetake={startQuiz} />
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Debug Panel (only when ?debug=1) */}
                {debugMode && (
                    <div className="quiz-debug-sidebar">
                        <QuizDebugPanel state={quizState} currentRouting={currentRouting} />
                    </div>
                )}
            </div>
        </div>
    );
};

export default Quiz;
