// report.js: the downloadable drill report (Word .docx, or Markdown .md).
// Lists every mistake (rule broken or wrong answer) with what happened, the health it cost and
// what to do instead, so students can learn from their mistakes after the drill. Then the full event log.
//
// Where the data comes from:
//   this.s.mistakes  recorded by violate() (rules.js) and quizWrong() (quiz.js) on the host / single player,
//                    and shared with the guest through the snapshot (net.js), so both laptops get the same list
//   eventHistory     every message that went through log() on this laptop (feedback.js)
//   quizAnswers      this laptop's typed reflection answers (quiz.js)
//
// To add a tip for a new rule: add its key (the one passed to violate()) to RULE_TIPS below.

const RULE_TIPS = {
  ppe:            'Put on splash goggles, a lab coat and nitrile gloves at the cubbies before you go into the work area.',
  spill:          'Never walk through a spill. Go around it, keep others away, and contain it from the edges inward.',
  run:            'Always walk in the lab. Running causes collisions, falls and spills.',
  runEvac:        'During an evacuation, walk quickly to the nearest exit. Running causes falls and blocks others.',
  'timer-shower': 'Corrosive splashes on skin need the safety shower right away. Get the person there within 10 seconds, remove contaminated clothing, then rinse for 15 minutes and report it.',
  'timer-kit':    'Know where the spill kit is before you start work. Get it quickly, so the spill can be contained once it is confirmed safe to clean.',
  'timer-evac':   'When the fire alarm sounds, leave right away by the nearest exit. Do not stop for belongings.',
};

const quizAnswers = [];   // [{qid, pn, text}] typed answers on this laptop (reflections)

// ---------- Recording (host / single player) ----------

const ReportMethods = {
  // Drill time in seconds, as shown on the end screen
  drillTime(){ return Math.max(0, (this.time.now - this.s.t0) / 1000); },

  recordMistake(m){
    this.s.mistakes.push(Object.assign({t:this.drillTime(), step:this.s.step, team:this.team()}, m));
  },
};

// ---------- Building the report ----------

const fmtClock = secs => `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`;
const fmtTime = ms => new Date(ms).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', second:'2-digit'});
const oneLine = s => String(s).replace(/\s*\n+\s*/g, ' ').trim();

