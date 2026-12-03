// rules.js: safety rules checked every frame, the timers, and the evacuation check.
// To add a rule: add a check in checkRules() that calls this.violate('a-unique-key', 'What went wrong.', pn).
// Each key only costs points once (per player in two-player mode). `this` is the Lab scene (see scene.js).
// In two-player mode the host checks the rules for both players' positions.

const RuleMethods = {

  // Record a mistake by player pn: -10 health for BOTH players (the health bar is shared), red message on both laptops, screen shake
  violate(key, msg, pn=this.me){
    const rule = key, text = msg;
    if(this.team()){ key += '-p' + pn; msg = `${pname(pn)}: ${msg}`; }
    if(this.s.flags[key]) return;
    this.s.flags[key] = true;
    [1, 2].forEach(n => this.s.health[n] = Math.max(0, this.s.health[n] - 10));
    this.s.violations.push(msg);
    this.recordMistake({type:'rule', key:rule, msg:text, pn, lost:10, both:this.team()});   // report.js
    say('Violation: ' + msg + (this.team() ? ' Both players lose 10 health.' : ''), 'bad');
    beep(220, .25);
    if(pn === this.me) this.cameras.main.shake(180, .004);
    send({t:'fx', shake: pn !== this.me});
    this.refreshHUD();
    this.checkDeath();   // quiz.js: health 0 = game over
  },

  spillPenalty(pn, lost, detail){
    const msg = `${this.team() ? pname(pn) : 'You'} ${detail}`;
    [1, 2].forEach(n => this.s.health[n] = Math.max(0, this.s.health[n] - lost));
    this.s.violations.push(msg);
    this.recordMistake({type:'rule',key:'spill',msg:detail,pn,lost,both:this.team()});
    say(`Spill contact: ${msg} ${this.team() ? `Both players lose ${lost} health.` : `You lose ${lost} health.`}`, 'bad');
    beep(220, .25);
    if(pn === this.me) this.cameras.main.shake(180, .004);
    send({t:'fx', shake:pn !== this.me});
    this.refreshHUD();
    this.checkDeath();
  },

  // Running (holding Shift for more than 0.8 s). Checked on each laptop for its own player;
  // the guest reports it to the host, which records the violation.
  checkRunning(dt, running){
    this.s.runT = running ? this.s.runT + dt : 0;
    if(this.s.runT <= 0.8) return;
    const evac = this.step.id === 'evac';
    const key = evac ? 'runEvac' : 'run';
    const msg = evac ? 'Ran during the evacuation. Walk quickly, don’t run.' : 'Ran inside the lab. Walk; running causes collisions and spills.';
    if(!this.guest) return this.violate(key, msg);
    if(!this.ranSent[key]){ this.ranSent[key] = true; send({t:'run', key, msg}); }
  },

  // Rules for every player present (the partner's position comes from the network)
  checkRules(){
    const now=this.time.now;
    this.s.spillContact ||= {};
    if(!this.s.spill){ this.s.spillContact={}; return; }
    for(const pn of this.players()){
      const q = this.posOf(pn), P = this.ps[pn];
      if(!q) continue;
      // Leaving the entrance area without PPE
      if(!P.ppe && Math.hypot(q.x-STARTS[pn].x, q.y-STARTS[pn].y) > 150)
        this.violate('ppe', 'Entered the work area without PPE.', pn);
      // Charge once on each entry, then every two continuous seconds inside the spill.
      const inside=now-(this.s.spillAt||0)>2500 && this.nearSpill(q,6), contact=this.s.spillContact[pn];
      if(!inside){delete this.s.spillContact[pn];continue;}
      if(!contact){
        this.s.spillContact[pn]={nextStayAt:now+2000};
        this.spillPenalty(pn,10,'walked through the spill and tracked it across the floor.');
        if(this.s.dead)return;
        continue;
      }
      while(now>=contact.nextStayAt && !this.s.dead){
        contact.nextStayAt+=2000;
        this.spillPenalty(pn,5,'remained in the spill for another two seconds.');
      }
      if(this.s.dead)return;
    }
  },

  // Count down timed stages (host / single player).
  // Shower stage: 10 s to get to the safety shower with Aditi, a violation if late. Rinse stage: 15 s countdown, no penalty.
  // Spill kit stage: 10 s to get the kit (its own timer, running alongside the rinse), a violation if late.
  // Evacuation: 25 s.
  updateTimer(dt){
    this.updateKitTimer(dt);
    if(this.s.timer === null) return;
    this.s.timer -= dt;
    if(this.s.timer > 0) return;
    const st = this.step;
    if(st.id === 'respond' && this.s.A === 2){ this.s.timer = null; this.s.timerFor = null; return this.finishRinse(); }
    if(this.s.timerFailed) return;
    this.s.timerFailed = true;
    if(st.id === 'respond') this.violate('timer-shower', 'Took more than 10 s to get Aditi to the safety shower.', this.aPlayer());
    else this.violate('timer-' + st.id, 'Too slow to evacuate.', this.me);
  },

  // The spill kit timer: if it runs out before anyone has the kit, -10 health once (it keeps showing 0.0 s until the kit is fetched)
  updateKitTimer(dt){
    const s = this.s;
    if(!Number.isFinite(s.kitTimer)) return;
    s.kitTimer -= dt;
    if(s.kitTimer > 0 || s.kitFailed) return;
    s.kitFailed = true;
    // Whoever was allowed to fetch it: Player 1 once Aditi is rinsing, otherwise Player 2 (alone, it is you)
    this.violate('timer-kit', 'Took more than 10 s to get the spill kit.', this.team() ? (s.A >= 2 ? 1 : 2) : this.me);
  },

  // 5-second warning (both laptops; screen readers don't get the visual countdown)
  warnTimer(){
    const s = this.s;
    if(Number.isFinite(s.kitTimer) && !s.kitWarned && s.kitTimer <= 5 && s.kitTimer > 0){
      s.kitWarned = true; announce('Spill kit: 5 seconds left.'); speakText('Spill kit: 5 seconds left.');
    }
    if(s.timer === null || s.warned || s.timer > 5 || s.timer <= 0) return;
    s.warned = true; announce('5 seconds left.'); speakText('5 seconds left.');
  },

  // During the fire alarm: has every player reached an exit?
  checkEvacuation(){
    if(this.step.id !== 'evac') return false;
    const team = this.team();
    for(const pn of this.players()){
      const q = this.posOf(pn);
      if(!q || this.ps[pn].out) continue;
      const e = EXITS.find(e => Math.hypot(e.x-q.x, e.y-q.y) < 34);
      if(!e) continue;
      this.ps[pn].out = true;
      if(team){ say(`${pname(pn)} is out through the ${e.name}.`, 'good'); this.refreshHUD(); }
      else { this.advance(`Out through the ${e.name}. Head to the assembly point.`); return true; }
    }
    if(this.players().every(pn => this.ps[pn].out)){   // also covers a partner leaving after you got out
      this.advance(team ? 'Everyone is out. Head to the assembly point.' : 'Head to the assembly point.');
      return true;
    }
    return false;
  },
  // Update the health bar in the HUD to reflect this laptop's player's health (0-100)
  updateHealthBar(){
    const pct = Math.max(0, Math.min(100, this.s.health[this.me]));   // 100-point max
    const fill=document.getElementById('miniHealthFill');
    fill.style.width = pct + '%';
    fill.classList.toggle('mid', pct <= 60 && pct > 30);
    fill.classList.toggle('low', pct <= 30);
    document.getElementById('miniHealthValue').textContent = pct;
    document.querySelector('#chipScore .health-track').setAttribute('aria-valuenow', pct);
  }
};
