import WhatsNewView from "@/components/whats-new/whats-new-view";

/** What's new: plain-language notes for each release, open to everyone. */
export default function WhatsNewPage() {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4">
      <WhatsNewView />
    </section>
  );
}
