// quizEngine.js — Pure, framework-agnostic quiz engine.
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// State-in / state-out. No React, no DOM. Fully deterministic.
// Imports content from quiz-content/ but never contains content itself.
// See PRD §4.4, §6, §8.3.

import { AXES } from '../quiz-content/axes.js';
import { PROGRAM_VECTORS } from '../quiz-content/program-vectors.js';
import { QUESTION_BANK } from '../quiz-content/questions.js';
import { QUIZ_CONFIG } from '../quiz-content/config.js';

// ── Helpers ──────────────────────────────────────────────

const SCALAR_AXES = AXES.filter(a => !a.domain);
const DOMAIN_AXES = AXES.filter(a => a.domain);
const ALL_AXIS_KEYS = AXES.map(a => a.key);

/**
 * Dimension weights for the combined similarity score (PRD §6).
 * Domain axes collectively get 50% weight, split evenly.
 * Scalar axes get the remaining 50%, distributed as specified.
 */
const DIMENSION_WEIGHTS = {};
const domainWeight = 0.50 / DOMAIN_AXES.length;
for (const a of DOMAIN_AXES) {
  DIMENSION_WEIGHTS[a.key] = domainWeight;
}
// Scalar axis weights from PRD §6
DIMENSION_WEIGHTS['hw_sw'] = 0.20;
DIMENSION_WEIGHTS['theory_applied'] = 0.15;
DIMENSION_WEIGHTS['work_style'] = 0.10;
DIMENSION_WEIGHTS['scale'] = 0.05;

/**
 * Clamp a value to [0, 1].
 */
function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

/**
 * Weighted cosine similarity between two vectors (keyed objects).
 * Returns a value in [-1, 1] but in practice our vectors are non-negative
 * so results will be in [0, 1].
 */
