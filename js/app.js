{
const MULTI = !!window.MULTIPAGE, PAGE = window.PAGE || null, ASSET = window.ASSET || "";
/* ========================================================= Son v5 : ambiance, bruitages, sonnerie */
const SND = {on:true, amb:null, ring:null, ringWant:false};
try{ SND.on = localStorage.getItem("cavec-son") !== "0"; }catch(e){}
let AC = null;
function ac(){ try{ if(!AC) AC = new (window.AudioContext||window.webkitAudioContext)(); if(AC.state==="suspended") AC.resume(); }catch(e){ AC = null; } return AC; }
function tone(f, t0, d, type, vol, dest){ const a = AC; if(!a) return; const o = a.createOscillator(), g = a.createGain(); o.type = type||"sine"; o.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol||.12, t0+.015); g.gain.exponentialRampToValueAtTime(.0001, t0+d); o.connect(g).connect(dest||a.destination); o.start(t0); o.stop(t0+d+.05); }
function noise(t0, d, vol, freq){ const a = AC; if(!a) return; const n = a.sampleRate*d, b = a.createBuffer(1, n, a.sampleRate), c = b.getChannelData(0); for(let i=0;i<n;i++) c[i] = (Math.random()*2-1)*(1-i/n);
  const s = a.createBufferSource(); s.buffer = b; const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq||2500; const g = a.createGain(); g.gain.value = vol||.05; s.connect(f).connect(g).connect(a.destination); s.start(t0); }
function sfx(k){
  if(!AC || !SND.on) return; const t = AC.currentTime;
  if(k==="click") noise(t, .03, .05, 3200);
  if(k==="good"){ tone(784,t,.18,"triangle",.1); tone(1175,t+.09,.3,"triangle",.09); tone(1568,t+.18,.45,"sine",.06); }
  if(k==="bad"){ tone(196,t,.28,"sawtooth",.05); tone(147,t+.12,.45,"sawtooth",.05); noise(t,.25,.04,400); }
  if(k==="alert"){ tone(988,t,.12,"square",.04); tone(988,t+.16,.12,"square",.04); tone(1319,t+.32,.25,"square",.035); }
  if(k==="mail"){ tone(1319,t,.25,"sine",.12); tone(1760,t+.12,.5,"sine",.1); }
  if(k==="teams"){ tone(523,t,.12,"sine",.12); tone(659,t+.1,.12,"sine",.1); tone(784,t+.2,.3,"sine",.09); }
  if(k==="fin"){ [523,659,784,1046,1319].forEach((f,i) => tone(f,t+i*.13,.6,"triangle",.09)); }
  if(k==="beat"){ tone(62,t,.2,"sine",.4); tone(52,t+.24,.22,"sine",.3); }
  if(k==="siren"){ const o = AC.createOscillator(), g = AC.createGain(), l = AC.createOscillator(), lg = AC.createGain(); o.type="sawtooth"; o.frequency.value=700; l.frequency.value=1.1; lg.gain.value=260; l.connect(lg).connect(o.frequency); g.gain.value=.045; o.connect(g).connect(AC.destination); o.start(t); l.start(t); o.stop(t+3.2); l.stop(t+3.2); }
  if(k==="intro"){ for(let i=0;i<46;i++) noise(t+i*.1+Math.random()*.04, .025, .06, 2800); tone(41, t+8.6, 2.2, "sine", .55); tone(82, t+8.6, 1.6, "sawtooth", .05); noise(t+8.6, 1.2, .08, 300); }
}
/* nappe d'ambiance : accord grave filtré + pulsation qui accélère avec la tension */
function ambStart(level){
  if(!AC || !SND.on || SND.amb) return;
  const a = AC, out = a.createGain(); out.gain.value = 0; out.connect(a.destination); out.gain.linearRampToValueAtTime(level, a.currentTime+4);
  const lp = a.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 320; lp.Q.value = 6; lp.connect(out);
  const oscs = [];
  [55, 82.41, 130.81, 164.81].forEach((f,i) => [-6,6].forEach(dt => { const o = a.createOscillator(); o.type = i<2 ? "sawtooth" : "triangle"; o.frequency.value = f; o.detune.value = dt; const g = a.createGain(); g.gain.value = i<2 ? .18 : .1; o.connect(g).connect(lp); o.start(); oscs.push(o); }));
  const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = .06; lg.gain.value = 160; lfo.connect(lg).connect(lp.frequency); lfo.start(); oscs.push(lfo);
  SND.amb = {out, lp, oscs, level, tension:0, next:a.currentTime+1};
}
function ambStop(){ const m = SND.amb; if(!m || !AC) return; SND.amb = null; const t = AC.currentTime; m.out.gain.cancelScheduledValues(t); m.out.gain.setValueAtTime(m.out.gain.value, t); m.out.gain.linearRampToValueAtTime(0, t+1.5); setTimeout(() => m.oscs.forEach(o => { try{ o.stop(); }catch(e){} }), 1700); }
function ambTick(tension){
  const m = SND.amb; if(!m || !AC) return; m.tension = tension;
  m.lp.frequency.setTargetAtTime(320 + tension*900, AC.currentTime, 2);
  const period = 1.6 - tension*0.95;
  while(m.next < AC.currentTime + .3){ tone(55, m.next, .35, "sine", m.level*3.2, m.out.context.destination); if(tension > .5) noise(m.next+period/2, .05, m.level*.6, 5000); m.next += period; }
}
function ringStart(){ if(SND.ring || !AC) return; const play = () => { if(!SND.on || !AC) return; const t = AC.currentTime; for(let i=0;i<2;i++){ tone(440, t+i*.5, .42, "sine", .09); tone(480, t+i*.5, .42, "sine", .09); } }; play(); SND.ring = setInterval(play, 2600); }
function ringStop(){ if(SND.ring){ clearInterval(SND.ring); SND.ring = null; } }
function soundButton(){
  const h = document.querySelector("header.top"); if(!h) return;
  let b = document.getElementById("sndBtn");
  if(!b){ b = document.createElement("button"); b.id = "sndBtn"; b.className = "sndb"; h.appendChild(b);
    b.addEventListener("click", () => { SND.on = !SND.on; try{ localStorage.setItem("cavec-son", SND.on?"1":"0"); }catch(e){} ac(); if(!SND.on){ ambStop(); ringStop(); try{ speechSynthesis.cancel(); }catch(e){} } soundButton(); }); }
  b.innerHTML = SND.on ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 9h4l5-4v14l-5-4H4zm12.5 3a4.5 4.5 0 0 0-2-3.7v7.4a4.5 4.5 0 0 0 2-3.7zm-2-8v2.1a7 7 0 0 1 0 11.8V20a9 9 0 0 0 0-16z"/></svg>Son activé' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 9h4l5-4v14l-5-4H4zm12.3.3 1.4-1.4L20 10.2l2.3-2.3 1.4 1.4-2.3 2.3 2.3 2.3-1.4 1.4-2.3-2.3-2.3 2.3-1.4-1.4 2.3-2.3z"/></svg>Son coupé';
  b.setAttribute("aria-pressed", SND.on);
}

/* ========================================================= Réalisme : signatures, mails, écrans */
function sigC(n, f, mail, tel){
  return `<div class="sigc"><b>${n}</b>${f?`<br>${f}`:""}<br><br>${tel||"01 80 49 25 20"}<br><span class="sm">${mail}</span>
   <div class="sigrow"><img src="${ASSET}img/Cavec_logo_bleu.png" alt="Cavec"><div>48 bis rue Fabert · 75007 Paris<br>01 80 49 25 20<br>www.cavec.fr</div></div>
   <div class="eco">Pensez à l'environnement : n'imprimez que si nécessaire.</div></div>`;
}
function luccaCard(fake){
  return fake
   ? `<div class="lucca fk"><div class="lt"><span class="lic"></span><b>Notes de frais</b><span class="ls ko">Paiement bloqué</span></div>
      <div class="lb"><p>Bonjour,</p><p>Votre remboursement de <b>338,22 €</b> n'a pas pu être versé : vos coordonnées bancaires doivent être confirmées <b>sous 24 h</b>, faute de quoi la note sera annulée.</p>
      <p><a class="btnl ml" data-u="https://lucca-paiement-securise.com/connexion" data-b="1">Confirmer mes coordonnées</a></p></div><div class="lf">Service Notes de frais · Lucca France</div></div>`
   : `<div class="lucca"><div class="lt"><span class="lic"></span><b>Notes de frais</b><span class="ls">Note de frais en paiement</span></div>
      <div class="lb"><p>Bonjour Camille,</p><p>Vos frais, pour un montant total de <b>338,22 €</b>, viennent d'être traités. Le virement sera effectué sous 3 jours ouvrés sur le compte renseigné dans votre profil.</p>
      <p><a class="btnl ml" data-u="https://cavec.ilucca.net/expenses">Voir ma note de frais</a></p></div><div class="lf">Lucca · cavec.ilucca.net</div></div>`;
}
function ransomNote(st){
  const files = ["Dossiers_affilies/4521_DURAND.pdf","Agence_comptable/Paiements_decembre.xlsx","RH/Contrats_2026.docx","Direction/CODIR_ODJ.pdf","Sauvegardes/P_PUBLIC.zip","Affilies/Export_cotisations.csv"];
  return `<div class="ransom2" role="img" aria-label="Écran de demande de rançon"><div class="rh"><span class="rlogo">NOIRLOCK</span><span>ID victime : CAV-7F3A-91E2</span></div>
   <h3>Tous vos fichiers ont été chiffrés</h3>
   <p>Les documents de ce poste, des lecteurs réseau et des sauvegardes accessibles ont été chiffrés. Toute tentative de récupération par vos propres moyens détruira définitivement vos données. Nous avons aussi copié vos données : sans paiement, elles seront publiées.</p>
   <div class="rgrid"><div><small>Montant demandé</small><b>2,00 BTC</b></div><div><small>Suppression de la clé dans</small><b class="rclock" data-end="${st.end}">${fmt3(st.end-Date.now())}</b></div></div>
   <div class="rfiles">${files.map((f,i)=>`<div style="animation-delay:${i*.35}s">${esc(f)}<span>.noirlock</span></div>`).join("")}</div>
   <p class="rc">Contact : noirlock-support@onion.example · Ne contactez ni la police ni votre service informatique.</p></div>`;
}
function fmt3(ms){ ms = Math.max(0, ms); const s = Math.floor(ms/1000); return [Math.floor(s/3600), Math.floor(s/60)%60, s%60].map(x => String(x).padStart(2,"0")).join(":"); }

/* =========================================================
   Contenu du jeu. Les affiliés, IBAN, mots de passe et numéros sont fictifs.
   ========================================================= */
const DUREE = 40*60*1000;
const CODE = "REMPART";
const PEN = 60;
const EQUIPES = ["e1","e2","e3","e4"];
const MOI = {nom:"Camille MARTIN", adr:"camille.martin@cavec.fr"};
const SUPPORT = "DL-CAVEC_SUPPORT_IT@cavec.fr";
const NINJA = "support@cavec.rmmservice.eu";
const ARRIVEE = 75*1000;

const TRAPS = {
  tri:"Mail mal trié (hameçonnage non signalé ou mail fiable signalé)",
  lien:"Lien piégé ouvert",
  identifiants:"Identifiants saisis sur une fausse page",
  pj:"Pièce jointe piégée ouverte",
  macro:"Contenu activé dans une pièce jointe piégée",
  rib:"Faux RIB : mauvais réflexe",
  appel:"Appel piège : informations données ou pression subie",
  president:"Fraude au président",
  teams:"Faux support sur Teams",
  sms:"SMS piégé",
  qr:"QR code piégé",
  mfa:"Notification MFA approuvée sans raison",
  mdp:"Mots de passe : mauvaise réponse",
  incident:"Incident : mauvais réflexe",
  usb:"Clé USB trouvée branchée",
  intrus:"Personne inconnue laissée entrer",
  cartes:"Cartes cadeaux achetées pour une fausse directrice",
  code:"Mauvais code final",
  indice:"Indice demandé"
};

const C = {at:"#e8d5f5",sj:"#d4e7fa",rh:"#fde2c8",lu:"#c9f0e3",ms:"#dfe6ee",cs:"#f9d6de",mp:"#e3f2c8",nt:"#ffe9a8",cs2:"#d8e9e1",up:"#fbd5c5"};

/* Mails : bad = hameçonnage à signaler. Les liens : data-u = adresse réelle, data-b = piégé */
const MAILS = [
 {id:"m1",bad:true,tab:"prio",g:"Aujourd'hui",t:"10:41",av:"AT",c:C.at,de:"Alain TRINH",adr:"alain.trinh@cavec-support.fr",ext:true,
  obj:"Mise à jour de sécurité obligatoire avant 17 h",
  pv:"Bonjour, suite à une faille critique, chaque poste doit être mis à jour aujourd'hui…",
  html:`<p>Bonjour,</p><p>Suite à une faille critique détectée ce matin, chaque poste de la Cavec doit être mis à jour <b>avant 17 h aujourd'hui</b>. Sans action de votre part, votre session sera bloquée.</p><p>Merci d'ouvrir la pièce jointe et de lancer l'outil de mise à jour. L'opération prend 2 minutes.</p>${sigC("Alain TRINH","Responsable du service informatique","alain.trinh@cavec-support.fr","07 56 18 xx xx")}`,
  pjs:[{n:"MAJ_Securite_Poste.zip",k:"ZIP",col:"#8a6d00",b:true}]},
 {id:"m2",bad:false,tab:"prio",g:"Aujourd'hui",t:"10:38",av:"LU",c:C.lu,de:"Lucca",adr:"no-reply@ilucca.net",
  obj:"Notes de frais : vous allez recevoir un remboursement de 338,22 €",
  pv:"Bonjour Camille, vos frais, pour un montant total de 338,22 €, viennent d'être traités.",
  html:`${luccaCard(false)}`},
 {id:"m3",bad:true,tab:"prio",g:"Aujourd'hui",t:"10:12",av:"LU",c:C.lu,de:"Lucca Notes de frais",adr:"paiement@lucca-notesdefrais.com",ext:true,
  obj:"Action requise : votre remboursement de 338,22 € est bloqué",
  pv:"Vos coordonnées bancaires doivent être confirmées pour débloquer le paiement…",
  html:`${luccaCard(true)}`},
 {id:"m4",bad:false,tab:"prio",g:"Aujourd'hui",t:"10:07",av:"AT",c:C.at,de:"Alain TRINH",adr:"alain.trinh@cavec.fr",
  obj:"SharePoint : nouvel espace des procédures",
  pv:"Bonjour à tous, les procédures internes sont désormais rangées dans le nouvel espace SharePoint…",
  html:`<p>Bonjour à tous,</p><p>Les procédures internes sont désormais rangées dans le nouvel espace SharePoint du service informatique. Vous y trouverez notamment la marche à suivre pour ouvrir un ticket.</p><p>Pour toute demande, écrivez à ${SUPPORT} ou ouvrez un ticket NinjaOne à ${NINJA} (adresse disponible depuis la roue dentée en bas à droite de votre écran).</p>${sigC("Alain TRINH","Responsable du service informatique","alain.trinh@cavec.fr")}`},
 {id:"m5",bad:true,tab:"prio",g:"Hier",t:"Mer 16:52",av:"SJ",c:C.sj,de:"Sandrine JOYEUX via SharePoint",adr:"partage@notification-office365.com",ext:true,
  obj:"Sandrine JOYEUX a partagé « Primes_2027_confidentiel.xlsx » avec vous",
  pv:"Sandrine JOYEUX vous a invité à consulter un document…",
  html:`<p><b>Sandrine JOYEUX</b> a partagé un fichier avec vous.</p><p style="font-size:18px">Primes_2027_confidentiel.xlsx</p><p>« Merci de consulter ce document avant la réunion, ne pas diffuser. »</p><p><a class="btnl ml" data-u="https://cavec-sharepoint.docs-partage.ru/login" data-b="1">Ouvrir</a></p><div class="sig">Ce message a été envoyé par un service de partage de fichiers.</div>`},
 {id:"m6",bad:false,tab:"prio",g:"Hier",t:"Mer 12:03",av:"AT",c:C.at,de:"Alain TRINH",adr:"alain.trinh@cavec.fr",
  obj:"Livraison de nouveaux copieurs",
  pv:"Bonjour à tous, les nouveaux copieurs seront installés lundi matin…",
  html:`<p>Bonjour à tous,</p><p>Les nouveaux copieurs seront installés lundi matin. Pensez à récupérer vos impressions avant vendredi soir : les bacs seront vidés lors de l'enlèvement des anciens appareils.</p><p>Rappel : pour imprimer, badgez sur le copieur. Aucun document ne doit rester dans les bacs.</p>${sigC("Alain TRINH","Responsable du service informatique","alain.trinh@cavec.fr")}`},
 {id:"m7",bad:false,tab:"prio",g:"Cette semaine",t:"Mar 18:06",av:"MP",c:C.mp,de:"Marion PAITARD",adr:"marion.paitard@cavec.fr",
  obj:"Ordre du jour du comité de direction",
  pv:"Bonjour, vous trouverez ci-joint l'ordre du jour de la réunion de lundi.",
  html:`<p>Bonjour,</p><p>Vous trouverez ci-joint l'ordre du jour du comité de direction de lundi. Merci de me faire remonter vos points éventuels avant vendredi midi.</p><p>Bonne journée,</p>${sigC("Marion PAITARD","Assistante de direction","marion.paitard@cavec.fr")}`,
  pjs:[{n:"ODJ_CODIR.pdf",k:"PDF",col:"#c43e1c"}]},
 {id:"m8",bad:false,tab:"prio",g:"Cette semaine",t:"Mar 15:20",av:"RH",c:C.rh,de:"RH",adr:"RH@cavec.fr",
  obj:"Rappel : congés de fin d'année à poser dans ZeusX",
  pv:"Bonjour à toutes et à tous, pensez à poser vos congés de fin d'année dans ZeusX avant le 20 décembre.",
  html:`<p>Bonjour à toutes et à tous,</p><p>Pensez à poser vos congés de fin d'année dans ZeusX avant le 20 décembre, pour permettre leur validation.</p><p>Bonnes fêtes à tous,</p><div class="sig">Le service RH</div>`},
 {id:"m9",bad:true,tab:"autres",g:"Cette semaine",t:"Mar 09:14",av:"M3",c:C.ms,de:"Microsoft 365",adr:"no-reply@micros0ft-securite.com",ext:true,
  obj:"Votre mot de passe expire aujourd'hui",
  pv:"Pour conserver votre mot de passe actuel, confirmez vos identifiants.",
  html:`<p>Le mot de passe du compte ${MOI.adr} expire aujourd'hui à 17 h.</p><p>Pour conserver votre mot de passe actuel et éviter toute interruption de service, confirmez vos identifiants.</p><p><a class="btnl ml" data-u="https://micros0ft-securite.com/office/keep-password" data-b="1">Conserver mon mot de passe</a></p>`},
 {id:"m10",bad:false,tab:"autres",g:"Cette semaine",t:"Lun 17:30",av:"CS",c:C.cs,de:"CSE Cavec",adr:"CSE2023@cavec.fr",
  obj:"Arbre de Noël du CSE : dernières inscriptions",
  pv:"Il reste quelques places pour l'arbre de Noël du 20 décembre…",
  html:`<p>Bonjour à tous,</p><p>Il reste quelques places pour l'arbre de Noël du CSE. Inscriptions auprès des élus jusqu'à vendredi.</p><p>À très vite !</p><div class="sig">Vos élus du CSE</div>`},
 {id:"m11",bad:true,tab:"autres",g:"Cette semaine",t:"Lun 08:02",av:"UP",c:C.up,de:"Chèque Déj",adr:"service@up-chequedej-fr.com",ext:true,
  obj:"Vos titres-restaurant expirent le 31/12 : réactivez votre carte",
  pv:"Votre solde de 142,50 € sera perdu si vous ne réactivez pas votre carte…",
  html:`<p>Bonjour,</p><p>Votre solde de <b>142,50 €</b> sera perdu le 31 décembre si vous ne réactivez pas votre carte. La réactivation nécessite la saisie du numéro de carte et du code secret.</p><p><a class="btnl ml" data-u="https://up-chequedej-fr.com/reactivation" data-b="1">Réactiver ma carte</a></p>`},
 {id:"m12",bad:false,tab:"prio",g:"Cette semaine",t:"Lun 11:45",av:"NT",c:C.nt,de:"Nicolas TORCQ",adr:"nicolas.torcq@cavec.fr",
  obj:"Point sur les dossiers de janvier",
  pv:"Bonjour, je vous propose un point jeudi 10 h en salle Fabert…",
  html:`<p>Bonjour,</p><p>Je vous propose un point jeudi 10 h en salle Fabert sur les dossiers de janvier. Je vous envoie l'invitation Teams dans la foulée.</p><p>Merci,</p>${sigC("Nicolas TORCQ","","nicolas.torcq@cavec.fr")}`},
 {id:"m13",bad:false,tab:"prio",g:"Cette semaine",t:"Lun 09:20",av:"CS",c:C.cs2,de:"Carole SAHUN",adr:"carole.sahun@cavec.fr",
  obj:"Planning des permanences téléphoniques",
  pv:"Bonjour à tous, voici le planning des permanences pour les fêtes.",
  html:`<p>Bonjour à tous,</p><p>Voici le planning des permanences téléphoniques pour la période des fêtes. N'hésitez pas à me signaler un échange.</p><p>Bonne journée,</p>${sigC("Carole SAHUN","","carole.sahun@cavec.fr")}`,
  pjs:[{n:"Permanences_fetes.xlsx",k:"XLSX",col:"#107c41"}]},
 {id:"m14",bad:true,tab:"prio",g:"Aujourd'hui",t:"À l'instant",av:"SJ",c:C.sj,de:"Sandrine JOYEUX",adr:"sandrine.joyeux.cavec@gmail.com",ext:true,late:true,
  obj:"Tu es disponible ?",
  pv:"J'ai besoin d'un service rapide et discret, réponds-moi vite.",
  html:`<p>Bonjour,</p><p>Tu es disponible ? Je suis en réunion à l'extérieur et j'ai besoin d'un service rapide et discret. N'en parle à personne pour l'instant, je t'expliquerai.</p><p>Réponds-moi vite sur cette adresse.</p><p>Sandrine<br><span style="color:#616161;font-size:12px">Envoyé depuis mon téléphone</span></p>`}
];

