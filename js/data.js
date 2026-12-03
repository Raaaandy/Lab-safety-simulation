// data.js: the room and the drill script.
// To change the room or the drill, you usually only need to edit this file.
// Coordinates are pixels on the traced floor plan (BNS_035_Floor_Plan.pdf); 1 px is about 1.8 cm.
// Rectangles are [x, y, width, height]; x grows to the right, y grows downward.
// Everything below is in the ORIGINAL portrait orientation of the PDF. The bottom of this file
// rotates it to landscape for the screen, so keep tracing new rooms the same way as the PDF.

// Size of the traced plan in its original (portrait) orientation
const PLAN_W = 770, PLAN_H = 1120, M_PER_PX = 0.018;
const WALLS = [
  [22,22,68,4],[155,22,440,4],[650,22,94,4],             // top (door gaps at 90–155, 595–650)
  [22,22,4,82],[22,102,68,4],[86,102,4,395],[22,495,68,4],[22,495,4,392],[22,885,77,4],[95,885,4,217], // left
  [95,1099,515,4],[680,1035,64,68],                        // bottom (door gap 610–680)
  [740,22,4,118],[740,190,4,795]                           // right (door gaps 140–190, 985–1035)
];
const EXITS = [
  {x:122,y:14},{x:622,y:14},{x:754,y:165},{x:754,y:1010},{x:645,y:1110}
];
// kind controls colour + whether it is solid
// alt: alt text
// note: what is shown on the screen
const OBJ = [
  {id:'hood',label:'Fume Hoods',x:254,y:26,w:99,h:52,kind:'hood', alt:'Empty white fume hood with the window partly open.', pic:'assets/fume_hood.jpeg', note:'Work with volatile or toxic chemicals here, sash lowered to the marked height.'},
  {id:'pdpump',label:'PD Pump',x:416,y:26,w:90,h:46,kind:'equip',note:'Positive displacement pump. Never run against a closed outlet valve.'},
  {id:'benchT',label:'Bench',x:520,y:26,w:75,h:52,kind:'bench',note:'Open bench. No volatile solvent dispensing here.'},
  {id:'pigmats',label:'Pig Mats',x:530,y:80,w:55,h:18,kind:'cab',note:'Pig mats are stored between the cubbies and the positive displacement pump for absorbing liquid spills.'},
  {id:'cubbyA',label:'Cubbies',x:650,y:26,w:60,h:55,kind:'cubby', note:'Store your backpack here before collecting PPE at the Blue Cabinet.'},
  {id:'cubbyB',label:'Cubbies',x:680,y:85,w:60,h:58,kind:'cubby', note:'Store your backpack here before collecting PPE at the Blue Cabinet.'},
  {id:'flamTop',label:'',x:185,y:145,w:92,h:20,kind:'equip',note:'Storage shelf.'},
  {id:'flam',label:'Flammables',x:191,y:168,w:42,h:98,kind:'flam', note:'Flammables cabinet. Keep doors closed; return containers right after use.'},
  // Separate acid and base cabinets beside the fume hoods.
  {id:'acid',label:'Acid',x:200,y:26,w:52,h:52,kind:'corr',note:'Acid cabinet beside the separate Base cabinet.'},
  {id:'corr',label:'Base',x:146,y:27,w:52,h:52,kind:'corr', alt:'Bottle of NaOH with chemical information on the bottle.', pic:'assets/naoh.jpeg', note:'Base cabinet, next to the fume hoods. Bases such as sodium hydroxide (NaOH) are stored here, away from the flammables. Keep doors closed; return containers right after use.'},
  {id:'freezer',label:'-80° Freezer',x:234,y:168,w:42,h:98,kind:'cold',note:'Ultra-low freezer. Wear cryo gloves; frostbite risk on contact.'},
  {id:'flamBot',label:'',x:185,y:270,w:92,h:20,kind:'equip',note:'Storage shelf.'},
  {id:'fluid',label:'Fluid Friction',x:402,y:232,w:25,h:124,kind:'equip',note:'Fluid friction rig. Check fittings for leaks before running.'},
  {id:'tote',label:'Tank',x:364,y:356,w:62,h:40,kind:'equip',note:'Water tote. Wipe up drips; wet floors are a slip hazard.'},
  {id:'centri',label:'Centrifugal Pump',x:343,y:405,w:64,h:135,kind:'equip',note:'Centrifugal pump. Keep guards on and loose clothing away from the shaft.'},
  {id:'spillkit',label:'Spill Kit',x:345,y:540,w:59,h:60,kind:'cab',mapVisible:false,solid:false, alt:'Yellow spill kit bag with aqua gloves and gray mats.', pic:'assets/spill_kit.jpeg',note:'Spill kit beside the drain trough.'},
  {id:'benchL1',label:'Bench',x:204,y:357,w:54,h:100,kind:'bench',note:'Open bench. No volatile solvent dispensing here.'},
  {id:'benchL2',label:'Bench',x:207,y:510,w:48,h:98,kind:'bench',note:'Open bench. No volatile solvent dispensing here.'},
  {id:'osm',label:'OSM/4000',x:88,y:385,w:37,h:112,kind:'equip',note:'OSM/4000 unit.'},
  {id:'benchW',label:'Bench',x:42,y:498,w:55,h:100,kind:'bench',note:'Open bench. No volatile solvent dispensing here.'},
  {id:'gc',label:'GC Bench',x:42,y:600,w:55,h:135,kind:'bench',note:'Gas chromatograph. Compressed gas lines; check cylinders are chained.'},
  {id:'bump',label:'Bumpout',x:26,y:499,w:16,h:261,kind:'equip',note:'Wall bump-out.'},
  {id:'sink',label:'Sink',x:26,y:760,w:50,h:97,kind:'wash',note:'Sink. Wash your hands before leaving the lab.'},
  {id:'eyewash',label:'Eye Wash +\nSafety Shower',x:681,y:806,w:54,h:118,kind:'wash', alt: 'Silver metal safety shower with a hoop and cord to pull to turn on. Silver metal eyewash below and to the right of the shower.', pic:'assets/eyewash.jpeg',note:'Eye wash and safety shower. Flush eyes for at least 15 minutes after a splash. Note, height of both shower and eyewash not adjustable.'},
  {id:'dvi',label:'DVI/3000',x:298,y:773,w:66,h:37,kind:'equip',note:'DVI/3000 unit.'},
  {id:'coldisp',label:'Column Display',x:311,y:811,w:54,h:101,kind:'equip',note:'Distillation column display.'},
  {id:'piping',label:'Piping',x:365,y:844,w:98,h:14,kind:'equip',note:'Overhead piping run. Mind your head and step.'},
  {id:'tableW',label:'Table',x:207,y:670,w:40,h:82,kind:'table', alt:'Black lab table with lab equipment on top of the table. Two barstools by table.', pic:'assets/lab_table.jpeg', note:'Work table. Height is not adjustable.'},
  {id:'steam',label:'Steam Bench',x:99,y:1052,w:102,h:47,kind:'hot',note:'Steam bench. Hot surfaces and an ignition source; keep solvents away.'},
  {id:'computer',label:'Computer',x:200,y:1053,w:90,h:47,kind:'computer',note:'Lab computer and phone: look up Safety Data Sheets (SDS) and report incidents here.'},
  {id:'column',label:'Batch',x:291,y:1057,w:43,h:42,kind:'equip',note:'Batch station.'},
  {id:'hx',label:'Heat Exchange',x:334,y:1047,w:100,h:52,kind:'hot',note:'Heat exchanger. Hot lines; do not touch without heat-resistant gloves.'},
  {id:'blue',label:'Blue Cabinet',x:645,y:716,w:94,h:35,kind:'cab', alt:'Diagram of common lab PPE: goggles, face shield, medical cap, surgical and N95 masks, shoes and leg cover, alcohol gel and spray, disposable gloves.', pic:'assets/ppe.jpeg', note:'Put on goggles, a lab coat and nitrile gloves here after storing your backpack.'},
  {id:'benchR1',label:'Bench',x:508,y:247,w:55,h:100,kind:'bench',note:'Open bench. No volatile solvent dispensing here.'},
  {id:'benchR2',label:'Bench',x:508,y:392,w:55,h:100,kind:'bench',note:'Open bench. No volatile solvent dispensing here.'},
  {id:'rap',label:'RAP/4000',x:704,y:292,w:36,h:94,kind:'equip',note:'RAP/4000 unit.'},
  {id:'di',label:'DI',x:713,y:445,w:27,h:30,kind:'wash',note:'Deionised water tap.'},
  {id:'abs',label:'ABS/2000',x:712,y:552,w:28,h:62,kind:'equip',note:'ABS/2000 unit.'},
  {id:'colE1',label:'',x:712,y:200,w:28,h:36,kind:'equip',note:'Structural column.'},
  {id:'tableE',label:'Table',x:585,y:846,w:40,h:98,kind:'table', alt:'Black lab table with lab equipment on top of the table. Two barstools by table.', pic:'assets/lab_table.jpeg', note:'Work table. Height is not adjustable.'},
];

