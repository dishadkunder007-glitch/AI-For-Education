import { CompactQuestionTuple, SchoolAssessmentQuestion, mapQuestions } from '../schoolQuestionTypes';

const CLS = 'Class 7' as const;

const C7_MATH_PRACTICE: CompactQuestionTuple[] = [
  ['C7-P-M01', 'Integers', 'Product of Integers', 'Easy', 'Evaluate: (-6) × (-5) × (-2).', ['60', '-60', '13', '-30'], 1, 'Multiplying three negative integers gives a negative product: (-6)×(-5) = +30; (+30)×(-2) = -60.'],
  ['C7-P-M02', 'Integers', 'Distributive Property', 'Medium', 'Simplify (-27) × 16 + (-27) × 14 using the distributive law.', ['-810', '810', '-720', '270'], 0, '(-27) × (16 + 14) = (-27) × 30 = -810.'],
  ['C7-P-M03', 'Fractions & Decimals', 'Fraction Division', 'Medium', 'Compute: 3/8 ÷ 9/16.', ['27/128', '2/3', '3/2', '1/2'], 1, 'Multiply by the reciprocal: (3/8) × (16/9) = 48/72 = 2/3.'],
  ['C7-P-M04', 'Data Handling', 'Arithmetic Mean', 'Easy', 'Find the mean of the scores 12, 18, 22, 14, and 24.', ['16', '18', '20', '22'], 1, 'Sum = 12+18+22+14+24 = 90; Mean = 90 ÷ 5 = 18.'],
  ['C7-P-M05', 'Simple Equations', 'Linear Transposition', 'Medium', 'Solve for p: 4p − 7 = 21.', ['5', '6', '7', '8'], 2, '4p = 21 + 7 = 28 ⇒ p = 28 ÷ 4 = 7.'],
  ['C7-P-M06', 'Lines & Angles', 'Supplementary Angles', 'Easy', 'Two angles form a linear pair. If one angle measures 68°, find the other.', ['22°', '102°', '112°', '122°'], 2, 'Angles on a straight line add up to 180°: 180° − 68° = 112°.'],
  ['C7-P-M07', 'The Triangle & Its Properties', 'Exterior Angle', 'Medium', 'In a triangle, two interior opposite angles measure 45° and 65°. Find the exterior angle.', ['100°', '110°', '70°', '120°'], 1, 'Exterior angle equals the sum of opposite interior angles = 45° + 65° = 110°.'],
  ['C7-P-M08', 'Comparing Quantities', 'Percentage Profit', 'Challenge', 'A cricket bat bought for ₹800 is sold for ₹960. Find the profit percentage.', ['15%', '20%', '25%', '16%'], 1, 'Profit = ₹160; Profit % = (160 / 800) × 100 = 20%.'],
  ['C7-P-M09', 'Rational Numbers', 'Additive Inverse', 'Easy', 'What is the additive inverse of -5/11?', ['-11/5', '5/11', '11/5', '0'], 1, 'Adding 5/11 to -5/11 produces 0.'],
  ['C7-P-M10', 'Exponents & Powers', 'Laws of Exponents', 'Challenge', 'Simplify using exponent laws: (2⁵ × 2³) ÷ 2⁴.', ['2⁴ (16)', '2² (4)', '2⁸ (256)', '2¹²'], 0, '2^(5+3−4) = 2⁴ = 16.'],
];

const C7_MATH_QUIZ: CompactQuestionTuple[] = [
  ['C7-Q-M01', 'Integers', 'Elevator Word Problem', 'Medium', 'A mine lift descends at 4 m per minute from 12 m above ground. How long does it take to reach -20 m?', ['5 minutes', '8 minutes', '6 minutes', '10 minutes'], 1, 'Total vertical distance = 12 − (-20) = 32 m; Time = 32 ÷ 4 = 8 minutes.'],
  ['C7-Q-M02', 'Decimals', 'Decimal Multiplication', 'Easy', 'What is the product of 2.05 and 0.4?', ['8.2', '0.82', '0.082', '0.802'], 1, '205 × 4 = 820; placing 3 decimal digits from right yields 0.820 = 0.82.'],
  ['C7-Q-M03', 'Data Handling', 'Median', 'Medium', 'Find the median of the observations: 29, 17, 41, 23, 35.', ['23', '29', '35', '17'], 1, 'Ascending order: 17, 23, 29, 35, 41; the middle (3rd) value is 29.'],
  ['C7-Q-M04', 'Simple Equations', 'Number Word Problem', 'Medium', 'One-fourth of a number minus 3 equals 5. What is the number?', ['24', '32', '20', '28'], 1, 'x/4 = 8 ⇒ x = 32.'],
  ['C7-Q-M05', 'Lines & Angles', 'Transversal Angles', 'Medium', 'If a transversal intersects two parallel lines, what is the sum of interior angles on the same side?', ['90°', '180°', '270°', '360°'], 1, 'Co-interior angles on the same side of a transversal between parallel lines are supplementary (180°).'],
  ['C7-Q-M06', 'Triangles', 'Pythagoras Theorem', 'Challenge', 'A right-angled triangle has legs 5 cm and 12 cm. Find the length of its hypotenuse.', ['13 cm', '15 cm', '17 cm', '14 cm'], 0, '√(5² + 12²) = √(25 + 144) = √169 = 13 cm.'],
  ['C7-Q-M07', 'Comparing Quantities', 'Simple Interest', 'Easy', 'Calculate the simple interest on ₹3,000 at 8% per annum for 2 years.', ['₹240', '₹480', '₹600', '₹360'], 1, 'SI = (P × R × T)/100 = (3000 × 8 × 2)/100 = ₹480.'],
  ['C7-Q-M08', 'Perimeter & Area', 'Area of Circle', 'Medium', 'Find the circumference of a circular wheel of radius 14 cm (take π = 22/7).', ['44 cm', '88 cm', '154 cm', '616 cm'], 1, 'Circumference = 2πr = 2 × (22/7) × 14 = 88 cm.'],
  ['C7-Q-M09', 'Algebraic Expressions', 'Coefficient', 'Easy', 'What is the numerical coefficient of x² in the expression 7y − 9x² + 4x?', ['7', '9', '-9', '4'], 2, 'The constant multiplying x² including its sign is -9.'],
  ['C7-Q-M10', 'Symmetry', 'Rotational Symmetry', 'Easy', 'What is the order of rotational symmetry of an equilateral triangle?', ['1', '2', '3', '6'], 2, 'Rotating an equilateral triangle by 120°, 240°, and 360° maps it onto itself (order 3).'],
];

const C7_MATH_MOCK: CompactQuestionTuple[] = [
  ['C7-M-M01', 'Integers', 'Division Identity', 'Easy', 'If (-144) ÷ x = +12, find the integer x.', ['12', '-12', '-1', '14'], 1, 'Negative divided by negative gives positive: (-144) ÷ (-12) = +12.'],
  ['C7-M-M02', 'Fractions', 'Mixed Operations', 'Medium', 'A ribbon 9/2 m long is cut into pieces of length 3/4 m each. How many pieces are obtained?', ['4 pieces', '6 pieces', '8 pieces', '5 pieces'], 1, '(9/2) ÷ (3/4) = (9/2) × (4/3) = 36/6 = 6 pieces.'],
  ['C7-M-M03', 'Data Handling', 'Probability Basics', 'Easy', 'When a fair six-sided die is rolled once, what is the probability of getting an even number?', ['1/6', '1/3', '1/2', '2/3'], 2, 'Even faces are {2, 4, 6}: 3 out of 6 = 3/6 = 1/2.'],
  ['C7-M-M04', 'Lines & Angles', 'Complementary Angles', 'Medium', 'Two complementary angles differ by 16°. Find the larger angle.', ['37°', '53°', '64°', '45°'], 1, 'x + (x − 16°) = 90° ⇒ 2x = 106° ⇒ x = 53°.'],
  ['C7-M-M05', 'Triangles', 'Isosceles Triangle', 'Medium', 'In an isosceles triangle, the vertex angle is 50°. Find each base angle.', ['50°', '65°', '70°', '80°'], 1, 'Sum of base angles = 180° − 50° = 130° ⇒ each base angle = 130° ÷ 2 = 65°.'],
  ['C7-M-M06', 'Rational Numbers', 'Rational Comparison', 'Challenge', 'Which rational number is greater: -3/4 or -2/3?', ['-3/4', '-2/3', 'Both are equal', 'Cannot compare'], 1, 'Rewrite as -9/12 and -8/12; since -8 > -9, -2/3 is greater.'],
  ['C7-M-M07', 'Perimeter & Area', 'Area of Parallelogram', 'Medium', 'Find the height of a parallelogram whose area is 180 sq cm and base is 15 cm.', ['10 cm', '12 cm', '14 cm', '15 cm'], 1, 'Area = base × height ⇒ height = 180 ÷ 15 = 12 cm.'],
  ['C7-M-M08', 'Perimeter & Area', 'Area of Triangle', 'Easy', 'What is the area of a triangle of base 18 cm and height 9 cm?', ['162 sq cm', '81 sq cm', '54 sq cm', '27 sq cm'], 1, 'Area = ½ × base × height = ½ × 18 × 9 = 81 sq cm.'],
  ['C7-M-M09', 'Algebraic Expressions', 'Value Substitution', 'Medium', 'Find the value of 3a² − 2b + 5 when a = -2 and b = 3.', ['11', '-1', '5', '17'], 0, '3(-2)² − 2(3) + 5 = 3(4) − 6 + 5 = 12 − 6 + 5 = 11.'],
  ['C7-M-M10', 'Exponents & Powers', 'Standard Scientific Form', 'Challenge', 'Express 5,83,00,000 in standard exponential form.', ['5.83 × 10⁶', '5.83 × 10⁷', '58.3 × 10⁶', '5.83 × 10⁸'], 1, 'Moving decimal 7 places left from right end gives 5.83 × 10⁷.'],
];

