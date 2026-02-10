import { createClient } from '@/shared/lib/supabase/server';

export interface DashboardMetrics {
    totalConversations: number;
    avgSentiment: number;
    resolutionRate: number;
    topTopics: { topic: string; count: number }[];
}

export async function getDashboardMetrics(timeRange: 'day' | 'week' | 'month' = 'week'): Promise<DashboardMetrics> {
    const supabase = await createClient();

    // Calculate date range
    const now = new Date();
    const startDate = new Date();
    if (timeRange === 'day') startDate.setDate(now.getDate() - 1);
    if (timeRange === 'week') startDate.setDate(now.getDate() - 7);
    if (timeRange === 'month') startDate.setMonth(now.getMonth() - 1);

    // 1. Get Total Conversations
    const { count: totalConversations, error: countError } = await supabase
        .from('conversations')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', startDate.toISOString());

    if (countError) throw countError;

    // 2. Get Average Sentiment
    const { data: sentimentData, error: sentimentError } = await supabase
        .from('conversations')
        .select('sentiment_score')
        .gte('created_at', startDate.toISOString())
        .not('sentiment_score', 'is', null);

    if (sentimentError) throw sentimentError;

    const avgSentiment = sentimentData && sentimentData.length > 0
        ? sentimentData.reduce((acc, curr) => acc + (curr.sentiment_score || 0), 0) / sentimentData.length
        : 0;

    // 3. Calculate Resolution Rate
    const { count: resolvedCount, error: resolvedError } = await supabase
        .from('conversations')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', startDate.toISOString())
        .eq('status', 'closed');

    if (resolvedError) throw resolvedError;

    const resolutionRate = totalConversations ? (resolvedCount || 0) / totalConversations : 0;

    // 4. Get Top Topics (Mocked for now as we need aggregation capabilities or complex joins)
    // In a real implementation with `conversation_tags` and `tags` tables:
    // We would join and group by tag name.

    // Mocking the top topics based on our simple classification logic
    const topTopics = [
        { topic: 'ventas', count: Math.floor((totalConversations || 0) * 0.4) },
        { topic: 'soporte', count: Math.floor((totalConversations || 0) * 0.3) },
        { topic: 'otros', count: Math.floor((totalConversations || 0) * 0.3) },
    ];

    return {
        totalConversations: totalConversations || 0,
        avgSentiment,
        resolutionRate,
        topTopics,
    };
}
