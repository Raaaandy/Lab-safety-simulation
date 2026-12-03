// scene.js: the Phaser scene that ties everything together.
// create() builds the room and the player(s); update() runs every frame.
// The scene's other abilities come from render.js, drill.js, rules.js, awareness.js and net.js (added at the bottom).

// Radius of the player and partner dots on the map, in pixels
const DOT_R = 16;

class Lab extends Phaser.Scene{
  constructor(){ super('lab'); }

  get step(){ return STEPS[this.s.step]; }

  create(){
    this.player = null; this.partner = null; this.alarm = null;

    // Who am I? Single-player is always Player 1. In two-player mode the guest (Player 2)
    // only draws what the host sends, while the host is connected (see net.js).
    this.me = NET.on ? NET.role : 1;
    this.other = 3 - this.me;
    this.guest = NET.on && NET.role === 2 && peerOnline();
    this._online = peerOnline();
    this.shownStep = null; this.spillShown = false; this.endShown = false; this.shareKey = null;
    // Safety-question dialog (quiz.js): which card is showing, and which questions this laptop has finished
    this.quizShown = null; this.quizState = null; this.quizDone = new Set(); this.quizHealthText = null;
    $('quiz').hidden = true;
    if(this.guest) NET.staleRun = NET.lastRun;   // ignore snapshots from before this restart

    // Game state. Everything that changes during a drill lives here.
    // A / B: progress on the two tracks of the spill response (see drill.js). aditi: where Aditi is. ps: what each player has on or is carrying.
    // health: the team's shared health, kept in both entries so either player number reads the same value
    // (violations cost 10, wrong quiz answers cost 5, and both players always lose it together). gate: the open question gate, or null.
    this.s = {run:Math.random(), step:0, spill:false, spillContact:{}, health:{1:100, 2:100}, gate:null, dead:null,
              A:0, B:0, started:false, introSaid:false, aditi:{x:ADITI_HOME.x, y:ADITI_HOME.y}, maya:{x:MAYA.x, y:MAYA.y},
              timerFor:null, gateTimer:null, gateQ:[], mistakes:[],   // mistakes: every rule broken / wrong answer, for the report (report.js)
              kitTimer:null, kitStarted:false, kitFailed:false, kitWarned:false,   // the spill kit's own 10 s timer (drill.js, rules.js)
              flags:{}, violations:[], timer:null, t0:this.time.now, runT:0, done:false};
    const fresh = () => ({backpackStored:false, ppe:false, carry:false, kit:false, rep:false, out:false});
    this.ps = {1:fresh(), 2:fresh()};
    this.spillOn = false; this.spillTween = null;   // render.js: the puddle forms (grows) the first time it is drawn
    this.ranSent = {};

    // Drawing layers
    this.mapG = this.add.graphics();
    this.labels = [];
    this.drawMap();
    this.spillG = this.add.graphics();
    this.ring = this.add.graphics();

    // Walls and equipment are solid
    this.solids = this.physics.add.staticGroup();
    const addSolid = (x,y,w,h) => this.solids.add(this.add.rectangle(x+w/2, y+h/2, w, h).setVisible(false));
    WALLS.forEach(w => addSolid(...w));
    OBJ.filter(o => o.solid !== false).forEach(o => addSolid(o.x, o.y, o.w, o.h));

    const font = 'Atkinson Hyperlegible, sans-serif';
    const tag = (text, bg) => this.add.text(0, -28, text, {fontFamily:font, fontSize:'13px', fontStyle:'bold',
      color:'#fff', backgroundColor:bg, padding:{x:4,y:1}}).setOrigin(.5,1).setDepth(8);

    // Maya and Aditi: two characters (not players). Drawn before the players so the players stay on top.
    const npc = (name, color, tagColor) => ({
      body: this.add.circle(0, 0, DOT_R, color).setStrokeStyle(3, hex('--paper')),
      tag: this.add.text(0, 0, name, {fontFamily:font, fontSize:'13px', fontStyle:'bold',
             color:'#fff', backgroundColor:tagColor, padding:{x:4,y:1}}).setOrigin(.5,1).setDepth(8)});
    this.npcMaya = npc('Maya', 0x8E44AD, '#5B2C6F');
    this.npcAditi = npc('Aditi', 0x16A085, '#0B5345');

    // The partner (two-player only): an orange circle, drawn only. Its position comes from the network.
    const q0 = STARTS[this.other];
    this.partner = this.add.container(q0.x, q0.y).setVisible(false);
    this.qBody  = this.add.circle(0, 0, DOT_R, hex('--partner')).setStrokeStyle(3, hex('--paper'));
    this.qNose  = this.add.triangle(0, -DOT_R-6, -7, 5, 7, 5, 0, -5, hex('--partner'));
    this.qCarry = this.add.rectangle(DOT_R-1, DOT_R-4, 10, 13, hex('--red')).setVisible(false);
    this.partner.add([this.qBody, this.qNose, this.qCarry]);
    this.qTag = tag('P' + this.other, '#9A4A05').setVisible(false);   // name tags are separate so they don't rotate

    // The player: a blue circle with a direction marker and a carried-item square
    const p0 = STARTS[this.me];
    this.player = this.add.container(p0.x, p0.y);
    this.pBody  = this.add.circle(0, 0, DOT_R, hex('--blue')).setStrokeStyle(3, hex('--paper'));
    this.pNose  = this.add.triangle(0, -DOT_R-6, -7, 5, 7, 5, 0, -5, hex('--blue'));
    this.pCarry = this.add.rectangle(DOT_R-1, DOT_R-4, 10, 13, hex('--red')).setVisible(false);
    this.player.add([this.pBody, this.pNose, this.pCarry]);
    this.pTag = tag('P' + this.me + ' (you)', '#1F5FA8').setVisible(NET.on);
    this.physics.add.existing(this.player);
    this.player.body.setCircle(12, -12, -12).setCollideWorldBounds(true);   // collision a bit smaller than the dot, so doorways stay easy
    this.physics.world.setBounds(4, 4, W - 8, H - 8);
    this.physics.add.collider(this.player, this.solids);

    // Interact prompt: an outlined speech bubble above the player, with E centered inside.
    this.promptBubble = this.add.graphics().setDepth(10).setVisible(false);
    this.prompt = this.add.text(0, 0, 'E', {fontFamily:font, fontSize:'32px', fontStyle:'bold',
      color:'#000'}).setOrigin(.5).setDepth(11).setVisible(false);
    this.flash = this.add.rectangle(W/2, H/2, W, H, hex('--red'), 0).setDepth(9);

    // Keyboard
    this.keys = this.input.keyboard.addKeys('W,A,S,D,SHIFT,E,Q,SPACE');
    this.keys.E.on('down', () => this.act());
    this.keys.SPACE.on('down', event => {
      if(!$('quiz').hidden || event.ctrlKey || event.altKey || event.metaKey) return;
      if(document.activeElement.matches('input[type="checkbox"]')) return;
      this.act();
      event.preventDefault();
    });
    this.keys.Q.on('down', () => this.describe());
    // Touch / mouse: press and hold to walk toward that spot
    this.pointerTarget = null;
    this.input.on('pointerdown', p => this.pointerTarget = {x:p.worldX, y:p.worldY});
    this.input.on('pointermove', p => { if(p.isDown) this.pointerTarget = {x:p.worldX, y:p.worldY}; });
    this.input.on('pointerup', () => this.pointerTarget = null);

    $('log').innerHTML = ''; resetInfo();
    eventHistory.length = 0; quizAnswers.length = 0;   // report.js: a new drill starts a new report
    if(!NET.on){
      log('You are at the entrance of B035, top left of the map, next to the cubbies. Use WASD to move, E to interact, and Q to describe nearby objects. Arrow keys navigate the page.');
    } else {
      log(`Two-player mode. You are ${pname(this.me)}, the blue circle, at the entrance next to the cubbies, top left of the map. ` +
          (peerOnline() ? 'Your partner is the orange circle.' : 'Waiting for your partner to join; you can start on your own.'));
    }
    if(this.guest) this.stepFx(); else if(!this.startGate('start')) this.enterStep();   // questions before step 1
    this.refreshHUD();
  }

