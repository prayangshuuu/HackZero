import Link from "next/link";
import { ActionButton, ActionLink, Page, Panel } from "../../../components/ui";
import { requireSession } from "../../../lib/session";
import { getSystemSettings } from "../../../lib/system-settings";

const inputClass =
  "w-full rounded-2xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-4 py-2.5 text-sm";

const TABS = [
  { id: "general", label: "General" },
  { id: "branding", label: "Branding" },
  { id: "security", label: "Security & Integrations" },
] as const;

export default async function SystemSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await requireSession();
  const settings = await getSystemSettings();
  const isAdmin = session.role === "operator";
  const { tab: rawTab } = await searchParams;
  const activeTab =
    rawTab === "branding" || rawTab === "security" ? rawTab : "general";

  return (
    <Page
      title="System Settings"
      subtitle="Configure platform-wide preferences, branding, integrations, and security behaviour."
    >
      <div className="ui-card flex flex-wrap items-center justify-between gap-2 p-2">
        <nav className="flex flex-wrap gap-1.5" aria-label="Settings">
          {TABS.map((t) => {
            const active = t.id === activeTab;
            return (
              <Link
                key={t.id}
                href={`/dashboard/settings?tab=${t.id}`}
                className={
                  active
                    ? "rounded-full bg-[#FF7F50] px-4 py-1.5 text-xs font-bold text-[#343434]"
                    : "rounded-full px-4 py-1.5 text-xs font-semibold opacity-75 hover:bg-[var(--ua-surface)]"
                }
              >
                {t.label}
              </Link>
            );
          })}
        </nav>
        <a
          href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(settings, null, 2))}`}
          download="hackzero-settings.json"
          className="rounded-full border border-[var(--ua-border)] px-4 py-1.5 text-xs font-semibold hover:border-[#FF7F50]"
        >
          Export JSON
        </a>
      </div>

      <Panel title="Branding and preferences">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-[var(--ua-border)] bg-[var(--ua-bg)] p-4">
            <dt className="text-xs font-bold uppercase tracking-wide opacity-65">
              App name
            </dt>
            <dd className="mt-1 font-semibold">{settings.appName}</dd>
          </div>
          <div className="rounded-2xl border border-[var(--ua-border)] bg-[var(--ua-bg)] p-4">
            <dt className="text-xs font-bold uppercase tracking-wide opacity-65">
              Tagline
            </dt>
            <dd className="mt-1 font-semibold">{settings.tagline}</dd>
          </div>
          <div className="rounded-2xl border border-[var(--ua-border)] bg-[var(--ua-bg)] p-4">
            <dt className="text-xs font-bold uppercase tracking-wide opacity-65">
              Primary color
            </dt>
            <dd className="mt-1 flex items-center gap-2 font-mono font-semibold">
              <span
                className="inline-block size-4 rounded-full border border-[var(--ua-border)]"
                style={{ backgroundColor: settings.primaryColor }}
                aria-hidden="true"
              />
              {settings.primaryColor}
            </dd>
          </div>
          <div className="rounded-2xl border border-[var(--ua-border)] bg-[var(--ua-bg)] p-4">
            <dt className="text-xs font-bold uppercase tracking-wide opacity-65">
              Support email
            </dt>
            <dd className="mt-1 font-semibold">{settings.supportEmail}</dd>
          </div>
          <div className="rounded-2xl border border-[var(--ua-border)] bg-[var(--ua-bg)] p-4">
            <dt className="text-xs font-bold uppercase tracking-wide opacity-65">
              Maintenance mode
            </dt>
            <dd className="mt-1">
              <span className="ui-badge">
                {settings.maintenanceMode ? "Enabled" : "Disabled"}
              </span>
            </dd>
          </div>
          <div className="rounded-2xl border border-[var(--ua-border)] bg-[var(--ua-bg)] p-4">
            <dt className="text-xs font-bold uppercase tracking-wide opacity-65">
              Demo access
            </dt>
            <dd className="mt-1">
              <span className="ui-badge">
                {settings.allowDemoAccess ? "Enabled" : "Disabled"}
              </span>
            </dd>
          </div>
        </dl>
      </Panel>

      {isAdmin && (
        <Panel
          title={
            activeTab === "branding"
              ? "Branding settings"
              : activeTab === "security"
                ? "Security & integration settings"
                : "General platform settings"
          }
        >
          <form
            action="/dashboard/settings/manage"
            method="post"
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-sm font-semibold">App name</span>
                <input
                  name="appName"
                  defaultValue={settings.appName}
                  required
                  maxLength={80}
                  className={inputClass}
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-semibold">Tagline</span>
                <input
                  name="tagline"
                  defaultValue={settings.tagline}
                  maxLength={160}
                  className={inputClass}
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-semibold">Primary color</span>
                <input
                  name="primaryColor"
                  defaultValue={settings.primaryColor}
                  pattern="^#[0-9a-fA-F]{6}$"
                  className={inputClass}
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-semibold">Support email</span>
                <input
                  name="supportEmail"
                  type="email"
                  defaultValue={settings.supportEmail}
                  maxLength={254}
                  className={inputClass}
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-6 pt-2 text-sm font-semibold">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="maintenanceMode"
                  defaultChecked={settings.maintenanceMode}
                />
                <span>Maintenance mode</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="allowDemoAccess"
                  defaultChecked={settings.allowDemoAccess}
                />
                <span>Allow demo access</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="webhooksEnabled"
                  defaultChecked={settings.integrations.webhooksEnabled}
                />
                <span>Webhooks enabled</span>
              </label>
            </div>
            <ActionButton type="submit">Save settings</ActionButton>
          </form>
          <form action="/dashboard/settings/manage" method="post">
            <ActionButton type="submit" name="intent" value="reset" secondary>
              Restore defaults
            </ActionButton>
          </form>
        </Panel>
      )}

      <ActionLink href="/dashboard" secondary>
        Back to dashboard
      </ActionLink>
    </Page>
  );
}
