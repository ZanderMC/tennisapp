import { expect } from "@playwright/test";
import { Given, Then, When } from "@cucumber/cucumber";
import type { E2EWorld } from "../support/hooks";

type MockOrderRequest = {
  court: string;
  selectedDate: string;
  selectedSlots: string[];
  total: number;
};

function uniqueCredentials() {
  const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  return {
    name: "E2E Tennis User",
    email: `e2e-${suffix}@example.com`,
    password: "TennisE2E123!",
  };
}

function parseMockOrderRequest(body: unknown): MockOrderRequest {
  if (typeof body !== "object" || body === null) {
    throw new Error("La solicitud de creación de orden no contiene un objeto JSON.");
  }

  const record = body as Record<string, unknown>;
  if (
    typeof record.court !== "string" ||
    typeof record.selectedDate !== "string" ||
    !Array.isArray(record.selectedSlots) ||
    !record.selectedSlots.every((slot) => typeof slot === "string") ||
    typeof record.total !== "number" ||
    !Number.isFinite(record.total) ||
    record.total <= 0
  ) {
    throw new Error("La solicitud de creación de orden contiene datos inválidos.");
  }

  return {
    court: record.court,
    selectedDate: record.selectedDate,
    selectedSlots: record.selectedSlots,
    total: record.total,
  };
}

async function registerUser(world: E2EWorld) {
  const credentials = uniqueCredentials();
  await world.page.getByLabel("Nombre").fill(credentials.name);
  await world.page.getByLabel("Email").fill(credentials.email);
  await world.page.getByLabel("Contrasena").fill(credentials.password);
  await world.page.getByRole("button", { name: "Registrarse" }).click();
  await expect(world.page.getByRole("dialog")).toBeHidden();
}

async function selectFirstAvailableSlot(world: E2EWorld) {
  const slot = world.page
    .locator('button:not([disabled])')
    .filter({ hasText: /^\d{2}:\d{2}$/ })
    .first();
  await expect(slot).toBeVisible();
  await slot.click();
}

Given("que visito la página principal", async function (this: E2EWorld) {
  await this.page.goto("/");
  await expect(this.page.getByRole("button", { name: "Register" })).toBeVisible();
});

Given("que la creación de la orden de pago está simulada", async function (this: E2EWorld) {
  this.mockedOrderRequest = null;
  this.mockedOrderId = `e2e-mock-order-${Date.now()}`;

  await this.page.route("**/api/checkout/orders", async (route) => {
    if (route.request().method() !== "POST") {
      await route.continue();
      return;
    }

    const requestBody = parseMockOrderRequest(route.request().postDataJSON());
    this.mockedOrderRequest = requestBody;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        orderId: this.mockedOrderId,
        amount: requestBody.total,
        currency: "PEN",
        description: `Reserva ${requestBody.court}`,
        status: "pending",
      }),
    });
  });
});

When("abro el formulario de registro", async function (this: E2EWorld) {
  await this.page.getByRole("button", { name: "Register" }).click();
  await expect(this.page.getByRole("dialog", { name: "Crea una cuenta" })).toBeVisible();
});

When("completo un registro válido", async function (this: E2EWorld) {
  await registerUser(this);
});

When("selecciono el primer horario disponible", async function (this: E2EWorld) {
  await selectFirstAvailableSlot(this);
  await expect(this.page.getByText("$20.00", { exact: true }).first()).toBeVisible();
});

When("intento comprar la reserva", async function (this: E2EWorld) {
  await this.page.getByRole("button", { name: "Comprar" }).click();
});

When("completo el registro solicitado", async function (this: E2EWorld) {
  await expect(this.page.getByRole("dialog", { name: "Crea una cuenta" })).toBeVisible();
  await registerUser(this);
});

When("vuelvo a seleccionar un horario y comprar", async function (this: E2EWorld) {
  await this.page.reload();
  await selectFirstAvailableSlot(this);
  await this.page.getByRole("button", { name: "Comprar" }).click();
  await this.page.waitForURL(/\/paymentPage\?/);
});

When("abro el formulario de login", async function (this: E2EWorld) {
  await this.page.getByRole("button", { name: "Login" }).click();
  await expect(this.page.getByRole("dialog", { name: "Inicia sesion" })).toBeVisible();
});

When("envío credenciales inválidas", async function (this: E2EWorld) {
  await this.page.getByLabel("Email").fill("invalid-e2e@example.com");
  await this.page.getByLabel("Contrasena").fill("InvalidE2E123!");
  await this.page.getByRole("button", { name: "Iniciar sesion" }).click();
});

Then("el registro se completa correctamente", async function (this: E2EWorld) {
  await expect(this.page.getByRole("dialog")).toBeHidden();
});

Then("se muestra un error de autenticación", async function (this: E2EWorld) {
  await expect(this.page.getByRole("alert")).toBeVisible();
});

Then("se abre el checkout de la reserva", async function (this: E2EWorld) {
  await expect(this.page).toHaveURL(/\/paymentPage\?/);
  await expect(this.page.getByText("Tu reserva", { exact: true })).toBeVisible();
  await expect(this.page.getByText("Court 1", { exact: true })).toBeVisible();
});

Then("se muestra el resumen de pago de la orden simulada", async function (this: E2EWorld) {
  await expect(this.page.getByRole("heading", { name: "Finalizar pago" })).toBeVisible();
  await expect.poll(() => this.mockedOrderRequest).not.toBeNull();
  await expect(this.page.getByText("Preparando orden...")).toBeHidden();
  await expect(this.page.getByText("S/ 20.00", { exact: true }).first()).toBeVisible();
  expect(this.mockedOrderRequest).not.toBeNull();
  expect(this.mockedOrderRequest?.court).toBe("Court 1");
  expect(this.mockedOrderRequest?.selectedSlots).toHaveLength(1);
  expect(this.mockedOrderId).toMatch(/^e2e-mock-order-/);
});
