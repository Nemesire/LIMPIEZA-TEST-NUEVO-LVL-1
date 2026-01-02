
import React, { useState, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  CheckCircle2,
  Clock,
  Sparkles,
  X,
  Calendar,
  Zap,
  Star,
  ShieldAlert,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  Repeat,
  ClipboardCheck,
  ShoppingCart,
  LogIn,
  LogOut,
  AlertTriangle
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { geminiService } from '../services/geminiService';

const Dashboard: React.FC = () => {
  const { properties, reservations, inventory, isLoading } = useStore();
  const navigate = useNavigate();
  
  const [showAiModal, setShowAiModal] = useState(false);
  const [selectedCriticalDay, setSelectedCriticalDay] = useState<{
    date: string;
    collisions: any[];
  } | null>(null);

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  // Cálculo de Limpiezas para el Widget Gigante de Cabecera
  const cleaningsTodayInfo = useMemo(() => {
    const todayCleanings = reservations.filter(r => r.checkOut === todayStr);
    return todayCleanings.map(res => {
      const prop = properties.find(p => p.id === res.propertyId);
      return prop?.internalName || prop?.name || 'Desconocido';
    });
  }, [reservations, properties, todayStr]);

  // Estadísticas con lógica de Rotación (Turnover)
  const stats = useMemo(() => {
    const todayCheckInsRes = reservations.filter(r => r.checkIn === todayStr);
    const todayCheckOutsRes = reservations.filter(r => r.checkOut === todayStr);
    const shoppingListCount = inventory.filter(item => item.stock <= item.minStock).length;

    return [
      { 
        label: 'Limpiezas Hoy', 
        val: todayCheckOutsRes.length.toString(), 
        color: 'bg-blue-600 text-white', 
        icon: CheckCircle2, 
        action: () => navigate('/schedule'),
        details: [
          { label: 'Salidas', val: todayCheckOutsRes.length, icon: LogOut },
          { label: 'Entradas', val: todayCheckInsRes.length, icon: LogIn }
        ]
      },
      { 
        label: 'CHECK-IN', 
        val: todayCheckInsRes.length.toString(), 
        color: 'bg-emerald-500 text-white', 
        icon: LogIn, 
        action: () => navigate('/calendar'),
        propertyList: todayCheckInsRes.map(r => {
          const p = properties.find(prop => prop.id === r.propertyId);
          return { name: p?.internalName || p?.name || '?', isTurnover: false };
        })
      },
      { 
        label: 'CHECK-OUT', 
        val: todayCheckOutsRes.length.toString(), 
        color: 'bg-red-600 text-white', 
        icon: LogOut, 
        action: () => navigate('/calendar'),
        propertyList: todayCheckOutsRes.map(r => {
          const p = properties.find(prop => prop.id === r.propertyId);
          const isTurnover = todayCheckInsRes.some(inRes => inRes.propertyId === r.propertyId);
          return { name: p?.internalName || p?.name || '?', isTurnover };
        })
      },
      { label: 'Falta Stock', val: shoppingListCount.toString(), color: 'bg-amber-500 text-white', icon: ShoppingCart, action: () => navigate('/inventory') },
      { label: 'Total Reservas', val: reservations.length.toString(), color: 'bg-gray-900 text-white', icon: Clock, action: () => navigate('/calendar') },
    ];
  }, [reservations, properties, inventory, todayStr, navigate]);

  return (
    <div className="space-y-10 animate-in fade-in duration-700 pb-16">
      <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-8">
        <div className="flex flex-col md:flex-row md:items-center gap-10">
          <div>
            <h2 className="text-5xl font-black text-gray-900 dark:text-white tracking-tighter uppercase italic leading-none">Gestión Logística</h2>
            <p className="text-gray-500 dark:text-slate-400 font-bold uppercase text-xs tracking-[0.2em] mt-2">Centro de Mando Operativo</p>
          </div>

          {/* WIDGET GIGANTE: LIMPIEZAS HOY */}
          <button 
            onClick={() => navigate('/schedule')}
            className="flex items-center gap-6 bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border-2 border-gray-100 dark:border-slate-800 shadow-xl hover:border-blue-500 hover:shadow-2xl transition-all group min-w-[380px]"
          >
            <div className="w-20 h-20 rounded-[1.8rem] bg-blue-50 dark:bg-blue-900/20 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-500">
              <ClipboardCheck size={40} />
            </div>
            <div className="text-left">
              <p className="text-sm font-black text-blue-600 uppercase tracking-widest mb-2 italic">Limpiezas Hoy ({cleaningsTodayInfo.length})</p>
              <div className="flex flex-wrap gap-2.5">
                {cleaningsTodayInfo.length > 0 ? (
                  cleaningsTodayInfo.slice(0, 4).map((name, idx) => (
                    <span key={idx} className="text-xs font-black text-gray-900 dark:text-white uppercase italic bg-gray-50 dark:bg-slate-800 px-4 py-2 rounded-full border border-gray-100 dark:border-slate-700 shadow-sm">
                      {name}
                    </span>
                  ))
                ) : (
                  <span className="text-sm font-bold text-gray-400 uppercase italic">Operación Despejada</span>
                )}
                {cleaningsTodayInfo.length > 4 && (
                  <span className="text-xs font-black text-blue-500 uppercase italic flex items-center">+{cleaningsTodayInfo.length - 4} más</span>
                )}
              </div>
            </div>
          </button>
        </div>

        <button onClick={() => setShowAiModal(true)} className="px-10 py-6 bg-gradient-to-br from-blue-600 to-indigo-700 text-white rounded-[2rem] text-xs font-black uppercase tracking-widest flex items-center gap-3 hover:shadow-2xl transition-all shadow-lg shadow-blue-200">
          <Sparkles size={20} /> Escanear Reservas
        </button>
      </header>

      {/* Grid de Estadísticas con Detalles de Entrada/Salida */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
        {stats.map((stat, i) => (
          <button key={i} onClick={stat.action} className={`${stat.color} p-8 rounded-[2.8rem] shadow-2xl flex flex-col gap-6 transition-all hover:scale-[1.03] text-left group relative overflow-hidden min-h-[200px]`}>
            <div className="absolute top-[-10%] right-[-5%] opacity-10 group-hover:scale-125 transition-transform duration-700"><stat.icon size={120} /></div>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-white/20 backdrop-blur-md shrink-0"><stat.icon size={24} /></div>
            
            <div className="flex-1 flex flex-col justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest opacity-80 mb-1">{stat.label}</p>
                <p className="text-6xl font-black leading-none tracking-tighter">{stat.val}</p>
              </div>
              
              {/* Lista de habitaciones internas y detección rotatoria */}
              {stat.propertyList && (
                <div className="mt-6 space-y-2">
                  {stat.propertyList.slice(0, 3).map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-2 bg-white/10 p-2.5 rounded-xl border border-white/5">
                      <p className="text-[10px] font-black uppercase italic truncate text-white">{item.name}</p>
                      {item.isTurnover && (
                        <span className="flex items-center gap-1 bg-white text-red-600 px-2 py-0.5 rounded-lg text-[8px] font-black uppercase italic animate-pulse shadow-sm">
                          <Repeat size={10} /> Rotatorio
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Detalles de conteo para Limpiezas */}
              {stat.details && (
                <div className="mt-6 pt-4 border-t border-white/20 flex gap-6">
                  {stat.details.map((detail, dIdx) => (
                    <div key={dIdx} className="flex flex-col">
                      <p className="text-[9px] font-black uppercase opacity-60 flex items-center gap-1">
                        <detail.icon size={10} /> {detail.label}
                      </p>
                      <p className="text-xl font-black italic leading-none mt-1">{detail.val}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </button>
        ))}
      </div>

      {/* Secciones de Alertas */}
      <div className="space-y-12">
        <section className="space-y-6">
          <div className="flex items-center gap-4 border-b-2 border-red-100 dark:border-red-900/30 pb-4">
            <Zap size={28} className="text-red-600 fill-red-600" />
            <h3 className="text-3xl font-black text-gray-900 dark:text-white uppercase tracking-tighter italic">Días de Rotación Crítica</h3>
          </div>
          {/* Aquí iría el renderizado de criticalDays (ya implementado en el contexto de tu app) */}
        </section>
      </div>

      {/* Modal de IA Placeholder */}
      {showAiModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-black/80 backdrop-blur-2xl">
          <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-12 w-full max-w-lg text-center shadow-3xl">
            <Sparkles size={64} className="mx-auto text-blue-600 mb-6 animate-pulse" />
            <h4 className="text-3xl font-black text-gray-900 dark:text-white uppercase italic mb-4">Escaner Inteligente</h4>
            <p className="text-gray-500 mb-8 font-medium italic">Sube una captura de tus reservas y Gemini se encargará de sincronizar el calendario automáticamente.</p>
            <button onClick={() => setShowAiModal(false)} className="w-full py-5 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest">Cerrar</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
