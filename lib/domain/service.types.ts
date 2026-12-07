import type { ServiceId, TherapistId } from "./brand";

export interface Service {
  id: ServiceId;
  name: string;
  category: string | null;
  duration_minutes: number | null;
  price: number | null;
  description?: string | null;
  first_image_url?: string | null;
  is_active: boolean | null;
  updated_at: string | null;
}

export interface ServiceImage {
  id: string;
  service_id: ServiceId;
  image_url: string;
  sort_order: number | null;
}

export interface ServiceWithTherapists extends Service {
  therapists: Array<{
    id: TherapistId
    name: string
    title: string | null
    photo_url: string | null
    is_active: boolean
  }>
}

export interface ServiceImageAddInput {
  service_id: ServiceId
  image_url: string
  sort_order?: number
}

export interface ServiceImageDeleteInput {
  id: string
  service_id: ServiceId
}

export type TherapistSummary = {
  id: TherapistId
  name: string
  title: string | null
  photo_url: string | null
  bio_short: string | null
}