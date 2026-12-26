// Shared content types for the church website.
//
// This file used to hold ~870 lines of mock-up data alongside these types:
// invented staff and clergy, ministry contacts on a domain the Cathedral does
// not own, sample events and blog posts, and a placeholder bank account number.
// Four stores initialised their state from it, so whenever the content API was
// unreachable the public site quietly served that mock-up copy instead of
// showing nothing. The stores now start empty and the data is gone.
//
// Only the type definitions remain, and they are the real thing: every CMS
// store and editor is typed against them, and the backend deliberately stores
// `data` unstructured so these stay the single definition of each content
// shape. Nothing here is data — the live copy lives in MongoDB and is edited
// at /cms.

export type ChurchEvent = {
  id: string;
  title: string;
  date: string;
  endDate?: string;
  time: string;
  location: string;
  category: 'Worship' | 'Fellowship' | 'Outreach' | 'Training' | 'Music' | 'Youth' | 'Children' | 'Special';
  description: string;
  /** Poster or promotional image for the event. */
  image?: string;
  registrationRequired: boolean;
  spotsLeft?: number;
  ministrySlug?: string;
};

export const MINISTRY_CATEGORIES = ['Core', 'Fellowship', 'Worship', 'Service'] as const;

export type Ministry = {
  id: string;
  slug: string;
  name: string;
  leader: string;
  leaderTitle: string;
  description: string;
  longDescription?: string;
  schedule: string;
  location: string;
  members: string;
  contact: string;
  color: string;
  bgColor: string;
  category: (typeof MINISTRY_CATEGORIES)[number];
  tags: string[];
  /** Show this ministry in the four-card grid on the home page. */
  featured?: boolean;
  /** Heroicons outline `d` path, drawn in the home page card. */
  icon?: string;
  /** Uploaded ministry logo. Replaces the `icon` medallion wherever one is set. */
  logo?: string;
  /** Portrait of the person named in `leader`. */
  leaderPhoto?: string;
  /**
   * Committee members besides the leader — treasurer, secretary and so on.
   * Names only. Their phone numbers live in the private `ministryContacts`
   * section, never here: this record is served by the public content API.
   */
  officials?: MinistryOfficial[];
};

export type MinistryOfficial = {
  id: string;
  role: string;
  name: string;
  /** Portrait. Optional — a committee member with no photo shows an initial. */
  photo?: string;
};

/**
 * Phone numbers for a ministry's leader and committee, one record per ministry
 * with the ministry's slug as its id.
 *
 * Split out of `Ministry` on purpose. These are volunteers' personal mobiles,
 * and `ministries` is a public section — a number stored there would be in the
 * unauthenticated API response and in the HTML of every page, regardless of
 * whether any component rendered it. `ministryContacts` is never published, so
 * the numbers are reachable only with a CMS token.
 */
export type MinistryContacts = {
  id: string;
  /** Phone for the person named in `Ministry.leader`. */
  leaderPhone?: string;
  /** Keyed by `MinistryOfficial.id`. */
  officialPhones?: Record<string, string>;
};

export type Leader = {
  id: string;
  name: string;
  role: string;
  title: string;
  bio: string;
  phone?: string;
  email?: string;
  ordained?: string;
  photo?: string;
};

export type GalleryItem = {
  id: string;
  caption: string;
  category: 'Worship' | 'Events' | 'Youth' | 'Community' | 'History';
  date: string;
  type: 'photo' | 'video';
  aspectRatio: 'landscape' | 'portrait' | 'square';
  bgColor: string;
  photo?: string;
  ministrySlug?: string;
};

export type BlogPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  author: string;
  authorRole: string;
  date: string;
  category: 'Announcement' | 'News' | 'Devotional' | 'Update';
  image?: string;
  featured?: boolean;
  tags: string[];
  published: boolean;
};

export type MinistryPost = {
  id: string;
  slug: string;
  title: string;
  content: string;
  excerpt: string;
  author: string;
  date: string;
  ministrySlug: string;
  category: 'Update' | 'Event' | 'Announcement' | 'Devotional';
  /** Header image, shown on the post and as its thumbnail in the list. */
  image?: string;
  published: boolean;
};

export type Resource = {
  id: string;
  title: string;
  category: 'Bulletin' | 'Prayer Guide' | 'Document' | 'News';
  date: string;
  fileType: string;
  fileSize: string;
  url?: string;
  description?: string;
};

export type Department = {
  id: string;
  name: string;
};

export type StaffMember = {
  id: string;
  name: string;
  title: string;
  role: string;
  departmentId: string;
  photo: string;
  bio?: string;
  email?: string;
};

export type CMSUserRole = 'super_admin' | 'church_admin' | 'ministry_admin';

export type CMSUser = {
  id: string;
  name: string;
  email: string;
  username: string;
  password: string;
  role: CMSUserRole;
  ministryAccess: string[];
  createdAt: string;
  active: boolean;
};
