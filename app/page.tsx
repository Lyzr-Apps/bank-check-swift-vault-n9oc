'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent, uploadFiles } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Progress } from '@/components/ui/progress'
import { Label } from '@/components/ui/label'
import {
  RiShieldCheckLine,
  RiDashboardLine,
  RiFileAddLine,
  RiHistoryLine,
  RiSearchLine,
  RiFilterLine,
  RiDownload2Line,
  RiCheckLine,
  RiAlertLine,
  RiCloseLine,
  RiArrowRightLine,
  RiUpload2Line,
  RiFileTextLine,
  RiMenuLine,
} from 'react-icons/ri'

// ─── Constants ────────────────────────────────────────────────────────────────

const AGENT_ID = '699a063af6d0f69291ed8dfd'
const STORAGE_KEY = 'docverify_history'
const ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png']
const ACCEPTED_EXTS = ['.pdf', '.jpg', '.jpeg', '.png']
const MAX_FILE_SIZE = 20 * 1024 * 1024
const DOC_TYPES = ['Passport', 'Bank Statement', 'Utility Bill', 'Pay Slip', 'Tax Return', 'Contract', 'Other']

const ANALYSIS_STEPS = [
  'Uploading document',
  'Analyzing structure',
  'Checking formatting',
  'Inspecting metadata',
  'Detecting tampering',
  'Generating report',
]

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface CategoryItem {
  name: string
  status: string
  severity: string
  findings: string
}

interface AnomalyItem {
  title: string
  severity: string
  description: string
  category: string
}

interface VerificationRecord {
  id: string
  documentName: string
  documentType: string
  uploadDate: string
  verdict: string
  confidenceScore: number
  recommendation: string
  summary: string
  categories: CategoryItem[]
  flaggedAnomalies: AnomalyItem[]
  reportUrl?: string
}

// ─── Sample Data ──────────────────────────────────────────────────────────────

