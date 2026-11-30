// program-vectors.js
// Where each ENET'Com program sits in the axis space, from 0 to 1 on
// every axis in axes.js. Values are set by hand based on the real
// program documents (curriculum, options, and stated career outcomes).
//
// program_id matches the id used in the programs table from the chat
// agent PRD, so both systems refer to the same program consistently.

export const PROGRAM_VECTORS = [
  {
    program_id: 'gt',
    name: 'Telecommunications Engineering (GT)',
    short_name: 'GT',
    vector: {
      hw_sw: 0.55,
      theory_applied: 0.55,
      work_style: 0.55,
      scale: 0.85,
      dom_telecom: 0.95,
      dom_embedded: 0.35,
      dom_industrial: 0.25,
      dom_data: 0.35,
    },
  },
  {
    program_id: 'gec',
    name: 'Electronic and Communication Systems Engineering (GEC)',
    short_name: 'GEC',
    vector: {
      hw_sw: 0.25,
      theory_applied: 0.45,
      work_style: 0.40,
      scale: 0.25,
      dom_telecom: 0.45,
      dom_embedded: 0.95,
      dom_industrial: 0.35,
      dom_data: 0.35,
    },
  },
  {
    program_id: 'gii',
    name: 'Industrial Computer Engineering (GII)',
    short_name: 'GII',
    vector: {
      hw_sw: 0.45,
      theory_applied: 0.75,
      work_style: 0.65,
      scale: 0.65,
      dom_telecom: 0.20,
      dom_embedded: 0.55,
      dom_industrial: 0.95,
      dom_data: 0.50,
    },
  },
  {
    program_id: 'idsd',
    name: 'Data Engineering and Decision Systems (IDSD)',
    short_name: 'IDSD',
    vector: {
      hw_sw: 0.90,
      theory_applied: 0.40,
      work_style: 0.35,
      scale: 0.60,
      dom_telecom: 0.15,
      dom_embedded: 0.15,
      dom_industrial: 0.30,
      dom_data: 0.95,
    },
  },
];
