import { DashboardConversation } from '../services/conversationService';

interface ActiveConversationsListProps {
    conversations: DashboardConversation[];
}

export function ActiveConversationsList({ conversations }: ActiveConversationsListProps) {
    return (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden shadow-sm">
            <div className="p-6 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center">
                <h3 className="font-semibold text-lg text-zinc-900 dark:text-zinc-100">Conversaciones Activas</h3>
                <span className="text-xs font-medium bg-green-100 text-green-700 px-2 py-1 rounded-full">
                    En vivo
                </span>
            </div>

            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {conversations.length === 0 ? (
                    <div className="p-8 text-center text-zinc-500">
                        No hay conversaciones activas en este momento.
                    </div>
                ) : (
                    conversations.map((conv) => (
                        <div key={conv.id} className="p-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer group">
                            <div className="flex justify-between items-start mb-1">
                                <div className="flex items-center gap-2">
                                    <span className={`w-2 h-2 rounded-full ${conv.priority === 'urgent' ? 'bg-red-500 animate-pulse' :
                                            conv.priority === 'high' ? 'bg-orange-500' :
                                                'bg-blue-500'
                                        }`} />
                                    <span className="font-medium text-sm text-zinc-900 dark:text-zinc-100">
                                        Visitor #{conv.id.slice(0, 4)}
                                    </span>
                                </div>
                                <span className="text-xs text-zinc-500">
                                    {new Date(conv.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>

                            <div className="flex justify-between items-end mt-2">
                                <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-1 flex-1 pr-4">
                                    {conv.last_message || 'Iniciando conversación...'}
                                </p>
                                <div className="flex items-center gap-2">
                                    {/* Sentiment Indicator */}
                                    <span className={`text-xs px-2 py-0.5 rounded border ${conv.sentiment_score > 0.3 ? 'bg-green-50 text-green-700 border-green-200' :
                                            conv.sentiment_score < -0.3 ? 'bg-red-50 text-red-700 border-red-200' :
                                                'bg-gray-50 text-gray-700 border-gray-200'
                                        }`}>
                                        {conv.sentiment_score > 0.3 ? '😊' : conv.sentiment_score < -0.3 ? '😡' : '😐'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
