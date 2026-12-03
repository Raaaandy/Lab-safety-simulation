// feedback.js: everything the player reads or hears.
// All game messages go through log(), which writes to the event log (announced by
// screen readers) and reads it aloud. Never show information only on the canvas.

// Settings (checkboxes in the side panel)
let speak = false, guide = true, sound = true;
let lastSpoken = '', heardGesture = false;
// Every logged message with its time, for the downloadable report (report.js). Cleared when the drill restarts.
const eventHistory = [];
let currentEventTimeout = 0;

function bindSettings(){
  const checkboxes = [
    $('optSpeak'), $('optGuide'), $('optSound')
  ];
  checkboxes.forEach(input => {
    input.addEventListener('keydown', e => {
      if(e.key !== 'Enter' && e.code !== 'Space') return;
      e.stopPropagation();
      e.preventDefault();
      if(!e.repeat) input.click();
    });
  });
  $('optSpeak').onchange = e => {
    speak = e.target.checked;
    if(!speak){
      lastSpoken = '';
      if('speechSynthesis' in window) speechSynthesis.cancel();
    }
  };
  $('optGuide').onchange = e => guide = e.target.checked;
  $('optSound').onchange = e => sound = e.target.checked;
  speak = $('optSpeak').checked;
  guide = $('optGuide').checked;
  sound = $('optSound').checked;
}

// Main message path. Every message goes to the event log in the side panel, screen readers (via the hidden #sr region)
// and read-aloud speech. What else it does depends on cls:
//   'good' / 'bad'            a short result banner under the task in the Current Task bar (cleared after a few seconds)
//   'task' / 'urgent-task'    the instruction for the current step. The Current Task bar always shows the current task,
//                             and refreshHUD() (render.js) keeps it up to date, so nothing more is needed here.
//   anything else (null, 'info', 'urgent')   dialogue, object notes, hints, alerts: shown in the "Dialogue and Notes" box in
//                             the side panel (or under the task, if the side panel is hidden). It never replaces the task.
function appendEventMessage(container, msg, cls){
  if(cls === 'good' || cls === 'bad'){
    container.append(document.createTextNode('- '));
    const icon = document.createElement('span');
    icon.className = 'feedback-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = cls === 'good' ? '✓' : '✗';
    container.append(icon, document.createTextNode(' '));
  }
  container.append(document.createTextNode(msg));
}

function log(msg, cls, details=[]){
  eventHistory.push({time:Date.now(), msg, cls, details});
  const li = document.createElement('li');
  if(cls) li.classList.add(cls === 'urgent-task' ? 'urgent' : cls);
  appendEventMessage(li, msg, cls);
  li.dataset.exportText = JSON.stringify([msg, ...details]);
  if(details.length){
    const list = document.createElement('ul');
    list.className = 'event-details';
    details.forEach(detail => {
      const item = document.createElement('li');
      item.textContent = detail;
      list.append(item);
    });
    li.append(list);
  }
  $('log').prepend(li);
  if(cls === 'good' || cls === 'bad') showLatestFeedback(msg, cls);
  else if(cls !== 'task' && cls !== 'urgent-task') showInfo(msg);
  announce(msg);
  speakText(msg);
}

function showLatestFeedback(msg, cls){
  const feedback = $('latestFeedback');
  feedback.replaceChildren();
  appendEventMessage(feedback, msg, cls);
  feedback.classList.remove('good', 'bad', 'info');
  feedback.classList.add(cls);
  feedback.hidden = false;
  clearTimeout(currentEventTimeout);
  currentEventTimeout = setTimeout(clearLatestFeedback, 7000);
}

function clearLatestFeedback(){
  const feedback = $('latestFeedback');
  feedback.hidden = true;
  feedback.replaceChildren();
  feedback.classList.remove('good', 'bad', 'info');
}

// The Current Task bar above the map. It only ever shows the task the player should do next (called by refreshHUD in render.js).
function setCurrentTask(text, urgent){
  const bar = $('latest'), message = $('latestMsg');
  bar.classList.toggle('urgent', !!urgent);
  if(message.textContent === text) return;
  message.textContent = text;
  bar.classList.remove('flash');
  void bar.offsetWidth;
  bar.classList.add('flash');
}

const INFO_PLACEHOLDER = 'Press E next to Maya, Aditi or an object to read what they say or its safety note here.';

// Dialogue, object notes and hints go in the side panel, so they never push the current task out of the Current Event bar.
// With the side panel hidden there is no box to show, so the message appears briefly under the task instead.
function showInfo(msg){
  const box = $('infoBox'), text = $('infoMsg');
  text.textContent = msg;
  text.classList.remove('empty');
  box.classList.remove('flash');
  void box.offsetWidth;
  box.classList.add('flash');
  if($('main').classList.contains('panel-hidden')) showLatestFeedback(msg, 'info');
}

// A new drill starts with an empty box
function resetInfo(){
  const text = $('infoMsg');
  text.textContent = INFO_PLACEHOLDER;
  text.classList.add('empty');
  $('infoBox').classList.remove('flash');
}

// Short screen-reader-only cues that don't need a log entry (nearby object, timer warning)
function announce(msg){
  const sr = $('sr'), p = document.createElement('p');
  p.textContent = msg;
  sr.appendChild(p);
  while(sr.children.length > 6) sr.removeChild(sr.firstChild);
}

// Read aloud. Messages queue up instead of cutting each other off.
function speakText(msg){
  lastSpoken = msg;
  if(!speak || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(msg);
  u.lang = 'en-US'; u.rate = 1.05;
  speechSynthesis.speak(u);
}

// Browsers block speech until the first key press or tap, so repeat the last message then.
function firstGesture(){
  if(heardGesture) return;
  heardGesture = true;
  if(speak && lastSpoken && 'speechSynthesis' in window && !speechSynthesis.speaking) speakText(lastSpoken);
}
window.addEventListener('keydown', firstGesture);
window.addEventListener('pointerdown', firstGesture);

// Sound effects and the fire alarm (generated, no audio files)
let audioCtx;
function beep(freq=880, dur=.15, times=1){
  if(!sound) return;
  try{
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    for(let i = 0; i < times; i++){
      const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime + i*dur*2;
      o.frequency.value = freq; o.type = 'square';
      g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.0001, t+dur);
      o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t+dur);
    }
  }catch(e){}
}
