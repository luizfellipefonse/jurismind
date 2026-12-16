import { test, expect } from "@playwright/test";

const base = process.env.PLAYWRIGHT_BASE_URL || "https://jurismind-one.vercel.app";

test.describe("JURISMIND — smoke e segurança", () => {
  test("health confirma aplicação e Supabase configurado", async ({ request }) => {
    const response = await request.get(base + "/api/health");
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.app).toBe("JURISMIND");
    expect(data.status).toBe("ok");
    expect(data.supabaseConfigured).toBe(true);
  });

  test("cadastro e login exibem formulários", async ({ page }) => {
    await page.goto(base + "/cadastro");
    await expect(page.getByRole("heading", { name: /crie sua conta/i })).toBeVisible();
    await expect(page.getByLabel(/nome completo/i)).toBeVisible();
    await expect(page.getByLabel(/e-mail/i)).toBeVisible();
    await expect(page.getByLabel(/senha/i)).toHaveAttribute("minlength", "12");

    await page.goto(base + "/entrar");
    await expect(page.getByRole("heading", { name: /bem-vindo de volta/i })).toBeVisible();
    await expect(page.getByLabel(/e-mail/i)).toBeVisible();
    await expect(page.getByLabel(/senha/i)).toBeVisible();
  });

  test("rotas privadas redirecionam visitante sem sessão", async ({ page }) => {
    for (const path of ["/painel", "/desempenho", "/assinatura", "/admin/central-juridica", "/admin/qualidade"]) {
      await page.goto(base + path);
      await expect(page).toHaveURL(/\/entrar/);
    }
  });

  test("endpoints sensíveis rejeitam chamadas sem autenticação", async ({ request }) => {
    const cases = [
      ["/api/estudos/sessao", { action: "start" }],
      ["/api/pagamentos/manual", { payerName: "Teste", transactionReference: "E2E-SEM-SESSAO" }],
      ["/api/simulados/finalizar", {}],
      ["/api/admin/central-juridica", { action: "publish_article", id: "00000000-0000-4000-8000-000000000001" }],
      ["/api/admin/pagamentos/00000000-0000-4000-8000-000000000001/aprovar", {}],
    ] as const;

    for (const [path, data] of cases) {
      const response = await request.post(base + path, { data });
      expect(response.status(), path).toBe(401);
    }
  });

  test("páginas principais não criam rolagem horizontal em viewport móvel", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ["/", "/cadastro", "/entrar", "/disciplinas"]) {
      await page.goto(base + path);
      await page.locator("body").waitFor();
      const width = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth,
      }));
      expect(width.content, path).toBeLessThanOrEqual(width.viewport + 1);
    }
  });
});
