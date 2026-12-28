// Ansicht des Skillbaums: ein Netz aus 30 Knoten um den Thron
import { REICHE, KNOTEN, knoten, offen, kanten, lage } from './skills.js';
import { FEST, glyph } from './stil.js';

export function icon(code, farbe, q = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 8 * q; c.setAttribute('aria-hidden', 'true');
  glyph(c.getContext('2d'), code, 0, 0, q, farbe); return c;
}
export function baum(el, profil, geaendert) {
  const netz = el.querySelector('#netz'), info = el.querySelector('#knoteninfo'), punkte = el.querySelector('#punkte'), lernen = el.querySelector('#lernen'), um = el.querySelector('#umlernen');
  const pos = id => { const p = lage(id); return [50 + p.x * 44, 50 + p.y * 44]; };
  let wahl = 'bombe';
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('aria-hidden', 'true');
  const linien = kanten().map(([a, b]) => {
    const l = document.createElementNS(NS, 'line'), p = pos(a), q = pos(b);
    l.setAttribute('x1', p[0]); l.setAttribute('y1', p[1]); l.setAttribute('x2', q[0]); l.setAttribute('y2', q[1]); svg.append(l); return { l, a, b };
  });
  const thron = document.createElement('div'); thron.className = 'thron'; thron.append(icon('00005adb7e7e007e', FEST.knochen, 4));
  const knoepfe = KNOTEN.map(k => {
    const b = document.createElement('button'), [x, y] = pos(k.id); b.className = 'knoten' + (k.ring === 1 ? ' haupt1' : ''); b.style.left = x + '%'; b.style.top = y + '%';
    b.style.setProperty('--reich', FEST.reich[k.reich]); b.onclick = () => { wahl = k.id; zeige(); }; b.ondblclick = lerne; netz.append(b); return { b, k };
  });
  netz.prepend(svg, thron);
  function lerne() {
    if (profil.skills[wahl] || !offen(profil.skills, wahl) || profil.punkte < 1) return;
    profil.punkte--; profil.skills[wahl] = true; geaendert(wahl, true); zeige();
  }
  lernen.onclick = lerne;
  um.onclick = () => { for (const id of Object.keys(profil.skills)) { delete profil.skills[id]; profil.punkte++; geaendert(id, false); } zeige(); };
  function zeige() {
    const S = profil.skills;
    punkte.textContent = profil.punkte === 1 ? '1 Punkt frei' : `${profil.punkte} Punkte frei`;
    for (const { b, k } of knoepfe) {
      const da = !!S[k.id], frei = offen(S, k.id); b.dataset.stand = da ? 'da' : frei ? 'frei' : 'zu'; b.classList.toggle('wahl', k.id === wahl);
      b.setAttribute('aria-label', `${k.name}, ${da ? 'gelernt' : frei ? 'lernbar' : 'gesperrt'}`);
      b.replaceChildren(icon(k.icon, da ? FEST.nacht : frei ? FEST.reich[k.reich] : '#6f6a5c'));
    }
    for (const { l, a, b } of linien) { const an = (!a || S[a]) && S[b]; l.style.stroke = an ? FEST.reich[knoten(b).reich] : (!a || S[a]) ? '#8a836f' : '#332f29'; }
    const k = knoten(wahl), da = S[wahl], frei = offen(S, wahl);
    info.querySelector('h3').textContent = k.name; info.querySelector('h3').style.color = FEST.reich[k.reich];
    info.querySelector('small').textContent = (k.ring ? REICHE[k.reich].name : 'Brücke') + (k.art ? ' · neues Geschoss' : '');
    info.querySelector('p').textContent = k.text;
    lernen.disabled = da || !frei || profil.punkte < 1;
    lernen.textContent = da ? 'Gelernt' : !frei ? (k.ring ? 'Erst den Knoten davor' : 'Braucht beide Nachbarn') : profil.punkte < 1 ? 'Kein Punkt frei' : 'Lernen';
    um.disabled = !Object.keys(S).length;
  }
  zeige();
  return { zeige };
}