const C7_SCI_PRACTICE: CompactQuestionTuple[] = [
  ['C7-P-S01', 'Nutrition in Plants', 'Photosynthesis', 'Easy', 'Which pigment inside chloroplasts captures solar energy for photosynthesis?', ['Haemoglobin', 'Chlorophyll', 'Carotene', 'Melanin'], 1, 'Chlorophyll absorbs sunlight to convert CO₂ and water into glucose and oxygen.'],
  ['C7-P-S02', 'Nutrition in Plants', 'Parasitic Plant', 'Easy', 'Cuscuta (Amarbel) derives nutrients from a host plant without chlorophyll, making it a:', ['Autotroph', 'Total stem parasite', 'Saprotroph', 'Insectivore'], 1, 'Cuscuta wraps around green host plants using haustoria to draw food.'],
  ['C7-P-S03', 'Nutrition in Animals', 'Digestion Enzymes', 'Medium', 'Which organ secretes bile juice stored in the gall bladder to help digest fats?', ['Pancreas', 'Liver', 'Stomach', 'Salivary gland'], 1, 'The liver produces bile, which emulsifies large fat globules into droplets.'],
  ['C7-P-S04', 'Heat', 'Heat Transfer Modes', 'Easy', 'By which mode of heat transfer does sunlight reach Earth across outer space vacuum?', ['Conduction', 'Convection', 'Radiation', 'Evaporation'], 2, 'Radiation requires no material medium to propagate thermal energy.'],
  ['C7-P-S05', 'Acids, Bases & Salts', 'Indicators', 'Medium', 'What colour change occurs when soap solution (a base) is added to turmeric indicator paste?', ['Turns bright blue', 'Turns reddish-brown', 'Turns colourless', 'Turns violet'], 1, 'Natural turmeric turns deep reddish-brown in basic solutions.'],
  ['C7-P-S06', 'Physical & Chemical Changes', 'Rusting Prevention', 'Medium', 'Depositing a thin protective coat of zinc onto iron articles to stop rusting is called:', ['Crystallisation', 'Galvanisation', 'Sublimation', 'Distillation'], 1, 'Zinc coating prevents moisture and oxygen from attacking iron.'],
  ['C7-P-S07', 'Respiration in Organisms', 'Anaerobic Muscle Respiration', 'Challenge', 'Heavy sprinting causes muscle cramps when muscle cells briefly respire anaerobically producing:', ['Acetic acid', 'Lactic acid', 'Citric acid', 'Formic acid'], 1, 'Insufficient oxygen triggers lactic acid buildup from partial glucose breakdown.'],
  ['C7-P-S08', 'Transportation in Animals', 'Blood Components', 'Easy', 'Which blood cells fight harmful bacteria and viruses invading our body?', ['Red blood cells', 'White blood cells (WBCs)', 'Platelets', 'Plasma only'], 1, 'WBCs defend against infections, while RBCs carry oxygen and platelets clot blood.'],
  ['C7-P-S09', 'Motion & Time', 'Speed Formula', 'Easy', 'A bus covers 180 km in 3 hours. Calculate its average speed.', ['50 km/h', '60 km/h', '75 km/h', '90 km/h'], 1, 'Speed = Distance ÷ Time = 180 ÷ 3 = 60 km/h.'],
  ['C7-P-S10', 'Electric Current & Its Effects', 'Electromagnet', 'Medium', 'Which core material significantly strengthens a current-carrying coil to make an electromagnet?', ['Plastic rod', 'Soft iron piece', 'Copper plate', 'Dry wood'], 1, 'Soft iron magnetizes strongly while current flows and demagnetizes quickly when switched off.'],
];

const C7_SCI_QUIZ: CompactQuestionTuple[] = [
  ['C7-Q-S01', 'Nutrition in Plants', 'Insectivorous Plants', 'Medium', 'Why does the pitcher plant trap and digest insects even though it has green leaves?', ['To escape sunlight', 'To fulfill its nitrogen requirements from nitrogen-poor soil', 'To produce flowers', 'To scare birds'], 1, 'Boggy soils lack usable nitrogen; digested insects supply extra amino nitrogen.'],
  ['C7-Q-S02', 'Nutrition in Animals', 'Ruminants', 'Easy', 'Plant-eating animals like cows quickly swallow grass and bring cud back to chew again. They are called:', ['Omnivores', 'Ruminants', 'Carnivores', 'Detritivores'], 1, 'Ruminants possess a four-chambered stomach beginning with the rumen for cellulose digestion.'],
  ['C7-Q-S03', 'Heat', 'Sea & Land Breeze', 'Medium', 'During daytime along coastlines, cool air blows from sea toward warm land due to:', ['Conduction', 'Convection currents', 'Radiation reflection', 'Magnetic winds'], 1, 'Land warms faster than water, causing warm air to rise and cooler sea air to flow inland.'],
  ['C7-Q-S04', 'Acids, Bases & Salts', 'Neutralisation', 'Easy', 'An ant sting injects formic acid into the skin. Rubbing which mild base provides relief?', ['Lemon juice', 'Moist baking soda (NaHCO₃)', 'Vinegar', 'Tamarind pulp'], 1, 'Baking soda neutralises the injected formic acid to form neutral salt and water.'],
  ['C7-Q-S05', 'Physical & Chemical Changes', 'Lime Water Test', 'Medium', 'When carbon dioxide gas is bubbled through lime water, it turns milky due to formation of:', ['Calcium chloride', 'Calcium carbonate', 'Sodium hydroxide', 'Calcium sulphate'], 1, 'Ca(OH)₂ + CO₂ → CaCO₃↓ (white insoluble precipitate) + H₂O.'],
  ['C7-Q-S06', 'Respiration in Organisms', 'Cockroach Spiracles', 'Medium', 'Insects like cockroaches exchange respiratory gases through side body openings called:', ['Alveoli', 'Spiracles', 'Stomata', 'Nephridia'], 1, 'Spiracles lead into a branching tracheal tube network supplying oxygen directly to tissues.'],
  ['C7-Q-S07', 'Reproduction in Plants', 'Vegetative Propagation', 'Easy', 'Bryophyllum plants naturally sprout new miniature plantlets along the:', ['Roots', 'Leaf notches/margins', 'Flower petals', 'Thorns'], 1, 'Buds located in Bryophyllum leaf margin notches drop onto moist soil and grow.'],
  ['C7-Q-S08', 'Light', 'Concave Mirror', 'Challenge', 'Why do dentists use small concave mirrors when examining a patient’s teeth?', ['To see a wider distant view', 'When placed close to a tooth, a concave mirror produces an enlarged upright image', 'To cast shadows', 'To split sunlight into 7 colours'], 1, 'Inside its focal length, a concave mirror forms a magnified virtual erect image.'],
  ['C7-Q-S09', 'Motion & Time', 'Pendulum', 'Medium', 'A simple pendulum completes 20 oscillations in 40 seconds. What is its time period?', ['0.5 s', '2 s', '20 s', '40 s'], 1, 'Time period = Total time ÷ Number of oscillations = 40 ÷ 20 = 2 seconds.'],
  ['C7-Q-S10', 'Forests: Our Lifeline', 'Decomposers', 'Easy', 'Fungi and bacteria convert fallen leaves and dead animal matter into dark nutrient-rich humus. They are:', ['Producers', 'Decomposers', 'Herbivores', 'Pollutants'], 1, 'Decomposers recycle mineral nutrients back into forest topsoil.'],
];

const C7_SCI_MOCK: CompactQuestionTuple[] = [
  ['C7-M-S01', 'Nutrition in Plants', 'Rhizobium Symbiosis', 'Medium', 'Rhizobium bacteria live inside root nodules of leguminous crops (like peas) and convert atmospheric nitrogen into:', ['Carbonic acid', 'Soluble nitrogenous compounds (nitrates)', 'Starch', 'Oxygen gas'], 1, 'Symbiotic Rhizobium fixes nitrogen for the legume while receiving carbohydrates in return.'],
  ['C7-M-S02', 'Nutrition in Animals', 'Villi Absorption', 'Medium', 'Thousands of finger-like projections called villi line the inner wall of the small intestine in order to:', ['Store hydrochloric acid', 'Increase surface area for rapid nutrient absorption', 'Push food backward', 'Produce saliva'], 1, 'Villi expand absorptive surface area with rich blood capillaries.'],
  ['C7-M-S03', 'Heat', 'Clinical Thermometer', 'Easy', 'What prevents the mercury level from dropping on its own when a clinical thermometer is taken out of the mouth?', ['Glass bulb', 'Kink (constriction) near the bulb', 'Thick wooden cover', 'Alcohol drop'], 1, 'The tiny kink traps mercury until shaken down so temperature can be read accurately.'],
  ['C7-M-S04', 'Acids, Bases & Salts', 'Litmus Source', 'Easy', 'Natural purple litmus dye is extracted primarily from which symbiotic organisms?', ['Ferns', 'Lichens', 'Cacti', 'Coral polyps'], 1, 'Lichens yield litmus solution which turns red in acid and blue in base.'],
  ['C7-M-S05', 'Respiration in Organisms', 'Inhalation Mechanism', 'Medium', 'During normal inhalation in humans, what happens to the diaphragm and ribs?', ['Diaphragm moves up and ribs move inward', 'Diaphragm moves down and ribs move up & outward', 'Both stay motionless', 'Lungs shrink completely'], 1, 'Chest cavity volume increases, lowering air pressure so fresh air rushes into lungs.'],
  ['C7-M-S06', 'Transportation in Plants', 'Xylem vs Phloem', 'Medium', 'Which vascular tissue transports prepared food (sugars) from green leaves to roots and fruits?', ['Xylem', 'Phloem', 'Epidermis', 'Pith'], 1, 'Xylem carries water upward; Phloem distributes food throughout the plant.'],
  ['C7-M-S07', 'Reproduction in Plants', 'Seed Dispersal', 'Easy', 'Why do seeds of drumsticks and maple possess papery wing-like extensions?', ['For floating in oceans', 'For dispersal by wind', 'For sticking to animal fur', 'For bursting pods underwater'], 1, 'Winged seeds glide far from the parent tree on wind currents.'],
  ['C7-M-S08', 'Electric Current & Its Effects', 'Safety Fuse', 'Challenge', 'How does an electric fuse protect household appliances during a sudden short circuit?', ['By increasing voltage', 'Its low-melting-point wire melts and breaks the circuit cleanly', 'It absorbs lightning into batteries', 'It reverses current direction'], 1, 'Excessive current heats the fuse wire past its low melting point, breaking current flow safely.'],
  ['C7-M-S09', 'Light', 'Newton’s Disc', 'Easy', 'Spinning a circular disc painted with seven rainbow colours quickly makes it appear:', ['Jet black', 'Nearly white', 'Bright green', 'Dark violet'], 1, 'Rapid rotation blends all seven spectral colours on our retina into white light.'],
  ['C7-M-S10', 'Wastewater Story', 'Sewage Treatment', 'Medium', 'In a wastewater treatment plant, anaerobic bacteria digest organic sludge inside closed tanks to generate:', ['Pure petrol', 'Biogas (methane) and dried manure', 'Liquid chlorine', 'Sulphuric acid'], 1, 'Biogas produced from sludge digestion can power plant electricity or heating.'],
];

