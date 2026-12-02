// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useRouter } from "next/navigation";
import { PageHero } from "@/components/layout/PageHero";

vi.mock("next/navigation", () => ({
  useRouter: vi.fn(),
  usePathname: vi.fn(() => "/"),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));

const mockUseRouter = vi.mocked(useRouter);

beforeEach(() => {
  mockUseRouter.mockReturnValue(
    { push: vi.fn(), replace: vi.fn() } as unknown as ReturnType<typeof useRouter>,
  );
});

describe("PageHero booking CTA", () => {
  it("navigates to the booking href instead of /auth/login", () => {
    const { push } = mockUseRouter();
    render(
      <PageHero
        title="Book a treatment"
        ctaLabel="Book now"
        ctaHref="/book?serviceId=svc-1"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Book now" }));
    expect(push).toHaveBeenCalledWith("/book?serviceId=svc-1");
    expect(push).not.toHaveBeenCalledWith("/auth/login");
  });

  it("navigates to /book when no serviceId is present", () => {
    const { push } = mockUseRouter();
    render(<PageHero title="Book" ctaLabel="Book now" ctaHref="/book" />);
    fireEvent.click(screen.getByRole("button", { name: "Book now" }));
    expect(push).toHaveBeenCalledWith("/book");
  });

  it("does not render a booking button when there is no ctaHref", () => {
    mockUseRouter.mockReturnValue(
      { push: vi.fn(), replace: vi.fn() } as unknown as ReturnType<typeof useRouter>,
    );
    render(<PageHero title="Book" ctaLabel="Book now" />);
    expect(screen.queryByRole("button", { name: "Book now" })).toBeNull();
  });
});
