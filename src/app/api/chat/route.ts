import { NextRequest } from 'next/server'
import { createClient } from '@/shared/lib/supabase/server'
import { generateSystemPrompt, DEFAULT_CONTEXT } from '@/features/chat/lib/systemPrompt'
import { classifyConversation } from '@/features/chat/services/classificationService'

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions'
const DEFAULT_AGENT_ID = '54bcdbee-4bd7-4f64-9dfd-0b3cc3adc855'

interface AgentConfig {
  id: string
  name: string
  system_prompt: string
  model_id: string
  temperature: number
  max_tokens: number
}

async function getAgent(supabase: Awaited<ReturnType<typeof createClient>>): Promise<AgentConfig> {
  const { data } = await supabase
    .from('agents')
    .select('id, name, system_prompt, model_id, temperature, max_tokens')
    .eq('is_active', true)
    .single()

  if (data) return data as AgentConfig

  return {
    id: DEFAULT_AGENT_ID,
    name: 'Asistente Pro',
    system_prompt: '', // Will be generated dynamically
    model_id: 'google/gemini-2.0-flash-001',
    temperature: 0.7,
    max_tokens: 500,
  }
}

async function getOrCreateConversation(
  supabase: Awaited<ReturnType<typeof createClient>>,
  agentId: string,
  visitorId: string,
  conversationId?: string
): Promise<string> {
  if (conversationId) {
    const { data } = await supabase
      .from('conversations')
      .select('id')
      .eq('id', conversationId)
      .single()

    if (data) return data.id
  }

  const { data, error } = await supabase
    .from('conversations')
    .insert({
      // For our simplified schema:
      status: 'active'
    })
    .select('id')
    .single()

  if (error) {
    console.error('Failed to create conversation', error)
    throw new Error('Failed to create conversation')
  }
  return data.id
}

async function saveMessage(
  supabase: Awaited<ReturnType<typeof createClient>>,
  conversationId: string,
  role: 'user' | 'assistant' | 'system',
  content: string,
  metadata?: { tokens_used?: number; model_used?: string; processing_time_ms?: number }
) {
  const { error } = await supabase.from('messages').insert({
    conversation_id: conversationId,
    role,
    content,
    ...metadata,
  })

  if (error) console.error('Failed to save message:', error)
}

async function getConversationHistory(
  supabase: Awaited<ReturnType<typeof createClient>>,
  conversationId: string,
  limit = 10
) {
  const { data } = await supabase
    .from('messages')
    .select('role, content')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })

  // Take last N messages
  const messages = data || []
  return messages.slice(-limit)
}

export async function POST(request: NextRequest) {
  const startTime = Date.now()

  try {
    const body = await request.json()
    const { content, visitorId, conversationId: existingConversationId } = body

    if (!content || typeof content !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Content is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const apiKey = process.env.OPENROUTER_API_KEY
    if (!apiKey) {
      console.warn('OPENROUTER_API_KEY not configured')
    }

    const supabase = await createClient()
    const agent = await getAgent(supabase)
    const finalVisitorId = visitorId || `anon_${Date.now()}`

    // Create/Get Conversation
    const conversationId = await getOrCreateConversation(
      supabase,
      agent.id,
      finalVisitorId,
      existingConversationId
    )

    // Save User Message
    await saveMessage(supabase, conversationId, 'user', content)

    // Get History
    const history = await getConversationHistory(supabase, conversationId)

    // Construct Dynamic System Prompt
    const dynamicSystemPrompt = generateSystemPrompt({
      ...DEFAULT_CONTEXT,
      agentName: agent.name,
    });

    const llmMessages = [
      { role: 'system', content: dynamicSystemPrompt },
      ...history.map((m) => ({ role: m.role, content: m.content })),
    ]

    // Setup OpenRouter Call
    const modelToUse = agent.model_id || 'google/gemini-2.0-flash-001';

    const llmResponse = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
        'X-Title': 'Pro Agent',
      },
      body: JSON.stringify({
        model: modelToUse,
        messages: llmMessages,
        temperature: agent.temperature,
        max_tokens: agent.max_tokens,
        stream: true,
      }),
    })

    if (!llmResponse.ok) {
      const error = await llmResponse.text()
      console.error('OpenRouter API error:', error)
      return new Response(
        JSON.stringify({ error: 'Failed to get response from LLM' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Stream Handling
    const reader = llmResponse.body?.getReader()
    const encoder = new TextEncoder()
    const decoder = new TextDecoder()

    let fullResponse = ''

    const stream = new ReadableStream({
      async start(controller) {
        if (!reader) {
          controller.close()
          return
        }

        // Send conversationId immediately
        controller.enqueue(
          encoder.encode(JSON.stringify({ type: 'meta', conversationId }) + '\n')
        )

        let buffer = ''

        try {
          while (true) {
            const { done, value } = await reader.read()
            if (done) break

            buffer += decoder.decode(value, { stream: true })
            const lines = buffer.split('\n')
            buffer = lines.pop() || ''

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6).trim()
                if (data === '[DONE]') {
                  // --- FINALIZATION ---
                  const processingTime = Date.now() - startTime

                  // 1. Save Assistant Message
                  await saveMessage(supabase, conversationId, 'assistant', fullResponse, {
                    model_used: modelToUse,
                    processing_time_ms: processingTime,
                  })

                  // 2. Trigger Classification (Shadow Agent)
                  await classifyConversation(conversationId, content, fullResponse);

                  controller.enqueue(encoder.encode(JSON.stringify({ type: 'done' }) + '\n'))
                  continue
                }

                if (!data) continue

                try {
                  const parsed = JSON.parse(data)
                  const chunk = parsed.choices?.[0]?.delta?.content
                  if (chunk) {
                    fullResponse += chunk
                    controller.enqueue(
                      encoder.encode(JSON.stringify({ type: 'content', content: chunk }) + '\n')
                    )
                  }
                } catch { }
              }
            }
          }
        } catch (error) {
          console.error('Stream processing error:', error)
          controller.enqueue(
            encoder.encode(JSON.stringify({ type: 'error', error: 'Stream error' }) + '\n')
          )
        }
        controller.close()
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    })
  } catch (error) {
    console.error('Chat API error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}
