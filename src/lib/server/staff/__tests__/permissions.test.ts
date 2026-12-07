import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { mockCreateStaffSessionClient, mockGetDefaultClinicContext } =
  vi.hoisted(() => ({
    mockCreateStaffSessionClient: vi.fn(),
    mockGetDefaultClinicContext: vi.fn(),
  }));

vi.mock("@/lib/server/supabase/server", () => ({
  createStaffSessionClient: mockCreateStaffSessionClient,
  createServiceRoleClient: vi.fn(),
}));

vi.mock("@/lib/server/booking/management", () => ({
  getDefaultClinicContext: mockGetDefaultClinicContext,
}));

import {
  canManageClinicSettings,
  canManageInvitations,
  canViewAuditHistory,
  requireStaffApiContext,
} from "../auth";

function buildMockStaffDb(opts: {
  user: { id: string; email: string } | null;
  membership: { id: string; role: string; status: string } | null;
  aal: "aal1" | "aal2";
}) {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: opts.user },
        error: null,
      }),
      mfa: {
        getAuthenticatorAssuranceLevel: vi.fn().mockResolvedValue({
          data: { currentLevel: opts.aal },
        }),
      },
    },
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({
        data: opts.membership,
        error: null,
      }),
    }),
  };
}

describe("staff role and MFA permission matrix", () => {
  beforeEach(() => {
    mockCreateStaffSessionClient.mockReset();
    mockGetDefaultClinicContext.mockReset();
    mockGetDefaultClinicContext.mockResolvedValue({
      clinicId: "clinic-1",
      locationId: "loc-1",
      name: "Culver City Family Dental Center",
      timezone: "America/Los_Angeles",
      onlineBookingEnabled: true,
      reviewHoldHours: 24,
      reviewCutoffMinutes: 120,
    });
  });

  it("allows admins and managers to manage clinic settings, but blocks staff", () => {
    expect(canManageClinicSettings("admin")).toBe(true);
    expect(canManageClinicSettings("manager")).toBe(true);
    expect(canManageClinicSettings("staff")).toBe(false);
  });

  it("requires both admin role and aal2 MFA for invitation and membership actions", () => {
    expect(canManageInvitations("admin", "aal2")).toBe(true);
    expect(canManageInvitations("admin", "aal1")).toBe(false);
    expect(canManageInvitations("manager", "aal2")).toBe(false);
    expect(canManageInvitations("staff", "aal2")).toBe(false);
  });

  it("restricts audit history viewing to admins", () => {
    expect(canViewAuditHistory("admin")).toBe(true);
    expect(canViewAuditHistory("manager")).toBe(false);
    expect(canViewAuditHistory("staff")).toBe(false);
  });

  it("immediately denies revoked or unauthenticated users with 401", async () => {
    mockCreateStaffSessionClient.mockResolvedValue(
      buildMockStaffDb({
        user: { id: "u-1", email: "revoked@example.invalid" },
        membership: null, // revoked / no active membership
        aal: "aal2",
      })
    );

    const res = await requireStaffApiContext();
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.response.status).toBe(401);
    }
  });

  it("denies managers and staff on admin-only routes and enforces aal2 for admins", async () => {
    mockCreateStaffSessionClient.mockResolvedValue(
      buildMockStaffDb({
        user: { id: "u-2", email: "manager@example.invalid" },
        membership: { id: "m-2", role: "manager", status: "active" },
        aal: "aal2",
      })
    );
    const managerRes = await requireStaffApiContext({
      roles: ["admin"],
      requireMfa: true,
    });
    expect(managerRes.ok).toBe(false);
    if (!managerRes.ok) {
      expect(managerRes.response.status).toBe(403);
    }

    mockCreateStaffSessionClient.mockResolvedValue(
      buildMockStaffDb({
        user: { id: "u-3", email: "admin@example.invalid" },
        membership: { id: "m-3", role: "admin", status: "active" },
        aal: "aal1",
      })
    );
    const adminNoMfa = await requireStaffApiContext({
      roles: ["admin"],
      requireMfa: true,
    });
    expect(adminNoMfa.ok).toBe(false);
    if (!adminNoMfa.ok) {
      const json = await adminNoMfa.response.json();
      expect(adminNoMfa.response.status).toBe(403);
      expect(json.code).toBe("MFA_REQUIRED");
    }

    mockCreateStaffSessionClient.mockResolvedValue(
      buildMockStaffDb({
        user: { id: "u-3", email: "admin@example.invalid" },
        membership: { id: "m-3", role: "admin", status: "active" },
        aal: "aal2",
      })
    );
    const adminMfa = await requireStaffApiContext({
      roles: ["admin"],
      requireMfa: true,
    });
    expect(adminMfa.ok).toBe(true);
  });
});
