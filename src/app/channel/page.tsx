import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { ChannelForm } from "@/components/channel/ChannelForm";

export const metadata: Metadata = {
  title: "Channel",
  description: "Start a conversation — the fastest way to actually begin something, reachable from anywhere in the system.",
};

export default function ChannelPage() {
  return (
    <>
      <PageHeader
        path="/channel"
        title="Channel"
        description="Have an idea? This is the fastest way to actually start it — reachable from anywhere in the system."
      />
      <ChannelForm />
    </>
  );
}
