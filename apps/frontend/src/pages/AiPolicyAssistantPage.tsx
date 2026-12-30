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
  Quote,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react'
import { Badge, Button, Card, PageHeader } from '../components/common'
import { cn } from '../components/common/cn'
import {
  INITIAL_POLICY_CONVERSATIONS,
  resolveDemoPolicyResponse,
  SUGGESTED_POLICY_QUESTIONS,
} from '../data'
import type { PolicyConversation, PolicyMessage } from '../types'

function formatTimeNow(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

function buildConversationTitle(question: string): string {
  const cleaned = question.trim()
  if (cleaned.length <= 36) return cleaned
  return `${cleaned.slice(0, 34).trim()}…`
}

function formatMessageForCopy(message: PolicyMessage): string {
  const lines = [message.content]
  if (message.citation) {
    lines.push(
      '',
      `Source: ${message.citation.documentName} (${message.citation.documentCode})`,
      `Section: ${message.citation.section} · ${message.citation.page}`,
      `Effective: ${message.citation.effectiveDate}`,
      `Excerpt: ${message.citation.excerpt}`,
    )
  }
  lines.push('', '[Demonstration response — Neutral AI frontend preview]')
  return lines.join('\n')
}

interface AiResponseCardProps {
  message: PolicyMessage
  onCopy: (message: PolicyMessage) => void
  copiedId: string | null
  onAskFollowUp: (question: string) => void
  onRetry: (prompt: string) => void
  disabled: boolean
}

function AiResponseCard({
  message,
  onCopy,
  copiedId,
  onAskFollowUp,
  onRetry,
  disabled,
}: AiResponseCardProps) {
  const isCopied = copiedId === message.id
  const status = message.status ?? 'answered'

  if (status === 'error') {
    return (
      <div className="flex items-start gap-3">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-danger-200 bg-danger-50 text-danger-700"
          aria-hidden="true"
        >
          <AlertTriangle className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1 rounded-[var(--radius-card)] border border-danger-200 bg-danger-50/60 p-4 shadow-[var(--shadow-xs)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-danger-800">
                Response Error
              </span>
              <Badge variant="danger" size="sm">
                Demo Error State
              </Badge>
            </div>
            <span className="text-[11px] text-danger-700/80 tabular-nums">
              {message.timestamp}
            </span>
          </div>
          <p className="mt-2 text-sm font-medium text-danger-800">
            {message.content}
          </p>
          {message.errorMessage && (
            <p className="mt-1 text-xs leading-relaxed text-danger-700">
              {message.errorMessage}
            </p>
          )}
          {message.retryPrompt && (
            <div className="mt-3">
              <Button
                variant="secondary"
                size="sm"
                disabled={disabled}
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={() => onRetry(message.retryPrompt ?? '')}
              >
                Retry question
              </Button>
            </div>
          )}
        </div>
      </div>
    )
  }

  if (status === 'insufficient_evidence') {
    return (
      <div className="flex items-start gap-3">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-warning-200 bg-warning-50 text-warning-700"
          aria-hidden="true"
        >
          <AlertCircle className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1 rounded-[var(--radius-card)] border border-warning-200 bg-warning-50/50 p-4 shadow-[var(--shadow-xs)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-warning-800">
                Insufficient Policy Evidence
              </span>
              <Badge variant="warning" size="sm">
                Demo Preview
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-warning-800/75 tabular-nums">
                {message.timestamp}
              </span>
              <button
                type="button"
                onClick={() => onCopy(message)}
                className="focus-ring inline-flex items-center gap-1 rounded-[var(--radius-control)] border border-warning-200 bg-surface px-2 py-1 text-[11px] font-medium text-warning-800 transition-colors hover:bg-warning-50"
              >
                {isCopied ? (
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
          </div>

          <p className="mt-2.5 text-sm leading-relaxed text-ink-primary">
            {message.content}
          </p>

          {message.suggestedFollowUps &&
            message.suggestedFollowUps.length > 0 && (
              <div className="mt-4 space-y-2 border-t border-warning-200/80 pt-3">
                <p className="text-[11px] font-semibold tracking-wide text-warning-800 uppercase">
                  Try a covered policy question
                </p>
                <div className="flex flex-wrap gap-2">
                  {message.suggestedFollowUps.map((question) => (
                    <button
                      key={question}
                      type="button"
                      disabled={disabled}
                      onClick={() => onAskFollowUp(question)}
                      className="focus-ring rounded-full border border-warning-200 bg-surface px-3 py-1 text-left text-xs font-medium text-ink-secondary transition-colors hover:border-navy-200 hover:bg-navy-50 hover:text-navy-900 disabled:opacity-50"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            )}
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-start gap-3">
      <div
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-white shadow-[var(--shadow-xs)]"
        aria-hidden="true"
      >
        <Sparkles className="h-4 w-4 text-accent-300" />
      </div>

      <div className="min-w-0 flex-1 overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface shadow-[var(--shadow-card)]">
        {/* Card header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-surface-subtle/70 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-navy-900">
              Neutral AI Policy Assistant
            </span>
            <Badge variant="info" size="sm">
              Demo Response
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-ink-subtle tabular-nums">
              {message.timestamp}
            </span>
            <button
              type="button"
              onClick={() => onCopy(message)}
              aria-label="Copy AI response"
              className="focus-ring inline-flex items-center gap-1 rounded-[var(--radius-control)] border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink-primary"
            >
              {isCopied ? (
                <>
                  <Check className="h-3 w-3 text-success-700" aria-hidden="true" />
                  <span className="text-success-700">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="space-y-4 p-4">
          {/* Direct answer */}
          <div className="space-y-1">
            <p className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
              Direct Answer
            </p>
            <p className="text-sm leading-relaxed text-ink-primary">
              {message.content}
            </p>
          </div>

          {/* Grounded citation block */}
          {message.citation && (
            <div className="space-y-3 rounded-[var(--radius-control)] border border-navy-100 bg-navy-50/50 p-3.5">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="flex items-start gap-2">
                  <FileText
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy-700"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold tracking-wide text-ink-muted uppercase">
                      Relevant Policy Document
                    </p>
                    <p className="text-xs font-semibold text-navy-900">
                      {message.citation.documentName}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <BookOpen
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy-700"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold tracking-wide text-ink-muted uppercase">
                      Policy Section
                    </p>
                    <p className="text-xs font-medium text-ink-primary">
                      {message.citation.section}
                    </p>
                  </div>
                </div>
              </div>

              {/* Supporting text excerpt */}
              <div className="relative rounded-md border-l-2 border-accent-500 bg-surface px-3 py-2.5">
                <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-ink-muted uppercase">
                  <Quote className="h-3 w-3 text-accent-600" aria-hidden="true" />
                  Supporting Text Excerpt
                </div>
                <p className="text-xs leading-relaxed text-ink-secondary italic">
                  {message.citation.excerpt}
                </p>
              </div>

              {/* Source citation line */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy-100/90 pt-2 text-[11px] text-ink-muted">
                <span>
                  <span className="font-semibold text-navy-800">Citation:</span>{' '}
                  <span className="font-mono text-[10px] font-semibold text-navy-800">
                    {message.citation.documentCode}
                  </span>{' '}
                  · {message.citation.page} · Effective{' '}
                  {message.citation.effectiveDate}
                </span>
                <span className="text-[10px] text-ink-subtle">
                  Preview reference only
                </span>
              </div>
            </div>
          )}

          {/* Suggested follow-ups */}
          {message.suggestedFollowUps &&
            message.suggestedFollowUps.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] font-medium text-ink-muted">
                  Related:
                </span>
                {message.suggestedFollowUps.map((question) => (
                  <button
                    key={question}
                    type="button"
                    disabled={disabled}
                    onClick={() => onAskFollowUp(question)}
                    className="focus-ring rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:border-navy-200 hover:bg-navy-50 hover:text-navy-900 disabled:opacity-50"
                  >
                    {question}
                  </button>
                ))}
              </div>
            )}
        </div>
      </div>
    </div>
  )
}

export function AiPolicyAssistantPage() {
  const [conversations, setConversations] = useState<PolicyConversation[]>(() =>
    INITIAL_POLICY_CONVERSATIONS.map((conv) => ({
      ...conv,
      messages: [...conv.messages],
    })),
  )
  const [activeConversationId, setActiveConversationId] = useState<string>(
    INITIAL_POLICY_CONVERSATIONS[0].id,
  )
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false)

  const responseTimerRef = useRef<number | null>(null)
  const copyTimerRef = useRef<number | null>(null)
  const idCounterRef = useRef<number>(10)
  const endOfMessagesRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const nextId = (prefix: string) => {
    idCounterRef.current += 1
    return `${prefix}-${idCounterRef.current}`
  }

  const activeConversation = useMemo(
    () =>
      conversations.find((conv) => conv.id === activeConversationId) ??
      conversations[0],
    [conversations, activeConversationId],
  )

  useEffect(() => {
    return () => {
      if (responseTimerRef.current !== null) {
        window.clearTimeout(responseTimerRef.current)
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeConversation?.messages.length, isLoading])

  const handleNewConversation = () => {
    const newId = nextId('conv')
    const newConv: PolicyConversation = {
      id: newId,
      title: 'New conversation',
      updatedAt: 'Just now',
      messages: [],
    }
    setConversations((prev) => [newConv, ...prev])
    setActiveConversationId(newId)
    setInputValue('')
    setHistoryDrawerOpen(false)
    window.setTimeout(() => textareaRef.current?.focus(), 50)
  }

  const handleSelectConversation = (conversationId: string) => {
    setActiveConversationId(conversationId)
    setHistoryDrawerOpen(false)
  }

  const submitQuestion = (
    rawQuestion: string,
    options?: { forceError?: boolean },
  ) => {
    const question = rawQuestion.trim()
    if (!question || isLoading || !activeConversation) return

    const targetConversationId = activeConversation.id
    const timestamp = formatTimeNow()
    const userMessage: PolicyMessage = {
      id: nextId('msg-u'),
      role: 'user',
      content: question,
      timestamp,
    }

    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== targetConversationId) return conv
        const isFirstMessage = conv.messages.length === 0
        return {
          ...conv,
          title: isFirstMessage ? buildConversationTitle(question) : conv.title,
          updatedAt: 'Just now',
          messages: [...conv.messages, userMessage],
        }
      }),
    )

    setInputValue('')
    setIsLoading(true)

    responseTimerRef.current = window.setTimeout(() => {
      const result = resolveDemoPolicyResponse(question, options)
      const assistantMessage: PolicyMessage = {
        id: nextId('msg-a'),
        role: 'assistant',
        content: result.answer,
        timestamp: formatTimeNow(),
        status: result.status,
        citation: result.citation,
        errorMessage: result.errorMessage,
        retryPrompt: result.status === 'error' ? question : undefined,
        suggestedFollowUps: result.suggestedFollowUps,
        isDemo: true,
      }

      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== targetConversationId) return conv
          return {
            ...conv,
            updatedAt: 'Just now',
            messages: [...conv.messages, assistantMessage],
          }
        }),
      )

      setIsLoading(false)
      responseTimerRef.current = null
    }, 850)
  }

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    submitQuestion(inputValue)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submitQuestion(inputValue)
    }
  }

  const handleCopyResponse = async (message: PolicyMessage) => {
    const formatted = formatMessageForCopy(message)
    try {
      await navigator.clipboard.writeText(formatted)
    } catch {
      // Clipboard may be blocked in restricted contexts; still give visual feedback.
    }

    setCopiedId(message.id)
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current)
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedId(null)
      copyTimerRef.current = null
    }, 2000)
  }

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-surface-subtle/70">
      <div className="border-b border-border-subtle p-3.5">
        <Button
          variant="primary"
          size="md"
          fullWidth
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={handleNewConversation}
        >
          New conversation
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <p className="px-2 pb-2 text-[10px] font-semibold tracking-[0.08em] text-ink-subtle uppercase">
          Chat History
        </p>
        <ul className="space-y-1">
          {conversations.map((conv) => {
            const isActive = conv.id === activeConversation?.id
            return (
              <li key={conv.id}>
                <button
                  type="button"
                  onClick={() => handleSelectConversation(conv.id)}
                  className={cn(
                    'focus-ring relative flex w-full items-start gap-2.5 rounded-[var(--radius-control)] px-2.5 py-2.5 text-left transition-colors',
                    isActive
                      ? 'bg-surface text-navy-900 shadow-[var(--shadow-xs)] ring-1 ring-border'
                      : 'text-ink-secondary hover:bg-surface/80 hover:text-ink-primary',
                  )}
                >
                  {isActive && (
                    <span
                      className="absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full bg-accent-600"
                      aria-hidden="true"
                    />
                  )}
                  <MessageSquare
                    className={cn(
                      'mt-0.5 h-4 w-4 shrink-0',
                      isActive ? 'text-navy-800' : 'text-ink-subtle',
                    )}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium">{conv.title}</p>
                    <p className="mt-0.5 text-[11px] text-ink-subtle">
                      {conv.updatedAt} · {conv.messages.length}{' '}
                      {conv.messages.length === 1 ? 'msg' : 'msgs'}
                    </p>
                  </div>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      {/* Convenient demo state previews for presentations */}
      <div className="space-y-2 border-t border-border-subtle p-3.5">
        <p className="text-[10px] font-semibold tracking-[0.08em] text-ink-subtle uppercase">
          Preview UI States
        </p>
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            disabled={isLoading}
            onClick={() =>
              submitQuestion('What is the corporate travel reimbursement policy?')
            }
            className="focus-ring flex items-center gap-2 rounded-[var(--radius-control)] border border-border bg-surface px-2.5 py-1.5 text-left text-[11px] font-medium text-ink-secondary transition-colors hover:border-warning-200 hover:bg-warning-50 hover:text-warning-800 disabled:opacity-50"
          >
            <AlertCircle className="h-3.5 w-3.5 text-warning-700" />
            Insufficient evidence state
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={() =>
              submitQuestion('What are the procurement approval thresholds?', {
                forceError: true,
              })
            }
            className="focus-ring flex items-center gap-2 rounded-[var(--radius-control)] border border-border bg-surface px-2.5 py-1.5 text-left text-[11px] font-medium text-ink-secondary transition-colors hover:border-danger-200 hover:bg-danger-50 hover:text-danger-800 disabled:opacity-50"
          >
            <AlertTriangle className="h-3.5 w-3.5 text-danger-700" />
            Error state with retry
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Sourcing & Procurement"
        title="AI Policy Assistant"
        description="Ask procurement policy, compliance threshold, and documentation questions with grounded citation previews."
        divider={false}
        badge={
          <Badge variant="info" size="sm">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Demo Preview · Local Mock Data
          </Badge>
        }
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<History className="h-4 w-4" />}
              onClick={() => setHistoryDrawerOpen((prev) => !prev)}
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
              New Conversation
            </Button>
          </div>
        }
      />

      {/* Unified two-column chat workspace */}
      <Card
        padding="none"
        className="relative flex min-h-[620px] overflow-hidden lg:h-[calc(100vh-210px)] lg:min-h-[580px]"
      >
        {/* Desktop chat history sidebar */}
        <aside
          aria-label="Conversation history"
          className="hidden w-72 shrink-0 border-r border-border lg:block"
        >
          {renderSidebarContent()}
        </aside>

        {/* Mobile history overlay drawer */}
        {historyDrawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-navy-950/40 backdrop-blur-[1px]"
              aria-hidden="true"
              onClick={() => setHistoryDrawerOpen(false)}
            />
            <aside
              aria-label="Mobile conversation history"
              className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-border bg-surface shadow-[var(--shadow-modal)]"
            >
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <span className="text-sm font-semibold text-ink-primary">
                  Conversations
                </span>
                <button
                  type="button"
                  onClick={() => setHistoryDrawerOpen(false)}
                  aria-label="Close chat history"
                  className="focus-ring inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-control)] text-ink-muted hover:bg-surface-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-hidden">
                {renderSidebarContent()}
              </div>
            </aside>
          </div>
        )}

        {/* Main conversation area */}
        <div className="flex min-w-0 flex-1 flex-col bg-surface">
          {/* Conversation header */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border-subtle px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink-primary">
                {activeConversation?.title ?? 'New conversation'}
              </p>
              <p className="text-[11px] text-ink-muted">
                Demonstration responses only · No live AI model or RAG backend
                connected
              </p>
            </div>
            <Badge variant="neutral" size="sm" className="hidden sm:inline-flex">
              4 demo policies
            </Badge>
          </div>

          {/* Scrollable message thread */}
          <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
            {activeConversation && activeConversation.messages.length === 0 ? (
              /* Empty Chat State */
              <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center py-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-white shadow-[var(--shadow-card)]">
                  <Sparkles className="h-7 w-7 text-accent-300" />
                </div>
                <h2 className="mt-4 text-xl font-semibold tracking-tight text-ink-primary">
                  How can I help with procurement policy today?
                </h2>
                <p className="mt-1.5 max-w-md text-sm text-ink-muted leading-relaxed">
                  Explore clearly labelled demonstration answers grounded in
                  mock enterprise policy documents and section citations.
                </p>

                <div className="mt-7 grid w-full grid-cols-1 gap-3 text-left sm:grid-cols-2">
                  {SUGGESTED_POLICY_QUESTIONS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={isLoading}
                      onClick={() => submitQuestion(item.question)}
                      className="focus-ring group flex flex-col gap-1.5 rounded-[var(--radius-card)] border border-border bg-surface-subtle/60 p-4 transition-all duration-150 hover:border-navy-200 hover:bg-navy-50/50 hover:shadow-[var(--shadow-card)] disabled:opacity-50"
                    >
                      <span className="text-[10px] font-semibold tracking-wider text-accent-700 uppercase">
                        {item.category}
                      </span>
                      <span className="text-sm font-medium text-ink-primary group-hover:text-navy-900">
                        {item.question}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-3xl space-y-5">
                {activeConversation?.messages.map((message) =>
                  message.role === 'user' ? (
                    <div key={message.id} className="flex justify-end">
                      <div className="max-w-[85%] space-y-1 sm:max-w-[75%]">
                        <div className="rounded-2xl rounded-tr-sm bg-navy-800 px-4 py-2.5 text-sm leading-relaxed text-white shadow-[var(--shadow-xs)]">
                          {message.content}
                        </div>
                        <p className="pr-1 text-right text-[11px] text-ink-subtle tabular-nums">
                          You · {message.timestamp}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <AiResponseCard
                      key={message.id}
                      message={message}
                      onCopy={handleCopyResponse}
                      copiedId={copiedId}
                      onAskFollowUp={(q) => submitQuestion(q)}
                      onRetry={(q) => submitQuestion(q)}
                      disabled={isLoading}
                    />
                  ),
                )}

                {/* Loading animation */}
                {isLoading && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex items-start gap-3"
                  >
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-white"
                      aria-hidden="true"
                    >
                      <Sparkles className="h-4 w-4 animate-pulse text-accent-300" />
                    </div>
                    <div className="flex-1 rounded-[var(--radius-card)] border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
                      <div className="flex items-center gap-2.5 text-xs font-medium text-navy-800">
                        <span>Searching policy documents</span>
                        <span className="inline-flex items-center gap-1">
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent-500 [animation-delay:-0.2s]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent-500 [animation-delay:-0.1s]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent-500" />
                        </span>
                      </div>
                      <div className="mt-3 space-y-2">
                        <div className="h-3 w-4/5 animate-pulse rounded bg-surface-muted" />
                        <div className="h-3 w-3/5 animate-pulse rounded bg-border-subtle" />
                      </div>
                    </div>
                  </div>
                )}

                <div ref={endOfMessagesRef} />
              </div>
            )}
          </div>

          {/* Suggested prompt chips strip when inside an active conversation */}
          {activeConversation && activeConversation.messages.length > 0 && (
            <div className="shrink-0 border-t border-border-subtle bg-surface-subtle/40 px-4 py-2 sm:px-6">
              <div className="mx-auto flex max-w-3xl items-center gap-2 overflow-x-auto pb-0.5">
                <span className="shrink-0 text-[11px] font-medium text-ink-subtle">
                  Suggested:
                </span>
                {SUGGESTED_POLICY_QUESTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isLoading}
                    onClick={() => submitQuestion(item.question)}
                    className="focus-ring shrink-0 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:border-navy-200 hover:bg-navy-50 hover:text-navy-900 disabled:opacity-50"
                  >
                    {item.question}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Question input composer */}
          <form
            onSubmit={handleFormSubmit}
            className="shrink-0 border-t border-border bg-surface p-3 sm:px-6 sm:py-4"
          >
            <div className="mx-auto max-w-3xl space-y-2">
              <div className="flex items-end gap-2.5 rounded-[var(--radius-card)] border border-border bg-surface-subtle/60 p-2 transition-colors focus-within:border-accent-500 focus-within:bg-surface focus-within:ring-3 focus-within:ring-accent-500/15">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={inputValue}
                  onChange={(event) => setInputValue(event.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={isLoading}
                  placeholder="Ask a procurement policy question…"
                  aria-label="Ask a procurement policy question"
                  className="max-h-28 min-h-[38px] flex-1 resize-none bg-transparent px-2 py-2 text-sm text-ink-primary placeholder:text-ink-subtle focus:outline-none disabled:opacity-60"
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
              <p className="text-center text-[11px] text-ink-subtle">
                Press <kbd className="font-mono text-[10px]">Enter</kbd> to send
                · <kbd className="font-mono text-[10px]">Shift + Enter</kbd> for
                new line · Demonstration data for frontend preview only
              </p>
            </div>
          </form>
        </div>
      </Card>
    </div>
  )
}
