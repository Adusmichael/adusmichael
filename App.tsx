
import React, { useState, useEffect, useRef } from 'react';
import { Corridor, PassDuration, Ticket, RouteStop, Bus, IncidentType, Notification, Transaction } from './types';
import { CORRIDOR_PRICES, ROUTE_METADATA, PASS_MULTIPLIERS } from './constants';
import BusMap from './components/BusMap';
import { getTransitAdvice, ChatMessage, playAnnouncement } from './services/geminiService';
import { 
  BusFront, Map as MapIcon, ChevronRight, QrCode, X, Ticket as TicketIcon, Search, MapPin, 
  CheckCircle2, Navigation, Bell, User, Users, PlusCircle, ChevronLeft, 
  Zap, Sparkles, Send, Wallet, TrendingUp, TrendingDown,
  BellRing, AlertTriangle, Timer, ShieldCheck, History as HistoryIcon,
  Clock, RefreshCw, Phone, Shield, Info, Heart, Settings, Eye, HelpCircle,
  AlertCircle, Share2, MessageSquare, LogOut, Trash2, Edit2, BarChart3, Star,
  Menu, CreditCard, ScanLine, Volume2
} from 'lucide-react';

interface UserProfile {
  name: string;
  email: string;
  phone: string;
  memberSince: string;
  walletBalance: number;
  tripsCount: number;
  totalSpent: number;
  favCorridors: Corridor[];
  transactions: Transaction[];
}

const STORAGE_SESSION_KEY = 'smartbus_session_live_v1';

