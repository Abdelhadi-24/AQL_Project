// Cuiseur 3D (Three.js) : purement visuel, ne contient AUCUNE logique de cuisson.
// app.js lui envoie l'état à afficher via Cuiseur3D.mettreAJour({...}).
const Cuiseur3D = (() => {
  const conteneur = document.getElementById('scene3d');
  function illustration() {
    document.querySelectorAll('.vues button').forEach(b => { b.disabled = true; });
    const statut = document.getElementById('viewStatus');
    if (statut) statut.textContent = 'Illustration';
    return { mettreAJour() {}, vue() {} };
  }
  if (!conteneur || typeof THREE === 'undefined') {
    console.warn('Three.js introuvable : vue 3D désactivée');
    return illustration();
  }

  // ----- Rendu, scène, caméra -----
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {
    return illustration();
  }
  conteneur.classList.add('ready');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  conteneur.insertBefore(renderer.domElement, conteneur.firstChild);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  const cible = new THREE.Vector3(0, 3.7, 0);

  // Angles « voulus » (cibles) et angles réels (lissés) -> mouvement fluide
  const VUES = {
    trois_quarts: { theta: 0.55, phi: 1.2, dist: 17 },
    face:         { theta: 0,    phi: 1.35, dist: 15 },
    dessus:       { theta: 0.3,  phi: 0.45, dist: 15 },
    arriere:      { theta: Math.PI + 0.4, phi: 1.2, dist: 16 }
  };
  const vo = Object.assign({}, VUES.trois_quarts);                 // valeurs voulues
  const vr = Object.assign({}, VUES.trois_quarts);                 // valeurs réelles
  let rotationAuto = false, dernierContact = -1e9;

  function placerCamera() {
    camera.position.set(
      cible.x + vr.dist * Math.sin(vr.phi) * Math.sin(vr.theta),
      cible.y + vr.dist * Math.cos(vr.phi),
      cible.z + vr.dist * Math.sin(vr.phi) * Math.cos(vr.theta)
    );
    camera.lookAt(cible);
  }
  function redimensionner() {
    const w = conteneur.clientWidth, h = conteneur.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', redimensionner);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(redimensionner).observe(conteneur);
  redimensionner();

  // ----- Souris / doigt : rotation, zoom (molette ou pincement) -----
  const el = renderer.domElement;
  const pointeurs = new Map();
  let pincement = 0;
  el.addEventListener('pointerdown', (e) => {
    pointeurs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    el.setPointerCapture(e.pointerId);
    dernierContact = performance.now();
    if (pointeurs.size === 2) pincement = ecart();
  });
  const fin = (e) => pointeurs.delete(e.pointerId);
  el.addEventListener('pointerup', fin);
  el.addEventListener('pointercancel', fin);
  function ecart() { const [a, b] = [...pointeurs.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }
  el.addEventListener('pointermove', (e) => {
    const p = pointeurs.get(e.pointerId);
    if (!p) return;
    dernierContact = performance.now();
    if (pointeurs.size === 1) {
      vo.theta -= (e.clientX - p.x) * 0.01;
      vo.phi = Math.max(0.35, Math.min(1.55, vo.phi - (e.clientY - p.y) * 0.01));
    }
    p.x = e.clientX; p.y = e.clientY;
    if (pointeurs.size === 2) {
      const n = ecart();
      vo.dist = Math.max(9, Math.min(26, vo.dist - (n - pincement) * 0.03));
      pincement = n;
    }
  });
  el.addEventListener('wheel', (e) => {
    e.preventDefault();
    dernierContact = performance.now();
    vo.dist = Math.max(9, Math.min(26, vo.dist + e.deltaY * 0.01));
  }, { passive: false });

  // ----- Lumières -----
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 0.75));
  const soleil = new THREE.DirectionalLight(0xffffff, 1.0);
  soleil.position.set(6, 12, 8);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(2048, 2048);
  soleil.shadow.bias = -0.0005;
  Object.assign(soleil.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  scene.add(soleil);
  const contre = new THREE.DirectionalLight(0x8fb4ff, 0.45);
  contre.position.set(-8, 6, -8);
  scene.add(contre);
  const lumiereChauffe = new THREE.PointLight(0xff6a20, 0, 9);
  lumiereChauffe.position.set(0, 1.5, 0);
  scene.add(lumiereChauffe);

  // Sol : reçoit l'ombre + disque de « comptoir »
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.4 }));
  sol.rotation.x = -Math.PI / 2;
  sol.receiveShadow = true;
  scene.add(sol);
  const comptoir = new THREE.Mesh(
    new THREE.CircleGeometry(7.5, 64),
    new THREE.MeshStandardMaterial({ color: 0x748c78, roughness: 0.85, transparent: true, opacity: 0.22 })
  );
  comptoir.rotation.x = -Math.PI / 2;
  comptoir.position.y = -0.01;
  scene.add(comptoir);

  // ----- Petits utilitaires -----
  const V = (x, y) => new THREE.Vector2(x, y);
  const lathe = (pts, m) => new THREE.Mesh(new THREE.LatheGeometry(pts, 72), m);
  const mat = (couleur, rugosite, metal) =>
    new THREE.MeshStandardMaterial({ color: couleur, roughness: rugosite, metalness: metal || 0, side: THREE.DoubleSide });
  // Lisse une suite de points [x,y] (spline) pour éviter l'aspect « facettes »
  const spline = (pts, n) => new THREE.SplineCurve(pts.map(([x, y]) => V(x, y))).getPoints(n);
  const lisser = (a, b, vitesse, dt) => a + (b - a) * (1 - Math.exp(-vitesse * dt));
  const ecrans = [];   // textures canvas à mettre à jour

  // ----- Corps du cuiseur -----
  const matCorps = mat(0xf4f1ea, 0.3, 0.05);
  const matPlastique = mat(0x30353d, 0.55);
  scene.add(lathe([
    V(0, 0),
    ...spline([[2.3, 0], [2.6, 0.2], [2.8, 1.0], [2.75, 2.2], [2.55, 2.9], [2.4, 3.0]], 40),
    V(2.2, 3.0), V(2.2, 2.9), V(2.1, 1.0), V(0, 1.0)
  ], matCorps));
  // Jupe sombre en bas + pieds
  scene.add(lathe([V(2.31, 0.0), V(2.62, 0.2), V(2.7, 0.52)], matPlastique));
  [0.8, 2.4, 4.0, 5.5].forEach((a) => {
    const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.12, 16), mat(0x15181c, 0.9));
    pied.position.set(Math.cos(a) * 2.05, 0.06, Math.sin(a) * 2.05);
    scene.add(pied);
  });
  // Bande verte (accent)
  const bande = new THREE.Mesh(new THREE.TorusGeometry(2.79, 0.06, 12, 72), mat(0x2f9e6e, 0.35));
  bande.rotation.x = Math.PI / 2;
  bande.position.y = 1.02;
  scene.add(bande);
  // Poignées latérales
  [-1, 1].forEach((s) => {
    const poignee = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.7), matPlastique);
    poignee.position.set(s * 2.95, 2.15, 0);
    scene.add(poignee);
  });

  // ----- Panneau avant : écran + LED + boutons décoratifs -----
  const panneau = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.98, 0.3), mat(0x1a1f26, 0.4));
  panneau.position.set(0, 1.7, 2.7);
  scene.add(panneau);

  // Écran LCD dessiné dans un canvas
  const cvEcran = document.createElement('canvas');
  cvEcran.width = 640; cvEcran.height = 200;
  const gEcran = cvEcran.getContext('2d');
  const texEcran = new THREE.CanvasTexture(cvEcran);
  texEcran.encoding = THREE.sRGBEncoding;
  texEcran.anisotropy = 4;
  const matEcran = new THREE.MeshBasicMaterial({ map: texEcran, toneMapped: false });
  const ecran3d = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.66), matEcran);
  ecran3d.position.set(0, 1.88, 2.855);
  scene.add(ecran3d);

  const matLed = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0x000000 });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 16), matLed);
  led.position.set(0, 1.4, 2.86);
  scene.add(led);
  [-0.6, 0.6].forEach((x) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 20), mat(0x5b6672, 0.4, 0.5));
    b.rotation.x = Math.PI / 2;
    b.position.set(x, 1.4, 2.86);
    scene.add(b);
  });

  // ----- Plaque signalétique à l'arrière (tension / fréquence) -----
  const cvPlaque = document.createElement('canvas');
  cvPlaque.width = 640; cvPlaque.height = 160;
  const texPlaque = new THREE.CanvasTexture(cvPlaque);
  texPlaque.encoding = THREE.sRGBEncoding;
  const supportPlaque = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 0.2), mat(0xcfd6dd, 0.4, 0.3));
  supportPlaque.position.set(0, 1.7, -2.68);
  scene.add(supportPlaque);
  const plaqueSign = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.5), new THREE.MeshBasicMaterial({ map: texPlaque, toneMapped: false }));
  plaqueSign.position.set(0, 1.7, -2.785);
  plaqueSign.rotation.y = Math.PI;
  scene.add(plaqueSign);
  function dessinerPlaque(texte) {
    const g = cvPlaque.getContext('2d');
    g.fillStyle = '#dfe5ea'; g.fillRect(0, 0, 640, 160);
    g.fillStyle = '#1b2430'; g.textAlign = 'center';
    g.font = '700 38px Arial'; g.fillText('FFE · RR-250', 320, 56);
    g.font = '600 34px Arial'; g.fillText('250 W   ' + texte, 320, 110);
    g.font = '24px Arial'; g.fillStyle = '#4a5663'; g.fillText('Road Runner · Cuiseur de riz', 320, 146);
    texPlaque.needsUpdate = true;
  }
  dessinerPlaque('110 V ~ 60 Hz');

  // ----- Cordon d'alimentation + fiche -----
  const cordonCourbe = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.55, -2.65), new THREE.Vector3(0, 0.4, -3.3), new THREE.Vector3(1.0, 0.12, -4.1),
    new THREE.Vector3(2.6, 0.08, -4.2), new THREE.Vector3(4.2, 0.08, -3.4), new THREE.Vector3(5.2, 0.08, -3.0)
  ]);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(cordonCourbe, 60, 0.07, 8, false), mat(0x15181c, 0.6)));
  const fiche = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.4), mat(0x15181c, 0.6));
  fiche.position.set(5.35, 0.14, -2.95);
  fiche.rotation.y = 0.6;
  scene.add(fiche);

  // ----- Plaque chauffante -----
  const matPlaque = new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.5, metalness: 0.6, emissive: 0x000000 });
  const plaque = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.08, 48), matPlaque);
  plaque.position.y = 1.04;
  scene.add(plaque);
  // Capteur de température/présence au centre de la plaque
  const capteur = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 20), mat(0x9aa6b2, 0.3, 0.8));
  capteur.position.y = 1.1;
  scene.add(capteur);

  // ----- Marmite (avec riz et eau) -----
  const matMarmite = mat(0xb9c2cc, 0.3, 0.55);
  const marmite = new THREE.Group();
  marmite.add(lathe([
    V(0, 0.15),
    ...spline([[1.6, 0.15], [1.95, 0.4], [2.05, 1.0], [2.05, 2.1]], 24),
    V(2.3, 2.1), V(2.3, 2.18), V(1.95, 2.18), V(1.95, 0.5), V(1.5, 0.3), V(0, 0.3)
  ], matMarmite));

  // Texture de grains de riz
  const cvRiz = document.createElement('canvas');
  cvRiz.width = cvRiz.height = 256;
  const gr = cvRiz.getContext('2d');
  gr.fillStyle = '#ffffff'; gr.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const v = 205 + Math.floor(Math.random() * 50);
    gr.fillStyle = `rgb(${v},${v},${v - 6})`;
    gr.save();
    gr.translate(Math.random() * 256, Math.random() * 256);
    gr.rotate(Math.random() * Math.PI);
    gr.beginPath(); gr.ellipse(0, 0, 7, 2.6, 0, 0, Math.PI * 2); gr.fill();
    gr.restore();
  }
  const texRiz = new THREE.CanvasTexture(cvRiz);
  texRiz.encoding = THREE.sRGBEncoding;
  const geoRiz = new THREE.SphereGeometry(1.9, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  { // projection « vue du dessus » de la texture
    const pos = geoRiz.attributes.position, uv = geoRiz.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 3.8 + 0.5, pos.getZ(i) / 3.8 + 0.5);
  }
  const matRiz = new THREE.MeshStandardMaterial({ map: texRiz, color: 0xd9d3bd, roughness: 0.85 });
  const riz = new THREE.Mesh(geoRiz, matRiz);
  riz.scale.y = 0.2;
  riz.position.y = 1.55;
  marmite.add(riz);
  const matEau = new THREE.MeshStandardMaterial({ color: 0x9fd4ff, roughness: 0.1, transparent: true, opacity: 0.55, depthWrite: false });
  const eau = new THREE.Mesh(new THREE.CylinderGeometry(1.93, 1.93, 0.02, 48), matEau);
  eau.position.y = 2.06;
  marmite.add(eau);
  marmite.position.y = 0.85;
  scene.add(marmite);

  // ----- Couvercle (charnière à l'arrière) -----
  const couvercle = new THREE.Group();
  couvercle.position.set(0, 3.02, -2.55);
  const profilDome = [];
  for (let i = 0; i <= 28; i++) { const a = (i / 28) * Math.PI / 2; profilDome.push(V(2.55 * Math.sin(a), 1.7 * Math.cos(a))); }
  const dome = lathe(profilDome, matCorps);
  dome.position.z = 2.55;
  couvercle.add(dome);
  const bouton = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 0.3, 24), matPlastique);
  bouton.position.set(0, 1.8, 2.55);
  couvercle.add(bouton);
  const prise = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 0.35), matPlastique);
  prise.position.set(0, 0.12, 5.2);
  couvercle.add(prise);
  const trou = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12), mat(0x15181c, 0.8));   // évent
  trou.position.set(0.9, 1.5, 2.55);
  couvercle.add(trou);
  scene.add(couvercle);
  const charniere = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.2, 16), matPlastique);
  charniere.rotation.z = Math.PI / 2;
  charniere.position.set(0, 3.02, -2.55);
  scene.add(charniere);

  scene.traverse((o) => {
    if (o.isMesh && o !== sol && o !== comptoir && o !== ecran3d && o !== plaqueSign && o !== eau) { o.castShadow = true; o.receiveShadow = true; }
  });

  // ----- Vapeur -----
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const texVapeur = new THREE.CanvasTexture(c);
  const DUREE = 2.8;
  const bouffees = [];
  for (let i = 0; i < 30; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texVapeur, transparent: true, depthWrite: false, opacity: 0 }));
    s.userData = { age: (i / 30) * DUREE, dx: 0, dz: 0, y0: 4.9 };
    scene.add(s);
    bouffees.push(s);
  }

  // ----- Écran LCD : dessin -----
  let dernierEcran = '';
  function dessinerEcran(e, maintenant) {
    const clignote = e.erreur && Math.floor(maintenant / 500) % 2 === 0;
    const cle = [e.coupure, e.etatTexte, e.tempsTexte, e.infoTexte, e.erreur, e.enOperation, clignote].join('|');
    if (cle === dernierEcran) return;
    dernierEcran = cle;
    const g2 = gEcran, W = 640, H = 200;
    g2.fillStyle = e.coupure ? '#040606' : '#0a1812';
    g2.fillRect(0, 0, W, H);
    if (e.coupure) { texEcran.needsUpdate = true; return; }
    const couleur = e.erreur ? '#ff6b6b' : '#6dffb0';
    g2.fillStyle = couleur;
    g2.globalAlpha = clignote ? 0.3 : 1;
    g2.shadowColor = couleur; g2.shadowBlur = 14;
    g2.textBaseline = 'alphabetic';
    g2.textAlign = 'left';
    g2.font = '700 38px Consolas, "Courier New", monospace';
    g2.fillText((e.etatTexte || '').toUpperCase(), 24, 52);
    g2.textAlign = 'right';
    g2.font = '600 20px Consolas, "Courier New", monospace';
    g2.fillText('EN OPÉRATION', W - 56, 46);
    g2.beginPath(); g2.arc(W - 30, 38, 9, 0, Math.PI * 2);
    if (e.enOperation) g2.fill(); else { g2.globalAlpha *= 0.35; g2.fill(); }
    g2.globalAlpha = clignote ? 0.3 : 1;
    g2.textAlign = 'center';
    g2.font = '700 96px Consolas, "Courier New", monospace';
    g2.fillText(e.tempsTexte || '--:--:--', W / 2, 142);
    g2.font = '600 24px Consolas, "Courier New", monospace';
    g2.globalAlpha = (clignote ? 0.3 : 1) * 0.85;
    g2.fillText((e.infoTexte || '').slice(0, 44), W / 2, 184);
    g2.globalAlpha = 1; g2.shadowBlur = 0;
    texEcran.needsUpdate = true;
  }

  // ----- État reçu depuis app.js -----
  let etat = {
    etat: 'attente', enOperation: false, chauffage: false, temperature: 25, marmite: 'ok', vapeur: false,
    coupure: false, rizTrempe: 0, rizCuisson: 0, erreur: false, etatTexte: 'ATTENTE', tempsTexte: '--:--:--', infoTexte: '',
    alim: '110 V ~ 60 Hz'
  };
  let ouverture = 1, levee = 0, inclinaison = 0, chauffeLisse = 0, chaleurLisse = 0, fCuit = 0;
  const cruCol = new THREE.Color(0xd2ccb4), cuitCol = new THREE.Color(0xfffdf4);
  let alimAffichee = '';

  // ----- Animation -----
  let dernier = performance.now();
  function boucle(now) {
    requestAnimationFrame(boucle);
    const dt = Math.min((now - dernier) / 1000, 0.1);
    dernier = now;

    // Caméra : rotation lente tant que personne n'y touche, puis lissage vers la vue voulue
    if (rotationAuto && now - dernierContact > 4000) vo.theta += dt * 0.12;
    vr.theta = lisser(vr.theta, vo.theta, 8, dt);
    vr.phi = lisser(vr.phi, vo.phi, 8, dt);
    vr.dist = lisser(vr.dist, vo.dist, 8, dt);

    const absente = etat.marmite === 'absente', inclinee = etat.marmite === 'inclinee';

    // Couvercle : ouvert en attente ou si la marmite n'est pas bien en place
    const ouvertCible = (etat.etat === 'attente' || absente || inclinee) ? 1 : 0;
    ouverture = lisser(ouverture, ouvertCible, 6, dt);
    couvercle.rotation.x = -ouverture * 1.9;

    // Marmite : se soulève si absente (couvercle ouvert), se penche si mal placée
    levee = lisser(levee, absente ? 1 : 0, 4, dt);
    inclinaison = lisser(inclinaison, inclinee ? 1 : 0, 6, dt);
    const porte = Math.max(0, (ouverture - 0.7) / 0.3);
    marmite.position.y = 0.85 + levee * porte * 3.4 + inclinaison * 0.3;
    marmite.position.x = inclinaison * 0.55;
    marmite.rotation.z = -inclinaison * 0.22;

    // Chauffage : plaque rouge + lumière + marmite qui rougit
    const chauffe = etat.chauffage && etat.marmite === 'ok' && !etat.coupure;
    chauffeLisse = lisser(chauffeLisse, chauffe ? 1 : 0, 5, dt);
    matPlaque.emissive.setRGB(chauffeLisse * 1.0, chauffeLisse * 0.3, 0);
    lumiereChauffe.intensity = chauffeLisse * 1.8;
    const chaleur = Math.max(0, Math.min(1, (etat.temperature - 25) / 95));
    chaleurLisse = lisser(chaleurLisse, chaleur, 3, dt);
    matMarmite.emissive.setRGB(chaleurLisse * 0.45, chaleurLisse * 0.12, 0);

    // Riz : gris-translucide -> blanc cuit ; l'eau est absorbée pendant la cuisson
    const f = Math.max(0.3 * etat.rizTrempe, etat.rizCuisson);
    fCuit = lisser(fCuit, f, 4, dt);
    matRiz.color.copy(cruCol).lerp(cuitCol, fCuit);
    riz.scale.y = 0.2 + 0.05 * Math.min(1, fCuit * 1.2);
    matEau.opacity = 0.55 * Math.max(0, 1 - etat.rizCuisson / 0.7);
    eau.visible = matEau.opacity > 0.01;

    // LED
    let rgb = [0.15, 0.1, 0];
    if (etat.coupure) rgb = [0, 0, 0];
    else if (etat.erreur) rgb = (Math.floor(now / 350) % 2) ? [1, 0.1, 0.1] : [0.1, 0, 0];
    else if (etat.enOperation) rgb = [0.1, 1, 0.4];
    matLed.emissive.setRGB(rgb[0], rgb[1], rgb[2]);

    // Écrans
    dessinerEcran(etat, now);
    if (etat.alim !== alimAffichee) { alimAffichee = etat.alim; dessinerPlaque(etat.alim); }

    // Vapeur
    const ferme = ouverture < 0.5;
    bouffees.forEach((s) => {
      const d = s.userData;
      d.age += dt;
      if (d.age > DUREE) {
        if (etat.vapeur) {
          d.age = 0;
          d.dx = (Math.random() - 0.5) * (ferme ? 0.7 : 2.4);
          d.dz = (Math.random() - 0.5) * (ferme ? 0.7 : 2.4);
          d.y0 = ferme ? 4.9 : 3.4;
        } else { d.age = DUREE; s.material.opacity = 0; return; }
      }
      const p = d.age / DUREE;
      s.position.set(d.dx + Math.sin(d.age * 2 + d.dz * 5) * 0.2, d.y0 + d.age * 1.0, d.dz);
      s.scale.setScalar(ferme ? 0.45 + d.age * 0.5 : 0.8 + d.age * 0.9);
      s.material.opacity = Math.sin(Math.PI * p) * (ferme ? 0.26 : 0.35);
    });

    placerCamera();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(boucle);

  return {
    mettreAJour(nouvelEtat) { etat = Object.assign(etat, nouvelEtat); },
    vue(nom) {
      if (nom === 'auto') { rotationAuto = !rotationAuto; return rotationAuto; }
      const v = VUES[nom];
      if (v) { Object.assign(vo, v); dernierContact = performance.now(); }
    }
  };
})();
