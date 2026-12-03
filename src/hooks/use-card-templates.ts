"use client";

import { useEffect, useState } from "react";
import {
  addCardTemplate as addCardTemplateRequest,
  deleteCardTemplate as deleteCardTemplateRequest,
  getMyCardTemplates,
  updateCardTemplate as updateCardTemplateRequest,
} from "@/api/card-templates";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import { getMockCardTemplates, setMockCardTemplates } from "@/data/mock-card-templates";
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
  const { currentUser } = useCurrentUser();
  const { dataMode } = useDataMode();

  const [loadState, setLoadState] = useState<CardTemplatesLoadState>({ status: "loading" });

  const isLiveMode = dataMode === "live";

  function updateCardTemplates(getNextCardTemplates: (cardTemplates: CardTemplate[]) => CardTemplate[]) {
    setLoadState((previousLoadState) =>
      previousLoadState.status === "ready"
        ? { status: "ready", cardTemplates: sortCardTemplatesByName(getNextCardTemplates(previousLoadState.cardTemplates)) }
        : previousLoadState,
    );
  }

  async function addCardTemplate(name: string, fields: CardTemplateFields) {
    const addedTemplate: CardTemplate = isLiveMode
      ? await addCardTemplateRequest(name, fields)
      : { id: crypto.randomUUID(), name, fields };
    updateCardTemplates((cardTemplates) => [...cardTemplates, addedTemplate]);
  }

  async function updateCardTemplate(cardTemplateId: string, name: string, fields: CardTemplateFields) {
    if (isLiveMode) {
      await updateCardTemplateRequest(cardTemplateId, name, fields);
    }
    updateCardTemplates((cardTemplates) =>
      cardTemplates.map((cardTemplate) =>
        cardTemplate.id === cardTemplateId ? { ...cardTemplate, name, fields } : cardTemplate,
      ),
    );
  }

  async function deleteCardTemplate(cardTemplateId: string) {
    if (isLiveMode) {
      await deleteCardTemplateRequest(cardTemplateId);
    }
    updateCardTemplates((cardTemplates) => cardTemplates.filter((cardTemplate) => cardTemplate.id !== cardTemplateId));
  }

  useEffect(() => {
    let isCancelled = false;
    async function loadCardTemplates() {
      if (!isLiveMode) {
        setLoadState({ status: "ready", cardTemplates: sortCardTemplatesByName(getMockCardTemplates(currentUser.id)) });
        return;
      }
      try {
        const cardTemplates = await getMyCardTemplates();
        if (!isCancelled) {
          setLoadState({ status: "ready", cardTemplates });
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
  }, [isLiveMode, currentUser.id]);

  useEffect(() => {
    if (!isLiveMode && loadState.status === "ready") {
      setMockCardTemplates(currentUser.id, loadState.cardTemplates);
    }
  }, [isLiveMode, loadState, currentUser.id]);

  return { loadState, addCardTemplate, updateCardTemplate, deleteCardTemplate };
}
