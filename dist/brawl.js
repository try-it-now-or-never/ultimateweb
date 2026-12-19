/* ============================================================
   ultimateweb — brawl.js
   Top-down multiplayer shooter inspirovaný Brawl Stars.
   10 originálních postav, módy Sólo Showdown a Brawl Ball.
   Čistý JS + canvas, bez knihoven, běží staticky v prohlížeči.
   ============================================================ */
'use strict';

(function () {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const store = {
    get(key, fallback = null) { try { const v = localStorage.getItem(key); return v === null ? fallback : v; } catch (_) { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch (_) {} }
  };

  const UG = window.UltimateGames;
  if (!UG || typeof UG.register !== 'function') return;

  const W = 720, H = 720;
  const SAVE_KEY = 'uw.brawl.char';

  /* ---------- Postavy ---------- */
  const CHARS = [
    { id:'rex', name:'Rex', role:'Střelec', color:'#4f8cff', hp:3200, speed:150, range:620, reload:0.9, dmg:420, projSpeed:900, shots:1, spread:0, radius:12, super:'shotgun', desc:'Vyvážený střelec na střední vzdálenost.' },
    { id:'buldozer', name:'Buldozer', role:'Tank', color:'#e07a3f', hp:5600, speed:120, range:260, reload:0.7, dmg:520, projSpeed:700, shots:1, spread:0, radius:16, super:'charge', desc:'Pomalý tank s velkým zdravím a útokem zblízka.' },
    { id:'vezka', name:'Věžka', role:'Házeč', color:'#7bd389', hp:2600, speed:145, range:520, reload:1.1, dmg:620, projSpeed:520, shots:1, spread:0, radius:13, thrower:true, super:'biglob', desc:'Hází přes zdi, útok dopadá s výbuchem.' },
    { id:'dalekohled', name:'Dalekohled', role:'Ostřelovač', color:'#9b6cff', hp:2400, speed:140, range:900, reload:1.6, dmg:1100, projSpeed:1400, shots:1, spread:0, radius:11, super:'pierce', desc:'Dlouhý dostřel, pomalé dobíjení, vysoké poškození.' },
    { id:'sestra', name:'Sestra', role:'Léčitel', color:'#ff7eb6', hp:3000, speed:150, range:560, reload:1.0, dmg:360, projSpeed:850, shots:2, spread:0.12, radius:12, heal:true, super:'healstation', desc:'Střílí léčivé projektily, které léčí spojence.' },
    { id:'rychlik', name:'Rychlík', role:'Útočník', color:'#ffd166', hp:2800, speed:190, range:320, reload:0.6, dmg:480, projSpeed:950, shots:1, spread:0, radius:12, super:'dash', desc:'Rychlý bojovník na krátkou vzdálenost.' },
    { id:'minometcik', name:'Minometčík', role:'Artilerie', color:'#8a9ba8', hp:2500, speed:135, range:700, reload:1.3, dmg:720, projSpeed:480, shots:1, spread:0, radius:13, thrower:true, explosive:true, super:'barrage', desc:'Vrhá výbušné projektily na dálku.' },
    { id:'stitonos', name:'Štítonoš', role:'Tank', color:'#4dd0e1', hp:5200, speed:125, range:300, reload:0.8, dmg:440, projSpeed:720, shots:1, spread:0, radius:16, super:'shield', desc:'Tank se štítem, který blokuje střely.' },
    { id:'jedovatka', name:'Jedovatka', role:'Házeč', color:'#b39ddb', hp:2700, speed:145, range:500, reload:1.0, dmg:300, projSpeed:560, shots:1, spread:0, radius:12, thrower:true, poison:true, super:'poisoncloud', desc:'Zasahuje jedem, způsobuje trvalé poškození.' },
    { id:'bumerang', name:'Bumerang', role:'Střelec', color:'#ff8a65', hp:3100, speed:155, range:560, reload:0.95, dmg:500, projSpeed:820, shots:1, spread:0, radius:12, boomerang:true, super:'spin', desc:'Projektil se vrací a zasáhne dvakrát.' }
  ];

  function charById(id) { return CHARS.find(c => c.id === id) || CHARS[0]; }

  /* ---------- Mapy ---------- */
  function makeMap(mode) {
    const walls = [];
    const bushes = [];
    const boxes = [];
    // boundary
    const t = 24;
    walls.push({x:0,y:0,w:W,h:t},{x:0,y:H-t,w:W,h:t},{x:0,y:0,w:t,h:H},{x:W-t,y:0,w:t,h:H});
    // inner walls
    const inner = [
      {x:180,y:180,w:120,h:24},{x:420,y:180,w:120,h:24},
      {x:180,y:516,w:120,h:24},{x:420,y:516,w:120,h:24},
      {x:120,y:348,w:160,h:24},{x:440,y:348,w:160,h:24},
    ];
    for (const w of inner) walls.push({...w});
    // bushes
    const bushSpots = [
      {x:90,y:90,r:46},{x:630,y:90,r:46},{x:90,y:630,r:46},{x:630,y:630,r:46},
      {x:260,y:260,r:40},{x:460,y:260,r:40},{x:260,y:460,r:40},{x:460,y:460,r:40},
      {x:360,y:120,r:34},{x:360,y:600,r:34}
    ];
    for (const b of bushSpots) bushes.push({...b});
    // boxes
    const boxSpots = [
      {x:230,y:230},{x:490,y:230},{x:230,y:490},{x:490,y:490},
      {x:360,y:360},{x:150,y:360},{x:570,y:360}
    ];
    for (const b of boxSpots) boxes.push({x:b.x,y:b.y,w:40,h:40,hp:3,alive:true});
    if (mode === 'bb') {
      // goals left/right open (remove side walls middle)
      // add goal markers handled in render
    }
    return {walls,bushes,boxes};
  }

  /* ---------- Hra ---------- */
  const brawl = (function () {
    const mod = {
      built:false, running:false, raf:null, lastTs:0,
      canvas:null, ctx:null,
      mode:'sd', // 'sd' or 'bb'
      charId:'rex',
      map:null,
      players:[], projectiles:[], particles:[], pickups:[],
      ball:null, // brawl ball
      score:{a:0,b:0},
      aliveCount:0,
      time:0, matchTime:0,
      poison:{cx:W/2,cy:H/2,r:Math.hypot(W,H)/2+50, targetR:80, shrinking:false, startAt:20},
      over:false, started:false,
      // input
      keys:{},
      mouse:{x:W/2,y:H/2,down:false},
      joy:{active:false,id:null,x:0,y:0,vx:0,vy:0},
      aimJoy:{active:false,id:null,vx:0,vy:0},
      touchShoot:false,
      // ui
      selectedChar:'rex',
      respawnQueue:[],
      boundKey:null, boundMove:null, boundDown:null, boundUp:null, boundClick:null, boundCtx:null,
    };

    function dist(a,b){const dx=a.x-b.x,dy=a.y-b.y;return Math.hypot(dx,dy);}

    function circleRect(cx,cy,r,rect){
      const nx=Math.max(rect.x,Math.min(cx,rect.x+rect.w));
      const ny=Math.max(rect.y,Math.min(cy,rect.y+rect.h));
      const dx=cx-nx,dy=cy-ny;
      return (dx*dx+dy*dy) < r*r;
    }

    function avoidWalls(p, mx, my) {
      if (mx === 0 && my === 0) return [mx, my];
      const step = 20;
      const base = Math.atan2(my, mx);
      const offs = [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.4, -2.4, Math.PI];
      for (const off of offs) {
        const a = base + off;
        const nx = p.x + Math.cos(a) * step;
        const ny = p.y + Math.sin(a) * step;
        let ok = true;
        for (const w of mod.map.walls) {
          if (circleRect(nx, ny, p.radius || 12, w)) { ok = false; break; }
        }
        if (ok && nx >= (p.radius||12) && nx <= W - (p.radius||12) && ny >= (p.radius||12) && ny <= H - (p.radius||12)) {
          return [Math.cos(a), Math.sin(a)];
        }
      }
      return [mx, my];
    }
    function moveEntity(e,dx,dy,map,wallsBlock){
      if(!isFinite(dx)||!isFinite(dy)) return;
      const r=e.radius||12;
      // x
      let nx=e.x+dx;
      let blocked=false;
      for(const w of map.walls){
        if(circleRect(nx,e.y,r,w)){blocked=true;break;}
      }
      if(!blocked) e.x=nx;
      // y
      let ny=e.y+dy;
      blocked=false;
      for(const w of map.walls){
        if(circleRect(e.x,ny,r,w)){blocked=true;break;}
      }
      if(!blocked) e.y=ny;
      // clamp
      e.x=Math.max(r,Math.min(W-r,e.x));
      e.y=Math.max(r,Math.min(H-r,e.y));
    }

    function inBush(p,map){
      for(const b of map.bushes){
        if(Math.hypot(p.x-b.x,p.y-b.y) < b.r-4) return true;
      }
      return false;
    }

    function spawnPlayer(charId, x, y, team, isHuman){
      const c = charById(charId);
      return {
        id: Math.random().toString(36).slice(2),
        charId, team, isHuman,
        x,y, vx:0, vy:0, radius:c.radius,
        hp:c.hp, maxHp:c.hp, speed:c.speed,
        aim:0, ammo:3, reloadTimer:0, superCharge:0, superReady:false,
        alive:true, respawnTimer:0, firedRecently:0, hidden:false,
        kills:0, carryBall:false,
        char:c
      };
    }

    function initMatch(){
      mod.map = makeMap(mod.mode);
      mod.projectiles=[]; mod.particles=[]; mod.pickups=[];
      mod.score={a:0,b:0}; mod.time=0; mod.matchTime=0; mod.over=false;
      mod.poison={cx:W/2,cy:H/2,r:Math.hypot(W,H)/1.5, targetR:90, shrinking:false, startAt:20, dmgTimer:0};
      // players
      const players=[];
      // human
      const hx = mod.mode==='bb' ? 120 : 100+Math.random()*100;
      const hy = mod.mode==='bb' ? H/2 : 100+Math.random()*100;
      players.push(spawnPlayer(mod.charId, hx, hy, 0, true));
      // bots
      const botChars = CHARS.map(c=>c.id);
      const nBots = mod.mode==='sd' ? 9 : 5;
      for(let i=0;i<nBots;i++){
        const cid = botChars[Math.floor(Math.random()*botChars.length)];
        let x,y,team;
        if(mod.mode==='sd'){
          // spread
          do { x=60+Math.random()*(W-120); y=60+Math.random()*(H-120);} while (false);
          team = 1; // FFA but team 1 for all bots (enemies)
        } else {
          // 2 teammates on team0, 3 on team1
          if(i<2){ team=0; x=120+Math.random()*60; y=H/2-80+i*160; }
          else { team=1; x=W-180+Math.random()*60; y=H/2-120+(i-2)*120; }
        }
        const p=spawnPlayer(cid,x,y,team,false);
        if(mod.mode==='sd') p.team=2+i; // unique team for FFA targeting (all enemies to human)
        players.push(p);
      }
      // In SD, treat all bots as enemies (team != 0)
      if(mod.mode==='sd'){ for(const p of players) if(!p.isHuman) p.team=1; }
      mod.players=players;
      mod.ball = mod.mode==='bb' ? {x:W/2,y:H/2,vx:0,vy:0,carrier:null,radius:14} : null;
      mod.started=true;
      mod.updateHud();
    }

    function updateHud(){
      const el=$('#brawl-mode'); if(el) el.textContent = mod.mode==='sd'?'Showdown':'Brawl Ball';
      const alive=mod.players.filter(p=>p.alive).length;
      const ae=$('#brawl-alive'); if(ae) ae.textContent = mod.mode==='sd' ? String(alive) : `${mod.players.filter(p=>p.team===0&&p.alive).length} vs ${mod.players.filter(p=>p.team===1&&p.alive).length}`;
      const se=$('#brawl-score'); if(se) se.textContent = mod.mode==='bb' ? `${mod.score.a} : ${mod.score.b}` : `${mod.players.find(p=>p.isHuman)?.kills||0} k`;
    }

    function shoot(p){
      if(!p.alive) return;
      const c=p.char;
      if(p.ammo<=0) return;
      p.ammo-=1;
      p.reloadTimer=c.reload;
      p.firedRecently=0.6;
      // charge? no
      const baseAngle=p.aim;
      const n=c.shots||1;
      for(let i=0;i<n;i++){
        const ang=baseAngle + (i-(n-1)/2)* (c.spread||0);
        const proj={
          x:p.x+Math.cos(ang)*(p.radius+6),
          y:p.y+Math.sin(ang)*(p.radius+6),
          vx:Math.cos(ang)*c.projSpeed,
          vy:Math.sin(ang)*c.projSpeed,
          r:6, dmg:c.dmg, owner:p.id, team:p.team,
          life: c.range/c.projSpeed,
          maxLife:c.range/c.projSpeed,
          thrower:!!c.thrower, explosive:!!c.explosive, heal:!!c.heal, poison:!!c.poison,
          boomerang:!!c.boomerang, pierce:false,
          returning:false, hitSet:new Set()
        };
        if(c.id==='dalekohled') proj.pierce=true;
        mod.projectiles.push(proj);
      }
      // super charge
      p.superCharge=Math.min(1,p.superCharge+0.08);
      if(p.superCharge>=1) p.superReady=true;
    }

    function activateSuper(p){
      if(!p.alive || !p.superReady) return;
      p.superReady=false; p.superCharge=0;
      const c=p.char;
      const ang=p.aim;
      if(c.super==='shotgun'){
        for(let i=-3;i<=3;i++){
          const a=ang+i*0.18;
          mod.projectiles.push({x:p.x,y:p.y,vx:Math.cos(a)*1100,vy:Math.sin(a)*1100,r:6,dmg:300,owner:p.id,team:p.team,life:0.5,maxLife:0.5,thrower:false,explosive:false,heal:false,poison:false,boomerang:false,pierce:false,returning:false,hitSet:new Set()});
        }
      } else if(c.super==='charge' || c.super==='dash'){
        // dash forward
        const dashDist = c.super==='charge'?180:220;
        const nx=p.x+Math.cos(ang)*dashDist, ny=p.y+Math.sin(ang)*dashDist;
        // damage enemies along path
        for(const q of mod.players){
          if(!q.alive||q.team===p.team) continue;
          if(dist(q,{x:(p.x+nx)/2,y:(p.y+ny)/2}) < 60) { q.hp-= (c.super==='charge'?900:600); if(q.hp<=0) kill(q,p); }
        }
        p.x=Math.max(p.radius,Math.min(W-p.radius,nx));
        p.y=Math.max(p.radius,Math.min(H-p.radius,ny));
      } else if(c.super==='biglob' || c.super==='barrage'){
        const n = c.super==='barrage'?5:1;
        for(let i=0;i<n;i++){
          setTimeout(()=>{},0);
        }
        // single big lobbed explosive
        mod.projectiles.push({x:p.x,y:p.y,vx:Math.cos(ang)*400,vy:Math.sin(ang)*400,r:10,dmg:1400,owner:p.id,team:p.team,life:1.2,maxLife:1.2,thrower:true,explosive:true,heal:false,poison:false,boomerang:false,pierce:false,returning:false,hitSet:new Set(),big:true});
        if(c.super==='barrage'){
          for(let i=-2;i<=2;i++){
            const a=ang+i*0.25;
            mod.projectiles.push({x:p.x,y:p.y,vx:Math.cos(a)*380,vy:Math.sin(a)*380,r:9,dmg:500,owner:p.id,team:p.team,life:1.1,maxLife:1.1,thrower:true,explosive:true,heal:false,poison:false,boomerang:false,pierce:false,returning:false,hitSet:new Set()});
          }
        }
      } else if(c.super==='pierce'){
        mod.projectiles.push({x:p.x,y:p.y,vx:Math.cos(ang)*1600,vy:Math.sin(ang)*1600,r:7,dmg:1600,owner:p.id,team:p.team,life:1.2,maxLife:1.2,thrower:false,explosive:false,heal:false,poison:false,boomerang:false,pierce:true,returning:false,hitSet:new Set()});
      } else if(c.super==='healstation'){
        // heal self and nearby allies
        for(const q of mod.players){
          if(!q.alive||q.team!==p.team) continue;
          if(dist(q,p)<180){ q.hp=Math.min(q.maxHp,q.hp+1200); }
        }
        mod.particles.push({type:'heal',x:p.x,y:p.y,r:180,life:0.6,maxLife:0.6});
      } else if(c.super==='shield'){
        p.shield=3; p.shieldTimer=4;
        mod.particles.push({type:'shield',x:p.x,y:p.y,life:0.5,maxLife:0.5,owner:p.id});
      } else if(c.super==='poisoncloud'){
        mod.particles.push({type:'poisoncloud',x:p.x+Math.cos(ang)*200,y:p.y+Math.sin(ang)*200,r:90,life:4,maxLife:4,team:p.team,owner:p.id,dmg:80});
      } else if(c.super==='spin'){
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4;
          mod.projectiles.push({x:p.x,y:p.y,vx:Math.cos(a)*700,vy:Math.sin(a)*700,r:8,dmg:400,owner:p.id,team:p.team,life:0.7,maxLife:0.7,thrower:false,explosive:false,heal:false,poison:false,boomerang:true,returning:false,pierce:false,hitSet:new Set()});
        }
      }
    }

    function kill(victim, killer){
      if(!victim.alive) return;
      victim.alive=false;
      if(killer){ killer.kills=(killer.kills||0)+1; killer.superCharge=Math.min(1,killer.superCharge+0.25); if(killer.superCharge>=1) killer.superReady=true; }
      mod.particles.push({type:'death',x:victim.x,y:victim.y,life:0.6,maxLife:0.6,color:victim.char.color});
      if(mod.mode==='bb'){
        victim.respawnTimer=3;
        if(victim.carryBall){ victim.carryBall=false; mod.ball.x=victim.x; mod.ball.y=victim.y; mod.ball.vx=0; mod.ball.vy=0; mod.ball.carrier=null; }
      } else {
        // showdown: remove
      }
      mod.updateHud();
    }

    function updatePoison(dt){
      if(mod.mode!=='sd') return;
      // poison starts at 20s
      if(mod.time < mod.poison.startAt) { mod.poison.shrinking=false; return; }
      if(!mod.poison.shrinking){ mod.poison.shrinking=true; mod.poison.shrinkStart=mod.time; mod.poison.startR=mod.poison.r; }
      const t=(mod.time-mod.poison.shrinkStart)/40;
      const r=Math.max(mod.poison.targetR, mod.poison.startR*(1-t));
      mod.poison.r=r;
      // damage outside
      mod.poison.dmgTimer=(mod.poison.dmgTimer||0)+dt;
      if(mod.poison.dmgTimer>=1){
        mod.poison.dmgTimer=0;
        for(const p of mod.players){
          if(!p.alive) continue;
          if(Math.hypot(p.x-mod.poison.cx,p.y-mod.poison.cy) > mod.poison.r){
            p.hp-=300;
            if(p.hp<=0){
              // find killer? none
              kill(p,null);
            }
          }
        }
      }
    }

    function botAI(p,dt){
      if(!p.alive) return;
      const enemies=mod.players.filter(q=>q.alive && q.team!==p.team);
      const allies=mod.players.filter(q=>q.alive && q.team===p.team && q.id!==p.id);
      // find target
      let target=null;
      if(mod.mode==='sd'){
        // nearest enemy or box
        let bestD=Infinity;
        for(const e of enemies){const d=dist(p,e); if(d<bestD){bestD=d;target=e;}}
        // consider box
        for(const b of mod.map.boxes){if(!b.alive)continue;const d=dist(p,{x:b.x+20,y:b.y+20}); if(d<bestD*0.8 && d<200){bestD=d;target={x:b.x+20,y:b.y+20,isBox:true};}}
      } else {
        // brawl ball
        const ball=mod.ball;
        if(p.carryBall){
          // move to enemy goal (right if team0? let's say team0 attacks right, team1 left)
          const goalX = p.team===0 ? W-40 : 40;
          target={x:goalX,y:H/2};
        } else if(ball.carrier && ball.carrier.team!==p.team){
          target=ball.carrier;
        } else if(!ball.carrier){
          target=ball;
        } else {
          // support: move toward enemy goal or defend
          if(p.team===ball.carrier.team){
            // move forward
            const goalX = p.team===0 ? W-40 : 40;
            target={x:goalX,y:H/2};
          } else {
            target=ball.carrier;
          }
        }
      }
      if(!target) return;
      const tx = target.x;
      const ty = target.y;
      if(!isFinite(tx)||!isFinite(ty)){ return; }
      const d=dist(p,{x:tx,y:ty});
      const ang=Math.atan2(ty-p.y,tx-p.x);
      p.aim=ang;
      const isBallTarget = (target === mod.ball);
      const isGoalTarget = (mod.mode==='bb' && p.carryBall) || (target && target.x=== (p.team===0?W-40:40) && target.y===H/2);
      // movement
      let mx=0,my=0;
      const desiredRange = p.char.range*0.6;
      if(mod.mode==='bb' && p.carryBall){
        mx=Math.cos(ang); my=Math.sin(ang);
      } else if(isBallTarget || isGoalTarget){
        if(d>18){ mx=Math.cos(ang); my=Math.sin(ang); }
      } else if(d > desiredRange){
        mx=Math.cos(ang); my=Math.sin(ang);
      } else if(d < desiredRange*0.5){
        // back off
        mx=-Math.cos(ang)*0.5; my=-Math.sin(ang)*0.5;
      } else {
        // strafe
        mx=Math.cos(ang+Math.PI/2)*0.3; my=Math.sin(ang+Math.PI/2)*0.3;
      }
      // wall avoidance
      const av = avoidWalls(p, mx, my);
      mx = av[0]; my = av[1];
      // avoid poison
      if(mod.mode==='sd'){
        const pd=Math.hypot(p.x-mod.poison.cx,p.y-mod.poison.cy);
        if(pd > mod.poison.r-40){
          const a=Math.atan2(mod.poison.cy-p.y,mod.poison.cx-p.x);
          mx+=Math.cos(a)*0.8; my+=Math.sin(a)*0.8;
        }
      }
      const sp=p.speed;
      moveEntity(p, mx*sp*dt*0.9, my*sp*dt*0.9, mod.map, true);
      // attack
      if(d < p.char.range && !target.isBox){
        // line of sight check (walls)
        if(hasLOS(p.x,p.y,tx,ty,mod.map)){
          if(p.ammo>0 && p.reloadTimer<=0){
            // rate limit: shoot if not just shot (use reloadTimer reset)
            shoot(p);
          }
        }
      }
      // pick up box
      if(mod.mode==='sd'){
        for(const b of mod.map.boxes){
          if(!b.alive) continue;
          if(Math.abs(p.x-(b.x+20))<28 && Math.abs(p.y-(b.y+20))<28){
            b.alive=false;
            p.maxHp+=400; p.hp=Math.min(p.maxHp,p.hp+400);
            p.char.dmg=(p.char.dmg||0)+40; // mutate? careful: char shared. Instead store bonus
            if(!p.dmgBonus) p.dmgBonus=0; p.dmgBonus+=40;
            mod.particles.push({type:'pickup',x:b.x+20,y:b.y+20,life:0.6,maxLife:0.6});
          }
        }
      }
      // pick up ball
      if(mod.mode==='bb' && !mod.ball.carrier){
        if(dist(p,mod.ball)<24){
          mod.ball.carrier=p.id; p.carryBall=true; mod.ball.vx=0; mod.ball.vy=0;
        }
      }
      // use super if ready and good moment
      if(p.superReady){
        if(mod.mode==='bb' && p.carryBall && d<260){ activateSuper(p); }
        else if(!mod.mode!=='bb' && enemies.some(e=>dist(p,e)<200)){ activateSuper(p); }
        else if(mod.mode==='sd' && enemies.some(e=>dist(p,e)<220)){ activateSuper(p); }
      }
    }

    function hasLOS(x1,y1,x2,y2,map){
      // simple: check a few points
      const steps=12;
      for(let i=1;i<steps;i++){
        const x=x1+(x2-x1)*i/steps;
        const y=y1+(y2-y1)*i/steps;
        for(const w of map.walls){
          if(x>w.x && x<w.x+w.w && y>w.y && y<w.y+w.h) return false;
        }
      }
      return true;
    }

    function damageProj(proj){
      // handled in collision
    }

    function update(dt){
      if(!mod.running) return;
      if(mod.over) { updateHud(); return; }
      mod.matchTime += dt;
      if(mod.mode==='sd') mod.time += dt; // for poison
      // reload timers
      for(const p of mod.players){
        if(!isFinite(p.x)||!isFinite(p.y)){ p.x=W/2; p.y=H/2; }
        if(!p.alive){ 
          if(mod.mode==='bb'){ p.respawnTimer-=dt; if(p.respawnTimer<=0){ respawn(p); } }
          continue;
        }
        if(p.reloadTimer>0){ p.reloadTimer-=dt; if(p.reloadTimer<=0){ p.ammo=Math.min(3,p.ammo+1); if(p.ammo<3) p.reloadTimer=p.char.reload; } }
        if(p.firedRecently>0) p.firedRecently-=dt;
        if(p.shieldTimer){ p.shieldTimer-=dt; if(p.shieldTimer<=0){ p.shield=0; } }
        // human input movement handled separately? We'll apply in update for human too via keys/joy
      }
      // Human movement
      const human=mod.players.find(p=>p.isHuman);
      if(human && human.alive){
        let mx=0,my=0;
        if(mod.keys['w']||mod.keys['W']||mod.keys['ArrowUp']) my-=1;
        if(mod.keys['s']||mod.keys['S']||mod.keys['ArrowDown']) my+=1;
        if(mod.keys['a']||mod.keys['A']||mod.keys['ArrowLeft']) mx-=1;
        if(mod.keys['d']||mod.keys['D']||mod.keys['ArrowRight']) mx+=1;
        if(mod.joy.active){ mx=mod.joy.vx; my=mod.joy.vy; }
        const len=Math.hypot(mx,my);
        if(len>0){ mx/=len; my/=len; }
        const sp=human.speed;
        moveEntity(human, mx*sp*dt, my*sp*dt, mod.map, true);
        // aim
        if(mod.mouse.active){ human.aim=Math.atan2(mod.mouse.y-human.y? mod.mouse.y - (human.y) : 0, 0); }
        // mouse aim in world coords (canvas = world)
        human.aim=Math.atan2(mod.mouse.y - human.y, mod.mouse.x - human.x);
        if(mod.aimJoy.active){ human.aim=Math.atan2(mod.aimJoy.vy, mod.aimJoy.vx); }
        // shooting
        if(mod.mouse.down || mod.touchShoot){
          if(human.ammo>0 && human.reloadTimer<=0){ shoot(human); human.reloadTimer=human.char.reload; }
        }
        // auto fire from aim joy
        if(mod.aimJoy.active && Math.hypot(mod.aimJoy.vx,mod.aimJoy.vy)>0.5){
          if(human.ammo>0 && human.reloadTimer<=0){ shoot(human); human.reloadTimer=human.char.reload; }
        }
      }
      // Bots
      for(const p of mod.players){
        if(p.isHuman||!p.alive) continue;
        botAI(p,dt);
      }
      // projectiles update
      for(const pr of mod.projectiles){
        pr.x+=pr.vx*dt; pr.y+=pr.vy*dt; pr.life-=dt;
        if(pr.boomerang && pr.life < pr.maxLife/2 && !pr.returning){
          pr.returning=true;
          // reverse toward owner
          const owner=mod.players.find(p=>p.id===pr.owner);
          if(owner){ const a=Math.atan2(owner.y-pr.y,owner.x-pr.x); pr.vx=Math.cos(a)*820; pr.vy=Math.sin(a)*820; }
        }
        // wall collision
        if(!pr.thrower){
          let hitWall=false;
          for(const w of mod.map.walls){
            if(pr.x>w.x && pr.x<w.x+w.w && pr.y>w.y && pr.y<w.y+w.h){ hitWall=true;break; }
          }
          if(hitWall){ pr.life=0; if(pr.explosive) explode(pr); }
        }
        // bounds
        if(pr.x<0||pr.x>W||pr.y<0||pr.y>H) pr.life=0;
      }
      // projectile-player collisions
      for(const pr of mod.projectiles){
        if(pr.life<=0) continue;
        for(const p of mod.players){
          if(!p.alive) continue;
          if(p.id===pr.owner) continue;
          if(p.team===pr.team && !pr.heal) continue; // allies not damaged (except heal)
          if(pr.hitSet && pr.hitSet.has(p.id)) continue;
          if(Math.hypot(p.x-pr.x,p.y-pr.y) < p.radius+pr.r){
            if(pr.heal){
              if(p.team===pr.team){ p.hp=Math.min(p.maxHp,p.hp+pr.dmg); mod.particles.push({type:'heal',x:p.x,y:p.y,life:0.4,maxLife:0.4}); }
            } else {
              let dmg=pr.dmg;
              if(p.shield>0){ dmg=Math.floor(dmg*0.3); p.shield--; }
              if(p.dmgBonus) dmg+=0; // no
              p.hp-=dmg;
              // charge attacker
              const owner=mod.players.find(q=>q.id===pr.owner);
              if(owner){ owner.superCharge=Math.min(1,owner.superCharge+0.05); if(owner.superCharge>=1) owner.superReady=true; }
              if(pr.poison){ p.poisonTimer=3; }
              if(pr.explosive) explode(pr);
              if(p.hp<=0){ kill(p, owner); }
            }
            if(pr.hitSet) pr.hitSet.add(p.id);
            if(!pr.pierce && !pr.boomerang) pr.life=0;
            if(pr.boomerang){ /* continue */ }
            break;
          }
        }
      }
      // poison cloud particles damage
      for(const part of mod.particles){
        if(part.type==='poisoncloud'){
          part.life-=dt;
          for(const p of mod.players){
            if(!p.alive||p.team===part.team) continue;
            if(Math.hypot(p.x-part.x,p.y-part.y)<part.r){
              p.hp -= part.dmg*dt;
              if(p.hp<=0){ const owner=mod.players.find(q=>q.id===part.owner); kill(p,owner); }
            }
          }
        }
      }
      // poison timer on players
      for(const p of mod.players){
        if(p.poisonTimer){ p.poisonTimer-=dt; if(p.poisonTimer>0){ p.hp-=20*dt; if(p.hp<=0){ kill(p,null);} } }
      }
      // ball update (bb)
      if(mod.mode==='bb' && mod.ball){
        const b=mod.ball;
        if(b.carrier){
          const c=mod.players.find(p=>p.id===b.carrier);
          if(c && c.alive){ b.x=c.x; b.y=c.y-10; }
          else { b.carrier=null; c && (c.carryBall=false); }
        } else {
          b.x+=b.vx*dt; b.y+=b.vy*dt; b.vx*=0.92; b.vy*=0.92;
          // wall bounce
          for(const w of mod.map.walls){
            if(b.x>w.x && b.x<w.x+w.w && b.y>w.y && b.y<w.y+w.h){ b.vx*=-0.6; b.vy*=-0.6; b.x+=b.vx*dt*2; }
          }
          b.x=Math.max(14,Math.min(W-14,b.x)); b.y=Math.max(14,Math.min(H-14,b.y));
        }
        // scoring: carry into goal
        if(b.carrier){
          const c=mod.players.find(p=>p.id===b.carrier);
          if(c){
            if(c.team===0 && c.x>W-50){ scoreGoal(0); }
            if(c.team===1 && c.x<50){ scoreGoal(1); }
          }
        } else {
          // kicked ball into goal
          if(b.x>W-30){ scoreGoal(0); }
          if(b.x<30){ scoreGoal(1); }
        }
      }
      // pickups (power cubes from boxes?) already handled
      // particles update
      for(const part of mod.particles){ part.life-=dt; }
      mod.particles=mod.particles.filter(p=>p.life>0);
      mod.projectiles=mod.projectiles.filter(p=>p.life>0);
      // poison zone (sd)
      if(mod.mode==='sd') updatePoison(dt);
      // check deaths / end
      if(mod.mode==='sd'){
        const alive=mod.players.filter(p=>p.alive);
        const human=mod.players.find(p=>p.isHuman);
        if(human && !human.alive && !mod.over){ endMatch(null); }
        if(alive.length<=1){ endMatch(alive[0]); }
      } else {
        if(mod.score.a>=2 || mod.score.b>=2){ endMatch(mod.score.a>mod.score.b?mod.players.find(p=>p.team===0):mod.players.find(p=>p.team===1)); }
        if(mod.matchTime>=120){ endMatch(mod.score.a>=mod.score.b?mod.players.find(p=>p.team===0):mod.players.find(p=>p.team===1)); }
      }
      mod.updateHud();
    }

    function explode(pr){
      const r = pr.big?110:70;
      for(const p of mod.players){
        if(!p.alive) continue;
        if(p.team===pr.team) continue;
        if(Math.hypot(p.x-pr.x,p.y-pr.y)<r){
          p.hp-=pr.dmg*0.7;
          if(p.hp<=0){ const owner=mod.players.find(q=>q.id===pr.owner); kill(p,owner); }
        }
      }
      mod.particles.push({type:'explosion',x:pr.x,y:pr.y,r,life:0.4,maxLife:0.4});
      pr.life=0;
    }

    function scoreGoal(team){
      // team 0 scores -> a++; team1 -> b++
      if(mod.scoreGoalCooldown) return;
      mod.scoreGoalCooldown=true;
      setTimeout(()=>{mod.scoreGoalCooldown=false;},1500);
      if(team===0) mod.score.a++; else mod.score.b++;
      mod.particles.push({type:'goal',life:1.5,maxLife:1.5,team});
      // reset ball
      setTimeout(()=>{
        mod.ball.x=W/2; mod.ball.y=H/2; mod.ball.vx=0; mod.ball.vy=0; mod.ball.carrier=null;
        for(const p of mod.players){ if(p.carryBall){p.carryBall=false;} }
        // respawn all? keep
      },1500);
      mod.updateHud();
    }

    function respawn(p){
      const c=p.char;
      p.hp=c.hp; p.maxHp=c.hp; p.alive=true; p.ammo=3; p.reloadTimer=0; p.superCharge=0; p.superReady=false; p.carryBall=false; p.poisonTimer=0; p.shield=0;
      if(p.team===0){ p.x=120+Math.random()*60; p.y=H/2-60+Math.random()*120; }
      else { p.x=W-180+Math.random()*60; p.y=H/2-60+Math.random()*120; }
      mod.updateHud();
    }

    function endMatch(winner){
      if(mod.over) return;
      mod.over=true;
      const overlay=$('#brawl-overlay');
      const title=$('#brawl-overlay-title');
      const text=$('#brawl-overlay-text');
      if(winner && winner.isHuman){ title.textContent='Výhra!'; }
      else { title.textContent='Konec hry'; }
      if(mod.mode==='sd'){
        const human=mod.players.find(p=>p.isHuman);
        if(!winner && human && !human.alive){ text.textContent='Byl jsi vyřazen.'; }
        else if(winner && winner.isHuman){ text.textContent='Přežil jsi jako poslední!'; }
        else if(winner){ text.textContent='Vítěz: '+winner.char.name; }
        else { text.textContent='Remíza'; }
      } else {
        text.textContent = `Skóre ${mod.score.a} : ${mod.score.b}`;
      }
      overlay.hidden=false;
    }

    /* ---------- Rendering ---------- */
    function draw(){
      const ctx=mod.ctx; if(!ctx) return;
      // background
      ctx.fillStyle='#2a3a2a';
      ctx.fillRect(0,0,W,H);
      // grass pattern
      ctx.fillStyle='rgba(255,255,255,0.03)';
      for(let i=0;i<200;i++){ ctx.fillRect((i*37)%W,(i*73)%H,2,2); }
      // bushes
      for(const b of mod.map.bushes){
        ctx.save();
        const g=ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,b.r);
        g.addColorStop(0,'rgba(60,140,60,0.9)');
        g.addColorStop(1,'rgba(30,90,30,0.7)');
        ctx.fillStyle=g;
        ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,Math.PI*2); ctx.fill();
        ctx.restore();
      }
      // walls
      for(const w of mod.map.walls){
        ctx.fillStyle='#8a8a8a';
        ctx.fillRect(w.x,w.y,w.w,w.h);
        ctx.strokeStyle='#555'; ctx.lineWidth=2; ctx.strokeRect(w.x,w.y,w.w,w.h);
      }
      // boxes
      for(const b of mod.map.boxes){
        if(!b.alive) continue;
        ctx.fillStyle='#c9a227';
        ctx.fillRect(b.x,b.y,b.w,b.h);
        ctx.strokeStyle='#7a5a10'; ctx.lineWidth=2; ctx.strokeRect(b.x,b.y,b.w,b.h);
        ctx.fillStyle='#fff'; ctx.font='bold 16px sans-serif'; ctx.textAlign='center'; ctx.fillText('📦',b.x+20,b.y+26);
      }
      // poison zone (sd)
      if(mod.mode==='sd'){
        ctx.save();
        ctx.strokeStyle='rgba(180,60,220,0.9)'; ctx.lineWidth=4;
        ctx.beginPath(); ctx.arc(mod.poison.cx,mod.poison.cy,mod.poison.r,0,Math.PI*2); ctx.stroke();
        // darken outside
        ctx.fillStyle='rgba(120,40,160,0.25)';
        ctx.beginPath();
        ctx.rect(0,0,W,H);
        ctx.arc(mod.poison.cx,mod.poison.cy,mod.poison.r,0,Math.PI*2,true);
        ctx.fill('evenodd');
        ctx.restore();
      }
      // goals (bb)
      if(mod.mode==='bb'){
        ctx.fillStyle='rgba(255,255,255,0.15)';
        ctx.fillRect(0,H/2-60,40,120);
        ctx.fillRect(W-40,H/2-60,40,120);
        ctx.strokeStyle='#fff'; ctx.lineWidth=2;
        ctx.strokeRect(0,H/2-60,40,120);
        ctx.strokeRect(W-40,H/2-60,40,120);
        ctx.fillStyle='#fff'; ctx.font='bold 12px sans-serif'; ctx.textAlign='center';
        ctx.fillText('BRANKA',20,H/2+4); ctx.fillText('BRANKA',W-20,H/2+4);
      }
      // ball
      if(mod.mode==='bb' && mod.ball){
        const b=mod.ball;
        ctx.save();
        ctx.fillStyle='#fff'; ctx.shadowColor='#000'; ctx.shadowBlur=6;
        ctx.beginPath(); ctx.arc(b.x,b.y,b.radius,0,Math.PI*2); ctx.fill();
        ctx.shadowBlur=0;
        ctx.strokeStyle='#333'; ctx.lineWidth=2; ctx.stroke();
        // pentagon-ish
        ctx.fillStyle='#111'; ctx.font='bold 10px sans-serif'; ctx.textAlign='center'; ctx.fillText('⚽',b.x,b.y+4);
        ctx.restore();
      }
      // projectiles
      for(const pr of mod.projectiles){
        ctx.save();
        ctx.fillStyle = pr.heal ? '#7bd389' : (pr.poison?'#b39ddb':'#ff5252');
        if(pr.team===0 && !pr.heal) ctx.fillStyle='#4f8cff';
        ctx.shadowColor=ctx.fillStyle; ctx.shadowBlur=8;
        ctx.beginPath(); ctx.arc(pr.x,pr.y,pr.r,0,Math.PI*2); ctx.fill();
        ctx.restore();
      }
      // particles
      for(const part of mod.particles){
        ctx.save();
        if(part.type==='explosion'){
          ctx.globalAlpha=part.life/part.maxLife;
          ctx.fillStyle='rgba(255,120,40,0.6)';
          ctx.beginPath(); ctx.arc(part.x,part.y,part.r*(1-part.life/part.maxLife+0.3),0,Math.PI*2); ctx.fill();
        } else if(part.type==='death'){
          ctx.globalAlpha=part.life/part.maxLife;
          ctx.fillStyle=part.color;
          ctx.beginPath(); ctx.arc(part.x,part.y,20*(1-part.life/part.maxLife+0.5),0,Math.PI*2); ctx.fill();
        } else if(part.type==='heal'){
          ctx.globalAlpha=part.life/part.maxLife;
          ctx.strokeStyle='#7bd389'; ctx.lineWidth=2;
          ctx.beginPath(); ctx.arc(part.x,part.y,part.r*(1-part.life/part.maxLife+0.2),0,Math.PI*2); ctx.stroke();
        } else if(part.type==='shield'){
          const owner=mod.players.find(p=>p.id===part.owner);
          if(owner){
            ctx.globalAlpha=0.5*part.life/part.maxLife+0.2;
            ctx.strokeStyle='#4dd0e1'; ctx.lineWidth=3;
            ctx.beginPath(); ctx.arc(owner.x,owner.y,owner.radius+8,0,Math.PI*2); ctx.stroke();
          }
        } else if(part.type==='poisoncloud'){
          ctx.globalAlpha=0.35;
          ctx.fillStyle='rgba(179,157,219,0.5)';
          ctx.beginPath(); ctx.arc(part.x,part.y,part.r,0,Math.PI*2); ctx.fill();
        } else if(part.type==='pickup'){
          ctx.globalAlpha=part.life/part.maxLife;
          ctx.fillStyle='#ffd166';
          ctx.font='bold 14px sans-serif'; ctx.textAlign='center';
          ctx.fillText('+',part.x,part.y);
        } else if(part.type==='goal'){
          ctx.globalAlpha=part.life/part.maxLife;
          ctx.fillStyle=part.team===0?'#4f8cff':'#ff5252';
          ctx.font='bold 28px sans-serif'; ctx.textAlign='center';
          ctx.fillText('GÓL!',W/2,H/2);
        }
        ctx.restore();
      }
      // players
      for(const p of mod.players){
        if(!p.alive) continue;
        // hidden check
        const hidden = inBush(p,mod.map) && p.firedRecently<=0;
        p.hidden=hidden;
        // for enemies hidden from human, skip drawing if not near? Draw faint
        const isEnemy = p.team !== (mod.players.find(x=>x.isHuman)?.team ?? 0);
        if(hidden && isEnemy){
          // draw very faint
        }
        // shield ring
        if(p.shield>0){
          ctx.save(); ctx.globalAlpha=0.4; ctx.strokeStyle='#4dd0e1'; ctx.lineWidth=3;
          ctx.beginPath(); ctx.arc(p.x,p.y,p.radius+10,0,Math.PI*2); ctx.stroke(); ctx.restore();
        }
        ctx.save();
        if(hidden && isEnemy) ctx.globalAlpha=0.15;
        // body
        ctx.fillStyle=p.char.color;
        ctx.shadowColor=p.char.color; ctx.shadowBlur=6;
        ctx.beginPath(); ctx.arc(p.x,p.y,p.radius,0,Math.PI*2); ctx.fill();
        ctx.shadowBlur=0;
        // aim indicator
        ctx.strokeStyle='rgba(255,255,255,0.8)'; ctx.lineWidth=2;
        ctx.beginPath();
        ctx.moveTo(p.x,p.y);
        ctx.lineTo(p.x+Math.cos(p.aim)*(p.radius+12), p.y+Math.sin(p.aim)*(p.radius+12));
        ctx.stroke();
        // carry ball indicator
        if(p.carryBall){ ctx.fillStyle='#fff'; ctx.font='bold 12px sans-serif'; ctx.textAlign='center'; ctx.fillText('⚽',p.x,p.y-p.radius-8); }
        // name
        ctx.fillStyle='#fff'; ctx.font='bold 10px sans-serif'; ctx.textAlign='center';
        ctx.fillText(p.char.name, p.x, p.y-p.radius- (p.carryBall?22:10));
        // hp bar
        const bw=36, bh=4;
        ctx.fillStyle='rgba(0,0,0,0.5)'; ctx.fillRect(p.x-bw/2, p.y+p.radius+4, bw, bh);
        ctx.fillStyle = p.hp/p.maxHp>0.5?'#4caf50':p.hp/p.maxHp>0.25?'#ffc107':'#f44336';
        ctx.fillRect(p.x-bw/2, p.y+p.radius+4, bw*(p.hp/p.maxHp), bh);
        // ammo dots
        for(let i=0;i<3;i++){
          ctx.fillStyle = i < p.ammo ? '#fff' : 'rgba(255,255,255,0.2)';
          ctx.beginPath(); ctx.arc(p.x-8+i*8, p.y+p.radius+12, 2.5,0,Math.PI*2); ctx.fill();
        }
        // super ready
        if(p.superReady){
          ctx.strokeStyle='#ffd166'; ctx.lineWidth=2;
          ctx.beginPath(); ctx.arc(p.x,p.y,p.radius+5,0,Math.PI*2); ctx.stroke();
        }
        ctx.restore();
      }
      // bushes overlay on top to hide players inside (visual cover)
      for(const b of mod.map.bushes){
        ctx.save();
        ctx.globalAlpha=0.55;
        const g=ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,b.r);
        g.addColorStop(0,'rgba(40,100,40,0.6)');
        g.addColorStop(1,'rgba(20,60,20,0.85)');
        ctx.fillStyle=g;
        ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,Math.PI*2); ctx.fill();
        ctx.restore();
      }
      // HUD top
      ctx.save();
      ctx.fillStyle='rgba(0,0,0,0.5)'; ctx.fillRect(0,0,W,34);
      ctx.fillStyle='#fff'; ctx.font='bold 14px sans-serif'; ctx.textAlign='left';
      if(mod.mode==='sd'){
        ctx.fillText(`Zbývá: ${mod.players.filter(p=>p.alive).length}  Čas: ${Math.floor(mod.time)}s`,10,22);
        if(mod.time>=mod.poison.startAt) ctx.fillText('JED!',W-70,22);
      } else {
        ctx.fillText(`Modrý ${mod.score.a} : ${mod.score.b} Červený`,10,22);
        ctx.textAlign='right'; ctx.fillText(`${Math.max(0,120-Math.floor(mod.matchTime))}s`,W-10,22);
      }
      ctx.restore();
      // mobile controls drawn handled by DOM? We'll draw joystick hints
      // joystick visuals
      if('ontouchstart' in window){
        // left joystick
        const jx=90,jy=H-90;
        ctx.save(); ctx.globalAlpha=0.35; ctx.strokeStyle='#fff'; ctx.lineWidth=2;
        ctx.beginPath(); ctx.arc(jx,jy,60,0,Math.PI*2); ctx.stroke();
        if(mod.joy.active){
          ctx.fillStyle='rgba(255,255,255,0.5)';
          ctx.beginPath(); ctx.arc(jx+mod.joy.vx*50, jy+mod.joy.vy*50, 24,0,Math.PI*2); ctx.fill();
        }
        ctx.restore();
      }
    }

    function loop(ts){
      if(!mod.running) return;
      const dt=mod.lastTs?Math.min((ts-mod.lastTs)/1000,0.05):0.016;
      mod.lastTs=ts;
      update(dt);
      draw();
      mod.raf=requestAnimationFrame(t=>loop(t));
    }

    function build(){
      mod.canvas=$('#brawl-canvas');
      mod.ctx=mod.canvas.getContext('2d');
      // char picker
      const picker=$('#brawl-charpicker');
      if(picker){
        picker.innerHTML='';
        for(const c of CHARS){
          const btn=document.createElement('button');
          btn.type='button'; btn.className='brawl-charbtn';
          btn.style.borderColor=c.color;
          btn.innerHTML=`<span style="color:${c.color}">●</span> ${c.name}<br><small>${c.role}</small>`;
          btn.addEventListener('click',()=>{ mod.charId=c.id; mod.selectedChar=c.id; store.set(SAVE_KEY,c.id); $$('.brawl-charbtn').forEach(b=>b.classList.remove('is-active')); btn.classList.add('is-active'); });
          if(c.id===mod.charId) btn.classList.add('is-active');
          picker.appendChild(btn);
        }
      }
      mod.charId=store.get(SAVE_KEY,'rex');
      // events
      const canvas=mod.canvas;
      canvas.addEventListener('contextmenu',e=>e.preventDefault());
      // mouse
      canvas.addEventListener('mousemove',e=>{
        const rect=canvas.getBoundingClientRect();
        mod.mouse.x=(e.clientX-rect.left)/rect.width*W;
        mod.mouse.y=(e.clientY-rect.top)/rect.height*H;
        mod.mouse.active=true;
      });
      canvas.addEventListener('mousedown',e=>{ mod.mouse.down=true; e.preventDefault(); });
      window.addEventListener('mouseup',()=>{ mod.mouse.down=false; });
      // touch
      canvas.addEventListener('touchstart',e=>{
        e.preventDefault();
        for(const t of e.changedTouches){
          const rect=canvas.getBoundingClientRect();
          const x=(t.clientX-rect.left)/rect.width*W;
          const y=(t.clientY-rect.top)/rect.height*H;
          if(x < W/2){
            mod.joy.active=true; mod.joy.id=t.identifier;
            mod.joy.vx=0; mod.joy.vy=0; mod.joy.originX=x; mod.joy.originY=y;
          } else {
            // aim + auto shoot
            mod.aimJoy.active=true; mod.aimJoy.id=t.identifier;
            mod.aimJoy.vx=x-mod.mouse.x?0:0;
          }
        }
      },{passive:false});
      canvas.addEventListener('touchmove',e=>{
        e.preventDefault();
        for(const t of e.changedTouches){
          const rect=canvas.getBoundingClientRect();
          const x=(t.clientX-rect.left)/rect.width*W;
          const y=(t.clientY-rect.top)/rect.height*H;
          if(mod.joy.active && t.identifier===mod.joy.id){
            let dx=x-mod.joy.originX, dy=y-mod.joy.originY;
            const len=Math.hypot(dx,dy);
            if(len>60){ dx=dx/len*60; dy=dy/len*60; }
            mod.joy.vx=dx/60; mod.joy.vy=dy/60;
          }
          if(mod.aimJoy.active && t.identifier===mod.aimJoy.id){
            const human=mod.players.find(p=>p.isHuman);
            if(human){
              mod.aimJoy.vx=x-human.x; mod.aimJoy.vy=y-human.y;
              const len=Math.hypot(mod.aimJoy.vx,mod.aimJoy.vy);
              if(len>0){ mod.aimJoy.vx/=len; mod.aimJoy.vy/=len; }
              mod.mouse.x=x; mod.mouse.y=y;
            }
          }
        }
      },{passive:false});
      canvas.addEventListener('touchend',e=>{
        for(const t of e.changedTouches){
          if(mod.joy.active && t.identifier===mod.joy.id){ mod.joy.active=false; mod.joy.vx=0; mod.joy.vy=0; }
          if(mod.aimJoy.active && t.identifier===mod.aimJoy.id){ mod.aimJoy.active=false; }
        }
      });
      // keyboard
      mod.boundKey=e=>{
        if(!mod.running) return;
        mod.keys[e.key]= (e.type==='keydown');
        if(e.type==='keydown'){
          if(e.key===' '){ e.preventDefault(); const h=mod.players.find(p=>p.isHuman); if(h&&h.ammo>0&&h.reloadTimer<=0){shoot(h);h.reloadTimer=h.char.reload;} }
          if(e.key==='q'||e.key==='Q'){ const h=mod.players.find(p=>p.isHuman); if(h) activateSuper(h); }
          if(e.key==='e'||e.key==='E'){ mod.touchShoot=!mod.touchShoot; }
        }
      };
      window.addEventListener('keydown',mod.boundKey);
      window.addEventListener('keyup',mod.boundKey);
      // buttons
      const restart=$('#brawl-restart'); if(restart) restart.addEventListener('click',()=>{ mod.over=false; $('#brawl-overlay').hidden=true; initMatch(); mod.start(); });
      const again=$('#brawl-again'); if(again) again.addEventListener('click',()=>{ mod.over=false; $('#brawl-overlay').hidden=true; initMatch(); mod.start(); });
      const msd=$('#brawl-mode-sd'); if(msd) msd.addEventListener('click',()=>{ mod.mode='sd'; msd.className='btn btn-primary'; $('#brawl-mode-bb').className='btn btn-ghost'; mod.over=false; $('#brawl-overlay').hidden=true; initMatch(); mod.start(); });
      const mbb=$('#brawl-mode-bb'); if(mbb) mbb.addEventListener('click',()=>{ mod.mode='bb'; mbb.className='btn btn-primary'; $('#brawl-mode-bb').className='btn btn-ghost'; mod.over=false; $('#brawl-overlay').hidden=true; initMatch(); mod.start(); });
      // super button DOM? add floating button
      addFloatingButtons();
      mod.built=true;
      mod.updateHud();
    }

    function addFloatingButtons(){
      const wrap=mod.canvas.parentElement;
      if(wrap.querySelector('.brawl-fab')) return;
      const atk=document.createElement('button');
      atk.className='brawl-fab brawl-fab-atk'; atk.textContent='Útok';
      atk.addEventListener('pointerdown',e=>{ e.preventDefault(); mod.touchShoot=true; const h=mod.players.find(p=>p.isHuman); if(h&&h.ammo>0&&h.reloadTimer<=0){shoot(h);h.reloadTimer=h.char.reload;} });
      atk.addEventListener('pointerup',()=>{ mod.touchShoot=false; });
      const sup=document.createElement('button');
      sup.className='brawl-fab brawl-fab-sup'; sup.textContent='Super';
      sup.addEventListener('pointerdown',e=>{ e.preventDefault(); const h=mod.players.find(p=>p.isHuman); if(h) activateSuper(h); });
      wrap.appendChild(atk); wrap.appendChild(sup);
    }

    function start(){
      if(!mod.built) build();
      mod.running=true;
      if(!mod.started) initMatch();
      if(!mod.raf){ mod.lastTs=0; mod.raf=requestAnimationFrame(ts=>loop(ts)); }
    }
    function stop(){
      mod.running=false;
      if(mod.raf) cancelAnimationFrame(mod.raf);
      mod.raf=null;
    }
    function reset(){ mod.over=false; $('#brawl-overlay').hidden=true; initMatch(); }

    mod.start=start; mod.stop=stop; mod.reset=reset; mod.build=build; mod.updateHud=updateHud;
    // expose for debugging
    mod.initMatch=initMatch;
    return mod;
  })();

  UG.register('brawl', brawl);
})();
