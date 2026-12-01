// Sample student "Maya" — clearly labelled as sample history in the UI.
// Each attempt: topic, days ago, and answers as [questionIndex, correct, givenAnswer].
module.exports = {
  profile: { name: "Maya", grade: 11, subjects: ["physics", "math", "chemistry", "biology"], style: "steps", personality: "friendly", pace: "balanced", sample: true },
  attempts: [
    { topicId: "g11-math-quadratics", daysAgo: 9, answers: [[0, false, "(−5, 1)"], [1, true], [2, true], [3, false, "−31"], [5, true]] },
    { topicId: "g11-chem-stoich", daysAgo: 6, answers: [[0, true], [1, true], [3, false, "O₂"], [4, false, "Because it has less mass so it runs out"], [5, false, "16"]] },
    { topicId: "g11-math-quadratics", daysAgo: 4, answers: [[0, true], [1, true], [2, true], [4, false, "The roots are negative"], [5, true]] },
    { topicId: "g11-bio-genetics", daysAgo: 2, answers: [[0, true], [1, true], [2, true], [3, true], [5, true]] }
  ],
  flash: [
    { topicId: "g11-chem-stoich", daysAgo: 5, known: 3, total: 5 },
    { topicId: "g11-bio-genetics", daysAgo: 2, known: 5, total: 5 }
  ]
};