// Centers and shared radius of the utility boxes.
const UTILS = [[502,266],[567,265],[190,426],[575,467],[566,316],[83,510],[489,469],[499,315],[187,539],[195,1040],[188,383],[189,688]];
const UTILITY_RADIUS = 8;
const FIRST_AID = {x:940,y:40,size:32,box:44};
const KIT_MARKER = {label:'Spill Kit',x:345,y:540,w:59,h:60};
const TROUGH = {label:'Drain Trough',x:428,y:46,w:20,h:1052};
// const SPILL = {x:290,y:478,r:24};
const SPILL = {x:290,y:478,r:24, label:'NaOH spill', pic:'assets/chemical_spill.jpeg',
  alt:'Broken glass surrounded by a spilled chemical, with a graduated cylinder in the background.', note:'Concentrated sodium hydroxide (NaOH) spill. Corrosive: it burns skin and eyes. Do not walk through it. Clean it up only with PPE, once the chemical is confirmed safe to clean.'};

// The scenario from the ChemE Lab Simulation Google Form: Maya spills concentrated NaOH, and some splashes onto
// Aditi's forearm and sleeve. Maya and Aditi are characters drawn on the map. They are NEW markers on open floor;
// nothing in the floor plan was moved. Same portrait coordinates as everything else (turned to landscape below).
const MAYA = {x:268, y:556};
const ADITI_HOME = {x:240, y:483};    // Aditi starts west of the spill spot, in the gap between the left benches
const ADITI_SHOWER = {x:665, y:830};  // where Aditi stands to rinse: beside the existing eye wash + safety shower
const ADITI_WALK_SECS = 8;            // Aditi walks to the shower in this many seconds (the player has SHOWER_SECS)
const SHOWER_SECS = 10;               // seconds to get to the safety shower with Aditi before it counts as a violation
const KIT_SECS = 10;                  // seconds to get the spill kit once the kit stage starts (runs alongside the rinse), then it counts as a violation
const RINSE_SECS = 15;                // the rinse. Really 15 minutes; sped up so it fits in a drill
const NPC_EVAC_SPEED = 100;           // pixels per second: how fast Maya and Aditi walk to the nearest exit when the fire alarm sounds

