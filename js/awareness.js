// awareness.js: helping the player know what is around them without looking.
// Proximity checks, the Q "Describe" command, and announcing nearby objects.
// `this` is the Lab scene (see scene.js).

const AwarenessMethods = {

  // First object from `ids` within `d` pixels of pos (default: this laptop's player), or undefined
  nearObj(ids, d=38, pos=this.player){
    return pos ? OBJ.find(o => ids.includes(o.id) && distToRect(pos.x, pos.y, o) <= d) : undefined;
  },

  // Closest labelled object within `d` pixels of pos, or null
  nearest(d=38, pos=this.player){
    let best = null, bd = d;
    OBJ.forEach(o => { if(!o.label) return; const k = distToRect(pos.x, pos.y, o); if(k <= bd){ bd = k; best = o; } });
    return best;
  },

  // Is pos within `extra` pixels of the spill's edge?
  nearSpill(pos, extra){
    return !!pos && Math.hypot(pos.x-SPILL.x, pos.y-SPILL.y) < SPILL.r + extra;
  },

  // Q key: the three nearest objects with distance and direction, the current target, and the partner
  describe(){
    const p = this.player;
    const sorted = [...OBJ.filter(o => o.label), ...this.npcs().map(n => ({label:n.label, x:n.x, y:n.y, w:0, h:0}))]   // Maya and Aditi count as nearby too
      .map(o => ({o, d:distToRect(p.x, p.y, o)}))
      .sort((a,b) => a.d - b.d);
    const list = sorted.slice(0, 3)
      .map(({o,d}) => `${o.label}, ${(d*M_PER_PX).toFixed(1)} m ${compass(o.x+o.w/2-p.x, o.y+o.h/2-p.y)}`);
    const t = this.targetPoint();
    let extra = '';
    if(t){ const d = Math.hypot(t.x-p.x, t.y-p.y) * M_PER_PX; extra = ` Current target is about ${d.toFixed(1)} m ${compass(t.x-p.x, t.y-p.y)}.`; }
    const q = this.team() && this.posOf(this.other);
    if(q){ const d = Math.hypot(q.x-p.x, q.y-p.y) * M_PER_PX; extra += ` Your partner is ${d.toFixed(1)} m ${compass(q.x-p.x, q.y-p.y)}.`; }
    say('Nearest: ' + list.join('; ') + '.' + extra, null, this.me);
  },

  showPic(o){
    const box = $('objPicBox');
    if(!box) return;
    this.picObj = o && o.pic ? o : null;
    box.hidden = !this.picObj;
    placeObjectPhoto();
    if(!this.picObj) return;
    $('objPic').src = o.pic;
    $('objPic').alt = o.alt || (o.label + '. ' + (o.note || ''));
    const overlay = $('objPicOverlay');
    if(o.overlayPic){
      overlay.hidden = false;
      overlay.src = o.overlayPic;
      overlay.alt = o.overlayAlt || 'NaOH';
    }else{
      overlay.hidden = true;
      overlay.removeAttribute('src');
      overlay.alt = '';
    }
    const desc = [$('objPic').alt, overlay.hidden ? '' : overlay.alt].filter(Boolean).join(' ');
    announce('Photo: ' + desc);
    // Remembered so a quiz that opens right after (e.g. pressing E at the hood ends the step) describes the photo first
    this.photoNote = {text:'Photo: ' + desc, t:Date.now()};
    speakText('Photo: ' + desc);
  },

  // Show the picture for whatever the player is standing next to (called when E is pressed)
  showPicHere(){
    const p = this.player;
    if(this.s.spill && this.nearSpill(p, 30)) this.showPic(SPILL);
    else this.showPic(this.nearest());
  },

  // Every frame: update the "Nearby" box and the E bubble, and announce changes once
  updateProximity(){
    const p = this.player, target = this.actionTarget(), o = this.nearest();
    $('near').textContent = target ? `${target.label} (press E)` : (o ? o.label : 'Nothing within reach.');
    const msg = target ? target.label + '. Press E.' : (o ? o.label : '');
    if(msg !== this.s.nearMsg){ this.s.nearMsg = msg; if(msg){ announce(msg); speakText(msg); } }
    this.prompt.setVisible(!!target);
    this.promptBubble.setVisible(!!target);
    if(!target) return;

    const targetX = Number.isFinite(target.x) ? target.x + (target.w || 0) / 2 : SPILL.x;
    const targetY = Number.isFinite(target.y) ? target.y + (target.h || 0) / 2 : SPILL.y;
    let awayX = p.x - targetX, awayY = p.y - targetY;
    const awayLength = Math.hypot(awayX, awayY) || 1;
    awayX /= awayLength; awayY /= awayLength;
    const distanceFromPlayer = DOT_R + 30 + 9;
    const x = Phaser.Math.Clamp(p.x + awayX * distanceFromPlayer, 34, W - 34);
    const bubbleY = Phaser.Math.Clamp(p.y + awayY * distanceFromPlayer, 34, H - 34);
    const g = this.promptBubble;
    g.clear();
    const dx = p.x - x, dy = p.y - bubbleY;
    const length = Math.hypot(dx, dy) || 1;
    const ux = dx / length, uy = dy / length;
    const bx = ux * 27, by = uy * 27;
    const tx = -uy * 10, ty = ux * 10;
    const tipX = ux * 36, tipY = uy * 36;
    g.fillStyle(0xffffff, 1).lineStyle(3, 0x000000, 1);
    g.beginPath();
    g.moveTo(bx + tx, by + ty);
    g.lineTo(tipX, tipY);
    g.lineTo(bx - tx, by - ty);
    g.closePath();
    g.fillPath(); g.strokePath();
    g.fillStyle(0xffffff, 1).lineStyle(3, 0x000000, 1).fillCircle(0, 0, 30).strokeCircle(0, 0, 30);
    g.setPosition(x, bubbleY);
    this.prompt.setPosition(x, bubbleY).setText('E');
  },
};
