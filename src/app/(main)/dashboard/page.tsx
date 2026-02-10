import { Suspense } from 'react';
import { getDashboardMetrics } from '@/features/dashboard/services/analyticsService';
import { getActiveConversations } from '@/features/dashboard/services/conversationService';
import { DashboardMetricsCard } from '@/features/dashboard/components/DashboardMetrics';
import { ActiveConversationsList } from '@/features/dashboard/components/ActiveConversationsList';

export default async function DashboardPage() {
  const metrics = await getDashboardMetrics();
  const conversations = await getActiveConversations();

  return (
    <div className="min-h-screen p-8 bg-zinc-50 dark:bg-black">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Dashboard</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Vista general del rendimiento de tu Agente Pro.
        </p>
      </header>

      <Suspense fallback={<div>Cargando métricas...</div>}>
        <DashboardMetricsCard metrics={metrics} />
      </Suspense>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <h2 className="text-xl font-semibold mb-4 text-zinc-900 dark:text-zinc-100">Actividad Reciente</h2>
          <Suspense fallback={<div>Cargando conversaciones...</div>}>
            <ActiveConversationsList conversations={conversations} />
          </Suspense>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm h-fit">
          <h3 className="font-semibold text-lg mb-4 text-zinc-900 dark:text-zinc-100">Estado del Sistema</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-zinc-500">Estado de la API</span>
              <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">Operativo</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-zinc-500">Modelo Activo</span>
              <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Gemini 2.0 Flash</span>
            </div>
            <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <button className="w-full bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:hover:bg-zinc-200 dark:text-zinc-900 font-medium py-2 px-4 rounded-lg transition-colors text-sm">
                Configuración del Agente
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
