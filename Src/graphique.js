// Courbes de référence et mesures de cuisson sur un canevas adaptatif.
const Graphique = (() => {
  const cv = document.getElementById('graphe');
  const ctx = cv.getContext('2d');
  const couleurs = { rapide:'#f2ad50', normal:'#7bd59a', lent:'#80bafa' };
  let trace = [], temps = 0, acc = 0, precedent = 'attente';
  let s = {mode:null, etat:'attente', consigne:null, temperature:25};
  function echantillon(dt, etat, temperature) {
    const actif = etat === 'cuisson' || etat === 'maintien au chaud';
    if (etat === 'cuisson' && precedent !== 'cuisson' && precedent !== 'maintien au chaud') {
      trace = []; temps = 0; acc = 0;
    }
    if (actif) {
      temps += dt; acc += dt;
      if (acc >= 2 && temps <= 1800) { acc %= 2; trace.push([temps/60,temperature]); }
    }
    precedent = etat;
  }
  function dessiner() {
    const L = Math.max(240, cv.clientWidth || 340), H = Math.max(180, cv.clientHeight || 210);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(L*dpr) || cv.height !== Math.round(H*dpr)) {
      cv.width = Math.round(L*dpr); cv.height = Math.round(H*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,L,H);
    const g=38, d=14, h=22, b=27;
    const X=m => g + m/30*(L-g-d), Y=c => H-b-c/150*(H-b-h);
    function ligne(pts, couleur, largeur, alpha=1, tirets=[]) {
      if (!pts.length) return;
      ctx.save(); ctx.globalAlpha=alpha; ctx.strokeStyle=couleur; ctx.lineWidth=largeur;
      ctx.lineJoin='round'; ctx.lineCap='round'; ctx.setLineDash(tirets); ctx.beginPath();
      pts.forEach(([m,c],i) => i ? ctx.lineTo(X(m),Y(c)) : ctx.moveTo(X(m),Y(c)));
      ctx.stroke(); ctx.restore();
    }
    ctx.font='11px system-ui,sans-serif'; ctx.fillStyle='#b8cdc1'; ctx.textAlign='right';
    ctx.fillText('°C',g-6,13);
    for (let c=0;c<=140;c+=20) {
      ligne([[0,c],[30,c]],'#b4d3c2',1,.16);
      ctx.fillText(c,g-7,Y(c)+4);
    }
    ctx.textAlign='center';
    const pas = L < 400 ? 10 : 5;
    for (let m=0;m<=30;m+=pas) {
      ligne([[m,0],[m,150]],'#b4d3c2',1,.12);
      ctx.fillText(m,X(m),H-b+15);
    }
    ctx.fillText('minutes',L/2,H-5);
    ligne([[0,140],[30,140]],'#f19180',1,1,[5,4]);
    ctx.fillStyle='#f5b2a4'; ctx.textAlign='right'; ctx.fillText('Limite 140 °C',L-d,Y(140)-5);
    for (const k of Object.keys(PROFILS)) {
      ligne(PROFILS[k].courbe.map(([t,c]) => [t/60,c]),couleurs[k],k===s.mode?2.8:1.5,k===s.mode?1:.48);
    }
    ligne(trace,'#ffffff',1.8);
    if ((s.etat==='cuisson' || s.etat==='maintien au chaud') && temps<=1800) {
      if (s.consigne !== null) {
        ctx.strokeStyle=couleurs[s.mode]; ctx.lineWidth=2; ctx.beginPath();
        ctx.arc(X(temps/60),Y(s.consigne),4.5,0,Math.PI*2); ctx.stroke();
      }
      ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(X(temps/60),Y(s.temperature),3.2,0,Math.PI*2); ctx.fill();
    }
  }
  return { echantillon, mettreAJour(o) { Object.assign(s,o); dessiner(); } };
})();