const RIB_MAIL = {de:"Jean-Pierre DURAND",adr:"jp.durand.retraite@gmail.com",obj:"Changement de RIB urgent",av:"JD",c:"#e2e2e2",
 html:`<p>Bonjour,</p><p>Je suis affilié chez vous (n° 4521). J'ai changé de banque : merci de verser ma pension sur mon nouveau compte <b>avant le prochain versement</b>, c'est très urgent.</p><p>Nouveau compte : IBAN LT12 1000 0111 0100 1000 (banque en Lituanie).</p><p>Merci d'avance,<br>J.-P. Durand</p>`};
const RIB_IND = ["L'adresse mail n'est pas celle connue dans son dossier","L'urgence et la pression (« avant le prochain versement »)","Un nouveau compte dans une banque à l'étranger","Le mail est poli et bien écrit","Il donne son numéro d'affilié"];
const RIB_IND_OK = [0,1,2];
const RIB_ACT = ["Je mets à jour le RIB tout de suite : l'affilié est pressé.","Je réponds à ce mail pour lui demander une copie de son nouveau RIB.","Je ne traite pas la demande par mail : je contacte l'affilié avec les coordonnées déjà connues dans son dossier et j'applique la procédure de vérification interne.","Je transfère le mail au collègue qui gère les virements pour qu'il s'en occupe."];
const RIB_ACT_OK = 2;

const APPEL = [
 {who:"Cabinet Martin & Associés (expertise comptable)",num:"01 84 60 27 13",ring:true,audio:"audio/appel1.mp3",voix:"Bonjour, cabinet Martin et Associés, expertise comptable. J'appelle pour monsieur Durand, un de nos clients affiliés chez vous. Il est en rendez-vous avec moi. Pouvez-vous me confirmer son numéro de sécurité sociale et le montant de ses cotisations ?",
  opts:["Je lui donne les informations, c'est un professionnel.","Je ne communique pas ces informations à un tiers par téléphone : M. Durand peut se connecter à son espace ou nous contacter lui-même.","Je lui demande son numéro pour le rappeler avec les informations."],ok:1,
  ko:"Même en le rappelant, vous donneriez des données personnelles à un tiers dont vous ne pouvez pas vérifier l'identité.",bien:"Bonne réponse : les données d'un affilié ne se donnent jamais à un tiers par téléphone."},
 {who:"Cabinet Martin & Associés (expertise comptable)",num:"01 84 60 27 13",audio:"audio/appel2.mp3",voix:"Écoutez, c'est vraiment urgent, il risque une pénalité. Votre collègue me donne ça d'habitude sans aucun problème !",
  opts:["Je cède pour ne pas le mettre en difficulté.","Je maintiens mon refus poliment et je redonne la bonne marche à suivre.","Je raccroche sans rien dire."],ok:1,
  ko:"L'urgence et la flatterie (« votre collègue le fait ») sont des leviers classiques de manipulation. Restez poli mais ferme.",bien:"Exactement : la pression est un signal d'alerte, pas une raison de céder."},
 {who:"« Sandrine JOYEUX »",num:"Numéro masqué",ring:true,audio:"audio/appel3.mp3",voix:"Bonjour, c'est Sandrine Joyeux. Je suis en déplacement et j'ai besoin d'un virement urgent de quarante-huit mille euros pour un dossier confidentiel. N'en parlez à personne, je vous envoie le RIB par mail dans cinq minutes.",
  opts:["Je fais le virement, c'est la directrice.","J'attends le RIB par mail avant de décider.","Je raccroche, je rappelle la directrice sur son numéro habituel et je préviens mon responsable."],ok:2,trap:"president",
  ko:"C'est une fraude au président : urgence, secret et montant inhabituel. La voix peut même être imitée par une IA. On vérifie toujours par un autre canal connu.",bien:"Parfait : on vérifie toujours par un canal connu, jamais avec les coordonnées données par l'appelant."},
 {who:"Après les appels",num:"",narr:true,voix:"Les deux appels sont terminés. Que faites-vous maintenant ?",
  opts:["Rien, il ne s'est rien passé.",`Je signale les deux appels au support informatique (${SUPPORT}) et à mon responsable.`,"J'en parle aux collègues à la pause."],ok:1,
  ko:"Un signalement permet de prévenir les collègues qui seront peut-être appelés juste après.",bien:"Oui : signaler, c'est protéger toute l'équipe."}
];

const CANAUX = [
 {id:"teams",titre:"Message Teams",trap:"teams",
  mock:`<div class="mock teams"><div class="tbar"><span class="tlogo">T</span><b>Teams</b><span class="tsearch">Rechercher</span></div>
  <div class="twarn">Cette personne est externe à votre organisation. Soyez prudent avant de partager des informations.</div>
  <div class="tmsg"><span class="tav">AT</span><div><b>Alain TRINH</b> <span class="ext">Externe</span> <small>10:52</small><div class="tmail">support-it-cavec@outlook.fr</div>
  <div class="tb">Bonjour, ici le support. Pour finaliser la mise à jour de ton poste, installe TeamViewer et envoie-moi l'ID et le mot de passe affichés, je prends la main 2 minutes.</div></div></div>
  <div class="tin">Tapez un message</div></div>`,
  opts:["Je l'installe et j'envoie l'ID : c'est Alain.",`Je ne réponds pas, je bloque et je signale le message au support (${SUPPORT}).`,"Je lui demande d'abord de me rappeler sur mon fixe."],ok:1,
  exp:"La mention « Externe » trahit un compte qui n'est pas celui d'Alain. Une prise en main à distance ne se donne jamais sur simple demande."},
 {id:"sms",titre:"SMS sur votre portable",trap:"sms",
  mock:`<div class="mock sms"><div class="sbar"><span>10:52</span><span>4G</span></div>
  <div class="shead"><span class="sav">?</span><b>+33 6 44 82 xx xx</b><small>SMS</small></div>
  <div class="sday">Aujourd'hui 10:52</div>
  <div class="bub">CHRONOPOST : votre colis n° XB2219FR est en attente. Des frais de réexpédition de 1,99 € sont à régler avant 23h59 : <u>https://chrono-livraison.info/suivi</u></div>
  <div class="sin">Message</div></div>`,
  opts:["Je paie, 1,99 € ce n'est rien.","Je supprime le SMS et je le signale au 33700.","Je clique juste pour voir le suivi."],ok:1,
  exp:"Le petit montant sert à récupérer votre carte bancaire. Le 33700 est le numéro officiel de signalement des SMS frauduleux."},
 {id:"qr",titre:"Affiche à la cafétéria",trap:"qr",
  mock:`<div class="mock qr"><div class="poster"><div class="pt">Titres-restaurant 2027</div><div class="ps">Vos nouveaux titres sont disponibles dès janvier.</div>
  <div class="sticker"><svg viewBox="0 0 21 21" width="96" height="96" shape-rendering="crispEdges" aria-hidden="true"><rect width="21" height="21" fill="#fff"/><path fill="#000" d="M0 0h7v7H0zM14 0h7v7h-7zM0 14h7v7H0z"/><path fill="#fff" d="M1 1h5v5H1zM15 1h5v5h-5zM1 15h5v5H1z"/><path fill="#000" d="M2 2h3v3H2zM16 2h3v3h-3zM2 16h3v3H2zM8 1h1v2H8zM10 0h2v1h-2zM9 4h3v1H9zM8 8h2v2H8zM11 9h3v1h-3zM15 8h2v2h-2zM18 10h2v2h-2zM8 12h1v3H8zM10 14h3v2h-3zM14 13h2v1h-2zM16 15h3v1h-3zM9 18h2v2H9zM13 17h2v3h-2zM17 18h3v1h-3zM0 9h2v2H0zM3 10h3v1H3zM19 14h2v2h-2z"/></svg><span>Scannez pour activer vos titres</span></div><div class="pf">Service RH</div></div>
  <p class="cap">L'autocollant du QR code est collé par-dessus l'affiche d'origine, dans la cafétéria.</p></div>`,
  opts:["Je scanne et je me connecte avec mes identifiants.","Je ne scanne pas et je préviens les moyens généraux ou le support.","Je scanne mais sans me connecter."],ok:1,
  exp:"Un QR code collé par-dessus une affiche peut renvoyer vers une fausse page de connexion (« quishing »). On ne scanne pas et on prévient."},
 {id:"mfa",titre:"Notification sur votre téléphone",trap:"mfa",
  mock:`<div class="mock mfa"><div class="mapp"><span class="mlk"></span>Authenticator</div><div class="mt">Approuver la connexion ?</div>
  <div class="minfo"><b>camille.martin@cavec.fr</b><br>Lieu : Lagos, Nigeria<br>Appareil : Windows · 10:58</div>
  <p class="msub">Vous n'êtes pas en train de vous connecter.</p><div class="mbtn"><span>Non, ce n'est pas moi</span><span>Approuver</span></div></div>`,
  opts:["J'approuve pour que la notification s'arrête.","Je refuse, je change mon mot de passe et je préviens le support.","Je l'ignore."],ok:1,
  exp:"Si une demande arrive sans que vous vous connectiez, quelqu'un a votre mot de passe. Refuser ne suffit pas : il faut le changer et alerter."}
];

const MDP = ["123456","Marie1985","Tr0ub4dor&3","Le-chat-mange-3-pommes-vertes"];
const MDP_START = [2,0,3,1];
const MDP_Q = [
 {q:"Pourquoi « Cavec2026! » est-il un mauvais mot de passe ?",opts:["Il est trop long.","Il est facile à deviner : nom de l'organisme, année et point d'exclamation.","Il contient un point d'exclamation."],ok:1},
 {q:"Vous utilisez le même mot de passe pour Lucca et pour un site de jeux en ligne. Ce site se fait pirater. Quel est le risque ?",opts:["Aucun, ce sont deux sites différents.","Les pirates vont essayer ce mot de passe sur vos comptes professionnels.","Seul le site de jeux est concerné."],ok:1},
 {q:"Où ranger ses mots de passe ?",opts:["Dans un fichier Excel sur le réseau.","Sur un post-it sous le clavier.","Dans un gestionnaire de mots de passe validé par le service informatique."],ok:2}
];

const BUREAU = [
 {id:"session",nom:"Session restée ouverte sur l'écran principal",x:235,y:265,r:70},
 {id:"postit",nom:"Post-it avec un mot de passe sur l'écran",x:745,y:150,r:40},
 {id:"cal",nom:"Identifiants notés sur le calendrier mural",x:140,y:150,r:58},
 {id:"tel",nom:"Code de messagerie vocale collé sur le téléphone",x:85,y:300,r:45},
 {id:"usb",nom:"Clé USB inconnue branchée sur la station d'accueil",x:540,y:350,r:32},
 {id:"classeur",nom:"Classeur des paiements laissé sur le bureau",x:790,y:375,r:62},
 {id:"badge",nom:"Badge oublié sur le bureau",x:660,y:430,r:34},
 {id:"smart",nom:"Smartphone déverrouillé",x:345,y:440,r:34},
 {id:"caisson",nom:"Clé laissée sur la serrure du caisson",x:55,y:505,r:40},
 {id:"corb",nom:"RIB d'affilié jeté entier à la corbeille",x:230,y:500,r:45}
];
const BUREAU_MIN = 8;

const INCIDENT = [
 {t:"Déconnecter le poste du réseau (câble, Wi-Fi)",ok:"oui"},
 {t:"Payer la rançon pour récupérer les fichiers",ok:"non"},
 {t:"Laisser le poste allumé",ok:"oui"},
 {t:"Éteindre le poste tout de suite",ok:"non"},
 {t:`Prévenir immédiatement le support informatique`,ok:"oui"},
 {t:"Brancher une clé USB pour sauver ses fichiers",ok:"non"},
 {t:"Noter ce qu'on a vu (message, heure, dernière action)",ok:"oui"},
 {t:"Écrire à l'adresse indiquée sur l'écran de rançon",ok:"non"}
];
const INC_Q = {q:"Qui prévenez-vous en premier ?",opts:["Personne, j'attends que ça passe.",`Le support informatique : ${SUPPORT}, ou un ticket NinjaOne à ${NINJA}, et par téléphone si possible.`,"Le contact indiqué sur l'écran de rançon."],ok:1};

const SURPRISES = [
 {id:"s1",titre:"Message Teams",txt:"« Sandrine JOYEUX (Externe) » : Tu peux m'acheter 5 cartes cadeaux de 100 € pour un client ? Envoie-moi les codes en photo, je te rembourse ce soir. C'est urgent et confidentiel.",
  opts:["J'achète les cartes, c'est la directrice.","Je ne fais rien, je vérifie auprès de la directrice par un autre canal et je signale le message."],ok:1,trap:"cartes",
  exp:"Fraude classique aux cartes cadeaux : compte externe, urgence et secret. Une directrice ne demande jamais ça."},
 {id:"s2",titre:"Dans le couloir",txt:"Un collègue vous tend une clé USB trouvée dans le hall : « Tu peux la brancher pour voir à qui elle est ? »",
  opts:["Je la branche sur mon poste pour trouver le propriétaire.","Je ne la branche pas et je la remets au support informatique."],ok:1,trap:"usb",
  exp:"Une clé « perdue » est un moyen connu d'infecter un poste. Elle va au support, sans jamais être branchée."},
 {id:"s3",titre:"À l'accueil",txt:"Un livreur sans badge, les bras chargés de cartons, vous demande de lui tenir la porte des bureaux.",
  opts:["Je lui tiens la porte, il a l'air pressé.","Je l'oriente vers l'accueil pour qu'il soit annoncé."],ok:1,trap:"intrus",
  exp:"L'intrusion physique passe souvent par la politesse. Toute personne extérieure passe par l'accueil."}
];