const C7_SOC_PRACTICE: CompactQuestionTuple[] = [
  ['C7-P-SS01', 'Tracing Changes Through a Thousand Years', 'Cartography', 'Easy', 'A person skilled in drawing accurate geographical maps is known as a:', ['Calligrapher', 'Cartographer', 'Archivist', 'Archaeologist'], 1, 'Arab geographer Al-Idrisi was a famous 12th-century cartographer.'],
  ['C7-P-SS02', 'New Kings and Kingdoms', 'Chola Bronze & Assemblies', 'Medium', 'Under the Chola Empire, associations of traders functioning in towns were called:', ['Ur', 'Sabha', 'Nagaram', 'Samanta'], 2, 'Ur was a village settlement, Sabha an assembly of Brahmana landholders, and Nagaram a merchant guild.'],
  ['C7-P-SS03', 'The Delhi Sultans', 'Sultanate Women Rulers', 'Easy', 'Who became the first and only woman Sultan to ascend the throne of Delhi in 1236 CE?', ['Nur Jahan', 'Raziya Sultan', 'Chand Bibi', 'Rani Durgavati'], 1, 'Iltutmish’s daughter Raziya ruled Delhi from 1236 to 1240 CE.'],
  ['C7-P-SS04', 'The Mughal Empire', 'Akbar Revenue System', 'Medium', 'Akbar’s revenue minister Raja Todar Mal introduced a detailed 10-year land tax survey called:', ['Mansab', 'Zabt', 'Iqta', 'Chauth'], 1, 'Under Zabt, crop yields and prices over ten years fixed fair revenue rates per bigha.'],
  ['C7-P-SS05', 'Inside Our Earth', 'Rock Cycle', 'Easy', 'Marble formed from limestone under intense heat and pressure inside Earth is an example of:', ['Extrusive igneous rock', 'Metamorphic rock', 'Sedimentary rock', 'Volcanic ash'], 1, 'Heat and pressure transform limestone into crystalline metamorphic marble.'],
  ['C7-P-SS06', 'Our Changing Earth', 'Rivers & Landforms', 'Medium', 'When a river loops widely across flat plains and cuts off a curved bend, the isolated U-shaped lake formed is an:', ['Moraine', 'Ox-bow lake', 'Loess', 'Mushroom rock'], 1, 'Continuous erosion on outer bends and deposition on inner necks pinch off ox-bow lakes.'],
  ['C7-P-SS07', 'Air', 'Atmosphere Layers', 'Medium', 'Which atmospheric layer houses the protective ozone gas layer and provides ideal cloud-free flight paths for jet planes?', ['Troposphere', 'Stratosphere', 'Mesosphere', 'Exosphere'], 1, 'The Stratosphere lies above weather turbulence and shields life via ozone.'],
  ['C7-P-SS08', 'Water', 'Tides', 'Easy', 'Spring tides — the highest high tides — happen twice a month when:', ['Earth is farthest from Sun', 'Sun, Moon, and Earth align in a straight line (Full or New Moon)', 'Moon forms a right angle with Sun', 'Polar ice melts'], 1, 'Combined gravitational pull of Sun and Moon creates maximum tidal bulges.'],
  ['C7-P-SS09', 'How the State Government Works', 'MLA Election', 'Easy', 'Members of the Legislative Assembly (MLAs) are elected directly by:', ['Rajya Sabha members', 'Adult voters of each State Assembly constituency', 'Supreme Court judges', 'Governor'], 1, 'Citizens aged 18+ vote to elect one MLA per assembly constituency.'],
  ['C7-P-SS10', 'Role of Government in Health', 'Public vs Private Care', 'Medium', 'Why is public healthcare infrastructure funded by citizen taxes essential in India?', ['Private clinics are always empty', 'To ensure affordable medical care reaches rural and low-income families', 'Doctors dislike salaries', 'To ban pharmacies'], 1, 'Public health centres uphold the constitutional Right to Life regardless of income.'],
];

const C7_SOC_QUIZ: CompactQuestionTuple[] = [
  ['C7-Q-SS01', 'The Mughal Empire', 'Babur & Panipat', 'Easy', 'In 1526 CE, Babur defeated Ibrahim Lodi using artillery in the historic:', ['Battle of Haldighati', 'First Battle of Panipat', 'Battle of Khanwa', 'Battle of Plassey'], 1, 'Panipat 1526 laid the foundation of Mughal rule in Northern India.'],
  ['C7-Q-SS02', 'Devotional Paths to the Divine', 'Basavanna & Virashaivism', 'Medium', 'In 12th-century Karnataka, who championed social equality and composed vachanas through the Anubhava Mantapa?', ['Ramanuja', 'Basavanna (and Akka Mahadevi / Allama Prabhu)', 'Shankara', 'Chaitanya'], 1, 'Basavanna spearheaded the Virashaiva movement against caste inequalities in Karnataka.'],
  ['C7-Q-SS03', 'Making of Regional Cultures', 'Classical Dances', 'Easy', 'Which North Indian classical dance form evolved around storytelling traditions ("Katha") in temples and courts?', ['Bharatanatyam', 'Kathak', 'Kathakali', 'Odissi'], 1, 'Kathak derives from the word "katha" meaning story.'],
  ['C7-Q-SS04', 'Inside Our Earth', 'Sial & Sima', 'Medium', 'Earth’s innermost metallic core ("Nife") is composed primarily of which two elements?', ['Silica & Magnesium', 'Nickel & Iron (Ferrum)', 'Silica & Aluminium', 'Copper & Zinc'], 1, 'Ni (Nickel) + Fe (Iron) form the dense, extremely hot inner and outer core.'],
  ['C7-Q-SS05', 'Air', 'Greenhouse Effect', 'Medium', 'Which gas maintains Earth’s habitable warmth by trapping radiated infrared heat, though excess causes global warming?', ['Argon', 'Carbon dioxide', 'Neon', 'Hydrogen'], 1, 'Carbon dioxide acts as a heat-trapping greenhouse gas.'],
  ['C7-Q-SS06', 'Human Environment Interactions', 'Amazon Basin', 'Easy', 'Which tropical rainforest bird native to the Amazon is famous for its huge colourful beak?', ['Penguin', 'Toucan', 'Ostrich', 'Pelican'], 1, 'Toucans flourish in dense Amazon equatorial canopies.'],
  ['C7-Q-SS07', 'Understanding Media', 'Independent Media', 'Medium', 'What does "censorship" mean in journalism and broadcasting?', ['Free printing grants', 'Government restriction preventing a news story, book, or film scene from reaching the public', 'Increasing TV volume', 'Journalist elections'], 1, 'Censorship blocks publication or broadcast of selected content.'],
  ['C7-Q-SS08', 'Growing Up as Boys and Girls', 'Invisible Work', 'Medium', 'Everyday household chores and caregiving remain undervalued economically primarily because society treats them as:', ['High-tech research', 'Natural unpaid family duties rather than real work', 'Government jobs', 'Export industries'], 1, 'Recognizing unpaid care work is key to gender equality.'],
  ['C7-Q-SS09', 'Markets Around Us', 'Chain of Markets', 'Easy', 'Traders who buy bulk goods directly from factories and supply smaller shopkeepers are known as:', ['Hawkers', 'Wholesalers', 'Consumers', 'Artisans'], 1, 'Wholesalers bridge manufacturers and neighbourhood retailers.'],
  ['C7-Q-SS10', 'State Government', 'Executive Head', 'Challenge', 'Who appoints the Chief Minister and Council of Ministers of an Indian State after Assembly elections?', ['Prime Minister', 'Governor of the State', 'Chief Justice of India', 'Speaker'], 1, 'The Governor invites the leader commanding an Assembly majority to form the State government.'],
];

const C7_SOC_MOCK: CompactQuestionTuple[] = [
  ['C7-M-SS01', 'New Kings and Kingdoms', 'Tripartite Struggle', 'Challenge', 'Which prosperous Ganga valley city did the Gurjara-Pratiharas, Rashtrakutas, and Palas fight over for centuries?', ['Madurai', 'Kanauj', 'Ujjain', 'Kanchipuram'], 1, 'Controlling Kanauj symbolised imperial supremacy across northern India.'],
  ['C7-M-SS02', 'Delhi Sultans', 'Token Currency', 'Medium', 'Which Delhi Sultan introduced brass/copper token currency whose failure led to widespread counterfeiting?', ['Alauddin Khalji', 'Muhammad bin Tughluq', 'Balban', 'Firoz Shah'], 1, 'Tughluq’s copper token lacked state mint safeguards, causing rampant forgery.'],
  ['C7-M-SS03', 'Devotional Paths', 'Guru Nanak & Langar', 'Easy', 'What community kitchen practice started by Guru Nanak Dev Ji requires everyone to sit and eat together regardless of caste?', ['Manji', 'Langar', 'Dharamsal', 'Sangat'], 1, 'Pangat and Langar embody Sikh equality and selfless service (seva).'],
  ['C7-M-SS04', 'Eighteenth-Century Political Formations', 'Maratha Taxation', 'Medium', 'Chauth (25%) and Sardeshmukhi (9–10%) were distinctive land revenue claims collected by which empire?', ['Ahoms', 'Marathas', 'Sikhs', 'Jats'], 1, 'Under Shivaji Maharaj and the Peshwas, Chauth and Sardeshmukhi financed Maratha administration.'],
  ['C7-M-SS05', 'Our Changing Earth', 'Earthquake Origin', 'Easy', 'The exact underground point where seismic energy first ruptures during an earthquake is called the:', ['Epicentre', 'Focus (Hypocentre)', 'Crater', 'Delta'], 1, 'Focus lies underground; the Epicentre lies directly vertically above it on Earth’s surface.'],
  ['C7-M-SS06', 'Air', 'Barometer & Rain', 'Medium', 'Which meteorological instrument measures atmospheric air pressure?', ['Anemometer', 'Barometer', 'Hygrometer', 'Rain gauge'], 1, 'A barometer tracks air pressure; an anemometer measures wind speed.'],
  ['C7-M-SS07', 'Water', 'Freshwater Share', 'Easy', 'Roughly what percentage of Earth’s total water exists in oceans as saline water?', ['50%', '71%', '97.3%', '2.7%'], 2, 'Oceans hold ~97.3% salty water; less than 3% is freshwater, mostly locked in ice caps.'],
  ['C7-M-SS08', 'Life in the Deserts', 'Ladakh Cold Desert', 'Medium', 'Ladakh lies in the rain-shadow of the Himalayas and is famous for fine wool shorn from:', ['Merino cows', 'Chiru (Tibetan antelope) / Pashmina goats', 'Camels', 'Reindeer'], 1, 'Pashmina goats yield prized warm wool across cold high-altitude Changthang plateaus.'],
  ['C7-M-SS09', 'A Shirt in the Market', 'Putting-out System', 'Medium', 'Under the putting-out weaving system, why do handloom weavers earn very little per metre despite intense labour?', ['Weavers own giant malls', 'Merchants control raw yarn supply and dictate low piece-rate wages', 'Cloth sells for zero rupees', 'Consumers reject cotton'], 1, 'Dependence on merchant middlemen for yarn and market access limits weaver bargaining power.'],
  ['C7-M-SS10', 'Equality in Indian Democracy', 'Midday Meal Scheme', 'Easy', 'Which Indian State pioneered the government school Midday Meal programme nationwide?', ['Kerala', 'Tamil Nadu', 'Punjab', 'Gujarat'], 1, 'Tamil Nadu launched the scheme first, and in 2001 the Supreme Court ordered all states to adopt it.'],
];

