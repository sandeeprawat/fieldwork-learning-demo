import { describe, draftItems, familyText } from './model.js';

const q = (id, prompt, concept, marks, answer, criterion, practice) => ({ id, prompt, concept, marks, answer, criterion, practice });
const at = (day, time = '10:00') => `${day}T${time}:00+05:30`;
const guardian = (name, relation, extra = {}) => ({ name, relation, channel: 'WhatsApp', language: 'English', consent: true, ...extra });

function assessments() {
  return [
    {
      id: 'fr', title: 'Fractions Unit Test', subject: 'Mathematics', teacher: 't1', type: 'Unit test', sections: ['7A', '7B'], due: '2026-11-20', mode: 'scan', language: 'English',
      instructions: 'Answer all questions. Show your working.', status: 'published', createdAt: at('2026-11-14'), publishedAt: at('2026-11-14'), releasedAt: at('2026-11-24'), processing: null, paperFile: { name: 'fractions-unit-test.pdf' },
      questions: [
        q('fr1', 'Write two fractions equivalent to 3/5.', 'Equivalent fractions', 2, '6/10, 9/15 (any two)', '1 point for each correct equivalent fraction.', 'Multiply 3/5 by 2/2, 3/3 and 4/4 and check with fraction strips.'),
        q('fr2', 'Add 2/3 + 1/4.', 'Adding unlike denominators', 4, '11/12', '1 point for the common denominator 12; 1 for each correct conversion; 1 for 11/12.', 'Find the LCM of both denominators before adding; model 2/3 + 1/4 with fraction strips.'),
        q('fr3', 'Simplify 18/24.', 'Simplifying fractions', 2, '3/4', '1 point for dividing by a common factor; 1 for the lowest terms 3/4.', 'List the factors of the numerator and denominator and divide by the highest common factor.'),
      ],
    },
    {
      id: 'sci', title: 'Light and Shadows Test', subject: 'Science', teacher: 't2', type: 'Unit test', sections: ['7A', '7B'], due: '2026-11-28', mode: 'scan', language: 'English',
      instructions: 'Answer in full sentences.', status: 'published', createdAt: at('2026-11-21'), publishedAt: at('2026-11-21'), releasedAt: at('2026-12-02'), processing: null, paperFile: null,
      questions: [
        q('sc1', 'Name one luminous and one non-luminous object.', 'Luminous objects', 2, 'Luminous: Sun, bulb, torch. Non-luminous: Moon, book, mirror.', '1 point for a correct luminous object; 1 for a correct non-luminous object.', 'Sort ten household objects into luminous and non-luminous groups.'),
        q('sc2', 'Explain why a shadow forms.', 'Shadow formation', 3, 'Light travels in straight lines; an opaque object blocks it.', '1 point each for straight-line travel, an opaque object, and blocked light forming the shadow.', 'Use a torch and a toy to show how moving the light changes the shadow.'),
      ],
    },
    {
      id: 'rn', title: 'Rational Numbers Check-in', subject: 'Mathematics', teacher: 't1', type: 'Quiz', sections: ['7A', '7B'], due: '2026-12-16', mode: 'scan', language: 'English',
      instructions: 'Show your method for every question.', status: 'published', createdAt: at('2026-12-10'), publishedAt: at('2026-12-10'), releasedAt: null, processing: null, paperFile: null,
      questions: [
        q('rn1', 'Find 3/5 of 25. Show your method.', 'Fraction of a quantity', 3, '15', '1 point for 25 ÷ 5 = 5; 1 for multiplying by 3; 1 for obtaining 15.', 'Draw 25 circles in five equal groups and shade three groups.'),
        q('rn2', 'Subtract 2/3 − 1/4. Show your working.', 'Common denominators', 4, '5/12', '1 point for a common denominator; 1 each for converting both fractions; 1 for subtracting to get 5/12.', 'Use fraction strips to rewrite thirds and quarters as twelfths before subtracting.'),
        q('rn3', 'Which is larger, 5/8 or 3/4? Explain.', 'Comparing fractions', 3, '3/4', '1 point for rewriting 3/4 as 6/8; 1 for comparing numerators; 1 for choosing 3/4.', 'Place 5/8 and 6/8 on the same number line and explain which sits farther right.'),
      ],
    },
    {
      id: 'int', title: 'Integers Homework', subject: 'Mathematics', teacher: 't1', type: 'Homework', sections: ['7A', '7B'], due: '2026-12-24', mode: 'student-upload', language: 'English',
      instructions: 'Solve on paper, then photograph every page clearly and submit.', status: 'published', createdAt: at('2026-12-18'), publishedAt: at('2026-12-18'), releasedAt: null, processing: null, paperFile: null,
      questions: [
        q('int1', 'Evaluate (−7) + 12.', 'Adding integers', 2, '5', '1 point for the method; 1 for the correct signed answer.', 'Use a number line: start at −7 and move 12 steps right.'),
        q('int2', 'Evaluate 4 − (−9).', 'Subtracting integers', 2, '13', '1 point for rewriting as addition; 1 for 13.', 'Rewrite subtracting a negative as adding a positive, then check on a number line.'),
        q('int3', 'Evaluate (−6) × (−3).', 'Multiplying integers', 2, '18', '1 point for the magnitude 18; 1 for the positive sign.', 'Practise sign rules with a table of products of positive and negative numbers.'),
      ],
    },
    {
      id: 'alg', title: 'Algebraic Expressions Quiz', subject: 'Mathematics', teacher: 't1', type: 'Quiz', sections: ['7A'], due: '2027-01-08', mode: 'student-upload', language: 'English',
      instructions: '', status: 'draft', createdAt: at('2026-12-20'), publishedAt: null, releasedAt: null, processing: null, paperFile: null,
      questions: [
        q('alg1', 'Simplify 3x + 5x − 2x.', 'Like terms', 2, '6x', '1 point for combining coefficients; 1 for 6x.', 'Group like terms with coloured underlines before adding coefficients.'),
        q('alg2', 'Find the value of 2a + 3 when a = 4.', 'Substitution', 2, '11', '1 point for substituting 4; 1 for 11.', 'Substitute values into three simple expressions and check by working backwards.'),
      ],
    },
  ];
}

