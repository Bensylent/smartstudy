// Accessibility content, merged into the knowledge base at build time.
// simple: a plain-language version of each topic (short sentences, everyday words).
// hints:  one strategy hint per practice question, in question order. A hint points the way
//         without giving the answer away. (Hint 1 in the app is an automatic concept reminder.)
module.exports = {
  simple: {
    "g10-math-linear": "A straight line goes up or down by the same amount at every step. The slope tells you how steep it is. The y-intercept tells you where the line starts on the y-axis. Put them together and you get y = mx + b.",
    "g10-phys-motion": "Speed is how fast something moves. Velocity is speed plus a direction. Acceleration is how quickly the velocity changes. Slowing down and turning count as acceleration too.",
    "g10-chem-reactions": "In a reaction, atoms swap partners to make new substances. No atoms are lost and none are made. So a balanced equation has the same atoms on both sides. You balance it by changing the big numbers in front.",
    "g10-bio-cells": "Cells are the tiny building blocks of living things. Inside, small parts called organelles each do one job. The nucleus holds the DNA. Mitochondria release energy. The membrane controls what goes in and out.",
    "g10-cs-basics": "A variable is a named box that stores a value. Every value has a type, like a whole number, a decimal or text. An if statement lets the program choose what to do. Only the first choice that is true runs.",
    "g11-math-quadratics": "A quadratic has an x² in it. Its graph is a U shape called a parabola. The vertex is the turning point at the top or bottom. The zeros are where the graph crosses the x-axis.",
    "g11-phys-circuits": "Voltage is the push from the battery. Current is how much charge flows past a point each second. Resistance slows the flow down. The three are linked by V = IR.",
    "g11-phys-forces": "Things keep doing what they are doing unless a force changes it. A bigger force gives a bigger acceleration. Heavier things need more force to speed up. Every push comes with an equal push back.",
    "g11-chem-stoich": "Atoms are far too small to count one by one. So chemists count them in big groups called moles. The numbers in a balanced equation tell you how many moles react. The reactant that runs out first decides how much you can make.",
    "g11-bio-genetics": "You get one copy of each gene from each parent. The copies can be different versions, called alleles. A dominant allele shows even if you have only one copy. A recessive one shows only if you have two copies.",
    "g11-cs-loops": "A loop repeats code so you don’t have to write it again. A for loop repeats a set number of times. A while loop repeats until a condition becomes false. A list holds many values, and Python counts its positions from 0.",
    "g12-math-derivatives": "A derivative tells you how fast something is changing at one moment. On a graph, it is the slope of the curve at one point. For a power of x, bring the power down in front and take one off the power.",
    "g12-phys-momentum": "Momentum is mass times velocity. Heavy or fast things have lots of it. In a collision, the total momentum stays the same. Stopping more slowly means a smaller force.",
    "g12-chem-acids": "Acids give away hydrogen ions. Bases take them in. The pH scale shows how acidic something is. Lower numbers are more acidic, and each step on the scale is ten times stronger.",
    "g12-bio-protein": "DNA is the cell’s instruction book. To use a gene, the cell copies it into mRNA. Ribosomes read the mRNA three letters at a time. Each set of three letters adds one amino acid to a protein.",
    "g12-cs-algorithms": "An algorithm is a list of steps that solves a problem. Some algorithms are much faster than others when there is a lot of data. Big-O describes how the work grows as the data grows."
  },
  hints: {
    "g10-math-linear": [
      "Divide the change in y by the change in x, keeping the points in the same order on top and bottom.",
      "The y-intercept is the value of y when x = 0.",
      "Put x = 2, y = 11 and m = 3 into y = mx + b, then solve for b.",
      "Ask yourself what happens to the cost every time d goes up by 1.",
      "Find the slope first, then b, then put in x = 10. Watch the negative signs.",
      "Parallel lines never meet, so they must be equally steep."
    ],
    "g10-phys-motion": [
      "Which of these quantities is a vector?",
      "Speed = distance ÷ time.",
      "Use a = (final velocity − initial velocity) ÷ time. Is the car speeding up or slowing down?",
      "On a velocity–time graph, the slope is the acceleration. What is the slope of a flat line?",
      "Remember that velocity includes direction. What happens to the direction on a curve?",
      "The area under the line is a triangle: ½ × base × height."
    ],
    "g10-chem-reactions": [
      "Changing one kind of number would turn the substance into a different chemical.",
      "One reactant breaks into two or more products. Which pattern is that?",
      "Count the hydrogen atoms in 2NH₃, then work out how many H₂ molecules would supply them.",
      "Atoms aren’t created or destroyed, so think about adding the masses of the reactants.",
      "Think about the products of burning. Are they solids, liquids or gases, and where do they go?",
      "Balance carbon first, then hydrogen, and leave oxygen until last. Count the O atoms in the products."
    ],
    "g10-bio-cells": [
      "These tiny structures read instructions from mRNA to build proteins.",
      "Which structure is needed for photosynthesis?",
      "Plants make glucose, but do they still need to release energy from it?",
      "Break the phrase into parts: “selective” means choosy, and “permeable” means things can pass through.",
      "What do mitochondria do, and what do working muscles need a lot of?",
      "Moving something from low to high concentration is like going uphill. What does that need?"
    ],
    "g10-cs-basics": [
      "Does the number have a decimal point?",
      "Python works out the right side first, then stores the result back in x.",
      "What type of value does input() always give back?",
      "One of them stores a value. The other one asks a question.",
      "Check each condition from the top. Only the first branch that is True runs.",
      "“and” needs both conditions to be True; “or” needs only one. // divides and drops the remainder."
    ],
    "g11-math-quadratics": [
      "In y = a(x − h)² + k the vertex is (h, k). Watch the sign inside the brackets.",
      "Look at the sign of the number in front of x².",
      "Find two numbers that multiply to −12 and add to −1.",
      "Use b² − 4ac with a = 2, b = 3 and c = −5. Be careful with the negative c.",
      "A negative discriminant would mean taking the square root of a negative number.",
      "The ball lands when h = 0. Try factoring out −5t."
    ],
    "g11-phys-circuits": [
      "The name is a clue: “amm” is short for amperes.",
      "Voltage is measured in volts, and 1 volt is 1 joule per coulomb.",
      "Rearrange V = IR to get I on its own.",
      "A series circuit has only one path for the charge to follow.",
      "Think of the water-pipe picture: one is the pressure, the other is the flow.",
      "Each branch gets the full 12 V. Find the current in one branch, then add the branches together."
    ],
    "g11-phys-forces": [
      "Which law is about objects resisting a change in their motion?",
      "Use F = ma.",
      "Find the net force first by taking away the friction, then use a = F ÷ m.",
      "Newton’s third law is about pairs of forces. How do the sizes in a pair compare?",
      "Ask yourself which object each force is acting on.",
      "Work out the acceleration first: change in velocity ÷ time."
    ],
    "g11-chem-stoich": [
      "Add the molar mass of one Na to the molar mass of one Cl.",
      "Moles = mass ÷ molar mass.",
      "Compare the numbers in front of Mg and MgO in the equation.",
      "Work out how much H₂ the 2 mol of O₂ would need, using the 2 : 1 ratio.",
      "Reactions use up reactants in mole ratios. What does that mean for comparing grams?",
      "Change grams of CH₄ into moles, use the 1 : 1 ratio, then change moles of CO₂ back into grams."
    ],
    "g11-bio-genetics": [
      "“Hetero” means different.",
      "A dominant allele would hide the trait, so how many recessive alleles are needed?",
      "Draw a 2 × 2 Punnett square and count the boxes with aa.",
      "Every child gets one allele from each parent. What can each parent pass on?",
      "Dominance is about what shows in one person, not about how many people have the allele.",
      "Fill in the Punnett square, then count only the Ff boxes."
    ],
    "g11-cs-loops": [
      "Python counts list positions from 0.",
      "range stops just before the second number. Try subtracting.",
      "Double each number in the list, then add the results.",
      "Trace x one step at a time: 1, then 3, then… Stop when the condition becomes False.",
      "What has to happen to the condition for the loop to stop?",
      "First find the biggest number, then count its position starting from 0."
    ],
    "g12-math-derivatives": [
      "Multiply by the power, then reduce the power by one.",
      "A derivative at a point is a slope at that point.",
      "Differentiate each term with the power rule, then put in x = 2.",
      "Work out (f(4) − f(1)) ÷ (4 − 1).",
      "The derivative is the slope of the tangent. What does a tangent with slope 0 look like?",
      "Find the slope with f′(1), find the point (1, f(1)), then write the line as y = mx + b."
    ],
    "g12-phys-momentum": [
      "Use p = mv.",
      "Impulse is force × time. What does a force acting over time do to momentum?",
      "Find the change in momentum first, then divide by the time.",
      "Total momentum before equals total momentum after. Once they stick, add the masses.",
      "Your change in momentum is the same either way. What changes when you bend your knees?",
      "The total momentum starts at zero. Change 50 g into kilograms first."
    ],
    "g12-chem-acids": [
      "Acids give protons away. What do bases do with them?",
      "A lower pH means more H⁺ ions.",
      "pH = −log[H⁺]. For 1 × 10⁻ⁿ, the pH is n.",
      "Each step of 1 on the pH scale is a factor of 10.",
      "One word is about how completely the acid breaks apart in water. The other is about how much is dissolved.",
      "At 25 °C, pH + pOH = 14."
    ],
    "g12-bio-protein": [
      "RNA swaps out one of DNA’s four bases.",
      "Codons are often called triplets.",
      "Think about what happens to the two original strands when DNA is copied.",
      "Pair each base, remembering that RNA uses U instead of T.",
      "The “t” stands for transfer. What does it transfer to the ribosome?",
      "How many bases make one codon, and how many amino acids does one codon stand for?"
    ],
    "g12-cs-algorithms": [
      "Think about what happens to each one when n doubles.",
      "Binary search throws away half the list each step. How does it know which half?",
      "How many times can you halve 1024 before you reach 1?",
      "Which algorithm splits the list in half, sorts each half and merges them?",
      "If n doubles, what happens to n²?",
      "Linear means the time grows in step with n. How many times bigger is 5,000 than 500?"
    ]
  }
};
