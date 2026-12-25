
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "analytics_events": {
                  Row: {
                    "anon_id": string,"created_at": string,"event": string,"id": number,"platform": string,"props": NonNullable<Json>,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "anon_id": string,"created_at"?: string,"event": string,"id"?: never,"platform": string,"props"?: NonNullable<Json>,"user_id"?: string | null
                  }
                  Update: {
                    "anon_id"?: string,"created_at"?: string,"event"?: string,"id"?: never,"platform"?: string,"props"?: NonNullable<Json>,"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"categories": {
                  Row: {
                    "description": string | null,"id": number,"is_active": boolean,"name": string,"slug": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string | null,"id": number,"is_active"?: boolean,"name": string,"slug": string,"sort_order"?: number
                  }
                  Update: {
                    "description"?: string | null,"id"?: number,"is_active"?: boolean,"name"?: string,"slug"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"collection_items": {
                  Row: {
                    "added_at": string,"collection_id": string,"post_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_at"?: string,"collection_id": string,"post_id": string
                  }
                  Update: {
                    "added_at"?: string,"collection_id"?: string,"post_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "collection_items_collection_id_fkey"
      columns: ["collection_id"]
isOneToOne: false
      referencedRelation: "collections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "collection_items_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    }
                  ]
                },"collections": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"is_public": boolean,"owner_id": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"is_public"?: boolean,"owner_id"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"is_public"?: boolean,"owner_id"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "collections_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"moderation_actions": {
                  Row: {
                    "action": Database["public"]['Enums']["moderation_action_type"],"actor_id": string | null,"created_at": string,"id": number,"metadata": NonNullable<Json>,"reason": string | null,"target_id": string,"target_type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": Database["public"]['Enums']["moderation_action_type"],"actor_id"?: string | null,"created_at"?: string,"id"?: never,"metadata"?: NonNullable<Json>,"reason"?: string | null,"target_id": string,"target_type": string
                  }
                  Update: {
                    "action"?: Database["public"]['Enums']["moderation_action_type"],"actor_id"?: string | null,"created_at"?: string,"id"?: never,"metadata"?: NonNullable<Json>,"reason"?: string | null,"target_id"?: string,"target_type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "moderation_actions_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"neighborhoods": {
                  Row: {
                    "center": unknown,"city": string,"id": number,"name": string,"slug": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "center"?: unknown,"city": string,"id": number,"name": string,"slug": string,"sort_order"?: number
                  }
                  Update: {
                    "center"?: unknown,"city"?: string,"id"?: number,"name"?: string,"slug"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"place_saves": {
                  Row: {
                    "created_at": string,"place_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"place_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"place_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_saves_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_saves_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"place_suggestions": {
                  Row: {
                    "address": string | null,"category_id": number | null,"created_at": string,"created_place_id": string | null,"id": string,"name": string,"neighborhood_id": number | null,"notes": string | null,"review_note": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"status": Database["public"]['Enums']["suggestion_status"],"submitted_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"category_id"?: number | null,"created_at"?: string,"created_place_id"?: string | null,"id"?: string,"name": string,"neighborhood_id"?: number | null,"notes"?: string | null,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["suggestion_status"],"submitted_by"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"category_id"?: number | null,"created_at"?: string,"created_place_id"?: string | null,"id"?: string,"name"?: string,"neighborhood_id"?: number | null,"notes"?: string | null,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["suggestion_status"],"submitted_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_suggestions_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_suggestions_created_place_id_fkey"
      columns: ["created_place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_suggestions_neighborhood_id_fkey"
      columns: ["neighborhood_id"]
isOneToOne: false
      referencedRelation: "neighborhoods"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_suggestions_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_suggestions_submitted_by_fkey"
      columns: ["submitted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"places": {
                  Row: {
                    "address": string | null,"category_id": number | null,"created_at": string,"description": string | null,"hours": Json | null,"hours_note": string | null,"hours_verified": boolean,"id": string,"is_sample": boolean,"lat": number | null,"lng": number | null,"location": unknown,"name": string,"neighborhood_id": number | null,"price_level": number | null,"price_note": string | null,"price_verified": boolean,"reservation_url": string | null,"search": unknown,"slug": string,"status": Database["public"]['Enums']["place_status"],"updated_at": string,"website_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"category_id"?: number | null,"created_at"?: string,"description"?: string | null,"hours"?: Json | null,"hours_note"?: string | null,"hours_verified"?: boolean,"id"?: string,"is_sample"?: boolean,"lat"?: never,"lng"?: never,"location"?: unknown,"name": string,"neighborhood_id"?: number | null,"price_level"?: number | null,"price_note"?: string | null,"price_verified"?: boolean,"reservation_url"?: string | null,"search"?: never,"slug": string,"status"?: Database["public"]['Enums']["place_status"],"updated_at"?: string,"website_url"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"category_id"?: number | null,"created_at"?: string,"description"?: string | null,"hours"?: Json | null,"hours_note"?: string | null,"hours_verified"?: boolean,"id"?: string,"is_sample"?: boolean,"lat"?: never,"lng"?: never,"location"?: unknown,"name"?: string,"neighborhood_id"?: number | null,"price_level"?: number | null,"price_note"?: string | null,"price_verified"?: boolean,"reservation_url"?: string | null,"search"?: never,"slug"?: string,"status"?: Database["public"]['Enums']["place_status"],"updated_at"?: string,"website_url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "places_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "places_neighborhood_id_fkey"
      columns: ["neighborhood_id"]
isOneToOne: false
      referencedRelation: "neighborhoods"
      referencedColumns: ["id"]
    }
                  ]
                },"post_media": {
                  Row: {
                    "alt_text": string | null,"credit": string | null,"dominant_color": string | null,"height": number,"id": string,"position": number,"post_id": string,"storage_path": string,"width": number
                  }
                  ComputedFields: never
                  Insert: {
                    "alt_text"?: string | null,"credit"?: string | null,"dominant_color"?: string | null,"height": number,"id"?: string,"position": number,"post_id": string,"storage_path": string,"width": number
                  }
                  Update: {
                    "alt_text"?: string | null,"credit"?: string | null,"dominant_color"?: string | null,"height"?: number,"id"?: string,"position"?: number,"post_id"?: string,"storage_path"?: string,"width"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_media_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    }
                  ]
                },"post_places": {
                  Row: {
                    "place_id": string,"position": number,"post_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "place_id": string,"position"?: number,"post_id": string
                  }
                  Update: {
                    "place_id"?: string,"position"?: number,"post_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_places_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_places_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    }
                  ]
                },"post_reports": {
                  Row: {
                    "created_at": string,"details": string | null,"id": string,"post_id": string,"reason": Database["public"]['Enums']["report_reason"],"reporter_id": string | null,"resolution_note": string | null,"resolved_at": string | null,"resolved_by": string | null,"status": Database["public"]['Enums']["report_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"details"?: string | null,"id"?: string,"post_id": string,"reason": Database["public"]['Enums']["report_reason"],"reporter_id"?: string | null,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["report_status"]
                  }
                  Update: {
                    "created_at"?: string,"details"?: string | null,"id"?: string,"post_id"?: string,"reason"?: Database["public"]['Enums']["report_reason"],"reporter_id"?: string | null,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["report_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_reports_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_reports_resolved_by_fkey"
      columns: ["resolved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"post_saves": {
                  Row: {
                    "created_at": string,"post_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"post_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"post_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_saves_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_saves_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"post_tags": {
                  Row: {
                    "post_id": string,"tag_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "post_id": string,"tag_id": number
                  }
                  Update: {
                    "post_id"?: string,"tag_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_tags_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_tags_tag_id_fkey"
      columns: ["tag_id"]
isOneToOne: false
      referencedRelation: "tags"
      referencedColumns: ["id"]
    }
                  ]
                },"posts": {
                  Row: {
                    "author_id": string,"budget": number | null,"caption": string,"category_id": number,"created_at": string,"id": string,"is_sample": boolean,"occasions": (string)[],"published_at": string | null,"rejection_reason": string | null,"save_count": number,"search": unknown,"status": Database["public"]['Enums']["post_status"],"submitted_at": string | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"budget"?: number | null,"caption"?: string,"category_id": number,"created_at"?: string,"id"?: string,"is_sample"?: boolean,"occasions"?: (string)[],"published_at"?: string | null,"rejection_reason"?: string | null,"save_count"?: number,"search"?: unknown,"status"?: Database["public"]['Enums']["post_status"],"submitted_at"?: string | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string,"budget"?: number | null,"caption"?: string,"category_id"?: number,"created_at"?: string,"id"?: string,"is_sample"?: boolean,"occasions"?: (string)[],"published_at"?: string | null,"rejection_reason"?: string | null,"save_count"?: number,"search"?: unknown,"status"?: Database["public"]['Enums']["post_status"],"submitted_at"?: string | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "posts_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"bio": string | null,"created_at": string,"display_name": string,"id": string,"is_sample": boolean,"suspended_at": string | null,"updated_at": string,"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"bio"?: string | null,"created_at"?: string,"display_name": string,"id": string,"is_sample"?: boolean,"suspended_at"?: string | null,"updated_at"?: string,"username": string
                  }
                  Update: {
                    "avatar_path"?: string | null,"bio"?: string | null,"created_at"?: string,"display_name"?: string,"id"?: string,"is_sample"?: boolean,"suspended_at"?: string | null,"updated_at"?: string,"username"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rate_limit_events": {
                  Row: {
                    "action": string,"created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"created_at"?: string,"user_id": string
                  }
                  Update: {
                    "action"?: string,"created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"tags": {
                  Row: {
                    "created_at": string,"id": number,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"slug": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_roles": {
                  Row: {
                    "granted_at": string,"role": Database["public"]['Enums']["app_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "granted_at"?: string,"role": Database["public"]['Enums']["app_role"],"user_id": string
                  }
                  Update: {
                    "granted_at"?: string,"role"?: Database["public"]['Enums']["app_role"],"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "build_post_search":
{ Args: { "p_caption": string,"p_category_id": number,"p_post_id": string,"p_title": string }; Returns: unknown
                           },
"can_view_collection":
{ Args: { "p_collection_id": string }; Returns: boolean
                           },
"can_view_post":
{ Args: { "p_post_id": string }; Returns: boolean
                           },
"delete_my_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"enforce_rate_limit":
{ Args: { "p_action": string,"p_max": number,"p_window": string }; Returns: undefined
                           },
"is_active_user":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_locked_media":
{ Args: { "p_path": string }; Returns: boolean
                           },
"is_moderator":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"moderate_post":
{ Args: { "p_decision": string,"p_post_id": string,"p_reason"?: string }; Returns: Database["public"]['Enums']["post_status"]
                           },
"my_account_status":
{ Args: Record<PropertyKey, never>; Returns: {
              "is_moderator": boolean,"suspended_at": string
            }[]
                           },
"owns_collection":
{ Args: { "p_collection_id": string }; Returns: boolean
                           },
"refresh_post_search":
{ Args: { "p_post_id": string }; Returns: undefined
                           },
"require_moderator":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"resolve_report":
{ Args: { "p_note"?: string,"p_remove_post"?: boolean,"p_report_id": string,"p_resolution": string }; Returns: undefined
                           },
"review_place_suggestion":
{ Args: { "p_decision": string,"p_lat"?: number,"p_lng"?: number,"p_note"?: string,"p_suggestion_id": string }; Returns: string
                           },
"search_places":
{ Args: { "p_limit"?: number,"p_q": string }; Returns: {
              "category_name": string,"id": string,"is_sample": boolean,"name": string,"neighborhood_name": string,"slug": string
            }[]
                           },
"search_posts":
{ Args: { "p_author"?: string,"p_budget"?: number,"p_category"?: string,"p_lat"?: number,"p_limit"?: number,"p_lng"?: number,"p_neighborhood"?: string,"p_occasion"?: string,"p_offset"?: number,"p_place"?: string,"p_q"?: string,"p_radius"?: number,"p_sort"?: string,"p_tags"?: (string)[] }; Returns: {
              "author_avatar_path": string,"author_display_name": string,"author_id": string,"author_username": string,"budget": number,"category_name": string,"category_slug": string,"cover_color": string,"cover_height": number,"cover_path": string,"cover_width": number,"excerpt": string,"id": string,"is_sample": boolean,"media_count": number,"neighborhood_name": string,"occasions": (string)[],"place_name": string,"place_slug": string,"published_at": string,"save_count": number,"score": number,"title": string,"viewer_saved": boolean
            }[]
                           },
"set_user_suspended":
{ Args: { "p_reason"?: string,"p_suspended": boolean,"p_user_id": string }; Returns: undefined
                           },
"to_prefix_tsquery":
{ Args: { "p_q": string }; Returns: unknown
                           },
"upsert_post":
{ Args: { "p_budget": number,"p_caption": string,"p_category_id": number,"p_media": Json,"p_occasions": (string)[],"p_place_ids": (string)[],"p_post_id": string,"p_submit": boolean,"p_tags": (string)[],"p_title": string }; Returns: string
                           }
          }
          Enums: {
            "app_role": "moderator"|"admin","moderation_action_type": "post_published"|"post_rejected"|"post_removed"|"post_restored"|"report_actioned"|"report_dismissed"|"suggestion_approved"|"suggestion_rejected"|"user_suspended"|"user_unsuspended","place_status": "active"|"hidden","post_status": "draft"|"pending"|"published"|"rejected"|"removed","report_reason": "spam"|"misleading"|"inappropriate"|"harassment"|"copyright"|"other","report_status": "open"|"actioned"|"dismissed","suggestion_status": "pending"|"approved"|"rejected"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "app_role": ["moderator", "admin"],"moderation_action_type": ["post_published", "post_rejected", "post_removed", "post_restored", "report_actioned", "report_dismissed", "suggestion_approved", "suggestion_rejected", "user_suspended", "user_unsuspended"],"place_status": ["active", "hidden"],"post_status": ["draft", "pending", "published", "rejected", "removed"],"report_reason": ["spam", "misleading", "inappropriate", "harassment", "copyright", "other"],"report_status": ["open", "actioned", "dismissed"],"suggestion_status": ["pending", "approved", "rejected"]
          }
        }
} as const
