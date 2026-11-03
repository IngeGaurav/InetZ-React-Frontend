import { useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';
import { InfoTip } from '@/components/common/InfoTip/InfoTip';
import { CheckIcon, EditIcon, PlusIcon, TrashIcon } from '@/components/icons';
import { C, dm, noto } from '@/pages/dashboard/emission/emissionTheme';
import { cardSx } from '@/pages/dashboard/emission/components/ChartCard';
import { componentTokens } from '@/theme';

const t = componentTokens;

const th = {
  position: 'relative',
  bgcolor: C.headBg,
  color: C.subtle,
  fontFamily: noto,
  fontSize: 10.5,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  p: '10px 14px',
  borderTop: `1px solid ${C.divider}`,
  borderBottom: `1px solid ${C.divider}`,
  whiteSpace: 'nowrap',
  verticalAlign: 'middle',
};

const td = {
  fontFamily: noto,
  fontSize: 12.5,
  color: C.body,
  p: '8px 14px',
  borderBottom: `1px solid ${C.rowLine}`,
  verticalAlign: 'middle',
};

// The Actions column is pinned to the right edge ONLY while the table actually scrolls sideways
// (wider than its card). While more content is hidden to the right it gets a soft left shadow; at
// the end of the scroll the shadow goes away. A table that fits has no pinned column at all.
const pinRight = (scroll) =>
  scroll.overflowing
    ? {
        position: 'sticky',
        right: 0,
        zIndex: 2,
        boxShadow: scroll.atEnd ? 'none' : '-8px 0 8px -8px rgba(47,47,47,0.18)',
      }
    : {};

// Tracks whether a scroll container overflows horizontally and whether it is scrolled to the end.
const useHorizontalScroll = () => {
  const ref = useRef(null);
  const [state, setState] = useState({ overflowing: false, atEnd: true, width: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return undefined;
    }
    const measure = () => {
      const overflowing = el.scrollWidth > el.clientWidth + 1;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;
      const width = el.clientWidth;
      setState((prev) =>
        prev.overflowing === overflowing && prev.atEnd === atEnd && prev.width === width
          ? prev
          : { overflowing, atEnd, width }
      );
    };
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) {
      observer.observe(el.firstElementChild);
    }
    return () => {
      el.removeEventListener('scroll', measure);
      observer.disconnect();
    };
  }, []);

  return [ref, state];
};

const IconBtn = ({ title, onClick, danger = false, children }) => (
  <ButtonBase
    aria-label={title} // no hover tooltip: the icons are self-explanatory
    onClick={onClick}
    sx={{
      width: 28,
      height: 28,
      borderRadius: '8px',
      color: danger ? C.error : C.orangeDeep,
      bgcolor: danger ? C.errorTint : t.chrome.iconTileBg,
      border: `1px solid ${danger ? 'transparent' : t.tint.orangeBorder}`,
      transition: 'background .15s',
      '&:hover': { bgcolor: danger ? t.status.Critical.border : t.chrome.tonalHover },
    }}
  >
    {children}
  </ButtonBase>
);

/**
 * One card per site/plant: title, "Add" button, and the table. Used by every Scope 1 tab.
 * `columns`: [{ key, header, tip, width, align, view(row), edit(row) }] —
 * Row actions (edit/save/delete) are only shown with write access, as in Angular.
 */
