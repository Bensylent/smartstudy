// SmartStudy knowledge base: Grades 10–12 × 5 subjects.
// Structure per topic:
//   id, grade, subject, title, summary, analogy,
//   sections: [{c: concept, text}]            -> "Break it down"
//   terms:    [[term, definition]]            -> key terms
//   example:  {p: problem, steps: [...], a}   -> worked example
//   check:    {q, o: [options], a: index, why} -> understanding check
//   cards:    [[front, back, concept?]]       -> flashcards
//   qs:       practice questions, each tagged with a concept and level
//             type mcq: o (correct at index a) | num: a (number), unit, tol (relative) / tolAbs
//             type short: a (model answer), kw (keyword groups), need (groups required)

module.exports = {
  subjects: [
    { id: "math", name: "Mathematics", blurb: "Functions, algebra and calculus" },
    { id: "physics", name: "Physics", blurb: "Motion, forces and electricity" },
    { id: "chemistry", name: "Chemistry", blurb: "Reactions, moles and acids" },
    { id: "biology", name: "Biology", blurb: "Cells, genetics and DNA" },
    { id: "cs", name: "Computer Science", blurb: "Code, logic and algorithms" }
  ],
  topics: [
    // ───────────────────────── GRADE 10 ─────────────────────────
    {
      id: "g10-math-linear", grade: 10, subject: "math", title: "Linear Relations and Slope",
      summary: "A linear relation changes by the same amount every step, so its graph is a straight line. Every line can be written as y = mx + b: the slope m tells you how steep it is, and the y-intercept b tells you where it crosses the y-axis.",
      analogy: "Think of a phone plan that costs $15 a month plus $2 for every GB of data. The $15 is the starting value (b) and the $2 per GB is the rate (m). Your bill is C = 2g + 15, a straight line.",
      sections: [
        { c: "Slope", text: "Slope is rise over run: how much y changes when x goes up by 1. Use m = (y₂ − y₁) / (x₂ − x₁). A positive slope climbs to the right, a negative slope falls, and a slope of zero is flat." },
        { c: "Y-intercept", text: "The y-intercept b is the value of y when x = 0, the starting point. On a graph it is where the line crosses the y-axis." },
        { c: "Equation of a line", text: "To write y = mx + b from two points, find m with the slope formula first. Then substitute one of the points into y = mx + b and solve for b." }
      ],
      terms: [["Slope (m)", "Rate of change: rise ÷ run."], ["Y-intercept (b)", "Value of y when x = 0."], ["Rate of change", "How much one quantity changes per unit of another."], ["Linear relation", "A relation whose graph is a straight line."]],
      example: { p: "Find the equation of the line through (2, 5) and (6, 13).", steps: ["Find the slope: m = (13 − 5) / (6 − 2) = 8 / 4 = 2.", "Substitute (2, 5) into y = mx + b: 5 = 2(2) + b, so b = 1.", "Write the equation: y = 2x + 1.", "Check with (6, 13): 2(6) + 1 = 13 ✓"], a: "y = 2x + 1" },
      check: { q: "What is the slope of y = −3x + 4?", o: ["−3", "4", "3", "−4/3"], a: 0, why: "In y = mx + b, the slope is the number multiplying x, sign included." },
      cards: [["What does slope measure?", "How much y changes for each 1-unit increase in x (rise over run).", "Slope"], ["Slope formula", "m = (y₂ − y₁) / (x₂ − x₁)", "Slope"], ["What is the y-intercept?", "The value of y when x = 0: where the line crosses the y-axis.", "Y-intercept"], ["What does a negative slope look like?", "The line falls from left to right; y decreases as x increases.", "Slope"], ["Slopes of parallel lines", "Parallel lines have equal slopes.", "Slope"]],
      qs: [
        { type: "mcq", level: "intro", c: "Slope", q: "What is the slope of the line through (1, 2) and (3, 8)?", o: ["3", "6", "1/3", "2"], a: 0, why: "m = (8 − 2) / (3 − 1) = 6 / 2 = 3.", mis: "Dividing run by rise, or subtracting in a different order on top and bottom." },
        { type: "mcq", level: "intro", c: "Y-intercept", q: "Where does y = 4x − 7 cross the y-axis?", o: ["(0, −7)", "(0, 4)", "(−7, 0)", "(4, 0)"], a: 0, why: "At x = 0, y = 4(0) − 7 = −7, so the line crosses at (0, −7).", mis: "Mixing up the slope with the intercept, or the x-axis with the y-axis." },
        { type: "num", level: "core", c: "Equation of a line", q: "A line has slope 3 and passes through (2, 11). What is its y-intercept b?", a: 5, why: "11 = 3(2) + b, so b = 11 − 6 = 5.", mis: "Substituting the point into the wrong variables." },
        { type: "short", level: "core", c: "Slope", q: "A taxi charges $4 to start plus $1.50 per km: C = 1.5d + 4. What does 1.5 represent?", a: "The rate: the cost goes up $1.50 for every kilometre driven. It is the slope.", kw: [["per km", "per kilometre", "per kilometer", "each km", "every km", "each kilometre", "every kilometre", "each kilometer", "every kilometer", "rate", "slope", "for every", "for each"]], why: "The coefficient of d is the rate of change, which is the slope: $1.50 extra per km.", mis: "Treating the slope as a starting value." },
        { type: "num", level: "challenge", c: "Equation of a line", q: "A line passes through (−2, 9) and (4, −3). What is y when x = 10?", a: -15, why: "m = (−3 − 9) / (4 − (−2)) = −2. Then 9 = −2(−2) + b gives b = 5. So y = −2(10) + 5 = −15.", mis: "Sign errors when subtracting negative coordinates." },
        { type: "mcq", level: "challenge", c: "Slope", q: "Which line is parallel to y = −½x + 3?", o: ["y = −½x − 8", "y = 2x + 3", "y = ½x + 3", "y = −2x − 8"], a: 0, why: "Parallel lines have the same slope, −½. The intercept can be anything.", mis: "Confusing parallel (equal slopes) with perpendicular (negative reciprocal slopes)." }
      ]
    },
    {
      id: "g10-phys-motion", grade: 10, subject: "physics", title: "Speed, Velocity and Acceleration",
      summary: "Speed tells you how fast something moves; velocity adds the direction. Acceleration is how quickly velocity changes. Together they describe any motion in a straight line.",
      analogy: "A speedometer showing 60 km/h gives your speed. A GPS saying “60 km/h heading north” gives your velocity. Pressing the gas or the brake changes your velocity, and both of those count as acceleration.",
      sections: [
        { c: "Speed vs velocity", text: "Speed = distance ÷ time and has no direction (a scalar). Velocity = displacement ÷ time and includes direction (a vector). Run a full lap of a track and your average speed isn’t zero, but your average velocity is, because you end where you started." },
        { c: "Acceleration", text: "Acceleration a = (v_f − v_i) / t, measured in m/s². Speeding up, slowing down and changing direction are all accelerations. A negative acceleration while moving forward means the object is slowing down." },
        { c: "Motion graphs", text: "On a position–time graph, the slope is the velocity. On a velocity–time graph, the slope is the acceleration and the area under the line is the displacement." }
      ],
      terms: [["Displacement", "Change in position, with direction."], ["Velocity", "Rate of change of displacement (vector)."], ["Acceleration", "Rate of change of velocity, in m/s²."], ["Scalar vs vector", "Scalars have size only; vectors have size and direction."]],
      example: { p: "A cyclist speeds up from 2 m/s to 10 m/s in 4 s. What is the acceleration?", steps: ["Find the change in velocity: Δv = 10 − 2 = 8 m/s.", "Divide by the time: a = 8 / 4.", "a = 2 m/s² in the direction of motion."], a: "2 m/s²" },
      check: { q: "A runner finishes a 400 m lap back at the start line in 80 s. What is the average velocity?", o: ["0 m/s", "5 m/s", "80 m/s", "400 m/s"], a: 0, why: "Velocity uses displacement. Ending where you started means zero displacement, so the average velocity is 0 m/s (the average speed is 5 m/s)." },
      cards: [["Speed vs velocity", "Speed is how fast (scalar); velocity is how fast in a given direction (vector).", "Speed vs velocity"], ["Acceleration formula", "a = (v_f − v_i) / t, in m/s²", "Acceleration"], ["Slope of a position–time graph", "Velocity", "Motion graphs"], ["Slope of a velocity–time graph", "Acceleration", "Motion graphs"], ["Area under a velocity–time graph", "Displacement", "Motion graphs"]],
      qs: [
        { type: "mcq", level: "intro", c: "Speed vs velocity", q: "Which quantity includes a direction?", o: ["Velocity", "Speed", "Distance", "Time"], a: 0, why: "Velocity is a vector: it has size and direction. Speed and distance are scalars.", mis: "Using speed and velocity as if they mean the same thing." },
        { type: "num", level: "intro", c: "Speed vs velocity", q: "A bus travels 150 km in 2.5 h. What is its average speed in km/h?", a: 60, unit: "km/h", why: "Speed = distance ÷ time = 150 ÷ 2.5 = 60 km/h." },
        { type: "num", level: "core", c: "Acceleration", q: "A car slows from 25 m/s to 5 m/s in 4 s. What is its acceleration in m/s²? Include the sign.", a: -5, unit: "m/s²", why: "a = (5 − 25) / 4 = −5 m/s². The negative sign shows it is accelerating opposite to its motion, so it is slowing down.", mis: "Dropping the negative sign, or subtracting initial minus final." },
        { type: "mcq", level: "core", c: "Motion graphs", q: "On a velocity–time graph, a horizontal line above the time axis means…", o: ["Constant velocity, zero acceleration", "The object is at rest", "Constant acceleration", "The object is slowing down"], a: 0, why: "A flat line on a v–t graph means velocity isn’t changing, so acceleration (the slope) is zero.", mis: "Reading a velocity–time graph as if it were a position–time graph." },
        { type: "short", level: "core", c: "Acceleration", q: "Can an object moving at a constant speed be accelerating? Explain.", a: "Yes. If its direction changes, like going around a curve, its velocity changes, so it is accelerating.", kw: [["yes", "can"], ["direction", "turn", "curve", "circle", "corner", "round"]], why: "Velocity includes direction, so changing direction changes velocity, which is acceleration.", mis: "Thinking acceleration only means speeding up." },
        { type: "num", level: "challenge", c: "Motion graphs", q: "A velocity–time graph rises in a straight line from 0 m/s to 12 m/s over 6 s. What displacement (in m) does the area under the graph give?", a: 36, unit: "m", why: "The area is a triangle: ½ × base × height = ½ × 6 × 12 = 36 m.", mis: "Multiplying base by height without the ½ for a triangle." }
      ]
    },
    {
      id: "g10-chem-reactions", grade: 10, subject: "chemistry", title: "Chemical Reactions and Balancing Equations",
      summary: "In a chemical reaction, atoms rearrange into new substances; none are created or destroyed. A balanced equation shows this by having the same number of each type of atom on both sides.",
      analogy: "It’s like rebuilding a LEGO model into a new shape. You can rearrange the bricks however you like, but you finish with exactly the same bricks you started with.",
      sections: [
        { c: "Conservation of mass", text: "The total mass of the reactants equals the total mass of the products, because atoms are only rearranged. If mass seems to disappear, as when wood burns, a gas has escaped." },
        { c: "Balancing equations", text: "Change only coefficients (the big numbers in front), never subscripts (the small numbers inside formulas). Changing a subscript makes a different substance. Balance one element at a time, leave H and O until last, then count every atom to check." },
        { c: "Reaction types", text: "Synthesis: A + B → AB. Decomposition: AB → A + B. Single displacement: A + BC → AC + B. Double displacement: AB + CD → AD + CB. Combustion: fuel + O₂ → CO₂ + H₂O." }
      ],
      terms: [["Reactant", "A starting substance in a reaction."], ["Product", "A substance formed by a reaction."], ["Coefficient", "Number in front of a formula: how many units."], ["Subscript", "Number inside a formula: atoms per molecule."]],
      example: { p: "Balance H₂ + O₂ → H₂O.", steps: ["Count atoms. Left: H = 2, O = 2. Right: H = 2, O = 1.", "Put 2 in front of H₂O to fix oxygen: O is now 2 on each side, but H on the right is 4.", "Put 2 in front of H₂: H on the left is now 4.", "Final: 2H₂ + O₂ → 2H₂O. Check: H 4 = 4, O 2 = 2 ✓"], a: "2H₂ + O₂ → 2H₂O" },
      check: { q: "Why can’t you balance H₂ + O₂ → H₂O by changing H₂O to H₂O₂?", o: ["H₂O₂ is a different substance (hydrogen peroxide)", "It would add too much mass", "Subscripts must always be 1", "You can; it’s a valid shortcut"], a: 0, why: "Subscripts define the substance. H₂O₂ is hydrogen peroxide, not water, so you may only change coefficients." },
      cards: [["Law of conservation of mass", "Mass is neither created nor destroyed in a reaction; atoms are rearranged.", "Conservation of mass"], ["Coefficient vs subscript", "Coefficient = how many molecules (change it when balancing). Subscript = atoms in one molecule (never change it).", "Balancing equations"], ["Synthesis pattern", "A + B → AB", "Reaction types"], ["Decomposition pattern", "AB → A + B", "Reaction types"], ["Products of complete combustion of a hydrocarbon", "Carbon dioxide and water", "Reaction types"]],
      qs: [
        { type: "mcq", level: "intro", c: "Balancing equations", q: "When balancing a chemical equation, you may change…", o: ["Only the coefficients", "Only the subscripts", "Both coefficients and subscripts", "Neither"], a: 0, why: "Coefficients change how many molecules; subscripts would change the substance itself.", mis: "Changing subscripts to balance, which creates a different compound." },
        { type: "mcq", level: "intro", c: "Reaction types", q: "2KClO₃ → 2KCl + 3O₂ is what type of reaction?", o: ["Decomposition", "Synthesis", "Combustion", "Single displacement"], a: 0, why: "One compound breaks into simpler substances: AB → A + B.", mis: "Classifying by the products instead of the overall pattern." },
        { type: "num", level: "core", c: "Balancing equations", q: "Balance N₂ + _H₂ → 2NH₃. What coefficient goes in front of H₂?", a: 3, why: "2NH₃ contains 6 H atoms, so you need 3H₂ (3 × 2 = 6)." },
        { type: "num", level: "core", c: "Conservation of mass", q: "12 g of carbon reacts completely with 32 g of oxygen to form carbon dioxide. What mass of CO₂ forms, in g?", a: 44, unit: "g", why: "Mass is conserved: 12 g + 32 g = 44 g of CO₂." },
        { type: "short", level: "core", c: "Conservation of mass", q: "A burning candle gets lighter. Explain why this doesn’t break the law of conservation of mass.", a: "The products, carbon dioxide and water vapour, are gases that escape into the air. If you trapped them, the total mass would stay the same.", kw: [["gas", "co2", "co₂", "carbon dioxide", "vapour", "vapor", "smoke", "air", "escape"]], why: "Mass only seems to disappear because gaseous products leave the system.", mis: "Thinking matter is destroyed when something burns." },
        { type: "num", level: "challenge", c: "Balancing equations", q: "Balance _C₃H₈ + _O₂ → _CO₂ + _H₂O using the smallest whole numbers. What is the coefficient of O₂?", a: 5, why: "C₃H₈ + 5O₂ → 3CO₂ + 4H₂O. Balance C (3), then H (8 H → 4H₂O), then O: 6 + 4 = 10 O atoms = 5O₂.", mis: "Balancing O before C and H, which forces you to redo the count." }
      ]
    },
    {
      id: "g10-bio-cells", grade: 10, subject: "biology", title: "Cell Structure and Function",
      summary: "Cells are the basic units of life. Inside, organelles each have a job, such as releasing energy, making proteins or storing DNA, and they work together like departments in a company.",
      analogy: "A cell is like a city. The nucleus is city hall holding the plans (DNA), mitochondria are the power plants, ribosomes are factories building proteins, and the cell membrane is border control deciding what gets in or out.",
      sections: [
        { c: "Organelles", text: "The nucleus stores DNA and controls the cell. Mitochondria release energy from glucose in cellular respiration. Ribosomes make proteins. The endoplasmic reticulum and Golgi apparatus process and ship those proteins." },
        { c: "Plant vs animal cells", text: "Plant cells have a cell wall for support, chloroplasts for photosynthesis and a large central vacuole. Animal cells lack these. Both have a nucleus, mitochondria, ribosomes and a cell membrane." },
        { c: "Cell membrane", text: "The membrane is selectively permeable. Small molecules like O₂ and CO₂ diffuse through, while others need protein channels or active transport, which uses energy." }
      ],
      terms: [["Organelle", "A structure inside a cell with a specific job."], ["Mitochondria", "Where cellular respiration releases energy."], ["Chloroplast", "Where photosynthesis happens (plants)."], ["Selectively permeable", "Lets some substances through, but not others."]],
      example: { p: "A cell sample has a cell wall, chloroplasts and a large central vacuole. What kind of cell is it?", steps: ["Cell wall: could be a plant, fungus or bacterium, not an animal.", "Chloroplasts: it photosynthesizes, so not a fungus.", "Large central vacuole: typical of plant cells.", "It’s a plant cell, such as a leaf cell."], a: "A plant cell" },
      check: { q: "Which organelle releases most of a cell’s usable energy?", o: ["Mitochondria", "Nucleus", "Ribosome", "Cell wall"], a: 0, why: "Mitochondria carry out cellular respiration, releasing energy from glucose." },
      cards: [["Nucleus", "Contains DNA; controls cell activity.", "Organelles"], ["Mitochondria", "Site of cellular respiration; releases energy from glucose.", "Organelles"], ["Ribosome", "Makes proteins.", "Organelles"], ["Chloroplast", "Carries out photosynthesis; found in plant cells.", "Plant vs animal cells"], ["Cell membrane", "Selectively permeable barrier that controls what enters and leaves.", "Cell membrane"]],
      qs: [
        { type: "mcq", level: "intro", c: "Organelles", q: "Which organelle makes proteins?", o: ["Ribosome", "Mitochondrion", "Vacuole", "Cell wall"], a: 0, why: "Ribosomes read mRNA and join amino acids into proteins." },
        { type: "mcq", level: "intro", c: "Plant vs animal cells", q: "Which structure is found in plant cells but NOT animal cells?", o: ["Chloroplast", "Mitochondrion", "Nucleus", "Cell membrane"], a: 0, why: "Chloroplasts are for photosynthesis, which animal cells don’t do. Both cell types have mitochondria.", mis: "Thinking plants don’t have mitochondria." },
        { type: "mcq", level: "core", c: "Plant vs animal cells", q: "Do plant cells have mitochondria?", o: ["Yes, plants need cellular respiration too", "No, chloroplasts replace them", "Only in the roots", "Only at night"], a: 0, why: "Photosynthesis makes glucose; plants still need mitochondria to release energy from it.", mis: "Thinking chloroplasts replace mitochondria in plants." },
        { type: "short", level: "core", c: "Cell membrane", q: "What does “selectively permeable” mean for the cell membrane?", a: "It lets some substances pass through but blocks others.", kw: [["some", "certain", "only", "particular", "specific", "select", "not all", "others"], ["pass", "enter", "cross", "through", "allow", "let", "leave"]], why: "The membrane controls traffic: small or specific molecules get through; others are kept out or need transport proteins.", mis: "Thinking the membrane lets everything, or nothing, through." },
        { type: "short", level: "core", c: "Organelles", q: "Muscle cells have many more mitochondria than skin cells. Why?", a: "Muscles need a lot of energy to contract, and mitochondria release energy through cellular respiration.", kw: [["energy", "atp", "respiration"]], why: "More mitochondria means more cellular respiration, which meets the high energy demand of muscle contraction." },
        { type: "mcq", level: "challenge", c: "Cell membrane", q: "A cell moves glucose INTO itself even though glucose is already more concentrated inside. This must be…", o: ["Active transport, using energy", "Diffusion", "Osmosis", "Passive transport through the cell wall"], a: 0, why: "Moving a substance against its concentration gradient needs energy: that’s active transport.", mis: "Assuming substances can diffuse from low to high concentration." }
      ]
    },
    {
      id: "g10-cs-basics", grade: 10, subject: "cs", title: "Variables, Data Types and Conditionals",
      summary: "Programs store information in variables and make decisions with conditionals. Every value has a data type, such as a whole number, a decimal, text or True/False, and the type decides what you can do with it.",
      analogy: "Variables are labelled boxes: you put a value in and can swap it later. A conditional is a fork in the road: if it’s raining, take the umbrella; otherwise, don’t.",
      sections: [
        { c: "Variables", text: "`score = 10` creates a variable called score holding 10. Here = means “store”, not “equals”. `score = score + 5` updates it to 15." },
        { c: "Data types", text: "Python’s basic types are int (7), float (3.5), str ('hi') and bool (True/False). `'7' + '3'` gives '73' because strings join, while `7 + 3` gives 10. `input()` always returns a string, so convert with `int()` before doing maths." },
        { c: "Conditionals", text: "`if`, `elif` and `else` run different code depending on a condition. Use == to compare and = to assign. Only the first branch whose condition is True runs." }
      ],
      terms: [["Variable", "A named place that stores a value."], ["String (str)", "Text, written in quotes."], ["Boolean (bool)", "True or False."], ["Conditional", "An if/elif/else decision."]],
      example: { p: "Write code that prints Pass if mark is at least 50, otherwise Try again.", steps: ["Store the mark: `mark = 72`.", "Write the condition: `if mark >= 50:` then indent `print('Pass')`.", "Add the other path: `else:` then indent `print('Try again')`.", "With mark = 72 the condition is True, so it prints Pass."], a: "if mark >= 50: print('Pass') else: print('Try again')" },
      check: { q: "What does print('5' + '5') output?", o: ["55", "10", "An error", "5 + 5"], a: 0, why: "Both values are strings, so + joins them into '55'." },
      cards: [["= vs ==", "= stores a value in a variable; == compares two values.", "Conditionals"], ["Four basic Python types", "int, float, str, bool", "Data types"], ["What does input() return?", "Always a string. Convert with int() or float() for maths.", "Data types"], ["Purpose of elif", "Checks another condition only if the earlier ones were False.", "Conditionals"], ["Boolean values", "True or False", "Data types"]],
      qs: [
        { type: "mcq", level: "intro", c: "Data types", q: "What is the data type of 3.14?", o: ["float", "int", "str", "bool"], a: 0, why: "Numbers with a decimal point are floats." },
        { type: "mcq", level: "intro", c: "Variables", q: "After x = 4 and then x = x * 3, what is x?", o: ["12", "4", "7", "x * 3"], a: 0, why: "The right side is worked out first (4 × 3 = 12), then stored back into x.", mis: "Reading = as a maths equation instead of “store”." },
        { type: "mcq", level: "core", c: "Data types", q: "What happens when this runs and the user types 15?", code: "age = input('Age? ')\nprint(age + 1)", o: ["TypeError: can’t add a string and an int", "Prints 16", "Prints 151", "Prints 1"], a: 0, why: "input() returns the string '15'. Python can’t add a str and an int, so you need int(age) + 1.", mis: "Forgetting that input() returns text." },
        { type: "short", level: "core", c: "Conditionals", q: "What is the difference between = and == in Python?", a: "= assigns (stores) a value in a variable; == compares two values and gives True or False.", kw: [["assign", "store", "set", "give", "put"], ["compar", "equal", "check", "test", "same", "true"]], why: "One operator stores, the other tests. Mixing them up is one of the most common bugs.", mis: "Using = inside an if condition." },
        { type: "num", level: "core", c: "Conditionals", q: "What number does this print?", code: "t = 18\nif t > 25:\n    print(1)\nelif t > 15:\n    print(2)\nelse:\n    print(3)", a: 2, why: "18 > 25 is False, so Python checks the elif: 18 > 15 is True, so it prints 2 and skips the else.", mis: "Thinking more than one branch can run." },
        { type: "num", level: "challenge", c: "Conditionals", q: "What number does this print?", code: "x = 10\ny = 3\nif x > 5 and y > 5:\n    z = 1\nelif x > 5 or y > 5:\n    z = 2\nelse:\n    z = 3\nprint(z + x // y)", a: 5, why: "The first test needs both, and y > 5 is False. The elif needs either, and x > 5 is True, so z = 2. x // y is integer division: 10 // 3 = 3. 2 + 3 = 5.", mis: "Mixing up and/or, or treating // as normal division." }
      ]
    },

    // ───────────────────────── GRADE 11 ─────────────────────────
    {
      id: "g11-math-quadratics", grade: 11, subject: "math", title: "Quadratic Functions",
      summary: "A quadratic function has an x² term, and its graph is a U-shaped curve called a parabola. Its key features (the vertex, which way it opens and where it crosses the x-axis) tell you most of what you need to know.",
      analogy: "Throw a basketball and its path rises, peaks and falls back down: a parabola. The peak is the vertex and the points where it would hit the ground are the zeros.",
      sections: [
        { c: "Vertex form", text: "y = a(x − h)² + k has its vertex at (h, k). If a > 0 the parabola opens up (a minimum); if a < 0 it opens down (a maximum). Careful: y = (x − 3)² has h = +3, not −3." },
        { c: "Factoring and zeros", text: "The zeros (x-intercepts) are where y = 0. Factor y = x² − 5x + 6 into (x − 2)(x − 3), then set each factor to zero: x = 2 and x = 3." },
        { c: "Discriminant", text: "For ax² + bx + c = 0, the discriminant is D = b² − 4ac. D > 0: two real roots. D = 0: one root. D < 0: no real roots, so the parabola never touches the x-axis." }
      ],
      terms: [["Parabola", "The U-shaped graph of a quadratic."], ["Vertex", "The turning point: maximum or minimum."], ["Zeros", "x-values where y = 0 (x-intercepts)."], ["Discriminant", "b² − 4ac: tells you how many real roots."]],
      example: { p: "Find the vertex and the zeros of y = 2(x − 1)² − 8.", steps: ["Read the vertex form: vertex (1, −8). a = 2 > 0, so it opens up.", "Set y = 0: 2(x − 1)² = 8, so (x − 1)² = 4.", "Square root both sides: x − 1 = ±2.", "x = 3 or x = −1."], a: "Vertex (1, −8); zeros x = −1 and x = 3" },
      check: { q: "What is the vertex of y = (x + 4)² − 2?", o: ["(−4, −2)", "(4, −2)", "(−4, 2)", "(4, 2)"], a: 0, why: "x + 4 = x − (−4), so h = −4 and k = −2." },
      cards: [["Vertex form", "y = a(x − h)² + k, vertex at (h, k)", "Vertex form"], ["Effect of a < 0", "The parabola opens downward; the vertex is a maximum.", "Vertex form"], ["Discriminant formula", "D = b² − 4ac", "Discriminant"], ["D < 0 means…", "No real roots: the graph doesn’t cross the x-axis.", "Discriminant"], ["Axis of symmetry (standard form)", "x = −b / (2a)", "Factoring and zeros"]],
      qs: [
        { type: "mcq", level: "intro", c: "Vertex form", q: "What is the vertex of y = 3(x − 5)² + 1?", o: ["(5, 1)", "(−5, 1)", "(5, −1)", "(3, 1)"], a: 0, why: "In a(x − h)² + k, h = 5 and k = 1.", mis: "Flipping the sign of h: (x − 5) means h = +5." },
        { type: "mcq", level: "intro", c: "Vertex form", q: "The parabola y = −2x² + 3 opens…", o: ["Downward", "Upward", "To the right", "It’s a straight line"], a: 0, why: "a = −2 is negative, so the parabola opens downward." },
        { type: "mcq", level: "core", c: "Factoring and zeros", q: "What are the zeros of y = x² − x − 12?", o: ["x = 4 and x = −3", "x = −4 and x = 3", "x = 12 and x = −1", "x = 6 and x = −2"], a: 0, why: "x² − x − 12 = (x − 4)(x + 3), so x = 4 or x = −3.", mis: "Taking the numbers inside the brackets as the zeros, without changing their sign." },
        { type: "num", level: "core", c: "Discriminant", q: "What is the discriminant of 2x² + 3x − 5 = 0?", a: 49, why: "D = 3² − 4(2)(−5) = 9 + 40 = 49.", mis: "Losing the negative sign on c, giving 9 − 40." },
        { type: "short", level: "core", c: "Discriminant", q: "A quadratic’s discriminant is −16. What does this tell you about its graph?", a: "There are no real roots: the parabola never crosses or touches the x-axis.", kw: [["no ", "not", "doesn", "does not", "never", "zero", "none"], ["x-axis", "x axis", "root", "zero", "solution", "intercept", "cross", "touch"]], why: "A negative discriminant means the quadratic formula would need the square root of a negative number, so there are no real solutions.", mis: "Mixing up a negative discriminant with negative roots." },
        { type: "num", level: "challenge", c: "Factoring and zeros", q: "A ball’s height is h = −5t² + 20t (h in metres, t in seconds). After how many seconds does it land?", a: 4, unit: "s", why: "Set h = 0: −5t(t − 4) = 0, so t = 0 (launch) or t = 4 (landing).", mis: "Giving t = 2, which is when it reaches the top." }
      ]
    },
    {
      id: "g11-phys-circuits", grade: 11, subject: "physics", title: "Electric Circuits: Current, Voltage and Resistance",
      summary: "Electricity in a circuit comes down to three linked ideas. Voltage is the push that drives charge, current is how much charge flows each second, and resistance is how strongly the circuit opposes that flow. Ohm’s law ties them together: V = IR.",
      analogy: "Picture water in pipes. Voltage is the water pressure from the pump, current is how much water flows past a point each second, and resistance is a narrow section of pipe that slows the flow. More pressure means more flow; a narrower pipe means less.",
      sections: [
        { c: "Current", text: "Current (I) is the rate at which charge flows, measured in amperes (A): 1 A = 1 coulomb per second. Current isn’t “used up” by a bulb. In a series loop, the same current flows into and out of every component." },
        { c: "Voltage", text: "Voltage (V), or potential difference, is the energy given to each coulomb of charge, measured in volts (1 V = 1 J/C). A battery supplies it; components “drop” it as they turn electrical energy into light or heat. Voltage is measured across a component; current is measured through it." },
        { c: "Resistance and Ohm’s law", text: "Resistance (R), in ohms (Ω), opposes current. Ohm’s law: V = IR, so I = V / R and R = V / I. Double the voltage across a fixed resistor and the current doubles too." },
        { c: "Series and parallel", text: "Series: one path, the same current everywhere, voltages add up to the supply, and R_total = R₁ + R₂. Parallel: several paths, the same voltage across each branch, branch currents add up, and the total resistance is smaller than any single branch." }
      ],
      terms: [["Current (I)", "Charge flow per second, in amperes (A)."], ["Voltage (V)", "Energy per coulomb of charge, in volts (V)."], ["Resistance (R)", "Opposition to current, in ohms (Ω)."], ["Ohm’s law", "V = IR"]],
      example: { p: "A 12 V battery is connected to a 2 Ω and a 4 Ω resistor in series. Find the current, and the voltage across the 4 Ω resistor.", steps: ["Series, so add the resistances: R_total = 2 + 4 = 6 Ω.", "Find the current with Ohm’s law: I = V / R = 12 / 6 = 2 A. The same 2 A flows through both resistors.", "Voltage across the 4 Ω resistor: V = IR = 2 × 4 = 8 V.", "Check: the 2 Ω resistor gets 2 × 2 = 4 V, and 4 + 8 = 12 V ✓"], a: "I = 2 A; 8 V across the 4 Ω resistor" },
      check: { q: "A current of 0.5 A flows into a bulb. How much current flows out the other side?", o: ["0.5 A", "Less than 0.5 A, because the bulb uses some", "0 A", "More than 0.5 A"], a: 0, why: "Current isn’t used up. The charge keeps flowing; it’s the energy carried by the charge that the bulb converts into light and heat." },
      cards: [["Current", "Rate of flow of charge, in amperes (A). The same at every point in a series loop.", "Current"], ["Voltage", "Energy per unit charge (J/C), in volts. Measured across a component.", "Voltage"], ["Ohm’s law", "V = IR (so I = V / R and R = V / I)", "Resistance and Ohm’s law"], ["What does a bulb use up: current or energy?", "Energy. The current going in equals the current coming out.", "Current"], ["Series circuit rules", "Same current everywhere; voltages add to the supply; R_total = R₁ + R₂.", "Series and parallel"], ["Parallel circuit rules", "Same voltage across each branch; branch currents add up; total resistance decreases.", "Series and parallel"]],
      qs: [
        { type: "mcq", level: "intro", c: "Current", q: "What does an ammeter measure, and in what unit?", o: ["Current, in amperes", "Voltage, in volts", "Resistance, in ohms", "Energy, in joules"], a: 0, why: "An ammeter measures current, the rate of charge flow, in amperes (A). It is connected in series so the current flows through it.", mis: "Confusing the ammeter with the voltmeter." },
        { type: "mcq", level: "intro", c: "Voltage", q: "Which statement best describes voltage?", o: ["The energy given to each coulomb of charge", "The amount of charge passing a point each second", "How much a material opposes current", "The speed of the electrons"], a: 0, why: "Voltage is energy per unit charge (1 V = 1 J/C): the push. Charge per second is current: the flow.", mis: "Mixing up voltage (energy per charge, the push) with current (charge per second, the flow)." },
        { type: "num", level: "core", c: "Resistance and Ohm’s law", q: "A 9 V battery is connected across a 3 Ω resistor. What is the current, in A?", a: 3, unit: "A", why: "I = V / R = 9 / 3 = 3 A.", mis: "Multiplying V × R instead of dividing." },
        { type: "mcq", level: "core", c: "Current", q: "Two different bulbs are in series. The current through the first bulb is 0.2 A. The current through the second is…", o: ["0.2 A", "Less than 0.2 A", "More than 0.2 A", "It depends on how bright the bulb is"], a: 0, why: "A series circuit has only one path, so the same current flows through every component.", mis: "Thinking current gets used up as it passes through components." },
        { type: "short", level: "core", c: "Voltage", q: "In one sentence each, explain the difference between voltage and current.", a: "Voltage is the energy (push) given to each unit of charge; current is the rate at which charge flows past a point.", kw: [["energy", "push", "pressure", "potential", "force"], ["flow", "rate", "charge per", "amount of charge", "per second", "moving"]], why: "Voltage is the cause (energy per charge). Current is the result (charge flowing per second).", mis: "Using “voltage” and “current” as if they mean the same thing." },
        { type: "num", level: "challenge", c: "Series and parallel", q: "Two 6 Ω resistors are connected in parallel to a 12 V battery. What is the total current from the battery, in A?", a: 4, unit: "A", why: "Each branch has the full 12 V, so each carries 12 / 6 = 2 A. Branch currents add: 2 + 2 = 4 A. (Equivalently, R_total = 3 Ω and 12 / 3 = 4 A.)", mis: "Adding parallel resistances like series ones (12 Ω), which gives 1 A." }
      ]
    },
    {
      id: "g11-phys-forces", grade: 11, subject: "physics", title: "Forces and Newton’s Laws",
      summary: "Newton’s three laws explain how forces change motion. Objects keep doing what they’re doing unless a net force acts; a net force causes acceleration (F = ma); and forces always come in equal and opposite pairs.",
      analogy: "Push a shopping cart. An empty cart speeds up easily (small mass, big acceleration); a full cart needs a much bigger push for the same acceleration. And as you push the cart, it pushes back on your hands just as hard.",
      sections: [
        { c: "Newton’s first law", text: "An object stays at rest or keeps moving at a constant velocity unless a net (unbalanced) force acts on it. This tendency is called inertia. Constant velocity means the forces are balanced, not that there are no forces." },
        { c: "Newton’s second law", text: "F_net = ma. Net force in newtons (N) equals mass (kg) times acceleration (m/s²). Always find the net force first: add forces in the same direction and subtract opposing ones." },
        { c: "Newton’s third law", text: "If object A pushes on object B, B pushes back on A with a force of equal size in the opposite direction. The two forces act on different objects, so they don’t cancel each other." }
      ],
      terms: [["Net force", "The overall (unbalanced) force on an object."], ["Inertia", "Resistance to changes in motion."], ["Newton (N)", "1 N = 1 kg·m/s²"], ["Action–reaction pair", "Equal, opposite forces on two different objects."]],
      example: { p: "A 1200 kg car has 3000 N of engine force forward and 600 N of friction backward. What is its acceleration?", steps: ["Find the net force: 3000 − 600 = 2400 N forward.", "Use F_net = ma: a = 2400 / 1200.", "a = 2 m/s² forward."], a: "2 m/s²" },
      check: { q: "A hockey puck slides at constant velocity on frictionless ice. The net force on it is…", o: ["Zero", "In the direction it’s moving", "Opposite to its motion", "Equal to its weight"], a: 0, why: "Constant velocity means zero acceleration, so by F = ma the net force is zero (first law)." },
      cards: [["Newton’s first law", "Objects keep their velocity unless a net force acts (inertia).", "Newton’s first law"], ["Newton’s second law", "F_net = ma", "Newton’s second law"], ["Newton’s third law", "Forces come in equal, opposite pairs acting on different objects.", "Newton’s third law"], ["Unit of force", "The newton: 1 N = 1 kg·m/s²", "Newton’s second law"], ["Balanced forces mean…", "Zero acceleration: at rest or moving at constant velocity.", "Newton’s first law"]],
      qs: [
        { type: "mcq", level: "intro", c: "Newton’s first law", q: "Passengers lurch forward when a bus brakes suddenly. Which law explains this?", o: ["The first law (inertia)", "The second law", "The third law", "The law of gravitation"], a: 0, why: "Passengers’ bodies keep moving forward because of inertia while the bus slows down." },
        { type: "num", level: "intro", c: "Newton’s second law", q: "What net force is needed to accelerate a 50 kg crate at 3 m/s², in N?", a: 150, unit: "N", why: "F = ma = 50 × 3 = 150 N." },
        { type: "num", level: "core", c: "Newton’s second law", q: "A 2 kg box is pushed with 20 N while 6 N of friction acts against it. What is its acceleration, in m/s²?", a: 7, unit: "m/s²", why: "Net force = 20 − 6 = 14 N. a = 14 / 2 = 7 m/s².", mis: "Using the applied force instead of the net force." },
        { type: "mcq", level: "core", c: "Newton’s third law", q: "A truck collides with a small car. Compared with the force on the car, the force on the truck is…", o: ["Equal in size", "Smaller", "Larger", "Zero"], a: 0, why: "Third law: the forces are equal and opposite. The car accelerates more because it has less mass (second law).", mis: "Thinking the bigger object exerts a bigger force." },
        { type: "short", level: "core", c: "Newton’s third law", q: "Why don’t action–reaction forces cancel each other out?", a: "Because they act on different objects. Forces can only cancel when they act on the same object.", kw: [["different object", "different bodies", "two objects", "separate object", "different things", "on different", "each object", "other object", "two different"]], why: "Cancelling only applies to forces on the same object. An action–reaction pair always acts on two different objects.", mis: "Treating an action–reaction pair like balanced forces on one object." },
        { type: "num", level: "challenge", c: "Newton’s second law", q: "A 0.5 kg ball is accelerated from rest to 20 m/s in 0.1 s. What is the average net force, in N?", a: 100, unit: "N", why: "a = (20 − 0) / 0.1 = 200 m/s². F = ma = 0.5 × 200 = 100 N.", mis: "Forgetting to work out the acceleration first." }
      ]
    },
    {
      id: "g11-chem-stoich", grade: 11, subject: "chemistry", title: "The Mole and Stoichiometry",
      summary: "Atoms are far too small to count one by one, so chemists count them in moles: 1 mol = 6.02 × 10²³ particles. Stoichiometry uses the mole ratios in a balanced equation to predict how much product a reaction makes.",
      analogy: "A recipe says 2 cups of flour + 1 egg makes 12 cookies. With 6 cups of flour but only 2 eggs, the eggs run out first and limit you to 24 cookies. In chemistry, the egg is the limiting reagent.",
      sections: [
        { c: "Molar mass", text: "Molar mass is the mass of one mole, in g/mol, from the periodic table. H₂O = 2(1.01) + 16.00 = 18.02 g/mol. Moles = mass ÷ molar mass (n = m / M)." },
        { c: "Mole ratios", text: "The coefficients in a balanced equation are mole ratios. In 2H₂ + O₂ → 2H₂O, 2 mol of H₂ react with 1 mol of O₂ to make 2 mol of H₂O. Always convert grams to moles before using a ratio." },
        { c: "Limiting reagent", text: "The reactant that runs out first limits how much product you get. To find it, work out how much product each reactant could make; the smaller answer wins. It isn’t necessarily the reactant with the smaller mass or fewer moles." }
      ],
      terms: [["Mole", "6.02 × 10²³ particles."], ["Avogadro’s number", "6.02 × 10²³ per mole."], ["Molar mass", "Mass of 1 mol of a substance (g/mol)."], ["Limiting reagent", "The reactant that runs out first."]],
      example: { p: "How many grams of water form from 4.0 g of H₂ with excess O₂? (2H₂ + O₂ → 2H₂O)", steps: ["Convert to moles: n(H₂) = 4.0 / 2.02 = 1.98 mol.", "Use the mole ratio H₂ : H₂O = 2 : 2, so n(H₂O) = 1.98 mol.", "Convert back to grams: m = 1.98 × 18.02 = 35.7 g."], a: "About 36 g of water" },
      check: { q: "In N₂ + 3H₂ → 2NH₃, how many moles of H₂ react with 2 mol of N₂?", o: ["6", "3", "2", "1.5"], a: 0, why: "The ratio N₂ : H₂ is 1 : 3, so 2 mol N₂ needs 2 × 3 = 6 mol H₂." },
      cards: [["Avogadro’s number", "6.02 × 10²³ particles per mole", "Molar mass"], ["Moles from mass", "n = m / M", "Molar mass"], ["Molar mass of CO₂", "44.01 g/mol (12.01 + 2 × 16.00)", "Molar mass"], ["Limiting reagent", "The reactant that runs out first and limits the product.", "Limiting reagent"], ["Where do mole ratios come from?", "The coefficients of the balanced equation.", "Mole ratios"]],
      qs: [
        { type: "num", level: "intro", c: "Molar mass", q: "What is the molar mass of NaCl, in g/mol? (Na = 22.99, Cl = 35.45)", a: 58.44, unit: "g/mol", why: "22.99 + 35.45 = 58.44 g/mol." },
        { type: "num", level: "intro", c: "Molar mass", q: "How many moles are in 36.04 g of water (M = 18.02 g/mol)?", a: 2, unit: "mol", why: "n = m / M = 36.04 / 18.02 = 2.00 mol.", mis: "Multiplying by the molar mass instead of dividing." },
        { type: "mcq", level: "core", c: "Mole ratios", q: "In 2Mg + O₂ → 2MgO, how much MgO do 3 mol of Mg produce?", o: ["3 mol", "1.5 mol", "6 mol", "2 mol"], a: 0, why: "The ratio Mg : MgO is 2 : 2 (1 : 1), so 3 mol Mg makes 3 mol MgO.", mis: "Using the wrong pair of coefficients from the equation." },
        { type: "mcq", level: "core", c: "Limiting reagent", q: "3 mol of H₂ and 2 mol of O₂ react: 2H₂ + O₂ → 2H₂O. Which is the limiting reagent?", o: ["H₂", "O₂", "Neither", "Both run out together"], a: 0, why: "2 mol of O₂ would need 4 mol of H₂, but there are only 3. H₂ runs out first, even though there are more moles of it.", mis: "Choosing the reactant with fewer moles instead of comparing with the mole ratio." },
        { type: "short", level: "core", c: "Limiting reagent", q: "Explain why the limiting reagent isn’t always the reactant with the smallest mass.", a: "Reactants combine in mole ratios, not mass ratios. Different molar masses and coefficients mean you must convert to moles and compare with the ratio.", kw: [["mole", "ratio", "molar mass", "coefficient"]], why: "Equal masses can be very different numbers of moles, and the equation may need more of one reactant than another.", mis: "Comparing grams directly instead of moles." },
        { type: "num", level: "challenge", c: "Mole ratios", q: "How many grams of CO₂ form when 16.0 g of CH₄ burns completely? (CH₄ + 2O₂ → CO₂ + 2H₂O; CH₄ = 16.04 g/mol, CO₂ = 44.01 g/mol)", a: 43.9, tol: 0.02, unit: "g", why: "n(CH₄) = 16.0 / 16.04 = 0.998 mol. Ratio CH₄ : CO₂ = 1 : 1, so 0.998 mol CO₂. Mass = 0.998 × 44.01 = 43.9 g.", mis: "Skipping the conversion to moles and using grams in the ratio." }
      ]
    },
    {
      id: "g11-bio-genetics", grade: 11, subject: "biology", title: "Genetics and Mendelian Inheritance",
      summary: "You inherit one version of each gene from each parent. These versions are called alleles, and whether a trait shows depends on whether its alleles are dominant or recessive. A Punnett square predicts the chances of each trait in offspring.",
      analogy: "Imagine getting one key from each parent. If either key is the dominant kind, the door opens that way. Only with two recessive keys do you see the recessive trait.",
      sections: [
        { c: "Alleles and genotypes", text: "Alleles are versions of a gene (e.g. B for brown eyes, b for blue). The genotype is the allele pair (BB, Bb or bb); the phenotype is the visible trait. Homozygous means two identical alleles; heterozygous means two different ones." },
        { c: "Dominant and recessive", text: "A dominant allele shows whenever it’s present; one copy is enough. A recessive trait only shows when both alleles are recessive (bb). Dominant doesn’t mean “more common”." },
        { c: "Punnett squares", text: "Write one parent’s alleles across the top and the other’s down the side, then fill each box. Bb × Bb gives BB : Bb : bb in a 1 : 2 : 1 ratio, which is a 3 : 1 ratio of dominant to recessive phenotypes." }
      ],
      terms: [["Allele", "A version of a gene."], ["Genotype", "The allele pair, e.g. Bb."], ["Phenotype", "The visible trait."], ["Heterozygous", "Two different alleles."]],
      example: { p: "Two heterozygous tall pea plants are crossed (Tt × Tt). What is the probability a seedling is short?", steps: ["Fill the Punnett square: TT, Tt, Tt, tt.", "Short is recessive, so it needs tt: 1 box out of 4.", "Probability = 1/4 = 25%."], a: "25%" },
      check: { q: "B (brown) is dominant over b (blue). What is the phenotype of genotype Bb?", o: ["Brown eyes", "Blue eyes", "A mix of both", "Can’t tell"], a: 0, why: "One dominant allele is enough for the dominant trait to show." },
      cards: [["Allele", "A version of a gene.", "Alleles and genotypes"], ["Genotype vs phenotype", "Genotype = allele pair (e.g. Bb). Phenotype = the visible trait.", "Alleles and genotypes"], ["Homozygous", "Two identical alleles (BB or bb).", "Alleles and genotypes"], ["Heterozygous", "Two different alleles (Bb).", "Alleles and genotypes"], ["Bb × Bb phenotype ratio", "3 dominant : 1 recessive", "Punnett squares"]],
      qs: [
        { type: "mcq", level: "intro", c: "Alleles and genotypes", q: "Which genotype is heterozygous?", o: ["Aa", "AA", "aa", "AA and aa"], a: 0, why: "Heterozygous means two different alleles." },
        { type: "mcq", level: "intro", c: "Dominant and recessive", q: "A recessive trait appears only when the genotype is…", o: ["Homozygous recessive", "Heterozygous", "Homozygous dominant", "Any genotype"], a: 0, why: "Any dominant allele would mask it, so both alleles must be recessive." },
        { type: "num", level: "core", c: "Punnett squares", q: "Cross Aa × aa. What percentage of offspring are expected to show the recessive trait?", a: 50, unit: "%", why: "The boxes are Aa, Aa, aa, aa, so 2 of 4 (50%) are aa." },
        { type: "mcq", level: "core", c: "Punnett squares", q: "Cross BB × bb. What are the offspring genotypes?", o: ["All Bb", "All BB", "Half BB, half bb", "1 BB : 2 Bb : 1 bb"], a: 0, why: "Every offspring gets B from one parent and b from the other." },
        { type: "short", level: "core", c: "Dominant and recessive", q: "Does “dominant” mean a trait is the most common in a population? Explain.", a: "No. Dominant only means one copy of the allele is enough for the trait to show. How common it is depends on the population.", kw: [["no", "not", "doesn", "isn"], ["copy", "show", "express", "mask", "appear", "visible", "present", "one allele"]], why: "Dominance describes how alleles interact in one person, not how frequent an allele is.", mis: "Equating dominant with common." },
        { type: "num", level: "challenge", c: "Punnett squares", q: "Two parents are both carriers (Ff) of cystic fibrosis, a recessive condition. What is the probability (%) that their child is a carrier but not affected?", a: 50, unit: "%", why: "Ff × Ff gives FF, Ff, Ff, ff. Carriers are Ff: 2 of 4 = 50%.", mis: "Counting all unaffected children (75%) instead of only carriers." }
      ]
    },
    {
      id: "g11-cs-loops", grade: 11, subject: "cs", title: "Loops and Lists",
      summary: "Loops let a program repeat steps without rewriting them, and lists store many values under one name. Together they let you process lots of data, such as every score or every name, in a few lines of code.",
      analogy: "A list is a numbered row of lockers starting at locker 0. A loop is the routine of walking down the row and opening each locker in turn.",
      sections: [
        { c: "For loops", text: "Use a for loop when you know how many times to repeat. `for i in range(5)` runs with i = 0, 1, 2, 3, 4: five times, stopping before 5. `for item in my_list` visits each item." },
        { c: "While loops", text: "A while loop repeats as long as its condition stays True. Something inside the loop must eventually make the condition False, or you get an infinite loop." },
        { c: "Lists and indexing", text: "`nums = [4, 8, 15]`. Indexing starts at 0: `nums[0]` is 4, `nums[2]` is 15 and `nums[-1]` is the last item. `len(nums)` is 3. `nums.append(16)` adds to the end." }
      ],
      terms: [["Iteration", "One pass through a loop."], ["Index", "An item’s position in a list, starting at 0."], ["range()", "Generates a sequence of whole numbers."], ["Infinite loop", "A loop that never stops."]],
      example: { p: "Find the total of marks = [70, 85, 90].", steps: ["Start a running total: `total = 0`.", "Loop through the list: `for m in marks:` then indent `total = total + m`.", "Trace it: 0 → 70 → 155 → 245.", "`print(total)` shows 245."], a: "245" },
      check: { q: "What values does range(1, 4) produce?", o: ["1, 2, 3", "1, 2, 3, 4", "0, 1, 2, 3", "4"], a: 0, why: "range(start, stop) includes the start but stops before the stop value." },
      cards: [["First index of a Python list", "0", "Lists and indexing"], ["range(n) produces…", "0 up to n − 1 (n values)", "For loops"], ["nums[-1]", "The last item in the list", "Lists and indexing"], ["When to use a while loop", "When you repeat until a condition changes, not a set number of times.", "While loops"], ["Infinite loop", "A loop whose condition never becomes False.", "While loops"]],
      qs: [
        { type: "mcq", level: "intro", c: "Lists and indexing", q: "colors = ['red', 'green', 'blue']. What is colors[1]?", o: ["'green'", "'red'", "'blue'", "An error"], a: 0, why: "Indexing starts at 0, so index 1 is the second item.", mis: "Counting list positions from 1 instead of 0." },
        { type: "num", level: "intro", c: "For loops", q: "How many times does `for i in range(3, 10)` run?", a: 7, why: "It runs for 3, 4, 5, 6, 7, 8, 9: that’s 10 − 3 = 7 times.", mis: "Including the stop value." },
        { type: "num", level: "core", c: "For loops", q: "What number does this print?", code: "total = 0\nfor n in [2, 4, 6]:\n    total += n * 2\nprint(total)", a: 24, why: "Each item is doubled and added: 4 + 8 + 12 = 24." },
        { type: "mcq", level: "core", c: "While loops", q: "What does this print?", code: "x = 1\nwhile x < 20:\n    x = x * 3\nprint(x)", o: ["27", "9", "20", "Nothing: it’s an infinite loop"], a: 0, why: "x goes 1 → 3 → 9 → 27. When x is 27, x < 20 is False, so the loop stops and prints 27.", mis: "Stopping one step early: the condition is checked before each pass." },
        { type: "short", level: "core", c: "While loops", q: "What causes an infinite while loop, and how do you prevent it?", a: "The condition never becomes False. Make sure something inside the loop updates the variable in the condition (or use break).", kw: [["never", "always true", "doesn", "not change", "stays true", "never false", "always"], ["update", "change", "increment", "break", "false", "modify", "increase", "decrease"]], why: "A while loop only stops when its condition turns False, so the loop body must move it toward False.", mis: "Forgetting to update the loop variable." },
        { type: "num", level: "challenge", c: "Lists and indexing", q: "What number does this print?", code: "nums = [3, 7, 1, 9, 4]\nbest = nums[0]\nfor n in nums:\n    if n > best:\n        best = n\nprint(nums.index(best))", a: 3, why: "The loop finds the largest value, 9. nums.index(9) gives its position: 3 (counting from 0).", mis: "Printing the value 9 instead of its index, or counting from 1." }
      ]
    },

    // ───────────────────────── GRADE 12 ─────────────────────────
    {
      id: "g12-math-derivatives", grade: 12, subject: "math", title: "Introduction to Derivatives",
      summary: "A derivative measures how fast a function is changing at a single instant: the slope of the curve at one point. The power rule lets you find derivatives of polynomials quickly.",
      analogy: "A speedometer shows a derivative. Your average speed for a trip is distance ÷ time, but the speedometer tells you how fast your position is changing right now.",
      sections: [
        { c: "Rate of change", text: "The average rate of change between two points is the slope of the secant line through them. The derivative is the value that slope approaches as the points get infinitely close: f′(x) = lim (h→0) [f(x + h) − f(x)] / h." },
        { c: "Power rule", text: "If f(x) = xⁿ, then f′(x) = n·xⁿ⁻¹. Constants multiply through, sums are differentiated term by term, and the derivative of a constant is 0. So d/dx(3x² + 5x − 7) = 6x + 5." },
        { c: "Tangent lines", text: "f′(a) is the slope of the tangent line at x = a. The tangent passes through (a, f(a)), so y − f(a) = f′(a)(x − a). Where f′(x) = 0 the tangent is horizontal: a possible maximum or minimum." }
      ],
      terms: [["Derivative", "Instantaneous rate of change; slope of the tangent."], ["Tangent line", "Line touching a curve at one point with the same slope."], ["Secant line", "Line through two points on a curve."], ["Power rule", "d/dx(xⁿ) = n·xⁿ⁻¹"]],
      example: { p: "Find the equation of the tangent to f(x) = x² − 4x at x = 3.", steps: ["Differentiate: f′(x) = 2x − 4.", "Slope at x = 3: f′(3) = 6 − 4 = 2.", "Point on the curve: f(3) = 9 − 12 = −3, so (3, −3).", "Tangent: y + 3 = 2(x − 3), so y = 2x − 9."], a: "y = 2x − 9" },
      check: { q: "What is the derivative of f(x) = x⁵?", o: ["5x⁴", "x⁴", "5x⁵", "4x⁵"], a: 0, why: "Power rule: bring the 5 down and reduce the power by one." },
      cards: [["Power rule", "d/dx(xⁿ) = n·xⁿ⁻¹", "Power rule"], ["Derivative of a constant", "0", "Power rule"], ["f′(a) represents…", "The slope of the tangent at x = a (instantaneous rate of change).", "Tangent lines"], ["f′(x) = 0 means…", "A horizontal tangent: a possible maximum or minimum.", "Tangent lines"], ["Derivative of 7x", "7", "Power rule"]],
      qs: [
        { type: "mcq", level: "intro", c: "Power rule", q: "What is d/dx (4x³)?", o: ["12x²", "4x²", "12x³", "7x²"], a: 0, why: "Multiply by the power (4 × 3 = 12) and reduce the power by one (x²).", mis: "Forgetting to multiply the coefficient by the power." },
        { type: "mcq", level: "intro", c: "Rate of change", q: "What does f′(2) represent?", o: ["The slope of the tangent at x = 2", "The value of f at x = 2", "The area under f up to x = 2", "The average rate of change from 0 to 2"], a: 0, why: "f′(2) is the instantaneous rate of change: the slope of the tangent at x = 2.", mis: "Confusing f′(2) with f(2)." },
        { type: "num", level: "core", c: "Power rule", q: "If f(x) = 2x³ − 5x + 1, what is f′(2)?", a: 19, why: "f′(x) = 6x² − 5, so f′(2) = 24 − 5 = 19." },
        { type: "num", level: "core", c: "Rate of change", q: "What is the average rate of change of f(x) = x² from x = 1 to x = 4?", a: 5, why: "(f(4) − f(1)) / (4 − 1) = (16 − 1) / 3 = 5.", mis: "Using the derivative at one point instead of the slope between two points." },
        { type: "short", level: "core", c: "Tangent lines", q: "A function has f′(x) = 0 at x = 2. What does this tell you about the graph there?", a: "The tangent is horizontal (zero slope) at x = 2, so it could be a maximum, minimum or stationary point.", kw: [["horizontal", "flat", "zero slope", "slope of 0", "slope is 0", "slope of zero", "slope is zero", "max", "min", "turning", "stationary", "not changing"]], why: "The derivative is the tangent’s slope; zero slope means a horizontal tangent." },
        { type: "num", level: "challenge", c: "Tangent lines", q: "The tangent to f(x) = x³ at x = 1 is y = mx + b. What is b?", a: -2, why: "f′(x) = 3x², so m = 3. The point is (1, 1). y − 1 = 3(x − 1) gives y = 3x − 2, so b = −2.", mis: "Using the slope but forgetting to substitute the point." }
      ]
    },
    {
      id: "g12-phys-momentum", grade: 12, subject: "physics", title: "Momentum and Collisions",
      summary: "Momentum is mass in motion: p = mv. In a collision, momentum is shared between objects, but the total stays the same as long as no outside force acts. Impulse explains how forces change momentum over time.",
      analogy: "When you catch an egg, pulling your hands back stretches out the time it takes to stop. The change in momentum is the same, but the force is smaller, so the egg survives. That’s impulse.",
      sections: [
        { c: "Momentum", text: "p = mv, in kg·m/s. Momentum is a vector, so direction matters: choose a positive direction and give motion the other way a negative sign." },
        { c: "Impulse", text: "Impulse J = FΔt = Δp. The same change in momentum can come from a big force over a short time or a small force over a long time. Airbags and crumple zones increase Δt to lower F." },
        { c: "Conservation of momentum", text: "In an isolated system, total momentum before = total momentum after: m₁v₁ + m₂v₂ = m₁v₁′ + m₂v₂′. This holds for every collision; kinetic energy is only conserved in elastic ones." }
      ],
      terms: [["Momentum (p)", "p = mv, in kg·m/s."], ["Impulse (J)", "J = FΔt = change in momentum."], ["Isolated system", "No net external force acts."], ["Elastic collision", "Kinetic energy is conserved."]],
      example: { p: "A 2 kg cart moving at 3 m/s hits and sticks to a stationary 1 kg cart. What is their final speed?", steps: ["Momentum before: 2 × 3 + 1 × 0 = 6 kg·m/s.", "They stick together, so the mass after is 3 kg.", "6 = 3 × v, so v = 2 m/s in the original direction."], a: "2 m/s" },
      check: { q: "Which has more momentum: a 1000 kg car at 2 m/s or a 100 kg motorcycle at 15 m/s?", o: ["The car (2000 vs 1500 kg·m/s)", "The motorcycle", "They’re equal", "You can’t compare different vehicles"], a: 0, why: "p = mv: the car has 1000 × 2 = 2000 kg·m/s; the motorcycle has 100 × 15 = 1500 kg·m/s." },
      cards: [["Momentum formula", "p = mv (kg·m/s)", "Momentum"], ["Impulse", "J = FΔt = Δp", "Impulse"], ["Why airbags work", "They increase the stopping time, which reduces the force for the same change in momentum.", "Impulse"], ["Conservation of momentum", "Total momentum is constant in an isolated system.", "Conservation of momentum"], ["Elastic vs inelastic", "Elastic conserves kinetic energy; inelastic doesn’t. Momentum is conserved in both.", "Conservation of momentum"]],
      qs: [
        { type: "num", level: "intro", c: "Momentum", q: "What is the momentum of a 0.15 kg ball moving at 40 m/s, in kg·m/s?", a: 6, unit: "kg·m/s", why: "p = mv = 0.15 × 40 = 6 kg·m/s." },
        { type: "mcq", level: "intro", c: "Impulse", q: "Impulse is equal to…", o: ["The change in momentum", "Mass times acceleration", "The final momentum", "Force divided by time"], a: 0, why: "J = FΔt = Δp: impulse equals the change in momentum." },
        { type: "num", level: "core", c: "Impulse", q: "A 60 kg skater’s speed changes from 0 to 5 m/s in 2 s. What is the average net force, in N?", a: 150, unit: "N", why: "Δp = 60 × 5 = 300 kg·m/s. F = Δp / Δt = 300 / 2 = 150 N." },
        { type: "num", level: "core", c: "Conservation of momentum", q: "A 4 kg cart at 5 m/s collides with and sticks to a stationary 6 kg cart. What is their final speed, in m/s?", a: 2, unit: "m/s", why: "Momentum before = 4 × 5 = 20 kg·m/s. After: 20 = (4 + 6)v, so v = 2 m/s.", mis: "Forgetting that the combined mass moves together after sticking." },
        { type: "short", level: "core", c: "Impulse", q: "Use impulse to explain why landing with bent knees hurts less than landing with straight legs.", a: "Bending your knees increases the time it takes to stop. Your change in momentum is the same, so a longer time means a smaller force (F = Δp / Δt).", kw: [["time", "longer", "slower", "gradual"], ["force", "smaller", "less", "reduce", "lower"]], why: "Impulse FΔt equals your fixed change in momentum; increase Δt and F must drop." },
        { type: "num", level: "challenge", c: "Conservation of momentum", q: "A 50 g bullet leaves a 4 kg rifle at 400 m/s. What is the rifle’s recoil speed, in m/s?", a: 5, unit: "m/s", why: "Total momentum starts at 0. Bullet: 0.05 × 400 = 20 kg·m/s, so the rifle has −20 kg·m/s. v = 20 / 4 = 5 m/s backward.", mis: "Leaving the bullet’s mass in grams instead of converting to kg." }
      ]
    },
    {
      id: "g12-chem-acids", grade: 12, subject: "chemistry", title: "Acids, Bases and pH",
      summary: "Acids donate hydrogen ions (H⁺) and bases accept them. The pH scale measures how acidic a solution is from its H⁺ concentration, on a logarithmic scale, so each step of 1 is a tenfold change.",
      analogy: "The pH scale works like the scale used for earthquakes: going from pH 4 to pH 3 isn’t “a bit more acidic”; it’s ten times more H⁺.",
      sections: [
        { c: "Acid–base definitions", text: "Brønsted–Lowry: an acid is a proton (H⁺) donor and a base is a proton acceptor. In HCl + H₂O → H₃O⁺ + Cl⁻, HCl donates H⁺ and water accepts it." },
        { c: "pH scale", text: "pH = −log[H⁺]. Below 7 is acidic, 7 is neutral (at 25 °C) and above 7 is basic. [H⁺] = 1 × 10⁻³ mol/L gives pH 3. Also, pH + pOH = 14." },
        { c: "Strong vs weak acids", text: "Strong acids (HCl, HNO₃, H₂SO₄) ionize completely in water; weak acids, like acetic acid, only partly. “Strong” describes ionization, not concentration: a dilute strong acid can have a higher pH than a concentrated weak one." }
      ],
      terms: [["Brønsted–Lowry acid", "A proton (H⁺) donor."], ["pH", "−log[H⁺]"], ["Strong acid", "Ionizes completely in water."], ["Conjugate base", "What remains after an acid donates H⁺."]],
      example: { p: "Find the pH of 0.01 mol/L HCl.", steps: ["HCl is a strong acid, so it ionizes completely: [H⁺] = 0.01 mol/L = 1 × 10⁻² mol/L.", "pH = −log(1 × 10⁻²).", "pH = 2."], a: "pH 2" },
      check: { q: "A solution has a pH of 9. It is…", o: ["Basic", "Acidic", "Neutral", "Impossible to tell"], a: 0, why: "Anything above 7 (at 25 °C) is basic." },
      cards: [["Brønsted–Lowry acid", "Proton (H⁺) donor", "Acid–base definitions"], ["Brønsted–Lowry base", "Proton (H⁺) acceptor", "Acid–base definitions"], ["pH formula", "pH = −log[H⁺]", "pH scale"], ["One pH unit lower means…", "10 times more H⁺", "pH scale"], ["Strong acid", "Ionizes completely in water (e.g. HCl).", "Strong vs weak acids"]],
      qs: [
        { type: "mcq", level: "intro", c: "Acid–base definitions", q: "A Brønsted–Lowry base is a…", o: ["Proton acceptor", "Proton donor", "Electron donor", "Hydroxide producer only"], a: 0, why: "Bases accept H⁺ (protons); acids donate them.", mis: "Swapping donor and acceptor." },
        { type: "mcq", level: "intro", c: "pH scale", q: "Which pH is the most acidic?", o: ["2", "6", "7", "12"], a: 0, why: "Lower pH means more H⁺, so 2 is the most acidic." },
        { type: "num", level: "core", c: "pH scale", q: "What is the pH of a solution with [H⁺] = 1 × 10⁻⁵ mol/L?", a: 5, why: "pH = −log(10⁻⁵) = 5." },
        { type: "num", level: "core", c: "pH scale", q: "How many times more H⁺ does a solution at pH 3 have than one at pH 5?", a: 100, why: "Each pH unit is a factor of 10, and 2 units = 10 × 10 = 100 times.", mis: "Treating the pH scale as linear (answering 2)." },
        { type: "short", level: "core", c: "Strong vs weak acids", q: "What is the difference between a strong acid and a concentrated acid?", a: "Strong means the acid ionizes completely in water; concentrated means there’s a lot of acid dissolved per litre.", kw: [["ioniz", "ionis", "dissociat", "break", "split"], ["amount", "concentration", "how much", "dissolved", "moles", "per litre", "per liter", "lot of"]], why: "Strength is about how completely it ionizes; concentration is about how much is present.", mis: "Using “strong” and “concentrated” as if they mean the same thing." },
        { type: "num", level: "challenge", c: "pH scale", q: "The pOH of a solution is 3. What is its pH?", a: 11, why: "pH + pOH = 14, so pH = 14 − 3 = 11.", mis: "Treating pOH as if it were pH." }
      ]
    },
    {
      id: "g12-bio-protein", grade: 12, subject: "biology", title: "DNA Replication and Protein Synthesis",
      summary: "DNA holds the instructions for building proteins. Before a cell divides, it copies its DNA (replication). To use a gene, the cell copies it into mRNA (transcription), then ribosomes read the mRNA to build a protein (translation).",
      analogy: "DNA is a master cookbook kept in the library (the nucleus). You photocopy one recipe (mRNA) to take to the kitchen (the ribosome), where the cook follows it to make the dish (a protein).",
      sections: [
        { c: "DNA replication", text: "Helicase unzips the double helix and DNA polymerase adds matching nucleotides (A–T, C–G) to each strand. Each new molecule has one old and one new strand: semi-conservative replication." },
        { c: "Transcription", text: "In the nucleus, RNA polymerase builds mRNA from the DNA template. RNA uses uracil (U) instead of thymine, so the DNA template TAC is transcribed into the mRNA codon AUG." },
        { c: "Translation", text: "At the ribosome, each three-base mRNA codon codes for one amino acid. tRNA molecules carry amino acids, matching their anticodons to the codons. AUG starts translation; stop codons end it." }
      ],
      terms: [["Codon", "Three mRNA bases coding for one amino acid."], ["mRNA", "Messenger RNA: a copy of a gene."], ["Semi-conservative", "Each new DNA keeps one original strand."], ["RNA polymerase", "Enzyme that builds mRNA."]],
      example: { p: "The DNA template strand reads TAC GGA. What is the mRNA, and which amino acids does it code for?", steps: ["Pair each base, using U instead of T in RNA: T→A, A→U, C→G, G→C, G→C, A→U.", "mRNA: AUG CCU.", "Look up the codons: AUG = Met (start), CCU = Pro.", "The chain begins Met–Pro."], a: "mRNA AUG CCU → Met–Pro" },
      check: { q: "Where does transcription happen in a eukaryotic cell?", o: ["The nucleus", "The ribosome", "The mitochondria", "The cell membrane"], a: 0, why: "DNA stays in the nucleus, so mRNA is made there and then travels to the ribosomes." },
      cards: [["Base pairing in DNA", "A–T and C–G", "DNA replication"], ["Base in RNA that replaces thymine", "Uracil (U)", "Transcription"], ["Transcription", "DNA → mRNA, in the nucleus", "Transcription"], ["Translation", "mRNA → protein, at the ribosome", "Translation"], ["Codon", "Three mRNA bases coding for one amino acid", "Translation"]],
      qs: [
        { type: "mcq", level: "intro", c: "Transcription", q: "Which base is found in RNA but not DNA?", o: ["Uracil", "Thymine", "Adenine", "Guanine"], a: 0, why: "RNA uses uracil in place of thymine." },
        { type: "mcq", level: "intro", c: "Translation", q: "How many mRNA bases make up one codon?", o: ["3", "1", "2", "4"], a: 0, why: "A codon is a triplet: three bases code for one amino acid." },
        { type: "mcq", level: "core", c: "DNA replication", q: "Why is DNA replication called semi-conservative?", o: ["Each new DNA molecule keeps one original strand", "Only half of the DNA is copied", "Half of the bases are changed", "It conserves energy"], a: 0, why: "Each daughter molecule is half old (template) strand and half new strand.", mis: "Thinking “semi” means only half the DNA is copied." },
        { type: "mcq", level: "core", c: "Transcription", q: "The DNA template strand reads AGC. What is the mRNA?", o: ["UCG", "TCG", "AGC", "UGC"], a: 0, why: "A→U, G→C, C→G, so the mRNA is UCG.", mis: "Pairing A with T in RNA instead of U." },
        { type: "short", level: "core", c: "Translation", q: "What is the job of tRNA during translation?", a: "tRNA carries specific amino acids to the ribosome and matches its anticodon to the mRNA codon.", kw: [["amino acid"], ["carr", "bring", "deliver", "transport"]], why: "Each tRNA brings one amino acid and reads the codon with its anticodon, so the amino acids join in the right order.", mis: "Mixing up tRNA (carries amino acids) with mRNA (carries the code)." },
        { type: "num", level: "challenge", c: "Translation", q: "An mRNA has 300 bases from the start codon to just before the stop codon. How many amino acids does it code for?", a: 100, why: "Each codon is 3 bases: 300 / 3 = 100 codons, so 100 amino acids.", mis: "Forgetting that one amino acid needs three bases." }
      ]
    },
    {
      id: "g12-cs-algorithms", grade: 12, subject: "cs", title: "Searching, Sorting and Big-O",
      summary: "An algorithm is a step-by-step method for solving a problem. Some are much faster than others as data grows, and Big-O notation describes how the number of steps grows with the input size n.",
      analogy: "To find a word in a dictionary, you could read every page from the start (linear search), or open the middle and keep jumping to the correct half (binary search). The second way only works because the dictionary is sorted.",
      sections: [
        { c: "Linear vs binary search", text: "Linear search checks items one by one: up to n steps, O(n). Binary search needs sorted data and halves the search range each step, so it takes about log₂(n) steps: O(log n). For 1,000,000 items that’s about 20 steps." },
        { c: "Sorting algorithms", text: "Bubble sort and selection sort compare items using nested loops: O(n²). Merge sort splits the list in half, sorts each half and merges them: O(n log n), much faster for large lists." },
        { c: "Big-O notation", text: "Big-O describes how runtime grows as n grows, ignoring constants. From slowest-growing to fastest-growing: O(1), O(log n), O(n), O(n log n), O(n²). Doubling n doubles O(n) work but quadruples O(n²) work." }
      ],
      terms: [["Algorithm", "A step-by-step method to solve a problem."], ["Binary search", "Repeatedly halves a sorted list: O(log n)."], ["Big-O", "How steps grow with input size n."], ["Merge sort", "Divide, sort and merge: O(n log n)."]],
      example: { p: "At most how many halvings does binary search need on a sorted list of 64 items?", steps: ["Each comparison halves the range: 64 → 32 → 16 → 8 → 4 → 2 → 1.", "That’s 6 halvings, because log₂(64) = 6.", "So about 6–7 comparisons, compared with up to 64 for linear search."], a: "About log₂(64) = 6 halvings" },
      check: { q: "What must be true before you can use binary search?", o: ["The list is sorted", "The list has an even length", "The list contains only numbers", "The target is definitely in the list"], a: 0, why: "Binary search decides which half to discard by comparing with the middle item, which only works on sorted data." },
      cards: [["Linear search complexity", "O(n)", "Linear vs binary search"], ["Binary search complexity", "O(log n), and it requires sorted data", "Linear vs binary search"], ["Bubble sort complexity", "O(n²)", "Sorting algorithms"], ["Merge sort complexity", "O(n log n)", "Sorting algorithms"], ["What Big-O describes", "How the number of steps grows with input size n", "Big-O notation"]],
      qs: [
        { type: "mcq", level: "intro", c: "Big-O notation", q: "Which grows slowest as n gets large?", o: ["O(log n)", "O(n)", "O(n log n)", "O(n²)"], a: 0, why: "log n grows very slowly: doubling n adds just one step." },
        { type: "mcq", level: "intro", c: "Linear vs binary search", q: "Binary search requires the data to be…", o: ["Sorted", "Unique", "Numeric", "Stored in a linked list"], a: 0, why: "It relies on order to discard half the list each step." },
        { type: "num", level: "core", c: "Linear vs binary search", q: "About how many comparisons does binary search need, at most, on a sorted list of 1024 items?", a: 10, tolAbs: 1, why: "log₂(1024) = 10, because 2¹⁰ = 1024. (Counting the final check, 11 is also fine.)", mis: "Dividing by 2 once (512) instead of counting how many halvings it takes." },
        { type: "mcq", level: "core", c: "Sorting algorithms", q: "Which sorting algorithm is O(n log n)?", o: ["Merge sort", "Bubble sort", "Selection sort", "Insertion sort"], a: 0, why: "Merge sort splits the list log n times and does O(n) work merging at each level." },
        { type: "short", level: "core", c: "Big-O notation", q: "An O(n²) algorithm takes 1 second for 1,000 items. Roughly how long will it take for 2,000 items, and why?", a: "About 4 seconds. Doubling n multiplies n² by 2² = 4.", kw: [["4", "four", "quadruple"], ["square", "n²", "n^2", "doubl", "2²", "2^2", "times"]], need: 1, why: "For O(n²), the work scales with the square of n: (2n)² = 4n².", mis: "Assuming every algorithm scales linearly (answering 2 seconds)." },
        { type: "num", level: "challenge", c: "Big-O notation", q: "An O(n) algorithm processes 500 items in 2 ms. Roughly how many ms will 5,000 items take?", a: 20, unit: "ms", why: "Linear: 10× the items means 10× the time, so 20 ms." }
      ]
    }
  ]
};