const C7_ENG_PRACTICE: CompactQuestionTuple[] = [
  ['C7-P-E01', 'Tenses Mastery', 'Present Perfect', 'Easy', 'Choose the correct form: Meenakshi ______ her science project already.', ['finished', 'has finished', 'will finished', 'finishing'], 1, '"Already" pairs naturally with Present Perfect ("has finished").'],
  ['C7-P-E02', 'Modals', 'Obligation & Advice', 'Easy', 'You ______ wear a helmet whenever riding a bicycle on busy roads.', ['might', 'should', 'could', 'would'], 1, '"Should" expresses strong advice and personal responsibility.'],
  ['C7-P-E03', 'Determiners', 'Little vs A Little', 'Medium', 'We still have ______ milk left in the jug, enough for two cups of tea.', ['few', 'a little', 'many', 'a few'], 1, '"Milk" is uncountable; "a little" conveys a small positive quantity.'],
  ['C7-P-E04', 'Phrasal Verbs', 'Meaning in Context', 'Medium', 'Due to heavy fog at the airport, the flight was "called off". What does "called off" mean?', ['Announced loudly', 'Cancelled', 'Refuelled', 'Accelerated'], 1, '"Call off" is an idiomatic phrasal verb meaning to cancel.'],
  ['C7-P-E05', 'Subject-Verb Agreement', 'Everyone / Everybody', 'Medium', 'Everybody in the music choir ______ excited for the annual concert.', ['are', 'were', 'is', 'have'], 2, 'Indefinite pronouns like "everybody" and "everyone" always take singular verbs ("is").'],
  ['C7-P-E06', 'Figurative Language', 'Simile vs Metaphor', 'Easy', 'Identify the figure of speech: "The calm lake was a mirror reflecting the evening stars."', ['Simile', 'Metaphor', 'Alliteration', 'Oxymoron'], 1, 'Direct comparison without "like" or "as" is a Metaphor.'],
  ['C7-P-E07', 'Reported Speech', 'Simple Statement', 'Challenge', 'Convert to Reported Speech: Aman said, "I lost my compass yesterday."', ['Aman said that he loses his compass yesterday.', 'Aman said that he had lost his compass the previous day.', 'Aman told he lost his compass tomorrow.', 'Aman asked if he lost his compass yesterday.'], 1, 'Simple Past ("lost") shifts to Past Perfect ("had lost"), and "yesterday" changes to "the previous day".'],
  ['C7-P-E08', 'Clauses', 'Relative Clause', 'Medium', 'The painting ______ hangs near the library stairs was painted by a student.', ['who', 'which', 'whom', 'whose'], 1, 'For non-human things ("The painting"), use "which" or "that".'],
  ['C7-P-E09', 'Vocabulary', 'One-Word Substitution', 'Easy', 'What single word describes a person who can speak two languages fluently?', ['Monolingual', 'Bilingual', 'Polymath', 'Cartographer'], 1, '"Bi-" (two) + "lingual" (languages) = Bilingual.'],
  ['C7-P-E10', 'Prepositions', 'Fixed Prepositions', 'Challenge', 'Our school team congratulated Sania ______ winning the state swimming medal.', ['for', 'on', 'with', 'about'], 1, '"Congratulate" always collocates with the preposition "on" ("congratulate someone on").'],
];

const C7_ENG_QUIZ: CompactQuestionTuple[] = [
  ['C7-Q-E01', 'Tenses Mastery', 'Past Continuous', 'Easy', 'While the gardener ______ the lawn, a sudden drizzle started.', ['mowed', 'was mowing', 'mows', 'had mowing'], 1, 'Ongoing background action interrupted by a past event uses Past Continuous ("was mowing").'],
  ['C7-Q-E02', 'Active & Passive Voice', 'Simple Past Passive', 'Medium', 'Convert to Passive Voice: "Rabindranath Tagore wrote Gitanjali."', ['Gitanjali writes Rabindranath Tagore.', 'Gitanjali was written by Rabindranath Tagore.', 'Gitanjali has been written by Rabindranath Tagore.', 'Gitanjali were written by Rabindranath Tagore.'], 1, 'Simple Past passive uses "was/were + past participle (V3)".'],
  ['C7-Q-E03', 'Conjunctions', 'Correlative Pairs', 'Medium', 'Choose the correct correlative pair: "______ had the bell rung ______ the playground filled with cheering kids."', ['No sooner ... when', 'No sooner ... than', 'Hardly ... than', 'Scarcely ... than'], 1, '"No sooner" pairs strictly with "than" (while "Hardly/Scarcely" take "when").'],
  ['C7-Q-E04', 'Word Formation', 'Adjective from Noun', 'Easy', 'Which adjective is formed correctly from the noun "courage"?', ['courageful', 'courageous', 'couraging', 'encouragedly'], 1, 'Adding "-ous" transforms courage into the adjective "courageous".'],
  ['C7-Q-E05', 'Figurative Language', 'Personification', 'Medium', 'Which sentence is an example of Personification?', ['He ran as fast as lightning.', 'The autumn wind whispered secrets through the dry leaves.', 'She sells seashells safely.', 'Time is gold.'], 1, 'Giving human action ("whispered secrets") to non-human wind is Personification.'],
  ['C7-Q-E06', 'Determiners', 'Each vs Every', 'Medium', '______ of the twelve runners received a participation certificate.', ['Every', 'Each', 'Much', 'Little'], 1, '"Each of the + plural noun" is grammatically accurate ("every of" is incorrect).'],
  ['C7-Q-E07', 'Idioms', 'Meaning', 'Easy', 'What does the idiom "a piece of cake" signify?', ['Sweet dessert', 'A task that is extremely easy to accomplish', 'Sharing food', 'A broken plate'], 1, 'Describing something as "a piece of cake" means it is effortless.'],
  ['C7-Q-E08', 'Question Tags', 'Negative Tag', 'Medium', 'Add the right question tag: They haven’t visited Hampi yet, ______?', ['haven’t they?', 'have they?', 'did they?', 'aren’t they?'], 1, 'A negative statement ("haven’t") takes a positive tag ("have they?").'],
  ['C7-Q-E09', 'Vocabulary', 'Antonyms', 'Easy', 'Select the exact antonym of "generous":', ['charitable', 'stingy (miserly)', 'kind', 'humble'], 1, '"Stingy" means unwilling to share or give, opposite to "generous".'],
  ['C7-Q-E10', 'Conditionals', 'First Conditional', 'Challenge', 'Complete cleanly: If it ______ tomorrow afternoon, the cricket match will be postponed.', ['rained', 'rains', 'will rain', 'is rain'], 1, 'Real future First Conditional uses Simple Present in the if-clause ("If it rains").'],
];

const C7_ENG_MOCK: CompactQuestionTuple[] = [
  ['C7-M-E01', 'Tenses Mastery', 'Present Perfect Continuous', 'Medium', 'Nikhil ______ guitar since he was eight years old.', ['learns', 'has been learning', 'is learning', 'learned'], 1, 'Action starting in the past and continuing with "since" uses Present Perfect Continuous.'],
  ['C7-M-E02', 'Reported Speech', 'Yes/No Question', 'Challenge', 'Convert cleanly: Coach asked, "Did you practice warm-up stretches?"', ['Coach asked if I practice warm-up stretches.', 'Coach asked whether I had practiced warm-up stretches.', 'Coach told that I practiced warm-up stretches.', 'Coach asks whether I practiced stretches.'], 1, 'Closed questions use "if/whether" and Simple Past shifts to Past Perfect.'],
  ['C7-M-E03', 'Prepositions', 'Duration Prepositions', 'Easy', 'My grandparents have lived in Mysuru ______ twenty-five years.', ['since', 'for', 'from', 'during'], 1, 'Use "for" with total duration ("twenty-five years"), and "since" with a starting point.'],
  ['C7-M-E04', 'Subject-Verb Agreement', 'Collective / Quantity', 'Medium', 'Ten kilometres ______ a long distance to walk without carrying water.', ['are', 'is', 'were', 'have'], 1, 'Distances, weights, and sums of money considered as a single unit take a singular verb ("is").'],
  ['C7-M-E05', 'Adverbs', 'Frequency Position', 'Easy', 'Choose the grammatically natural sentence:', ['She forgets never her homework.', 'She never forgets her homework.', 'Never she forgets her homework.', 'She forgets her homework never.'], 1, 'Adverbs of frequency like "never" precede ordinary main verbs ("never forgets").'],
  ['C7-M-E06', 'Vocabulary', 'Homonyms', 'Medium', 'Select the correct word: The doctor tried to ______ the anxious child before taking the blood sample.', ['calm', 'clam', 'clime', 'claim'], 0, '"Calm" means to soothe or quiet; "clam" is a shellfish.'],
  ['C7-M-E07', 'Active & Passive Voice', 'Modal Passive', 'Medium', 'Passive voice of "We must preserve historical monuments." is:', ['Historical monuments must preserved by us.', 'Historical monuments must be preserved by us.', 'Historical monuments are must preserved.', 'Historical monuments were preserved by us.'], 1, 'Modal passives follow "modal + be + V3" ("must be preserved").'],
  ['C7-M-E08', 'Clauses', 'Adverb Clause of Reason', 'Easy', 'We stayed indoors ______ a severe thunderstorm rolled over the town.', ['because', 'although', 'unless', 'until'], 0, '"Because" introduces the cause/reason clause.'],
  ['C7-M-E09', 'Spelling Check', 'Common Errors', 'Easy', 'Spot the accurately spelled word:', ['Accomodate', 'Accommodate', 'Acommodate', 'Accommmodate'], 1, '"Accommodate" contains double "c" and double "m".'],
  ['C7-M-E10', 'Idioms & Phrases', 'Weather Idiom', 'Challenge', 'If Riya says she feels "under the weather", how is she feeling?', ['Standing outside in snow', 'Slightly unwell or sick', 'Extremely excited', 'Overdressed'], 1, '"Under the weather" means feeling mild illness or fatigue.'],
];

