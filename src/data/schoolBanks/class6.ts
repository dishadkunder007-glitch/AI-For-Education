import { CompactQuestionTuple, SchoolAssessmentQuestion, mapQuestions } from '../schoolQuestionTypes';

const CLS = 'Class 6' as const;

const C6_MATH_PRACTICE: CompactQuestionTuple[] = [
  ['C6-P-M01', 'Knowing Our Numbers', 'Place Value', 'Easy', 'What is the place value of 7 in the numeral 4,72,890 according to the Indian system?', ['7,000', '70,000', '7,00,000', '700'], 1, 'Digit 7 sits at the ten-thousands place, so its place value is 7 × 10,000 = 70,000.'],
  ['C6-P-M02', 'Knowing Our Numbers', 'Roman Numerals', 'Easy', 'Which Hindu-Arabic number is represented by the Roman numeral XLVII?', ['42', '47', '57', '67'], 1, 'XL = 50 − 10 = 40 and VII = 7, giving 40 + 7 = 47.'],
  ['C6-P-M03', 'Whole Numbers', 'Predecessor & Successor', 'Easy', 'Which whole number does NOT have a predecessor in the set of whole numbers?', ['1', '0', '10', '2'], 1, 'Whole numbers start at 0, so 0 has no whole-number predecessor.'],
  ['C6-P-M04', 'Playing with Numbers', 'Divisibility Rules', 'Medium', 'Which of the following numbers is completely divisible by 11?', ['2,345', '4,818', '5,123', '6,401'], 1, 'Alternating sum for 4,818 is (4 + 1) − (8 + 8) = 5 − 16 = −11, which is divisible by 11.'],
  ['C6-P-M05', 'Playing with Numbers', 'HCF', 'Medium', 'Find the Highest Common Factor (HCF) of 36 and 60.', ['6', '12', '18', '24'], 1, 'Common prime factors of 36 = 2²×3² and 60 = 2²×3×5 give HCF = 2²×3 = 12.'],
  ['C6-P-M06', 'Basic Geometrical Ideas', 'Polygons', 'Easy', 'How many diagonals does a convex pentagon (5-sided polygon) have?', ['4', '5', '6', '10'], 1, 'Number of diagonals = n(n − 3)/2 = 5(2)/2 = 5.'],
  ['C6-P-M07', 'Integers', 'Integer Addition', 'Medium', 'Evaluate: (-18) + (+25) + (-7).', ['0', '14', '-14', '2'], 0, '(-18) + (-7) = -25; then (-25) + 25 = 0.'],
  ['C6-P-M08', 'Fractions', 'Equivalent Fractions', 'Easy', 'Which fraction is equivalent to 3/5 with denominator 35?', ['15/35', '21/35', '18/35', '28/35'], 1, 'Multiply numerator and denominator by 7: (3×7)/(5×7) = 21/35.'],
  ['C6-P-M09', 'Decimals', 'Decimal Subtraction', 'Medium', 'Subtract 4.68 from 12.3.', ['7.62', '8.38', '7.72', '8.62'], 0, 'Write 12.30 − 4.68 = 7.62.'],
  ['C6-P-M10', 'Mensuration', 'Perimeter of Rectangle', 'Challenge', 'A wire 64 cm long is bent into a square. What is the length of each side?', ['12 cm', '14 cm', '16 cm', '32 cm'], 2, 'Perimeter of square = 4 × side ⇒ side = 64 ÷ 4 = 16 cm.'],
];

const C6_MATH_QUIZ: CompactQuestionTuple[] = [
  ['C6-Q-M01', 'Knowing Our Numbers', 'Unit Conversion', 'Easy', 'How many millimetres make 1 kilometre?', ['10,000 mm', '1,00,000 mm', '10,00,000 mm', '1,000 mm'], 2, '1 km = 1,000 m and 1 m = 1,000 mm ⇒ 1 km = 1,000 × 1,000 = 10,00,000 mm.'],
  ['C6-Q-M02', 'Whole Numbers', 'Distributive Property', 'Medium', 'Using the distributive property, evaluate 78 × 99 + 78.', ['7,722', '7,800', '7,899', '7,644'], 1, '78 × (99 + 1) = 78 × 100 = 7,800.'],
  ['C6-Q-M03', 'Playing with Numbers', 'Prime Factorization', 'Easy', 'Which pair consists solely of co-prime numbers?', ['14 and 21', '18 and 35', '15 and 25', '24 and 36'], 1, 'Factors of 18 (1,2,3,6,9,18) and 35 (1,5,7,35) share only 1 as common factor.'],
  ['C6-Q-M04', 'Basic Geometrical Ideas', 'Circles', 'Easy', 'The longest chord passing through the centre of a circle is called its:', ['Arc', 'Radius', 'Diameter', 'Sector'], 2, 'Every diameter passes through the centre and equals twice the radius.'],
  ['C6-Q-M05', 'Integers', 'Temperature Difference', 'Medium', 'Morning temperature in Leh was -6°C and by noon it rose to +4°C. By how many degrees did it rise?', ['2°C', '8°C', '10°C', '12°C'], 2, 'Change = 4 − (-6) = 4 + 6 = 10°C.'],
  ['C6-Q-M06', 'Fractions', 'Improper to Mixed', 'Easy', 'Express 29/6 as a mixed fraction.', ['4 5/6', '5 1/6', '4 1/6', '3 5/6'], 0, '29 ÷ 6 = 4 remainder 5 ⇒ 4 5/6.'],
  ['C6-Q-M07', 'Data Handling', 'Pictograph', 'Medium', 'In a pictograph, 1 tree icon represents 15 trees. How many full icons represent 105 trees?', ['6 icons', '7 icons', '8 icons', '5 icons'], 1, '105 ÷ 15 = 7 icons.'],
  ['C6-Q-M08', 'Mensuration', 'Area of Square', 'Easy', 'Find the area of a square tile whose each side measures 14 cm.', ['56 sq cm', '196 sq cm', '144 sq cm', '28 sq cm'], 1, 'Area = side × side = 14 × 14 = 196 sq cm.'],
  ['C6-Q-M09', 'Algebra', 'Translating Statements', 'Medium', 'Write an algebraic expression for: "9 subtracted from thrice a number y".', ['9 - 3y', '3y - 9', '3(y - 9)', 'y/3 - 9'], 1, 'Thrice y is 3y; subtracting 9 gives 3y − 9.'],
  ['C6-Q-M10', 'Ratio & Proportion', 'Simplest Ratio', 'Challenge', 'Find the ratio of 45 minutes to 2 hours in simplest form.', ['3 : 8', '45 : 2', '9 : 4', '1 : 3'], 0, 'Convert 2 hours = 120 minutes; 45 : 120 simplifies (dividing by 15) to 3 : 8.'],
];

const C6_MATH_MOCK: CompactQuestionTuple[] = [
  ['C6-M-M01', 'Knowing Our Numbers', 'Rounding Numbers', 'Easy', 'Round off 68,492 to the nearest thousand.', ['68,000', '69,000', '68,500', '70,000'], 0, 'Hundreds digit is 4 (< 5), so 68,492 rounds down to 68,000.'],
  ['C6-M-M02', 'Playing with Numbers', 'LCM Application', 'Challenge', 'Three bells ring at intervals of 12, 15, and 20 minutes. If they ring together at 8:00 AM, when will they next ring together?', ['8:45 AM', '9:00 AM', '9:15 AM', '8:30 AM'], 1, 'LCM(12, 15, 20) = 60 minutes = 1 hour, so they ring together at 9:00 AM.'],
  ['C6-M-M03', 'Understanding Elementary Shapes', 'Clock Angles', 'Medium', 'What fraction of a clockwise revolution does the hour hand turn when going from 3 to 9?', ['1/4', '1/2', '3/4', '1/3'], 1, 'From 3 to 9 covers 6 hours out of 12, which is 6/12 = 1/2 revolution (180°).'],
  ['C6-M-M04', 'Integers', 'Ordering Integers', 'Easy', 'Which of the following integers is the smallest?', ['-3', '-19', '0', '-8'], 1, 'On a number line, -19 lies farthest to the left, making it the smallest.'],
  ['C6-M-M05', 'Fractions', 'Fraction Word Problem', 'Medium', 'Asha drank 2/5 litre of juice and Rohan drank 3/10 litre. How much juice did they drink together?', ['5/15 litre', '7/10 litre', '1/2 litre', '4/5 litre'], 1, '2/5 + 3/10 = 4/10 + 3/10 = 7/10 litre.'],
  ['C6-M-M06', 'Decimals', 'Money Conversion', 'Easy', 'Express 6 rupees and 7 paise in rupees using decimals.', ['₹6.7', '₹6.07', '₹6.70', '₹0.67'], 1, '7 paise = 7/100 rupee = ₹0.07; total = ₹6.07.'],
  ['C6-M-M07', 'Mensuration', 'Rectangle Area & Fencing', 'Challenge', 'A rectangular park is 35 m long and 20 m wide. Find the cost of turfing it at ₹25 per sq m.', ['₹2,750', '₹17,500', '₹1,375', '₹14,000'], 1, 'Area = 35 × 20 = 700 sq m; Cost = 700 × ₹25 = ₹17,500.'],
  ['C6-M-M08', 'Algebra', 'Solving by Inspection', 'Medium', 'For which value of m does the equation m/4 = 9 hold true?', ['13', '36', '5', '4/9'], 1, 'Multiplying both sides by 4 gives m = 9 × 4 = 36.'],
  ['C6-M-M09', 'Ratio & Proportion', 'Unitary Method', 'Medium', 'If 8 notebooks cost ₹192, how much will 5 notebooks cost?', ['₹96', '₹120', '₹144', '₹110'], 1, 'Cost of 1 notebook = 192 ÷ 8 = ₹24; cost of 5 notebooks = 24 × 5 = ₹120.'],
  ['C6-M-M10', 'Ratio & Proportion', 'Proportion Test', 'Challenge', 'Find the value of x if 15, 25, x, and 50 are in proportion.', ['20', '30', '35', '40'], 1, 'Product of means = product of extremes ⇒ 25x = 15 × 50 ⇒ x = 750/25 = 30.'],
];