function weightedCosineSimilarity(vecA, vecB) {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (const key of ALL_AXIS_KEYS) {
    const w = DIMENSION_WEIGHTS[key] || 0;
    const a = (vecA[key] ?? 0.5) * Math.sqrt(w);
    const b = (vecB[key] ?? 0.5) * Math.sqrt(w);
    dotProduct += a * b;
    normA += a * a;
    normB += b * b;
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return dotProduct / denom;
}


// ── Public API ──────────────────────────────────────────

/**
 * Create the initial quiz state.
 * Running score initialized to neutral midpoints (0.5) on every axis.
 */
export function createInitialState() {
  const runningScore = {};
  for (const axis of AXES) {
    runningScore[axis.key] = 0.5;
  }

  return {
    sessionId: `quiz_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    answered: [],
    runningScore,
    askedDimensions: [],
    remainingPool: QUESTION_BANK.map(q => q.id),
    rankings: computeSimilarities(runningScore),
    confidenceGap: 0,
    routing: null,       // Filled after selectNextQuestion
    terminated: false,
    terminationReason: null,
  };
}

/**
 * Apply a user's answer to the state.
 * Adds the selected option's weight_deltas to the running score, clamped to [0, 1].
 * Recomputes similarities and confidence gap.
 * Returns a new state object (immutable).
 */
export function applyAnswer(state, questionId, optionId) {
  const question = QUESTION_BANK.find(q => q.id === questionId);
  if (!question) return state;

  const option = question.options.find((o, i) => {
    // Support both named option IDs and index-based selection
    return (o.id === optionId) || (String(i) === String(optionId));
  });
  if (!option) return state;

  // Apply deltas
  const newScore = { ...state.runningScore };
  for (const [axis, delta] of Object.entries(option.delta)) {
    newScore[axis] = clamp01((newScore[axis] ?? 0.5) + delta);
  }

  // Track which dimensions have been asked about
  const newAskedDimensions = state.askedDimensions.includes(question.axis)
    ? [...state.askedDimensions]
    : [...state.askedDimensions, question.axis];

  // Remove this question from the pool
  const newPool = state.remainingPool.filter(id => id !== questionId);

  // Recompute rankings
  const newRankings = computeSimilarities(newScore);
  const newGap = newRankings.length >= 2
    ? newRankings[0].similarity - newRankings[1].similarity
    : 1.0;

  return {
    ...state,
    answered: [...state.answered, { questionId, optionId: String(optionId), optionLabel: option.label }],
    runningScore: newScore,
    askedDimensions: newAskedDimensions,
    remainingPool: newPool,
    rankings: newRankings,
    confidenceGap: newGap,
  };
}

/**
 * Compute cosine similarity between a running score vector and every program's target vector.
 * Returns programs sorted by similarity (highest first).
 */
export function computeSimilarities(vector) {
  return PROGRAM_VECTORS
    .map(prog => ({
      programId: prog.program_id,
      name: prog.name,
      url: prog.url,
      similarity: weightedCosineSimilarity(vector, prog.vector),
    }))
    .sort((a, b) => b.similarity - a.similarity);
}

/**
 * Select the next question to ask.
 * Strategy (PRD §4.4 step 5):
 *   - Find which axis has the largest spread between the top-2 programs' target vectors
 *   - Pick the first unused question targeting that axis
 *   - Record the reasoning in the returned object
 *
 * Returns { questionId, question, reasoning } or null if no questions remain.
 */
export function selectNextQuestion(state) {
  if (state.remainingPool.length === 0) return null;

  const rankings = state.rankings;
  if (rankings.length < 2) {
    // Only one program — just grab the first remaining question
    const qId = state.remainingPool[0];
    const q = QUESTION_BANK.find(q2 => q2.id === qId);
    return {
      questionId: qId,
      question: q,
      reasoning: {
        targetAxis: q.axis,
        reason: 'Only one program exists — picking first available question.',
        disambiguating: [rankings[0]?.name || 'unknown'],
        axisSpread: 0,
      },
    };
  }

  const topTwo = [rankings[0], rankings[1]];
  const topTwoVectors = topTwo.map(r => {
    const prog = PROGRAM_VECTORS.find(p => p.program_id === r.programId);
    return prog ? prog.vector : {};
  });

  // Compute per-axis "spread" between top two programs
  // This tells us which axis would best disambiguate them
  const axisSpread = {};
  for (const axis of AXES) {
    const diff = Math.abs(
      (topTwoVectors[0][axis.key] ?? 0.5) - (topTwoVectors[1][axis.key] ?? 0.5)
    );
    // Weight by dimension importance
    axisSpread[axis.key] = diff * (DIMENSION_WEIGHTS[axis.key] || 0);
  }

  // Sort axes by spread (highest first), prefer axes not yet asked about
  const sortedAxes = ALL_AXIS_KEYS
    .map(key => ({
      key,
      spread: axisSpread[key],
      asked: state.askedDimensions.includes(key),
    }))
    .sort((a, b) => {
      // Prefer unasked axes, then by spread
      if (a.asked !== b.asked) return a.asked ? 1 : -1;
      return b.spread - a.spread;
    });

  // Find the first axis that has an available question in the remaining pool
  for (const { key: axisKey, spread } of sortedAxes) {
    const availableQ = QUESTION_BANK.find(
      q => q.axis === axisKey && state.remainingPool.includes(q.id)
    );
    if (availableQ) {
      return {
        questionId: availableQ.id,
        question: availableQ,
        reasoning: {
          targetAxis: axisKey,
          reason: `Axis "${axisKey}" has the highest weighted spread (${spread.toFixed(4)}) between the top two programs.`,
          disambiguating: [topTwo[0].name, topTwo[1].name],
          axisSpread: spread,
        },
      };
    }
  }

  // Fallback: just pick the first remaining question
  const fallbackId = state.remainingPool[0];
  const fallbackQ = QUESTION_BANK.find(q2 => q2.id === fallbackId);
  return {
    questionId: fallbackId,
    question: fallbackQ,
    reasoning: {
      targetAxis: fallbackQ?.axis || 'unknown',
      reason: 'Fallback — no axis-matched questions remain.',
      disambiguating: [topTwo[0].name, topTwo[1].name],
      axisSpread: 0,
    },
  };
}

/**
 * Determine whether the quiz should terminate.
 * Conditions (PRD §4.4 step 6):
 *   - Gap between #1 and #2 exceeds threshold AND at least MIN_QUESTIONS asked, OR
 *   - MAX_QUESTIONS reached, OR
 *   - No questions remaining in the pool
 */
export function shouldTerminate(state) {
  const questionsAsked = state.answered.length;

  if (state.remainingPool.length === 0) {
    return { done: true, reason: 'No more questions in the pool.' };
  }

  if (questionsAsked >= QUIZ_CONFIG.MAX_QUESTIONS) {
    return { done: true, reason: `Reached maximum of ${QUIZ_CONFIG.MAX_QUESTIONS} questions.` };
  }

  if (
    questionsAsked >= QUIZ_CONFIG.MIN_QUESTIONS &&
    state.confidenceGap >= QUIZ_CONFIG.CONFIDENCE_GAP_THRESHOLD
  ) {
    return {
      done: true,
      reason: `Confidence gap (${state.confidenceGap.toFixed(4)}) exceeds threshold (${QUIZ_CONFIG.CONFIDENCE_GAP_THRESHOLD}) after ${questionsAsked} questions.`,
    };
  }

  return { done: false, reason: null };
}

/**
 * Get the final quiz results.
 * Returns top 1-2 programs (include second only if within margin of first)
 * plus the full dimension score breakdown.
 */
export function getResults(state) {
  const rankings = state.rankings;
  const topPrograms = [];

  if (rankings.length >= 1) {
    topPrograms.push(rankings[0]);
  }

  // Include second program if within a small margin (half the confidence threshold)
  if (rankings.length >= 2) {
    const margin = QUIZ_CONFIG.CONFIDENCE_GAP_THRESHOLD / 2;
    if (rankings[0].similarity - rankings[1].similarity < margin) {
      topPrograms.push(rankings[1]);
    }
  }

  return {
    dimensionScores: { ...state.runningScore },
    recommendedPrograms: topPrograms,
    allRankings: rankings,
    confidenceGap: state.confidenceGap,
    questionsAnswered: state.answered.length,
    traversalPath: state.answered,
  };
}

// Re-export content for debug panel consumption
export { AXES, PROGRAM_VECTORS, QUESTION_BANK, QUIZ_CONFIG };
