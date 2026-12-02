// main.js: starts the game and connects the side-panel buttons. Loaded last.

function setPanelHidden(hidden){
  $('main').classList.toggle('panel-hidden', hidden);
  $('btnPanel').setAttribute('aria-expanded', String(!hidden));
  $('btnPanel').textContent = hidden ? 'Show side panel' : 'Hide side panel';
  $('latestTask').hidden = !hidden;
  placeObjectPhoto();
  requestAnimationFrame(() => NET.game.scale.refresh());
}

function placeObjectPhoto(){
  const main = $('main'), panel = $('panel'), photo = $('objPicBox');
  if(main.classList.contains('panel-hidden')){
    if(photo.parentElement !== main) main.append(photo);
    main.classList.toggle('panel-photo', !photo.hidden);
  } else {
    const navigator = panel.querySelector('.navigator');
    if(photo.parentElement !== panel) panel.insertBefore(photo, navigator.nextSibling);
    main.classList.remove('panel-photo');
  }
}

// Restart the drill for this player and, in two-player mode, the partner too. Used by the Restart button
// and the "Game over" card (quiz.js).
function restartDrill(){
  if('speechSynthesis' in window) speechSynthesis.cancel();
  lastSpoken = '';
  send({t:'restart'});          // two-player: restart the partner's drill too
  setPanelHidden(false);
  NET.game.scene.getScene('lab').scene.restart();
  $('game').focus();
}

function startGame(){
  $('lobby').hidden = true;
  $('main').hidden = false;
  $('btnPanel').hidden = false;
  bindSettings();
  bindQuiz();
  const game = NET.game = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', width: W, height: H, backgroundColor: css('--paper'),
    physics: {default:'arcade', arcade:{debug:false}},
    scale: {mode:Phaser.Scale.FIT, autoCenter:Phaser.Scale.CENTER_BOTH},
    scene: [Lab]
  });
  const gameResizeObserver = new ResizeObserver(() => game.scale.refresh());
  gameResizeObserver.observe($('game'));
  window.addEventListener('resize', () => requestAnimationFrame(() => game.scale.refresh()));
  const scene = () => game.scene.getScene('lab');

  $('btnTutorialStart').onclick = () => {
    $('controlsTutorial').close();
    // The first safety question may already be open behind the tutorial: give it the keyboard, not the map
    const q = $('quiz'), f = q.hidden ? null : q.querySelector('input,textarea,button');
    (f || $('game')).focus();
  };
  // Two-player: show the room code in the Quick controls dialog too (it is also in the side panel), so Player 1 can
  // read it out or copy it straight away and give it to Player 2
  if(NET.on){
    $('tutorialRoom').hidden = false;
    $('tutorialRoomHint').textContent = NET.role === 1 ? 'Give this room code to Player 2 so they can join:' : 'You joined room (as Player 2):';
    $('tutorialRoomCode').textContent = NET.room;
    $('tutorialRoomCode').setAttribute('aria-label', 'Room code: ' + NET.room.split('').join(' '));
    $('btnCopyRoom').onclick = async () => {
      let ok = false;
      try{ await navigator.clipboard.writeText(NET.room); ok = true; }catch(e){}
      $('copyStatus').textContent = ok ? 'Copied.' : 'Could not copy. Select the code and copy it.';
    };
  }
  $('controlsTutorial').showModal();
  $('btnAct').onclick  = () => scene().act();
  $('btnDesc').onclick = () => scene().describe();
  $('btnZoomIn').onclick = () => scene().setMapZoom(scene().cameras.main.zoom + .5);
  $('btnZoomOut').onclick = () => scene().setMapZoom(scene().cameras.main.zoom - .5);
  $('btnZoomReset').onclick = () => scene().setMapZoom(1);
  $('btnRestart').onclick = restartDrill;
  $('btnReportDoc').onclick = () => downloadReport('doc');   // report.js
  $('btnReportMd').onclick  = () => downloadReport('md');
  // Show / hide the side panel. The map grows to fill the space; the task moves into the "Latest" bar.
  $('btnPanel').onclick = () => {
    setPanelHidden(!$('main').classList.contains('panel-hidden'));
  };

  // Show / hide Settings and Controls
  $('btnSettings').onclick = () => {
    const opening = $('settingsPanel').hidden;
    $('settingsPanel').hidden = !opening;
    $('btnSettings').setAttribute('aria-expanded', String(opening));
  };

  // Redraw the map when the computer switches between light and dark mode
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    const s = scene(); if(s && s.mapG){ s.drawMap(); s.drawSpill(); }
  });
  $('game').focus();
}

async function boot(){
  if(await netAvailable()){
    $('lobby').hidden = false;
    $('btnCreateRoom').onclick = () => enterSelectedRoom('create');
    $('joinRoomForm').onsubmit = event => {
      event.preventDefault();
      enterSelectedRoom('join', $('roomCode').value.trim().toUpperCase());
    };
    return;
  }
  startGame();
}

async function enterSelectedRoom(action, room=''){
  const status = $('lobbyStatus');
  $('btnCreateRoom').disabled = true;
  $('btnJoinRoom').disabled = true;
  status.textContent = action === 'create' ? 'Creating room…' : 'Joining room…';
  try{
    const result = await enterRoom(action, room);
    status.textContent = `Room ${result.room} ready. You are Player ${result.role}.`;
    startGame();
  }catch(error){
    status.textContent = error.message;
    $('btnCreateRoom').disabled = false;
    $('btnJoinRoom').disabled = false;
  }
}

// Wait for the font so map labels use it
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(boot);
