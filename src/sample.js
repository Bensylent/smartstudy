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
  ],
  // Maya's own notes in My Materials, with sets Claude made in advance. build.js checks every quote.
  material: {
    id: "sample-moles", title: "Chemistry: moles and limiting reagents", subject: "chemistry", daysAgo: 4,
    text: `# The mole

Chemists need a way to count particles. Atoms, molecules and ions are far too small to count one by one, and even a drop of water contains an enormous number of them. So chemists count particles in groups, in the same way a baker counts eggs in dozens.

A mole is the amount of substance that contains 6.022 × 10²³ particles. This number is called Avogadro’s number, or the Avogadro constant, after the Italian scientist Amedeo Avogadro. The symbol for the mole is mol, and the symbol for amount of substance is n.

The particles can be anything you choose to count. One mole of carbon atoms contains 6.022 × 10²³ carbon atoms. One mole of water molecules contains 6.022 × 10²³ water molecules. One mole of sodium chloride contains 6.022 × 10²³ formula units of NaCl. Always say which particle you mean, because one mole of oxygen molecules (O₂) contains two moles of oxygen atoms.

The mole is a counting unit, like a dozen. A dozen eggs and a dozen elephants are both 12 items, even though their masses are very different. In the same way, one mole of hydrogen atoms and one mole of lead atoms contain the same number of atoms, but they have very different masses.

To change between moles and particles, use the formula N = n × Nₐ, where N is the number of particles, n is the amount in moles and Nₐ is Avogadro’s number. For example, 2.00 mol of water contains 2.00 × 6.022 × 10²³ = 1.20 × 10²⁴ water molecules. To go the other way, divide the number of particles by Avogadro’s number.

Worked example: how many moles of iron are in 3.011 × 10²³ iron atoms? Use n = N / Nₐ, so n = 3.011 × 10²³ / 6.022 × 10²³ = 0.500 mol of iron. Notice that the powers of ten cancel, which makes the division much easier than it first looks. A quick check helps too: 3.011 is exactly half of 6.022, so the answer should be half a mole.

Why this number? It was chosen so that the mass of one mole of a substance in grams has the same value as its relative atomic or molecular mass. This link is what makes the mole so useful in the lab, where we measure substances by weighing them, not by counting them.

# Molar mass

Molar mass is the mass of one mole of a substance. Its unit is grams per mole, written g/mol, and its symbol is M.

For an element, the molar mass in g/mol is the same as its relative atomic mass on the periodic table. Hydrogen has a relative atomic mass of 1.0, so the molar mass of hydrogen atoms is 1.0 g/mol. Carbon is 12.0 g/mol and oxygen is 16.0 g/mol.

For a compound, add up the molar masses of all the atoms in the formula. Water, H₂O, has two hydrogen atoms and one oxygen atom, so its molar mass is 2 × 1.0 + 16.0 = 18.0 g/mol. Carbon dioxide, CO₂, is 12.0 + 2 × 16.0 = 44.0 g/mol. Sodium chloride, NaCl, is 23.0 + 35.5 = 58.5 g/mol.

Be careful with elements that exist as molecules. Oxygen gas is made of O₂ molecules, so the molar mass of oxygen gas is 2 × 16.0 = 32.0 g/mol, not 16.0 g/mol. Hydrogen gas, H₂, is 2.0 g/mol for the same reason.

Moles, mass and molar mass are linked by one formula: n = m / M, where n is the amount in moles, m is the mass in grams and M is the molar mass in g/mol. You can rearrange it to find the mass, m = n × M, or the molar mass, M = m / n.

Worked example: how many moles are in 36.0 g of water? The molar mass of water is 18.0 g/mol, so n = 36.0 / 18.0 = 2.00 mol. Then, using Avogadro’s number, the sample contains 2.00 × 6.022 × 10²³ = 1.20 × 10²⁴ molecules.

Worked example: what is the mass of 0.250 mol of carbon dioxide? Rearrange the formula to m = n × M. The molar mass of CO₂ is 44.0 g/mol, so m = 0.250 × 44.0 = 11.0 g. Another example: 5.85 g of sodium chloride is n = 5.85 / 58.5 = 0.100 mol of NaCl. In each case, write down the formula, put in the numbers with their units, and check that the units work out to the one you want.

A common mistake is to use the mass of one atom of an element when the substance is a compound or a molecule. Always work out the molar mass from the full formula first, then use n = m / M.

# Limiting reagents

A balanced equation tells you the ratio in which substances react, counted in moles, not in grams. The numbers in front of each formula are called coefficients, and they give the mole ratio.

For example, hydrogen burns in oxygen to make water: 2H₂ + O₂ → 2H₂O. The mole ratio is 2 : 1 : 2. This means 2 mol of hydrogen reacts with 1 mol of oxygen to make 2 mol of water.

In a real reaction, the reactants are rarely mixed in exactly this ratio. One reactant is used up first, and the reaction stops when it runs out. The limiting reagent is the reactant that is used up first, so it limits how much product can form. Any other reactant is the excess reagent, and some of it is left over at the end.

To find the limiting reagent, follow these steps. First, change the mass of each reactant into moles with n = m / M. Second, use the mole ratio to work out how much of the other reactant each one needs. Third, compare what you need with what you have. The reactant that runs short is the limiting reagent.

Worked example: 4.0 g of hydrogen reacts with 48.0 g of oxygen. Hydrogen gas is 2.0 g/mol, so n = 4.0 / 2.0 = 2.0 mol of H₂. Oxygen gas is 32.0 g/mol, so n = 48.0 / 32.0 = 1.5 mol of O₂. From the ratio, 2.0 mol of H₂ needs only 1.0 mol of O₂. We have 1.5 mol of O₂, which is more than enough, so oxygen is in excess and hydrogen is the limiting reagent.

The theoretical yield is the largest amount of product that can form, calculated from the limiting reagent. In the example, 2.0 mol of H₂ makes 2.0 mol of H₂O, because the ratio of hydrogen to water is 2 : 2. Water is 18.0 g/mol, so the theoretical yield is 2.0 × 18.0 = 36.0 g of water. The 0.5 mol of oxygen that did not react, which is 16.0 g, is left over.

The reactant with the smaller mass is not always the limiting reagent. Suppose 10.0 g of hydrogen reacts with 32.0 g of oxygen. That is 5.0 mol of H₂ and 1.0 mol of O₂. The 1.0 mol of O₂ needs only 2.0 mol of H₂, so this time oxygen runs out first and is the limiting reagent, even though there is more of it by mass. Always compare moles using the mole ratio, never masses.

You can check your answer with the law of conservation of mass. In the first example, 4.0 g + 48.0 g = 52.0 g of reactants, and 36.0 g of water plus 16.0 g of leftover oxygen is also 52.0 g. If your totals don’t match, look again at your mole ratio.

In a real experiment, the actual yield, the amount of product you collect, is usually less than the theoretical yield. Some product is lost when it is moved between containers, and some reactions don’t go all the way to completion. The percentage yield compares the two: percentage yield = actual yield / theoretical yield × 100%. If you collected 32.4 g of water when the theoretical yield was 36.0 g, the percentage yield would be 32.4 / 36.0 × 100 = 90%.`,
    sets: {
      cards: [
        { f: "What is a mole?", b: "The amount of substance that contains 6.022 × 10²³ particles.", c: "The mole", quote: "A mole is the amount of substance that contains 6.022 × 10²³ particles.", src: "sample" },
        { f: "What is Avogadro’s number?", b: "6.022 × 10²³, the number of particles in one mole.", c: "The mole", quote: "This number is called Avogadro’s number, or the Avogadro constant", src: "sample" },
        { f: "Why do chemists count in moles?", b: "Particles are far too small and too many to count one by one, so they are counted in groups, like eggs in dozens.", c: "The mole", quote: "Atoms, molecules and ions are far too small to count one by one", src: "sample" },
        { f: "How do you change moles into particles?", b: "Multiply by Avogadro’s number: N = n × Nₐ.", c: "The mole", quote: "use the formula N = n × Nₐ, where N is the number of particles", src: "sample" },
        { f: "What is molar mass?", b: "The mass of one mole of a substance, in g/mol. Its symbol is M.", c: "Molar mass", quote: "Molar mass is the mass of one mole of a substance.", src: "sample" },
        { f: "Molar mass of water, H₂O", b: "2 × 1.0 + 16.0 = 18.0 g/mol", c: "Molar mass", quote: "so its molar mass is 2 × 1.0 + 16.0 = 18.0 g/mol", src: "sample" },
        { f: "Why is oxygen gas 32.0 g/mol and not 16.0 g/mol?", b: "Oxygen gas is made of O₂ molecules, so you count two oxygen atoms: 2 × 16.0.", c: "Molar mass", quote: "Oxygen gas is made of O₂ molecules, so the molar mass of oxygen gas is 2 × 16.0 = 32.0 g/mol", src: "sample" },
        { f: "The formula that links moles, mass and molar mass", b: "n = m / M (moles = mass ÷ molar mass)", c: "Molar mass", quote: "Moles, mass and molar mass are linked by one formula: n = m / M", src: "sample" },
        { f: "What does a balanced equation’s mole ratio tell you?", b: "The ratio in which substances react, counted in moles, not grams. It comes from the coefficients.", c: "Limiting reagents", quote: "A balanced equation tells you the ratio in which substances react, counted in moles, not in grams.", src: "sample" },
        { f: "What is the limiting reagent?", b: "The reactant that is used up first, so it limits how much product can form.", c: "Limiting reagents", quote: "The limiting reagent is the reactant that is used up first, so it limits how much product can form.", src: "sample" },
        { f: "Is the reactant with the smaller mass always limiting?", b: "No. Compare moles using the mole ratio, never masses.", c: "Limiting reagents", quote: "The reactant with the smaller mass is not always the limiting reagent.", src: "sample" },
        { f: "What is the theoretical yield?", b: "The largest amount of product that can form, worked out from the limiting reagent.", c: "Limiting reagents", quote: "The theoretical yield is the largest amount of product that can form, calculated from the limiting reagent.", src: "sample" }
      ],
      test: [
        { type: "mcq", level: "intro", c: "The mole", q: "How many particles are in one mole of a substance?", o: ["6.022 × 10²³", "12", "1,000", "6.022 × 10²"], a: 0, why: "A mole is a counting unit, like a dozen, but much bigger: 6.022 × 10²³ particles of whatever you are counting.", mis: "", hint: "Look for Avogadro’s number in your notes.", quote: "A mole is the amount of substance that contains 6.022 × 10²³ particles.", src: "sample" },
        { type: "mcq", tf: true, level: "intro", c: "Molar mass", q: "True or false: one mole of oxygen gas (O₂) has a mass of 16.0 g.", o: ["True", "False"], a: 1, why: "Oxygen gas is made of O₂ molecules, so its molar mass is 2 × 16.0 = 32.0 g/mol. One mole has a mass of 32.0 g.", mis: "16.0 g/mol is the molar mass of oxygen atoms. Oxygen gas is O₂, so count both atoms.", hint: "How many oxygen atoms are in one O₂ molecule?", quote: "Oxygen gas is made of O₂ molecules, so the molar mass of oxygen gas is 2 × 16.0 = 32.0 g/mol", src: "sample" },
        { type: "num", level: "core", c: "Molar mass", q: "How many moles are in 36.0 g of water? The molar mass of water is 18.0 g/mol.", a: 2, unit: "mol", tol: 0.02, working: "n = m / M = 36.0 / 18.0 = 2.00", why: "n = m / M = 36.0 g ÷ 18.0 g/mol = 2.00 mol.", mis: "", hint: "Use n = m / M and divide the mass by the molar mass.", quote: "The molar mass of water is 18.0 g/mol, so n = 36.0 / 18.0 = 2.00 mol.", src: "sample" },
        { type: "mcq", level: "core", c: "Limiting reagents", q: "In 2H₂ + O₂ → 2H₂O, how many moles of O₂ react with 2.0 mol of H₂?", o: ["1.0 mol", "2.0 mol", "4.0 mol", "0.5 mol"], a: 0, why: "The mole ratio of H₂ to O₂ is 2 : 1, so 2.0 mol of H₂ needs half as much O₂: 1.0 mol.", mis: "", hint: "Read the mole ratio from the coefficients in the equation.", quote: "This means 2 mol of hydrogen reacts with 1 mol of oxygen to make 2 mol of water.", src: "sample" },
        { type: "short", level: "core", c: "Limiting reagents", q: "In your own words, what is a limiting reagent?", a: "The reactant that is used up first, so it limits how much product can form.", kw: [["used up", "runs out", "run out", "consumed", "used first"], ["product", "stops", "limit"]], why: "The limiting reagent runs out first. Once it’s gone the reaction stops, so it decides how much product forms.", mis: "", hint: "Think about what happens to the reaction when one reactant is gone.", quote: "The limiting reagent is the reactant that is used up first, so it limits how much product can form.", src: "sample" },
        { type: "num", level: "challenge", c: "Limiting reagents", q: "4.0 g of hydrogen (H₂, 2.0 g/mol) reacts with 48.0 g of oxygen (O₂, 32.0 g/mol): 2H₂ + O₂ → 2H₂O. What mass of water forms? Water is 18.0 g/mol.", a: 36, unit: "g", tol: 0.02, working: "H₂: 4.0 / 2.0 = 2.0 mol. O₂: 48.0 / 32.0 = 1.5 mol. 2.0 mol H₂ needs 1.0 mol O₂, so H₂ is limiting and makes 2.0 mol H₂O. Mass = 2.0 × 18.0 = 36.0", why: "H₂ is 2.0 mol and O₂ is 1.5 mol. 2.0 mol of H₂ needs only 1.0 mol of O₂, so hydrogen is limiting. It makes 2.0 mol of water: 2.0 × 18.0 = 36.0 g.", mis: "If you got 54 g, you used oxygen as the limiting reagent. Check which reactant runs out first using the mole ratio.", hint: "Change both masses to moles first, then find which one runs out.", quote: "so the theoretical yield is 2.0 × 18.0 = 36.0 g of water", src: "sample" },
        { type: "mcq", level: "challenge", c: "Limiting reagents", q: "10.0 g of H₂ reacts with 32.0 g of O₂ to make water (2H₂ + O₂ → 2H₂O). Which is the limiting reagent?", o: ["Oxygen, O₂", "Hydrogen, H₂", "Water, H₂O", "Neither, they run out together"], a: 0, why: "10.0 g of H₂ is 5.0 mol and 32.0 g of O₂ is 1.0 mol. 1.0 mol of O₂ needs only 2.0 mol of H₂, so oxygen runs out first.", mis: "The reactant with the smaller mass is not always limiting. Compare moles using the mole ratio.", hint: "Change each mass to moles before you compare them.", quote: "so this time oxygen runs out first and is the limiting reagent, even though there is more of it by mass", src: "sample" },
        { type: "short", level: "intro", c: "The mole", q: "Why do chemists count particles in moles instead of one by one?", a: "Because atoms and molecules are far too small, and there are far too many of them, to count one by one.", kw: [["small", "tiny"], ["many", "numerous", "enormous", "huge", "lots"]], why: "Particles are tiny and there are enormous numbers of them, so chemists count them in groups called moles.", mis: "", hint: "Think about the size of an atom and how many are in a drop of water.", quote: "Atoms, molecules and ions are far too small to count one by one", src: "sample" }
      ],
      summary: {
        blocks: [
          { section: "The mole", bullets: [
            { text: "A mole is a counting unit: 6.022 × 10²³ particles, which is Avogadro’s number.", quote: "A mole is the amount of substance that contains 6.022 × 10²³ particles." },
            { text: "Always say which particle you are counting. One mole of O₂ contains two moles of oxygen atoms.", quote: "Always say which particle you mean, because one mole of oxygen molecules (O₂) contains two moles of oxygen atoms." },
            { text: "Moles to particles: multiply by Avogadro’s number, N = n × Nₐ.", quote: "use the formula N = n × Nₐ, where N is the number of particles" }
          ] },
          { section: "Molar mass", bullets: [
            { text: "Molar mass (M) is the mass of one mole, in g/mol. For a compound, add up the atoms in the formula.", quote: "For a compound, add up the molar masses of all the atoms in the formula." },
            { text: "Gases like O₂ and H₂ exist as molecules, so count both atoms: O₂ is 32.0 g/mol.", quote: "so the molar mass of oxygen gas is 2 × 16.0 = 32.0 g/mol, not 16.0 g/mol" },
            { text: "The key formula is n = m / M.", quote: "Moles, mass and molar mass are linked by one formula: n = m / M" }
          ] },
          { section: "Limiting reagents", bullets: [
            { text: "Balanced equations give mole ratios, not mass ratios.", quote: "A balanced equation tells you the ratio in which substances react, counted in moles, not in grams." },
            { text: "The limiting reagent runs out first and sets how much product forms. The other reactant is in excess.", quote: "The limiting reagent is the reactant that is used up first, so it limits how much product can form." },
            { text: "To find it: change masses to moles, use the mole ratio, and see which reactant runs short.", quote: "First, change the mass of each reactant into moles with n = m / M." },
            { text: "The smaller mass is not always limiting. Compare moles, never masses.", quote: "Always compare moles using the mole ratio, never masses." }
          ] }
        ],
        terms: [
          { term: "Mole (mol)", def: "The amount of substance that contains 6.022 × 10²³ particles.", section: "The mole" },
          { term: "Avogadro’s number", def: "6.022 × 10²³, the number of particles in one mole.", section: "The mole" },
          { term: "Molar mass (M)", def: "The mass of one mole of a substance, in g/mol.", section: "Molar mass" },
          { term: "Limiting reagent", def: "The reactant that is used up first and limits how much product forms.", section: "Limiting reagents" },
          { term: "Excess reagent", def: "A reactant that is left over when the reaction stops.", section: "Limiting reagents" },
          { term: "Theoretical yield", def: "The largest amount of product that can form, from the limiting reagent.", section: "Limiting reagents" }
        ]
      }
    },
    history: {
      test: { daysAgo: 3, answers: [[0, true], [1, false, "True"], [2, true], [3, true], [4, true], [5, false, "54 g"], [6, false, "Hydrogen, H₂"], [7, true]] },
      flash: { daysAgo: 3, known: 8, total: 12 }
    }
  }
};
