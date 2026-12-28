import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — Athlete OS",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-12 text-sm leading-relaxed text-[var(--foreground)]">
      <h1 className="text-2xl font-semibold">Privacy Policy</h1>
      <p className="mt-1 text-[var(--foreground-muted)]">Last updated: December 28, 2026</p>

      <p className="mt-6">
        Athlete OS (<strong>myathleteos.vercel.app</strong>) is a personal training and body-metrics tracker, built and
        operated by an individual developer for personal and small-scale use — it is not a company and is not sold or
        monetized. This page explains what data it collects, why, and how it is handled.
      </p>

      <h2 className="mt-8 text-lg font-semibold">What data we collect</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li>Account data: your email address, used only to sign you in (via Google sign-in through Supabase Auth).</li>
        <li>
          Body and training metrics you enter yourself or that are synced from a connected source: weight, body fat,
          resting heart rate, heart-rate variability, sleep, steps, VO2 max, training sessions, and training programs.
        </li>
        <li>
          If you choose to connect them, data read from third-party accounts you authorize: workouts from Hevy,
          activities from Strava, activity/recovery/sleep data from your own Garmin Connect account, and the Health
          app data you choose to send from your own iPhone (via a Shortcut you build yourself) or Android phone (via
          a companion app you install yourself).
        </li>
      </ul>

      <h2 className="mt-8 text-lg font-semibold">How we use it</h2>
      <p className="mt-2">
        Solely to show it back to you on your own dashboard, and — for connected training apps that support it — to
        let you push a training program you create back to that app. We do not sell, rent, or share your data with
        advertisers, and we do not run analytics or tracking beyond what our hosting providers log for normal
        operation (e.g. request logs for debugging).
      </p>

      <h2 className="mt-8 text-lg font-semibold">Where it is stored</h2>
      <p className="mt-2">
        Data is stored in a Postgres database managed by Supabase and served by Vercel, our hosting providers. Access
        tokens and API keys for connected third-party accounts are encrypted (AES-256-GCM) before being stored, and
        are only decrypted server-side when needed to sync your data.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Third parties</h2>
      <p className="mt-2">
        We use Supabase (database and authentication) and Vercel (hosting) as infrastructure providers. If you
        connect Hevy, Strava, or Garmin, we exchange data with those services only on your behalf and only for the
        data types you explicitly authorize through their own sign-in/consent screens. We never see or store your
        password for those services.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Data retention and deletion</h2>
      <p className="mt-2">
        Your data is kept for as long as your account exists. You can disconnect any third-party source at any time
        from the Connections page, which stops further syncing immediately. To delete your account and all
        associated data, contact us at the address below.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Your rights</h2>
      <p className="mt-2">
        You can request access to, export of, or deletion of your data at any time by contacting us. We will respond
        and act on verified requests within a reasonable time.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Children</h2>
      <p className="mt-2">Athlete OS is not directed at, and is not knowingly used by, children under 16.</p>

      <h2 className="mt-8 text-lg font-semibold">Changes to this policy</h2>
      <p className="mt-2">
        If this policy changes, the &quot;Last updated&quot; date above will change accordingly.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Contact</h2>
      <p className="mt-2">
        Questions, data access, export or deletion requests: <strong>francescotaurino91@gmail.com</strong>
      </p>
    </div>
  );
}