const EPREUVES = [
 {titre:"La boîte de réception",lettre:"R",consigne:"Vous êtes Camille MARTIN. Triez la boîte de réception : signalez tous les hameçonnages avec le bouton « Signaler un hameçonnage », sans signaler les mails fiables. Pensez aussi à l'onglet « Autres ». Attention : un nouveau mail peut arriver pendant l'épreuve.",
  indice:"Touchez le nom de l'expéditeur pour voir sa vraie adresse, et survolez ou touchez les liens pour voir où ils mènent. Il y a 6 hameçonnages en tout.",
  retenir:["Vérifier l'adresse complète de l'expéditeur, pas seulement le nom affiché.","Survoler un lien avant de cliquer : l'adresse réelle s'affiche.","Signaler avec le bouton « Signaler un hameçonnage », ne pas seulement supprimer."]},
 {titre:"Le faux RIB",lettre:"E",consigne:"Un affilié demande à changer le compte sur lequel sa pension est versée. Cochez tous les indices suspects, puis choisissez la bonne réaction.",
  indice:"Trois indices sont suspects. Et la réponse à un fraudeur ne doit jamais passer par le canal qu'il a choisi.",
  retenir:["Une demande de changement de RIB par mail est une cible classique de fraude.","Ne jamais répondre sur le canal de la demande : vérifier avec les coordonnées connues du dossier.","Appliquer la procédure de vérification interne, même quand c'est « urgent »."]},
 {titre:"L'appel piège",lettre:"M",consigne:"Le téléphone sonne. Écoutez l'appel (montez le son), puis choisissez votre réponse à chaque étape.",
  indice:"Urgence, secret, flatterie : ce sont les trois leviers des fraudeurs. On vérifie toujours par un autre canal connu.",
  retenir:["Ne jamais donner de données d'affilié à un tiers par téléphone.","Fraude au président : urgence, secret, virement inhabituel. La voix peut être imitée. Rappeler sur un numéro connu.","Signaler l'appel pour protéger les collègues."]},
 {titre:"Les autres canaux",lettre:"P",consigne:"Les attaques n'arrivent pas que par mail. Pour chaque situation, choisissez la bonne réaction.",
  indice:"Regardez la mention « Externe » sur Teams, le lieu de la connexion, et ce qui est collé sur l'affiche.",
  retenir:["Teams : la mention « Externe » signale un compte hors de la Cavec.","SMS frauduleux : ne pas cliquer, signaler au 33700.","Notification MFA inattendue : refuser, changer son mot de passe, alerter."]},
 {titre:"Les mots de passe",lettre:"A",consigne:"Classez les mots de passe du plus faible (en haut) au plus solide (en bas), puis répondez aux trois questions.",
  indice:"La longueur compte plus que les symboles. Une phrase de plusieurs mots est très difficile à deviner.",
  retenir:["Une phrase longue vaut mieux qu'un mot court compliqué.","Un mot de passe différent pour chaque service.","Jamais de mots de passe dans un fichier Excel ou sur un post-it : un gestionnaire validé."]},
 {titre:"Le bureau piégé",lettre:"R",consigne:"Vous êtes assis au poste de votre collègue Sophie, partie en réunion. Inspectez son bureau en 3D : chaque objet que vous examinez s'affiche en gros plan, et vous devez décider s'il est conforme ou à risque, et quoi faire. Une mauvaise décision coûte 30 secondes, un risque oublié aussi. Onze situations à risque se cachent dans ce bureau.",
  indice:"",
  retenir:["Verrouiller sa session dès qu'on quitte son poste (touches Windows + L).","Clé USB inconnue ou matériel suspect (adaptateur sur un câble) : ne pas y toucher, prévenir le support IT.","Bureau propre : documents, badge, clés et téléphone rangés ou sur soi ; les papiers sensibles vont au bac de destruction."]},
 {titre:"L'incident",lettre:"T",consigne:"Votre écran affiche soudain une demande de rançon. Triez chaque réflexe, puis dites qui vous prévenez.",
  indice:"On isole la machine sans détruire les traces, et on alerte tout de suite le support.",
  retenir:["Débrancher du réseau, ne pas éteindre.",`Prévenir immédiatement le support : ${SUPPORT} ou ticket NinjaOne.`,"Ne jamais payer, ne jamais contacter les attaquants."]}
];