// The report as a list of blocks: {h:level, text} | {p:text} | {kv:[[label, value], ...]} | {ul:[text, ...]}
function buildReport(sc){
  const s = sc.s, team = sc.team(), hp = s.health, out = [];
  const who = pn => team ? pname(pn) : 'You';
  const stepCount = STEPS.length;
  const result = s.done ? 'Completed the drill'
               : s.dead ? `Game over: ${team ? pname(s.dead) + '’s' : 'your'} health reached 0`
               : `In progress (step ${Math.min(s.step + 1, stepCount)} of ${stepCount})`;
  const mistakes = s.mistakes || [];
  const lost = {1:0, 2:0};
  mistakes.forEach(m => (m.both ? [1, 2] : [m.pn]).forEach(n => lost[n] += m.lost));

  out.push({h:1, text:'Lab Safety Drill Report'});
  out.push({kv:[
    ['Date', new Date().toLocaleString()],
    ['Mode', NET.on ? `Two-player, room ${NET.room}. You are ${pname(sc.me)}.` : 'Single player'],
    ['Result', result],
    ['Drill time', fmtClock(s.done && s.secs != null ? s.secs : sc.drillTime())],
    ['Final health', team ? `Player 1: ${hp[1]}/100, Player 2: ${hp[2]}/100` : `${hp[sc.me]}/100`],
    ['Mistakes', mistakes.length ? `${mistakes.length} (` + (team ? `Player 1 lost ${lost[1]}, Player 2 lost ${lost[2]} health` : `${lost[sc.me]} health lost`) + ')' : 'None'],
  ]});

  out.push({h:2, text:'Mistakes to review'});
  if(!mistakes.length) out.push({p:'No mistakes. Well done!'});
  else out.push({p:'Each mistake below shows what happened, how much health it cost, and what to do next time.'});

  mistakes.forEach((m, i) => {
    const time = fmtClock(m.t);
    const cost = `${m.lost} health` + (m.both ? ' (both players)' : team || m.team ? ` (${pname(m.pn)})` : '');
    if(m.type === 'rule'){
      const st = STEPS[m.step];
      out.push({h:3, text:`${i + 1}. Safety rule broken (at ${time})`});
      out.push({kv:[
        m.team && ['Who', pname(m.pn)],
        ['During', st ? `Step ${m.step + 1} of ${stepCount}: ${st.text}` : 'The drill'],
        ['What happened', m.msg],
        ['Health lost', cost],
        ['What to do instead', RULE_TIPS[m.key] || 'Review the lab safety rules for this step.'],
      ].filter(Boolean)});
    } else {
      const q = QUIZ[m.qid] || {}, val = v => typeof v === 'function' ? v(m.pn, m.team) : v;
      out.push({h:3, text:`${i + 1}. Wrong answer: ${val(q.title) || 'Safety question'} (at ${time})`});
      out.push({kv:[
        m.team && ['Who answered', pname(m.pn)],
        ['Question', oneLine(q.prompt || '')],
        ['Health lost', cost],
      ].filter(Boolean)});
      if(q.kind === 'text'){
        out.push({kv:[
          ['Your answer', m.answer == null ? '(not recorded)' : `“${oneLine(m.answer)}”`],
          ['Correct answer', q.answerHint || 'See the question again.'],
        ]});
      } else if(q.options){
        const picked = new Set([].concat(m.answer || [])), want = new Set([].concat(q.correct));
        out.push({p:'Your answer:'});
        out.push({ul: picked.size ? [...picked].sort((a, b) => a - b).map(k =>
          (want.has(k) ? '✓ ' : '✗ ') + q.options[k] + (want.has(k) ? '' : '  — not correct')) : ['(not recorded)']});
        const missed = [...want].filter(k => !picked.has(k));
        if(missed.length && q.kind === 'multi'){
          out.push({p:'You missed:'});
          out.push({ul: missed.map(k => q.options[k])});
        }
        out.push({p:'Correct answer:'});
        out.push({ul: [...want].sort((a, b) => a - b).map(k => q.options[k])});
      }
      if(q.link) out.push({kv:[['Learn more', `${q.link.text} ${q.link.href}`]]});
    }
  });

  // Answer key: every graded question in the order it appears, with its correct answer
  const asked = [];
  Object.values(QUIZ_GATES).forEach(g => [g.P1, g.P2, g.both].forEach(list => (list || []).forEach(id => {
    const q = QUIZ[id];
    if(q && !asked.includes(id) && (q.options || q.accept)) asked.push(id);
  })));
  if(asked.length){
    out.push({h:2, text:'Answer key'});
    out.push({p:'The correct answer to every safety question. ✗ = answered wrong at least once.'});
    asked.forEach((id, i) => {
      const q = QUIZ[id], wrong = mistakes.some(m => m.qid === id);
      const ans = q.options ? [].concat(q.correct).sort((a, b) => a - b).map(k => q.options[k]) : [q.answerHint || 'See the question.'];
      out.push({p:`${i + 1}. ${wrong ? '✗ ' : ''}${oneLine(q.prompt)}`});
      out.push({ul:ans});
    });
  }

  const mine = quizAnswers.filter(a => QUIZ[a.qid] && QUIZ[a.qid].long);
  if(mine.length){
    out.push({h:2, text:'Your reflection answers'});
    mine.forEach(a => {
      out.push({p:oneLine(QUIZ[a.qid].prompt)});
      if(a.mapSvg){
        const labels = a.dotLocations.map((location, i) => `Dot ${i + 1} (${location})`);
        out.push({mapSvg:a.mapSvg, alt:`Lab floor plan: ${labels.join(', ')}`});
      }
      out.push({ul:[].concat(a.text)});
    });
  }

  out.push({h:2, text:'Resources'});
  out.push({ul: (QUIZ['i-done'] && QUIZ['i-done'].links || []).map(l => `${l.text}: ${l.href}`)});

  out.push({h:2, text:'Full event log'});
  const mark = c => c === 'good' ? '✓ ' : c === 'bad' ? '✗ ' : c === 'urgent' || c === 'urgent-task' ? '! ' : '';
  out.push({ul: eventHistory.length ? eventHistory.flatMap(e => [
    `${fmtTime(e.time)}  ${mark(e.cls)}${oneLine(e.msg)}`,
    ...(e.details || []).map(detail => `  - ${oneLine(detail)}`),
  ]) : ['(empty)']});
  return out;
}

// ---------- Output formats ----------

