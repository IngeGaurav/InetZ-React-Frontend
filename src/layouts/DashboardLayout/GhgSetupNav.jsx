import { NavLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { componentTokens } from '@/theme';
import { GHG_SETUP_NAV } from './shellNav';

const t = componentTokens;

const rowSx = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  padding: '9px 11px',
  borderRadius: '8px',
  color: '#FFF',
  textDecoration: 'none',
  transition: 'background .15s',
};

/**
 * Sidebar links for the GHG Setup group (Angular's dashbaord.json menu). Tabs whose page is not
 * ported yet (`built: false`) are rendered dimmed and inert instead of linking to the 404 route.
 */
export const GhgSetupNav = () =>
  GHG_SETUP_NAV.map(({ key, label, to, icon: Icon, built }) => {
    const content = (
      <>
        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 18,
            height: 18,
            flex: 'none',
          }}
        >
          <Icon size={18} />
        </Box>
        <Typography
          className="sidebar-nav-label"
          sx={{
            fontFamily: t.font.ui,
            fontWeight: 500,
            fontSize: '12px',
            lineHeight: 1.2,
            color: '#FFF',
          }}
        >
          {label}
        </Typography>
      </>
    );

    if (!built) {
      return (
        <Box
          key={key}
          aria-disabled="true"
          title="Coming soon"
          sx={{ ...rowSx, opacity: 0.45, cursor: 'not-allowed' }}
        >
          {content}
        </Box>
      );
    }

    return (
      <Box
        key={key}
        component={NavLink}
        to={to}
        sx={{
          ...rowSx,
          cursor: 'pointer',
          '&.active': {
            backgroundColor: t.shell.railActiveBg,
            boxShadow: '0 2px 7px rgba(0,0,0,0.2)',
          },
          '&.active .sidebar-nav-label': { fontWeight: 700 },
        }}
      >
        {content}
      </Box>
    );
  });
