import { useState } from "react";
import { useDashboard } from "../../hooks/dashboard/useDashboard";
import DashboardView from "./DashboardView";

function Report({ retry }) {
  const dashboard = useDashboard();
  return <DashboardView {...dashboard} retry={retry} />;
}

export default function DashboardPage() {
  const [attempt, setAttempt] = useState(0);
  return <Report key={attempt} retry={() => setAttempt(value => value + 1)} />;
}
