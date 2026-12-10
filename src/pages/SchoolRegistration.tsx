import { useLanguage } from "@/contexts/LanguageContext";
import CloudHeader from "@/components/cloud/CloudHeader";
import InstitutionRegistrationForm from "@/components/InstitutionRegistrationForm";

const SchoolRegistration = () => {
  const { dir } = useLanguage();

  return (
    <div className="cloud-site min-h-screen bg-gradient-to-br from-emerald-50/70 via-background to-teal-50/50 text-foreground flex flex-col font-sans" dir={dir}>
      <CloudHeader />
      <main className="flex-1 flex items-center justify-center px-3 sm:px-6 py-8">
        <div className="max-w-4xl w-full">
          <InstitutionRegistrationForm initialKind="school" showKindSelector={true} />
        </div>
      </main>
    </div>
  );
};

export default SchoolRegistration;