const C7_KAN_PRACTICE: CompactQuestionTuple[] = [
  ['C7-P-K01', 'ವಿಭಕ್ತಿ ಪ್ರತ್ಯಯಗಳು', 'ತೃತೀಯಾ ವಿಭಕ್ತಿ', 'Easy', '"ಇಂದ" ಪ್ರತ್ಯಯವು ಕನ್ನಡ ವ್ಯಾಕರಣದಲ್ಲಿ ಯಾವ ವಿಭಕ್ತಿಯನ್ನು ಸೂಚಿಸುತ್ತದೆ?', ['ದ್ವಿತೀಯಾ', 'ತೃತೀಯಾ', 'ಚತುರ್ಥಿ', 'ಸಪ್ತಮಿ'], 1, 'ತೃತೀಯಾ ವಿಭಕ್ತಿ ಪ್ರತ್ಯಯ = "ಇಂದ" (ಕರಣಾರ್ಥ — ಉದಾ: ಕತ್ತಿಯಿಂದ).'],
  ['C7-P-K02', 'ವಿಭಕ್ತಿ ಪ್ರತ್ಯಯಗಳು', 'ಸಪ್ತಮಿ ವಿಭಕ್ತಿ', 'Easy', '"ಮರದಲ್ಲಿ ಹಕ್ಕಿ ಕುಳಿತಿದೆ" — "ಮರದಲ್ಲಿ" ಪದದಲ್ಲಿರುವ ವಿಭಕ್ತಿ ಯಾವುದು?', ['ಪಂಚಮಿ', 'ಷಷ್ಠಿ', 'ಸಪ್ತಮಿ', 'ಪ್ರಥಮಾ'], 2, 'ಸಪ್ತಮಿ ವಿಭಕ್ತಿ ಪ್ರತ್ಯಯ = "ಅಲ್ಲಿ" (ಅಧಿಕರಣಾರ್ಥ).'],
  ['C7-P-K03', 'ತತ್ಸಮ - ತದ್ಭವ', 'ಶಬ್ದ ರೂಪ', 'Medium', '"ವರ್ಷ" ಎಂಬ ತತ್ಸಮ ಪದದ ಕನ್ನಡ ತದ್ಭವ ರೂಪ ಯಾವುದು?', ['ವರಸ', 'ವರುಷ', 'ಬರುಷ', 'ವರ್ಷಗಳು'], 1, 'ವರ್ಷ (ತತ್ಸಮ) — ವರುಷ (ತದ್ಭವ).'],
  ['C7-P-K04', 'ತತ್ಸಮ - ತದ್ಭವ', 'ಶಬ್ದ ರೂಪ', 'Medium', '"ಚಂದ್ರ" ಎಂಬ ತತ್ಸಮ ಪದದ ತದ್ಭವ ರೂಪ ಯಾವುದು?', ['ಚಂದಿರ', 'ಚಂದನ', 'ಚಂದ್ರಮ', 'ಸಸಿ'], 0, 'ಚಂದ್ರ (ಸಂಸ್ಕೃತ ತತ್ಸಮ) — ಚಂದಿರ (ಕನ್ನಡ ತದ್ಭವ).'],
  ['C7-P-K05', 'ನಾಮಪದ ಪ್ರಕಾರ', 'ಭಾವನಾಮ', 'Medium', '"ಒಳ್ಳೆಯತನ", "ಕೆಂಪು", "ಚೆಲುವು" — ಇವು ಯಾವ ಬಗೆಯ ನಾಮಪದಗಳು?', ['ವಸ್ತು ವಾಚಕ', 'ಗುಣವಾಚಕ', 'ಭಾವನಾಮ', 'ದಿಗ್ವಾಚಕ'], 2, 'ವಸ್ತು ಅಥವಾ ವ್ಯಕ್ತಿಯ ಗುಣ-ಧರ್ಮದ ಭಾವ ತಿಳಿಸುವ ಪದಗಳು ಭಾವನಾಮಗಳು.'],
  ['C7-P-K06', 'ಕಾಲಪಲ್ಲಟ / ಕ್ರಿಯಾಪದ', 'ನಿಷೇಧಾರ್ಥಕ', 'Easy', '"ಅವನು ಸುಳ್ಳು ಹೇಳನು" — ಈ ಕ್ರಿಯಾಪದವು ಯಾವ ಅರ್ಥವನ್ನು ಸೂಚಿಸುತ್ತದೆ?', ['ವಿಧ್ಯರ್ಥಕ', 'ನಿಷೇಧಾರ್ಥಕ', 'ಸಂಭಾವನಾರ್ಥಕ', 'ಪ್ರಶ್ನಾರ್ಥಕ'], 1, 'ಕ್ರಿಯೆ ನಡೆಯುವುದಿಲ್ಲ ಎಂದು ತಿಳಿಸುವ ರೂಪ ನಿಷೇಧಾರ್ಥಕ ಕ್ರಿಯಾಪದ.'],
  ['C7-P-K07', 'ಸಮಾನಾರ್ಥಕ', 'ಶಬ್ದಜ್ಞಾನ', 'Easy', '"ತಾಯಿ" ಎಂಬ ಪದಕ್ಕೆ ಸಮಾನಾರ್ಥಕ ಪದ ಯಾವುದು?', ['ಜನಕ', 'ಮಾತೆ / ಅಮ್ಮ', 'ಭ್ರಾತ', 'ಮಿತ್ರ'], 1, 'ತಾಯಿ, ಮಾತೆ, ಜನನಿ, ಅಮ್ಮ ಒಂದೇ ಅರ್ಥದ ಪದಗಳು.'],
  ['C7-P-K08', 'ವಚನ ಸಾಹಿತ್ಯ', 'ಬಸವಣ್ಣನವರು', 'Medium', 'ಬಸವಣ್ಣನವರ ವಚನಗಳ ಅಂಕಿತನಾಮ ಯಾವುದು?', ['ಚೆನ್ನಮಲ್ಲಿಕಾರ್ಜುನ', 'ಕೂಡಲಸಂಗಮದೇವ', 'ಗುಹೇಶ್ವರ', 'ರಾಮನಾಥ'], 1, 'ಬಸವಣ್ಣನವರ ಅಂಕಿತನಾಮ "ಕೂಡಲಸಂಗಮದೇವ".'],
  ['C7-P-K09', 'ವಿರುದ್ಧಾರ್ಥಕ', 'ಶಬ್ದ ಸಂಪತ್ತು', 'Easy', '"ಗೌರವ" ಪದದ ವಿರುದ್ಧಾರ್ಥಕ ಪದವನ್ನು ಗುರುತಿಸಿ.', ['ಸನ್ಮಾನ', 'ಅಗೌರವ / ಅವಮಾನ', 'ಪ್ರೀತಿ', 'ವಿಶ್ವಾಸ'], 1, 'ಗೌರವ × ಅಗೌರವ.'],
  ['C7-P-K10', 'ಅವ್ಯಯ', 'ಸಂಬಂಧಾರ್ಥಕ ಅವ್ಯಯ', 'Challenge', '"ರಾಮ ಮತ್ತು ಲಕ್ಷ್ಮಣರು ಕಾಡಿಗೆ ಹೋದರು" — ಇದರಲ್ಲಿ "ಮತ್ತು" ಎಂಬುದು:', ['ಸರ್ವನಾಮ', 'ಸಮುಚ್ಚಯಾವ್ಯಯ', 'ವಿಶೇಷಣ', 'ಭಾವನಾಮ'], 1, 'ಎರಡು ಪದ ಅಥವಾ ವಾಕ್ಯಗಳನ್ನು ಜೋಡಿಸುವ ಅವ್ಯಯವೇ ಸಮುಚ್ಚಯಾವ್ಯಯ.'],
];

