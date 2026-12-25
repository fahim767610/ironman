import { useGameStore, WeatherMode } from '../store';

/* ── Generic button ── */
function Btn({
  label, icon, sub, active, gold, dim, onMD, onMU, onClick,
}: {
  label: string; icon: string; sub?: string;
  active?: boolean; gold?: boolean; dim?: boolean;
  onMD?: ()=>void; onMU?: ()=>void; onClick?: ()=>void;
}) {
  return (
    <button
      className={`
        flex flex-col items-center justify-center w-[72px] h-[72px] rounded-2xl border-2 transition-all select-none backdrop-blur-md
        ${active && !gold  ? 'bg-cyan-400/20 border-cyan-400 text-cyan-300 shadow-[0_0_14px_rgba(0,220,255,0.5)]' : ''}
        ${active &&  gold  ? 'bg-amber-400/25 border-amber-400 text-amber-300 shadow-[0_0_14px_rgba(255,180,0,0.5)]' : ''}
        ${!active &&  gold ? 'bg-amber-900/30 border-amber-600/60 text-amber-400' : ''}
        ${!active && !gold ? 'bg-slate-900/70 border-slate-600/50 text-white' : ''}
        ${dim ? 'opacity-40 cursor-not-allowed' : 'hover:scale-105 active:scale-95 cursor-pointer'}
      `}
      onMouseDown={onMD} onMouseUp={onMU} onClick={onClick} disabled={dim}
    >
      <span className="text-[22px] mb-0.5 leading-none">{icon}</span>
      <span className="text-[9px] font-black tracking-widest uppercase">{label}</span>
      {sub && <span className="text-[7px] opacity-50 tracking-wider">{sub}</span>}
    </button>
  );
}

/* ── Thin bar ── */
function Bar({ val, max=100, color, bg='#1e2535', h=5 }: {
  val: number; max?: number; color: string; bg?: string; h?: number;
}) {
  const pct = Math.max(0, Math.min(100, (val/max)*100));
  return (
    <div className="relative w-full overflow-hidden rounded-full" style={{ height: h, background: bg }}>
      <div className="h-full rounded-full transition-all duration-200" style={{ width:`${pct}%`, background:color }} />
    </div>
  );
}

/* ── Circular gauge ── */
function Gauge({ val, label, color='#00cfff' }: { val:number; label:string; color?:string }) {
  const r = 22; const circ = 2*Math.PI*r;
  const dash = circ * (val/100);
  return (
    <div className="flex flex-col items-center gap-0.5">
      <div className="relative w-14 h-14">
        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
          <circle cx="28" cy="28" r={r} fill="none" stroke="#1e2535" strokeWidth="4" />
          <circle cx="28" cy="28" r={r} fill="none" stroke={color} strokeWidth="4"
            strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
            style={{ transition:'stroke-dasharray 0.3s ease' }} />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-white font-black text-xs">{Math.round(val)}</span>
        </div>
      </div>
      <span className="text-[8px] text-slate-500 tracking-widest">{label}</span>
    </div>
  );
}

/* ── Mini-map ── */
function MiniMap() {
  const { altitude, playerPos, drones } = useGameStore();
  const mapRadius = 56; // half of 112px
  const radarScale = 0.2; // how much world space fits in radar

  return (
    <div className="relative w-28 h-28 rounded-full border border-cyan-400/20 bg-slate-950/70 backdrop-blur-md overflow-hidden flex items-center justify-center">
      
      {/* Rotating Map Layer */}
      <div className="absolute inset-0" style={{ transform: `rotate(${playerPos.yaw}rad)` }}>
        {/* Grid lines */}
        <div className="absolute inset-0 opacity-10">
          {[1,2,3].map(i=>(
            <div key={`h${i}`} className="absolute left-0 right-0 border-t border-cyan-400" style={{top:`${i*25}%`}}/>
          ))}
          {[1,2,3].map(i=>(
            <div key={`v${i}`} className="absolute top-0 bottom-0 border-l border-cyan-400" style={{left:`${i*25}%`}}/>
          ))}
        </div>
        
        {/* Drones Blips */}
        {drones.filter(d => d.alive).map(d => {
          // Calculate relative position
          const dx = (d.position[0] - playerPos.x) * radarScale;
          const dz = (d.position[2] - playerPos.z) * radarScale;
          // Clamp to radar radius
          const dist = Math.sqrt(dx*dx + dz*dz);
          const maxDist = mapRadius - 4;
          const scale = dist > maxDist ? maxDist / dist : 1;
          const top = mapRadius + (dz * scale);
          const left = mapRadius + (dx * scale);
          
          return (
            <div key={d.id} className="absolute w-2 h-2 rounded-full bg-red-500 shadow-[0_0_6px_rgba(255,0,0,0.8)] animate-pulse"
              style={{ top: `${top}px`, left: `${left}px`, transform: 'translate(-50%, -50%)' }} />
          );
        })}
      </div>

      {/* Static Player Center */}
      <div className="relative z-10 flex flex-col items-center pointer-events-none">
        <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[8px] border-cyan-300 mb-1 drop-shadow-[0_0_4px_rgba(0,255,255,1)]" />
        <span className="text-cyan-400 text-[8px] font-bold tracking-wider bg-black/50 px-1 rounded">{Math.round(altitude)}m</span>
      </div>

      {/* Compass Directions (static) */}
      <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px] text-cyan-400/80 font-bold" style={{ transform: `rotate(${-playerPos.yaw}rad) translateY(-40px)` }}>N</div>
      
      {/* Radar sweep */}
      <div className="absolute inset-0 rounded-full border-2 border-dashed border-cyan-400/15 animate-spin" style={{animationDuration:'4s'}}/>
    </div>
  );
}

