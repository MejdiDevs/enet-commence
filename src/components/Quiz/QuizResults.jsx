import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { buildExplanation } from '../../quiz-content/templates.js';
import ReactMarkdown from 'react-markdown';

const QuizResults = ({ results, onRetake }) => {
    const navigate = useNavigate();

    if (!results) return null;

    const { dimensionScores, recommendedPrograms, allRankings, confidenceGap, questionsAnswered } = results;
    const explanation = buildExplanation(dimensionScores, recommendedPrograms);

    const handleChatHandoff = () => {
        navigate('/chat', {
            state: {
                quizProfile: {
                    dimensionScores,
                    recommendedPrograms: recommendedPrograms.map(p => ({
                        programId: p.programId,
                        name: p.name,
                        similarity: p.similarity,
                    })),
                    confidenceGap,
                    questionsAnswered,
                },
            },
        });
    };

    // Get top axis labels for the score breakdown
    const scalarAxes = [
        { key: 'hw_sw', label: 'Hardware ↔ Software', lowLabel: 'Hardware', highLabel: 'Software' },
        { key: 'theory_applied', label: 'Theory ↔ Applied', lowLabel: 'Theory', highLabel: 'Applied' },
        { key: 'work_style', label: 'Solo ↔ Team', lowLabel: 'Solo', highLabel: 'Team' },
        { key: 'scale', label: 'Embedded ↔ Large-scale', lowLabel: 'Embedded', highLabel: 'Large-scale' },
    ];

    const domainAxes = [
        { key: 'dom_telecom', label: 'Telecom' },
        { key: 'dom_embedded', label: 'Embedded' },
        { key: 'dom_networks', label: 'Networks' },
        { key: 'dom_software', label: 'Software' },
    ];

    return (
        <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="quiz-results-container"
        >
            <div className="quiz-results-header" style={{ textAlign: 'center', marginBottom: '1rem' }}>
                <h2 className="quiz-results-title">Your Profile</h2>
                <p className="quiz-results-subtitle">
                    Based on {questionsAnswered} questions
                </p>
            </div>

            <div className="quiz-results-content-grid">
                <div className="quiz-results-left-col">
                    {/* Recommended Programs */}
                    <div className="quiz-results-programs">
                        {recommendedPrograms.map((prog, idx) => (
                            <motion.a
                                key={prog.programId}
                                href={prog.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`quiz-program-card ${idx === 0 ? 'primary' : 'secondary'}`}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ 
                                    opacity: 1, 
                                    y: 0, 
                                    transition: { delay: 0.2 + idx * 0.15, duration: 0.5, ease: "easeOut" } 
                                }}
                                whileHover={{ 
                                    scale: 1.02, 
                                    y: -4, 
                                    transition: { type: "spring", stiffness: 500, damping: 25 } 
                                }}
                                whileTap={{ 
                                    scale: 0.98, 
                                    transition: { type: "spring", stiffness: 500, damping: 25 } 
                                }}
                            >
                                <div className="quiz-program-rank">
                                    {idx === 0 ? 'Best Match' : 'Close Match'}
                                </div>
                                <h3 className="quiz-program-name">{prog.name}</h3>
                                <div className="quiz-program-score">
                                    {(prog.similarity * 100).toFixed(0)}% match
                                </div>
                            </motion.a>
                        ))}
                    </div>

                    {/* Explanation */}
                    <motion.div
                        className="quiz-results-explanation"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.5 }}
                    >
                        <ReactMarkdown>{explanation}</ReactMarkdown>
                    </motion.div>
                </div>

                <div className="quiz-results-right-col">
                    {/* Score Breakdown */}
                    <motion.div
                        className="quiz-results-breakdown"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.6 }}
                    >
                        <h4 className="quiz-breakdown-title">Your Profile Breakdown</h4>

                        <div className="quiz-breakdown-section">
                            <h5 className="quiz-breakdown-section-title">Orientation</h5>
                            {scalarAxes.map(axis => {
                                const score = dimensionScores[axis.key] ?? 0.5;
                                return (
                                    <div key={axis.key} className="quiz-score-bar-container">
                                        <div className="quiz-score-bar-labels">
                                            <span className={score < 0.4 ? 'active' : ''}>{axis.lowLabel}</span>
                                            <span className={score > 0.6 ? 'active' : ''}>{axis.highLabel}</span>
                                        </div>
                                        <div className="quiz-score-bar-track">
                                            <div
                                                className="quiz-score-bar-marker"
                                                style={{ left: `${score * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="quiz-breakdown-section">
                            <h5 className="quiz-breakdown-section-title">Domain Interest</h5>
                            {domainAxes.map(axis => {
                                const score = dimensionScores[axis.key] ?? 0.5;
                                return (
                                    <div key={axis.key} className="quiz-domain-bar-container">
                                        <span className="quiz-domain-bar-label">{axis.label}</span>
                                        <div className="quiz-domain-bar-track">
                                            <motion.div
                                                className="quiz-domain-bar-fill"
                                                initial={{ width: 0 }}
                                                animate={{ width: `${score * 100}%` }}
                                                transition={{ delay: 0.8, duration: 0.5 }}
                                            />
                                        </div>
                                        <span className="quiz-domain-bar-value">{(score * 100).toFixed(0)}%</span>
                                    </div>
                                );
                            })}
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* Actions */}
            <div className="quiz-results-footer" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: '1rem' }}>
                <motion.div
                    className="quiz-results-actions"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 1.0 }}
                    style={{ justifyContent: 'center' }}
                >
                    <button className="quiz-cta-primary" onClick={handleChatHandoff}>
                        <span>Discuss this with the Assistant</span>
                        <ArrowRight size={18} />
                    </button>
                    <button className="quiz-cta-secondary" onClick={onRetake}>
                        <RotateCcw size={16} />
                        <span>Retake Quiz</span>
                    </button>
                </motion.div>

                {/* Disclaimer */}
                <p className="quiz-results-disclaimer" style={{ textAlign: 'center', marginTop: '1.5rem' }}>
                    This is guidance, not a verdict. Explore further in chat to find the perfect fit.
                </p>
            </div>
        </motion.div>
    );
};

export default QuizResults;
