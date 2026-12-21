// Pure domain helpers and the fictional handwriting fixtures that stand in for OCR + grading.
const v = (text, score, rationale) => ({ text, score, rationale });

export const fixtures = {
  fr: {
    patterns: { a1: 'fzf', a2: 'ppf', a3: 'fff', a4: 'zpp', b1: 'fpf', b2: 'pzz', b3: 'fff', b4: 'fpp' },
    q: {
      fr1: { f: v('6/10 and 9/15', 2, 'Both fractions are equivalent to 3/5.'), p: v('6/10 and 8/15', 1, '6/10 is correct; 8/15 is not equivalent to 3/5.'), z: v('3/10 and 5/3', 0, 'Neither fraction is equivalent to 3/5.') },
      fr2: { f: v('8/12 + 3/12 = 11/12', 4, 'Finds the common denominator, converts both fractions and adds correctly.'), p: v('8/12 + 1/12 = 9/12', 2, 'Common denominator and the first conversion are correct; 1/4 is converted incorrectly.'), z: v('2/3 + 1/4 = 3/7', 0, 'Adds numerators and denominators separately; no common denominator is used.') },
      fr3: { f: v('18/24 = 3/4 (÷6)', 2, 'Divides by the highest common factor to reach 3/4.'), p: v('18/24 = 9/12', 1, 'Simplifies correctly but not to lowest terms.'), z: v('18/24 = 1/6', 0, 'The result is not equal to 18/24.') },
    },
  },
  rn: {
    patterns: { a1: 'fzf', a2: 'fpf', a3: 'pfp', a4: 'zpf', b1: 'fpp', b2: 'pzf', b3: 'fff' },
    flags: { a2: { q: 2, text: '3/4 = ?/8; 3/4 is larger', score: 1, confidence: 0.58, rationale: 'One digit in the conversion could not be read confidently. The stated conclusion earns one draft point; compare with the sheet.' } },
    q: {
      rn1: { f: v('25 ÷ 5 = 5; 5 × 3 = 15', 3, 'Divides the quantity into fifths and takes three. All three steps are present.'), p: v('25 ÷ 5 = 5. Answer: 5', 1, 'Finds one fifth but does not multiply by three.'), z: v('3/5 × 25 = 3/125', 0, 'Multiplies the denominator instead of finding a fraction of the quantity.') },
      rn2: { f: v('2/3 = 8/12; 1/4 = 3/12; 8/12 − 3/12 = 5/12', 4, 'Uses twelfths, converts both fractions and subtracts correctly.'), p: v('12 is common. 2/3 = 8/12; 1/4 = 1/12; 8/12 − 1/12 = 7/12', 2, 'Common denominator and conversion of 2/3 are correct; 1/4 and the final difference are not.'), z: v('2/3 − 1/4 = (2 − 1)/(3 − 4) = −1', 0, 'No common denominator; numerators and denominators are subtracted separately.') },
      rn3: { f: v('3/4 = 6/8; 3/4 is larger', 3, 'Uses equal denominators, compares numerators and reaches the right conclusion.'), p: v('3/4 is larger because 4 is smaller than 8', 1, 'The choice is correct but the reasoning is not sufficient. Show the conversion.'), z: v('5/8 is larger because 8 is bigger than 4', 0, 'Compares denominators only and chooses the smaller fraction.') },
    },
  },
  int: {
    patterns: { a1: 'ffp', a2: 'pff', a3: 'fff', a4: 'zpf', b1: 'fzf', b2: 'ppz', b3: 'fff', b4: 'fpf' },
    q: {
      int1: { f: v('(−7) + 12 = 5', 2, 'Correct sum with the correct sign.'), p: v('12 − 7 = 5 so −5', 1, 'Finds the difference 5 but gives the wrong sign.'), z: v('(−7) + 12 = −19', 0, 'Treats the sum as adding two negatives.') },
      int2: { f: v('4 − (−9) = 4 + 9 = 13', 2, 'Rewrites subtracting a negative as adding a positive.'), p: v('4 + 9 = 12', 1, 'Correct method but an arithmetic slip.'), z: v('4 − (−9) = −5', 0, 'Subtracts 9 instead of adding it.') },
      int3: { f: v('(−6) × (−3) = 18', 2, 'Correct product; negative × negative is positive.'), p: v('6 × 3 = 18, answer −18', 1, 'Correct magnitude but the wrong sign.'), z: v('(−6) × (−3) = −9', 0, 'Adds instead of multiplying.') },
    },
  },
  sci: {
    patterns: { a1: 'fp', a2: 'ff', a3: 'pf', a4: 'zp', b1: 'ff', b2: 'pz', b3: 'fp', b4: 'ff' },
    q: {
      sc1: { f: v('Luminous: the Sun. Non-luminous: the Moon.', 2, 'One correct example of each.'), p: v('Luminous: torch. Non-luminous: lit candle.', 1, 'Torch is correct; a lit candle is luminous.'), z: v('Luminous: mirror. Non-luminous: bulb.', 0, 'Both examples are incorrect.') },
      sc2: { f: v('Light travels in straight lines, so an opaque object blocks it and a dark area forms behind it.', 3, 'States straight-line travel, an opaque object and blocked light.'), p: v('The object blocks the light.', 1, 'Mentions blocking but not straight-line travel or opacity.'), z: v('Shadows form because objects are dark.', 0, 'Does not refer to light being blocked.') },
    },
  },
};