/* ── Reticle ── */
function Reticle({ beamActive }: { beamActive: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div className={`relative flex items-center justify-center transition-all duration-150 ${beamActive ? 'scale-125' : 'scale-100'}`}>
        {/* Outer ring */}
        <div className={`absolute w-20 h-20 rounded-full border ${beamActive ? 'border-cyan-400/80 shadow-[0_0_20px_rgba(0,220,255,0.6)]' : 'border-white/15'}`} />
        {/* Inner ring */}
        <div className={`absolute w-8 h-8 rounded-full border ${beamActive ? 'border-cyan-300/90' : 'border-white/30'}`} />
        {/* Cross hairs */}
        {[0,90,180,270].map(a=>(
          <div key={a} className="absolute w-6 h-px" style={{
            background: beamActive ? 'rgba(0,220,255,0.8)' : 'rgba(255,255,255,0.4)',
            transform: `rotate(${a}deg) translateX(16px)`,
          }} />
        ))}
        {/* Center dot */}
        <div className={`w-1.5 h-1.5 rounded-full ${beamActive ? 'bg-cyan-300 shadow-[0_0_6px_rgba(0,220,255,1)]' : 'bg-white/70'}`} />
        {/* Beam charging ring */}
        {beamActive && (
          <div className="absolute w-28 h-28 rounded-full border border-cyan-400/40 animate-ping" style={{animationDuration:'0.6s'}}/>
        )}
      </div>
    </div>
  );
}

