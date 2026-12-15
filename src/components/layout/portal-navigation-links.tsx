"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import HintTooltip from "@/components/hint-tooltip";
import { useProposals } from "@/components/proposals/proposals-provider";
import { Badge } from "@/components/ui/badge";
import { useNavigationGroups } from "@/hooks/use-navigation-groups";
import { useWhatsNewUnread } from "@/hooks/use-whats-new-unread";
import { cn } from "@/lib/utils";
import type { PortalNavigationLinksProps } from "@/types/portal-navigation";

/** A link is current on its own page and on any page under it (the audit log counts as Kanban). */
function getIsCurrentSection(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function PortalNavigationLinks({ isCollapsed = false, onSelectLink }: PortalNavigationLinksProps) {
  const pathname = usePathname();
  const navigationGroups = useNavigationGroups();
  const { waitingForYou } = useProposals();
  const { hasUnread: hasUnreadReleaseNotes } = useWhatsNewUnread();

  return (
    <nav aria-label="Portal" className="flex flex-col gap-5">
      {navigationGroups.map((navigationGroup) => (
        <div key={navigationGroup.label} className="flex flex-col gap-1">
          <h2 className={cn("px-2 text-xs font-medium text-muted-foreground", isCollapsed && "sr-only")}>
            {navigationGroup.label}
          </h2>
          <ul className="flex flex-col gap-1">
            {navigationGroup.items.map((navigationItem) => {
              const isCurrentPage = getIsCurrentSection(pathname, navigationItem.href);
              const waitingCount = navigationItem.feature === "proposals" ? waitingForYou.length : 0;
              const hasUnreadDot = navigationItem.href === "/whats-new" && hasUnreadReleaseNotes && !isCurrentPage;

              return (
                <li key={navigationItem.href}>
                  <HintTooltip
                    label={
                      waitingCount > 0
                        ? `${navigationItem.label}: ${waitingCount} waiting for you`
                        : navigationItem.label
                    }
                    side="right"
                    isDisabled={!isCollapsed}
                  >
                    <Link
                      href={navigationItem.href}
                      aria-current={isCurrentPage ? "page" : undefined}
                      onClick={onSelectLink}
                      className={cn(
                        "relative flex min-h-11 items-center gap-2 rounded-md px-2 py-1.5 text-sm whitespace-nowrap transition-colors hover:bg-muted md:min-h-9",
                        isCollapsed && "justify-center",
                        isCurrentPage && "bg-muted font-medium",
                      )}
                    >
                      <navigationItem.Icon aria-hidden className="size-4 shrink-0" />
                      <span className={cn(isCollapsed && "sr-only")}>{navigationItem.label}</span>
                      {hasUnreadDot && (
                        <>
                          <span
                            aria-hidden
                            className={cn("size-2 rounded-full bg-primary", isCollapsed ? "absolute top-1.5 right-1.5" : "ml-auto")}
                          />
                          <span className="sr-only">, new release notes</span>
                        </>
                      )}
                      {waitingCount > 0 && (
                        <>
                          {isCollapsed ? (
                            <span aria-hidden className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary" />
                          ) : (
                            <Badge aria-hidden variant="secondary" className="ml-auto tabular-nums">
                              {waitingCount}
                            </Badge>
                          )}
                          <span className="sr-only">, {waitingCount} waiting for your approval</span>
                        </>
                      )}
                    </Link>
                  </HintTooltip>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