function reportToMarkdown(blocks){
  const md = s => oneLine(s).replace(/([\\`*_[\]<>|])/g, '\\$1');
  return blocks.map(b =>
    b.h  ? '#'.repeat(b.h) + ' ' + md(b.text) :
    b.p  ? md(b.p) :
    b.kv ? b.kv.map(([k, v]) => `- **${md(k)}:** ${md(v)}`).join('\n') :
    b.png ? `![${md(b.alt)}](${b.png})\n\n${md(b.alt)}` :
    b.ul ? b.ul.map(x => '- ' + md(x)).join('\n') : ''
  ).join('\n\n') + '\n';
}

async function reportMapPng(svg){
  const url = URL.createObjectURL(new Blob([svg], {type:'image/svg+xml;charset=utf-8'}));
  try{
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    canvas.getContext('2d').drawImage(image, 0, 0);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Package small OOXML reports as an uncompressed ZIP without an external dependency.
function reportZip(files){
  const encoder = new TextEncoder(), chunks = [], directory = [];
  const fields = (...values) => {
    const buffer = new ArrayBuffer(values.reduce((size, [width]) => size + width, 0));
    const view = new DataView(buffer);
    let offset = 0;
    for(const [width, value] of values){
      if(width === 2) view.setUint16(offset, value, true);
      else view.setUint32(offset, value, true);
      offset += width;
    }
    return new Uint8Array(buffer);
  };
  const short = value => [2, value], long = value => [4, value];
  let offset = 0, directorySize = 0;
  for(const [path, content] of files){
    const name = encoder.encode(path);
    const data = typeof content === 'string' ? encoder.encode(content) : content;
    let crc = -1;
    for(const byte of data){
      crc ^= byte;
      for(let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) * 0xedb88320);
    }
    const attributes = [short(20), short(0), short(0), short(0), short(33),
      long(~crc), long(data.length), long(data.length), short(name.length), short(0)];
    const local = fields(long(0x04034b50), ...attributes);
    const central = fields(long(0x02014b50), short(20), ...attributes,
      short(0), short(0), short(0), long(0), long(offset));
    chunks.push(local, name, data);
    directory.push(central, name);
    offset += local.length + name.length + data.length;
    directorySize += central.length + name.length;
  }
  const end = fields(long(0x06054b50), short(0), short(0), short(files.length),
    short(files.length), long(directorySize), long(offset), short(0));
  return new Blob([...chunks, ...directory, end], {
    type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  });
}

function reportToDocx(blocks){
  const types = 'http://schemas.openxmlformats.org/package/2006/content-types';
  const relationships = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const word = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const drawing = 'http://schemas.openxmlformats.org/drawingml/2006';
  const xml = text => String(text).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/[&<>"]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[char]);
  const paragraph = (text, heading = 0) => {
    const props = heading ? `<w:rPr><w:b/><w:sz w:val="${heading === 1 ? 36 : heading === 2 ? 28 : 24}"/></w:rPr>` : '';
    const lines = String(text).split(/\r?\n/).map(line => `<w:t xml:space="preserve">${xml(line)}</w:t>`).join('<w:br/>');
    return `<w:p><w:r>${props}${lines}</w:r></w:p>`;
  };
  const images = [], imageLinks = [];
  const body = blocks.map(block => {
    if(block.h) return paragraph(block.text, block.h);
    if(block.p) return paragraph(block.p);
    if(block.kv) return block.kv.map(([key, value]) => paragraph(`${key}: ${value}`)).join('');
    if(block.ul) return block.ul.map(item => paragraph('• ' + item)).join('');
    if(!block.png) return '';
    const id = images.length + 1, path = `media/map-${id}.png`;
    const bytes = Uint8Array.from(atob(block.png.split(',')[1]), char => char.charCodeAt(0));
    images.push([`word/${path}`, bytes]);
    imageLinks.push(`<Relationship Id="map${id}" Type="${office}/image" Target="${path}"/>`);
    const cx = 5486400, cy = Math.round(cx * H / W);
    const extent = `cx="${cx}" cy="${cy}"`;
    return paragraph(block.alt) + `<w:p><w:r><w:drawing><wp:inline><wp:extent ${extent}/>` +
      `<wp:docPr id="${id}" name="Lab map ${id}" descr="${xml(block.alt)}"/><a:graphic><a:graphicData uri="${drawing}/picture">` +
      `<pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="map-${id}.png"/><pic:cNvPicPr/></pic:nvPicPr>` +
      `<pic:blipFill><a:blip r:embed="map${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
      `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${extent}/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
      '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
  }).join('');
  return reportZip([
    ['[Content_Types].xml', `<Types xmlns="${types}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`],
    ['_rels/.rels', `<Relationships xmlns="${relationships}"><Relationship Id="document" Type="${office}/officeDocument" Target="word/document.xml"/></Relationships>`],
    ['word/_rels/document.xml.rels', `<Relationships xmlns="${relationships}">${imageLinks.join('')}</Relationships>`],
    ['word/document.xml', `<w:document xmlns:w="${word}" xmlns:r="${office}" xmlns:wp="${drawing}/wordprocessingDrawing" xmlns:a="${drawing}/main" xmlns:pic="${drawing}/picture"><w:body>${body}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>`],
    ...images
  ]);
}

// format: 'doc' (Word) or 'md' (Markdown)
async function downloadReport(format){
  const sc = NET.game && NET.game.scene.getScene('lab');
  if(!sc || !sc.s) return;
  const blocks = buildReport(sc);
  const word = format === 'doc';
  await Promise.all(blocks.filter(b => b.mapSvg).map(async b => {
    try{ b.png = await reportMapPng(b.mapSvg); }
    catch(error){ b.p = 'Map image unavailable. The dot locations and notes appear below.'; }
  }));
  const file = word ? reportToDocx(blocks) : new Blob([reportToMarkdown(blocks)], {type:'text/markdown;charset=utf-8'});
  const d = new Date(), pad = n => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
  const name = `lab-safety-report_${NET.on ? 'player' + sc.me + '_' : ''}${stamp}.${word ? 'docx' : 'md'}`;
  const url = URL.createObjectURL(file);
  const a = mk('a', {href:url, download:name});
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  announce(`Report downloaded: ${name}`);
}
