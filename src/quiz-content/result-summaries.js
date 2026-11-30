// result-summaries.js
// Short, plain language descriptions shown on the quiz result screen,
// one per program. Written by hand from the real ENET'Com program
// documents. Keep these brief. No em dashes.
//
// `summary` is the main text shown under the program name.
// `specializations` lists the real third year options for that program,
// shown as a short reference list, not full descriptions.

export const RESULT_SUMMARIES = {
  gt: {
    name: 'Telecommunications Engineering (GT)',
    summary:
      'This program is about how information travels. You will work on signal processing, networks, and the services that run on top of them, from mobile data to secure communication. In the third year you pick a specialty and go deeper.',
    specializations: [
      'Telecom Technologies and Services',
      'Cybersecurity',
      'Networks and Cloud Infrastructure',
      'Automotive Connectivity',
    ],
  },
  gec: {
    name: 'Electronic and Communication Systems Engineering (GEC)',
    summary:
      'This program is about building the physical devices behind smart technology, from the circuit board up. You will design embedded systems, connected objects, and intelligent electronics, with real hands on projects every semester.',
    specializations: [
      'Embedded Systems',
      'Connected Systems',
      'Intelligent Electronic Systems',
    ],
  },
  gii: {
    name: 'Industrial Computer Engineering (GII)',
    summary:
      'This program sits between computing and industry. You will learn to automate machines, supervise industrial networks, and bring AI and IoT into factories and energy systems. It is a hands on, field oriented degree.',
    specializations: [
      'Industrial Control and Robotics',
      'Intelligent and Interconnected Systems',
      'Energy Systems Supervision',
    ],
  },
  idsd: {
    name: 'Data Engineering and Decision Systems (IDSD)',
    summary:
      'This program is about turning raw data into decisions. You will work with statistics, machine learning, and large scale data tools, moving from collecting information to building models that make sense of it.',
    specializations: [
      'Data Science',
      'Data Engineering',
    ],
  },
};