// The drill, in order. Each step needs:
//   id       a short name, used in drill.js (act) and rules.js
//   text     the instruction shown on the task card and read aloud
//   teamText (optional) the wording used instead when two players are connected (see TWO-PLAYER.md)
//   target   object ids from OBJ (or 'spill' / 'exit') that the guide ring points to
//   urgent   (optional) shows the task card in red
//   timer    (optional) seconds allowed before it counts as a violation
// The 'respond' step is special: its wording is in RESPOND (bottom of this file), its stages and timers are in drill.js.
const STEPS = [
  {id:'ppe',   text:'Store your backpack at the cubbies by the entrance.',
               teamText:'Both players: store your backpack at the cubbies by the entrance.', target:['cubbyA','cubbyB']},
  {id:'get',   text:'Collect the bottle of NaOH from the Base cabinet, next to the fume hoods.',
               teamText:'One of you: collect the bottle of NaOH from the Base cabinet, next to the fume hoods.', target:['corr']},
  {id:'give',  text:'Take the NaOH to Maya, who is working near the middle of the lab.',
               teamText:'The player carrying the NaOH: take it to Maya near the middle of the lab.', target:['maya']},
  // The spill response. One step with two tracks that can run at the same time (stages and wording: RESPOND below, logic: drill.js):
  //   Track A, Aditi:  aditi -> shower -> rinse                              Player 1 in two-player mode
  //   Track B, spill:  secure -> kit -> (handoff) -> sds -> clean            Player 2 in two-player mode
  // Alone, you do track A first; track B unlocks once Aditi is rinsing (the rinse keeps running while you work).
  {id:'respond', text:'NaOH spill! Maya spilled concentrated sodium hydroxide and some splashed onto Aditi’s forearm and sleeve.',
               target:['aditi','eyewash','spillkit','spill'], urgent:true},
  {id:'report', text:'Report the spill: use the computer and phone beside the Steam Bench to call EH&S and file the OARS report.',
               teamText:'Both players go to the computer and phone beside the Steam Bench. Player 1: file the OARS report. Player 2: call EH&S.', target:['computer']},
  {id:'evac',  text:'Fire alarm. Leave by the nearest exit, don’t stop for belongings. Maya and Aditi are heading out too.',
               teamText:'Fire alarm. Both of you leave by the nearest exit; don’t stop for belongings. Maya and Aditi are heading out too.', target:['exit'], urgent:true, timer:25},
];

