// quiz-data.js: the safety questions that appear between the drill steps.
// Wording is copied from the "ChemE Lab Simulation Lo-fi Prototype" Google Form.
// To change a question, its answer or where it appears, you only need to edit this file.
//
// QUIZ        every question / info card, by id
// QUIZ_GATES  where each one appears. A "gate" is a pause between two drill steps.
//
// Question fields:
//   kind     'single' (pick one), 'multi' (check all that apply), 'text' (typed answer), 'info' (read and continue)
//   scope    'shared' = both players see it, and a wrong answer by EITHER player costs BOTH players health
//            'solo'   = one player's own question, and a wrong answer only costs the player who answered
//   title    heading of the card
//   preface  (optional) text shown above the question
//   prompt   the question
//   link     (optional) {text, href} shown under the prompt
//   options  the answer choices, in the order they appear on the form
//   correct  index (single) or list of indexes (multi) of the right options, counting from 0
//   accept   (text only, optional) a RegExp the typed answer must match. Without it, any non-empty answer is accepted.
//   long     (text only, optional) true = big text box instead of one line
// text / title / preface may be a function (playerNumber, isTwoPlayer) => string.

const QUIZ_PENALTY = 5;   // health lost for every incorrect answer (each retry that is wrong costs again)

const SOP_LINK = {text:'Standard Operating Procedure (SOP) for NaOH:', href:'https://isolab.ess.washington.edu/SOPs/sodium-hydroxide.php'};

