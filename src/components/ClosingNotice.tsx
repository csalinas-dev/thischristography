import { css, keyframes } from "@emotion/react";
import styled from "@emotion/styled";
import { StaticImage } from "gatsby-plugin-image";
import React, {
  FC,
  MouseEvent,
  SyntheticEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { breakpoints } from "core/styles";

const STORAGE_KEY = "closing-notice-minimized";

const NAVY = "#0e1526";
const SANS = "montserrat, sans-serif";
const SERIF = "utopia-std, serif";

// ---------- Saved state ----------
// Storage can be unavailable (e.g. blocked by the browser), so remember the
// choice in memory too. That keeps the notice minimized between pages.
let minimizedInMemory = false;

const wasMinimized = () => {
  try {
    return (
      minimizedInMemory || window.localStorage.getItem(STORAGE_KEY) === "true"
    );
  } catch {
    return minimizedInMemory;
  }
};

const rememberMinimized = () => {
  minimizedInMemory = true;
  try {
    window.localStorage.setItem(STORAGE_KEY, "true");
  } catch {
    // The in-memory value still applies for this visit.
  }
};

// ---------- Camera iris ----------
type Point = [number, number];

// Six blades around a hexagonal opening. Each blade fills the area between two
// neighboring edges of the hexagon, extended outward by `reach`.
const getBlades = (
  cx: number,
  cy: number,
  radius: number,
  reach: number
): string[] => {
  const corner = (i: number): Point => {
    const angle = ((12 + 60 * i) * Math.PI) / 180;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  };
  const outer = (i: number): Point => {
    const [ax, ay] = corner(i - 1);
    const [bx, by] = corner(i);
    const scale = reach / radius;
    return [bx + (bx - ax) * scale, by + (by - ay) * scale];
  };

  return Array.from({ length: 6 }, (_, i) =>
    [corner(i), outer(i), outer(i + 1), corner(i + 1)]
      .map((point) => point.map((n) => n.toFixed(1)).join(","))
      .join(" ")
  );
};

const BLADE_COLORS = [
  "#131b2e",
  "#18223a",
  "#1d2943",
  "#1a243d",
  "#151e33",
  "#10172a",
];
const IRIS_BLADES = getBlades(200, 200, 100, 900);
const ICON_BLADES = getBlades(13, 13, 3.2, 30);

const IrisIcon: FC = () => (
  <svg aria-hidden="true" width="26" height="26" viewBox="0 0 26 26">
    <defs>
      <clipPath id="closing-notice-icon">
        <circle cx="13" cy="13" r="12" />
      </clipPath>
    </defs>
    <g clipPath="url(#closing-notice-icon)">
      <rect width="26" height="26" fill="#f5c98b" />
      {ICON_BLADES.map((points) => (
        <polygon
          key={points}
          points={points}
          fill="#fff"
          stroke={NAVY}
          strokeWidth="1.3"
        />
      ))}
    </g>
  </svg>
);

// ---------- Styles ----------
const rise = keyframes`
  from {
    opacity: 0;
    transform: translateY(40px) scale(0.96);
  }
`;

const riseIn = css`
  animation: ${rise} 350ms ease-out;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const focusRing = css`
  &:focus-visible {
    outline: 3px solid #f5c98b;
    outline-offset: 3px;
  }
`;

const Dialog = styled.dialog`
  background: ${NAVY};
  border: 0;
  border-radius: 1rem;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.5);
  color: #fff;
  font-family: ${SERIF};
  /* Fixed centering also covers browsers without native dialog support. */
  bottom: 0;
  display: block;
  height: fit-content;
  left: 0;
  margin: auto;
  max-height: calc(100vh - 2rem);
  /* Keeps the notice clear of collapsing mobile browser toolbars. */
  max-height: calc(100dvh - 2rem);
  max-width: 920px;
  outline: none;
  overflow: auto;
  padding: 0;
  position: fixed;
  right: 0;
  top: 0;
  width: calc(100% - 2rem);
  z-index: 10000;
  ${riseIn}

  &::backdrop {
    background: rgba(5, 9, 19, 0.62);
  }
`;

const DialogLayout = styled.div`
  display: flex;
  flex-direction: column;
  position: relative;

  @media ${breakpoints.md} {
    flex-direction: row;
  }
