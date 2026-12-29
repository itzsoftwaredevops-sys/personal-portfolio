import Link from "next/link";
import { PageTitle } from "@/components/ui/Editorial";
import { pageMeta } from "@/lib/metadata";
import { siteConfig as site } from "@/data/siteConfig";

const description =
  "I’m Abdulganiyyu Mustapha Muhammad. You’ll also find me online as Itz Software DevOps.";
export const metadata = pageMeta("/about", "About", description);
export default function About() {
  return (
    <div className="wrap page">
      <PageTitle title="About me" path="/about" description={description} />
      <section className="record">
        <h2>What I build</h2>
        <div className="prose">
          <p>
            I’m a software engineer based in Nigeria. I work across the stack,
            from the interfaces people use to the APIs and smart contracts
            behind them.
          </p>
          <p>
            I’m particularly interested in who gets to make a decision in
            software, and how someone else can check it later. In{" "}
            <Link href="/projects/mandate-ai">MANDATE AI</Link>, I explored how
            an AI agent can request an action while a person keeps the authority
            to approve it. In <Link href="/projects/orbit-trust">ORBIT TRUST</Link>,
            I extended that trust boundary on-chain with Stellar and Soroban on
            Testnet. In <Link href="/projects/vericred">VeriCred</Link>, I
            explored how to check whether an academic record has changed.
          </p>
          <Link className="inline-link" href="/projects">
            See my projects →
          </Link>
        </div>
      </section>
      <section className="record">
        <h2>Background</h2>
        <div className="prose">
          <p>
            I’m studying Software Engineering at Federal University Dutse in
            Jigawa State. During my industrial training at CRAI LAB, I worked
            with Python, SQL and responsive web development, and studied the
            fundamentals of machine learning.
          </p>
          <p>
            I’ve also contributed to the Stellar ecosystem through Drips and
            worked with Byzantine Nexus NG on{" "}
            <Link href="/projects/rebirth-os">REBIRTH OS</Link>, a team project
            for tracking electronic equipment through recovery and reuse.
          </p>
          <Link className="inline-link" href="/experience">
            View experience →
          </Link>
        </div>
      </section>
      <section className="record">
        <h2>How I work</h2>
        <div className="prose">
          <p>
            I like to start with a concrete failure. What if an approval expires
            before a request runs? What happens if two programs write the same
            record in a different order? Those questions shape my tests and the
            interfaces I build.
          </p>
          <p>
            I’m exploring agent permissions, smart contracts and developer tools
            that make complex code easier to understand.
          </p>
          <div className="actions">
            <Link className="inline-link" href="/skills">
              Technical skills →
            </Link>
            <a className="inline-link" href={site.socials.github}>
              GitHub ↗
            </a>
            <a
              className="inline-link"
              href="https://github.com/itzsoftwaredevops-sys/itzsoftwaredevops-sys"
            >
              Profile README ↗
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