const C7_KAN_QUIZ: CompactQuestionTuple[] = [
  ['C7-Q-K01', 'ವಿಭಕ್ತಿ ಪ್ರತ್ಯಯಗಳು', 'ಚತುರ್ಥಿ ವಿಭಕ್ತಿ', 'Easy', '"ದೇವರಿಗೆ ಹೂ ಅರ್ಪಿಸಿದರು" — "ದೇವರಿಗೆ" ಪದದಲ್ಲಿರುವ ವಿಭಕ್ತಿ ಯಾವುದು?', ['ತೃತೀಯಾ', 'ಚತುರ್ಥಿ (ಗೆ/ಇಗೆ/ಕ್ಕೆ)', 'ಪಂಚಮಿ', 'ಷಷ್ಠಿ'], 1, '"ಗೆ, ಇಗೆ, ಕ್ಕೆ" ಚತುರ್ಥಿ ವಿಭಕ್ತಿಯ ಪ್ರತ್ಯಯಗಳಾಗಿವೆ.'],
  ['C7-Q-K02', 'ತತ್ಸಮ - ತದ್ಭವ', 'ಶಬ್ದ ರೂಪ', 'Medium', '"ಪಕ್ಷಿ" ಪದದ ತದ್ಭವ ರೂಪ ಯಾವುದು?', ['ಹಕ್ಕಿ', 'ಪಕ್ಕ', 'ಖಗ', 'ವಿಹಂಗ'], 0, 'ಪಕ್ಷಿ (ತತ್ಸಮ) — ಹಕ್ಕಿ (ತದ್ಭವ).'],
  ['C7-Q-K03', 'ದಿಗ್ವಾಚಕ', 'ನಾಮಪದ', 'Easy', '"ಮೂಡಣ", "ಪಡುವಣ", "ತೆಂಕಣ", "ಬಡಗಣ" — ಇವು ಯಾವ ವಾಚಕಗಳು?', ['ಸಂಖ್ಯಾವಾಚಕ', 'ದಿಗ್ವಾಚಕ', 'ಪರಿಮಾಣವಾಚಕ', 'ಪ್ರಕಾರವಾಚಕ'], 1, 'ದಿಕ್ಕುಗಳನ್ನು ಸೂಚಿಸುವ ಪದಗಳು ದಿಗ್ವಾಚಕಗಳು (ಮೂಡಣ=ಪೂರ್ವ, ಪಡುವಣ=ಪಶ್ಚಿಮ).'],
  ['C7-Q-K04', 'ಸಂಖ್ಯೇಯ ವಾಚಕ', 'ನಾಮಪದ', 'Medium', '"ಮೂವರು ವಿದ್ಯಾರ್ಥಿಗಳು" — ಇಲ್ಲಿ "ಮೂವರು" ಎಂಬುದು:', ['ಸಂಖ್ಯಾವಾಚಕ', 'ಸಂಖ್ಯೇಯವಾಚಕ', 'ಪರಿಮಾಣವಾಚಕ', 'ಸರ್ವನಾಮ'], 1, 'ಸಂಖ್ಯೆಯ ಜೊತೆಗೆ ವ್ಯಕ್ತಿ/ವಸ್ತು ಸೂಚಿಸುವುದು ಸಂಖ್ಯೇಯವಾಚಕ.'],
  ['C7-Q-K05', 'ವಚನಕಾರರು', 'ಅಕ್ಕಮಹಾದೇವಿ', 'Medium', 'ಅಕ್ಕಮಹಾದೇವಿಯವರ ವಚನಗಳ ಅಂಕಿತನಾಮ ಯಾವುದು?', ['ಕೂಡಲಸಂಗಮದೇವ', 'ಚೆನ್ನಮಲ್ಲಿಕಾರ್ಜುನ', 'ಗುಹೇಶ್ವರ', 'ಪುರಂದರವಿಠಲ'], 1, 'ಅಕ್ಕಮಹಾದೇವಿ "ಚೆನ್ನಮಲ್ಲಿಕಾರ್ಜುನ" ಅಂಕಿತದಲ್ಲಿ ವಚನಗಳನ್ನು ರಚಿಸಿದರು.'],
  ['C7-Q-K06', 'ದಾಸ ಸಾಹಿತ್ಯ', 'ಕನಕದಾಸರು', 'Medium', '"ಕುಲ ಕುಲ ಕುಲವೆಂದು ಹೊಡೆದಾಡದಿರಿ" ಎಂಬ ಪ್ರಸಿದ್ಧ ಕೀರ್ತನೆ ಬರೆದವರು ಯಾರು?', ['ಪುರಂದರದಾಸರು', 'ಕನಕದಾಸರು', 'ವ್ಯಾಸರಾಯರು', 'ವಿಜಯದಾಸರು'], 1, 'ಕನಕದಾಸರು ಜಾತಿ ತಾರತಮ್ಯವನ್ನು ಖಂಡಿಸಿ ಈ ಕೀರ್ತನೆ ರಚಿಸಿದರು.'],
  ['C7-Q-K07', 'ಕ್ರಿಯಾಪದ', 'ವಿಧ್ಯರ್ಥಕ', 'Easy', '"ಮಕ್ಕಳೇ ಪ್ರತಿದಿನ ಓದಿರಿ" — ಇಲ್ಲಿರುವ "ಓದಿರಿ" ಕ್ರಿಯಾಪದದ ರೂಪ ಯಾವುದು?', ['ನಿಷೇಧಾರ್ಥಕ', 'ವಿಧ್ಯರ್ಥಕ (ಆಜ್ಞೆ/ಬೋಧನೆ)', 'ಸಂಭಾವನಾರ್ಥಕ', 'ಭೂತಕಾಲ'], 1, 'ಆಜ್ಞೆ, ಆಶೀರ್ವಾದ ಅಥವಾ ಪ್ರಾರ್ಥನೆ ಸೂಚಿಸುವ ರೂಪ ವಿಧ್ಯರ್ಥಕ.'],
  ['C7-Q-K08', 'ಗಾದೆ ಮಾತು', 'ಅರ್ಥ ವಿವರಣೆ', 'Medium', '"ಹಾಸಿಗೆ ಇದ್ದಷ್ಟು ಕಾಲು ಚಾಚು" ಗಾದೆಯ ನೀತಿ ಏನು?', ['ಬೇಗ ಮಲಗಬೇಕು', 'ನಮ್ಮ ಆದಾಯ ಮತ್ತು ಶಕ್ತಿಗೆ ತಕ್ಕಂತೆ ಖರ್ಚು ಮಾಡಬೇಕು', 'ಹಾಸಿಗೆ ದೊಡ್ಡದಾಗಿರಬೇಕು', 'ದೂರ ಪ್ರಯಾಣ ಮಾಡಬಾರದು'], 1, 'ಮಿತವ್ಯಯ ಮತ್ತು ವಿವೇಚನೆಯ ಬದುಕನ್ನು ಈ ಗಾದೆ ಕಲಿಸುತ್ತದೆ.'],
  ['C7-Q-K09', 'ವಿರುದ್ಧಾರ್ಥಕ', 'ಶಬ್ದ ಸಂಪತ್ತು', 'Easy', '"ಆಶೆ" ಪದದ ವಿರುದ್ಧಾರ್ಥಕ ಪದ ಯಾವುದು?', ['ನಿರಾಶೆ', 'ಸಂತೋಷ', 'ಬಯಕೆ', 'ನಂಬಿಕೆ'], 0, 'ಆಶೆ × ನಿರಾಶೆ.'],
  ['C7-Q-K10', 'ಸಂಯುಕ್ತ ವಾಕ್ಯ', 'ವಾಕ್ಯ ರಚನೆ', 'Challenge', 'ಸೂಕ್ತ ರೂಪ ಆಯ್ಕೆ ಮಾಡಿ: ಹಕ್ಕಿಗಳು ಗಗನದಲ್ಲಿ ಹಾರಾಡಿದವು; ಆನಂತರ ಗೂಡಿಗೆ ಮರಳಿದವು — ಇದು ಯಾವ ಬಗೆಯ ವಾಕ್ಯ?', ['ಸಾಮಾನ್ಯ ವಾಕ್ಯ', 'ಸಂಯುಕ್ತ ವಾಕ್ಯ', 'ಮಿಶ್ರ ವಾಕ್ಯ', 'ಪ್ರಶ್ನಾರ್ಥಕ ವಾಕ್ಯ'], 1, 'ಎರಡು ಸ್ವತಂತ್ರ ವಾಕ್ಯಗಳು ಸಂಯೋಜಕದಿಂದ ಸೇರಿದರೆ ಸಂಯುಕ್ತ ವಾಕ್ಯ.'],
];

