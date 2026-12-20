const fs = require('fs');
const PptxGenJS = require('C:/Users/ASUS/AppData/Local/Temp/orbit-pptx-tools/node_modules/pptxgenjs');
const JSZip = require('C:/Users/ASUS/AppData/Local/Temp/orbit-pptx-tools/node_modules/jszip');

const root = 'C:/Users/ASUS/Desktop/data_analytics_projects';
const screenshot = `${root}/orbit-ui-capture.png`;
const recording = 'C:/Users/ASUS/Videos/Screen Recordings/Screen Recording 2026-11-29 223901.mp4';
const output = `${root}/Orbit_Experience_Deck.pptx`;

const pptx = new PptxGenJS();
pptx.layout = 'LAYOUT_WIDE';
pptx.author = 'Orbit Project';
pptx.subject = 'A simple, visual introduction to Orbit';
pptx.title = 'Orbit — Conversations, in sync';
pptx.company = 'Orbit';
pptx.lang = 'en-US';
pptx.theme = {
  headFontFace: 'Aptos Display',
  bodyFontFace: 'Aptos',
  lang: 'en-US',
};

const C = {
  paper: 'F6F3EE',
  white: 'FFFFFF',
  ink: '1C1917',
  teal: '0D9488',
  orange: 'F97316',
  dark: '171A21',
  muted: '746F68',
  paleTeal: 'D9F0EB',
  paleOrange: 'FCE5D8',
};
const ST = pptx.ShapeType;
const W = 13.333;
const H = 7.5;

function base(slide, section, number) {
  slide.background = { color: C.paper };
  slide.addText('ORBIT', {
    x: 0.58, y: 0.35, w: 1.4, h: 0.3, fontFace: 'Aptos',
    fontSize: 11, bold: true, charSpacing: 2, color: C.teal,
    margin: 0,
  });
  slide.addText(section.toUpperCase(), {
    x: 9.0, y: 0.37, w: 3.7, h: 0.24, fontFace: 'Aptos',
    fontSize: 9, bold: true, charSpacing: 1.2, color: C.muted,
    align: 'right', margin: 0,
  });
  slide.addShape(ST.line, {
    x: 0.58, y: 7.04, w: 12.17, h: 0,
    line: { color: 'DED9D1', width: 0.8 },
  });
  slide.addText(String(number).padStart(2, '0'), {
    x: 12.1, y: 7.1, w: 0.55, h: 0.2, fontSize: 9,
    color: C.muted, align: 'right', margin: 0,
  });
}

function title(slide, eyebrow, heading, subtitle) {
  slide.addText(eyebrow.toUpperCase(), {
    x: 0.72, y: 0.95, w: 6.5, h: 0.25, fontSize: 10,
    bold: true, charSpacing: 1.4, color: C.orange, margin: 0,
  });
  slide.addText(heading, {
    x: 0.72, y: 1.3, w: 11.6, h: 0.7,
    fontFace: 'Aptos Display', fontSize: 31, bold: true,
    color: C.ink, margin: 0, breakLine: false,
  });
  if (subtitle) {
    slide.addText(subtitle, {
      x: 0.75, y: 2.08, w: 10.9, h: 0.42,
      fontSize: 14, color: C.muted, margin: 0,
    });
  }
}

function note(slide, text) {
  slide.addNotes(text);
}

