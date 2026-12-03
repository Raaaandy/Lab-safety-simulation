// quiz-data.js: the safety questions that appear between the drill steps.
// Wording is based on the "ChemE Lab Simulation Lo-fi Prototype" Google Form.
// To change a question, its answer or where it appears, you only need to edit this file.
//
// QUIZ        every question / info card, by id
// QUIZ_GATES  where each one appears. A "gate" is a pause between two drill steps.
//
// Question fields:
//   kind     'single' (pick one), 'multi' (check all that apply), 'text' (typed answer), 'info' (read and continue)
//   scope    ('shared' or 'solo'). The health bar is now SHARED by both players, so a wrong answer on ANY question costs both players
//            health (see quizWrong in quiz.js). The value is kept for reference but no longer changes who loses health.
//   title    heading of the card
//   preface  (optional) text shown above the question
//   prompt   the question
//   lead     (optional) a short bold phrase shown just before the prompt, e.g. 'Turn and talk:'
//   alert    (optional) a red, bold alert box at the very top of the card, e.g. 'ALERT: Maya spills NaOH...'. The other player's
//            "waiting" card shows it too.
//   link     (optional) {text, href} shown under the prompt
//   options  the answer choices, in the order they appear on the form
//   correct  index (single) or list of indexes (multi) of the right options, counting from 0
//   accept   (text only, optional) a RegExp the typed answer must match. Without it, any non-empty answer is accepted.
//   long     (text only, optional) true = big text box instead of one line
//   answerHint (text only, optional) the correct answer, shown in the downloadable report after a wrong answer
//   text / links / image   (info only) a paragraph, a list of {text, href} links, and a picture {src, alt}
// text / title / preface may be a function (playerNumber, isTwoPlayer) => string.

const QUIZ_PENALTY = 5;   // health lost for every incorrect answer (each retry that is wrong costs again)

const SOP_LINK = {text:'NaOH Standard Operating Procedure (SOP)', href:'https://isolab.ess.washington.edu/SOPs/sodium-hydroxide.php'};