const C7_KAN_MOCK: CompactQuestionTuple[] = [
  ['C7-M-K01', 'ವಿಭಕ್ತಿ ಪ್ರತ್ಯಯಗಳು', 'ಷಷ್ಠಿ ವಿಭಕ್ತಿ', 'Easy', '"ರಾಮನ ಪುಸ್ತಕ" — "ರಾಮನ" ಪದದಲ್ಲಿರುವ ವಿಭಕ್ತಿ ಪ್ರತ್ಯಯ ಯಾವುದು?', ['ಮ', 'ಅ (ಷಷ್ಠಿ ವಿಭಕ್ತಿ)', 'ಇಗೆ', 'ಅಲ್ಲಿ'], 1, 'ಸಂಬಂಧಾರ್ಥಕ ಷಷ್ಠಿ ವಿಭಕ್ತಿಯ ಪ್ರತ್ಯಯ "ಅ" ಆಗಿದೆ (ರಾಮ್ + ಅನ್ + ಅ).'],
  ['C7-M-K02', 'ತತ್ಸಮ - ತದ್ಭವ', 'ಶಬ್ದ ರೂಪ', 'Medium', '"ಶಿಲೆ" ಎಂಬ ತತ್ಸಮ ಪದದ ತದ್ಭವ ರೂಪ ಯಾವುದು?', ['ಸಲೆ / ಸಿಲೆ', 'ಕಲ್ಲು', 'ಬಂಡೆ', 'ಹಾಸು'], 0, 'ಶಿಲೆ (ತತ್ಸಮ) — ಸಿಲೆ/ಸಲೆ (ತದ್ಭವ).'],
  ['C7-M-K03', 'ಸರ್ವನಾಮಗಳು', 'ಪ್ರಶ್ನಾರ್ಥಕ ಸರ್ವನಾಮ', 'Easy', '"ನಿಮ್ಮ ಊರಿಗೆ ಯಾರು ಬರುತ್ತಿದ್ದಾರೆ?" — ಇದರಲ್ಲಿ ಪ್ರಶ್ನಾರ್ಥಕ ಸರ್ವನಾಮ ಯಾವುದು?', ['ನಿಮ್ಮ', 'ಯಾರು', 'ಊರಿಗೆ', 'ಬರುತ್ತಿದ್ದಾರೆ'], 1, 'ಪ್ರಶ್ನೆ ಕೇಳುವ "ಯಾರು", "ಯಾವುದು", "ಏನು" ಪ್ರಶ್ನಾರ್ಥಕ ಸರ್ವನಾಮಗಳು.'],
  ['C7-M-K04', 'ಅಲಂಕಾರ ಪರಿಚಯ', 'ಉಪಮಾಲಂಕಾರ', 'Challenge', '"ಮಗು ಚಂದ್ರನಂತೆ ಸುಂದರವಾಗಿದೆ" — ಇಲ್ಲಿ ಉಪಮಾನ ಯಾವುದು?', ['ಮಗು', 'ಚಂದ್ರ', 'ಸುಂದರ', 'ಅಂತೆ'], 1, 'ಯಾವುದಕ್ಕೆ ಹೋಲಿಸುತ್ತೇವೋ ಅದು ಉಪಮಾನ (ಚಂದ್ರ); ಯಾರನ್ನು ಹೋಲಿಸುತ್ತೇವೋ ಅದು ಉಪಮೇಯ (ಮಗು).'],
  ['C7-M-K05', 'ನುಡಿಗಟ್ಟುಗಳು', 'ಅರ್ಥ', 'Medium', '"ಕಣ್ಣಿಗೆ ಎಣ್ಣೆ ಬಿಟ್ಟುಕೊಂಡು ಕಾಯು" ನುಡಿಗಟ್ಟಿನ ಅರ್ಥವೇನು?', ['ನಿದ್ದೆ ಮಾಡುವುದು', 'ಅತ್ಯಂತ ಎಚ್ಚರಿಕೆ ಮತ್ತು ತಾಳ್ಮೆಯಿಂದ ಕಾಯುವುದು', 'ಅಳುವುದು', 'ಓಡಿಹೋಗುವುದು'], 1, 'ತುಂಬಾ ಜಾಗರೂಕತೆಯಿಂದ ನಿರೀಕ್ಷಿಸುವುದು.'],
  ['C7-M-K06', 'ದಾಸ ಸಾಹಿತ್ಯ', 'ಪುರಂದರದಾಸರು', 'Easy', 'ಕರ್ನಾಟಕ ಸಂಗೀತ ಪಿತಾಮಹ ಎಂದು ಯಾರನ್ನು ಗೌರವಿಸಲಾಗುತ್ತದೆ?', ['ಕನಕದಾಸರು', 'ಪುರಂದರದಾಸರು', 'ತ್ಯಾಗರಾಜರು', 'ಕುಮಾರವ್ಯಾಸ'], 1, 'ಪುರಂದರದಾಸರು ಮಾಯಾಮಾಳವಗೌಳ ರಾಗದಲ್ಲಿ ಸಂಗೀತ ಪಾಠಗಳನ್ನು ವ್ಯವಸ್ಥಿತಗೊಳಿಸಿದರು.'],
  ['C7-M-K07', 'ಲಿಂಗ-ವಚನ', 'ನಪುಂಸಕ ಬಹುವಚನ', 'Easy', '"ಪಕ್ಷಿ" ಪದಕ್ಕೆ ಸರಿಯಾದ ಬಹುವಚನ ರೂಪವನ್ನು ಆರಿಸಿ.', ['ಪಕ್ಷಿಗಳು', 'ಪಕ್ಷಿಯರು', 'ಪಕ್ಷಿಗಳ್', 'ಪಕ್ಷಿವು'], 0, '"ಪಕ್ಷಿ + ಗಳು = ಪಕ್ಷಿಗಳು".'],
  ['C7-M-K08', 'ವಿಶೇಷಣ', 'ಗುಣವಾಚಕ', 'Medium', '"ಹಸಿರು ಎಲೆಗಳು ಗಾಳಿಯಲ್ಲಿ ತೂಗುತ್ತಿವೆ" — ಇಲ್ಲಿ ವಿಶೇಷಣ ಪದ ಯಾವುದು?', ['ಎಲೆಗಳು', 'ಹಸಿರು', 'ಗಾಳಿ', 'ತೂಗುತ್ತಿವೆ'], 1, 'ಎಲೆಯ ಬಣ್ಣವನ್ನು ವಿವರಿಸುವ "ಹಸಿರು" ವಿಶೇಷಣವಾಗಿದೆ.'],
  ['C7-M-K09', 'ಸಮಾನಾರ್ಥಕ', 'ಶಬ್ದ ಸಂಪತ್ತು', 'Easy', '"ಅಂಬುಜ" ಎಂಬ ಪದದ ಅರ್ಥವೇನು?', ['ಮೋಡ', 'ಕಮಲ (ತಾವರೆ)', 'ಆಕಾಶ', 'ಬೆಂಕಿ'], 1, 'ಅಂಬು (ನೀರಿನಲ್ಲಿ) + ಜ (ಹುಟ್ಟಿದುದು) = ಕಮಲ / ತಾವರೆ.'],
  ['C7-M-K10', 'ಪತ್ರಲೇಖನ', 'ಔಪಚಾರಿಕ ಪತ್ರ', 'Medium', 'ಮುಖ್ಯೋಪಾಧ್ಯಾಯರಿಗೆ ರಜೆ ಕೋರಿ ಬರೆಯುವ ಪತ್ರದಲ್ಲಿ ಸಂಬೋಧನೆ ಹೇಗಿರಬೇಕು?', ['ಪ್ರಿಯ ಗೆಳೆಯ', 'ಮಾನ್ಯರೇ / ಪೂಜ್ಯ ಗುರುಗಳೇ', 'ಶ್ರೀಯುತ ವ್ಯಾಪಾರಿಗಳೇ', 'ನಮಸ್ಕಾರ ತಮ್ಮ'], 1, 'ಅಧಿಕಾರಿಗಳು ಮತ್ತು ಗುರುಗಳಿಗೆ "ಮಾನ್ಯರೇ" ಎಂದು ಗೌರವಪೂರ್ವಕವಾಗಿ ಸಂಬೋಧಿಸಬೇಕು.'],
];

const C7_HIN_PRACTICE: CompactQuestionTuple[] = [
  ['C7-P-H01', 'कारक', 'कर्ता व कर्म कारक', 'Easy', '"राम ने रावण को बाण से मारा" — इस वाक्य में "बाण से" किस कारक का उदाहरण है?', ['अपादान कारक', 'करण कारक', 'संप्रदान कारक', 'अधिकरण कारक'], 1, 'जब क्रिया के साधन का बोध हो ("से" या "के द्वारा"), वहाँ करण कारक होता है।'],
  ['C7-P-H02', 'कारक', 'अपादान कारक', 'Medium', '"पेड़ से पत्ता गिरा" — इसमें अलगाव का भाव होने से कौन-सा कारक है?', ['करण कारक', 'अपादान कारक', 'संबंध कारक', 'कर्म कारक'], 1, 'अलग होने या दूरी का बोध कराने पर अपादान कारक ("से") होता है।'],
  ['C7-P-H03', 'काल', 'काल के भेद', 'Easy', '"संभवतः कल वर्षा होगी" — इस वाक्य का काल पहचानिए:', ['सामान्य भविष्यत्', 'संभाव्य भविष्यत् काल', 'संदिग्ध वर्तमान', 'अपूर्ण भूत'], 1, 'भविष्य में कार्य होने की संभावना प्रकट करने पर संभाव्य भविष्यत् काल होता है।'],
  ['C7-P-H04', 'उपसर्ग', 'संस्कृत उपसर्ग', 'Medium', '"अत्यधिक" शब्द किस उपसर्ग के योग से बना है?', ['अ', 'अति', 'अत्य', 'अत'], 1, 'अति + अधिक = अत्यधिक (यण संधि नियम द्वारा)।'],
  ['C7-P-H05', 'प्रत्यय', 'कृत् व तद्धित', 'Medium', '"दुकानदार" शब्द में मूल शब्द और प्रत्यय का सही विभाजन कौन-सा है?', ['दुका + नदार', 'दुकान + दार', 'दुक + आनदार', 'दुकानद + आर'], 1, 'मूल शब्द "दुकान" में "दार" प्रत्यय जुड़कर "दुकानदार" बना।'],
  ['C7-P-H06', 'संधि परिचय', 'दीर्घ संधि', 'Easy', '"विद्यालय" शब्द का सही संधि-विच्छेद क्या होगा?', ['विद्य + आलय', 'विद्या + आलय', 'विद्या + लय', 'विद् + आलय'], 1, 'आ + आ = आ (दीर्घ स्वर संधि)।'],
  ['C7-P-H07', 'अव्यय', 'क्रियाविशेषण', 'Medium', '"कछुआ धीरे-धीरे चलता है" — इसमें "धीरे-धीरे" किस प्रकार का अव्यय है?', ['कालवाचक क्रियाविशेषण', 'रीतिवाचक क्रियाविशेषण', 'स्थानवाचक क्रियाविशेषण', 'परिमाणवाचक क्रियाविशेषण'], 1, 'चलने का ढंग (रीति) बताने के कारण यह रीतिवाचक क्रियाविशेषण है।'],
  ['C7-P-H08', 'वाक्य के अंग', 'उद्देश्य और विधेय', 'Easy', '"मेधावी छात्रा ने प्रथम पुरस्कार जीता" — वाक्य में उद्देश्य (Subject) क्या है?', ['प्रथम पुरस्कार जीता', 'मेधावी छात्रा ने', 'जीता', 'पुरस्कार'], 1, 'वाक्य में जिसके बारे में कहा जाए ("मेधावी छात्रा ने"), वह उद्देश्य होता है।'],
  ['C7-P-H09', 'विलोम शब्द', 'शब्दावली', 'Easy', '"सजीव" शब्द का सही विलोम शब्द क्या है?', ['अजीव', 'निर्जीव', 'मृतजीवी', 'कठोर'], 1, 'सजीव (प्राण सहित) × निर्जीव (प्राण रहित)।'],
  ['C7-P-H10', 'मुहावरे', 'अर्थ प्रयोग', 'Challenge', '"ऊँट के मुँह में ज़ीरा" लोकोक्ति का सही अर्थ है:', ['ज़्यादा भोजन खाना', 'अधिक आवश्यकता के सामने बहुत कम वस्तु मिलना', 'रेगिस्तान में खेती', 'स्वादिष्ट मसाला'], 1, 'बड़ी ज़रूरत होने पर अत्यंत तुच्छ मात्रा मिलना।'],
];