export const AGENTS = [
  ['Page check', 'Detects pages, orientation and blur in each scan.'],
  ['Handwriting reader', 'Transcribes handwriting question by question (OCR).'],
  ['Answer mapper', 'Links each answer to its question and student.'],
  ['Rubric grader', 'Suggests marks against your answer key and criteria.'],
  ['Insight writer', 'Drafts strengths, gaps and next steps.'],
  ['Quality check', 'Flags low-confidence readings for teacher attention.'],
];

export function draftItems(a, sid) {
  const fx = fixtures[a.id];
  const pattern = fx?.patterns[sid];
  return a.questions.map((q, i) => {
    const variant = pattern && fx.q[q.id]?.[pattern[i]];
    if (!variant) {
      return { paper: '', text: '', confidence: null, suggestion: null, score: null, rationale: 'No handwriting fixture exists for this question in the demo, so no AI suggestion was drafted. Mark it against your criteria.', feedback: '', reviewed: false };
    }
    const flag = fx.flags?.[sid]?.q === i ? fx.flags[sid] : null;
    const confidence = flag ? flag.confidence : Number((0.88 + ((i * 5 + sid.charCodeAt(1)) % 11) / 100).toFixed(2));
    const pick = flag ?? variant;
    return { paper: variant.text, text: pick.text, confidence, suggestion: pick.score, score: pick.score, rationale: pick.rationale, feedback: pick.rationale, reviewed: false };
  });
}

export const maxMarks = (a) => a.questions.reduce((sum, q) => sum + q.marks, 0);
export const totalOf = (sub) => (sub.items ?? []).reduce((sum, item) => sum + (item.score ?? 0), 0);

export function describe(a, items) {
  const strong = a.questions.filter((q, i) => items[i].score === q.marks);
  const gaps = a.questions.filter((q, i) => items[i].score < q.marks);
  return [
    strong.length ? `Secure in this assessment: ${strong.map((q) => q.concept.toLowerCase()).join(', ')}.` : 'No concept reached full credit in this assessment.',
    gaps.length ? `Next step for ${gaps[0].concept.toLowerCase()}: ${gaps[0].practice || 'review this concept with the teacher.'}` : 'Next step: explain one solution using a second method.',
  ].join(' ');
}

export function familyText(a, s, sub, teacherName) {
  const gap = a.questions.find((q, i) => sub.items[i].score < q.marks);
  const first = s.name.split(' ')[0];
  const lead = sub.sent?.length ? 'Updated result after a re-check. ' : '';
  return `Namaste! ${lead}${first} scored ${totalOf(sub)}/${maxMarks(a)} in ${a.subject}: ${a.title}.\n\n${sub.summary}\n\nAt home: ${gap?.practice || `ask ${first} to explain one answer in their own words.`}\n\n— ${teacherName}`;
}
