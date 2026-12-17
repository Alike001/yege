// Two-minute lessons for the three biggest topics in four subjects. Written and checked by hand, not by AI at run time.
// Each teaches one thing JAMB asks again and again in that topic, not the whole topic.
export type Lesson = {
  focus: string
  idea: string
  board: string // the one line to remember
  q: string
  passage?: string
  steps: string[]
  answer: string
  trap: string
  figure?: 'chord' | 'speed' | 'wave'
}

export const LESSONS: Record<string, Record<string, Lesson>> = {
  'english-language': {
    vocabulary: {
      focus: 'Finding the meaning from the sentence',
      idea: 'You do not need to know every word. The sentence usually carries a clue: a comparison, a reason or a result.',
      board: 'Cover the word. Put your own word there. Then look at the options.',
      q: 'Unlike his talkative sister, Musa is taciturn. Nearest in meaning to “taciturn”: A quiet, B proud, C lazy, D kind.',
      steps: [
        'Cover “taciturn” and look for the clue. Here it is “unlike his talkative sister”.',
        '“Unlike” means Musa is the opposite of talkative. Your own word: silent.',
        'Which option is closest to silent? Quiet.',
      ],
      answer: 'A, quiet',
      trap: 'Proud, lazy and kind could all describe Musa, but nothing in the sentence points to them. Also read the instruction twice: JAMB asks for “nearest” in some sections and “opposite” in others.',
    },
    grammar: {
      focus: 'Making the verb agree',
      idea: 'The verb follows the real subject. Words added with “as well as”, “together with” or “in addition to” do not change it.',
      board: 'Cross out the extra words. Then choose the verb.',
      q: 'The principal, as well as the teachers, ____ invited. A has been, B have been, C were, D are.',
      steps: [
        'Cross out the part between the commas: “as well as the teachers”.',
        'Read what is left: “The principal ____ invited.”',
        'The principal is one person, so the verb is singular.',
      ],
      answer: 'A, has been',
      trap: '“Teachers” sits next to the gap, so “have been” sounds right. It is not the subject. “Many a man” and “each of the boys” also take a singular verb.',
    },
    comprehension: {
      focus: 'Proving your answer from the passage',
      idea: 'Read the questions first, then the passage. The right option says the same thing as one line in the passage, in different words.',
      board: 'If you cannot point to the line, it is not the answer.',
      passage: 'The rains came late that year. By August, most farmers had sold their goats to buy food, and only Baba Sule still had a full barn.',
      q: 'Why did most farmers sell their goats? A The goats were sick, B They needed food, C Baba Sule asked them to, D They wanted bigger farms.',
      steps: [
        'Take the key words from the question: “sold their goats”.',
        'Find them in the passage: “had sold their goats to buy food”.',
        'Match the meaning: “to buy food” is the same as “they needed food”.',
      ],
      answer: 'B, they needed food',
      trap: 'An option can be sensible in real life and still not be in the passage. Watch for NOT and EXCEPT in the question too.',
    },
  },
  mathematics: {
    algebra: {
      focus: 'Equations with powers',
      idea: 'When x is in the power, write both sides with the same base. Then the powers must be equal.',
      board: 'Same base on both sides, so same power.',
      q: 'If 9ˣ = 27, find x.',
      steps: [
        'Write both numbers as powers of 3: 9 = 3² and 27 = 3³.',
        'So (3²)ˣ = 3³, which is 3²ˣ = 3³.',
        'The bases match, so the powers match: 2x = 3.',
      ],
      answer: 'x = 3/2',
      trap: '27 ÷ 9 = 3, so many people pick 3. But 9³ is 729, not 27. Put your answer back in to check.',
    },
    geometry: {
      focus: 'Chords in a circle',
      idea: 'A line from the centre that meets a chord at a right angle cuts the chord in half. That gives you a right-angled triangle.',
      board: 'radius² = distance² + (half the chord)²',
      figure: 'chord',
      q: 'A chord is 5 cm from the centre of a circle of radius 13 cm. How long is the chord?',
      steps: [
        'Draw the triangle. The radius is the longest side: 13. The distance is 5.',
        'Half the chord, squared = 13² − 5² = 169 − 25 = 144.',
        'So half the chord is √144 = 12 cm. Double it.',
      ],
      answer: '24 cm',
      trap: 'Stopping at 12. That is only half of the chord, and 12 is the kind of wrong option you will see in the list.',
    },
    statistics: {
      focus: '“At least one” in probability',
      idea: 'Counting every way to get at least one is slow. Find the chance of getting none, then take it away from 1.',
      board: 'P(at least one) = 1 − P(none)',
      q: 'A fair coin is tossed 3 times. What is the probability of at least one head?',
      steps: [
        'No heads means tail, tail, tail.',
        'P(none) = ½ × ½ × ½ = 1/8.',
        'P(at least one) = 1 − 1/8.',
      ],
      answer: '7/8',
      trap: 'Adding ½ + ½ + ½ gives 1½. A probability is never more than 1, so you know at once that it is wrong.',
    },
  },
  physics: {
    mechanics: {
      focus: 'Distance when speed is changing',
      idea: 'If speed rises steadily, use the average speed. It is halfway between the first speed and the last.',
      board: 'distance = average speed × time',
      figure: 'speed',
      q: 'A car starts from rest and accelerates at 4 m/s² for 5 s. How far does it go?',
      steps: [
        'Last speed = 4 × 5 = 20 m/s. First speed = 0.',
        'Average speed = (0 + 20) ÷ 2 = 10 m/s.',
        'Distance = 10 × 5.',
      ],
      answer: '50 m',
      trap: 'Using 20 × 5 = 100 m. The car was only doing 20 m/s at the very end. “From rest” always means the first speed is 0.',
    },
    electricity: {
      focus: 'Resistors side by side',
      idea: 'Resistors in parallel give the current more than one way through, so the total resistance gets smaller.',
      board: 'Two in parallel: R = (R₁ × R₂) ÷ (R₁ + R₂). Then V = I × R.',
      q: 'A 6 Ω and a 3 Ω resistor are in parallel across a 12 V battery. What current leaves the battery?',
      steps: [
        'Multiply: 6 × 3 = 18. Add: 6 + 3 = 9.',
        'Total resistance = 18 ÷ 9 = 2 Ω.',
        'Current = V ÷ R = 12 ÷ 2.',
      ],
      answer: '6 A',
      trap: 'Adding them to get 9 Ω is for resistors in series. Quick check: in parallel, the total is always less than the smallest one.',
    },
    waves: {
      focus: 'Speed, frequency and wavelength',
      idea: 'Every wave question with numbers starts here. Frequency is how many waves pass in a second, and wavelength is how long each one is.',
      board: 'speed = frequency × wavelength',
      figure: 'wave',
      q: 'A radio station broadcasts at 100 MHz. What is the wavelength? (Speed of light = 3 × 10⁸ m/s)',
      steps: [
        'Change MHz to Hz. Mega is a million, so 100 MHz = 1 × 10⁸ Hz.',
        'Wavelength = speed ÷ frequency.',
        '(3 × 10⁸) ÷ (1 × 10⁸).',
      ],
      answer: '3 m',
      trap: 'Leaving the frequency as 100. Always change kHz, MHz and cm to Hz and m before you calculate.',
    },
  },
  chemistry: {
    'inorganic-chemistry': {
      focus: 'Which one is reduced?',
      idea: 'In many reactions, electrons move from one substance to another. One loses them, the other gains them.',
      board: 'OIL RIG: Oxidation Is Loss, Reduction Is Gain of electrons.',
      q: 'In 2Mg + O₂ → 2MgO, which substance is reduced?',
      steps: [
        'On the left, both are free elements, so both have oxidation number 0.',
        'In MgO, magnesium is +2. It lost electrons, so it is oxidised.',
        'Oxygen is −2. It gained electrons.',
      ],
      answer: 'Oxygen, O₂',
      trap: '“Reduced” sounds like losing something, but here it means gaining electrons. The substance that is reduced is also the oxidising agent.',
    },
    'organic-chemistry': {
      focus: 'Naming a branched chain',
      idea: 'Find the longest chain, then name the branch, then number from the end that is nearer to the branch.',
      board: '1 meth, 2 eth, 3 prop, 4 but, 5 pent, 6 hex',
      q: 'Name CH₃–CH(CH₃)–CH₂–CH₃.',
      steps: [
        'The longest chain has 4 carbons with single bonds only: butane.',
        'The branch is CH₃: methyl.',
        'Number from the left and the branch is on carbon 2. From the right it would be on carbon 3. Use the smaller number.',
      ],
      answer: '2-methylbutane',
      trap: '3-methylbutane is the same molecule numbered from the wrong end. The smaller number wins.',
    },
    'states-of-matter': {
      focus: 'Which gas spreads faster?',
      idea: 'Light gases spread (diffuse) faster than heavy ones. The link uses a square root.',
      board: 'rate₁ ÷ rate₂ = √(mass₂ ÷ mass₁)',
      q: 'How many times faster does hydrogen (H₂ = 2) diffuse than oxygen (O₂ = 32)?',
      steps: [
        'Put the heavier gas on top: 32 ÷ 2 = 16.',
        'Take the square root: √16.',
      ],
      answer: '4 times faster',
      trap: 'Forgetting the square root gives 16. If a gas is 4 times heavier, it is only 2 times slower.',
    },
  },
}
export const lessonFor = (subject: string, topic: string): Lesson | undefined => LESSONS[subject]?.[topic]
