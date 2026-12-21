import { connection } from "next/server";
import { Page, Panel } from "../../components/ui";
import { listHelpArticles } from "../../lib/help-portal";

export default async function PublicHelpPage() {
  await connection();
  const articles = await listHelpArticles(false);
  return (
    <Page title="Help & FAQs" subtitle="Support center">
      {articles.length === 0 ? (
        <Panel title="Articles">
          <p className="text-sm opacity-75">No help articles published yet.</p>
        </Panel>
      ) : (
        articles.map((article) => (
          <Panel
            key={article.id}
            title={`${article.category}: ${article.title}`}
          >
            <p className="whitespace-pre-wrap text-sm">{article.body}</p>
          </Panel>
        ))
      )}
    </Page>
  );
}