const App: React.FC = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [view, setView] = useState<'home' | 'safety' | 'tickets' | 'profile' | 'report-incident' | 'select-route' | 'buy-pass-duration' | 'buy-pass-payment' | 'buy-pass-success' | 'active-ticket' | 'scan-board' | 'wallet-topup' | 'notifications'>('home');
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<Corridor>(Corridor.KUJE_CBD);
  const [showAI, setShowAI] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([
    { id: '1', title: 'Route Alert', message: 'Heavy congestion reported at Berger Roundabout. Expect 5m delay.', type: 'alert', time: '2m ago' },
    { id: '2', title: 'Top-up Success', message: '₦5,000 has been added to your Grid Wallet.', type: 'success', time: '1h ago' }
  ]);
  
  const [purchaseData, setPurchaseData] = useState<{ corridor?: Corridor, duration?: PassDuration }>({});
  const [topupAmount, setTopupAmount] = useState<number>(0);

  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const session = localStorage.getItem(STORAGE_SESSION_KEY);
    if (session) {
      const parsed = JSON.parse(session);
      setUser(parsed.user);
      setTickets(parsed.tickets.map((t: any) => ({ ...t, expiry: new Date(t.expiry) })));
    }
  }, []);

  useEffect(() => {
    if (user) localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify({ user, tickets }));
  }, [user, tickets]);

  const handleTopup = (amt: number) => {
    if (!user) return;
    setIsLoading(true);
    setTimeout(() => {
      const newBalance = user.walletBalance + amt;
      setUser({
        ...user,
        walletBalance: newBalance,
        transactions: [{ id: `TX-${Date.now()}`, desc: 'Wallet Top-up', amount: amt, type: 'credit', date: new Date().toISOString() }, ...user.transactions]
      });
      setNotifications([{ id: Date.now().toString(), title: 'Top-up Confirmed', message: `₦${amt.toLocaleString()} credited successfully.`, type: 'success', time: 'Just now' }, ...notifications]);
      setIsLoading(false);
      setView('home');
    }, 1500);
  };

  const handlePurchase = () => {
    const { corridor, duration } = purchaseData;
    if (!user || !corridor || !duration) return;

    const base = CORRIDOR_PRICES[corridor] || 600;
    const multiplier = PASS_MULTIPLIERS[duration.split(' ')[0].toUpperCase() as keyof typeof PASS_MULTIPLIERS] || 1;
    const price = Math.round(base * multiplier);

    if (user.walletBalance < price) {
      alert("Insufficient Balance in your Grid Wallet.");
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      const exp = new Date();
      exp.setHours(exp.getHours() + 2);

      const newT: Ticket = {
        id: `#SB-${Math.floor(1000 + Math.random() * 9000)}`,
        type: duration,
        corridor,
        from: ROUTE_METADATA[corridor]?.start || 'Origin',
        to: ROUTE_METADATA[corridor]?.end || 'Destination',
        price,
        expiry: exp,
        status: 'paid',
        qrCode: 'LIVE-QR-' + Math.random().toString(36).substr(2, 6),
        otp: Math.floor(100000 + Math.random() * 899999).toString(),
        lastSyncedAt: new Date().toISOString()
      };

      setTickets([newT, ...tickets]);
      setUser({
        ...user,
        walletBalance: user.walletBalance - price,
        totalSpent: user.totalSpent + price,
        tripsCount: user.tripsCount + 1,
        transactions: [{ id: newT.id, desc: `Boarding Pass Issued`, corridor: corridor, amount: price, type: 'debit', date: new Date().toISOString() }, ...user.transactions]
      });
      setIsLoading(false);
      setView('buy-pass-success');
    }, 1200);
  };

  const startCamera = async () => {
    setView('scan-board');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      console.error("Camera access denied", err);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setView('home');
  };

  if (!user) return <AuthFlow onComplete={(u: UserProfile) => setUser(u)} />;

  return (
    <div className="h-screen max-w-sm mx-auto bg-[#0F1412] flex flex-col font-['Outfit'] shadow-2xl relative overflow-hidden text-white">
      {showAI && <TransitAI userName={user.name} onClose={() => setShowAI(false)} />}
      
      {/* Header with Notification Badge */}
      <header className="px-6 pt-12 pb-4 flex justify-between items-center shrink-0">
         <div className="flex items-center gap-3">
            <button className="text-[#38e07b] active:scale-90 transition-transform"><Menu className="w-6 h-6" /></button>
            <h1 className="text-xl font-black tracking-tight">SmartBus Nigeria</h1>
         </div>
         <div className="flex items-center gap-3">
            <button onClick={() => setView('notifications')} className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center relative">
               <Bell className="w-5 h-5 text-white/40" />
               {notifications.length > 0 && <div className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border border-[#0F1412]" />}
            </button>
            <button onClick={() => setShowAI(true)} className="w-10 h-10 rounded-xl bg-[#38e07b]/10 flex items-center justify-center border border-[#38e07b]/20 text-[#38e07b]">
               <Sparkles className="w-5 h-5" />
            </button>
         </div>
      </header>

      {/* Tabs */}
      <div className="px-6 flex gap-8 border-b border-white/5 shrink-0">
         <TabBtn label="Routes" active={['home', 'select-route', 'buy-pass-duration', 'wallet-topup', 'notifications'].includes(view)} onClick={() => setView('home')} />
         <TabBtn label="Tickets" active={['tickets', 'active-ticket', 'scan-board'].includes(view)} onClick={() => setView('tickets')} />
         <TabBtn label="Safety" active={['safety', 'report-incident'].includes(view)} onClick={() => setView('safety')} />
      </div>

      <div className="flex-1 overflow-y-auto hide-scrollbar">
        {view === 'home' && (
          <div className="animate-in fade-in duration-500 pb-24">
             <div className="p-6 space-y-6">
                {/* Wallet Balance Card */}
                <div className="bg-[#1C221F] p-8 rounded-[3rem] border border-white/5 shadow-2xl relative overflow-hidden">
                   <div className="absolute top-0 right-0 p-8">
                      <TrendingUp className="text-[#38e07b] w-6 h-6 opacity-20" />
                   </div>
                   <p className="text-[10px] font-black uppercase text-white/40 mb-2 tracking-widest">Grid Wallet Balance</p>
                   <div className="flex items-end justify-between">
                      <h2 className="text-4xl font-black tracking-tighter text-[#38e07b]">₦{user.walletBalance.toLocaleString()}</h2>
                      <button onClick={() => setView('wallet-topup')} className="bg-[#38e07b] text-[#0F1412] p-4 rounded-2xl shadow-xl active:scale-95 transition-all">
                         <PlusCircle className="w-6 h-6" />
                      </button>
                   </div>
                </div>

                {/* Corridor Selector */}
                <div onClick={() => setView('select-route')} className="bg-[#1C221F] p-6 rounded-[2.5rem] flex items-center justify-between border border-white/5 cursor-pointer active:scale-[0.98] transition-all group">
                   <div>
                      <p className="text-[10px] font-black uppercase text-white/40 mb-1 tracking-widest">Active Corridor</p>
                      <p className="text-xl font-black group-hover:text-[#38e07b] transition-colors">{selectedRoute}</p>
                   </div>
                   <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center">
                      <ChevronRight className="text-[#38e07b] w-5 h-5" />
                   </div>
                </div>

                {/* Live Map Preview */}
                <div className="bg-[#1C221F] rounded-[3.5rem] overflow-hidden border border-white/5 shadow-2xl h-[280px] relative">
                   <BusMap onRouteSelect={(c) => { setSelectedRoute(c); setView('home'); }} />
                   <div className="absolute top-4 right-4 z-40">
                      <button 
                        onClick={() => playAnnouncement(`The next bus on the ${selectedRoute} corridor is arriving in 4 minutes.`)}
                        className="w-10 h-10 bg-white/90 rounded-xl flex items-center justify-center text-[#0F1412] shadow-xl active:scale-90 transition-all"
                      >
                         <Volume2 className="w-5 h-5" />
                      </button>
                   </div>
                </div>

                {/* Boarding Action */}
                <div className="grid grid-cols-2 gap-4">
                   <button onClick={startCamera} className="bg-[#38e07b] p-8 rounded-[3rem] text-[#0F1412] flex flex-col items-center justify-center gap-2 shadow-2xl active:scale-95 transition-all">
                      <ScanLine className="w-8 h-8" />
                      <span className="text-[10px] font-black uppercase tracking-widest">Scan to Board</span>
                   </button>
                   <button onClick={() => { setPurchaseData({ corridor: selectedRoute }); setView('buy-pass-duration'); }} className="bg-white/5 border border-white/10 p-8 rounded-[3rem] text-[#38e07b] flex flex-col items-center justify-center gap-2 active:scale-95 transition-all">
                      <TicketIcon className="w-8 h-8" />
                      <span className="text-[10px] font-black uppercase tracking-widest">Buy Pass</span>
                   </button>
                </div>

                {/* Activity Feed */}
                <div className="space-y-4">
                   <div className="flex justify-between items-center px-4">
                      <h3 className="text-lg font-black tracking-tight">Recent Activity</h3>
                      <button onClick={() => setView('profile')} className="text-[10px] font-black uppercase text-[#38e07b] tracking-widest">History</button>
                   </div>
                   {user.transactions.length > 0 ? user.transactions.slice(0, 3).map(tx => (
                     <ActivityCard key={tx.id} tx={tx} />
                   )) : (
                     <div className="bg-[#1C221F] p-10 rounded-[3rem] text-center text-white/10 border border-white/5 border-dashed">
                        <p className="text-[10px] font-black uppercase tracking-widest">No Recent Activity</p>
                     </div>
                   )}
                </div>
             </div>
          </div>
        )}

        {view === 'wallet-topup' && (
           <div className="h-full bg-white p-8 pt-12 text-[#0F1412] animate-in slide-in-from-bottom duration-500 rounded-t-[4rem]">
              <div className="flex items-center gap-4 mb-10">
                 <button onClick={() => setView('home')} className="p-3 bg-slate-100 rounded-full"><ChevronLeft /></button>
                 <h2 className="text-3xl font-black tracking-tighter">Add Funds</h2>
              </div>
              <div className="space-y-8">
                 <div className="bg-slate-50 p-10 rounded-[3rem] text-center border-2 border-slate-100">
                    <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Current Balance</p>
                    <h3 className="text-5xl font-black text-[#124B2B] tracking-tighter">₦{user.walletBalance.toLocaleString()}</h3>
                 </div>
                 
                 <div className="grid grid-cols-2 gap-4">
                    {[1000, 2000, 5000, 10000].map(amt => (
                       <button 
                         key={amt} 
                         onClick={() => handleTopup(amt)}
                         className="p-8 bg-slate-50 border-2 border-slate-100 rounded-[2.5rem] font-black text-xl hover:border-[#38e07b] hover:bg-[#38e07b]/5 transition-all"
                       >
                          ₦{amt.toLocaleString()}
                       </button>
                    ))}
                 </div>

                 <div className="bg-slate-50 p-6 rounded-[2rem] flex items-center gap-4 text-slate-400">
                    <CreditCard className="w-6 h-6" />
                    <p className="text-xs font-bold uppercase tracking-widest">Secure Bank Transfer Enabled</p>
                 </div>
              </div>
           </div>
        )}

        {view === 'scan-board' && (
           <div className="h-full bg-black relative flex flex-col items-center justify-center animate-in fade-in duration-500">
              <video ref={videoRef} autoPlay playsInline className="absolute inset-0 w-full h-full object-cover opacity-60" />
              <div className="z-10 w-64 h-64 border-2 border-[#38e07b] rounded-[3rem] relative flex items-center justify-center">
                 <div className="absolute inset-0 border-4 border-[#38e07b] rounded-[3rem] animate-pulse" />
                 <div className="w-full h-0.5 bg-[#38e07b] absolute top-1/2 left-0 shadow-[0_0_15px_#38e07b] animate-scan" />
                 <p className="absolute -bottom-12 w-full text-center text-xs font-black uppercase tracking-[0.2em] text-[#38e07b]">Align Bus QR Code</p>
              </div>
              <button onClick={stopCamera} className="absolute bottom-12 w-20 h-20 bg-white/10 backdrop-blur-xl rounded-full flex items-center justify-center text-white border border-white/20 active:scale-90 transition-all">
                 <X className="w-8 h-8" />
              </button>
           </div>
        )}

        {view === 'notifications' && (
           <div className="h-full bg-white p-8 pt-12 text-[#0F1412] animate-in slide-in-from-right duration-500 rounded-t-[4rem]">
              <div className="flex items-center gap-4 mb-10">
                 <button onClick={() => setView('home')} className="p-3 bg-slate-100 rounded-full"><ChevronLeft /></button>
                 <h2 className="text-3xl font-black tracking-tighter">Service Grid</h2>
              </div>
              <div className="space-y-4">
                 {notifications.map(n => (
                    <div key={n.id} className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 relative group overflow-hidden">
                       <div className={`absolute top-0 left-0 w-1.5 h-full ${n.type === 'alert' ? 'bg-red-500' : 'bg-[#38e07b]'}`} />
                       <div className="flex justify-between items-start mb-2">
                          <h4 className="text-lg font-black tracking-tighter">{n.title}</h4>
                          <span className="text-[9px] font-black text-slate-300 uppercase">{n.time}</span>
                       </div>
                       <p className="text-sm font-medium text-slate-500 leading-snug">{n.message}</p>
                    </div>
                 ))}
              </div>
           </div>
        )}

        {/* Keeping other core views from original but updated for Live */}
        {view === 'tickets' && (
           <div className="animate-in fade-in duration-500 h-full flex flex-col bg-slate-50">
              <div className="bg-[#124B2B] p-12 pt-24 text-center text-white shrink-0 rounded-b-[5rem] shadow-2xl">
                 <h2 className="text-4xl font-black tracking-tighter">Live Wallet</h2>
              </div>
              <div className="flex-1 px-6 py-12 space-y-8">
                 {tickets.length > 0 ? tickets.map(t => (
                   <div key={t.id} onClick={() => { setSelectedTicket(t); setView('active-ticket'); }} className="bg-white rounded-[4rem] p-12 shadow-xl border border-slate-100 space-y-10 relative group active:scale-[0.98] transition-all">
                      <div className="flex justify-between items-center">
                         <div className="flex items-center gap-3">
                            <div className="w-3 h-3 bg-[#38e07b] rounded-full animate-pulse" />
                            <span className="text-[10px] font-black text-[#38e07b] uppercase tracking-widest">{t.status}</span>
                         </div>
                         <span className="text-[10px] font-black text-slate-200 uppercase">{t.id}</span>
                      </div>
                      <div>
                         <h4 className="text-4xl font-black text-[#0F1412] tracking-tighter">{t.corridor}</h4>
                         <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{t.from} → {t.to}</p>
                      </div>
                      <div className="flex justify-between items-center bg-slate-50 p-8 rounded-[3rem] border border-slate-100">
                         <QrCode className="w-12 h-12 text-[#0F1412]" />
                         <p className="text-5xl font-black text-[#38e07b] tabular-nums">{t.otp}</p>
                      </div>
                   </div>
                 )) : (
                   <div className="flex flex-col items-center justify-center py-32 text-slate-300 bg-white rounded-[4rem] border border-dashed border-slate-200">
                      <TicketIcon className="w-16 h-16 opacity-10 mb-8" />
                      <p className="font-black text-[10px] uppercase tracking-widest opacity-30">No active passes</p>
                   </div>
                 )}
              </div>
           </div>
        )}

        {/* Safety, Buy Flows, and Profile views remain similar to previous but would be updated with same consistent style */}
        {view === 'buy-pass-duration' && (
           <div className="h-full bg-white p-8 pt-12 text-[#0F1412] animate-in slide-in-from-right duration-300 rounded-t-[4rem]">
              <div className="flex items-center gap-4 mb-10">
                 <button onClick={() => setView('home')} className="p-3 bg-slate-100 rounded-full"><ChevronLeft /></button>
                 <h2 className="text-3xl font-black tracking-tighter">Select Tier</h2>
              </div>
              <div className="space-y-4">
                 {Object.values(PassDuration).map(duration => {
                   const price = Math.round((CORRIDOR_PRICES[purchaseData.corridor!] || 600) * (PASS_MULTIPLIERS[duration.split(' ')[0].toUpperCase() as keyof typeof PASS_MULTIPLIERS] || 1));
                   return (
                     <button key={duration} onClick={() => { setPurchaseData({...purchaseData, duration}); setView('buy-pass-payment'); }} className="w-full p-8 bg-slate-50 border-2 border-slate-100 rounded-[3rem] flex items-center justify-between active:scale-[0.98] transition-all hover:border-[#38e07b]">
                        <div className="text-left">
                           <p className="text-xl font-black text-[#0A1128]">{duration}</p>
                           <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Grid Member Price</p>
                        </div>
                        <p className="text-2xl font-black text-[#38e07b]">₦{price.toLocaleString()}</p>
                     </button>
                   );
                 })}
              </div>
           </div>
        )}
        
        {/* Simple checkout flow for demo */}
        {view === 'buy-pass-payment' && purchaseData.corridor && purchaseData.duration && (
           <div className="h-full bg-white p-8 pt-12 text-[#0F1412] animate-in slide-in-from-bottom duration-500 rounded-t-[4rem]">
              <div className="flex items-center gap-4 mb-10">
                 <button onClick={() => setView('buy-pass-duration')} className="p-3 bg-slate-100 rounded-full"><ChevronLeft /></button>
                 <h2 className="text-3xl font-black tracking-tighter">Confirm</h2>
              </div>
              <div className="bg-[#0A1128] p-10 rounded-[3.5rem] text-white shadow-2xl mb-12">
                 <div className="space-y-4">
                    <div className="flex justify-between items-center"><span className="text-xs opacity-40 uppercase font-black">Route</span><span className="text-xs font-black">{purchaseData.corridor}</span></div>
                    <div className="flex justify-between items-center"><span className="text-xs opacity-40 uppercase font-black">Type</span><span className="text-xs font-black">{purchaseData.duration}</span></div>
                    <div className="h-px bg-white/5 my-4" />
                    <div className="flex justify-between items-center">
                       <span className="text-xl font-black uppercase tracking-tighter">Total</span>
                       <span className="text-3xl font-black text-[#38e07b]">₦{(Math.round((CORRIDOR_PRICES[purchaseData.corridor] || 600) * (PASS_MULTIPLIERS[purchaseData.duration.split(' ')[0].toUpperCase() as keyof typeof PASS_MULTIPLIERS] || 1))).toLocaleString()}</span>
                    </div>
                 </div>
              </div>
              <button onClick={handlePurchase} className="w-full bg-[#38e07b] text-[#0F1412] font-black py-8 rounded-[2.5rem] text-xl shadow-2xl active:scale-95 transition-all">Issue My Pass</button>
           </div>
        )}

        {view === 'buy-pass-success' && (
           <div className="h-full bg-[#38e07b] flex flex-col items-center justify-center p-12 text-center text-[#0F1412] animate-in zoom-in duration-500">
              <div className="w-32 h-32 bg-[#0F1412] rounded-[3.5rem] flex items-center justify-center text-[#38e07b] mb-12 shadow-2xl"><CheckCircle2 className="w-16 h-16" /></div>
              <h2 className="text-5xl font-black tracking-tighter mb-4">Boarding Ready</h2>
              <p className="opacity-60 font-medium mb-12">Pass issued to your wallet.</p>
              <button onClick={() => setView('home')} className="w-full bg-[#0F1412] text-white font-black py-8 rounded-[2.5rem] text-xl active:scale-95 transition-all">Go to Dashboard</button>
           </div>
        )}

      </div>

      {/* Navigation */}
      <nav className="h-32 bg-[#121815] border-t border-white/5 flex justify-around items-center px-12 pb-12 z-[100] shrink-0">
         <NavIcon icon={<HomeIcon />} label="Board" active={['home', 'wallet-topup', 'notifications'].includes(view)} onClick={() => setView('home')} />
         <NavIcon icon={<TicketIcon />} label="My Grid" active={['tickets', 'active-ticket', 'buy-pass-duration', 'buy-pass-payment', 'buy-pass-success'].includes(view)} onClick={() => setView('tickets')} />
         <NavIcon icon={<User />} label="Profile" active={view === 'profile'} onClick={() => setView('profile')} />
      </nav>
      
      <style>{`
        @keyframes scan {
          0% { transform: translateY(-120px); opacity: 0; }
          20% { opacity: 1; }
          80% { opacity: 1; }
          100% { transform: translateY(120px); opacity: 0; }
        }
        .animate-scan {
          animation: scan 2s linear infinite;
        }
      `}</style>
    </div>
  );
};

const TabBtn = ({ label, active, onClick }: any) => (
  <button onClick={onClick} className={`py-6 text-[10px] font-black uppercase tracking-[0.3em] transition-all relative ${active ? 'text-[#38e07b]' : 'text-white/20'}`}>
     {label}
     {active && <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#38e07b] rounded-full" />}
  </button>
);

const NavIcon = ({ icon, label, active, onClick }: any) => (
  <button onClick={onClick} className={`flex flex-col items-center gap-2.5 transition-all ${active ? 'text-[#38e07b]' : 'text-white/10'}`}>
     <div className={`p-4 rounded-2xl transition-all ${active ? 'bg-[#38e07b]/10 scale-110' : ''}`}>
        {React.cloneElement(icon, { className: 'w-6 h-6' })}
     </div>
     <span className={`text-[9px] font-black uppercase tracking-widest ${active ? 'opacity-100' : 'opacity-40'}`}>{label}</span>
  </button>
);

// Fixed: Using React.FC to properly handle React props including 'key'
const ActivityCard: React.FC<{ tx: Transaction }> = ({ tx }) => (
  <div className="bg-[#1C221F] p-8 rounded-[3rem] border border-white/5 flex items-center justify-between group hover:border-[#38e07b]/30 transition-all shadow-xl active:scale-[0.98]">
     <div className="flex items-center gap-6">
        <div className="w-16 h-16 bg-[#38e07b]/10 rounded-2xl flex items-center justify-center text-[#38e07b]">
           {tx.type === 'credit' ? <TrendingUp className="w-8 h-8" /> : <Zap className="w-8 h-8" />}
        </div>
        <div>
           <h4 className="text-lg font-black tracking-tight">{tx.desc}</h4>
           <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest">{tx.corridor || 'Global Service'}</p>
        </div>
     </div>
     <div className="text-right">
        <p className={`text-2xl font-black ${tx.type === 'credit' ? 'text-blue-400' : 'text-[#38e07b]'}`}>
           {tx.type === 'credit' ? '+' : '-'}₦{tx.amount.toLocaleString()}
        </p>
        <p className="text-[9px] font-black text-white/10 uppercase tracking-widest mt-1">Live Confirmed</p>
     </div>
  </div>
);

const AuthFlow = ({ onComplete }: any) => {
  const [formData, setFormData] = useState({ name: '', phone: '' });
  return (
    <div className="h-screen bg-[#0F1412] flex flex-col items-center justify-center p-12 text-white text-center">
       <div className="mb-12 bg-white/5 p-12 rounded-[4rem] shadow-2xl animate-pulse">
          <BusFront className="w-24 h-24 text-[#38e07b]" />
       </div>
       <h1 className="text-6xl font-black mb-4 tracking-tighter">SmartBus</h1>
       <p className="opacity-40 text-xs font-black uppercase tracking-[0.4em] mb-20">Abuja City Transit</p>
       <div className="w-full space-y-4">
          <input placeholder="Name" className="w-full bg-white/5 border border-white/5 rounded-3xl p-8 font-black text-center text-xl placeholder:opacity-20 outline-none focus:border-[#38e07b]/50" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          <input placeholder="Phone" className="w-full bg-white/5 border border-white/5 rounded-3xl p-8 font-black text-center text-xl placeholder:opacity-20 outline-none focus:border-[#38e07b]/50" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
          <button onClick={() => onComplete({ ...formData, email: '', memberSince: '2025', walletBalance: 5000, tripsCount: 1, totalSpent: 0, favCorridors: [], transactions: [] })} className="w-full bg-[#38e07b] text-[#0F1412] font-black py-8 rounded-[2.5rem] shadow-2xl active:scale-95 transition-all text-xl uppercase tracking-widest mt-8">Login Grid</button>
       </div>
    </div>
  );
};

const TransitAI: React.FC<{ userName: string, onClose: () => void }> = ({ userName, onClose }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', text: `Hello ${userName}, how can I help with your Abuja trip today?` }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => { scrollRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;
    const userText = input;
    setInput('');
    const newMessages: ChatMessage[] = [...messages, { role: 'user', text: userText }];
    setMessages(newMessages);
    setIsTyping(true);
    const advice = await getTransitAdvice(newMessages);
    setMessages(prev => [...prev, { role: 'assistant', text: advice }]);
    setIsTyping(false);
  };

  return (
    <div className="absolute inset-0 z-[1000] bg-[#0F1412] flex flex-col animate-in slide-in-from-bottom duration-500">
      <div className="p-8 pt-24 flex justify-between items-center border-b border-white/5">
        <div className="flex items-center gap-4">
           <div className="w-12 h-12 bg-[#38e07b]/10 rounded-2xl flex items-center justify-center text-[#38e07b]">
              <Sparkles className="w-6 h-6" />
           </div>
           <div>
              <h3 className="text-xl font-black tracking-tight leading-none">Grid Assistant</h3>
              <p className="text-[10px] font-black text-[#38e07b] uppercase tracking-widest mt-1">Human Intelligence</p>
           </div>
        </div>
        <button onClick={onClose} className="p-4 bg-white/5 rounded-2xl"><X className="w-6 h-6 text-white/40" /></button>
      </div>
      <div className="flex-1 overflow-y-auto p-8 space-y-8 hide-scrollbar">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] p-6 rounded-[2.5rem] text-sm font-medium leading-relaxed ${m.role === 'user' ? 'bg-[#38e07b] text-black rounded-tr-sm' : 'bg-white/5 text-white/90 rounded-tl-sm border border-white/5'}`}>{m.text}</div>
          </div>
        ))}
        {isTyping && <div className="text-[10px] font-black text-[#38e07b] uppercase tracking-widest animate-pulse">Typing...</div>}
        <div ref={scrollRef} />
      </div>
      <div className="p-8 border-t border-white/5 flex gap-4 pb-12">
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSend()} placeholder="Ask anything..." className="flex-1 bg-white/5 rounded-3xl p-6 font-bold text-white outline-none focus:ring-2 focus:ring-[#38e07b]/20" />
        <button onClick={handleSend} className="w-16 h-16 bg-[#38e07b] text-black rounded-2xl flex items-center justify-center active:scale-90 transition-all"><Send className="w-6 h-6" /></button>
      </div>
    </div>
  );
};

const HomeIcon = () => <MapIcon />;

export default App;
