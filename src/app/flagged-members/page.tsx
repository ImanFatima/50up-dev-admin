import type { Metadata } from "next";
import { AdminShell } from "@/components/layout/AdminShell";
import { FlaggedMembersView } from "@/components/flagged-members/FlaggedMembersView";

export const metadata: Metadata = {
  title: "Flagged Members | Fettle Admin Portal",
  description: "Members whose numbers call for a conversation.",
};

export default function FlaggedMembersPage() {
  return (
    <AdminShell title="Flagged Members" subtitle="Members whose numbers call for a conversation.">
      <FlaggedMembersView />
    </AdminShell>
  );
}