const QUIZ = {

  // ---------- Before step 1: joint questions ----------
  // The joint questions (j1-j3) are each shown on ONE player's screen only, alternating, so the pair has to talk.
  // A wrong answer on them costs both players.
  'i-spills': {kind:'info', scope:'shared', title:'Chemical Spills',
    text:'How well can you handle chemical spills in the UO Lab? Work together with your partner to answer the following questions.'},

  j1: {kind:'multi', scope:'shared', title:'Chemical Spills',
    prompt:'How do you respond to a chemical spill? Check all that apply.',
    options:[
      'Use the eye wash or safety shower for however long until the person feels better',
      'For large spills, pull the fire alarm and evacuate',
      'Call EH&S with any questions or for assistance',
      'When cleaning up with the spill kit, ensure proper PPE is being used',
      'Use bleach to properly sanitize the spill area',
      'Check the Safety Data Sheet (SDS) and confirm with your lab supervisor before attempting cleanup'],
    correct:[1, 2, 3, 5]},

  j2: {kind:'multi', scope:'shared', title:'Chemical Spills',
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

  // Player 1 / Player 2 are decided by the room: the first player in the room is Player 1.
  'i-scenario': {kind:'info', scope:'shared', title:'Chemical Spills - Scenario',
    text:(pn, team) =>
      (team ? `You are Player ${pn}.` : 'You are playing alone, so you will answer both Player 1\u2019s and Player 2\u2019s questions.') +
      '\n\nYou and your partner will work together to respond to a chemical spill in a laboratory. Each player will receive different information, so you will need to communicate and make decisions together.' +
      '\n\nTwo Students, Maya and Aditi, are working in the lab on an experiment, and you and your partner are near them.',
    link:SOP_LINK},

  j3: {kind:'single', scope:'shared', title:'Chemical Spills - Scenario',
    alert:'ALERT: Maya spills NaOH and it lands on Aditi\u2019s arm and sleeve.',
    prompt:'Maya accidentally spills a concentrated Sodium Hydroxide (NaOH) solution in the lab. Some of the corrosive base splashes onto Aditi\u2019s forearm and lab coat sleeve, and a puddle forms on the floor. Aditi is still able to communicate and help. \n\nWhat should happen next?',
    options:[
      'Both players work together to clean up the floor spill first so no one slips, and then together help Aditi rinse off at the safety shower.',
      'Player 1 helps Aditi rinse off in the safety shower, while Player 2 secures the spill area once they confirmed it is safe to clean.',
      'Player 1 checks the Safety Data Sheet (SDS) to identify the chemical, while Player 2 immediately uses the spill kit to wipe up the floor before it spreads.',
      'Both players evacuate the immediate area, keep others away from the spill, and wait for the lab supervisor before taking any action.'],
    correct:1},

  // ---------- Player 1 ----------
  p1q1: {kind:'single', scope:'solo', title:'Chemical Spill - Player 1',
    preface:'Discuss each question with your partner! Work together to answer the questions below on each of your screens.',
    prompt:'You are near Aditi. She says, \u201CThe chemical is on my arm and sleeve. It is starting to sting.\u201D After making sure you have on the proper protective gloves, what should you do first?',
    options:[
      'Grab paper towels from the sink to blot the chemical off her skin before walking her over to the safety shower.',
      'Guide Aditi to the safety shower immediately, and make sure she rinses continuously for at least 15 minutes.',
      'Check the Safety Data Sheet (SDS) on the lab computer first to confirm whether the chemical reacts with water.',
      'Immediately help Aditi remove her contaminated lab coat/sleeve, guide her to the safety shower, and then have her rinse continuously for at least 15 minutes.'],
    correct:3},

  p1q2: {kind:'multi', scope:'solo', title:'Chemical Spill - Player 1',
    preface:'You find the spill kit and pass it to Player 2. The spill kit contains appropriate gloves, goggles, absorbent pads, a waste bag, and a bucket.\n\nThis information might be useful for later questions!',
    prompt:'While assisting Aditi, you notice she was not wearing adequate Personal Protective Equipment (PPE) for handling liquid chemicals. Although Maya\u2019s spill was accidental, proper PPE would have minimized Aditi\u2019s exposure to the spill. Select all of the following PPE items that provide essential protection in this wet-chemical scenario:',
    options:[
      'Latex or vinyl gloves',
      'Nitrile or neoprene gloves',
      'A lab coat or chemical-resistant apron',
      'Closed toe shoes',
      'Chemical splash goggles',
      'Surgical face mask'],
    correct:[1, 2, 3, 4]},

  p1q3: {kind:'single', scope:'solo', title:'Chemical Spill - Player 1',
    prompt:'You and Player 2 decided you would be the one to report the incident. By what time do you need to report the incident to EH&S?',
    options:['Within 2 hours', 'Within 12 hours', 'Within 24 hours', 'Within 48 hours'],
    correct:2},

  p1q4: {kind:'multi', scope:'solo', title:'Chemical Spill - Player 1',
    prompt:'You are assisting Aditi, while your partner has completed the authorized floor cleanup. The team must now make sure the incident is handled properly. Discuss with your partner. Which actions should be included in your response plan? (Select all that apply)',
    options:[
      'Ensure Aditi receives appropriate emergency assistance and medical evaluation.',
      'Arrange proper hazardous waste disposal for contaminated cleanup materials.',
      'Report the incident through the required university reporting system (OARS).',
      'Reopen the lab bench and resume experimental work once visible liquid is absorbed and Aditi confirms her arm no longer stings.'],
    correct:[0, 1, 2]},

  // ---------- Player 2 ----------
  p2q1: {kind:'single', scope:'solo', title:'Chemical Spill - Player 2',
    preface:'Discuss each question with your partner! Work together to answer the questions below on each of your screens.',
    prompt:'You can see the spill on the floor. Another student is about to walk into the area, but you cannot see whether Aditi was exposed. What should you do first?',
    options:[
      'Immediately use the spill kit to clean the floor and pour water onto the spill to make it easier to clean.',
      'Walk toward Aditi to check whether she needs help, and ask others come to assist.',
      'Stop the student from entering, set up warning, and notify the supervisor so the spill can be assessed before clean up.',
      'Leave the lab without informing anyone.'],
    correct:2},

  p2q2: {kind:'multi', scope:'solo', title:'Chemical Spill - Player 2',
    prompt:'Aditi is receiving assistance at the safety shower, and others have been warned to stay away. Player 1 hands you the spill kit. Which conditions must be met before you begin cleaning the NaOH puddle on the floor? (Select all that apply)',
    options:[
      'As soon as the spill kit is available',
      'When the chemical has been identified and confirmed safe for cleanup',
      'You are trained and properly equipped with all necessary PPE',
      'When Aditi finishes using safety equipment (shower)',
      'When the liquid begins to evaporate'],
    correct:[1, 2]},

  p2q3: {kind:'multi', scope:'solo', title:'Chemical Spill - Player 2',
    prompt:'The lab supervisor confirms that the spill is suitable for trained personnel to clean. The team must also arrange proper hazardous waste disposal and report the incident. How should you clean the spill using what is in the spill kit?',
    options:[
      'Wear the SDS-recommended PPE (tightly fitting splash goggles and nitrile gloves).',
      'Use a regular mop and rinse it in the sink afterward.',
      'Cover the spill with paper towels and throw them into a trash.',
      'Place contaminated materials in the designated hazardous waste container.',
      'Add another chemical to neutralize the spill before checking its compatibility.',
      'Use compatible absorbent pads to collect the spill.'],
    correct:[0, 3, 5]},

  p2q4: {kind:'multi', scope:'solo', title:'Chemical Spill - Player 2',
    prompt:'Your partner is assisting Aditi, while you have completed the authorized floor cleanup. The team must now make sure the incident is handled properly. Discuss with your partner. Which actions should be included in your response plan? (Select all that apply)',
    options:[
      'Ensure Aditi receives appropriate emergency assistance and medical evaluation.',
      'Arrange proper hazardous waste disposal for contaminated cleanup materials.',
      'Report the incident through the required university reporting system (OARS).',
      'Reopen the spill area once Aditi feels good and the spill is cleaned up.'],
    correct:[0, 1, 2]},

  // Typed answer: "arm", "sleeve" or "arm and sleeve" are all correct
  p2q5: {kind:'text', scope:'solo', title:'Chemical Spill - Player 2',
    prompt:'You\u2019re calling EH&S to report the spill\u2014 where did the chemical splash on Aditi\u2019s body?',
    accept:/\b(fore)?arms?\b|\bsleeves?\b/i,
    answerHint:'Her forearm and lab coat sleeve.'},

  // ---------- After the last step: reflection (both players), then the resources ----------
  r1: {kind:'accessibility-map', scope:'shared', long:true, title:'Find Accessibility Barriers', lead:'Turn and talk:',
    prompt:'Place two dots on the lab map where you notice an accessibility barrier. For each dot, describe the issue and how it could affect someone using the lab.'},

  r2: {kind:'text', scope:'shared', long:true, title:'Chemical Spill Accessibility Reflection', lead:'Turn and talk:',
    prompt:'Would you know what to do if a chemical was spilled on a student in a wheelchair? If a chemical was spilled on a prosthetic? It is okay if you do not know the answer. Feel free to do some research to give your best answer.'},

  // The poster image is assets/spill_response_poster.png; alt is its text for screen readers
  'i-done': {kind:'info', scope:'shared', title:'Great job!',
    links:[
      {text:'UW Managing Laboratory Chemicals training', href:'https://research.washington.edu/research/required-training/managing-laboratory-chemicals/'},
      {text:'UW EH&S online training: eyewashes and safety showers', href:'https://www.ehs.washington.edu/training/eyewashes-and-safety-showers-training-online'},
      {text:'UW EH&S incident reporting', href:'https://www.ehs.washington.edu/workplace/incident-reporting'},
      {text:'UW EH&S spill response poster', href:'https://www.ehs.washington.edu/resource/spill-response-poster-884'}],
    image:{src:'assets/spill_response_poster.png',
      alt:'UW Environmental Health and Safety spill response poster. Call 911 for any life threatening emergency. S.W.I.M. for all spills: Stop the spill and cover it with absorbent material; Warn others; Isolate the spill and secure the area; Minimize your exposure by wearing PPE. For chemical spills: if exposed, use the eye wash or safety shower for 15 minutes; for large spills pull the fire alarm and evacuate; for small spills, trained personnel familiar with the chemical use the lab spill kit and wear PPE. EH&S spill assistance is available 24/7: 206.543.0467 during business hours, 206.685.8973 after hours. Radiological and biohazardous spill steps are also listed. Report all spills within 24 hours to EH&S.'}},
};

// Where each question appears. The key is the drill step (or stage of the spill response) that was just finished ('start' = before step 1).
//   P1      Player 1's questions
//   P2      Player 2's questions
//   both    shown to both players
//   next    (optional) another gate that opens straight after this one, before the drill carries on
// While one player has a question, the other waits and is asked to talk it over with them.
// Playing alone, you get P1's, then P2's, then the "both" ones.
// Each question comes right BEFORE the action it is about, so it sits at the gate of the action before it.
// The step ids are the ones in STEPS (data.js): ppe, get, give, respond, report, evac. The 'respond' step has stages of its own,
// named after the stage just finished: after:aditi, after:shower, after:rinse, after:secure, after:fetch, after:kit, after:sds,
// after:clean, and after:respond (both tracks done). See drill.js.
const QUIZ_GATES = {
  // Before step 1. The joint questions alternate between the two players' screens: Player 1, Player 2, then both read the scenario.
  'start':          {both:['i-spills'],     next:'start:j1'},
  'start:j1':       {P1:['j1'],             next:'start:j2'},
  'start:j2':       {P2:['j2'],             next:'start:scenario'},
  'start:scenario': {both:['i-scenario']},

  // Then: PPE, fetch the NaOH, give it to Maya. She spills it: the ALERT appears, the puddle forms on the map, and THEN
  // "What should happen next?" (j3, Player 1's screen) is asked, followed by each player's first question.
  'after:give':    {P1:['j3'], next:'after:give:q'},
  'after:give:q':  {P1:['p1q1'], P2:['p2q1']},          // what to do first -> P1 helps Aditi to the shower, P2 secures the area
  'after:secure':  {P1:['p1q2']},                       // PPE + the spill kit -> P1 finds the kit and passes it to P2
  'after:kit':     {P2:['p2q2']},                       // conditions before cleaning -> P2 checks the SDS
  'after:sds':     {P2:['p2q3']},                       // how to clean -> P2 cleans up with the kit
  'after:respond': {P2:['p2q4'], next:'report:q'},               // response plan (Player 2 only)
  'report:q':      {P1:['p1q3'], P2:['p2q5']},          // when to report, and what to say -> both report
  'after:evac':    {both:['r1', 'r2', 'i-done']},
};
