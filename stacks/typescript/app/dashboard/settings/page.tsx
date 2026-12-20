import { ActionButton, ActionLink, Page, Panel } from "../../../components/ui";
import { requireSession } from "../../../lib/session";
import { getSystemSettings } from "../../../lib/system-settings";

export default async function SystemSettingsPage() {
  const session = await requireSession();
  const settings = await getSystemSettings();
  const isAdmin = session.role === "operator";

  return (
    <Page title="System Settings">
      <Panel title="Branding and preferences">
        <dl className="grid gap-2 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-slate-400">App name</dt>
            <dd className="font-medium">{settings.appName}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-400">Tagline</dt>
            <dd className="font-medium">{settings.tagline}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-400">Primary color</dt>
            <dd className="font-medium">{settings.primaryColor}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-400">Support email</dt>
            <dd className="font-medium">{settings.supportEmail}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-400">Maintenance mode</dt>
            <dd className="font-medium">
              {settings.maintenanceMode ? "Enabled" : "Disabled"}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-slate-400">Demo access</dt>
            <dd className="font-medium">
              {settings.allowDemoAccess ? "Enabled" : "Disabled"}
            </dd>
          </div>
        </dl>
      </Panel>

      {isAdmin && (
        <Panel title="Update platform settings">
          <form
            action="/dashboard/settings/manage"
            method="post"
            className="space-y-4"
          >
            <label className="block space-y-1">
              <span className="text-sm text-slate-300">App name</span>
              <input
                name="appName"
                defaultValue={settings.appName}
                required
                maxLength={80}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm text-slate-300">Tagline</span>
              <input
                name="tagline"
                defaultValue={settings.tagline}
                maxLength={160}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm text-slate-300">Primary color</span>
              <input
                name="primaryColor"
                defaultValue={settings.primaryColor}
                pattern="^#[0-9a-fA-F]{6}$"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm text-slate-300">Support email</span>
              <input
                name="supportEmail"
                type="email"
                defaultValue={settings.supportEmail}
                maxLength={254}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
              />
            </label>
            <div className="flex flex-wrap gap-6">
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
        </Panel>
      )}

      <ActionLink href="/dashboard" secondary>
        Back to dashboard
      </ActionLink>
    </Page>
  );
}
