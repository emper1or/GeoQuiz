/** Shared API response shapes. */

export type HealthResponse = {
  status: string;
};

export type QuizListItem = {
  id: string;
  title: string;
  class_name: string;
  status: string;
  created_at: string;
  object_count: number;
};

export type QuizObjectOut = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  error_radius_km: number;
  order_index: number;
  created_at: string;
};

export type QuizDetail = {
  id: string;
  teacher_id: string;
  title: string;
  description: string | null;
  class_name: string;
  error_radius_km: number;
  time_limit_sec: number;
  status: string;
  created_at: string;
  objects: QuizObjectOut[];
};