// Where the player starts: by the cubbies at the entrance (original orientation)
const START = {x:625, y:72};
// In two-player mode, Player 2 starts a little further into the entrance
const START2 = {x:665, y:112};

// ---------- Rotate the plan to landscape ----------
// The PDF is portrait (taller than wide). Screens are landscape, so the plan is turned
// 90° counter-clockwise: the PDF's top edge becomes the left edge of the screen.
// Set LANDSCAPE = false to show the plan exactly as in the PDF.
const LANDSCAPE = true;
const W = LANDSCAPE ? PLAN_H : PLAN_W;   // screen width of the map
const H = LANDSCAPE ? PLAN_W : PLAN_H;   // screen height of the map

if(LANDSCAPE){
  const turnPoint = p => { const x = p.x; p.x = p.y; p.y = PLAN_W - x; };
  const turnRect  = r => { const {x, y, w, h} = r; Object.assign(r, {x:y, y:PLAN_W - x - w, w:h, h:w}); };
  WALLS.forEach(a => { const r = {x:a[0], y:a[1], w:a[2], h:a[3]}; turnRect(r); a.splice(0, 4, r.x, r.y, r.w, r.h); });
  OBJ.forEach(turnRect);
  turnRect(KIT_MARKER);
  turnRect(TROUGH);
  UTILS.forEach(a => { const p = {x:a[0], y:a[1]}; turnPoint(p); a[0] = p.x; a[1] = p.y; });
  [SPILL, START, START2, MAYA, ADITI_HOME, ADITI_SHOWER, ...EXITS].forEach(turnPoint);
}

