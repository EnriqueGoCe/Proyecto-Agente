import { DashboardMetrics } from '../services/analyticsService';

interface DashboardMetricsProps {
    metrics: DashboardMetrics;
}

export function DashboardMetricsCard({ metrics }: DashboardMetricsProps) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm">
                <h3 className="text-zinc-500 text-sm font-medium">Conversaciones Totales</h3>
                <p className="text-3xl font-bold mt-2 text-zinc-900 dark:text-zinc-100">{metrics.totalConversations}</p>
                <div className="mt-2 text-xs text-green-500 font-medium">+15% vs semana anterior</div>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm">
                <h3 className="text-zinc-500 text-sm font-medium">Sentimiento Promedio</h3>
                <p className={`text-3xl font-bold mt-2 ${metrics.avgSentiment >= 0 ? 'text-green-500' : 'text-red-500'
                    }`}>
                    {(metrics.avgSentiment * 100).toFixed(0)}%
                </p>
                <div className="mt-2 text-xs text-zinc-400">Escala de -100% a +100%</div>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm">
                <h3 className="text-zinc-500 text-sm font-medium">Tasa de Resolución</h3>
                <p className="text-3xl font-bold mt-2 text-blue-500">
                    {(metrics.resolutionRate * 100).toFixed(1)}%
                </p>
                <div className="mt-2 text-xs text-zinc-400">Automatizada por IA</div>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm">
                <h3 className="text-zinc-500 text-sm font-medium">Tópico Principal</h3>
                <p className="text-3xl font-bold mt-2 text-purple-500 capitalize">
                    {metrics.topTopics[0]?.topic || 'N/A'}
                </p>
                <div className="mt-2 text-xs text-zinc-400">
                    {metrics.topTopics[0]?.count || 0} conversaciones
                </div>
            </div>
        </div>
    );
}