`;

const Iris = styled.div`
  flex: none;
  height: 200px;
  overflow: hidden;
  position: relative;

  svg {
    height: 296px;
    left: 50%;
    position: absolute;
    top: 50%;
    transform: translate(-50%, -50%);
    width: 296px;
    /* The blades extend past the drawing to fill the whole panel. */
    overflow: visible;
  }

  /* Phones held sideways: leave the room for the message. */
  @media (max-height: 30rem) {
    display: none;
  }

  @media ${breakpoints.md} {
    display: block;
    height: auto;
    width: 380px;

    svg {
      height: 512px;
      width: 512px;
    }
  }
`;

// Frames the city lights and horizon inside the iris opening.
const Photo = styled.div`
  left: 46%;
  position: absolute;
  top: 60%;
  transform: translate(-46%, -60%);
  width: 620px;

  @media ${breakpoints.md} {
    left: 48%;
    top: 62%;
    transform: translate(-48%, -62%);
    width: 1150px;
  }
`;

const Body = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  padding: 1.75rem 1.75rem 1rem;

  @media ${breakpoints.md} {
    padding: 3.5rem 3rem 2.5rem;
  }
`;

const Title = styled.h2`
  font-size: 2rem;
  font-style: italic;
  font-weight: 400;
  line-height: 1.15;
  margin: 0 0 1.25rem;

  @media ${breakpoints.md} {
    font-size: 2.75rem;
  }
`;

const Message = styled.p`
  color: #d5dbe8;
  font-size: 1.0625rem;
  line-height: 1.5;
  margin: 0 0 0.75rem;

  @media ${breakpoints.md} {
    font-size: 1.125rem;
  }
`;

const Actions = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-top: 0.75rem;

  @media ${breakpoints.md} {
    flex-direction: row;
    gap: 0.75rem;
    margin-top: 1.25rem;
  }
`;

const action = css`
  align-items: center;
  border: 1px solid transparent;
  border-radius: 1.5rem;
  cursor: pointer;
  display: inline-flex;
  font-family: ${SANS};
  font-size: 0.875rem;
  font-weight: 600;
  justify-content: center;
  min-height: 3rem;
  padding: 0 1.5rem;
  white-space: nowrap;
`;

const ShopLink = styled.a`
  ${action}
  ${focusRing}
  background: #fff;
  color: ${NAVY};
  text-decoration: none;

  &:hover {
    background: #d5dbe8;
  }
`;

const ContinueButton = styled.button`
  ${action}
  ${focusRing}
  background: transparent;
  color: #fff;

  &:hover {
    background: #1d2943;
  }

  @media ${breakpoints.md} {
    border-color: #5a6885;
  }
`;

const MinimizeButton = styled.button`
  ${focusRing}
  align-items: center;
  background: ${NAVY};
  border: 0;
  border-radius: 50%;
  color: #fff;
  cursor: pointer;
  display: flex;
  height: 2.75rem;
  justify-content: center;
  padding: 0;
  position: absolute;
  right: 0.75rem;
  top: 0.75rem;
  width: 2.75rem;

  &:hover {
    background: #1d2943;
  }

  &:focus-visible {
    outline-offset: -3px;
  }
`;

const PillPosition = styled.div`
  bottom: 1.5rem;
  display: flex;
  justify-content: center;
  left: 0;
  pointer-events: none;
  position: fixed;
  right: 0;
  z-index: 9999;
`;

const Pill = styled.button<{ animated: boolean }>`
  ${({ animated }) => animated && riseIn}
  align-items: center;
  background: ${NAVY};
  border: 1px solid #46536f;
  border-radius: 1.625rem;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  color: #fff;
  cursor: pointer;
  display: flex;
  gap: 0.75rem;
  min-height: 3.25rem;
  padding: 0 1.5rem 0 0.875rem;
  pointer-events: auto;
  white-space: nowrap;

  &:hover {
    background: #1d2943;
  }

  /* Two-tone ring: visible on both the white pages and the homepage photo. */
  &:focus-visible {
    box-shadow: 0 0 0 6px ${NAVY};
    outline: 3px solid #f5c98b;
    outline-offset: 0;
  }
`;

const PillStatus = styled.span`
  font-family: ${SANS};
  font-size: 0.875rem;
  font-weight: 600;
  letter-spacing: 0.12em;
`;

const PillAction = styled.span`
  color: #d5dbe8;
  font-family: ${SERIF};
  font-size: 1.0625rem;
  font-style: italic;