// Name each exit by the screen edge it is on (top of the screen = north), e.g. "west door (upper)"
EXITS.forEach(e => {
  e.side = e.x < 40 ? 'west' : e.x > W - 40 ? 'east' : e.y < 40 ? 'north' : 'south';
});
EXITS.forEach(e => {
  const same = EXITS.filter(o => o.side === e.side);
  let part = '';
  if(same.length > 1){
    const vertical = e.side === 'west' || e.side === 'east';
    const first = same.slice().sort((a,b) => vertical ? a.y - b.y : a.x - b.x)[0] === e;
    part = vertical ? (first ? ' (upper)' : ' (lower)') : (first ? ' (left)' : ' (right)');
  }
  e.name = `${e.side} door${part}`;
});

// Start point for each player number (single-player is always Player 1)
const STARTS = {1:START, 2:START2};

// How fast Aditi walks so that she reaches the shower in ADITI_WALK_SECS (distances survive the rotation)
const ADITI_SPEED = Math.hypot(ADITI_SHOWER.x - ADITI_HOME.x, ADITI_SHOWER.y - ADITI_HOME.y) / ADITI_WALK_SECS;

// Wording for the spill response (step 'respond'). Each stage has `solo` text (playing alone) and `team` text (two players).
// Stages of track A (Aditi): aditi, shower, rinse.
// Stages of track B (spill): secure, kit, handoff, sds, clean. kit2 / waitkit / receive are what Player 2 is told while Player 1 does the kit part.
const RESPOND = {
  intro:'Maya was carrying the concentrated sodium hydroxide (NaOH) and accidentally spilled it. Some of the corrosive base splashed onto Aditi’s forearm and lab coat sleeve, and a puddle is forming on the floor. Aditi can still talk and help.',
  aditi:{solo:'Aditi has NaOH on her forearm and sleeve. Go to Aditi, on the west side of the spill, and press E to help her to the safety shower.',
         team:'Player 1: go to Aditi, on the west side of the spill, and press E to help her to the safety shower. Player 2: secure the area around the spill.'},
  shower:{solo:'Get to the eye wash and safety shower with Aditi within 10 seconds.',
          team:'Player 1: get to the eye wash and safety shower with Aditi within 10 seconds.'},
  rinse:{solo:'Aditi is rinsing under the safety shower. In real life she rinses for 15 minutes; here it is sped up.',
         team:'Player 1: stay with Aditi while she rinses under the safety shower. In real life it is 15 minutes; here it is sped up.'},
  secure:{solo:'Secure the area: stand near the spill, without stepping in it, and press E to set up a warning, keep others away and notify your supervisor.',
          team:'Player 2: secure the area: stand near the spill, without stepping in it, and press E to set up a warning, keep others away and notify your supervisor.'},
  kit:{solo:'Get to the spill kit beside the drain trough within 10 seconds, and press E. Don’t walk through the spill.',
       team:'Player 1: get to the spill kit beside the drain trough within 10 seconds, press E, then bring it to Player 2. Don’t walk through the spill.'},
  kit2:{team:'Player 1 is busy with Aditi, so get to the spill kit beside the drain trough yourself within 10 seconds, and press E. Don’t walk through the spill.'},
  waitkit:{team:'Player 1 is finishing with Aditi and has 10 seconds to get the spill kit and bring it to you. Wait for them.'},
  handoff:{team:'Player 1: bring the spill kit to Player 2 and press E when you are next to them.'},
  receive:{team:'Player 2: meet Player 1 and press E to take the spill kit.'},
  sds:{solo:'Before cleaning, look up the NaOH Safety Data Sheet (SDS) at the computer beside the Steam Bench and confirm with your supervisor that the spill is safe to clean.',
       team:'Player 2: before cleaning, look up the NaOH Safety Data Sheet (SDS) at the computer beside the Steam Bench and confirm with your supervisor that the spill is safe to clean.'},
  clean:{solo:'Clean up the NaOH spill with the kit, wearing the recommended PPE. Don’t walk through it.',
         team:'Player 2: clean up the NaOH spill with the kit, wearing the recommended PPE. Don’t walk through it.'}
};
