export interface EventSummary {
  id: number;
  slug: string;
  editionYear: number;
  name: string;
  tagline: string;
  description: string;
  eventStartAt: string;
  eventEndAt: string;
  countdownAt: string;
  venue: string;
  location: string;
  totalPrizePool: string;
  status: string;
  isDefault: boolean;
  cmsVersion: number;
  publishedAt?: string;
}

export interface EventSettings {
  feePerParticipant: number;
  currency: string;
  minTeamSize: number;
  maxTeamSize: number;
  maxTeamsCapacity: number;
  registrationOpen: boolean;
  registrationStartAt?: string;
  registrationEndAt?: string;
  requireProblemStatement: boolean;
  allowParticipantEdits: boolean;
  certificatesEnabled: boolean;
  leaderboardEnabled: boolean;
  checkInEnabled: boolean;
  razorpayTestMode: boolean;
  teamIdPrefix: string;
}

export interface CmsSection {
  id: number;
  sectionKey: string;
  title: string;
  displayOrder: number;
  isEnabled: boolean;
  content: Record<string, any>;
  draftContent?: Record<string, any> | null;
  workflowStatus: string;
  scheduledPublishAt?: string | null;
  updatedBy?: string;
  updatedAt?: string;
}

export interface Track {
  id: number;
  name: string;
  slug: string;
  icon: string;
  shortDescription: string;
  detailedDescription?: string;
  colorAccent?: string;
  displayOrder: number;
  isPublished: boolean;
}

export interface ProblemStatement {
  id: number;
  trackId: number | null;
  trackName: string;
  code: string;
  title: string;
  description: string;
  difficulty: string;
  deliverables?: string;
  isPublished: boolean;
  displayOrder: number;
}

export interface TimelineEvent {
  id: number;
  title: string;
  phaseLabel: string;
  description: string;
  startsAt: string;
  endsAt?: string;
  location?: string;
  displayOrder: number;
  isPublished: boolean;
}

export interface Prize {
  id: number;
  title: string;
  rankOrder: number;
  amountDisplay: string;
  amountValue: number;
  category: string;
  description?: string;
  perks?: string;
  isPublished: boolean;
}

export interface Sponsor {
  id: number;
  name: string;
  tier: string;
  logoUrl?: string | null;
  websiteUrl?: string;
  benefits?: string;
  displayOrder: number;
  isPublished: boolean;
}

export interface Faq {
  id: number;
  question: string;
  answer: string;
  category: string;
  displayOrder: number;
  isPublished: boolean;
}

export interface Announcement {
  id: number;
  title: string;
  message: string;
  priority: string;
  targetAudience: string;
  isPublished: boolean;
  scheduledPublishAt?: string;
  publishedAt?: string;
}

export interface LeaderboardEntry {
  rank: number;
  teamCode: string;
  teamName: string;
  trackName: string;
  score: number;
  checkedIn: boolean;
}

export interface PublicBootstrap {
  event: EventSummary;
  settings: EventSettings;
  registeredTeamsCount: number;
  confirmedTeamsCount: number;
  totalParticipantsCount: number;
  sections: Record<string, CmsSection>;
  orderedSections: CmsSection[];
  tracks: Track[];
  problemStatements: ProblemStatement[];
  timeline: TimelineEvent[];
  prizes: Prize[];
  sponsors: Sponsor[];
  faqs: Faq[];
  announcements: Announcement[];
  leaderboard: LeaderboardEntry[];
  previewMode: boolean;
  razorpayKeyId: string;
  razorpayMockMode: boolean;
}

export interface Participant {
  id: number;
  fullName: string;
  email: string;
  mobile: string;
  college: string;
  department: string;
  yearOfStudy: string;
  isLeader: boolean;
  checkedIn: boolean;
  checkedInAt?: string;
}

export interface TeamRegistration {
  teamId: number;
  teamCode: string;
  teamName: string;
  registrationNumber: string;
  registrationStatus: string;
  paymentStatus: string;
  teamSize: number;
  calculatedAmountPaise: number;
  calculatedAmountInr: number;
  currency: string;
  trackName: string;
  problemStatementCode?: string;
  problemStatementTitle?: string;
  qrToken: string;
  participants: Participant[];
  createdAt: string;
}

export interface PaymentRecord {
  id: number;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  amountPaise: number;
  amountInr: number;
  currency: string;
  status: string;
  paymentMethod?: string;
  failureReason?: string;
  receiptNumber: string;
  verifiedAt?: string;
  createdAt: string;
  teamCode: string;
  teamName: string;
}

export interface ParticipantDashboard {
  event: EventSummary;
  settings: EventSettings;
  team: TeamRegistration;
  qrCodeBase64: string;
  payments: PaymentRecord[];
  timeline: TimelineEvent[];
  announcements: Announcement[];
  certificates: {
    id: number;
    participantId: number;
    participantName: string;
    certificateCode: string;
    certificateType: string;
    issuedAt: string;
    downloadCount: number;
  }[];
}

export interface AuthSession {
  token: string;
  principalType: 'ADMIN' | 'PARTICIPANT';
  identifier: string;
  displayName: string;
  roleKey: string;
  permissions: string[];
}

export interface AdminAnalytics {
  totalTeams: number;
  totalParticipants: number;
  paidRegistrations: number;
  pendingPayments: number;
  failedPayments: number;
  checkedInTeams: number;
  totalRevenuePaise: number;
  totalRevenueInr: number;
  maxCapacity: number;
  capacityPercent: number;
  collegeWise: { label: string; count: number }[];
  teamSizeDistribution: { label: string; count: number }[];
  trackWise: { label: string; count: number }[];
}
