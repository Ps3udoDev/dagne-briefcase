import { JourneyStage, ScrollProgressBar } from '@psicoiris/motion';
import { AboutSection } from '@/components/organisms/AboutSection';
import { ArticlesPreview } from '@/components/organisms/ArticlesPreview';
import { ContactForm } from '@/components/organisms/ContactForm';
import { CtaBanner } from '@/components/organisms/CtaBanner';
import { Footer } from '@/components/organisms/Footer';
import { HeroSection } from '@/components/organisms/HeroSection';
import { Navbar } from '@/components/organisms/Navbar';
import { ProcessSection } from '@/components/organisms/ProcessSection';
import { ServicesSection } from '@/components/organisms/ServicesSection';
import { buildJourney } from '@/lib/journey';
import { fetchPublishedPostsSafe, fetchSiteProfileSafe } from '@/lib/queries';

export const revalidate = 3600;

export default async function HomePage() {
  const [profile, posts] = await Promise.all([
    fetchSiteProfileSafe(),
    fetchPublishedPostsSafe(3),
  ]);
  const journey = buildJourney(profile);

  return (
    <>
      <ScrollProgressBar />
      <Navbar
        brandName={profile.brand_name}
        clinicianTitle={profile.clinician_title}
      />
      <main className="relative isolate w-full bg-surface">
        <JourneyStage scenes={journey.all} />
        <HeroSection profile={profile} scene={journey.hero} />
        <ServicesSection services={profile.services} journey={journey} />
        <AboutSection profile={profile} scene={journey.about} />
        <ProcessSection steps={profile.process_steps} scenes={journey.steps} />
        <CtaBanner scene={journey.closing} />
        <div className="relative z-10 bg-surface">
          <ArticlesPreview posts={posts} />
          <ContactForm profile={profile} />
        </div>
      </main>
      <Footer profile={profile} />
    </>
  );
}
