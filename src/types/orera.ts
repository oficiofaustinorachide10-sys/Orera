export type AppRole =
  | 'visitante'
  | 'membro'
  | 'voluntario'
  | 'coordenador'
  | 'parceiro'
  | 'editor'
  | 'administrador'
  | 'superadministrador';

export interface OrganizationSettings {
  id: number;
  key: string;
  name: string;
  acronym: string;
  tagline: string;
  history: string;
  whoWeAre: string;
  mission: string;
  vision: string;
  valuesText: string;
  objectives: string;
  orgStructure: string;
  leadershipJson: Array<{ name: string; role: string; bio: string; isDemo?: boolean }>;
  email: string;
  phone: string;
  emergencyPhone: string;
  address: string;
  socialLinksJson: {
    facebook?: string;
    instagram?: string;
    linkedin?: string;
  };
  footerNote: string;
}

export type PublicationEntityType = 'news' | 'project' | 'event';

export interface PublicationSummary {
  averageStars: number;
  ratingsCount: number;
  totalStars: number;
  commentsCount: number;
  userRating?: number | null;
}

export interface PublicationComment {
  id: number;
  entityType: PublicationEntityType;
  entityId: number;
  userId: number;
  authorName: string;
  authorAvatar: string | null;
  content: string;
  createdAt: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export interface ProjectItem {
  id: number;
  title: string;
  slug: string;
  category: string;
  description: string;
  objectives: string;
  location: string;
  targetAudience: string;
  responsibleName: string;
  teamSummary: string | null;
  budget: string | null;
  status: string;
  startDate: string;
  endDate: string | null;
  indicators: string | null;
  results: string | null;
  imageUrl: string | null;
  partnerId: number | null;
  isDemo: boolean;
  engagement?: PublicationSummary;
}

export interface ActivityItem {
  id: number;
  projectId: number | null;
  title: string;
  description: string;
  activityDate: string;
  location: string;
  participantsCount: number;
  status: string;
  isDemo: boolean;
}

export interface NewsItem {
  id: number;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content: string;
  coverImage: string | null;
  authorName: string;
  publishedAt: string;
  status: string;
  isDemo: boolean;
  engagement?: PublicationSummary;
}

export interface EventItem {
  id: number;
  title: string;
  description: string;
  category: string;
  eventDate: string;
  eventTime: string;
  location: string;
  maxParticipants: number | null;
  status: string;
  imageUrl: string | null;
  registeredCount?: number;
  isDemo: boolean;
  engagement?: PublicationSummary;
}

export interface PartnerItem {
  id: number;
  organizationName: string;
  sector: string;
  description: string;
  logoUrl: string | null;
  website: string | null;
  contactEmail?: string;
  contactPhone?: string | null;
  status: string;
  isDemo: boolean;
}

export interface GalleryItem {
  id: number;
  title: string;
  album: string;
  category: string;
  mediaType: string;
  mediaUrl: string;
  caption: string;
  hasConsent: boolean;
  isDemo: boolean;
}

export interface DocumentItem {
  id: number;
  title: string;
  category: string;
  description: string;
  visibility: string;
  fileUrl: string | null;
  contentSummary: string | null;
  isDemo: boolean;
}

export interface AnnouncementItem {
  id: number;
  title: string;
  content: string;
  audience: string;
  priority: string;
  createdAt: string;
}

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  phone: string | null;
  province: string | null;
  district: string | null;
  bio: string | null;
  role: AppRole;
  photoConsent: boolean;
  isMinor: boolean;
  guardianConsent: boolean;
  notificationPrefs: {
    emailAlerts: boolean;
    eventAlerts: boolean;
    activityAlerts: boolean;
  } | null;
  createdAt: string;
}

export interface MembershipInfo {
  id: number;
  memberType: string;
  status: string;
  motivation: string | null;
  skills: string | null;
  joinedAt: string | null;
}

export interface MemberCardInfo {
  id: number;
  cardNumber: string;
  verificationToken: string;
  status: string;
  issuedAt: string;
  expiresAt: string;
}

export interface SessionData {
  user: UserProfile;
  membership: MembershipInfo | null;
  card: MemberCardInfo | null;
  partner: PartnerItem | null;
  unreadNotifications: number;
}

export interface PublicBootstrapData {
  settings: OrganizationSettings | null;
  projects: ProjectItem[];
  activities: ActivityItem[];
  news: NewsItem[];
  events: EventItem[];
  partners: PartnerItem[];
  gallery: GalleryItem[];
  documents: DocumentItem[];
  announcements: AnnouncementItem[];
}
