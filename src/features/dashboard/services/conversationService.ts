import { createClient } from '@/shared/lib/supabase/server';

export interface DashboardConversation {
    id: string;
    created_at: string;
    status: 'active' | 'waiting_user' | 'closed' | 'archived' | 'escalated';
    priority: 'low' | 'medium' | 'high' | 'urgent';
    sentiment_score: number;
    summary: string | null;
    last_message?: string;
}

export async function getActiveConversations(limit = 10): Promise<DashboardConversation[]> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('conversations')
        .select('id, created_at, status, priority, sentiment_score, summary')
        .in('status', ['active', 'waiting_user', 'escalated'])
        .order('updated_at', { ascending: false })
        .limit(limit);

    if (error) {
        console.error('Error fetching active conversations:', error);
        return [];
    }

    // Optionally fetch the last message for each conversation
    // This could be optimized with a join or a view
    const conversationsWithLastMessage = await Promise.all(
        data.map(async (conv) => {
            const { data: msgData } = await supabase
                .from('messages')
                .select('content')
                .eq('conversation_id', conv.id)
                .order('created_at', { ascending: false })
                .limit(1)
                .single();

            return {
                ...conv,
                last_message: msgData?.content || 'No messages yet',
                status: conv.status as DashboardConversation['status'],
                priority: conv.priority as DashboardConversation['priority'],
            };
        })
    );

    return conversationsWithLastMessage;
}
