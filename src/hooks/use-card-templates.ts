"use client";

import { useEffect, useState } from "react";
import { useKanbanDataClient } from "@/components/kanban/kanban-data-client-provider";
import { showRequestErrorToast } from "@/lib/toast";
import type {
  CardTemplate,
  CardTemplateFields,
  CardTemplatesLoadState,
  CardTemplatesState,
} from "@/types/card-template";

function sortCardTemplatesByName(cardTemplates: CardTemplate[]): CardTemplate[] {
  return [...cardTemplates].sort((firstTemplate, secondTemplate) =>
    firstTemplate.name.localeCompare(secondTemplate.name, undefined, { sensitivity: "base" }),
  );
}

/**
 * The signed-in person's card templates. Live mode keeps them on the account; sample data keeps them
 * for this tab only. Changes throw, so the caller can keep a form open on failure.
 */
export function useCardTemplates(): CardTemplatesState {
  const { cardTemplates: cardTemplatesClient } = useKanbanDataClient();

  const [loadState, setLoadState] = useState<CardTemplatesLoadState>({ status: "loading" });

  function updateCardTemplates(getNextCardTemplates: (cardTemplates: CardTemplate[]) => CardTemplate[]) {
    setLoadState((previousLoadState) =>
      previousLoadState.status === "ready"
        ? { status: "ready", cardTemplates: sortCardTemplatesByName(getNextCardTemplates(previousLoadState.cardTemplates)) }
        : previousLoadState,
    );
  }

  async function addCardTemplate(name: string, fields: CardTemplateFields) {
    const addedTemplate = await cardTemplatesClient.addCardTemplate(name, fields);
    updateCardTemplates((cardTemplates) => [...cardTemplates, addedTemplate]);
  }

  async function updateCardTemplate(cardTemplateId: string, name: string, fields: CardTemplateFields) {
    await cardTemplatesClient.updateCardTemplate(cardTemplateId, name, fields);
    updateCardTemplates((cardTemplates) =>
      cardTemplates.map((cardTemplate) =>
        cardTemplate.id === cardTemplateId ? { ...cardTemplate, name, fields } : cardTemplate,
      ),
    );
  }

  async function deleteCardTemplate(cardTemplateId: string) {
    await cardTemplatesClient.deleteCardTemplate(cardTemplateId);
    updateCardTemplates((cardTemplates) => cardTemplates.filter((cardTemplate) => cardTemplate.id !== cardTemplateId));
  }

  useEffect(() => {
    let isCancelled = false;
    async function loadCardTemplates() {
      try {
        const cardTemplates = await cardTemplatesClient.listCardTemplates();
        if (!isCancelled) {
          setLoadState({ status: "ready", cardTemplates: sortCardTemplatesByName(cardTemplates) });
        }
      } catch (loadError) {
        if (!isCancelled) {
          setLoadState({ status: "error" });
          showRequestErrorToast(loadError, "load your templates", "Creating cards by hand still works.");
        }
      }
    }
    void loadCardTemplates();
    return () => {
      isCancelled = true;
    };
  }, [cardTemplatesClient]);

  return { loadState, addCardTemplate, updateCardTemplate, deleteCardTemplate };
}
