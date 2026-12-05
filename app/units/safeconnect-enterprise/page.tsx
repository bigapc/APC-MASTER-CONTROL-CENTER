import AuthGuard from "@/components/AuthGuard";
import ExecutiveLayout from "@/components/layouts/ExecutiveLayout";
import SafeConnectEnterpriseDashboard from "@/components/SafeConnectEnterpriseDashboard";

export default function SafeConnectEnterprisePage() {
  return (
    <AuthGuard>
      <ExecutiveLayout>
        <SafeConnectEnterpriseDashboard />
      </ExecutiveLayout>
    </AuthGuard>
  );
}
