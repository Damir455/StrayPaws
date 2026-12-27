import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import AnimalCard from "../components/AnimalCard";
import { CONTACT_INFO } from "../constants";

const STEPS = [
  {
    icon: "📣",
    title: "Report an animal in need",
    text: "Spotted a stray, injured, sick or abandoned animal? Share its location, condition and a photo so volunteers can respond.",
    linkTo: "/report",
    linkLabel: "Report an Animal",
  },
  {
    icon: "🏡",
    title: "Adopt or foster",
    text: "Browse the animals in our care, filter by type, and send an adoption or fostering application.",
    linkTo: "/adoption",
    linkLabel: "Meet the Animals",
  },
  {
    icon: "🤝",
    title: "Volunteer & shelter work",
    text: "Volunteers coordinate rescues and review applications. Shelter administrators manage listings, reports and users.",
    linkTo: "/register",
    linkLabel: "Join StrayPaws",
  },
];

const STAT_ITEMS = [
  { key: "animalsRescued", label: "Animals rescued", icon: "🏥" },
  { key: "animalsAvailable", label: "Waiting for a home", icon: "🏡" },
  { key: "animalsAdopted", label: "Adopted", icon: "❤️" },
  { key: "communityMembers", label: "Community members", icon: "👥" },
];

function Home() {
  const [stats, setStats] = useState(null);
  const [featured, setFeatured] = useState([]);
  const [loadingFeatured, setLoadingFeatured] = useState(true);

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      api.get("/api/stats"),
      api.get("/api/animals"),
    ]).then(([statsResult, animalsResult]) => {
      if (cancelled) return;
      if (statsResult.status === "fulfilled") {
        setStats(statsResult.value.stats || null);
      }
      if (animalsResult.status === "fulfilled") {
        const available = (animalsResult.value.animals || []).filter(
          (animal) => animal.status === "Available"
        );
        setFeatured(available.slice(0, 3));
      }
      setLoadingFeatured(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="bg-[#F8F7F2]">
      <section className="flex flex-col items-center justify-center px-6 py-16 text-center sm:py-24">
        <p className="eyebrow mb-4">Together for animal welfare</p>

        <h1 className="max-w-3xl text-4xl font-bold leading-tight text-green-900 sm:text-5xl md:text-6xl">
          Every Paw Deserves a Home
        </h1>

        <p className="mb-8 mt-6 max-w-xl text-lg text-gray-600">
          Help stray and injured animals find safety, care and loving homes. Report an animal,
          become a volunteer or adopt your new best friend.
        </p>

        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/report" className="btn btn-primary">
            Report an Animal
          </Link>
          <Link to="/adoption" className="btn btn-secondary">
            Find a Pet
          </Link>
        </div>
      </section>

      {/* Platform statistics (real aggregate counts from the backend) */}
      <section className="px-4 pb-16 sm:px-8" aria-label="Platform statistics">
        <div className="container-page">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {STAT_ITEMS.map((item) => (
              <div key={item.key} className="card card-body text-center">
                <span aria-hidden="true" className="text-2xl">
                  {item.icon}
                </span>
                <p className="mt-2 text-3xl font-bold text-green-900">
                  {stats ? stats[item.key] ?? 0 : "—"}
                </p>
                <p className="mt-1 text-sm font-medium text-gray-600">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured animals */}
      <section className="px-4 pb-16 sm:px-8" aria-labelledby="featured-heading">
        <div className="container-page">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 id="featured-heading" className="text-2xl font-bold text-green-900 sm:text-3xl">
                Featured animals
              </h2>
              <p className="mt-2 max-w-xl text-gray-600">
                These animals are currently available and waiting for an adoption or fostering
                application.
              </p>
            </div>
            <Link to="/adoption" className="link shrink-0">
              View all animals →
            </Link>
          </div>

          <div className="mt-8">
            {loadingFeatured ? (
              <div className="grid gap-6 md:grid-cols-3" aria-hidden="true">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="card overflow-hidden">
                    <div className="h-52 animate-pulse bg-green-50" />
                    <div className="space-y-3 p-5">
                      <div className="h-6 w-1/2 animate-pulse rounded bg-gray-200" />
                      <div className="h-4 w-3/4 animate-pulse rounded bg-gray-100" />
                      <div className="h-10 w-full animate-pulse rounded-lg bg-gray-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : featured.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-3">
                {featured.map((animal) => (
                  <AnimalCard key={animal.id} animal={animal} />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white/70 px-6 py-10 text-center">
                <p className="text-lg font-semibold text-green-900">
                  No animals are available right now
                </p>
                <p className="mt-1 text-gray-600">
                  Check back soon, or report an animal that needs help.
                </p>
                <Link to="/report" className="btn btn-primary btn-sm mt-4">
                  Report an Animal
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-8">
        <div className="container-page">
          <h2 className="text-center text-2xl font-bold text-green-900 sm:text-3xl">
            How StrayPaws helps
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-gray-600">
            One community platform connecting people who care about animals with the volunteers
            and shelters who rescue them.
          </p>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((step) => (
              <div key={step.title} className="card card-body flex flex-col">
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-2xl"
                >
                  {step.icon}
                </span>
                <h3 className="mt-4 text-xl font-bold text-green-900">{step.title}</h3>
                <p className="mt-2 flex-1 text-gray-600">{step.text}</p>
                <Link to={step.linkTo} className="link mt-4 inline-block">
                  {step.linkLabel} →
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 pb-20 sm:px-8">
        <div className="container-page">
          <div className="flex flex-col items-center gap-5 rounded-2xl bg-green-900 px-6 py-10 text-center text-white sm:px-10">
            <h2 className="text-2xl font-bold sm:text-3xl">Ready to make a difference?</h2>
            <p className="max-w-xl text-green-100">
              Whether you have five minutes to report an animal or a lifetime to give one a home,
              every action counts.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                to="/adoption"
                className="btn bg-white text-green-900 hover:bg-green-50"
              >
                Adopt or Foster
              </Link>
              <Link
                to="/reports"
                className="btn border border-white/70 text-white hover:bg-green-800"
              >
                View Active Reports
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Contact information */}
      <section className="px-4 pb-20 sm:px-8" aria-labelledby="contact-heading">
        <div className="container-page">
          <div className="card card-body">
            <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow mb-1">Contact</p>
                <h2 id="contact-heading" className="text-2xl font-bold text-green-900 sm:text-3xl">
                  Get in touch with StrayPaws
                </h2>
              </div>
              <p className="max-w-md text-sm text-gray-600">
                Questions about reporting, adopting, fostering or volunteering? Reach out and our
                team will help.
              </p>
            </div>

            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-gray-100 bg-[#F8F7F2] p-4">
                <dt className="text-sm font-semibold text-green-900">📧 Email</dt>
                <dd className="mt-1 text-gray-700">
                  <a href={`mailto:${CONTACT_INFO.email}`} className="link break-all">
                    {CONTACT_INFO.email}
                  </a>
                </dd>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#F8F7F2] p-4">
                <dt className="text-sm font-semibold text-green-900">📞 Phone</dt>
                <dd className="mt-1 text-gray-700">
                  <a
                    href={`tel:${CONTACT_INFO.phone.replace(/\s+/g, "")}`}
                    className="link"
                  >
                    {CONTACT_INFO.phone}
                  </a>
                </dd>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#F8F7F2] p-4">
                <dt className="text-sm font-semibold text-green-900">📍 Address</dt>
                <dd className="mt-1 text-gray-700">{CONTACT_INFO.address}</dd>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#F8F7F2] p-4">
                <dt className="text-sm font-semibold text-green-900">🕘 Office hours</dt>
                <dd className="mt-1 text-gray-700">{CONTACT_INFO.hours}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
