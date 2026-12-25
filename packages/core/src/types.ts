import type { PostStatus } from "@gala/validation";

export interface Author {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  isSample: boolean;
}

export interface MediaImage {
  url: string;
  width: number;
  height: number;
  color: string | null;
}

export interface PostCard {
  id: string;
  title: string;
  excerpt: string;
  category: { slug: string; name: string };
  publishedAt: string | null;
  saveCount: number;
  isSample: boolean;
  author: Author;
  cover: MediaImage | null;
  mediaCount: number;
  place: { name: string; slug: string; neighborhood: string | null } | null;
  budget: number | null;
  occasions: string[];
  viewerSaved: boolean;
}

export interface PlaceSummary {
  id: string;
  slug: string;
  name: string;
  address: string | null;
  neighborhood: { slug: string; name: string } | null;
  category: { slug: string; name: string } | null;
  lat: number | null;
  lng: number | null;
  isSample: boolean;
}

export interface PlaceDetail extends PlaceSummary {
  description: string | null;
  priceLevel: number | null;
  priceNote: string | null;
  priceVerified: boolean;
  hours: unknown;
  hoursNote: string | null;
  hoursVerified: boolean;
  websiteUrl: string | null;
  reservationUrl: string | null;
  viewerSaved: boolean;
}

export interface PostMediaItem extends MediaImage {
  id: string;
  storagePath: string;
  altText: string | null;
  credit: string | null;
}

export interface PostDetail {
  id: string;
  title: string;
  caption: string;
  status: PostStatus;
  rejectionReason: string | null;
  category: { id: number; slug: string; name: string };
  occasions: string[];
  budget: number | null;
  publishedAt: string | null;
  createdAt: string;
  saveCount: number;
  isSample: boolean;
  author: Author;
  media: PostMediaItem[];
  places: PlaceSummary[];
  tags: string[];
  viewerSaved: boolean;
}

export interface Profile {
  id: string;
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  avatarPath: string | null;
  isSample: boolean;
  createdAt: string;
}

export interface CollectionSummary {
  id: string;
  ownerId: string;
  title: string;
  description: string | null;
  isPublic: boolean;
  itemCount: number;
  covers: MediaImage[];
  updatedAt: string;
}

export interface CollectionDetail extends CollectionSummary {
  owner: Author;
  posts: PostCard[];
}

export interface Category {
  id: number;
  slug: string;
  name: string;
  description: string | null;
}

export interface Neighborhood {
  id: number;
  slug: string;
  name: string;
  city: string;
}

export interface MyPost {
  id: string;
  title: string;
  status: PostStatus;
  rejectionReason: string | null;
  createdAt: string;
  publishedAt: string | null;
  cover: MediaImage | null;
}

export interface ModerationPost extends MyPost {
  caption: string;
  author: Author;
  submittedAt: string | null;
  mediaCount: number;
}

export interface ModerationReport {
  id: string;
  reason: string;
  details: string | null;
  status: string;
  createdAt: string;
  reporter: { username: string } | null;
  post: { id: string; title: string; status: PostStatus; author: { username: string } | null; cover: MediaImage | null };
}

export interface ModerationSuggestion {
  id: string;
  name: string;
  address: string | null;
  notes: string | null;
  status: string;
  createdAt: string;
  neighborhood: string | null;
  category: string | null;
  submittedBy: string | null;
}

export interface ModerationLogEntry {
  id: number;
  action: string;
  targetType: string;
  targetId: string;
  reason: string | null;
  createdAt: string;
  actor: string | null;
}
