import { createClient } from '@/shared/lib/supabase/server';

export interface ClassificationResult {
    sentiment: number;
    tags: string[];
    resolved: boolean;
    summary?: string;
}

export async function classifyConversation(
    conversationId: string,
    lastUserMessage: string,
    lastBotResponse: string
): Promise<void> {
    // In a real implementation, this calls a lightweight LLM (e.g., GPT-4o-mini)
    // For now, we'll mock a basic analysis or use a heuristic.

    console.log(`[Shadow Agent] Classifying conversation ${conversationId}...`);

    // Mock analysis logic
    const sentiment = calculateMockSentiment(lastUserMessage, lastBotResponse);
    const tags = detectMockTags(lastUserMessage);
    const resolved = lastBotResponse.toLowerCase().includes('resuelto') || lastBotResponse.toLowerCase().includes('ayudarte en algo más');

    const supabase = await createClient();

    // Update conversation in DB
    const { error } = await supabase
        .from('conversations')
        .update({
            sentiment_score: sentiment,
            status: resolved ? 'closed' : 'active',
            // We might want to append tags here properly in the junction table in a real app
        })
        .eq('id', conversationId);

    if (error) {
        console.error('[Shadow Agent] Failed to update conversation:', error);
    } else {
        console.log('[Shadow Agent] Conversation updated successfully.');
    }
}

function calculateMockSentiment(userMsg: string, botMsg: string): number {
    const negatives = ['mal', 'error', 'no funciona', 'lento', 'odio', 'basura'];
    const positives = ['gracias', 'excelente', 'bueno', 'funciona', 'rápido'];

    let score = 0.1; // Slight positive bias default

    const lowerUser = userMsg.toLowerCase();

    if (negatives.some(w => lowerUser.includes(w))) score -= 0.5;
    if (positives.some(w => lowerUser.includes(w))) score += 0.4;

    return Math.max(-1, Math.min(1, score));
}

function detectMockTags(userMsg: string): string[] {
    const tags: string[] = [];
    const lower = userMsg.toLowerCase();

    if (lower.includes('precio') || lower.includes('costo')) tags.push('ventas');
    if (lower.includes('error') || lower.includes('bug') || lower.includes('falla')) tags.push('soporte_tecnico');
    if (lower.includes('envío') || lower.includes('llegar')) tags.push('logistica');

    return tags;
}
