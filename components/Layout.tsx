
import React from 'react';
import { Home, Ticket as TicketIcon, HelpCircle, User, Zap } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  walletBalance: number;
}

const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab, walletBalance }) => {
  return (
    <div className="flex flex-col h-screen max-w-sm mx-auto overflow-hidden bg-[#f6f8f7] dark:bg-[#122017] font-['Outfit',_sans-serif]">
      {/* Platform Header */}
      <header className="sticky top-0 z-50 bg-[#f6f8f7]/95 dark:bg-[#122017]/95 backdrop-blur-xl px-6 py-5 flex items-center justify-between shrink-0 border-b border-black/[0.03] dark:border-white/[0.03]">
        <div className="flex flex-col">
          <h1 className="text-xl font-black text-[#122017] dark:text-[#f6f8f7] tracking-tighter leading-none">SmartBus</h1>
          <span className="text-[10px] font-black text-[#38e07b] uppercase tracking-[0.2em] mt-1.5">Abuja Digital</span>
        </div>
        <div className="flex items-center gap-3">
          <button className="w-10 h-10 flex items-center justify-center rounded-2xl bg-white dark:bg-white/5 shadow-sm border border-black/[0.05] relative active:scale-90 transition-transform">
             <HelpCircle className="w-5 h-5 text-slate-400" />
          </button>
        </div>
      </header>

      {/* Main Viewport */}
      <main className="flex-1 overflow-y-auto hide-scrollbar relative">
        {children}
      </main>

      {/* Platform Navigation - Bottom Bar Pattern */}
      <nav className="sticky bottom-0 w-full bg-[#f6f8f7]/95 dark:bg-[#122017]/95 backdrop-blur-2xl border-t border-black/[0.03] dark:border-white/[0.03] flex justify-around items-center pt-3 pb-8 px-6 z-50 shadow-[0_-8px_30px_rgb(0,0,0,0.04)]">
        <NavButton 
          icon={<Home className="w-6 h-6" />} 
          label="Home" 
          active={activeTab === 'home'} 
          onClick={() => setActiveTab('home')}
        />
        <NavButton 
          icon={<TicketIcon className="w-6 h-6" />} 
          label="Tickets" 
          active={activeTab === 'tickets'} 
          onClick={() => setActiveTab('tickets')}
        />
        <NavButton 
          icon={<User className="w-6 h-6" />} 
          label="Account" 
          active={activeTab === 'profile'} 
          onClick={() => setActiveTab('profile')}
        />
      </nav>
    </div>
  );
};

const NavButton = ({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) => (
  <button 
    onClick={onClick}
    className="flex flex-col items-center gap-1.5 transition-all relative group py-1 min-w-[64px]"
  >
    <div className={`p-2 rounded-2xl transition-all duration-300 ${
      active 
        ? 'text-[#38e07b] scale-110' 
        : 'text-slate-400 group-active:scale-90'
    }`}>
      {icon}
    </div>
    <span className={`text-[9px] font-black uppercase tracking-widest transition-all ${
      active 
        ? 'text-[#122017] dark:text-white opacity-100' 
        : 'text-slate-400 opacity-50'
    }`}>
      {label}
    </span>
    {active && (
      <div className="absolute -bottom-2 w-1 h-1 bg-[#38e07b] rounded-full shadow-[0_0_8px_#38e07b]" />
    )}
  </button>
);

export default Layout;