const SAMPLE_RECORDS: VerificationRecord[] = [
  {
    id: 'sample-1',
    documentName: 'passport_john_doe.pdf',
    documentType: 'Passport',
    uploadDate: '2025-02-20T14:30:00Z',
    verdict: 'Authentic',
    confidenceScore: 94,
    recommendation: 'Proceed',
    summary: 'The passport document passed all authenticity checks. Document structure, font consistency, and metadata integrity are within expected parameters for this document type.',
    categories: [
      { name: 'Structural Integrity', status: 'Pass', severity: 'Low', findings: 'Document structure matches expected passport template. All required fields are present and properly positioned.' },
      { name: 'Font Consistency', status: 'Pass', severity: 'Low', findings: 'Font analysis shows consistent typeface usage throughout the document. No font substitution detected.' },
      { name: 'Metadata Coherence', status: 'Pass', severity: 'Low', findings: 'Document metadata is consistent with creation date and authoring software expectations.' },
      { name: 'Tamper Detection', status: 'Pass', severity: 'Low', findings: 'No signs of digital manipulation or splicing detected in the document layers.' },
    ],
    flaggedAnomalies: [],
    reportUrl: undefined,
  },
  {
    id: 'sample-2',
    documentName: 'bank_statement_q4.pdf',
    documentType: 'Bank Statement',
    uploadDate: '2025-02-19T10:15:00Z',
    verdict: 'Suspicious',
    confidenceScore: 52,
    recommendation: 'Review Manually',
    summary: 'The bank statement shows potential inconsistencies in formatting and metadata. Manual review is recommended before proceeding.',
    categories: [
      { name: 'Structural Integrity', status: 'Pass', severity: 'Low', findings: 'Document layout follows standard bank statement format.' },
      { name: 'Font Consistency', status: 'Warning', severity: 'Medium', findings: 'Two different font families detected in the transaction section, which deviates from the expected single-font layout.' },
      { name: 'Metadata Coherence', status: 'Warning', severity: 'Medium', findings: 'Document creation date does not match the statement period. Created 3 months after the stated period.' },
      { name: 'Content Legitimacy', status: 'Warning', severity: 'High', findings: 'Several transaction amounts show unusual rounding patterns not typical for this institution.' },
    ],
    flaggedAnomalies: [
      { title: 'Font Mismatch in Transactions', severity: 'Medium', description: 'Arial and Calibri fonts mixed in the transaction details section.', category: 'Font Consistency' },
      { title: 'Metadata Date Discrepancy', severity: 'Medium', description: 'PDF creation timestamp is January 2025, but statement covers September 2024.', category: 'Metadata Coherence' },
      { title: 'Unusual Rounding Patterns', severity: 'High', description: 'Multiple transactions end in .00 which is statistically improbable for organic spending.', category: 'Content Legitimacy' },
    ],
    reportUrl: undefined,
  },
  {
    id: 'sample-3',
    documentName: 'utility_bill_fake.png',
    documentType: 'Utility Bill',
    uploadDate: '2025-02-18T16:45:00Z',
    verdict: 'Forged',
    confidenceScore: 12,
    recommendation: 'Reject',
    summary: 'Multiple critical authenticity failures detected. The document appears to be artificially generated with significant evidence of tampering and AI-generation markers.',
    categories: [
      { name: 'Structural Integrity', status: 'Fail', severity: 'High', findings: 'Document layout does not match any known utility bill template from the stated provider.' },
      { name: 'Font Consistency', status: 'Fail', severity: 'High', findings: 'Multiple fonts detected that are inconsistent with the utility company branding.' },
      { name: 'AI-Generation Detection', status: 'Fail', severity: 'High', findings: 'Strong markers of AI-generated content detected in both text and visual elements.' },
      { name: 'Tamper Detection', status: 'Fail', severity: 'High', findings: 'Evidence of image splicing and layer manipulation detected.' },
    ],
    flaggedAnomalies: [
      { title: 'AI-Generated Text Patterns', severity: 'High', description: 'Text content shows hallmarks of large language model generation.', category: 'AI-Generation Detection' },
      { title: 'Invalid Company Logo', severity: 'High', description: 'Logo does not match the official branding of the stated utility provider.', category: 'Structural Integrity' },
      { title: 'Image Layer Manipulation', severity: 'High', description: 'Multiple image layers with different compression artifacts detected.', category: 'Tamper Detection' },
    ],
    reportUrl: undefined,
  },
  {
    id: 'sample-4',
    documentName: 'tax_return_2024.pdf',
    documentType: 'Tax Return',
    uploadDate: '2025-02-17T09:00:00Z',
    verdict: 'Authentic',
    confidenceScore: 89,
    recommendation: 'Proceed',
    summary: 'Tax return document passed authenticity verification. All structural and content checks are within acceptable parameters.',
    categories: [
      { name: 'Structural Integrity', status: 'Pass', severity: 'Low', findings: 'Document follows standard government tax form layout.' },
      { name: 'Metadata Coherence', status: 'Pass', severity: 'Low', findings: 'Metadata is consistent with government document creation tools.' },
      { name: 'Content Legitimacy', status: 'Pass', severity: 'Low', findings: 'Numerical values and calculations are internally consistent.' },
    ],
    flaggedAnomalies: [],
    reportUrl: undefined,
  },
  {
    id: 'sample-5',
    documentName: 'payslip_march.pdf',
    documentType: 'Pay Slip',
    uploadDate: '2025-02-16T11:20:00Z',
    verdict: 'Authentic',
    confidenceScore: 91,
    recommendation: 'Proceed',
    summary: 'Pay slip document verified as authentic. All checks passed successfully.',
    categories: [
      { name: 'Structural Integrity', status: 'Pass', severity: 'Low', findings: 'Standard payslip format recognized and verified.' },
      { name: 'Font Consistency', status: 'Pass', severity: 'Low', findings: 'Consistent font usage throughout the document.' },
      { name: 'Content Legitimacy', status: 'Pass', severity: 'Low', findings: 'All calculations and deductions are internally consistent.' },
    ],
    flaggedAnomalies: [],
    reportUrl: undefined,
  },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getVerdictColor(verdict: string): string {
  const v = (verdict ?? '').toLowerCase()
  if (v === 'authentic') return 'bg-green-100 text-green-800 border-green-300'
  if (v === 'suspicious') return 'bg-amber-100 text-amber-800 border-amber-300'
  if (v === 'forged') return 'bg-red-100 text-red-800 border-red-300'
  return 'bg-gray-100 text-gray-800 border-gray-300'
}

function getRecommendationColor(rec: string): string {
  const r = (rec ?? '').toLowerCase()
  if (r === 'proceed') return 'bg-green-50 border-green-200 text-green-800'
  if (r === 'review manually') return 'bg-amber-50 border-amber-200 text-amber-800'
  if (r === 'reject') return 'bg-red-50 border-red-200 text-red-800'
  return 'bg-gray-50 border-gray-200 text-gray-800'
}

function getStatusColor(status: string): string {
  const s = (status ?? '').toLowerCase()
  if (s === 'pass') return 'bg-green-100 text-green-800'
  if (s === 'warning') return 'bg-amber-100 text-amber-800'
  if (s === 'fail') return 'bg-red-100 text-red-800'
  return 'bg-gray-100 text-gray-800'
}

function getSeverityColor(severity: string): string {
  const s = (severity ?? '').toLowerCase()
  if (s === 'low') return 'bg-green-100 text-green-700'
  if (s === 'medium') return 'bg-amber-100 text-amber-700'
  if (s === 'high') return 'bg-red-100 text-red-700'
  return 'bg-gray-100 text-gray-700'
}

function getScoreColor(score: number): string {
  if (score >= 75) return '#16a34a'
  if (score >= 40) return '#d97706'
  return '#dc2626'
}

function getScoreTrackColor(score: number): string {
  if (score >= 75) return '#dcfce7'
  if (score >= 40) return '#fef3c7'
  return '#fee2e2'
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9)
}

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  } catch {
    return dateStr
  }
}