  update(time, delta){
    if(this.updateNet()) return;    // net.js: partner, messages, host snapshot (does nothing in single-player)
    this.pTag.setPosition(this.player.x, this.player.y - DOT_R - 12);
    this.updateNpcs();              // scene.js: Maya and Aditi
    if(!this.guest) this.walkNpcs(delta / 1000);   // drill.js: during the fire alarm they walk to the nearest exit
    this.syncQuiz();                // quiz.js: open / close the question dialog for the current gate
    if(this.s.dead){ this.player.body.setVelocity(0); return; }   // health reached 0: frozen until Restart
    if(this.s.done) return;
    if(this.s.gate){ this.player.body.setVelocity(0); return; }   // the drill is paused while questions are open
    const dt = delta / 1000;
    const running = this.movePlayer();
    if(!this.step) return;

    this.checkRunning(dt, running);  // rules.js
    if(!this.guest){                 // the host (or single player) runs the drill
      this.checkRules();             // rules.js
      this.updateResponse(dt);       // drill.js: Aditi walks to the shower
      this.updateTimer(dt);          // rules.js
      if(this.checkEvacuation()) return;  // rules.js
    }
    this.warnTimer();               // rules.js
    this.showTimer();               // render.js
    this.updateProximity();         // awareness.js
    this.updateNavigator();         // render.js
    this.drawTargetRing(time);      // render.js
  }

