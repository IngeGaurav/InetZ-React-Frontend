import Box from '@mui/material/Box';
import { noto, C } from '@/pages/dashboard/emission/emissionTheme';

const cell = {
  py: '7px',
  px: '12px',
  fontFamily: noto,
  fontSize: 12,
  borderBottom: `1px solid ${C.rowLine}`,
  color: C.body,
};

/**
 * Read-only TagName / Description / UOM table — the search-results table shared by Steps 3 & 4,
 * and the "currently selected" table in Step 4 (PROJECT_DOCUMENTATION.md §4 Steps 3/4).
 */
export const TagTable = ({ tags, maxHeight = 220 }) => (
  <Box
    sx={{
      border: `1px solid ${C.cardBorder}`,
      borderRadius: '10px',
      overflow: 'hidden',
    }}
  >
    <Box sx={{ maxHeight, overflowY: 'auto' }}>
      <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse' }}>
        <Box component="thead">
          <Box component="tr">
            {['Tag Name', 'Description', 'UOM'].map((h) => (
              <Box
                component="th"
                key={h}
                sx={{
                  ...cell,
                  position: 'sticky',
                  top: 0,
                  bgcolor: C.headBg,
                  color: C.subtle,
                  fontWeight: 700,
                  fontSize: 10.5,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  textAlign: 'left',
                }}
              >
                {h}
              </Box>
            ))}
          </Box>
        </Box>
        <Box component="tbody">
          {tags.map((t) => (
            <Box component="tr" key={t.tagName} sx={{ '&:hover > td': { bgcolor: C.rowHover } }}>
              <Box component="td" sx={{ ...cell, fontWeight: 700 }}>
                {t.tagName}
              </Box>
              <Box component="td" sx={cell}>
                {t.description ?? 'No description'}
              </Box>
              <Box component="td" sx={cell}>
                {t.uom ?? 'UOM not specified'}
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  </Box>
);
