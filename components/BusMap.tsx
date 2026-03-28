
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { BusFront, Navigation, Users, Clock, RefreshCw, X as XIcon, MapPin, ChevronRight, ArrowDown } from 'lucide-react';
import { Bus, Corridor } from '../types';

interface BusMapProps {
  onRouteSelect?: (c: Corridor) => void;
}

const BusMap: React.FC<BusMapProps> = ({ onRouteSelect }) => {
  const [buses, setBuses] = useState<Bus[]>([
    { id: 'ABJ-415-K1', route: Corridor.KUJE_CBD, lat: 35, lng: 25, totalSeats: 52, occupiedSeats: 8, eta: 4 },
    { id: 'ABJ-102-G5', route: Corridor.GWAGWALADA_CBD, lat: 60, lng: 40, totalSeats: 52, occupiedSeats: 52, eta: 11 },
    { id: 'ABJ-305-N2', route: Corridor.NYANYA_CBD, lat: 45, lng: 75, totalSeats: 52, occupiedSeats: 28, eta: 7 },
    { id: 'ABJ-808-S1', route: Corridor.SULEJA_CBD, lat: 20, lng: 45, totalSeats: 52, occupiedSeats: 45, eta: 18 },
  ]);

  const [selectedBus, setSelectedBus] = useState<Bus | null>(null);
  const [selectedStop, setSelectedStop] = useState<{name: string, corridor: Corridor} | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<string>(new Date().toLocaleTimeString());

  const [pullOffset, setPullOffset] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const startY = useRef(0);
  const PULL_THRESHOLD = 100;

  const syncTransitGrid = useCallback(() => {
    setIsSyncing(true);
    setTimeout(() => {
      setBuses(prev => prev.map(bus => {
        const drift = (Math.random() - 0.5) * 2;
        return {
          ...bus,
          lat: Math.min(95, Math.max(5, bus.lat + drift)),
          lng: Math.min(95, Math.max(5, bus.lng + drift)),
          eta: Math.max(1, bus.eta + (Math.random() > 0.8 ? -1 : 0))
        };
      }));
      setIsSyncing(false);
      setLastSync(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 800);
  }, []);

  useEffect(() => {
    const pollInterval = setInterval(syncTransitGrid, 15000);
    return () => clearInterval(pollInterval);
  }, [syncTransitGrid]);

  const handleTouchStart = (e: React.TouchEvent) => { startY.current = e.touches[0].pageY; setIsPulling(true); };
  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isPulling) return;
    const diff = e.touches[0].pageY - startY.current;
    if (diff > 0) setPullOffset(Math.min(diff * 0.4, PULL_THRESHOLD + 20));
  };
  const handleTouchEnd = () => { if (pullOffset >= PULL_THRESHOLD) syncTransitGrid(); setPullOffset(0); setIsPulling(false); };

  const getOccupancyStyles = (bus: Bus) => {
    const ratio = bus.occupiedSeats / bus.totalSeats;
    if (ratio >= 1) return { color: 'bg-red-500', glow: 'shadow-red-500/40', text: 'Full' };
    if (ratio > 0.7) return { color: 'bg-amber-500', glow: 'shadow-amber-500/40', text: 'Busy' };
    return { color: 'bg-[#0A1128]', glow: 'shadow-emerald-500/20', text: 'Available' };
  };

  return (
    <div 
      className="relative w-full h-full bg-[#EBF1F5] overflow-hidden select-none" 
      onClick={() => { setSelectedBus(null); setSelectedStop(null); }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div 
        className="absolute top-0 left-0 right-0 z-[60] flex justify-center pointer-events-none transition-transform duration-200"
        style={{ transform: `translateY(${pullOffset - 70}px)` }}
      >
        <div className={`w-12 h-12 bg-white rounded-full shadow-2xl flex items-center justify-center border border-slate-100 transition-all ${pullOffset >= PULL_THRESHOLD ? 'scale-110 border-[#38e07b]' : ''}`}>
          {isSyncing ? <RefreshCw className="w-5 h-5 text-[#38e07b] animate-spin" /> : <ArrowDown className={`w-5 h-5 text-slate-400 ${pullOffset >= PULL_THRESHOLD ? 'rotate-180 text-[#38e07b]' : ''}`} />}
        </div>
      </div>

      {(selectedBus || selectedStop) && <div className="absolute inset-0 bg-black/20 backdrop-blur-[2px] z-[45] transition-all duration-300" />}

      <div className="absolute top-28 left-4 right-4 z-40 pointer-events-none flex justify-between">
         <div className="bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-2xl shadow-lg border border-white flex items-center gap-2 pointer-events-auto">
            <div className={`w-2 h-2 rounded-full ${isSyncing ? 'bg-[#38e07b] animate-ping' : 'bg-[#38e07b]'}`} />
            <span className="text-[9px] font-black uppercase tracking-widest text-[#0A1128]">{isSyncing ? 'Syncing...' : 'Live Grid'}</span>
         </div>
         <div className="bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-2xl shadow-lg border border-white flex items-center gap-2 pointer-events-auto">
            <Clock className="w-3 h-3 text-slate-400" />
            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{lastSync}</span>
         </div>
      </div>

      <div className="absolute inset-0 opacity-[0.04] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#0A1128 1.5px, transparent 1.5px)', backgroundSize: '40px 40px' }} />

      <MapLandmark x={50} y={44} name="CBD Central Hub" active onClick={() => setSelectedStop({name: "CBD Central Hub", corridor: Corridor.KUJE_CBD})} />
      <MapLandmark x={18} y={25} name="Kuje Terminal" onClick={() => setSelectedStop({name: "Kuje Terminal", corridor: Corridor.KUJE_CBD})} />
      <MapLandmark x={82} y={55} name="Nyanya Park" onClick={() => setSelectedStop({name: "Nyanya Park", corridor: Corridor.NYANYA_CBD})} />
      <MapLandmark x={35} y={75} name="Lugbe City Gate" onClick={() => setSelectedStop({name: "Lugbe City Gate", corridor: Corridor.AIRPORT_CBD})} />

      {buses.map(bus => {
        const styles = getOccupancyStyles(bus);
        return (
          <div 
            key={bus.id}
            className="absolute transform -translate-x-1/2 -translate-y-1/2 transition-all duration-[5000ms] ease-linear z-30"
            style={{ left: `${bus.lng}%`, top: `${bus.lat}%` }}
            onClick={(e) => { e.stopPropagation(); setSelectedStop(null); setSelectedBus(bus); }}
          >
            <div className="relative flex flex-col items-center group cursor-pointer scale-90 hover:scale-105 transition-transform">
               <div className={`w-12 h-12 rounded-[1.5rem] shadow-2xl flex items-center justify-center border-2 border-white transition-all relative z-10 ${styles.color} ${styles.glow}`}>
                  <BusFront className="w-6 h-6 text-[#38e07b]" />
               </div>
               <div className="mt-2 bg-white px-2.5 py-1 rounded-xl shadow-xl border border-slate-100">
                  <span className="text-[10px] font-black text-[#0A1128] uppercase">{bus.route.split(' ↔ ')[0]}</span>
               </div>
            </div>
          </div>
        );
      })}

      {selectedBus && (
        <div className="fixed inset-x-0 bottom-0 z-[200] px-4 pb-10 animate-in slide-in-from-bottom duration-500" onClick={(e) => e.stopPropagation()}>
          <div className="max-w-sm mx-auto bg-white rounded-[3rem] shadow-2xl p-8 border border-slate-100 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#38e07b]" />
            <div className="flex justify-between items-start mb-6">
              <div className="flex items-center gap-5">
                <div className={`w-14 h-14 rounded-3xl flex items-center justify-center text-[#38e07b] ${getOccupancyStyles(selectedBus).color}`}><BusFront className="w-7 h-7" /></div>
                <div><h4 className="text-xl font-black text-[#0A1128]">{selectedBus.route}</h4><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{selectedBus.id}</p></div>
              </div>
              <button onClick={() => setSelectedBus(null)} className="p-3 bg-slate-50 rounded-2xl"><XIcon className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="grid grid-cols-2 gap-4 mb-6">
               <div className="bg-slate-50 p-5 rounded-[2rem] border border-slate-100">
                  <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Grid ETA</p>
                  <p className="text-2xl font-black text-[#0A1128]">{selectedBus.eta} <span className="text-sm">min</span></p>
               </div>
               <div className="bg-slate-50 p-5 rounded-[2rem] border border-slate-100">
                  <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Seats</p>
                  <p className="text-2xl font-black text-[#0A1128]">{selectedBus.totalSeats - selectedBus.occupiedSeats}</p>
               </div>
            </div>
            <button onClick={() => onRouteSelect?.(selectedBus.route)} className="w-full bg-[#0A1128] text-[#38e07b] py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 active:scale-95 transition-all">View Corridor Tracking <Navigation className="w-4 h-4" /></button>
          </div>
        </div>
      )}

      {selectedStop && (
        <div className="fixed inset-x-0 bottom-0 z-[200] px-4 pb-10 animate-in slide-in-from-bottom duration-500" onClick={(e) => e.stopPropagation()}>
          <div className="max-w-sm mx-auto bg-[#0A1128] rounded-[3rem] shadow-2xl border border-white/5 flex flex-col overflow-hidden">
             <div className="p-8 pb-4 flex justify-between items-center border-b border-white/5">
                <div className="flex items-center gap-4">
                   <div className="w-12 h-12 bg-[#38e07b] rounded-2xl flex items-center justify-center text-[#0A1128]"><MapPin className="w-6 h-6" /></div>
                   <div><h4 className="text-lg font-black text-white">{selectedStop.name}</h4><p className="text-[9px] font-black text-[#38e07b] uppercase mt-1">Terminal Arrivals</p></div>
                </div>
                <button onClick={() => setSelectedStop(null)} className="p-3 bg-white/5 rounded-2xl"><XIcon className="w-5 h-5 text-white/40" /></button>
             </div>
             <div className="p-4 space-y-2 max-h-[280px] overflow-y-auto hide-scrollbar">
                {buses.map((bus, idx) => (
                    <div key={bus.id} className="bg-white/5 p-4 rounded-[1.5rem] flex items-center justify-between border border-white/[0.03]">
                       <div className="flex items-center gap-4">
                          <div className={`w-1.5 h-10 rounded-full ${idx === 0 ? 'bg-[#38e07b]' : 'bg-white/10'}`} />
                          <div><p className="text-[10px] font-black text-white/40 uppercase tracking-widest leading-none mb-1">{bus.id}</p><h5 className="text-sm font-black text-white">{bus.route}</h5></div>
                       </div>
                       <div className="bg-[#38e07b]/10 px-4 py-2 rounded-xl flex items-center gap-1 border border-[#38e07b]/20">
                          <span className="text-lg font-black text-[#38e07b] tabular-nums">{bus.eta}m</span>
                       </div>
                    </div>
                ))}
             </div>
             <button onClick={() => onRouteSelect?.(selectedStop.corridor)} className="m-6 mt-2 bg-white text-[#0A1128] py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 active:scale-95 transition-all">Full Corridor Map <ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>
      )}

      <div className="absolute top-56 right-6 flex flex-col gap-4 z-40">
         <button onClick={(e) => { e.stopPropagation(); syncTransitGrid(); }} className="w-14 h-14 bg-white/90 backdrop-blur-md rounded-2xl shadow-2xl flex items-center justify-center border border-white active:scale-90 transition-all pointer-events-auto">
            <RefreshCw className={`w-7 h-7 text-slate-300 ${isSyncing ? 'animate-spin' : ''}`} />
         </button>
      </div>
    </div>
  );
};

const MapLandmark = ({ x, y, name, active, onClick }: { x: number, y: number, name: string, active?: boolean, onClick: () => void }) => (
  <div 
    className="absolute flex flex-col items-center transform -translate-x-1/2 -translate-y-1/2 z-10 cursor-pointer group" 
    style={{ left: `${x}%`, top: `${y}%` }}
    onClick={(e) => { e.stopPropagation(); onClick(); }}
  >
     <div className="relative">
        {active && <div className="absolute inset-0 bg-[#38e07b] rounded-full animate-ping opacity-20 scale-150" />}
        <div className={`w-4 h-4 rounded-full mb-2 border-4 border-white shadow-2xl transition-all group-hover:scale-125 ${active ? 'bg-[#38e07b]' : 'bg-[#0A1128]'}`} />
     </div>
     <span className="text-[8px] font-black uppercase tracking-[0.2em] text-[#0A1128] bg-white/60 px-2 py-1 rounded-lg backdrop-blur-md border border-white/50">{name}</span>
  </div>
);

export default BusMap;
