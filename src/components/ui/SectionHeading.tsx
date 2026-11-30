type SectionHeadingProps = {
  title: string;
  subtitle?: string;
  as?: "h1" | "h2";
};

export function SectionHeading({ title, subtitle, as: Heading = "h2" }: SectionHeadingProps) {
  return (
    <div className="mb-4 flex flex-col gap-1 sm:mb-6">
      <Heading className="text-xl font-semibold tracking-tight text-text sm:text-2xl">
        {title}
      </Heading>
      {subtitle ? (
        <p className="text-sm text-slate-600">{subtitle}</p>
      ) : null}
    </div>
  );
}

