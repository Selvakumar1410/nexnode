export type StrictnessMode = 'balanced' | 'hardcore';

export type NodeStatus = 'completed' | 'active' | 'locked' | 'frozen';

export type AICoreState =
  | 'idle'
  | 'listening'
  | 'analyzing'
  | 'strict_warning'
  | 'celebrating';

export interface FlowStep {
  title: string;
  detail: string;
  kind?: 'start' | 'process' | 'decision' | 'end';
}

export interface DryRunPointer {
  index: number;
  label: string;
  color?: 'blue' | 'emerald' | 'amber';
}

export interface DryRunStep {
  stepLabel: string;
  arrayValues: (string | number)[];
  pointers: DryRunPointer[];
  variables: Record<string, string>;
  explanation: string;
}

export interface AptitudeQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CoreCsSnippet {
  topic: string;
  summary: string;
  interviewQuestion: string;
  answerKey: string;
}

export interface StudyConcept {
  title: string;
  summary: string;
  keyTakeaway: string;
  visualDiagram?: string;
  flowSteps?: FlowStep[];
  dryRunSteps?: DryRunStep[];
  detailedExplanation?: string;
  codeSnippet?: string;
  commonMistakes?: string[];
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export interface PracticeProblem {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  prompt: string;
  hint: string;
  completed?: boolean;
}

export interface RecoveryChallenge {
  title: string;
  durationMins: number;
  compressedTopics: string[];
  taskPrompt: string;
}

export interface RoadmapNodeData {
  id: string;
  nodeNumber: number;
  title: string;
  subtitle: string;
  status: NodeStatus;
  isBossNode: boolean;
  isFinalNode?: boolean;
  estimatedMins: number;
  concepts: StudyConcept[];
  problems: PracticeProblem[];
  aptitude?: AptitudeQuestion[];
  coreCs?: CoreCsSnippet;
  lessonSource?: string;
  lessonLatencyMs?: number;
  codeScratchpad?: string;
  personalNotes?: string;
  tutorMessages?: TutorMessage[];
  gateScore?: number;
  unlockedAt?: string;
  scheduledDateLabel: string;
  recoveryChallenge?: RecoveryChallenge;
}

export type PrepMode = 'company' | 'general';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  provider: 'google' | 'demo_google' | 'guest';
}

export interface RecommendedPlanPhase {
  phaseTitle: string;
  dayRange: string;
  focusTopics: string[];
  outcome: string;
}

export interface PlannedDaySummary {
  dayNumber: number;
  title: string;
  subtitle: string;
  isBossNode?: boolean;
  isFinalNode?: boolean;
  concepts?: StudyConcept[];
  problems?: Omit<PracticeProblem, 'id' | 'completed'>[];
}

export interface AIRecommendedPlan {
  headline: string;
  strategySummary: string;
  dailyRoutine: string;
  phases: RecommendedPlanPhase[];
  highYieldFocus: string[];
  dailyPlan?: PlannedDaySummary[];
  providerName?: string;
  latencyMs?: number;
  source: string;
}

export interface OnboardingConfig {
  userName: string;
  prepMode?: PrepMode;
  targetGoal: string;
  targetCompany: string;
  targetRole: string;
  totalDays: number;
  interviewDate: string;
  dailyStartTime: string;
  dailyDurationMins: number;
  strictnessMode: StrictnessMode;
  experienceLevel?: string;
  focusNotes?: string;
  aiPlan?: AIRecommendedPlan;
  customDays?: PlannedDaySummary[];
  timezone: string;
  whatsappOptIn: boolean;
  whatsappNumber?: string;
}

export interface GateQuestion {
  id: string;
  type: 'conceptual' | 'scenario' | 'code_logic' | 'followup';
  label: string;
  prompt: string;
  expectedKeywords: string[];
  isWeaknessRepetition?: boolean;
}

export interface GateEvaluationResult {
  passed: boolean;
  score: number;
  weak_concepts: string[];
  mentor_message: string;
  micro_revision_note?: string;
  providerName?: string;
  latencyMs?: number;
  source: string;
}

export interface WeaknessItem {
  id: string;
  topicTag: string;
  mistakeSummary: string;
  mastered: boolean;
  createdAt: string;
}

export interface NexNodeState {
  onboarded: boolean;
  config: OnboardingConfig;
  nodes: RoadmapNodeData[];
  currentStreak: number;
  skipsUsedThisWeek: number;
  weaknesses: WeaknessItem[];
  lastActivityAt: string;
}

