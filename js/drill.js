// drill.js: the drill steps. What happens when a step starts, and when a player presses E.
// The drill: store backpack and put on PPE -> get NaOH -> give it to Maya -> respond -> report -> evac.
// The 'respond' step is the NaOH spill from the Google Form. It holds two tracks that can run at the same time:
//   Track A (Aditi, s.A):  0 aditi -> 1 shower -> 2 rinse -> 3 done                                Player 1 in two-player mode
//   Track B (spill, s.B):  0 secure -> 1 kit -> 2 handoff -> 3 sds -> 4 clean -> 5 done            Player 2 in two-player mode
// Alone, you do track A first; track B unlocks once Aditi is rinsing, and the handoff stage is skipped.
// Two players: Player 1 fetches the kit once Aditi is rinsing and hands it to Player 2. If Player 1 is still busy
// with Aditi, Player 2 may fetch it.
// The safety questions (QUIZ_GATES in quiz-data.js) come right BEFORE the action they are about.
// In two-player mode only the host runs this logic; the guest's E presses arrive as act(2, position).
// These functions are added to the Lab scene (see scene.js), so `this` is the scene.

const DrillMethods = {

  // ---------- The spill response (step 'respond') ----------

  aPlayer(){ return this.team() ? 1 : this.me; },     // who does Aditi's track

  // What player pn should be doing right now: a key of RESPOND in data.js, or null if their part is done
  goal(pn){
    const s = this.s;
    if(this.team()){
      if(pn === 1){
        if(s.A === 0) return 'aditi';
        if(s.A === 1) return 'shower';
        if(s.B === 1) return 'kit';                  // Aditi is rinsing, so Player 1 is free to bring the kit
        if(s.B === 2) return 'handoff';
        return s.A === 2 ? 'rinse' : null;
      }
      if(s.B === 0) return 'secure';
      if(s.B === 1) return s.A < 2 ? 'kit2' : 'waitkit';
      if(s.B === 2) return 'receive';
      if(s.B === 3) return 'sds';
      if(s.B === 4) return 'clean';
      return null;
    }
    if(s.A < 2) return ['aditi', 'shower'][s.A];    // alone: Aditi first
    return ['secure', 'kit', null, 'sds', 'clean'][s.B] || (s.A === 2 ? 'rinse' : null);
  },

  // The instruction for player pn in the response phase
  respondText(pn){
    const g = this.goal(pn), team = this.team();
    if(!g) return team ? `Your part is done. Waiting for ${pname(3 - pn)} to finish.` : 'Everything here is handled.';
    const R = RESPOND[g];
    let t = (team ? R.team : R.solo) || R.team || R.solo;
    if(!team && !['aditi', 'shower', 'rinse'].includes(g) && this.s.A === 2) t += ' Aditi is still rinsing.';
    return t;
  },

  // The characters on the map, with what they say when you press E near them
  npcs(){
    const s = this.s, pre = this.step && ['ppe', 'get', 'give'].includes(this.step.id);
    const aditi = pre ? 'Aditi: I\u2019m in the middle of my experiment with Maya.'
                : s.A === 0 ? 'Aditi: The NaOH is on my forearm and sleeve and it\u2019s starting to sting! Help me to the safety shower.'
                : s.A === 1 ? 'Aditi: Let\u2019s get to the safety shower.'
                : s.A === 2 ? 'Aditi: The water is helping. I\u2019ll keep rinsing.'
                : 'Aditi: Thank you. I\u2019ll get checked out.';
    const maya = pre ? 'Maya: I need the NaOH for our experiment. Could you bring me a bottle?'
               : 'Maya: I\u2019m so sorry, I spilled the NaOH! Is Aditi okay?';
    return [{label:'Aditi', x:s.aditi.x, y:s.aditi.y, note:aditi, out:!!s.aditi.out}, {label:'Maya', x:s.maya.x, y:s.maya.y, note:maya, out:!!s.maya.out}].filter(n => !n.out);
  },
  nearNpc(pos, d=38){ return pos ? this.npcs().find(n => Math.hypot(pos.x - n.x, pos.y - n.y) <= d) : undefined; },
  nearAditi(pos, d=38){ return !!pos && Math.hypot(pos.x - this.s.aditi.x, pos.y - this.s.aditi.y) <= d; },
  nearMaya(pos, d=38){ return !!pos && Math.hypot(pos.x - this.s.maya.x, pos.y - this.s.maya.y) <= d; },

  // ---------- Fire alarm: Maya and Aditi walk to their nearest exit by themselves ----------

  // The alarm sounds (host / single player): each character picks the exit closest to where they are standing
  startNpcEvac(){
    [this.s.aditi, this.s.maya].forEach(n => {
      const e = EXITS.slice().sort((a, b) => Math.hypot(a.x - n.x, a.y - n.y) - Math.hypot(b.x - n.x, b.y - n.y))[0];
      n.exit = {x:e.x, y:e.y, name:e.name};
    });
  },

  // Every frame (host / single player). Keeps going after the drill ends, so they finish their walk.
  walkNpcs(dt){
    [['Aditi', this.s.aditi], ['Maya', this.s.maya]].forEach(([name, n]) => {
      if(!n.exit || n.out) return;
      const dx = n.exit.x - n.x, dy = n.exit.y - n.y, d = Math.hypot(dx, dy);
      if(d > 6){
        const stride = Math.min(d, NPC_EVAC_SPEED * dt);
        n.x += dx / d * stride; n.y += dy / d * stride;
        return;
      }
      n.out = true;
      say(`${name} is out through the ${n.exit.name}.`, 'good');
    });
  },

  // A stage of the response is done (host / single player). Say so, run any question gates, then carry on.
  // When both tracks are finished the drill moves on to the next step.
  trackDone(key, msg){
    const s = this.s;
    if(msg) say(msg, 'good');
    if(s.B !== 1) s.kitTimer = null;                    // the kit timer only runs while the kit is still to be fetched
    const queue = ['after:' + key];
    if(s.A >= 3 && s.B >= 5){ s.step++; queue.push('after:respond'); }
    s.gateQ = queue;
    if(this.nextGate()) return;                         // quiz.js
    // Which players need a new instruction? Most stages change what both players should do.
    const who = ['aditi', 'rinse'].includes(key) ? [1] : ['sds', 'clean'].includes(key) ? [2] : null;
    this.enterStep(this.team() ? who : null);
  },

  // Runs when the response phase starts or resumes (after questions): timers, and the instruction for each player
  enterSub(pns){
    const s = this.s;
    const key = s.A === 1 ? 'shower' : s.A === 2 ? 'rinse' : null;     // the timed stages, both on track A
    if(key){
      if(s.timerFor !== key){ s.timer = key === 'shower' ? SHOWER_SECS : RINSE_SECS; s.timerFor = key; s.timerFailed = false; s.warned = false; }
      else if(s.timer === null && s.gateTimer != null) s.timer = s.gateTimer;   // back from a question gate: carry on where we were
    } else if(s.timerFor){ s.timer = null; s.timerFor = null; }
    // The spill kit stage has its own 10-second timer (KIT_SECS). It runs at the same time as the rinse, so it is separate from s.timer.
    // It starts once, when the kit stage begins (after the question before it), and a question gate pauses it like every timer.
    if(s.B === 1){
      if(s.kitTimer == null && !s.kitStarted){ s.kitTimer = KIT_SECS; s.kitStarted = true; s.kitFailed = false; s.kitWarned = false; }
    } else if(s.kitTimer != null) s.kitTimer = null;
    if(!s.introSaid){ s.introSaid = true; say(RESPOND.intro, 'urgent'); }
    (pns || this.players()).forEach(pn => say(this.respondText(pn), 'urgent-task', pn));
    this.refreshHUD();
  },

  // Every frame (host / single player): Aditi walks to the shower, and the rinse starts when you arrive with her
  updateResponse(dt){
    const s = this.s;
    if(!this.step || this.step.id !== 'respond' || s.A !== 1) return;
    const a = s.aditi, dx = ADITI_SHOWER.x - a.x, dy = ADITI_SHOWER.y - a.y, d = Math.hypot(dx, dy);
    if(d > 2){
      const stride = Math.min(d, ADITI_SPEED * dt);
      a.x += dx / d * stride; a.y += dy / d * stride;
      return;
    }
    const q = this.posOf(this.aPlayer());
    if(q && this.nearObj(['eyewash'], 70, q)){
      s.A = 2;
      this.trackDone('shower', 'Aditi is under the safety shower. She has to rinse for at least 15 minutes (sped up to 15 seconds here).');
    }
  },

  // The rinse timer ran out (called from updateTimer in rules.js)
  finishRinse(){
    this.s.A = 3;
    this.trackDone('rinse', 'Aditi has finished rinsing. In real life that is at least 15 minutes, then she needs a medical evaluation.');
  },

  // E during the response phase. Returns true if it did (or refused) something, false to fall back to reading a note.
  actRespond(pn, pos){
    const s = this.s, team = this.team(), P = this.ps[pn], at = ids => this.nearObj(ids, 38, pos);
    const kitText = 'the spill kit: gloves, goggles, absorbent pads, a waste bag and a bucket.';

    // Aditi (track A)
    if(s.A === 0 && this.nearAditi(pos, 38)){
      if(team && pn !== 1){ say('Aditi needs Player 1\u2019s help. Your job is the area around the spill.', null, pn); return true; }
      s.A = 1;
      this.trackDone('aditi', 'Aditi is walking to the safety shower. Go with her, and be there within 10 seconds!');
      return true;
    }
    // Secure the area
    if(s.B === 0 && this.nearSpill(pos, 60)){
      if(team && pn !== 2){ say('Player 2 secures the area. Your job is Aditi and the safety shower.', null, pn); return true; }
      if(!team && s.A < 2){ say('Help Aditi first. She has NaOH on her skin and needs the safety shower.', null, pn); return true; }
      s.B = 1;
      this.trackDone('secure', 'Area secured: warning set up, other students kept away, and your supervisor has been notified.');
      return true;
    }
    // Find the spill kit
    if(s.B === 1 && at(['spillkit'])){
      if(team && pn === 1){
        if(s.A < 2){ say('Aditi needs you first. If you are busy, Player 2 can fetch the kit.', null, pn); return true; }
        P.kit = true; s.B = 2;
        this.trackDone('fetch', `Player 1 has ${kitText} Bring it to Player 2.`);
        return true;
      }
      if(team && s.A >= 2){ say('Player 1 is free now and will bring you the spill kit.', null, pn); return true; }
      if(!team && s.A < 2){ say('Help Aditi first. She has NaOH on her skin and needs the safety shower.', null, pn); return true; }
      P.kit = true; s.B = 3;
      this.trackDone('kit', `${team ? pname(pn) + ' has' : 'You have'} ${kitText}`);
      return true;
    }
    // Player 1 passes the kit to Player 2 (either of them presses E while standing together)
    if(team && s.B === 2){
      const q = this.posOf(3 - pn);
      if(q && Math.hypot(q.x - pos.x, q.y - pos.y) <= 70){
        this.ps[1].kit = false; this.ps[2].kit = true; s.B = 3;
        this.trackDone('kit', 'Player 1 passes the spill kit to Player 2.');
        return true;
      }
    }
    // Check the SDS (and the supervisor) before cleaning
    if(s.B === 3 && at(['computer'])){
      if(team && pn !== 2){ say('Player 2 checks the SDS before cleaning. Stay with Aditi.', null, pn); return true; }
      s.B = 4;
      this.trackDone('sds', 'SDS checked: NaOH burns skin and eyes and needs tightly fitting splash goggles and nitrile gloves. Your supervisor confirms trained personnel can clean the spill.');
      return true;
    }
    // Clean up
    if(s.B === 4 && this.nearSpill(pos, 34)){
      if(team && pn !== 2){ say('Player 2 cleans up the spill. Stay with Aditi.', null, pn); return true; }
      [1, 2].forEach(n => this.ps[n].kit = false);
      s.spill = false; s.B = 5;
      this.drawSpill();
      this.trackDone('clean', 'Splash goggles and nitrile gloves on. NaOH absorbed with compatible pads, then everything bagged as hazardous waste.');
      return true;
    }
    return false;
  },

  // ---------- Steps ----------

  // The instruction for the current step, in single- or two-player wording
  stepText(){
    const st = this.step;
    if(!st) return '';
    if(st.id === 'respond') return this.respondText(this.me);
    if(st.id === 'ppe'){
      const P = this.ps[this.me];
      if(P.ppe) return `Waiting for ${pname(this.other)} to put on PPE.`;
      if(P.backpackStored) return 'Go to the Blue Cabinet and put on goggles, a lab coat and nitrile gloves.';
    }
    return (this.team() && st.teamText) || st.text;
  },

  ppeTargets(pn){
    const P = this.ps[pn];
    return P.ppe ? [] : P.backpackStored ? ['blue'] : this.step.target;
  },

  // Sounds, the spill and the alarm for the current step (runs on both laptops)
  stepFx(){
    const st = this.step;
    this.drawSpill();
    if(!st || st.id !== 'evac') this.stopAlarm();
    if(!st) return;
    if(st.id === 'respond') beep(660, .12, 2);
    if(st.id === 'evac') this.startAlarm();
  },

  // Runs when a step begins (host / single player). pns (optional): only tell these players about the new response stage.
  enterStep(pns){
    const st = this.step;
    if(st && st.id === 'respond' && !this.s.started){ this.s.started = true; this.s.spill = true; this.s.spillAt = this.time.now; }   // Maya spills the NaOH
    this.stepFx();
    if(!st) return this.finish();
    if(st.id === 'respond') return this.enterSub(pns);
    this.s.timer = st.timer ? st.timer : null; this.s.timerFor = null;
    this.s.timerFailed = false; this.s.warned = false;
    log(this.stepText(), st.urgent ? 'urgent-task' : 'task');   // the guest logs it from the host's snapshot
    if(st.id === 'evac') this.startNpcEvac();           // Maya and Aditi walk to their nearest exit
    this.refreshHUD();
  },

  // Finish the current step and move on. If questions come after this step (QUIZ_GATES in quiz-data.js),
  // the drill pauses for them first and the next step starts once everyone has answered.
  advance(msg, instruction=this.stepText()){
    const done = this.step;
    if(msg) say(msg, 'good', 0, [`Correct operation: ${instruction}`, `Result: ${msg}`]);
    this.s.step++;
    this.s.gateQ = [];
    if(!this.startGate('after:' + done.id)) this.enterStep();
  },

  // The E key. pn = which player pressed it, pos = where they were standing.
  // Completes the current step if that player is in the right place, otherwise reads the nearest safety note.
  act(pn=this.me, pos=null){
    pos = pos || {x:this.player.x, y:this.player.y};
    if(pn === this.me) this.showPicHere();
    if(this.guest && pn === this.me){ if(!this.s.done) send({t:'act', x:pos.x, y:pos.y}); return; }
    if(this.s.done || this.s.gate || this.s.dead) return;
    const st = this.step, P = this.ps[pn], team = this.team(), at = ids => this.nearObj(ids, 38, pos);

    switch(st.id){
      case 'ppe':
        if(at(this.ppeTargets(pn))){
          if(!P.backpackStored){
            P.backpackStored = true;
            say('Backpack stored. Go to the Blue Cabinet to put on PPE.', 'good', pn);
            this.refreshHUD(); return;
          }
          P.ppe = true;
          if(this.players().every(n => this.ps[n].ppe))
            return this.advance(team ? 'Both players are geared up: goggles, lab coats and nitrile gloves on.'
                                     : 'Goggles, lab coat and nitrile gloves on.', 'Put on PPE at the Blue Cabinet.');
          say(`${pname(pn)} put on PPE at the Blue Cabinet.`, 'good');
          this.refreshHUD(); return;
        }
        break;
      case 'get':
        if(at(['corr']) && !this.players().some(n => this.ps[n].carry)){
          P.carry = true;
          return this.advance(`${team ? pname(pn) + ' picked' : 'Picked'} up the bottle of NaOH. Carry it with both hands.`);
        }
        break;
      case 'give':
        if(this.nearMaya(pos)){
          if(this.s.spilling) return;                 // Maya is already spilling it: wait for the puddle to form
          if(P.carry){
            if(this.nearSpill(pos, 10)) return say('Step back a little, south of Maya, before you hand her the bottle.', null, pn);
            [1, 2].forEach(n => this.ps[n].carry = false);
            // The spill happens: the ALERT, and the puddle FORMS on the map (render.js drawSpill). Wait about 2 seconds so the
            // players can watch it form before the first question about it opens over the map (QUIZ_GATES 'after:give').
            this.s.spilling = true;
            this.s.started = true; this.s.spill = true; this.s.spillAt = this.time.now; this.drawSpill();
            beep(660, .12, 2); this.cameras.main.shake(200, .003);
            say('ALERT: Maya spills NaOH and it lands on Aditi\u2019s arm and sleeve.', 'urgent');
            this.s.introSaid = true; say(RESPOND.intro, 'urgent');
            this.time.delayedCall(2000, () => this.advance());
            return;
          }
          return say(`${pname(3-pn)} has the NaOH. They need to bring it to Maya.`, null, pn);
        }
        break;
      case 'respond':
        if(this.actRespond(pn, pos)) return;
        break;
      case 'report':
        if(!P.rep && at(['computer'])){
          P.rep = true;
          if(this.players().every(n => this.ps[n].rep))
            return this.advance(team ? 'Both reports are in: EH&S has been called and the OARS report is filed.'
                                     : 'EH&S has been called and the OARS report is filed.');
          say(`${pname(pn)} has ${pn === 1 ? 'filed the OARS report' : 'called EH&S'}. Waiting for ${pname(3-pn)}.`);
          this.refreshHUD(); return;
        }
        break;
    }

    // Not a step action: read what the nearest character or object says to the player who pressed E
    const npc = this.nearNpc(pos);
    if(npc) return say(npc.note, null, pn);
    const o = this.nearest(38, pos);
    if(o) say(o.label + ': ' + o.note, null, pn);
  },

  // Can this player complete the current step from here? Returns the thing to press E on, or null.
  // Used for the E bubble and the "Nearby" box on both laptops.
  actionTarget(pn=this.me, pos=this.player){
    const st = this.step, P = this.ps[pn];
    if(!st || this.s.done) return null;
    const at = ids => this.nearObj(ids, 38, pos) || null;
    switch(st.id){
      case 'ppe':    return at(this.ppeTargets(pn));
      case 'get':    return this.players().some(n => this.ps[n].carry) ? null : at(['corr']);
      case 'give':   return P.carry && this.nearMaya(pos) && !this.nearSpill(pos, 10) ? {label:'Maya', x:this.s.maya.x, y:this.s.maya.y} : null;
      case 'report': return P.rep ? null : at(['computer']);
      case 'respond': {
        const g = this.goal(pn);
        // x / y tell the E bubble (awareness.js) which way the thing is; objects from OBJ already carry their own x / y / w / h
        if(g === 'aditi')  return this.nearAditi(pos, 38) ? {label:'Aditi', x:this.s.aditi.x, y:this.s.aditi.y} : null;
        if(g === 'secure') return this.nearSpill(pos, 60) ? {label:'Spill area', x:SPILL.x, y:SPILL.y} : null;
        if(g === 'kit' || g === 'kit2') return at(['spillkit']);
        if(g === 'handoff' || g === 'receive'){ const q = this.posOf(3 - pn); return q && Math.hypot(q.x - pos.x, q.y - pos.y) <= 70 ? {label:'Pass the spill kit', x:q.x, y:q.y} : null; }
        if(g === 'sds')    return at(['computer']);
        if(g === 'clean')  return this.nearSpill(pos, 34) ? {label:'Spill', x:SPILL.x, y:SPILL.y} : null;
        return null;
      }
    }
    return null;
  },

  // Where the guide ring goes for the current step
  targetPoint(){
    const st = this.step, p = this.player;
    if(!st || this.s.done) return null;
    if(st.id === 'ppe') return this.objTarget(this.ppeTargets(this.me));
    if(st.id === 'respond') return this.respondTarget();
    if(st.target[0] === 'maya') return {x:this.s.maya.x, y:this.s.maya.y, r:DOT_R+10, label:'Maya'};
    if(st.target[0] === 'exit'){
      const e = EXITS.slice().sort((a,b) => Math.hypot(a.x-p.x,a.y-p.y) - Math.hypot(b.x-p.x,b.y-p.y))[0];
      return {x:e.x, y:e.y, r:22, label:e.name};
    }
    return this.objTarget(st.target);
  },

  // Guide ring around the nearest object with one of these ids
  objTarget(ids){
    const p = this.player;
    const o = OBJ.filter(o => ids.includes(o.id))
                 .sort((a,b) => distToRect(p.x,p.y,a) - distToRect(p.x,p.y,b))[0];
    if(!o) return null;
    return {x:o.x+o.w/2, y:o.y+o.h/2, r:Math.max(o.w,o.h)/2+10, label:o.label.replace(/\n/g,' ')};
  },

  // The guide ring for this laptop's player during the response phase
  respondTarget(){
    const g = this.goal(this.me), a = this.s.aditi;
    switch(g){
      case 'aditi':  return {x:a.x, y:a.y, r:DOT_R+10, label:'Aditi'};
      case 'shower': case 'rinse': return this.objTarget(['eyewash']);
      case 'secure': case 'clean': return {x:SPILL.x, y:SPILL.y, r:SPILL.r+14, label:'Spill'};
      case 'kit': case 'kit2': return this.objTarget(['spillkit']);
      case 'sds':    return this.objTarget(['computer']);
      case 'handoff': case 'receive': {
        const q = this.posOf(this.other);
        return q ? {x:q.x, y:q.y, r:DOT_R+10, label:pname(this.other)} : null;
      }
    }
    return null;
  },

  startAlarm(){
    if(this.alarm) return;
    this.tweens.add({targets:this.flash, alpha:{from:0, to:.18}, yoyo:true, repeat:-1, duration:450});
    this.alarm = this.time.addEvent({delay:900, loop:true, callback:() => beep(990, .25)});
  },
  stopAlarm(){
    if(this.alarm){ this.alarm.remove(); this.alarm = null; }
    this.tweens.killTweensOf(this.flash); this.flash.setAlpha(0);
  },

  finish(){
    this.s.done = true;
    this.player.body.setVelocity(0);
    const secs = this.s.secs = Math.round((this.time.now - this.s.t0) / 1000), v = this.s.violations;
    const health = `${this.team() ? 'Team health' : 'Health'} ${this.s.health[this.me]}/100.`;
    say(`Drill complete in ${secs} s. ${health} ${v.length ? v.length+' violation(s): '+v.join(' ') : 'No violations.'}`, v.length ? null : 'good');
    this.endShown = true;
    this.showEndScreen(secs);
  },
};
