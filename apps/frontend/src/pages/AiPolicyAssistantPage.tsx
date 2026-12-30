import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Check,
  Copy,
  FileText,
  History,
  MessageSquare,
  Plus,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react'
import { Badge, Button, Card, PageHeader } from '../components/common'
import { cn } from '../components/common/cn'
import { SUGGESTED_POLICY_QUESTIONS } from '../data'
import { procurementApi } from '../services'
import type { ApiErrorShape } from '../types'

interface RagMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  citations?: string[]
  source?: string
  status?: 'answered' | 'abstained' | 'error'
  errorMessage?: string
  retryPrompt?: string
}

interface RagConversation {
  id: string
  title: string
  updatedAt: string
  messages: RagMessage[]
}

function formatTimeNow(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

function isAbstentionResponse(answer: string, citations: string[]): boolean {
  if (citations.length === 0) return true
  const lower = answer.toLowerCase()
  return (
    lower.includes('insufficient evidence') ||
    lower.includes('cannot answer') ||
    lower.includes('not enough information') ||
    lower.includes('no relevant policy')
  )
}

function extractDocumentName(citation: string): string {
  const withoutFragment = citation.split('#')[0]
  return withoutFragment.trim() || citation
}

export function AiPolicyAssistantPage() {
  const [conversations, setConversations] = useState<RagConversation[]>([
    {
      id: 'conv-1',
      title: 'Policy Q&A Session',
      updatedAt: 'Now',
      messages: [],
    },
  ])
  const [activeConversationId, setActiveConversationId] = useState('conv-1')
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)

  const idCounterRef = useRef(1)
  const endRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const nextId = (prefix: string) => {
    idCounterRef.current += 1
    return `${prefix}-${idCounterRef.current}`
  }

  const activeConversation = useMemo(
    () =>
      conversations.find((c) => c.id === activeConversationId) ??
      conversations[0],
    [conversations, activeConversationId],
  )

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeConversation?.messages.length, isLoading])

  const handleNewConversation = () => {
    const newId = nextId('conv')
    setConversations((prev) => [
      { id: newId, title: 'New policy query', updatedAt: 'Now', messages: [] },
      ...prev,
    ])
    setActiveConversationId(newId)
    setInputValue('')
    setHistoryOpen(false)
    window.setTimeout(() => textareaRef.current?.focus(), 50)
  }

  const submitQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim()
    if (!question || isLoading || !activeConversation) return

    const convId = activeConversation.id
    const userMsg: RagMessage = {
      id: nextId('u'),
      role: 'user',
      content: question,
      timestamp: formatTimeNow(),
    }

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              title:
                c.messages.length === 0
                  ? question.slice(0, 36)
                  : c.title,
              updatedAt: formatTimeNow(),
              messages: [...c.messages, userMsg],
            }
          : c,
      ),
    )

    setInputValue('')
    setIsLoading(true)

    try {
      const response = await procurementApi.queryKnowledge({ query: question })
      const abstained = isAbstentionResponse(
        response.answer,
        response.citations,
      )

      const assistantMsg: RagMessage = {
        id: nextId('a'),
        role: 'assistant',
        content: response.answer,
        citations: response.citations,
        source: response.source,
        status: abstained ? 'abstained' : 'answered',
        timestamp: formatTimeNow(),
      }

      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? { ...c, updatedAt: formatTimeNow(), messages: [...c.messages, assistantMsg] }
            : c,
        ),
      )
    } catch (err) {
      const apiErr = err as ApiErrorShape
      const errorMsg: RagMessage = {
        id: nextId('err'),
        role: 'assistant',
        content: 'Unable to retrieve policy answer from RAG service.',
        errorMessage:
          apiErr.message ||
          'RAG endpoint returned an error. Ensure GEMINI_API_KEY and pgvector are configured on the backend.',
        status: 'error',
        retryPrompt: question,
        timestamp: formatTimeNow(),
      }

      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? { ...c, updatedAt: formatTimeNow(), messages: [...c.messages, errorMsg] }
            : c,
        ),
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void submitQuestion(inputValue)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void submitQuestion(inputValue)
    }
  }

  const handleCopy = async (message: RagMessage) => {
    const text = [
      message.content,
      ...(message.citations && message.citations.length > 0
        ? ['', 'Citations:', ...message.citations.map((c) => `- ${c}`)]
        : []),
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // Ignore clipboard permission errors
    }
    setCopiedId(message.id)
    window.setTimeout(() => setCopiedId(null), 2000)
  }

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Sourcing & Procurement"
        title="AI Policy Assistant (RAG)"
        description="Query corporate procurement policies via POST /api/v1/knowledge/query with retrieved citations and strict abstention."
        divider={false}
        badge={
          <Badge variant="navy" size="sm">
            <Sparkles className="h-3 w-3" />
            Advisory Only · No Auto-Approval
          </Badge>
        }
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<History className="h-4 w-4" />}
              onClick={() => setHistoryOpen((p) => !p)}
              className="lg:hidden"
            >
              History
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={handleNewConversation}
            >
              New Query
            </Button>
          </div>
        }
      />

      <div className="flex items-center gap-2 rounded-[var(--radius-control)] border border-border bg-surface px-3.5 py-2 text-xs text-ink-muted">
        <ShieldAlert className="h-4 w-4 shrink-0 text-navy-700" />
        <span>
          AI policy responses are strictly advisory and grounded in retrieved
          documents. AI never approves procurement requests or selects
          suppliers.
        </span>
      </div>

      <Card
        padding="none"
        className="relative flex min-h-[580px] overflow-hidden lg:h-[calc(100vh-240px)]"
      >
        {/* History sidebar */}
        <aside className="hidden w-68 shrink-0 border-r border-border bg-surface-subtle/70 lg:flex lg:flex-col">
          <div className="border-b border-border-subtle p-3">
            <Button
              variant="primary"
              size="sm"
              fullWidth
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={handleNewConversation}
            >
              New Conversation
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            {conversations.map((conv) => (
              <button
                key={conv.id}
                type="button"
                onClick={() => setActiveConversationId(conv.id)}
                className={cn(
                  'focus-ring flex w-full items-start gap-2 rounded-[var(--radius-control)] px-2.5 py-2 text-left text-xs transition-colors',
                  conv.id === activeConversation?.id
                    ? 'bg-surface font-semibold text-navy-900 ring-1 ring-border'
                    : 'text-ink-secondary hover:bg-surface/80',
                )}
              >
                <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-subtle" />
                <div className="min-w-0 flex-1">
                  <p className="truncate">{conv.title}</p>
                  <p className="text-[11px] font-normal text-ink-subtle">
                    {conv.updatedAt} · {conv.messages.length} msgs
                  </p>
                </div>
              </button>
            ))}
          </div>
        </aside>

        {/* Mobile history drawer */}
        {historyOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-navy-950/40"
              onClick={() => setHistoryOpen(false)}
            />
            <aside className="relative z-10 flex h-full w-72 flex-col bg-surface p-3 shadow-[var(--shadow-modal)]">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-semibold">History</span>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  aria-label="Close history"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {conversations.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => {
                    setActiveConversationId(conv.id)
                    setHistoryOpen(false)
                  }}
                  className="rounded px-2 py-2 text-left text-xs hover:bg-surface-muted"
                >
                  {conv.title}
                </button>
              ))}
            </aside>
          </div>
        )}

        {/* Chat area */}
        <div className="flex min-w-0 flex-1 flex-col bg-surface">
          <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
            {activeConversation && activeConversation.messages.length === 0 ? (
              <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center py-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-white">
                  <Sparkles className="h-6 w-6 text-accent-300" />
                </div>
                <h2 className="mt-4 text-lg font-semibold text-ink-primary">
                  Ask a Procurement Policy Question
                </h2>
                <p className="mt-1 max-w-md text-xs text-ink-muted">
                  Queries are sent to Member 3&apos;s RAG pipeline via{' '}
                  <code className="font-mono">POST /api/v1/knowledge/query</code>.
                </p>
                <div className="mt-6 grid w-full grid-cols-1 gap-3 text-left sm:grid-cols-2">
                  {SUGGESTED_POLICY_QUESTIONS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={isLoading}
                      onClick={() => void submitQuestion(item.question)}
                      className="focus-ring rounded-[var(--radius-card)] border border-border bg-surface-subtle/60 p-3.5 text-left transition-colors hover:border-navy-200 hover:bg-navy-50/40"
                    >
                      <span className="text-[10px] font-semibold tracking-wider text-accent-700 uppercase">
                        {item.category}
                      </span>
                      <p className="mt-1 text-xs font-medium text-ink-primary">
                        {item.question}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-3xl space-y-5">
                {activeConversation?.messages.map((msg) =>
                  msg.role === 'user' ? (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[80%] space-y-1">
                        <div className="rounded-2xl rounded-tr-sm bg-navy-800 px-4 py-2.5 text-sm text-white">
                          {msg.content}
                        </div>
                        <p className="text-right text-[11px] text-ink-subtle">
                          You · {msg.timestamp}
                        </p>
                      </div>
                    </div>
                  ) : msg.status === 'error' ? (
                    <div
                      key={msg.id}
                      className="rounded-[var(--radius-card)] border border-danger-200 bg-danger-50 p-4"
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold text-danger-800">
                        <AlertTriangle className="h-4 w-4" />
                        RAG Service Error
                      </div>
                      <p className="mt-1 text-sm font-medium text-danger-800">
                        {msg.content}
                      </p>
                      {msg.errorMessage && (
                        <p className="mt-1 text-xs text-danger-700">
                          {msg.errorMessage}
                        </p>
                      )}
                      {msg.retryPrompt && (
                        <div className="mt-3">
                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                            onClick={() =>
                              void submitQuestion(msg.retryPrompt ?? '')
                            }
                          >
                            Retry
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      key={msg.id}
                      className={cn(
                        'rounded-[var(--radius-card)] border p-4 shadow-[var(--shadow-card)]',
                        msg.status === 'abstained'
                          ? 'border-warning-200 bg-warning-50/40'
                          : 'border-border bg-surface',
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
                        <div className="flex items-center gap-2">
                          {msg.status === 'abstained' ? (
                            <Badge variant="warning" size="sm">
                              <AlertCircle className="h-3 w-3" />
                              Abstained · Insufficient Evidence
                            </Badge>
                          ) : (
                            <Badge variant="info" size="sm">
                              <Sparkles className="h-3 w-3" />
                              {msg.source ?? 'ai-rag-service'}
                            </Badge>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopy(msg)}
                          className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] text-ink-secondary hover:bg-surface-subtle"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3 w-3 text-success-700" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>

                      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-primary">
                        {msg.content}
                      </p>

                      {msg.citations && msg.citations.length > 0 && (
                        <div className="mt-4 space-y-2 rounded-[var(--radius-control)] border border-navy-100 bg-navy-50/40 p-3">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-navy-900 uppercase">
                            <BookOpen className="h-3.5 w-3.5" />
                            Retrieved Citations ({msg.citations.length})
                          </div>
                          <ul className="space-y-1.5">
                            {msg.citations.map((citation, idx) => (
                              <li
                                key={`${citation}-${idx}`}
                                className="flex items-start gap-2 text-xs text-ink-secondary"
                              >
                                <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy-700" />
                                <div>
                                  <span className="font-semibold text-navy-900">
                                    {extractDocumentName(citation)}
                                  </span>{' '}
                                  <span className="font-mono text-[11px] text-ink-muted">
                                    ({citation})
                                  </span>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ),
                )}

                {isLoading && (
                  <div
                    role="status"
                    className="rounded-[var(--radius-card)] border border-border bg-surface p-4"
                  >
                    <p className="text-xs font-medium text-navy-800">
                      Querying policy RAG pipeline...
                    </p>
                    <div className="mt-2 space-y-2">
                      <div className="h-3 w-3/4 animate-pulse rounded bg-surface-muted" />
                      <div className="h-3 w-1/2 animate-pulse rounded bg-border-subtle" />
                    </div>
                  </div>
                )}
                <div ref={endRef} />
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-border bg-surface p-3 sm:px-6"
          >
            <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-[var(--radius-card)] border border-border bg-surface-subtle/60 p-2 focus-within:border-accent-500 focus-within:bg-surface">
              <textarea
                ref={textareaRef}
                rows={1}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isLoading}
                placeholder="Ask a procurement policy question..."
                className="min-h-[38px] flex-1 resize-none bg-transparent px-2 py-2 text-sm text-ink-primary focus:outline-none"
              />
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={!inputValue.trim() || isLoading}
                isLoading={isLoading}
                leftIcon={<Send className="h-4 w-4" />}
              >
                Send
              </Button>
            </div>
          </form>
        </div>
      </Card>
    </div>
  )
}
