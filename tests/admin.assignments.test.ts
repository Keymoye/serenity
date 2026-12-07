// tests/admin.assignments.test.ts
//
// Covers the admin staff<->service assignment path at the application
// boundary. Repositories are mocked (they are the ports); `assertAdmin` runs
// for real.
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  assignServicesToTherapistAdmin,
  assignTherapistsToServiceAdmin,
  deleteServiceImageAdmin,
  type AdminContext,
  type AdminDependencies,
} from "@/lib/application/admin.service";
import { UnauthorizedError } from "@/lib/domain/errors";

const ADMIN: AdminContext = { userId: "u1", role: "admin" };
const CUSTOMER: AdminContext = { userId: "u2", role: "customer" };

function createDeps(): AdminDependencies {
  return {
    serviceRepo: {
      assignServicesToTherapist: vi.fn().mockResolvedValue(undefined),
      assignTherapistsToService: vi.fn().mockResolvedValue(undefined),
      addServiceImage: vi.fn().mockResolvedValue({ id: "img1" }),
      deleteServiceImage: vi.fn().mockResolvedValue(undefined),
      listServiceImages: vi.fn().mockResolvedValue([]),
    },
  } as unknown as AdminDependencies;
}

describe("admin assignments", () => {
  let deps: AdminDependencies;
  beforeEach(() => {
    vi.resetAllMocks();
    deps = createDeps();
  });

  it("replaces a therapist's services with the given set", async () => {
    await assignServicesToTherapistAdmin("t1", ["s1", "s2"], ADMIN, deps);
    expect(deps.serviceRepo.assignServicesToTherapist).toHaveBeenCalledWith("t1", [
      "s1",
      "s2",
    ]);
  });

  it("clears all services when the array is empty", async () => {
    await assignServicesToTherapistAdmin("t1", [], ADMIN, deps);
    expect(deps.serviceRepo.assignServicesToTherapist).toHaveBeenCalledWith("t1", []);
  });

  it("replaces a service's therapists with the given set", async () => {
    await assignTherapistsToServiceAdmin("s1", ["t1"], ADMIN, deps);
    expect(deps.serviceRepo.assignTherapistsToService).toHaveBeenCalledWith("s1", ["t1"]);
  });

  it("refuses a customer without touching the repository", async () => {
    await expect(
      assignServicesToTherapistAdmin("t1", ["s1"], CUSTOMER, deps),
    ).rejects.toBeInstanceOf(UnauthorizedError);
    expect(deps.serviceRepo.assignServicesToTherapist).not.toHaveBeenCalled();
  });

  it("refuses a customer when assigning therapists to a service", async () => {
    await expect(
      assignTherapistsToServiceAdmin("s1", ["t1"], CUSTOMER, deps),
    ).rejects.toBeInstanceOf(UnauthorizedError);
    expect(deps.serviceRepo.assignTherapistsToService).not.toHaveBeenCalled();
  });

  it("propagates a repository failure on assignment", async () => {
    (deps.serviceRepo.assignServicesToTherapist as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("fk violation"),
    );
    await expect(
      assignServicesToTherapistAdmin("t1", ["s1"], ADMIN, deps),
    ).rejects.toThrow("fk violation");
  });

  it("ignores serviceId when deleting an image (documents F-4)", async () => {
    // A mismatched serviceId is not rejected: only the image id is forwarded.
    await deleteServiceImageAdmin("img1", "s-other", ADMIN, deps);
    expect(deps.serviceRepo.deleteServiceImage).toHaveBeenCalledWith("img1");
  });

  it("refuses a customer when deleting an image", async () => {
    await expect(
      deleteServiceImageAdmin("img1", "s1", CUSTOMER, deps),
    ).rejects.toBeInstanceOf(UnauthorizedError);
    expect(deps.serviceRepo.deleteServiceImage).not.toHaveBeenCalled();
  });
});