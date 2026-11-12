import { BackupCodeForm } from "@/components/auth/2fa/BackupCodeForm.tsx";
import { TotpForm } from "@/components/auth/2fa/TotpForm.tsx";
import { AuthLayout } from "@/components/auth/AuthLayout.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const ConfirmLoginPage = () => (
  <AuthLayout
    cardDescription="Enter the code from your authenticator app or a backup code."
    cardTitle="Two-Factor Authentication"
    hideFooter
    hideOauth
  >
    <Tabs defaultValue="totp">
      <TabsList className="mb-8 grid w-full grid-cols-2">
        <TabsTrigger value="totp">Authenticator</TabsTrigger>
        <TabsTrigger value="backup">Backup Code</TabsTrigger>
      </TabsList>

      <TabsContent value="totp">
        <TotpForm />
      </TabsContent>

      <TabsContent value="backup">
        <BackupCodeForm />
      </TabsContent>
    </Tabs>
  </AuthLayout>
);

export default ConfirmLoginPage;
