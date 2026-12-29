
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
            "admin_activity_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"actor_name": string | null,"created_at": string,"details": NonNullable<Json>,"entity_id": string | null,"entity_type": string | null,"id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"actor_name"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"entity_id"?: string | null,"entity_type"?: string | null,"id"?: never
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"actor_name"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"entity_id"?: string | null,"entity_type"?: string | null,"id"?: never
                  }
                  Relationships: [
                    
                  ]
                },"attendance": {
                  Row: {
                    "auto_closed": boolean,"check_in_at": string,"check_out_at": string | null,"created_at": string,"id": string,"member_id": string,"method": string,"recorded_by": string | null,"visit_date": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auto_closed"?: boolean,"check_in_at"?: string,"check_out_at"?: string | null,"created_at"?: string,"id"?: string,"member_id": string,"method"?: string,"recorded_by"?: string | null,"visit_date"?: string
                  }
                  Update: {
                    "auto_closed"?: boolean,"check_in_at"?: string,"check_out_at"?: string | null,"created_at"?: string,"id"?: string,"member_id"?: string,"method"?: string,"recorded_by"?: string | null,"visit_date"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendance_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member_balances"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "attendance_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"charges": {
                  Row: {
                    "amount": number,"created_at": string,"created_by": string | null,"description": string,"due_date": string | null,"id": string,"kind": Database["public"]['Enums']["charge_kind"],"member_id": string,"membership_id": string | null,"period_month": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"created_by"?: string | null,"description": string,"due_date"?: string | null,"id"?: string,"kind": Database["public"]['Enums']["charge_kind"],"member_id": string,"membership_id"?: string | null,"period_month": string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"created_by"?: string | null,"description"?: string,"due_date"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["charge_kind"],"member_id"?: string,"membership_id"?: string | null,"period_month"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "charges_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member_balances"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "charges_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "charges_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "charges_membership_id_fkey"
      columns: ["membership_id"]
isOneToOne: false
      referencedRelation: "memberships"
      referencedColumns: ["id"]
    }
                  ]
                },"contact_messages": {
                  Row: {
                    "created_at": string,"email": string | null,"handled_at": string | null,"handled_by": string | null,"id": string,"message": string,"name": string,"phone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string | null,"handled_at"?: string | null,"handled_by"?: string | null,"id"?: string,"message": string,"name": string,"phone"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"email"?: string | null,"handled_at"?: string | null,"handled_by"?: string | null,"id"?: string,"message"?: string,"name"?: string,"phone"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"exercises": {
                  Row: {
                    "category": Database["public"]['Enums']["exercise_category"],"created_at": string,"default_reps": string,"default_sets": number,"id": string,"image_url": string | null,"instructions": string | null,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": Database["public"]['Enums']["exercise_category"],"created_at"?: string,"default_reps"?: string,"default_sets"?: number,"id"?: string,"image_url"?: string | null,"instructions"?: string | null,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "category"?: Database["public"]['Enums']["exercise_category"],"created_at"?: string,"default_reps"?: string,"default_sets"?: number,"id"?: string,"image_url"?: string | null,"instructions"?: string | null,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"expenses": {
                  Row: {
                    "amount": number,"category": Database["public"]['Enums']["expense_category"],"created_at": string,"created_by": string | null,"description": string | null,"id": string,"spent_on": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"category": Database["public"]['Enums']["expense_category"],"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"spent_on"?: string,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"category"?: Database["public"]['Enums']["expense_category"],"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"spent_on"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"gallery_images": {
                  Row: {
                    "caption": string | null,"category": Database["public"]['Enums']["gallery_category"],"created_at": string,"id": string,"image_url": string,"is_published": boolean,"sort_order": number,"youtube_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "caption"?: string | null,"category": Database["public"]['Enums']["gallery_category"],"created_at"?: string,"id"?: string,"image_url": string,"is_published"?: boolean,"sort_order"?: number,"youtube_id"?: string | null
                  }
                  Update: {
                    "caption"?: string | null,"category"?: Database["public"]['Enums']["gallery_category"],"created_at"?: string,"id"?: string,"image_url"?: string,"is_published"?: boolean,"sort_order"?: number,"youtube_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"income": {
                  Row: {
                    "amount": number,"category": Database["public"]['Enums']["income_category"],"created_at": string,"created_by": string | null,"description": string | null,"id": string,"received_on": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"category": Database["public"]['Enums']["income_category"],"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"received_on"?: string,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"category"?: Database["public"]['Enums']["income_category"],"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"received_on"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"members": {
                  Row: {
                    "address": string | null,"age": number | null,"archived_at": string | null,"blood_group": string | null,"created_at": string,"created_by": string | null,"email": string | null,"emergency_contact_name": string | null,"emergency_contact_phone": string | null,"full_name": string,"gender": Database["public"]['Enums']["gender"],"id": string,"joining_date": string,"member_code": string,"monthly_fee": number,"notes": string | null,"phone": string,"photo_path": string | null,"status": Database["public"]['Enums']["member_status"],"trainer_id": string | null,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"age"?: number | null,"archived_at"?: string | null,"blood_group"?: string | null,"created_at"?: string,"created_by"?: string | null,"email"?: string | null,"emergency_contact_name"?: string | null,"emergency_contact_phone"?: string | null,"full_name": string,"gender": Database["public"]['Enums']["gender"],"id"?: string,"joining_date"?: string,"member_code"?: string,"monthly_fee"?: number,"notes"?: string | null,"phone": string,"photo_path"?: string | null,"status"?: Database["public"]['Enums']["member_status"],"trainer_id"?: string | null,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"age"?: number | null,"archived_at"?: string | null,"blood_group"?: string | null,"created_at"?: string,"created_by"?: string | null,"email"?: string | null,"emergency_contact_name"?: string | null,"emergency_contact_phone"?: string | null,"full_name"?: string,"gender"?: Database["public"]['Enums']["gender"],"id"?: string,"joining_date"?: string,"member_code"?: string,"monthly_fee"?: number,"notes"?: string | null,"phone"?: string,"photo_path"?: string | null,"status"?: Database["public"]['Enums']["member_status"],"trainer_id"?: string | null,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "members_trainer_id_fkey"
      columns: ["trainer_id"]
isOneToOne: false
      referencedRelation: "trainers"
      referencedColumns: ["id"]
    }
                  ]
                },"membership_plans": {
                  Row: {
                    "benefits": (string)[],"created_at": string,"description": string | null,"duration_months": number,"id": string,"is_active": boolean,"is_featured": boolean,"name": string,"price": number,"price_confirmed": boolean,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "benefits"?: (string)[],"created_at"?: string,"description"?: string | null,"duration_months": number,"id"?: string,"is_active"?: boolean,"is_featured"?: boolean,"name": string,"price": number,"price_confirmed"?: boolean,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "benefits"?: (string)[],"created_at"?: string,"description"?: string | null,"duration_months"?: number,"id"?: string,"is_active"?: boolean,"is_featured"?: boolean,"name"?: string,"price"?: number,"price_confirmed"?: boolean,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"memberships": {
                  Row: {
                    "created_at": string,"created_by": string | null,"duration_months": number,"end_date": string,"id": string,"member_id": string,"plan_id": string | null,"plan_name": string,"price": number,"start_date": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"duration_months": number,"end_date": string,"id"?: string,"member_id": string,"plan_id"?: string | null,"plan_name": string,"price": number,"start_date": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"duration_months"?: number,"end_date"?: string,"id"?: string,"member_id"?: string,"plan_id"?: string | null,"plan_name"?: string,"price"?: number,"start_date"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "memberships_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member_balances"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "memberships_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "memberships_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "memberships_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "membership_plans"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string | null,"created_at": string,"dedupe_key": string | null,"id": string,"kind": Database["public"]['Enums']["notification_kind"],"link": string | null,"member_id": string | null,"read_at": string | null,"recipient_role": Database["public"]['Enums']["app_role"] | null,"title": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"dedupe_key"?: string | null,"id"?: string,"kind": Database["public"]['Enums']["notification_kind"],"link"?: string | null,"member_id"?: string | null,"read_at"?: string | null,"recipient_role"?: Database["public"]['Enums']["app_role"] | null,"title": string,"user_id"?: string | null
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"dedupe_key"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["notification_kind"],"link"?: string | null,"member_id"?: string | null,"read_at"?: string | null,"recipient_role"?: Database["public"]['Enums']["app_role"] | null,"title"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member_balances"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "notifications_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount": number,"balance_after": number,"charge_amount": number,"charge_id": string,"created_at": string,"id": string,"member_id": string,"method": Database["public"]['Enums']["payment_method"],"note": string | null,"paid_before": number,"paid_on": string,"received_by": string | null,"reference": string | null,"transaction_code": string,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"balance_after": number,"charge_amount": number,"charge_id": string,"created_at"?: string,"id"?: string,"member_id": string,"method": Database["public"]['Enums']["payment_method"],"note"?: string | null,"paid_before": number,"paid_on"?: string,"received_by"?: string | null,"reference"?: string | null,"transaction_code": string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount"?: number,"balance_after"?: number,"charge_amount"?: number,"charge_id"?: string,"created_at"?: string,"id"?: string,"member_id"?: string,"method"?: Database["public"]['Enums']["payment_method"],"note"?: string | null,"paid_before"?: number,"paid_on"?: string,"received_by"?: string | null,"reference"?: string | null,"transaction_code"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_charge_id_fkey"
      columns: ["charge_id"]
isOneToOne: false
      referencedRelation: "charge_balances"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_charge_id_fkey"
      columns: ["charge_id"]
isOneToOne: false
      referencedRelation: "charges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member_balances"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "payments_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"full_name": string,"id": string,"phone": string | null,"role": Database["public"]['Enums']["app_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name"?: string,"id": string,"phone"?: string | null,"role"?: Database["public"]['Enums']["app_role"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string,"id"?: string,"phone"?: string | null,"role"?: Database["public"]['Enums']["app_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"site_media": {
                  Row: {
                    "alt": string | null,"image_url": string | null,"slot": string,"updated_at": string,"updated_by": string | null,"video_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alt"?: string | null,"image_url"?: string | null,"slot": string,"updated_at"?: string,"updated_by"?: string | null,"video_url"?: string | null
                  }
                  Update: {
                    "alt"?: string | null,"image_url"?: string | null,"slot"?: string,"updated_at"?: string,"updated_by"?: string | null,"video_url"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"site_settings": {
                  Row: {
                    "about_body": string,"address": string,"contact_is_sample": boolean,"email": string,"facebook_url": string | null,"hero_subtext": string,"id": number,"instagram_url": string | null,"joining_fee": number,"map_query": string,"mission": string,"opening_hours": string,"philosophy": string,"phone": string,"updated_at": string,"updated_by": string | null,"vision": string,"whatsapp_number": string | null,"youtube_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "about_body"?: string,"address"?: string,"contact_is_sample"?: boolean,"email"?: string,"facebook_url"?: string | null,"hero_subtext"?: string,"id"?: number,"instagram_url"?: string | null,"joining_fee"?: number,"map_query"?: string,"mission"?: string,"opening_hours"?: string,"philosophy"?: string,"phone"?: string,"updated_at"?: string,"updated_by"?: string | null,"vision"?: string,"whatsapp_number"?: string | null,"youtube_url"?: string | null
                  }
                  Update: {
                    "about_body"?: string,"address"?: string,"contact_is_sample"?: boolean,"email"?: string,"facebook_url"?: string | null,"hero_subtext"?: string,"id"?: number,"instagram_url"?: string | null,"joining_fee"?: number,"map_query"?: string,"mission"?: string,"opening_hours"?: string,"philosophy"?: string,"phone"?: string,"updated_at"?: string,"updated_by"?: string | null,"vision"?: string,"whatsapp_number"?: string | null,"youtube_url"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"testimonials": {
                  Row: {
                    "author_detail": string | null,"author_name": string,"created_at": string,"id": string,"is_published": boolean,"is_sample": boolean,"quote": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_detail"?: string | null,"author_name": string,"created_at"?: string,"id"?: string,"is_published"?: boolean,"is_sample"?: boolean,"quote": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "author_detail"?: string | null,"author_name"?: string,"created_at"?: string,"id"?: string,"is_published"?: boolean,"is_sample"?: boolean,"quote"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"trainers": {
                  Row: {
                    "bio": string | null,"created_at": string,"email": string | null,"experience_years": number,"full_name": string,"id": string,"phone": string | null,"photo_url": string | null,"show_on_website": boolean,"sort_order": number,"specialization": string,"status": Database["public"]['Enums']["trainer_status"],"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bio"?: string | null,"created_at"?: string,"email"?: string | null,"experience_years"?: number,"full_name": string,"id"?: string,"phone"?: string | null,"photo_url"?: string | null,"show_on_website"?: boolean,"sort_order"?: number,"specialization": string,"status"?: Database["public"]['Enums']["trainer_status"],"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "bio"?: string | null,"created_at"?: string,"email"?: string | null,"experience_years"?: number,"full_name"?: string,"id"?: string,"phone"?: string | null,"photo_url"?: string | null,"show_on_website"?: boolean,"sort_order"?: number,"specialization"?: string,"status"?: Database["public"]['Enums']["trainer_status"],"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"workout_assignments": {
                  Row: {
                    "assigned_by": string | null,"created_at": string,"end_date": string | null,"id": string,"is_active": boolean,"member_id": string,"notes": string | null,"plan_id": string,"start_date": string,"trainer_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_by"?: string | null,"created_at"?: string,"end_date"?: string | null,"id"?: string,"is_active"?: boolean,"member_id": string,"notes"?: string | null,"plan_id": string,"start_date"?: string,"trainer_id"?: string | null
                  }
                  Update: {
                    "assigned_by"?: string | null,"created_at"?: string,"end_date"?: string | null,"id"?: string,"is_active"?: boolean,"member_id"?: string,"notes"?: string | null,"plan_id"?: string,"start_date"?: string,"trainer_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_assignments_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member_balances"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "workout_assignments_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workout_assignments_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workout_assignments_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "workout_plans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workout_assignments_trainer_id_fkey"
      columns: ["trainer_id"]
isOneToOne: false
      referencedRelation: "trainers"
      referencedColumns: ["id"]
    }
                  ]
                },"workout_logs": {
                  Row: {
                    "created_at": string,"exercise_id": string | null,"id": string,"logged_on": string,"member_id": string,"notes": string | null,"recorded_by": string | null,"reps": string | null,"sets": number | null,"weight_kg": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"exercise_id"?: string | null,"id"?: string,"logged_on"?: string,"member_id": string,"notes"?: string | null,"recorded_by"?: string | null,"reps"?: string | null,"sets"?: number | null,"weight_kg"?: number | null
                  }
                  Update: {
                    "created_at"?: string,"exercise_id"?: string | null,"id"?: string,"logged_on"?: string,"member_id"?: string,"notes"?: string | null,"recorded_by"?: string | null,"reps"?: string | null,"sets"?: number | null,"weight_kg"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_logs_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workout_logs_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member_balances"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "workout_logs_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workout_logs_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"workout_plan_items": {
                  Row: {
                    "day_of_week": number,"exercise_id": string,"id": string,"notes": string | null,"plan_id": string,"position": number,"reps": string,"rest_seconds": number | null,"sets": number
                  }
                  ComputedFields: never
                  Insert: {
                    "day_of_week": number,"exercise_id": string,"id"?: string,"notes"?: string | null,"plan_id": string,"position"?: number,"reps": string,"rest_seconds"?: number | null,"sets": number
                  }
                  Update: {
                    "day_of_week"?: number,"exercise_id"?: string,"id"?: string,"notes"?: string | null,"plan_id"?: string,"position"?: number,"reps"?: string,"rest_seconds"?: number | null,"sets"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_plan_items_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workout_plan_items_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "workout_plans"
      referencedColumns: ["id"]
    }
                  ]
                },"workout_plans": {
                  Row: {
                    "created_at": string,"created_by": string | null,"description": string | null,"goal": string | null,"id": string,"image_url": string | null,"is_public": boolean,"level": Database["public"]['Enums']["workout_level"],"name": string,"summary": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"goal"?: string | null,"id"?: string,"image_url"?: string | null,"is_public"?: boolean,"level"?: Database["public"]['Enums']["workout_level"],"name": string,"summary"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"goal"?: string | null,"id"?: string,"image_url"?: string | null,"is_public"?: boolean,"level"?: Database["public"]['Enums']["workout_level"],"name"?: string,"summary"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "charge_balances": {
                  Row: {
                    "amount": number,"balance": number | null,"created_at": string,"created_by": string | null,"description": string,"due_date": string | null,"id": string,"kind": Database["public"]['Enums']["charge_kind"],"member_id": string,"membership_id": string | null,"paid": number | null,"period_month": string,"status": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "charges_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member_balances"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "charges_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "charges_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "charges_membership_id_fkey"
      columns: ["membership_id"]
isOneToOne: false
      referencedRelation: "memberships"
      referencedColumns: ["id"]
    }
                  ]
                },"member_balances": {
                  Row: {
                    "last_paid_on": string | null,"member_id": string,"oldest_due_month": string | null,"total_charged": number | null,"total_due": number | null,"total_paid": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"member_overview": {
                  Row: {
                    "address": string | null,"age": number | null,"archived_at": string | null,"blood_group": string | null,"created_at": string,"created_by": string | null,"current_plan_name": string | null,"email": string | null,"emergency_contact_name": string | null,"emergency_contact_phone": string | null,"full_name": string,"gender": Database["public"]['Enums']["gender"],"id": string,"joining_date": string,"member_code": string,"membership_end": string | null,"membership_start": string | null,"membership_state": string | null,"monthly_fee": number,"notes": string | null,"phone": string,"photo_path": string | null,"status": Database["public"]['Enums']["member_status"],"total_due": number | null,"trainer_id": string | null,"trainer_name": string | null,"updated_at": string,"user_id": string | null,"search_key": string | null
                  }
                  ComputedFields: "search_key"
                  Relationships: [
                    {
      foreignKeyName: "members_trainer_id_fkey"
      columns: ["trainer_id"]
isOneToOne: false
      referencedRelation: "trainers"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "assign_membership":
{ Args: { "p_charge_joining_fee"?: boolean,"p_member_id": string,"p_plan_id": string,"p_price"?: number,"p_start_date": string }; Returns: {
              "created_at": string,
"created_by": string | null,
"duration_months": number,
"end_date": string,
"id": string,
"member_id": string,
"plan_id": string | null,
"plan_name": string,
"price": number,
"start_date": string
            }
                          SetofOptions: {
        from: "*"
        to: "memberships"
        isOneToOne: true
        isSetofReturn: false
      } },
"assign_workout":
{ Args: { "p_end_date"?: string,"p_member_id": string,"p_notes"?: string,"p_plan_id": string,"p_start_date"?: string,"p_trainer_id"?: string }; Returns: {
              "assigned_by": string | null,
"created_at": string,
"end_date": string | null,
"id": string,
"is_active": boolean,
"member_id": string,
"notes": string | null,
"plan_id": string,
"start_date": string,
"trainer_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "workout_assignments"
        isOneToOne: true
        isSetofReturn: false
      } },
"auth_role":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]['Enums']["app_role"]
                           },
"check_in":
{ Args: { "p_member_id": string,"p_method"?: string }; Returns: {
              "auto_closed": boolean,
"check_in_at": string,
"check_out_at": string | null,
"created_at": string,
"id": string,
"member_id": string,
"method": string,
"recorded_by": string | null,
"visit_date": string
            }
                          SetofOptions: {
        from: "*"
        to: "attendance"
        isOneToOne: true
        isSetofReturn: false
      } },
"check_out":
{ Args: { "p_member_id": string }; Returns: {
              "auto_closed": boolean,
"check_in_at": string,
"check_out_at": string | null,
"created_at": string,
"id": string,
"member_id": string,
"method": string,
"recorded_by": string | null,
"visit_date": string
            }
                          SetofOptions: {
        from: "*"
        to: "attendance"
        isOneToOne: true
        isSetofReturn: false
      } },
"current_member_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"current_trainer_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"dashboard_stats":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"dhaka_today":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"format_bdt":
{ Args: { "v": number }; Returns: string
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_staff":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"next_member_code":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"pad_number":
{ Args: { "n": number,"width": number }; Returns: string
                           },
"record_payment":
{ Args: { "p_amount": number,"p_charge_id": string,"p_method": Database["public"]['Enums']["payment_method"],"p_note"?: string,"p_paid_on"?: string,"p_reference"?: string }; Returns: {
              "amount": number,
"balance_after": number,
"charge_amount": number,
"charge_id": string,
"created_at": string,
"id": string,
"member_id": string,
"method": Database["public"]['Enums']["payment_method"],
"note": string | null,
"paid_before": number,
"paid_on": string,
"received_by": string | null,
"reference": string | null,
"transaction_code": string,
"void_reason": string | null,
"voided_at": string | null,
"voided_by": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "payments"
        isOneToOne: true
        isSetofReturn: false
      } },
"refresh_expiry_notifications":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"search_key":
{ Args: { "m": Omit<Database["public"]['Views']["member_overview"]['Row'], Database["public"]['Views']["member_overview"]['ComputedFields']> }; Returns: string
                           },
"void_payment":
{ Args: { "p_payment_id": string,"p_reason": string }; Returns: {
              "amount": number,
"balance_after": number,
"charge_amount": number,
"charge_id": string,
"created_at": string,
"id": string,
"member_id": string,
"method": Database["public"]['Enums']["payment_method"],
"note": string | null,
"paid_before": number,
"paid_on": string,
"received_by": string | null,
"reference": string | null,
"transaction_code": string,
"void_reason": string | null,
"voided_at": string | null,
"voided_by": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "payments"
        isOneToOne: true
        isSetofReturn: false
      } }
          }
          Enums: {
            "app_role": "admin"|"trainer"|"member","charge_kind": "membership"|"joining"|"other","exercise_category": "chest"|"back"|"shoulder"|"biceps"|"triceps"|"legs"|"abs"|"cardio","expense_category": "equipment"|"electricity"|"rent"|"staff_salary"|"maintenance"|"other","gallery_category": "interior"|"training"|"equipment"|"trainers"|"members","gender": "male"|"female"|"other","income_category": "personal_training"|"supplements"|"locker_rent"|"day_pass"|"other","member_status": "active"|"inactive"|"suspended","notification_kind": "membership_expiring"|"membership_expired"|"payment_received"|"general","payment_method": "cash"|"bkash"|"nagad"|"bank_transfer","trainer_status": "active"|"on_leave"|"inactive","workout_level": "beginner"|"intermediate"|"advanced"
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
            "app_role": ["admin", "trainer", "member"],"charge_kind": ["membership", "joining", "other"],"exercise_category": ["chest", "back", "shoulder", "biceps", "triceps", "legs", "abs", "cardio"],"expense_category": ["equipment", "electricity", "rent", "staff_salary", "maintenance", "other"],"gallery_category": ["interior", "training", "equipment", "trainers", "members"],"gender": ["male", "female", "other"],"income_category": ["personal_training", "supplements", "locker_rent", "day_pass", "other"],"member_status": ["active", "inactive", "suspended"],"notification_kind": ["membership_expiring", "membership_expired", "payment_received", "general"],"payment_method": ["cash", "bkash", "nagad", "bank_transfer"],"trainer_status": ["active", "on_leave", "inactive"],"workout_level": ["beginner", "intermediate", "advanced"]
          }
        }
} as const
