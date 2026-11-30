import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const QuizQuestion = ({ question, questionNumber, totalQuestions, onAnswer }) => {
    if (!question) return null;

    return (
        <AnimatePresence mode="wait">
            <motion.div
                key={question.id}
                initial={{ opacity: 0, x: 60 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -60 }}
                transition={{ duration: 0.35, ease: 'easeInOut' }}
                className="quiz-question-card"
            >
                <div className="quiz-question-meta">
                    Question {questionNumber} of {totalQuestions}
                </div>

                <h3 className="quiz-question-prompt">{question.prompt}</h3>

                <div className="quiz-options-container">
                    {question.options.map((option, idx) => (
                        <motion.button
                            key={idx}
                            className="quiz-option-btn"
                            whileHover={{ scale: 1.02, y: -2 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => onAnswer(question.id, String(idx))}
                        >
                            <span className="quiz-option-letter">
                                {String.fromCharCode(65 + idx)}
                            </span>
                            <span className="quiz-option-label">{option.label}</span>
                        </motion.button>
                    ))}
                </div>
            </motion.div>
        </AnimatePresence>
    );
};

export default QuizQuestion;
