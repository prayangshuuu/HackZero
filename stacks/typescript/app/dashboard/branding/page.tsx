import { ActionButton, Page, Panel } from "../../../components/ui";
import { getBranding } from "../../../lib/branding";
import { requireSession } from "../../../lib/session";

export default async function BrandingPage() {
  await requireSession("operator");
  const branding = await getBranding();
  return (
    <Page title="Platform branding" subtitle="Administration">
      <Panel title="Identity">
        <form
          action="/dashboard/branding/manage"
          method="post"
          className="grid gap-3"
        >
          <input type="hidden" name="intent" value="update" />
          <label className="grid gap-1 text-sm font-semibold">
            Brand name
            <input
              name="brandName"
              type="text"
              defaultValue={branding.brandName}
              maxLength={60}
              className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-3 py-2"
            />
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            Tagline
            <input
              name="tagline"
              type="text"
              defaultValue={branding.tagline}
              maxLength={140}
              className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-3 py-2"
            />
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            Accent color
            <input
              name="accentColor"
              type="text"
              defaultValue={branding.accentColor}
              pattern="^#[0-9a-fA-F]{6}$"
              className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-3 py-2"
            />
          </label>
          <div className="flex gap-2">
            <ActionButton type="submit">Save branding</ActionButton>
          </div>
        </form>
        <form
          action="/dashboard/branding/manage"
          method="post"
          className="mt-3"
        >
          <input type="hidden" name="intent" value="reset" />
          <ActionButton type="submit" secondary>
            Reset to defaults
          </ActionButton>
        </form>
      </Panel>
    </Page>
  );
}