  // Draw Maya and Aditi where the drill says they are (their positions are shared with the guest in two-player mode).
  // Once a character has walked out through an exit during the fire alarm, they disappear.
  updateNpcs(){
    const a = this.s.aditi, m = this.s.maya;
    this.npcMaya.body.setPosition(m.x, m.y).setVisible(!m.out);
    this.npcMaya.tag.setPosition(m.x, m.y - DOT_R - 4).setVisible(!m.out);
    this.npcAditi.body.setPosition(a.x, a.y).setVisible(!a.out);
    this.npcAditi.tag.setPosition(a.x, a.y - DOT_R - 4).setVisible(!a.out);
  }

  // Keyboard or touch movement. Returns true while the player is running.
  movePlayer(){
    const k = this.keys, p = this.player;
    let vx = (k.A.isDown ? -1 : 0) + (k.D.isDown ? 1 : 0);
    let vy = (k.W.isDown ? -1 : 0) + (k.S.isDown ? 1 : 0);
    if(!vx && !vy && this.pointerTarget){
      const dx = this.pointerTarget.x - p.x, dy = this.pointerTarget.y - p.y;
      if(Math.hypot(dx, dy) > 6){ vx = dx; vy = dy; }
    }
    if(this.ps[this.me].out){ vx = vy = 0; }      // already out of the building during the evacuation
    const len = Math.hypot(vx, vy), running = k.SHIFT.isDown && len > 0, speed = running ? 260 : 140;
    if(len){ p.body.setVelocity(vx/len*speed, vy/len*speed); p.rotation = Math.atan2(vx, -vy); }
    else p.body.setVelocity(0);
    return running;
  }

  setMapZoom(zoom){
    const camera = this.cameras.main;
    const nextZoom = Math.max(1, Math.min(3, zoom));
    camera.setZoom(nextZoom);
    if(nextZoom === 1){
      camera.stopFollow();
      camera.setScroll(0, 0);
    } else {
      camera.startFollow(this.player, false, 1, 1);
    }
    this.updateEndScreenScale();
    $('btnZoomReset').textContent = `${Math.round(nextZoom * 100)}%`;
  }
}

// Give the scene the methods defined in the other files
Object.assign(Lab.prototype, RenderMethods, DrillMethods, RuleMethods, AwarenessMethods, NetMethods, QuizMethods, ReportMethods);