export function seedState() {
  const staff = [
    { id: 't1', name: 'Ms. Asha Varma', role: 'Teacher', subjects: ['Mathematics'], sections: ['7A', '7B'] },
    { id: 't2', name: 'Mr. Kiran Rao', role: 'Teacher', subjects: ['Science'], sections: ['7A', '7B'] },
    { id: 'l1', name: 'Dr. Meera Iyer', role: 'Principal', subjects: [], sections: [] },
    { id: 'ad1', name: 'Ravi Kumar', role: 'School admin', subjects: [], sections: [] },
  ];
  const students = [
    { id: 'a1', name: 'Ira Sen', section: '7A', roll: '01', guardian: guardian('Rupa Sen', 'Mother') },
    { id: 'a2', name: 'Dev Rao', section: '7A', roll: '02', guardian: guardian('Suresh Rao', 'Father', { language: 'Telugu' }) },
    { id: 'a3', name: 'Mira Paul', section: '7A', roll: '03', guardian: guardian('Anita Paul', 'Mother') },
    { id: 'a4', name: 'Kabir Nair', section: '7A', roll: '04', guardian: guardian('Lakshmi Nair', 'Grandmother', { channel: 'SMS' }) },
    { id: 'b1', name: 'Neel Shah', section: '7B', roll: '01', guardian: guardian('Hetal Shah', 'Mother') },
    { id: 'b2', name: 'Tara Das', section: '7B', roll: '02', guardian: guardian('Bikash Das', 'Father') },
    { id: 'b3', name: 'Avi Roy', section: '7B', roll: '03', guardian: guardian('Priya Roy', 'Mother', { channel: 'Email' }) },
    { id: 'b4', name: 'Zoya Khan', section: '7B', roll: '04', guardian: guardian('Imran Khan', 'Father', { consent: false }) },
  ];
  const list = assessments();
  const byId = Object.fromEntries(list.map((a) => [a.id, a]));
  const subs = {};
  const pages = (a, s) => [{ name: `${a.id}-${s.section}-${s.roll}-p1.jpg` }];

  const evaluated = (a, s, status, day) => {
    const items = draftItems(a, s.id).map((item) => (status === 'approved' ? { ...item, reviewed: true } : item));
    return {
      status, by: a.mode === 'scan' ? 'teacher' : 'student', pages: pages(a, s), submittedAt: at(day, '15:00'), evaluatedAt: at(day, '18:00'),
      items, summary: status === 'approved' ? describe(a, items) : '', released: false, message: null, sent: [],
    };
  };

  for (const id of ['fr', 'sci']) {
    const a = byId[id];
    subs[id] = {};
    for (const s of students) {
      const sub = evaluated(a, s, 'approved', a.due);
      sub.approvedAt = at(a.due, '19:00');
      sub.released = true;
      sub.releasedAt = a.releasedAt;
      sub.seenByStudent = true;
      if (id === 'fr' && s.guardian.consent) {
        sub.sent.push({ text: familyText(a, s, sub, 'Ms. Asha Varma'), at: at('2026-11-24', '18:00'), channel: s.guardian.channel, ack: ['a3', 'b1', 'b3'].includes(s.id), ackAt: ['a3', 'b1', 'b3'].includes(s.id) ? at('2026-11-25', '08:30') : null });
      }
      subs[id][s.id] = sub;
    }
  }

  subs.rn = {};
  for (const s of students) {
    if (s.id === 'b4') { subs.rn[s.id] = { status: 'absent' }; continue; }
    const sub = evaluated(byId.rn, s, ['a3', 'b1'].includes(s.id) ? 'approved' : 'review', '2026-12-16');
    if (sub.status === 'approved') sub.approvedAt = at('2026-12-18', '16:00');
    subs.rn[s.id] = sub;
  }

  subs.int = {};
  for (const s of students.filter(({ id }) => ['a3', 'a4', 'b1', 'b3'].includes(id))) {
    subs.int[s.id] = { status: 'submitted', by: 'student', pages: [{ name: 'IMG_2041.jpg' }, { name: 'IMG_2042.jpg' }], submittedAt: at('2026-12-20', '19:10') };
  }

  return {
    version: 2,
    session: { teacherId: 't1', studentId: 'a1', childId: 'a1' },
    school: { name: 'Fernhill Public School', city: 'Visakhapatnam', year: '2026–27' },
    settings: { flagThreshold: 0.8, allowRechecks: true, retentionDays: 365, pseudonymise: true },
    sections: ['7A', '7B'],
    staff, students, assessments: list, subs,
    requests: [{ id: 'r1', aid: 'fr', sid: 'b2', q: 0, from: 'student', reason: 'I wrote 9/15 as my second fraction. Please check Q1 again.', status: 'open', response: '', at: at('2026-11-26', '17:20') }],
    threads: [{ id: 'th1', sid: 'a1', teacher: 't1', messages: [{ from: 'parent', text: 'Thank you for the fractions update. Which practice should Ira do this week?', at: at('2026-11-25', '20:05') }] }],
    practice: [{ id: 'p1', aid: 'fr', q: 1, concept: 'Adding unlike denominators', activity: byId.fr.questions[1].practice, sids: ['a1', 'a2', 'a4', 'b1', 'b2', 'b4'], done: ['a2'], due: '2026-12-05', assignedAt: at('2026-11-25') }],
    audit: [
      { at: at('2026-11-24', '18:00'), actor: 'Ms. Asha Varma', action: 'Family updates sent', detail: 'Fractions Unit Test · 7 updates (simulated)' },
      { at: at('2026-11-24', '17:30'), actor: 'Ms. Asha Varma', action: 'Results released', detail: 'Fractions Unit Test · 8 results' },
      { at: at('2026-11-14', '09:00'), actor: 'Ravi Kumar', action: 'Roster imported', detail: 'Sections 7A, 7B · 8 students' },
    ],
  };
}
