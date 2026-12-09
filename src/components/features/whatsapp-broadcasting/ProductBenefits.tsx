import { Settings2, Users, ShieldCheck, TrendingUp, type LucideIcon } from "lucide-react";

type Benefit = {
  icon: LucideIcon;
  title: string;
  desc: string;
};

const BENEFITS: Benefit[] = [
  {
    icon: Settings2,
    title: "Easy to Set Up",
    desc: "Connect your WhatsApp Business Account and start running campaigns without technical complexity.",
  },
  {
    icon: Users,
    title: "Team Collaboration",
    desc: "Your entire team can manage conversations, campaigns and customer data from one shared workspace.",
  },
  {
    icon: ShieldCheck,
    title: "Built on Official API",
    desc: "ChatNexGen uses the official WhatsApp Business Platform API — no grey-area tools or risk to your number.",
  },
  {
    icon: TrendingUp,
    title: "Scalable Communication",
    desc: "Whether you have 100 or 100,000 contacts, ChatNexGen scales to your business needs.",
  },
];

export function ProductBenefits() {
  return (
    <section className="relative overflow-x-hidden bg-[var(--m-bg-secondary)]/30 border-y border-[var(--m-border-primary)] px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-28">
      <div className="max-w-[1360px] mx-auto">
        <div className="max-w-2xl mx-auto text-center mb-14">
          <h2 className="text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)] mb-4">
            Built to Make Business Communication Simpler
          </h2>
          <p className="text-sm text-[var(--m-text-tertiary)] leading-relaxed">
            ChatNexGen is designed to reduce the complexity of managing WhatsApp customer conversations — from one-off broadcasts to ongoing automation.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {BENEFITS.map((b) => (
            <div
              key={b.title}
              className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-card)] p-6 space-y-4"
            >
              <span className="grid size-11 place-items-center rounded-xl bg-emerald-500/10 text-emerald-500">
                <b.icon className="size-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-[var(--m-text-heading)] mb-1.5">{b.title}</h3>
                <p className="text-xs text-[var(--m-text-tertiary)] leading-relaxed">{b.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