const C6_SCI_PRACTICE: CompactQuestionTuple[] = [
  ['C6-P-S01', 'Components of Food', 'Vitamins & Deficiency', 'Easy', 'Deficiency of Vitamin C causes bleeding gums and slow wound healing, a condition known as:', ['Rickets', 'Scurvy', 'Goitre', 'Beriberi'], 1, 'Vitamin C deficiency leads to Scurvy; Vitamin D causes Rickets and Iodine causes Goitre.'],
  ['C6-P-S02', 'Components of Food', 'Starch Test', 'Easy', 'Which chemical solution turns blue-black in the presence of starch in boiled potato?', ['Copper sulphate', 'Dilute iodine solution', 'Caustic soda', 'Lime water'], 1, 'Dilute iodine reacts with starch to give a deep blue-black colour.'],
  ['C6-P-S03', 'Sorting Materials', 'Translucent Objects', 'Easy', 'Butter paper and frosted bathroom glass are examples of which kind of material?', ['Transparent', 'Translucent', 'Opaque', 'Lustrous'], 1, 'Translucent materials allow light to pass through partially so objects look blurred.'],
  ['C6-P-S04', 'Separation of Substances', 'Threshing vs Winnowing', 'Medium', 'Which separation method uses wind or blowing air to separate lighter husk from heavier grain?', ['Sieving', 'Winnowing', 'Threshing', 'Decantation'], 1, 'Winnowing separates lighter chaff from heavier seeds using air currents.'],
  ['C6-P-S05', 'Getting to Know Plants', 'Leaf Venation', 'Medium', 'Plants with fibrous roots (such as grass and wheat) generally have which type of leaf venation?', ['Reticulate venation', 'Parallel venation', 'Spiny venation', 'Spiral venation'], 1, 'Monocots combine fibrous roots with parallel leaf venation.'],
  ['C6-P-S06', 'Body Movements', 'Joints', 'Easy', 'Which type of joint in our shoulder and hip allows movement in all directions?', ['Hinge joint', 'Ball and socket joint', 'Pivot joint', 'Fixed joint'], 1, 'The rounded head of one bone fits into the cup-like cavity of another in a ball and socket joint.'],
  ['C6-P-S07', 'Living Organisms', 'Desert Adaptations', 'Medium', 'Why are cactus leaves modified into sharp spines in desert habitats?', ['To store oxygen', 'To drastically reduce water loss through transpiration', 'To attract snakes', 'To absorb rainfall quickly'], 1, 'Spines minimize surface area exposed to sun, conserving precious desert water.'],
  ['C6-P-S08', 'Motion & Measurement', 'SI Units', 'Easy', 'What is the standard SI unit used worldwide to measure length?', ['Centimetre', 'Kilometre', 'Metre', 'Foot'], 2, 'The International System of Units defines the metre (m) as the base unit of length.'],
  ['C6-P-S09', 'Electricity & Circuits', 'Conductors', 'Medium', 'Which object completes an electric circuit when placed between two open test wires?', ['Plastic ruler', 'Iron safety pin', 'Dry wooden stick', 'Rubber eraser'], 1, 'Iron is a metal conductor that allows electric current to flow through the circuit.'],
  ['C6-P-S10', 'Fun with Magnets', 'Magnetic Poles', 'Challenge', 'Where is the attractive magnetic strength greatest on a bar magnet?', ['Uniformly across the middle', 'At both ends (North and South poles)', 'Only at the geometric centre', 'Along the upper flat face'], 1, 'Iron filings cling most densely near the two poles of a bar magnet.'],
];

