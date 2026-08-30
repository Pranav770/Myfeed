export const CATEGORIES = [
  "Technology",
  "Design",
  "Business",
  "Health",
  "Science",
  "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface Save {
  id: string;
  user_id: string;
  url: string;
  title: string | null;
  description: string | null;
  image_url: string | null;
  domain: string | null;
  source_platform: string;
  category: Category | string;
  tags: string[];
  next_resurface_at: string;
  resurface_count: number;
  times_viewed: number;
  last_reviewed_at: string | null;
  is_archived: boolean;
  is_favourite: boolean;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  push_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface SearchResult extends Save {
  score: number;
}