// templates.js — HAND-AUTHORED CONTENT — result explanation templates.
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Deterministic fill-in-the-blank templates for the results screen.
// No LLM involved — pure string interpolation.
// This is content, not code — edit freely without touching the engine.

// Labels for each axis at different score levels
// Scores are 0..1 — "low" means < 0.4, "high" means > 0.6, "mid" otherwise
export const AXIS_LABELS = {
  hw_sw: {
    low: 'hardware and electronics',
    mid: 'a balance of hardware and software',
    high: 'software and programming',
  },
  theory_applied: {
    low: 'theoretical research and deep analysis',
    mid: 'a blend of theory and practice',
    high: 'hands-on applied work and industry projects',
  },
  work_style: {
    low: 'independent, focused work',
    mid: 'flexible collaboration',
    high: 'team-based, project-driven work',
  },
  scale: {
    low: 'embedded and low-level systems',
    mid: 'systems at various scales',
    high: 'large-scale networked systems',
  },
  dom_telecom: {
    low: null,  // null = don't mention this domain if score is low
    mid: null,
    high: 'telecommunications and signal processing',
  },
  dom_embedded: {
    low: null,
    mid: null,
    high: 'embedded systems and electronics',
  },
  dom_networks: {
    low: null,
    mid: null,
    high: 'networking, cybersecurity, and cloud infrastructure',
  },
  dom_software: {
    low: null,
    mid: null,
    high: 'software engineering and data systems',
  },
};

/**
 * Build a natural-language explanation from dimension scores and recommended programs.
 * Returns a string like:
 * "Your answers show a strong interest in software and programming, with a preference
 *  for hands-on applied work. You're drawn to networking and cloud infrastructure.
 *  This profile points to Industrial Computer Engineering (GII)."
 */
export function buildExplanation(dimensionScores, programs) {
  const traits = [];

  // Collect axis descriptions
  for (const [axis, labels] of Object.entries(AXIS_LABELS)) {
    const score = dimensionScores[axis] ?? 0.5;
    let level;
    if (score < 0.4) level = 'low';
    else if (score > 0.6) level = 'high';
    else level = 'mid';

    const label = labels[level];
    if (label) traits.push(label);
  }

  // Build the sentence
  let explanation = '';
  if (traits.length === 0) {
    explanation = 'Your answers show a well-balanced profile across all areas.';
  } else if (traits.length === 1) {
    explanation = `Your answers show a clear interest in ${traits[0]}.`;
  } else {
    const last = traits.pop();
    explanation = `Your answers show a strong interest in ${traits.join(', ')}, with a leaning toward ${last}.`;
  }

  // Add program recommendation
  if (programs.length === 1) {
    explanation += ` This profile points to **${programs[0].name}**.`;
  } else if (programs.length >= 2) {
    explanation += ` This profile fits well with both **${programs[0].name}** and **${programs[1].name}**. They're a close match for your interests.`;
  }

  return explanation;
}
