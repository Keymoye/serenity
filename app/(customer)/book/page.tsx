import { BookingWizard } from "@/components/booking/BookingWizard";
import { requireCustomer } from "@/lib/services/authService";
import { SectionWrapper } from "@/components/layout/SectionWrapper";
import { PageHero } from "@/components/layout/PageHero";

type BookPageProps = {
  searchParams: {
    serviceId?: string;
    therapistId?: string;
    date?: string;
  };
};

export default async function BookPage({ searchParams }: BookPageProps) {
  await requireCustomer({ mode: "redirect" });

  return (
    <SectionWrapper>
      <PageHero title="Book an appointment" subtitle="Choose your service, therapist, and time." />
      <BookingWizard />
    </SectionWrapper>
  );
}