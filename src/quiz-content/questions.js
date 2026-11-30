// questions.js
// The question bank for the ENET'Commence quiz. Sixteen questions,
// two per axis, so the adaptive selector has room to choose differently
// across sessions even when it lands on the same axis twice.
//
// All prompts and option labels are the text a real user will read.
// Kept short, plain, and natural. No em dashes anywhere in this file.

export const QUESTION_BANK = [
  // --- hw_sw ---
  {
    id: 'q_hwsw_1',
    axis: 'hw_sw',
    prompt: 'Would you rather design a circuit, or write the app that controls it?',
    options: [
      {
        label: 'The circuit itself, choosing every component',
        delta: { hw_sw: -0.30, dom_embedded: 0.15 },
      },
      {
        label: 'The app that makes it smart',
        delta: { hw_sw: 0.30, dom_data: 0.10 },
      },
    ],
  },
  {
    id: 'q_hwsw_2',
    axis: 'hw_sw',
    prompt: 'A device stops working. Are you more curious about the chip that failed, or the code that caused it?',
    options: [
      {
        label: 'The chip, I want to see what physically broke',
        delta: { hw_sw: -0.25, dom_embedded: 0.10 },
      },
      {
        label: 'The code, I want to trace the bug',
        delta: { hw_sw: 0.25, dom_data: 0.10 },
      },
    ],
  },

  // --- theory_applied ---
  {
    id: 'q_th_1',
    axis: 'theory_applied',
    prompt: 'Would you rather fully understand why a system works, or get it running fast for a client?',
    options: [
      {
        label: 'Understand why it works, even if it takes longer',
        delta: { theory_applied: -0.30, dom_data: 0.05 },
      },
      {
        label: 'Get it running fast, results matter more',
        delta: { theory_applied: 0.30, dom_industrial: 0.10 },
      },
    ],
  },
  {
    id: 'q_th_2',
    axis: 'theory_applied',
    prompt: 'In a group project, what part do you enjoy more, the research phase or the delivery phase?',
    options: [
      {
        label: 'Research, reading and understanding the problem first',
        delta: { theory_applied: -0.20 },
      },
      {
        label: 'Delivery, building and shipping something real',
        delta: { theory_applied: 0.20 },
      },
    ],
  },

  // --- work_style ---
  {
    id: 'q_ws_1',
    axis: 'work_style',
    prompt: 'Would you rather work alone on a hard technical problem, or coordinate a team on a big project?',
    options: [
      {
        label: 'Alone, deep focus without interruptions',
        delta: { work_style: -0.30 },
      },
      {
        label: 'With a team, dividing the work together',
        delta: { work_style: 0.30 },
      },
    ],
  },
  {
    id: 'q_ws_2',
    axis: 'work_style',
    prompt: 'On a factory visit, what catches your attention more, the machines on the floor or the dashboard in the office?',
    options: [
      {
        label: 'The machines on the floor',
        delta: { work_style: 0.20, dom_industrial: 0.15 },
      },
      {
        label: 'The dashboard in the office',
        delta: { work_style: -0.15, dom_data: 0.15 },
      },
    ],
  },

  // --- scale ---
  {
    id: 'q_sc_1',
    axis: 'scale',
    prompt: 'Would you rather optimize one small device to use less power, or manage a network serving thousands of users?',
    options: [
      {
        label: 'One small device, every detail matters',
        delta: { scale: -0.30, dom_embedded: 0.15 },
      },
      {
        label: 'A big network, serving lots of people',
        delta: { scale: 0.30, dom_telecom: 0.15 },
      },
    ],
  },
  {
    id: 'q_sc_2',
    axis: 'scale',
    prompt: 'Are you more drawn to a single robot arm, or a whole factory of connected machines?',
    options: [
      {
        label: 'One robot arm, mastering how it moves',
        delta: { scale: -0.20, dom_embedded: 0.10 },
      },
      {
        label: 'A whole factory, all systems connected',
        delta: { scale: 0.25, dom_industrial: 0.20 },
      },
    ],
  },

  // --- dom_telecom ---
  {
    id: 'q_dt_1',
    axis: 'dom_telecom',
    prompt: 'Are you curious how a phone call reaches someone on the other side of the world?',
    options: [
      {
        label: 'Yes, that really interests me',
        delta: { dom_telecom: 0.35 },
      },
      {
        label: 'Not really, other things interest me more',
        delta: { dom_telecom: -0.15, dom_data: 0.05 },
      },
    ],
  },
  {
    id: 'q_dt_2',
    axis: 'dom_telecom',
    prompt: 'Would working on mobile networks, cloud infrastructure, or telecom security sound exciting to you?',
    options: [
      {
        label: 'Yes, that sounds exciting',
        delta: { dom_telecom: 0.30 },
      },
      {
        label: 'Not particularly my thing',
        delta: { dom_telecom: -0.10 },
      },
    ],
  },

  // --- dom_embedded ---
  {
    id: 'q_de_1',
    axis: 'dom_embedded',
    prompt: 'Do you enjoy working with sensors, microcontrollers, and small circuit boards?',
    options: [
      {
        label: 'Yes, building small smart devices excites me',
        delta: { dom_embedded: 0.35 },
      },
      {
        label: 'Not especially',
        delta: { dom_embedded: -0.15, dom_data: 0.05 },
      },
    ],
  },
  {
    id: 'q_de_2',
    axis: 'dom_embedded',
    prompt: 'Would you rather design the chip inside a smart object, or the app that talks to it?',
    options: [
      {
        label: 'The chip inside it',
        delta: { dom_embedded: 0.30 },
      },
      {
        label: 'The app that talks to it',
        delta: { dom_embedded: -0.10, dom_data: 0.15 },
      },
    ],
  },

  // --- dom_industrial ---
  {
    id: 'q_di_1',
    axis: 'dom_industrial',
    prompt: 'Are you interested in automating factories, robots, or energy systems?',
    options: [
      {
        label: 'Yes, industrial automation excites me',
        delta: { dom_industrial: 0.35 },
      },
      {
        label: 'Not particularly',
        delta: { dom_industrial: -0.15 },
      },
    ],
  },
  {
    id: 'q_di_2',
    axis: 'dom_industrial',
    prompt: 'Would you enjoy programming a robot, or supervising a power grid?',
    options: [
      {
        label: 'Yes, either of those sounds great',
        delta: { dom_industrial: 0.30 },
      },
      {
        label: 'Not really drawn to that',
        delta: { dom_industrial: -0.10, dom_data: 0.05 },
      },
    ],
  },

  // --- dom_data ---
  {
    id: 'q_dd_1',
    axis: 'dom_data',
    prompt: 'Are you excited by the idea of training an AI model or exploring a large set of data?',
    options: [
      {
        label: 'Yes, data and AI fascinate me',
        delta: { dom_data: 0.35 },
      },
      {
        label: 'Not really my main interest',
        delta: { dom_data: -0.15 },
      },
    ],
  },
  {
    id: 'q_dd_2',
    axis: 'dom_data',
    prompt: 'Would you rather build a machine learning model, or manage the database it runs on?',
    options: [
      {
        label: 'Yes, working with data like that excites me',
        delta: { dom_data: 0.30 },
      },
      {
        label: 'Not really, other work interests me more',
        delta: { dom_data: -0.10 },
      },
    ],
  },
];
