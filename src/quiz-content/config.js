// config.js
// Engine thresholds. Kept separate from content so tuning these numbers
// never requires touching axes, program vectors, or questions.

export const QUIZ_CONFIG = {
  MIN_QUESTIONS: 5,
  MAX_QUESTIONS: 10,
  CONFIDENCE_GAP_THRESHOLD: 0.15,
};
