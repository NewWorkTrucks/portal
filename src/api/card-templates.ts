import { readCardTemplateFields } from "@/lib/card-templates";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { CardTemplate, CardTemplateFields } from "@/types/card-template";
import type { CardTemplateRow } from "@/types/live/rows";

const LIVE_MODE_NOT_SET_UP_MESSAGE = "Live mode isn't set up.";
const CARD_TEMPLATE_COLUMNS = "id, name, fields";

function getSupabaseOrThrow() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error(LIVE_MODE_NOT_SET_UP_MESSAGE);
  }
  return supabase;
}

function toCardTemplate(row: CardTemplateRow): CardTemplate {
  return { id: row.id, name: row.name, fields: readCardTemplateFields(row.fields) };
}

/** The signed-in person's card templates (live mode), by name. RLS returns only their own. */
export async function getMyCardTemplates(): Promise<CardTemplate[]> {
  const { data, error } = await getSupabaseOrThrow()
    .from("kanban_card_templates")
    .select(CARD_TEMPLATE_COLUMNS)
    .order("name");
  if (error) {
    throw error;
  }
  return (data as CardTemplateRow[]).map(toCardTemplate);
}

/** Saves a template for the signed-in person (live mode). */
export async function addCardTemplate(name: string, fields: CardTemplateFields): Promise<CardTemplate> {
  const { data, error } = await getSupabaseOrThrow()
    .from("kanban_card_templates")
    .insert({ name, fields })
    .select(CARD_TEMPLATE_COLUMNS)
    .single();
  if (error) {
    throw error;
  }
  return toCardTemplate(data as CardTemplateRow);
}

export async function updateCardTemplate(cardTemplateId: string, name: string, fields: CardTemplateFields): Promise<void> {
  const { error } = await getSupabaseOrThrow()
    .from("kanban_card_templates")
    .update({ name, fields })
    .eq("id", cardTemplateId)
    .select("id")
    .single();
  if (error) {
    throw error;
  }
}

export async function deleteCardTemplate(cardTemplateId: string): Promise<void> {
  const { error } = await getSupabaseOrThrow().from("kanban_card_templates").delete().eq("id", cardTemplateId);
  if (error) {
    throw error;
  }
}
