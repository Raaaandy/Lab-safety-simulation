// quiz.js: the safety questions between drill steps (data is in quiz-data.js).
// A "gate" pauses the drill after a step. Each player gets a queue of questions; the drill carries on
// once every player's queue is empty. Wrong answers cost health (QUIZ_PENALTY) and the player retries.
// `this` is the Lab scene (see scene.js). In two-player mode the host owns the gate and health:
// the guest shows its own questions, grades them locally, and tells the host with 'quizok' / 'quizwrong'.

// Tiny DOM helper: mk('p', {className:'x', textContent:'hi'}, child, child...)
function mk(tag, props = {}, ...kids){
  const e = document.createElement(tag);
  Object.assign(e, props);
  e.append(...kids.flat().filter(k => k != null && k !== false));
  return e;
}

// A link that opens in a new tab. The link text should say where it goes (never a bare URL); the hidden
// "(opens in a new tab)" is read by screen readers.
function extLink(href, text){
  return mk('a', {href, target:'_blank', rel:'noopener'}, text,
            mk('span', {className:'sr', textContent:' (opens in a new tab)'}));
}

function accessibilityDotLocation([x, y]){
  const landmarks = [
    KIT_MARKER, TROUGH,
    ...OBJ.filter(o => o.label && o.mapVisible !== false),
    ...EXITS.map(e => ({label:e.name, x:e.x-8, y:e.y-6, w:16, h:12})),
    {label:'First Aid', x:FIRST_AID.x-(FIRST_AID.box-FIRST_AID.size)/2,
      y:FIRST_AID.y-(FIRST_AID.box-FIRST_AID.size)/2, w:FIRST_AID.box, h:FIRST_AID.box},
  ];
  const closest = landmarks.reduce((best, object) => {
    const distance = distToRect(x, y, object);
    return distance < best.distance ? {label:object.label, distance} : best;
  }, {distance:Infinity});
  const name = closest.label.replace(/\s+/g, ' ').trim();
  return closest.distance === 0 ? name : `near ${name}`;
}

function captureAccessibilityMap(map){
  const snapshot = map.cloneNode(true);
  snapshot.setAttribute('viewBox', `0 0 ${W} ${H}`);
  snapshot.setAttribute('width', W);
  snapshot.setAttribute('height', H);
  const colors = getComputedStyle(document.documentElement);
  snapshot.querySelectorAll('*').forEach(el => {
    for(const attr of el.attributes){
      attr.value = attr.value.replace(/var\((--[\w-]+)\)/g, (_, name) => colors.getPropertyValue(name).trim() || '#000');
    }
  });
  return new XMLSerializer().serializeToString(snapshot);
}

// Keep the keyboard for the dialog: Phaser must not see the keys typed into it, and Tab stays inside it.
function bindQuiz(){
  const box = $('quiz');
  box.addEventListener('keyup', e => e.stopPropagation());
  box.addEventListener('keydown', e => {
    e.stopPropagation();
    if(e.key !== 'Tab') return;
    const f = [...box.querySelectorAll('a[href],button,input,textarea')].filter(x => !x.disabled);
    if(!f.length){ e.preventDefault(); return; }
    const a = document.activeElement, first = f[0], last = f[f.length - 1];
    if(e.shiftKey && (a === first || a === $('quizCard') || a === $('quizInfo'))){ e.preventDefault(); last.focus(); }
    else if(!e.shiftKey && a === last){ e.preventDefault(); first.focus(); }
  });
}

