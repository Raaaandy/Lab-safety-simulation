// render.js: drawing. The map, the spill, the guide ring, the side-panel status and the end screen.
// In two-player mode the side panel shows this laptop's player; each player has their own health.
// These functions are added to the Lab scene (see scene.js), so `this` is the scene.

const RenderMethods = {

  // Draw the floor plan from the data in data.js
  drawMap(){
    const g = this.mapG; g.clear();
    const fill   = {hood:'--hood', flam:'--flam', wash:'--wash', cab:'--cab', hot:'--flam', cold:'--cab', corr:'--hood',
                    computer:'--computer', cubby:'--obj', bench:'--obj', equip:'--obj', table:'--obj'};
    const stroke = {hood:'--yellow', flam:'--red', wash:'--green', cab:'--blue', hot:'--red', corr:'--yellow'};
    this.cameras.main.setBackgroundColor(css('--paper'));

    // drain trough (hatched)
    g.fillStyle(hex('--trough'),1).fillRect(TROUGH.x, TROUGH.y, TROUGH.w, TROUGH.h);
    g.lineStyle(1, hex('--line'), .5);
    for(let y = TROUGH.y; y < TROUGH.y+TROUGH.h; y += 7) g.lineBetween(TROUGH.x, y, TROUGH.x+TROUGH.w, y+5);

    // utility boxes
    g.lineStyle(1.5, hex('--line'), .7);
    UTILS.forEach(([x,y]) => g.strokeCircle(x, y, UTILITY_RADIUS));

    // equipment
    OBJ.forEach(o => {
      if(o.mapVisible === false) return;
      g.fillStyle(hex(fill[o.kind] || '--obj'), 1).fillRect(o.x, o.y, o.w, o.h);
      g.lineStyle(stroke[o.kind] ? 3 : 1.5, hex(stroke[o.kind] || '--line'), 1).strokeRect(o.x, o.y, o.w, o.h);
    });
    const {x:kitX,y:kitY,w:kitW,h:kitH,label:kitLabel} = KIT_MARKER;
    g.fillStyle(hex('--paper'), 1).fillRect(kitX, kitY, kitW, kitH);
    g.lineStyle(2, hex('--line'), 1).strokeRect(kitX, kitY, kitW, kitH);

    // walls and exit markers
    g.fillStyle(hex('--line'), 1);
    WALLS.forEach(([x,y,w,h]) => g.fillRect(x, y, w, h));
    EXITS.forEach(e => g.fillStyle(hex('--green'),1).fillTriangle(e.x-8, e.y-6, e.x+8, e.y-6, e.x, e.y+6));
    const {x,y,size,box} = FIRST_AID;
    g.fillStyle(hex('--paper'), 1)
      .fillRect(x-(box-size)/2, y-(box-size)/2, box, box);
    g.lineStyle(2, hex('--red'), 1)
      .strokeRect(x-(box-size)/2, y-(box-size)/2, box, box);
    g.fillStyle(hex('--red'), 1)
      .fillRect(x+size/3, y, size/3, size)
      .fillRect(x, y+size/3, size, size/3);

    // Labels stay inside each object's rectangle with a 5px inset. Tall
    // objects rotate the label, so their text box dimensions are swapped first.
    this.labels.forEach(t => t.destroy()); this.labels = [];
    const ink = css('--ink');
    OBJ.filter(o => o.label && o.mapVisible !== false).forEach(o => {
      const vertical = o.h > o.w*1.5 || o.id === 'benchT';
      const textW = Math.max(1, (vertical ? o.h : o.w) - 10);
      const textH = Math.max(1, (vertical ? o.w : o.h) - 10);
      // Keep two lines within the available height; use the largest practical
      // type size while preserving a readable floor on unusually small items.
      const fontSize = o.kind === 'cubby' ? 16 : Math.max(8, Math.min(16, Math.floor(textH / 2.3)));
      const t = this.add.text(o.x+o.w/2, o.y+o.h/2, o.label, {fontFamily:'Atkinson Hyperlegible, sans-serif',
        fontSize: `${fontSize}px`, fontStyle:'bold', color:ink, align:'center',
        wordWrap:{width:textW, useAdvancedWrap:true}, maxLines:2, lineSpacing:0}).setOrigin(.5);
      if(vertical) t.setAngle(-90);
      this.labels.push(t);
    });
    this.labels.push(this.add.text(kitX+kitW/2, kitY+kitH/2, kitLabel, {fontFamily:'Atkinson Hyperlegible, sans-serif',
      fontSize:'13px', fontStyle:'bold', color:ink, align:'center'}).setOrigin(.5));
    const troughLabel = this.add.text(TROUGH.x+TROUGH.w/2, TROUGH.y+TROUGH.h/2, TROUGH.label, {
      fontFamily:'Atkinson Hyperlegible, sans-serif', fontSize:'14px', fontStyle:'bold', color:ink,
      backgroundColor:css('--trough'), padding:{x:3,y:1}, align:'center'
    }).setOrigin(.5);
    if(TROUGH.h > TROUGH.w) troughLabel.setAngle(-90);
    this.labels.push(troughLabel);
    if(this.partner) this.children.bringToTop(this.partner);
    if(this.player) this.children.bringToTop(this.player);
  },

  // The NaOH puddle. When the spill starts it FORMS: it spreads out from a small spot over about a second.
  drawSpill(){
    if(!this.s.spill){                       // no spill (or it was cleaned up): clear it
      if(this.spillTween){ this.spillTween.stop(); this.spillTween = null; }
      this.spillG.clear(); this.spillOn = false;
      return;
    }
    if(this.spillOn) return;                 // already drawn (or still growing)
    this.spillOn = true;
    this.spillTween = this.tweens.addCounter({from:.05, to:1, duration:900, ease:'Sine.easeOut',
      onUpdate:t => this.paintSpill(t.getValue()),
      onComplete:() => { this.spillTween = null; this.paintSpill(1); }});
  },

  // Draw the puddle at size k (0 to 1)
  paintSpill(k){
    const g = this.spillG; g.clear();
    g.fillStyle(0x6FB7E8, .75);
    g.fillCircle(SPILL.x, SPILL.y, SPILL.r*k); g.fillCircle(SPILL.x+18*k, SPILL.y+10*k, 13*k); g.fillCircle(SPILL.x-16*k, SPILL.y+12*k, 10*k);
    g.lineStyle(2, hex('--yellow'), 1).strokeCircle(SPILL.x, SPILL.y, (SPILL.r+8)*k);
  },

  // Pulsing ring around the current target (green, or red for urgent steps)
  drawTargetRing(time){
    this.ring.clear();
    if(!guide) return;
    const t = this.targetPoint(); if(!t) return;
    const pulse = 4*Math.sin(time/220);
    const color = hex(this.step.urgent ? '--red' : '--green');
    this.ring.lineStyle(5, hex('--paper'), 1).strokeCircle(t.x, t.y, t.r+8+pulse);
    this.ring.lineStyle(3, color, 1).strokeCircle(t.x, t.y, t.r+8+pulse);
  },

  updateNavigator(){
    const target = this.targetPoint();
    const arrow = $('navigatorArrow'), destination = $('navigatorDestination');
    if(!target){
      if(this.navigatorValue === 'No active destination') return;
      this.navigatorValue = 'No active destination';
      arrow.textContent = '•';
      destination.textContent = 'No active destination';
      return;
    }
    const dx = target.x-this.player.x, dy = target.y-this.player.y;
    const direction = compass(dx, dy);
    const arrows = {'north':'↑','north-east':'↗','east':'→','south-east':'↘',
      'south':'↓','south-west':'↙','west':'←','north-west':'↖'};
    const text = `${target.label} · ${(Math.hypot(dx,dy)*M_PER_PX).toFixed(1)} m ${direction}`;
    if(text === this.navigatorValue) return;
    this.navigatorValue = text;
    arrow.textContent = arrows[direction];
    destination.textContent = text;
  },

  // Side panel: task card, PPE / carrying / health / two-player chips
  refreshHUD(){
    const st = this.step, P = this.ps[this.me], Q = this.ps[this.other], gated = !!this.s.gate;
    const hp = this.s.health, mine = hp[this.me];
    const healthText = (this.team() ? 'Team health ' : 'Health ') + mine;
    // (the step label and task text now live in the Latest bar below; the red card only holds the timer)
    $('sign').classList.toggle('urgent', !!(st && st.urgent && !gated));
    $('chipPPE').textContent = P.ppe ? 'PPE on' : 'PPE off';
    $('chipPPE').classList.toggle('on', P.ppe);
    $('chipCarry').textContent = P.carry ? 'Carrying NaOH' : (P.kit ? 'Carrying spill kit' : 'Hands empty');
    $('chipCarry').classList.toggle('on', P.carry || P.kit);
    // Two-player status (hidden in single-player)
    const partner = `Room ${NET.room}. You: ${pname(this.me)}. Partner: ${this.team() ? 'connected' : 'not connected'}.`;
    $('chipRole').hidden = !NET.on;
    $('chipRole').textContent = partner;
    $('chipRole').classList.toggle('on', this.team());
    // Task line in the "Latest" bar (shown only while the side panel is hidden)
    $('latestTask').innerHTML = '';
    const strong = document.createElement('strong');
    const taskText = this.s.dead ? 'Game over. Restart to try again.' : gated ? 'Answer the safety questions to continue.'
                   : st ? this.stepText() : `Drill finished. Health ${mine}/100.`;
    strong.textContent = this.s.dead ? 'Game over: ' : gated ? 'Safety questions: ' : st ? `Step ${this.s.step+1} of ${STEPS.length}: ` : 'Complete: ';
    // The Current Event bar always shows the task to do next. Dialogue and object notes go to the side panel (showInfo in feedback.js).
    setCurrentTask(taskText, !!(st && st.urgent && !gated && !this.s.dead && !this.s.done));
    const span = document.createElement('span');
    span.textContent = `${taskText}  ${healthText}.` + (NET.on ? '  ' + partner : '');
    const t = document.createElement('span'); t.className = 't-timer'; t.id = 'latestTimer'; t.setAttribute('aria-hidden','true');
    $('latestTask').append(strong, span, t);
    if(this.pCarry) this.pCarry.setVisible(P.carry || P.kit).setFillStyle(hex(P.carry ? '--red' : '--yellow'));
    if(this.qCarry) this.qCarry.setVisible(Q.carry || Q.kit).setFillStyle(hex(Q.carry ? '--red' : '--yellow'));
    this.updateHealthBar();
  },

  // Countdown shown on the task card (hidden from screen readers; they get a 5-second warning instead)
  showTimer(){
    const lt = $('latestTimer'), s = this.s;
    const kit = Number.isFinite(s.kitTimer), main = Number.isFinite(s.timer);
    const active = (main || kit) && !s.done && !s.dead && !!this.step;
    if(!active){ $('sign').hidden = true; $('timer').hidden = true; if(lt) lt.textContent = ''; return; }
    const fmt = v => Math.max(0, v).toFixed(1) + ' s';
    // One timer: just the time. Two at once (the rinse keeps running while you get the spill kit): label each one.
    const label = {shower:'Shower', rinse:'Rinse'}[s.timerFor] || 'Time';
    const text = main && kit ? `${label} ${fmt(s.timer)} \u00B7 Spill kit ${fmt(s.kitTimer)}`
               : kit ? `Spill kit: ${fmt(s.kitTimer)}` : fmt(s.timer);
    $('sign').hidden = false;
    $('timer').hidden = false;
    $('timer').textContent = text;
    if(lt) lt.textContent = text;
  },

  showEndScreen(secs){
    setPanelHidden(false);
    const v = this.s.violations, hp = this.s.health, ink = css('--ink'), font = 'Atkinson Hyperlegible, sans-serif';
    const health = `${this.team() ? 'Team health' : 'Health'} ${hp[this.me]}/100`;
    $('timer').hidden = true; this.refreshHUD(); this.showTimer();
    this.endScreenObjects = [
      {object:this.add.rectangle(W/2, H/2, 520, 260, hex('--surface'), .96).setStrokeStyle(4, hex('--green')).setDepth(20), y:0},
      {object:this.add.text(W/2, H/2-70, this.team() ? 'You both made it out.' : 'You made it out.',
        {fontFamily:font, fontSize:'34px', fontStyle:'bold', color:ink}).setOrigin(.5).setDepth(21), y:-70},
      {object:this.add.text(W/2, H/2+10, `${health}\n${secs} s · ${v.length} violation${v.length===1?'':'s'} — download the report to review`,
        {fontFamily:font, fontSize:'20px', color:ink, align:'center'}).setOrigin(.5).setDepth(21), y:10},
      {object:this.add.text(W/2, H/2+80, 'Press Restart to try again',
        {fontFamily:font, fontSize:'16px', color:css('--muted')}).setOrigin(.5).setDepth(21), y:80},
    ];
    this.updateEndScreenScale();
  },

  updateEndScreenScale(){
    if(!this.endScreenObjects) return;
    const zoom = this.cameras.main.zoom;
    this.endScreenObjects.forEach(({object,y}) => {
      object.setScrollFactor(0).setPosition(W/2, H/2+y/zoom).setScale(1/zoom);
    });
  },
};
