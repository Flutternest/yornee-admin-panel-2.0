export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      event_photos: {
        Row: {
          caption_en: string | null
          caption_fr: string | null
          created_at: string
          credit: string | null
          id: string
          image_url: string
          is_active: boolean
          page_scope: string
          sort_order: number
        }
        Insert: {
          caption_en?: string | null
          caption_fr?: string | null
          created_at?: string
          credit?: string | null
          id?: string
          image_url: string
          is_active?: boolean
          page_scope?: string
          sort_order?: number
        }
        Update: {
          caption_en?: string | null
          caption_fr?: string | null
          created_at?: string
          credit?: string | null
          id?: string
          image_url?: string
          is_active?: boolean
          page_scope?: string
          sort_order?: number
        }
        Relationships: []
      }
      buyer_info: {
        Row: {
          created_at: string
          email: string
          first_name: string
          heard_about: string
          id: string
          last_name: string
          phone: string
          registration_id: string
        }
        Insert: {
          created_at?: string
          email: string
          first_name: string
          heard_about: string
          id?: string
          last_name: string
          phone: string
          registration_id: string
        }
        Update: {
          created_at?: string
          email?: string
          first_name?: string
          heard_about?: string
          id?: string
          last_name?: string
          phone?: string
          registration_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "buyer_info_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: true
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          created_at: string
          description_en: string | null
          description_fr: string | null
          disclaimer_en: string | null
          disclaimer_fr: string | null
          event_date: string
          id: string
          image_url: string | null
          is_active: boolean
          location: string | null
          name_en: string
          name_fr: string
          publish_status: string
        }
        Insert: {
          created_at?: string
          description_en?: string | null
          description_fr?: string | null
          disclaimer_en?: string | null
          disclaimer_fr?: string | null
          event_date: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          location?: string | null
          name_en: string
          name_fr: string
          publish_status?: string
        }
        Update: {
          created_at?: string
          description_en?: string | null
          description_fr?: string | null
          disclaimer_en?: string | null
          disclaimer_fr?: string | null
          event_date?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          location?: string | null
          name_en?: string
          name_fr?: string
          publish_status?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          category: string
          created_at: string
          description_en: string | null
          description_fr: string | null
          external_link: string | null
          id: string
          image_url: string | null
          is_active: boolean
          price: number | null
          sort_order: number
          title_en: string
          title_fr: string
        }
        Insert: {
          category?: string
          created_at?: string
          description_en?: string | null
          description_fr?: string | null
          external_link?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          price?: number | null
          sort_order?: number
          title_en: string
          title_fr: string
        }
        Update: {
          category?: string
          created_at?: string
          description_en?: string | null
          description_fr?: string | null
          external_link?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          price?: number | null
          sort_order?: number
          title_en?: string
          title_fr?: string
        }
        Relationships: []
      }
      race_categories: {
        Row: {
          created_at: string
          description_en: string | null
          description_fr: string | null
          event_id: string
          id: string
          is_active: boolean
          max_participants: number | null
          name_en: string
          name_fr: string
          registration_fee: number | null
          start_time: string | null
        }
        Insert: {
          created_at?: string
          description_en?: string | null
          description_fr?: string | null
          event_id: string
          id?: string
          is_active?: boolean
          max_participants?: number | null
          name_en: string
          name_fr: string
          registration_fee?: number | null
          start_time?: string | null
        }
        Update: {
          created_at?: string
          description_en?: string | null
          description_fr?: string | null
          event_id?: string
          id?: string
          is_active?: boolean
          max_participants?: number | null
          name_en?: string
          name_fr?: string
          registration_fee?: number | null
          start_time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "race_categories_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      registration_participants: {
        Row: {
          address: string | null
          bib_number: number | null
          confirmation_email_sent_at: string | null
          country: string
          created_at: string
          date_of_birth: string
          email: string
          first_name: string
          id: string
          is_primary: boolean
          last_name: string
          phone: string | null
          postal_code: string | null
          race_category_id: string
          registration_id: string
          town: string | null
        }
        Insert: {
          address?: string | null
          bib_number?: number | null
          confirmation_email_sent_at?: string | null
          country?: string
          created_at?: string
          date_of_birth: string
          email: string
          first_name: string
          id?: string
          is_primary?: boolean
          last_name: string
          phone?: string | null
          postal_code?: string | null
          race_category_id: string
          registration_id: string
          town?: string | null
        }
        Update: {
          address?: string | null
          bib_number?: number | null
          confirmation_email_sent_at?: string | null
          country?: string
          created_at?: string
          date_of_birth?: string
          email?: string
          first_name?: string
          id?: string
          is_primary?: boolean
          last_name?: string
          phone?: string | null
          postal_code?: string | null
          race_category_id?: string
          registration_id?: string
          town?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "registration_participants_race_category_id_fkey"
            columns: ["race_category_id"]
            isOneToOne: false
            referencedRelation: "race_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registration_participants_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      registrations: {
        Row: {
          contact_email: string
          contact_phone: string | null
          created_at: string
          discount_amount: number | null
          event_id: string
          id: string
          promo_code_id: string | null
          promo_code_used: string | null
          status: string
          total_amount: number | null
          total_participants: number
          updated_at: string
        }
        Insert: {
          contact_email: string
          contact_phone?: string | null
          created_at?: string
          discount_amount?: number | null
          event_id: string
          id?: string
          promo_code_id?: string | null
          promo_code_used?: string | null
          status?: string
          total_amount?: number | null
          total_participants?: number
          updated_at?: string
        }
        Update: {
          contact_email?: string
          contact_phone?: string | null
          created_at?: string
          discount_amount?: number | null
          event_id?: string
          id?: string
          promo_code_id?: string | null
          promo_code_used?: string | null
          status?: string
          total_amount?: number | null
          total_participants?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "registrations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registrations_promo_code_id_fkey"
            columns: ["promo_code_id"]
            isOneToOne: false
            referencedRelation: "promo_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      promo_codes: {
        Row: {
          applicable_category_ids: string[] | null
          code: string
          created_at: string
          discount_type: string
          discount_value: number
          event_id: string
          id: string
          max_uses: number | null
          status: string
          uses_count: number
        }
        Insert: {
          applicable_category_ids?: string[] | null
          code: string
          created_at?: string
          discount_type?: string
          discount_value: number
          event_id: string
          id?: string
          max_uses?: number | null
          status?: string
          uses_count?: number
        }
        Update: {
          applicable_category_ids?: string[] | null
          code?: string
          created_at?: string
          discount_type?: string
          discount_value?: number
          event_id?: string
          id?: string
          max_uses?: number | null
          status?: string
          uses_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "promo_codes_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
