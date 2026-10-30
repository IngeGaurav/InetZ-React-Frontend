// Small "i" badge that shows a tooltip card (title + description) next to it on hover/focus.
// Ported from the GHG Setup design handoff (2026-10-30) as a shared component for form rows that
// carry help text. Colours come from the theme tokens; this is not MUI's <Tooltip> because the
// design is a titled card with an arrow, not a plain text bubble.
//
// The card is a Popper rendered in a portal, so it is never clipped by a scrolling parent or hidden
// behind the sidebar: it opens above the icon by default and flips to below / right / left when
// there is not enough room, and is nudged to stay inside the viewport.
//
// Usage: <InfoTip title="Baseline Year" text="Reference year…" />  (text may be a string or an
// array of strings, rendered as a bullet list)
import { useState } from 'react';
import Box from '@mui/material/Box';
import Popper from '@mui/material/Popper';
import { InfoIcon } from '@/components/icons';
import { componentTokens } from '@/theme';

const t = componentTokens;

const GAP = 10; // distance between the icon and the card
const VIEWPORT_PADDING = 8;

// Which edge of the (rotated) arrow square carries the border, per popper placement.
const ARROW_SIDE = {
  top: { bottom: -6, borderRight: true, borderBottom: true },
  bottom: { top: -6, borderLeft: true, borderTop: true },
  left: { right: -6, borderRight: true, borderTop: true },
  right: { left: -6, borderLeft: true, borderBottom: true },
};

const border = `1px solid ${t.tint.orangeBorder}`;

const InfoTip = ({ title, text, width = 250 }) => {
  const [anchor, setAnchor] = useState(null);
  const [arrowEl, setArrowEl] = useState(null);
  const [open, setOpen] = useState(false);
  const lines = Array.isArray(text) ? text : null;

  const modifiers = [
    { name: 'offset', options: { offset: [0, GAP] } },
    { name: 'flip', options: { fallbackPlacements: ['bottom', 'right', 'left'] } },
    { name: 'preventOverflow', options: { padding: VIEWPORT_PADDING } },
    { name: 'arrow', options: { element: arrowEl, padding: 8 } },
  ];

  return (
    <Box component="span" sx={{ display: 'inline-flex', flexShrink: 0 }}>
      <Box
        component="span"
        ref={setAnchor}
        tabIndex={0}
        role="img"
        aria-label={`Help: ${title}`}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        sx={{
          display: 'inline-flex',
          color: t.chrome.iconAccent,
          cursor: 'help',
          borderRadius: '50%',
          outline: 'none',
          '&:focus-visible': { boxShadow: t.shadow.focus },
        }}
      >
        <InfoIcon size={16} />
      </Box>
      <Popper
        open={open && !!anchor}
        anchorEl={anchor}
        placement="top"
        modifiers={modifiers}
        sx={{ zIndex: (theme) => theme.zIndex.tooltip, pointerEvents: 'none' }}
      >
        {({ placement }) => {
          const side = ARROW_SIDE[placement.split('-')[0]] ?? ARROW_SIDE.top;
          return (
            <Box
              role="tooltip"
              sx={{
                position: 'relative',
                width,
                maxWidth: `calc(100vw - ${VIEWPORT_PADDING * 2}px)`,
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                bgcolor: t.tint.orangeSoft,
                border,
                borderRadius: '10px',
                p: '10px 12px',
                boxShadow: t.shadow.tooltip,
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  fontFamily: t.font.ui,
                  fontSize: 12,
                  fontWeight: 700,
                  color: t.text.heading,
                }}
              >
                <Box
                  component="span"
                  sx={{
                    width: 18,
                    height: 18,
                    display: 'grid',
                    placeItems: 'center',
                    borderRadius: '6px',
                    bgcolor: t.tint.orangeBorder,
                    color: t.brand.orangeText,
                    flexShrink: 0,
                  }}
                >
                  <InfoIcon size={12} />
                </Box>
                {title}
              </Box>
              {lines ? (
                <Box
                  component="ul"
                  sx={{
                    m: 0,
                    pl: '16px',
                    fontFamily: t.font.body,
                    fontSize: 11.5,
                    lineHeight: 1.5,
                    color: t.text.muted,
                  }}
                >
                  {lines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </Box>
              ) : (
                <Box
                  sx={{
                    fontFamily: t.font.body,
                    fontSize: 11.5,
                    lineHeight: 1.5,
                    color: t.text.muted,
                  }}
                >
                  {text}
                </Box>
              )}
              {/* Outer span: Popper writes its own `transform` here to slide it along the card
                  edge, so the 45° rotation lives on the inner square. Border sides follow the
                  placement so only the two edges that face away from the card show. */}
              <Box
                ref={setArrowEl}
                component="span"
                sx={{
                  position: 'absolute',
                  width: 10,
                  height: 10,
                  pointerEvents: 'none',
                  ...(side.top !== undefined && { top: side.top }),
                  ...(side.bottom !== undefined && { bottom: side.bottom }),
                  ...(side.left !== undefined && { left: side.left }),
                  ...(side.right !== undefined && { right: side.right }),
                }}
              >
                <Box
                  component="span"
                  sx={{
                    display: 'block',
                    width: '100%',
                    height: '100%',
                    bgcolor: t.tint.orangeSoft,
                    transform: 'rotate(45deg)',
                    ...(side.borderTop && { borderTop: border }),
                    ...(side.borderRight && { borderRight: border }),
                    ...(side.borderBottom && { borderBottom: border }),
                    ...(side.borderLeft && { borderLeft: border }),
                  }}
                />
              </Box>
            </Box>
          );
        }}
      </Popper>
    </Box>
  );
};

export { InfoTip };
