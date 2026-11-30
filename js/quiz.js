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
    if(e.shiftKey && (a === first || a === $('quizCard'))){ e.preventDefault(); last.focus(); }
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
      const own = team ? ((pn === 1 ? cfg.A : cfg.B) || []) : [...(cfg.A || []), ...(cfg.B || [])];
      pending[pn] = [...own, ...(cfg.shared || [])];
    }
    if(!Object.values(pending).some(list => list.length)) return false;
    this.s.gate = {key, pending};
    this.s.timer = null; this.s.timerFailed = false; this.s.warned = false;
    this.stopAlarm();
    this.refreshHUD();
    return true;
  },

  // Every player has answered: carry on with the next step
  endGate(){
    this.s.gate = null;
    this.enterStep();
  },

  // Player pn finished a question (host / single player)
  quizOk(pn, qid){
    const g = this.s.gate;
    if(!g) return;
    g.pending[pn] = (g.pending[pn] || []).filter(id => id !== qid);
    if(this.players().every(n => !(g.pending[n] || []).length)) this.endGate();
    else this.refreshHUD();
  },

  // Player pn answered wrong (host / single player): shared questions cost both players, the rest only pn
  quizWrong(pn, qid){
    const q = QUIZ[qid], h = this.s.health;
    if(!q || !this.s.gate) return;
    const both = q.scope === 'shared' && this.team();
    (both ? [1, 2] : [pn]).forEach(n => h[n] = Math.max(0, h[n] - QUIZ_PENALTY));
    if(this.team())
      say(both ? `${pname(pn)} answered a shared question incorrectly. Both players lose ${QUIZ_PENALTY} health.`
               : `${pname(pn)} answered a question incorrectly and loses ${QUIZ_PENALTY} health.`, 'bad', 3 - pn);
    this.refreshHUD();
  },

  // The partner left during a gate: take over their individual questions so the drill can't get stuck
  mergeGate(){
    const g = this.s.gate;
    if(!g) return;
    const mine = (g.pending[this.me] || []).filter(id => !this.quizDone.has(id));
    (g.pending[this.other] || []).forEach(id => {
      if(QUIZ[id].scope !== 'shared' && !this.quizDone.has(id) && !mine.includes(id)) mine.push(id);
    });
    g.pending = {[this.me]: mine};
    if(!mine.length) this.endGate(); else this.refreshHUD();
  },

  // ---------- The dialog (runs every frame on both laptops) ----------

  // Open, change or close the dialog so it matches the current gate
  syncQuiz(){
    const g = this.s.gate;
    let want = null, key = null;
    if(g){
      const mine = (g.pending[this.me] || []).filter(id => !this.quizDone.has(id));
      want = mine[0] || null;
      key = want || '(waiting)';
    }
    if(key === this.quizShown){ if(key) this.updateQuizHealth(); return; }
    this.quizShown = key;
    if(key) this.openQuiz(want); else this.closeQuiz();
  },

  updateQuizHealth(){
    const h = this.s.health;
    const text = this.team() ? `Your health: ${h[this.me]}  \u00B7  ${pname(this.other)}: ${h[this.other]}` : `Your health: ${h[this.me]}`;
    if(this.quizHealthText !== text){ this.quizHealthText = text; $('quizHealth').textContent = text; }
  },

  // Show question qid, or the "waiting for your partner" card when qid is null
  openQuiz(qid){
    const body = $('quizBody'), val = v => typeof v === 'function' ? v(this.me, this.team()) : v;
    body.replaceChildren();
    $('quiz').hidden = false;
    this.pointerTarget = null; this.player.body.setVelocity(0);
    this.quizHealthText = null; this.updateQuizHealth();
    let focusEl, spoken;

    if(!qid){
      const who = this.team() ? pname(this.other) : 'your partner';
      $('quizTitle').textContent = `Waiting for ${who}`;
      const msg = `${who} is answering a question. Talk it over with them; the drill continues once they are done.`;
      body.append(mk('p', {className:'quiz-text', textContent: msg}));
      this.quizState = null;
      focusEl = $('quizCard'); spoken = `Waiting for ${who}. ${msg}`;
    } else {
      const q = QUIZ[qid];
      $('quizTitle').textContent = val(q.title);
      const form = mk('form', {id:'quizForm', noValidate:true});
      form.addEventListener('submit', ev => { ev.preventDefault(); this.submitQuiz(); });
      const link = q.link && mk('p', {className:'quiz-text'}, q.link.text + ' ',
                                 mk('a', {href:q.link.href, target:'_blank', rel:'noopener', textContent:q.link.href}));
      if(q.preface) form.append(mk('p', {className:'quiz-text quiz-preface', textContent: val(q.preface)}));

      if(q.kind === 'info'){
        form.append(...[mk('p', {className:'quiz-text', textContent: val(q.text)}), link].filter(Boolean));
        this.quizState = {qid, solved:true};
        spoken = [val(q.title), q.preface && val(q.preface), val(q.text)].filter(Boolean).join('. ');
      } else {
        this.quizState = {qid, solved:false};
        let field;
        if(q.kind === 'text'){
          const input = mk(q.long ? 'textarea' : 'input', {id:'quizText', name:'ans', className:'quiz-input', autocomplete:'off'});
          if(q.long) input.rows = 5; else input.type = 'text';
          field = mk('div', {}, mk('label', {htmlFor:'quizText', className:'quiz-prompt', textContent:q.prompt}), link, input);
          focusEl = input;
          spoken = [val(q.title), q.preface && val(q.preface), q.prompt].filter(Boolean).join('. ');
        } else {
          const multi = q.kind === 'multi';
          field = mk('fieldset', {className:'quiz-fieldset'},
            mk('legend', {className:'quiz-prompt', textContent:q.prompt}), link,
            mk('p', {className:'quiz-instr', textContent: multi ? 'Check all that apply.' : 'Mark only one oval.'}),
            q.options.map((txt, i) => mk('div', {className:'quiz-opt'},
              mk('input', {type: multi ? 'checkbox' : 'radio', name:'ans', value:String(i), id:'quizOpt' + i}),
              mk('label', {htmlFor:'quizOpt' + i, textContent:txt}))));
          focusEl = field.querySelector('input');
          spoken = [val(q.title), q.preface && val(q.preface), q.prompt, (multi ? 'Check all that apply.' : 'Choose one.'),
                    'Options: ' + q.options.map((o, i) => `${i + 1}, ${o}`).join('. ')].filter(Boolean).join('. ');
        }
        form.append(field);
      }
      const feedback = mk('p', {id:'quizFeedback', className:'quiz-feedback', hidden:true});
      feedback.setAttribute('role', 'alert');
      const submit = mk('button', {type:'submit', id:'quizSubmit', textContent: q.kind === 'info' ? 'Continue' : 'Submit answer'});
      form.append(feedback, submit);
      body.append(form);
      if(q.kind === 'info') focusEl = submit;
    }

    if('speechSynthesis' in window) speechSynthesis.cancel();
    if(spoken) speakText(spoken);
    setTimeout(() => focusEl && focusEl.focus(), 0);
  },

  closeQuiz(){
    $('quiz').hidden = true;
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

    let ok;
    if(q.kind === 'text'){
      const v = form.elements.ans.value.trim();
      if(!v) return this.quizNote('Please type an answer before submitting.', 'warn');
      ok = q.accept ? q.accept.test(v) : true;
    } else {
      const picked = [...form.querySelectorAll('input[name="ans"]:checked')].map(i => +i.value).sort((a, b) => a - b);
      if(!picked.length) return this.quizNote(q.kind === 'multi' ? 'Select at least one answer.' : 'Select one answer.', 'warn');
      const want = [].concat(q.correct).sort((a, b) => a - b);
      ok = picked.length === want.length && picked.every((v, i) => v === want[i]);
    }

    if(ok){
      st.solved = true;
      form.querySelectorAll('input,textarea').forEach(i => i.disabled = true);
      $('quizSubmit').textContent = 'Continue';
      const msg = q.accept || q.kind !== 'text' ? 'Correct.' : 'Thanks for your reflection.';
      this.quizNote(msg, 'good');
      if(q.kind !== 'text' || q.accept) log('Correct.', 'good');
      $('quizSubmit').focus();
      return;
    }

    // Wrong: lose health (the host applies it) and try again
    const both = q.scope === 'shared' && this.team();
    if(this.guest) send({t:'quizwrong', qid:st.qid}); else this.quizWrong(this.me, st.qid);
    const msg = `Incorrect. ${both ? 'Both players lose' : 'You lose'} ${QUIZ_PENALTY} health. Review your answer and try again.`;
    this.quizNote(msg, 'bad');
    log(msg, 'bad');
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
    if(this.guest) send({t:'quizok', qid:st.qid}); else this.quizOk(this.me, st.qid);
  },
};