async function build() {
  if (!fs.existsSync(screenshot)) throw new Error(`Missing Orbit UI screenshot: ${screenshot}`);
  if (!fs.existsSync(recording)) throw new Error(`Missing user screen recording: ${recording}`);

  {
    const slide = pptx.addSlide();
    slide.background = { color: C.paper };
    slide.addShape(ST.ellipse, {
      x: 9.35, y: -1.0, w: 5.1, h: 5.1,
      line: { color: C.paleTeal, transparency: 100 },
      fill: { color: C.paleTeal },
    });
    slide.addText('ORBIT', {
      x: 0.72, y: 0.58, w: 1.7, h: 0.3, fontSize: 12,
      bold: true, charSpacing: 2.4, color: C.teal, margin: 0,
    });
    slide.addText('Conversations,\\nin sync.', {
      x: 0.72, y: 1.55, w: 5.1, h: 1.55, fontFace: 'Aptos Display',
      fontSize: 38, bold: true, breakLine: false, color: C.ink,
      margin: 0, fit: 'shrink',
    });
    slide.addText('A simple tour of the Orbit chat experience', {
      x: 0.76, y: 3.32, w: 4.7, h: 0.42, fontSize: 16,
      color: C.muted, margin: 0,
    });
    slide.addShape(ST.roundRect, {
      x: 0.76, y: 4.25, w: 1.95, h: 0.47, rectRadius: 0.08,
      line: { color: C.teal }, fill: { color: C.teal },
    });
    slide.addText('MEET ORBIT', {
      x: 0.84, y: 4.37, w: 1.78, h: 0.18,
      fontSize: 10, bold: true, charSpacing: 1,
      color: C.white, align: 'center', margin: 0,
    });
    slide.addText('A lightweight space to talk together.', {
      x: 0.77, y: 6.45, w: 4.8, h: 0.25, fontSize: 10,
      color: C.muted, margin: 0,
    });
    slide.addShape(ST.roundRect, {
      x: 5.65, y: 1.0, w: 7.05, h: 4.8,
      rectRadius: 0.12, line: { color: 'E8E3DC', width: 1 },
      fill: { color: C.white },
      shadow: { type: 'outer', color: '1C1917', opacity: 0.14, blur: 10, angle: 45, distance: 3 },
    });
    slide.addImage({ path: screenshot, x: 5.82, y: 1.17, w: 6.71, h: 4.46 });
    slide.addShape(ST.line, { x: 0.72, y: 7.04, w: 11.9, h: 0, line: { color: 'DED9D1', width: 0.8 } });
    slide.addText('01', { x: 12.1, y: 7.1, w: 0.55, h: 0.2, fontSize: 9, color: C.muted, align: 'right', margin: 0 });
    note(slide, 'Introduce Orbit as a friendly, lightweight chat experience. The image is a real capture of the project UI.');
  }

  {
    const slide = pptx.addSlide();
    base(slide, 'How it works', 2);
    title(slide, 'Start in seconds', 'Three steps. One shared conversation.', 'No complicated setup for the people joining the room.');
    const steps = [
      { n: '01', color: C.teal, label: 'Choose a name', body: 'Pick how you want\\nto appear to others.' },
      { n: '02', color: C.orange, label: 'Join the room', body: 'Connect to the same\\nspace as your group.' },
      { n: '03', color: C.teal, label: 'Start chatting', body: 'Send a message and\\nsee replies arrive live.' },
    ];
    steps.forEach((s, i) => {
      const x = 0.82 + i * 4.15;
      slide.addShape(ST.roundRect, {
        x, y: 3.05, w: 3.58, h: 2.25, rectRadius: 0.1,
        line: { color: 'E8E3DC', width: 1 }, fill: { color: C.white },
      });
      slide.addShape(ST.ellipse, {
        x: x + 0.25, y: 3.32, w: 0.52, h: 0.52,
        line: { color: s.color, transparency: 100 }, fill: { color: s.color },
      });
      slide.addText(s.n, { x: x + 0.27, y: 3.49, w: 0.48, h: 0.12, fontSize: 9, bold: true, color: C.white, align: 'center', margin: 0 });
      slide.addText(s.label, { x: x + 0.25, y: 4.08, w: 3.05, h: 0.34, fontSize: 19, bold: true, color: C.ink, margin: 0 });
      slide.addText(s.body, { x: x + 0.25, y: 4.55, w: 3.05, h: 0.55, fontSize: 13, color: C.muted, breakLine: false, margin: 0 });
      if (i < 2) {
        slide.addShape(ST.chevron, {
          x: x + 3.75, y: 3.95, w: 0.3, h: 0.4,
          line: { color: 'CFC9C0', transparency: 100 }, fill: { color: 'CFC9C0' },
        });
      }
    });
    note(slide, 'Walk through the user journey: choose a name, join the room, then chat. Keep the explanation focused on what a user does.');
  }

  {
    const slide = pptx.addSlide();
    base(slide, 'The experience', 3);
    title(slide, 'Designed for clarity', 'Everything important, right where you need it.', 'A calm interface keeps the conversation in focus.');
    slide.addShape(ST.roundRect, {
      x: 0.8, y: 2.85, w: 7.2, h: 3.55, rectRadius: 0.12,
      line: { color: 'E8E3DC', width: 1 }, fill: { color: C.white },
    });
    slide.addImage({ path: screenshot, x: 0.98, y: 3.0, w: 6.84, h: 3.25 });
    const items = [
      ['Live updates', 'New messages appear as the group talks.', C.teal],
      ['Simple identity', 'Names make each message easy to follow.', C.orange],
      ['Easy to join', 'A clean starting point gets people moving.', C.teal],
    ];
    items.forEach((item, i) => {
      const y = 3.0 + i * 1.05;
      slide.addShape(ST.ellipse, {
        x: 8.55, y: y + 0.08, w: 0.15, h: 0.15,
        line: { color: item[2], transparency: 100 }, fill: { color: item[2] },
      });
      slide.addText(item[0], { x: 8.85, y, w: 3.7, h: 0.28, fontSize: 16, bold: true, color: C.ink, margin: 0 });
      slide.addText(item[1], { x: 8.85, y: y + 0.38, w: 3.65, h: 0.4, fontSize: 11, color: C.muted, margin: 0 });
    });
    note(slide, 'Use the actual Orbit interface to make the feature overview concrete. Describe only what is visible in the project UI.');
  }

  {
    const slide = pptx.addSlide();
    base(slide, 'Behind the scenes', 4);
    title(slide, 'A small, clear stack', 'The browser talks to the server in real time.', 'Socket.IO keeps messages moving between connected people.');
    const nodes = [
      { x: 0.9, label: 'YOUR BROWSER', title: 'Orbit UI', copy: 'Name, room,\\nmessage composer', tint: C.paleTeal, edge: C.teal },
      { x: 5.0, label: 'REAL-TIME LINK', title: 'Socket.IO', copy: 'Carries events\\nbetween clients', tint: C.paleOrange, edge: C.orange },
      { x: 9.1, label: 'APP SERVER', title: 'Node.js', copy: 'Receives and\\nbroadcasts messages', tint: C.paleTeal, edge: C.teal },
    ];
    nodes.forEach((n) => {
      slide.addShape(ST.roundRect, {
        x: n.x, y: 3.15, w: 3.25, h: 2.08, rectRadius: 0.12,
        line: { color: 'E8E3DC', width: 1 }, fill: { color: C.white },
      });
      slide.addShape(ST.roundRect, {
        x: n.x + 0.22, y: 3.4, w: 1.38, h: 0.3, rectRadius: 0.05,
        line: { color: n.tint, transparency: 100 }, fill: { color: n.tint },
      });
      slide.addText(n.label, { x: n.x + 0.25, y: 3.49, w: 1.35, h: 0.1, fontSize: 7, bold: true, charSpacing: 0.7, color: n.edge, align: 'center', margin: 0 });
      slide.addText(n.title, { x: n.x + 0.22, y: 3.92, w: 2.7, h: 0.35, fontSize: 20, bold: true, color: C.ink, margin: 0 });
      slide.addText(n.copy, { x: n.x + 0.22, y: 4.43, w: 2.65, h: 0.5, fontSize: 12, color: C.muted, margin: 0 });
    });
    slide.addShape(ST.line, { x: 4.2, y: 4.2, w: 0.7, h: 0, line: { color: C.orange, width: 2, beginArrowType: 'none', endArrowType: 'triangle' } });
    slide.addShape(ST.line, { x: 8.3, y: 4.2, w: 0.7, h: 0, line: { color: C.orange, width: 2, beginArrowType: 'none', endArrowType: 'triangle' } });
    slide.addText('A message goes in — everyone in the room can receive it.', {
      x: 1.5, y: 5.75, w: 10.3, h: 0.35, fontSize: 15,
      bold: true, color: C.ink, align: 'center', margin: 0,
    });
    note(slide, 'Explain the simple architecture at a high level. Browser clients connect to the Node.js app through Socket.IO for real-time events.');
  }

  {
    const slide = pptx.addSlide();
    base(slide, 'Watch it in action', 5);
    title(slide, 'A quick product walkthrough', 'See Orbit in motion.', 'The supplied screen recording is embedded below. Click the video to play in PowerPoint.');
    slide.addShape(ST.roundRect, {
      x: 1.15, y: 2.75, w: 10.95, h: 3.55, rectRadius: 0.12,
      line: { color: C.dark, width: 1 }, fill: { color: C.dark },
    });
    slide.addMedia({ type: 'video', path: recording, x: 1.28, y: 2.88, w: 10.69, h: 3.29 });
    slide.addText('ORBIT  /  PRODUCT WALKTHROUGH', {
      x: 1.2, y: 6.48, w: 6.5, h: 0.2, fontSize: 9,
      bold: true, charSpacing: 1, color: C.teal, margin: 0,
    });
    note(slide, 'Play the embedded screen recording to show the product flow. The source MP4 is packaged in this presentation.');
  }

  {
    const slide = pptx.addSlide();
    base(slide, 'Run it locally', 6);
    title(slide, 'Ready to try it?', 'Start the Orbit server on port 4001.', 'Open PowerShell and run these commands from the project folder.');
    slide.addShape(ST.roundRect, {
      x: 0.9, y: 2.85, w: 7.15, h: 2.45, rectRadius: 0.12,
      line: { color: C.dark }, fill: { color: C.dark },
    });
    slide.addText('Set-Location C:\\Users\\ASUS\\Desktop\\data_analytics_projects\\nodeServer\\n$env:PORT=4001\\nnpm start', {
      x: 1.25, y: 3.45, w: 6.55, h: 1.24, fontFace: 'Consolas',
      fontSize: 16, color: 'F6F3EE', breakLine: false, margin: 0,
      fit: 'shrink',
    });
    slide.addText('Then open', { x: 8.65, y: 3.45, w: 2.3, h: 0.3, fontSize: 13, color: C.muted, margin: 0 });
    slide.addText('http://localhost:4001', {
      x: 8.65, y: 3.88, w: 3.7, h: 0.42, fontSize: 18,
      bold: true, color: C.teal, margin: 0,
    });
    slide.addShape(ST.roundRect, {
      x: 8.65, y: 4.65, w: 3.55, h: 0.47, rectRadius: 0.08,
      line: { color: C.paleOrange, transparency: 100 }, fill: { color: C.paleOrange },
    });
    slide.addText('PORT 4001', { x: 8.8, y: 4.8, w: 3.25, h: 0.14, fontSize: 9, bold: true, charSpacing: 1, color: C.orange, align: 'center', margin: 0 });
    slide.addText('Thanks for exploring Orbit.', {
      x: 0.95, y: 5.95, w: 6.0, h: 0.4, fontSize: 19,
      bold: true, color: C.ink, margin: 0,
    });
    note(slide, 'To start locally, open PowerShell, change to the nodeServer folder, set PORT to 4001, and run npm start. Visit http://localhost:4001.');
  }

  await pptx.writeFile({ fileName: output });

  const zip = await JSZip.loadAsync(fs.readFileSync(output));
  const slideFiles = Object.keys(zip.files).filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name));
  const mediaFiles = Object.keys(zip.files).filter((name) => name.startsWith('ppt/media/'));
  const noteFiles = Object.keys(zip.files).filter((name) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(name));
  if (slideFiles.length !== 6) throw new Error(`Expected 6 slides; found ${slideFiles.length}`);
  if (!mediaFiles.some((name) => name.toLowerCase().endsWith('.mp4'))) throw new Error('The MP4 was not embedded in the presentation.');

  const transitions = ['fade', 'push', 'wipe', 'fade', 'push', 'wipe'];
  for (let i = 0; i < slideFiles.length; i++) {
    const name = `ppt/slides/slide${i + 1}.xml`;
    const xml = await zip.file(name).async('string');
    const tag = `<p:transition spd="fast"><p:${transitions[i]}/></p:transition>`;
    if (!xml.includes('</p:clrMapOvr>')) throw new Error(`Could not add slide transition to ${name}`);
    zip.file(name, xml.replace('</p:clrMapOvr>', `</p:clrMapOvr>${tag}`));
  }
  const finalized = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  fs.writeFileSync(output, finalized);

  console.log(JSON.stringify({
    output,
    bytes: fs.statSync(output).size,
    slides: slideFiles.length,
    embeddedMedia: mediaFiles,
    speakerNotes: noteFiles.length,
    transitions: transitions.length,
  }, null, 2));
}

build().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
