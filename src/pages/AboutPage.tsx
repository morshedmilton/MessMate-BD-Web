import { useState } from "react";
import { ArrowUpRight, BookOpen, Code2, Server } from "lucide-react";
import { PageHeader } from "../components/PageHeader";
import { Sheet } from "../components/Sheet";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

interface Contributor {
  displayName: string;
  initials: string;
  studentId: string;
  githubUrl: string;
  avatarUrl: string;
  module: string;
  role: string;
}

const PROJECT_LINKS = [
  {
    label: "Backend GitHub",
    href: "https://github.com/morshedmilton/MessMate-BD",
    Icon: Server,
  },
  {
    label: "Frontend GitHub",
    href: "https://github.com/morshedmilton/MessMate-BD-Web",
    Icon: Code2,
  },
  {
    label: "Notion API Docs",
    href: "https://app.notion.com/p/MessMate-BD-API-Docs-43b511a6237880e7b066f908f6d81cc2",
    Icon: BookOpen,
  },
] as const;

const CONTRIBUTORS: Contributor[] = [
  {
    displayName: "Member 1 (Md. Morshed Milton)",
    initials: "MM",
    studentId: "23-51579-2",
    githubUrl: "https://github.com/morshedmilton",
    avatarUrl: "https://github.com/morshedmilton.png",
    module: "Foundation, Auth & Mess Module",
    role: "3-tier architecture setup, database & migrations, JWT authentication with real-time email OTP, custom guards, mess & dual invite management, PR reviews, Postman merging, Notion API docs, and frontend integration.",
  },
  {
    displayName: "Member 2 (Sadiya Mohon Auti)",
    initials: "SA",
    studentId: "23-52092-2",
    githubUrl: "https://github.com/auti11",
    avatarUrl: "https://github.com/auti11.png",
    module: "Meals & Meal Off Module",
    role: "Daily meal entry tracking, meal-off request and manager approval workflow, DTOs/mapping, and module API testing.",
  },
  {
    displayName: "Member 3 (Istiar Hossain Munna)",
    initials: "IM",
    studentId: "23-51596-2",
    githubUrl: "https://github.com/MUNNA6633",
    avatarUrl: "https://github.com/MUNNA6633.png",
    module: "Bazar & Deposits Module",
    role: "Shared grocery expense tracking, personal-pocket auto-deposit approval logic, member-wise deposit ledger, DTOs/mapping, and module API testing.",
  },
  {
    displayName: "Member 4 (Mohammad Ashraf Hossen)",
    initials: "MH",
    studentId: "23-54672-3",
    githubUrl: "https://github.com/ANsiete",
    avatarUrl: "https://github.com/ANsiete.png",
    module: "Utility Bills & Monthly Statement Engine",
    role: "Fixed utility bill management, automated meal rate and final member balance calculation, DTOs/mapping, and module API testing.",
  },
];

const TECH_STACK = [
  ".NET 10 Web API",
  "3-Tier Architecture",
  "EF Core",
  "Neon PostgreSQL",
  "React + TypeScript",
  "Tailwind CSS",
  "Brevo Email OTP",
] as const;

function ContributorAvatar({
  avatarUrl,
  displayName,
  initials,
}: {
  avatarUrl: string;
  displayName: string;
  initials: string;
}) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <span
        aria-hidden="true"
        className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-line bg-surface-raised font-mono text-sm font-medium text-ink-2"
      >
        {initials}
      </span>
    );
  }

  return (
    <img
      src={avatarUrl}
      alt={`${displayName} GitHub avatar`}
      loading="lazy"
      onError={() => setHasError(true)}
      className="h-14 w-14 shrink-0 rounded-full border border-line bg-surface-raised object-cover"
    />
  );
}

/** Public and in-app About page showing project overview, contributors, and tech stack. */
export default function AboutPage() {
  useDocumentTitle("About");

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        title="MessMate BD"
        meta="MessMate BD: Shared Mess Meal, Expense, and Monthly Bill Management Web API"
      />

      <Sheet title="Project overview">
        <div className="flex min-w-0 flex-col gap-4">
          <p className="max-w-3xl break-words text-[15px] leading-6 text-ink-2">
            MessMate BD is a shared mess ledger built for students and roommates in Bangladesh.
            Everyone in a mess can log daily meals, track shared bazar expenses, follow member
            deposits, record fixed utility bills, and review month-end settlements with clear
            numbers from one open khata.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {PROJECT_LINKS.map(({ label, href, Icon }) => (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm max-w-full"
              >
                <Icon size={15} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
                <span className="truncate">{label}</span>
                <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
              </a>
            ))}
          </div>
        </div>
      </Sheet>

      <section aria-labelledby="contributors-heading" className="flex min-w-0 flex-col gap-4">
        <div className="min-w-0">
          <h2
            id="contributors-heading"
            className="font-display text-xl leading-7 font-medium text-ink"
          >
            Team contributors
          </h2>
          <p className="mt-1 break-words text-sm text-ink-2">
            Built by four AIUB students across the backend API modules, database schema, docs, and
            web client.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {CONTRIBUTORS.map((member) => (
            <article
              key={member.studentId}
              className="flex min-w-0 flex-col justify-between gap-4 rounded-panel border border-line bg-surface p-5 shadow-card sm:p-6"
            >
              <div className="flex min-w-0 flex-col gap-4">
                <div className="flex min-w-0 items-start gap-4">
                  <ContributorAvatar
                    avatarUrl={member.avatarUrl}
                    displayName={member.displayName}
                    initials={member.initials}
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-lg leading-6 font-medium break-words text-ink">
                      {member.displayName}
                    </h3>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="inline-flex max-w-full items-center rounded-keycap border border-line bg-surface-raised px-2 py-0.5 font-mono text-xs font-medium break-words text-ink-2">
                        ID: {member.studentId}
                      </span>
                      <span className="inline-flex max-w-full items-center rounded-keycap border border-line bg-accent-soft px-2 py-0.5 font-mono text-xs font-medium break-words text-accent">
                        {member.module}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="min-w-0 break-words text-sm leading-6 text-ink-2">{member.role}</p>
              </div>

              <div className="pt-1">
                <a
                  href={member.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  <span>GitHub Profile</span>
                  <ArrowUpRight size={15} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      <Sheet title="Tech stack">
        <ul className="flex flex-wrap gap-2">
          {TECH_STACK.map((item) => (
            <li
              key={item}
              className="inline-flex max-w-full items-center rounded-keycap border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs break-words text-ink-2"
            >
              {item}
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  );
}