const C6_SCI_QUIZ: CompactQuestionTuple[] = [
  ['C6-Q-S01', 'Components of Food', 'Protein Test', 'Medium', 'Which colour appears in a food sample containing proteins when tested with copper sulphate and caustic soda?', ['Brick red', 'Violet', 'Yellow', 'Green'], 1, 'Proteins yield a characteristic violet colour in the Biuret test (CuSO₄ + NaOH).'],
  ['C6-Q-S02', 'Sorting Materials', 'Solubility in Water', 'Easy', 'Which liquid completely mixes with water to form a clear single layer?', ['Mustard oil', 'Vinegar', 'Kerosene', 'Coconut oil'], 1, 'Vinegar (acetic acid solution) is miscible with water, unlike oils.'],
  ['C6-Q-S03', 'Separation of Substances', 'Churning & Saturated Solution', 'Medium', 'A solution in which no more salt can dissolve at a given temperature is called:', ['Dilute solution', 'Saturated solution', 'Filtrate', 'Suspension'], 1, 'At saturation, the solvent reaches maximum solute capacity for that temperature.'],
  ['C6-Q-S04', 'Getting to Know Plants', 'Flower Parts', 'Medium', 'Which swollen lower part of the pistil (carpel) contains ovules inside a flower?', ['Anther', 'Ovary', 'Sepal', 'Petal'], 1, 'The ovary develops into fruit and its ovules develop into seeds after fertilisation.'],
  ['C6-Q-S05', 'Body Movements', 'Cockroach & Fish', 'Medium', 'A fish has a tapered head and tail to cut through water easily. What is this body shape called?', ['Cylindrical', 'Streamlined', 'Segmented', 'Hollow'], 1, 'A streamlined shape reduces water drag during swimming.'],
  ['C6-Q-S06', 'Living Organisms', 'Aquatic Breathing', 'Easy', 'How do dolphins and whales breathe when living in oceans?', ['Through gills underwater', 'Through blowholes on upper heads at the water surface', 'Through moist skin', 'Through fins'], 1, 'Whales and dolphins are mammals with lungs; they surface to breathe through blowholes.'],
  ['C6-Q-S07', 'Motion & Measurement', 'Types of Motion', 'Easy', 'A child swinging back and forth on a playground swing exhibits:', ['Rectilinear motion', 'Periodic (oscillatory) motion', 'Rotational motion only', 'Random motion'], 1, 'Periodic motion repeats itself after fixed intervals of time.'],
  ['C6-Q-S08', 'Light, Shadows & Reflections', 'Pinhole Camera', 'Medium', 'What kind of image is formed on the screen of a pinhole camera?', ['Upright and magnified', 'Inverted (upside down) real image', 'Always black and white', 'Virtual upright image'], 1, 'Because light travels in straight lines, rays cross at the pinhole forming an inverted image.'],
  ['C6-Q-S09', 'Electricity & Circuits', 'Bulb Filament', 'Easy', 'Which metal wire inside an electric bulb glows bright white when current flows through it?', ['Copper', 'Tungsten', 'Aluminium', 'Lead'], 1, 'Tungsten has a very high melting point, allowing it to glow without melting.'],
  ['C6-Q-S10', 'Air Around Us', 'Atmospheric Composition', 'Challenge', 'Which gas makes up nearly 78% of Earth’s atmosphere and does not support burning directly?', ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Argon'], 2, 'Nitrogen constitutes ~78% and oxygen ~21% of dry air.'],
];

const C6_SCI_MOCK: CompactQuestionTuple[] = [
  ['C6-M-S01', 'Components of Food', 'Roughage', 'Easy', 'Why are whole grains, fresh fruits, and raw vegetables vital as roughage in our diet?', ['They double body fat storage', 'They help clear undigested food smoothly', 'They replace all drinking water', 'They supply only calcium'], 1, 'Dietary fibre (roughage) adds bulk and prevents constipation.'],
  ['C6-M-S02', 'Separation of Substances', 'Evaporation & Condensation', 'Medium', 'How is pure salt obtained from seawater in coastal salt pans?', ['Filtration through paper', 'Evaporation under sunlight', 'Magnetic separation', 'Sublimation'], 1, 'Sunlight evaporates the water, leaving behind solid salt crystals.'],
  ['C6-M-S03', 'Getting to Know Plants', 'Transpiration', 'Medium', 'Water vapour escapes mainly through tiny leaf pores called stomata during:', ['Photosynthesis', 'Transpiration', 'Germination', 'Pollination'], 1, 'Transpiration cools plants and helps pull water up through xylem vessels.'],
  ['C6-M-S04', 'Body Movements', 'Joints of Elbow', 'Easy', 'Our elbow and knee bend mainly in one plane like a door. Which joint do they contain?', ['Pivot joint', 'Hinge joint', 'Ball and socket joint', 'Gliding joint'], 1, 'Hinge joints permit back-and-forth flexion and extension in one direction.'],
  ['C6-M-S05', 'Living Organisms', 'Biotic vs Abiotic', 'Easy', 'Which of the following is an abiotic component of a forest ecosystem?', ['Decomposers', 'Earthworms', 'Sunlight and Soil', 'Oak trees'], 2, 'Abiotic factors include non-living elements like sunlight, temperature, water, and soil.'],
  ['C6-M-S06', 'Motion & Measurement', 'Combined Motion', 'Medium', 'A bicycle wheel moving forward on a straight road simultaneously undergoes:', ['Only oscillatory motion', 'Rotational motion and rectilinear motion', 'Only circular motion', 'No motion'], 1, 'The wheel spins about its axle (rotational) while its centre moves straight ahead (rectilinear).'],
  ['C6-M-S07', 'Light, Shadows & Reflections', 'Shadow Formation', 'Medium', 'Which three items are strictly essential to cast a sharp shadow on a wall?', ['Magnet, mirror, and glass', 'Light source, opaque object, and opaque screen', 'Transparent glass, water, and torch', 'Only dark room and prism'], 1, 'A shadow forms when an opaque object blocks light before it reaches a screen.'],
  ['C6-M-S08', 'Electricity & Circuits', 'Dry Cell Terminals', 'Easy', 'In a dry electric cell, which part acts as the positive (+) terminal?', ['Flat zinc bottom base', 'Metal cap on the top centre', 'Cardboard outer wrapper', 'Plastic insulator ring'], 1, 'The central metal cap is the positive terminal, while the zinc disc base is negative.'],
  ['C6-M-S09', 'Fun with Magnets', 'Repulsion Test', 'Challenge', 'Why is repulsion considered the surest test to identify a magnet?', ['Iron objects also get attracted to magnets, whereas only another magnet repels a like pole', 'Repulsion works on plastic too', 'Attraction happens only in vacuum', 'Copper always repels magnets'], 0, 'Both magnets and unmagnetized iron attract a magnet, but repulsion occurs only between like poles.'],
  ['C6-M-S10', 'Air Around Us', 'Respiration in Soil', 'Challenge', 'Why do earthworms often crawl out of soil burrows during heavy monsoon rains?', ['Water fills air spaces inside soil, cutting off oxygen supply', 'Rainwater freezes earthworms', 'Earthworms seek sunlight to photosynthesize', 'Rain dissolves soil rocks'], 0, 'Soil pores normally trap air; flooding drives oxygen out, forcing worms up to breathe.'],
];

const C6_SOC_PRACTICE: CompactQuestionTuple[] = [
  ['C6-P-SS01', 'What, Where, How and When', 'Manuscripts & Inscriptions', 'Easy', 'Old texts handwritten on dried palm leaves or Himalayan birch bark are known as:', ['Inscriptions', 'Manuscripts', 'Numismatics', 'Fossils'], 1, 'Manuscripts come from the Latin word "manu" meaning hand.'],
  ['C6-P-SS02', 'From Hunting-Gathering to Growing Food', 'Neolithic Sites', 'Medium', 'Evidence of early pit-houses dug into the ground to shelter from freezing cold was excavated at:', ['Bhimbetka', 'Burzahom (Kashmir)', 'Lothal', 'Mohenjodaro'], 1, 'Burzahom Neolithic residents built subterranean pit dwellings with steps.'],
  ['C6-P-SS03', 'In the Earliest Cities', 'Harappan Town Planning', 'Medium', 'The famous stepped watertight brick tank known as the Great Bath was uncovered at:', ['Harappa', 'Mohenjodaro', 'Kalibangan', 'Dholavira'], 1, 'Mohenjodaro’s citadel featured the Great Bath lined with baked bricks and bitumen.'],
  ['C6-P-SS04', 'Kingdoms, Kings and Early Republic', 'Mahajanapadas', 'Easy', 'Which powerful Mahajanapada had Rajagriha and later Pataliputra as its capital?', ['Kosala', 'Magadha', 'Avanti', 'Gandhara'], 1, 'Magadha rose to dominance along fertile Gangetic plains with iron mines nearby.'],
  ['C6-P-SS05', 'Ashoka the Emperor', 'Kalinga War', 'Medium', 'After witnessing the immense bloodshed of the Kalinga War, Emperor Ashoka embraced:', ['Vijayanagara warfare', 'Dhamma (peace, tolerance, and non-violence)', 'Feudal taxation', 'Naval expansion'], 1, 'Kalinga transformed Ashoka into the only ruler in history who gave up conquest after victory.'],
  ['C6-P-SS06', 'The Earth in the Solar System', 'Planets', 'Easy', 'Why is Earth uniquely termed the "Blue Planet" from outer space?', ['It has thick nitrogen clouds', 'Over two-thirds of its surface is covered with liquid water', 'Its crust contains blue sapphire', 'Its magnetic field glows blue'], 1, 'Oceans cover roughly 71% of Earth’s surface.'],
  ['C6-P-SS07', 'Globe: Latitudes and Longitudes', 'Prime Meridian', 'Easy', 'The 0° Longitude line passing through Greenwich near London is called the:', ['Equator', 'Tropic of Cancer', 'Prime Meridian', 'International Date Line'], 2, 'The Prime Meridian divides Earth into Eastern and Western Hemispheres.'],
  ['C6-P-SS08', 'Motions of the Earth', 'Seasons', 'Medium', 'Day and night occur on Earth because of Earth’s:', ['Revolution around the Sun', 'Rotation on its tilted axis', 'Gravitational pull of Moon', 'Ocean currents'], 1, 'Earth takes about 24 hours to complete one axial rotation.'],
  ['C6-P-SS09', 'Understanding Diversity', 'Regional Heritage', 'Easy', 'Who coined the famous phrase "Unity in Diversity" to describe India’s cultural harmony?', ['Dr. B.R. Ambedkar', 'Jawaharlal Nehru', 'Sardar Patel', 'Rabindranath Tagore'], 1, 'Jawaharlal Nehru used this phrase in his book "The Discovery of India".'],
  ['C6-P-SS10', 'Panchayati Raj', 'Gram Sabha', 'Medium', 'In rural local self-government, who are the members of the Gram Sabha?', ['Only government teachers', 'All adults aged 18+ registered as voters in the Panchayat village', 'Only district magistrates', 'Members of Rajya Sabha'], 1, 'Every registered adult voter in a village Panchayat area belongs to the Gram Sabha.'],
];

const C6_SOC_QUIZ: CompactQuestionTuple[] = [
  ['C6-Q-SS01', 'In the Earliest Cities', 'Harappan Metalwork', 'Medium', 'Harappans mixed copper with which metal to craft bronze tools and figurines?', ['Iron', 'Tin', 'Zinc', 'Gold'], 1, 'Copper (from Rajasthan/Oman) alloyed with tin (from Afghanistan) yielded durable bronze.'],
  ['C6-Q-SS02', 'New Questions and Ideas', 'Buddhism & Jainism', 'Easy', 'Gautama Buddha attained supreme enlightenment under a peepal tree at:', ['Sarnath', 'Bodh Gaya', 'Kushinagar', 'Lumbini'], 1, 'Siddhartha Gautama became the Buddha at Bodh Gaya in Bihar.'],
  ['C6-Q-SS03', 'New Empires and Kingdoms', 'Gupta Era', 'Medium', 'Harishena, the court poet who composed the Allahabad Pillar inscription praising Samudragupta, wrote in:', ['Prakrit', 'Sanskrit', 'Pali', 'Tamil'], 1, 'The Prayaga Prashasti is an ornate Sanskrit composition by Harishena.'],
  ['C6-Q-SS04', 'Maps', 'Map Scale & Symbols', 'Easy', 'Maps showing cities, towns, villages, and international borders of countries are called:', ['Physical maps', 'Political maps', 'Thematic maps', 'Topographic charts'], 1, 'Political maps depict boundaries and administrative divisions.'],
  ['C6-Q-SS05', 'Major Domains of the Earth', 'Continents', 'Easy', 'Which mountain range traditionally separates Europe from Asia?', ['Andes Mountains', 'Ural Mountains', 'Alps Mountains', 'Appalachian Mountains'], 1, 'The Ural Mountains form the physiographic boundary across Eurasia.'],
  ['C6-Q-SS06', 'Major Domains of the Earth', 'Oceans', 'Medium', 'Which ocean is shaped roughly like the letter "S" and sees the busiest sea trade?', ['Pacific Ocean', 'Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean'], 1, 'The S-shaped Atlantic Ocean lies between the Americas and Europe/Africa.'],
  ['C6-Q-SS07', 'Our Country India', 'Physical Divisions', 'Easy', 'Which river system forms the world’s largest delta, the Sundarbans, along with the Brahmaputra?', ['Narmada', 'Ganga', 'Godavari', 'Kaveri'], 1, 'The Ganga and Brahmaputra meet in Bengal to build the fertile Sundarbans delta.'],
  ['C6-Q-SS08', 'Diversity and Discrimination', 'Constitutional Equality', 'Medium', 'Article 17 of the Indian Constitution legally abolished which social evil?', ['Child tuition', 'Untouchability', 'Land ownership', 'Co-operative farming'], 1, 'The Constitution declared untouchability an outlawed punishable offence.'],
  ['C6-Q-SS09', 'Rural Administration', 'Patwari Role', 'Medium', 'In village revenue administration, who maintains land ownership maps and measures agricultural plots?', ['Station House Officer', 'Patwari (Lekhpal / Village Accountant)', 'Mayor', 'Governor'], 1, 'The Patwari keeps official village land records (Khasra) updated.'],
  ['C6-Q-SS10', 'Urban Administration', 'Municipal Corporation', 'Challenge', 'Who oversees elected ward councillors and executes municipal decisions as an administrative head appointed by the State?', ['Sarpanch', 'Municipal Commissioner', 'Block Development Officer', 'Tehsildar'], 1, 'The Municipal Commissioner leads administrative staff while elected councillors pass budgets.'],
];

const C6_SOC_MOCK: CompactQuestionTuple[] = [
  ['C6-M-SS01', 'What, Where, How and When', 'Archaeology', 'Easy', 'In historical timelines, what does the abbreviation BCE stand for?', ['Before Christian Empire', 'Before Common Era', 'Basic Calendar Era', 'British Colonial Era'], 1, 'BCE denotes years before the start of the Common Era (CE).'],
  ['C6-M-SS02', 'What Books and Burials Tell Us', 'Vedic Texts', 'Easy', 'Which is the oldest of the four Vedas, containing hymns in praise of Agni, Indra, and Soma?', ['Samaveda', 'Rigveda', 'Yajurveda', 'Atharvaveda'], 1, 'Composed over 3,500 years ago, the Rigveda is India’s earliest Vedic text.'],
  ['C6-M-SS03', 'Ashoka the Emperor', 'Mauryan Administration', 'Medium', 'Megasthenes was the Greek ambassador sent by Seleucus Nicator to the court of:', ['Ashoka', 'Chandragupta Maurya', 'Harshavardhana', 'Pulakeshin II'], 1, 'Megasthenes documented Mauryan Pataliputra in his account "Indica".'],
  ['C6-M-SS04', 'Buildings, Paintings and Books', 'Metallurgy & Stupas', 'Medium', 'The famous rust-resistant Iron Pillar standing at Mehrauli (Delhi) dates back to the:', ['Chola period', 'Gupta period (Chandragupta II)', 'Delhi Sultanate', 'Kushana period'], 1, 'Ancient Indian smiths forged the Gupta-era pillar with phosphorus-rich wrought iron.'],
  ['C6-M-SS05', 'Globe: Latitudes and Longitudes', 'Heat Zones', 'Medium', 'Which heat zone receives the maximum heat because the midday Sun shines directly overhead at least once a year?', ['Frigid Zone', 'Torrid Zone', 'Temperate Zone', 'Polar Cap'], 1, 'The Torrid Zone spans between the Tropic of Cancer (23½°N) and Tropic of Capricorn (23½°S).'],
  ['C6-M-SS06', 'Motions of the Earth', 'Solstice', 'Challenge', 'On 21st June, the Northern Hemisphere experiences its longest day and shortest night. This event is called:', ['Winter Solstice', 'Summer Solstice', 'Vernal Equinox', 'Autumnal Equinox'], 1, 'On 21 June (Summer Solstice), Sun rays fall vertically on the Tropic of Cancer.'],
  ['C6-M-SS07', 'Major Domains of the Earth', 'Atmosphere', 'Easy', 'In which lowest layer of the atmosphere do almost all weather phenomena like clouds and rain occur?', ['Stratosphere', 'Troposphere', 'Mesosphere', 'Thermosphere'], 1, 'The Troposphere contains most atmospheric air and water vapour.'],
  ['C6-M-SS08', 'India: Climate & Wildlife', 'Mangrove Forests', 'Easy', 'Which salt-tolerant tree species thrives in Sundarbans tidal waters and gives the forest its name?', ['Deodar', 'Sundari tree', 'Teak', 'Bamboo'], 1, 'The Sundari mangrove tree thrives in brackish estuarine delta water.'],
  ['C6-M-SS09', 'Panchayati Raj', 'Three Tiers', 'Medium', 'What is the highest district-level elected body in the three-tier Panchayati Raj system?', ['Gram Panchayat', 'Panchayat Samiti (Block)', 'Zila Parishad (District Council)', 'Nagar Nigam'], 2, 'The three tiers are Gram Panchayat (village), Panchayat Samiti (block), and Zila Parishad (district).'],
  ['C6-M-SS10', 'Rural Livelihoods', 'Farming & Debt', 'Medium', 'Why do small agricultural labourers often migrate seasonally to cities or take high-interest loans?', ['Lack of non-monsoon farm work and small landholdings', 'Too many holidays', 'High industrial wages in villages', 'Excess canal water'], 0, 'Uncertain monsoon rains and fragmented plots cause seasonal unemployment.'],
];

const C6_ENG_PRACTICE: CompactQuestionTuple[] = [
  ['C6-P-E01', 'Nouns & Kinds', 'Collective Nouns', 'Easy', 'Choose the correct collective noun: A ______ of wolves howled near the valley.', ['flock', 'pack', 'herd', 'pride'], 1, 'We say a pack of wolves, flock of birds/sheep, herd of cattle, and pride of lions.'],
  ['C6-P-E02', 'Pronouns', 'Reflexive Pronouns', 'Easy', 'Complete the sentence: Riya baked this entire chocolate cake by ______.', ['her', 'herself', 'she', 'hers'], 1, '"By herself" emphasizes that Riya did it alone without assistance.'],
  ['C6-P-E03', 'Articles', 'Use of An', 'Easy', 'Fill in the blank: My uncle waited for ______ hour outside the museum.', ['a', 'an', 'the', 'no article'], 1, '"Hour" begins with a silent h and a vowel sound, so "an" is used.'],
  ['C6-P-E04', 'Tenses Basics', 'Simple Present', 'Medium', 'Choose the correct verb form: Water ______ at 100 degrees Celsius at sea level.', ['boil', 'boils', 'is boiled', 'boiling'], 1, 'Scientific facts use Simple Present tense; singular subject "Water" takes "boils".'],
  ['C6-P-E05', 'Adjectives', 'Degrees of Comparison', 'Medium', 'Select the superlative form: Mount Everest is the ______ mountain peak on Earth.', ['high', 'higher', 'highest', 'most high'], 2, 'Single-syllable adjectives form the superlative by adding "-est".'],
  ['C6-P-E06', 'Prepositions', 'Time Prepositions', 'Easy', 'School reopens ______ Monday morning at 8:30 AM.', ['in', 'on', 'at', 'by'], 1, 'Specific days and dates take "on", whereas exact clock times take "at".'],
  ['C6-P-E07', 'Conjunctions', 'Contrast Conjunctions', 'Medium', 'Kiran ran very fast, ______ he missed the morning school bus by seconds.', ['because', 'yet', 'therefore', 'unless'], 1, '"Yet" or "but" connects two contrasting ideas smoothly.'],
  ['C6-P-E08', 'Vocabulary', 'Antonyms', 'Easy', 'What is the opposite (antonym) of the word "ancient"?', ['historic', 'modern', 'aged', 'rustic'], 1, '"Ancient" means very old; "modern" refers to present or recent times.'],
  ['C6-P-E09', 'Adverbs', 'Manner Adverbs', 'Medium', 'Pick the adverb in the sentence: "The tired tortoise walked slowly across the sandy track."', ['tired', 'tortoise', 'slowly', 'sandy'], 2, '"Slowly" modifies the verb "walked" and answers "how".'],
  ['C6-P-E10', 'Subject-Verb Agreement', 'Plural Agreement', 'Challenge', 'Neither Meera nor her brothers ______ going to the picnic today.', ['is', 'was', 'are', 'has'], 2, 'With "neither...nor", the verb agrees with the nearer noun "brothers" (plural ⇒ "are").'],
];

const C6_ENG_QUIZ: CompactQuestionTuple[] = [
  ['C6-Q-E01', 'Nouns & Number', 'Irregular Plurals', 'Easy', 'Which is the correct plural form of the noun "goose"?', ['gooses', 'geese', 'goose', 'geeses'], 1, '"Goose" changes its internal vowel to form the irregular plural "geese".'],
  ['C6-Q-E02', 'Tenses Basics', 'Simple Past', 'Easy', 'Choose the correct past tense verb: Yesterday we ______ a rainbow after the shower.', ['see', 'saw', 'seen', 'seeing'], 1, 'Time marker "Yesterday" requires Simple Past tense ("saw").'],
  ['C6-Q-E03', 'Articles', 'Definite Article', 'Medium', 'Identify the correct sentence:', ['Sun rises in east.', 'The Sun rises in the east.', 'A Sun rises in an east.', 'The Sun rises in a east.'], 1, 'Unique celestial bodies and directions take the definite article "the".'],
  ['C6-Q-E04', 'Prepositions', 'Place Prepositions', 'Easy', 'The little kitten hid quietly ______ the wooden table.', ['between', 'under', 'among', 'into'], 1, '"Under" describes position directly beneath a surface.'],
  ['C6-Q-E05', 'Punctuation', 'Apostrophe Ownership', 'Medium', 'Which phrase correctly shows that toys belong to three children?', ['The childrens toy', 'The children’s toys', 'The childrens’s toys', 'The childs’ toy'], 1, 'For irregular plurals not ending in s ("children"), add ’s.'],
  ['C6-Q-E06', 'Vocabulary', 'Synonyms', 'Easy', 'Which word is closest in meaning to "courageous"?', ['timid', 'brave', 'selfish', 'careless'], 1, '"Courageous" and "brave" both mean showing fearlessness and strength.'],
  ['C6-Q-E07', 'Sentences & Kinds', 'Imperative Sentences', 'Medium', 'What kind of sentence is: "Please close the laboratory window quietly."?', ['Assertive', 'Interrogative', 'Imperative', 'Exclamatory'], 2, 'Requests, commands, and advice are Imperative sentences.'],
  ['C6-Q-E08', 'Question Tags', 'Positive Statement Tag', 'Challenge', 'Add the right question tag: Arjun plays the tabla well, ______?', ['plays he?', 'doesn’t he?', 'isn’t he?', 'did he?'], 1, 'Positive Simple Present with third-person singular takes "doesn’t he?".'],
  ['C6-Q-E09', 'Active & Passive Basics', 'Simple Present Passive', 'Medium', 'Change to Passive Voice: "Rohan waters the garden plants."', ['The garden plants watered Rohan.', 'The garden plants are watered by Rohan.', 'The garden plants were watered by Rohan.', 'Rohan is watered by garden plants.'], 1, 'Plural object "The garden plants" takes "are watered by Rohan".'],
  ['C6-Q-E10', 'Spelling & Usage', 'Homophones', 'Medium', 'Choose the right word: Did you ______ the bell ring at recess?', ['here', 'hear', 'hare', 'hair'], 1, '"Hear" is the verb meaning to perceive sound.'],
];

const C6_ENG_MOCK: CompactQuestionTuple[] = [
  ['C6-M-E01', 'Nouns & Gender', 'Feminine Gender', 'Easy', 'What is the feminine gender counterpart of "nephew"?', ['aunt', 'niece', 'cousin', 'sister'], 1, 'Brother/sister’s son is nephew; daughter is niece.'],
  ['C6-M-E02', 'Tenses Basics', 'Present Continuous', 'Medium', 'Complete with the right tense: Listen! Someone ______ the violin upstairs right now.', ['plays', 'is playing', 'played', 'will play'], 1, '"Listen!" and "right now" indicate ongoing action ⇒ Present Continuous ("is playing").'],
  ['C6-M-E03', 'Modals Basics', 'Ability & Permission', 'Easy', 'Select the most polite modal to borrow a pen from your teacher: "______ I use your red pen, Ma’am?"', ['Must', 'May', 'Should', 'Need'], 1, '"May I..." is the polite formal modal for seeking permission.'],
  ['C6-M-E04', 'Pronouns', 'Relative Pronouns', 'Medium', 'Fill in the blank: The boy ______ won the chess trophy is in Class 6.', ['whom', 'whose', 'who', 'which'], 2, '"Who" serves as the subject relative pronoun for people.'],
  ['C6-M-E05', 'Adjectives', 'Comparative Irregular', 'Medium', 'Fresh home-cooked meals are always ______ than packaged junk food.', ['good', 'better', 'best', 'more good'], 1, '"Good" forms the irregular comparative "better".'],
  ['C6-M-E06', 'Prepositions', 'Between vs Among', 'Medium', 'The teacher distributed the sweet packets equally ______ all forty students.', ['between', 'among', 'beside', 'into'], 1, '"Between" is used for two; "among" is used for more than two.'],
  ['C6-M-E07', 'Idioms & Phrases', 'Animal Idioms', 'Challenge', 'What does the idiom "raining cats and dogs" mean?', ['Animals falling from clouds', 'Raining very heavily', 'Sunny afternoon', 'Mild drizzle'], 1, 'It is a classic idiom describing a fierce downpour.'],
  ['C6-M-E08', 'Prefixes & Suffixes', 'Negative Prefix', 'Easy', 'Which prefix forms the opposite of "honest"?', ['un-', 'dis-', 'in-', 'im-'], 1, 'Adding "dis-" forms "dishonest".'],
  ['C6-M-E09', 'Sentence Jumbles', 'Word Order', 'Challenge', 'Arrange into a meaningful sentence: always / truth / speaks / the / Amina.', ['Truth always speaks Amina the.', 'Amina always speaks the truth.', 'Always Amina speaks truth the.', 'The truth always Amina speaks.'], 1, 'Standard English Subject + Adverb + Verb + Object: "Amina always speaks the truth."'],
  ['C6-M-E10', 'Reading Accuracy', 'Spelling Check', 'Easy', 'Identify the correctly spelt word:', ['Febuary', 'February', 'Febraury', 'Feburary'], 1, 'Correct spelling is Feb-ru-ary.'],
];

const C6_KAN_PRACTICE: CompactQuestionTuple[] = [
  ['C6-P-K01', 'ಕನ್ನಡ ವರ್ಣಮಾಲೆ', 'ಸ್ವರಗಳು', 'Easy', 'ಕನ್ನಡ ವರ್ಣಮಾಲೆಯಲ್ಲಿ ಒಟ್ಟು ಎಷ್ಟು ಹ್ರಸ್ವಸ್ವರಗಳು ಇವೆ?', ['5', '6', '7', '13'], 1, 'ಅ, ಇ, ಉ, ಋ, ಎ, ಒ — ಒಟ್ಟು 6 ಹ್ರಸ್ವಸ್ವರಗಳು ಇವೆ.'],
  ['C6-P-K02', 'ಕನ್ನಡ ವರ್ಣಮಾಲೆ', 'ಯೋಗವಾಹಗಳು', 'Easy', 'ಅಂ ಮತ್ತು ಅಃ ಅಕ್ಷರಗಳನ್ನು ಕನ್ನಡ ವ್ಯಾಕರಣದಲ್ಲಿ ಏನೆಂದು ಕರೆಯುತ್ತಾರೆ?', ['ಸ್ವರಗಳು', 'ಯೋಗವಾಹಗಳು', 'ವರ್ಗೀಯ ವ್ಯಂಜನಗಳು', 'ದೀರ್ಘಸ್ವರಗಳು'], 1, 'ಅಂ (ಅನುಸ್ವಾರ) ಮತ್ತು ಅಃ (ವಿಸರ್ಗ) ಗಳನ್ನು ಯೋಗವಾಹಗಳು ಎನ್ನುತ್ತಾರೆ.'],
  ['C6-P-K03', 'ನಾಮಪದಗಳು', 'ವಚನಗಳು', 'Easy', '"ಮರ" ಎಂಬ ಪದದ ಬಹುವಚನ ರೂಪ ಯಾವುದು?', ['ಮರಗಳು', 'ಮರಗಳುಂ', 'ಮರವು', 'ಮರದಲ್ಲಿ'], 0, 'ನಾಮಪದಕ್ಕೆ "ಗಳು" ಪ್ರತ್ಯಯ ಸೇರಿಸಿದಾಗ "ಮರಗಳು" ಬಹುವಚನವಾಗುತ್ತದೆ.'],
  ['C6-P-K04', 'ಲಿಂಗಗಳು', 'ಸ್ತ್ರೀಲಿಂಗ', 'Easy', '"ಅರಸ" ಎಂಬ ಪುಲ್ಲಿಂಗ ಪದದ ಸ್ತ್ರೀಲಿಂಗ ರೂಪ ಯಾವುದು?', ['ಅರಸಿ', 'ಅರಸನು', 'ಅರಸರು', 'ಅರಸಿಯರು'], 0, 'ಅರಸ — ಅರಸಿ (ಪುಲ್ಲಿಂಗ — ಸ್ತ್ರೀಲಿಂಗ).'],
  ['C6-P-K05', 'ವಿರುದ್ಧಾರ್ಥಕ ಪದಗಳು', 'ಶಬ್ದಭಂಡಾರ', 'Medium', '"ಹಗಲು" ಎಂಬ ಪದದ ವಿರುದ್ಧಾರ್ಥಕ ಪದ ಯಾವುದು?', ['ಬೆಳಗು', 'ರಾತ್ರಿ (ಇರುಳು)', 'ಮಧ್ಯಾಹ್ನ', 'ಸಂಜೆ'], 1, 'ಹಗಲು × ಇರುಳು / ರಾತ್ರಿ.'],
  ['C6-P-K06', 'ಸಮಾನಾರ್ಥಕ ಪದಗಳು', 'ಶಬ್ದಭಂಡಾರ', 'Medium', '"ನೇಸರ" ಎಂಬ ಪದಕ್ಕೆ ಸಮಾನಾರ್ಥಕ ಪದ ಯಾವುದು?', ['ಚಂದ್ರ', 'ಸೂರ್ಯ', 'ನಕ್ಷತ್ರ', 'ಮೋಡ'], 1, 'ಸೂರ್ಯ, ರವಿ, ನೇಸರ, ಭಾಸ್ಕರ ಒಂದೇ ಅರ್ಥ ನೀಡುವ ಪದಗಳು.'],
  ['C6-P-K07', 'ಕ್ರಿಯಾಪದ ಮತ್ತು ಕಾಲ', 'ಭೂತಕಾಲ', 'Medium', '"ರಮೇಶನು ಶಾಲೆಗೆ ಹೋದನು" — ಈ ವಾಕ್ಯದ ಕ್ರಿಯಾಪದ ಯಾವ ಕಾಲದಲ್ಲಿದೆ?', ['ವರ್ತಮಾನ ಕಾಲ', 'ಭೂತಕಾಲ', 'ಭವಿಷ್ಯತ್ ಕಾಲ', 'ಆಜ್ಞಾರ್ಥಕ'], 1, '"ಹೋದನು" ಎಂದರೆ ಕ್ರಿಯೆ ಹಿಂದೆ ನಡೆದಿದೆ, ಆದ್ದರಿಂದ ಭೂತಕಾಲ.'],
  ['C6-P-K08', 'ಸರ್ವನಾಮಗಳು', 'ಪುರುಷವಾಚಕ', 'Medium', 'ನಾಮಪದಗಳ ಬದಲಿಗೆ ಬಳಸುವ ಪದಗಳನ್ನು ಏನೆಂದು ಕರೆಯುತ್ತಾರೆ?', ['ಕ್ರಿಯಾಪದ', 'ಸರ್ವನಾಮ', 'ವಿಶೇಷಣ', 'ಅವ್ಯಯ'], 1, 'ನಾನು, ನೀನು, ಅವನು, ಅದು ಮುಂತಾದವು ಸರ್ವನಾಮಗಳು.'],
  ['C6-P-K09', 'ಒತ್ತಕ್ಷರಗಳು', 'ಸಜಾತೀಯ ಒತ್ತಕ್ಷರ', 'Challenge', 'ಕೆಳಗಿನವುಗಳಲ್ಲಿ ಸಜಾತೀಯ ಒತ್ತಕ್ಷರ ಪದ ಯಾವುದು?', ['ರಕ್ತ', 'ಅಮ್ಮ', 'ವಿದ್ಯೆ', 'ಭಕ್ತಿ'], 1, '"ಮ್ಮ" ಎಂಬುದು ಒಂದೇ ಮ್ ವ್ಯಂಜನದ ಎರಡು ರೂಪಗಳಾದ್ದರಿಂದ ಸಜಾತೀಯ ಒತ್ತಕ್ಷರ.'],
  ['C6-P-K10', 'ಗಾದೆ ಮಾತುಗಳು', 'ಲೋಕಾನುಭವ', 'Easy', '"ಕೈ ಕೆಸರಾದರೆ ______" — ಈ ಗಾದೆಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ.', ['ಕಾಲು ಶುದ್ಧವಾಗುತ್ತದೆ', 'ಬಾಯಿ ಮೊಸರು', 'ನೀರು ಸಿಗುತ್ತದೆ', 'ಮನೆ ತುಂಬುತ್ತದೆ'], 1, 'ಕಷ್ಟಪಟ್ಟು ದುಡಿದರೆ ಒಳ್ಳೆಯ ಫಲ ಸಿಗುತ್ತದೆ ಎಂಬುದು ಈ ಗಾದೆಯ ಅರ್ಥ.'],
];

const C6_KAN_QUIZ: CompactQuestionTuple[] = [
  ['C6-Q-K01', 'ಕನ್ನಡ ವರ್ಣಮಾಲೆ', 'ವರ್ಗೀಯ ವ್ಯಂಜನ', 'Easy', '"ಕ್" ದಿಂದ "ಮ್" ವರೆಗೆ ಇರುವ 25 ಅಕ್ಷರಗಳನ್ನು ಏನೆಂದು ಕರೆಯುತ್ತಾರೆ?', ['ಅವರ್ಗೀಯ ವ್ಯಂಜನಗಳು', 'ವರ್ಗೀಯ ವ್ಯಂಜನಗಳು', 'ಯೋಗವಾಹಗಳು', 'ಸ್ವರಗಳು'], 1, 'ಐದು ವರ್ಗಗಳಲ್ಲಿ (ಕ, ಚ, ಟ, ತ, ಪ) 25 ವರ್ಗೀಯ ವ್ಯಂಜನಗಳಿವೆ.'],
  ['C6-Q-K02', 'ಗುಣಿತಾಕ್ಷರ', 'ಸ್ವರ ಚಿಹ್ನೆ', 'Easy', '"ಕ" + "ಊ" ಸೇರಿದಾಗ ಆಗುವ ಗುಣಿತಾಕ್ಷರ ರೂಪ ಯಾವುದು?', ['ಕು', 'ಕೂ', 'ಕೆ', 'ಕೊ'], 1, 'ದೀರ್ಘ "ಊ" ಸ್ವರ ಸೇರಿದಾಗ "ಕೂ" ರೂಪುಗೊಳ್ಳುತ್ತದೆ.'],
  ['C6-Q-K03', 'ನಾಮಪದ', 'ಅಂಕಿತನಾಮ', 'Medium', '"ಕಾವೇರಿ", "ಬೆಂಗಳೂರು", "ಸೀತಾ" ಇವು ಯಾವ ಬಗೆಯ ನಾಮಪದಗಳು?', ['ರೂಢನಾಮ', 'ಅಂಕಿತನಾಮ', 'ಅನ್ವರ್ಥನಾಮ', 'ಸರ್ವನಾಮ'], 1, 'ಗುರುತಿಸಲು ಇಟ್ಟ ನಿರ್ದಿಷ್ಟ ಹೆಸರುಗಳು ಅಂಕಿತನಾಮಗಳಾಗಿವೆ.'],
  ['C6-Q-K04', 'ಲಿಂಗ ಭೇದ', 'ನಪುಂಸಕ ಲಿಂಗ', 'Easy', '"ಪುಸ್ತಕ", "ಮನೆ", "ಬೆಟ್ಟ" — ಇವು ಯಾವ ಲಿಂಗಕ್ಕೆ ಸೇರುತ್ತವೆ?', ['ಪುಲ್ಲಿಂಗ', 'ಸ್ತ್ರೀಲಿಂಗ', 'ನಪುಂಸಕ ಲಿಂಗ', 'ಸಾಮಾನ್ಯ ಲಿಂಗ'], 2, 'ನಿರ್ಜೀವ ವಸ್ತುಗಳು ಮತ್ತು ಪ್ರಾಣಿಪಕ್ಷಿಗಳ ಸಾಮಾನ್ಯ ಹೆಸರುಗಳು ನಪುಂಸಕ ಲಿಂಗ.'],
  ['C6-Q-K05', 'ವಿರುದ್ಧಾರ್ಥಕ', 'ಶಬ್ದಜ್ಞಾನ', 'Medium', '"ಸಜ್ಜನ" ಪದದ ವಿರುದ್ಧಾರ್ಥಕ ಪದವನ್ನು ಗುರುತಿಸಿ.', ['ಉತ್ತಮ', 'ದುರ್ಜನ', 'ವಿದ್ವಾಂಸ', 'ಸಾಧು'], 1, 'ಸಜ್ಜನ × ದುರ್ಜನ.'],
  ['C6-Q-K06', 'ಕ್ರಿಯಾಪದ', 'ಭವಿಷ್ಯತ್ ಕಾಲ', 'Medium', '"ನಾಳೆ ನಾವು ಪ್ರವಾಸಕ್ಕೆ ಹೋಗುವೆವು" — ಇದರಲ್ಲಿರುವ ಕಾಲ ಯಾವುದು?', ['ಭೂತಕಾಲ', 'ವರ್ತಮಾನ ಕಾಲ', 'ಭವಿಷ್ಯತ್ ಕಾಲ', 'ಸಂಭಾವನಾರ್ಥಕ'], 2, '"ಹೋಗುವೆವು" ಮುಂದೆ ನಡೆಯುವ ಕ್ರಿಯೆಯಾದ್ದರಿಂದ ಭವಿಷ್ಯತ್ ಕಾಲ.'],
  ['C6-Q-K07', 'ಜೋಡುನುಡಿ', 'ಶಬ್ದಪ್ರಯೋಗ', 'Medium', 'ಕೆಳಗಿನವುಗಳಲ್ಲಿ ಜೋಡುನುಡಿಯನ್ನು ಗುರುತಿಸಿ:', ['ಬೇಗ ಬೇಗ', 'ಗಿಡಗಂಟೆ', 'ಹಸಿದು ಹಸಿದು', 'ಮನೆಮನೆ'], 1, 'ಗಿಡ ಮತ್ತು ಗಂಟೆ ಎರಡು ಬೇರೆಬೇರೆ ಪದಗಳು ಸೇರಿ ಅರ್ಥಪೂರ್ಣ ಜೋಡುನುಡಿಯಾಗಿದೆ.'],
  ['C6-Q-K08', 'ಸಮಾನಾರ್ಥಕ', 'ಪ್ರಕೃತಿ ಪದಗಳು', 'Easy', '"ಜಲ", "ವಾರಿ", "ಉದಕ" ಎಂದರೆ ಏನು?', ['ಗಾಳಿ', 'ಬೆಂಕಿ', 'ನೀರು', 'ಭೂಮಿ'], 2, 'ಇವೆಲ್ಲವೂ "ನೀರು" ಪದದ ಸಮಾನಾರ್ಥಕ ಶಬ್ದಗಳು.'],
  ['C6-Q-K09', 'ಒತ್ತಕ್ಷರ', 'ವಿಜಾತೀಯ ಒತ್ತಕ್ಷರ', 'Challenge', 'ಕೆಳಗಿನವುಗಳಲ್ಲಿ ವಿಜಾತೀಯ ಒತ್ತಕ್ಷರ ಪದ ಯಾವುದು?', ['ಅಕ್ಕ', 'ಚಂದ್ರ', 'ಅಣ್ಣ', 'ಹಣ್ಣು'], 1, '"ಂದ್ರ" ದಲ್ಲಿ ನ್, ದ್, ರ್ ಎಂಬ ಬೇರೆ ಬೇರೆ ವ್ಯಂಜನಗಳು ಸೇರಿರುವುದರಿಂದ ವಿಜಾತೀಯ ಒತ್ತಕ್ಷರ.'],
  ['C6-Q-K10', 'ಕವಿ ಪರಿಚಯ', 'ನಾಡು ನುಡಿ', 'Easy', '"ಉದಯವಾಗಲಿ ನಮ್ಮ ಚೆಲುವ ಕನ್ನಡ ನಾಡು" ಗೀತೆಯನ್ನು ಬರೆದ ಕವಿ ಯಾರು?', ['ಕುವೆಂಪು', 'ಹುಯಿಲಗೋಳ ನಾರಾಯಣರಾವ್', 'ದ.ರಾ. ಬೇಂದ್ರೆ', 'ಪಂಜೆ ಮಂಗೇಶರಾವ್'], 1, 'ಕರ್ನಾಟಕ ಏಕೀಕರಣ ಗೀತೆಯನ್ನು ಹುಯಿಲಗೋಳ ನಾರಾಯಣರಾವ್ ರಚಿಸಿದರು.'],
];

const C6_KAN_MOCK: CompactQuestionTuple[] = [
  ['C6-M-K01', 'ಕನ್ನಡ ವರ್ಣಮಾಲೆ', 'ಒಟ್ಟು ಅಕ್ಷರಗಳು', 'Easy', 'ಕನ್ನಡ ವರ್ಣಮಾಲೆಯಲ್ಲಿ ಒಟ್ಟು ಎಷ್ಟು ಅಕ್ಷರಗಳಿವೆ (ಸಂಪ್ರದಾಯದಂತೆ)?', ['45', '49', '52', '34'], 1, '13 ಸ್ವರಗಳು + 2 ಯೋಗವಾಹಗಳು + 34 ವ್ಯಂಜನಗಳು = 49 ಅಕ್ಷರಗಳು.'],
  ['C6-M-K02', 'ಕನ್ನಡ ವರ್ಣಮಾಲೆ', 'ಅಲ್ಪಪ್ರಾಣ-ಮಹಾಪ್ರಾಣ', 'Medium', 'ಕೆಳಗಿನವುಗಳಲ್ಲಿ ಮಹಾಪ್ರಾಣಾಕ್ಷರ ಯಾವುದು?', ['ಕ', 'ಖ', 'ಗ', 'ಚ'], 1, 'ವರ್ಗದ 2ನೇ ಮತ್ತು 4ನೇ ಅಕ್ಷರಗಳು (ಖ, ಘ, ಛ, ಝ...) ಮಹಾಪ್ರಾಣಗಳಾಗಿವೆ.'],
  ['C6-M-K03', 'ನಾಮಪದ', 'ಅನ್ವರ್ಥನಾಮ', 'Medium', '"ವ್ಯಾಪಾರಿ", "ವಿದ್ಯಾರ್ಥಿ", "ರೋಗಿ" — ಇವು ಯಾವ ನಾಮಪದಕ್ಕೆ ಉದಾಹರಣೆ?', ['ರೂಢನಾಮ', 'ಅಂಕಿತನಾಮ', 'ಅನ್ವರ್ಥನಾಮ', 'ಭಾವನಾಮ'], 2, 'ಅರ್ಥಕ್ಕೆ ಅನುಗುಣವಾಗಿ ಬಂದ ಹೆಸರುಗಳು ಅನ್ವರ್ಥನಾಮಗಳು.'],
  ['C6-M-K04', 'ವಾಕ್ಯ ರಚನೆ', 'ಪ್ರಶ್ನಾರ್ಥಕ ಚಿಹ್ನೆ', 'Easy', '"ನಿನ್ನ ಹೆಸರೇನು" ಎಂಬ ವಾಕ್ಯದ ಕೊನೆಯಲ್ಲಿ ಯಾವ ಚಿಹ್ನೆ ಬಳಸಬೇಕು?', ['ಪೂರ್ಣವಿರಾಮ (.)', 'ಪ್ರಶ್ನಾರ್ಥಕ ಚಿಹ್ನೆ (?)', 'ಭಾವಸೂಚಕ (!)', 'ಅಲ್ಪವಿರಾಮ (,)'], 1, 'ಪ್ರಶ್ನೆ ಕೇಳುವ ವಾಕ್ಯದ ಕೊನೆಯಲ್ಲಿ ಪ್ರಶ್ನಾರ್ಥಕ ಚಿಹ್ನೆ (?) ಹಾಕಲಾಗುತ್ತದೆ.'],
  ['C6-M-K05', 'ದ್ವಿರುಕ್ತಿ', 'ಶಬ್ದಾಲಂಕಾರ', 'Medium', 'ಒಂದು ಪದವನ್ನು ಎರಡು ಸಾರಿ ಉಚ್ಚರಿಸುವುದನ್ನು ಏನೆನ್ನುತ್ತಾರೆ? (ಉದಾ: ಬೇಗ ಬೇಗ)', ['ಜೋಡುನುಡಿ', 'ದ್ವಿರುಕ್ತಿ', 'ಅನುಕರಣಾವ್ಯಯ', 'ಸಂಧಿ'], 1, 'ದ್ವಿ + ಉಕ್ತಿ = ಎರಡು ಸಾರಿ ಹೇಳುವುದು (ದ್ವಿರುಕ್ತಿ).'],
  ['C6-M-K06', 'ವಿರುದ್ಧಾರ್ಥಕ', 'ಶಬ್ದ ಸಂಪತ್ತು', 'Easy', '"ಆರಂಭ" ಪದದ ವಿರುದ್ಧಾರ್ಥಕ ಪದ ಯಾವುದು?', ['ಶುರು', 'ಅಂತ್ಯ', 'ಪ್ರಾರಂಭ', 'ಮುಂದು'], 1, 'ಆರಂಭ × ಅಂತ್ಯ.'],
  ['C6-M-K07', 'ಸಮಾನಾರ್ಥಕ', 'ಶಬ್ದ ಸಂಪತ್ತು', 'Medium', '"ವನ" ಎಂಬ ಪದದ ಅರ್ಥವೇನು?', ['ನಗರ', 'ಕಾಡು (ಅರಣ್ಯ)', 'ಸಮುದ್ರ', 'ಆಕಾಶ'], 1, 'ವನ, ಅಡವಿ, ಕಾನನ, ಕಾಡು ಸಮಾನಾರ್ಥಕ ಪದಗಳು.'],
  ['C6-M-K08', 'ಅನುಕರಣಾವ್ಯಯ', 'ಧ್ವನ್ಯನುಕರಣೆ', 'Challenge', '"ಗಾಳಿ ಸುಯ್ಯನೆ ಬೀಸಿತು" — ಇಲ್ಲಿ "ಸುಯ್ಯನೆ" ಎಂಬುದು:', ['ನಾಮಪದ', 'ಅನುಕರಣಾವ್ಯಯ', 'ಸರ್ವನಾಮ', 'ವಿಶೇಷಣ'], 1, 'ಧ್ವನಿಯನ್ನು ಅನುಕರಿಸಿ ಹೇಳುವ "ಸುಯ್ಯನೆ", "ಪಟಪಟ" ಮುಂತಾದವು ಅನುಕರಣಾವ್ಯಯಗಳು.'],
  ['C6-M-K09', 'ಸಾಹಿತ್ಯ ಪರಿಚಯ', 'ಜನಪ್ರಿಯ ಗೀತೆ', 'Medium', '"ನಾಗರಹಾವೇ ಹಾವೊಳು ಹೂವೇ" ಎಂಬ ಮಕ್ಕಳ ಗೀತೆಯನ್ನು ರಚಿಸಿದವರು ಯಾರು?', ['ಶಿವರಾಮ ಕಾರಂತ', 'ಪಂಜೆ ಮಂಗೇಶರಾವ್', 'ಜಿ.ಪಿ. ರಾಜರತ್ನಂ', 'ಗೋಪಾಲಕೃಷ್ಣ ಅಡಿಗ'], 1, 'ಪಂಜೆ ಮಂಗೇಶರಾವ್ ಕನ್ನಡದ ಪ್ರಮುಖ ಶಿಶು ಸಾಹಿತ್ಯ ಕವಿ.'],
  ['C6-M-K10', 'ಗಾದೆ ಪೂರ್ಣಗೊಳಿಸಿ', 'ನೀತಿ ಬೋಧನೆ', 'Easy', '"ಹನಿಗೂಡಿದರೆ ಹಳ್ಳ, ತೆನೆಗೂಡಿದರೆ ______".', ['ಸಾಗರ', 'ಬಳ್ಳ', 'ಹೊಳೆ', 'ಮನೆ'], 1, 'ಸಣ್ಣ ಸಣ್ಣ ಉಳಿತಾಯ/ಪ್ರಯತ್ನ ಸೇರಿದರೆ ದೊಡ್ಡ ಫಲವಾಗುತ್ತದೆ ಎಂಬ ಅರ್ಥ.'],
];

const C6_HIN_PRACTICE: CompactQuestionTuple[] = [
  ['C6-P-H01', 'वर्णमाला', 'स्वर और व्यंजन', 'Easy', 'हिंदी वर्णमाला में मूल रूप से कितने स्वर माने जाते हैं?', ['11', '13', '33', '25'], 0, 'हिंदी में अ से औ तक 11 स्वर (और अं, अः अयोगवाह) माने जाते हैं।'],
  ['C6-P-H02', 'संज्ञा', 'संज्ञा के भेद', 'Easy', '"हिमालय" और "गंगा" किस प्रकार की संज्ञा के उदाहरण हैं?', ['जातिवाचक संज्ञा', 'व्यक्तिवाचक संज्ञा', 'भाववाचक संज्ञा', 'समूहवाचक संज्ञा'], 1, 'किसी विशेष व्यक्ति, स्थान या नदी के निश्चित नाम व्यक्तिवाचक संज्ञा होते हैं।'],
  ['C6-P-H03', 'सर्वनाम', 'निजवाचक सर्वनाम', 'Easy', 'संज्ञा के स्थान पर प्रयुक्त होने वाले शब्दों को क्या कहते हैं?', ['विशेषण', 'सर्वनाम', 'क्रिया', 'अव्यय'], 1, 'मैं, तुम, वह, यह आदि शब्द सर्वनाम कहलाते हैं।'],
  ['C6-P-H04', 'लिंग परिवर्तन', 'स्त्रीलिंग', 'Easy', '"कवि" शब्द का सही स्त्रीलिंग रूप कौन-सा है?', ['कवियित्री', 'कवयित्री', 'कवीनी', 'कवित्री'], 1, '"कवि" का शुद्ध स्त्रीलिंग "कवयित्री" होता है।'],
  ['C6-P-H05', 'वचन', 'बहुवचन', 'Medium', '"लड़की" शब्द का बहुवचन रूप क्या होगा?', ['लड़कीयाँ', 'लड़कियाँ', 'लड़के', 'लड़कियें'], 1, 'ईकारांत स्त्रीलिंग शब्दों का बहुवचन बनाते समय "ई" ह्रस्व "इ" होकर "याँ" जुड़ता है (लड़कियाँ)।'],
  ['C6-P-H06', 'विलोम शब्द', 'शब्दावली', 'Easy', '"परिश्रमी" शब्द का सही विलोम शब्द क्या है?', ['मेहनती', 'आलसी', 'बुद्धिमान', 'चंचल'], 1, 'परिश्रमी (मेहनती) का विपरीतार्थक "आलसी" है।'],
  ['C6-P-H07', 'पर्यायवाची', 'प्रकृति शब्द', 'Medium', 'निम्नलिखित में से कौन-सा शब्द "कमल" का पर्यायवाची है?', ['पंकज', 'अनिल', 'सुधाकर', 'तुरंग'], 0, 'पंक (कीचड़) में जन्मा = पंकज (कमल); अनिल = हवा, सुधाकर = चंद्रमा।'],
  ['C6-P-H08', 'विशेषण', 'संख्यावाचक विशेषण', 'Medium', '"मेज़ पर चार पुस्तकें रखी हैं" — इसमें "चार" किस प्रकार का विशेषण है?', ['गुणवाचक', 'संख्यावाचक', 'परिमाणवाचक', 'सार्वनामिक'], 1, 'गिने जा सकने वाले पुस्तकों की संख्या बताने से यह निश्चित संख्यावाचक विशेषण है।'],
  ['C6-P-H09', 'विराम चिह्न', 'उचित चिह्न', 'Easy', '"वाह! कितना सुंदर इंद्रधनुष है" — "वाह!" के बाद लगा (!) कौन-सा चिह्न है?', ['अल्पविराम', 'योजक चिह्न', 'विस्मयादिबोधक चिह्न', 'प्रश्नवाचक चिह्न'], 2, 'हर्ष, आश्चर्य या शोक प्रकट करने के लिए विस्मयादिबोधक चिह्न (!) लगता है।'],
  ['C6-P-H10', 'मुहावरे', 'अर्थ बोध', 'Challenge', '"आँखों का तारा होना" मुहावरे का सही अर्थ क्या है?', ['आँख में दर्द होना', 'बहुत अधिक प्यारा होना', 'तारे गिनना', 'नाराज़ होना'], 1, '"आँखों का तारा" अर्थात अत्यंत प्रिय होना।'],
];

const C6_HIN_QUIZ: CompactQuestionTuple[] = [
  ['C6-Q-H01', 'वर्ण विचार', 'संयुक्त व्यंजन', 'Easy', '"क्ष" संयुक्त व्यंजन किन दो व्यंजनों के मेल से बना है?', ['क् + ष', 'क् + श', 'त् + र', 'ज् + ञ'], 0, 'क् + ष = क्ष; त् + र = त्र; ज् + ञ = ज्ञ।'],
  ['C6-Q-H02', 'संज्ञा', 'भाववाचक संज्ञा', 'Medium', '"बचपन", "मिठास" और "ईमानदारी" किस संज्ञा के उदाहरण हैं?', ['व्यक्तिवाचक', 'जातिवाचक', 'भाववाचक', 'द्रव्यवाचक'], 2, 'जो शब्द गुण, दशा या भाव को दर्शाएँ, वे भाववाचक संज्ञा कहलाते हैं।'],
  ['C6-Q-H03', 'क्रिया', 'सकर्मक व अकर्मक', 'Medium', '"बच्चा सो रहा है" वाक्य में कौन-सी क्रिया है?', ['सकर्मक क्रिया', 'अकर्मक क्रिया', 'द्विकर्मक क्रिया', 'प्रेरणार्थक क्रिया'], 1, '"सोना" बिना किसी कर्म के पूर्ण होने वाली अकर्मक क्रिया है।'],
  ['C6-Q-H04', 'अनेक शब्दों के लिए एक शब्द', 'शब्दावली', 'Easy', '"जो प्रतिदिन होता हो" — इसके लिए एक उपयुक्त शब्द चुनिए:', ['साप्ताहिक', 'मासिक', 'दैनिक', 'वार्षिक'], 2, 'प्रतिदिन होने वाला कार्य "दैनिक" कहलाता है।'],
  ['C6-Q-H05', 'शुद्ध वर्तनी', 'सही शब्द', 'Medium', 'निम्नलिखित में से शुद्ध वर्तनी वाला शब्द कौन-सा है?', ['उज्वल', 'उज्ज्वल', 'उज्जवल', 'ऊज्वल'], 1, '"उज्ज्वल" में दोनों "ज्" आधे आते हैं।'],
  ['C6-Q-H06', 'विलोम शब्द', 'शब्दावली', 'Easy', '"प्राचीन" शब्द का विलोम क्या होगा?', ['पुराना', 'नवीन (अर्वाचीन)', 'कठिन', 'सरल'], 1, 'प्राचीन (बहुत पुराना) × नवीन।'],
  ['C6-Q-H07', 'पर्यायवाची', 'प्रकृति शब्द', 'Medium', '"सूर्य" का पर्यायवाची इनमें से कौन-सा नहीं है?', ['दिनकर', 'दिवाकर', 'राकेश', 'भास्कर'], 2, '"राकेश" चंद्रमा का पर्यायवाची है; शेष तीनों सूर्य के हैं।'],
  ['C6-Q-H08', 'लिंग', 'नित्य पुल्लिंग', 'Easy', '"शेर" का स्त्रीलिंग रूप चुनिए:', ['शेरिणी', 'शेरनी', 'शेरिया', 'सेरनी'], 1, 'शेर का सही स्त्रीलिंग "शेरनी" है।'],
  ['C6-Q-H09', 'वचन प्रयोग', 'सदैव बहुवचन', 'Challenge', 'कौन-सा शब्द हिंदी में प्रायः सदैव बहुवचन रूप में प्रयुक्त होता है?', ['पुस्तक', 'आँसू / प्राण', 'नदी', 'कुर्सी'], 1, '"प्राण", "आँसू", "दर्शन" और "हस्ताक्षर" सदैव बहुवचन माने जाते हैं।'],
  ['C6-Q-H10', 'मुहावरे', 'अर्थ पहचान', 'Medium', '"ईद का चाँद होना" मुहावरे का अर्थ है:', ['चाँदनी रात आना', 'बहुत दिनों बाद दिखाई देना', 'त्योहार मनाना', 'आकाश देखना'], 1, 'जो व्यक्ति बहुत कम या लंबे समय बाद मिले, उसे "ईद का चाँद" कहते हैं।'],
];

const C6_HIN_MOCK: CompactQuestionTuple[] = [
  ['C6-M-H01', 'वर्ण विचार', 'अयोगवाह', 'Easy', 'हिंदी में अनुस्वार (ं) और विसर्ग (ः) को क्या कहा जाता है?', ['संयुक्त स्वर', 'अयोगवाह', 'उष्म व्यंजन', 'अंतःस्थ व्यंजन'], 1, 'अयोगवाह न तो पूर्ण स्वर हैं और न पूर्ण व्यंजन; ये स्वरों के सहारे चलते हैं।'],
  ['C6-M-H02', 'संज्ञा', 'द्रव्यवाचक संज्ञा', 'Easy', '"सोना", "चाँदी", "दूध" और "पानी" किस संज्ञा वर्ग में आते हैं?', ['समूहवाचक', 'भाववाचक', 'द्रव्यवाचक संज्ञा', 'व्यक्तिवाचक'], 2, 'नापे या तौले जाने वाले पदार्थों को द्रव्यवाचक संज्ञा कहते हैं।'],
  ['C6-M-H03', 'सर्वनाम', 'प्रश्नवाचक सर्वनाम', 'Easy', '"दरवाज़े पर कौन खड़ा है?" — इस वाक्य में "कौन" किस सर्वनाम का भेद है?', ['निश्चयवाचक', 'अनिश्चयवाचक', 'प्रश्नवाचक सर्वनाम', 'संबंधवाचक'], 2, 'प्रश्न पूछने वाले "कौन" व "क्या" प्रश्नवाचक सर्वनाम हैं।'],
  ['C6-M-H04', 'विशेषण', 'परिमाणवाचक', 'Medium', '"दो लीटर दूध ले आओ" में "दो लीटर" किस विशेषण का भेद है?', ['निश्चित संख्यावाचक', 'निश्चित परिमाणवाचक', 'गुणवाचक', 'अनिश्चित संख्यावाचक'], 1, 'दूध नापने की वस्तु है, इसलिए "दो लीटर" निश्चित परिमाणवाचक विशेषण है।'],
  ['C6-M-H05', 'उपसर्ग', 'शब्दांश ज्ञान', 'Medium', '"असफल" शब्द में कौन-सा उपसर्ग जुड़ा है?', ['अस', 'अ', 'फल', 'स'], 1, 'मूल शब्द "फल" या "सफल" से पहले "अ" उपसर्ग जुड़कर विपरीत अर्थ देता है।'],
  ['C6-M-H06', 'प्रत्यय', 'शब्दांश ज्ञान', 'Medium', '"सुंदरता" शब्द किस प्रत्यय के योग से बना है?', ['सुं', 'ता', 'आ', 'रता'], 1, 'सुंदर + ता = सुंदरता (भाववाचक संज्ञा)।'],
  ['C6-M-H07', 'पर्यायवाची', 'जल और वायु', 'Easy', '"पवन", "समीर" और "वायु" किसके पर्यायवाची हैं?', ['अग्नि', 'हवा', 'आकाश', 'पर्वत'], 1, 'ये सभी हवा के प्रमुख पर्यायवाची शब्द हैं।'],
  ['C6-M-H08', 'एक शब्द', 'वाक्यांश बोध', 'Medium', '"जो कभी न मरे" वाक्यांश के लिए एक शब्द लिखिए:', ['अजर', 'अमर', 'अभय', 'अजेय'], 1, 'अमर = जो कभी न मरे; अजर = जो बूढ़ा न हो।'],
  ['C6-M-H09', 'विलोम शब्द', 'गुण-दोष', 'Easy', '"अनुकूल" का सही विलोम शब्द क्या है?', ['प्रतिकूल', 'संकुल', 'सामान्य', 'दुर्गम'], 0, 'अनुकूल × प्रतिकूल।'],
  ['C6-M-H10', 'साहित्य बोध', 'बाल कविता व नीति', 'Challenge', '"वह चिड़िया जो" प्रसिद्ध कविता के रचनाकार कौन हैं?', ['केदारनाथ अग्रवाल', 'सुमित्रानंदन पंत', 'प्रेमचंद', 'सूरदास'], 0, 'प्रकृति और संतोषी चिड़िया का वर्णन कवि केदारनाथ अग्रवाल ने किया है।'],
];

export const CLASS_6_QUESTIONS: SchoolAssessmentQuestion[] = [
  ...mapQuestions(CLS, 'practice', 'Mathematics', C6_MATH_PRACTICE),
  ...mapQuestions(CLS, 'quiz', 'Mathematics', C6_MATH_QUIZ),
  ...mapQuestions(CLS, 'mock', 'Mathematics', C6_MATH_MOCK),

  ...mapQuestions(CLS, 'practice', 'Science', C6_SCI_PRACTICE),
  ...mapQuestions(CLS, 'quiz', 'Science', C6_SCI_QUIZ),
  ...mapQuestions(CLS, 'mock', 'Science', C6_SCI_MOCK),

  ...mapQuestions(CLS, 'practice', 'Social Science', C6_SOC_PRACTICE),
  ...mapQuestions(CLS, 'quiz', 'Social Science', C6_SOC_QUIZ),
  ...mapQuestions(CLS, 'mock', 'Social Science', C6_SOC_MOCK),

  ...mapQuestions(CLS, 'practice', 'English', C6_ENG_PRACTICE),
  ...mapQuestions(CLS, 'quiz', 'English', C6_ENG_QUIZ),
  ...mapQuestions(CLS, 'mock', 'English', C6_ENG_MOCK),

  ...mapQuestions(CLS, 'practice', 'Kannada (ಕನ್ನಡ)', C6_KAN_PRACTICE),
  ...mapQuestions(CLS, 'quiz', 'Kannada (ಕನ್ನಡ)', C6_KAN_QUIZ),
  ...mapQuestions(CLS, 'mock', 'Kannada (ಕನ್ನಡ)', C6_KAN_MOCK),

  ...mapQuestions(CLS, 'practice', 'Hindi (हिन्दी)', C6_HIN_PRACTICE),
  ...mapQuestions(CLS, 'quiz', 'Hindi (हिन्दी)', C6_HIN_QUIZ),
  ...mapQuestions(CLS, 'mock', 'Hindi (हिन्दी)', C6_HIN_MOCK),
];
