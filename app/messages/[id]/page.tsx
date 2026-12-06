import ConversationRoute from "./client-page";

export const instant = false;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ConversationRoute id={id}/>;
}
