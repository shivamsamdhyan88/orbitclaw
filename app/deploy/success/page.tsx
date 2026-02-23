import { DeploySuccessClient } from "./DeploySuccessClient";

type Props = { searchParams: Promise<{ session_id?: string }> };

export default async function DeploySuccessPage({ searchParams }: Props) {
  const params = await searchParams;
  const sessionId = typeof params?.session_id === "string" ? params.session_id : null;

  return <DeploySuccessClient sessionId={sessionId} />;
}
