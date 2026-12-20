from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from tokens.models import ApiToken

from .rag import validate_ai_url

User = get_user_model()


class AiRagTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="rag-user", password="secret")
        self.token, _ = ApiToken.issue(self.user)
        self.api = APIClient()
        self.api.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token}")

    def test_url_validation(self):
        self.assertEqual(
            validate_ai_url("https://api.openai.com/v1/"),
            "https://api.openai.com/v1",
        )
        self.assertEqual(
            validate_ai_url("http://localhost:11434/v1"),
            "http://localhost:11434/v1",
        )
        with self.assertRaises(ValueError):
            validate_ai_url("http://169.254.169.254/latest")

    def test_config_documents_and_rag_query(self):
        res = self.api.put(
            "/api/v1/ai/config",
            {
                "apiUrl": "http://localhost:11434/v1",
                "model": "llama3.1",
                "topK": 2,
                "temperature": 0.3,
                "maxTokens": 512,
                "systemPrompt": "Cite sources.",
            },
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["config"]["mode"], "local")

        doc_res = self.api.post(
            "/api/v1/ai/documents",
            {
                "title": "File Sharing Policy",
                "source": "policy.md",
                "content": "Shared files expire after 7 days unless pinned by the owner.",
            },
            format="json",
        )
        self.assertEqual(doc_res.status_code, 201)
        doc_id = doc_res.json()["document"]["id"]

        q_res = self.api.post(
            "/api/v1/ai/query",
            {"query": "When do shared files expire?"},
            format="json",
        )
        self.assertEqual(q_res.status_code, 200)
        body = q_res.json()
        self.assertEqual(body["mode"], "local")
        self.assertEqual(len(body["sources"]), 1)
        self.assertEqual(body["sources"][0]["title"], "File Sharing Policy")

        del_res = self.api.delete(f"/api/v1/ai/documents/{doc_id}")
        self.assertEqual(del_res.status_code, 200)

    def test_web_page_renders(self):
        self.client.force_login(self.user)
        res = self.client.get("/dashboard/ai/")
        self.assertEqual(res.status_code, 200)
        self.assertContains(res, "AI RAG")