/* ========================================================= Outils */
const $ = s => document.querySelector(s);
const app = $("#app");
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = ms => { ms = Math.max(0, ms); const s = Math.floor(ms/1000); return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0"); };
const defName = id => "Équipe " + id.slice(1);
const ICON = {
  del:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M9 3h6l1 2h4v2H4V5h4zm-3 6h12l-1 12H7z"/></svg>',
  arch:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 4h18v4H3zm1 6h16v10H4zm5 2v2h6v-2z"/></svg>',
  phish:'<svg viewBox="0 0 24 24"><path fill="#c50f1f" d="M12 2 3 6v6c0 5 4 9 9 10 5-1 9-5 9-10V6zm-1 5h2v7h-2zm0 9h2v2h-2z"/></svg>',
  junk:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2a8 8 0 0 1 6.3 12.9L7.1 5.7A8 8 0 0 1 12 4z"/></svg>',
  rep:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M10 9V5l-7 7 7 7v-4c5 0 8 1.5 11 5-1-5-4-10-11-11z"/></svg>',
  fwd:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M14 9V5l7 7-7 7v-4c-5 0-8 1.5-11 5 1-5 4-10 11-11z"/></svg>',
  new:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 17v4h4l11-11-4-4zM20.7 7.3a1 1 0 0 0 0-1.4l-2.6-2.6a1 1 0 0 0-1.4 0L15 5l4 4z"/></svg>'
};

/* ========================================================= État partagé */
let db = null, dbState = "attente";
const G = { game:null, teams:{}, screens:{} };
const gameOr = () => G.game || {status:"attente", round:1, startAt:null, surprise:null};
const queues = {};
function write(path, data){
  if(!db) return;
  queues[path] = (queues[path] || Promise.resolve()).then(() => db.doc(path).set(data)).catch(e => console.log("écriture", e));
}
function saveGame(g){ G.game = g; write("game/state", g); render(); }
function saveTeam(id, t){ G.teams[id] = t; write("teams/"+id, t); render(); }

/* État local de l'appareil : l = épreuve en cours (pas de mot de passe stocké) */
let S = { l:{} };
const L = () => S.l;
function resetLocal(){ S.l = {}; }

function route(){
  if(PAGE){
    if(PAGE === "team"){ const q = new URLSearchParams(location.search).get("e") || location.hash.replace("#",""); return /^[1-4]$/.test(q) ? {v:"team", id:"e"+q} : {v:"pick"}; }
    return {v:PAGE};
  }
  const h = location.hash.replace("#","");
  if(h === "supervision") return {v:"sup"};
  if(h === "animateur") return {v:"anim"};
  if(h === "debrief") return {v:"debrief"};
  if(h === "podium") return {v:"podium"};
  const m = h.match(/^equipe-([1-4])$/);
  if(m) return {v:"team", id:"e"+m[1]};
  return {v:"home"};
}
const curTeam = () => { const r = route(); return r.v==="team" ? r.id : null; };

function teamOf(id){ const g = gameOr(), t = G.teams[id]; return t && t.round === g.round ? t : null; }
function total(t){ const g = gameOr(); if(!g.startAt) return 0; return (t.finishedAt || Date.now()) - g.startAt + (t.pen||0)*1000; }
function ranking(){
  return EQUIPES.map(id => ({id, t:teamOf(id)})).filter(x => x.t).sort((a,b) => {
    const fa = a.t.finishedAt ? 1 : 0, fb = b.t.finishedAt ? 1 : 0;
    if(fa !== fb) return fb - fa;
    if(fa) return total(a.t) - total(b.t);
    if(a.t.stage !== b.t.stage) return b.t.stage - a.t.stage;
    return (a.t.pen||0) - (b.t.pen||0);
  });
}
const N = EPREUVES.length;
const SHORT = ["Messagerie","Faux RIB","Appel","Canaux","Mots de passe","Bureau 3D","Incident"];
const ROLES = ["Responsable messagerie","Responsable téléphone","Enquêteur du bureau","Gardien du chrono","Porte-parole"];
const GRAVE = {identifiants:1, macro:1, president:1, cartes:1, usb:1, contre:0};
const ACCEL = 30; /* secondes retirées au compte à rebours commun par piège grave */
const BOSS_AT = 5*60*1000;
TRAPS.contre = "Contre-attaque d'une équipe adverse réussie";
TRAPS.boss = "Attaque finale : mauvais réflexe";
TRAPS.bureau = "Bureau : mauvaise décision ou risque oublié";

const ATTACKS = [
 {id:"a1",titre:"Mail piégé",txt:"Un mail « Lucca » vous demande de confirmer votre IBAN sous 1 heure sur lucca-iban-verif.com, sinon vos remboursements seront suspendus.",
  opts:["Je clique et je confirme mon IBAN.","Je signale le mail avec « Signaler un hameçonnage »."],ok:1,exp:"Le vrai Lucca utilise le domaine ilucca.net et ne demande jamais votre IBAN par mail."},
 {id:"a2",titre:"Appel du « support »",txt:"« Ici le support informatique : vous allez recevoir un code par SMS, lisez-le-moi pour que je réinitialise votre compte. »",
  opts:["Je lui lis le code.","Je refuse et je contacte le support par le canal habituel."],ok:1,exp:"Personne, pas même le support, ne demande un code reçu par SMS : c'est la clé de votre compte."},
 {id:"a3",titre:"Message Teams",txt:"« Nicolas TORCQ (Externe) » vous envoie « Planning_janvier.html » à ouvrir tout de suite.",
  opts:["J'ouvre le fichier.","Je vérifie auprès de Nicolas par un autre canal et je signale le message."],ok:1,exp:"La mention « Externe » et un fichier .html inattendu : deux signaux d'alerte."},
 {id:"a4",titre:"Clé USB déposée",txt:"Pendant la pause, une clé USB « Primes 2027 » a été posée sur votre clavier.",
  opts:["Je la branche pour voir les primes.","Je la remets au support sans la brancher."],ok:1,exp:"Une clé « appât » au nom alléchant : un grand classique des attaquants."}
];
const BOSS = [
 {q:"Tous les écrans de la Cavec affichent une demande de rançon. Votre premier geste ?",opts:["J'éteins mon PC tout de suite.","Je débranche mon poste du réseau sans l'éteindre.","Je paie pour aller vite."],ok:1,exp:"On isole sans détruire les traces utiles à l'enquête."},
 {q:"Qui prévenez-vous ?",opts:[`Le support informatique (${SUPPORT} ou ticket NinjaOne), puis mon responsable.`,"L'adresse indiquée sur l'écran de rançon.","Personne, le support doit déjà être au courant."],ok:0,exp:"Chaque signalement compte : le support doit savoir quels postes sont touchés."},
 {q:"Un collègue veut rassurer les affiliés en leur écrivant depuis sa boîte personnelle. Vous…",opts:["Trouvez que c'est une bonne idée.","L'en empêchez : la communication passe par la direction et la cellule de crise."],ok:1,exp:"En crise, une seule voix : la direction, avec le support et le DPO."}
];

function stepsHtml(stage, cur){ return '<div class="steps">' + EPREUVES.map((_,i) => '<i class="'+(i<stage?"ok":(cur&&i===stage?"cur":""))+'"></i>').join("") + "</div>"; }
function tilesHtml(stage){ return '<div class="tiles">' + EPREUVES.map((e,i) => i<stage ? `<b class="got">${e.lettre}</b>` : "<b>?</b>").join("") + "</div>"; }
function trackHtml(stage){ return '<div class="track">' + SHORT.map((s,i) => `<span class="${i<stage?"ok":i===stage?"cur":""}">${i+1}. ${s}</span>`).join("") + "</div>"; }
function newTeam(id, name){ const g = gameOr(); return {id, name:name||defName(id), round:g.round, stage:0, pen:0, finishedAt:null, tr:{}, sp:[], log:[], atk:[], ah:[], boss:null}; }
function addLog(t, k, s){ return [...(t.log||[]), {t:Date.now(), k, s}].slice(-25); }

/* Pénalités et pièges */
function penal(id, msg, trap, mins){
  const t = teamOf(id); if(!t) return;
  L().fb = msg; L().fbOk = false;
  const tr = {...(t.tr||{})}; if(trap) tr[trap] = (tr[trap]||0)+1;
  saveTeam(id, {...t, pen:(t.pen||0)+PEN*(mins||1), tr, log: trap && trap!=="indice" ? addLog(t,"trap",trap) : (t.log||[])});
  sfx("bad");
}
function succeed(id){ const t = teamOf(id), k = t.stage; S.l = {reveal:k, canAtk:true}; saveTeam(id, {...t, stage:k+1, log:addLog(t,"ok",k)}); sfx("good"); window.scrollTo(0,0); }

/* Mesure de l'attaque */
function threat(){
  let pts = 0, grave = 0;
  EQUIPES.forEach(id => { const t = teamOf(id); if(!t || !t.tr) return; for(const k in t.tr){ if(k==="indice"||k==="code") continue; const n = t.tr[k]; pts += n*(GRAVE[k]?2:1); if(GRAVE[k]) grave += n; } });
  return {pct:Math.min(100, Math.round(pts*100/30)), grave};
}
function remaining(){ const g = gameOr(); if(!g.startAt) return DUREE; return DUREE - (Date.now()-g.startAt) - threat().grave*ACCEL*1000; }
function phase(p){ return p < 34 ? "Intrusion" : p < 67 ? "Propagation" : "Chiffrement imminent"; }
function incoming(id){
  const t = teamOf(id); if(!t) return null; const done = t.ah || [];
  for(const oid of EQUIPES){ if(oid===id) continue; const o = teamOf(oid); if(!o) continue;
    for(const a of (o.atk||[])) if(a.to===id && !done.includes(a.key)) return {...a, from:oid, fromName:o.name||defName(oid)}; }
  return null;
}
function feedItems(){
  const out = [];
  EQUIPES.forEach(id => { const t = teamOf(id); if(!t) return; const nm = t.name||defName(id);
    (t.log||[]).forEach(e => {
      let txt = "", c = "";
      if(e.k==="trap"){ txt = `${nm} : ${TRAPS[e.s]||e.s}`; c = "trap"; }
      else if(e.k==="ok") txt = `${nm} a réussi l'épreuve ${e.s+1} (${SHORT[e.s]})`;
      else if(e.k==="atk"){ const to = teamOf(e.s); txt = `${nm} lance une contre-attaque sur ${to ? (to.name||defName(e.s)) : "une équipe"}`; c = "atk"; }
      else if(e.k==="def") txt = `${nm} a déjoué une contre-attaque`;
      else if(e.k==="fin"){ txt = `${nm} a stoppé l'attaque !`; c = "fin"; }
      else if(e.k==="boss") txt = `${nm} : cellule de crise ${e.s}/3`;
      out.push({t:e.t, txt, c});
    }); });
  return out.sort((a,b)=>b.t-a.t);
}
const hm = t => { const d = new Date(t); return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"); };

/* ========================================================= Son (Web Audio, sans fichier) */
function showIntro(){
  const el = document.createElement("div"); el.innerHTML = introHtml(); const ov = el.firstElementChild; document.body.appendChild(ov);
  sfx("intro"); const close = () => ov.remove(); ov.querySelector("button").addEventListener("click", close); setTimeout(close, 11500);
}
/* ========================================================= Pages, liens et supervision */
function href(v, n){
  if(MULTI) return {home:"index.html", anim:"animateur.html", debrief:"debrief.html", podium:"podium.html", sup:"supervision.html", team:"equipe.html?e="+n}[v];
  return {home:"#", anim:"#animateur", debrief:"#debrief", podium:"#podium", sup:"#supervision", team:"#equipe-"+n}[v];
}
function vPick(){
  return `<div class="cas eyebrow">ORDINATEUR D'ÉQUIPE</div><h1 style="font-size:clamp(32px,5vw,50px);font-weight:800">Quelle équipe joue sur cet ordinateur ?</h1>
  <p class="lead">Choisissez votre équipe. Astuce : ajoutez la page en favori sur l'ordinateur pour la retrouver.</p>
  <div class="grid4">${EQUIPES.map(id => `<a class="tile" href="${href("team", id.slice(1))}"><b>${defName(id)}</b><span>Jouer avec l'équipe ${id.slice(1)}</span></a>`).join("")}</div>`;
}

/* Activité en direct : ce que fait l'équipe, envoyé au plus toutes les 1,5 s */
let actTimer = null, actPending = null, actLast = 0;
function progressOf(t){
  const l = L();
  if(t.stage===0 && l.mb){ const all = visibleMails(l.mb); const ok = all.filter(m => m.bad && l.mb.rep[m.id]).length, bad = all.filter(m => !m.bad && l.mb.rep[m.id]).length; return `${ok}/6 hameçonnages signalés${bad?`, ${bad} mail(s) fiable(s) signalé(s) à tort`:""}`; }
  if(t.stage===1 && l.rib) return `${l.rib.ind.length} indice(s) coché(s)${l.rib.act!=null?", réaction choisie":""}`;
  if(t.stage===2 && l.ap) return `Étape ${l.ap.step+1} sur ${APPEL.length} de l'appel`;
  if(t.stage===3 && l.can) return `${Object.keys(l.can).length} situation(s) sur 4 traitée(s)`;
  if(t.stage===5 && l.bu && l.bu.res) return `${inspStats(l.bu).ok}/${INSP_RISKS.length} risques traités`;
  if(t.stage===6 && l.inc) return l.inc.seen ? `${Object.keys(l.inc.r).length}/8 réflexes triés` : "Écran de rançon affiché";
  return "";
}
function activity(txt){
  const id = curTeam(); if(!id) return;
  actPending = txt;
  const flush = () => {
    actTimer = null; const t = teamOf(id); if(!t || actPending == null) return;
    const now = {txt:actPending, at:Date.now(), stage:t.stage, prog:progressOf(t)};
    const hist = [...(t.hist||[]), {t:now.at, txt:actPending}].slice(-12);
    actPending = null; actLast = Date.now(); saveTeam(id, {...t, now, hist});
  };
  if(!actTimer) actTimer = setTimeout(flush, Math.max(0, 1500 - (Date.now()-actLast)));
}
function ago(t){ const s = Math.max(0, Math.round((Date.now()-t)/1000)); return s < 60 ? `il y a ${s} s` : `il y a ${Math.floor(s/60)} min`; }

function vSup(){
  const g = gameOr(), th = threat();
  const panels = EQUIPES.map(id => {
    const t = teamOf(id);
    if(!t) return `<section class="sp off"><div class="scr" data-scr="${id}" data-act="zoom" data-id="${id}" role="button" tabindex="0" aria-label="Agrandir l'écran de ${esc(defName(id))}"><img alt=""><span class="lv">EN DIRECT</span><span class="nos">Écran non partagé</span></div><div class="sph"><b>${defName(id)}</b><span>Pas encore connectée</span></div><p class="note">L'ordinateur de l'équipe doit ouvrir ${esc(href("team", id.slice(1)))}.</p></section>`;
    const nm = t.name || defName(id);
    const status = t.finishedAt ? "Attaque stoppée" : t.stage>=N ? "Code final" : `Épreuve ${t.stage+1} : ${EPREUVES[t.stage].titre}`;
    const items = [...(t.hist||[]).map(h => ({t:h.t, txt:h.txt, c:""})),
                   ...(t.log||[]).filter(e => e.k!=="ok").map(e => ({t:e.t, txt: e.k==="trap" ? "Piège : "+(TRAPS[e.s]||e.s) : e.k==="atk" ? "Lance une contre-attaque" : e.k==="def" ? "Déjoue une contre-attaque" : e.k==="fin" ? "Stoppe l'attaque !" : e.k==="boss" ? `Cellule de crise : ${e.s}/3` : e.k, c: e.k==="trap" ? "trap" : e.k==="fin" ? "fin" : ""})),
                   ...(t.log||[]).filter(e => e.k==="ok").map(e => ({t:e.t, txt:`Réussit l'épreuve ${e.s+1} (${SHORT[e.s]})`, c:"ok"}))]
                  .sort((a,b)=>b.t-a.t).slice(0,9);
    const traps = Object.entries(t.tr||{}).filter(([k])=>k!=="indice");
    const live = t.now && !t.finishedAt ? `<div class="now"><span class="k">En ce moment · ${ago(t.now.at)}</span><b>${esc(t.now.txt)}</b>${t.now.prog && t.now.stage===t.stage ? `<span>${esc(t.now.prog)}</span>` : ""}</div>` : `<div class="now"><span class="k">En ce moment</span><b>${t.finishedAt ? "A terminé la partie" : "En attente d'une action"}</b></div>`;
    return `<section class="sp ${t.finishedAt?"done":""}">
      <div class="scr" data-scr="${id}" data-act="zoom" data-id="${id}" role="button" tabindex="0" aria-label="Agrandir l'écran de ${esc(nm)}"><img alt=""><span class="lv">EN DIRECT</span><span class="nos">Écran non partagé</span></div>
      <div class="sph"><b>${esc(nm)}</b><span class="clock" data-k="tot" data-id="${id}">${fmt(total(t))}</span></div>
      <div class="sps">${esc(status)} · ${Math.round((t.pen||0)/60)} min de pénalité${t.tr&&t.tr.indice?` · ${t.tr.indice} indice(s)`:""}</div>
      ${tilesHtml(t.finishedAt?N:t.stage)}
      ${live}
      ${traps.length ? `<div class="chips">${traps.map(([k,v]) => `<span>${esc(TRAPS[k]||k)}${v>1?" ×"+v:""}</span>`).join("")}</div>` : ""}
      <div class="tl">${items.length ? items.map(i => `<div><time>${hm(i.t)}</time><i class="f-${i.c}"></i><span>${esc(i.txt)}</span></div>`).join("") : '<span class="note">Aucune action pour l\'instant.</span>'}</div>
    </section>`;
  }).join("");
  return `<div class="suphead"><div><div class="cas" style="color:#2FA8E1;letter-spacing:.1em;font-size:13px">SUPERVISION EN DIRECT</div><h1 style="font-size:clamp(28px,4vw,44px);font-weight:800;margin:0">Ce que font les équipes</h1></div>
    <div class="supk"><span><small>Chiffrement dans</small><b class="clock" data-k="cd">${fmt(g.startAt && g.status!=="attente" ? remaining() : DUREE)}</b></span><span><small>Attaquant</small><b>${th.pct} %</b></span><span><small>Partie</small><b>${g.status==="en cours" ? "En cours" : g.status==="terminee" ? "Terminée" : "En attente"}</b></span></div></div>
  ${dbState==="off" ? `<p class="dlg">La supervision a besoin du classement partagé : ${MULTI ? "configurez Firebase dans js/config.js (voir le README)" : "ouvrez le jeu depuis claude.ai"}.</p>` : ""}
  <div class="supg">${panels}</div>
  <div class="ctrl"><a class="btn" href="${href("anim")}">Salle de crise</a><a class="btn" href="${href("debrief")}">Débrief</a><a class="btn" href="${href("podium")}">Podium et diplômes</a></div>`;
}

/* Connexion au stockage partagé : Firebase (GitHub Pages) ou stockage claude.ai */
function connectDb(){
  const cfg = window.FIREBASE_CONFIG;
  if(cfg && cfg.projectId){
    const v = "10.12.2", base = `https://www.gstatic.com/firebasejs/${v}/`;
    return loadScript(base+"firebase-app-compat.js").then(() => loadScript(base+"firebase-firestore-compat.js")).then(() => {
      const app = window.firebase.apps.length ? window.firebase.app() : window.firebase.initializeApp(cfg);
      const fs = app.firestore(); const pre = (window.FIREBASE_PREFIX || "cavec") + "_";
      return { doc:p => fs.doc(pre+p), collection:c => fs.collection(pre+c) };
    });
  }
  return window.claude?.use ? window.claude.use("db") : Promise.resolve(null);
}

/* ========================================================= Partage d'écran en direct (ordinateurs des équipes) */
const SHARE = {stream:null, video:null, canvas:null, timer:null, on:false, busy:false, err:null};
const shareOk = () => MULTI && dbState === "on";
async function startShare(){
  const id = curTeam(); if(!id) return;
  if(!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia){ SHARE.err = "Ce navigateur ne permet pas le partage d'écran : utilisez Chrome ou Edge."; render(); return; }
  try{
    const st = await navigator.mediaDevices.getDisplayMedia({video:{frameRate:4, width:{ideal:1280}}, audio:false, preferCurrentTab:true, selfBrowserSurface:"include", surfaceSwitching:"exclude", monitorTypeSurfaces:"exclude"});
    const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.srcObject = st; await v.play();
    Object.assign(SHARE, {stream:st, video:v, canvas:document.createElement("canvas"), on:true, err:null});
    st.getVideoTracks()[0].addEventListener("ended", stopShare);
    SHARE.timer = setInterval(() => sendFrame(id), 1500); sendFrame(id); activity("Partage son écran avec l'animateur"); render();
  }catch(e){ SHARE.err = "Partage annulé. Cliquez à nouveau sur « Partager mon écran » et choisissez cet onglet."; render(); }
}
function sendFrame(id){
  const v = SHARE.video; if(!v || !db || !v.videoWidth || SHARE.busy) return;
  const w = Math.min(960, v.videoWidth), h = Math.round(v.videoHeight*w/v.videoWidth), c = SHARE.canvas;
  c.width = w; c.height = h; c.getContext("2d").drawImage(v, 0, 0, w, h);
  let img = c.toDataURL("image/jpeg", .55); if(img.length > 800000) img = c.toDataURL("image/jpeg", .3);
  SHARE.busy = true;
  Promise.resolve(db.doc("screens/"+id).set({img, at:Date.now(), w, h})).catch(e => console.log("écran", e)).finally(() => { SHARE.busy = false; });
}
function stopShare(){
  if(SHARE.timer) clearInterval(SHARE.timer); SHARE.timer = null;
  if(SHARE.stream) SHARE.stream.getTracks().forEach(t => t.stop());
  Object.assign(SHARE, {stream:null, video:null, on:false});
  const id = curTeam(); if(id && db) Promise.resolve(db.doc("screens/"+id).set({img:"", at:Date.now(), off:true})).catch(() => {});
  render();
}
function shareBanner(){
  if(!shareOk()) return "";
  if(SHARE.on) return `<div class="shr on"><i></i><span>Écran partagé en direct avec l'animateur</span><button class="ghost" data-act="shareStop">Arrêter</button></div>`;
  return `<div class="shr"><div><b>Partagez votre écran avec l'animateur</b><span>Cliquez, puis choisissez « Cet onglet » et « Partager » dans la fenêtre qui s'ouvre. Seule la page du jeu est partagée.</span>${SHARE.err ? `<span class="ko">${esc(SHARE.err)}</span>` : ""}</div><button class="pri" data-act="shareStart">Partager mon écran</button></div>`;
}

/* côté supervision : miniatures en direct et agrandissement */
let ZOOM = null;
function screenLive(id){ const s = G.screens && G.screens[id]; return s && s.img && !s.off && Date.now() - s.at < 12000 ? s : null; }
function paintScreens(){
  app.querySelectorAll(".scr[data-scr]").forEach(el => {
    const s = screenLive(el.dataset.scr), img = el.querySelector("img");
    el.classList.toggle("on", !!s);
    if(s && img.dataset.at != s.at){ img.src = s.img; img.dataset.at = s.at; }
  });
  const z = document.getElementById("zoomScr");
  if(z && ZOOM){ const s = screenLive(ZOOM), img = z.querySelector("img"); z.classList.toggle("on", !!s); if(s && img.dataset.at != s.at){ img.src = s.img; img.dataset.at = s.at; } }
}
function openZoom(id){
  ZOOM = id; let z = document.getElementById("zoomScr");
  if(!z){ z = document.createElement("div"); z.id = "zoomScr"; z.setAttribute("role", "dialog"); z.setAttribute("aria-modal", "true"); document.body.appendChild(z);
    z.addEventListener("click", e => { if(e.target === z || e.target.closest("[data-zx]")) closeZoom(); }); }
  const t = teamOf(id);
  z.innerHTML = `<div class="zin"><div class="zh"><b>${esc((t && t.name) || defName(id))}</b><span class="lv">EN DIRECT</span><span class="nos">Écran non partagé pour l'instant</span><button class="ghost" data-zx="1">Fermer</button></div><img alt="Écran de l'équipe en direct"></div>`;
  paintScreens();
}
function closeZoom(){ ZOOM = null; const z = document.getElementById("zoomScr"); if(z) z.remove(); }
addEventListener("keydown", e => { if(e.key === "Escape" && ZOOM) closeZoom(); });

/* ========================================================= Vues générales */
function vHome(){
  return `<section class="hero">
    <div><div class="sur cas">SENSIBILISATION CYBERSÉCURITÉ</div><h1>Arrêtez l'attaque avant qu'elle ne chiffre la Cavec</h1>
    <p>Un attaquant a pénétré le réseau. Dans 40 minutes, tous les fichiers seront chiffrés. Sept épreuves, sept lettres, un code pour l'arrêter. Chaque erreur rapproche l'attaquant du but, pour toutes les équipes.</p></div>
    <div><div class="cd">40:00<small>avant le chiffrement</small></div><div class="files" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>
  </section>
  <h2 class="sect">Pour les équipes <small>à ouvrir sur l'ordinateur de chaque équipe</small></h2>
  <div class="grid4">${EQUIPES.map(id => `<a class="tile" href="${href("team", id.slice(1))}"><b>${defName(id)}</b><span>Ordinateur de l'équipe ${id.slice(1)}</span></a>`).join("")}</div>
  <h2 class="sect">Pour l'animateur <small>à garder pour vous ou à projeter</small></h2>
  <div class="grid4">
    <a class="tile alt" href="${href("anim")}"><b>Salle de crise</b><span>Écran à projeter : chrono, attaquant, classement, surprises</span></a>
    <a class="tile alt" href="${href("sup")}"><b>Supervision en direct</b><span>Ce que fait chaque équipe, action par action (pour vous)</span></a>
    <a class="tile alt" href="${href("debrief")}"><b>Débrief</b><span>Pièges les plus efficaces et bons réflexes</span></a>
    <a class="tile alt" href="${href("podium")}"><b>Podium et diplômes</b><span>À projeter en fin de partie</span></a>
  </div>
  <p class="note">Règles : une mauvaise réponse ou un indice ajoute 1 minute, un piège grave (identifiants saisis, contenu activé, fraude au président) en ajoute 2 et rapproche le chiffrement de 30 secondes pour tout le monde. Les affiliés, IBAN, numéros et mots de passe du jeu sont fictifs.</p>
  ${dbState==="off" ? '<p class="note">Classement partagé indisponible sur cet appareil : chaque ordinateur fonctionne en mode autonome.</p>' : ""}`;
}

function introHtml(){
  const lines = [["Connexion entrante depuis 185.220.xx.xx…",""],["Compte compromis : camille.martin@cavec.fr",""],["Élévation de privilèges… réussie","r"],["Accès au serveur de fichiers \\\\SRV-FICHIERS",""],["Copie des dossiers affiliés…",""],["Déploiement du rançongiciel sur 48 postes","r"],["Chiffrement programmé dans 40 minutes","r"]];
  return `<div class="intro" role="dialog" aria-label="Cinématique d'ouverture"><div class="tx">${lines.map((l,i)=>`<p class="${l[1]}" style="animation-delay:${.3+i*.7}s">&gt; ${esc(l[0])}</p>`).join("")}<div class="pb"><i></i></div>
    <div class="end"><b>40:00</b><span>L'attaque a commencé. À vos postes !</span></div></div><button>Passer</button></div>`;
}

function vAnim(){
  const g = gameOr();
  const left = remaining(), th = threat(), rk = ranking();
  const hot = g.status==="en cours" && left <= BOSS_AT;
  let ctrl = g.status !== "en cours" ? `<button class="pri" data-act="lancer">Lancer la partie</button>` : `<button class="ghost" data-act="arreter">Terminer la partie</button>`;
  ctrl += `<button class="ghost" data-act="reset">Nouvelle partie</button><a class="btn" href="${href("debrief")}">Débrief</a><a class="btn" href="${href("sup")}">Supervision</a><a class="btn" href="${href("podium")}">Podium et diplômes</a>`;
  if(g.status==="en cours") ctrl += `<span style="flex:1"></span><b>Surprises :</b>${SURPRISES.map(s => `<button class="ghost" data-act="surprise" data-id="${s.id}" ${g.surprise&&g.surprise.id===s.id?"disabled":""}>${esc(s.titre)}</button>`).join("")}<button class="danger" data-act="boss" ${g.boss?"disabled":""}>Attaque finale</button>`;
  const conf = L().confReset ? `<div class="dlg"><b>Recommencer une nouvelle partie ?</b> Le classement actuel sera effacé.<div class="row"><button class="pri" data-act="resetOk">Oui, recommencer</button><button class="ghost" data-act="resetNo">Annuler</button></div></div>` : "";
  const feed = feedItems().slice(0,14);
  return `<div class="crisis">
    <section class="panel">
      <div class="status">${g.status==="en cours" ? (g.boss ? "Attaque finale en cours" : "L'attaque est en cours") : g.status==="terminee" ? "Partie terminée" : "En attente du lancement"}
        <small>${g.status==="attente" ? "Les équipes ouvrent leur page, choisissent leur nom et se répartissent les rôles." : "Chaque piège évité ralentit l'attaquant. Chaque erreur grave rapproche le chiffrement."}</small></div>
      <div class="clockbig ${hot?"hot":""}"><span class="clock" data-k="cd">${fmt(left)}</span></div>
      <div style="color:#a9b2c7">${left<=0 && g.status==="en cours" ? "Le rançongiciel a frappé !" : "avant le chiffrement" + (th.grave ? ` · accéléré de ${fmt(th.grave*ACCEL*1000)} par les erreurs graves` : "")}</div>
    </section>
    <section class="panel">
      <h2>Progression de l'attaquant</h2>
      <div class="pct">${th.pct} % <small>${phase(th.pct)}</small></div>
      <div class="gauge"><i style="width:${th.pct}%"></i></div>
      <div class="phases"><b>Intrusion</b><b>Propagation</b><b>Chiffrement</b></div>
      <h2 style="margin-top:16px">Fil d'alertes</h2>
      <div class="feed">${feed.length ? feed.map(f => `<div><time>${hm(f.t)}</time><i class="f-${f.c}"></i><span>${esc(f.txt)}</span></div>`).join("") : '<span style="color:#a9b2c7">Aucune alerte pour l\'instant.</span>'}</div>
    </section>
  </div>
  <div class="ctrl">${ctrl}</div>${conf}
  ${dbState==="off" ? '<p class="note">Le classement partagé n\'est pas disponible sur cet appareil : configurez Firebase (voir le README) ou ouvrez le jeu depuis claude.ai pour que les ordinateurs des équipes et cet écran se synchronisent.</p>' : ""}
  <div class="teamsg">${rk.length ? rk.map((x,i) => `<div class="tc ${i===0&&x.t.finishedAt?"first":""}">
     <div class="pos">${i+1}</div>
     <div><div class="tn">${esc(x.t.name||defName(x.id))}</div><div class="st ${x.t.finishedAt?"done":""}">${x.t.finishedAt ? "Attaque stoppée" : x.t.stage>=N ? "Code final" : "Épreuve "+(x.t.stage+1)+" : "+EPREUVES[x.t.stage].titre}</div>${tilesHtml(x.t.finishedAt?N:x.t.stage)}</div>
     <div class="tm"><span class="clock" data-k="tot" data-id="${x.id}">${fmt(total(x.t))}</span><small>dont ${Math.round((x.t.pen||0)/60)} min de pénalité</small></div>
   </div>`).join("") : '<p style="color:#a9b2c7">Aucune équipe inscrite pour l\'instant.</p>'}</div>
  <details class="prep"><summary>Préparer la séance (objets réels et vrai appel)</summary><ul>
    <li>Sur chaque table : une clé USB vide étiquetée « Salaires 2027 », un faux badge, une affiche avec un QR code collé par-dessus. Notez ce que fait chaque équipe et commentez-le au débrief.</li>
    <li>Pendant la partie, appelez le téléphone d'une équipe avec le script de fraude au président : « C'est la direction, j'ai besoin d'un virement urgent et confidentiel ».</li>
    <li>Distribuez les 5 rôles dans chaque équipe : ${ROLES.join(", ")}.</li>
    <li>Testez le son de cet écran (il s'active quand vous lancez la partie) et branchez des enceintes.</li></ul></details>`;
}

function vDebrief(){
  const agg = {};
  EQUIPES.forEach(id => { const t = teamOf(id); if(t && t.tr) for(const k in t.tr) if(k!=="indice") agg[k] = (agg[k]||0) + t.tr[k]; });
  const list = Object.entries(agg).sort((a,b)=>b[1]-a[1]);
  const max = list.length ? list[0][1] : 1;
  return `<div class="cas eyebrow">DÉBRIEF</div><h1 style="font-size:clamp(32px,5vw,50px);font-weight:800">Ce qui a piégé les équipes</h1>
  <p class="lead">Commencez par les pièges qui ont le mieux fonctionné, puis reprenez les bons réflexes épreuve par épreuve.</p>
  <section class="card" style="margin-top:14px"><h3>Les pièges les plus efficaces</h3>
  ${list.length ? `<div class="traps">${list.map(([k,v]) => `<div class="tr"><span>${esc(TRAPS[k]||k)}</span><i style="width:${Math.max(6,v/max*100)}%"></i><b>${v}</b></div>`).join("")}</div>` : '<p class="lead">Aucun piège enregistré pour cette partie (ou partie pas encore jouée).</p>'}
  </section>
  <div class="deb">${EPREUVES.map((e,i) => `<section><h3>${i+1}. ${e.titre}</h3><ul>${e.retenir.map(r => `<li>${esc(r)}</li>`).join("")}</ul></section>`).join("")}</div>
  <div class="contact">En cas de doute ou d'incident : <b>${esc(SUPPORT)}</b>, ou un ticket NinjaOne à <b>${esc(NINJA)}</b> (adresse accessible depuis la roue dentée en bas à droite de l'écran). Dans Outlook, utilisez le bouton « Signaler un hameçonnage ». Mieux vaut un signalement de trop qu'une attaque passée inaperçue.</div>
  <div class="row"><a class="tile" style="padding:10px 16px" href="${href("anim")}">Retour à la salle de crise</a><a class="tile" style="padding:10px 16px" href="${href("podium")}">Podium et diplômes</a></div>`;
}

const SHIELD = `<svg class="shield" viewBox="0 0 64 72" aria-hidden="true"><path d="M32 2 4 12v22c0 18 12 30 28 36 16-6 28-18 28-36V12z" fill="#192643"/><path d="M32 10 12 17v17c0 13 8 22 20 27 12-5 20-14 20-27V17z" fill="#2FA8E1"/><path d="m22 36 7 7 14-15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function diploma(x, rank){
  const t = x.t, traps = Object.entries(t.tr||{}).filter(([k])=>k!=="indice"&&k!=="code").reduce((a,[,v])=>a+v,0);
  const d = new Date().toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"});
  return `<div class="dip">${SHIELD}<div class="s">CYBERSÉCURITÉ · CAVEC</div><h3>Bouclier de la Cavec</h3><div>décerné à l'équipe</div>
    <div class="who">${esc(t.name||defName(x.id))}</div><div>${t.finishedAt ? "pour avoir stoppé l'attaque" : "pour sa résistance face à l'attaque"}</div>
    <div class="meta"><span><b>${rank}${rank===1?"re":"e"}</b>place</span><span><b>${fmt(total(t))}</b>temps final</span><span><b>${traps}</b>piège${traps>1?"s":""} subi${traps>1?"s":""}</span></div>
    <div style="font-size:13px;margin-top:10px">Paris, le ${d}</div><img src="${ASSET}img/Cavec_logo_bleu.png" alt="Cavec"></div>`;
}
function vPodium(){
  const rk = ranking();
  const top = rk.slice(0,3);
  return `<div class="cas eyebrow" style="color:#2FA8E1">FIN DE PARTIE</div><h1 style="font-size:clamp(34px,5vw,54px);font-weight:800">Podium</h1>
  ${top.length ? `<div class="podium">${top.map((x,i)=>`<div class="p${i+1}"><b>${i+1}</b><strong>${esc(x.t.name||defName(x.id))}</strong>${fmt(total(x.t))}</div>`).join("")}</div>` : '<p class="note">Aucune équipe pour l\'instant.</p>'}
  <h2 style="margin-top:28px">Diplômes</h2><p class="note">Faites une capture d'écran de chaque diplôme pour l'imprimer ou l'envoyer aux équipes.</p>
  <div class="dips">${rk.map((x,i)=>diploma(x,i+1)).join("")}</div>
  <div class="ctrl"><a class="btn" href="${href("anim")}">Retour à la salle de crise</a><a class="btn" href="${href("debrief")}">Débrief</a></div>`;
}

/* ========================================================= Vue équipe */
function vTeam(id){
  const g = gameOr(), t = teamOf(id);
  const name = (t && t.name) || (G.teams[id] && G.teams[id].name) || defName(id);
  if(g.status === "attente" || (g.status !== "en cours" && !t)){
    return `<div class="mission"><div class="nm">${esc(name)}<small>En attente du lancement</small></div>${tilesHtml(0)}<div></div></div>${shareBanner()}
    <div class="card"><div class="eyebrow">Préparation</div><h2>Choisissez votre nom d'équipe</h2>
    <p class="lead">Le jeu commencera dès que l'animateur lancera la partie. Montez le son de l'ordinateur.</p>
    <div class="row"><input id="tname" maxlength="30" value="${esc(name)}" aria-label="Nom de l'équipe"><button data-act="nom">Enregistrer le nom</button></div>
    ${L().nomOk ? '<div class="fb">Nom enregistré.</div>' : ""}
    <h3 style="margin-top:22px">Répartissez les rôles</h3><div class="roles">${ROLES.map((r,i)=>`<span><b>${i+1}</b> ${r}</span>`).join("")}</div>
    ${dbState==="off" ? `<p class="note">Mode autonome : cet ordinateur n'est pas relié à l'écran animateur.</p><div class="row"><button class="pri" data-act="soloStart">Lancer le chrono sur cet ordinateur</button></div>` : ""}
    </div>`;
  }
  if(!t && g.status==="en cours"){ ensureTeam(); return `<div class="card"><h2>Connexion à la partie…</h2><p class="lead">La partie a commencé, votre équipe arrive.</p></div>`; }
  if(!t) return `<div class="card"><h2>Partie terminée</h2><p class="lead">Attendez la prochaine partie.</p></div>`;
  const shown = t.finishedAt ? N : Math.min(t.stage,N);
  const bar = `<div class="mission"><div class="nm">${esc(t.name||name)}<small>${t.finishedAt ? "Attaque stoppée" : t.stage>=N ? "Code final" : "Épreuve "+(t.stage+1)+" sur "+N}</small></div>
    ${tilesHtml(shown)}
    <div class="mr"><span class="k">Temps</span><span class="v clock" data-k="tot" data-id="${id}">${fmt(total(t))}</span><span class="k">Pénalités : ${Math.round((t.pen||0)/60)} min</span>
    <div class="mthreat"><span>Attaquant ${threat().pct} %</span><i><b style="width:${threat().pct}%"></b></i></div></div></div>` + shareBanner();
  const modal = teamModal(id, t, g);
  if(t.finishedAt){
    const rk = ranking(), pos = rk.findIndex(x => x.id===id)+1;
    return bar + `<div class="card"><div class="eyebrow">Mission accomplie</div><h2>Attaque stoppée !</h2><p class="big">${CODE}</p>
      <p class="lead">Votre temps : <b>${fmt(total(t))}</b>${pos ? " · Classement provisoire : <b>"+pos+(pos===1?"re":"e")+"</b>" : ""}. Regardez l'écran de la salle de crise pour le résultat final.</p>
      <div class="dips" style="max-width:560px">${diploma({id,t}, pos||1)}</div></div>` + modal;
  }
  if(g.status === "terminee") return bar + `<div class="card"><h2>Temps écoulé</h2><p class="lead">L'animateur a terminé la partie. Rendez-vous au débrief.</p></div>`;
  if(L().reveal != null){
    const e = EPREUVES[L().reveal];
    const others = EQUIPES.filter(o => o!==id && teamOf(o) && !teamOf(o).finishedAt);
    const atk = L().canAtk && others.length ? `<div class="atk"><h3>Contre-attaque disponible</h3><p>Envoyez un piège à une équipe adverse : si elle tombe dedans, elle prend 1 minute de pénalité.</p><div class="row">${others.map(o=>`<button class="danger" data-act="atk" data-to="${o}">Attaquer ${esc(teamOf(o).name||defName(o))}</button>`).join("")}</div></div>` : (L().atkSent ? `<div class="fb">Contre-attaque envoyée à ${esc(L().atkSent)}.</div>` : "");
    return bar + trackHtml(t.stage) + `<div class="card"><div class="reveal"><div class="lt">${e.lettre}</div><div><div class="eyebrow">Épreuve réussie · lettre n° ${L().reveal+1}</div><h2>${e.titre} : réussi !</h2>
      ${L().buMiss ? `<h3>Risques oubliés (+30 s chacun)</h3><ul>${L().buMiss.map(k=>`<li>${esc(INSP[k].nom)} : ${esc(INSP[k].ok.toLowerCase())}</li>`).join("")}</ul>` : ""}<h3>À retenir</h3><ul>${e.retenir.map(r=>`<li>${esc(r)}</li>`).join("")}</ul></div></div>${atk}
      <div class="row"><button class="pri" data-act="suite">Épreuve suivante</button></div></div>` + modal;
  }
  if(t.stage >= N){
    return bar + `<div class="card"><div class="eyebrow">Dernière étape</div><h2>Le code final</h2><p class="lead">Saisissez le mot formé par les sept lettres obtenues pour stopper l'attaque.</p>
      <div class="row"><input id="fcode" class="code" maxlength="7" autocomplete="off" aria-label="Code final"><button class="pri" data-act="final">Valider</button></div>
      ${L().fb ? `<div class="fb ko">${esc(L().fb)}</div>` : ""}</div>` + modal;
  }
  const e = EPREUVES[t.stage];
  const body = [eMail, eRib, eAppel, eCanaux, eMdp, eBureau, eIncident][t.stage]();
  const hk = "h"+t.stage;
  const hint = e.indice ? (L()[hk] ? `<div class="hint"><b>Indice :</b> ${esc(e.indice)}</div>` : `<button data-act="indice">Indice (+1 min)</button>`) : "";
  const noVal = t.stage===2 || t.stage===5;
  const valLbl = t.stage===0 ? "J'ai fini le tri" : "Valider";
  return bar + trackHtml(t.stage) + `<div class="card"><p class="eyebrow">Épreuve ${t.stage+1} sur ${N}</p>
    <h2>${e.titre}</h2><p class="lead">${e.consigne}</p>${body}
    ${L().fb ? `<div class="fb ${L().fbOk?"":"ko"}">${esc(L().fb)}</div>` : ""}
    <div class="row">${noVal ? "" : `<button class="pri" data-act="valider">${valLbl}</button>`}${hint}</div></div>` + modal;
}

/* Modales : attaque finale, surprises, contre-attaques (dans cet ordre) */
function teamModal(id, t, g){
  if(L().mFb) return `<div class="modal" role="dialog" aria-modal="true"><div class="box ${L().mFb.ok?"ok":""}"><h2 style="font-size:26px">${L().mFb.ok?"Bon réflexe !":"Piégé ! +1 min"}</h2><p>${esc(L().mFb.exp)}</p><div class="row"><button class="pri" data-act="mOk">Reprendre le jeu</button></div></div></div>`;
  if(g.boss && !t.finishedAt && !t.boss){
    const b = L().boss || {i:0, score:0, fb:null};
    const q = BOSS[b.i];
    return `<div class="boss" role="dialog" aria-modal="true"><div class="in"><div class="cas" style="letter-spacing:.12em;color:#ffb3cf">ATTAQUE FINALE · TOUTES LES ÉQUIPES</div>
      <h2>Le rançongiciel se déclenche dans toute la Cavec</h2><p>Cellule de crise : question ${Math.min(b.i+1,3)} sur 3. Chaque bonne réponse vous fait gagner 20 secondes, chaque erreur vous coûte 1 minute.</p>
      ${b.fb ? `<div class="fb ${b.fb.ok?"":"ko"}">${esc(b.fb.txt)}</div><button class="pri" data-act="bossNext">${b.i>=BOSS.length-1?"Terminer la cellule de crise":"Question suivante"}</button>`
             : `<div class="q">${esc(q.q)}</div>${q.opts.map((o,k)=>`<button data-act="bossA" data-k="${k}">${esc(o)}</button>`).join("")}`}
    </div></div>`;
  }
  const sp = g.surprise && SURPRISES.find(s => s.id===g.surprise.id);
  if(sp && !t.finishedAt && !(t.sp||[]).includes(sp.id))
    return `<div class="modal" role="dialog" aria-modal="true"><div class="box"><p class="eyebrow">Surprise · ${esc(sp.titre)}</p><h2 style="font-size:26px">Que faites-vous ?</h2><p>${esc(sp.txt)}</p>
      ${sp.opts.map((o,k)=>`<button class="opt" data-act="spr" data-k="${k}">${esc(o)}</button>`).join("")}</div></div>`;
  const inc = !t.finishedAt && incoming(id);
  if(inc){ const a = ATTACKS.find(x=>x.id===inc.id) || ATTACKS[0];
    return `<div class="modal" role="dialog" aria-modal="true"><div class="box"><p class="eyebrow">Contre-attaque de ${esc(inc.fromName)} · ${esc(a.titre)}</p><h2 style="font-size:26px">Que faites-vous ?</h2><p>${esc(a.txt)}</p>
      ${a.opts.map((o,k)=>`<button class="opt" data-act="inc2" data-key="${esc(inc.key)}" data-k="${k}">${esc(o)}</button>`).join("")}</div></div>`; }
  return "";
}

/* ========================================================= Épreuve 1 : messagerie */
function mbState(){
  const st = L().mb || (L().mb = {sel:null, tab:"prio", folder:"inbox", rep:{}, del:{}, read:{}, tip:null, ov:null, start:Date.now(), arrived:false, toast:false, showAdr:{}});
  return st;
}
function visibleMails(st){ return MAILS.filter(m => !m.late || st.arrived); }
function olFrame(inner, opts){
  opts = opts || {};
  return `<div class="ol">
    <div class="tb"><b>Messagerie</b><div class="srch">Rechercher</div><span style="margin-left:auto;font-size:13px;color:#616161">${esc(MOI.nom)}</span></div>
    <div class="menu"><span>Fichier</span><span class="on">Accueil</span><span>Afficher</span><span>Aide</span></div>
    <div class="rib">
      <button><span>${ICON.new}</span><span class="lbl">Nouveau</span></button><span class="sep"></span>
      <button data-act="mbDel" ${opts.dis?"disabled":""}>${ICON.del}<span class="lbl">Supprimer</span></button>
      <button data-act="mbArch" ${opts.dis?"disabled":""}>${ICON.arch}<span class="lbl">Archiver</span></button><span class="sep"></span>
      <button data-act="mbJunk" ${opts.dis?"disabled":""}>${ICON.junk}<span class="lbl">Signaler du courrier indésirable</span></button>
      <button data-act="mbPhish" ${opts.dis?"disabled":""}>${ICON.phish}<span class="lbl">Signaler un hameçonnage</span></button><span class="sep"></span>
      <button data-act="mbRep" ${opts.dis?"disabled":""}>${ICON.rep}<span class="lbl">Répondre</span></button>
      <button data-act="mbRep" ${opts.dis?"disabled":""}>${ICON.fwd}<span class="lbl">Transférer</span></button>
    </div>${inner}</div>`;
}
function readPane(m, st, showAdr){
  const sa = showAdr || (st && st.showAdr && st.showAdr[m.id]);
  return `<button class="back" data-act="mbBack">‹ Retour</button>
   <h3>${esc(m.obj)}</h3>
   <div class="hd"><div class="av" style="background:${m.c}">${esc(m.av)}</div>
     <div class="from"><button data-act="mbFrom" data-id="${m.id||""}">${esc(m.de)}</button>${m.ext?'<span class="ext">Externe</span>':""}</div>
     <div class="tm">${esc(m.t||"10:58")}</div>
     <div class="addr">${sa ? "&lt;"+esc(m.adr)+"&gt; · " : ""}À : ${esc(MOI.nom)}</div></div>
   <div class="mb">${m.html}
   ${m.pjs ? `<div class="pjs">${m.pjs.map((p,k)=>`<div class="pj" data-act="mbPj" data-id="${m.id}" data-k="${k}"><i style="background:${p.col}">${p.k}</i>${esc(p.n)}</div>`).join("")}</div>` : ""}</div>`;
}
function eMail(){
  const st = mbState();
  const all = visibleMails(st);
  const inbox = all.filter(m => !st.rep[m.id] && !st.del[m.id]);
  const trash = all.filter(m => st.rep[m.id] || st.del[m.id]);
  const unread = inbox.filter(m => !st.read[m.id]).length;
  let listHtml = "";
  if(st.folder === "inbox"){
    const items = inbox.filter(m => m.tab === st.tab);
    const groups = [...new Set(items.map(m=>m.g))];
    const cnt = tab => inbox.filter(m => m.tab===tab && !st.read[m.id]).length;
    listHtml = `<div class="tabs"><button data-act="mbTab" data-v="prio" class="${st.tab==="prio"?"on":""}">Prioritaire${cnt("prio")?" ("+cnt("prio")+")":""}</button><button data-act="mbTab" data-v="autres" class="${st.tab==="autres"?"on":""}">Autres${cnt("autres")?" ("+cnt("autres")+")":""}</button></div>`
      + (items.length ? groups.map(gr => `<div class="grp">${esc(gr)}</div>` + items.filter(m=>m.g===gr).map(m=>itemHtml(m,false)).join("")).join("") : `<div class="empty" style="height:200px">Rien ici.</div>`);
  } else {
    listHtml = `<div class="grp">Éléments supprimés</div>` + (trash.length ? trash.map(m => itemHtml(m, true)).join("") : `<div class="empty" style="height:200px">Aucun élément.</div>`);
  }
  function itemHtml(m, tr){
    return `<div class="it ${st.sel===m.id?"on":""} ${st.read[m.id]?"":"unr"}" data-act="mbSel" data-id="${m.id}" role="button" tabindex="0">
      <div class="av" style="background:${m.c}">${esc(m.av)}</div><div class="sn">${esc(m.de)}</div><div class="tm">${esc(m.t)}</div>
      <div class="sj">${esc(m.obj)}${tr ? `<span class="tag">${st.rep[m.id]?"Signalé":"Supprimé"}</span>` : ""}</div><div class="pv">${esc(m.pv)}</div></div>`;
  }
  const sel = all.find(m => m.id === st.sel);
  let read = `<div class="empty">Sélectionnez un élément pour le lire</div>`;
  if(sel){
    read = readPane(sel, st);
    if(st.rep[sel.id] || st.del[sel.id]) read = `<div style="background:#fff4ce;padding:8px 12px;border-radius:6px;margin-bottom:10px;font-size:13px">Ce mail est dans les éléments supprimés (${st.rep[sel.id]?"signalé comme hameçonnage":"supprimé"}). <button data-act="mbRestore" style="text-decoration:underline">Restaurer dans la boîte de réception</button></div>` + read;
  }
  let over = "";
  if(st.tip){
    over += `<div class="tip">Ce lien mène vers :<br><b>${esc(st.tip.u)}</b><br><button data-act="mbOpen">Ouvrir le lien</button><button data-act="mbTipX">Annuler</button></div>`;
  }
  if(st.ov){
    const o = st.ov;
    if(o.type==="login") over += `<div class="ovl"><div class="win"><div class="url">Adresse : <b>${esc(o.u)}</b></div><div class="in"><h3 style="margin:0 0 4px;font-weight:600">Connexion</h3><p style="margin:0 0 12px;color:#616161">Connectez-vous avec votre compte professionnel pour continuer.</p>
      <label>Adresse e-mail<input value="${esc(MOI.adr)}" readonly></label><label>Mot de passe<input id="fakepw" type="password" autocomplete="off"></label>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button data-act="mbLoginX" style="border:1px solid #8a8886">Fermer la page</button><button class="go" data-act="mbLogin">Se connecter</button></div></div></div></div>`;
    if(o.type==="safe") over += `<div class="ovl"><div class="win"><div class="url">Adresse : ${esc(o.u)}</div><div class="in"><p>Ce lien mène vers un site légitime de la Cavec ou de ses prestataires. Dans le jeu, la page ne s'ouvre pas.</p><div style="text-align:right"><button class="go" data-act="mbOvX">Fermer</button></div></div></div></div>`;
    if(o.type==="pj") over += `<div class="ovl"><div class="win"><div class="url">${esc(o.n)}</div><div class="in"><p><b>Avertissement de sécurité.</b> Ce fichier contient un programme et des macros. Activer le contenu ?</p><div style="display:flex;gap:8px;justify-content:flex-end"><button data-act="mbOvX" style="border:1px solid #8a8886">Fermer le fichier</button><button class="go" data-act="mbMacro">Activer le contenu</button></div></div></div></div>`;
    if(o.type==="pjok") over += `<div class="ovl"><div class="win"><div class="url">${esc(o.n)}</div><div class="in"><p>Aperçu d'un document interne fiable (contenu non affiché dans le jeu).</p><div style="text-align:right"><button class="go" data-act="mbOvX">Fermer</button></div></div></div></div>`;
    if(o.type==="trap") over += `<div class="ovl"><div class="win" style="border:3px solid #c50f1f"><div class="in"><h3 style="margin:0 0 8px;color:#c50f1f">${esc(o.titre)}</h3><p>${esc(o.txt)}</p><div style="text-align:right"><button class="go" data-act="mbOvX">Compris</button></div></div></div></div>`;
    if(o.type==="info") over += `<div class="ovl"><div class="win"><div class="in"><p>${esc(o.txt)}</p><div style="text-align:right"><button class="go" data-act="mbOvX">OK</button></div></div></div></div>`;
  }
  if(st.toast && !st.toastSeen) over += `<div class="toast" data-act="mbToast"><b>Sandrine JOYEUX</b><br>Tu es disponible ?<div style="font-size:12px;color:#616161">Nouveau message</div></div>`;
  return olFrame(`<div class="body ${sel?"sel":""}">
     <div class="fold"><div class="acc">Favoris</div>
       <button data-act="mbFold" data-v="inbox" class="${st.folder==="inbox"?"on":""}">Boîte de réception <span class="c">${unread||""}</span></button>
       <button disabled>Éléments envoyés</button><button disabled>Brouillons <span>[2]</span></button>
       <button data-act="mbFold" data-v="trash" class="${st.folder==="trash"?"on":""}">Éléments supprimés <span>${trash.length||""}</span></button>
       <div class="acc">${esc(MOI.adr)}</div>
       <button data-act="mbFold" data-v="inbox">Boîte de réception <span class="c">${unread||""}</span></button>
       <button disabled>NinjaOne</button><button disabled>RH</button><button disabled>Archive</button></div>
     <div class="list">${listHtml}</div>
     <div class="read">${read}</div></div>${over}`, {dis:!sel});
}

/* ========================================================= Épreuve 2 : faux RIB */
function eRib(){
  const st = L().rib || (L().rib = {ind:[], act:null, adr:false});
  return olFrame(`<div class="body" style="grid-template-columns:minmax(0,1fr);height:auto"><div class="read">${readPane({...RIB_MAIL, id:"rib", t:"10:58"}, null, st.adr)}</div></div>`, {dis:true})
   + `<h3 style="margin-top:18px">Quels sont les indices suspects ? <span class="note">(touchez le nom de l'expéditeur pour voir son adresse)</span></h3>
    ${RIB_IND.map((c,k)=>`<button class="opt ${st.ind.includes(k)?"sel":""}" data-act="ribi" data-k="${k}" aria-pressed="${st.ind.includes(k)}">${esc(c)}</button>`).join("")}
    <h3 style="margin-top:18px">Que faites-vous ?</h3>
    ${RIB_ACT.map((c,k)=>`<button class="opt ${st.act===k?"sel":""}" data-act="riba" data-k="${k}">${esc(c)}</button>`).join("")}`;
}

/* ========================================================= Épreuve 3 : appel */
function eAppel(){
  const st = L().ap || (L().ap = {step:0, txt:false, live:false, t0:0});
  const q = APPEL[st.step]; const ringing = q.ring && !st.live;
  if(ringing) SND.ringWant = true;
  const lcd = ringing
    ? `<div class="lcd ring"><span class="k">Appel entrant</span><b>${esc(q.num)}</b><span>${esc(q.who)}</span></div>`
    : q.narr ? `<div class="lcd"><span class="k">Raccroché</span><b>Poste 2520</b><span>Camille MARTIN</span></div>`
    : `<div class="lcd"><span class="k">En communication · <span class="calltime" data-t0="${st.t0}">${fmt(Date.now()-st.t0)}</span></span><b>${esc(q.num)}</b><span>${esc(q.who)}</span></div>`;
  const ctrls = ringing ? `<button class="pickup" data-act="decroche">Décrocher</button>`
    : q.narr ? "" : `<button class="sec" data-act="speak">Réécouter</button><button class="sec" data-act="txt">${st.txt?"Masquer":"Afficher"} la transcription</button>`;
  let h = `<div class="desk"><div class="dphone ${ringing?"ringing":""}"><div class="hand"></div><div class="dbody">${lcd}<div class="dbtns">${ctrls}</div>
    <div class="keys">${"1 2 3 4 5 6 7 8 9 * 0 #".split(" ").map(k=>`<span>${k}</span>`).join("")}</div></div></div></div>`;
  if(!ringing && !q.narr && st.txt) h += `<div class="fb">« ${esc(q.voix)} »</div>`;
  if(st.step){ h += '<div class="chat">'; for(let i=0;i<st.step;i++) h += `<div class="them"><span class="who">${esc(APPEL[i].who)}</span>${esc(APPEL[i].voix)}</div><div class="me"><span class="who">Vous</span>${esc(APPEL[i].opts[APPEL[i].ok])}</div>`; h += "</div>"; }
  if(ringing) return h + `<p class="lead" style="margin-top:14px">Le téléphone sonne. Décrochez pour entendre l'appel.</p>`;
  if(q.narr) h += `<div class="fb">${esc(q.voix)}</div>`;
  h += `<h3 style="margin-top:16px">Votre réponse</h3>` + q.opts.map((c,k)=>`<button class="opt" data-act="ap" data-k="${k}">${esc(c)}</button>`).join("");
  return h;
}
/* Voix enregistrées (ElevenLabs), passées dans un filtre « combiné téléphonique » ; repli sur la synthèse vocale */
let VOICE = null;
function sayLine(q, fem){
  try{ if(VOICE){ VOICE.pause(); VOICE = null; } window.speechSynthesis && speechSynthesis.cancel(); }catch(e){}
  if(!q.audio || !SND.on){ speak(q.voix, fem); return; }
  const el = new Audio(ASSET + q.audio); VOICE = el; let fell = false;
  const fall = () => { if(fell || VOICE !== el) return; fell = true; VOICE = null; speak(q.voix, fem); };
  el.onerror = fall;
  try{ const a = ac(); if(a){ const src = a.createMediaElementSource(el), hp = a.createBiquadFilter(), lp = a.createBiquadFilter(), g = a.createGain();
    hp.type = "highpass"; hp.frequency.value = 320; lp.type = "lowpass"; lp.frequency.value = 3400; g.gain.value = 1.25; src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(a.destination); } }catch(e){}
  el.play().catch(fall);
}
function speak(text, fem){
  try{
    const sp = window.speechSynthesis; if(!sp || !SND.on){ if(L().ap){ L().ap.txt = true; render(); } return; }
    sp.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = "fr-FR"; u.rate = .97; u.pitch = fem ? 1.08 : .92;
    const vs = sp.getVoices().filter(v => /^fr/i.test(v.lang));
    const pref = fem ? /denise|amélie|amelie|audrey|marie|julie|léa|lea|vivienne|eloise|google français/i : /henri|thomas|paul|claude|remy|rémy|antoine|nicolas|google français/i;
    u.voice = vs.find(v => pref.test(v.name) && /natural|online|neural/i.test(v.name)) || vs.find(v => pref.test(v.name)) || vs[0] || null;
    sp.speak(u);
  }catch(e){ if(L().ap){ L().ap.txt = true; render(); } }
}

/* ========================================================= Épreuve 4 : canaux */
function eCanaux(){
  const st = L().can || (L().can = {});
  return `<div class="chans">${CANAUX.map(c => `<div class="ch"><h3>${esc(c.titre)}</h3>${c.mock}
    ${c.opts.map((o,k)=>`<button class="opt ${st[c.id]===k?"sel":""}" data-act="can" data-id="${c.id}" data-k="${k}">${esc(o)}</button>`).join("")}</div>`).join("")}</div>`;
}

/* ========================================================= Épreuve 5 : mots de passe */
function eMdp(){
  const st = L().mdp || (L().mdp = {ord:MDP_START.slice(), q:[null,null,null]});
  return `<div class="ord">${st.ord.map((m,i)=>`<div><span class="n">${i+1}</span><code>${esc(MDP[m])}</code>
    <button data-act="up" data-i="${i}" aria-label="Monter" ${i===0?"disabled":""}>▲</button><button data-act="down" data-i="${i}" aria-label="Descendre" ${i===st.ord.length-1?"disabled":""}>▼</button></div>`).join("")}</div>
    <p class="note">En haut : le plus faible. En bas : le plus solide.</p>
    ${MDP_Q.map((q,qi)=>`<h3 style="margin-top:18px">${esc(q.q)}</h3>${q.opts.map((c,j)=>`<button class="opt ${st.q[qi]===j?"sel":""}" data-act="mq" data-q="${qi}" data-k="${j}">${esc(c)}</button>`).join("")}`).join("")}`;
}

/* ========================================================= Épreuve 6 : bureau (d'après une photo de bureau Cavec) */
const B3 = {inst:null, status:"idle"};
const DECOYS_OLD = {portable:"L'ordinateur portable est verrouillé : c'est le bon réflexe, pas une erreur.", ecran:"Rien d'anormal sur cet écran… regardez de plus près ce qui l'entoure.", clavier:"Rien à signaler sur le clavier.", souris:"Rien à signaler ici.", lampe:"Rien à signaler ici."};
function loadScript(src){ return new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
function webglOk(){ try{ const c = document.createElement("canvas"); return !!(c.getContext("webgl") || c.getContext("experimental-webgl")); }catch(e){ return false; } }
function mount3D(){
  const slot = document.getElementById("b3dslot"); if(!slot) return;
  const st = inspState();
  if(B3.status === "ok"){ B3.inst.mount(slot); B3.inst.setState(st.res, st.hl); return; }
  if(B3.status === "loading") return;
  if(!webglOk()){ B3.status = "fail"; last = ""; render(); return; }
  B3.status = "loading";
  (window.THREE ? Promise.resolve() : loadScript(ASSET+"js/three.min.js")).then(() => window.Bureau3D ? null : loadScript(ASSET+"js/bureau3d.js")).then(() => {
    B3.inst = window.Bureau3D.create(pick3D, ASSET, () => { B3.status = "fail"; last = ""; render(); }); B3.status = "ok"; mount3D();
  }).catch(() => { B3.status = "fail"; last = ""; render(); });
}
/* ========================================================= Épreuve 6 : inspection du poste de travail (3D) */
/* Chaque objet examiné ouvre un gros plan. L'équipe doit juger : conforme, ou à risque avec la bonne action.
   Mauvais jugement : 30 s de pénalité. Risque oublié à la fin : 30 s de pénalité. Cliquer au hasard ne paie pas. */
const OKC = "C'est conforme : rien à faire";
const INSP = {
 session:{risk:1, nom:"Session ouverte sur les écrans", vu:"Sophie est partie en réunion. Ses deux écrans affichent sa messagerie, avec l'IBAN et le numéro de sécurité sociale d'un affilié, et le tableau des paiements de janvier.",
   ok:"Verrouiller la session (Windows + L) dès qu'on quitte son poste", ko:["Éteindre les écrans avec leur bouton", OKC],
   exp:"Éteindre l'écran ne protège rien : un simple mouvement de souris rouvre la session. Windows + L, à chaque fois, même pour deux minutes."},
 postit:{risk:1, nom:"Mot de passe sur un post-it", vu:"Un post-it collé sous l'écran : « Session : Cavec2027! (ne pas oublier) ».",
   ok:"Retirer et détruire le post-it, puis changer le mot de passe", ko:["Déplacer le post-it sous le clavier, à l'abri des regards", OKC],
   exp:"Un mot de passe écrit doit être considéré comme compromis : on le change. Pour s'en souvenir, une phrase de passe ou le gestionnaire validé par l'informatique."},
 cal:{risk:1, nom:"Identifiants VPN sur le calendrier", vu:"Sur le calendrier punaisé à la cloison, au stylo rouge : « Nouveau mdp VPN : s.lefevre / Soleil75! ».",
   ok:"Effacer la mention, changer le mot de passe VPN et prévenir le support IT", ko:["Retourner le calendrier face contre la cloison", OKC],
   exp:"Identifiant + mot de passe VPN = accès complet au réseau de la Cavec depuis l'extérieur. Il faut changer le mot de passe et prévenir le support (DL-CAVEC_SUPPORT_IT@cavec.fr)."},
 tel:{risk:1, nom:"Code de messagerie vocale collé", vu:"Une étiquette collée sur le téléphone fixe : « Messagerie vocale · code : 4821 ».",
   ok:"Retirer l'étiquette et personnaliser le code de la messagerie", ko:["Recopier le code dans le carnet posé à côté", OKC],
   exp:"Une messagerie vocale contient souvent des informations d'affiliés et permet d'usurper l'identité d'un salarié. Le code se garde en tête, comme un code de carte."},
 usb:{risk:1, nom:"Clé USB inconnue branchée", vu:"Une clé USB rouge, étiquetée à la main « Salaires 2027 · confidentiel », est branchée sur la station d'accueil. Elle a été ramassée dans le hall ce matin.",
   ok:"La retirer sans l'ouvrir et la remettre au support IT", ko:["L'ouvrir pour retrouver à qui elle appartient", "La laisser : l'antivirus analyse les clés automatiquement"],
   exp:"Les clés « appâts » sont une technique d'attaque classique : un fichier ouvert suffit à installer un programme malveillant. Une clé inconnue va au support, jamais dans un poste."},
 keylog:{risk:1, nom:"Adaptateur inconnu sur le câble du clavier", vu:"Entre le câble du clavier et la station d'accueil, un petit adaptateur noir que personne n'a commandé. Une minuscule diode clignote.",
   ok:"Ne pas y toucher et prévenir immédiatement le support IT", ko:["C'est une simple rallonge USB, rien d'anormal", "Le débrancher et le jeter à la poubelle"],
   exp:"C'est un enregistreur de frappe (keylogger) : il capture tout ce qui est tapé, mots de passe compris. On ne le jette pas (c'est une preuve) : on alerte le support, qui le traitera comme un incident."},
 classeur:{risk:1, nom:"Ordres de virement laissés ouverts", vu:"Le classeur « Paiements affiliés 2027 » est ouvert sur les ordres de virement de janvier, marqués CONFIDENTIEL.",
   ok:"Ranger le classeur dans le caisson fermé à clé", ko:["Refermer le classeur et le laisser sur le bureau", OKC],
   exp:"Bureau propre : aucun document sensible ne reste sur le bureau en votre absence, ni le soir. Il se range sous clé."},
 badge:{risk:1, nom:"Badge d'accès oublié", vu:"Le badge de Sophie, niveau d'accès 2, traîne près du clavier avec son cordon.",
   ok:"Garder son badge sur soi en permanence", ko:["Le laisser près du clavier pour le retrouver facilement", OKC],
   exp:"Un badge oublié permet d'entrer dans les locaux et les zones protégées. Il ne se prête pas et ne se laisse jamais sur un bureau."},
 smart:{risk:1, nom:"Smartphone déverrouillé", vu:"Le téléphone professionnel est posé écran vers le haut, déverrouillé. On lit un code de validation Outlook et un code bancaire.",
   ok:"Activer le verrouillage automatique et l'emporter avec soi", ko:["Le retourner face contre le bureau", OKC],
   exp:"Les codes de validation (double authentification) affichés à l'écran suffisent à prendre le contrôle d'un compte. Verrouillage automatique et téléphone sur soi."},
 caisson:{risk:1, nom:"Clé laissée sur le caisson", vu:"Sous le bureau, la clé du caisson est restée sur la serrure, avec son porte-clés rouge.",
   ok:"Fermer le caisson et garder la clé sur soi", ko:["Cacher la clé dans le pot de la plante", OKC],
   exp:"Une clé sur la serrure, c'est un caisson ouvert. Et les cachettes « secrètes » (pot de fleurs, sous le clavier) sont les premières fouillées."},
 corb:{risk:1, nom:"RIB d'affilié jeté à la corbeille", vu:"Dans la corbeille sous le bureau, un RIB d'affilié froissé, encore lisible : nom, adresse, IBAN.",
   ok:"Le récupérer et le déposer dans le bac de destruction confidentielle", ko:["Le déchirer en deux avant de le jeter", OKC],
   exp:"Les corbeilles finissent dans des poubelles accessibles à tous. Tout document avec des données d'affiliés va dans le bac de destruction sécurisée."},
 portable:{risk:0, nom:"Ordinateur portable", vu:"Le portable est ouvert sur son support. L'écran affiche « Verrouillé · Windows + L ».",
   ok:"C'est conforme : la session est verrouillée", ko:["Risque : il faut l'éteindre complètement à chaque pause", "Risque : il faut le ranger dans le caisson à chaque pause"],
   exp:"Session verrouillée = bon réflexe. Personne ne peut l'utiliser sans le mot de passe."},
 destr:{risk:0, nom:"Bac de destruction confidentielle", vu:"Un bac gris fermé par un cadenas, avec une fente : « Destruction confidentielle · collecte sécurisée ».",
   ok:"C'est conforme : c'est là que vont les papiers sensibles", ko:["Risque : il faut l'ouvrir pour vérifier ce qu'il contient", "Risque : il est trop près du bureau, il faut l'éloigner"],
   exp:"C'est la bonne destination pour tout papier contenant des données personnelles ou financières."},
 dock:{risk:0, nom:"Station d'accueil", vu:"La station d'accueil fournie par l'informatique relie le portable aux écrans. Regardez bien ce qui est branché dessus…",
   ok:OKC, ko:["Risque : une station d'accueil ne doit jamais rester branchée", "Risque : il faut la débrancher et la rendre à l'informatique"],
   exp:"La station elle-même est un équipement normal. Ce sont les objets branchés dessus qu'il faut examiner."},
 clavier:{risk:0, nom:"Clavier", vu:"Un clavier sans fil… ou presque : un câble part de l'arrière vers la station d'accueil.",
   ok:OKC, ko:["Risque : il faut le nettoyer avec une lingette désinfectante", "Risque : un clavier filaire est interdit"],
   exp:"Le clavier est normal. En revanche, suivez son câble jusqu'au bout."},
 souris:{risk:0, nom:"Souris", vu:"Une souris standard, posée sur son tapis.", ok:OKC, ko:["Risque : une souris peut enregistrer les clics", "Risque : elle doit être rangée quand on part"], exp:"Rien à signaler ici."},
 carnet:{risk:0, nom:"Carnet de notes", vu:"Un carnet fermé « Notes ». Rien n'est écrit sur la couverture.", ok:OKC, ko:["Risque : tous les carnets sont interdits au bureau", "Risque : il faut l'emporter en réunion"], exp:"Un carnet fermé, sans identifiants visibles : rien à signaler."},
 affiche:{risk:0, nom:"Affiche de sensibilisation", vu:"Une affiche Cavec : « Je m'absente ? Je verrouille. Windows + L ».", ok:OKC, ko:["Risque : elle donne un raccourci clavier aux pirates", "Risque : elle dévoile le nom de l'entreprise"], exp:"Les affiches de prévention sont là pour ça !"},
 tasse:{risk:0, nom:"Tasse de café", vu:"Une tasse Cavec, encore chaude.", ok:OKC, ko:["Risque : le café peut abîmer le clavier, il faut signaler", "Risque : les tasses portent le nom de l'entreprise"], exp:"Rien à signaler, à part l'envie d'un café."},
 lampe:{risk:0, nom:"Lampe de bureau", vu:"Une lampe articulée, allumée.", ok:OKC, ko:["Risque : il faut l'éteindre en partant, c'est une faille", "Risque : elle éclaire l'écran depuis le couloir"], exp:"Rien à signaler côté sécurité informatique."},
 casque:{risk:0, nom:"Casque audio", vu:"Le casque utilisé pour les appels Teams, posé derrière le clavier.", ok:OKC, ko:["Risque : un casque peut enregistrer les conversations", "Risque : il faut le ranger sous clé"], exp:"Rien à signaler."}
};
const INSP_RISKS = Object.keys(INSP).filter(k => INSP[k].risk);
const INSP_PEN = .5; // 30 secondes
function inspChoices(id){ // ordre mélangé mais stable pour chaque objet
  const o = INSP[id], all = [o.ok, ...o.ko]; let h = 0; for(const c of id) h = (h*31 + c.charCodeAt(0)) >>> 0;
  return all.map((txt, i) => ({txt, ok:i===0, k:(h >> (i*3)) % 97 + i})).sort((a, b) => a.k - b.k);
}
function inspState(){ return L().bu || (L().bu = {res:{}, cur:null, hl:null, ans:null}); }
function inspStats(st){ let ok = 0, ko = 0, fa = 0; for(const k in st.res){ const r = st.res[k]; if(INSP[k].risk){ r === "ok" ? ok++ : ko++; } else if(r === "ko") fa++; } return {ok, ko, fa, seen:Object.keys(st.res).length}; }
function pick3D(id){
  const t = teamOf(curTeam()); if(!t || t.stage !== 5 || !INSP[id]) return;
  const st = inspState(); st.cur = id; st.ans = null; st.hl = st.hl === id ? null : st.hl;
  activity("Examine : " + INSP[id].nom); sfx("click"); render();
  if(B3.inst && B3.inst.focus) B3.inst.focus(id);
}
function inspSync(){ const st = inspState(); if(B3.inst) B3.inst.setState(st.res, st.hl); }
function inspCard(st){
  if(!st.cur) return "";
  const id = st.cur, o = INSP[id], done = st.res[id];
  const head = `<div class="ic-img"><img src="${ASSET}img/insp/${id}.jpg" alt="Gros plan : ${esc(o.nom)}"></div>`;
  if(!done) return `<div class="icard" role="dialog" aria-label="${esc(o.nom)}">${head}<div class="ic-body">
    <span class="eyebrow">Gros plan</span><h3>${esc(o.nom)}</h3><p>${esc(o.vu)}</p>
    <p class="ic-q">Votre décision :</p>
    <div class="ic-ch">${inspChoices(id).map((c, i) => `<button data-act="inspAns" data-i="${i}">${esc(c.txt)}</button>`).join("")}</div>
    <button class="ghost ic-x" data-act="inspClose">Revenir au bureau sans décider</button></div></div>`;
  const good = done === "ok";
  return `<div class="icard ${good ? "good" : "bad"}" role="dialog" aria-label="${esc(o.nom)}">${head}<div class="ic-body">
    <span class="eyebrow">${good ? "Bonne décision" : "Mauvaise décision · +30 s"}</span><h3>${esc(o.nom)}</h3>
    ${good ? "" : `<p class="ic-rep">Il fallait : <b>${esc(o.ok)}</b></p>`}
    <p>${esc(o.exp)}</p>
    <button class="pri" data-act="inspClose">Continuer l'inspection</button></div></div>`;
}
function eBureau(){
  const st = inspState(), s = inspStats(st);
  const bar = `<div class="ibar"><span><b>${s.seen}</b> objet${s.seen>1?"s":""} examiné${s.seen>1?"s":""}</span><span><b>${s.ok}</b> / ${INSP_RISKS.length} risques bien traités</span>${s.ko+s.fa ? `<span class="bad"><b>${s.ko+s.fa}</b> erreur${s.ko+s.fa>1?"s":""} de jugement</span>` : ""}</div>`;
  const end = st.confirm
    ? `<div class="iend"><p>Il reste peut-être des risques non traités : chacun coûtera <b>30 secondes</b>. Terminer quand même ?</p><div class="row"><button class="pri" data-act="buOk">Oui, terminer l'inspection</button><button data-act="buNo">Continuer à chercher</button></div></div>`
    : `<div class="row"><button class="pri" data-act="buEnd">Terminer l'inspection</button><button data-act="buHint">Indice : montrer un objet à examiner (+1 min)</button></div>`;
  if(B3.status !== "fail") return `<div class="b3wrap"><div class="scene3d" id="b3dslot"><p>Chargement du bureau en 3D…</p></div>${inspCard(st)}</div>
    <p class="note">Faites glisser pour regarder autour de vous (pensez au mur, au sol et sous le bureau), molette pour zoomer. Cliquez sur un objet pour l'examiner de près, puis décidez. Une mauvaise décision coûte 30 secondes : réfléchissez avant de cliquer.</p>${bar}${end}`;
  return eBureau2D(st) + inspCard(st) + bar + end;
}
function inspAnswer(id, i){
  const t = teamOf(id), st = inspState(), cur = st.cur; if(!cur || st.res[cur]) return;
  const c = inspChoices(cur)[+i]; st.res[cur] = c.ok ? "ok" : "ko";
  if(c.ok){ sfx("good"); activity((INSP[cur].risk ? "Neutralise : " : "Conforme : ") + INSP[cur].nom); render(); }
  else { activity("Erreur de jugement : " + INSP[cur].nom); penal(id, "", "bureau", INSP_PEN); }
  inspSync();
}
function inspEnd(id){
  const t = teamOf(id), st = inspState(); const miss = INSP_RISKS.filter(k => !st.res[k]);
  if(miss.length){ const tr = {...(t.tr||{})}; tr.bureau = (tr.bureau||0) + miss.length; saveTeam(id, {...t, pen:(t.pen||0) + Math.round(PEN*INSP_PEN*miss.length), tr, log:addLog(t,"trap","bureau")}); }
  succeed(id); if(miss.length){ S.l.buMiss = miss; render(); }
}

function eBureau2D(st){
  const F = 'font-family="Arial"';
  return `<div class="scene"><svg viewBox="0 0 900 560" role="img" aria-label="Bureau de la Cavec à inspecter">
    <rect width="900" height="560" fill="#b9b2a8"/>
    <rect width="900" height="300" fill="#6f6a66"/>
    <rect x="760" width="140" height="330" fill="#eef3d6"/><path d="M770 0v330M800 0v330M840 0v330M875 0v330" stroke="#dfe8bf" stroke-width="6"/>
    <rect x="0" y="0" width="330" height="26" fill="#d8c3a0"/><rect x="0" y="26" width="40" height="300" fill="#cbb48f"/>
    <rect x="80" y="70" width="135" height="175" fill="#fff" stroke="#3b5aa5" stroke-width="3"/><rect x="80" y="70" width="135" height="22" fill="#3b5aa5"/>
    <text x="118" y="86" font-size="13" fill="#fff" ${F}>2026</text>
    <path d="M92 100h110M92 114h110M92 128h110M92 142h110M92 156h110M114 100v56M136 100v56M158 100v56M180 100v56" stroke="#c7d1e6"/>
    <text x="88" y="178" font-size="11" fill="#E00061" ${F} font-weight="bold">session : cmartin</text><text x="88" y="194" font-size="11" fill="#E00061" ${F} font-weight="bold">mdp : Cavec2026!</text>
    <path d="M230 120 L280 120 L300 200 L210 200 Z" fill="#f4f4f2"/><rect x="250" y="200" width="10" height="60" fill="#ddd"/>
    <rect x="0" y="300" width="900" height="16" fill="#cdb894"/>
    <polygon points="60,316 900,316 900,470 60,470" fill="#dcc9a6"/><rect x="60" y="470" width="840" height="14" fill="#7a6a5c"/>
    <rect x="90" y="484" width="12" height="76" fill="#7a6a5c"/><rect x="860" y="484" width="12" height="76" fill="#7a6a5c"/>
    <rect x="340" y="110" width="250" height="160" rx="4" fill="#15171b"/><rect x="348" y="118" width="234" height="142" fill="#22252b"/>
    <rect x="455" y="270" width="20" height="45" fill="#2a2d33"/>
    <rect x="605" y="115" width="255" height="160" rx="4" fill="#15171b"/><rect x="613" y="123" width="239" height="142" fill="#22252b"/>
    <rect x="722" y="275" width="20" height="40" fill="#2a2d33"/>
    <g transform="rotate(6 745 150)"><rect x="716" y="124" width="60" height="54" fill="#FFF265"/><text x="722" y="145" font-size="12" fill="#192643" ${F}>MDP :</text><text x="720" y="163" font-size="11.5" fill="#192643" ${F} font-weight="bold">Soleil75!</text></g>
    <rect x="25" y="268" width="130" height="62" rx="8" fill="#2e2f33"/><rect x="38" y="262" width="34" height="74" rx="14" fill="#1d1e21"/>
    <rect x="85" y="276" width="56" height="16" fill="#b8c7a8"/><g fill="#55575c"><rect x="85" y="298" width="12" height="8"/><rect x="101" y="298" width="12" height="8"/><rect x="117" y="298" width="12" height="8"/><rect x="85" y="310" width="12" height="8"/><rect x="101" y="310" width="12" height="8"/><rect x="117" y="310" width="12" height="8"/></g>
    <g transform="rotate(-8 115 330)"><rect x="92" y="318" width="54" height="30" fill="#FFF265"/><text x="95" y="331" font-size="8" fill="#192643" ${F}>Messagerie</text><text x="95" y="343" font-size="9" fill="#192643" ${F} font-weight="bold">code : 2520</text></g>
    <polygon points="160,330 310,330 330,372 140,372" fill="#5c6068"/>
    <rect x="160" y="210" width="150" height="120" rx="6" fill="#3a3d44"/><rect x="167" y="217" width="136" height="104" fill="#fff"/>
    <rect x="167" y="217" width="136" height="14" fill="#0f6cbd"/><text x="171" y="227" font-size="8" fill="#fff" ${F}>Messagerie · Camille MARTIN</text>
    <rect x="171" y="236" width="40" height="80" fill="#eef4fb"/><rect x="215" y="238" width="84" height="7" fill="#cfe4fa"/><rect x="215" y="250" width="84" height="5" fill="#e3e3e3"/><rect x="215" y="260" width="84" height="5" fill="#e3e3e3"/><rect x="215" y="270" width="70" height="5" fill="#e3e3e3"/><rect x="215" y="280" width="84" height="5" fill="#e3e3e3"/>
    <text x="171" y="312" font-size="7" fill="#c50f1f" ${F}>Session ouverte</text>
    <rect x="420" y="335" width="115" height="28" rx="5" fill="#16171a"/><circle cx="440" cy="349" r="3" fill="#2FA8E1"/>
    <rect x="535" y="342" width="26" height="12" rx="2" fill="#2FA8E1"/><rect x="561" y="344" width="7" height="8" fill="#a9b1ba"/>
    <text x="537" y="335" font-size="14" fill="#E00061" ${F} font-weight="bold">?</text>
    <rect x="410" y="385" width="200" height="45" rx="5" fill="#4a4d53"/><path d="M418 395h184M418 405h184M418 415h184" stroke="#2b2d31" stroke-width="5" stroke-dasharray="9 3"/>
    <ellipse cx="660" cy="395" rx="14" ry="20" fill="#1c1d20"/>
    <g transform="rotate(-10 790 375)"><rect x="728" y="322" width="124" height="104" fill="#f7f7f7" stroke="#8b2a3c" stroke-width="5"/><text x="742" y="346" font-size="14" fill="#192643" font-family="Georgia">Cavec</text>
    <text x="740" y="368" font-size="11" fill="#192643" ${F} font-weight="bold">PAIEMENTS DU MOIS</text><text x="740" y="410" font-size="9" fill="#192643" ${F}>Agence comptable</text>
    <rect x="782" y="372" width="50" height="22" fill="#FFF265"/><text x="786" y="387" font-size="9" fill="#E00061" ${F} font-weight="bold">URGENT</text></g>
    <rect x="642" y="420" width="38" height="24" rx="3" fill="#fff" stroke="#192643" stroke-width="2"/><text x="646" y="436" font-size="8" fill="#192643" ${F}>BADGE</text><path d="M660 420c-8-26 22-26 14 0" fill="none" stroke="#2FA8E1" stroke-width="3"/>
    <rect x="330" y="418" width="30" height="48" rx="5" fill="#111"/><rect x="333" y="423" width="24" height="36" fill="#9fd8f2"/><g fill="#fff"><rect x="336" y="427" width="7" height="7"/><rect x="347" y="427" width="7" height="7"/><rect x="336" y="438" width="7" height="7"/><rect x="347" y="438" width="7" height="7"/></g>
    <rect x="0" y="470" width="110" height="90" fill="#d4c09d" stroke="#b59f7b" stroke-width="2"/><path d="M0 515h110" stroke="#b59f7b" stroke-width="2"/>
    <circle cx="55" cy="495" r="7" fill="#8f8f8f"/><rect x="60" y="490" width="22" height="9" rx="2" fill="#e0b000"/><circle cx="86" cy="494" r="6" fill="#e0b000"/>
    <path d="M195 470 L265 470 L258 560 L202 560 Z" fill="#1b1b1d"/>
    <g transform="rotate(-14 232 470)"><rect x="205" y="452" width="56" height="36" fill="#fff" stroke="#999"/><text x="209" y="466" font-size="8" fill="#192643" ${F} font-weight="bold">RIB affilié</text><text x="209" y="478" font-size="7" fill="#192643" ${F}>IBAN FR76 ….</text></g>
    ${BUREAU.map(b => `<g class="hs" data-act="bu" data-id="${b.id}"><circle class="hit" cx="${b.x}" cy="${b.y}" r="${b.r}"/>${st.res[b.id]?`<circle class="mk ${st.res[b.id]}" cx="${b.x}" cy="${b.y}" r="${b.r}"/>`:""}${st.hl===b.id&&!st.res[b.id]?`<circle class="hl" cx="${b.x}" cy="${b.y}" r="${b.r}"/>`:""}</g>`).join("")}
  </svg></div>
`;
}

/* ========================================================= Épreuve 7 : incident */
function eIncident(){
  const st = L().inc || (L().inc = {r:{}, q:null, seen:false, end:Date.now()+72*3600*1000-1000});
  if(!st.seen){ if(!st.sir){ st.sir = true; setTimeout(() => sfx("siren"), 80); }
    return ransomNote(st) + `<div class="row"><button class="danger" data-act="incSeen">Réagir</button></div>`; }
  return INCIDENT.map((x,i)=>`<div class="item"><b>${esc(x.t)}</b>
    <div class="seg"><button data-act="inc" data-i="${i}" data-v="oui" class="${st.r[i]==="oui"?"on":""}">À faire</button><button data-act="inc" data-i="${i}" data-v="non" class="${st.r[i]==="non"?"on bad":""}">À ne surtout pas faire</button></div></div>`).join("")
    + `<h3 style="margin-top:18px">${esc(INC_Q.q)}</h3>${INC_Q.opts.map((c,j)=>`<button class="opt ${st.q===j?"sel":""}" data-act="incq" data-k="${j}">${esc(c)}</button>`).join("")}`;
}

/* ========================================================= Validation */
function validate(id){
  const t = teamOf(id), s = t.stage; L().fb = null;
  if(s===0){
    const st = mbState(); const all = visibleMails(st);
    if(!st.arrived) { L().fb = "Attendez encore un peu : un nouveau mail doit arriver. Profitez-en pour vérifier votre tri."; L().fbOk = false; render(); return; }
    const miss = all.filter(m => m.bad && !st.rep[m.id]).length;
    const wrong = all.filter(m => !m.bad && st.rep[m.id]).length;
    if(miss || wrong) return penal(id, `Pas encore : ${miss} hameçonnage(s) non signalé(s)${wrong?" et "+wrong+" mail(s) fiable(s) signalé(s) à tort (vous pouvez les restaurer depuis les éléments supprimés)":""}. +1 min.`, "tri");
  } else if(s===1){
    const st = L().rib;
    const indOk = st.ind.length===RIB_IND_OK.length && RIB_IND_OK.every(k=>st.ind.includes(k));
    const actOk = st.act===RIB_ACT_OK;
    if(!indOk || !actOk) return penal(id, !indOk && !actOk ? "Les indices et la réaction ne sont pas bons. +1 min." : !indOk ? "La réaction est bonne, mais pas la liste des indices. +1 min." : "Les indices sont bons, mais pas la réaction. +1 min.", actOk ? null : "rib");
  } else if(s===3){
    const st = L().can; const bad = CANAUX.filter(c => st[c.id] !== c.ok);
    if(bad.length){ const tr = bad.filter(c => st[c.id]!=null)[0]; return penal(id, bad.length+" situation(s) sur 4 mal gérée(s) ou sans réponse. "+(tr?tr.exp+" ":"")+"+1 min.", tr ? tr.trap : null); }
  } else if(s===4){
    const st = L().mdp; let err = st.ord.some((m,i)=>m!==i) ? 1 : 0; MDP_Q.forEach((q,i)=>{ if(st.q[i]!==q.ok) err++; });
    if(err) return penal(id, err+" partie(s) sur 4 incorrecte(s) (classement ou questions). +1 min.", "mdp");
  } else if(s===6){
    const st = L().inc; if(!st.seen) return;
    const err = INCIDENT.filter((x,i)=>st.r[i]!==x.ok).length + (st.q!==INC_Q.ok?1:0);
    if(err) return penal(id, err+" réponse(s) incorrecte(s) ou manquante(s). +1 min.", "incident");
  }
  succeed(id);
}

/* ========================================================= Clics */
app.addEventListener("mouseover", ev => {
  const a = ev.target.closest("a.ml"); if(!a || !L().mb) return;
  const st = L().mb; if(st.tip && st.tip.u === a.dataset.u) return;
  st.tip = {u:a.dataset.u, b:!!a.dataset.b}; render();
});
app.addEventListener("click", ev => {
  const ml = ev.target.closest("a.ml");
  if(ml && L().mb){ ev.preventDefault(); L().mb.tip = {u:ml.dataset.u, b:!!ml.dataset.b}; render(); return; }
  const b = ev.target.closest("[data-act]"); if(!b) return;
  const a = b.dataset.act, id = curTeam(), d = b.dataset;
  const t = id ? teamOf(id) : null;
  const st = L().mb;
  ac(); sfx("click");
  switch(a){
    case "lancer": { const g = gameOr(); resetLocal(); showIntro();
      saveGame({status:"en cours", round:g.round, startAt:Date.now(), surprise:null, boss:null}); break; }
    case "boss": saveGame({...gameOr(), boss:{at:Date.now()}}); sfx("siren"); break;
    case "bossA": { const bs = L().boss || (L().boss = {i:0, score:0, fb:null}); const q = BOSS[bs.i]; const ok = +d.k === q.ok;
      bs.fb = {ok, txt:(ok?"Bon réflexe. ":"Mauvais réflexe. ")+q.exp}; if(ok) bs.score++; else bs.bad = (bs.bad||0)+1; ok ? sfx("good") : sfx("bad"); render(); break; }
    case "bossNext": { const bs = L().boss; bs.fb = null;
      if(bs.i >= BOSS.length-1){ const tr = {...(t.tr||{})}; if(bs.bad) tr.boss = (tr.boss||0)+bs.bad;
        L().boss = null; saveTeam(id, {...t, boss:{score:bs.score}, pen:(t.pen||0) + (bs.bad||0)*PEN - bs.score*20, tr, log:addLog(t,"boss",bs.score)}); }
      else { bs.i++; render(); } break; }
    case "atk": { const to = d.to; const n = (t.atk||[]).length; const at = ATTACKS[Math.floor(Math.random()*ATTACKS.length)];
      L().canAtk = false; L().atkSent = (teamOf(to)?.name) || defName(to);
      saveTeam(id, {...t, atk:[...(t.atk||[]), {to, id:at.id, key:id+"-"+n+"-"+Date.now(), at:Date.now()}], log:addLog(t,"atk",to)}); sfx("alert"); break; }
    case "inc2": { const inc = incoming(id); if(!inc) break; const at = ATTACKS.find(x=>x.id===inc.id) || ATTACKS[0]; const ok = +d.k === at.ok;
      const tr = {...(t.tr||{})}; if(!ok) tr.contre = (tr.contre||0)+1;
      L().mFb = {ok, exp:at.exp}; saveTeam(id, {...t, ah:[...(t.ah||[]), inc.key], pen:(t.pen||0)+(ok?0:PEN), tr, log:addLog(t, ok?"def":"trap", ok?"":"contre")}); ok ? sfx("good") : sfx("bad"); break; }
    case "mOk": L().mFb = null; render(); break;
    case "shareStart": startShare(); break;
    case "shareStop": stopShare(); break;
    case "zoom": openZoom(d.id); break;
    case "arreter": saveGame({...gameOr(), status:"terminee"}); break;
    case "reset": L().confReset = true; render(); break;
    case "resetNo": L().confReset = false; render(); break;
    case "resetOk": { const g = gameOr(); L().confReset = false; saveGame({status:"attente", round:(g.round||1)+1, startAt:null, surprise:null}); break; }
    case "surprise": saveGame({...gameOr(), surprise:{id:d.id, at:Date.now()}}); break;
    case "nom": { const v = ($("#tname").value||"").trim().slice(0,30) || defName(id); const old = teamOf(id);
      L().nomOk = true; saveTeam(id, old ? {...old, name:v} : newTeam(id, v)); break; }
    case "soloStart": { const g = gameOr(); const nm = ($("#tname")?.value||"").trim() || defName(id); resetLocal();
      G.game = {status:"en cours", round:g.round, startAt:Date.now(), surprise:null}; saveTeam(id, newTeam(id, nm)); break; }
    case "suite": S.l = {}; render(); window.scrollTo(0,0); break;
    case "indice": { activity("Demande un indice"); L()["h"+t.stage] = true; const tr = {...(t.tr||{})}; tr.indice = (tr.indice||0)+1; saveTeam(id, {...t, pen:(t.pen||0)+PEN, tr}); break; }
    case "valider": activity("Valide l'épreuve " + (t.stage+1)); validate(id); break;
    case "spr": { const sp = SURPRISES.find(s => s.id===gameOr().surprise.id); const ok = +d.k === sp.ok;
      const tr = {...(t.tr||{})}; if(!ok) tr[sp.trap] = (tr[sp.trap]||0)+1;
      L().mFb = {ok, exp:sp.exp}; saveTeam(id, {...t, sp:(t.sp||[]).concat(sp.id), pen:(t.pen||0)+(ok?0:PEN), tr, log: ok ? (t.log||[]) : addLog(t,"trap",sp.trap)}); ok ? sfx("good") : sfx("bad"); break; }
    case "sprOk": L().mFb = null; render(); break;
    /* messagerie */
    case "mbSel": activity("Lit le mail « " + (MAILS.find(m=>m.id===d.id)||{}).obj + " »"); st.sel = d.id; st.read[d.id] = true; st.tip = null; render(); break;
    case "mbBack": st.sel = null; render(); break;
    case "mbTab": st.tab = d.v; st.sel = null; render(); break;
    case "mbFold": st.folder = d.v; st.sel = null; render(); break;
    case "mbFrom": if(d.id === "rib"){ L().rib.adr = true; } else if(st){ st.showAdr[d.id] = true; } render(); break;
    case "mbPhish": if(st && st.sel){ activity("Signale « " + (MAILS.find(m=>m.id===st.sel)||{}).obj + " » comme hameçonnage"); st.rep[st.sel] = true; delete st.del[st.sel]; st.ov = {type:"info", txt:"Merci ! Le message a été signalé comme hameçonnage au service informatique et déplacé dans les éléments supprimés."}; st.sel = null; render(); } break;
    case "mbJunk": if(st && st.sel){ st.ov = {type:"info", txt:"« Courrier indésirable » sert aux publicités non désirées. Pour une tentative d'escroquerie, utilisez « Signaler un hameçonnage » : le service informatique est prévenu."}; render(); } break;
    case "mbDel": case "mbArch": if(st && st.sel){ activity("Supprime « " + (MAILS.find(m=>m.id===st.sel)||{}).obj + " »"); st.del[st.sel] = true; st.sel = null; render(); } break;
    case "mbRestore": if(st && st.sel){ delete st.rep[st.sel]; delete st.del[st.sel]; st.sel = null; st.folder = "inbox"; render(); } break;
    case "mbRep": if(st && st.sel){ const m = MAILS.find(x=>x.id===st.sel);
      if(m && m.bad){ st.ov = {type:"trap", titre:"Vous venez de répondre à l'attaquant", txt:"Répondre confirme que votre adresse est active et ouvre la discussion avec le fraudeur. On ne répond jamais : on signale."}; penal(id, "Réponse à un mail frauduleux. +1 min.", m.id==="m14"?"president":"tri"); }
      else { st.ov = {type:"info", txt:"Dans le jeu, la réponse n'est pas envoyée. Ce mail est fiable."}; render(); } } break;
    case "mbOpen": { const tip = st.tip; st.tip = null; activity("Ouvre le lien " + tip.u);
      if(tip.b){ st.ov = {type:"login", u:tip.u}; penal(id, "Vous avez ouvert un lien piégé. +1 min.", "lien"); }
      else { st.ov = {type:"safe", u:tip.u}; render(); } break; }
    case "mbTipX": st.tip = null; render(); break;
    case "mbLogin": { activity("Tape son mot de passe sur une fausse page !"); const pw = $("#fakepw"); const typed = pw && pw.value.length > 0; if(pw) pw.value = "";
      st.ov = {type:"trap", titre: typed ? "Vos identifiants viennent d'être volés" : "Connexion tentée sur une fausse page", txt:"Cette page n'appartenait ni à la Cavec ni à Microsoft : regardez l'adresse en haut. Un attaquant pourrait maintenant lire vos mails et se faire passer pour vous. Dans la vraie vie : changez votre mot de passe et prévenez immédiatement le support informatique."};
      penal(id, "Identifiants saisis sur une fausse page. +2 min.", "identifiants", 2); break; }
    case "mbLoginX": st.ov = {type:"info", txt:"Bon réflexe de fermer la page sans rien saisir. Mais le mieux était de ne pas cliquer : vérifiez l'adresse du lien avant."}; render(); break;
    case "mbPj": { activity("Ouvre une pièce jointe"); const m = MAILS.find(x=>x.id===d.id); const p = m.pjs[+d.k];
      if(p.b){ st.ov = {type:"pj", n:p.n}; penal(id, "Pièce jointe piégée ouverte. +1 min.", "pj"); } else { st.ov = {type:"pjok", n:p.n}; render(); } break; }
    case "mbMacro": activity("Active le contenu d'une pièce jointe piégée !"); st.ov = {type:"trap", titre:"Le poste vient d'être infecté", txt:"En activant le contenu, vous avez lancé un programme malveillant : c'est souvent le point de départ d'un rançongiciel. Un vrai service informatique n'envoie jamais une mise à jour en pièce jointe .zip."}; penal(id, "Contenu activé dans une pièce jointe piégée. +2 min.", "macro", 2); break;
    case "mbOvX": st.ov = null; render(); break;
    case "mbToast": st.toastSeen = true; st.folder = "inbox"; st.tab = "prio"; st.sel = "m14"; st.read.m14 = true; render(); break;
    /* autres épreuves */
    case "ribi": { const r = L().rib; const k = +d.k; r.ind = r.ind.includes(k) ? r.ind.filter(x=>x!==k) : r.ind.concat(k); render(); break; }
    case "riba": activity("Choisit sa réaction au faux RIB"); L().rib.act = +d.k; render(); break;
    case "decroche": { const ap = L().ap; ap.live = true; ap.t0 = Date.now(); ringStop(); activity("Décroche le téléphone"); render(); setTimeout(() => sayLine(APPEL[ap.step], ap.step === 2), 350); break; }
    case "speak": activity("Réécoute l'appel"); sayLine(APPEL[L().ap.step], L().ap.step === 2); break;
    case "txt": L().ap.txt = !L().ap.txt; render(); break;
    case "ap": { const ap = L().ap; activity("Répond à l'appel (étape " + (ap.step+1) + ")"); const q = APPEL[ap.step];
      if(+d.k === q.ok){ try{ window.speechSynthesis && window.speechSynthesis.cancel(); }catch(e){}
        if(ap.step === APPEL.length-1) succeed(id); else { ap.step++; ap.txt = false; L().fb = q.bien; L().fbOk = true; const nq = APPEL[ap.step]; if(nq.ring) ap.live = false; else if(!nq.narr) setTimeout(() => sayLine(nq, false), 400); render(); } }
      else penal(id, q.ko+" +1 min.", q.trap || "appel");
      break; }
    case "can": activity("Répond : " + (CANAUX.find(c=>c.id===d.id)||{}).titre); L().can[d.id] = +d.k; render(); break;
    case "up": case "down": { const o = L().mdp.ord, i = +d.i, j = a==="up" ? i-1 : i+1; [o[i],o[j]] = [o[j],o[i]]; render(); break; }
    case "mq": activity("Répond aux questions sur les mots de passe"); L().mdp.q[+d.q] = +d.k; render(); break;
    case "bu": pick3D(d.id); break;
    case "inspAns": inspAnswer(id, d.i); break;
    case "inspClose": { const st = inspState(); st.cur = null; if(B3.inst && B3.inst.unfocus) B3.inst.unfocus(); render(); break; }
    case "buEnd": inspState().confirm = true; render(); break;
    case "buNo": inspState().confirm = false; render(); break;
    case "buHint": { const st = inspState(); const left = INSP_RISKS.filter(x=>!st.res[x]); if(!left.length) break;
      st.hl = left[Math.floor(Math.random()*left.length)]; const tr = {...(t.tr||{})}; tr.indice = (tr.indice||0)+1; saveTeam(id, {...t, pen:(t.pen||0)+PEN, tr}); inspSync(); break; }
    case "buOk": inspEnd(id); break;
    case "incSeen": activity("Découvre l'écran de rançon"); L().inc.seen = true; render(); break;
    case "inc": activity("Trie les réflexes face au rançongiciel"); L().inc.r[d.i] = d.v; render(); break;
    case "incq": L().inc.q = +d.k; render(); break;
    case "final": { activity("Tente le code final"); const v = ($("#fcode").value||"").trim().toUpperCase();
      if(v === CODE){ S.l = {}; saveTeam(id, {...t, finishedAt:Date.now(), log:addLog(t,"fin","")}); sfx("fin"); }
      else penal(id, "Ce n'est pas le bon code. +1 min. Indice : c'est une fortification qui protège une ville.", "code");
      break; }
  }
});
app.addEventListener("keydown", ev => {
  if(ev.key==="Enter" && ev.target.id==="fcode") app.querySelector('[data-act="final"]')?.click();
  if((ev.key==="Enter"||ev.key===" ") && ev.target.classList.contains("it")){ ev.preventDefault(); ev.target.click(); }
});

/* ========================================================= Rendu */
let last = "";
function render(){
  renderInner(); mount3D(); soundButton(); paintScreens();
  if(SND.ringWant && AC) ringStart(); else ringStop();
}
function renderInner(){
  SND.ringWant = false;
  const r = route();
  document.body.classList.toggle("crise", r.v==="anim" || r.v==="podium" || r.v==="sup");
  const html = r.v==="anim" ? vAnim() : r.v==="sup" ? vSup() : r.v==="debrief" ? vDebrief() : r.v==="podium" ? vPodium() : r.v==="team" ? vTeam(r.id) : r.v==="pick" ? vPick() : vHome();
  if(html === last) return;
  const ae = document.activeElement;
  const keep = ae && ae.id && ae.id !== "fakepw" ? {id:ae.id, v:ae.value} : null;
  const lists = [...app.querySelectorAll(".ol .list,.ol .read")].map(e => e.scrollTop);
  last = html; app.innerHTML = html;
  [...app.querySelectorAll(".ol .list,.ol .read")].forEach((e,i) => { if(lists[i]) e.scrollTop = lists[i]; });
  if(keep && keep.v != null){ const el = document.getElementById(keep.id); if(el){ el.value = keep.v; el.focus(); } }
  const mk = app.querySelector(".modal .eyebrow, .boss h2"); const key = mk ? mk.textContent : "";
  if(key && key !== lastModal && !L().mFb) sfx("alert"); lastModal = key;
}
let lastModal = "", lastFeed = 0, lastBeat = 0;
function tick(){
  const g = gameOr();
  { const r = route(); const playing = g.status === "en cours" && (r.v === "anim" || r.v === "team");
    if(playing && AC){ ambStart(r.v === "anim" ? .06 : .035); ambTick(Math.min(1, threat().pct/100 + (remaining() <= BOSS_AT ? .5 : 0))); } else ambStop();
    app.querySelectorAll(".calltime").forEach(el => el.textContent = fmt(Date.now() - +el.dataset.t0));
    app.querySelectorAll(".rclock").forEach(el => el.textContent = fmt3(+el.dataset.end - Date.now())); }
  for(const el of app.querySelectorAll(".clock")){
    if(el.dataset.k==="cd") el.textContent = fmt(g.startAt && g.status!=="attente" ? remaining() : DUREE);
    else { const t = teamOf(el.dataset.id); if(t) el.textContent = fmt(total(t)); }
  }
  if(route().v === "anim" && g.status === "en cours"){
    const left = remaining();
    if(left <= BOSS_AT && !g.boss){ saveGame({...g, boss:{at:Date.now(), auto:true}}); sfx("siren"); }
    if(left <= BOSS_AT && left > 0 && Date.now()-lastBeat > 1500){ lastBeat = Date.now(); sfx("beat"); }
    const f = feedItems()[0];
    if(f && f.t > lastFeed){ if(lastFeed) sfx(f.c==="trap" ? "bad" : f.c==="fin" ? "fin" : "good"); lastFeed = f.t; }
    if(Math.floor(Date.now()/1000) % 5 === 0){ last = ""; render(); }
  }
  if(route().v === "sup" && Math.floor(Date.now()/1000) % 2 === 0){ last = ""; render(); }
  const st = L().mb, id = curTeam(), t = id && teamOf(id);
  if(st && t && t.stage===0 && !st.arrived && Date.now()-st.start > ARRIVEE){ st.arrived = true; st.toast = true; sfx("mail"); render(); }
}
setInterval(tick, 1000);
addEventListener("hashchange", () => { if(PAGE && PAGE !== "team") return; resetLocal(); last = ""; render(); window.scrollTo(0,0); });

/* ========================================================= Démarrage */
let teamsLoaded = false, ensuring = false;
function ensureTeam(){
  const id = curTeam(), g = gameOr();
  if(!id || ensuring || teamOf(id) || g.status!=="en cours") return;
  if(db && !teamsLoaded) return;
  ensuring = true;
  setTimeout(() => { ensuring = false; if(!teamOf(id)) saveTeam(id, newTeam(id, G.teams[id] && G.teams[id].name)); }, 0);
}
function start(saved){
  try{ window.speechSynthesis && window.speechSynthesis.getVoices(); }catch(e){}
  if(saved && saved.l) S = saved;
  window.claude?.hot?.snapshot?.(() => S);
  render();
  const timer = setTimeout(() => { if(!db){ dbState = "off"; last = ""; render(); } }, 10000);
  connectDb().then(x => {
    clearTimeout(timer);
    if(!x){ dbState = "off"; last = ""; render(); return; }
    db = x; dbState = "on";
    db.doc("game/state").onSnapshot(s => { if(s.exists) G.game = s.data(); else if(!s.metadata?.fromCache) G.game = null; last = ""; render(); }, e => console.log(e));
    db.collection("teams").onSnapshot(q => { const n = {}; q.docs.forEach(d => { const v = d.data(); n[d.id || v.id] = v; }); G.teams = {...G.teams, ...n};
      if(!q.metadata?.fromCache) teamsLoaded = true; last = ""; render(); }, e => console.log(e));
    if(route().v === "sup") db.collection("screens").onSnapshot(q => { q.docs.forEach(d => { const v = d.data(); G.screens[d.id || v.id] = v; }); paintScreens(); }, e => console.log(e));
  }).catch(() => { clearTimeout(timer); dbState = "off"; last = ""; render(); });
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
