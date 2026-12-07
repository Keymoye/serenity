// tests/siteSettings.service.test.ts
//
// Unit tests for the admin settings application service. The repository
// (`lib/infra/supabase/siteSettings.repo`) is the port, so it is mocked here;
// the flattening/serialisation logic under test runs for real.
import { describe, it, expect, vi, beforeEach } from "vitest";
import * as settingsRepo from "@/lib/infra/supabase/siteSettings.repo";
import {
  getPublicSiteSettings,
  updateSiteSettingsAdmin,
} from "@/lib/application/siteSettings.service";

vi.mock("@/lib/infra/supabase/siteSettings.repo", () => ({
  getSiteSettings: vi.fn(),
  updateSiteSettings: vi.fn(),
}));

describe("siteSettings.service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("reads settings straight from the repository", async () => {
    const settings = { spa_name: "Serenity Spa" };
    (settingsRepo.getSiteSettings as ReturnType<typeof vi.fn>).mockResolvedValue(settings);
    await expect(getPublicSiteSettings()).resolves.toEqual(settings);
  });

  it("flattens every value to a string", async () => {
    (settingsRepo.updateSiteSettings as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
    await updateSiteSettingsAdmin({
      spa_name: "Serenity",
      location_lat: 1.2345,
      location_lng: 36.8,
    });
    expect(settingsRepo.updateSiteSettings).toHaveBeenCalledWith({
      spa_name: "Serenity",
      location_lat: "1.2345",
      location_lng: "36.8",
    });
  });

  it("JSON-encodes opening_hours arrays", async () => {
    (settingsRepo.updateSiteSettings as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
    const opening_hours = [
      { day: "Mon", open: "09:00", close: "18:00" },
      { day: "Sun", open: null, close: null },
    ];
    await updateSiteSettingsAdmin({ opening_hours });

    const arg = (settingsRepo.updateSiteSettings as ReturnType<typeof vi.fn>).mock
      .calls[0][0];
    expect(arg.opening_hours).toBe(JSON.stringify(opening_hours));
  });

  it("skips undefined values instead of writing the string 'undefined'", async () => {
    (settingsRepo.updateSiteSettings as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
    await updateSiteSettingsAdmin({ spa_name: "Serenity", tagline: undefined });
    expect(settingsRepo.updateSiteSettings).toHaveBeenCalledWith({ spa_name: "Serenity" });
  });

  it("writes an empty object when every value is undefined", async () => {
    (settingsRepo.updateSiteSettings as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
    await updateSiteSettingsAdmin({ spa_name: undefined, phone: undefined });
    expect(settingsRepo.updateSiteSettings).toHaveBeenCalledWith({});
  });

  it("propagates repository failures", async () => {
    (settingsRepo.updateSiteSettings as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("write failed"),
    );
    await expect(updateSiteSettingsAdmin({ spa_name: "x" })).rejects.toThrow("write failed");
  });
});