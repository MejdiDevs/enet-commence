import React from 'react';
import { AXES } from '../../engine/quizEngine.js';

/**
 * Debug visualization console (PRD §8).
 * Shows live engine state alongside the quiz.
 * Only rendered when ?debug=1 is in the URL.
 */
const QuizDebugPanel = ({ state, currentRouting }) => {
    if (!state) return null;

    const { runningScore, rankings, confidenceGap, answered, remainingPool, askedDimensions } = state;

    return (
        <div className="quiz-debug-panel">
            <h3 className="quiz-debug-heading">🔧 Debug Console</h3>

            {/* ── Vector Radar ── */}
            <section className="quiz-debug-section">
                <h4 className="quiz-debug-section-title">Vector Radar</h4>
                <div className="quiz-debug-bars">
                    {AXES.map(axis => {
                        const score = runningScore[axis.key] ?? 0.5;
                        return (
                            <div key={axis.key} className="quiz-debug-bar-row">
                                <span className="quiz-debug-bar-label" title={axis.label}>
                                    {axis.key}
                                </span>
                                <div className="quiz-debug-bar-track">
                                    <div
                                        className="quiz-debug-bar-fill"
                                        style={{ width: `${score * 100}%` }}
                                    />
                                    <div
                                        className="quiz-debug-bar-midline"
                                    />
                                </div>
                                <span className="quiz-debug-bar-value">{score.toFixed(3)}</span>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* ── Program Similarity Ranking ── */}
            <section className="quiz-debug-section">
                <h4 className="quiz-debug-section-title">
                    Program Rankings
                    <span className="quiz-debug-gap-badge" title="Confidence gap">
                        Δ {confidenceGap.toFixed(4)} / {0.15}
                    </span>
                </h4>
                <div className="quiz-debug-rankings">
                    {rankings.map((r, idx) => (
                        <div key={r.programId} className={`quiz-debug-rank-row ${idx === 0 ? 'top' : ''}`}>
                            <span className="quiz-debug-rank-pos">#{idx + 1}</span>
                            <span className="quiz-debug-rank-name">{r.name}</span>
                            <span className="quiz-debug-rank-score">{r.similarity.toFixed(5)}</span>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── Routing Rationale ── */}
            {currentRouting && (
                <section className="quiz-debug-section">
                    <h4 className="quiz-debug-section-title">Routing Rationale</h4>
                    <div className="quiz-debug-routing">
                        <div><strong>Target axis:</strong> {currentRouting.targetAxis}</div>
                        <div><strong>Spread:</strong> {currentRouting.axisSpread?.toFixed(4)}</div>
                        <div><strong>Disambiguating:</strong> {currentRouting.disambiguating?.join(' vs ')}</div>
                        <div className="quiz-debug-reason">{currentRouting.reason}</div>
                    </div>
                </section>
            )}

            {/* ── Traversal Path ── */}
            <section className="quiz-debug-section">
                <h4 className="quiz-debug-section-title">Traversal Path ({answered.length})</h4>
                <div className="quiz-debug-traversal">
                    {answered.length === 0 ? (
                        <div className="quiz-debug-empty">No answers yet</div>
                    ) : (
                        answered.map((a, idx) => (
                            <div key={idx} className="quiz-debug-traversal-step">
                                <span className="quiz-debug-step-num">{idx + 1}.</span>
                                <span className="quiz-debug-step-qid">{a.questionId}</span>
                                <span className="quiz-debug-step-opt">→ {a.optionLabel || a.optionId}</span>
                            </div>
                        ))
                    )}
                </div>
            </section>

            {/* ── Asked Dimensions ── */}
            <section className="quiz-debug-section">
                <h4 className="quiz-debug-section-title">Asked Dimensions</h4>
                <div className="quiz-debug-dims">
                    {AXES.map(axis => (
                        <span
                            key={axis.key}
                            className={`quiz-debug-dim-tag ${askedDimensions.includes(axis.key) ? 'asked' : ''}`}
                        >
                            {axis.key}
                        </span>
                    ))}
                </div>
            </section>

            {/* ── Remaining Pool ── */}
            <section className="quiz-debug-section">
                <h4 className="quiz-debug-section-title">Remaining Pool ({remainingPool.length})</h4>
                <div className="quiz-debug-pool">
                    {remainingPool.map(qId => (
                        <span key={qId} className="quiz-debug-pool-tag">{qId}</span>
                    ))}
                </div>
            </section>

            {/* ── Raw State Dump ── */}
            <details className="quiz-debug-section quiz-debug-raw">
                <summary className="quiz-debug-section-title">Raw State</summary>
                <pre className="quiz-debug-json">
                    {JSON.stringify(state, null, 2)}
                </pre>
            </details>
        </div>
    );
};

export default QuizDebugPanel;
