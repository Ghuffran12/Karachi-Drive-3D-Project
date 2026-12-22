import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { MapPin, CarFront, Bike, Sun, Moon, Volume2, VolumeX, Play, Pause, RotateCcw, Trophy, Gauge, ShieldCheck, ChevronLeft, Settings2, Maximize2 } from "lucide-react";
import { MAPS, makeVehicle, buildWorld, makeTrafficVehicle, makePedestrian } from "./world.js";

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export default function App(){
  const mount=useRef(null), game=useRef(null), keys=useRef(new Set()), touch=useRef(new Set());
  const [screen,setScreen]=useState("home"), [mapId,setMapId]=useState("dha"), [vehicle,setVehicle]=useState("car"), [night,setNight]=useState(false), [runKey,setRunKey]=useState(0);
  const pausedRef=useRef(false);
  useEffect(()=>{pausedRef.current=paused;},[paused]);
  const [speed,setSpeed]=useState(0), [score,setScore]=useState(0), [distance,setDistance]=useState(0), [message,setMessage]=useState("Welcome to Karachi"), [muted,setMuted]=useState(false), [paused,setPaused]=useState(false), [gameOver,setGameOver]=useState(false), [sound,setSound]=useState(true);
  const map=MAPS.find(m=>m.id===mapId)||MAPS[0];

  useEffect(()=>{
    if(screen!=="drive" || !mount.current) return;
    const host=mount.current;
    const scene=new THREE.Scene();
    scene.background=new THREE.Color(night?0x101c2a:map.sky);
    scene.fog=new THREE.Fog(night?0x101c2a:map.sky,65,260);
    const camera=new THREE.PerspectiveCamera(65,host.clientWidth/host.clientHeight,.1,700);
    camera.position.set(0,6.4,11);
    const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.7)); renderer.setSize(host.clientWidth,host.clientHeight);
    renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
    host.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xddeeff,0x4a463d,night?.7:1.55));
    const sun=new THREE.DirectionalLight(night?0x9bb9ff:0xffedcf,night?.65:2.2); sun.position.set(-25,45,20); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);
    const world=buildWorld(scene,map,night);
    const player=makeVehicle(vehicle); scene.add(player); player.position.set(0,0,4);
    const traffic=[];
    const kinds=["car","car","bus","van","rickshaw","chinchi","bike","truck"];
    for(let i=0;i<34;i++){
      const kind=kinds[Math.floor(Math.random()*kinds.length)], obj=makeTrafficVehicle(kind);
      const lane=(Math.floor(Math.random()*map.lanes)-(map.lanes-1)/2)*map.road/map.lanes;
      obj.position.set(lane,.05,-35-i*11); obj.rotation.y=Math.random()>.16?0:Math.PI; obj.userData={kind,lane,speed:4+Math.random()*9,phase:Math.random()*6}; scene.add(obj); traffic.push(obj);
    }
    const peds=[];
    for(let i=0;i<Math.ceil(20*map.crowd);i++){
      const p=makePedestrian(); p.position.set((Math.random()>.5?1:-1)*(map.road/2+1.5),0,-30-Math.random()*380); p.userData={phase:Math.random()*6,originX:p.position.x}; scene.add(p); peds.push(p);
    }
    const barriers=[];
    if(map.id==="nipa") for(let i=0;i<16;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(1.1,.8,1.8),new THREE.MeshStandardMaterial({color:0xd48d31})); b.position.set((i%2?1:-1)*(map.road/2-.8),.4,-45-i*14); scene.add(b); barriers.push(b);}
    const state={speed:0,steer:0,heading:0,z:4,x:0,score:0,distance:0,alive:true,traffic,peds,player,scene,camera,renderer,world,barriers,last:performance.now(),frame:0,awardedCrossings:new Set()};
    game.current=state;
    let raf;
    const tick=(now)=>{
      raf=requestAnimationFrame(tick);
      const dt=Math.min((now-state.last)/1000,.04); state.last=now;
      if(pausedRef.current||!state.alive){renderer.render(scene,camera);return;}
      const held=new Set([...keys.current,...touch.current]);
      const forward=held.has("w")||held.has("arrowup"), reverse=held.has("s")||held.has("arrowdown");
      const left=held.has("a")||held.has("arrowleft"), right=held.has("d")||held.has("arrowright");
      const hand=held.has(" ")||held.has("brake"), drift=held.has("f")&&map.drift&&vehicle==="car";
      const max=map.limit??(map.id==="nipa"?92:vehicle==="bike"?105:125);
      if(forward) state.speed+= (vehicle==="bike"?28:22)*dt;
      else state.speed-= (vehicle==="bike"?4.8:3.8)*dt;
      if(reverse) state.speed-=14*dt;
      if(hand) state.speed-=35*dt;
      state.speed=clamp(state.speed,-13,max);
      const speedFactor=.25+Math.abs(state.speed)/max;
      const turn=(left?-1:0)+(right?1:0);
      state.steer=THREE.MathUtils.damp(state.steer,turn,5,dt);
      state.heading-=state.steer*(vehicle==="bike"?1.65:1.25)*speedFactor*dt*(state.speed<0?-1:1);
      const driftFactor=drift?1.8:1;
      state.x+=Math.sin(state.heading)*state.speed*dt*driftFactor;
      state.z-=Math.cos(state.heading)*state.speed*dt;
      state.x=clamp(state.x,-map.road/2+.9,map.road/2-.9);
      player.position.set(state.x,0.02,state.z);
      player.rotation.y=state.heading;
      player.rotation.z=vehicle==="bike"?-state.steer*.12:drift?-state.steer*.18:0;
      // Traffic loops toward and past the player, with map-specific density.
      for(const t of traffic){
        t.position.z+=t.userData.speed*dt + state.speed*dt*.12;
        if(t.position.z>state.z+35){t.position.z=state.z-260-Math.random()*100;t.position.x=(Math.floor(Math.random()*map.lanes)-(map.lanes-1)/2)*map.road/map.lanes;}
        const dz=Math.abs(t.position.z-state.z), dx=Math.abs(t.position.x-state.x);
        if(dz<2.35 && dx<(t.userData.kind==="bus"?1.8:1.25) && Math.abs(state.speed)>3){
          state.alive=false; setGameOver(true); setMessage("Drive carefully — collision detected"); setScore(0); break;
        }
      }
      // Pedestrians use sidewalks and designated crossing stripes; collision ends the run.
      for(const p of peds){
        p.position.z+=Math.sin(now/1300+p.userData.phase)*.012;
        const nearCross=world.crossings.some(z=>Math.abs((z+Math.round((state.z-z)/500)*500)-p.position.z)<3);
        if(nearCross && Math.abs(p.position.z-state.z)<12) p.position.x=THREE.MathUtils.damp(p.position.x,Math.sign(p.userData.originX)*.25,1.2,dt);
        else p.position.x=THREE.MathUtils.damp(p.position.x,p.userData.originX,1.2,dt);
        if(Math.abs(p.position.z-state.z)<1.5 && Math.abs(p.position.x-state.x)<.9 && Math.abs(state.speed)>2){
          state.alive=false; setGameOver(true); setMessage("Pedestrian safety matters — run ended"); setScore(0);
        }
      }
      for(const b of barriers) if(Math.abs(b.position.z-state.z)<1.5 && Math.abs(b.position.x-state.x)<1.1 && Math.abs(state.speed)>2){state.alive=false;setGameOver(true);setScore(0);setMessage("Roadwork barrier hit — run ended");}
      // Score rewards safe crossing approach and controlled driving.
      const crossingIndex=world.crossings.findIndex(z=>Math.abs((z+world.group.position.z)-state.z)<.65);
      if(crossingIndex>=0 && !state.awardedCrossings.has(crossingIndex+Math.floor(state.z/500)*100) && Math.abs(state.speed)<4){state.awardedCrossings.add(crossingIndex+Math.floor(state.z/500)*100);state.score+=25;setMessage("Good citizen! Safe crossing +25");}
      if(map.limit && state.speed>map.limit){state.score=Math.max(0,state.score-1);setMessage("Speed limit exceeded — slow down");}
      if(drift && Math.abs(state.speed)>20) state.score+=Math.round(dt*12);
      if(map.id==="johar" && traffic.some(t=>t.userData.kind==="chinchi"&&Math.abs(t.position.z-state.z)<8)) setMessage("Khayal to karo yar — chinchi nearby!");
      if(map.id==="nagan" && Math.abs(state.x)>map.road/2-2) setMessage("Find a safe gap and change lane");
      if(map.id==="shahrah" && Math.abs(state.speed)>45) setMessage("Watch the overhead cameras and busy crossings");
      state.distance+=Math.abs(state.speed)*dt/3.6;
      // Follow camera
      const target=new THREE.Vector3(state.x+Math.sin(state.heading)*-7,5.3,state.z+Math.cos(state.heading)*10);
      camera.position.lerp(target,.09);
      camera.lookAt(state.x,1.1,state.z-5);
      // Recycle endless road environment around player
      world.group.position.z=Math.floor(state.z/500)*500;
      renderer.render(scene,camera);
      state.frame++;
      if(state.frame%8===0){setSpeed(Math.round(Math.abs(state.speed)));setScore(Math.floor(state.score));setDistance(Math.floor(state.distance));}
    };
    raf=requestAnimationFrame(tick);
    const resize=()=>{if(!host.clientWidth)return;camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);};
    window.addEventListener("resize",resize);
    return ()=>{cancelAnimationFrame(raf);window.removeEventListener("resize",resize);renderer.dispose();host.innerHTML="";scene.traverse(o=>{if(o.geometry)o.geometry.dispose();});game.current=null;};
  },[screen,mapId,vehicle,night,runKey]);

  useEffect(()=>{
    const down=e=>{const k=e.key.toLowerCase(); if([" ","arrowup","arrowdown","arrowleft","arrowright"].includes(k))e.preventDefault(); keys.current.add(k); if(k==="r"&&game.current){game.current.x=0;game.current.speed=0;game.current.z=4;game.current.player.position.set(0,0,4);}};
    const up=e=>keys.current.delete(e.key.toLowerCase());
    window.addEventListener("keydown",down);window.addEventListener("keyup",up);
    return()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);};
  },[]);
  const start=()=>{setGameOver(false);setPaused(false);setRunKey(v=>v+1);setSpeed(0);setScore(0);setDistance(0);setMessage("Drive safe. Enjoy Karachi!");setScreen("drive");};
  const leave=()=>{setPaused(false);setGameOver(false);setScreen("maps");};
  const hold=(key,on)=>{if(on)touch.current.add(key);else touch.current.delete(key);};
  return <main className="app">
    {screen==="home"&&<section className="landing">
      <div className="hero-bg"><div className="skyline"></div><div className="road-art"><span></span></div></div>
      <header className="topbar"><div className="brand"><span className="brand-mark">K</span><span>KARACHI<span className="brand-light"> DRIVE</span><small>THE CITY OF LIGHTS</small></span></div><div className="top-actions"><button className="icon-btn" onClick={()=>setNight(!night)} title="Day/night"><Sun size={17}/></button><button className="icon-btn" onClick={()=>setMuted(!muted)} title="Sound">{muted?<VolumeX size={17}/>:<Volume2 size={17}/>}</button></div></header>
      <div className="hero-copy"><div className="eyebrow"><span className="live-dot"></span> OPEN CITY DRIVING EXPERIENCE</div><h1>WELCOME TO<br/><em>KARACHI.</em></h1><p>From the wide roads of DHA to the rush of Shahrah-e-Faisal. Your city, your drive.</p><div className="hero-buttons"><button className="primary-btn" onClick={()=>setScreen("maps")}><Play size={17} fill="currentColor"/> START YOUR DRIVE</button><button className="ghost-btn" onClick={()=>setScreen("garage")}><CarFront size={18}/> EXPLORE VEHICLES</button></div><div className="hero-stats"><div><b>05</b><span>LOCAL ROUTES</span></div><div><b>02</b><span>VEHICLE TYPES</span></div><div><b>3D</b><span>THIRD-PERSON VIEW</span></div></div></div>
      <div className="hero-car"><img src="/assets/mira-reference.jpg" alt="Daihatsu Mira reference"/><div className="hero-car-label"><b>YOUR CITY. YOUR RIDE.</b><span>Explore Karachi behind the wheel.</span></div></div>
      <footer className="landing-footer"><span>PAKISTAN • SINDH • KARACHI</span><span>DRIVE WITH CARE <ShieldCheck size={14}/></span></footer>
    </section>}
    {screen==="maps"&&<section className="selection-screen"><header className="subbar"><button className="back-btn" onClick={()=>setScreen("home")}><ChevronLeft/> BACK</button><div className="brand mini"><span className="brand-mark">K</span>KARACHI DRIVE</div><span className="step">01 / 02 <small>SELECT ROUTE</small></span></header><div className="selection-head"><div className="eyebrow">CHOOSE YOUR NEIGHBOURHOOD</div><h2>Pick your <em>route.</em></h2><p>Every area has its own road conditions, traffic and driving challenges.</p></div><div className="map-grid">{MAPS.map((m,i)=><button key={m.id} className={`map-card ${mapId===m.id?"selected":""}`} onClick={()=>setMapId(m.id)}><div className="map-image"><img src={m.preview} alt={`${m.name} reference`}/><span className="map-number">0{i+1}</span><span className="map-pin"><MapPin size={14}/></span></div><div className="map-info"><div><h3>{m.name}</h3><p>{m.subtitle}</p></div><span className="arrow">↗</span></div><div className="map-meta"><span>{m.limit?`LIMIT ${m.limit} KM/H`:"CAUTION DRIVE"}</span><span>{Math.round(m.traffic*100)}% TRAFFIC</span></div></button>)}</div><div className="selection-bottom"><div className="chosen"><span>SELECTED ROUTE</span><b>{map.name}</b></div><button className="primary-btn" onClick={()=>setScreen("garage")}>CHOOSE VEHICLE <span>→</span></button></div></section>}
    {screen==="garage"&&<section className="selection-screen garage-screen"><header className="subbar"><button className="back-btn" onClick={()=>setScreen("maps")}><ChevronLeft/> ROUTES</button><div className="brand mini"><span className="brand-mark">K</span>KARACHI DRIVE</div><span className="step">02 / 02 <small>YOUR VEHICLE</small></span></header><div className="selection-head"><div className="eyebrow">THE GARAGE • {map.name.toUpperCase()}</div><h2>Choose your <em>ride.</em></h2><p>Two familiar rides. Different handling, speed and feel.</p></div><div className="vehicle-grid">
      <button className={`vehicle-card ${vehicle==="car"?"selected":""}`} onClick={()=>setVehicle("car")}><div className="vehicle-photo"><img src="/assets/mira-reference.jpg" alt="Supplied Mira photo"/><span className="vehicle-tag">CITY HATCHBACK</span></div><div className="vehicle-desc"><div><h3>Daihatsu Mira</h3><p>Stable handling • handbrake drift on DHA</p></div><b>CAR</b></div></button>
      <button className={`vehicle-card ${vehicle==="bike"?"selected":""}`} onClick={()=>setVehicle("bike")}><div className="vehicle-photo bike-photo"><img src="/assets/cd70-reference.jpg" alt="Supplied CD70 photo"/><span className="vehicle-tag">COMMUTER MOTORCYCLE</span></div><div className="vehicle-desc"><div><h3>Honda CD70 style</h3><p>Lightweight • responsive steering</p></div><b>BIKE</b></div></button>
    </div><div className="garage-options"><button className={`option-pill ${!night?"active":""}`} onClick={()=>setNight(false)}><Sun size={16}/> DAY DRIVE</button><button className={`option-pill ${night?"active":""}`} onClick={()=>setNight(true)}><Moon size={16}/> NIGHT DRIVE</button><button className="option-pill" onClick={()=>setMuted(!muted)}>{muted?<VolumeX size={16}/>:<Volume2 size={16}/>} SOUND {muted?"OFF":"ON"}</button></div><div className="selection-bottom"><div className="chosen"><span>READY TO DRIVE</span><b>{vehicle==="car"?"Daihatsu Mira":"CD70"} • {map.name}</b></div><button className="primary-btn" onClick={start}><Play size={16} fill="currentColor"/> START GAME</button></div></section>}
    {screen==="drive"&&<section className="game-screen"><div className="game-canvas" ref={mount}></div><div className="game-top"><button className="hud-back" onClick={leave}><ChevronLeft size={16}/> EXIT</button><div className="hud-location"><MapPin size={14}/><b>{map.name}</b><span>• {night?"NIGHT DRIVE":"DAY DRIVE"}</span></div><button className="hud-icon" onClick={()=>setPaused(!paused)}>{paused?<Play size={17}/>:<Pause size={17}/>}</button></div><div className="hud-left"><div className="speed-card"><span><Gauge size={14}/> SPEED</span><b>{speed}<small>km/h</small></b><i>{map.limit?`LIMIT ${map.limit}`:"CAUTION"}</i></div><div className="score-card"><span><Trophy size={13}/> SAFE DRIVE SCORE</span><b>{score.toLocaleString()}</b><small>DISTANCE {distance} M</small></div></div><div className="hud-message">{message}</div><div className="hud-bottom"><div className="control-hint"><b>W A S D</b> DRIVE <span>•</span> <b>SPACE</b> BRAKE <span>•</span> <b>F</b> DRIFT <span>•</span> <b>R</b> RESET</div><div className="mobile-controls"><div className="steer-pad"><button onPointerDown={()=>hold("a",true)} onPointerUp={()=>hold("a",false)} onPointerLeave={()=>hold("a",false)}>◀</button><button onPointerDown={()=>hold("d",true)} onPointerUp={()=>hold("d",false)} onPointerLeave={()=>hold("d",false)}>▶</button></div><div className="pedals"><button onPointerDown={()=>hold("w",true)} onPointerUp={()=>hold("w",false)} onPointerLeave={()=>hold("w",false)}>GO</button><button onPointerDown={()=>hold("s",true)} onPointerUp={()=>hold("s",false)} onPointerLeave={()=>hold("s",false)}>BRAKE</button><button onPointerDown={()=>hold(" ",true)} onPointerUp={()=>hold(" ",false)} onPointerLeave={()=>hold(" ",false)}>HANDBRAKE</button>{map.drift&&vehicle==="car"&&<button onPointerDown={()=>hold("f",true)} onPointerUp={()=>hold("f",false)} onPointerLeave={()=>hold("f",false)}>DRIFT</button>}</div></div></div>
      {(paused||gameOver)&&<div className="game-overlay"><div className="overlay-panel"><div className="eyebrow">{gameOver?"DRIVE COMPLETE":"PAUSED"}</div><h2>{gameOver?"Run over.":"Take a breather."}</h2><p>{gameOver?message:"Your Karachi drive is paused."}</p><div className="overlay-actions"><button className="primary-btn" onClick={start}><RotateCcw size={16}/> {gameOver?"TRY AGAIN":"RESUME NEW RUN"}</button><button className="ghost-btn" onClick={leave}>CHANGE ROUTE</button></div></div></div>}
    </section>}
  </main>;
}