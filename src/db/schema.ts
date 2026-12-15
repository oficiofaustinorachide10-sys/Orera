import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull(),
  avatarUrl: text('avatar_url'),
  phone: text('phone'),
  province: text('province'),
  district: text('district'),
  bio: text('bio'),
  role: text('role').notNull().default('visitante'),
  photoConsent: boolean('photo_consent').notNull().default(false),
  isMinor: boolean('is_minor').notNull().default(false),
  guardianConsent: boolean('guardian_consent').notNull().default(false),
  notificationPrefs: jsonb('notification_prefs').$type<{
    emailAlerts: boolean;
    eventAlerts: boolean;
    activityAlerts: boolean;
  }>().default({
    emailAlerts: true,
    eventAlerts: true,
    activityAlerts: true,
  }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const memberships = pgTable('memberships', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  memberType: text('member_type').notNull().default('membro'),
  status: text('status').notNull().default('pendente'),
  motivation: text('motivation'),
  skills: text('skills'),
  joinedAt: timestamp('joined_at'),
  reviewedBy: integer('reviewed_by').references(() => users.id),
  reviewedAt: timestamp('reviewed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const memberCards = pgTable('member_cards', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  cardNumber: text('card_number').notNull().unique(),
  verificationToken: text('verification_token').notNull().unique(),
  status: text('status').notNull().default('ativo'),
  issuedAt: timestamp('issued_at').defaultNow().notNull(),
  expiresAt: timestamp('expires_at').notNull(),
});

export const partners = pgTable('partners', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  organizationName: text('organization_name').notNull(),
  sector: text('sector').notNull(),
  description: text('description').notNull(),
  logoUrl: text('logo_url'),
  website: text('website'),
  contactEmail: text('contact_email').notNull(),
  contactPhone: text('contact_phone'),
  status: text('status').notNull().default('pendente'),
  approvedAt: timestamp('approved_at'),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  slug: text('slug').notNull().unique(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  objectives: text('objectives').notNull(),
  location: text('location').notNull(),
  targetAudience: text('target_audience').notNull(),
  responsibleName: text('responsible_name').notNull(),
  teamSummary: text('team_summary'),
  budget: text('budget'),
  status: text('status').notNull().default('Em execução'),
  startDate: text('start_date').notNull(),
  endDate: text('end_date'),
  indicators: text('indicators'),
  results: text('results'),
  imageUrl: text('image_url'),
  partnerId: integer('partner_id').references(() => partners.id, { onDelete: 'set null' }),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const activities = pgTable('activities', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  description: text('description').notNull(),
  activityDate: text('activity_date').notNull(),
  location: text('location').notNull(),
  participantsCount: integer('participants_count').notNull().default(0),
  status: text('status').notNull().default('Realizada'),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const events = pgTable('events', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  category: text('category').notNull(),
  eventDate: text('event_date').notNull(),
  eventTime: text('event_time').notNull(),
  location: text('location').notNull(),
  maxParticipants: integer('max_participants'),
  status: text('status').notNull().default('Publicado'),
  imageUrl: text('image_url'),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const eventRegistrations = pgTable('event_registrations', {
  id: serial('id').primaryKey(),
  eventId: integer('event_id')
    .references(() => events.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  participantName: text('participant_name').notNull(),
  participantEmail: text('participant_email').notNull(),
  participantPhone: text('participant_phone'),
  status: text('status').notNull().default('Confirmada'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const courses = pgTable('courses', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  instructorName: text('instructor_name').notNull(),
  durationHours: integer('duration_hours').notNull().default(8),
  category: text('category').notNull(),
  modulesJson: jsonb('modules_json').$type<
    Array<{ id: string; title: string; duration: string; summary: string }>
  >().notNull(),
  status: text('status').notNull().default('Ativo'),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const courseEnrollments = pgTable('course_enrollments', {
  id: serial('id').primaryKey(),
  courseId: integer('course_id')
    .references(() => courses.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  progressPercent: integer('progress_percent').notNull().default(0),
  completedModules: jsonb('completed_modules').$type<string[]>().notNull().default([]),
  status: text('status').notNull().default('Em curso'),
  certificateCode: text('certificate_code').unique(),
  issuedAt: timestamp('issued_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const news = pgTable('news', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  slug: text('slug').notNull().unique(),
  category: text('category').notNull(),
  excerpt: text('excerpt').notNull(),
  content: text('content').notNull(),
  coverImage: text('cover_image'),
  authorName: text('author_name').notNull(),
  publishedAt: text('published_at').notNull(),
  status: text('status').notNull().default('Publicado'),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const announcements = pgTable('announcements', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  audience: text('audience').notNull().default('todos'),
  priority: text('priority').notNull().default('normal'),
  createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const gallery = pgTable('gallery', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  album: text('album').notNull(),
  category: text('category').notNull(),
  mediaType: text('media_type').notNull().default('image'),
  mediaUrl: text('media_url').notNull(),
  caption: text('caption').notNull(),
  hasConsent: boolean('has_consent').notNull().default(true),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const documents = pgTable('documents', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  visibility: text('visibility').notNull().default('publico'),
  fileUrl: text('file_url'),
  contentSummary: text('content_summary'),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const supportRequests = pgTable('support_requests', {
  id: serial('id').primaryKey(),
  referenceCode: text('reference_code').notNull().unique(),
  isEmergency: boolean('is_emergency').notNull().default(true),
  urgency: text('urgency').notNull().default('alta'),
  reporterName: text('reporter_name'),
  phone: text('phone').notNull(),
  location: text('location'),
  violenceType: text('violence_type').notNull(),
  description: text('description').notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  status: text('status').notNull().default('Novo'),
  assignedTo: text('assigned_to'),
  confidentialNotes: text('confidential_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone'),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('Não lida'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const suggestions = pgTable('suggestions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  category: text('category').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  status: text('status').notNull().default('Recebida'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const internalMessages = pgTable('internal_messages', {
  id: serial('id').primaryKey(),
  senderId: integer('sender_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  recipientRole: text('recipient_role').notNull().default('coordenacao'),
  subject: text('subject').notNull(),
  body: text('body').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  message: text('message').notNull(),
  type: text('type').notNull().default('info'),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorEmail: text('actor_email').notNull(),
  actorRole: text('actor_role').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id'),
  details: text('details'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const organizationSettings = pgTable('organization_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  name: text('name').notNull(),
  acronym: text('acronym').notNull(),
  tagline: text('tagline').notNull(),
  history: text('history').notNull(),
  whoWeAre: text('who_we_are').notNull(),
  mission: text('mission').notNull(),
  vision: text('vision').notNull(),
  valuesText: text('values_text').notNull(),
  objectives: text('objectives').notNull(),
  orgStructure: text('org_structure').notNull(),
  leadershipJson: jsonb('leadership_json').$type<
    Array<{ name: string; role: string; bio: string; isDemo?: boolean }>
  >().notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  emergencyPhone: text('emergency_phone').notNull(),
  address: text('address').notNull(),
  socialLinksJson: jsonb('social_links_json').$type<{
    facebook?: string;
    instagram?: string;
    linkedin?: string;
  }>().notNull(),
  footerNote: text('footer_note').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const publicationComments = pgTable('publication_comments', {
  id: serial('id').primaryKey(),
  entityType: text('entity_type').notNull(),
  entityId: integer('entity_id').notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  authorName: text('author_name').notNull(),
  authorAvatar: text('author_avatar'),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const publicationStars = pgTable(
  'publication_stars',
  {
    id: serial('id').primaryKey(),
    entityType: text('entity_type').notNull(),
    entityId: integer('entity_id').notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    rating: integer('rating').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('publication_stars_entity_user_idx').on(
      table.entityType,
      table.entityId,
      table.userId,
    ),
  ],
);

