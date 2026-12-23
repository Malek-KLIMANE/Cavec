/* Épreuve « Le bureau piégé » en 3D (Three.js r128), d'après une photo de poste de la Cavec.
   window.Bureau3D.create(onPick) -> {el, mount(slot), setState(found, hint), resize()} */
(function(){
"use strict";
function create(onPick){
  const T = window.THREE;
  const wrap = document.createElement("div");
  wrap.style.cssText = "position:relative;width:100%;height:100%;touch-action:none;user-select:none;-webkit-user-select:none;background:#2a2724";
  const tag = document.createElement("div");
  tag.style.cssText = "position:absolute;z-index:3;pointer-events:none;background:#fff;color:#192643;padding:4px 10px;border-radius:8px;font:600 14px Outfit,Arial,sans-serif;box-shadow:0 4px 14px #0005;display:none;white-space:nowrap";
  wrap.appendChild(tag);

  const renderer = new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, 1.6));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const cv = renderer.domElement; cv.style.cssText = "display:block;width:100%;height:100%;cursor:grab";
  wrap.insertBefore(cv, tag);

  const scene = new T.Scene();
  scene.background = new T.Color(0x2a2724); scene.fog = new T.Fog(0x2a2724, 4, 9);
  const camera = new T.PerspectiveCamera(60, 1, .05, 30);

  const rnd = (a,b) => a + Math.random()*(b-a);
  function ctex(w, h, draw, rep){
    const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    if(rep){ t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t;
  }
  const woodTex = ctex(512,512,(g,w,h)=>{ g.fillStyle="#d9c3a0"; g.fillRect(0,0,w,h);
    for(let i=0;i<140;i++){ g.strokeStyle=`rgba(${150+rnd(-20,20)|0},${115+rnd(-15,15)|0},${75+rnd(-10,10)|0},${rnd(.06,.2)})`; g.lineWidth=rnd(1,4); g.beginPath(); const y=rnd(0,h); g.moveTo(0,y); for(let x=0;x<=w;x+=32) g.lineTo(x,y+Math.sin(x/rnd(40,90))*rnd(1,5)); g.stroke(); } },[2,1]);
  const carpetTex = ctex(256,256,(g,w,h)=>{ g.fillStyle="#8d949c"; g.fillRect(0,0,w,h); for(let i=0;i<9000;i++){ const v=110+rnd(-40,40)|0; g.fillStyle=`rgba(${v},${v+6},${v+16},.5)`; g.fillRect(rnd(0,w),rnd(0,h),1.5,1.5); } },[8,8]);
  const wallTex = ctex(256,256,(g,w,h)=>{ g.fillStyle="#5f5853"; g.fillRect(0,0,w,h); for(let i=0;i<3000;i++){ const v=90+rnd(-14,14)|0; g.fillStyle=`rgba(${v},${v-6},${v-10},.35)`; g.fillRect(rnd(0,w),rnd(0,h),2,2); } },[4,2]);
  function wallpaper(g,w,h){ const gr=g.createRadialGradient(w*.7,h*1.1,10,w*.6,h*.6,w*.9); gr.addColorStop(0,"#0a3d91"); gr.addColorStop(.4,"#1565d8"); gr.addColorStop(.7,"#62a8ff"); gr.addColorStop(1,"#cfe5ff"); g.fillStyle=gr; g.fillRect(0,0,w,h); }
  const texMainL = ctex(1024,600,(g,w,h)=>{ wallpaper(g,w,h); g.fillStyle="#fff"; g.fillRect(w*.06,h*.08,w*.88,h*.8);
    g.fillStyle="#0f6cbd"; g.fillRect(w*.06,h*.08,w*.88,h*.07); g.fillStyle="#fff"; g.font=`${h*.04}px Arial`; g.fillText("Messagerie · Camille MARTIN · session ouverte", w*.08, h*.13);
    g.fillStyle="#eef4fb"; g.fillRect(w*.06,h*.15,w*.14,h*.73);
    for(let i=0;i<7;i++){ g.fillStyle=i===0?"#cfe4fa":"#ececec"; g.fillRect(w*.21,h*(.17+i*.095),w*.27,h*.075); g.fillStyle="#555"; g.font=`${h*.03}px Arial`; g.fillText(["Dossier affilié n° 4521","Virement à valider","RH : congés ZeusX","Lucca : notes de frais","CODIR : ordre du jour","Planning permanences","SharePoint"][i], w*.22, h*(.215+i*.095)); }
    g.fillStyle="#192643"; g.font=`bold ${h*.04}px Arial`; g.fillText("Dossier affilié n° 4521 : M. DURAND", w*.5, h*.22);
    g.fillStyle="#ddd"; for(let i=0;i<9;i++) g.fillRect(w*.5,h*(.27+i*.055),w*.4*(i%3?1:.7),h*.022);
    g.fillStyle="#eef2f7"; g.fillRect(0,h*.93,w,h*.07); });
  const texMainR = ctex(1024,600,(g,w,h)=>{ wallpaper(g,w,h); g.fillStyle="#fff"; g.globalAlpha=.95; g.fillRect(w*.15,h*.15,w*.7,h*.6); g.globalAlpha=1; g.fillStyle="#107c41"; g.fillRect(w*.15,h*.15,w*.7,h*.06); g.strokeStyle="#ddd"; for(let i=0;i<12;i++){ g.beginPath(); g.moveTo(w*.15,h*(.25+i*.04)); g.lineTo(w*.85,h*(.25+i*.04)); g.stroke(); } g.fillStyle="#eef2f7"; g.fillRect(0,h*.93,w,h*.07); });
  const texLaptop = ctex(640,420,(g,w,h)=>{ wallpaper(g,w,h); g.fillStyle="#fff"; g.textAlign="center"; g.font=`600 ${h*.2}px Arial`; g.fillText("11:07",w/2,h*.45); g.font=`${h*.07}px Arial`; g.fillText("jeudi 17 décembre",w/2,h*.58); });
  const texPhone = ctex(200,360,(g,w,h)=>{ g.fillStyle="#9fd8f2"; g.fillRect(0,0,w,h); const cols=["#fff","#ffd2a8","#c9f0e3","#e8d5f5"]; for(let r=0;r<5;r++) for(let c=0;c<3;c++){ g.fillStyle=cols[(r+c)%4]; g.fillRect(22+c*58,40+r*60,40,40); } g.fillStyle="#192643"; g.font="bold 26px Arial"; g.fillText("10:58",62,26); });

  const M = {
    wood:new T.MeshStandardMaterial({map:woodTex,roughness:.75}), woodSide:new T.MeshStandardMaterial({color:0xcbb48f,roughness:.8}),
    bronze:new T.MeshStandardMaterial({color:0x5b4b3e,roughness:.55,metalness:.35}), black:new T.MeshStandardMaterial({color:0x15171b,roughness:.5}),
    plastic:new T.MeshStandardMaterial({color:0x2b2d31,roughness:.6}), grey:new T.MeshStandardMaterial({color:0x5c6068,roughness:.5,metalness:.3}),
    carpet:new T.MeshStandardMaterial({map:carpetTex,roughness:1}), wall:new T.MeshStandardMaterial({map:wallTex,roughness:.95}),
    white:new T.MeshStandardMaterial({color:0xf3f3f1,roughness:.7}), curtain:new T.MeshStandardMaterial({color:0xe6efc4,roughness:.9,emissive:0x3a4020,transparent:true,opacity:.92,side:T.DoubleSide}),
    glass:new T.MeshStandardMaterial({color:0xcfe8ff,roughness:.05,metalness:.1,transparent:true,opacity:.35}), yellow:new T.MeshStandardMaterial({color:0xe0b000,roughness:.3,metalness:.7}),
    fabric:new T.MeshStandardMaterial({color:0xb8ab98,roughness:1}), postit:new T.MeshStandardMaterial({color:0xfff265,roughness:.9})
  };
  const box=(w,h,d,m,x,y,z,p)=>{ const o=new T.Mesh(new T.BoxGeometry(w,h,d),m); o.position.set(x,y,z); o.castShadow=o.receiveShadow=true; (p||scene).add(o); return o; };
  const cyl=(a,b,h,m,x,y,z,p,s)=>{ const o=new T.Mesh(new T.CylinderGeometry(a,b,h,s||24),m); o.position.set(x,y,z); o.castShadow=o.receiveShadow=true; (p||scene).add(o); return o; };
  const smat = t => new T.MeshBasicMaterial({map:t, toneMapped:false});
  function note(w,h,lines,col){ return ctex(w,h,(g,W,H)=>{ g.fillStyle=col||"#FFF265"; g.fillRect(0,0,W,H); g.fillStyle="#192643"; lines.forEach((l,i)=>{ g.font=l[1]; g.fillText(l[0],12,l[2]); }); }); }

  /* pièce */
  const floor=new T.Mesh(new T.PlaneGeometry(12,12),M.carpet); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
  const wL=new T.Mesh(new T.PlaneGeometry(6,3),M.wall); wL.position.set(-1.3,1.5,-.5); wL.rotation.y=Math.PI/2; scene.add(wL);
  const wB=new T.Mesh(new T.PlaneGeometry(6,3),M.wall); wB.position.set(0,1.5,-1.6); scene.add(wB);
  const win=new T.Mesh(new T.PlaneGeometry(2.6,2.6),new T.MeshBasicMaterial({color:0xf4f8ff})); win.position.set(1.9,1.4,-.6); win.rotation.y=-Math.PI/2; scene.add(win);
  for(let i=0;i<6;i++){ const c=new T.Mesh(new T.PlaneGeometry(.4,2.5),M.curtain); c.position.set(1.85,1.35,-1.6+i*.38); c.rotation.y=-Math.PI/2+(i%2?.25:-.25); scene.add(c); }
  box(.5,.04,2.2,M.woodSide,-1.05,1.72,-.4); box(.04,1.0,2.2,M.woodSide,-1.28,1.22,-.4);
  box(.5,.74,1.0,M.woodSide,-1.05,.37,-1.0); box(.55,.03,1.05,M.wood,-1.05,.755,-1.0);
  box(2.2,.55,.05,M.plastic,0,1.02,-.62); box(2.0,.03,.8,M.wood,0,.74,-1.1);
  [-.45,.45].forEach(x=>{ box(.62,.38,.04,M.black,x,1.28,-.95); cyl(.02,.02,.25,M.grey,x,1.0,-.98); });
  box(1.8,.035,.85,M.wood,0,.74,0);
  [[-.86,.38],[.86,.38],[-.86,-.38],[.86,-.38]].forEach(([x,z])=>box(.04,.72,.04,M.bronze,x,.36,z));
  box(1.76,.04,.04,M.bronze,0,.7,.4);

  const INTER = [], MARK = {};
  function inter(obj, id, mark){ obj.traverse(o=>{ if(o.isMesh){ o.userData.int=id; INTER.push(o); } }); if(mark) MARK[id]=new T.Vector3(...mark); return obj; }

  /* écrans : session ouverte à gauche, post-it sur celui de droite */
  const monL=new T.Group(); monL.position.set(-.33,1.05,-.28); monL.rotation.y=.08; scene.add(monL);
  box(.64,.39,.03,M.black,0,0,0,monL); const sL=new T.Mesh(new T.PlaneGeometry(.61,.355),smat(texMainL)); sL.position.z=.017; monL.add(sL);
  box(.04,.22,.03,M.grey,0,-.27,-.03,monL); box(.22,.012,.16,M.grey,0,-.305,-.02,monL);
  inter(monL,"session",[-.33,1.3,-.25]);
  const monR=new T.Group(); monR.position.set(.38,1.05,-.28); monR.rotation.y=-.08; scene.add(monR);
  box(.64,.39,.03,M.black,0,0,0,monR); const sR=new T.Mesh(new T.PlaneGeometry(.61,.355),smat(texMainR)); sR.position.z=.017; monR.add(sR);
  box(.04,.22,.03,M.grey,0,-.27,-.03,monR); box(.22,.012,.16,M.grey,0,-.305,-.02,monR);
  inter(monR,"ecran","");
  const pi=new T.Mesh(new T.PlaneGeometry(.085,.08),new T.MeshStandardMaterial({map:note(200,190,[["MDP :","34px Arial",60],["Soleil75!","bold 40px Arial",130]]),roughness:.9})); pi.position.set(.6,1.17,-.228); pi.rotation.set(0,-.08,.12); scene.add(pi);
  inter(pi,"postit",[.6,1.27,-.22]);

  /* portable verrouillé (leurre : bon réflexe) */
  const lap=new T.Group(); lap.position.set(-.45,.76,.1); lap.rotation.y=.3; scene.add(lap);
  box(.33,.018,.23,M.grey,0,0,0,lap); const lt=new T.Group(); lt.position.set(0,.01,-.11); lt.rotation.x=-.28; lap.add(lt);
  box(.33,.22,.012,M.grey,0,.11,0,lt); const ls=new T.Mesh(new T.PlaneGeometry(.31,.2),smat(texLaptop)); ls.position.set(0,.11,.007); lt.add(ls);
  box(.29,.004,.1,M.plastic,0,.011,-.02,lap);
  inter(lap,"portable","");

  /* clavier, souris */
  const kb=box(.44,.015,.13,M.plastic,.05,.765,.14);
  for(let r=0;r<5;r++) for(let c=0;c<18;c++) box(.019,.006,.019,M.black,-.11+c*.0215,.776,.09+r*.022);
  inter(kb,"clavier","");
  const ms=new T.Mesh(new T.SphereGeometry(.05,20,14),M.black); ms.scale.set(.7,.35,1.05); ms.position.set(.42,.77,.14); ms.castShadow=true; scene.add(ms); inter(ms,"souris","");

  /* station d'accueil avec clé USB inconnue */
  box(.2,.035,.07,M.black,0,.775,-.09);
  const usb=new T.Group(); usb.position.set(.125,.78,-.09); scene.add(usb);
  box(.05,.014,.02,new T.MeshStandardMaterial({color:0x2FA8E1,roughness:.4}),.025,0,0,usb); box(.014,.01,.016,M.grey,-.005,0,0,usb);
  inter(usb,"usb",[.15,.88,-.09]);

  /* téléphone avec post-it du code de messagerie */
  const ph=new T.Group(); ph.position.set(-.8,.76,-.2); ph.rotation.y=.45; scene.add(ph);
  box(.24,.05,.2,M.plastic,0,.02,0,ph); box(.06,.05,.21,M.black,-.08,.06,0,ph);
  box(.09,.004,.04,new T.MeshBasicMaterial({color:0xb8c7a8}),.04,.047,-.05,ph);
  for(let r=0;r<4;r++) for(let c=0;c<3;c++) box(.018,.008,.014,M.grey,.01+c*.025,.048,r*.022,ph);
  const pn=new T.Mesh(new T.PlaneGeometry(.08,.05),new T.MeshStandardMaterial({map:note(220,140,[["Messagerie","26px Arial",40],["code : 2520","bold 34px Arial",100]]),roughness:.9})); pn.rotation.x=-Math.PI/2; pn.rotation.z=.2; pn.position.set(.07,.053,.075); ph.add(pn);
  inter(ph,"tel",[-.8,.9,-.2]);

  /* classeur des paiements */
  const bt=ctex(512,400,(g,w,h)=>{ g.fillStyle="#f7f7f7"; g.fillRect(0,0,w,h); g.fillStyle="#192643"; g.font="48px Georgia"; g.fillText("Cavec",30,70); g.font="bold 34px Arial"; g.fillText("PAIEMENTS DU MOIS",30,170); g.font="26px Arial"; g.fillText("Agence comptable",30,350); g.save(); g.translate(300,200); g.rotate(-.06); g.fillStyle="#FFF265"; g.fillRect(0,0,170,90); g.fillStyle="#E00061"; g.font="bold 34px Arial"; g.fillText("URGENT",18,58); g.restore(); });
  const bd=new T.Group(); bd.position.set(.78,.775,-.05); bd.rotation.y=-.35; scene.add(bd);
  box(.3,.045,.34,new T.MeshStandardMaterial({color:0x7e2335,roughness:.6}),0,0,0,bd);
  const bc=new T.Mesh(new T.PlaneGeometry(.27,.31),new T.MeshStandardMaterial({map:bt,roughness:.7})); bc.rotation.x=-Math.PI/2; bc.position.y=.024; bd.add(bc);
  inter(bd,"classeur",[.78,.9,-.05]);

  /* badge et smartphone déverrouillé */
  const bg=new T.Group(); bg.position.set(.55,.76,.26); bg.rotation.y=-.3; scene.add(bg);
  const bgt=ctex(256,170,(g,w,h)=>{ g.fillStyle="#fff"; g.fillRect(0,0,w,h); g.fillStyle="#192643"; g.fillRect(0,0,w,40); g.fillStyle="#fff"; g.font="28px Georgia"; g.fillText("Cavec",14,30); g.fillStyle="#c9d3e6"; g.fillRect(14,56,70,90); g.fillStyle="#192643"; g.font="bold 24px Arial"; g.fillText("C. MARTIN",96,90); g.font="20px Arial"; g.fillText("BADGE",96,124); });
  box(.086,.004,.056,M.white,0,0,0,bg); const bgf=new T.Mesh(new T.PlaneGeometry(.084,.054),new T.MeshStandardMaterial({map:bgt})); bgf.rotation.x=-Math.PI/2; bgf.position.y=.003; bg.add(bgf);
  const lan=new T.Mesh(new T.TorusGeometry(.06,.005,6,24,Math.PI*1.4),new T.MeshStandardMaterial({color:0x2FA8E1})); lan.rotation.x=-Math.PI/2; lan.position.set(0,.003,-.07); bg.add(lan);
  inter(bg,"badge",[.55,.86,.26]);
  const sp=new T.Group(); sp.position.set(-.18,.765,.3); sp.rotation.y=.4; scene.add(sp);
  box(.075,.008,.15,M.black,0,0,0,sp); const sps=new T.Mesh(new T.PlaneGeometry(.068,.138),smat(texPhone)); sps.rotation.x=-Math.PI/2; sps.position.y=.0045; sp.add(sps);
  inter(sp,"smart",[-.18,.87,.3]);

  /* lampe, bouteille, calendrier */
  cyl(.07,.08,.02,M.white,-.95,.77,-.62); cyl(.012,.012,.3,M.white,-.95,.92,-.62);
  const shade=cyl(.07,.16,.2,new T.MeshStandardMaterial({color:0xfafafa,emissive:0xfff1cf,emissiveIntensity:.6,side:T.DoubleSide}),-.95,1.12,-.62); inter(shade,"lampe","");
  cyl(.035,.035,.26,M.glass,-.72,.89,-.5);
  const ct=ctex(400,520,(g,w,h)=>{ g.fillStyle="#fff"; g.fillRect(0,0,w,h); g.fillStyle="#3b5aa5"; g.fillRect(0,0,w,60); g.fillStyle="#fff"; g.font="bold 36px Arial"; g.fillText("2026",150,44); g.strokeStyle="#c7d1e6"; g.lineWidth=2; for(let i=0;i<7;i++){ g.beginPath(); g.moveTo(20,90+i*40); g.lineTo(380,90+i*40); g.stroke(); } for(let j=0;j<7;j++){ g.beginPath(); g.moveTo(20+j*60,90); g.lineTo(20+j*60,330); g.stroke(); } g.fillStyle="#E00061"; g.font="bold 30px Arial"; g.fillText("session : cmartin",24,400); g.fillText("mdp : Cavec2026!",24,446); });
  const cal=new T.Mesh(new T.PlaneGeometry(.34,.44),new T.MeshStandardMaterial({map:ct,roughness:.8})); cal.position.set(-1.27,1.32,-.35); cal.rotation.y=Math.PI/2; scene.add(cal);
  inter(cal,"cal",[-1.2,1.6,-.35]);

  /* caisson avec la clé sur la serrure */
  const cs=new T.Group(); cs.position.set(-.98,.3,.05); scene.add(cs);
  box(.42,.6,.55,M.woodSide,0,0,0,cs); [.19,0,-.19].forEach(y=>box(.4,.17,.02,M.woodSide,0,y,.28,cs));
  const key=new T.Group(); key.position.set(.12,.24,.3); cs.add(key);
  cyl(.012,.012,.01,M.grey,0,0,0,key).rotation.x=Math.PI/2; box(.05,.016,.006,M.yellow,.03,0,.01,key); cyl(.014,.014,.006,M.yellow,.06,0,.01,key).rotation.x=Math.PI/2;
  inter(cs,"caisson",[-.86,.66,.36]);

  /* corbeille avec un RIB jeté entier */
  const bn=new T.Group(); bn.position.set(-.5,.17,.12); scene.add(bn);
  const bnm=new T.Mesh(new T.CylinderGeometry(.13,.11,.34,24,1,true),new T.MeshStandardMaterial({color:0x111214,roughness:.6,side:T.DoubleSide})); bnm.castShadow=true; bn.add(bnm);
  cyl(.11,.11,.005,M.black,0,-.17,0,bn);
  const rt=ctex(240,320,(g,w,h)=>{ g.fillStyle="#fff"; g.fillRect(0,0,w,h); g.fillStyle="#192643"; g.font="bold 26px Arial"; g.fillText("RIB affilié",16,40); g.font="20px Arial"; g.fillText("J.-P. DURAND",16,80); g.fillText("IBAN FR76 1820",16,116); g.fillText("6000 •••• 412",16,146); });
  const pp=new T.Mesh(new T.PlaneGeometry(.12,.16),new T.MeshStandardMaterial({map:rt,side:T.DoubleSide})); pp.position.set(.02,.17,0); pp.rotation.set(-.7,.3,.2); bn.add(pp);
  inter(bn,"corb",[-.5,.5,.12]);

  /* chaise */
  const ch=new T.Group(); ch.position.set(0,0,.62); scene.add(ch);
  box(.5,.06,.48,M.fabric,0,.48,0,ch); box(.48,.5,.07,M.fabric,0,.82,.24,ch); cyl(.03,.03,.4,M.bronze,0,.25,0,ch);

  /* lumières */
  scene.add(new T.HemisphereLight(0xfff7ee,0x3a3530,.55));
  const sun=new T.DirectionalLight(0xfff5e6,1.05); sun.position.set(3,3.2,.8); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-2,right:2,top:2,bottom:-2}); sun.shadow.bias=-.0005; scene.add(sun);
  const lampL=new T.PointLight(0xffe2b0,.6,3); lampL.position.set(-.95,1.05,-.6); scene.add(lampL);
  const ceil=new T.PointLight(0xffffff,.5,6); ceil.position.set(0,2.6,.6); scene.add(ceil);

  /* repères : trouvé (bleu) et indice (rouge clignotant) */
  const dotTex=ctex(128,128,(g)=>{ g.fillStyle="#2FA8E1"; g.beginPath(); g.arc(64,64,58,0,7); g.fill(); g.strokeStyle="#fff"; g.lineWidth=14; g.lineCap="round"; g.beginPath(); g.moveTo(36,66); g.lineTo(56,86); g.lineTo(94,44); g.stroke(); });
  const ringTex=ctex(128,128,(g)=>{ g.strokeStyle="#E00061"; g.lineWidth=14; g.beginPath(); g.arc(64,64,52,0,7); g.stroke(); });
  const sprites={}; let hintSprite=null;
  function setState(found, hint){
    for(const id in MARK){
      const on=found.includes(id);
      if(on && !sprites[id]){ const s=new T.Sprite(new T.SpriteMaterial({map:dotTex,depthTest:false,toneMapped:false})); s.scale.set(.07,.07,1); s.position.copy(MARK[id]); s.renderOrder=10; scene.add(s); sprites[id]=s; }
      if(!on && sprites[id]){ scene.remove(sprites[id]); delete sprites[id]; }
    }
    if(hintSprite){ scene.remove(hintSprite); hintSprite=null; }
    if(hint && MARK[hint] && !found.includes(hint)){ hintSprite=new T.Sprite(new T.SpriteMaterial({map:ringTex,depthTest:false,toneMapped:false,transparent:true})); hintSprite.scale.set(.16,.16,1); hintSprite.position.copy(MARK[hint]); hintSprite.renderOrder=11; scene.add(hintSprite); }
  }

  /* caméra et contrôles */
  const BASE=new T.Vector3(0,1.3,.98); let yaw=0, pitch=-.36, fov=60;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function setFov(v){ fov=clamp(v,28,70); resize(); }
  const ray=new T.Raycaster(), ndc=new T.Vector2();
  function pick(x,y){ const r=cv.getBoundingClientRect(); ndc.set(((x-r.left)/r.width)*2-1,-((y-r.top)/r.height)*2+1); ray.setFromCamera(ndc,camera);
    const h=ray.intersectObjects(INTER,false); return h.length ? h[0].object.userData.int : null; }
  const ptrs=new Map(); let drag=null, p0=0, f0=fov;
  cv.addEventListener("pointerdown",e=>{ cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(ptrs.size===1) drag={sx:e.clientX,sy:e.clientY,yaw,pitch,moved:false};
    if(ptrs.size===2){ const [a,b]=[...ptrs.values()]; p0=Math.hypot(a.x-b.x,a.y-b.y); f0=fov; drag=null; } });
  cv.addEventListener("pointermove",e=>{
    if(ptrs.has(e.pointerId)) ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(ptrs.size===2){ const [a,b]=[...ptrs.values()]; if(p0) setFov(f0*p0/Math.hypot(a.x-b.x,a.y-b.y)); return; }
    if(drag){ const dx=e.clientX-drag.sx, dy=e.clientY-drag.sy; if(Math.hypot(dx,dy)>6) drag.moved=true;
      if(drag.moved){ yaw=clamp(drag.yaw-dx*.005,-1.25,1.25); pitch=clamp(drag.pitch+dy*.004,-.95,.45); tag.style.display="none"; cv.style.cursor="grabbing"; } return; }
    if(e.pointerType==="mouse"){ const id=pick(e.clientX,e.clientY); if(id){ const r=wrap.getBoundingClientRect(); tag.textContent="Examiner"; tag.style.left=(e.clientX-r.left+14)+"px"; tag.style.top=(e.clientY-r.top+14)+"px"; tag.style.display="block"; cv.style.cursor="pointer"; } else { tag.style.display="none"; cv.style.cursor="grab"; } }
  });
  cv.addEventListener("pointerup",e=>{ const tap=drag && !drag.moved && ptrs.size===1; ptrs.delete(e.pointerId); if(ptrs.size<2) p0=0; cv.style.cursor="grab";
    if(tap){ const id=pick(e.clientX,e.clientY); if(id) onPick(id); } if(!ptrs.size) drag=null; });
  cv.addEventListener("pointercancel",e=>{ ptrs.delete(e.pointerId); drag=null; });
  cv.addEventListener("wheel",e=>{ e.preventDefault(); setFov(fov+e.deltaY*.03); },{passive:false});
  cv.tabIndex=0; cv.setAttribute("aria-label","Bureau en 3D : flèches pour regarder autour de vous");
  cv.addEventListener("keydown",e=>{ const k={ArrowLeft:[-.08,0],ArrowRight:[.08,0],ArrowUp:[0,.06],ArrowDown:[0,-.06]}[e.key]; if(k){ e.preventDefault(); yaw=clamp(yaw+k[0],-1.25,1.25); pitch=clamp(pitch+k[1],-.95,.45); } });

  function resize(){ const w=wrap.clientWidth||800, h=wrap.clientHeight||500; renderer.setSize(w,h,false); camera.aspect=w/h; camera.fov=w<700?Math.max(fov,68):fov; camera.updateProjectionMatrix(); }
  const ro=new ResizeObserver(resize); ro.observe(wrap);
  function loop(t){
    requestAnimationFrame(loop);
    if(!wrap.isConnected) return;
    const d=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
    camera.position.copy(BASE); camera.lookAt(BASE.clone().add(d));
    if(hintSprite) hintSprite.material.opacity=.35+.65*Math.abs(Math.sin(t/300));
    renderer.render(scene,camera);
  }
  requestAnimationFrame(loop);
  return { el:wrap, mount(slot){ if(wrap.parentNode!==slot){ slot.innerHTML=""; slot.appendChild(wrap); resize(); } }, setState, resize };
}
window.Bureau3D = { create };
})();