`;

// ---------- Component ----------
const ClosingNotice: FC = () => {
  // null until mounted: the saved choice is only known in the browser.
  const [open, setOpen] = useState<boolean | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pillRef = useRef<HTMLButtonElement>(null);
  const focusPill = useRef(false);
  const pressedBackdrop = useRef(false);
  // Only animate the pill when the visitor minimizes, not on every page.
  const [animatePill, setAnimatePill] = useState(false);

  useEffect(() => setOpen(!wasMinimized()), []);

  useEffect(() => {
    if (open) {
      const dialog = dialogRef.current;
      if (!dialog) {
        return undefined;
      }
      if (typeof dialog.showModal !== "function") {
        // Older browsers (e.g. Safari before 15.4): show it without a backdrop.
        dialog.setAttribute("open", "");
        return undefined;
      }
      dialog.showModal();
      // showModal() focuses the first link and can scroll down to it on
      // small screens. Start at the top of the notice instead.
      dialog.focus({ preventScroll: true });
      dialog.scrollTop = 0;
      const { overflow } = document.documentElement.style;
      document.documentElement.style.overflow = "hidden";
      return () => {
        document.documentElement.style.overflow = overflow;
      };
    }
    if (focusPill.current) {
      focusPill.current = false;
      pillRef.current?.focus({ preventScroll: true });
    }
    return undefined;
  }, [open]);

  const minimize = () => {
    rememberMinimized();
    focusPill.current = true;
    setAnimatePill(true);
    setOpen(false);
  };

  // Escape minimizes the notice.
  const onCancel = (e: SyntheticEvent) => {
    e.preventDefault();
    minimize();
  };

  // The dialog has no padding, so only the backdrop targets it directly. The
  // press must start there too, so dragging out of the notice keeps it open.
  const onDialogMouseDown = (e: MouseEvent) => {
    pressedBackdrop.current = e.target === e.currentTarget;
  };

  const onDialogClick = (e: MouseEvent) => {
    if (pressedBackdrop.current && e.target === e.currentTarget) {
      minimize();
    }
  };

  if (open === null) {
    return (
      <noscript style={{ gridColumn: "1 / -1" }}>
        <p style={{ padding: "1rem", textAlign: "center" }}>
          This Christography is closing and no longer accepting new photoshoot
          bookings. The photography collection and prints store will remain
          available.
        </p>
      </noscript>
    );
  }

  if (!open) {
    return (
      <PillPosition>
        <Pill
          ref={pillRef}
          animated={animatePill}
          type="button"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          <IrisIcon />
          <PillStatus>CLOSED</PillStatus>
          <PillAction>Read more&hellip;</PillAction>
        </Pill>
      </PillPosition>
    );
  }

  return (
    <Dialog
      ref={dialogRef}
      tabIndex={-1}
      aria-labelledby="closing-notice-title"
      onCancel={onCancel}
      onClick={onDialogClick}
      onClose={minimize}
      onMouseDown={onDialogMouseDown}
    >
      <DialogLayout>
        <Iris aria-hidden="true">
          <Photo>
            <StaticImage
              src="../../static/assets/thischristography-20200912.jpg"
              alt=""
              layout="constrained"
              loading="eager"
              quality={80}
              sizes="(min-width: 60rem) 1150px, 620px"
              width={1150}
            />
          </Photo>
          <svg viewBox="0 0 400 400">
            {IRIS_BLADES.map((points, i) => (
              <polygon
                key={points}
                points={points}
                fill={BLADE_COLORS[i]}
                stroke="#3a4868"
                strokeLinejoin="round"
              />
            ))}
          </svg>
        </Iris>
        <Body>
          <Title id="closing-notice-title">
            This Christography is&nbsp;Closing
          </Title>
          <Message>
            After several wonderful years of capturing your most meaningful
            moments, This Christography is no longer accepting new photoshoot
            bookings.
          </Message>
          <Message>
            Thank you sincerely to every client who trusted me with your
            memories. The photography collection and prints store will remain
            available.
          </Message>
          <Actions>
            <ShopLink
              href="https://clients.thischristography.com/prints"
              rel="noopener noreferrer"
              target="_blank"
            >
              Shop prints
            </ShopLink>
            <ContinueButton type="button" onClick={minimize}>
              Continue to site
            </ContinueButton>
          </Actions>
        </Body>
        <MinimizeButton
          type="button"
          aria-label="Minimize notice"
          onClick={minimize}
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18">
            <path
              d="M3 9h12"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="2"
            />
          </svg>
        </MinimizeButton>
      </DialogLayout>
    </Dialog>
  );
};

export default ClosingNotice;