function loadHistory(): VerificationRecord[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveHistory(records: VerificationRecord[]): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
  } catch {
    // storage full or unavailable
  }
}

// ─── Confidence Gauge SVG ─────────────────────────────────────────────────────

function ConfidenceGauge({ score, size = 120 }: { score: number; size?: number }) {
  const radius = (size - 16) / 2
  const circumference = 2 * Math.PI * radius
  const safeScore = Math.max(0, Math.min(100, score ?? 0))
  const offset = circumference - (safeScore / 100) * circumference
  const color = getScoreColor(safeScore)
  const trackColor = getScoreTrackColor(safeScore)

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={trackColor} strokeWidth="8" />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} className="transition-all duration-1000" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold" style={{ color }}>{safeScore}</span>
        <span className="text-xs text-muted-foreground">/ 100</span>
      </div>
    </div>
  )
}

// ─── ErrorBoundary ────────────────────────────────────────────────────────────

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Navigation Types ─────────────────────────────────────────────────────────

type Screen = 'dashboard' | 'new' | 'results' | 'history'

interface NavItem {
  id: Screen
  label: string
  icon: React.ReactNode
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <RiDashboardLine className="w-5 h-5" /> },
  { id: 'new', label: 'New Verification', icon: <RiFileAddLine className="w-5 h-5" /> },
  { id: 'history', label: 'Verification History', icon: <RiHistoryLine className="w-5 h-5" /> },
]

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Page() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [sampleMode, setSampleMode] = useState(false)
  const [history, setHistory] = useState<VerificationRecord[]>([])
  const [selectedRecord, setSelectedRecord] = useState<VerificationRecord | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // New verification state
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [documentType, setDocumentType] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [processingStep, setProcessingStep] = useState(0)
  const [errorMessage, setErrorMessage] = useState('')
  const [filePreview, setFilePreview] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // History filter state
  const [searchQuery, setSearchQuery] = useState('')
  const [verdictFilter, setVerdictFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')

  // Load history from localStorage on mount
  useEffect(() => {
    setHistory(loadHistory())
  }, [])

  const displayHistory = sampleMode ? SAMPLE_RECORDS : history

  // Stats
  const totalVerifications = displayHistory.length
  const authenticCount = displayHistory.filter(r => (r.verdict ?? '').toLowerCase() === 'authentic').length
  const suspiciousCount = displayHistory.filter(r => (r.verdict ?? '').toLowerCase() === 'suspicious').length
  const forgedCount = displayHistory.filter(r => (r.verdict ?? '').toLowerCase() === 'forged').length

  const navigateTo = useCallback((screen: Screen) => {
    setCurrentScreen(screen)
    setErrorMessage('')
  }, [])

  const viewRecord = useCallback((record: VerificationRecord) => {
    setSelectedRecord(record)
    setCurrentScreen('results')
  }, [])

  const validateFile = useCallback((file: File): string | null => {
    const ext = '.' + (file.name.split('.').pop() ?? '').toLowerCase()
    if (!ACCEPTED_TYPES.includes(file.type) && !ACCEPTED_EXTS.includes(ext)) {
      return 'Unsupported file type. Please upload PDF, JPG, or PNG files only.'
    }
    if (file.size > MAX_FILE_SIZE) {
      return 'File exceeds 20MB size limit. Please upload a smaller file.'
    }
    return null
  }, [])

  const handleFileSelect = useCallback((file: File) => {
    const error = validateFile(file)
    if (error) {
      setErrorMessage(error)
      return
    }
    setErrorMessage('')
    setSelectedFile(file)
    if (file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = (e) => setFilePreview(e.target?.result as string)
      reader.readAsDataURL(file)
    } else {
      setFilePreview(null)
    }
  }, [validateFile])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer?.files?.[0]
    if (file) handleFileSelect(file)
  }, [handleFileSelect])

  const handleVerify = useCallback(async () => {
    if (!selectedFile || !documentType) return

    setIsProcessing(true)
    setProcessingStep(0)
    setErrorMessage('')

    const stepInterval = setInterval(() => {
      setProcessingStep(prev => {
        if (prev < ANALYSIS_STEPS.length - 1) return prev + 1
        return prev
      })
    }, 2500)

    try {
      const uploadResult = await uploadFiles(selectedFile)
      if (!uploadResult.success) {
        throw new Error(uploadResult.error ?? 'File upload failed. Please try again.')
      }

      setProcessingStep(1)

      setActiveAgentId(AGENT_ID)
      const result = await callAIAgent(
        `Analyze this ${documentType} document named "${selectedFile.name}" for authenticity. Perform a comprehensive multi-point inspection including structural integrity, font consistency, metadata coherence, content legitimacy, tamper detection, and AI-generation markers.`,
        AGENT_ID,
        { assets: uploadResult.asset_ids }
      )
      setActiveAgentId(null)

      clearInterval(stepInterval)
      setProcessingStep(ANALYSIS_STEPS.length - 1)

      if (!result.success) {
        throw new Error(result.error ?? 'Verification failed. Please try again.')
      }

      const agentData = result?.response?.result
      const verdict = (agentData?.verdict as string) ?? 'Unknown'
      const confidenceScore = typeof agentData?.confidence_score === 'number' ? agentData.confidence_score : 0
      const recommendation = (agentData?.recommendation as string) ?? 'Unknown'
      const docType = (agentData?.document_type as string) ?? documentType
      const docName = (agentData?.document_name as string) ?? selectedFile.name
      const summary = (agentData?.summary as string) ?? ''
      const categories: CategoryItem[] = Array.isArray(agentData?.categories) ? agentData.categories : []
      const flaggedAnomalies: AnomalyItem[] = Array.isArray(agentData?.flagged_anomalies) ? agentData.flagged_anomalies : []

      const artifacts = result?.module_outputs?.artifact_files
      const reportUrl = Array.isArray(artifacts) && artifacts.length > 0 ? artifacts[0]?.file_url : undefined

      const record: VerificationRecord = {
        id: generateId(),
        documentName: docName,
        documentType: docType,
        uploadDate: new Date().toISOString(),
        verdict,
        confidenceScore,
        recommendation,
        summary,
        categories,
        flaggedAnomalies,
        reportUrl,
      }

      const updatedHistory = [record, ...history]
      setHistory(updatedHistory)
      saveHistory(updatedHistory)

      setSelectedRecord(record)
      setCurrentScreen('results')

      setSelectedFile(null)
      setDocumentType('')
      setFilePreview(null)
    } catch (err) {
      clearInterval(stepInterval)
      setActiveAgentId(null)
      const msg = err instanceof Error ? err.message : 'An unexpected error occurred. Please try again.'
      setErrorMessage(msg)
    } finally {
      setIsProcessing(false)
      setProcessingStep(0)
    }
  }, [selectedFile, documentType, history])

  // Filtered history
  const filteredHistory = displayHistory.filter(r => {
    const matchesSearch = searchQuery === '' ||
      (r.documentName ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.documentType ?? '').toLowerCase().includes(searchQuery.toLowerCase())
    const matchesVerdict = verdictFilter === 'all' || (r.verdict ?? '').toLowerCase() === verdictFilter.toLowerCase()
    const matchesType = typeFilter === 'all' || (r.documentType ?? '').toLowerCase() === typeFilter.toLowerCase()
    return matchesSearch && matchesVerdict && matchesType
  })

  // ─── Dashboard Screen ──────────────────────────────────────────────────────

  function renderDashboard() {
    const recentRecords = displayHistory.slice(0, 10)

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-serif font-bold tracking-wide">Dashboard</h1>
            <p className="text-sm text-muted-foreground mt-1 font-sans" style={{ lineHeight: '1.65' }}>Overview of your document verification activity</p>
          </div>
          <Button onClick={() => navigateTo('new')} className="gap-2 self-start">
            <RiFileAddLine className="w-4 h-4" />
            New Verification
          </Button>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-sans">Total Verifications</p>
                  <p className="text-3xl font-bold font-serif mt-1">{totalVerifications}</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <RiShieldCheckLine className="w-6 h-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-sans">Authentic</p>
                  <p className="text-3xl font-bold font-serif mt-1 text-green-700">{authenticCount}</p>
                  <p className="text-xs text-muted-foreground mt-1">{totalVerifications > 0 ? Math.round((authenticCount / totalVerifications) * 100) : 0}% of total</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                  <RiCheckLine className="w-6 h-6 text-green-700" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-sans">Suspicious</p>
                  <p className="text-3xl font-bold font-serif mt-1 text-amber-700">{suspiciousCount}</p>
                  <p className="text-xs text-muted-foreground mt-1">{totalVerifications > 0 ? Math.round((suspiciousCount / totalVerifications) * 100) : 0}% of total</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center">
                  <RiAlertLine className="w-6 h-6 text-amber-700" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-sans">Forged</p>
                  <p className="text-3xl font-bold font-serif mt-1 text-red-700">{forgedCount}</p>
                  <p className="text-xs text-muted-foreground mt-1">{totalVerifications > 0 ? Math.round((forgedCount / totalVerifications) * 100) : 0}% of total</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                  <RiCloseLine className="w-6 h-6 text-red-700" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Verifications */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-serif">Recent Verifications</CardTitle>
            <CardDescription className="font-sans text-sm" style={{ lineHeight: '1.65' }}>Your most recent document verification results</CardDescription>
          </CardHeader>
          <CardContent>
            {recentRecords.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                  <RiUpload2Line className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="font-semibold font-serif text-lg mb-2">No verifications yet</h3>
                <p className="text-sm text-muted-foreground mb-4 font-sans" style={{ lineHeight: '1.65' }}>Upload your first document to get started</p>
                <Button onClick={() => navigateTo('new')} className="gap-2">
                  <RiFileAddLine className="w-4 h-4" />
                  Start Verification
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground font-sans">Document Name</th>
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground font-sans hidden sm:table-cell">Type</th>
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground font-sans hidden md:table-cell">Date</th>
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground font-sans">Verdict</th>
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground font-sans hidden sm:table-cell">Confidence</th>
                      <th className="py-3 px-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentRecords.map((record) => (
                      <tr key={record.id} className="border-b border-border/50 hover:bg-muted/30 cursor-pointer transition-colors" onClick={() => viewRecord(record)}>
                        <td className="py-3 px-2 font-medium font-sans">
                          <div className="flex items-center gap-2">
                            <RiFileTextLine className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                            <span className="truncate max-w-[200px]">{record.documentName ?? 'Unnamed'}</span>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-muted-foreground font-sans hidden sm:table-cell">{record.documentType ?? '-'}</td>
                        <td className="py-3 px-2 text-muted-foreground font-sans hidden md:table-cell">{formatDate(record.uploadDate ?? '')}</td>
                        <td className="py-3 px-2">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${getVerdictColor(record.verdict ?? '')}`}>
                            {record.verdict ?? 'Unknown'}
                          </span>
                        </td>
                        <td className="py-3 px-2 hidden sm:table-cell">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                              <div className="h-full rounded-full transition-all" style={{ width: `${record.confidenceScore ?? 0}%`, backgroundColor: getScoreColor(record.confidenceScore ?? 0) }} />
                            </div>
                            <span className="text-xs text-muted-foreground font-sans">{record.confidenceScore ?? 0}%</span>
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          <RiArrowRightLine className="w-4 h-4 text-muted-foreground" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Agent Info */}
        <Card className="border-dashed">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${activeAgentId ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/40'}`} />
                <span className="text-xs font-medium text-muted-foreground font-sans">Document Authenticity Agent</span>
              </div>
              <Separator orientation="vertical" className="h-4" />
              <span className="text-xs text-muted-foreground font-sans">Powered by AI-driven multi-point inspection</span>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ─── New Verification Screen ────────────────────────────────────────────────

  function renderNewVerification() {
    if (isProcessing) {
      return (
        <div className="flex items-center justify-center min-h-[60vh]">
          <Card className="w-full max-w-lg">
            <CardHeader className="text-center">
              <CardTitle className="font-serif text-xl">Analyzing Document</CardTitle>
              <CardDescription className="font-sans" style={{ lineHeight: '1.65' }}>Please wait while we verify your document...</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 pb-8">
              <div className="space-y-3">
                {ANALYSIS_STEPS.map((step, idx) => {
                  const isComplete = idx < processingStep
                  const isCurrent = idx === processingStep
                  return (
                    <div key={idx} className="flex items-center gap-3">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${isComplete ? 'bg-green-100 text-green-700' : isCurrent ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                        {isComplete ? (
                          <RiCheckLine className="w-3.5 h-3.5" />
                        ) : isCurrent ? (
                          <div className="w-3 h-3 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                        ) : (
                          <div className="w-2 h-2 rounded-full bg-muted-foreground/30" />
                        )}
                      </div>
                      <span className={`text-sm font-sans ${isComplete ? 'text-foreground' : isCurrent ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                        {step}
                      </span>
                    </div>
                  )
                })}
              </div>
              <Progress value={((processingStep + 1) / ANALYSIS_STEPS.length) * 100} className="h-2" />
            </CardContent>
          </Card>
        </div>
      )
    }

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-serif font-bold tracking-wide">New Verification</h1>
          <p className="text-sm text-muted-foreground mt-1 font-sans" style={{ lineHeight: '1.65' }}>Upload a document for AI-powered authenticity analysis</p>
        </div>

        <div className="flex justify-center">
          <Card className="w-full max-w-2xl">
            <CardHeader>
              <CardTitle className="font-serif text-lg">Upload Document</CardTitle>
              <CardDescription className="font-sans" style={{ lineHeight: '1.65' }}>Supported formats: PDF, JPG, PNG (max 20MB)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Error Message */}
              {errorMessage && (
                <div className="flex items-start gap-3 p-4 rounded-md bg-red-50 border border-red-200 text-red-800 text-sm">
                  <RiAlertLine className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-medium font-sans">Error</p>
                    <p className="mt-1 font-sans" style={{ lineHeight: '1.65' }}>{errorMessage}</p>
                  </div>
                  <button onClick={() => setErrorMessage('')} className="flex-shrink-0 hover:opacity-70 transition-opacity">
                    <RiCloseLine className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Drop Zone */}
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all duration-200 ${dragOver ? 'border-primary bg-primary/5 scale-[1.01]' : selectedFile ? 'border-green-400 bg-green-50/50' : 'border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/30'}`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) handleFileSelect(f)
                  }}
                />

                {selectedFile ? (
                  <div className="space-y-3">
                    {filePreview ? (
                      <div className="flex justify-center">
                        <img src={filePreview} alt="Preview" className="max-h-32 rounded-md shadow-sm" />
                      </div>
                    ) : (
                      <div className="flex justify-center">
                        <div className="w-16 h-16 rounded-lg bg-primary/10 flex items-center justify-center">
                          <RiFileTextLine className="w-8 h-8 text-primary" />
                        </div>
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-sm font-sans">{selectedFile.name}</p>
                      <p className="text-xs text-muted-foreground font-sans mt-1">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); setSelectedFile(null); setFilePreview(null) }}>
                      Change File
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex justify-center">
                      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                        <RiUpload2Line className="w-8 h-8 text-muted-foreground" />
                      </div>
                    </div>
                    <div>
                      <p className="font-medium text-sm font-sans">Drop your document here or click to browse</p>
                      <p className="text-xs text-muted-foreground mt-1 font-sans">PDF, JPG, or PNG up to 20MB</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Document Type */}
              <div className="space-y-2">
                <Label className="font-sans text-sm font-medium">Document Type</Label>
                <Select value={documentType} onValueChange={setDocumentType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select document type" />
                  </SelectTrigger>
                  <SelectContent>
                    {DOC_TYPES.map(t => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Verify Button */}
              <Button onClick={handleVerify} disabled={!selectedFile || !documentType} className="w-full gap-2" size="lg">
                <RiShieldCheckLine className="w-5 h-5" />
                Verify Document
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // ─── Results Screen ─────────────────────────────────────────────────────────

  function renderResults() {
    if (!selectedRecord) {
      return (
        <div className="text-center py-20">
          <p className="text-muted-foreground font-sans">No verification results to display.</p>
          <Button onClick={() => navigateTo('new')} className="mt-4 gap-2">
            <RiFileAddLine className="w-4 h-4" />
            Start New Verification
          </Button>
        </div>
      )
    }

    const r = selectedRecord
    const categories: CategoryItem[] = Array.isArray(r.categories) ? r.categories : []
    const anomalies: AnomalyItem[] = Array.isArray(r.flaggedAnomalies) ? r.flaggedAnomalies : []

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-serif font-bold tracking-wide">Verification Results</h1>
            <p className="text-sm text-muted-foreground mt-1 font-sans" style={{ lineHeight: '1.65' }}>{r.documentName ?? 'Document'} -- {r.documentType ?? 'Unknown type'}</p>
          </div>
          <div className="flex gap-2 self-start">
            {r.reportUrl && (
              <Button variant="outline" className="gap-2" asChild>
                <a href={r.reportUrl} target="_blank" rel="noopener noreferrer">
                  <RiDownload2Line className="w-4 h-4" />
                  Download Report
                </a>
              </Button>
            )}
            <Button variant="outline" onClick={() => navigateTo('new')} className="gap-2">
              <RiFileAddLine className="w-4 h-4" />
              New Verification
            </Button>
          </div>
        </div>

        {/* Verdict + Score */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="md:col-span-2">
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <ConfidenceGauge score={r.confidenceScore ?? 0} size={140} />
                <div className="flex-1 space-y-3">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider font-sans mb-1">Verdict</p>
                    <span className={`inline-flex items-center px-4 py-1.5 rounded-full text-sm font-semibold border ${getVerdictColor(r.verdict ?? '')}`}>
                      {(r.verdict ?? '').toLowerCase() === 'authentic' && <RiCheckLine className="w-4 h-4 mr-1.5" />}
                      {(r.verdict ?? '').toLowerCase() === 'suspicious' && <RiAlertLine className="w-4 h-4 mr-1.5" />}
                      {(r.verdict ?? '').toLowerCase() === 'forged' && <RiCloseLine className="w-4 h-4 mr-1.5" />}
                      {r.verdict ?? 'Unknown'}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider font-sans mb-1">Confidence Score</p>
                    <p className="text-lg font-bold font-serif" style={{ color: getScoreColor(r.confidenceScore ?? 0) }}>{r.confidenceScore ?? 0}%</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider font-sans mb-1">Uploaded</p>
                    <p className="text-sm font-sans">{formatDate(r.uploadDate ?? '')}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6 h-full flex flex-col justify-center">
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-sans mb-2">Recommendation</p>
              <div className={`p-4 rounded-lg border ${getRecommendationColor(r.recommendation ?? '')}`}>
                <div className="flex items-center gap-2 mb-1">
                  {(r.recommendation ?? '').toLowerCase() === 'proceed' && <RiCheckLine className="w-5 h-5" />}
                  {(r.recommendation ?? '').toLowerCase() === 'review manually' && <RiAlertLine className="w-5 h-5" />}
                  {(r.recommendation ?? '').toLowerCase() === 'reject' && <RiCloseLine className="w-5 h-5" />}
                  <span className="font-semibold font-serif">{r.recommendation ?? 'N/A'}</span>
                </div>
                <p className="text-xs mt-1 font-sans" style={{ lineHeight: '1.65' }}>
                  {(r.recommendation ?? '').toLowerCase() === 'proceed' && 'Document has passed verification. Safe to proceed with processing.'}
                  {(r.recommendation ?? '').toLowerCase() === 'review manually' && 'Document requires manual review before any decisions are made.'}
                  {(r.recommendation ?? '').toLowerCase() === 'reject' && 'Document has failed verification. Do not proceed with this document.'}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Summary */}
        {(r.summary ?? '') !== '' && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-serif">Summary</CardTitle>
            </CardHeader>
            <CardContent>
              {renderMarkdown(r.summary ?? '')}
            </CardContent>
          </Card>
        )}

        {/* Inspection Categories */}
        {categories.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-serif">Inspection Categories</CardTitle>
              <CardDescription className="font-sans" style={{ lineHeight: '1.65' }}>Detailed findings from each inspection area</CardDescription>
            </CardHeader>
            <CardContent>
              <Accordion type="multiple" className="w-full">
                {categories.map((cat, idx) => (
                  <AccordionItem key={idx} value={`cat-${idx}`}>
                    <AccordionTrigger className="hover:no-underline">
                      <div className="flex items-center gap-3 flex-1 text-left">
                        <span className="font-medium font-sans text-sm">{cat.name ?? 'Unnamed Category'}</span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(cat.status ?? '')}`}>
                          {cat.status ?? 'Unknown'}
                        </span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getSeverityColor(cat.severity ?? '')}`}>
                          {cat.severity ?? 'Unknown'}
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="pl-1 pt-1">
                        {renderMarkdown(cat.findings ?? 'No findings available.')}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        )}

        {/* Flagged Anomalies */}
        {anomalies.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-serif flex items-center gap-2">
                <RiAlertLine className="w-5 h-5 text-amber-600" />
                Flagged Anomalies
              </CardTitle>
              <CardDescription className="font-sans" style={{ lineHeight: '1.65' }}>{anomalies.length} anomal{anomalies.length === 1 ? 'y' : 'ies'} detected</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {anomalies.map((anomaly, idx) => (
                  <div key={idx} className="p-4 rounded-lg border bg-card/50">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <h4 className="font-medium text-sm font-sans">{anomaly.title ?? 'Untitled Anomaly'}</h4>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium flex-shrink-0 ${getSeverityColor(anomaly.severity ?? '')}`}>
                        {anomaly.severity ?? 'Unknown'}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground font-sans" style={{ lineHeight: '1.65' }}>{anomaly.description ?? 'No description available.'}</p>
                    <p className="text-xs text-muted-foreground mt-2 font-sans">Category: {anomaly.category ?? 'N/A'}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-4">
                <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-3">
                  <RiCheckLine className="w-6 h-6 text-green-700" />
                </div>
                <p className="font-medium text-sm font-sans">No anomalies detected</p>
                <p className="text-xs text-muted-foreground mt-1 font-sans">The document passed all inspection checks without any flagged issues.</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Agent Info */}
        <Card className="border-dashed">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${activeAgentId ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/40'}`} />
                <span className="text-xs font-medium text-muted-foreground font-sans">Document Authenticity Agent</span>
              </div>
              <Separator orientation="vertical" className="h-4" />
              <span className="text-xs text-muted-foreground font-sans">AI-powered multi-point document inspection</span>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ─── History Screen ─────────────────────────────────────────────────────────

  function renderHistory() {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-serif font-bold tracking-wide">Verification History</h1>
          <p className="text-sm text-muted-foreground mt-1 font-sans" style={{ lineHeight: '1.65' }}>Search and filter all past document verifications</p>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by document name or type..."
                  className="pl-9 font-sans"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Select value={verdictFilter} onValueChange={setVerdictFilter}>
                <SelectTrigger className="w-full sm:w-40">
                  <div className="flex items-center gap-2">
                    <RiFilterLine className="w-4 h-4 text-muted-foreground" />
                    <SelectValue placeholder="Verdict" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Verdicts</SelectItem>
                  <SelectItem value="authentic">Authentic</SelectItem>
                  <SelectItem value="suspicious">Suspicious</SelectItem>
                  <SelectItem value="forged">Forged</SelectItem>
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-full sm:w-44">
                  <div className="flex items-center gap-2">
                    <RiFilterLine className="w-4 h-4 text-muted-foreground" />
                    <SelectValue placeholder="Document Type" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {DOC_TYPES.map(t => (
                    <SelectItem key={t} value={t.toLowerCase()}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Results Table */}
        <Card>
          <CardContent className="pt-4">
            {filteredHistory.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                  <RiHistoryLine className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="font-semibold font-serif text-lg mb-2">No records found</h3>
                <p className="text-sm text-muted-foreground font-sans" style={{ lineHeight: '1.65' }}>
                  {displayHistory.length === 0
                    ? 'Start verifying documents to build your history.'
                    : 'No records match your current filters.'}
                </p>
                {displayHistory.length === 0 && (
                  <Button onClick={() => navigateTo('new')} className="mt-4 gap-2">
                    <RiFileAddLine className="w-4 h-4" />
                    Start Verification
                  </Button>
                )}
              </div>
            ) : (
              <ScrollArea className="max-h-[600px]">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-2 font-medium text-muted-foreground font-sans">Document Name</th>
                        <th className="text-left py-3 px-2 font-medium text-muted-foreground font-sans hidden sm:table-cell">Document Type</th>
                        <th className="text-left py-3 px-2 font-medium text-muted-foreground font-sans hidden md:table-cell">Upload Date</th>
                        <th className="text-left py-3 px-2 font-medium text-muted-foreground font-sans">Verdict</th>
                        <th className="text-left py-3 px-2 font-medium text-muted-foreground font-sans hidden sm:table-cell">Confidence</th>
                        <th className="py-3 px-2"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredHistory.map((record) => (
                        <tr key={record.id} className="border-b border-border/50 hover:bg-muted/30 cursor-pointer transition-colors" onClick={() => viewRecord(record)}>
                          <td className="py-3 px-2 font-medium font-sans">
                            <div className="flex items-center gap-2">
                              <RiFileTextLine className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                              <span className="truncate max-w-[250px]">{record.documentName ?? 'Unnamed'}</span>
                            </div>
                          </td>
                          <td className="py-3 px-2 text-muted-foreground font-sans hidden sm:table-cell">{record.documentType ?? '-'}</td>
                          <td className="py-3 px-2 text-muted-foreground font-sans hidden md:table-cell">{formatDate(record.uploadDate ?? '')}</td>
                          <td className="py-3 px-2">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${getVerdictColor(record.verdict ?? '')}`}>
                              {record.verdict ?? 'Unknown'}
                            </span>
                          </td>
                          <td className="py-3 px-2 hidden sm:table-cell">
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                                <div className="h-full rounded-full transition-all" style={{ width: `${record.confidenceScore ?? 0}%`, backgroundColor: getScoreColor(record.confidenceScore ?? 0) }} />
                              </div>
                              <span className="text-xs text-muted-foreground font-sans">{record.confidenceScore ?? 0}%</span>
                            </div>
                          </td>
                          <td className="py-3 px-2">
                            <RiArrowRightLine className="w-4 h-4 text-muted-foreground" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  // ─── Main Layout ────────────────────────────────────────────────────────────

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Sidebar - Desktop */}
        <aside className={`${sidebarOpen ? 'w-64' : 'w-0 overflow-hidden'} flex-shrink-0 border-r border-border bg-card transition-all duration-300 hidden md:block`}>
          <div className="h-full flex flex-col">
            {/* Sidebar Header */}
            <div className="p-5 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
                  <RiShieldCheckLine className="w-5 h-5 text-primary-foreground" />
                </div>
                <div>
                  <h2 className="font-serif font-bold text-base tracking-wide">DocVerify AI</h2>
                  <p className="text-[10px] text-muted-foreground font-sans uppercase tracking-wider">Document Authentication</p>
                </div>
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-sans transition-all ${currentScreen === item.id || (currentScreen === 'results' && item.id === 'history') ? 'bg-primary text-primary-foreground shadow-sm' : 'text-foreground hover:bg-muted'}`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>

            {/* Sidebar Footer - Sample Toggle */}
            <div className="p-4 border-t border-border">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-sans text-muted-foreground">Sample Data</Label>
                <Switch checked={sampleMode} onCheckedChange={setSampleMode} />
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <header className="h-14 border-b border-border bg-card flex items-center px-4 gap-3 flex-shrink-0">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="hidden md:flex p-1.5 rounded-md hover:bg-muted transition-colors">
              <RiMenuLine className="w-5 h-5" />
            </button>

            {/* Mobile branding */}
            <div className="flex md:hidden items-center gap-2">
              <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center">
                <RiShieldCheckLine className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-serif font-bold text-sm">DocVerify AI</span>
            </div>

            <div className="flex-1" />

            {/* Mobile navigation */}
            <div className="flex md:hidden items-center gap-1">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.id)}
                  className={`p-2 rounded-md transition-colors ${currentScreen === item.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}
                  title={item.label}
                >
                  {item.icon}
                </button>
              ))}
            </div>

            {/* Desktop sample toggle in header */}
            <div className="hidden md:flex items-center gap-2">
              <Label className="text-xs font-sans text-muted-foreground">Sample Data</Label>
              <Switch checked={sampleMode} onCheckedChange={setSampleMode} />
            </div>
          </header>

          {/* Page Content */}
          <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
            {currentScreen === 'dashboard' && renderDashboard()}
            {currentScreen === 'new' && renderNewVerification()}
            {currentScreen === 'results' && renderResults()}
            {currentScreen === 'history' && renderHistory()}
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
