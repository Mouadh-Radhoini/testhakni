// Yasmine et Nizar, dessines en SVG (style illustration editoriale, ombres douces).
// person(o) renvoie le contenu d'un <svg viewBox="-110 0 520 900">.
// o.mood : worried | neutral | happy ; o.arm : 0 bras le long du corps, 1 telephone tenu devant la poitrine.

const YASMINE = {
  id: 'y', skin: '#efc2a0', skinShade: '#d99f7c', lip: '#c4646a', hair: '#3b2416', hairLight: '#6b4128', iris: '#5a3a22',
  long: true, lashes: true, blush: .28,
  shirt: '#fbf7f0', cardigan: '#0f5e4f', cardiganShade: '#0a4539', jeans: '#3d5a80', jeansShade: '#2c4463', shoes: '#ffffff', sole: '#e0e0e0',
};
const NIZAR = {
  id: 'n', skin: '#c98d63', skinShade: '#a96f4a', lip: '#8f4d3c', hair: '#1f1410', hairLight: '#3a2a22', iris: '#3b2416',
  beard: true, blush: .12,
  shirt: '#f2a33a', shirtShade: '#d98b22', overalls: '#145f50', overallsShade: '#0d4a3e', shoes: '#3b2b22', sole: '#1e1611',
};

function person(o) {
  const p = o.id;
  const happy = o.mood === 'happy', worried = o.mood === 'worried';
  const fa = -172 * o.arm, ph = 172 * o.arm, look = 4 * o.arm;

  const defs = `<defs>
    <radialGradient id="${p}face" cx="45%" cy="38%" r="70%"><stop offset="0" stop-color="${o.skin}"/><stop offset=".75" stop-color="${o.skin}"/><stop offset="1" stop-color="${o.skinShade}"/></radialGradient>
    <linearGradient id="${p}hair" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${o.hairLight}"/><stop offset=".55" stop-color="${o.hair}"/></linearGradient>
    <linearGradient id="${p}legs" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${o.long ? o.jeans : o.overalls}"/><stop offset="1" stop-color="${o.long ? o.jeansShade : o.overallsShade}"/></linearGradient>
  </defs>`;

  // ---------- cheveux arriere ----------
  const backHair = o.long
    ? `<path d="M112 92c-6-54 26-80 54-80 34 0 60 26 56 80 6 40 8 92 26 150 8 28-4 52-30 58-14-30-20-70-22-110l-58-2c-2 44-10 84-26 114-26-8-34-34-24-62 18-52 22-104 24-148Z" fill="url(#${p}hair)"/>`
    : '';
  // ---------- visage ----------
  const face = `
    <ellipse cx="114" cy="118" rx="9" ry="14" fill="${o.skinShade}"/><ellipse cx="214" cy="118" rx="9" ry="14" fill="${o.skinShade}"/>
    <path d="M116 96c0-42 22-66 48-66s48 24 48 66c0 30-6 52-18 66-10 12-20 18-30 18s-20-6-30-18c-12-14-18-36-18-66Z" fill="url(#${p}face)"/>`;
  const eyeY = 112 + (worried ? 1 : 0);
  const eye = (cx, dir) => `
    <path d="M${cx - 12} ${eyeY}q12 -11 24 0q-12 9 -24 0Z" fill="#fff"/>
    <circle cx="${cx + look * .6}" cy="${eyeY + look * .5}" r="6.4" fill="${o.iris}"/><circle cx="${cx + look * .6}" cy="${eyeY + look * .5}" r="3" fill="#120c08"/>
    <circle cx="${cx + 2 + look * .6}" cy="${eyeY - 2 + look * .5}" r="1.6" fill="#fff"/>
    <path d="M${cx - 13} ${eyeY}q13 -12 26 0" fill="none" stroke="#2a1a12" stroke-width="${o.lashes ? 4 : 2.6}" stroke-linecap="round"/>
`;
  const brow = (cx, dir) => {
    const y = eyeY - 15, w = o.beard ? 5 : 3.8;
    const d = worried
      ? (dir < 0 ? `M${cx - 12} ${y + 2}q12 -2 23 -8` : `M${cx - 11} ${y - 6}q12 2 23 8`)
      : happy ? `M${cx - 12} ${y}q12 -8 24 0` : `M${cx - 12} ${y}q12 -5 24 -1`;
    return `<path d="${d}" fill="none" stroke="${o.hair}" stroke-width="${w}" stroke-linecap="round"/>`;
  };
  const nose = `<path d="M166 116c-2 12-6 20-4 24 3 4 9 4 12 1" fill="none" stroke="${o.skinShade}" stroke-width="3" stroke-linecap="round"/>`;
  const mouth = happy
    ? `<path d="M148 152q16 14 32 0q-16 22 -32 0Z" fill="#fff"/><path d="M148 152q16 22 32 0" fill="none" stroke="${o.lip}" stroke-width="4" stroke-linecap="round"/>`
    : worried
      ? `<path d="M152 158q12 -6 24 0" fill="none" stroke="${o.lip}" stroke-width="5" stroke-linecap="round"/>`
      : `<path d="M150 154q14 5 28 0" fill="none" stroke="${o.lip}" stroke-width="5" stroke-linecap="round"/>`;
  const blush = `<ellipse cx="134" cy="138" rx="11" ry="6" fill="#e0707a" opacity="${o.blush}"/><ellipse cx="196" cy="138" rx="11" ry="6" fill="#e0707a" opacity="${o.blush}"/>`;
  // ---------- cheveux avant / barbe ----------
  const frontHair = o.long
    ? `<path d="M114 104C108 50 140 22 168 22c32 0 54 28 46 74-10-24-28-40-52-44-16 10-32 28-48 52Z" fill="url(#${p}hair)"/>
       <path d="M150 36c20-4 44 6 54 26" fill="none" stroke="${o.hairLight}" stroke-width="4" stroke-linecap="round" opacity=".6"/>`
    : `<path d="M116 90c-2-40 20-62 50-62 32 0 50 22 46 62-4-12-8-20-14-24-18 4-44 2-62-8-8 6-14 18-20 32Z" fill="url(#${p}hair)"/>
       <path d="M118 96c-2-10 0-18 2-24M210 96c2-10 0-18-2-24" stroke="${o.hair}" stroke-width="6" stroke-linecap="round"/>`;
  const beard = o.beard
    ? `<path d="M118 120c2 30 14 50 28 60 10 6 26 6 36 0 14-10 26-30 28-60-6 16-14 24-22 26-8-6-20-8-24-8s-16 2-24 8c-8-2-16-10-22-26Z" fill="${o.hair}" opacity=".92"/>
       <path d="M146 146q18 -8 36 0q-4 6 -18 6t-18 -6Z" fill="${o.hair}"/>
       ${happy ? `<path d="M150 156q14 12 28 0" fill="#fff" stroke="${o.lip}" stroke-width="3"/>` : ''}`
    : '';

  // ---------- corps ----------
  const neck = `<path d="M150 168h28v40q-14 10 -28 0Z" fill="${o.skinShade}"/>`;
  let torso, legs, feet;
  if (o.long) {
    torso = `
      <path d="M96 216q68-26 136 0l-6 190q-62 16-124 0Z" fill="${o.shirt}"/>
      <path d="M150 206q14 16 28 0" fill="none" stroke="#e6ddcf" stroke-width="4"/>
      <path d="M96 216q30-14 56-12l-6 214q-28 2-52-8Z" fill="${o.cardigan}"/>
      <path d="M232 216q-30-14-56-12l6 214q28 2 52-8Z" fill="${o.cardigan}"/>
      <path d="M146 214l-4 204M182 214l4 204" stroke="${o.cardiganShade}" stroke-width="5"/>`;
    legs = `
      <path d="M104 410h122l-8 70-14 350h-40l-4-300-4 300h-40l-14-350Z" fill="url(#${p}legs)"/>
      <path d="M164 470v100" stroke="${o.jeansShade}" stroke-width="3"/>
      <path d="M108 418h114" stroke="${o.jeansShade}" stroke-width="6"/>`;
    feet = `
      <path d="M124 826h40v22q-26 6-54 0q0-14 14-22Z" fill="${o.shoes}"/><path d="M110 848h54v6h-54Z" fill="${o.sole}"/>
      <path d="M168 826h40q14 8 14 22q-28 6-54 0Z" fill="${o.shoes}"/><path d="M168 848h54v6h-54Z" fill="${o.sole}"/>`;
  } else {
    torso = `
      <path d="M92 216q72-28 144 0l-4 200q-68 14-136 0Z" fill="${o.shirt}"/>
      <path d="M148 204l16 24 16-24" fill="none" stroke="${o.shirtShade}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M120 300h88v130h-88Z" fill="${o.overalls}"/>
      <path d="M120 300l-14-84M208 300l14-84" stroke="${o.overalls}" stroke-width="16" stroke-linecap="round"/>
      <circle cx="126" cy="304" r="5" fill="#f2c94c"/><circle cx="202" cy="304" r="5" fill="#f2c94c"/>
      <rect x="146" y="322" width="36" height="32" rx="6" fill="${o.overallsShade}"/>`;
    legs = `
      <path d="M100 414h128l-6 66-12 350h-44l-2-300-2 300h-44l-12-350Z" fill="url(#${p}legs)"/>
      <path d="M100 414h128v24h-128Z" fill="${o.overallsShade}"/>
      <path d="M164 470v120" stroke="${o.overallsShade}" stroke-width="3"/>`;
    feet = `
      <path d="M118 822h46v26q-30 6-62 0q0-18 16-26Z" fill="${o.shoes}"/><path d="M102 846h62v8h-62Z" fill="${o.sole}"/>
      <path d="M166 822h46q16 8 16 26q-32 6-62 0Z" fill="${o.shoes}"/><path d="M166 846h62v8h-62Z" fill="${o.sole}"/>`;
  }
  const sleeve = o.long ? o.cardigan : o.shirt;
  const sleeveShade = o.long ? o.cardiganShade : o.shirtShade;
  const hand = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="18" fill="${o.skin}"/><path d="M${x - 8} ${y + 8}q8 8 16 0" fill="none" stroke="${o.skinShade}" stroke-width="2"/>`;
  // bras gauche (cote spectateur)
  const leftArm = `<path d="M100 222q-20 8-24 50l-10 140" fill="none" stroke="${sleeve}" stroke-width="34" stroke-linecap="round"/>
    <path d="M86 300l-14 110" stroke="${sleeveShade}" stroke-width="4" opacity=".5"/>
    ${o.long ? '' : `<path d="M70 360l-4 52" stroke="${o.skin}" stroke-width="28" stroke-linecap="round"/>`}
    ${hand(66, 428)}`;
  // bras droit : epaule 228,222 -> coude 250,330 -> main
  const rightArm = `<path d="M228 222q20 8 22 50v58" fill="none" stroke="${sleeve}" stroke-width="34" stroke-linecap="round"/>
    <g transform="rotate(${fa} 250 330)">
      <path d="M250 330l6 84" fill="none" stroke="${o.long ? sleeve : o.skin}" stroke-width="${o.long ? 32 : 28}" stroke-linecap="round"/>
      <g transform="translate(258 432) rotate(${ph})">
        <g opacity="${o.arm > .05 ? 1 : 0}">
          <rect x="-30" y="-74" width="60" height="112" rx="12" fill="#1b1b1f"/><rect x="-25" y="-68" width="50" height="98" rx="8" fill="#e3f1ed"/>
          <rect x="-18" y="-56" width="36" height="9" rx="4" fill="#0f5e4f"/><rect x="-18" y="-40" width="26" height="7" rx="3" fill="#f2a33a"/>
          <rect x="-18" y="-26" width="36" height="22" rx="5" fill="#fff"/></g>
        ${hand(0, 4)}
      </g>
    </g>`;

  return `${defs}
  <ellipse cx="164" cy="858" rx="120" ry="14" fill="rgba(0,0,0,.14)"/>
  ${backHair}${legs}${feet}${neck}${torso}${leftArm}
  ${face}${blush}${eye(140, -1)}${eye(188, 1)}${brow(140, -1)}${brow(188, 1)}${nose}${mouth}${beard}${frontHair}
  ${rightArm}`;
}