const QUIZ = {

  // ---------- Shared, before step 1 ----------
  'i-spills': {kind:'info', scope:'shared', title:'Chemical Spills',
    text:'How well can you handle chemical spills in the UO Lab? Work together with your partner to answer the following questions.'},

  q1: {kind:'multi', scope:'shared', title:'Chemical Spills',
    prompt:'How do you respond to a chemical spill? Check all that apply.',
    options:[
      'Use the eye wash or safety shower for however long until the person feels better',
      'For large spills, pull the fire alarm and evacuate',
      'Call EH&S with any questions or for assistance',
      'When cleaning up with the spill kit, ensure proper PPE is being used',
      'Use bleach to properly sanitize the spill area',
      'Check the Safety Data Sheet (SDS) and confirm with your lab supervisor before attempting cleanup'],
    correct:[1, 2, 3, 5]},

  q2: {kind:'multi', scope:'shared', title:'Chemical Spills',
    prompt:'In the following scenario, you will be dealing with sodium hydroxide. Based on the Sodium Hydroxide (NaOH) Standard Operating Procedure (SOP), which of the following are actual hazards associated with this chemical? (Check all that apply)',
    link:SOP_LINK,
    options:[
      'Harmful to aquatic life (causes acute environmental pH hazards if released to drains)',
      'Carcinogen and teratogen',
      'Flammable liquid and vapor',
      'Causes severe skin burns and permanent eye damage',
      'Respiratory sensitizer and aspiration hazard',
      'May be corrosive to metals'],
    correct:[0, 3, 5]},

  // The form asks the pair to choose who is Player A / Player B. In the simulator that is decided by the room:
  // Player 1 = Player A, Player 2 = Player B.
  'i-scenario': {kind:'info', scope:'shared', title:'Chemical Spills - Scenario',
    text:(pn, team) =>
      (team ? `You are Player ${pn === 1 ? 'A' : 'B'}. Player 1 is Player A and Player 2 is Player B.`
            : 'You are playing alone, so you will answer both Player A\u2019s and Player B\u2019s questions.') +
      '\n\nYou and your partner will work together to respond to a chemical spill in a laboratory. Each player will receive different information, so you will need to communicate and make decisions together.' +
      '\n\nTwo Students, Maya and Aditi, are working in the lab on an experiment, and you and your partner are near them.',
    link:SOP_LINK},

  q3: {kind:'single', scope:'shared', title:'Chemical Spills - Scenario',
    prompt:'Maya accidentally spills a concentrated Sodium Hydroxide (NaOH) solution in the lab. Some of the corrosive base splashes onto Aditi\u2019s forearm and lab coat sleeve, and a puddle forms on the floor. Aditi is still able to communicate and help. \n\nWhat should happen next?',
    options:[
      'Both players work together to clean up the floor spill first so no one slips, and then together help Aditi rinse off at the safety shower.',
      'Player A helps Aditi rinse off in the safety shower, while Player B secures the spill area once they confirmed it is safe to clean.',
      'Player A checks the Safety Data Sheet (SDS) to identify the chemical, while Player B immediately uses the spill kit to wipe up the floor before it spreads.',
      'Both players evacuate the immediate area, keep others away from the spill, and wait for the lab supervisor before taking any action.'],
    correct:1},

  // ---------- Player A (Player 1) ----------
  a1: {kind:'single', scope:'solo', title:'Chemical Spill - Player A',
    preface:'Discuss each question with your partner! Work together to answer the questions below on each of your screens.',
    prompt:'You are near Aditi. She says, \u201CThe chemical is on my arm and sleeve. It is starting to sting.\u201D After making sure you have on the proper protective gloves, what should you do first?',
    options:[
      'Grab paper towels from the sink to blot the chemical off her skin before walking her over to the safety shower.',
      'Guide Aditi to the safety shower immediately, and make sure she rinses continuously for at least 15 minutes.',
      'Check the Safety Data Sheet (SDS) on the lab computer first to confirm whether the chemical reacts with water.',
      'Immediately help Aditi remove her contaminated lab coat/sleeve, guide her to the safety shower, and then have her rinse continuously for at least 15 minutes.'],
    correct:3},

  a2: {kind:'multi', scope:'solo', title:'Chemical Spill - Player A',
    preface:'You find the spill kit and pass it to Player B. The spill kit contains appropriate gloves, goggles, absorbent pads, a waste bag, and a bucket.\n\nThis information might be useful for later questions!',
    prompt:'While assisting Aditi, you notice she was not wearing adequate Personal Protective Equipment (PPE) for handling liquid chemicals. Although Maya\u2019s spill was accidental, proper PPE would have minimized Aditi\u2019s exposure to the spill. Select all of the following PPE items that provide essential protection in this wet-chemical scenario:',
    options:[
      'Latex or vinyl gloves',
      'Nitrile or neoprene gloves',
      'A lab coat or chemical-resistant apron',
      'Closed toe shoes',
      'Chemical splash goggles',
      'Surgical face mask'],
    correct:[1, 2, 3, 4]},

  a3: {kind:'single', scope:'solo', title:'Chemical Spill - Player A',
    prompt:'You and Player B decided you would be the one to report the incident. By what time do you need to report the incident to EH&S?',
    options:['Within 2 hours', 'Within 12 hours', 'Within 24 hours', 'Within 48 hours'],
    correct:2},

  a4: {kind:'multi', scope:'solo', title:'Chemical Spill - Player A',
    prompt:'You (Player A) is assisting Aditi, while your partner (Player B) has completed the authorized floor cleanup. The team must now make sure the incident is handled properly. Discuss with your partner. Which actions should be included in your response plan? (Select all that apply)',
    options:[
      'Ensure Aditi receives appropriate emergency assistance and medical evaluation.',
      'Arrange proper hazardous waste disposal for contaminated cleanup materials.',
      'Report the incident through the required university reporting system (OARS).',
      'Reopen the lab bench and resume experimental work once visible liquid is absorbed and Aditi confirms her arm no longer stings.'],
    correct:[0, 1, 2]},

  // ---------- Player B (Player 2) ----------
  b1: {kind:'single', scope:'solo', title:'Chemical Spill - Player B',
    preface:'Discuss each question with your partner! Work together to answer the questions below on each of your screens.',
    prompt:'You are near the lab entrance. You can see the spill on the floor. Another student is about to walk into the area, but you cannot see whether Aditi was exposed. What should you do first?',
    options:[
      'Immediately use the spill kit to clean the floor and pour water onto the spill to make it easier to clean.',
      'Walk toward Aditi to check whether she needs help, and ask others come to assist.',
      'Stop the student from entering, set up warning, and notify the supervisor so the spill can be assessed before clean up.',
      'Leave the lab without informing anyone.'],
    correct:2},

  b2: {kind:'multi', scope:'solo', title:'Chemical Spill - Player B',
    prompt:'Aditi is receiving assistance at the safety shower, and others have been warned to stay away. Player A hands you the spill kit. Which conditions must be met before you begin cleaning the NaOH puddle on the floor? (Select all that apply)',
    options:[
      'As soon as the spill kit is available',
      'When the chemical has been identified and confirmed safe for cleanup',
      'You are trained and properly equipped with all necessary PPE',
      'When Aditi finishes using safety equipment (shower)',
      'When the liquid begins to evaporate'],
    correct:[1, 2]},

  b3: {kind:'multi', scope:'solo', title:'Chemical Spill - Player B',
    prompt:'The lab supervisor confirms that the spill is suitable for trained personnel to clean. The team must also arrange proper hazardous waste disposal and report the incident. How should you clean the spill using what is in the spill kit?',
    options:[
      'Wear the SDS-recommended PPE (tightly fitting splash goggles and nitrile gloves).',
      'Use a regular mop and rinse it in the sink afterward.',
      'Cover the spill with paper towels and throw them into a trash.',
      'Place contaminated materials in the designated hazardous waste container.',
      'Add another chemical to neutralize the spill before checking its compatibility.',
      'Use compatible absorbent pads to collect the spill.'],
    correct:[0, 3, 5]},

  b4: {kind:'multi', scope:'solo', title:'Chemical Spill - Player B',
    prompt:'Your partner (Player A) is assisting Aditi, while you (Player B) have completed the authorized floor cleanup. The team must now make sure the incident is handled properly. Discuss with your partner. Which actions should be included in your response plan? (Select all that apply)',
    options:[
      'Ensure Aditi receives appropriate emergency assistance and medical evaluation.',
      'Arrange proper hazardous waste disposal for contaminated cleanup materials.',
      'Report the incident through the required university reporting system (OARS).',
      'Reopen the spill area once Aditi feels good and the spill is cleaned up.'],
    correct:[0, 1, 2]},

  // Typed answer: "arm", "sleeve" or "arm and sleeve" are all correct
  b5: {kind:'text', scope:'solo', title:'Chemical Spill - Player B',
    prompt:'You\u2019re calling EH&S to report the spill\u2014 where did the chemical splash on Aditi\u2019s body?',
    accept:/\b(fore)?arms?\b|\bsleeves?\b/i},

  // ---------- Shared, after the last step ----------
  r1: {kind:'text', scope:'shared', long:true, title:'Chemical Spill Accessibility Reflection',
    prompt:'Think back to the spill scenario. What kinds of barriers exist that make it difficult for someone (such as a wheelchair user or person with low vision) to adequately respond to a spill (e.g. access barriers for using the safety shower, eyewash, spill kit, or exit)?'},

  r2: {kind:'text', scope:'shared', long:true, title:'Chemical Spill Accessibility Reflection',
    prompt:'Would you know what to do if a chemical was spilled on a student in a wheelchair? If a chemical was spilled on a prosthetic?'},

  'i-done': {kind:'info', scope:'shared', title:'Great job!',
    text:'Fire Resources:\n[Resources coming soon]\n\nSpill Resources:\nManaging Lab Chemicals\nEyewashes and Safety Shower Training\nIncident Reporting\nSpill Poster'},
};

// Where each question appears. The key is the drill step that was just finished ('start' = before step 1).
//   A       Player A's questions (Player 1)
//   B       Player B's questions (Player 2)
//   shared  asked of both players, after their own questions
// While one player has questions, the other waits and is asked to discuss it with them.
// Playing alone, you get A's, then B's, then the shared ones.
// The step ids are the ones in STEPS (data.js): ppe, get, hood, return, kit, clean, eyewash, evac.
const QUIZ_GATES = {
  'start':         {shared:['i-spills', 'q1', 'q2', 'i-scenario', 'q3']},
  'after:ppe':     {B:['b1']},
  'after:get':     {A:['a1']},
  'after:hood':    {B:['b2']},
  'after:return':  {A:['a2']},
  'after:kit':     {B:['b3']},
  'after:clean':   {A:['a3']},
  'after:eyewash': {B:['b4']},
  'after:evac':    {A:['a4'], B:['b5'], shared:['r1', 'r2', 'i-done']},
};
