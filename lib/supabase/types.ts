export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      workspaces: {
        Row: {
          id: string;
          name: string;
          slug: string;
          logo_url: string | null;
          plan: string;
          max_members: number;
          max_docs: number;
          ai_queries_used: number;
          ai_queries_limit: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<
          Database["public"]["Tables"]["workspaces"]["Row"],
          "id" | "created_at" | "updated_at"
        > &
          Partial<
            Pick<
              Database["public"]["Tables"]["workspaces"]["Row"],
              "id" | "created_at" | "updated_at"
            >
          >;
        Update: Partial<
          Database["public"]["Tables"]["workspaces"]["Insert"]
        >;
      };
      workspace_members: {
        Row: {
          id: string;
          workspace_id: string;
          user_id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          role: string;
          created_at: string;
        };
        Insert: Omit<
          Database["public"]["Tables"]["workspace_members"]["Row"],
          "id" | "created_at"
        > &
          Partial<
            Pick<
              Database["public"]["Tables"]["workspace_members"]["Row"],
              "id" | "created_at"
            >
          >;
        Update: Partial<
          Database["public"]["Tables"]["workspace_members"]["Insert"]
        >;
      };
      workspace_invites: {
        Row: {
          id: string;
          workspace_id: string;
          email: string;
          role: string;
          token: string;
          invited_by: string;
          accepted_at: string | null;
          expires_at: string;
          created_at: string;
        };
        Insert: Omit<
          Database["public"]["Tables"]["workspace_invites"]["Row"],
          "id" | "created_at" | "token"
        > &
          Partial<
            Pick<
              Database["public"]["Tables"]["workspace_invites"]["Row"],
              "id" | "created_at" | "token"
            >
          >;
        Update: Partial<
          Database["public"]["Tables"]["workspace_invites"]["Insert"]
        >;
      };
      folders: {
        Row: {
          id: string;
          workspace_id: string;
          parent_id: string | null;
          name: string;
          icon: string | null;
          position: number;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<
          Database["public"]["Tables"]["folders"]["Row"],
          "id" | "created_at" | "updated_at"
        > &
          Partial<
            Pick<
              Database["public"]["Tables"]["folders"]["Row"],
              "id" | "created_at" | "updated_at"
            >
          >;
        Update: Partial<
          Database["public"]["Tables"]["folders"]["Insert"]
        >;
      };
      documents: {
        Row: {
          id: string;
          workspace_id: string;
          folder_id: string | null;
          title: string;
          content: Json | null;
          content_text: string | null;
          content_html: string | null;
          emoji: string | null;
          cover_url: string | null;
          status: string;
          is_verified: boolean;
          verified_by: string | null;
          verified_at: string | null;
          access: string;
          created_by: string;
          updated_by: string | null;
          view_count: number;
          word_count: number;
          reading_time_minutes: number;
          is_deleted: boolean;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<
          Database["public"]["Tables"]["documents"]["Row"],
          "id" | "created_at" | "updated_at"
        > &
          Partial<
            Pick<
              Database["public"]["Tables"]["documents"]["Row"],
              "id" | "created_at" | "updated_at"
            >
          >;
        Update: Partial<
          Database["public"]["Tables"]["documents"]["Insert"]
        >;
      };
      document_chunks: {
        Row: {
          id: string;
          document_id: string;
          workspace_id: string;
          chunk_text: string;
          chunk_index: number;
          token_count: number | null;
          embedding: number[] | null;
          created_at: string;
        };
        Insert: Omit<
          Database["public"]["Tables"]["document_chunks"]["Row"],
          "id" | "created_at"
        > &
          Partial<
            Pick<
              Database["public"]["Tables"]["document_chunks"]["Row"],
              "id" | "created_at"
            >
          >;
        Update: Partial<
          Database["public"]["Tables"]["document_chunks"]["Insert"]
        >;
      };
      search_queries: {
        Row: {
          id: string;
          workspace_id: string;
          user_id: string;
          query: string;
          answer: string | null;
          source_document_ids: string[] | null;
          had_results: boolean;
          response_time_ms: number | null;
          feedback: number | null;
          channel: string;
          created_at: string;
        };
        Insert: Omit<
          Database["public"]["Tables"]["search_queries"]["Row"],
          "id" | "created_at"
        > &
          Partial<
            Pick<
              Database["public"]["Tables"]["search_queries"]["Row"],
              "id" | "created_at"
            >
          >;
        Update: Partial<
          Database["public"]["Tables"]["search_queries"]["Insert"]
        >;
      };
      document_views: {
        Row: {
          id: string;
          document_id: string;
          workspace_id: string;
          user_id: string | null;
          viewed_at: string;
        };
        Insert: Omit<
          Database["public"]["Tables"]["document_views"]["Row"],
          "id" | "viewed_at"
        > &
          Partial<
            Pick<
              Database["public"]["Tables"]["document_views"]["Row"],
              "id" | "viewed_at"
            >
          >;
        Update: Partial<
          Database["public"]["Tables"]["document_views"]["Insert"]
        >;
      };
      webhooks: {
        Row: {
          id: string;
          workspace_id: string;
          url: string;
          secret: string;
          events: string[];
          is_active: boolean;
          last_triggered_at: string | null;
          failure_count: number;
          created_by: string;
          created_at: string;
        };
        Insert: Omit<
          Database["public"]["Tables"]["webhooks"]["Row"],
          "id" | "created_at" | "secret"
        > &
          Partial<
            Pick<
              Database["public"]["Tables"]["webhooks"]["Row"],
              "id" | "created_at" | "secret"
            >
          >;
        Update: Partial<
          Database["public"]["Tables"]["webhooks"]["Insert"]
        >;
      };
      api_keys: {
        Row: {
          id: string;
          workspace_id: string;
          name: string;
          key_hash: string;
          key_prefix: string;
          scopes: string[];
          last_used_at: string | null;
          expires_at: string | null;
          created_by: string;
          created_at: string;
        };
        Insert: Omit<
          Database["public"]["Tables"]["api_keys"]["Row"],
          "id" | "created_at"
        > &
          Partial<
            Pick<
              Database["public"]["Tables"]["api_keys"]["Row"],
              "id" | "created_at"
            >
          >;
        Update: Partial<
          Database["public"]["Tables"]["api_keys"]["Insert"]
        >;
      };
      import_jobs: {
        Row: {
          id: string;
          workspace_id: string;
          source: string;
          status: string;
          total_docs: number | null;
          imported_docs: number;
          failed_docs: number;
          error_message: string | null;
          metadata: Json | null;
          created_by: string;
          started_at: string | null;
          completed_at: string | null;
          created_at: string;
        };
        Insert: Omit<
          Database["public"]["Tables"]["import_jobs"]["Row"],
          "id" | "created_at"
        > &
          Partial<
            Pick<
              Database["public"]["Tables"]["import_jobs"]["Row"],
              "id" | "created_at"
            >
          >;
        Update: Partial<
          Database["public"]["Tables"]["import_jobs"]["Insert"]
        >;
      };
    };
    Functions: {
      match_document_chunks: {
        Args: {
          query_embedding: number[];
          match_workspace_id: string;
          match_count?: number;
          match_threshold?: number;
        };
        Returns: {
          id: string;
          document_id: string;
          chunk_text: string;
          chunk_index: number;
          similarity: number;
          document_title: string;
          is_verified: boolean;
        }[];
      };
      search_documents_fts: {
        Args: {
          search_query: string;
          search_workspace_id: string;
          result_limit?: number;
        };
        Returns: {
          id: string;
          title: string;
          content_text: string | null;
          emoji: string | null;
          status: string;
          is_verified: boolean;
          updated_at: string;
          rank: number;
        }[];
      };
    };
  };
}

export type Workspace =
  Database["public"]["Tables"]["workspaces"]["Row"];
export type WorkspaceMember =
  Database["public"]["Tables"]["workspace_members"]["Row"];
export type Folder = Database["public"]["Tables"]["folders"]["Row"];
export type Document = Database["public"]["Tables"]["documents"]["Row"];
export type DocumentChunk =
  Database["public"]["Tables"]["document_chunks"]["Row"];
export type SearchQuery =
  Database["public"]["Tables"]["search_queries"]["Row"];
export type ImportJob =
  Database["public"]["Tables"]["import_jobs"]["Row"];
export type Webhook = Database["public"]["Tables"]["webhooks"]["Row"];
export type ApiKey = Database["public"]["Tables"]["api_keys"]["Row"];
