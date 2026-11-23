import { expect, test } from "@playwright/test";

test.describe("Pruebas smoke críticas", () => {
  test("la página principal carga correctamente @smoke", async ({ page }) => {
    const response = await page.goto("/");

    expect(response, "El servidor no respondió a la petición").not.toBeNull();
    expect(response?.status()).toBe(200);

    await expect(
      page.getByRole("heading", {
        name: "Reserva tu cancha en minutos y juega en un espacio premium",
      }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Reservar ahora" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Ver Cancha" })).toBeVisible();
  });

  test("la API y la reserva básica están disponibles @smoke", async ({
    page,
    request,
  }) => {
    await page.goto("/#reservation");
    await page.waitForLoadState("networkidle");

    const today = new Date();
    const selectedDate = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");
    const availabilityResponse = await request.get(
      `/api/bookings?courtName=Court%201&selectedDate=${selectedDate}`,
    );

    expect(availabilityResponse.status()).toBe(200);
    expect(await availabilityResponse.json()).toEqual(
      expect.objectContaining({ bookedSlots: expect.any(Array) }),
    );

    await expect(page.getByText("Selecciona un día", { exact: true })).toBeVisible();
    await expect(page.getByText("Horarios disponibles", { exact: true })).toBeVisible();
    await expect(
      page.getByText("Sin horarios seleccionados", { exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Limpiar datos" })).toBeVisible();
  });
});
