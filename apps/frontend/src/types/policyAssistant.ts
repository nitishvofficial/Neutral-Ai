export type PolicyResponseStatus =
  | 'answered'
  | 'insufficient_evidence'
  | 'error'

export interface PolicyCitation {
  documentName: string
  documentCode: string
  section: string
  page: string
  effectiveDate: string
  excerpt: string
}

export interface PolicyAssistantResult {
  status: PolicyResponseStatus
  answer: string
  citation?: PolicyCitation
  errorMessage?: string
  suggestedFollowUps?: ReadonlyArray<string>
}

export interface PolicyMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  status?: PolicyResponseStatus
  citation?: PolicyCitation
  errorMessage?: string
  retryPrompt?: string
  suggestedFollowUps?: ReadonlyArray<string>
  isDemo?: boolean
}

export interface PolicyConversation {
  id: string
  title: string
  updatedAt: string
  messages: PolicyMessage[]
}

export interface SuggestedQuestionItem {
  id: string
  question: string
  category: string
}
