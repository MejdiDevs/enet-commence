// axes.js
// The coordinate system for the quiz. Every program vector and every
// question delta must key off exactly these axes.
//
// Four axes represent ENET'Com's four engineering programs (domain axes).
// Four axes represent general traits that help tell close programs apart.

export const AXES = [
  { key: 'hw_sw', label: 'Hardware and Software' },
  { key: 'theory_applied', label: 'Theory and Applied Work' },
  { key: 'work_style', label: 'Solo Work and Team Work' },
  { key: 'scale', label: 'Small Devices and Large Systems' },
  { key: 'dom_telecom', label: 'Telecommunications', domain: true },
  { key: 'dom_embedded', label: 'Electronics and Embedded Systems', domain: true },
  { key: 'dom_industrial', label: 'Industrial Computing and Automation', domain: true },
  { key: 'dom_data', label: 'Data Engineering and AI', domain: true },
];