export const EmissionTable = ({
  title,
  titleExtra,
  columns,
  rows,
  canWrite,
  canAdd,
  onAdd,
  onEdit,
  onSave,
  onDelete,
  isSaving,
  minWidth = 760,
}) => {
  const colSpan = columns.length + 1;
  const [scrollRef, scroll] = useHorizontalScroll();
  const renderHead = () => (
    <tr>
      {columns.map((c) => (
        <HeadCell key={c.key} col={c} />
      ))}
      <Box
        component="th"
        sx={{ ...th, ...pinRight(scroll), bgcolor: C.headBg, textAlign: 'center', width: 110 }}
      >
        Actions
      </Box>
    </tr>
  );

  return (
    <Box sx={{ ...cardSx, overflow: 'hidden' }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          p: '12px 16px',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
          <Box
            sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: C.orange, flexShrink: 0 }}
          />
          <Typography
            component="h3"
            noWrap
            sx={{ m: 0, fontFamily: dm, fontSize: 14, fontWeight: 700, color: t.text.title }}
          >
            {title}
          </Typography>
          {titleExtra}
        </Box>
        {canWrite && (
          <ButtonBase
            onClick={onAdd}
            disabled={!canAdd}
            sx={{
              height: 30,
              px: '12px',
              gap: '6px',
              borderRadius: '15px',
              border: `1px solid ${t.tint.orangeBorder}`,
              bgcolor: t.tint.orange,
              fontFamily: dm,
              fontSize: 12,
              fontWeight: 700,
              color: t.brand.orangeText,
              '&:hover': { bgcolor: t.chrome.tonalHover },
              '&.Mui-disabled': { opacity: 0.5, cursor: 'not-allowed' },
            }}
          >
            <PlusIcon size={13} />
            Add
          </ButtonBase>
        )}
      </Box>

      <Box
        ref={scrollRef}
        sx={{
          overflowX: 'auto',
          scrollbarWidth: 'thin',
          scrollbarColor: `${C.n200} transparent`,
        }}
      >
        <Box
          component="table"
          sx={{ width: '100%', minWidth, borderCollapse: 'separate', borderSpacing: 0 }}
        >
          <thead>{renderHead()}</thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <Box component="td" colSpan={colSpan} sx={{ ...td, p: 0 }}>
                  {/* The table can be wider than its card (it scrolls sideways); the message is
                      pinned to the left edge at the card's width so it stays centred in what the
                      user can SEE, not in the whole scrollable table. */}
                  <Box
                    sx={{
                      position: 'sticky',
                      left: 0,
                      width: scroll.width || '100%',
                      py: '22px',
                      textAlign: 'center',
                      color: C.faint,
                    }}
                  >
                    No data available
                  </Box>
                </Box>
              </tr>
            )}
            {rows.map((row, ri) => (
              <Box
                component="tr"
                key={row._key}
                sx={{
                  bgcolor: row.isEditing ? t.tint.orangeRow : 'transparent',
                  '&:hover > td': { bgcolor: row.isEditing ? t.tint.orangeRow : C.rowHover },
                  '&:last-of-type > td': { borderBottom: 'none' },
                }}
              >
                {columns.map((c) => (
                  <Box
                    component="td"
                    key={c.key}
                    sx={{
                      ...td,
                      textAlign: c.align ?? 'left',
                      maxWidth: c.maxWidth,
                      minWidth: c.minWidth,
                    }}
                  >
                    {row.isEditing && c.edit ? c.edit(row, ri) : c.view(row, ri)}
                  </Box>
                ))}
                <Box
                  component="td"
                  sx={{
                    ...td,
                    ...pinRight(scroll),
                    bgcolor: row.isEditing ? t.tint.orangeRow : C.card,
                    textAlign: 'center',
                  }}
                >
                  {canWrite && (
                    <Box sx={{ display: 'inline-flex', gap: '6px' }}>
                      {row.isEditing ? (
                        <IconBtn title="Save" onClick={() => onSave(ri)}>
                          <CheckIcon size={14} />
                        </IconBtn>
                      ) : (
                        <IconBtn title="Edit" onClick={() => onEdit(ri)}>
                          <EditIcon size={14} />
                        </IconBtn>
                      )}
                      <IconBtn title="Delete" danger onClick={() => onDelete(ri)}>
                        <TrashIcon size={14} />
                      </IconBtn>
                    </Box>
                  )}
                </Box>
              </Box>
            ))}
          </tbody>
        </Box>
      </Box>
      {isSaving && <Box sx={{ height: 2, bgcolor: C.orange, opacity: 0.6 }} />}
    </Box>
  );
};

const HeadCell = ({ col }) => (
  <Box
    component="th"
    sx={{ ...th, textAlign: col.align ?? 'left', width: col.width, minWidth: col.minWidth }}
  >
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        justifyContent: col.align === 'center' ? 'center' : 'flex-start',
      }}
    >
      {col.header}
      {col.tip && (
        <InfoTip title={String(col.tipTitle ?? col.header).replace(/\s+/g, ' ')} text={col.tip} />
      )}
    </Box>
  </Box>
);