const QuizMethods = {

  // ---------- Gates (host / single player) ----------

  // Pause the drill for the questions that come after step `key` ('start' = before step 1).
  // Returns true if a gate opened; false means there is nothing to ask, so just carry on.
  startGate(key){
    const cfg = QUIZ_GATES[key];
    if(!cfg) return false;
    const team = this.team(), pending = {};
    for(const pn of this.players()){
      const own = team ? ((pn === 1 ? cfg.P1 : cfg.P2) || []) : [...(cfg.P1 || []), ...(cfg.P2 || [])];
      pending[pn] = [...own, ...(cfg.both || [])];
    }
    if(!Object.values(pending).some(list => list.length)) return false;
    this.s.gate = {key, pending};
    if(this.s.timer !== null) this.s.gateTimer = this.s.timer;   // a running timer is restored after the questions (enterSub in drill.js)
    this.s.timer = null; this.s.timerFailed = false; this.s.warned = false;
    this.stopAlarm();
    this.refreshHUD();
    return true;
  },

  // Open the next gate waiting in this.s.gateQ (gate keys queued by trackDone in drill.js). Returns true if one opened.
  nextGate(){
    const queue = this.s.gateQ || [];
    while(queue.length) if(this.startGate(queue.shift())) return true;
    return false;
  },

  // Every player has answered: open the next gate in the chain if there is one, otherwise start the next step
  endGate(){
    const cfg = QUIZ_GATES[this.s.gate.key];
    this.s.gate = null;
    if(cfg && cfg.next && this.startGate(cfg.next)) return;
    if(this.nextGate()) return;
    this.enterStep();
  },

  // Player pn finished a question (host / single player)
  quizOk(pn, qid, summary=null, details=[]){
    const g = this.s.gate;
    if(!g) return;
    if(summary) log(`${pname(pn)}: ${summary}`, 'good', details);
    g.pending[pn] = (g.pending[pn] || []).filter(id => id !== qid);
    if(this.players().every(n => !(g.pending[n] || []).length)) this.endGate();
    else this.refreshHUD();
  },

  // Player pn answered wrong (host / single player). The health bar is SHARED: in two-player mode a wrong answer on ANY
  // question (joint or individual) costs both players. If health hits 0, the game is over for everyone (checkDeath).
  quizWrong(pn, qid, answer, summary=null, details=[]){
    const q = QUIZ[qid], h = this.s.health;
    if(!q || !this.s.gate || this.s.dead) return;
    [1, 2].forEach(n => h[n] = Math.max(0, h[n] - QUIZ_PENALTY));
    this.recordMistake({type:'quiz', qid, pn, lost:QUIZ_PENALTY, both:this.team(), answer});   // report.js
    if(summary) log(`${pname(pn)}: ${summary}`, 'bad', details);
    if(this.team() && !summary)
      say(`${pname(pn)} answered a question incorrectly. Both players lose ${QUIZ_PENALTY} health.`, 'bad', 3 - pn);
    this.refreshHUD();
    this.checkDeath();
  },

  // Health at 0 = dead. Both players (or just you, playing alone) have to restart. Host / single player only.
  checkDeath(){
    if(this.s.dead || this.s.done) return;
    const dead = this.players().find(n => this.s.health[n] <= 0);
    if(!dead) return;
    this.s.dead = dead;
    this.s.timer = null;
    this.stopAlarm();
    say(this.team() ? 'Game over: the team\u2019s health reached 0. Both players have to restart.' : 'Game over: your health reached 0. Restart to try again.', 'bad');
    this.refreshHUD();
  },

  // The partner left during a gate: take over their individual questions so the drill can't get stuck
  mergeGate(){
    const g = this.s.gate;
    if(!g) return;
    const mine = (g.pending[this.me] || []).filter(id => !this.quizDone.has(id));
    (g.pending[this.other] || []).forEach(id => {
      if(!this.quizDone.has(id) && !mine.includes(id)) mine.push(id);
    });
    g.pending = {[this.me]: mine};
    if(!mine.length) this.endGate(); else this.refreshHUD();
  },

  // ---------- The dialog (runs every frame on both laptops) ----------

  // Open, change or close the dialog so it matches the current state (dead, a gate, or nothing)
  syncQuiz(){
    const g = this.s.gate;
    let want = null, key = null;
    if(this.s.dead) key = '(dead)';
    else if(g){
      const mine = (g.pending[this.me] || []).filter(id => !this.quizDone.has(id));
      want = mine[0] || null;
      key = want || '(waiting)';
    }
    if(key === this.quizShown){ if(key) this.updateQuizHealth(); return; }
    this.quizShown = key;
    if(key === '(dead)') this.openDeath();
    else if(key) this.openQuiz(want);
    else this.closeQuiz();
  },

  // Health readout in the dialog header: number + bar, flashing red whenever it drops. The health is shared by both players.
  updateQuizHealth(){
    const h = this.s.health, mine = h[this.me];
    const text = this.team() ? `Team health (shared): ${mine}` : `Your health: ${mine}`;
    const el = $('quizHealth'), fill = $('quizBarFill');
    if(this.quizHealthText !== text){
      this.quizHealthText = text;
      el.textContent = text;
      if(this.quizLastHp != null && mine < this.quizLastHp){
        el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
      }
    }
    this.quizLastHp = mine;
    const pct = Math.max(0, Math.min(100, mine));
    fill.style.width = pct + '%';
    fill.classList.toggle('mid', pct <= 60 && pct > 30);
    fill.classList.toggle('low', pct <= 30);
  },

  // Game over card: health reached 0. Restarting restarts the partner's game too.
  openDeath(){
    const dead = this.s.dead, body = $('quizBody');
    const msg = !this.team() ? 'Your health reached 0. You have to restart the game.'
              : 'The team\u2019s shared health reached 0. You and your partner both have to restart the game.';
    body.replaceChildren();
    $('quiz').hidden = false;
    $('quizTitle').textContent = 'Game over';
    this.pointerTarget = null; this.player.body.setVelocity(0);
    this.quizState = null;
    this.quizHealthText = null; this.quizLastHp = null; this.updateQuizHealth();
    const btn = mk('button', {type:'button', id:'quizSubmit', textContent:'Restart game'});
    btn.addEventListener('click', () => restartDrill());   // main.js
    // Download the report before restarting: restarting clears it (report.js)
    const dl = fmt => { const b = mk('button', {type:'button', className:'quiz-secondary',
      textContent: fmt === 'doc' ? 'Download report (Word)' : 'Download report (Markdown)'}); b.addEventListener('click', () => downloadReport(fmt)); return b; };
    body.append(mk('p', {className:'quiz-text', textContent: msg}),
                mk('p', {className:'quiz-text', textContent:'Download your report to review your mistakes before you restart.'}),
                mk('div', {className:'btns'}, dl('doc'), dl('md')), btn);
    if('speechSynthesis' in window) speechSynthesis.cancel();
    speakText('Game over. ' + msg);
    setTimeout(() => btn.focus(), 0);
  },

    // Show question qid, or the "waiting for your partner" card when qid is null
  openQuiz(qid){
    const body = $('quizBody'), val = v => typeof v === 'function' ? v(this.me, this.team()) : v;
    body.replaceChildren();
    $('quiz').hidden = false;
    this.pointerTarget = null; this.player.body.setVelocity(0);
    this.quizHealthText = null; this.quizLastHp = null; this.updateQuizHealth();
    let focusEl, spoken;
    // A photo the player just opened (showPic in awareness.js) is described before the question
    const photo = this.photoNote && Date.now() - this.photoNote.t < 4000 ? this.photoNote.text : null;
    this.photoNote = null;

    if(!qid){
      const who = this.team() ? pname(this.other) : 'your partner';
      $('quizTitle').textContent = `Waiting for ${who}`;
      const msg = `${who} is answering a question on their screen. Ask them to read it out, and talk it over; the drill continues once they are done.`;
      // If their question has an ALERT (like the NaOH spill), show it here too so both players see what just happened
      const theirQ = this.s.gate && QUIZ[((this.s.gate.pending || {})[this.other] || [])[0]];
      if(theirQ && theirQ.alert) body.append(mk('p', {className:'quiz-alert', role:'alert', textContent:val(theirQ.alert)}));
      body.append(mk('p', {className:'quiz-text'}, mk('strong', {textContent:'Collaborate! '}), msg));
      this.quizState = null;
      focusEl = $('quizCard'); spoken = `${theirQ && theirQ.alert ? val(theirQ.alert) + '. ' : ''}Waiting for ${who}. Collaborate! ${msg}`;
    } else {
      const q = QUIZ[qid];
      $('quizTitle').textContent = val(q.title);
      const form = mk('form', {id:'quizForm', noValidate:true});
      form.addEventListener('submit', ev => { ev.preventDefault(); this.submitQuiz(); });

      const link = q.link && mk('p', {id:'quizLink', className:'quiz-text'}, extLink(q.link.href, q.link.text));
      if(q.alert) form.append(mk('p', {className:'quiz-alert', role:'alert', textContent:val(q.alert)}));   // e.g. "ALERT: Maya spills NaOH..."
      if(q.preface && q.kind !== 'info') form.append(mk('p', {id:'quizPreface', className:'quiz-text quiz-preface', textContent: val(q.preface)}));

      if(q.kind === 'info'){
        const parts = [];
        if(q.preface) parts.push(mk('p', {className:'quiz-text quiz-preface', textContent: val(q.preface)}));
        if(q.text) parts.push(mk('p', {className:'quiz-text', textContent: val(q.text)}));
        if(link) parts.push(link);
        if(q.links) parts.push(mk('ul', {className:'quiz-links'}, q.links.map(l =>
          mk('li', {}, extLink(l.href, l.text)))));
        if(q.image) parts.push(mk('a', {href:q.image.src, target:'_blank', rel:'noopener'},
          mk('img', {className:'quiz-poster', src:q.image.src, alt:q.image.alt})));
        // Focus goes to this block (not the Continue button) so the whole text is read in one go
        const info = mk('div', {id:'quizInfo', tabIndex:-1}, ...parts);
        form.append(info);
        focusEl = info;
        this.quizState = {qid, solved:true};
        spoken = [val(q.title), q.preface && val(q.preface), q.text && val(q.text),
                  q.links && 'Links: ' + q.links.map(l => l.text).join(', '),
                  q.image && 'The spill response poster is shown below.'].filter(Boolean).join('. ');
      } else {
        this.quizState = {qid, solved:false};
        let field;
        if(q.kind === 'accessibility-map'){
          field = mk('div', {className:'accessibility-field'},
            mk('p', {className:'quiz-preface', textContent:q.lead || ''}),
            mk('p', {className:'quiz-prompt', textContent:q.prompt}),
            mk('p', {className:'quiz-instr', textContent:'Choose a marker, then click or tap a location; zoom will focus on your last clicked location. Keyboard: focus the map, use arrow keys to position the dot (hold Shift to move farther), then press Enter. Add a note for each location.'}));
          const map = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          map.setAttribute('class', 'accessibility-map'); map.setAttribute('viewBox', `0 0 ${W} ${H}`);
          map.setAttribute('role', 'img'); map.setAttribute('aria-label', 'Simplified lab floor plan. Select a marker and click a location to place it.');
          map.setAttribute('tabindex', '0');
          const svg = (name, attrs) => { const e = document.createElementNS('http://www.w3.org/2000/svg', name); Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v)); map.append(e); return e; };
          svg('rect',{x:0,y:0,width:W,height:H,fill:'#fff'});
          svg('rect',{x:TROUGH.x,y:TROUGH.y,width:TROUGH.w,height:TROUGH.h,fill:'var(--trough)'});
          for(let y=TROUGH.y;y<TROUGH.y+TROUGH.h;y+=7) svg('line',{x1:TROUGH.x,y1:y,x2:TROUGH.x+5,y2:y+7,stroke:'var(--line)','stroke-width':1,opacity:.55});
          const objectFill={hood:'var(--hood)',flam:'var(--flam)',wash:'var(--wash)',cab:'var(--cab)',hot:'var(--flam)',cold:'var(--cab)',corr:'var(--hood)',computer:'var(--computer)',cubby:'var(--obj)',bench:'var(--obj)',equip:'var(--obj)',table:'var(--obj)'};
          const objectStroke={hood:'var(--yellow)',flam:'var(--red)',wash:'var(--green)',cab:'var(--blue)',hot:'var(--red)',corr:'var(--yellow)'};
          UTILS.forEach(([x,y])=>svg('circle',{cx:x,cy:y,r:UTILITY_RADIUS,fill:'none',stroke:'var(--line)','stroke-width':1.5,opacity:.7}));
          WALLS.forEach(([x,y,w,h])=>svg('rect',{x,y,width:w,height:h,fill:'#30343b'}));
          OBJ.filter(o=>o.mapVisible!==false).forEach(o=>{
            svg('rect',{x:o.x,y:o.y,width:o.w,height:o.h,fill:objectFill[o.kind]||'var(--obj)',stroke:objectStroke[o.kind]||'var(--line)','stroke-width':objectStroke[o.kind]?3:1.5});
            if(o.label){
              const g=svg('g',{transform:o.h>o.w*1.5?`rotate(-90 ${o.x+o.w/2} ${o.y+o.h/2})`:''});
              const t=document.createElementNS('http://www.w3.org/2000/svg','text'), lines=o.label.split('\n'), fs=(o.w<30||o.h<20)&&o.h<=o.w*1.5?11:14;
              t.setAttribute('x',o.x+o.w/2);t.setAttribute('y',o.y+o.h/2);t.setAttribute('fill','var(--ink)');t.setAttribute('font-family','Atkinson Hyperlegible, sans-serif');t.setAttribute('font-size',fs);t.setAttribute('font-weight','bold');t.setAttribute('text-anchor','middle');t.setAttribute('dominant-baseline','central');
              lines.forEach((line,j)=>{const s=document.createElementNS('http://www.w3.org/2000/svg','tspan');s.setAttribute('x',o.x+o.w/2);s.setAttribute('dy',j===0?`${-(lines.length-1)*.5}em`:'1em');s.textContent=line;t.append(s);});g.append(t);
            }
          });
          const {x:kitX,y:kitY,w:kitW,h:kitH,label:kitLabel}=KIT_MARKER;
          svg('rect',{x:kitX,y:kitY,width:kitW,height:kitH,fill:'var(--paper)',stroke:'var(--line)','stroke-width':2});
          const kitText=svg('text',{x:kitX+kitW/2,y:kitY+kitH/2,fill:'var(--ink)','font-size':13,'font-weight':'bold','text-anchor':'middle','dominant-baseline':'central'});kitText.textContent=kitLabel;
          const troughLabel=svg('text',{x:TROUGH.x+TROUGH.w/2,y:TROUGH.y+TROUGH.h/2,fill:'var(--ink)','font-size':14,'font-weight':'bold','text-anchor':'middle','dominant-baseline':'central'});troughLabel.textContent=TROUGH.label;
          const {x:aidX,y:aidY,size:aidSize,box:aidBox}=FIRST_AID;
          svg('rect',{x:aidX-(aidBox-aidSize)/2,y:aidY-(aidBox-aidSize)/2,width:aidBox,height:aidBox,fill:'var(--paper)',stroke:'var(--red)','stroke-width':2});
          svg('rect',{x:aidX+aidSize/3,y:aidY,width:aidSize/3,height:aidSize,fill:'var(--red)'});
          svg('rect',{x:aidX,y:aidY+aidSize/3,width:aidSize,height:aidSize/3,fill:'var(--red)'});
          EXITS.forEach(e=>svg('path',{d:`M ${e.x-8} ${e.y-6} L ${e.x+8} ${e.y-6} L ${e.x} ${e.y+6} Z`,fill:'var(--green)'}));
          const dots = [null,null], markers = [0,1].map(i=>svg('g',{class:'accessibility-marker',visibility:'hidden','aria-hidden':'true','pointer-events':'none'}));
          markers.forEach((g,i)=>{
            const c=document.createElementNS('http://www.w3.org/2000/svg','circle'); c.setAttribute('r','18'); c.setAttribute('fill',i?'#8b3fc6':'#c0392b'); c.setAttribute('stroke','#fff'); c.setAttribute('stroke-width','5'); g.append(c);
            const t=document.createElementNS('http://www.w3.org/2000/svg','text'); t.textContent=String(i+1); t.setAttribute('text-anchor','middle'); t.setAttribute('dominant-baseline','central'); t.setAttribute('fill','#fff'); t.setAttribute('font-size','22'); t.setAttribute('font-weight','bold'); g.append(t);
          });
          let active=0;
          const choices=mk('div',{className:'accessibility-marker-choices'},...['Place dot 1','Place dot 2'].map((label,i)=>mk('button',{type:'button',textContent:label,'aria-pressed':i===0?'true':'false',onclick:()=>{active=i;choices.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i?'true':'false'));map.focus();}})));
          let mapZoom=1, zoomFocus=[W/2,H/2];
          const zoomStatus=mk('span',{className:'accessibility-zoom-status','aria-live':'polite',textContent:'100%'});
          const setMapZoom=(zoom)=>{mapZoom=Math.max(1,Math.min(3,zoom));const vw=W/mapZoom,vh=H/mapZoom;const x=Math.max(0,Math.min(W-vw,zoomFocus[0]-vw/2)),y=Math.max(0,Math.min(H-vh,zoomFocus[1]-vh/2));map.setAttribute('viewBox',`${x} ${y} ${vw} ${vh}`);zoomStatus.textContent=`${Math.round(mapZoom*100)}%`;zoomOut.disabled=mapZoom<=1;zoomIn.disabled=mapZoom>=3;};
          const zoomOut=mk('button',{type:'button',className:'accessibility-zoom-button',textContent:'−','aria-label':'Zoom out',onclick:()=>setMapZoom(mapZoom/1.25)});
          const zoomIn=mk('button',{type:'button',className:'accessibility-zoom-button',textContent:'+','aria-label':'Zoom in',onclick:()=>setMapZoom(mapZoom*1.25)});
          zoomOut.disabled=true;
          const zoomControls=mk('div',{className:'accessibility-map-controls',role:'group','aria-label':'Map zoom controls'},zoomOut,zoomStatus,zoomIn);
          const updateDot=(x,y)=>{dots[active]=[Math.max(0,Math.min(W,x)),Math.max(0,Math.min(H,y))];zoomFocus=dots[active];markers[active].setAttribute('transform',`translate(${dots[active][0]} ${dots[active][1]})`);markers[active].setAttribute('visibility','visible');if(mapZoom>1)setMapZoom(mapZoom);};
          const place=(ev)=>{const ctm=map.getScreenCTM();if(!ctm)return;const p=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(ctm.inverse());updateDot(p.x,p.y);};
          map.addEventListener('click',place);
          map.addEventListener('keydown',ev=>{const step=ev.shiftKey?30:10, p=dots[active]||[W/2,H/2];let [x,y]=p;if(ev.key==='ArrowLeft')x-=step;else if(ev.key==='ArrowRight')x+=step;else if(ev.key==='ArrowUp')y-=step;else if(ev.key==='ArrowDown')y+=step;else if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();updateDot(x,y);return;}else return;ev.preventDefault();updateDot(x,y);});
          const notes=mk('div',{className:'accessibility-notes'},...['1','2'].map(i=>{
            const id='accessibilityNote'+i, input=mk('textarea',{id,name:'accessibilityNote',className:'quiz-input',rows:2,maxLength:500,placeholder:`Describe the accessibility issue at dot ${i}…`});
            return mk('div',{className:'accessibility-note'},mk('label',{htmlFor:id,className:'quiz-prompt',textContent:`Dot ${i} — what is the barrier?`}),input);
          }));
          field.append(choices,zoomControls,map,notes); focusEl=choices.querySelector('button');
          this.quizState={qid,solved:false,mapDots:dots};
          spoken=[val(q.title),q.prompt,'Place two dots on the map, then describe the barrier at each location.'].join('. ');
        } else if(q.kind === 'text'){
          const input = mk(q.long ? 'textarea' : 'input', {id:'quizText', name:'ans', className:'quiz-input', autocomplete:'off'});
          if(q.long) input.rows = 5; else input.type = 'text';
          field = mk('div', {}, mk('label', {htmlFor:'quizText', className:'quiz-prompt'},
                                   q.lead && mk('strong', {textContent:q.lead + ' '}), q.prompt), link, input);
          focusEl = input;
          if(q.preface) input.setAttribute('aria-describedby', 'quizPreface');
          spoken = [val(q.title), q.preface && val(q.preface), (q.lead ? q.lead + ' ' : '') + q.prompt].filter(Boolean).join('. ');
        } else {
          const multi = q.kind === 'multi';
          field = mk('fieldset', {className:'quiz-fieldset'},
            mk('legend', {className:'quiz-prompt', textContent:q.prompt}), link,
            mk('p', {id:'quizInstr', className:'quiz-instr', textContent: multi ? 'Check all that apply.' : 'Mark only one oval.'}),   // 5d: id
            q.options.map((txt, i) => mk('div', {className:'quiz-opt'},
              mk('input', {type: multi ? 'checkbox' : 'radio', name:'ans', value:String(i), id:'quizOpt' + i}),
              mk('label', {htmlFor:'quizOpt' + i}, txt,
                multi && mk('span', {className:'sr', textContent:` (option ${i + 1} of ${q.options.length})`})))));
          field.setAttribute('aria-describedby',
            [q.preface && 'quizPreface', q.link && 'quizLink', 'quizInstr'].filter(Boolean).join(' '));
          focusEl = field.querySelector('input');
          spoken = [val(q.title), q.preface && val(q.preface), q.prompt, (multi ? 'Check all that apply.' : 'Choose one.'),
                    'Options: ' + q.options.map((o, i) => `${i + 1}, ${o}`).join('. ')].filter(Boolean).join('. ');
        }
        form.append(field);
      }
      const feedback = mk('p', {id:'quizFeedback', className:'quiz-feedback quiz-feedback-empty'});
      feedback.setAttribute('role', 'alert');
      const submit = mk('button', {type:'submit', id:'quizSubmit', textContent: q.kind === 'info' ? 'Continue' : 'Submit answer'});
      form.append(feedback, submit);
      body.append(form);
    }

    // The ALERT (if the question has one) is read out first
    if(qid && QUIZ[qid].alert) spoken = val(QUIZ[qid].alert) + '. ' + spoken;

    // Photo description: first in the dialog's reading order, as the dialog's description, and spoken first
    if(photo){
      body.prepend(mk('p', {id:'quizPhotoNote', className:'sr', textContent:photo}));
      $('quizCard').setAttribute('aria-describedby', 'quizPhotoNote');
      spoken = photo + '. ' + spoken;
    } else $('quizCard').removeAttribute('aria-describedby');

    if('speechSynthesis' in window) speechSynthesis.cancel();
    if(spoken) speakText(spoken);
    setTimeout(() => focusEl && focusEl.focus(), 0);
  },

  closeQuiz(){
    $('quiz').hidden = true;
    $('quizCard').removeAttribute('aria-describedby');
    $('quizBody').replaceChildren();
    this.quizState = null;
    this.input.keyboard.resetKeys();     // keys released while the dialog had focus
    $('game').focus();
  },

  // Show a message under the question. kind: 'good', 'bad' or 'warn'
  quizNote(msg, kind){
    const fb = $('quizFeedback');
    fb.className = 'quiz-feedback ' + kind;
    fb.hidden = false;
    fb.textContent = '';
    const icon = kind === 'good' ? '\u2713 ' : kind === 'bad' ? '\u2717 ' : '';
    requestAnimationFrame(() => fb.textContent = icon + msg);   // clear first so a repeated message is announced again
  },

  // The Submit / Continue button
  submitQuiz(){
    const st = this.quizState;
    if(!st) return;
    const q = QUIZ[st.qid], form = $('quizForm');
    if(st.solved) return this.quizContinue();

    let ok, answer, dotLocations, picked=[];
    if(q.kind === 'accessibility-map'){
      const dots=st.mapDots, notes=[...form.querySelectorAll('textarea[name="accessibilityNote"]')].map(x=>x.value.trim());
      if(dots.some(p=>!p)) return this.quizNote('Place both dots on the map before submitting.', 'warn');
      if(notes.some(n=>!n)) return this.quizNote('Write a short note for each dot before submitting.', 'warn');
      dotLocations=dots.map(accessibilityDotLocation);
      answer=notes.map((note,i)=>`Dot ${i+1} — ${dotLocations[i]}: ${note}`);
      ok=true;
    } else if(q.kind === 'text'){
      const v = answer = form.elements.ans.value.trim();
      if(!v) return this.quizNote('Please type an answer before submitting.', 'warn');
      ok = q.accept ? q.accept.test(v) : true;
    } else {
      picked = [...form.querySelectorAll('input[name="ans"]:checked')].map(i => +i.value).sort((a, b) => a - b);
      answer = picked;
      if(!picked.length) return this.quizNote(q.kind === 'multi' ? 'Select at least one answer.' : 'Select one answer.', 'warn');
      const want = [].concat(q.correct).sort((a, b) => a - b);
      ok = picked.length === want.length && picked.every((v, i) => v === want[i]);
    }

    const title = typeof q.title === 'function' ? q.title(this.me, this.team()) : q.title;
    const details = [`Question: ${title}`, q.prompt && `Prompt: ${q.prompt}`].filter(Boolean);
    if(q.kind === 'text'){
      details.push(`Response: ${answer}`);
      details.push(q.accept ? `Answer check: ${ok ? 'accepted' : 'not accepted'}.`
                            : 'Answer check: recorded; no automatic answer key is configured.');
    }else if(q.kind === 'accessibility-map'){
      details.push(...answer);
    }else if(q.options){
      const correct = [].concat(q.correct);
      q.options.forEach((option, index) => {
        const selected = picked.includes(index), isCorrect = correct.includes(index);
        const status = selected
          ? (isCorrect ? 'selected; correct answer' : 'selected; incorrect option')
          : (isCorrect ? 'not selected; correct answer missed' : 'not selected; incorrect option');
        details.push(`Option ${index + 1} (${status}): ${option}`);
      });
      details.push(`Answer key: ${correct.map(index => `${index + 1}. ${q.options[index]}`).join('; ')}`);
    }

    if(ok){
      st.solved = true;
      if(q.kind === 'text' || q.kind === 'accessibility-map'){
        const mapSvg = q.kind === 'accessibility-map' ? captureAccessibilityMap(form.querySelector('.accessibility-map')) : null;
        quizAnswers.push({qid:st.qid, pn:this.me, text:answer, mapSvg, dotLocations});   // report.js
      }
      form.querySelectorAll('input,textarea').forEach(i => i.disabled = true);
      if(q.kind === 'accessibility-map'){
        form.querySelectorAll('.accessibility-marker-choices button').forEach(b => b.disabled = true);
        form.querySelector('.accessibility-map').style.pointerEvents = 'none';
      }
      $('quizSubmit').textContent = 'Continue';
      const msg = q.kind === 'accessibility-map' ? 'Thanks for documenting the two accessibility barriers.'
                : q.accept || q.kind !== 'text' ? 'Correct.' : 'Thanks for your reflection.';
      this.quizNote(msg, 'good');
      details.push(`Result: ${msg}`);
      st.reportSummary = msg;
      st.reportDetails = details;
      if(q.kind !== 'text' || q.accept) log(msg, 'good', details);
      $('quizSubmit').focus();
      return;
    }

    // Wrong: lose health (the host applies it) and try again
    const both = this.team();   // the health bar is shared, so in two-player mode every wrong answer costs both players
    const affectedPlayers = both ? [1, 2] : [this.me];
    const healthBefore = Object.fromEntries(affectedPlayers.map(pn => [pn, this.s.health[pn]]));
    details.push(`Deduction: -${QUIZ_PENALTY} health${both ? ' for both players' : ''}.`);
    affectedPlayers.forEach(pn => details.push(
      `${both ? pname(pn) : 'Health'}: ${healthBefore[pn]} -> ${Math.max(0, healthBefore[pn] - QUIZ_PENALTY)}.`
    ));
    details.push('Result: incorrect; review the answer and try again.');
    const summary = `Incorrect. ${both ? 'Both players lose' : 'You lose'} ${QUIZ_PENALTY} health.`;
    if(this.guest) send({t:'quizwrong', qid:st.qid, answer, summary, details});
    else this.quizWrong(this.me, st.qid, answer);
    // Playing alone or hosting, the new health is known right away; a guest sees it once the host's snapshot arrives
    const now = this.guest ? '' : ` Your health is now ${this.s.health[this.me]}.`;
    const msg = `${summary}${now} Review your answer and try again.`;
    this.quizNote(msg, 'bad');
    log(msg, 'bad', details);
    beep(220, .25);
    this.cameras.main.shake(180, .004);
    this.updateQuizHealth();
  },

  // Correct answer acknowledged: tell the host and move to the next question
  quizContinue(){
    const st = this.quizState;
    if(!st) return;
    this.quizState = null;
    this.quizDone.add(st.qid);          // so a snapshot from before the host heard about it doesn't reopen it
    if(this.guest) send({t:'quizok', qid:st.qid, summary:st.reportSummary, details:st.reportDetails});
    else this.quizOk(this.me, st.qid);
  },
};
