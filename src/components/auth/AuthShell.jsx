import { FiBarChart2, FiEdit3, FiHeart } from "react-icons/fi";
import Badge from "../ui/Badge";
import Container from "../container/Container";

const HIGHLIGHTS = [
  {
    icon: FiEdit3,
    title: "Distraction-free publishing",
    description:
      "Draft long-form stories with rich formatting, cover imagery, and instant draft controls.",
  },
  {
    icon: FiHeart,
    title: "Meaningful reader engagement",
    description:
      "Connect with readers through real-time likes, threaded comments, and reading progress.",
  },
  {
    icon: FiBarChart2,
    title: "Author analytics workspace",
    description:
      "Monitor article views, engagement trends, and community feedback from one unified dashboard.",
  },
];

export default function AuthShell({ children }) {
  return (
    <section className="relative overflow-hidden py-10 sm:py-16">
      {/* Subtle decorative radial accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-96 w-[760px] rounded-full bg-brand/10 blur-3xl opacity-60 dark:opacity-35"
      />

      <Container className="relative">
        <div className="mx-auto grid max-w-5xl grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Editorial Brand Panel */}
          <div className="hidden lg:flex lg:col-span-6 flex-col justify-between space-y-8 pr-4">
            <div className="space-y-5">
              <Badge variant="brand">Catalyst Editorial Platform</Badge>
              <h2 className="font-serif text-4xl font-bold tracking-tight text-ink leading-[1.14]">
                Ideas, engineering &amp; stories built to endure.
              </h2>
              <p className="text-base text-ink-secondary leading-relaxed">
                Sign in to publish articles, manage drafts, engage in reader
                discussions, and monitor live performance across your workspace.
              </p>
            </div>

            <div className="space-y-4">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3.5 rounded-2xl border border-line bg-surface/75 backdrop-blur-sm p-4 shadow-xs"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-secondary leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Auth Card Slot */}
          <div className="lg:col-span-6 w-full">{children}</div>
        </div>
      </Container>
    </section>
  );
}