export function UI() {
  const {
    altitude, isBoosting, isHovering, energy, health, shield,
    flightMode, setBoosting, setHovering, score, kills,
    paused, setPaused, weather, setWeather, beamActive, speed,
    firePulse
  } = useGameStore();

  const lowHP  = health < 30;
  const lowPwr = energy < 20;
  const weathers: WeatherMode[] = ['storm','clear','fog','sunset'];

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col" style={{fontFamily:"'Orbitron','Rajdhani',sans-serif"}}>

      {/* ════ TOP BAR ════ */}
      <div className="flex justify-between items-start px-5 pt-5">

        {/* Left — Suit info */}
        <div className="flex items-start gap-4">
          {/* Logo badge */}
          <div className="flex flex-col items-center">
            <svg width="38" height="38" viewBox="0 0 38 38" className="text-cyan-400">
              <polygon points="19,2 36,10 36,28 19,36 2,28 2,10"
                fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.8"/>
              <polygon points="19,8 30,14 30,24 19,30 8,24 8,14"
                fill="currentColor" opacity="0.2"/>
              <text x="19" y="23" textAnchor="middle" fill="currentColor" fontSize="12" fontWeight="900" fontFamily="Orbitron,sans-serif">T</text>
            </svg>
          </div>
          <div>
            <div className="text-cyan-400 font-black text-2xl tracking-[0.3em] leading-none">TITAN</div>
            <div className={`text-[11px] font-bold tracking-[0.5em] mt-0.5 ${
              flightMode==='BOOST' ? 'text-orange-400' :
              flightMode==='HOVER' ? 'text-cyan-300'   :
              flightMode==='DIVE'  ? 'text-red-400'    : 'text-slate-400'
            }`}>{flightMode}</div>
            {/* Stats */}
            <div className="mt-2 flex flex-col gap-1 w-44">
              <div className="flex items-center gap-2">
                <span className="text-[8px] text-slate-500 w-7">HP</span>
                <Bar val={health} color={lowHP ? '#ff2200' : '#00ff88'} />
                <span className="text-[8px] text-white w-6 text-right">{Math.round(health)}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[8px] text-slate-500 w-7">SHD</span>
                <Bar val={shield} color="#4488ff" />
                <span className="text-[8px] text-white w-6 text-right">{Math.round(shield)}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[8px] text-slate-500 w-7">PWR</span>
                <Bar val={energy} color={lowPwr ? '#ff6600' : '#00cfff'} />
                <span className="text-[8px] text-white w-6 text-right">{Math.round(energy)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right — Score + Kills + Pause */}
        <div className="flex items-start gap-3">
          <div className="text-right">
            <div className="text-[9px] text-slate-500 tracking-widest">SCORE</div>
            <div className="text-white font-black text-2xl tabular-nums" style={{textShadow:'0 0 15px rgba(0,200,255,0.4)'}}>
              {score.toLocaleString()}
            </div>
            <div className="text-[9px] text-slate-400 tracking-wider">
              <span className="text-red-400">●</span> {kills} KILLS
            </div>
          </div>
          <button
            className="pointer-events-auto bg-slate-900/70 backdrop-blur rounded-full p-2.5 border border-slate-600/50 hover:bg-slate-700 transition"
            onClick={()=>setPaused(!paused)}
          >
            {paused
              ? <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
              : <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
            }
          </button>
        </div>
      </div>

      {/* ════ RETICLE ════ */}
      <Reticle beamActive={beamActive} />

      {/* ════ BOTTOM BAR ════ */}
      <div className="mt-auto flex justify-between items-end px-5 pb-6">

        {/* Left column — Speed / Alt / Map */}
        <div className="flex flex-col gap-4">
          {/* Speed/alt digits */}
          <div>
            <div className="flex items-end gap-5 text-white font-black">
              <div>
                <div className="text-[52px] leading-none tabular-nums" style={{textShadow:'0 0 25px rgba(0,200,255,0.5)'}}>
                  {speed}
                </div>
                <div className="text-[9px] text-slate-400 tracking-[0.4em]">KM/H</div>
              </div>
              <div className="w-px h-12 bg-white/15 mb-2"/>
              <div>
                <div className="text-3xl leading-none tabular-nums text-slate-200">{altitude}</div>
                <div className="text-[9px] text-slate-400 tracking-[0.4em]">M ALT</div>
              </div>
            </div>
            {/* Speed bar */}
            <div className="mt-1 w-44">
              <Bar val={Math.min(100,speed/5)} color="#00cfff" h={3} />
            </div>
          </div>

          {/* Mini-map */}
          <MiniMap />

          {/* Weather toggle */}
          <div className="pointer-events-auto flex gap-1">
            {weathers.map(w=>(
              <button key={w}
                className={`text-[8px] font-bold tracking-wider px-2 py-1 rounded border transition ${
                  weather===w ? 'border-cyan-400 text-cyan-300 bg-cyan-400/15' : 'border-slate-600/40 text-slate-500 hover:border-slate-500'
                }`}
                onClick={()=>setWeather(w)}
              >
                {w==='storm'?'🌧':w==='clear'?'🌙':w==='fog'?'🌫':w==='sunset'?'🌅':''}
                <span className="ml-1 hidden sm:inline">{w.toUpperCase()}</span>
              </button>
            ))}
          </div>

          {/* Controls */}
          <div className="text-[9px] text-slate-600 leading-5 tracking-wide">
            <div>WASD · MOVE &nbsp;|&nbsp; SPACE · HOVER</div>
            <div>SHIFT · BOOST &nbsp;|&nbsp; Q/E · UP/DOWN</div>
            <div>F · BEAM &nbsp;|&nbsp; G · PULSE &nbsp;|&nbsp; R · MISSILE</div>
            <div>SCROLL · ZOOM &nbsp;|&nbsp; CLICK · LOCK MOUSE</div>
          </div>
        </div>

        {/* Right column — Action buttons */}
        <div className="pointer-events-auto flex flex-col gap-2.5">
          <div className="flex gap-2.5">
            <Btn label="BOOST" icon="🚀"  sub="SHIFT"
              active={isBoosting}
              onMD={()=>setBoosting(true)} onMU={()=>setBoosting(false)} />
            <Btn label="LOWER" icon="⬇"   sub="E"    onClick={()=>{}} />
            <Btn label="LIFT"  icon="⬆"   sub="SPACE"
              active={isHovering} onClick={()=>setHovering(!isHovering)} />
          </div>
          <div className="flex gap-2.5">
            <Btn label="MOVES"  icon="💨" sub="" onClick={()=>{}} />
            <Btn label="STRIKE" icon="👊" sub="" onClick={()=>{}} />
            <Btn label="BEAM"   icon="⚡" sub="F" gold active={beamActive} dim={lowPwr} onClick={()=>{}} />
          </div>
          <div className="flex gap-2.5">
            <Btn label="SKILLS"  icon="🔲" sub=""  onClick={()=>{}} />
            <Btn label="GUARD"   icon="🛡" sub=""  onClick={()=>{}} />
            <Btn label="PULSE"   icon="🎯" sub="G" gold dim={lowPwr} onClick={() => {
              if (energy >= 30) firePulse(useGameStore.getState().playerPos ? [useGameStore.getState().playerPos.x, altitude, useGameStore.getState().playerPos.z] : [0,0,0]);
            }} />
          </div>
          <div className="flex gap-2.5">
            <Btn label="MISSILE" icon="🚀" sub="R" gold dim={energy<25} onClick={()=>{
              // Missile fired via keyboard in player component for correct camera vector, UI button is just visual here
            }} />
            <div className="flex flex-col gap-1 ml-1">
              <Gauge val={energy} label="PWR"  color="#00cfff" />
            </div>
            <div className="flex flex-col gap-1">
              <Gauge val={health} label="HP"   color={lowHP ? '#ff2200' : '#00ff88'} />
            </div>
          </div>
        </div>
      </div>

      {/* ════ WARNINGS ════ */}
      {lowHP && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div className="animate-pulse text-red-400 font-black text-xl tracking-widest opacity-80 text-center">
            ⚠ CRITICAL DAMAGE ⚠
          </div>
        </div>
      )}
      {lowPwr && (
        <div className="absolute top-[55%] left-1/2 -translate-x-1/2 pointer-events-none">
          <div className="text-orange-400/70 font-bold text-xs tracking-widest animate-pulse">
            LOW POWER — WEAPONS OFFLINE
          </div>
        </div>
      )}

      {/* ════ PAUSE ════ */}
      {paused && (
        <div className="absolute inset-0 bg-black/75 backdrop-blur-md flex flex-col items-center justify-center pointer-events-auto z-50">
          {/* Corner decs */}
          {['top-5 left-5 border-l-2 border-t-2','top-5 right-5 border-r-2 border-t-2',
            'bottom-5 left-5 border-l-2 border-b-2','bottom-5 right-5 border-r-2 border-b-2'].map((cls,i)=>(
            <div key={i} className={`absolute w-10 h-10 border-cyan-400/40 ${cls}`}/>
          ))}
          <svg width="70" height="70" viewBox="0 0 70 70" className="text-cyan-400 mb-4">
            <polygon points="35,3 67,19 67,51 35,67 3,51 3,19" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.7"/>
            <polygon points="35,13 57,24 57,46 35,57 13,46 13,24" fill="currentColor" opacity="0.15"/>
            <text x="35" y="41" textAnchor="middle" fill="currentColor" fontSize="20" fontWeight="900" fontFamily="Orbitron,sans-serif">T</text>
          </svg>
          <div className="text-cyan-400 font-black text-5xl tracking-[0.4em] mb-1" style={{textShadow:'0 0 30px rgba(0,200,255,0.9)'}}>PAUSED</div>
          <div className="text-slate-500 text-xs tracking-[0.4em] mb-10">TITAN FLIGHT SYSTEM STANDBY</div>
          <div className="flex flex-col gap-3 w-56 text-center">
            <button
              className="bg-cyan-500/20 border-2 border-cyan-400 text-cyan-300 font-black tracking-widest py-3 rounded-xl hover:bg-cyan-500/35 transition text-base"
              onClick={()=>setPaused(false)}
            >▶ RESUME</button>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-x-10 gap-y-1 text-[9px] text-slate-600 tracking-wider">
            <span>WASD</span><span>MOVE</span>
            <span>SPACE</span><span>HOVER</span>
            <span>SHIFT</span><span>BOOST</span>
            <span>Q / E</span><span>UP / DOWN</span>
            <span>F (hold)</span><span>REPULSOR BEAM</span>
            <span>G</span><span>PULSE STRIKE</span>
            <span>R</span><span>MISSILE</span>
            <span>MOUSE</span><span>CAMERA LOOK</span>
            <span>SCROLL</span><span>ZOOM</span>
            <span>CLICK</span><span>LOCK CURSOR</span>
          </div>
        </div>
      )}
    </div>
  );
}