const C7_HIN_QUIZ: CompactQuestionTuple[] = [
  ['C7-Q-H01', 'संधि परिचय', 'गुण संधि', 'Medium', '"सुरेश" शब्द का सही संधि-विच्छेद चुनिए:', ['सुर + ईश', 'सु + रेश', 'सुरा + ईश', 'सुर + एश'], 0, 'अ + ई = ए होने से यहाँ गुण स्वर संधि है (सुर + ईश = सुरेश)।'],
  ['C7-Q-H02', 'कारक', 'संप्रदान कारक', 'Easy', '"माँ ने गरीब को कंबल दान दिया" — दान देने के अर्थ में "गरीब को" कौन-सा कारक है?', ['कर्म कारक', 'संप्रदान कारक', 'संबंध कारक', 'अपादान कारक'], 1, 'जब किसी को कुछ सदा के लिए दिया जाए ("को/के लिए"), वहाँ संप्रदान कारक होता है।'],
  ['C7-Q-H03', 'विराम चिह्न', 'योजक व उद्धरण', 'Medium', 'किसी कवि या नेता के कथन को ज्यों-का-त्यों लिखने के लिए किस चिह्न का प्रयोग करते हैं?', ['लाघव चिह्न', 'उद्धरण चिह्न ("...")', 'अर्द्धविराम (;)', 'हंसपद (^)'], 1, 'मूल कथन को दोहरे उद्धरण चिह्न ("...") में लिखा जाता है।'],
  ['C7-Q-H04', 'पर्यायवाची', 'प्रकृति', 'Easy', 'निम्न में से "बादल" का सही पर्यायवाची समूह चुनिए:', ['जलज, पंकज, नीरज', 'मेघ, जलद, नीरद', 'दिनकर, रवि, भानु', 'वारि, तोय, नीर'], 1, 'जल के पर्यायवाची के अंत में "द" (देने वाला) लगाने पर बादल के पर्याय बनते हैं।'],
  ['C7-Q-H05', 'अशुद्धि शोधन', 'शुद्ध वाक्य', 'Challenge', 'निम्नलिखित में से व्याकरणिक दृष्टि से शुद्ध वाक्य पहचानिए:', ['मेरे को घर जाना है।', 'मुझे घर जाना है।', 'हमको अभी बाज़ार जाने का है।', 'अनेकों लोग मेले में आए।'], 1, '"मेरे को" अशुद्ध प्रयोग है; शुद्ध सर्वनाम "मुझे" तथा "अनेक" स्वयं बहुवचन है।'],
  ['C7-Q-H06', 'अव्यय', 'विस्मयादिबोधक', 'Easy', '"अरे! तुम कब आए?" — इस वाक्य में "अरे!" किस अव्यय का भेद है?', ['समुच्चयबोधक', 'विस्मयादिबोधक', 'संबंधबोधक', 'निपात'], 1, 'आश्चर्य प्रकट करने वाले "अरे!", "वाह!" आदि विस्मयादिबोधक अव्यय हैं।'],
  ['C7-Q-H07', 'तत्सम-तद्भव', 'शब्द रूप', 'Medium', '"दुग्ध" तत्सम शब्द का प्रचलित हिंदी तद्भव रूप क्या है?', ['दही', 'दूध', 'घी', 'मक्खन'], 1, 'दुग्ध (तत्सम) — दूध (तद्भव)।'],
  ['C7-Q-H08', 'एक शब्द', 'वाक्यांश', 'Easy', '"जो उपकार को मानता हो" — उसे एक शब्द में क्या कहते हैं?', ['कृतघ्न', 'कृतज्ञ', 'परोपकारी', 'दयालु'], 1, 'किए हुए उपकार को मानने वाला "कृतज्ञ", न मानने वाला "कृतघ्न"।'],
  ['C7-Q-H09', 'विलोम शब्द', 'शब्दावली', 'Medium', '"उत्थान" शब्द का सटीक विलोम चुनिए:', ['चढ़ाई', 'पतन', 'ऊँचाई', 'प्रगति'], 1, 'उत्थान (ऊपर उठना) × पतन (नीचे गिरना)।'],
  ['C7-Q-H10', 'साहित्य बोध', 'रहीम व कबीर', 'Medium', '"रहिमन धागा प्रेम का, मत तोड़ो चटकाय" दोहा किस प्रसिद्ध भक्त कवि द्वारा रचित है?', ['तुलसीदास', 'रहीमदास (अब्दुर्रहीम खानखाना)', 'सूरदास', 'बिहारी'], 1, 'रहीम ने अपने नीति दोहों में प्रेम और संबंधों की नाज़ुकता का सुंदर वर्णन किया।'],
];

const C7_HIN_MOCK: CompactQuestionTuple[] = [
  ['C7-M-H01', 'कारक', 'अधिकरण कारक', 'Easy', '"मेज़ पर किताब रखी है" — इसमें "मेज़ पर" किस कारक में है?', ['संबंध', 'अधिकरण कारक', 'करण', 'संप्रदान'], 1, 'स्थान या आधार बताने वाले "में" और "पर" अधिकरण कारक के चिह्न हैं।'],
  ['C7-M-H02', 'काल', 'अपूर्ण वर्तमान', 'Easy', '"बच्चे मैदान में क्रिकेट खेल रहे हैं" — यह वाक्य किस काल में है?', ['सामान्य वर्तमान', 'अपूर्ण वर्तमान (तात्कालिक)', 'पूर्ण भूत', 'संदिग्ध वर्तमान'], 1, 'क्रिया वर्तमान समय में निरंतर जारी है, अतः अपूर्ण वर्तमान काल।'],
  ['C7-M-H03', 'उपसर्ग व प्रत्यय', 'दोहरा प्रयोग', 'Challenge', '"असफलता" शब्द में उपसर्ग, मूल शब्द और प्रत्यय क्रमशः क्या हैं?', ['अ + सफल + ता', 'अस + फल + ता', 'अ + सफलता + आ', 'असफ + लता'], 0, 'उपसर्ग "अ" + मूल शब्द "सफल" + प्रत्यय "ता" = असफलता।'],
  ['C7-M-H04', 'सर्वनाम', 'निजवाचक सर्वनाम', 'Medium', '"मैं अपना काम स्वयं कर लूँगा" — इसमें "स्वयं" किस प्रकार का सर्वनाम है?', ['निश्चयवाचक', 'निजवाचक सर्वनाम', 'संबंधवाचक', 'प्रश्नवाचक'], 1, 'कर्ता अपने लिए जिन शब्दों (स्वयं, खुद, अपने-आप) का प्रयोग करे, वे निजवाचक होते हैं।'],
  ['C7-M-H05', 'संधि', 'स्वर संधि विच्छेद', 'Medium', '"महा + ऋषि" के मेल से बनने वाला सही संधि शब्द क्या होगा?', ['महारिषि', 'महर्षि', 'महिर्षि', 'महऋषि'], 1, 'आ + ऋ = अर् (गुण संधि नियम) से "महर्षि" बनता है।'],
  ['C7-M-H06', 'अव्यय', 'संबंधबोधक', 'Medium', '"हमारे विद्यालय के सामने एक विशाल पुस्तकालय है" — "के सामने" क्या है?', ['क्रियाविशेषण', 'संबंधबोधक अव्यय', 'विस्मयादिबोधक', 'समुच्चयबोधक'], 1, 'संज्ञा ("विद्यालय") का संबंध वाक्य के अन्य शब्दों से जोड़ने वाला अव्यय संबंधबोधक है।'],
  ['C7-M-H07', 'अनेकार्थी शब्द', 'संदर्भ ज्ञान', 'Challenge', 'निम्न में से किस शब्द के दो अर्थ "समय" और "मृत्यु का देवता" दोनों होते हैं?', ['जलज', 'काल', 'अंबर', 'कर'], 1, '"काल" शब्द का अर्थ समय भी है और यमराज (मृत्यु) भी।'],
  ['C7-M-H08', 'लोकोक्ति', 'अर्थ बोध', 'Easy', '"नाच न जाने आँगन टेढ़ा" लोकोक्ति का अर्थ है:', ['नृत्य कठिन कला है', 'अपनी अयोग्यता छिपाने के लिए दूसरों या साधनों में दोष निकालना', 'आँगन समतल न होना', 'मेहनत से बचना'], 1, 'स्वयं की कमी मानने के बजाय परिस्थितियों को दोष देना।'],
  ['C7-M-H09', 'पर्यायवाची', 'पृथ्वी', 'Easy', '"धरा", "वसुंधरा" और "भूमि" किस शब्द के पर्यायवाची हैं?', ['नदी', 'पृथ्वी', 'पर्वत', 'सागर'], 1, 'धरा, वसुधा, भूमि, धरती — पृथ्वी के पर्यायवाची हैं।'],
  ['C7-M-H10', 'साहित्य बोध', 'हम पंछी उन्मुक्त गगन के', 'Medium', '"हम पंछी उन्मुक्त गगन के" कविता में कवि शिवमंगल सिंह "सुमन" किसका महत्व बताते हैं?', ['सोने के पिंजरे का', 'स्वतंत्रता (आज़ादी) के सुख का', 'लंबे प्रवास का', 'वर्षा ऋतु का'], 1, 'पिंजरे की सोने की कटोरियों से अधिक सुख स्वतंत्र आकाश की उड़ान में है।'],
];

export const CLASS_7_QUESTIONS: SchoolAssessmentQuestion[] = [
  ...mapQuestions(CLS, 'practice', 'Mathematics', C7_MATH_PRACTICE),
  ...mapQuestions(CLS, 'quiz', 'Mathematics', C7_MATH_QUIZ),
  ...mapQuestions(CLS, 'mock', 'Mathematics', C7_MATH_MOCK),

  ...mapQuestions(CLS, 'practice', 'Science', C7_SCI_PRACTICE),
  ...mapQuestions(CLS, 'quiz', 'Science', C7_SCI_QUIZ),
  ...mapQuestions(CLS, 'mock', 'Science', C7_SCI_MOCK),

  ...mapQuestions(CLS, 'practice', 'Social Science', C7_SOC_PRACTICE),
  ...mapQuestions(CLS, 'quiz', 'Social Science', C7_SOC_QUIZ),
  ...mapQuestions(CLS, 'mock', 'Social Science', C7_SOC_MOCK),

  ...mapQuestions(CLS, 'practice', 'English', C7_ENG_PRACTICE),
  ...mapQuestions(CLS, 'quiz', 'English', C7_ENG_QUIZ),
  ...mapQuestions(CLS, 'mock', 'English', C7_ENG_MOCK),

  ...mapQuestions(CLS, 'practice', 'Kannada (ಕನ್ನಡ)', C7_KAN_PRACTICE),
  ...mapQuestions(CLS, 'quiz', 'Kannada (ಕನ್ನಡ)', C7_KAN_QUIZ),
  ...mapQuestions(CLS, 'mock', 'Kannada (ಕನ್ನಡ)', C7_KAN_MOCK),

  ...mapQuestions(CLS, 'practice', 'Hindi (हिन्दी)', C7_HIN_PRACTICE),
  ...mapQuestions(CLS, 'quiz', 'Hindi (हिन्दी)', C7_HIN_QUIZ),
  ...mapQuestions(CLS, 'mock', 'Hindi (हिन्दी)', C7_HIN_MOCK),
];
